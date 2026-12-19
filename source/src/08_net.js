// ================= 联机对战 =================
// 两种传输方式，上层逻辑完全一样：
//  · claude 模式：在 claude.ai 页面里，用页面自带的 room（实时房间）功能，只用 presence（每人一份状态，平台约 30 次/秒同步）。
//  · p2p 模式：放在普通网站上时，用 PeerJS（WebRTC）让两台设备直接相连，不需要任何账号；
//    这里把这条连接包装成和 room 一样的接口（双方互发 presence 的增量）。
// 同步方式是“帧锁定”：双方各自跑同一套模拟，只交换每一帧的按键；某一帧双方的按键都到了才往前算，
// 所以两边画面和结果完全一致。为抵消网络延迟，自己的按键会延后 D 帧生效（D 按测得的延迟自动定）。
const PROTO = 1;
const NET = {
  room: null, status: 'init', conn: false, err: null, me: null, peers: [], pres: {},
  role: null, phase: 'idle', code: null, opp: null, mt: null, mid: null, note: '',
  rtts: [], rtt: 0, piT: 0, seenPi: 0, seenPo: 0, pingT: 0, joinT: 0,
  stream: false, side: 0, D: 6, nf: 0, mine: new Map(), theirs: new Map(), ack: -1, rAck: -1, rf: 0,
  pend: new Set(), lastProg: 0, stall: 0, lastSent: '', hashes: new Map(), lastHash: null, desync: false,
  bot: null, botLv: null, listKey: '', mode: null, peer: null, p2p: null
};
const cleanName = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 8);
const myName = () => cleanName(SETTINGS.names[SETTINGS.pc]) || CHARS[SETTINGS.pc].defName;
const rid = n => { let s = ''; for (let i = 0; i < n; i++) s += 'abcdefghjkmnpqrstuvwxyz23456789'[(Math.random() * 31) | 0]; return s; };
const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

async function netInit() {
  let C = window.claude;
  for (let i = 0; i < 5 && !(C && typeof C.use === 'function'); i++) { await new Promise(r => setTimeout(r, 200)); C = window.claude; }
  if (!C || typeof C.use !== 'function') {
    // 不在 claude.ai 里：用浏览器直连
    NET.mode = 'p2p'; NET.status = window.RTCPeerConnection ? 'ready' : 'none'; NET.conn = true;
    if (window.__NETBOT) NET.botLv = window.__NETBOT;   // 测试用：让电脑替这一方按键
    netUI();
    // 邀请链接：新格式 ?r=房间号（微信转发时更稳），也认旧的 #r-房间号
    const m = /^#r-([a-z0-9]{4,8})$/i.exec(location.hash || '') || /[?&]r=([a-z0-9]{4,8})(?:&|$)/i.exec(location.search || '');
    if (m) {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      let mine = null; try { mine = sessionStorage.getItem('ndHost'); } catch (e) { /* ignore */ }
      // 房主自己在微信里刷新页面时，地址栏里是自己的房间号，不要去加入自己已经关掉的房间
      if (NET.status === 'ready' && m[1].toLowerCase() !== mine) { showOnline(); p2pJoin(m[1]); }
    }
    return;
  }
  NET.mode = 'claude';
  NET.status = 'connecting'; netUI();
  let room = null;
  try { room = await C.use('room'); } catch (e) { room = null; }
  if (!room) { NET.status = 'none'; netUI(); return; }
  NET.room = room; NET.status = 'ready';
  try {
    room.onPeers(ch => netPeers(ch), e => { NET.status = 'none'; NET.err = e && e.code; if (NET.role) netDrop('联机连接已断开'); netUI(); });
    room.onConnection(c => { NET.conn = c; netUI(); }, () => {});
  } catch (e) { NET.status = 'none'; }
  netUI();
}
function netSet(patch) {
  let ch = false;
  for (const k in patch) if (JSON.stringify(NET.pres[k]) !== JSON.stringify(patch[k])) { ch = true; if (patch[k] === null) delete NET.pres[k]; else NET.pres[k] = patch[k]; }
  if (!ch || !NET.room) return;
  try { const r = NET.room.presence(patch); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ignore */ }
}
function netPeers(ch) {
  NET.peers = ch.peers || [];
  const meP = NET.peers.find(p => p.sameTab); if (meP) NET.me = meP.peer;
  if (NET.opp && (ch.left || []).some(p => p.peer === NET.opp)) { netOppGone(); }
  netProcess();
  netUI();
}
const oppPeer = () => NET.peers.find(p => p.peer === NET.opp);
const oppP = () => { const p = oppPeer(); return p && p.presence ? p.presence : null; };

