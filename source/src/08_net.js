// ================= 联机对战 =================
// 两种传输方式，上层逻辑完全一样：
//  · claude 模式：在 claude.ai 页面里，用页面自带的 room（实时房间）功能，只用 presence（每人一份状态，平台约 30 次/秒同步）。
//  · p2p 模式：放在普通网站上时，用 PeerJS（WebRTC）让两台设备直接相连，不需要任何账号；
//    这里把这条连接包装成和 room 一样的接口（双方互发 presence 的增量）。
// 同步方式是“帧锁定”：双方各自跑同一套模拟，只交换每一帧的按键；某一帧双方的按键都到了才往前算，
// 所以两边结果完全一致。为了手感，对手按键没到时先猜着往前算，猜错了读档重算（“回滚”，见下面 rbRedo），
// 自己的按键只延后 D 帧（通常 2 帧，网络特别慢时才加大）。
const PROTO = 15;   // 2：回滚联机；3：按键码里带表情（发表情的那帧多一个字，和旧版本不互通）；4：第三个角色，进房后才选角色（见 08b_pick.js）；5：暗黑汶帝平A 不叠影痕；6：他的平A 缩短，影抓能用完美防御弹开；7：防守削弱（奥义防不住、防住技能多掉血、防守体力和破防），左右公平；8：三个新招（雷蝎尾、皮带飞膝、风火轮），焚天隆和惊雷安也能提前按下一招，火雷碰到就炸；9：惊雷安平A 和背摔重做（节奏、距离、停顿、伤害），接招和跳跃改了规矩；10：惊雷安 U 换成雷鲨；11：惊雷安奥义换成雷枪贯山；12：奥义打空，剩下的气最多留 10 点；13：跳起来躲不掉奥义；14：焚天隆奥义换成拽下夕阳；15：表情加到 14 个，按键码里表情编号从 3 位变 5 位
const NET = {
  room: null, status: 'init', conn: false, err: null, me: null, peers: [], pres: {},
  role: null, phase: 'idle', code: null, opp: null, mt: null, mid: null, note: '', pk: null,
  rtts: [], rtt: 0, piT: 0, seenPi: 0, seenPo: 0, joinT: 0,
  stream: false, side: 0, D: 6, nf: 0, mine: new Map(), theirs: new Map(), ack: -1, rAck: -1, rf: 0,
  pend: new Set(), lastProg: 0, stall: 0, lastSent: '', hashes: new Map(), lastHash: null, desync: false,
  bot: null, botLv: null, listKey: '', mode: null, peer: null, p2p: null
};
const cleanName = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 8);
const myName = () => cleanName(SETTINGS.names[SETTINGS.pc]) || CHARS[SETTINGS.pc].defName;
// 房间列表上的名字：玩家自己改过才报，没改过的是角色名，会先漏出要用谁
const roomName = () => { const n = myName(); return n === CHARS[SETTINGS.pc].defName ? null : n; };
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
      if (NET.status === 'ready' && m[1].toLowerCase() !== mine) { if (DR.shut) loadPeerJS().catch(() => {}); doorThen(() => { showOnline(); p2pJoin(m[1]); }); }   // 铁门还关着：先把联机组件下好，碰了门再进房间，免得门还没开选角色的时间就在走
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
    if (g) { NET.opp = g.peer; NET.rtts = []; NET.seenPi = NET.seenPo = 0; NET.piT = 0; hostPick(); return; }
    // 进来的人版本不一样：说清楚该谁刷新，并把连接让出来，他刷新完可以再点一次链接
    const w = NET.peers.find(p => !p.sameTab && p.presence && p.presence.v && p.presence.v !== PROTO && p.presence.join === NET.code);
    if (w) {
      NET.note = verNote(w.presence.v, '朋友'); netUI();
      if (NET.mode === 'p2p' && NET.p2p && NET.p2p.conn) { const c = NET.p2p.conn; setTimeout(() => { try { c.close(); } catch (e) { /* ignore */ } }, 300); }
    }
    return;
  }
  const o = oppP();
  if (!o) return;
  if (o.join !== NET.code) { netOppGone(); return; }
  if (NET.phase === 'pick') pickTick(performance.now());
  else if (NET.phase === 'start') { if (o.rdy === NET.mt.id) { NET.phase = 'play'; netBegin(NET.mt); } }
  else if (NET.phase === 'again') { if (o.again === NET.mid) hostPick(); }   // 再来一局也回到选人页，亮着的是上一把用的，按一下就能接着打
}
// 两边页面的版本不一样（有一边没刷新），不能对打：招式和同步方式都可能不同
const verNote = (v, who) => (v < PROTO ? `${who}的页面是旧版本，请他刷新一下再进来` : '你的页面是旧版本，请刷新一下再联机');
// k：对手最后报上来的
function hostStart(k, gc, mv) {
  const st = SETTINGS.stage === 'random' ? (Math.random() < 0.5 ? 'roof' : 'mall') : SETTINGS.stage;
  const rtt = NET.rtts.length ? NET.rtt : 220;
  const d = clamp(Math.ceil(rtt / 2 / STEP) - RB_MAX + 3, 2, 12);   // 单程延迟超出回滚能盖住的部分才加输入延迟
  NET.mt = {
    id: rid(6), seed: (Math.random() * 2147483647) | 0, g: NET.opp, d, st,
    hc: SETTINGS.pc, gc, mv,   // gc：判给对手的角色，一定和 hc 不同；mv：刚有人被换掉
    hn: myName(), gn: cleanName(k.n) || '对手'
  };
  netSet({ mt: NET.mt, sel: null, again: null });
  NET.phase = 'start';
  netUI();
}
function guestProcess() {
  const o = oppP();
  if (!o) return;
  if (!o.host || o.host.c !== NET.code) { netOppGone(); return; }
  if (o.v !== PROTO) { if (NET.phase === 'joining') netDrop(verNote(o.v, '房主')); return; }
  const mt = o.mt, S = o.sel;
  if (S && typeof S === 'object') {
    if (S.g !== NET.me) { if (NET.phase === 'joining') netDrop('这个房间已经有人了，请朋友另开一个房间'); return; }
    if ((NET.phase === 'joining' || NET.phase === 'again' || NET.phase === 'pick') && (!NET.pk || NET.pk.id !== S.id)) pickOpen(String(S.id).slice(0, 12), S.st);
    pickTick(performance.now()); return;
  }
  if (!mt || typeof mt !== 'object') return;
  if (mt.g !== NET.me) { if (NET.phase === 'joining') netDrop('这个房间已经开始对战了'); return; }
  if (mt.id !== NET.mid && NET.phase === 'pick' && !pageAway()) {   // 人还没切回来：先不开打，回来再应
    if (mt.hc === mt.gc || !CHARS[mt.hc] || !CHARS[mt.gc] || !STAGES[mt.st] || !(mt.d >= 1 && mt.d <= 30)) return;
    const safe = { id: String(mt.id).slice(0, 12), seed: mt.seed | 0, g: mt.g, d: mt.d | 0, st: mt.st, hc: mt.hc, gc: mt.gc, mv: mt.mv ? 1 : 0, hn: cleanName(mt.hn) || '对手', gn: cleanName(mt.gn) || myName() };
    pickSet(safe);
  }
}

