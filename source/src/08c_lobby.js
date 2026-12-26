// ================= 联机大厅：别人开的房间直接看得到（只有 p2p 模式用） =================
// 没有自己的服务器，也不用账号，用的是跟「点链接进房间」一模一样的连法（PeerJS 牵线，两台设备直接连）：
//   · 约好 LB_N 个公开的「格子」编号 ninjaduel-hall-1、2、3……。公开的房间开好后，房主占住最小的空格子（被人占了服务器会说，就试下一个）。
//   · 打开联机页的人挨个去连格子：没人的，服务器马上说没有；有人的，直接连上，房主把房间号、名字、场地、版本从这条线发过来，以后有变化也从这条线说。
//   · 线断了、房主几秒没出声，房间就从列表里消失，所以关了网页、锁了屏、断了网的房间不会留下空壳。
//   · 开打以后房主把这些线都收掉，大厅不占对战的网络和性能。
// 点进房间以后和用房间号进来完全一样（p2pJoin），对战不经过这里，也不影响模拟。
// 注意：配对服务器只收真正的连线请求，拿它转发自己编的小消息会被它断线（第一版就是这样，列表一直是空的）。所以这里只用 PeerJS 正常的 connect，别改回去。
// 消息（房主 → 看的人）：{ lb: 2, c 房间号, v 版本, nm 名字（没改过就没有）, st 场地, s 0 等人 / 1 有人了, a 1 = 房主切出去了, o 1 = 看的人太多，说完就挂 }。以后改格式把 lb 加一。
const LB_N = 12, LB_VER = 2, LB_ID = 'ninjaduel-hall-', LB_LABEL = 'nd-hall';
const LB_ASK = 5000, LB_SAY = 4000, LB_TTL = 13000, LB_WAIT = 12000, LB_GAP = 150, LB_SEERS = 12;   // 隔多久问一轮、房主隔多久报一次平安、多久没声音算走了、一条线最多等多久、两次询问隔多久、房主最多同时留几条线
const LB = { kind: null, pe: null, gen: 0, open: false, openT: 0, n: 0, tried: new Set(), rooms: new Map(), asks: new Map(), seers: new Set(), q: [], qT: 0, askT: -1e9, askN: 0, first: 0, sayT: 0, busyT: 0, fails: 0, retry: 0, full: false, said: '' };
const lbCan = () => NET.mode === 'p2p' && NET.status === 'ready' && typeof RTCPeerConnection === 'function';
const lbPublic = () => SETTINGS.pub !== false;
const lbBusy = () => !!NET.opp || NET.phase !== 'wait';
const lbHang = c => { try { c.close(); } catch (e) { /* ignore */ } };