function netProcess() {
  if (NET.opp) {
    const o = oppP();
    if (o) {
      if (typeof o.pi === 'number' && o.pi !== NET.seenPi) { NET.seenPi = o.pi; netSet({ po: o.pi }); }
      if (typeof o.po === 'number' && o.po !== NET.seenPo) {
        NET.seenPo = o.po; const r = Date.now() - o.po;
        if (r >= 0 && r < 8000) { NET.rtts.push(r); if (NET.rtts.length > 9) NET.rtts.shift(); NET.rtt = median(NET.rtts); }
      }
    }
  }
  if (NET.role === 'host') hostProcess(); else if (NET.role === 'guest') guestProcess();
  if (NET.stream) netRecv();
}
function hostProcess() {
  if (NET.phase === 'wait') {
    const g = NET.peers.find(p => !p.sameTab && p.presence && p.presence.v === PROTO && p.presence.join === NET.code);
    if (g) { NET.opp = g.peer; NET.phase = 'ping'; NET.pingT = performance.now(); NET.rtts = []; NET.seenPi = NET.seenPo = 0; NET.piT = 0; }
    return;
  }
  const o = oppP();
  if (!o) return;
  if (o.join !== NET.code) { netOppGone(); return; }
  if (NET.phase === 'ping') { if (NET.rtts.length >= 3 || performance.now() - NET.pingT > 2500) hostStart(o); }
  else if (NET.phase === 'start') { if (o.rdy === NET.mt.id) { NET.phase = 'play'; netBegin(NET.mt); } }
  else if (NET.phase === 'again') { if (o.again === NET.mid) hostStart(o); }
}
function hostStart(o) {
  const st = SETTINGS.stage === 'random' ? (Math.random() < 0.5 ? 'roof' : 'mall') : SETTINGS.stage;
  const rtt = NET.rtts.length ? NET.rtt : 220;
  const d = clamp(Math.ceil(rtt / 2 / STEP) + 3, 4, 16);
  NET.mt = {
    id: rid(6), seed: (Math.random() * 2147483647) | 0, g: NET.opp, d, st,
    hc: SETTINGS.pc, gc: CHARS[o.pc] ? o.pc : (SETTINGS.pc === 'red' ? 'gold' : 'red'),
    hn: myName(), gn: cleanName(o.nm) || '对手'
  };
  netSet({ mt: NET.mt, again: null });
  NET.phase = 'start';
  netUI();
}
function guestProcess() {
  const o = oppP();
  if (!o) return;
  if (!o.host || o.host.c !== NET.code) { netOppGone(); return; }
  const mt = o.mt;
  if (!mt || typeof mt !== 'object') return;
  if (mt.g !== NET.me) { if (NET.phase === 'joining') netDrop('这个房间已经开始对战了'); return; }
  if (mt.id !== NET.mid && (NET.phase === 'joining' || NET.phase === 'again')) {
    if (!CHARS[mt.hc] || !CHARS[mt.gc] || !STAGES[mt.st] || !(mt.d >= 1 && mt.d <= 30)) return;
    const safe = { id: String(mt.id).slice(0, 12), seed: mt.seed | 0, g: mt.g, d: mt.d | 0, st: mt.st, hc: mt.hc, gc: mt.gc, hn: cleanName(mt.hn) || '对手', gn: cleanName(mt.gn) || myName() };
    NET.mt = safe; NET.phase = 'play';
    netSet({ rdy: safe.id, again: null });
    netBegin(safe);
  }
}