// ---- 房间操作 ----
function netHost() {
  if (NET.mode === 'p2p') { p2pHost(); return; }
  if (!NET.room) return;
  netReset();
  NET.role = 'host'; NET.code = rid(5); NET.phase = 'wait';
  netSet({ v: PROTO, nm: roomName(), host: { c: NET.code, st: SETTINGS.stage }, join: null, mt: null, sel: null, pk: null, rdy: null, again: null, n: null });
  netUI();
}
function netJoin(peer, code) {
  if (!NET.room) return;
  netReset();
  NET.role = 'guest'; NET.code = String(code).slice(0, 12); NET.opp = peer; NET.phase = 'joining'; NET.joinT = performance.now();
  netSet({ v: PROTO, join: NET.code, nm: null, host: null, mt: null, sel: null, pk: null, rdy: null, again: null, n: null });
  netProcess(); netUI();
}
function netReset() {
  NET.role = null; NET.phase = 'idle'; NET.code = null; NET.opp = null; NET.mt = null; NET.mid = null; NET.pk = null; NET.stream = false; NET.bot = null;
  NET.rtts = []; NET.rtt = 0; NET.seenPi = NET.seenPo = 0; NET.note = ''; NET.from = null;   // from：从大厅点进来的，那个房间叫什么
}
function netLeave() {
  netReset();
  netSet({ host: null, join: null, mt: null, sel: null, pk: null, rdy: null, again: null, n: null, pi: null, po: null });
  if (NET.mode === 'p2p') p2pClose();
}
function netOppGone() {
  if (NET.role === 'host' && !NET.stream && (NET.phase === 'pick' || NET.phase === 'start')) {
    // 还没开打对手就走了：房间留着，邀请链接还能用
    NET.opp = null; NET.phase = 'wait'; NET.mt = null; NET.pk = null; netSet({ mt: null, sel: null, pk: null, pi: null, po: null });
    NET.note = '对手离开了，房间还开着，可以请他再点一次链接'; showOnline(); return;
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

// ---- 帧同步 + 回滚 ----
// 自己的按键只延后 D 帧（通常 2 帧）。对手的按键还没到的帧，先“猜”对手照旧按着方向键、不按新键，接着往前算；
// 真按键到了发现猜错，就读回那一帧的存档，用真按键把后面几帧瞬间重算一遍。最多只比确认过的帧超前 RB_MAX 帧。
// 两边最终用的都是同一份真按键，所以结果仍然完全一致；猜的只是“先显示出来的那几帧”。
const RB_MAX = 8;
let RB_ST = null;
// 招式表、角色表这些常量对象：存档时直接共用，不复制（代码里有 A === ACT.dash 这种比较）
function rbStatic() {
  if (RB_ST) return RB_ST;
  const S = new WeakSet();
  const walk = o => {
    if (!o || typeof o !== 'object' || S.has(o)) return;
    S.add(o);
    if (o instanceof Map || o instanceof Set) { for (const v of o.values()) walk(v); return; }
    for (const k of Object.keys(o)) walk(o[k]);
  };
  for (const t of [CHARS, ACT, STAGES, STANCE]) walk(t);
  return (RB_ST = S);
}
function rbClone(v, memo) {
  if (v === null || typeof v !== 'object') return v;
  const m = memo.get(v); if (m !== undefined) return m;
  if (rbStatic().has(v) || Object.isFrozen(v)) return v;
  let c;
  if (Array.isArray(v)) { c = new Array(v.length); memo.set(v, c); for (let i = 0; i < v.length; i++) c[i] = rbClone(v[i], memo); return c; }
  if (v instanceof Set) { c = new Set(); memo.set(v, c); for (const x of v) c.add(rbClone(x, memo)); return c; }
  if (v instanceof Map) { c = new Map(); memo.set(v, c); for (const [k, x] of v) c.set(k, rbClone(x, memo)); return c; }
  const pr = Object.getPrototypeOf(v);
  if (!(pr === Object.prototype || pr === null || v instanceof Fighter || v instanceof Ent || v instanceof Input || v instanceof AI)) return v;   // 图片、画布之类：只读，共用（AI 只在单机测试时出现）
  c = Object.create(pr); memo.set(v, c);
  for (const k of Object.keys(v)) c[k] = rbClone(v[k], memo);
  return c;
}
// 存档：game 上所有会被模拟改动的东西（粒子、本机设置除外）+ 帧号、编号、随机数种子、两份联机输入
const RB_SKIP = new Set(['parts', 'me', 'online', 'demo', 'paused', 'last', 'manual']);
function rbSave() {
  const g = game, memo = new Map(), s = { g: {}, FRAME, UID, rs: SRND.s, nin: null };
  for (const k of Object.keys(g)) if (!RB_SKIP.has(k) && typeof g[k] !== 'function') s.g[k] = rbClone(g[k], memo);
  s.nin = NIN.map(i => rbClone(i, memo));
  return s;
}
// 读档：两个角色和两份输入原地写回（game.me、电脑 AI 手里的引用继续有效），其余直接换成存档的副本
function rbLoad(s) {
  const g = game, memo = new Map(), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const live = [[s.g.p1, g.p1], [s.g.p2, g.p2], [s.nin[0], NIN[0]], [s.nin[1], NIN[1]]];
  for (const [a, b] of live) memo.set(a, b);
  for (const [a, b] of live) {
    for (const k of Object.keys(b)) if (!own(a, k)) delete b[k];
    for (const k of Object.keys(a)) b[k] = rbClone(a[k], memo);
  }
  for (const k of Object.keys(g)) if (!RB_SKIP.has(k) && typeof g[k] !== 'function' && !own(s.g, k)) delete g[k];
  for (const k of Object.keys(s.g)) if (k !== 'p1' && k !== 'p2') g[k] = rbClone(s.g[k], memo);
  FRAME = s.FRAME; UID = s.UID; SRND.s = s.rs;
}
// 猜对手这一帧的按键：方向键照旧（最后一帧确认过的），不按新键
const rbGuess = () => (NET.theirs.get(NET.ack) || 0) & 7;
// 算一帧：先存档，再用双方按键（对手没到就用猜的）跑 tick；返回这一帧放了哪些声音（用来判断重算后要不要补特效）
function rbStep(f) {
  NET.snaps.set(f, rbSave());
  const a = NET.mine.get(f), b = NET.theirs.has(f) ? NET.theirs.get(f) : rbGuess();
  NET.used.set(f, b);
  applyCode(NIN[0], NET.side === 0 ? a : b); applyCode(NIN[1], NET.side === 0 ? b : a);
  FXQ.sig = [];
  tick();
  const sig = FXQ.sig.join(','); FXQ.sig = null;
  NET.nf = f + 1;
  return sig;
}
// 从第 from 帧读档重算到现在。重算时的粒子 / 声音 / 特效先攒着：这一帧和原来放的声音一样就丢掉（原来已经演过），
// 不一样（比如猜错了没打中、其实打中了）才补放新出现的
function rbRedo(from) {
  const s = NET.snaps.get(from);
  if (!s) { if (!NET.desync) { NET.desync = true; console.warn('[net] 回滚存档丢失 @', from); } return; }
  const end = NET.nf;
  NET.rbN++; NET.rbMax = Math.max(NET.rbMax, end - from);
  rbLoad(s);
  for (let f = from; f < end; f++) {
    FXQ.on = true; FXQ.parts = []; FXQ.sfx = []; FXQ.fx = [];
    const sig = rbStep(f);
    FXQ.on = false;
    const old = NET.sigs.get(f);
    NET.sigs.set(f, sig);
    if (sig === old) continue;
    for (const p of FXQ.parts) game.parts.push(p);
    const had = old ? old.split(',') : [];
    for (const [n, v] of FXQ.sfx) { const i = had.indexOf(n); if (i >= 0) had.splice(i, 1); else if (n.startsWith('v:')) AU.voice(n.slice(2), v); else AU.play(n, v); }
    for (const fn of FXQ.fx) { try { fn(); } catch (e) { /* 纯画面 */ } }
  }
  FXQ.parts = []; FXQ.sfx = []; FXQ.fx = [];
}
// 能不能先猜着往前算：最多超前 RB_MAX 帧；K.O. 收尾的最后一段（可能弹出结算界面，没法重来）只按确认过的按键算
function rbCanGuess() {
  const g = game;
  if (NET.nf - NET.ack > RB_MAX) return false;
  if ((g.phase === 'ko' || g.phase === 'timeup') && g.phaseT >= 200) return false;
  return true;
}
function netBegin(mt) {
  NET.pk = null; NET.mid = mt.id; NET.side = NET.role === 'host' ? 0 : 1; NET.D = mt.d;
  NET.nf = 0; NET.mine = new Map(); NET.theirs = new Map(); NET.hashes = new Map(); NET.lastHash = null; NET.desync = false;
  NET.snaps = new Map(); NET.used = new Map(); NET.sigs = new Map(); NET.rbFrom = Infinity; NET.rbN = 0; NET.rbMax = 0; NET.confF = 0; NET.waitN = 0; NET.slowN = 0;
  for (let i = 0; i < NET.D; i++) { NET.mine.set(i, 0); NET.theirs.set(i, 0); }
  NET.ack = NET.D - 1; NET.rAck = NET.D - 1; NET.rf = 0; NET.rfAt = performance.now(); NET.lead = 0; NET.slowAt = 0; NET.pend.clear(); NET.pendEmo = 0; NET.lastSent = '';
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
    if (bi.emo) { c |= bi.emo << EMO_SHIFT; bi.emo = 0; }
    return c;
  }
  const m = game.mode === 'fight' && !$('scrPause').classList.contains('show');
  if (m && (KB.left || TOUCH.left)) c |= 1;
  if (m && (KB.right || TOUCH.right)) c |= 2;
  if (m && (KB.down || TOUCH.down)) c |= 4;
  for (const k of NET.pend) c |= IBITS[k] || 0;
  NET.pend.clear();
  if (NET.pendEmo) { c |= NET.pendEmo << EMO_SHIFT; NET.pendEmo = 0; }   // 表情跟着按键码走
  return c;
}
function netFrames(dt, now) {
  if (dt > 1000) NET.lastProg = now;
  // 1. 有猜错的帧：读档重算到现在
  const redo = NET.rbFrom < NET.nf;
  if (redo) rbRedo(NET.rbFrom);
  NET.rbFrom = Infinity;
  if (game.mode !== 'fight' || !game.online) return true;
  // 2. 两边对齐：估计对手现在跑到第几帧，自己领先 1 帧以上就每 10 帧少走一帧，让两边一样“超前”
  NET.lead = NET.nf - (NET.rf + ((now - NET.rfAt) + NET.rtt / 2) / STEP);
  acc += dt; if (acc > STEP * 8) acc = STEP * 8;
  if (NET.lead > 1 && NET.nf - NET.slowAt >= 10 && acc >= STEP) { acc -= STEP; NET.slowAt = NET.nf; NET.slowN++; }
  // 3. 往前算新的帧
  let n = 0;
  while (acc >= STEP && n < 6 && game.mode === 'fight' && game.online) {
    const f = NET.nf;
    if (!NET.mine.has(f + NET.D)) NET.mine.set(f + NET.D, netCapture());
    if (!NET.theirs.has(f) && !rbCanGuess()) { NET.waitN++; break; }
    NET.sigs.set(f, rbStep(f)); acc -= STEP; n++;
  }
  if (n > 0) NET.lastProg = now;
  NET.stall = now - NET.lastProg;
  // 4. 已经完全确认的帧：每 60 帧算一次校验码和对手比对
  netConfirm();
  // 旧存档清掉
  const old = NET.nf - RB_MAX - 6;
  for (const M of [NET.snaps, NET.used, NET.sigs]) for (const k of M.keys()) { if (k < old) M.delete(k); else break; }
  if (NET.stall > 30000) netDrop('对手长时间没有响应，联机已断开');
  return redo || n > 0 || NET.stall > 400 || game.mode !== 'fight';   // 画面有变化才需要重画（等对手时要画“等待对手…”）
}
function netConfirm() {
  const top = Math.min(NET.nf, NET.ack + 1);
  while (NET.confF < top) {
    const F = ++NET.confF, s = F === NET.nf ? null : NET.snaps.get(F);
    if (F !== NET.nf && !s) continue;
    const g = s ? s.g : game;
    if (window.__NETCONF) window.__NETCONF(F, g, s ? s.FRAME : FRAME);   // 测试用：看确认过的画面
    if (F % 60 === 0) netHash(F, g, s ? s.FRAME : FRAME);
  }
}
function netHash(F, g, frame) {
  let h = 0;
  const mix = v => { h = (Math.imul(h ^ (v | 0), 0x9E3779B1) + 0x7F4A7C15) | 0; };
  for (const P of [g.p1, g.p2]) { mix(P.hp * 100); mix(P.x * 100); mix(P.y * 100); mix(P.vx * 100); mix(P.en * 100); mix(P.wins); mix(P.actSerial); mix(P.maskT); mix(P.mark); mix(P.state.charCodeAt(0) * 31 + P.state.length); mix(P.burn * 7 + P.shock * 3 + P.paraT); mix((P.hkF + 1) * 80 + P.knF + 1); mix((P.wlH + 1) * 80 + P.wlB + 1); mix(P.gst * 100); mix(P.gImm); mix(P.bulkT); mix(P.boxT * 16 + Math.round(P.atkAcc * 10)); mix(P.emo * 1000 + P.emoT); }
  mix(g.round); mix(g.timer); mix(g.ents.length); mix(frame); mix(g.hitstop);
  mix(g.cutin ? g.cutin.t + 1 : 0); mix(g.react ? g.react.t + 1000 : 0); mix(g.vs ? g.vs.t + 1 : 0);
  NET.hashes.set(F, h); NET.lastHash = [F, h];
  if (NET.hashes.size > 40) NET.hashes.delete(NET.hashes.keys().next().value);
}
function netRecv() {
  const o = oppP(); if (!o || !o.n || o.n.m !== NET.mid) return;
  const n = o.n;
  if (typeof n.a === 'number' && n.a > NET.rAck) NET.rAck = n.a;
  if (typeof n.f === 'number' && n.f > NET.rf) { NET.rf = n.f; NET.rfAt = performance.now(); }
  if (typeof n.s === 'number' && typeof n.i === 'string') {
    // 每帧两位 36 进制；带表情的帧（码 ≥ 1024）写成「_」加三位
    for (let k = 0, at = 0; at < n.i.length; k++) {
      const w = n.i[at] === '_' ? 3 : 2, c = parseInt(n.i.substr(at + (w === 3 ? 1 : 0), w), 36);
      at += w + (w === 3 ? 1 : 0);
      const fr = n.s + k; if (fr <= NET.ack) continue;
      if (fr !== NET.ack + 1) break;
      if (!(c >= 0 && c < ((EMO_MAX + 1) << EMO_SHIFT))) break;
      NET.theirs.set(fr, c); NET.ack = fr;
      // 这一帧已经按猜的算过了，猜错了就记下来，下一次画面刷新前重算
      if (fr < NET.nf && NET.used.get(fr) !== c && fr < NET.rbFrom) NET.rbFrom = fr;
    }
  }
  if (Array.isArray(n.h) && NET.hashes.has(n.h[0]) && NET.hashes.get(n.h[0]) !== n.h[1] && !NET.desync) {
    NET.desync = true; console.warn('[net] 状态不同步 @', n.h[0]);
  }
}
function netPump(now) {
  if (!NET.role) return;
  if (NET.phase === 'joining' && now - NET.joinT > (NET.mode === 'p2p' ? 20000 : 10000)) { netDrop(NET.mode === 'p2p' ? NET.from ? `连不上${NET.from}，两边的网络可能不通，换个网络或换个房间试试` : '连不上这个房间，请确认房间号，或者换个网络再试' : '房间已关闭'); return; }
  if (!NET.room) return;
  if (NET.opp && now - NET.piT > 400) { NET.piT = now; netSet({ pi: Date.now() }); }
  pickTick(now); pickWait(now);
  if (!NET.stream) return;
  const from = NET.rAck + 1; let to = from, s = '';
  while (NET.mine.has(to) && to - from < 300) { const c = NET.mine.get(to); s += c >= 1296 ? '_' + c.toString(36).padStart(3, '0') : (c < 36 ? '0' : '') + c.toString(36); to++; }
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
    $('resNote').textContent = w ? (ow ? '马上去选角色…' : '已邀请对手再来一局，等待对方确认…') : (ow ? '对手想再来一局！' : '');
    $('btnAgain').disabled = w;
  }
  if (!scr.classList.contains('show')) return;
  const st = $('onStatus'), P2P = NET.mode === 'p2p';
  const others = NET.peers.filter(p => !p.sameTab).length;
  if (P2P) st.textContent = NET.status === 'ready' ? '不需要账号 · 看到房间点一下就进，也可以自己开一个' : '这个浏览器不支持联机，换个浏览器试试';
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
  for (const b of document.querySelectorAll('#onStage button')) b.disabled = !!NET.role;
  // 房间 / 等待状态
  const wait = $('onWait'), hb = $('btnHost');
  hb.style.display = NET.role ? 'none' : ''; hb.disabled = !ok;
  if (NET.role === 'host') {
    wait.style.display = '';
    wait.querySelector('span').textContent = NET.phase === 'opening' ? '正在创建房间…' : NET.phase === 'wait' ? (P2P ? lbWaitText() : '房间已创建，等待对手加入…') : '对手已加入…';
  } else if (NET.role === 'guest') {
    wait.style.display = '';
    wait.querySelector('span').textContent = P2P ? `正在进入${NET.from || '房间 ' + NET.code}…` : '正在加入房间…';
  } else wait.style.display = 'none';
  // 房间列表：p2p 模式的在 08c_lobby.js
  if (P2P) { lbSide(); lbDraw($('onList')); return; }
  const rooms = NET.peers.filter(p => !p.sameTab && p.presence && p.presence.v === PROTO && p.presence.host && typeof p.presence.host.c === 'string' && !p.presence.mt && !p.presence.sel);
  const odd = !rooms.length && NET.peers.find(p => !p.sameTab && p.presence && p.presence.host && p.presence.v && p.presence.v !== PROTO);
  const key = rooms.map(p => p.peer + p.presence.host.c + p.presence.nm).join('|') + '|' + !!NET.role + ok + !!odd;
  if (key === NET.listKey) return;
  NET.listKey = key;
  const list = $('onList'); list.textContent = '';
  if (!rooms.length) {
    const e = document.createElement('div'); e.className = 'empty';
    e.textContent = odd ? verNote(odd.presence.v, '朋友') : ok ? '暂时没有房间。点「创建房间」，再让朋友打开这个页面进入「联机对战」。' : '连上之后，这里会显示朋友创建的房间。';
    list.appendChild(e); return;
  }
  for (const p of rooms) {
    const pr = p.presence;
    const row = document.createElement('div'); row.className = 'room';
    const tx = document.createElement('div'); tx.className = 'tx';
    const b1 = document.createElement('b'); b1.textContent = cleanName(pr.nm) ? `${cleanName(pr.nm)}的房间` : '朋友的房间';
    const s1 = document.createElement('span'); s1.textContent = (STAGES[pr.host.st] || '随机场地') + ' · 进去后一起选角色';
    tx.append(b1, s1);
    const bt = document.createElement('button'); bt.className = 'btn small'; bt.textContent = '加入';
    bt.disabled = !!NET.role;
    bt.onclick = () => { AU.init(); sfx('select'); NET.note = ''; netJoin(p.peer, pr.host.c); };
    row.append(tx, bt); list.appendChild(row);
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
const FAST_LABEL = 'nd-fast';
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
  // fast：第二条“不排队”的通道，只走每帧按键（n）。主通道要求按顺序到，丢一个包后面的都得等它重传；
  // 按键消息每条都带着对方还没确认的全部按键，丢了下一条就补上，不用等
  const R = { conn: null, fast: null, my: {}, opp: null, hs: [], me: myLabel, them: '', lastRecv: 0 };
  const mk = (label, pres, me) => Object.freeze({ peer: label, by: null, isMe: me, sameTab: me, kind: 'viewer', guest: false, presence: Object.freeze(Object.assign({}, pres)), updatedAt: Date.now() });
  const list = () => Object.freeze(R.opp ? [mk(R.me, R.my, true), mk(R.them, R.opp, false)] : [mk(R.me, R.my, true)]);
  const fire = (j, l, u) => { const ps = list(); for (const h of R.hs) { try { h({ peers: ps, joined: j, left: l, updated: u }); } catch (e) { console.error(e); } } };
  R.api = {
    presence(patch) {
      for (const k in patch) { if (patch[k] === null) delete R.my[k]; else R.my[k] = patch[k]; }
      const ks = Object.keys(patch), ch = ks.length === 1 && ks[0] === 'n' && R.fast && R.fast.open ? R.fast : R.conn;
      if (ch && ch.open) { try { ch.send({ p: patch }); } catch (e) { /* ignore */ } }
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
      if (R.conn === conn && d && d.busy) { netDrop(NET.from ? `慢了一步，${NET.from}刚刚有人进去了` : '这个房间已经在对战了，请朋友另开一个房间'); return; }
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
  R.attachFast = fc => {
    R.fast = fc;
    fc.on('data', d => {
      if (R.fast !== fc || !R.conn || !R.opp || !d || !d.p || typeof d.p.n !== 'object') return;
      R.lastRecv = performance.now();
      R.opp.n = d.p.n;
      fire([], [], [list()[1]]);
    });
    const off = () => { if (R.fast === fc) R.fast = null; };
    fc.on('close', off); fc.on('error', off);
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
  if (R && R.fast) { const c = R.fast; R.fast = null; try { c.close(); } catch (e) { /* ignore */ } }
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
  // 房间开着等人时断了一下（手机换网络常见）：房间留着自己接回来，半分钟还接不回来才散（重连在 p2pHost 的 disconnected 里）
  if (server && NET.role === 'host' && NET.phase === 'wait' && !pe.destroyed) {
    const now = performance.now(); if (!pe.lostAt) pe.lostAt = now;
    if (now - pe.lostAt < 30000) { NET.note = '网络断了一下，正在重连，房间还留着'; netUI(); return; }
  }
  netDrop(t === 'peer-unavailable' ? NET.from ? `${NET.from}刚刚关了` : '找不到这个房间：房间号不对，或者房主已经离开'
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
    if (pe.lostAt) { pe.lostAt = 0; NET.note = ''; }
    if (NET.phase !== 'opening') { netUI(); return; }   // 断线重连回来：房间还是原来那个
    NET.phase = 'wait';
    try { sessionStorage.setItem('ndHost', NET.code); } catch (e) { /* ignore */ }
    netSet({ v: PROTO, host: { c: NET.code, st: SETTINGS.stage } });
    netUI();
  });
  // 真正连通了才算进来，谁先连通谁进：两个人同时点同一个房间时，慢的那个马上知道，不会卡住
  const take = conn => {
    if (NET.peer !== pe || (R.conn && R.conn.open)) {
      try { conn.send({ busy: 1 }); } catch (e) { /* ignore */ }
      setTimeout(() => { try { conn.close(); } catch (e) { /* ignore */ } }, 400);
      return;
    }
    R.attach(conn);
  };
  const takeFast = conn => { if (NET.peer === pe && R.conn && R.conn.peer === conn.peer) R.attachFast(conn); else setTimeout(() => { try { conn.close(); } catch (e) { /* ignore */ } }, 400); };   // 加入者开的按键通道
  pe.on('connection', conn => {
    const f = conn.label === FAST_LABEL ? takeFast : take;
    if (conn.open) f(conn); else conn.on('open', () => f(conn));
  });
  pe.on('disconnected', () => { if (NET.peer === pe && !NET.stream && !pe.destroyed) setTimeout(() => { try { if (NET.peer === pe) pe.reconnect(); } catch (e) { /* ignore */ } }, 1500); });
  pe.on('error', e => p2pErr(pe, e));
}
async function p2pJoin(code, from) {
  code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  if (code.length < 4) { NET.note = '房间号不对，应该是 5 位字母或数字'; netUI(); return; }
  p2pClose(); netReset();
  NET.role = 'guest'; NET.code = code; NET.opp = peerId(code); NET.phase = 'joining'; NET.joinT = performance.now(); NET.note = ''; NET.from = from || null;
  netUI();
  let Peer;
  try { Peer = await loadPeerJS(); } catch (e) { netDrop('联机组件加载失败，请检查网络后重试'); return; }
  if (NET.role !== 'guest' || NET.code !== code) return;
  const R = p2pSetup('me');
  netSet({ v: PROTO, join: code });
  const pe = new Peer(peerOpts()); NET.peer = pe;
  pe.on('open', id => {
    if (NET.peer !== pe) return;
    R.me = id;
    const conn = pe.connect(peerId(code), { reliable: true, serialization: 'json' });
    R.attach(conn);
    // 主通道连上后再开一条不排队的按键通道（开不了也没关系，按键照样走主通道）
    conn.on('open', () => { if (NET.peer === pe && R.conn === conn) { try { R.attachFast(pe.connect(peerId(code), { reliable: false, serialization: 'json', label: FAST_LABEL })); } catch (e) { /* ignore */ } } });
  });
  pe.on('error', e => p2pErr(pe, e));
}
// 「发给微信好友」：微信里 → 提示点右上角转发；手机浏览器 → 系统分享面板（里面有微信）；其它 → 复制好后去微信粘贴
function shareInvite() {
  if (IN_WX) { wxSync(); wxGuide(true); return; }
  try {
    if (navigator.share && IS_TOUCH) {
      navigator.share({ title: '逆天决', text: inviteText(), url: inviteLink() })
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