// 自己房间现在的样子
const lbMine = () => ({ lb: LB_VER, c: NET.code, v: PROTO, nm: roomName(), st: SETTINGS.stage, s: lbBusy() ? 1 : 0, a: document.hidden === true ? 1 : 0 });
function lbSay(c, m) { if (c.open) { try { c.send(m); } catch (e) { /* ignore */ } } }
function lbTell() { LB.sayT = performance.now(); const m = lbMine(); for (const c of LB.seers) lbSay(c, m); }
function lbClose() {
  const pe = LB.pe; LB.gen++;
  LB.pe = null; LB.open = false; LB.n = 0; LB.said = ''; LB.q.length = 0; LB.asks.clear(); LB.seers.clear();
  if (!pe) return;
  // 先自己一条条挂：两个房主互相看的时候，两边之间有两条线，PeerJS 的 destroy 只会挂掉一条
  try { for (const l of Object.values(pe.connections)) for (const c of l.slice()) lbHang(c); } catch (e) { /* ignore */ }
  try { pe.destroy(); } catch (e) { /* ignore */ }
}
async function lbOpen() {
  const slot = LB.kind === 'slot', gen = LB.gen; LB.retry = 0;
  if (slot) {   // 占最小的、没试过的格子
    LB.n = 0; for (let n = 1; n <= LB_N && !LB.n; n++) if (!LB.tried.has(n)) LB.n = n;
    if (!LB.n) { LB.full = true; LB.tried.clear(); LB.retry = performance.now() + 15000; netUI(); return; }   // 全满：过一会儿再看，链接和房间号照常能用
  }
  const again = () => { LB.fails++; LB.retry = performance.now() + Math.min(12000, 1500 * LB.fails + Math.random() * 1000); netUI(); };
  let Peer, pe;
  try { Peer = await loadPeerJS(); if (LB.gen !== gen || LB.pe) return; pe = new Peer(slot ? LB_ID + LB.n : 'ninjaduel-see-' + rid(12), peerOpts()); } catch (e) { if (LB.gen === gen) again(); return; }
  LB.pe = pe; LB.openT = performance.now();
  const mine = () => LB.pe === pe;
  pe.on('open', () => {
    if (!mine()) return;
    LB.open = true; LB.openT = performance.now(); LB.full = false; LB.tried.clear(); LB.retry = 0; LB.askN = 0; if (!LB.first) LB.first = performance.now();
    lbAsk(); netUI();
  });
  pe.on('connection', c => { if (mine() && slot && c.label === LB_LABEL && !lbBusy()) lbSeer(c); else lbHang(c); });
  pe.on('error', e => {
    if (!mine()) return;
    const t = e && e.type;
    if (t === 'peer-unavailable') { const m = /ninjaduel-hall-(\d+)/.exec(String(e.message || '')); if (m) lbMiss(+m[1]); return; }
    if (t === 'unavailable-id') { LB.tried.add(LB.n); lbClose(); LB.retry = performance.now() + 30; setTimeout(lbTick, 40); }   // 这一格有人了，换下一格
  });
  // 跟服务器断了：已经连着的房间不受影响，过一会儿换一条新的
  pe.on('disconnected', () => { if (!mine()) return; LB.open = false; again(); });
}
// 房主：有人来看
function lbSeer(c) {
  const t = setTimeout(() => { if (!c.open) lbHang(c); }, LB_WAIT);
  const off = () => { clearTimeout(t); LB.seers.delete(c); };
  const on = () => {
    clearTimeout(t);
    if (LB.seers.size < LB_SEERS) { LB.seers.add(c); lbSay(c, lbMine()); return; }
    lbSay(c, Object.assign(lbMine(), { o: 1 })); setTimeout(() => lbHang(c), 1500);   // 看的人太多：说一声就挂，他过一会儿再来问
  };
  c.on('close', off); c.on('error', off); if (c.open) on(); else c.on('open', on);
}
// 看的人：去连一格
function lbTry(n) {
  if (!LB.pe || !LB.open || n === LB.n || LB.asks.has(n)) return;
  let c; try { c = LB.pe.connect(LB_ID + n, { label: LB_LABEL, reliable: true, serialization: 'json' }); } catch (e) { return; }
  if (!c) return;
  const a = { c, t: performance.now(), up: false }; LB.asks.set(n, a);
  const gone = () => {
    if (LB.asks.get(n) !== a) return; LB.asks.delete(n);
    const r = LB.rooms.get(n); if (r && !r.s && !r.o) { LB.rooms.delete(n); netUI(); }   // 说过「有人了」或「待会再来」的留着，到时间自己消失
  };
  c.on('data', d => { if (LB.asks.get(n) === a) { a.t = performance.now(); a.up = true; lbGot(n, d); } });
  c.on('close', gone); c.on('error', () => { gone(); lbHang(c); });
}
function lbMiss(n) {   // 服务器说这格没人
  const a = LB.asks.get(n); if (!a || a.c.open) return;
  LB.asks.delete(n); lbHang(a.c);
  if (LB.rooms.delete(n)) netUI();
}
function lbGot(n, p) {
  const now = performance.now(), old = LB.rooms.get(n);
  if (!p || typeof p !== 'object' || p.lb !== LB_VER) return;
  if (typeof p.c !== 'string' || !/^[a-z0-9]{4,8}$/.test(p.c) || !Number.isInteger(p.v)) return;
  // 别人发来的都当成不可信：只留认识的几样，名字照样清理
  LB.rooms.set(n, { n, c: p.c, v: p.v, nm: cleanName(typeof p.nm === 'string' ? p.nm : ''), st: typeof p.st === 'string' && Object.prototype.hasOwnProperty.call(STAGES, p.st) ? p.st : '', s: p.s ? 1 : 0, a: p.a ? 1 : 0, o: p.o ? 1 : 0, t: now, born: old && old.c === p.c ? old.born : now });
  netUI();
}
// 问一轮：连着的不用再问；平时只问前面有人的格子再多三格（房主总是占最小的空格），每六轮把全部问一遍。一格一格隔开问，不一下子全涌过去
function lbAsk() {
  LB.askT = performance.now();
  const top = LB.askN % 6 === 1 ? LB_N : Math.min(LB_N, Math.max(0, ...LB.rooms.keys(), LB.n) + 3); LB.askN++;
  LB.q.length = 0; for (let n = 1; n <= top; n++) if (n !== LB.n && !LB.asks.has(n)) LB.q.push(n);
  lbNext();
}
function lbNext() {
  if (LB.qT || !LB.q.length) return;
  lbTry(LB.q.shift());
  LB.qT = setTimeout(() => { LB.qT = 0; lbNext(); }, LB_GAP);
}
function lbLooking() { return $('scrOnline').classList.contains('show') && (!NET.role || (NET.role === 'host' && !lbBusy())) && document.hidden !== true; }
function lbTick() {
  const now = performance.now(), look = lbCan() && lbLooking();
  // 有人进来了：再留一秒多，告诉大家「有人了」，然后全部收掉
  if (NET.role !== 'host' || !lbBusy()) LB.busyT = 0; else if (!LB.busyT) LB.busyT = now;
  const host = lbCan() && NET.role === 'host' && NET.phase !== 'opening' && lbPublic() && NET.peer && (!LB.busyT || (LB.kind === 'slot' && now - LB.busyT < 1500));
  const kind = host ? 'slot' : look ? 'see' : null;
  if (kind !== LB.kind) {
    lbClose(); LB.kind = kind; LB.fails = 0; LB.full = false; LB.tried.clear(); LB.retry = 0; LB.askN = 0;
    if (!look) LB.first = 0;
    if (kind) lbOpen();
  }
  if (!kind) return;
  if (LB.retry && now >= LB.retry) { lbClose(); lbOpen(); }
  if (LB.pe && !LB.open && !LB.retry && now - LB.openT > 12000) { lbClose(); LB.fails++; LB.retry = now + 1500; }   // 一直连不上：重来
  if (LB.open && LB.fails && now - LB.openT > 6000) LB.fails = 0;   // 站稳了才算好
  for (const [n, a] of LB.asks) if (now - a.t > (a.up ? LB_TTL : LB_WAIT)) { LB.asks.delete(n); lbHang(a.c); }   // 接不通的、接通了不出声的（房主断电、锁屏、两边网络连不起来）：挂掉，下一轮再问
  if (look && LB.open && now - LB.askT > LB_ASK) lbAsk();
  if (LB.kind === 'slot' && LB.pe) { const k = JSON.stringify(lbMine()); if (k !== LB.said || now - LB.sayT > LB_SAY) { LB.said = k; lbTell(); } }
  lbPrune(now);
}
function lbPrune(now) {
  let ch = false;
  if (lbLooking()) for (const [n, r] of LB.rooms) if (now - r.t > LB_TTL) { LB.rooms.delete(n); ch = true; }
  const m = lbMood(); if (m !== LB.mood) { LB.mood = m; ch = true; }
  if (ch) netUI();
}
const lbMood = () => (LB.fails >= 2 && !LB.open ? 'err' : LB.first && performance.now() - LB.first > 2500 ? 'ok' : 'find');
setInterval(lbTick, 400);
document.addEventListener('visibilitychange', () => {
  if (document.hidden === true) { if (LB.kind === 'slot') lbTell(); return; }
  LB.askT = -1e9; if (LB.retry) LB.retry = 1; lbTick();
});
window.addEventListener('pagehide', () => { lbClose(); LB.kind = null; });