// ---- 房间操作 ----
function netHost() {
  if (NET.mode === 'p2p') { p2pHost(); return; }
  if (!NET.room) return;
  netReset();
  NET.role = 'host'; NET.code = rid(5); NET.phase = 'wait';
  netSet({ v: PROTO, nm: myName(), pc: SETTINGS.pc, host: { c: NET.code, st: SETTINGS.stage }, join: null, mt: null, rdy: null, again: null, n: null });
  netUI();
}
function netJoin(peer, code) {
  if (!NET.room) return;
  netReset();
  NET.role = 'guest'; NET.code = String(code).slice(0, 12); NET.opp = peer; NET.phase = 'joining'; NET.joinT = performance.now();
  netSet({ v: PROTO, nm: myName(), pc: SETTINGS.pc, join: NET.code, host: null, mt: null, rdy: null, again: null, n: null });
  netUI();
}
function netReset() {
  NET.role = null; NET.phase = 'idle'; NET.code = null; NET.opp = null; NET.mt = null; NET.mid = null; NET.stream = false; NET.bot = null;
  NET.rtts = []; NET.rtt = 0; NET.seenPi = NET.seenPo = 0; NET.note = '';
}
function netLeave() {
  netReset();
  netSet({ host: null, join: null, mt: null, rdy: null, again: null, n: null, pi: null, po: null });
  if (NET.mode === 'p2p') p2pClose();
}
function netOppGone() {
  if (NET.role === 'host' && !NET.stream && (NET.phase === 'ping' || NET.phase === 'start')) {
    NET.opp = null; NET.phase = 'wait'; NET.mt = null; netSet({ mt: null, pi: null, po: null }); netUI(); return;
  }
  if (NET.role) netDrop('对手已离开');
}
function netDrop(msg) {
  const inMatch = game.online;
  netLeave();
  if (inMatch) { game.online = false; startDemo(); }
  NET.note = msg || '';
  showOnline();
}
function netAgain() {
  if (!NET.role || NET.phase !== 'result') return;
  NET.phase = 'again'; netSet({ again: NET.mid }); netProcess(); netUI();
}

