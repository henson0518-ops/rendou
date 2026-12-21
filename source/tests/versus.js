// 不同难度电脑对打：A 难度 vs B 难度打 N 局，统计 A 的局胜率、回合胜率。
// 不用浏览器：把 src/0*.js 拼起来放进 Node 的沙盒，页面、画布、声音都用空壳代替，只跑模拟（tick）。
// 四种情况轮流：A 当隆帝 / 安皇 × A 在 1P / 2P；场地在屋顶和美食广场之间换。
// 用法：node source/tests/versus.js [A难度] [B难度] [局数]   例：node source/tests/versus.js nightmare hell 600
const fs = require('fs'), path = require('path'), vm = require('vm');
const [A, B, N] = [process.argv[2] || 'nightmare', process.argv[3] || 'hell', +(process.argv[4] || 200)];
const SRC = path.resolve(__dirname, '../src');

// 万能空壳：读什么属性都给一个新空壳，调用也行、new 也行，转数字是 0
function stub(name) {
  const f = function () { return stub(name + '()'); };
  return new Proxy(f, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return h => (h === 'number' ? 0 : '');
      if (k === 'then') return undefined;
      if (k === 'length') return 0;
      if (k === Symbol.iterator) return function* () {};
      if (!t.__c) t.__c = {};
      if (!(k in t.__c)) t.__c[k] = stub(name + '.' + String(k));
      return t.__c[k];
    },
    set(t, k, v) { (t.__c || (t.__c = {}))[k] = v; return true; },
    apply() { return stub(name + '()'); },
    construct() { return stub('new ' + name); },
    has() { return true; }
  });
}
function load() {
  const code = fs.readdirSync(SRC).filter(f => /^0.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
  const keys = Object.keys(JSON.parse(fs.readFileSync(path.join(SRC, '../assets/assets.json'), 'utf8')));
  const win = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {},
    location: { search: '', hash: '', href: 'file:///x', protocol: 'file:' }, navigator: { userAgent: 'node', maxTouchPoints: 0 },
    matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {}, removeItem() {} }
  };
  const ctx = Object.assign(win, {
    window: win, document: stub('document'), console, Math, JSON, Date, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, performance: { now: () => 0 },
    Image: class { constructor() { this.width = this.height = this.naturalWidth = this.naturalHeight = 64; } set src(v) { this._s = v; setImmediate(() => this.onload && this.onload()); } get src() { return this._s; } decode() { return Promise.resolve(); } },
    AudioContext: undefined, webkitAudioContext: undefined, fetch: () => new Promise(() => {}),
    ASSETS: Object.fromEntries(keys.map(k => [k, 'x'])), VOICE: {},
    Path2D: function () { return stub('p2d'); }, OffscreenCanvas: function () { return stub('oc'); }, ResizeObserver: function () { return { observe() {} }; },
    screen: { orientation: stub('or') }, history: { replaceState() {} }, URLSearchParams, Promise, Map, Set, WeakMap,
    Float32Array, Uint8Array, Uint32Array, Int32Array, Array, Object, Number, String, Boolean, Symbol, Error, RegExp, parseInt, parseFloat, isNaN, isFinite
  });
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'game.js' });
  return new Promise(r => setTimeout(() => r(ctx.__ND), 50));   // 等图片“加载完”、__ND 挂上
}
load().then(ND => {
  if (!ND) { console.log('FAIL 游戏没有加载起来'); process.exit(1); }
  const g = ND.game, out = { A, B, N, winA: 0, winB: 0, draw: 0, roundA: 0, roundB: 0, byChar: {}, errors: 0 };
  for (let m = 0; m < N; m++) {
    const aChar = m % 2 ? 'gold' : 'red', bChar = aChar === 'red' ? 'gold' : 'red', aFirst = (m >> 1) % 2 === 0;
    try {
      ND.startMatch({ pc: aFirst ? aChar : bChar, diff: aFirst ? B : A, stage: m % 3 ? 'roof' : 'food' });
      g.vs = null; g.ai1 = new ND.AI(g.p1, aFirst ? A : B);
      for (let i = 0; i < 80000 && g.mode === 'fight'; i++) ND.tick();
    } catch (e) { out.errors++; if (out.errors < 3) console.log('Error: ' + e.stack); g.mode = 'boot'; continue; }
    const fa = aFirst ? g.p1 : g.p2, fb = aFirst ? g.p2 : g.p1;
    out.roundA += fa.wins; out.roundB += fb.wins;
    const k = 'A当' + (aChar === 'red' ? '隆帝' : '安皇'), bc = out.byChar[k] || (out.byChar[k] = { 赢: 0, 输: 0 });
    if (fa.wins > fb.wins) { out.winA++; bc.赢++; } else if (fb.wins > fa.wins) { out.winB++; bc.输++; } else out.draw++;
    g.mode = 'boot';
  }
  out.局胜率 = (out.winA / N * 100).toFixed(1) + '%';
  out.回合胜率 = (out.roundA / Math.max(1, out.roundA + out.roundB) * 100).toFixed(1) + '%';
  console.log(JSON.stringify(out));
  if (out.errors) process.exitCode = 1;
});
