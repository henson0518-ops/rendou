// 无浏览器测试：从头走到尾。两份完整的游戏，真的 PeerJS + 真的 WebRTC 直连 + 跟线上一样严的配对服务器，真实时间，约一分钟。
// 甲开公开房间 → 乙在大厅列表里看到 → 点进去 → 两个人选角色 → 开打 → 比校验码；再试「只给朋友」用房间号进、甲关网页乙知道。
// 用法：先在 source/tests 里 npm install，再 node source/tests/net_direct.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const wrtc = require('@roamhq/wrtc'), { PeerServer } = require('./peer_strict.js');
const ROOT = path.resolve(__dirname, '../..'), SRC = path.join(ROOT, 'source/src'), PORT = 9001;
const CODE = new vm.Script(fs.readdirSync(SRC).filter(f => /^0.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;render = function () {}; drawSelect = function () {};', { filename: 'game.js' });
const LIB = new vm.Script(fs.readFileSync(path.join(ROOT, 'peerjs.min.js'), 'utf8'), { filename: 'peerjs.js' });
const ASSETS = Object.fromEntries(Object.keys(JSON.parse(fs.readFileSync(path.join(SRC, '../assets/assets.json'), 'utf8'))).map(k => [k, 'x']));
class ICEC extends wrtc.RTCIceCandidate { get foundation() { return ''; } }
function stub() {
  const f = function () {}, c = {};
  return new Proxy(f, {
    get(t, k) { if (k === Symbol.toPrimitive) return h => h === 'number' ? 0 : ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (k === Symbol.iterator) return function* () {}; if (typeof k === 'symbol') return t[k]; if (!(k in c)) c[k] = stub(); return c[k]; },
    set(t, k, v) { c[k] = v; return true; }, apply() { return stub(); }, construct() { return stub(); }, has() { return true; }
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return Date.now() - t; await sleep(20); } throw new Error('等不到：' + what); };
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
function game(me) {
  const C = { me, errs: [], raf: [], hide: [], dead: false }, live = f => (...a) => { if (!C.dead) f(...a); };
  const doc = stub(); doc.hidden = false; doc.title = ''; doc.addEventListener = () => {};
  const win = { innerWidth: 844, innerHeight: 390, devicePixelRatio: 1, addEventListener(k, f) { if (k === 'pagehide') C.hide.push(f); }, removeEventListener() {}, location: { search: '', hash: '', href: 'https://x/', origin: 'https://x', protocol: 'https:', hostname: 'x', pathname: '/' },
    navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36', maxTouchPoints: 0, webkitGetUserMedia() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} } };
  const ctx = Object.assign(win, { window: win, self: win, document: doc, console: { log() {}, warn() {}, error: (...a) => C.errs.push(a.map(x => (x && x.stack) || x).join(' ')) }, Math, JSON, Date, performance,
    setTimeout: (f, ms) => setTimeout(live(f), ms), clearTimeout, setInterval: (f, ms) => setInterval(live(f), ms), clearInterval, requestAnimationFrame: f => { C.raf.push(f); return 1; }, cancelAnimationFrame() {},
    Image: class { constructor() { this.width = this.height = this.naturalWidth = this.naturalHeight = 64; this.complete = true; } set src(v) { setImmediate(() => this.onload && this.onload()); } decode() { return Promise.resolve(); } },
    ASSETS, VOICE: {}, Path2D: function () { return stub(); }, OffscreenCanvas: function () { return stub(); }, ResizeObserver: function () { return { observe() {} }; }, screen: { orientation: stub() }, history: { replaceState() {} }, URL, URLSearchParams,
    WebSocket, fetch, crypto, TextEncoder, TextDecoder, Blob, Event, EventTarget, ArrayBuffer, Uint8Array, RTCPeerConnection: class extends wrtc.RTCPeerConnection {}, RTCSessionDescription: wrtc.RTCSessionDescription, RTCIceCandidate: ICEC,
    __PEERCFG: { host: '127.0.0.1', port: PORT, path: '/', secure: false, config: { iceServers: [] } } });
  vm.createContext(ctx); LIB.runInContext(ctx); CODE.runInContext(ctx); C.ctx = ctx;
  setInterval(live(() => { const f = C.raf.splice(0); try { for (const g of f) g(performance.now()); } catch (e) { C.errs.push(e.stack); } if (ctx.__ND) ctx.__ND.game.parts.length = 0; }), 1000 / 60);
  Object.defineProperty(C, 'N', { get: () => ctx.__ND }); Object.defineProperty(C, 'net', { get: () => ctx.__ND.NET });
  C.quit = () => { for (const f of C.hide) f(); C.dead = true; };
  return C;
}
async function fight(A, B, tag) {
  await until(() => A.net.phase === 'pick' && B.net.phase === 'pick', 15000, '进选人页（' + [A.net.phase, A.net.note, B.net.phase, B.net.note] + '）');
  await sleep(600); A.N.pickChoose('red'); A.N.pickToggle(); B.N.pickChoose('gold'); B.N.pickToggle();
  const on = C => C.N.game.online && C.N.game.mode === 'fight';
  await until(() => on(A) && on(B) && A.net.mid === B.net.mid, 25000, '开打（' + [A.net.phase, A.net.note, B.net.phase, B.net.note] + '）');
  A.net.botLv = B.net.botLv = 'hell'; await sleep(12000);
  let n = 0, off = 0; for (const [f, h] of A.net.hashes) if (B.net.hashes.has(f)) { n++; if (B.net.hashes.get(f) !== h) off++; }
  ok(n >= 2 && !off && !A.net.desync && !B.net.desync, `${tag}：打起来了，比了 ${n} 次校验码，不一样的 ${off} 次`);
}
(async () => {
  let S; await new Promise(r => { S = PeerServer({ port: PORT, host: '127.0.0.1' }, r); });
  const A = game('甲'), B = game('乙'); await until(() => A.N && B.N, 5000, '载入'); await sleep(2500);
  A.N.netHost(); await until(() => A.net.phase === 'wait', 8000, '开房 ' + A.net.note);
  const t = await until(() => B.ctx.lbRooms().some(r => r.c === A.net.code && !r.no), 15000, '列表里看到房间'); ok(true, `甲开公开房间，乙的列表 ${t} ms 后看到`);
  const r = B.ctx.lbRooms()[0]; B.ctx.p2pJoin(r.c, '甲的房间');   // 等于点那一行
  await fight(A, B, '从列表点进去');
  ok(!A.ctx.lbRooms().some(x => x.c === A.net.code), '自己的房间不出现在自己的列表里');
  A.quit(); await until(() => !B.N.game.online || B.net.note, 20000, '乙知道甲走了'); ok(true, '甲关网页，乙马上知道'); B.quit();
  const C = game('丙'), D = game('丁'); await until(() => C.N && D.N, 5000, '载入'); await sleep(2500);
  C.N.SETTINGS.pub = false; C.N.netHost(); await until(() => C.net.phase === 'wait', 8000, '开房'); await sleep(7000);
  ok(!D.ctx.lbRooms().length, '只给朋友：列表里没有'); D.ctx.p2pJoin(C.net.code); await fight(C, D, '只给朋友，用房间号进去');
  const errs = [A, B, C, D].flatMap(x => x.errs.map(e => x.me + ' ' + e.slice(0, 300))); ok(!errs.length, '没有报错' + (errs[0] ? '：' + errs[0] : ''));
  ok(S.log.kicked === 0, '服务器没有踢过人');
  console.log(bad ? `有 ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