// ---- 帧锁定 ----
function netBegin(mt) {
  NET.mid = mt.id; NET.side = NET.role === 'host' ? 0 : 1; NET.D = mt.d;
  NET.nf = 0; NET.mine = new Map(); NET.theirs = new Map(); NET.hashes = new Map(); NET.lastHash = null; NET.desync = false;
  for (let i = 0; i < NET.D; i++) { NET.mine.set(i, 0); NET.theirs.set(i, 0); }
  NET.ack = NET.D - 1; NET.rAck = NET.D - 1; NET.rf = 0; NET.pend.clear(); NET.lastSent = '';
  NET.lastProg = performance.now(); NET.stall = 0; NET.stream = true;
  AU.init(); AU.startMusic();
  hideAll();
  startMatch({ online: true, mt });
  if (NET.botLv) { NET.bot = new AI(game.me, NET.botLv); game.me.isAI = false; }
}
function netPress(a) { NET.pend.add(a); }
function netCapture() {
  let c = 0;
  if (NET.bot) {
    NET.bot.tick(); const bi = NET.bot.inp;
    if (bi.left) c |= 1; if (bi.right) c |= 2; if (bi.down) c |= 4;
    for (const b of bi.buf) c |= IBITS[b.a] || 0; bi.buf.length = 0;
    return c;
  }
  const m = game.mode === 'fight' && !$('scrPause').classList.contains('show');
  if (m && (KB.left || TOUCH.left)) c |= 1;
  if (m && (KB.right || TOUCH.right)) c |= 2;
  if (m && (KB.down || TOUCH.down)) c |= 4;
  for (const k of NET.pend) c |= IBITS[k] || 0;
  NET.pend.clear();
  return c;
}
function netFrames(dt, now) {
  if (dt > 1000) NET.lastProg = now;
  acc += dt; if (acc > STEP * 8) acc = STEP * 8;
  let n = 0;
  while (acc >= STEP && n < 6 && game.mode === 'fight' && game.online) {
    const f = NET.nf;
    if (!NET.mine.has(f + NET.D)) NET.mine.set(f + NET.D, netCapture());
    if (!NET.theirs.has(f)) break;
    const a = NET.mine.get(f), b = NET.theirs.get(f);
    applyCode(NIN[0], NET.side === 0 ? a : b); applyCode(NIN[1], NET.side === 0 ? b : a);
    tick(); NET.nf++; acc -= STEP; n++;
    if (NET.nf % 60 === 0) netHash();
  }
  if (n > 0) NET.lastProg = now;
  NET.stall = now - NET.lastProg;
  if (NET.stall > 30000) netDrop('对手长时间没有响应，联机已断开');
}
function netHash() {
  const g = game; let h = 0;
  const mix = v => { h = (Math.imul(h ^ (v | 0), 0x9E3779B1) + 0x7F4A7C15) | 0; };
  for (const F of [g.p1, g.p2]) { mix(F.hp * 100); mix(F.x * 100); mix(F.y * 100); mix(F.vx * 100); mix(F.en * 100); mix(F.wins); mix(F.actSerial); mix(F.state.charCodeAt(0) * 31 + F.state.length); mix(F.burn * 7 + F.shock * 3 + F.paraT); mix(F.liveT); mix(F.bulkT); mix(F.boxT * 16 + Math.round(F.atkAcc * 10)); }
  mix(g.round); mix(g.timer); mix(g.ents.length); mix(FRAME);
  NET.hashes.set(NET.nf, h); NET.lastHash = [NET.nf, h];
  if (NET.hashes.size > 40) NET.hashes.delete(NET.hashes.keys().next().value);
}
function netRecv() {
  const o = oppP(); if (!o || !o.n || o.n.m !== NET.mid) return;
  const n = o.n;
  if (typeof n.a === 'number' && n.a > NET.rAck) NET.rAck = n.a;
  if (typeof n.f === 'number') NET.rf = n.f;
  if (typeof n.s === 'number' && typeof n.i === 'string') {
    const len = n.i.length >> 1;
    for (let k = 0; k < len; k++) {
      const fr = n.s + k; if (fr <= NET.ack) continue;
      if (fr !== NET.ack + 1) break;
      const c = parseInt(n.i.substr(k * 2, 2), 36);
      if (!(c >= 0 && c < 1024)) break;
      NET.theirs.set(fr, c); NET.ack = fr;
    }
  }
  if (Array.isArray(n.h) && NET.hashes.has(n.h[0]) && NET.hashes.get(n.h[0]) !== n.h[1] && !NET.desync) {
    NET.desync = true; console.warn('[net] 状态不同步 @', n.h[0]);
  }
}
function netPump(now) {
  if (!NET.role) return;
  if (NET.phase === 'joining' && now - NET.joinT > (NET.mode === 'p2p' ? 20000 : 10000)) { netDrop(NET.mode === 'p2p' ? '连不上这个房间，请确认房间号，或者换个网络再试' : '房间已关闭'); return; }
  if (!NET.room) return;
  if (NET.opp && now - NET.piT > 400) { NET.piT = now; netSet({ pi: Date.now() }); }
  if (!NET.stream) return;
  const from = NET.rAck + 1; let to = from, s = '';
  while (NET.mine.has(to) && to - from < 300) { const c = NET.mine.get(to); s += (c < 36 ? '0' : '') + c.toString(36); to++; }
  const key = from + s + '|' + NET.ack + '|' + NET.nf;
  if (key !== NET.lastSent) { NET.lastSent = key; netSet({ n: { m: NET.mid, s: from, i: s, a: NET.ack, f: NET.nf, h: NET.lastHash } }); }
  if (NET.nf % 120 === 0) {
    for (const k of NET.mine.keys()) { if (k < NET.rAck - 30) NET.mine.delete(k); else break; }
    for (const k of NET.theirs.keys()) { if (k < NET.nf - 30) NET.theirs.delete(k); else break; }
  }
}

