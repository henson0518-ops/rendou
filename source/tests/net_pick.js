// 无浏览器测试：进房后一起选角色（08b_pick.js）。两份完整的游戏各跑在自己的 vm 里，虚拟时钟，几秒钟跑完所有情况。
// 两种联机都测：p2p（假的 PeerJS，主通道按顺序到、按键通道会丢）和 room（claude.ai 实时房间，约 30 次/秒合并）。
// 每种情况都看：两边是不是同一对角色、同一颗种子、同一个场地，开打后 3 秒的校验码一不一样。
// 用法：node source/tests/net_pick.js [只跑名字里带这个字的情况]
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.resolve(__dirname, '../src');
// OLD=旧版本的 source/src 文件夹：「旧版本」那两种情况改用真的旧代码来测；不给就用现在的代码改个版本号
const rd = d => fs.readdirSync(d).filter(f => /^0.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('\n'), CODE = rd(SRC);
const TAIL = '\n;render = function () {}; drawSelect = function () {};';
const ASSETS = Object.fromEntries(Object.keys(JSON.parse(fs.readFileSync(path.join(SRC, '../assets/assets.json'), 'utf8'))).map(k => [k, 'x']));
const NOW = +/const PROTO = (\d+)/.exec(CODE)[1];   // 现在的版本号：测试里的「旧版本」「更新的版本」跟着它走
const SCRIPT = {}; const script = proto => SCRIPT[proto || 0] || (SCRIPT[proto || 0] = new vm.Script((proto && process.env.OLD ? rd(process.env.OLD) : proto ? CODE.replace(/const PROTO = \d+/, 'const PROTO = ' + proto) : CODE) + TAIL, { filename: 'game.js' }));
function stub() {
  const f = function () {}, c = {};
  return new Proxy(f, {
    get(t, k) { if (k === Symbol.toPrimitive) return h => h === 'number' ? 0 : ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (k === Symbol.iterator) return function* () {}; if (typeof k === 'symbol') return t[k]; if (!(k in c)) c[k] = stub(); return c[k]; },
    set(t, k, v) { c[k] = v; return true; }, apply() { return stub(); }, construct() { return stub(); }, has() { return true; }
  });
}
const flush = () => new Promise(r => setImmediate(r));
function world(o) {
  let rs = o.seed || 12345; const R = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };
  const W = { T: 0, Q: [], C: {}, last: {} }; let qid = 0;
  const at = (t, fn, who) => { const e = { t, id: qid++, fn, who }; W.Q.push(e); return e.id; };
  // 手机把网页整个冻住（frozen）时：它的计时器、画面、收到的消息都先攒着，回来再处理
  W.run = async ms => {
    const end = W.T + ms;
    for (;;) {
      let b = null; for (const e of W.Q) { if (e.t > end || (e.who && W.C[e.who].frozen)) continue; if (!b || e.t < b.t || (e.t === b.t && e.id < b.id)) b = e; }
      if (!b) break;
      W.Q.splice(W.Q.indexOf(b), 1); W.T = Math.max(W.T, b.t); b.fn(); await flush();
    }
    W.T = end;
  };
  W.until = async (f, ms) => { const e = W.T + ms; while (W.T < e && !f()) await W.run(50); return !!f(); };
  // 一条消息：按顺序到的通道丢了要重传、后面的排队；不排队的通道丢了就丢
  W.ship = (from, to, fn, fast) => {
    let lat = o.lat + R() * o.jit; if (R() < o.loss) { if (fast) return; lat += Math.max(200, o.lat * 2 + 50); }
    let t = W.T + lat; if (!fast) { const k = from + to; t = Math.max(t, W.last[k] || 0); W.last[k] = t; }
    at(t, fn, to);
  };
  const em = x => { const h = {}; x.on = (k, f) => { (h[k] = h[k] || []).push(f); return x; }; x.fire = (k, ...a) => { for (const f of h[k] || []) f(...a); }; return x; };
  W.peers = {};
  W.add = (me, { proto, link } = {}) => {
    const C = W.C[me] = { me, raf: [], errs: [], warns: [], frozen: false, vis: [], rec: null };
    // —— 假 PeerJS ——
    const mkConn = (peer, label) => em({ peer, label, open: false, dataChannel: {} });
    const wire = (a, A, b, B, fast) => { for (const [x, X, y, Y] of [[a, A, b, B], [b, B, a, A]]) {
      x.send = d => { if (!x.open) return; const s = JSON.stringify(d); W.ship(X, Y, () => { if (y.open) y.fire('data', JSON.parse(s)); }, fast); };
      x.close = () => { if (!x.open) return; x.open = false; x.fire('close'); W.ship(X, Y, () => { if (y.open) { y.open = false; y.fire('close'); } }, false); }; } };
    const Peer = function (id) {
      if (typeof id !== 'string') id = 'guest-' + me; em(this); this.id = id; W.peers[id] = { p: this, me };
      at(W.T + 100, () => this.fire('open', id), me);
      this.connect = (to, op) => {
        const T0 = W.peers[to], a = mkConn(to, op.label), fast = op.reliable === false;
        if (!T0) { at(W.T + 200, () => this.fire('error', { type: 'peer-unavailable' }), me); a.close = a.send = () => {}; return a; }
        const b = mkConn(id, op.label); wire(a, me, b, T0.me, fast);
        W.ship(me, T0.me, () => { W.ship(T0.me, me, () => { a.open = true; a.fire('open'); }, false); b.open = true; T0.p.fire('connection', b); b.fire('open'); }, false);
        return a;
      };
      this.destroy = () => { if (W.peers[id] && W.peers[id].p === this) delete W.peers[id]; }; this.reconnect = () => {};
    };
    // —— 假 room ——
    const ps = new Map(), hs = []; let my = {}, timer = false;
    const mk = (p, pres, s) => Object.freeze({ peer: p, by: null, isMe: s, sameTab: s, kind: 'viewer', guest: false, presence: Object.freeze(pres) });
    ps.set(me, mk(me, {}, true)); const snap = () => Object.freeze([...ps.values()]);
    C.roomRecv = (p, pres) => { if (!pres) { const x = ps.get(p); ps.delete(p); for (const h of hs) h({ peers: snap(), joined: [], left: [x], updated: [] }); return; } const n = !ps.has(p), x = mk(p, pres, false); ps.set(p, x); for (const h of hs) h({ peers: snap(), joined: n ? [x] : [], left: [], updated: n ? [] : [x] }); };
    const room = {
      presence(d) { for (const k in d) { if (d[k] === null) delete my[k]; else my[k] = JSON.parse(JSON.stringify(d[k])); } ps.set(me, mk(me, JSON.parse(JSON.stringify(my)), true));
        if (!timer) { timer = true; at(W.T + 33, () => { timer = false; const s = JSON.stringify(my); for (const q of Object.keys(W.C)) if (q !== me && W.C[q].room) W.ship(me, q, () => W.C[q].roomRecv(me, JSON.parse(s))); }, me); } return Promise.resolve(); },
      peers: snap, onPeers(fn) { hs.push(fn); at(W.T, () => fn({ peers: snap(), joined: snap(), left: [], updated: [] }), me); return () => {}; }, connected: () => true, onConnection(fn) { at(W.T, () => fn(true), me); return () => {}; }
    };
    C.room = o.mode === 'room'; C.now = () => my; if (C.room) for (const q of Object.keys(W.C)) if (q !== me && W.C[q].room) W.ship(q, me, () => C.roomRecv(q, JSON.parse(JSON.stringify(W.C[q].now()))));
    const doc = stub(); doc.hidden = false; doc.title = ''; doc.addEventListener = (k, f) => { if (k === 'visibilitychange') C.vis.push(f); };
    const win = { innerWidth: 844, innerHeight: 390, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {}, location: { search: link ? '?r=' + link : '', hash: '', href: 'https://x/', origin: 'https://x', protocol: 'https:', pathname: '/' }, navigator: { userAgent: 'node', maxTouchPoints: 0 }, matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} } };
    const ctx = Object.assign(win, { window: win, document: doc, console: { log() {}, warn: (...a) => C.warns.push(a.join(' ')), error: (...a) => C.errs.push(a.map(x => (x && x.stack) || x).join(' ')) }, Math, JSON, Date: { now: () => 1.7e12 + W.T + (me === 'B' ? 5e6 : 0) },   // 两台手机的时钟差很多也不能有影响
      setTimeout: (fn, ms) => at(W.T + (ms || 0), fn, me), clearTimeout() {}, setInterval: (fn, ms) => { const r = () => { fn(); at(W.T + ms, r, me); }; at(W.T + ms, r, me); return 1; }, clearInterval() {},
      requestAnimationFrame: fn => { C.raf.push(fn); return 1; }, cancelAnimationFrame() {}, performance: { now: () => W.T },
      Image: class { constructor() { this.width = this.height = this.naturalWidth = this.naturalHeight = 64; this.complete = true; } set src(v) { at(W.T, () => this.onload && this.onload(), me); } decode() { return Promise.resolve(); } },
      ASSETS, VOICE: {}, Path2D: function () { return stub(); }, OffscreenCanvas: function () { return stub(); }, ResizeObserver: function () { return { observe() {} }; }, screen: { orientation: stub() }, history: { replaceState() {} }, URLSearchParams });
    if (o.mode === 'room') ctx.claude = { use: async n => (n === 'room' ? room : null) }; else { ctx.Peer = Peer; ctx.RTCPeerConnection = function () {}; }
    vm.createContext(ctx); script(proto).runInContext(ctx); C.ctx = ctx;
    // 屏幕刷新：页面切到后台（hidden）时浏览器不再叫 rAF
    const hz = me === 'B' ? 1000 / 90 : 1000 / 60, go = () => { if (!doc.hidden) { const f = C.raf.splice(0); try { for (const g of f) g(W.T); } catch (e) { C.errs.push(e.stack); } if (C.ctx.__ND) C.ctx.__ND.game.parts.length = 0; if (C.ctx.__ND && C.ctx.__ND.NET.pk && C.ctx.__ND.pickView) { const v = C.ctx.__ND.pickView(), s = v.me.id + '/' + v.op.id; if (s !== C.view) { C.view = s; C.viewAt = W.T; } C.viewEnd = W.T; C.locks = [v.me.lock, v.op.lock];
      // 任何时候都不能：同一个人看到两边都定了同一个；或者两边各自以为自己拿到同一个
      C.mine = v.me.lock ? v.me.id : null; const O = W.C[me === 'A' ? 'B' : 'A'];
      if (v.me.lock && v.op.lock && v.me.id === v.op.id) W.clash = me + ' 看到两边都定了 ' + v.me.id;
      if (C.mine && O && O.mine === C.mine && O.net && O.net.pk && !O.frozen) W.clash = '两边都以为自己拿到 ' + C.mine;
      const n = C.ctx.__ND.NET.pk.note; if (n && n.text !== C.note) { C.note = n.text; C.noteAt = W.T; }
    } else { C.mine = null; } } at(W.T + hz, go, me); }; at(W.T + hz, go, me);
    // 切出去 / 切回来；freeze = 连消息和计时器都停（苹果手机），不 freeze = 消息照收（安卓）
    C.hide = (h, freeze) => { if (!h) C.frozen = false; doc.hidden = h; for (const f of C.vis) f(); if (h && freeze) at(W.T + 5, () => { C.frozen = true; }); };
    Object.defineProperty(C, 'N', { get: () => ctx.__ND }); Object.defineProperty(C, 'net', { get: () => ctx.__ND.NET });
    C.pick = id => { const ok = ctx.__ND.pickChoose(id); if (ok) C.want = id; return ok; };   // 等于点了那张人物卡；want：他自己最后想要的
    return C;
  };
  W.gone = me => { delete W.C[me].room; const C = W.C[me]; C.frozen = true; for (const q of Object.keys(W.C)) if (q !== me) { if (o.mode === 'room') W.C[q].roomRecv(me, null); } };
  return W;
}
const left = (W, C) => C.net.pk && C.net.pk.on ? C.net.pk.end - W.T : NaN;
let bad = 0, cnt = 0; const ONLY = process.argv[2];
async function setup(o, B = {}) {   // 房主开好房，朋友点链接（room 模式是在列表里点加入）
  const W = world(Object.assign({ lat: 40, jit: 20, loss: 0 }, o)), A = W.add('A', { proto: B.host });
  await W.run(1600); A.N.SETTINGS.pc = o.hc || 'red'; A.N.SETTINGS.stage = o.st || 'mall'; A.N.netHost(); await W.run(600);
  if (B.before) B.before(A);
  const b = W.add('B', { link: o.mode === 'p2p' ? A.net.code : null, proto: B.proto });
  await W.until(() => b.N, 3000); b.N.SETTINGS.pc = o.gc || 'gold'; A.want = A.N.SETTINGS.pc; b.want = b.N.SETTINGS.pc;
  if (o.mode === 'room') { await W.run(1200); b.N.netJoin('A', A.net.code); }
  return { W, A, B: b };
}
const both = (A, B, ph) => () => A.net.phase === ph && B.net.phase === ph;
async function same(W, A, B, want, ms) {   // 等开打，再打 3 秒，比两边
  if (!await W.until(() => A.N.game.online && B.N.game.online && A.N.game.mode === 'fight' && B.N.game.mode === 'fight' && A.net.mid === B.net.mid, ms || 4000)) return `没开打（${A.net.phase} / ${B.net.phase}，${A.net.note} / ${B.net.note}）`;
  W.T0 = W.T; const m = x => JSON.stringify([x.net.mt.hc, x.net.mt.gc, x.net.mt.st, x.net.mt.seed, x.net.mt.d]);
  if (m(A) !== m(B)) return `两边不一样 ${m(A)} ${m(B)}`;
  const got = A.net.mt.hc + '/' + A.net.mt.gc; if (want && got !== want) return `应该是 ${want}，实际 ${got}`;
  // 开打前最后看到的双方，要和真正开打的一样，而且停住让人看清楚（切出去的那边屏幕是黑的，不算停多久）
  const hc = A.net.mt.hc, gc = A.net.mt.gc;
  if (A.view !== hc + '/' + gc || B.view !== gc + '/' + hc) return `最后看到的不对：房主 ${A.view} 朋友 ${B.view}，开打 ${hc}/${gc}`;
  if (W.clash) return W.clash; if (hc === gc) return '两个人同一个角色 ' + hc;
  // 被换掉的人，开打前一定看过提醒，而且看了够久
  for (const [C, id] of [[A, hc], [B, gc]]) if (C.want && C.want !== id && !(C.note && C.viewEnd - C.noteAt > 1200)) return `${C.me} 想要 ${C.want} 变成 ${id}，没说清楚（${C.note}，${C.viewEnd - C.noteAt | 0} 毫秒）`;
  if (!A.locks[1] || !B.locks[1]) return '开打前没看到对方已定'; if (B.viewEnd - B.viewAt < 700 || A.viewEnd - A.viewAt < 700) return `最后只停了 ${A.viewEnd - A.viewAt | 0} / ${B.viewEnd - B.viewAt | 0} 毫秒`;
  A.net.botLv = B.net.botLv = 'hell'; let n = 0;
  for (let i = 0; i < 5 && (!i || n < 3); i++) { await W.run(3000); n = 0; for (const [f, h] of A.net.hashes) if (B.net.hashes.has(f)) { n++; if (B.net.hashes.get(f) !== h) return '不同步 @' + f; } }
  return n >= 2 && !A.net.desync && !B.net.desync ? '' : `没比到校验码 ${n}`;
}
async function T(name, o, fn, B) {
  if (ONLY && !name.includes(ONLY)) return;
  for (const mode of o.mode ? [o.mode] : ['p2p', 'room']) {
    let r; try { const S = await setup(Object.assign({}, o, { mode }), B); r = await fn(S) || ''; const e = [...S.A.errs, ...S.B.errs, ...S.A.warns, ...S.B.warns]; if (!r && e.length) r = '报错 ' + e[0].slice(0, 300); } catch (e) { r = e.stack; }
    cnt++; if (r) bad++; console.log((r ? 'FAIL ' : 'ok   ') + mode.padEnd(5) + name + (r ? '  → ' + r : ''));
  }
}
(async () => {
  const slow = { lat: 250, jit: 200, loss: 0.1 };
  await T('两边都选好，提早开打', {}, async ({ W, A, B }) => {
    if (!await W.until(both(A, B, 'pick'), 4000)) return '没进选人页 ' + [A.net.phase, A.net.note, B.net.phase, B.net.note, B.net.mode, B.net.code, ...A.errs, ...B.errs]; await W.run(2000);
    if (Math.abs(left(W, A) - left(W, B)) > 80) return `两边倒数差 ${left(W, A) - left(W, B)}`;
    B.pick('dark'); B.N.pickToggle(); await W.run(1000); if (A.N.game.online) return '一个人选好就开打了';
    A.N.pickToggle(); const t = W.T, r = await same(W, A, B, 'red/dark'); return r || (W.T0 - t > 2000 ? '开打太慢' : '');
  });
  await T('谁都没按，时间到用亮着的', { gc: 'dark' }, async ({ W, A, B }) => {
    await W.until(both(A, B, 'pick'), 4000); const t = W.T; const r = await same(W, A, B, 'red/dark', 18000); const s = (W.T0 - t) / 1000; return r || (s < 14.5 || s > 16.5 ? `等了 ${s} 秒` : '');
  });
  await T('一个选好，另一个一直不按', {}, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); await W.run(1500); A.pick('dark'); A.N.pickToggle(); return same(W, A, B, 'dark/gold', 18000); });
  await T('最后一刻两边一起换人', {}, async ({ W, A, B }) => {
    await W.until(() => left(W, B) > 0, 4000); await W.run(left(W, B) - 40); B.pick('dark'); await W.run(20); A.pick('gold'); return same(W, A, B, 'gold/dark', 5000);
  });
  await T('最后一刻换人，网很慢', slow, async ({ W, A, B }) => {
    await W.until(() => left(W, B) > 0, 8000); await W.run(left(W, B) - 60); B.pick('dark'); await W.run(30); const w = B.N.SETTINGS.pc; const r = await same(W, A, B, null, 8000); return r || (A.net.mt.gc !== w ? `对手亮着 ${w}，开打却是 ${A.net.mt.gc}` : '');
  });
  // —— 不能选同一个 ——
  const ready = async (W, A, B, ms = 800) => { await W.until(() => left(W, B) > 0 && left(W, A) > 0, 9000); await W.run(ms); };
  for (const [nm, F, S] of [['房主', 'A', 'B'], ['朋友', 'B', 'A']]) {
    await T(`${nm}先选定，另一个正亮着它：马上换开、说清楚、点不下去`, {}, async ({ W, A, B }) => {
      const f = W.C[F], x = W.C[S]; await ready(W, A, B); A.pick('dark'); B.pick('dark'); await W.run(300); f.N.pickToggle(); await W.run(400);
      const v = x.N.pickView(); if (v.me.id === 'dark' || !v.op.taken || v.op.id !== 'dark') return '另一边没换开 ' + JSON.stringify(v); if (!/对手先选/.test(x.note)) return '没提醒 ' + x.note;
      if (!f.N.pickView().me.lock) return '先选的没拿到'; if (x.pick('dark')) return '被选了还点得下去'; x.pick('red'); await W.run(200); x.N.pickToggle(); return same(W, A, B, F === 'A' ? 'dark/red' : 'red/dark');
    });
    await T(`差不多同时按同一个，${nm}早 40 毫秒`, {}, async ({ W, A, B }) => {
      const f = W.C[F], x = W.C[S]; await ready(W, A, B, 2500); A.pick('dark'); B.pick('dark'); await W.run(400); f.N.pickToggle(); await W.run(40); if (x.net.pk.lock || x.N.SETTINGS.pc !== 'dark') return '测试没撞上'; x.N.pickToggle(); await W.run(600);
      if (f.N.pickView().me.id !== 'dark' || !f.N.pickView().me.lock) return '先按的没拿到'; if (x.net.pk.lock) return '后按的还锁着'; x.N.pickToggle(); return same(W, A, B, F === 'A' ? 'dark/red' : 'red/dark').then(r => r && /应该是/.test(r) ? '' : r);
    });
    await T(`时间到两个人亮着同一个，${nm}先亮着的`, { hc: 'red', gc: 'gold' }, async ({ W, A, B }) => {
      const f = W.C[F], x = W.C[S]; await ready(W, A, B, 3000); f.pick('dark'); await W.run(2000); x.pick('dark'); const r = await same(W, A, B, F === 'A' ? 'dark/gold' : 'red/dark', 20000); return r || (/时间到/.test(x.note) ? '' : '没说清楚 ' + x.note);
    });
    await T(`${nm}反悔，放开的那个对手能选`, {}, async ({ W, A, B }) => {
      const f = W.C[F], x = W.C[S]; await ready(W, A, B); f.pick('dark'); f.N.pickToggle(); await W.run(500); if (x.pick('dark')) return '还没放开就点得下去'; f.N.pickToggle(); await W.run(300); if (!x.pick('dark')) return '放开了还点不下去'; x.N.pickToggle(); await W.run(500);
      if (f.N.SETTINGS.pc === 'dark') return '没换开'; f.N.pickToggle(); return same(W, A, B, null);
    });
  }
  await T('一进来就亮着同一个，谁都没按', { hc: 'dark', gc: 'dark' }, async ({ W, A, B }) => { await ready(W, A, B); return same(W, A, B, 'dark/red', 20000); });
  await T('最后一刻两边一起换到同一个', {}, async ({ W, A, B }) => { await ready(W, A, B, 1000); await W.run(left(W, B) - 60); B.pick('dark'); await W.run(20); A.pick('dark'); return same(W, A, B, null, 6000); });   // 只差 20 毫秒，谁算先都行，两边说法一致就好
  await T('亮着同一个时朋友切出去，倒数完才回来', {}, async ({ W, A, B }) => { await ready(W, A, B, 9000); B.pick('dark'); await W.run(500); A.pick('dark'); await W.run(300); B.hide(true, true); await W.run(11000); B.hide(false); return same(W, A, B, 'red/dark', 6000).then(r => r && /应该是 red\/dark，实际 gold\/dark/.test(r) ? '' : r); });
  // 两边乱点：换人、选定、反悔都随机，好网和烂网都试。只看一件事：两边说法一致、不会同一个、被换的人知道
  const FZ = +(process.env.FUZZ || 6);
  for (let n = 0; n < FZ; n++) await T(`两边乱点一通 ${n + 1}`, n % 2 ? { lat: 250, jit: 200, loss: 0.1, seed: 7 + n * 31 } : { seed: 5 + n * 17 }, async ({ W, A, B }) => {
    let z = 99 + n * 7919; const rnd = m => { z = (z * 1103515245 + 12345) & 0x7fffffff; return (z >> 8) % m; }, L = ['red', 'dark', 'gold']; await ready(W, A, B, 100);
    for (let i = 0; i < 400 && A.net.phase === 'pick' && B.net.phase === 'pick'; i++) { const C = rnd(2) ? A : B, d = rnd(10); if (d < 5) C.pick(L[rnd(3)]); else if (d < 6 || (d < 8 && C.net.pk.lock)) C.N.pickToggle(); await W.run(20 + rnd(120)); if (W.clash) return W.clash; }
    return same(W, A, B, null, 25000);
  });
  await T('网慢又丢包', slow, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 9000); await W.run(3000); if (Math.abs(left(W, A) - left(W, B)) > 400) return `倒数差 ${left(W, A) - left(W, B)}`; B.pick('dark'); B.N.pickToggle(); A.N.pickToggle(); return same(W, A, B, 'red/dark', 9000); });
  await T('实时看得到对方换人、定了没', {}, async ({ W, A, B }) => {
    await W.until(both(A, B, 'pick'), 4000); await W.run(800); const v = C => { const x = C.N.pickView(); return [x.me.id, x.op.id, x.op.lock].join(); };
    if (v(A) !== 'red,gold,false' || v(B) !== 'gold,red,false') return '刚进来 ' + v(A) + ' ' + v(B);
    B.pick('dark'); await W.run(200); if (v(A) !== 'red,dark,false') return '对方换了没跟上 ' + v(A); A.pick('dark'); await W.run(200); if (v(B) !== 'dark,dark,false') return '亮着同一个 ' + v(B);
    A.N.pickToggle(); await W.run(400); if (v(B) !== 'gold,dark,true') return '没看到已定 ' + v(B); A.N.pickToggle(); await W.run(200); if (v(B) !== 'gold,dark,false') return '没看到反悔 ' + v(B);
    A.N.pickToggle(); B.N.pickToggle(); return same(W, A, B, 'dark/gold');
  });
  for (const [nm, o] of [['', {}], ['，网很慢', slow]]) await T('最后三秒两边一直换来换去' + nm, o, async ({ W, A, B }) => {
    await W.until(() => left(W, B) > 0 && left(W, A) > 0, 9000); await W.run(left(W, B) - 3000); const L = ['red', 'dark', 'gold'];
    for (let i = 0; i < 90 && !A.N.game.online; i++) { for (const [C, n] of [[A, 7], [B, 5]]) if (C.net.phase === 'pick' && !C.net.pk.lock && i % n === 0) C.pick(L[(i / n + n) % 3 | 0]); await W.run(41); }
    return same(W, A, B, null, 12000);
  });
  await T('选好又反悔', {}, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); await W.run(1000); A.N.pickToggle(); await W.run(500); A.N.pickToggle(); A.pick('dark'); B.N.pickToggle(); await W.run(1500); if (A.N.game.online) return '反悔了还开打'; A.N.pickToggle(); return same(W, A, B, 'dark/gold'); });
  await T('反悔和对手选好撞在一起', {}, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); await W.run(1800); B.N.pickToggle(); await W.run(30); A.N.pickToggle(); B.N.pickToggle(); B.pick('dark'); return same(W, A, B, null, 18000); });
  for (const fz of [false, true]) {
    const nm = fz ? '（整页停住）' : '（消息照收）';
    await T('朋友切出去 6 秒再回来' + nm, {}, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); await W.run(2000); B.pick('dark'); await W.run(300); B.hide(true, fz); A.N.pickToggle(); await W.run(6000); B.hide(false); await W.run(500); if (!B.net.pk) return '回来就没了：' + B.net.note; B.N.pickToggle(); return same(W, A, B, 'red/dark'); });
    await T('朋友切出去，倒数完才回来' + nm, {}, async ({ W, A, B }) => { await W.until(() => left(W, A) > 0, 4000); await W.run(9000); B.pick('dark'); await W.run(300); B.hide(true, fz); await W.run(11000); if (A.N.game.online) return '人没回来就开打了'; B.hide(false); return same(W, A, B, 'red/dark', 6000); });
    await T('房主切出去，倒数完才回来' + nm, {}, async ({ W, A, B }) => { await W.until(() => left(W, A) > 0, 4000); await W.run(9000); A.hide(true, fz); await W.run(11000); if (B.N.game.online) return '人没回来就开打了'; if (!B.net.pk || !B.net.pk.lock) return '朋友那边没停在选定'; A.hide(false); return same(W, A, B, 'red/gold', 6000); });
  }
  await T('朋友进来时房主还在微信里', {}, async ({ W, A, B }) => { await W.run(9000); if (A.net.phase !== 'pick' || B.net.phase !== 'pick') return `没进选人页 ${A.net.phase} ${B.net.phase}`; if (A.net.pk.on || B.net.pk.on) return '人没回来就开始倒数'; A.hide(false); await W.run(600); if (!(left(W, A) > 14000 && left(W, B) > 14000)) return `倒数 ${left(W, A)} ${left(W, B)}`; A.N.pickToggle(); B.N.pickToggle(); return same(W, A, B, 'red/gold'); }, { before: A => A.hide(true) });
  await T('选到一半朋友离开，再有人进来', {}, async ({ W, A, B }) => {
    await W.until(both(A, B, 'pick'), 4000); await W.run(3000); B.N.netLeave(); await W.run(1000);
    if (A.net.phase !== 'wait' || !/离开/.test(A.net.note)) return `房主 ${A.net.phase} ${A.net.note}`;
    if (A.net.mode === 'p2p') B.N.p2pJoin(A.net.code); else B.N.netJoin('A', A.net.code);
    if (!await W.until(both(A, B, 'pick'), 5000)) return '第二次没进去'; await W.run(800); if (!(left(W, A) > 13000)) return '倒数没重来'; A.N.pickToggle(); B.N.pickToggle(); return same(W, A, B, 'red/gold');
  });
  await T('选到一半房主离开', {}, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); await W.run(3000); A.N.netLeave(); await W.run(1000); return B.net.role || !/离开/.test(B.net.note) ? `朋友 ${B.net.phase} ${B.net.note}` : ''; });
  await T('朋友手机没电（没说再见）', {}, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); await W.run(3000); W.gone('B'); if (!await W.until(() => A.net.phase === 'wait', 40000)) return `房主卡在 ${A.net.phase}`; return A.N.game.online ? '还开打了' : ''; });
  await T('朋友一直不回来', {}, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); await W.run(1000); B.hide(true); await W.run(15000 + 3000 + 34000); return A.net.phase === 'start' || A.net.phase === 'pick' ? `房主卡在 ${A.net.phase}` : ''; });
  await T('再来一局：重新选，亮着上次的', {}, async ({ W, A, B }) => {
    await W.until(both(A, B, 'pick'), 4000); await W.run(1000); A.pick('dark'); A.N.pickToggle(); B.N.pickToggle(); let r = await same(W, A, B, 'dark/gold'); if (r) return r;
    for (const C of [A, B]) { C.N.game.mode = 'result'; C.net.phase = 'result'; }
    A.N.netAgain(); await W.run(1500); if (A.net.phase !== 'again') return '一个人按就开始了'; B.N.netAgain();
    if (!await W.until(both(A, B, 'pick'), 3000)) return `没回到选人页 ${A.net.phase} ${B.net.phase}`; if (A.N.SETTINGS.pc !== 'dark' || B.N.SETTINGS.pc !== 'gold') return '没记住上次的';
    await W.run(900); A.note = B.note = null; B.pick('dark'); await W.run(200); A.N.pickToggle(); await W.run(500); if (B.N.SETTINGS.pc !== 'gold' || !/先选/.test(B.note)) return '第二局没换开 ' + B.note; B.pick('red'); B.N.pickToggle(); r = await same(W, A, B, 'dark/red'); if (r) return '第二局 ' + r;
    for (const C of [A, B]) { C.N.game.mode = 'result'; C.net.phase = 'result'; } B.N.netAgain(); A.N.netAgain(); await W.until(both(A, B, 'pick'), 3000); await W.run(1000); B.N.netLeave(); await W.run(800);
    return A.net.role || A.N.game.online ? `对手走了还留着 ${A.net.phase}` : '';
  });
  await T('朋友的页面是旧版本', {}, async ({ W, A, B }) => { await W.run(6000); if (A.net.phase !== 'wait') return '房主 ' + A.net.phase; return (/旧版本/.test(A.net.note) || /旧版本/.test(B.net.note)) && !B.N.game.online ? '' : `房主看到「${A.net.note}」朋友看到「${B.net.note}」`; }, { proto: NOW - 1 });
  await T('房主的页面是旧版本', {}, async ({ W, A, B }) => { await W.run(6000); return /房主的页面是旧版本/.test(B.net.note) && !B.net.role && !A.N.game.online ? '' : `朋友 ${B.net.phase}「${B.net.note}」`; }, { host: NOW - 1 });
  await T('房主的页面版本不一样', {}, async ({ W, A, B }) => { await W.run(6000); return !B.net.role && B.net.note ? '' : `朋友 ${B.net.phase}「${B.net.note}」`; }, { proto: NOW + 1 });
  await T('选人时第三个人想进来', { mode: 'p2p' }, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); const C = W.add('C', { link: A.net.code }); await W.run(5000); if (C.net.role || !C.net.note) return `第三个人 ${C.net.phase} ${C.net.note}`; if (A.net.phase !== 'pick') return '打扰到房主'; A.N.pickToggle(); B.N.pickToggle(); return same(W, A, B, 'red/gold'); });
  await T('选人时第三个人想进来', { mode: 'room' }, async ({ W, A, B }) => { await W.until(both(A, B, 'pick'), 4000); const C = W.add('C'); await W.run(1500); C.N.netJoin('A', A.net.code); await W.run(1500); if (C.net.role || !/有人/.test(C.net.note)) return `第三个人 ${C.net.phase} ${C.net.note}`; A.N.pickToggle(); B.N.pickToggle(); return same(W, A, B, 'red/gold'); });
  console.log(bad ? `${bad} / ${cnt} 没过` : `全部通过（${cnt} 种）`); process.exitCode = bad ? 1 : 0;
})();
