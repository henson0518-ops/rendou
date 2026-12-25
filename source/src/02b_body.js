// ================= 人物身体（除了头） =================
// 纯画面：不改任何对战状态。画的是 MOTION.view(F)（02c_motion.js）给的连贯动作，判定和特效认的还是 F.pose / F.sk。手和脚的位置由 computeSkel 算，
// 这里只是把两肩、两胯分开，手肘膝盖按两节骨头重新算（bIK），再一节一节画：外形 → 受光渐变 → 有起伏的暗面 → 高光 → 褶子。
// 光固定从前上方来（BL），手脚转到哪个角度，明暗都跟着变。没有用图片。
const BODY = (() => {
const BO = 0.7;                                  // 描边粗细
const BL = [0.42, -0.91];                       // 光从前上方来（面朝右的局部坐标）
const bLerp = (a, b, t) => a + (b - a) * t;
const bCl = (x, a, b) => x < a ? a : x > b ? b : x;
// 过中点的二次曲线，把一串点连成圆滑的线
function bCurve(c, pts, closed) {
  const n = pts.length; if (c.beginPath) c.beginPath();
  if (closed) {
    let p = pts[n - 1], q = pts[0]; c.moveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    for (let i = 0; i < n; i++) { p = pts[i]; q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    c.closePath();
  } else {
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) { const p = pts[i], q = pts[i + 1]; c.quadraticCurveTo(p[0], p[1], i === n - 2 ? q[0] : (p[0] + q[0]) / 2, i === n - 2 ? q[1] : (p[1] + q[1]) / 2); }
    if (n === 2) c.lineTo(pts[1][0], pts[1][1]);
  }
}
function bPoly(c, pts) { c.beginPath(); for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); c.closePath(); }
// 两头尖中间粗的褶子
let LOW = false;
function bFold(c, a, b, bend, w, col) {
  if (LOW && w < 1.35) return;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx + nx * (bend + w), my + ny * (bend + w), b[0], b[1]); c.quadraticCurveTo(mx + nx * (bend - w), my + ny * (bend - w), a[0], a[1]);
  c.fillStyle = col; c.fill();
}
// 材质：b 本色 l 亮面 s 暗面 d 描边 r 背光边
const M = (b, l, s, d, r, o) => Object.assign({ b, l, s, d, r }, o);
function bPw(prof, t) { for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) { const p = prof[i - 1], q = prof[i], k = (t - p[0]) / (q[0] - p[0]), e = k * k * (3 - 2 * k); return [bLerp(p[1], q[1], e), bLerp(p[2], q[2], e)]; } const q = prof[prof.length - 1]; return [q[1], q[2]]; }
// 一节肢体：a→b，prof = [[t, 前侧半宽, 后侧半宽]...]
class Bone {
  constructor(a, b, prof, c0 = 1, c1 = 1) {
    this.a = a; const dx = b[0] - a[0], dy = b[1] - a[1]; this.L = Math.hypot(dx, dy) || 1;
    this.dx = dx / this.L; this.dy = dy / this.L; this.nx = this.dy; this.ny = -this.dx; this.prof = prof; this.c0 = c0; this.c1 = c1;
    this.dl = this.nx * BL[0] + this.ny * BL[1];       // >0：前侧朝光
    this.w = []; for (let i = 0; i <= 8; i++) this.w.push(bPw(prof, i / 8));
  }
  p(t, u) { const f = bCl(t, 0, 1) * 8, i = Math.min(7, f | 0), k = f - i, A = this.w[i], B = this.w[i + 1], o = u >= 0 ? u * bLerp(A[0], B[0], k) : u * bLerp(A[1], B[1], k), s = t * this.L; return [this.a[0] + this.dx * s + this.nx * o, this.a[1] + this.dy * s + this.ny * o]; }
  out() {
    const r = [], n = 6;
    for (let i = 0; i <= n; i++) r.push(this.p(i / n, 1));
    const e = this.w[8], s = this.w[0];
    if (this.c1) for (const q of [0.75, 0.3, -0.3, -0.75]) r.push(this._cap(this.L + Math.sqrt(1 - q * q) * (e[0] + e[1]) / 2 * this.c1, q > 0 ? q * e[0] : q * e[1])); else { r.push(this.p(1, 1)); r.push(this.p(1, -1)); }
    for (let i = n; i >= 0; i--) r.push(this.p(i / n, -1));
    if (this.c0) for (const q of [-0.75, -0.3, 0.3, 0.75]) r.push(this._cap(-Math.sqrt(1 - q * q) * (s[0] + s[1]) / 2 * this.c0, q > 0 ? q * s[0] : q * s[1])); else { r.push(this.p(0, -1)); r.push(this.p(0, 1)); }
    return r;
  }
  _cap(s, o) { return [this.a[0] + this.dx * s + this.nx * o, this.a[1] + this.dy * s + this.ny * o]; }
  path() { if (!this.pa) bCurve(this.pa = new Path2D(), this.out(), true); return this.pa; }   // 外形：描边和填色共用一条
  line(c, w = 3.2, col) { c.strokeStyle = col; c.lineWidth = w * BO; c.stroke(this.path()); }
  // 上色：横向渐变 + 一块有起伏的硬边暗面 + 高光 + 背光边
  fill(c, m, wave = null, hi = 0.5) {
    const i4 = this.w[4], g = c.createLinearGradient(...this.p(0.5, 1), ...this.p(0.5, -1)), k = bCl(this.dl, -1, 1), up = k > 0;
    const A = up ? m.l : m.s, Z = up ? m.s : m.l, q = Math.abs(k);
    g.addColorStop(0, q > 0.35 ? A : m.b); g.addColorStop(up ? 0.42 : 0.58, m.b); g.addColorStop(1, q > 0.35 ? Z : (up ? m.s : m.b));
    c.fillStyle = g; c.fill(this.path());
    const sg = up ? -1 : 1, base = bLerp(0.98, 0.2, Math.min(1, q * 1.15)), P1 = [], P2 = [];
    for (let i = 0; i <= 8; i += 2) { const t = i / 8, wv = wave ? wave[i] : Math.sin(t * 7) * 0.08; P1.push(this.p(t, sg * bCl(base + wv * Math.min(1, q * 2), -0.4, 1))); P2.push(this.p(t, sg)); }
    if (q > 0.06) { c.globalAlpha *= 0.62; bCurve(c, P1.concat(P2.reverse()), true); c.fillStyle = m.s; c.fill(); c.globalAlpha /= 0.62; }
    if (hi && q > 0.12) { const h = -sg * 0.62; bFold(c, this.p(0.12, h), this.p(0.82, h), 0, i4[0] * 0.16 * hi * 2, m.h || m.l); }
    if (m.r && !LOW) { const e = []; for (let i = 1; i < 8; i += 2) e.push(this.p(i / 8, sg * 0.93)); bCurve(c, e); c.strokeStyle = m.r; c.lineWidth = 1.1; c.globalAlpha *= 0.55; c.stroke(); c.globalAlpha /= 0.55; }
  }
  band(c, t0, t1, col, u0 = -1, u1 = 1) { const r = [], bow = 0.03; for (let i = 0; i <= 4; i++) { const u = bLerp(u0, u1, i / 4); r.push(this.p(t0 + (1 - u * u) * bow, u)); } for (let i = 4; i >= 0; i--) { const u = bLerp(u0, u1, i / 4); r.push(this.p(t1 + (1 - u * u) * bow, u)); } bPoly(c, r); c.fillStyle = col; c.fill(); }
  fold(c, t0, u0, t1, u1, bend, w, col) { bFold(c, this.p(t0, u0), this.p(t1, u1), bend, w, col); }
  strk(c, L, col, w) { bCurve(c, L.map(q => this.p(q[0], q[1]))); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  blob(c, L, col) { bCurve(c, L.map(q => this.p(q[0], q[1])), true); c.fillStyle = col; c.fill(); }
}
// ---------- 画面用的骨架：两肩、两胯分开，手脚位置和原来的一模一样 ----------
function bIK(a, b, l1, l2, sg) {   // sg>0：关节弯向“顺时针”那一侧
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01; const m = l1 + l2;
  if (d > m * 0.995) { const k = d / (m * 0.995); l1 *= k; l2 *= k; }
  const lo = Math.abs(l1 - l2) + 0.5, dd = Math.max(d, lo), x = (dd * dd + l1 * l1 - l2 * l2) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  dx /= d; dy /= d; return [a[0] + dx * x - dy * h * sg, a[1] + dy * x + dx * h * sg];
}
function bSkel(F, D) {
  const p = F.pose, s = F.sk, q = F.mo, soft = q && F.state !== 'held' && p.ly < 0.5, bd = soft ? q.p[MOTION.BD] : 0, hx = soft ? q.p[MOTION.HX] : 0;
  // 脊柱是弯的：胯往前送 hx，腰以上再多弯 bd；脖子的位置不变，所以头不会被带跑
  const cl = Math.cos(p.lean), sl = Math.sin(p.lean), n = [cl, sl], t = [sl, -cl], TL = LIMB.torso + 6;
  const rF = (s.hdF[0] - s.sh[0]) * n[0] + (s.hdF[1] - s.sh[1]) * n[1], rB = (s.hdB[0] - s.sh[0]) * n[0] + (s.hdB[1] - s.sh[1]) * n[1];
  const tw = q ? bCl(q.p[MOTION.TW], -1.15, 1.15) : bCl((rF - rB) / 80, -1, 1), c = 0.74 - 0.42 * tw;       // 出哪边的拳就把哪边的肩膀送出去
  const W = D.sw, at0 = (x, y) => [n[0] * x - t[0] * y, n[1] * x - t[1] * y];
  const at = (x, y) => { const v = bCl((6 - y) / TL, -0.3, 1.2), o = hx * (1 - v) * (1 - v * 0.4) + Math.sin(Math.PI * bCl(v, 0, 1)) * -bd * 9, a = -bd * Math.cos(Math.PI * bCl(v, 0, 1)) * 0.55, r = at0(o, y); return [r[0] + (n[0] * Math.cos(a) - n[1] * Math.sin(a)) * x, r[1] + (n[0] * Math.sin(a) + n[1] * Math.cos(a)) * x]; };
  const liftF = bCl((s.sh[1] - s.elF[1]) / 27, 0, 1) * 5, liftB = bCl((s.sh[1] - s.elB[1]) / 27, 0, 1) * 5;
  const k = { c, tw, n, t, at, lean: p.lean, sh: s.sh, neck: s.neck, wF: q ? q.wF : 0, wB: q ? q.wB : 0 };
  k.shF = at(-W * c, -LIMB.torso + 9.5 - liftF); k.shB = at(W * c, -LIMB.torso + 8 - liftB);
  k.hpF = [(-6.5 + 3 * tw) * D.hw + hx, 3]; k.hpB = [(6.5 - 3 * tw) * D.hw + hx, 2];   // 胯跟着拧
  const u = LIMB.up + 3, f = LIMB.fore + 2; const flat = F.y >= GROUND - 2 && Math.abs(p.rot) < 0.3 && p.ly < 0.1, gy = s.hipH - p.bob; k.gy = flat ? gy : null;
  k.hdF = s.hdF; k.hdB = s.hdB; k.ftF = s.ftF; k.ftB = s.ftB; if (flat) { const y = gy - 3; if (k.ftF[1] > y) k.ftF = [k.ftF[0], y]; if (k.ftB[1] > y) k.ftB = [k.ftB[0], y]; }   // 蹲低时脚踩在地上，不陷进去
  // 远侧那只手打直的时候，从自己的肩膀往外量（不然肩膀送出去了，手却没跟着出去，看着是弯的）
  if (q && F.state !== 'held' && !(F.act && F.act.ult)) { const e = bCl(1 - p.aB[1] / 0.9, 0, 1); k.hdB = [k.hdB[0] + (k.shB[0] - s.sh[0]) * e, k.hdB[1] + (k.shB[1] - s.sh[1] - 4) * e * 0.5]; }
  if (p.pk > 0.02) { const e = Math.min(1, p.pk), x = k.hpB[0] + 20, y = 9; k.hdB = [k.hdB[0] + (x - k.hdB[0]) * e, k.hdB[1] + (y - k.hdB[1]) * e]; }   // 远侧手插在裤袋里
  k.elF = bIK(k.shF, k.hdF, u, f, p.aF[1] > -0.25 ? 1 : -1); k.elB = bIK(k.shB, k.hdB, u, f, p.aB[1] > -0.25 ? 1 : -1);
  if (p.pk > 0.02) { const e = Math.min(1, p.pk), x = k.shB[0] + 32, y = (k.shB[1] + 10) * 0.5 - 1; k.elB = [k.elB[0] + (x - k.elB[0]) * e, k.elB[1] + (y - k.elB[1]) * e]; }   // 手肘往外撑开，看得出是插着兜
  // 插兜站着：两脚踩平，承重的腿打直（骨头长度刚好够到），另一条腿只松松地弯一点
  const std = p.pk > 0.6 && flat, leg = (h, f, l) => { if (!std || l[1] < -0.1) return LIMB.thigh + 0.8; f[1] = gy - 3; const L = Math.hypot(f[0] - h[0], f[1] - h[1]) / 2; return Math.max(L * 1.002, L * (l[1] > -0.05 ? 1.002 : 1.014) + (LIMB.thigh + 0.8 - L) * bCl((p.bob - 2.4) / 5, 0, 1)); }; if (std) { k.ftF = [...k.ftF]; k.ftB = [...k.ftB]; } const lgF = leg(k.hpF, k.ftF, p.lF), lgB = leg(k.hpB, k.ftB, p.lB);
  k.knF = bIK(k.hpF, k.ftF, lgF, lgF, p.lF[1] > 0.25 ? 1 : -1); k.knB = bIK(k.hpB, k.ftB, lgB, lgB, p.lB[1] > 0.25 ? 1 : -1);
  if (flat) for (const q of [k.knF, k.knB]) if (q[1] > gy - 5) q[1] = gy - 5;
  // 躯干坐标：v 0=胯 1=肩，u -1=背 1=胸前；q 是正面中线两边。下摆和肚子靠惯性晃
  const K = 0.84 + 0.2 * c, mid = bCl(0.62 - 0.52 * c, -0.05, 0.6), hem = (q ? q.hem : 0) + (F.actName === 'dark_ult' && F.state === 'action' ? duGust(F) : 0), jx = q && D.belly ? bCl(q.bx, -6, 6) : 0, jy = q && D.belly ? bCl(q.by, -5, 5) : 0;
  k.T = (v, u) => {
    const w = bPw(D.torso, bCl(v, D.torso[0][0], 1.2)); let x = (u >= 0 ? u * w[0] : u * w[1]) * K, y = 6 - v * TL;
    if (v < 0.35 && hem && !D.belly) x += hem * (0.35 - v) * 26; if (jx || jy) { const b = Math.max(0, 1 - Math.abs(v - 0.3) / 0.34) * (0.35 + 0.65 * bCl(u, 0, 1)); x += jx * b; y += jy * b; }
    return at(x, y);
  };
  k.Q = (v, q) => k.T(v, q < 0 ? mid + q * (1 + mid) : mid + q * (1 - mid)); k.mid = mid;
  k.sway = q ? { a: q.hem * 1.5 + Math.sin(FRAME * 0.07) * 0.035 } : { a: -p.lean * 0.3 }; return k;
}
// ---------- 手 ----------
function bCapsule(c, x0, y0, x1, y1, r0, r1) { const a = Math.atan2(y1 - y0, x1 - x0); c.beginPath(); c.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2); c.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2); c.closePath(); }
// 打响指的手：snap0 拇指压着中指，snap1 中指砸进掌心、食指还竖着
function bSnap(c, m, kind) {   // x 朝指尖那头，y 负的一边是拇指
  const o = (w = 1.2) => { c.strokeStyle = m.d; c.lineWidth = w * 2 * BO; c.stroke(); }, cap = (x0, y0, x1, y1, r0, r1, col) => { bCapsule(c, x0, y0, x1, y1, r0, r1); o(1); c.fillStyle = col; c.fill(); }, on = kind === 'snap1';
  cap(5, 7.4, 9.6, 8.6, 2.6, 2.3, m.s); cap(9.4, 8.8, 5.6, 11, 2.2, 1.9, m.s); cap(6.6, 3.6, 13.4, 5.6, 2.9, 2.5, m.b); cap(13.4, 5.6, 8.4, 9, 2.4, 2, m.b);   // 小指、无名指勾着
  if (on) { cap(7.4, -0.2, 12.4, 2.4, 3, 2.7, m.b); cap(12.4, 2.4, 5, 5.4, 2.6, 2.2, m.l); } else { cap(7.4, -0.6, 16.4, 0.4, 3, 2.6, m.b); cap(16.4, 0.4, 18.2, -7, 2.5, 2.1, m.l); }   // 中指：先顶着拇指，打响后砸进掌心
  if (on) { cap(6.4, -4.2, 15, -5.6, 2.9, 2.6, m.b); cap(15, -5.6, 23.6, -5.2, 2.5, 2.1, m.l); } else { cap(6.4, -4.2, 14.6, -6.6, 2.9, 2.6, m.b); cap(14.6, -6.6, 20.4, -3.6, 2.5, 2.1, m.l); }   // 食指
  bCurve(c, [[-10, -6], [-3, -8.6], [4, -8.4], [9, -5], [9.6, 2], [7.4, 8], [0, 9], [-10, 6]], true); o(1.3); { const g = c.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, m.l); g.addColorStop(0.5, m.b); g.addColorStop(1, m.s); c.fillStyle = g; c.fill(); }
  c.strokeStyle = m.s; c.lineWidth = 1; c.beginPath(); c.moveTo(-1, -3); c.quadraticCurveTo(4, 0, 3, 6); c.moveTo(4.6, -4); c.quadraticCurveTo(7, -1, 7.4, 3); c.stroke();
  if (on) { cap(0, -5, 7, -11.4, 3.3, 2.9, m.l); cap(7, -11.4, 12.6, -14.6, 2.8, 2.2, m.l); } else { cap(0, -5, 9, -10.8, 3.3, 2.9, m.l); cap(9, -10.8, 17.4, -8.8, 2.8, 2.3, m.l); }   // 拇指
  c.fillStyle = m.h || m.l; c.globalAlpha *= 0.8; c.beginPath(); if (on) c.ellipse(11.6, -14.8, 2, 1, -0.5, 0, TAU); else c.ellipse(16, -9.8, 2, 1, 0.2, 0, TAU); c.fill();
}
function bHand(c, el, hd, m, near, kind, wr = 0, S = 1) {   // wr：手腕慢半拍的角度
  c.save(); c.translate(hd[0], hd[1]); c.rotate(Math.atan2(hd[1] - el[1], hd[0] - el[0]) + wr); c.scale(S, S); c.lineJoin = 'round'; c.lineCap = 'round';
  const fillS = (g) => { c.fillStyle = g; c.fill(); }, o = (w = 1.6) => { c.strokeStyle = m.d; c.lineWidth = w * 2 * BO; c.stroke(); };
  const skin = () => { const g = c.createLinearGradient(0, -11, 0, 11); g.addColorStop(0, m.l); g.addColorStop(0.45, m.b); g.addColorStop(1, m.s); return g; };
  if (kind === 'none') ;   // 手另外画（握着枪）
  else if (kind === 'snap0' || kind === 'snap1') bSnap(c, m, kind);
  else if (kind === 'fist') {
    const P = near ? [[-10, -6], [-3, -8.5], [4, -10], [10, -9.8], [13.4, -8], [13.2, -5], [14.6, -3], [14, -0.2], [14.6, 2], [13.4, 4.4], [13, 7], [10, 9.6], [4, 9.6], [-3, 8], [-10, 6]]
      : [[-10, -6], [-3, -8.6], [3, -10.4], [9, -10], [13, -8], [14.4, -4], [14.4, 1], [13.4, 6], [10, 9.6], [4, 10], [-3, 8], [-10, 6]];
    bCurve(c, P, true); o(); fillS(skin());
    if (near) {
      c.globalAlpha *= 0.55; bCurve(c, [[-8, 3], [0, 4], [6, 3], [9, 5], [13, 5], [11, 9.4], [4, 9.4], [-3, 8], [-9, 6]], true); fillS(m.s); c.globalAlpha /= 0.55;
      c.strokeStyle = m.d; c.lineWidth = 0.9; c.globalAlpha *= 0.75;
      for (const [y, x] of [[-5.2, 6], [-0.6, 5.4], [4, 6]]) { c.beginPath(); c.moveTo(14, y); c.quadraticCurveTo(x + 4, y - 0.3, x, y + 0.9); c.stroke(); } c.globalAlpha /= 0.75;
      c.fillStyle = m.h || m.l; for (const y of [-7.4, -2.8, 1.8]) { c.beginPath(); c.ellipse(10.4, y, 1.9, 1.2, 0.2, 0, TAU); c.fill(); }
      bCurve(c, [[-2, -8], [3, -12], [8, -12.6], [11, -11], [9.5, -8.8], [4, -8.4]], true); o(1.1); fillS(m.l);           // 拇指压在上面
    } else {
      for (let i = 3; i >= 0; i--) { const y = -7.2 + i * 4.5, r = 2.7 - i * 0.12; bCapsule(c, 2.5, y + 0.4, 11.6 - Math.abs(i - 1.2) * 0.7, y, r, r + 0.3); o(0.7); const g = c.createLinearGradient(0, y - 3, 0, y + 3); g.addColorStop(0, i < 2 ? m.l : m.b); g.addColorStop(1, i > 1 ? m.s : m.b); fillS(g); }
      bCurve(c, [[-6, -6], [-1, -8.6], [5, -5.4], [9.6, -2.2], [9, 0.8], [5, 0.4], [0, -1.6], [-5, 0]], true); o(0.8); fillS(m.b);
      c.fillStyle = m.l; c.beginPath(); c.ellipse(6.6, -2.4, 2.4, 1.1, 0.5, 0, TAU); c.fill();
    }
  } else if (kind === 'palm') {   // 立掌
    const fs = near ? [[5.5, -4, 11, -23, 2.7], [2.6, -5, 5.6, -25.5, 2.8], [-0.6, -5, 0.4, -24, 2.7], [-3.6, -4, -4, -20, 2.4]] : [[-3.6, -4, -4, -20, 2.4], [-0.6, -5, 0.4, -24, 2.7], [2.6, -5, 5.6, -25.5, 2.8], [5.5, -4, 11, -23, 2.7]];
    for (const f of fs) { bCapsule(c, f[0], f[1], f[2], f[3], f[4] + 0.5, f[4] - 0.2); o(1.1); fillS(m.b); c.strokeStyle = m.l; c.lineWidth = 1.2; c.beginPath(); c.moveTo(f[0] + 1, f[1] - 6); c.lineTo(f[2] + 0.7, f[3] + 1); c.stroke(); }
    bCurve(c, [[-10, -6], [-6, -8], [0, -9], [6, -8], [9.6, -3], [10, 3], [7, 8.6], [0, 9], [-10, 6]], true); o(1.3); fillS(skin());
    bCurve(c, [[0, 1], [5, 2], [10, -3], [15.5, -6], [16, -2.6], [11, 3], [5, 7], [0, 6]], true); o(1.1); fillS(m.b);
  } else {   // 张开的手
    const fs = [[5, 5, 14, 9, 2.3], [7, 2, 18, 4, 2.6], [7.5, -1.6, 19, -1.8, 2.7], [6, -5, 17, -8, 2.6]];
    for (const f of (near ? fs : fs.slice().reverse())) { bCapsule(c, f[0], f[1], f[2], f[3], f[4] + 0.4, f[4] - 0.4); o(1.1); fillS(m.b); c.strokeStyle = m.l; c.lineWidth = 1; c.beginPath(); c.moveTo(f[0] + 3, f[1] - 0.8); c.lineTo(f[2], f[3] - 0.9); c.stroke(); }
    bCurve(c, [[-10, -6], [-3, -8], [5, -8.4], [9.6, -5], [10, 2], [7, 7.6], [0, 8.4], [-10, 6]], true); o(1.3); fillS(skin());
    bCurve(c, [[-3, -6], [2, -8], [6, -13], [10, -15.6], [11.6, -13], [8.5, -8.6], [4, -3], [-1, -2]], true); o(1.1); fillS(m.l);
  }
  c.restore();
}
// 拳套：大块皮革，缝线、高光、护腕
function bGlove(c, el, hd, m, near, cuff, wr = 0) {
  c.save(); c.translate(hd[0], hd[1]); c.rotate(Math.atan2(hd[1] - el[1], hd[0] - el[0]) + wr * 0.6); c.scale(1.24, 1.24); c.lineJoin = 'round';
  bPoly(c, [[-15, -7.6], [-5, -9], [-5, 9], [-15, 7.6]]); c.strokeStyle = m.d; c.lineWidth = 2.8 * BO; c.stroke(); let g = c.createLinearGradient(0, -9, 0, 9); g.addColorStop(0, cuff.l); g.addColorStop(0.6, cuff.b); g.addColorStop(1, cuff.s); c.fillStyle = g; c.fill();
  c.strokeStyle = cuff.d; c.lineWidth = 1; for (const x of [-12, -8.6]) { c.beginPath(); c.moveTo(x, -8); c.quadraticCurveTo(x + 1.4, 0, x, 8); c.stroke(); }
  const P = [[-6, -9], [0, -12], [8, -13.6], [16, -12], [20.4, -6], [21, 1], [18, 8], [11, 12], [2, 11.6], [-6, 9]];
  bCurve(c, P, true); c.strokeStyle = m.d; c.lineWidth = 2.8 * BO; c.stroke(); g = c.createRadialGradient(9, -7, 1, 7, 0, 19); g.addColorStop(0, m.h); g.addColorStop(0.35, m.l); g.addColorStop(0.65, m.b); g.addColorStop(1, m.s); c.fillStyle = g; c.fill();
  c.globalAlpha *= 0.5; bCurve(c, [[-5, 5], [4, 6.4], [13, 5], [20, 0], [18, 8], [11, 11.6], [2, 11.2], [-5, 8.6]], true); c.fillStyle = m.s; c.fill(); c.globalAlpha /= 0.5;
  bCurve(c, near ? [[-4, -9], [1, -13.4], [8, -15.6], [13, -13.6], [12.6, -9.4], [7, -7.6], [1, -5.4]] : [[-4, -7], [2, -9], [9, -6], [13, -2], [11, 2], [5, 1.4], [-2, 0]], true); c.strokeStyle = m.d; c.lineWidth = 2; c.stroke(); c.fillStyle = m.l; c.fill();
  c.strokeStyle = m.d; c.globalAlpha *= 0.6; c.lineWidth = 0.9; c.beginPath(); c.moveTo(15.4, -11); c.quadraticCurveTo(13.4, -1, 15.6, 8.6); c.stroke(); c.globalAlpha /= 0.6;
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(10.4, -8.4, 4.2, 1.5, -0.12, 0, TAU); c.fill(); c.beginPath(); c.ellipse(18, -5, 0.9, 2.4, -0.4, 0, TAU); c.fill();
  c.restore();
}
// ---------- 鞋 ----------  原点=脚踝，脚尖朝 +x，鞋底在 y=8
function shoeAng(kn, ft, gy) {
  let a = (Math.atan2(ft[1] - kn[1], ft[0] - kn[0]) - Math.PI / 2) * 0.85;
  if (gy !== null && gy !== undefined) { const m = Math.max(0, gy + 6.5 - ft[1] - 8); a = bCl(a, -Math.asin(Math.min(0.9, m / 12 + 0.12)), Math.max(Math.asin(Math.min(0.95, m / 26)), 0)); }   // 踩地的脚放平
  return a;
}
function bShoe(c, kn, ft, D, back, gy) {
  c.save(); c.translate(ft[0], ft[1]); c.rotate(shoeAng(kn, ft, gy)); c.lineJoin = 'round'; c.lineCap = 'round'; D.draw(c, back); c.restore();
}
function shoeSneaker(m, sole, o = {}) {
  return { draw(c, back) {
    const up = [[-10.5, 3], [-11.4, -4], [-10, -10], [-3, -12.4], [4, -10.6], [8, -5.6], [15, -2.8], [22, -0.6], [25.6, 3], [25, 5]], so = [[-12.4, 2.6], [0, 3.6], [12, 3.4], [26, 2.4], [28, 5], [25, 8.8], [8, 8.8], [-10, 8.8], [-13.4, 6.4]];
    bCurve(c, so, true); c.strokeStyle = m.d; c.lineWidth = 3 * BO; c.stroke(); bCurve(c, up, true); c.stroke();
    let g = c.createLinearGradient(4, -12, -2, 5); g.addColorStop(0, back ? m.b : m.l); g.addColorStop(0.5, m.b); g.addColorStop(1, m.s); c.fillStyle = g; c.fill();
    if (o.toe) { bCurve(c, [[17, -2.2], [22, -0.6], [25.6, 3], [25, 5], [15, 4.4], [15, 0]], true); c.fillStyle = o.toe; c.fill(); }
    if (o.side) { bCurve(c, [[-5, 2.6], [2, 1.2], [9, -3.4], [11, -2.2], [5, 2.6], [-1, 4]], true); c.fillStyle = o.side; c.fill(); }
    if (o.heel) { bCurve(c, [[-10.8, 3], [-11.2, -5], [-7.6, -5], [-6.6, 3]], true); c.fillStyle = o.heel; c.fill(); }
    c.strokeStyle = o.lace || '#fff'; c.lineWidth = 1.4; for (const [x, y] of [[4.6, -8.6], [7.6, -5.6], [11, -3.6]]) { c.beginPath(); c.moveTo(x - 2.6, y + 2.4); c.lineTo(x + 1.6, y - 0.2); c.stroke(); }
    bCurve(c, so, true); g = c.createLinearGradient(0, 2, 0, 9); g.addColorStop(0, sole.l); g.addColorStop(1, sole.s); c.fillStyle = g; c.fill();
    c.strokeStyle = sole.d; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-12, 6); c.quadraticCurveTo(8, 7, 27, 5.4); c.stroke();
  } };
}
const shoeSlide = (m, skin) => ({ draw(c, back) {   // 拖鞋：露脚趾
  const sk = back ? skin.s : skin.b; bCurve(c, [[-10, 4], [-10, -4], [-6, -9], [4, -8], [12, -2.6], [22, 0], [25.4, 3], [22, 6], [-6, 6]], true); c.strokeStyle = skin.d; c.lineWidth = 3 * BO; c.stroke(); c.fillStyle = sk; c.fill();
  c.strokeStyle = skin.d; c.lineWidth = 0.8; for (const x of [19, 21.6]) { c.beginPath(); c.moveTo(x, 0.6); c.lineTo(x + 0.4, 3.6); c.stroke(); }
  bCurve(c, [[-12, 4.6], [0, 5.4], [24, 4], [28, 5.6], [25, 9], [-10, 9], [-13, 7]], true); c.strokeStyle = m.d; c.lineWidth = 2.4 * BO; c.stroke(); c.fillStyle = m.b; c.fill();
  bCurve(c, [[1, 5.4], [3, -4], [8, -7.4], [14, -4], [17, 0], [17, 5.6]], true); c.lineWidth = 2; c.stroke(); const g = c.createLinearGradient(8, -7, 6, 6); g.addColorStop(0, m.l); g.addColorStop(1, m.s); c.fillStyle = g; c.fill();
} });
// ---------- 材质 ----------
const SK = {
  red: M('#cf9a7c', '#efc3a3', '#9a6349', '#3a1a14', '#ffb27a', { h: '#fbdcc2' }),
  gold: M('#c99c80', '#ecc7ab', '#94694f', '#33201c', '#bfe0ff', { h: '#fbe2cd' }),
  dark: M('#c08d6c', '#e2b492', '#8a5b43', '#2c1913', '#c3a6ff', { h: '#f4d3b8' })
};
const MT = {
  shirt: M('#831d2d', '#ad3644', '#4a0d1a', '#23060d', '#e0705c'), shirtb: M('#5f1322', '#7b1f2f', '#380a15', '#23060d', null),
  blk: M('#25252e', '#484856', '#101016', '#08080b', '#6a6a7c'), blkb: M('#1a1a21', '#2c2c36', '#0c0c11', '#08080b', null),
  denim: M('#26396e', '#4c69a8', '#131e40', '#0a1024', '#86a8dc'), denimb: M('#1b2a52', '#2a3f72', '#0f1833', '#0a1024', null),
  cow: M('#efe4ca', '#fffaf0', '#b7a585', '#2a1d16', '#cfe8ff'), cowb: M('#cbbfa4', '#e0d6c2', '#93866f', '#2a1d16', null),
  white: M('#ececf0', '#ffffff', '#adb0bf', '#24252f', '#d6ecff'),
  navy: M('#1f2740', '#3c4a70', '#0f1424', '#070a14', '#7f98c8'), navyb: M('#161c30', '#262f49', '#0a0e1a', '#070a14', null),
  glove: M('#cf1624', '#f2454a', '#6e0713', '#2a0309', null, { h: '#ffa39c' }), gloveb: M('#8f0e19', '#b01f29', '#4c050d', '#2a0309', null, { h: '#d8605e' }),
  aqua: M('#94bdbd', '#c3dedc', '#5c8489', '#1d2f36', '#cdbcff'), aquab: M('#6f979a', '#8db5b6', '#43666c', '#1d2f36', null),
  ash: M('#454951', '#646973', '#282b32', '#111217', '#8f86b0'), ashb: M('#33363d', '#474b54', '#1e2026', '#111217', null),
  slv: M('#3c4048', '#5d636e', '#202228', '#0c0d10', '#9a86d0'), slvb: M('#2b2e34', '#3f434b', '#17191d', '#0c0d10', null),
  tape: M('#ece7dc', '#ffffff', '#a89f90', '#2e2822', null)
};
const SOLE = M('#eee', '#ffffff', '#b8b8c0', '#8a8a94');
// ---------- 体型 ----------
const ARM_R = { u: [[0, 9.5, 10.5], [0.35, 10.8, 9.2], [1, 7.8, 8]], f: [[0, 7.6, 7.6], [0.3, 7.8, 7.4], [1, 5.6, 5.4]] };
const ARM_G = { u: [[0, 11, 11.5], [0.4, 12, 10.4], [1, 8.6, 8.8]], f: [[0, 8.6, 8.6], [0.32, 9, 8.4], [1, 6.4, 6.2]] };
const ARM_X = { u: [[0, 12, 12.5], [0.45, 14.6, 11.6], [1, 9.4, 9.8]], f: [[0, 9.8, 9.6], [0.32, 10.8, 9.4], [1, 6.8, 6.6]] };
const ARM_D = { u: [[0, 12, 12.5], [0.45, 13.4, 11.6], [1, 9.6, 10]], f: [[0, 9.8, 9.8], [0.3, 10.8, 9.8], [1, 6.8, 6.6]] };
const LEG_N = { t: [[0, 11.5, 13], [0.4, 12.4, 11.4], [1, 9.2, 9]], s: [[0, 9, 9], [0.35, 8.6, 10], [1, 7.2, 7.6]] };
const LEG_G = { t: [[0, 12.5, 14], [0.4, 13.6, 12.4], [1, 10, 9.8]], s: [[0, 9.8, 9.8], [0.35, 9.4, 10.8], [1, 8.4, 8.8]] };
const TOR_R = [[-0.2, 17, 18], [0, 16, 17], [0.28, 15.5, 16], [0.72, 23, 23], [0.95, 20.5, 21.5], [1.08, 9, 11]];
const TOR_G = [[-0.24, 20, 21], [0, 18.5, 19.5], [0.28, 18, 18.5], [0.72, 25.5, 25.5], [0.95, 23, 24], [1.08, 10, 12]];
const TOR_D = [[-0.2, 30, 24.5], [0, 33, 24.5], [0.24, 34.5, 24.5], [0.48, 32.5, 25.5], [0.74, 29, 27.5], [0.95, 24.5, 26.5], [1.08, 10, 13]];   // 新角色：宽松大 T 恤罩着大块头，前面一条直直的弧线垂下来
const TOR_X = [[-0.1, 19, 19], [0, 23, 19.5], [0.16, 32, 21], [0.34, 36, 22], [0.52, 33, 22.5], [0.65, 28, 24.5], [0.78, 27, 26.5], [0.95, 23, 25], [1.12, 9, 13]];   // 变身：厚胸 + 圆肚子
const W1 = [0, 0.22, 0.02, 0.26, 0.06, 0.2, -0.04, 0.18, 0.05], W2 = [0.05, 0.3, 0.08, 0.18, 0.34, 0.1, 0.02, 0.24, 0.1], W0 = [0, 0.03, 0.08, 0.1, 0.04, 0, 0.05, 0.08, 0];
// ---------- 小工具 ----------
function tOut(k, v0, v1 = 1.08) { const a = [], n = 7; for (let i = 0; i <= n; i++) a.push(k.T(bLerp(v0, v1, i / n), 1)); for (let i = n; i >= 0; i--) a.push(k.T(bLerp(v0, v1, i / n), -1)); return a; }
function tShade(c, k, m, v0, v1, amt = 1) {
  const o = tOut(k, v0, v1), g = c.createLinearGradient(...k.T(0.6, -1), ...k.T(0.6, 1)); g.addColorStop(0, m.s); g.addColorStop(0.42, m.b); g.addColorStop(0.78, m.l); g.addColorStop(1, m.b);
  bCurve(c, o, true); c.strokeStyle = m.d; c.lineWidth = 3.4 * BO; c.stroke(); c.fillStyle = g; c.fill();
}
const pQ = (k, L) => L.map(q => k.Q(q[0], q[1])), pT = (k, L) => L.map(q => k.T(q[0], q[1]));
const area = (c, pts, col, a = 1) => { if (a !== 1) c.globalAlpha *= a; bCurve(c, pts, true); c.fillStyle = col; c.fill(); if (a !== 1) c.globalAlpha /= a; };
const poly = (c, pts, col, st, w) => { bPoly(c, pts); if (st) { c.strokeStyle = st; c.lineWidth = w > 1.9 ? w * BO : w; c.stroke(); } c.fillStyle = col; c.fill(); };
const wire = (c, pts, col, w, a = 1) => { if (LOW && w < 1.3) return; if (a !== 1) c.globalAlpha *= a; bCurve(c, pts); c.strokeStyle = col; c.lineWidth = w; c.stroke(); if (a !== 1) c.globalAlpha /= a; };
const chin = (c, k, col, a = 0.5) => { area(c, pQ(k, [[1.07, -0.5], [1.0, -0.8], [0.9, -0.62], [0.84, -0.1], [0.85, 0.3], [0.92, 0.7], [1.0, 0.72], [1.07, 0.45]]), col, a); };
const neck = (c, k, m, w = 8) => { const a = k.Q(0.9, 0), b = [k.t[0] * (LIMB.torso + 14), k.t[1] * (LIMB.torso + 14)], B = new Bone(a, b, [[0, w, w + 1], [1, w - 1, w]], 0, 0); bPoly(c, B.out()); c.fillStyle = m.s; c.fill(); };
// 奶牛斑：不规则的一团
const COWT = [[0.82, -0.6, 0.11, 0.34, 1], [0.56, -0.24, 0.12, 0.26, 2], [0.46, -0.84, 0.11, 0.28, 3], [0.27, -0.34, 0.1, 0.32, 4], [0.17, -0.86, 0.09, 0.28, 5], [0.68, -0.98, 0.07, 0.16, 6], [0.88, -0.14, 0.06, 0.12, 7]];
function cowBlob(f, v, u, rv, ru, sd) { const r = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, k = 1.22 + 0.3 * Math.sin(a * 2 + sd * 2.1) + 0.3 * Math.sin(a * 3 + sd * 1.3); r.push(f(v + Math.sin(a) * rv * k, bCl(u + Math.cos(a) * ru * k, -0.985, 0.985))); } return r; }
function cowBone(c, B, L, dk) { for (const q of L) area(c, cowBlob((t, u) => B.p(t, u), ...q), q[4] % 2 ? dk[0] : dk[1]); }
const COWK = ['#4a2414', '#1f1512'], COWKB = ['#3a1c10', '#17100e'];
const COWA = [[0.24, 0.34, 0.16, 0.42, 1], [0.6, -0.5, 0.17, 0.36, 4], [0.82, 0.5, 0.12, 0.34, 3]];
// ---------- 腿 ----------
function legPair(c, k, far, P, mt, md, wave = [W1, W2]) {
  const h = far ? k.hpB : k.hpF, kn = far ? k.knB : k.knF, ft = far ? k.ftB : k.ftF, A = new Bone(h, kn, P.t), B = new Bone(kn, ft, P.s, 1, P.c1 === undefined ? 0.5 : P.c1);
  A.line(c, 3.4, mt.d); B.line(c, 3.4, md.d); A.fill(c, mt, wave[0]); B.fill(c, md, wave[1]); return [A, B];
}
function kneeFold(c, A, B, col, lit) {   // 膝盖后面的褶子，弯得越厉害越深
  const bend = bCl(1 - (A.dx * B.dx + A.dy * B.dy), 0, 1.6), a = 0.45 + bend * 0.4; c.globalAlpha *= Math.min(1, a);
  A.fold(c, 0.98, -0.9, 0.78, 0.35, 2, 1.5, col); A.fold(c, 0.92, -0.95, 0.62, -0.1, -1.5, 1.2, col); B.fold(c, 0.06, -0.92, 0.2, 0.3, -2, 1.4, col); B.fold(c, 0.16, -0.95, 0.36, -0.1, 1.5, 1, col);
  c.globalAlpha /= Math.min(1, a); if (lit) { A.fold(c, 0.86, 0.7, 1.02, 0.1, 2, 0.9, lit); B.fold(c, 0.02, 0.75, 0.16, 0.2, -1.5, 0.8, lit); }
}
function ankleFold(c, B, col, lit) { B.fold(c, 0.74, -0.9, 0.84, 0.6, 3, 1.3, col); B.fold(c, 0.88, 0.9, 0.93, -0.5, -2.5, 1.2, col); if (lit) B.fold(c, 0.79, -0.5, 0.88, 0.7, 2.5, 0.7, lit); }
function thighFold(c, A, col) { A.fold(c, 0.02, 0.8, 0.3, -0.5, 3, 1.4, col); A.fold(c, 0.12, 0.95, 0.42, 0.1, 2.5, 1.1, col); }
// ---------- 光膀子手臂 ----------
function bareArm(c, sh, el, hd, P, m, far) {
  const A = new Bone(sh, el, P.u), B = new Bone(el, hd, P.f, 1, 0.3); A.line(c, 3.2, m.d); B.line(c, 3.2, m.d); A.fill(c, m, W0, 0.6); B.fill(c, m, W0, 0.6);
  const s = m.s; A.fold(c, 0.06, -0.5, 0.42, 0.95, -4, 1, s); A.fold(c, 0.44, -0.1, 0.92, 0.35, -2, 0.9, s); A.fold(c, 0.5, -0.45, 0.86, -0.6, 2, 0.8, s);
  B.fold(c, 0.02, 0.5, 0.5, 0.15, 2.4, 0.9, s); B.fold(c, 0.12, -0.35, 0.72, -0.2, -1.5, 0.7, s);
  if (!far) { bFold(c, A.p(0.24, 0.45), A.p(0.74, 0.62), 1, 1.7, m.h); bFold(c, B.p(0.14, 0.5), B.p(0.5, 0.55), 1, 1.2, m.h); const q = A.p(0.02, 0.35); c.fillStyle = m.h; c.globalAlpha *= 0.7; c.beginPath(); c.ellipse(q[0], q[1], 3.8, 2.2, 0.3, 0, TAU); c.fill(); c.globalAlpha /= 0.7; }
  return [A, B];
}
// 爆衣后的上身：脂包肌，胸厚、肚子圆，肉是软的，所以转折都用大块明暗，不画腹肌
function bareTorso(c, k, m) {
  tShade(c, k, m, -0.02, 1.1); const s = m.s, h = m.h;
  area(c, pT(k, [[0, -1], [0.3, -1], [0.6, -1], [0.9, -1], [1, -0.8], [0.8, -0.66], [0.56, -0.74], [0.3, -0.6], [0, -0.6]]), s, 0.5);              // 背和侧腰的暗面
  // 肚子：一个大圆，亮面偏上，底下兜着一圈影子
  { const p = k.Q(0.34, 0.12), q = k.Q(0.44, 0.24), g = c.createRadialGradient(q[0], q[1], 2, p[0], p[1], 27); g.addColorStop(0, m.h); g.addColorStop(0.35, m.l); g.addColorStop(0.75, m.b); g.addColorStop(1, 'rgba(201,156,128,0)');
    bCurve(c, pQ(k, [[0.6, -0.1], [0.56, -0.5], [0.4, -0.74], [0.2, -0.68], [0.06, -0.3], [0.03, 0.2], [0.07, 0.7], [0.22, 0.97], [0.4, 0.98], [0.54, 0.8], [0.6, 0.4]]), true); c.fillStyle = g; c.fill(); }
  area(c, pQ(k, [[0.24, -0.76], [0.1, -0.44], [0.06, 0.1], [0.12, 0.7], [0.26, 0.98], [0.1, 0.98], [-0.02, 0.6], [-0.03, 0], [0.02, -0.6]]), s, 0.5);
  bFold(c, k.Q(0.34, -0.78), k.Q(0.05, -0.2), 5, 1.4, s); bFold(c, k.Q(0.44, -0.86), k.Q(0.34, -0.66), 1.4, 1.2, s); bFold(c, k.Q(0.28, -0.9), k.Q(0.2, -0.68), 1.4, 1.2, s);   // 侧腰挤出来的褶
  // 胸：两块厚厚的，下沿往下坠
  area(c, pQ(k, [[0.88, -0.03], [0.93, -0.5], [0.82, -0.84], [0.66, -0.82], [0.575, -0.45], [0.61, -0.05]]), m.l, 0.7);
  area(c, pQ(k, [[0.88, 0.07], [0.93, 0.5], [0.82, 0.95], [0.67, 0.96], [0.58, 0.52], [0.61, 0.09]]), m.l, 0.75);
  bFold(c, k.Q(0.7, -0.92), k.Q(0.6, 0), -6.5, 1.8, s); bFold(c, k.Q(0.6, 0.04), k.Q(0.69, 1), -5.5, 1.7, s); bFold(c, k.Q(0.86, 0.02), k.Q(0.6, 0.02), 0.6, 1, s);
  area(c, pQ(k, [[0.62, -0.74], [0.56, -0.42], [0.585, -0.04], [0.54, -0.05], [0.51, -0.42], [0.57, -0.76]]), s, 0.35); area(c, pQ(k, [[0.585, 0.08], [0.565, 0.5], [0.63, 0.94], [0.57, 0.94], [0.52, 0.5], [0.54, 0.08]]), s, 0.35);
  // 肚脐：上沿一道影，下沿一点亮
  { const p = k.Q(0.24, 0.16); c.save(); c.translate(p[0], p[1]); c.rotate(k.lean); c.scale(0.7 + 0.3 * k.c, 1); c.fillStyle = s; c.beginPath(); c.ellipse(0, 0, 2.7, 3.3, 0, 0, TAU); c.fill(); c.fillStyle = m.d; c.globalAlpha *= 0.6; c.beginPath(); c.ellipse(0, -0.6, 1.5, 2, 0, 0, TAU); c.fill(); c.restore(); bFold(c, k.Q(0.185, 0.02), k.Q(0.185, 0.32), -1.6, 1, h); }
  // 油亮的高光
  bFold(c, k.Q(0.84, -0.62), k.Q(0.86, -0.18), 1.6, 1.8, h); bFold(c, k.Q(0.85, 0.2), k.Q(0.82, 0.76), 1.6, 1.7, h); bFold(c, k.Q(0.47, 0.34), k.Q(0.3, 0.72), -3.2, 2.2, h); bFold(c, k.Q(0.46, -0.36), k.Q(0.5, -0.06), 1.2, 1.3, h);
  c.fillStyle = '#8f5442'; for (const q of [-0.56, 0.64]) { const p = k.Q(0.68, q); c.beginPath(); c.ellipse(p[0], p[1], 2.1, 1.6, k.lean, 0, TAU); c.fill(); }
  bFold(c, k.Q(1.04, -0.36), k.Q(0.94, -0.03), 1, 0.9, s); bFold(c, k.Q(1.04, 0.34), k.Q(0.94, 0.05), -1, 0.9, s); chin(c, k, s, 0.65);
}
// ---------- 哪种手：拳 / 立掌 / 张开 ----------
const handKind = (F, far, G) => { const st = F.state; if (F.hk && F.hk[far ? 1 : 0]) return F.hk[far ? 1 : 0]; if (st === 'launched' || st === 'down' || st === 'ko' || st === 'stun') return 'open'; const a = far ? F.pose.aB : F.pose.aF; if (G && (F.pose.prop || /_md/.test(F.actName || ''))) return 'fist'; if (G && st === 'action') { const e = a[1] < 0.75 && a[0] > 0.6; if (e) return /grab|s1|n1|n2/.test(F.actName || '') ? 'palm' : 'open'; } if (G && a[1] < 0.3 && a[0] > 1) return 'open'; return 'fist'; };
const D = {};
function mixHex(a, b, t) { const f = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map(i => Math.round(bLerp(f(a, i), f(b, i), t)).toString(16).padStart(2, '0')).join(''); }
const SKB = {}; for (const q in SK) { const m = SK[q]; SKB[q] = M(mixHex(m.b, m.s, 0.45), m.b, mixHex(m.s, m.d, 0.25), m.d, null, { h: m.l }); }
// ---------- 隆帝：深红短袖、黑裤、斜挎包、黑鞋白底 ----------
D.red = {
  sw: 19, hw: 1, torso: TOR_R,
  arm(c, F, k, far) {
    const j = far ? MT.shirtb : MT.shirt, s = far ? k.shB : k.shF, e = far ? k.elB : k.elF, h = far ? k.hdB : k.hdF, m = far ? SKB.red : SK.red;
    const [A] = bareArm(c, s, e, h, ARM_R, m, far), S = new Bone(s, A.p(0.94, 0), [[0, 11.6, 12.2], [0.45, 12.6, 11.8], [1, 11.8, 11.8]], 1, 0.06);
    S.line(c, 3.4, j.d); S.fill(c, j, W1);
    S.fold(c, 0.1, -0.9, 0.4, 0.6, -3, 1.4, j.s); S.fold(c, 0.5, -0.95, 0.74, 0.5, -3, 1.4, j.s); S.fold(c, 0.86, 0.9, 0.66, -0.3, 2, 1.2, j.s);
    if (!far) { S.fold(c, 0.16, 0.2, 0.42, 0.75, -2, 1, j.l); S.fold(c, 0.56, -0.3, 0.76, 0.6, -2, 0.8, j.l); }
    wire(c, [S.p(0.89, -0.98), S.p(0.93, 0), S.p(0.89, 0.98)], j.s, 1.1);   // 袖口的车线
    if (F.boxT > 0) bGlove(c, e, h, far ? MT.gloveb : MT.glove, !far, MT.tape, far ? k.wB : k.wF); else bHand(c, e, h, m, !far, handKind(F, far), far ? k.wB : k.wF);
  },
  leg(c, F, k, far) {
    const m = far ? MT.blkb : MT.blk, [A, B] = legPair(c, k, far, { t: LEG_N.t, s: [[0, 9.2, 9.4], [0.4, 8.8, 10.2], [0.8, 8.2, 9], [1, 6.4, 6.8]] }, m, m);
    thighFold(c, A, m.s); kneeFold(c, A, B, m.s, far ? null : m.l); ankleFold(c, B, m.s, far ? null : m.l);
    if (!far) { wire(c, [A.p(0.04, 0.88), A.p(0.17, 0.5), A.p(0.2, 0.05)], m.s, 1.2); wire(c, [A.p(0.24, -0.3), A.p(0.6, -0.34), A.p(1, -0.28)], m.s, 1.1); wire(c, [B.p(0.05, -0.3), B.p(0.5, -0.34), B.p(0.9, -0.3)], m.s, 1.1); }
    bShoe(c, far ? k.knB : k.knF, far ? k.ftB : k.ftF, D.red.shoe, far, k.gy);
  },
  shoe: shoeSneaker(M('#1b1b21', '#43434f', '#0b0b0f', '#050507'), SOLE, { lace: '#8b8b98', toe: '#2c2c35', side: '#3a3a45' }),
  body(c, F, k) {
    const j = MT.shirt; neck(c, k, SK.red); tShade(c, k, j, -0.09, 1.06);
    area(c, pT(k, [[-0.06, -1], [0.3, -1], [0.7, -1], [0.98, -1], [0.9, -0.66], [0.62, -0.72], [0.4, -0.46], [0.2, -0.62], [-0.04, -0.5]]), j.s, 0.6);
    area(c, pQ(k, [[0.82, 0.1], [0.84, 0.6], [0.7, 0.84], [0.58, 0.5], [0.64, 0.12]]), j.l, 0.4);
    for (const a of [[0.62, -0.95, 0.5, -0.2, -4, 1.4], [0.38, -0.95, 0.22, -0.15, -4, 1.4], [0.56, 0.95, 0.42, 0.2, 3, 1.3], [0.3, 0.98, 0.12, 0.2, 3, 1.4], [0.2, -0.5, 0.02, 0.0, -2, 1.1], [0.46, 0.5, 0.3, -0.1, 2, 1]]) bFold(c, k.Q(a[0], a[1]), k.Q(a[2], a[3]), a[4], a[5], j.s);
    bFold(c, k.Q(0.76, 0.5), k.Q(0.5, 0.62), 2, 1.3, j.l); bFold(c, k.Q(0.44, -0.3), k.Q(0.28, 0.06), 2, 1, j.l); bFold(c, k.Q(0.26, 0.7), k.Q(0.1, 0.4), 2, 1, j.l);
    poly(c, pQ(k, [[1.08, -0.3], [0.96, -0.28], [0.9, -0.04], [0.92, 0.2], [1.0, 0.36], [1.08, 0.34]]), SK.red.s); wire(c, pQ(k, [[1.05, -0.36], [0.95, -0.28], [0.88, -0.02], [0.92, 0.24], [1.02, 0.42]]), j.d, 4); wire(c, pQ(k, [[1.05, -0.36], [0.95, -0.28], [0.88, -0.02], [0.92, 0.24], [1.02, 0.42]]), j.l, 2.4);   // 圆领
    wire(c, [k.T(-0.045, -0.98), k.T(-0.06, 0), k.T(-0.045, 0.98)], j.s, 1.1); chin(c, k, j.d, 0.5);
    // 斜挎包
    const st = pQ(k, [[1.0, -0.62], [0.6, -0.1], [0.06, 0.78]]); wire(c, st, '#050507', 6); wire(c, st, '#232329', 4.2); wire(c, st, '#50505c', 0.9, 0.8);
    const p = k.T(0.17, -1.04); c.save(); c.translate(p[0], p[1]); c.rotate(k.lean + k.sway.a * 0.6); roundRect(c, -11, -11, 18, 24, 5); c.strokeStyle = '#050507'; c.lineWidth = 2.2; c.stroke(); const g = c.createLinearGradient(-11, 0, 8, 0); g.addColorStop(0, '#111115'); g.addColorStop(1, '#3a3a44'); c.fillStyle = g; c.fill();
    roundRect(c, -9, 0, 14, 10.6, 3); c.strokeStyle = '#0a0a0d'; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = '#7d7f8a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8.4, -5); c.lineTo(4.6, -5); c.stroke(); c.fillStyle = '#b9bcc6'; c.fillRect(1.8, -6.2, 1.8, 4); c.restore();
  }
};
// ---------- 安皇：奶牛纹衬衫敞开、白T、牛仔裤、皮带、白鞋；变身后光膀子短裤拖鞋 ----------
D.gold = {
  sw: 21.5, hw: 1.15, torso: TOR_G,
  arm(c, F, k, far) {
    const j = far ? MT.cowb : MT.cow, s = far ? k.shB : k.shF, e = far ? k.elB : k.elF, h = far ? k.hdB : k.hdF, m = far ? SKB.gold : SK.gold;
    const [A] = bareArm(c, s, e, h, ARM_G, m, far), S = new Bone(s, A.p(0.84, 0), [[0, 13, 13.4], [0.5, 14, 13.2], [1, 14.4, 14]], 1, 0.05);
    S.line(c, 3.4, j.d); S.fill(c, j, W1, 0); cowBone(c, S, COWA, far ? COWKB : COWK); S.fold(c, 0.16, -0.8, 0.7, 0.2, -3, 1.3, j.s); S.fold(c, 0.6, 0.9, 0.76, -0.4, 3, 1.1, j.s); wire(c, [S.p(0.86, -0.98), S.p(0.9, 0), S.p(0.86, 0.98)], j.s, 1.1);
    bHand(c, e, h, m, !far, handKind(F, far, 1), far ? k.wB : k.wF, 1.1);
  },
  leg(c, F, k, far) {
    const m = far ? MT.denimb : MT.denim, [A, B] = legPair(c, k, far, LEG_G, m, m); thighFold(c, A, m.s); area(c, [A.p(0.3, 0.55), A.p(0.55, 0.62), A.p(0.84, 0.4), A.p(0.7, -0.05), A.p(0.4, 0.1)], m.l, 0.5); kneeFold(c, A, B, m.s, m.l); ankleFold(c, B, m.s, m.l); area(c, [B.p(0.16, 0.5), B.p(0.4, 0.55), B.p(0.62, 0.3), B.p(0.4, 0.05), B.p(0.18, 0.1)], m.l, 0.35);
    if (!far) { wire(c, [A.p(0.05, -0.34), A.p(0.5, -0.36), A.p(0.98, -0.3)], m.s, 1.2); wire(c, [A.p(0.05, -0.26), A.p(0.5, -0.28), A.p(0.98, -0.22)], '#8a7a5c', 0.8, 0.7); wire(c, [B.p(0.05, -0.3), B.p(0.5, -0.34), B.p(0.84, -0.3)], m.s, 1.2); wire(c, [A.p(0.04, 0.9), A.p(0.16, 0.5), A.p(0.18, 0.05)], '#8a7a5c', 0.9, 0.8); }
    wire(c, [B.p(0.9, -0.98), B.p(0.93, 0), B.p(0.9, 0.98)], m.s, 1.1); bShoe(c, far ? k.knB : k.knF, far ? k.ftB : k.ftF, D.gold.shoe, far, k.gy);
  },
  shoe: shoeSneaker(MT.white, M('#fff', '#ffffff', '#c9ccd8', '#9a9eb0'), { side: '#c4c8d6', lace: '#a2a8ba', toe: '#dcdfe8' }),
  body(c, F, k) {
    const j = MT.cow, w = MT.white; neck(c, k, SK.gold, 8.6); tShade(c, k, w, -0.06, 1.05); area(c, pQ(k, [[0.8, -0.1], [0.82, 0.3], [0.62, 0.42], [0.56, 0.02]]), w.l, 0.8); bFold(c, k.Q(0.62, -0.2), k.Q(0.54, 0.56), -4, 1.5, w.s); bFold(c, k.Q(0.44, 0.5), k.Q(0.24, 0.02), 3, 1.4, w.s); bFold(c, k.Q(0.3, 0.55), k.Q(0.12, 0.05), 3, 1.2, w.s); wire(c, pQ(k, [[1.0, -0.26], [0.89, -0.06], [0.89, 0.1], [1.0, 0.3]]), w.s, 1.8);
    if (!F.noBelt) { poly(c, [k.T(-0.05, -0.98), k.T(0.09, -1), k.T(0.07, 0), k.T(0.09, 1), k.T(-0.05, 0.98), k.T(-0.07, 0)], '#17171b', '#050507', 1.6); wire(c, [k.T(0.07, -1), k.T(0.05, 0), k.T(0.07, 1)], '#55555f', 0.9); const p = k.Q(0.01, 0.06); c.save(); c.translate(p[0], p[1]); c.rotate(k.lean); roundRect(c, -6, -5.4, 12, 10.8, 2); c.strokeStyle = '#2a2c33'; c.lineWidth = 2; c.stroke(); const g = c.createLinearGradient(-6, -5, 6, 5); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#aab0bd'); g.addColorStop(1, '#6a7080'); c.fillStyle = g; c.fill(); c.fillStyle = '#17171b'; c.fillRect(-2.6, -2.4, 5.2, 4.8); c.restore(); }
    const T = k.T;
    // 奶牛纹衬衫敞开：近侧衣襟
    const um = k.mid + -0.2 * (1 + k.mid), A = [T(1.06, -0.5), T(0.98, -0.94), T(0.72, -1.05), T(0.3, -1.08), T(0.05, -1.1)], E1 = [T(0.03, bLerp(-1.1, um, 0.55)), T(0.05, um - 0.02), T(0.26, um), T(0.62, um + 0.02), T(0.88, um - 0.02), T(1.06, um + 0.06)];
    const g = c.createLinearGradient(...k.T(0.5, -1.1), ...k.T(0.5, um)); g.addColorStop(0, j.s); g.addColorStop(0.4, j.b); g.addColorStop(1, j.l); poly(c, A.concat(E1), g, j.d, 3);
    const W = um + 1.06; for (const q of COWT) { const v = q[0], u = -1.05 + (q[1] + 1) * W * 1.1; if (u > um + 0.02) continue; area(c, cowBlob((vv, uu) => T(vv, bCl(uu, -1.06, um - 0.03)), v, u, q[2], q[3] * W, q[4]), q[4] % 2 ? COWK[0] : COWK[1]); }
    area(c, [T(0.95, -0.98), T(0.6, -1.05), T(0.2, -1.06), T(0.07, -1.08), T(0.07, -0.8), T(0.24, -0.76), T(0.5, -0.86), T(0.76, -0.74)], '#4d3a2a', 0.26);
    bFold(c, T(0.7, -0.9), T(0.5, um - 0.12), -3, 1.3, '#8a7760'); bFold(c, T(0.36, -0.96), T(0.12, um - 0.1), -3, 1.3, '#8a7760'); bFold(c, T(0.3, -0.8), T(0.07, -0.72), 1, 1.3, '#8a7760');
    wire(c, [T(0.06, um - 0.09), T(0.26, um - 0.08), T(0.62, um - 0.06), T(0.9, um - 0.09)], j.s, 0.9, 0.9); c.fillStyle = '#5a4634'; for (const v of [0.6, 0.36, 0.13]) { const p = T(v, um - 0.045); c.beginPath(); c.arc(p[0], p[1], 1.3, 0, TAU); c.fill(); }
    // 远侧衣襟
    const q0 = k.mid + 0.52 * (1 - k.mid); const E2 = [T(1.06, k.mid + 0.3 * (1 - k.mid)), T(0.88, q0 - 0.02), T(0.5, q0 + 0.04), T(0.2, q0 + 0.06), T(0.05, q0 + 0.07)], B2 = [T(0.05, 1.1), T(0.3, 1.06), T(0.72, 1.05), T(0.98, 0.94)]; poly(c, E2.concat(B2), j.b, j.d, 3); area(c, cowBlob(T, 0.56, (q0 + 1.06) / 2 + 0.05, 0.1, (1 - q0) * 0.45, 2), COWK[1]); area(c, cowBlob(T, 0.2, (q0 + 1.06) / 2 + 0.06, 0.09, (1 - q0) * 0.4, 5), COWK[0]);
    // 衬衫领
    poly(c, pQ(k, [[1.1, -0.26], [1.04, -0.52], [0.84, -0.5], [0.72, -0.2], [0.92, -0.18]]), j.l, j.d, 1.5); poly(c, pQ(k, [[1.1, 0.3], [1.04, 0.6], [0.84, 0.62], [0.74, 0.3], [0.92, 0.22]]), j.l, j.d, 1.5);
    chin(c, k, '#33261d', 0.5);
  },
  bulk: { belly: true, torso: TOR_X, sw: 24, hw: 1.3,
    arm(c, F, k, far) { const m = far ? SKB.gold : SK.gold; bareArm(c, far ? k.shB : k.shF, far ? k.elB : k.elF, far ? k.hdB : k.hdF, ARM_X, m, far); bHand(c, far ? k.elB : k.elF, far ? k.hdB : k.hdF, m, !far, handKind(F, far, 1), far ? k.wB : k.wF, 1.14); },
    leg(c, F, k, far) { const m = far ? SKB.gold : SK.gold, s = far ? MT.navyb : MT.navy, [A, B] = legPair(c, k, far, { t: [[0, 13, 14], [1, 10, 10]], s: [[0, 9.4, 9.4], [0.32, 8.6, 11.8], [1, 6.4, 6.6]] }, m, m, [W0, W0]); B.fold(c, 0.1, -0.5, 0.6, -0.7, -2, 1, m.s); B.fold(c, 0.12, 0.3, 0.8, 0.2, 1, 0.8, m.s); if (!far) B.fold(c, 0.14, 0.5, 0.6, 0.52, 1, 1.3, m.h);
      const S = new Bone(far ? k.hpB : k.hpF, A.p(0.86, 0), [[0, 15, 16], [0.5, 16.4, 16], [1, 16.6, 16]], 1, 0.08); S.line(c, 3.4, s.d); S.fill(c, s, W2); S.fold(c, 0.05, 0.4, 0.9, 0.3, 2, 1.6, s.s); S.fold(c, 0.1, -0.35, 0.95, -0.4, -2, 1.7, s.s); if (!far) { S.fold(c, 0.2, 0.6, 0.85, 0.66, 1, 1.3, s.l); } wire(c, [S.p(0.9, -1), S.p(0.94, 0), S.p(0.9, 1)], s.s, 1.1); bShoe(c, far ? k.knB : k.knF, far ? k.ftB : k.ftF, D.gold.slide, far, k.gy); },
    body(c, F, k) { neck(c, k, SK.gold, 11); bareTorso(c, k, SK.gold); const s = MT.navy, top = [k.T(0.11, -1.02), k.T(0.05, -0.5), k.T(0.015, 0), k.T(0.0, 0.5), k.T(0.02, 1.0)];   // 裤头被肚子压着，前面低后面高
      bPoly(c, top.concat([k.T(-0.1, 1.04), k.T(-0.14, 0), k.T(-0.09, -1.04)])); c.strokeStyle = s.d; c.lineWidth = 1.8; c.stroke(); c.fillStyle = s.b; c.fill(); wire(c, top.map(p => [p[0] - k.t[0] * 2.4, p[1] - k.t[1] * 2.4]), s.l, 1.2, 0.8); } },
  slide: shoeSlide(MT.blk, SK.gold)
};
// ---------- 第三个角色（拿短刀、暗属性）：淡青宽松 T 恤、深灰及膝短裤、光脚；变身后手臂套上黑袖套（口罩在头像里） ----------
const barefoot = skin => ({ draw(c, back) {
  const sk = back ? SKB[skin] : SK[skin], P = [[-11, 6], [-11.6, 0], [-9.4, -6], [-4, -10], [4, -8.6], [12, -3.4], [20, 0.2], [25.4, 2.4], [27, 5.4], [24.6, 8.6], [14, 8.8], [4, 7.4], [-5, 8.8]];
  bCurve(c, P, true); c.strokeStyle = sk.d; c.lineWidth = 3 * BO; c.stroke(); const g = c.createLinearGradient(4, -9, 0, 9); g.addColorStop(0, sk.l); g.addColorStop(0.5, sk.b); g.addColorStop(1, sk.s); c.fillStyle = g; c.fill();
  c.strokeStyle = sk.s; c.lineWidth = 0.9; for (const [x, y] of [[17.4, 0.8], [19.8, 1.8], [22, 2.8]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y + 2.6, x + 1.4, 8); c.stroke(); }
  c.fillStyle = sk.h || sk.l; c.beginPath(); c.ellipse(24.6, 4.2, 1.8, 1.1, 0.5, 0, TAU); c.fill(); bFold(c, [0, -7.4], [12, -2.4], -1, 1.1, sk.h || sk.l); bFold(c, [-7, 1], [-4, -5], 1.4, 1, sk.s);
} });
// 短刀：刀尖朝 -y，握把在原点。手肘弯着时刀竖起来，手臂打直时顺着手臂刺出去
function bKnife(c, x, y, a, lit, len = 1) {   // 小刀：握点 (x, y)，刀尖朝 a；len 斜着看时短一点
  c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); if (len !== 1) c.scale(1, len); c.lineJoin = 'round';
  if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = 'rgba(150,90,255,0.9)'; c.shadowBlur = 0; const g = c.createRadialGradient(0, -32, 2, 0, -32, 34); g.addColorStop(0, 'rgba(140,80,255,0.42)'); g.addColorStop(1, 'rgba(90,40,200,0)'); c.scale(0.62, 1.15); c.fillStyle = g; c.beginPath(); c.arc(0, -29, 34, 0, TAU); c.fill(); c.restore(); }
  // 刀身：刀背直、刀刃弧，尖头往前收（家里切菜那种）
  bPoly(c, [[-3.4, -10], [-3.8, -12], [3.8, -12], [3.4, 11], [-3.2, 11]]); c.strokeStyle = '#060608'; c.lineWidth = 2; c.stroke(); let g = c.createLinearGradient(-4, 0, 4, 0); g.addColorStop(0, '#15151a'); g.addColorStop(0.6, '#3a3a44'); g.addColorStop(1, '#17171c'); c.fillStyle = g; c.fill();
  const B = () => { c.beginPath(); c.moveTo(-3.6, -12); c.lineTo(-3.4, -44); c.quadraticCurveTo(-3, -53, -1.4, -58); c.quadraticCurveTo(5.6, -47, 7, -32); c.quadraticCurveTo(7.6, -20, 6.4, -12); c.closePath(); };
  B(); c.strokeStyle = '#0a0a10'; c.lineWidth = 1.8; c.stroke(); g = c.createLinearGradient(-4, 0, 7.4, 0); g.addColorStop(0, '#2a2c38'); g.addColorStop(0.5, '#6d7180'); g.addColorStop(0.72, '#aeb4c4'); g.addColorStop(1, '#f4f6ff'); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-1.4, -57); c.quadraticCurveTo(5.4, -46.6, 6.7, -32); c.quadraticCurveTo(7.3, -20, 6.2, -13); c.stroke();
  c.strokeStyle = 'rgba(20,22,34,0.55)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(3.6, -13); c.quadraticCurveTo(4.2, -34, 0.4, -51); c.stroke();
  c.restore();
}
// 插在裤袋里的手：裤子上鼓起一块，袋口一道线
function pocket(c, k) {
  const h = k.hdB, e = k.elB, a = Math.atan2(h[1] - e[1], h[0] - e[0]), m = MT.ash; c.save(); c.translate(h[0], h[1]); c.rotate(a - Math.PI / 2); c.lineJoin = 'round'; c.lineCap = 'round';
  bCurve(c, [[-9, -3], [0, -1], [10, -4], [12, 6], [10, 16], [2, 20], [-7, 16], [-10, 7]], true); c.strokeStyle = m.d; c.lineWidth = 2.6; c.stroke(); const g = c.createLinearGradient(-10, 0, 12, 0); g.addColorStop(0, m.s); g.addColorStop(0.45, m.l); g.addColorStop(1, m.b); c.fillStyle = g; c.fill();
  c.strokeStyle = m.d; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(0, 0.5, 11, -5); c.stroke(); c.strokeStyle = '#d9dbe0'; c.globalAlpha *= 0.75; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8.6, -2.2); c.quadraticCurveTo(0, 2, 10, -3); c.stroke(); c.globalAlpha /= 0.75;
  c.strokeStyle = m.s; c.lineWidth = 1.1; for (const x of [-3.6, 1.4, 6]) { c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x + 0.8, 11, x - 0.4, 15.5); c.stroke(); }
  c.restore();
}
D.dark = {
  sw: 24.5, hw: 1.45, torso: TOR_D, sil: { arm: ARM_D, sleeve: [[0, 15, 15.6], [0.5, 17, 16.4], [1, 18, 17]], thigh: [[0, 17, 18], [0.8, 17.6, 17.4], [1, 12, 12]], shin: [[0, 10.4, 10.6], [0.32, 10, 12.8], [1, 7.4, 7.6]] },
  arm(c, F, k, far) {
    const j = far ? MT.aquab : MT.aqua, s = far ? k.shB : k.shF, e = far ? k.elB : k.elF, h = far ? k.hdB : k.hdF, m = far ? SKB.dark : SK.dark, mask = maskOn(F), sl = far ? MT.slvb : MT.slv, wr = far ? k.wB : k.wF;
    const [A, B] = bareArm(c, s, e, h, ARM_D, mask ? Object.assign({}, sl, { h: sl.l }) : m, far);
    if (mask) { for (const q of [0.12, 0.3, 0.5]) B.fold(c, q, -0.8, q + 0.12, 0.7, 2, 1.1, sl.s); wire(c, [B.p(0.93, -0.98), B.p(0.96, 0), B.p(0.93, 0.98)], sl.d, 1.3); if (!far) wire(c, [B.p(0.2, 0.5), B.p(0.5, 0.42), B.p(0.86, 0.45)], sl.r, 1, 0.7); }
    // 宽松的落肩袖，盖到手肘上面一点，袖口敞着
    const S = new Bone(s, A.p(0.9, 0), [[0, 14.4, 15], [0.45, 16.2, 15.4], [1, 17.4, 16]], 1, 0.05); S.line(c, 3.4, j.d); S.fill(c, j, W1, 0.4);
    S.fold(c, 0.08, -0.9, 0.46, 0.5, -4, 1.6, j.s); S.fold(c, 0.4, -0.96, 0.78, 0.35, -4, 1.5, j.s); S.fold(c, 0.9, 0.92, 0.6, -0.2, 3, 1.3, j.s); S.fold(c, 0.7, 0.9, 0.42, 0.1, 2, 1, j.s);
    if (!far) { S.fold(c, 0.14, 0.2, 0.44, 0.78, -2, 1.1, j.l); S.fold(c, 0.52, -0.3, 0.8, 0.55, -2.4, 1, j.l); }
    wire(c, [S.p(0.9, -0.98), S.p(0.94, 0), S.p(0.9, 0.98)], j.s, 1.1);
    const n = far || F.noKnife || qnBare(F) ? null : dkInHand(F, k, F.pose), sp = n && n.sp, top = sp && sp.open, hk = top ? 'open' : far && duSnapHand(F) || handKind(F, far), kn = () => bKnife(c, n.x + (n.sp ? 0 : 1.5 * Math.cos(n.a + 1.57)), n.y + (n.sp ? 0 : 1.5 * Math.sin(n.a + 1.57)), n.a, mask, n.len);
    if (n && !top && hk === 'fist') kn(); if (!(far && F.pose.pk > 0.55)) bHand(c, e, h, /snap/.test(hk) ? SK.dark : m, !far, hk, wr, /snap/.test(hk) ? 1.3 : 1.08); if (top) kn();   // 耍起来时刀套在手指上，画在手前面
  },
  leg(c, F, k, far) {
    const m = far ? SKB.dark : SK.dark, s = far ? MT.ashb : MT.ash, [A, B] = legPair(c, k, far, { t: [[0, 14, 15], [1, 11.4, 11.4]], s: [[0, 10.4, 10.4], [0.32, 9.8, 12.6], [1, 7.2, 7.4]] }, m, m, [W0, W0]);
    B.fold(c, 0.12, -0.5, 0.62, -0.72, -2, 1, m.s); B.fold(c, 0.14, 0.3, 0.8, 0.2, 1, 0.8, m.s); if (!far) B.fold(c, 0.16, 0.5, 0.6, 0.52, 1, 1.4, m.h);
    // 短裤：裤腿又宽又直，盖到膝盖
    const h0 = far ? k.hpB : k.hpF, kn = far ? k.knB : k.knF, S = new Bone(h0, [h0[0] + (kn[0] - h0[0]) * 1.12, h0[1] + (kn[1] - h0[1]) * 1.12], [[0, 17.5, 18.5], [0.5, 18, 17.6], [1, 18.2, 17]], 1, 0.06); S.line(c, 3.4, s.d); S.fill(c, s, W2, 0.3);
    S.fold(c, 0.05, 0.4, 0.86, 0.25, 2.4, 1.7, s.s); S.fold(c, 0.1, -0.35, 0.92, -0.45, -2.4, 1.8, s.s); S.fold(c, 0.3, 0.95, 0.72, 0.5, 2, 1.2, s.s); if (!far) { S.fold(c, 0.18, 0.62, 0.84, 0.7, 1, 1.4, s.l); S.fold(c, 0.3, 0, 0.8, -0.06, 1.4, 1, s.l); }
    wire(c, [S.p(0.92, -1), S.p(0.96, 0), S.p(0.92, 1)], s.s, 1.2); if (!far) wire(c, [S.p(0.1, 0.05), S.p(0.26, 0.24), S.p(0.4, 0.2)], '#d9dbe0', 1.4, 0.8);   // 裤袋边露出来的一点白
    bShoe(c, far ? k.knB : k.knF, far ? k.ftB : k.ftF, D.dark.shoe, far, k.gy);
  },
  shoe: barefoot('dark'),
  body(c, F, k) {
    const j = MT.aqua; if (F.pose.pk > 0.55) pocket(c, k); neck(c, k, SK.dark, 11); tShade(c, k, j, -0.15, 1.06);
    area(c, pT(k, [[-0.1, -1], [0.2, -1], [0.6, -1], [0.98, -1], [0.88, -0.7], [0.6, -0.74], [0.3, -0.56], [0.02, -0.66], [-0.11, -0.56]]), j.s, 0.5);
    area(c, pQ(k, [[0.84, 0.05], [0.86, 0.6], [0.7, 0.86], [0.56, 0.6], [0.6, 0.1]]), j.l, 0.5); area(c, pQ(k, [[0.5, 0.2], [0.46, 0.7], [0.28, 0.86], [0.18, 0.5], [0.3, 0.16]]), j.l, 0.28);
    area(c, pQ(k, [[0.06, -0.5], [0.0, 0.2], [0.06, 0.95], [-0.06, 0.95], [-0.12, 0.2], [-0.09, -0.5]]), j.s, 0.4);   // 下摆往里收的影子
    for (const a of [[0.66, -0.95, 0.46, -0.2, -5, 1.6], [0.4, -0.96, 0.16, -0.2, -5, 1.6], [0.58, 0.96, 0.44, 0.25, 3, 1.3], [0.16, 0.98, -0.04, 0.3, 3, 1.5], [0.3, -0.5, -0.09, -0.2, -2.4, 1.5], [0.5, 0.35, -0.02, 0.1, 3, 1.1], [0.12, 0.62, -0.11, 0.56, 1.6, 1.4], [0.1, -0.72, -0.11, -0.6, -1.6, 1.4]]) bFold(c, k.Q(a[0], a[1]), k.Q(a[2], a[3]), a[4], a[5], j.s);
    bFold(c, k.Q(0.76, 0.46), k.Q(0.42, 0.66), 3, 1.5, j.l); bFold(c, k.Q(0.46, -0.28), k.Q(0.1, 0), 2.4, 1.2, j.l); bFold(c, k.Q(0.2, 0.74), k.Q(-0.08, 0.7), 1.6, 1.3, j.l);
    poly(c, pQ(k, [[1.08, -0.34], [0.99, -0.32], [0.93, -0.04], [0.95, 0.22], [1.02, 0.38], [1.08, 0.36]]), SK.dark.s); const col = pQ(k, [[1.06, -0.42], [0.98, -0.34], [0.905, -0.04], [0.94, 0.26], [1.03, 0.46]]); wire(c, col, j.d, 5); wire(c, col, j.b, 3.4); wire(c, col, j.l, 1.1, 0.9);
    wire(c, [k.T(-0.11, -0.98), k.T(-0.125, 0), k.T(-0.11, 0.98)], j.s, 1.2); chin(c, k, j.d, 0.55);
  }
};
// ---------- 总入口 ----------
const def = F => { const B = D[F.ch.id]; return F.bulkT > 0 && B.bulk ? B.bulk : B; };
// 站着不动时身体两帧重画一次（两个人错开），中间那帧直接贴上一张：呼吸的起伏看不出差别，手机省一半的活
const BUF = new WeakMap(), BW = 300, BH = 370, BX = 150, BY = 330;
function still(F) { return F.state === 'idle' && F.y >= GROUND - 1 && !F.act && !F.squash && F.hurtT <= 0 && !dkSpin(F); }
function draw(ctx, F0, tint) {
  if (tint || !F0.opp) return draw0(ctx, F0, tint);
  const m = ctx.getTransform(), s = m.a, st = still(F0); if (!st && m.d > 0) return draw0(ctx, F0, tint);   // m.d < 0 是商场地砖上的倒影：整个人先画好再淡淡贴上去，关节处才不会叠出一块块深浅
  if (!(s > 0.3) || Math.abs(m.b) > 1e-4 || Math.abs(m.c) > 1e-4 || Math.abs(Math.abs(m.d) - s) > 1e-3) return draw0(ctx, F0, tint);
  let b = BUF.get(F0); if (!b) { const c = document.createElement('canvas'); BUF.set(F0, b = { c, x: c.getContext('2d'), f: -9, k: '', s: 0 }); }
  if (m.d > 0 && b.s !== s) { b.s = s; return draw0(ctx, F0, tint); }   // 镜头正在推拉：大小每帧都变，存了也用不上
  const k = [s.toFixed(4), F0.face, F0.boxT > 0, F0.bulkT > 0, maskOn(F0), F0.ch.id, lite()].join(), d = FRAME - b.f;
  if (k !== b.k || d < 0 || d > (st ? 1 : 0)) {
    const w = Math.ceil(BW * s), h = Math.ceil(BH * s); if (b.c.width !== w || b.c.height !== h) { b.c.width = w; b.c.height = h; } else { b.x.setTransform(1, 0, 0, 1, 0, 0); b.x.clearRect(0, 0, w, h); }
    b.x.setTransform(s, 0, 0, s, BX * s - F0.x * s, BY * s - F0.y * s); b.x.globalAlpha = 1; draw0(b.x, F0, null); b.f = b.k ? FRAME : FRAME - (F0.side ? 1 : 0); b.k = st ? k : '-';
  }
  ctx.save(); ctx.setTransform(1, 0, 0, Math.sign(m.d), Math.round(m.a * F0.x + m.e), Math.round(m.d * F0.y + m.f)); ctx.drawImage(b.c, -BX * s, -BY * s); ctx.restore();
}
function draw0(ctx, F0, tint) {
  const F = MOTION.view(F0);
  const X = def(F), p = F.pose, k = bSkel(F, X);
  ctx.save();
  if (X !== D[F.ch.id]) { ctx.translate(F.x, F.y); ctx.scale(BULK_SIZE, BULK_SIZE); ctx.translate(-F.x, -F.y); }   // 变身后体型放大 20%（以脚底为中心）
  ctx.translate(F.x, F.y - F.sk.hipH + p.bob); ctx.scale(F.face * (F.fsx || 1), 1); ctx.rotate(p.rot); if (p.pv) ctx.translate(0, p.pv); ctx.lineCap = 'round'; ctx.lineJoin = 'round';   // fsx：转身那两三帧人是窄的
  if (tint) { sil(ctx, F, k, X, tint); drawHead(ctx, F, tint); ctx.restore(); return; }
  LOW = lite() || ctx.globalAlpha < 0.3;       // 流畅特效、或只是淡淡一层倒影时，细褶子不画
  X.arm(ctx, F, k, true); X.leg(ctx, F, k, true); X.leg(ctx, F, k, false); X.body(ctx, F, k);
  drawHead(ctx, F, null); X.arm(ctx, F, k, false); drawProp(ctx, F); ctx.restore();
}
// 剪影：残影、闪白、灼烧、格挡边缘光、奥义黑影都用它
// 所有部件拼成一条路径只填一次，半透明时关节处才不会叠出一块块深浅
function sil(c, F, k, X, col) {
  const bulk = X === D.gold.bulk, SL = X.sil, L = SL ? SL.arm : F.ch.id === 'red' ? ARM_R : bulk ? ARM_X : ARM_G, sleeve = SL ? SL.sleeve : bulk ? L.u : [[0, 12.6, 13], [0.5, 13.4, 13], [1, 11.5, 11.5]];
  const thigh = SL ? SL.thigh : bulk ? [[0, 15, 16], [0.8, 16, 16], [1, 11, 11]] : LEG_G.t, shin = SL ? SL.shin : bulk ? [[0, 9.4, 9.4], [0.32, 8.6, 11.8], [1, 6.4, 6.6]] : LEG_G.s;
  const add = pts => {   // 统一绕向，免得重叠的地方互相抵消
    let a = 0; const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } if (a < 0) pts = pts.slice().reverse();
    let p = pts[n - 1], q = pts[0]; c.moveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); for (let i = 0; i < n; i++) { p = pts[i]; q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } c.closePath();
  };
  const at = (o, a, pts) => { const cs = Math.cos(a), sn = Math.sin(a); add(pts.map(q => [o[0] + q[0] * cs - q[1] * sn, o[1] + q[0] * sn + q[1] * cs])); };
  const bone = (a, b, pr) => add(new Bone(a, b, pr.map(q => [q[0], q[1] + 1, q[2] + 1])).out());
  c.beginPath();
  for (const s of ['B', 'F']) {
    const h = k['hd' + s], e = k['el' + s], a = k['ft' + s], q = k['kn' + s], g = F.boxT > 0, hk = g ? '' : handKind(F, s === 'B', F.ch.id === 'gold');
    const sh = k['sh' + s]; if (SL) { bone(sh, [sh[0] + (e[0] - sh[0]) * 0.8, sh[1] + (e[1] - sh[1]) * 0.8], sleeve); bone(sh, e, L.u); } else bone(sh, e, sleeve); bone(e, h, L.f); bone(k['hp' + s], q, thigh); bone(q, a, shin); at(a, shoeAng(q, a, k.gy), SHOE_SIL);
    if (hk !== 'none') at(h, Math.atan2(h[1] - e[1], h[0] - e[0]) + (s === 'B' ? k.wB : k.wF) * (g ? 0.6 : 1), g ? GLOVE_SIL : hk === 'open' ? OPEN_SIL : hk === 'palm' ? PALM_SIL : FIST_SIL);
  }
  if (F.ch.id === 'red') at(k.T(0.17, -1.04), k.lean + k.sway.a * 0.6, [[-12, -12], [8, -12], [8, 14], [-12, 14]].flatMap((q, i, A) => [q, [(q[0] + A[(i + 1) % 4][0]) / 2, (q[1] + A[(i + 1) % 4][1]) / 2]]));
  add(tOut(k, -0.1)); c.fillStyle = col; c.fill();
}
const SHOE_SIL = [[-12, 3], [-12, -5], [-9, -12], [5, -11], [10, -5], [21, -2], [28, 3], [28, 7], [10, 10], [-12, 10], [-15, 6]], FIST_SIL = [[-11, -7], [-3, -10], [3, -13.5], [11, -14], [15.5, -8], [16, 0], [15, 7], [10, 11.5], [2, 11], [-11, 7.5]];
const GLOVE_SIL = [[-19, -10], [-5, -14], [8, -20], [18, -18], [26, -8], [27, 3], [21, 13], [8, 16], [-6, 13], [-19, 10]], OPEN_SIL = [[-11, -7], [-2, -10], [6, -17], [12, -16], [21, -10], [24, 0], [21, 10], [12, 11.5], [2, 10.5], [-11, 7.5]], PALM_SIL = [[-11, -7], [-8, -20], [-4, -26], [6, -30], [13, -25], [12, -9], [18, -5], [13, 6], [7, 10.5], [-11, 7.5]];
return { draw, skel: F => { const V = MOTION.view(F); return Object.assign(bSkel(V, def(V)), { V }); } };
})();
function drawFighter(ctx, F, tint) { BODY.draw(ctx, F, tint); }