// ---- 联机界面 ----
function showOnline() {
  if (!$('scrOnline').classList.contains('show')) show('scrOnline');
  NET.listKey = ''; netUI();
}
function netUI() {
  const scr = $('scrOnline'); if (!scr) return;
  if ($('scrResult').classList.contains('show') && game.online) {
    const o = oppP(), w = NET.phase === 'again', ow = o && o.again === NET.mid;
    $('resNote').textContent = w ? (ow ? '马上开始…' : '已邀请对手再来一局，等待对方确认…') : (ow ? '对手想再来一局！' : '');
    $('btnAgain').disabled = w;
  }
  if (!scr.classList.contains('show')) return;
  const st = $('onStatus'), P2P = NET.mode === 'p2p';
  const others = NET.peers.filter(p => !p.sameTab).length;
  if (P2P) st.textContent = NET.status === 'ready' ? '不需要账号 · 一人创建房间，把邀请链接发给朋友' : '这个浏览器不支持联机，换个浏览器试试';
  else if (NET.status === 'none') st.textContent = '当前无法联机';
  else if (NET.status !== 'ready') st.textContent = '正在连接联机服务…';
  else st.textContent = NET.conn ? `已连接 · 此页面还有 ${others} 人在线` : '正在连接联机服务…';
  st.style.color = NET.status === 'ready' && NET.conn ? '#9fe6a0' : (NET.status === 'none' ? '#ffb27a' : '#ffd23a');
  $('onNote').textContent = NET.note || '';
  const ok = NET.status === 'ready';
  $('onNo').classList.toggle('show', !ok && NET.status === 'none' && !P2P);
  scr.classList.toggle('p2p', P2P);
  $('btnJoinCode').disabled = !!NET.role || !ok; $('onCode').disabled = !!NET.role || !ok;
  const inv = $('onInvite');
  if (P2P && NET.role === 'host' && NET.code && NET.phase !== 'opening') {
    inv.style.display = '';
    if ($('onCodeShow').textContent !== NET.code) { $('onCodeShow').textContent = NET.code; $('onLink').value = inviteLink(); }
  } else inv.style.display = 'none';
  wxSync();
  if (inv.style.display === 'none') { $('btnWxOpen').style.display = 'none'; wxGuide(false); }
  $('onMain').classList.toggle('dim', !ok);
  // 我的角色
  for (const b of document.querySelectorAll('#onPick button')) { b.classList.toggle('on', b.dataset.v === SETTINGS.pc); b.disabled = !!NET.role; }
  for (const b of document.querySelectorAll('#onStage button')) b.disabled = !!NET.role;
  // 房间 / 等待状态
  const wait = $('onWait'), hb = $('btnHost');
  hb.style.display = NET.role ? 'none' : ''; hb.disabled = !ok;
  if (NET.role === 'host') {
    wait.style.display = '';
    wait.querySelector('span').textContent = NET.phase === 'opening' ? '正在创建房间…' : NET.phase === 'wait' ? (P2P ? '房间已创建，把邀请链接发给朋友…' : '房间已创建，等待对手加入…') : '对手已加入，正在测速并开始…';
  } else if (NET.role === 'guest') {
    wait.style.display = '';
    wait.querySelector('span').textContent = P2P ? `正在连接房间 ${NET.code}…` : '正在加入房间…';
  } else wait.style.display = 'none';
  // 房间列表
  const rooms = NET.peers.filter(p => !p.sameTab && p.presence && p.presence.v === PROTO && p.presence.host && typeof p.presence.host.c === 'string' && !p.presence.mt);
  const key = rooms.map(p => p.peer + p.presence.host.c + p.presence.nm + p.presence.pc).join('|') + '|' + !!NET.role + ok;
  if (key === NET.listKey) return;
  NET.listKey = key;
  const list = $('onList'); list.textContent = '';
  if (!rooms.length) {
    const e = document.createElement('div'); e.className = 'empty';
    e.textContent = ok ? '暂时没有房间。点「创建房间」，再让朋友打开这个页面进入「联机对战」。' : '连上之后，这里会显示朋友创建的房间。';
    list.appendChild(e); return;
  }
  for (const p of rooms) {
    const pr = p.presence, ch = CHARS[pr.pc] || CHARS.red;
    const row = document.createElement('div'); row.className = 'room';
    const im = document.createElement('img'); im.alt = ''; if (IMG[ch.head]) im.src = IMG[ch.head].src;
    const tx = document.createElement('div'); tx.className = 'tx';
    const b1 = document.createElement('b'); b1.textContent = cleanName(pr.nm) || '玩家';
    const s1 = document.createElement('span'); s1.textContent = `使用 ${ch.defName}` + (STAGES[pr.host.st] ? ` · ${STAGES[pr.host.st]}` : ' · 随机场地');
    tx.append(b1, s1);
    const bt = document.createElement('button'); bt.className = 'btn small'; bt.textContent = '加入';
    bt.disabled = !!NET.role;
    bt.onclick = () => { AU.init(); sfx('select'); NET.note = ''; netJoin(p.peer, pr.host.c); };
    row.append(im, tx, bt); list.appendChild(row);
  }
}