// ---- 画列表 ----
// 能进的在前，正在打的、版本不同的在后面（看得到，但点不了，写明原因）
function lbRooms() {
  const now = performance.now(), seen = new Set([NET.role === 'host' ? NET.code : '']), out = [];
  for (const r of [...LB.rooms.values()].sort((a, b) => a.born - b.born)) {
    if (seen.has(r.c) || (now - r.t > LB_TTL && lbLooking())) continue; seen.add(r.c);
    out.push(Object.assign({ no: r.v !== PROTO ? 'v' : r.s ? 's' : '' }, r));
  }
  return out.sort((a, b) => !!a.no - !!b.no);
}
const lbName = r => (r.nm ? `${r.nm}的房间` : `房间 ${r.c}`);
function lbDraw(list) {
  const rs = lbRooms(), mood = lbMood(), host = NET.role === 'host', stuck = !!NET.role && !(host && NET.phase === 'wait');
  const key = 'lb|' + rs.map(r => [r.c, r.nm, r.st, r.no, r.v, r.a].join()).join('|') + '|' + mood + stuck + host;
  if (key === NET.listKey) return; NET.listKey = key;
  const top = list.scrollTop; list.textContent = '';
  if (!rs.length) {
    const e = document.createElement('div'); e.className = 'empty';
    e.textContent = mood === 'err' ? '暂时看不到别人的房间，正在重试。用房间号照常能进。' : mood === 'find' ? '正在找房间…' : host ? '现在没有别人开的房间。有人开了，会自己出现在这里。' : '现在没有人开房间。你先开一个，别人打开联机就看得到。';
    list.appendChild(e); return;
  }
  for (const r of rs) {
    const row = document.createElement('button'); row.className = 'room lb' + (r.no ? ' no' : ''); row.disabled = !!r.no || stuck; row.dataset.c = r.c;
    const tx = document.createElement('span'); tx.className = 'tx';
    const b = document.createElement('b'), s = document.createElement('span'), go = document.createElement('i');
    b.textContent = lbName(r);
    s.textContent = r.no === 'v' ? (r.v < PROTO ? '他的页面是旧版本，要他刷新才能一起打' : '你的页面是旧版本，刷新一下就能进') : (STAGES[r.st] || '随机场地') + (r.no ? '' : r.a ? ' · 房主切出去了，可能要等一下' : '');
    go.textContent = r.no === 'v' ? '版本不同' : r.no ? '对战中' : '进入';
    tx.append(b, s); row.append(tx, go);
    row.onclick = () => { AU.init(); sfx('select'); p2pJoin(r.c, lbName(r)); };
    list.appendChild(row);
  }
  list.scrollTop = top;
}
// 左边：公开 / 只给朋友，等人时也能改
function lbSide() {
  const pub = lbPublic(); $('scrOnline').classList.toggle('hosting', NET.role === 'host');   // 开了房间就收起说明，手机上放得下
  for (const b of document.querySelectorAll('#onPub button')) { b.classList.toggle('on', (b.dataset.v === '1') === pub); b.disabled = !!NET.role && !(NET.role === 'host' && NET.phase === 'wait'); }
}
function lbWaitText() {
  if (!lbPublic()) return '等朋友进来，别人看不到这个房间';
  return LB.full ? '现在房间太多了，先用链接邀请朋友' : LB.kind === 'slot' && LB.open ? '别人看得到你的房间了，等人进来' : '正在让别人看到你的房间';
}
function lbBind() {
  for (const b of document.querySelectorAll('#onPub button')) b.onclick = () => { SETTINGS.pub = b.dataset.v === '1'; saveSettings(); sfx('select'); lbTick(); netUI(); };
}
