// 不用浏览器跑模拟：把 src/0*.js 拼起来放进 Node 的沙盒，页面、画布、声音都用空壳代替，只跑 tick。load() 给出 __ND（versus.js、dark.js 用）
const fs = require('fs'), path = require('path'), vm = require('vm');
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
function loadAll() {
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
  return new Promise(r => setTimeout(() => r({ ND: ctx.__ND, ev: c => vm.runInContext(c, ctx) }), 50));   // 等图片“加载完”、__ND 挂上；ev 读得到游戏里没挂在 __ND 上的东西
}
const load = () => loadAll().then(o => o.ND);
module.exports = { load, loadAll };