// ================= 浏览器直连（p2p 模式） =================
const ICE = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun.miwifi.com:3478' },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }
];
const peerOpts = () => Object.assign({ debug: 0, config: { iceServers: ICE } }, window.__PEERCFG || {});
const peerId = c => 'ninjaduel-' + c;
const inviteLink = () => location.origin + location.pathname + '?r=' + NET.code;
const inviteText = () => `来和我联机对打！房间号 ${NET.code}，点开链接直接进房间：`;
const IN_WX = /MicroMessenger/i.test(navigator.userAgent || '');
const BASE_TITLE = document.title;
let wxCode = null;
// 在微信里打开时：房间开着就把地址栏和标题换成邀请，这样右上角「发送给朋友」发出去的就是邀请链接
function wxSync() {
  if (!IN_WX) return;
  const code = NET.mode === 'p2p' && NET.role === 'host' && NET.code && NET.phase !== 'opening' ? NET.code : null;
  if (code === wxCode) return;
  wxCode = code;
  try { history.replaceState(null, '', location.pathname + (code ? '?r=' + code : '')); } catch (e) { /* ignore */ }
  document.title = code ? `来和我联机对打！房间号 ${code} · ${BASE_TITLE}` : BASE_TITLE;
}
let peerLib = null;
function loadPeerJS() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (!peerLib) peerLib = new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = 'peerjs.min.js';
    sc.onload = () => (window.Peer ? res(window.Peer) : rej(new Error('no Peer')));
    sc.onerror = () => { peerLib = null; rej(new Error('load failed')); };
    document.head.appendChild(sc);
  });
  return peerLib;
}
// 把一条 PeerJS 数据连接包装成和 room 一样的接口：presence / peers / onPeers
function p2pRoom(myLabel) {
  // 代号用双方的 PeerJS 编号，两边看到的一致（和 room 的 peer 标签一样）
  const R = { conn: null, my: {}, opp: null, hs: [], me: myLabel, them: '', lastRecv: 0 };
  const mk = (label, pres, me) => Object.freeze({ peer: label, by: null, isMe: me, sameTab: me, kind: 'viewer', guest: false, presence: Object.freeze(Object.assign({}, pres)), updatedAt: Date.now() });
  const list = () => Object.freeze(R.opp ? [mk(R.me, R.my, true), mk(R.them, R.opp, false)] : [mk(R.me, R.my, true)]);
  const fire = (j, l, u) => { const ps = list(); for (const h of R.hs) { try { h({ peers: ps, joined: j, left: l, updated: u }); } catch (e) { console.error(e); } } };
  R.api = {
    presence(patch) {
      for (const k in patch) { if (patch[k] === null) delete R.my[k]; else R.my[k] = patch[k]; }
      if (R.conn && R.conn.open) { try { R.conn.send({ p: patch }); } catch (e) { /* ignore */ } }
      return Promise.resolve();
    },
    peers: list,
    onPeers(fn) { R.hs.push(fn); return () => {}; },
    connected: () => !!(R.conn && R.conn.open),
    onConnection() { return () => {}; }
  };
  R.attach = conn => {
    R.conn = conn; R.them = conn.peer;
    const opened = () => { if (R.conn === conn) { try { conn.send({ p: R.my, full: true }); } catch (e) { /* ignore */ } } };
    if (conn.open) opened(); else conn.on('open', opened);
    conn.on('data', d => {
      if (R.conn === conn) R.lastRecv = performance.now();
      if (R.conn === conn && d && d.busy) { netDrop('这个房间已经在对战了，请朋友另开一个房间'); return; }
      if (R.conn !== conn || !d || typeof d !== 'object' || !d.p || typeof d.p !== 'object') return;
      const first = !R.opp;
      if (d.full || first) R.opp = {};
      for (const k in d.p) { if (d.p[k] === null) delete R.opp[k]; else R.opp[k] = d.p[k]; }
      const o = list()[1];
      fire(first ? [o] : [], [], first ? [] : [o]);
    });
    const gone = () => {
      if (R.conn !== conn) return;
      R.conn = null;
      if (R.opp) { const o = mk(R.them, R.opp, false); R.opp = null; fire([], [o], []); }
    };
    conn.on('close', gone); conn.on('error', gone);
    R.drop = () => { gone(); try { conn.close(); } catch (e) { /* ignore */ } };
  };
  return R;
}
// 心跳：每 2 秒发一次（切到后台时计时器也还会跑一阵）；15 秒收不到对方任何消息就当作对方已离开
setInterval(() => {
  const R = NET.p2p; if (!R || !R.conn || !R.conn.open) return;
  try { R.conn.send({ k: 1 }); } catch (e) { /* ignore */ }
  if (R.opp && R.lastRecv && performance.now() - R.lastRecv > 15000 && R.drop) R.drop();
}, 2000);
// 关闭或刷新页面时主动断开，对方能马上知道
window.addEventListener('pagehide', () => { if (NET.peer) { try { if (NET.p2p && NET.p2p.conn) NET.p2p.conn.close(); NET.peer.destroy(); } catch (e) { /* ignore */ } } });
function p2pClose() {
  const pe = NET.peer, R = NET.p2p;
  NET.peer = null; NET.p2p = null; NET.room = null; NET.peers = []; NET.pres = {};
  if (R && R.conn) { const c = R.conn; R.conn = null; try { c.close(); } catch (e) { /* ignore */ } }
  if (pe) setTimeout(() => { try { pe.destroy(); } catch (e) { /* ignore */ } }, 50);
}
function p2pSetup(myLabel) {
  const R = p2pRoom(myLabel);
  NET.p2p = R; NET.room = R.api; NET.pres = {}; NET.peers = R.api.peers();
  R.api.onPeers(ch => netPeers(ch));
  return R;
}
function p2pErr(pe, e) {
  if (NET.peer !== pe) return;
  const t = e && e.type;
  if (t === 'unavailable-id' && NET.role === 'host' && !NET.stream) { p2pHost(); return; }   // 房间号撞车，换一个
  const server = t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' || t === 'disconnected';
  if (server && (NET.stream || (NET.p2p && NET.p2p.conn && NET.p2p.conn.open))) return;      // 已经直连上了，配对服务器断开不影响
  netDrop(t === 'peer-unavailable' ? '找不到这个房间：房间号不对，或者房主已经离开'
    : server ? '连不上配对服务器，请检查网络后重试'
      : t === 'browser-incompatible' ? '这个浏览器不支持联机，换个浏览器试试' : '联机出错了，请重试');
}
async function p2pHost() {
  p2pClose(); netReset();
  NET.role = 'host'; NET.phase = 'opening'; NET.code = rid(5); netUI();
  let Peer;
  try { Peer = await loadPeerJS(); } catch (e) { netDrop('联机组件加载失败，请检查网络后重试'); return; }
  if (NET.role !== 'host' || NET.phase !== 'opening') return;
  const R = p2pSetup(peerId(NET.code));
  const pe = new Peer(peerId(NET.code), peerOpts()); NET.peer = pe;
  pe.on('open', () => {
    if (NET.peer !== pe) return;
    NET.phase = 'wait';
    try { sessionStorage.setItem('ndHost', NET.code); } catch (e) { /* ignore */ }
    netSet({ v: PROTO, nm: myName(), pc: SETTINGS.pc, host: { c: NET.code, st: SETTINGS.stage } });
    netUI();
  });
  pe.on('connection', conn => {
    if (NET.peer !== pe || (R.conn && R.conn.open)) {
      conn.on('open', () => { try { conn.send({ busy: 1 }); } catch (e) { /* ignore */ } setTimeout(() => { try { conn.close(); } catch (e) { /* ignore */ } }, 400); });
      return;
    }
    R.attach(conn);
  });
  pe.on('disconnected', () => { if (NET.peer === pe && !NET.stream && !pe.destroyed) setTimeout(() => { try { if (NET.peer === pe) pe.reconnect(); } catch (e) { /* ignore */ } }, 1500); });
  pe.on('error', e => p2pErr(pe, e));
}
async function p2pJoin(code) {
  code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  if (code.length < 4) { NET.note = '房间号不对，应该是 5 位字母或数字'; netUI(); return; }
  p2pClose(); netReset();
  NET.role = 'guest'; NET.code = code; NET.opp = peerId(code); NET.phase = 'joining'; NET.joinT = performance.now(); NET.note = '';
  netUI();
  let Peer;
  try { Peer = await loadPeerJS(); } catch (e) { netDrop('联机组件加载失败，请检查网络后重试'); return; }
  if (NET.role !== 'guest' || NET.code !== code) return;
  const R = p2pSetup('me');
  netSet({ v: PROTO, nm: myName(), pc: SETTINGS.pc, join: code });
  const pe = new Peer(peerOpts()); NET.peer = pe;
  pe.on('open', id => { if (NET.peer !== pe) return; R.me = id; R.attach(pe.connect(peerId(code), { reliable: true, serialization: 'json' })); });
  pe.on('error', e => p2pErr(pe, e));
}
// 「发给微信好友」：微信里 → 提示点右上角转发；手机浏览器 → 系统分享面板（里面有微信）；其它 → 复制好后去微信粘贴
function shareInvite() {
  if (IN_WX) { wxSync(); wxGuide(true); return; }
  try {
    if (navigator.share && IS_TOUCH) {
      navigator.share({ title: '忍斗·双雄对决', text: inviteText(), url: inviteLink() })
        .catch(e => { if (!e || e.name !== 'AbortError') copyInvite(true); });
      return;
    }
  } catch (e) { /* ignore */ }
  copyInvite(true);
}
function legacyCopy(str) {
  const t = document.createElement('textarea');
  t.value = str; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  document.body.appendChild(t);
  let ok = false;
  try { t.select(); t.setSelectionRange(0, str.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
  t.remove();
  return ok;
}
function copyInvite(forWx) {
  const msg = inviteText() + inviteLink(), box = $('onLink');
  const done = () => {
    NET.note = forWx ? '邀请已复制，打开微信粘贴发给好友就行' : '邀请链接已复制，发给朋友就行';
    netUI();
    if (forWx && IS_TOUCH && !IN_WX) $('btnWxOpen').style.display = '';
  };
  const manual = () => { try { box.focus(); box.select(); } catch (e) { /* ignore */ } NET.note = '请长按上面的链接手动复制'; netUI(); };
  const old = () => (legacyCopy(msg) ? done() : manual());
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(msg).then(done, old); return; }
  } catch (e) { /* ignore */ }
  old();
}
function wxGuide(on) {
  const g = $('wxGuide'); if (!g) return;
  g.classList.toggle('show', !!on);
}
