// 无浏览器联机测试：两份完整的游戏代码各跑在自己的 vm 里（虚拟时钟，不用真等），中间的网络可以设延迟 / 抖动 / 丢包。
// 两边各让一个电脑按键对打，比较两边的校验码，统计回滚、等对手、画面停住的帧。几秒钟就能跑完几分钟的对战。
// 用法：node source/tests/net_sim.js                         跑一组常见网速（不带参数）
//       node source/tests/net_sim.js '{"mode":"p2p","lat":75,"jit":30,"loss":0.05,"dur":150}'   单跑一种
//   mode：p2p（网页版的浏览器直连：按键走不排队的快通道，丢了就丢）/ room（claude.ai 实时房间：约 30 次/秒合并、按顺序到，丢包要重传）
//   a / b：两边用谁（red / gold / dark），不写是安皇对隆帝；联机不能选同一个，写一样的话加入的那边会被换掉
//   lat：单程延迟（毫秒），jit：额外随机抖动（0~jit 毫秒），loss：丢包率，spike：每 1000 条消息里几条突然多卡 0.3~1 秒，dur：对战秒数
//   表情：两边轮流把每个表情都发一遍（故意有一半落在冷却里），比两边确认过的画面里是不是同一帧冒出同一个；OPT.emo = 0 关掉；OPT.hand = 1：甲方不用电脑、按真人发表情的那条路发
// 只用来测联机同步：画面（render）换成空函数，声音没有
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.resolve(__dirname, '../src');
if (!process.argv[2]) {   // 不带参数：一组常见情况挨个跑，最后列一张表
  const { execFileSync } = require('child_process');
  const cases = [
    ['同城 Wi-Fi（来回约 30ms）', { mode: 'p2p', lat: 15, jit: 10 }], ['同国（约 80ms）', { mode: 'p2p', lat: 40, jit: 20 }],
    ['跨国（约 150ms）', { mode: 'p2p', lat: 75, jit: 30 }], ['很远（约 250ms）', { mode: 'p2p', lat: 125, jit: 50 }],
    ['约 80ms + 丢包 5%', { mode: 'p2p', lat: 40, jit: 20, loss: 0.05 }], ['约 150ms + 丢包 10%', { mode: 'p2p', lat: 75, jit: 30, loss: 0.1 }],
    ['约 80ms + 偶尔卡 0.3~1 秒', { mode: 'p2p', lat: 40, jit: 60, loss: 0.02, spike: 3 }],
    ['claude.ai 房间 约 80ms', { mode: 'room', lat: 30, jit: 20 }], ['claude.ai 房间 约 80ms + 丢包 2%', { mode: 'room', lat: 30, jit: 20, loss: 0.02 }],
    ['暗 对 隆帝 约 150ms + 丢包 10%', { mode: 'p2p', lat: 75, jit: 30, loss: 0.1, a: 'dark', b: 'red' }], ['安皇 对 暗 约 150ms', { mode: 'p2p', lat: 75, jit: 30, a: 'gold', b: 'dark' }],
    ['隆帝 对 暗 claude.ai 房间 + 丢包 2%', { mode: 'room', lat: 30, jit: 20, loss: 0.02, a: 'red', b: 'dark' }],
    ['真人发表情 约 150ms + 丢包 10%', { mode: 'p2p', lat: 75, jit: 30, loss: 0.1, a: 'dark', b: 'red', hand: 1 }]
  ];
  let bad = 0;
  console.log('网络情况 | 表情 | 不同步 | 输入延迟(帧) | 回滚次数 / 最深 | 对战中画面停住的帧（不算 K.O. 收尾）| 最长连续停住（含 K.O. 收尾）');
  for (const [name, o] of cases) {
    const d = JSON.parse(execFileSync(process.execPath, [__filename, JSON.stringify(Object.assign({ dur: 150 }, o))]).toString());
    const fz = id => Object.entries(d.why[id]).filter(([k]) => !/:ko$/.test(k)).reduce((a, [, v]) => a + v, 0);
    const fzN = Math.max(fz('A'), fz('B')), all = d.A.screenFrames;
    if (d.emoBad || d.emoKinds < d.emoN || d.mismatches || d.desync[0] || d.desync[1] || d.A.errs.length || d.B.errs.length) bad++;
    console.log(`${name} | 表情 ${d.emo} 次、${d.emoKinds}/${d.emoN} 种、对不上 ${d.emoBad} | ${d.mismatches}/${d.hashChecks} | ${d.A.D} | ${d.A.rollbacks} / ${Math.max(d.A.maxRb, d.B.maxRb)} | ${fzN}（${(100 * fzN / all).toFixed(2)}%）| ${Math.max(d.A.maxFrozenRun, d.B.maxFrozenRun)} 帧`);
  }
  if (bad) { console.log('有不同步或报错'); process.exitCode = 1; } else console.log('全部同步');
  return;
}
const OPT = Object.assign({ mode: 'room', lat: 30, jit: 20, loss: 0, dur: 120, lv: 'hell', hz: 60, spike: 0, seed: 1, emo: 1 }, JSON.parse(process.argv[2] || '{}'));
// 可复现的随机（网络用）
let rs = OPT.seed >>> 0 || 1; const R = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };
// ---- 虚拟时间调度 ----
let T = 0; const Q = []; let qid = 0;
const at = (t, fn) => { Q.push({ t, id: qid++, fn }); };
const flush = () => new Promise(r => setImmediate(r));
async function runUntil(t1) {
  for (;;) {
    let bi = -1; for (let i = 0; i < Q.length; i++) if (Q[i].t <= t1 && (bi < 0 || Q[i].t < Q[bi].t || (Q[i].t === Q[bi].t && Q[i].id < Q[bi].id))) bi = i;
    if (bi < 0) break;
    const e = Q.splice(bi, 1)[0]; T = Math.max(T, e.t); e.fn(); await flush();
  }
  T = t1;
}
function stub(name) {
  const f = function () {};
  return new Proxy(f, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return h => h === 'number' ? 0 : '';
      if (k === 'then') return undefined; if (k === 'length') return 0;
      if (k === Symbol.iterator) return function* () {};
      if (typeof k === 'symbol') return t[k];
      if (!t.__c) t.__c = {}; if (!(k in t.__c)) t.__c[k] = stub(name + '.' + String(k)); return t.__c[k];
    },
    set(t, k, v) { (t.__c || (t.__c = {}))[k] = v; return true; },
    apply() { return stub(name + '()'); }, construct() { return stub('new ' + name); }, has() { return true; }
  });
}
const code = fs.readdirSync(SRC).filter(f => /^0.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n')
  + '\n;render = function () {}; window.__TICKS = () => FRAME;'
  + (OPT.prof ? '\n;window.__P = { save: [], load: [], tick: [], redo: [] }; { const W = (f, k) => function () { const t = __hr(); const r = f.apply(this, arguments); __P[k].push(__hr() - t); return r; }; rbSave = W(rbSave, "save"); rbLoad = W(rbLoad, "load"); tick = W(tick, "tick"); rbRedo = W(rbRedo, "redo"); }' : '');
const assets = Object.fromEntries(Object.keys(JSON.parse(fs.readFileSync(path.join(SRC, '../assets/assets.json'), 'utf8'))).map(k => [k, 'x']));
function mkClient(me) {
  const raf = [];
  const room = mkRoom(me);
  const win = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {}, location: { search: '', hash: '', href: 'file:///x', protocol: 'file:', pathname: '/' }, navigator: { userAgent: 'node', maxTouchPoints: 0 }, matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, sessionStorage: { getItem: () => null, setItem() {} } };
  const ctx = Object.assign(win, {
    window: win, document: stub('document'), console: { log() {}, warn: (...a) => { C.warns.push(a.join(' ')); }, error: (...a) => { C.errs.push(a.join(' ')); } }, Math, JSON,
    Date: { now: () => 1.7e12 + T },
    setTimeout: (fn, ms) => { at(T + (ms || 0), fn); return 1; }, clearTimeout() {}, setInterval: (fn, ms) => { const r = () => { fn(); at(T + ms, r); }; at(T + ms, r); return 1; }, clearInterval() {},
    requestAnimationFrame: fn => { raf.push(fn); return 1; }, cancelAnimationFrame() {}, performance: { now: () => T },
    Image: class { constructor() { this.width = 64; this.height = 64; this.naturalWidth = 64; this.naturalHeight = 64; this.complete = true; } set src(v) { this._s = v; at(T, () => this.onload && this.onload()); } get src() { return this._s; } decode() { return Promise.resolve(); } },
    ASSETS: assets, VOICE: {}, Path2D: function () { return stub('p2d'); }, OffscreenCanvas: function () { return stub('oc'); }, ResizeObserver: function () { return { observe() {} }; },
    screen: { orientation: stub('or') }, history: { replaceState() {} }, URLSearchParams
  });
  ctx.__hr = () => Number(process.hrtime.bigint()) / 1e6;
  ctx.claude = { use: async n => (n === 'room' ? room.api : null) };
  if (OPT.lv && !(OPT.hand && me === 'A')) ctx.__NETBOT = OPT.lv;
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'game_' + me + '.js' });
  const C = { me, ctx, raf, room, warns: [], errs: [], frameMs: [] };
  return C;
}
// ---- 模拟 room / 网络 ----
const clients = {};
function mkRoom(me) {
  const peers = new Map(); let my = {}; const hs = []; let pend = null, timer = false, lastAt = 0;
  const mk = (peer, pres, isMe) => Object.freeze({ peer, by: null, isMe, sameTab: isMe, kind: 'viewer', guest: false, presence: Object.freeze(pres), updatedAt: T });
  peers.set(me, mk(me, {}, true));
  const snap = () => Object.freeze(Array.from(peers.values()));
  const deliver = (j, l, u) => { const ps = snap(); for (const h of hs) h({ peers: ps, joined: j, left: l, updated: u }); };
  const recv = (peer, pres) => { const isNew = !peers.has(peer), p = mk(peer, pres, false); peers.set(peer, p); deliver(isNew ? [p] : [], [], isNew ? [] : [p]); };
  // 一条消息发出去：算到达时间（丢包 → room 模式按 TCP 重传，后面的消息排队等它；p2p 快通道直接丢）
  const ship = (s, onlyN) => {
    const other = me === 'A' ? 'B' : 'A';
    let lat = OPT.lat + R() * OPT.jit;
    if (OPT.spike && R() < OPT.spike / 1000) lat += 300 + R() * 700;   // 偶发的网络卡顿（例如 Wi-Fi 抖一下）
    const lost = R() < OPT.loss;
    const reliable = OPT.mode === 'room' || !onlyN;
    if (lost && !reliable) { NS.dropped++; return; }
    if (lost) { lat += Math.max(200, OPT.lat * 2 + 50); NS.retrans++; }
    let t = T + lat;
    if (reliable) { if (t < lastAt) t = lastAt; lastAt = t; }
    at(t, () => clients[other].room.recv(me, JSON.parse(s)));
    NS.msgs++; NS.bytes += s.length;
  };
  const api = {
    presence(patch) {
      for (const k in patch) { if (patch[k] === null) delete my[k]; else my[k] = JSON.parse(JSON.stringify(patch[k])); }
      const s = JSON.stringify(my); peers.set(me, mk(me, JSON.parse(s), true));
      if (OPT.mode === 'room') {   // 平台约 30 次/秒合并
        pend = s; if (!timer) { timer = true; at(T + 33, () => { timer = false; ship(pend, false); }); }
      } else { const ks = Object.keys(patch); ship(s, ks.length === 1 && ks[0] === 'n'); }
      return Promise.resolve();
    },
    peers: snap,
    onPeers(fn) { hs.push(fn); at(T, () => fn({ peers: snap(), joined: snap(), left: [], updated: [] })); return () => {}; },
    connected: () => true, onConnection(fn) { at(T, () => fn(true)); return () => {}; },
    emit: () => Promise.resolve(), on: () => () => {}, join: () => Promise.reject({ code: 'not_permitted' })
  };
  return { api, recv };
}
const NS = { msgs: 0, bytes: 0, dropped: 0, retrans: 0 };
// ---- 刷新：每个客户端按自己的屏幕刷新率调用 rAF，可加“掉帧”（某一帧主线程被占用） ----
function frameLoop(C, hz, slow) {
  const iv = 1000 / hz;
  const go = () => {
    const fs = C.raf.splice(0);
    const t0 = process.hrtime.bigint();
    for (const f of fs) f(T);
    const cpu = Number(process.hrtime.bigint() - t0) / 1e6;
    C.frameMs.push(cpu);
    const L = C.ctx.__ND && C.ctx.__ND.LIVE; if (L) for (const k in L) if (Array.isArray(L[k])) L[k].length = 0;
    if (C.ctx.__ND) C.ctx.__ND.game.parts.length = 0;
    let next = iv; if (slow && R() < slow.p) next += slow.ms;   // 模拟手机偶尔慢一帧
    at(T + next, go);
  };
  at(T + iv, go);
}
(async () => {
// ---- 主流程 ----
clients.A = mkClient('A'); clients.B = mkClient('B');
await runUntil(500);
const NA = clients.A.ctx.__ND, NB = clients.B.ctx.__ND;
if (!NA || !NB) { console.log('load fail', clients.A.errs, clients.B.errs); process.exit(1); }
const DS = { A: new Map(), B: new Map() }; if (OPT.dbg) { for (const id of ['A', 'B']) clients[id].ctx.__NETCONF = (F, g, fr) => { if (F <= 400) DS[id].set(F, JSON.stringify([fr, g.round, g.timer, g.hitstop, g.vs && g.vs.t, ...[g.p1, g.p2].map(P => [P.hp, P.x, P.y, P.vx, P.state, P.en, P.actSerial])])); }; }
// 表情：看确认过的画面，第几把 : 第几帧 : 哪边 : 几号
const EM = { A: new Set(), B: new Set() }, emAt = { A: 0, B: 700 }, emI = { A: 0, B: 7 };
for (const id of ['A', 'B']) { const c = clients[id].ctx, old = c.__NETCONF; c.__NETCONF = (F, g, fr) => { if (old) old(F, g, fr); for (const P of [g.p1, g.p2]) if (P.emoT === 150) EM[id].add(c.__ND.NET.mid + ':' + F + ':' + P.side + ':' + P.emo); }; }
const emSend = id => {
  const N = clients[id].ctx.__ND, b = N.NET.bot, hand = OPT.hand && id === 'A'; if (!OPT.emo || !(b || hand) || !N.game.online || T < emAt[id]) return;
  emAt[id] = T + 1150; if (N.game.me.emoCd <= 0) emI[id]++; const e = emI[id] % N.EMOTES.length + 1; if (hand) N.NET.pendEmo = e; else b.inp.emo = e;
};
frameLoop(clients.A, OPT.hz, OPT.slowA); frameLoop(clients.B, OPT.hzB || OPT.hz, OPT.slowB);
await runUntil(1500);
NA.NET.botLv = OPT.hand ? null : OPT.lv; NB.NET.botLv = OPT.lv;
NA.SETTINGS.pc = OPT.a || 'gold'; NB.SETTINGS.pc = OPT.b || 'red'; NA.SETTINGS.stage = 'mall';
NA.netHost(); await runUntil(2500);
NB.netJoin('A', NA.NET.code);
const lockIn = () => { for (const X of [NA, NB]) if (X.NET.pk && !X.NET.pk.lock) X.pickToggle(); };   // 进房后两边都要按「就选他」
const t0 = T; let fightAt = 0;
while (T - t0 < 15000 && !(NA.game.online && NA.game.mode === 'fight' && NB.game.online && NB.game.mode === 'fight')) { await runUntil(T + 50); lockIn(); }
if (!NA.game.online) { console.log(JSON.stringify({ err: 'no start', pa: NA.NET.phase, pb: NB.NET.phase, wa: clients.A.warns.slice(0, 3), ea: clients.A.errs.slice(0, 3), eb: clients.B.errs.slice(0, 3) })); process.exit(1); }
fightAt = T;
const H = { A: new Map(), B: new Map() }, ST = { A: { max: 0, over100: 0, over400: 0 }, B: { max: 0, over100: 0, over400: 0 } };
// 画面帧：记录每次 rAF 之间“对战帧号”前进了几帧（0 = 这一帧画面没动 → 玩家看到的“卡一下”）
const DESYNC = { A: false, B: false };   // 游戏自己发现的不同步（再来一场会清零，所以这里记着）
const WHY = { A: {}, B: {} };
const VF = { A: { prev: 0, freeze: 0, freezeRun: 0, maxRun: 0, jump2: 0, n: 0 }, B: { prev: 0, freeze: 0, freezeRun: 0, maxRun: 0, jump2: 0, n: 0 } };
let rounds = 0; const TOT = { A: { rb: 0, mx: 0, w: 0, sl: 0 }, B: { rb: 0, mx: 0, w: 0, sl: 0 } };
const addTot = () => { for (const id of ['A', 'B']) { const n = clients[id].ctx.__ND.NET, t = TOT[id]; t.rb += n.rbN; t.mx = Math.max(t.mx, n.rbMax); t.w += n.waitN; t.sl += n.slowN; } };
while (T - fightAt < OPT.dur * 1000) {
  await runUntil(T + 1000 / OPT.hz);
  for (const id of ['A', 'B']) {
    const N = clients[id].ctx.__ND, n = N.NET, v = VF[id]; emSend(id);
    for (const [f, h] of n.hashes) H[id].set(n.mid + ':' + f, h);   // 要带上是哪一把：再来一场帧号会从头数，只按帧号记会拿上一把的去比这一把的
    if (n.desync) DESYNC[id] = true;
    if (N.game.mode === 'fight' && N.game.online) {
      const s = ST[id]; s.max = Math.max(s.max, n.stall);
      const d = n.nf - v.prev; v.n++;
      if (v.prev && d === 0) { const k = (n.slowN !== v.ls ? 'slow' : n.waitN !== v.lw ? 'wait:' + N.game.phase + (n.nf - n.ack > 8 ? ':ahead' : ':ko') : 'other:' + N.game.phase); WHY[id][k] = (WHY[id][k] || 0) + 1; v.freeze++; v.freezeRun++; v.maxRun = Math.max(v.maxRun, v.freezeRun); } else v.freezeRun = 0;
      if (v.prev && d >= 2) v.jump2++;
      v.prev = n.nf; v.ls = n.slowN; v.lw = n.waitN;
    }
  }
  // 结束一场就再来一场
  if (NA.game.mode === 'result' && NB.game.mode === 'result') { rounds++; addTot(); NA.netAgain(); NB.netAgain(); for (let i = 0; i < 40; i++) { await runUntil(T + 100); lockIn(); } for (const v of Object.values(VF)) v.prev = 0; }
}
addTot();
let same = 0, diff = 0;
for (const [f, h] of H.A) if (H.B.has(f)) { if (H.B.get(f) === h) same++; else diff++; }
const pct = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b.length ? +b[Math.floor(b.length * p)].toFixed(2) : 0; };
const out = { opt: OPT, nf: NA.NET.nf, hp: [NA.game.p1.hp, NA.game.p2.hp], hashChecks: same + diff, mismatches: diff, desync: [DESYNC.A, DESYNC.B], matches: rounds };
for (const id of ['A', 'B']) {
  const n = clients[id].ctx.__ND.NET, v = VF[id];
  out[id] = { D: n.D, rtt: Math.round(n.rtt), rollbacks: TOT[id].rb, maxRb: TOT[id].mx, waits: TOT[id].w, slow: TOT[id].sl, maxStall: Math.round(ST[id].max), screenFrames: v.n, frozen: v.freeze, frozenPct: +(100 * v.freeze / Math.max(1, v.n)).toFixed(2), maxFrozenRun: v.maxRun, skip2: v.jump2, cpuP50: pct(clients[id].frameMs, 0.5), cpuP99: pct(clients[id].frameMs, 0.99), cpuMax: pct(clients[id].frameMs, 0.9999), errs: clients[id].errs.slice(0, 3), warns: clients[id].warns.slice(0, 3) };
}
// 每边最后一小段可能还没确认完，只比两边都确认过的那几把 / 那些帧
const last = id => { const m = {}; for (const k of H[id].keys()) { const [a, f] = k.split(':'); m[a] = Math.max(m[a] || 0, +f); } return m; }, lA = last('A'), lB = last('B');
const cut = s => new Set([...s].filter(k => { const [a, f] = k.split(':'); return +f <= Math.min(lA[a] || 0, lB[a] || 0); })), eA = cut(EM.A), eB = cut(EM.B);
out.emo = eA.size; out.emoBad = [...eA].filter(k => !eB.has(k)).length + [...eB].filter(k => !eA.has(k)).length;
out.emoN = OPT.emo ? NA.EMOTES.length : 0; out.emoKinds = Math.min(...['0', '1'].map(s => new Set([...eA].filter(k => k.split(':')[2] === s).map(k => k.split(':')[3])).size));
out.net = NS;
if (OPT.prof) { out.prof = {}; for (const id of ['A', 'B']) { const P = clients[id].ctx.__P; out.prof[id] = {}; for (const k in P) out.prof[id][k] = { n: P[k].length, p50: pct(P[k], 0.5), p99: pct(P[k], 0.99), max: pct(P[k], 0.9999) }; } } out.why = WHY;
if (OPT.dbg) { for (let f = 1; f <= 400; f++) if (DS.A.get(f) !== DS.B.get(f)) { out.firstDiff = [f, DS.A.get(f - 1), DS.A.get(f), DS.B.get(f)]; break; } }
console.log(JSON.stringify(out));

})();
