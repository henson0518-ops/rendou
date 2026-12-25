// ================= 安皇的雷灵（纯画面） =================
// 每个技能有一个看一次就记得的形象：雷鲨＝破地的大鲨鱼，皮带锁链鞭＝雷龙，皮带看破＝雷神鼓，雷蝎尾＝蝎尾，皮带飞膝＝金虎，雷霆落＝天裂雷柱；
// 变身后靠重量：蛮牛冲撞＝金牛，熊抱背摔＝巨熊，震地踏＝拔地而起的山，擎天上勾＝破土巨拳，金刚硬气功＝金钟，泰山压顶＝真的一座山。平A 每打一下身边多一颗雷珠，第六下全部放出去。
// 主角都是先立体雕出来再打光的（雷鲨 assets/fx/make/shark.py，其余 beasts.py → fx_beast.webp + BST），颜色各走各的：鲨深蓝、龙青鳞金角、蝎黑甲紫毒、虎是黑红的炭火身、条纹里流着金电、鼓朱漆、牛黑铁熔金、熊蓝黑、胸口一弯亮月牙、钟古铜、拳和山是带熔金裂缝的石头；电、火星、尘土、地裂现场画。
const bst = (c, n, x, y, u, d, rot = 0, a = 1, op) => { if (a < 0.01) return; const k = BST[n]; c.save(); if (op) c.globalCompositeOperation = op; c.globalAlpha = Math.min(1, a); c.translate(x, y); c.scale(d * u, u); if (rot) c.rotate(rot); c.drawImage(IMG.fx_beast, k[0], k[1], k[2], k[3], k[4], k[5], k[6], k[7]); c.restore(); };   // u：一个“身长单位”画多少像素；d 朝哪边
// 散掉：横着切成一条条，被风扯歪、拉开、化成电
const bstOut = (c, n, x, y, u, d, rot, a, k, s) => { const b = BST[n], m = lite() ? 5 : 10; c.save(); c.translate(x, y); c.scale(d * u, u); if (rot) c.rotate(rot); for (let i = 0; i < m; i++) { const r = uHash(s + i * 3.7), q = clamp(k * 1.5 - r * 0.5, 0, 1); if (q >= 1) continue; c.globalAlpha = a * (1 - q); c.drawImage(IMG.fx_beast, b[0], b[1] + b[3] * i / m, b[2], b[3] / m, b[4] + (r - 0.35) * q * 0.9, b[5] + b[7] * i / m - q * q * 0.12, b[6] * (1 + q * 0.25), b[7] / m * (1.04 - q * 0.6)); } c.restore(); };
// 窜在外面的雷：贴着轮廓爬的一道粗的、对面一道细的，再从边上往外放两道；和皮上雕着的电（贴图里）连在一起看，就是一身雷。w 粗细
const VOLT = '255,206,92';
const bstZap = (c, n, x, y, u, d, rot, a, rgb = VOLT, w = 1) => {
  if (a < 0.1) return; const R = BRM[n], m = R.length / 2, C = Math.cos(rot || 0), S = Math.sin(rot || 0), at = i => { const j = ((i % m) + m) % m * 2; return [x + d * (R[j] * C - R[j + 1] * S) * u, y + (R[j] * S + R[j + 1] * C) * u]; }, tk = FX.T >> 1, LT = lite(), i = (tk * 3) % m, G = GROUND + 6, ln = (p, q, s, o) => { if (p[1] < G || q[1] < G) fxBolt(c, p[0], Math.min(p[1], G), q[0], Math.min(q[1], G), s, o); };
  ln(at(i), at(i + 2), tk * 1.7, { w: 3.4 * w, a, rgb, br: LT ? 0 : 2, amp: 0.5 }); if (!LT) ln(at(i + (m >> 1)), at(i + (m >> 1) + 2), tk * 2.3, { w: 1.7 * w, a: 0.85 * a, rgb, br: 1, amp: 0.55 });
  for (let j = 0; j < (LT ? 1 : 3); j++) { const s = tk * 1.31 + j * 19, p = at(uHash(s) * m | 0), an = Math.atan2(p[1] - y, p[0] - x) + (uHash(s + 1) - 0.5) * 1.3, l = u * (j ? 0.34 : 0.72) * (0.6 + 0.7 * uHash(s + 2)); ln(p, [p[0] + Math.cos(an) * l, p[1] + Math.sin(an) * l], s, { w: (j ? 1.5 : 2.6) * w, a: 0.95 * a, rgb, br: j ? 1 : 2 }); }
};
// 压暗要垫在主角后面：放到最底那层，不然后加的那一块会盖在雷兽身上，把电压成灰的
const spShade = (x, y, r, a, life) => { const q = fxShade(x, y, r, a, life); q.z = -1; return q; };
// 石头崩开：整块裂成九片，各自转着飞出去往下掉，缝里漏出电；k 0~1
const bstBreak = (c, n, x, y, u, d, rot, a, k, s) => {
  const b = BST[n], nx = 3, ny = 3, pt = (i, j) => [b[4] + b[6] * clamp(i / nx + (i && i < nx ? (uHash(s + i * 5.1 + j * 2.3) - 0.5) * 0.20 : 0), 0, 1), b[5] + b[7] * clamp(j / ny + (j && j < ny ? (uHash(s + i * 3.7 + j * 7.9) - 0.5) * 0.16 : 0), 0, 1)], e = uOut(k);
  c.save(); c.translate(x, y); c.scale(d * u, u); if (rot) c.rotate(rot);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const P = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], h = uHash(s + i * 9 + j * 4), mx = (P[0][0] + P[2][0]) / 2, my = (P[0][1] + P[2][1]) / 2, al = a * (1 - clamp((k - 0.45 - 0.2 * h) / 0.35, 0, 1)); if (al < 0.02) continue; const z = 1 - 0.35 * k;
    c.save(); c.globalAlpha = al; c.translate(mx + (mx * 0.55 + (h - 0.5) * 0.4) * e, my - (0.10 + 0.25 * h) * Math.sin(k * 2.2) + 1.1 * k * k); c.rotate((h - 0.5) * 2.4 * e); c.scale(z, z); c.translate(-mx, -my); c.beginPath(); for (const p of P) c.lineTo(p[0], p[1]); c.closePath(); c.clip(); c.drawImage(IMG.fx_beast, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]); c.restore(); }
  c.restore(); };
// 会自己来去的大家伙：pos(t) 给 [x, y, 多大, 旋转, 多亮]；in 几帧冲出来（一下亮光里现身），out 几帧散掉；rgb 身边的光
function fxBeast(name, pos, life, o = {}) {
  const tin = o.in === undefined ? 4 : o.in, tout = o.out || 12, rgb = o.rgb || '255,150,60', d = o.face || 1; let old = [];
  return fxAdd({ z: o.z || 0, life, delay: o.delay, step: o.step, draw(c, t, q) {
    const P = pos(Math.max(0, t)), LT = lite(); if (!P) return; const nm = typeof name === 'function' ? name(t) : name, g = tin ? uOut(Math.min(1, (t + 0.7) / tin)) : 1, k = clamp((t - (q.life - tout)) / tout, 0, 1), u = P[2] * (0.86 + 0.14 * g), A = (o.a || 1) * g, lit = Math.max(1 - g, P[4] || 0);
    if (o.halo !== 0) { c.globalAlpha = 0.42 * A * (1 - k); drawGlow(c, smokeSprite('14,5,22'), P[0], P[1], u * 1.5); fxGlow(c, P[0], P[1], u * 1.5, rgb, 0.42 * A * (1 - k)); fxGlow(c, P[0], GROUND + 6, u * 1.1, rgb, 0.45 * A * (1 - k), 0.14); }
    if (o.clip) { c.beginPath(); c.rect(P[0] - 900, -900, 1800, 900 + o.clip); c.clip(); }
    if (!LT && o.echo && !k) { for (let i = 0; i < old.length; i++) { const e = old[i]; if (Math.hypot(e[1] - P[0], e[2] - P[1]) > 14) bst(c, e[0], e[1], e[2], e[3], d, e[4], 0.20 * A * (1 - i / 3), 'lighter'); } const tk = FX.T >> 1; if (q.tk !== tk) { q.tk = tk; old.unshift([nm, P[0], P[1], u, P[3]]); if (old.length > 2) old.pop(); } }
    if (k > 0) { if (o.brk && !LT) { bstBreak(c, nm, P[0], P[1], u, d, P[3], A, k, q.seed); if (k < 0.7) bstZap(c, nm, P[0], P[1], u, d, P[3], A * (1 - k), o.vrgb, 1); return; } bstOut(c, nm, P[0], P[1], u, d, P[3], A, k, q.seed); if (o.zap !== 0) bstZap(c, nm, P[0], P[1], u * (1 + 0.2 * k), d, P[3], A * (1 - k), o.vrgb, (o.zap || 1) * 0.8); return; }
    bst(c, nm, P[0], P[1], u, d, P[3], A); if (lit > 0.06 && (!LT || lit > 0.5)) bst(c, nm, P[0], P[1], u, d, P[3], A * Math.min(0.85, lit * 0.8), 'lighter'); if (o.zap !== 0) bstZap(c, nm, P[0], P[1], u, d, P[3], A, o.vrgb, (o.zap || 1) * (1 + 0.5 * Math.min(1, P[4] || 0)));
  } });
}
const VEN = '205,70,255', CYAN = '70,205,255';   // 蝎尾的毒光、龙的青电
// 天裂：整片天压下来两层翻滚的雷云，正上方裂开一道口子透出白光
const spStorm = (x, life) => fxAdd({ z: 0, life, draw(c, t, q) {
  const X = typeof x === 'function' ? x() : x, k = Math.min(1, t / 7) * Math.min(1, (life - t) / 14); c.globalAlpha = 0.62 * k; const g = c.createLinearGradient(0, -20, 0, 330); g.addColorStop(0, '#07041a'); g.addColorStop(1, 'rgba(12,6,40,0)'); c.fillStyle = g; c.fillRect(-VX - 40, -40, VW + 80, 380); c.globalAlpha = 1;
  uClouds(c, 30 - 60 * (1 - k), 250, t * 5 + q.seed, '#0a0722', '#6a62c8', 0.95 * k); if (!lite()) uClouds(c, -30 - 60 * (1 - k), 230, -t * 8 + 300, '#0c0826', '#8f88ee', 0.8 * k, true);
  fxGlow(c, X, 150, 330, '120,104,255', 0.8 * k, 0.40); fxGlow(c, X, 160, 120, '238,242,255', 1 * k, 0.42);
  for (let i = 0; i < (lite() ? 2 : 4); i++) { const s = (FX.T >> 1) * 5.1 + i * 17, d = i % 2 ? 1 : -1, l = 160 + 300 * uHash(s); fxBolt(c, X + d * 30, 156, X + d * l, 110 + 90 * uHash(s + 1), s, { w: 2.4, a: k, gold: i === 2, br: 3 }); }
} });
// 雷柱：外面一层暗紫，中间靛蓝，芯子白热，边上缠着两股转着的电；r 是半宽，会先撑开再收成一线
const spPillar = (x, y0, y1, r, life, o = {}) => fxAdd({ z: o.z || 0, life, delay: o.delay, draw(c, t, q) {
  const X = typeof x === 'function' ? x() : x, Y1 = typeof y1 === 'function' ? y1() : y1, k = t / life, w = r * (t < 3 ? 0.4 + t * 0.22 : 1.06 - 0.06 * k) * Math.pow(1 - k, 0.65), al = 1 - k * k, m = 9; c.globalCompositeOperation = 'lighter';
  const band = (ww, rgb, a, j) => { c.beginPath(); for (const sd of [-1, 1]) for (let i = 0; i <= m; i++) { const u = sd < 0 ? i / m : 1 - i / m, n = (uHash(q.seed + (t >> 1) * 3 + i * 2.3 + j * 40 + (sd > 0 ? 9 : 0)) - 0.5) * ww * 0.35, X2 = X + sd * (ww * (0.8 + 0.5 * u * u) + n); i || sd > 0 ? c.lineTo(X2, y0 + (Y1 - y0) * u) : c.moveTo(X2, y0 + (Y1 - y0) * u); } c.closePath(); c.fillStyle = `rgba(${rgb},${(a * al).toFixed(3)})`; c.fill(); };
  band(w * 1.9, '58,30,170', 0.34, 0); band(w * 1.25, '84,84,245', 0.42, 1); band(w * 0.72, '150,205,255', 0.6, 2); band(w * 0.36, '255,255,255', 0.95, 3); fxGlow(c, X, Y1, w * 3.4, '150,170,255', 0.9 * al, 0.5); c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 2; j++) { c.beginPath(); for (let i = 0; i <= 22; i++) { const u = i / 22, a = u * 13 - t * 0.9 + j * Math.PI, px = X + Math.sin(a) * w * (1.5 + 0.5 * u), py = y0 + (Y1 - y0) * u; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.strokeStyle = `rgba(${j ? RGB.gold : '150,150,255'},${0.32 * al})`; c.lineWidth = 9; c.stroke(); c.strokeStyle = `rgba(${j ? '255,240,200' : '240,248,255'},${0.95 * al})`; c.lineWidth = 2; c.stroke(); }
} });
// 地板碎块浮起来停一会儿再掉下去
const spFloat = (x, R, n, rgb, life = 46, o = {}) => fxAdd({ z: o.z || 0, life, delay: o.delay, draw(c, t, q) { const m = lite() ? n >> 1 : n, up = uOut(t / 14) * (1 - uIn((t - life + 14) / 14)); for (let i = 0; i < m; i++) { const h = j => uHash(q.seed + i * 7.1 + j), px = x + (h(0) - 0.5) * 2 * R, d = 1 - Math.abs(px - x) / R, py = GROUND + 6 - up * (26 + 120 * h(1)) * (0.4 + 0.8 * d) - Math.sin(t * 0.16 + i) * 3 * up, r = 6 + 13 * h(2), a0 = h(3) * TAU + t * 0.03 * (h(4) - 0.5) * 3, P = []; for (let j = 0; j < 6; j++) { const a = a0 + j / 6 * TAU, rr = r * (0.7 + 0.5 * h(10 + j)); P.push([px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.62]); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, (life - t) / 6); c.fillStyle = '#241a2c'; c.beginPath(); P.forEach((p, j) => j ? c.lineTo(p[0], p[1] + r * 0.45) : c.moveTo(p[0], p[1] + r * 0.45)); c.closePath(); c.fill(); c.fillStyle = '#4d3c4e'; c.beginPath(); P.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${rgb},${0.85 * up})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(P[2][0], P[2][1]); c.lineTo(P[3][0], P[3][1]); c.lineTo(P[4][0], P[4][1]); c.stroke(); } } });
const spFlash = (x, y, r, gold, life = 10) => { fxGlowPop(x, y, r, gold ? '255,170,70' : '110,90,255', 0.85, life, 0); fxGlowPop(x, y, r * 0.35, '255,255,255', 0.9, life * 0.6, 0); };

// ---------- 雷珠：平A 每打一下多一颗，绕着人转，第六下全部飞进对手身上 ----------
function spOrbs(F, n) {
  const M = fxMem(F); let O = M.orbs; const pop = i => { const p = orbPos(F, O, i); spFlash(p[0], p[1], 46, F.bulkT > 0, 7); };
  if (!O || O.dead) { O = M.orbs = fxAdd({ z: 0, life: 9999, n: 0, idle: 0, pos: [], step(o, dt) { o.idle += dt; if (o.idle > 46 || F.hp <= 0 || F.state === 'launched' || F.state === 'down') o.fade = (o.fade || 0) + dt; if (o.fade > 12) o.dead = true; }, draw(c, t, o) { for (const front of [0, 1]) for (let i = 0; i < o.n; i++) { const p = orbPos(F, o, i); if ((p[2] > 0) !== !!front) continue; orbDraw(c, p[0], p[1], (12 + o.n * 1.4) * (1 - (o.fade || 0) / 12), F.bulkT > 0, i + o.seed); } if (o.n > 1 && !lite()) { const i = (FX.T >> 2) % o.n, a = orbPos(F, o, i), b = orbPos(F, o, (i + 1) % o.n); fxBolt(c, a[0], a[1], b[0], b[1], (FX.T >> 1) * 3, { w: 1.4, a: 0.7 * (1 - (o.fade || 0) / 12), gold: F.bulkT > 0, br: 1 }); } } }); }
  O.idle = 0; O.fade = 0; while (O.n < n) { O.n++; pop(O.n - 1); }
}
const orbPos = (F, o, i) => { const a = FX.T * 0.10 + i / Math.max(1, o.n) * TAU; return [F.x + Math.cos(a) * 98, F.y - 142 + Math.sin(a) * 30 - i * 5, Math.sin(a)]; };
function orbDraw(c, x, y, r, gold, s) {   // 一团缠着的电：几圈转着的丝，中间一颗小小的白芯，没有壳
  if (r <= 1) return; const T = FX.T, tk = T >> 1, p = new Path2D(), n = lite() ? 3 : 5, m = 9; c.globalAlpha = 0.5; c.globalCompositeOperation = 'source-over'; drawGlow(c, smokeSprite('14,5,22'), x, y, r * 2.1); fxGlow(c, x, y, r * 4, gold ? '255,140,40' : '96,70,255', 0.7);
  for (let i = 0; i < n; i++) { const an = i * 1.26 + T * 0.05 * (i % 2 ? 1 : -1.4) + s, sq = 0.25 + 0.6 * Math.abs(Math.sin(T * 0.09 + i * 1.7)), ca = Math.cos(an), sa = Math.sin(an), a0 = uHash(tk * 1.3 + i + s) * TAU, sw = 3.4 + 2.4 * uHash(i + tk); for (let j = 0; j <= m; j++) { const a = a0 + sw * j / m, k = r * (1.05 + 0.34 * (uHash(tk * 3 + i * 11 + j + s * 5) - 0.5)), u = Math.cos(a) * k, v = Math.sin(a) * k * sq; const X = x + u * ca - v * sa, Y = y + u * sa + v * ca; j ? p.lineTo(X, Y) : p.moveTo(X, Y); } }
  c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.globalAlpha = 0.35; c.strokeStyle = gold ? '#ff9a30' : '#7a5cff'; c.lineWidth = 5; c.stroke(p); c.globalAlpha = 0.95; c.strokeStyle = gold ? '#ffe6b0' : '#d8e4ff'; c.lineWidth = 1.4; c.stroke(p); fxGlow(c, x, y, r * 0.85, '255,255,255', 0.95);
  for (let j = 0; j < (lite() ? 1 : 2); j++) { const q = tk * 5 + s * 9 + j * 3, a = uHash(q) * TAU, l = r * (1.6 + 1.6 * uHash(q + 1)); fxBolt(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, q, { w: 1.3, gold, br: 0 }); }
}
function spOrbShot(F, tx, ty) {   // 全部飞过去，一颗接一颗炸
  const M = fxMem(F), O = M.orbs, gold = F.bulkT > 0; const n = O && !O.dead ? O.n : 0; if (O) O.dead = true; M.orbs = null;
  for (let i = 0; i < n; i++) { const p = O ? orbPos(F, O, i) : [F.x, F.y - 140], d = i * 1.5, x1 = tx + fxRnd(-46, 46), y1 = ty + fxRnd(-30, 26); fxAdd({ z: 1, life: 6, delay: d, draw(c, t) { const u = uIn(t / 6 * 0.95 + 0.05), X = lerp(p[0], x1, u), Y = lerp(p[1], y1, u) - Math.sin(u * Math.PI) * 60; orbDraw(c, X, Y, 13, gold, i); } }); fxAdd({ z: 1, life: 1, delay: d + 6, draw() { }, step(o) { o.dead = true; spFlash(x1, y1, 120, gold, 9); for (let j = 0; j < 4; j++) { const a = fxRnd(0, TAU), l = fxRnd(50, 130); fxZapLine([x1, y1], [x1 + Math.cos(a) * l, y1 + Math.sin(a) * l], 2.6, 9, { gold: gold || j === 0, z: 0, br: 2 }); } } }); }
}

// ---------- 平A ----------
// 掌、腿带出来的雷：一条从手上（脚上）舔出去的电舌，舌尖到哪就打到哪（03_combat.js 里 ACT.gold_n* 的 x1 + 约 25）。一根主电、一根绕着它的细电，尖上一点白热；没打中也看得见
function gnTongue(F, nm, x, y, w, o = {}) {
  const ser = F.actSerial, tip = LP(F, x, y), gold = F.bulkT > 0, life = o.life || 9, z = o.z === undefined ? 1 : o.z, sg = o.bow || 0;
  return fxAdd({ z, life, delay: o.delay, p: null, draw(c, t, q) {
    if (F.actSerial === ser || !q.p) q.p = fxPt(F, nm); const h = q.p, g = uOut(Math.min(1, (t + 1) / 2)), k = t / life, e = clamp((k - 0.35) / 0.65, 0, 1), dx = tip[0] - h[0], dy = tip[1] - h[1], n = 9, up = [], dn = [], s = q.seed + (t >> 1) * 5;
    // 从手里往前收的一条尖舌头：头先冲出去，再从手那头断开、往舌尖缩
    for (let i = 0; i <= n; i++) { const u = lerp(e * 0.85, g, i / n), v = i / n, j = i && i < n ? (uHash(s + i * 3.1) - 0.5) * w * 0.9 : 0, b = Math.sin(Math.PI * u) * sg, W = w * Math.pow(1 - v, 0.75) * Math.min(1, v * 4 + 0.35) * (1 - e * 0.7), X = h[0] + dx * u, Y = h[1] + dy * u + b + j; up.push([X, Y - W * 0.5]); dn.push([X, Y + W * 0.5]); }
    c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
    for (const [m, col, al] of [[2.6, gold ? '255,150,50' : '80,90,255', 0.22], [1.3, gold ? RGB.gold : RGB.volt, 0.5], [0.5, '250,252,255', 1]]) { c.beginPath(); up.forEach((p, i) => { const y0 = (p[1] + dn[i][1]) / 2, y1 = y0 + (p[1] - y0) * m; i ? c.lineTo(p[0], y1) : c.moveTo(p[0], y1); }); for (let i = n; i >= 0; i--) { const y0 = (up[i][1] + dn[i][1]) / 2; c.lineTo(dn[i][0], y0 + (dn[i][1] - y0) * m); } c.closePath(); c.fillStyle = `rgba(${col},${(al * (1 - e * e)).toFixed(3)})`; c.fill(); }
    const T = up[n], ty = (T[1] + dn[n][1]) / 2, B = up[0], by = (B[1] + dn[0][1]) / 2; fxBolt(c, B[0], by, T[0] + dx * 0.06 * g, ty, s + 9, { w: 1.7 * (1 - e * 0.6), a: 1 - e * e, gold: gold || o.gold, amp: 0.4, br: 1 });
    fxGlow(c, T[0], ty, 26 + w * 0.8, gold ? RGB.gold : RGB.volt, 0.75 * (1 - k)); if (t < 5) fxGlow(c, T[0], ty, 12, '255,255,255', 1 - t / 5);
  } });
}
FXM.gold_n1 = {   // 正手一巴掌：掌风从脑后兜到身前，掌心甩出一条电舌
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.2); spOrbs(F, 1); fxArc(F, voltK(F), { cx: 22, cy: -142, rx: 104, ry: 70, tilt: 0.2, a0: -2.5, sw: 2.75, w: 15, len: 3, life: 9 }); }], [3, F => { gnTongue(F, 'hdF', 176, 116, 22, { bow: -8 }); fxFoot(F, -1, 3); }]] };
FXM.gold_n2 = {   // 反手扇回来：从低处往上撩，电舌往上翘
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.3); spOrbs(F, 2); fxArc(F, voltK(F), { cx: 22, cy: -126, rx: 108, ry: 88, tilt: -0.15, a0: 2.1, sw: -2.7, w: 16, len: 3, life: 10 }); }], [3, F => { gnTongue(F, 'hdF', 181, 172, 24, { bow: 12 }); fxFoot(F, -1, 3); }]] };
FXM.gold_n3 = {   // 回旋鞭腿：电绕着身体转整整一圈，近的在前、远的在后，脚尖甩出去
  cues: [[1, (F, M) => { fxZap(M, 'ftF', 1); spOrbs(F, 3); }], [3, F => { spShade(F.x + F.face * 90, F.y - 120, 200, 0.6, 18); const k = voltK(F), s = { cx: 14, cy: -126, rx: 164, ry: 36, tilt: -0.16, a0: Math.PI * 1.05, sw: -7.2, w: 21, len: 7, life: 14, split: true }; fxArc(F, k, s); fxArc(F, k, Object.assign({}, s, { rx: 126, ry: 25, w: 8, delay: 1.5 })); fxPuff(F.x, GROUND - 2, 5, { sp: 1.6, sz: 0.9, a: 0.4 }); }],
    [7, F => { const q = fxPt(F, 'ftF'); gnTongue(F, 'ftF', 198, 128, 26, { life: 10 }); fxRingPop(q[0] + F.face * 30, q[1], A0(F), 8, 62, 9, '190,226,255', 5); fxSparks(q[0], q[1], 10, AG(F, 0.1), 0.5, { blue: true, sp: 1, life: 16 }); }]], run(F, M, f) { if (f < 13) fxZap(M, 'ftF', 0.9); } };
FXM.gold_n4 = {   // 下劈腿：脚后跟带着一道雷从天上直直砸下来
  cues: [[1, (F, M) => { fxZap(M, 'ftF', 1.2); spOrbs(F, 4); fxTrail(F, 'ftF', voltK(F), 21, 11, { life: 12 }); fxPuff(F.x, GROUND - 2, 4, { dir: A0(F) + Math.PI, spread: 0.6, sp: 1 }); }],
    [6, F => { const x = F.x + F.face * 108; spShade(x, F.y - 130, 190, 0.55, 16); spPillar(x, -60, GROUND - 6, 15, 10); fxSkyBolt(x, GROUND - 30, 3.6, 9, { ox: F.face * 26, gold: F.bulkT > 0 }); }], [7, F => { const x = F.x + F.face * 108; fxGroundZap(x, 150, 5, 0, F.bulkT > 0, 12); fxFloorLight(x, 200, RGB.volt, 0.8, 14); fxPuff(x, GROUND - 2, 5, { dir: A0(F), spread: 0.4, sp: 1.6 }); }]], run(F, M, f) { if (f < 11) fxZap(M, 'ftF', 1); } };
FXM.gold_n5 = {   // 电绳：两手一上一下甩出两股电，捆住了就一圈圈收紧，绳子连着人往回拽；五颗雷珠齐了，一起亮
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.4); fxZap(M, 'hdB', 1.4); spOrbs(F, 5); spShade(F.x, F.y - 130, 190, 0.45, 18); }], [3, F => { gnTongue(F, 'hdF', 190, 158, 19, { bow: -22, life: 10 }); gnTongue(F, 'hdB', 190, 92, 19, { bow: 22, life: 10, gold: true }); }]],
  run(F, M) { if (F.hitConfirm && !M.m.tie) { M.m.tie = 1; const o = F.opp, gold = F.bulkT > 0, ser = F.actSerial; for (const [h, y] of [['hdF', 128], ['hdB', 88]]) fxZapLine(() => fxPt(F, h), () => [o.x - F.face * 26, o.y - y], 3, 16, { br: 1, amp: 0.3, gold: gold || h === 'hdB' }); for (const z of [0, 1]) for (let j = 0; j < 3; j++) fxAdd({ z, life: 18, draw(c, t, q) { const k = t / 18, r = 78 - 44 * uOut(t / 6), y = o.y - 84 - j * 46, s = q.seed + (t >> 1) * 5 + j * 9; if (o.state === 'held') return; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = (z ? 0 : Math.PI) + i / 12 * Math.PI, n = (uHash(s + i) - 0.5) * 16, X = o.x + Math.cos(a) * (r + n), Y = y + Math.sin(a) * 13 + n * 0.6 + (uHash(s + i * 2) - 0.5) * 8; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; for (const [w, a, col] of [[9, 0.18, gold || j === 1 ? RGB.gold : RGB.volt], [2.4, 1, '236,247,255']]) { c.strokeStyle = `rgba(${col},${a * (1 - k * k)})`; c.lineWidth = w * (1 - k * 0.5); c.stroke(); } } }); } } };
FXM.gold_n6 = {   // 过肩摔：被抡的人身上拖着电画出一个大弧，砸地那一下雷珠全部灌进去，地板掀起来
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.4); fxZap(M, 'hdB', 1.4); }]],
  run(F, M, f) {
    const m = M.m, gold = F.bulkT > 0, k = voltK(F), S = GTH.slam; if (M.orbs) M.orbs.idle = 0;
    if (F.hugF >= 0 && !m.grab) { m.grab = 1; for (const [n, w] of [['hip', 20], ['neck', 26]]) fxTrail(F, G => fxPt(G.opp, n), k, w, F.hugF + S, { life: 13, z: 0 }); spShade(F.x, F.y - 170, 260, 0.5, 20); }
    if (F.hugF >= 0 && f < F.hugF + S) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 0.9); }
    if (F.hugF >= 0 && f >= F.hugF + S - 5 && !m.shot) { m.shot = 1; spOrbShot(F, F.x - F.face * 104, GROUND - 24); }
    if (F.hugF < 0 && f >= 9 && !m.stomp && F.hitSer !== F.actSerial) { m.stomp = 1; const x = F.x + F.face * 60; spOrbShot(F, x + F.face * 60, GROUND - 40); fxGroundZap(x, 200, 5, F.face, gold); fxGroundRing(x, 150, 14, '170,214,255'); fxFloorLight(x, 190, RGB.volt, 0.8, 16); fxCrack(x, 60, RGB.volt, { n: 7 }); fxPuff(x, GROUND - 2, 6, { dir: A0(F), spread: 0.4, sp: 1.6 }); }
  }
};

// ---------- 打中：对手被打成什么样 + 镜头往哪推 + 雷怎么炸（纯画面，判定不看这里） ----------
// 对手的样子按他面向打他的人来写，顶 n 帧再慢慢回来。巴掌扇左扇右、拦腰抽飞、劈蹲下去、捆直了抖，每一下都不一样
const GP_BEND = {
  n1: [9, { lean: -0.46, bob: 6, hd: 0.5, aF: [0.1, 0.5], aB: [-0.9, 0.5], lF: [0.6, -0.4], lB: [-0.5, -0.5], tw: 1.2, hx: -16 }],   // 脸被扇下去
  n2: [10, { lean: -0.6, bob: -8, hd: -0.8, aF: [1.6, 0.3], aB: [0.9, 0.5], lF: [0.55, -0.15], lB: [-0.35, -0.6], tw: -1.2, hx: -12 }],   // 又被扇回来
  n3: [13, { lean: -1.05, bob: 8, hd: 0.3, aF: [2.0, 0.1], aB: [1.6, 0.15], lF: [1.25, -0.1], lB: [0.55, -0.55], tw: 0.5, hx: -40 }],   // 腰被抽得整个人横着往后甩
  n4: [13, { lean: -0.3, bob: 46, hd: 0.55, aF: [-0.5, 0.3], aB: [-0.9, 0.3], lF: [1.2, -2.0], lB: [-0.7, -1.6], tw: 0.1, hx: -46 }],   // 劈得蹲下去
  n5: [12, { lean: -0.16, bob: -12, hd: 0, aF: [2.5, 0.15], aB: [-2.4, -0.15], lF: [0.42, -0.02], lB: [-0.42, 0], tw: 0, hx: 0 }],   // 触电：手脚绷直
  up: [14, { lean: -0.8, bob: -10, hd: -0.2, aF: [2.7, 0.2], aB: [2.2, 0.3], lF: [0.6, -0.2], lB: [-0.1, -0.7], tw: -0.6, hx: -16 }],
  far: [14, { lean: -0.95, bob: 4, hd: 0.15, aF: [1.9, 0.1], aB: [1.5, 0.2], lF: [1.2, -0.15], lB: [0.6, -0.5], tw: 0.4, hx: -30 }],
};
// 每一招：[样子, 震多大, 镜头往前推, 往上推, 推近多少, 看见骨头几帧]。技能原来的画面照旧，这里只加力道
const GP_MOVE = {
  gold_n1: ['n1', 5, 9, 5, 0.02, 0], gold_n2: ['n2', 6, 7, -9, 0.025, 0], gold_n3: ['n3', 11, 17, 0, 0.05, 0], gold_n4: ['n4', 12, 3, 17, 0.055, 0], gold_n5: ['n5', 5, -8, 0, 0.03, 9], gold_n6: ['up', 14, 6, 18, 0.07, 9], n6far: ['far', 9, 12, -6, 0.04, 0], airk: ['n1', 6, 8, 6, 0.03, 0],
  gold_s1: ['up', 12, 4, -16, 0.05, 0], fin: ['far', 14, -20, -8, 0.07, 10], gold_s2: ['n5', 8, 14, 0, 0.04, 8], gold_d1: ['up', 12, 4, -16, 0.06, 11], gold_d2c: ['far', 14, 20, -5, 0.07, 11], hk: ['n5', 5, 8, 0, 0.03, 0], gold_d3: ['up', 13, 12, -14, 0.07, 8], gold_a2: ['up', 11, 0, 16, 0.05, 8],
  gold_m1: ['far', 15, 24, 0, 0.075, 0], gold_m2: ['up', 14, -12, -12, 0.07, 0], gold_m3: ['up', 12, 4, -14, 0.05, 0], gold_md1: ['up', 14, 4, -20, 0.07, 0], gold_md2c: ['far', 15, 24, -2, 0.08, 0], gold_ma2: ['up', 15, 0, 18, 0.07, 0]
};
// 电得看见骨头：人还是他自己，骨头在里面一闪一闪地透出来
const gpBones = (o, n) => fxAdd({ z: 1, life: n, draw(c, t) { if (o.hidden || (t >> 1) % 3 === 2) return; uBones(c, o, 0.85 * (1 - 0.5 * t / n)); } });
const gpGone = (o, n) => fxAdd({ z: 0, life: n, draw(c, t) { c.globalAlpha = 0.72 * Math.pow(1 - t / n, 0.7); c.fillStyle = '#040720'; c.fillRect(-VX - 60, -200, VW + 120, H + 400); } });   // 身后整个黑一下，人和雷更亮
const GP_POP = {
  n1(F, o, x, y, d) {   // 啪：掌印那么大一团电拍在脸上，往斜下甩开
    for (let i = 0; i < 4; i++) { const a = (d > 0 ? 0.55 : Math.PI - 0.55) + (i - 1.5) * 0.34, l = fxRnd(80, 140); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.6 - i % 2, fxRnd(7, 11), { z: 0, br: 2, gold: F.bulkT > 0 || i === 3 }); } fxRingPop(x, y, d > 0 ? 0.5 : Math.PI - 0.5, 8, 58, 8, '210,232,255', 6); fxSparks(x, y, 14, d > 0 ? 0.5 : Math.PI - 0.5, 0.6, { blue: true, sp: 1.2, life: 16, z: 0 }); },
  n2(F, o, x, y, d) { const A = d > 0 ? -0.75 : Math.PI + 0.75; for (let i = 0; i < 4; i++) { const a = A + (i - 1.5) * 0.32, l = fxRnd(90, 160); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.8 - i % 2, fxRnd(7, 12), { z: 0, br: 2, gold: F.bulkT > 0 || i === 0 }); } fxRingPop(x, y, A, 8, 66, 9, '210,232,255', 6); fxSparks(x, y, 18, A, 0.55, { blue: true, sp: 1.4, life: 18, z: 0 }); },
  n3(F, o, x, y, d) {   // 腿风横着抽穿过去：一道粗电从背后穿出，扁扁的气浪，脚下拖出两道土
    const yy = y + 4; fxZapLine([x - d * 20, yy], [x + d * 250, yy - 14], 5.5, 12, { z: 0, br: 4, amp: 0.22, node: true, gold: F.bulkT > 0 }); for (const s of [-1, 1]) fxZapLine([x + d * 20, yy], [x + d * fxRnd(130, 190), yy + s * fxRnd(46, 86)], 2.6, 10, { z: 0, br: 2, gold: s > 0 });
    fxRingPop(x + d * 8, yy, d > 0 ? 0 : Math.PI, 14, 118, 11, '190,218,255', 9, 0, 0.3); fxRingPop(x + d * 44, yy, d > 0 ? 0 : Math.PI, 10, 74, 12, '255,236,200', 5, 0, 0.3); fxSparks(x, yy, 24, d > 0 ? 0 : Math.PI, 0.4, { blue: true, sp: 1.7, life: 20, z: 0 }); fxPuff(x + d * 10, GROUND - 3, 7, { dir: d > 0 ? 0 : Math.PI, spread: 0.25, sp: 3, sz: 1.1, a: 0.5 }); fxFloorLight(x, 240, RGB.volt, 0.8, 14); },
  n4(F, o, x, y, d) {   // 从头劈到地：地上裂开，碎石弹起来
    const X = o.x; fxCrack(X, 92, F.bulkT > 0 ? RGB.gold : RGB.volt, { n: 8, hot: 26, life: 70 }); fxRocks(X, GROUND, 6, { sp: 0.55, lit: [150, 206, 255], z: 0 }); fxGroundRing(X, 210, 15, '190,220,255', 0.9); for (const s of [0, Math.PI]) fxPuff(X, GROUND - 3, 6, { dir: s, spread: 0.35, sp: 2.8, sz: 1.1, a: 0.5 }); fxSparks(X, GROUND - 30, 18, -Math.PI / 2, 1, { blue: true, sp: 1.3, life: 20, z: 0 }); },
  n5(F, o, x, y) { fxGlowPop(o.x, y + 10, 130, F.bulkT > 0 ? RGB.gold : RGB.volt, 0.7, 12, 0); fxBodyZap(o, 5, 16, F.bulkT > 0); fxSparks(o.x, y, 12, -Math.PI / 2, 2.6, { blue: true, sp: 1, life: 16, z: 0 }); }
};
function gPop(F, o, nm, x, y, d, late) {
  const key = F.hitIds.has('fin') && nm === 'gold_s1' ? 'fin' : nm === 'gold_d3' && F.knF < 0 && !F.hitIds.has('kn') ? 'hk' : nm, G = GP_MOVE[key]; if (!G) return;
  const [bk, qk, px, py, cam, bone] = G, [n, P] = GP_BEND[bk], thrown = nm === 'gold_n6' || nm === 'gold_m2';
  if (o.state !== 'held' && !(thrown && o.pose.ly > 0.5)) MOTION.bend(o, P, n, o.face === -d ? 1 : -1);
  if (thrown && !late) return;
  if (thrown && o.pose.ly < 0.5) { FX.qk = Math.max(FX.qk || 0, 5); FX.py = -10; fxGlowPop(o.x, y, 90, RGB.volt, 0.6, 8, 0); fxBodyZap(o, 4, 14, F.bulkT > 0); return; }   // 过肩摔抓起来的那一下：轻轻一顿
  FX.qk = Math.max(FX.qk || 0, qk); FX.px = d * px; FX.py = py; if (VFX2.cam < cam) { VFX2.cam = cam; VFX2.cx = o.x; VFX2.cy = Math.min(o.y, GROUND) - 110; VFX2.tilt = cam > 0.045 ? d * 0.016 : 0; }
  if (bone) gpBones(o, bone);
  if (thrown) {   // 砸地
    const X = o.x, gold = F.bulkT > 0; gpGone(o, 7); if (nm === 'gold_n6') { fxSlam(X, 1, gold, true); spPillar(X, -60, GROUND, 28, 13, { delay: 1 }); spFloat(X, 170, 6, gold ? RGB.gold : '130,150,255', 34); } fxGlowPop(X, GROUND - 26, 210, '235,242,255', 0.9, 7, 0); return;
  }
  if (late === 4) { const k = nm.slice(5), f = GP_POP[k]; fxGlowPop(x, y, k === 'n3' || k === 'n4' ? 38 : 26, '255,255,255', 1, 6); if (f) f(F, o, x, y, d); }
}

// ---------- 雷鲨：手按进地里，雷钻下去；背鳍劈开地面，电浪往两边翻；碰到人，整条鲨鱼破地跃起、张嘴、咬合、定住，甩头扔回来，再翻身钻回地里 ----------
// 鲨鱼是立体雕出来的一套动作（assets/fx/make/shark.py → fx_shark.webp + SKF），身上的雷、眼睛拖的光、浪、电珠、地裂都是每帧现场画的
const SKS = {}; for (const s of 'ABCDF') SKS[s] = SKF.filter(k => k.s === s);
// 雷浆：破地时炸开的一圈。像水一样有厚度（assets/fx/make/plasma.py 算好的），尖上甩出来的珠子现场飞；near 是人前面矮的那一圈
function skCrown(c, x, y, t, life, w, h, fl, a) {
  const u = t / life * SKW.crown.length, i = Math.min(SKW.crown.length - 1, u | 0), f = u - (u | 0), one = (j, al) => { const k = SKW.crown[j]; if (!k || al < 0.02) return; c.globalAlpha = al; c.drawImage(IMG.fx_shark, k[0], k[1], k[2], k[3], k[4], k[5], k[2], k[3]); };
  if (u >= SKW.crown.length + 1) return; c.save(); c.translate(x, y); c.scale(fl * w, h); one(i, a); if (f > 0.4 && !lite()) one(i + 1, a * (f - 0.4)); if (u < 2.5 && !lite()) { c.globalCompositeOperation = 'lighter'; one(i, a * (1 - u / 2.5) * 0.7); } c.restore();
}
// 电珠：抛出去，落地溅成一小道亮光。B 里每颗 [x, y, vx, vy, 大小, 落地多久]
const skBeadStep = (B, dt) => { for (const b of B) { if (b[1] < GROUND + 8) { b[0] += b[2] * dt; b[1] += b[3] * dt; b[3] += 0.52 * dt; } else b[5] += dt; } for (let i = B.length - 1; i >= 0; i--) if (B[i][5] > 4) B.splice(i, 1); };
const skBeadDraw = (c, B, c1 = '#6d86ff', c2 = '#eaf4ff') => { if (!B.length) return; const p = new Path2D(), g = new Path2D(); for (const b of B) { if (b[5] > 0) { const l = 4 + b[5] * 4; g.moveTo(b[0] - l, b[1]); g.lineTo(b[0] + l, b[1]); continue; } g.moveTo(b[0], b[1]); g.lineTo(b[0] - b[2] * 1.1, b[1] - b[3] * 1.1); p.moveTo(b[0] + b[4], b[1]); p.arc(b[0], b[1], b[4], 0, TAU); } c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.globalAlpha = 0.6; c.strokeStyle = c1; c.lineWidth = 2; c.stroke(g); c.globalAlpha = 0.95; c.fillStyle = c2; c.fill(p); };
const skSplash = (x, w, h, life, o = {}) => { const fl = Math.random() < 0.5 ? 1 : -1, B = []; for (let i = 0; i < (o.beads || 0) * (lite() ? 0.5 : 1); i++) { const u = fxRnd(-1, 1); B.push([x + u * 55 * w, GROUND - 10, u * fxRnd(1.5, 6) * w + (o.lean || 0) * 3, -fxRnd(4, 13) * Math.sqrt(h), fxRnd(1, 3), 0]); }
  fxAdd({ z: 0, life, delay: o.delay, draw(c, t) { skCrown(c, x, GROUND - 3, t, life, w, h, fl, 1); if (t < life * 0.7) for (let i = 0; i < (lite() ? 1 : o.zap || 1); i++) { const s = (FX.T >> 1) * 3.3 + i * 17, u = uHash(s) * 2 - 1, X = x + u * 66 * w; fxBolt(c, X, GROUND - 6, X + u * 46 * w, GROUND - (60 + 90 * uHash(s + 1)) * h, s, { w: 1.8, a: 0.95 * (1 - t / life), br: 1 }); } } }); fxAdd({ z: 1, life: Math.max(life, 44), delay: o.delay, step(q, dt) { skBeadStep(B, dt); if (q.t > life && !B.length) q.dead = true; }, draw(c, t) { if (t < life) skCrown(c, x, GROUND + 13, t, life * 0.9, w * 1.14, h * 0.36, -fl, 0.95); skBeadDraw(c, B); } }); };
// 地上的破口：里面是黑的，边上一圈烧着的雷；鲨鱼从里面出来、钻回去，然后合上
function skHole(x, R, o = {}) {
  const J = []; for (let i = 0; i < 26; i++) J.push(0.82 + 0.34 * Math.random()); const H = { open: 0, shut: 0 };
  const path = (k, m) => { const p = new Path2D(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, r = R * k * J[i % 26] * m; i ? p.lineTo(x + Math.cos(a) * r, GROUND + 5 + Math.sin(a) * r * 0.17) : p.moveTo(x + r, GROUND + 5); } p.closePath(); return p; };
  fxAdd({ z: -1, life: 160, step(q, dt) { H.open += dt; if (H.go) H.shut += dt; if (H.shut > 26) q.dead = true; }, draw(c) {
    const k = uOut(Math.min(1, (H.open + 0.6) / 4)) * (1 - uIn(clamp(H.shut / 9, 0, 1))), f = 0.75 + 0.25 * uHash(FX.T >> 1);
    if (k > 0.03) { fxGlow(c, x, GROUND + 5, R * 1.9 * k, '96,84,255', 0.8 * f, 0.24); const p = path(k, 1); c.fillStyle = '#060412'; c.globalAlpha = 0.95; c.fill(p); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.lineJoin = 'round'; c.strokeStyle = '#5a5cff'; c.lineWidth = 7; c.stroke(p); c.globalAlpha = 0.95 * f; c.strokeStyle = '#d6ebff'; c.lineWidth = 2; c.stroke(p); }
    else if (H.shut > 5) { const u = clamp((H.shut - 6) / 20, 0, 1); fxGlow(c, x, GROUND + 5, R * 1.7, '150,170,255', 0.9 * (1 - u) ** 2, 0.10); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - u) ** 1.5; c.strokeStyle = '#e4f0ff'; c.lineWidth = 3 * (1 - u) + 0.5; c.beginPath(); for (let i = 0; i <= 12; i++) { const v = i / 12 * 2 - 1, X = x + v * R * 0.95, Y = GROUND + 5 + (J[i] - 1) * 22 * (1 - v * v); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }   // 合上：剩一条亮缝，慢慢熄
  } }); return H;
}
const skImg = (c, k, x, y, d, rot, a = 1) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(d, 1); if (rot) c.rotate(rot); c.drawImage(IMG.fx_shark, k[0], k[1], k[2], k[3], k[4], k[5], k[6], k[7]); c.restore(); };
// 整条鲨鱼：A 破地张嘴 → 咬合；B 叼着；C 甩头；D 松口、翻身、钻回地里。每段自己计时，被打断就直接钻回去
function skLeap(F, ser, X0) {
  const d = F.face, o = F.opp, S = { ph: 'A', t: 0, x: X0, y: GROUND - 98, tr: [], hole: skHole(X0 - d * 34, 104), cx: 0, cy: 0, r0: 0, snap: 0, lit: 1, ang: 0 };
  const pick = (L, t) => { let i = 0; while (i < L.length - 1 && t > (L[i].t + L[i + 1].t) / 2) i++; let j = 0; while (j < L.length - 1 && L[j + 1].t <= t) j++; const p = L[j], q = L[Math.min(L.length - 1, j + 1)], u = p === q ? 0 : clamp((t - p.t) / (q.t - p.t), 0, 1); return [L[i], lerp(p.r, q.r, u)]; };
  const place = () => {
    let [k, r] = pick(SKS[S.ph], S.t), w = S.t, x, y;
    if (S.ph === 'D') { x = S.cx + d * w * 6.2; y = S.cy - 23 * w + 1.62 * w * w; S.ang = k.r - r; }   // 松口以后自己往前翻，一头扎下去
    else { S.ang = k.r - r; const c = Math.cos(S.ang), n = Math.sin(S.ang), up = S.ph === 'A' ? 215 * (1 - uOut(Math.min(1, (w + 0.9) / 4.2))) : 0; x = S.x - d * (k.m[0] * c - k.m[1] * n) - d * up * 0.42; y = S.y - (k.m[0] * n + k.m[1] * c) + up; }
    S.k = k; S.px = x + (S.dx || 0); S.py = y; const c = Math.cos(S.ang), n = Math.sin(S.ang); S.at = p => [S.px + d * (p[0] * c - p[1] * n), S.py + p[0] * n + p[1] * c];
  };
  const go = ph => { place(); if (ph === 'D') { S.cx = S.px; S.cy = S.py; } S.ph = ph; S.t = 0; };
  const main = fxAdd({ z: 0, life: 220, step(q, dt) {
    const on = F.actSerial === ser && F.state === 'action' || S.ph === 'C'; S.t += dt; S.lit *= Math.pow(0.82, dt);
    if (S.ph !== 'C' && S.ph !== 'D') { if (on && F.shG) { S.x = o.x; S.y = Math.min(o.y, GROUND) - (F.shG === 2 ? 66 : 98); } if (F.actSerial === ser && F.shG === 3) { go('C'); S.lit = 1; } else if (!on || !F.shG || F.actF > F.shF + SHARK.hold + 2) go('D'); }
    if (S.ph === 'A' && S.t > 3.6 && !S.snap) { S.snap = 1; S.lit = 0.9; const p = [S.x, S.y]; fxGlowPop(p[0], p[1], 46, '255,255,255', 0.95, 5, 0); fxRingPop(p[0], p[1], d > 0 ? -1.08 : Math.PI + 1.08, 20, 128, 10, '205,226,255', 6, 0, 0.42); for (let i = 0; i < (lite() ? 3 : 6); i++) { const a = -Math.PI * (0.04 + 0.92 * (i + Math.random()) / 6), l = fxRnd(100, 210); fxZapLine(p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], i % 3 ? 1.8 : 4, fxRnd(8, 13), { z: 0, br: 2 }); } fxZapLine(p, [p[0] + d * 26, GROUND + 4], 6.5, 13, { z: 0, br: 3, amp: 0.36 }); if (!lite()) for (const q of [-120, 96]) fxZapLine(p, [p[0] + q, GROUND + 6], 2.4, 11, { z: 0, br: 2, delay: 1.5 }); fxGroundZap(p[0] + d * 26, 190, lite() ? 2 : 4, 0, false, 15); fxGlowPop(p[0] + d * 26, GROUND, 80, '190,205,255', 0.9, 8); fxCrack(p[0] + d * 26, 96, '150,165,255', { n: 7, hot: 34, life: 70 }); }   // 咔：上下牙合上
    if (S.ph === 'A' && S.t > 5.4) go('B'); if (S.ph === 'B' && S.t > 10.6) S.t = 9; if (S.ph === 'C' && S.t > 6.6) go('D');
    place(); if (S.in) { const L = [k => k.n, k => k.e, k => k.i.slice(0, 2), k => k.i.slice(4, 6), k => k.i.slice(8, 10), k => k.i.slice(12, 14), k => [(k.k[0] + k.b[0]) / 2, (k.k[1] + k.b[1]) / 2]].map(f => S.at(f(S.k))); for (let i = 1; i < L.length; i++) if (L[i - 1][1] >= GROUND && L[i][1] < GROUND) { const u = (GROUND - L[i][1]) / (L[i - 1][1] - L[i][1]), X = lerp(L[i][0], L[i - 1][0], u); S.dx = (S.dx || 0) + (S.hx - X) * 0.6; place(); break; } }   // 钻进去以后身子一直从同一个口子往下滑
    S.tr.unshift(S.at(S.k.e)); if (S.tr.length > 7) S.tr.pop();
    if (S.ph === 'D') { const N = S.at(S.k.n); if (!S.in && N[1] > GROUND - 20 && S.t > 7) { S.in = 1; const hx = S.hx = N[0] - d * 26; S.h2 = skHole(hx, 96); skSplash(hx, 1.5, 0.98, 24, { lean: d * 0.4, beads: 18, zap: 2 }); fxGroundRing(hx, 230, 14, '190,205,255', 0.8); fxSlabs(hx, 120, 5, [190, 190, 255], { life: 36 }); fxFloorLight(hx, 280, '120,110,255', 0.8, 16); }
      if (S.t > 6) S.hole.go = 1; const K = S.at(S.k.k); if (S.in && (K[1] > GROUND || S.t > 24)) { S.h2.go = 1; skSplash(S.hx, 0.55, 0.62, 18, { lean: d * 0.3, beads: 6 }); const hx = S.hx; fxAdd({ z: 0, life: 44, draw(c, t) { const u = 1 - t / 44, tk = FX.T >> 1; for (let i = 0; i < (lite() ? 1 : 3); i++) { const s = tk * 1.9 + i * 13; if (uHash(s) > 0.25 + 0.65 * u) continue; const x = hx + (uHash(s + 1) * 2 - 1) * 90, l = (uHash(s + 2) * 2 - 1) * 120; fxBolt(c, x, GROUND + 5, x + l, GROUND + 5 - 34 * uHash(s + 3), s, { w: i ? 1.3 : 2.4, a: 0.4 + 0.6 * u, br: 1, amp: 0.7 }); } } }); q.dead = true; } }
  }, draw(c) {
    if (!S.k) place(); const T = FX.T, tk = T >> 1, LT = lite(), k = S.k, at = S.at; fxGlow(c, S.px, Math.min(S.py, GROUND - 90), 250, '92,84,255', 0.5);
    c.save(); c.beginPath(); c.rect(-900, -900, 3400, 900 + GROUND + 9); c.clip(); c.globalCompositeOperation = 'source-over';
    if (!LT && (S.ph === 'C' || S.ph === 'A' && S.t < 4 || S.ph === 'D' && S.t < 13) && S.old) { const [q, x, y, r] = S.old; c.globalCompositeOperation = 'lighter'; skImg(c, q, x, y, d, r, 0.22); c.globalCompositeOperation = 'source-over'; }   // 动得快的时候留一层淡影
    skImg(c, k.c, S.px, S.py, d, S.ang); if (S.lit > 0.06 && !LT) { c.globalCompositeOperation = 'lighter'; skImg(c, k.c, S.px, S.py, d, S.ang, 0.55 * S.lit); }
    S.nw = [k.c, S.px, S.py, S.ang]; if (S.tk !== tk) { S.tk = tk; S.old = S.o1; S.o1 = S.nw; }
    // 皮底下的雷：一股亮光顺着侧线从尾巴往头窜；背鳍尖、背脊往外冒电
    c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'; const run = (T * 0.55) % 8, I = k.i, n = I.length / 2;
    for (const [w, a, col] of [[13, 0.34, '#5f6bff'], [4, 1, '#f2f8ff']]) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < n - 1; i++) { const u = 1 - Math.abs(n - 1 - run - i) / 1.9; if (u <= 0) continue; const p = at([I[i * 2], I[i * 2 + 1]]), q = at([I[i * 2 + 2], I[i * 2 + 3]]); c.globalAlpha = a * u; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo((p[0] + q[0]) / 2 + (uHash(tk + i) - 0.5) * 9, (p[1] + q[1]) / 2 + (uHash(tk + i * 3) - 0.5) * 9); c.lineTo(q[0], q[1]); c.stroke(); } }
    const G = k.g, m = G.length / 2; for (let j = 0; j < (LT ? 1 : 3); j++) { const s = tk * 2.3 + j * 13, i = uHash(s) * (m - 1) | 0, p = j ? at([G[i * 2], G[i * 2 + 1]]) : at(k.d), q = j === 2 ? at(k.k) : at([G[i * 2 + 2], G[i * 2 + 3]]), an = Math.atan2(p[1] - S.py, p[0] - S.px) + (uHash(s + 1) - 0.5) * 1.6, l = 40 + 80 * uHash(s + 2); if (j < 2) fxBolt(c, p[0], p[1], p[0] + Math.cos(an) * l, p[1] + Math.sin(an) * l, s, { w: 1.7, a: 0.9, br: 1 }); else if (q[1] < GROUND) fxBolt(c, p[0], p[1], q[0], q[1], s, { w: 1.3, a: 0.7, br: 0, amp: 0.3 }); }
    { const s = tk * 1.7, i = (T * 0.35 | 0) % (m - 1), p = at([G[i * 2], G[i * 2 + 1]]), q = i + 2 < m ? at([G[i * 2 + 4], G[i * 2 + 5]]) : at(k.k); if (p[1] < GROUND + 40) fxBolt(c, p[0], p[1], q[0], q[1], s, { w: 3.6, a: 1, br: LT ? 0 : 2, amp: 0.5 });   // 一道粗的贴着背脊往后爬
      const Z = [k.d, k.k, k.b]; for (let j = 0; j < (LT ? 1 : 3); j++) { const e = at(Z[(j + (tk >> 1)) % 3]), a0 = Math.atan2(e[1] - S.py, e[0] - S.px), h = uHash(s + j * 5), l = (j ? 46 : 110) * (0.6 + 0.8 * h); if (e[1] < GROUND) fxBolt(c, e[0], e[1], e[0] + Math.cos(a0 + h - 0.5) * l, e[1] + Math.sin(a0 + h - 0.5) * l, s + j * 7, { w: j ? 1.5 : 3, a: 0.95, br: j ? 0 : 2 }); if (j < 2) fxGlow(c, e[0], e[1], 26, '140,150,255', 0.7); } }
    // 眼睛：一点白热，拖着一道光
    const E = S.tr; if (E.length > 2) { for (const [w, a, col] of [[9, 0.35, '#5c7cff'], [3.2, 0.95, '#e8f4ff']]) { c.strokeStyle = col; for (let i = 0; i < E.length - 1; i++) { const u = 1 - i / (E.length - 1); if (Math.hypot(E[i][0] - E[i + 1][0], E[i][1] - E[i + 1][1]) < 1.5) continue; c.globalAlpha = a * u; c.lineWidth = w * u; c.beginPath(); c.moveTo(E[i][0], E[i][1]); c.lineTo(E[i + 1][0], E[i + 1][1]); c.stroke(); } } const e = at(k.e); fxGlow(c, e[0], e[1], 34, '150,200,255', 0.85); }
    c.restore();
  } });
  fxAdd({ z: 1, life: 220, step(q) { if (main.dead) q.dead = true; }, draw(c) {   // 近的那半边嘴，咬在人前面；牙缝里窜电
    const k = S.k; if (!k || !k.f || S.ph === 'D') return; skImg(c, k.f, S.px, S.py, d, S.ang); if (S.lit > 0.06 && !lite()) { c.globalCompositeOperation = 'lighter'; skImg(c, k.f, S.px, S.py, d, S.ang, 0.4 * S.lit); }
    if (S.snap) { const u = S.at(k.u), l = S.at(k.l), s = (FX.T >> 1) * 3.1; const M = S.at(k.m); fxGlow(c, M[0], M[1], 44, '150,170,255', 0.5); for (let i = 0; i < (lite() ? 1 : 3); i++) { const v = i * 0.36 + 0.2 * uHash(s + i), a = [lerp(u[0], M[0], v), lerp(u[1], M[1], v)], b = [lerp(l[0], M[0], v), lerp(l[1], M[1], v)]; if (uHash(s + i * 3) > 0.3) fxBolt(c, a[0], a[1], b[0], b[1], s + i * 7, { w: i ? 1.2 : 2.2, a: 0.95, br: i ? 0 : 1, amp: 0.6 }); } }
  } });
}
FXM.gold_s1 = {
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.4); spShade(F.x + F.face * 170, F.y - 120, 480, 0.5, 54); fxGather(() => fxPt(F, 'hdF'), 120, 18, 7, '190,180,255'); }],
    [5, F => { const ser = F.actSerial; fxTrail(F, 'hdF', 'volt', 18, 10, { life: 9 }); fxAdd({ z: 1, life: 9, draw(c, t) { if (F.actSerial !== ser) return; const h = fxPt(F, 'hdF'); orbDraw(c, h[0], h[1], 8 + t * 1.2, false, 3); } }); }],   // 手里攥着一团雷往下按
    [SHARK.out - 1, F => {
      const d = F.face, x0 = F.x + d * 40, ser = F.actSerial, P = [], B = []; let end = 0, X = F.shX, on = true;
      // 按进地里：手到地几道粗电钉进去，地上裂开，一圈浪往外翻
      const hand = () => fxPt(F, 'hdF'); for (let i = 0; i < 3; i++) fxZapLine(hand, [x0 + d * (i * 20 - 12), GROUND + 4], 3.6 - i * 0.7, 11 + i * 2, { br: 2, amp: 0.3, delay: i }); fxGlowPop(x0, GROUND - 6, 60, '255,255,255', 0.9, 5); fxCrack(x0, 92, '150,170,255', { n: 7, hot: 30, life: 66 }); fxGroundRing(x0, 190, 13, '190,205,255', 0.9); skSplash(x0, 0.72, 0.5, 17, { lean: d * 0.5, beads: 8 }); fxRocks(x0, GROUND, 5, { sp: 0.5, lit: [170, 170, 255], z: 0 }); fxFoot(F, -1, 5);
      fxAdd({ z: -1, life: 150, step(q, dt) {   // 地上那道雷痕：刚划开的白热，往后变紫、变暗，最后只剩一条黑缝
        on = F.actSerial === ser && F.shF < 0 && F.actF <= SHARK.out + SHARK.run; if (on) { X = F.shX; const n0 = P.length; for (let x = n0 ? P[n0 - 1][0] + d * 13 : x0 - d * 10; (X + d * 40 - x) * d > 0 && P.length < 70; x += d * 13) P.push([x, (Math.random() - 0.5) * 9, 2.5 + 5 * Math.random(), 0]); } for (const p of P) p[3] += dt; if (!on && P.length && P[P.length - 1][3] > 62) q.dead = true;
      }, draw(c) {
        const n = P.length; if (n < 2) return; const seg = (a0, a1, m, col, al, op) => { c.globalCompositeOperation = op; c.fillStyle = col; c.globalAlpha = al; c.beginPath(); let i = 0; while (i < n - 1) { while (i < n - 1 && !(P[i][3] >= a0 && P[i][3] < a1)) i++; let j = i; while (j < n - 1 && P[j][3] >= a0 && P[j][3] < a1) j++; if (j > i) { for (let q = i; q <= j; q++) c.lineTo(P[q][0], GROUND + 7 + P[q][1] - P[q][2] * m * 0.5); for (let q = j; q >= i; q--) c.lineTo(P[q][0], GROUND + 7 + P[q][1] + P[q][2] * m * 0.5); c.closePath(); if (j < n) c.moveTo(P[j][0], GROUND + 7 + P[j][1]); } i = j + 1; } c.fill(); };
        const F1 = clamp((62 - P[n - 1][3]) / 20, 0, 1); seg(0, 999, 2.1, '#0b0714', 0.8 * F1, 'source-over'); seg(0, 40, 2.6, '#3a34d8', 0.55, 'lighter'); seg(0, 26, 1.1, '#7f9bff', 0.8, 'lighter'); seg(0, 13, 0.8, '#ffffff', 0.95, 'lighter');
      } });
      const gone = () => end > 7, amp = t => uOut(Math.min(1, (t + 0.5) / 6)) * (1 - uIn(Math.min(1, end / 7)));
      // 浪：从鳍前头分开往两边翻、往后倒；远处那片高、画在鳍后面，近处那片矮、只压住鳍的根
      const wave = (c, t, near) => { const a = amp(t), n = SKW.bow.length, u = t * 0.42 + (near ? 2.5 : 0), k = SKW.bow[(u | 0) % n]; if (a < 0.03) return; c.save(); c.translate(X + d * (near ? 74 : 62), GROUND + (near ? 15 : 1)); c.scale(d * (near ? 0.95 : 0.9) * Math.min(1, 0.35 + t * 0.08), a * (near ? 0.42 : 0.95)); c.globalAlpha = Math.min(1, a * 1.3); c.drawImage(IMG.fx_shark, k[0], k[1], k[2], k[3], k[4], k[5], k[2], k[3]); if (near) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 * a; c.drawImage(IMG.fx_shark, k[0], k[1], k[2], k[3], k[4], k[5], k[2], k[3]); } c.restore(); };
      fxAdd({ z: 0, life: 150, step(q, dt) { if (!on) end += dt; if (F.shF >= 0 && F.actSerial === ser && F.shG && end > 0) end += dt * 2; if (gone()) q.dead = true; }, draw(c, t) {
        const a = amp(t), K = SKS.F, k = K[[0, 1, 2, 1][(t * 0.28 | 0) % 4]].c, m = K[1].d, z = 1.4; fxGlow(c, X - d * 10, GROUND - 40, 170, '100,92,255', 0.6 * a, 0.6); wave(c, t, false); if (a < 0.03) return;
        const x = X + d * 20, y = GROUND + 10 + 60 * z + (1 - a) * 190, r = 0.04 * Math.sin(t * 0.45), fin = (al, op) => { c.save(); c.globalCompositeOperation = op; c.beginPath(); c.rect(X - 260, -200, 520, 200 + GROUND + 10); c.clip(); c.translate(x, y); c.scale(d * z, z); c.rotate(r); c.globalAlpha = al; c.drawImage(IMG.fx_shark, k[0], k[1], k[2], k[3], k[4], k[5], k[6], k[7]); c.restore(); }; fin(1, 'source-over'); if (t < 7 && !lite()) fin(0.6 * (1 - t / 7), 'lighter');
        const tk = FX.T >> 1, tip = [x + d * m[0] * z, y + m[1] * z + 4]; fxBolt(c, tip[0], tip[1], tip[0] - d * (50 + 60 * uHash(tk)), tip[1] + 40 * (uHash(tk + 1) - 0.2), tk, { w: 1.5, a, br: 1 }); for (let i = 0; i < (lite() ? 1 : 3); i++) { const s = tk * 1.3 + i * 11, L = [120, 210, 300][i] * Math.min(1, t / 9) * (0.85 + 0.3 * uHash(s)); if (i && uHash(s + 4) > 0.75) continue; const P0 = [x + d * (m[0] * z - i * 6), y + (m[1] * (1 - i * 0.22)) * z + 6]; fxBolt(c, P0[0], P0[1], X - d * L, GROUND + 4 - (i === 1 ? 26 : 0), s, { w: i ? 1.8 : 4, a: 0.95 * a, br: i ? 1 : 3, amp: 0.34 }); }   // 鳍后面拖着的雷弧：一道粗的，两道细的
        if (uHash(tk * 1.7) > 0.35) fxBolt(c, x + d * 50, GROUND - 14, tip[0] + d * 8, tip[1] + 14, tk + 5, { w: 1.4, a: 0.85 * a, br: lite() ? 0 : 1, amp: 0.16 });   // 前缘一道电往尖上窜
      } });
      fxAdd({ z: 1, life: 150, step(q, dt) {   // 近处的浪和甩出来的电珠
        if (on) for (let i = 0; i < (lite() ? 1 : 2); i++) if (B.length < 40) B.push([X + d * fxRnd(-20, 50), GROUND - fxRnd(4, 40), -d * fxRnd(0.5, 6.5), -fxRnd(3, 9), fxRnd(0.9, 2.8), 0]); skBeadStep(B, dt); if (gone() && !B.length) q.dead = true;
      }, draw(c, t) { wave(c, t, true); skBeadDraw(c, B); } });
    }]],
  run(F, M, f) {
    const d = F.face, m = M.m; if (f < 12) fxZap(M, 'hdF', 1.2);
    if (F.shF < 0) {
      if (f >= SHARK.out && f < SHARK.out + SHARK.run) { const x = F.shX; if (f % 4 === 0) { fxRocks(x + d * 20, GROUND, 2, { sp: 0.45, lit: [170, 170, 255] }); fxPuff(x - d * 40, GROUND - 2, 2, { dir: d > 0 ? Math.PI * 1.2 : -Math.PI * 0.2, spread: 0.6, sp: 2.2 }); } if (f % 8 === 0) fxSlabs(x - d * 40, 64, 3, [190, 190, 255], { life: 26, seed: f }); }
      return;
    }
    if (F.shG && !m.b) {   // 破地跃起：先是地炸开、浪往外翻，鲨鱼从中间出来，三四帧以后才咬合
      m.b = 1; const x = F.shX; skLeap(F, F.actSerial, x); skSplash(x, 1.7, 1.02, 21, { beads: 26, zap: 3 }); fxSlabs(x, 150, 7, [190, 190, 255], { life: 54 }); fxRocks(x, GROUND, 8, { sp: 0.8, lit: [170, 170, 255], z: 0 }); fxGroundRing(x, 270, 15, '190,190,255', 0.9); fxFloorLight(x, 330, '120,110,255', 0.95, 26); spShade(x, GROUND - 170, 420, 0.55, 40);
    }
    if (F.shG && f >= F.shF + SHARK.hold && !m.t) {   // 咬紧，甩头：放电，往自己这边扔
      m.t = 1; if (F.shG === 3) { const o = F.opp, x = o.x, y = o.y - 98, A = d > 0 ? Math.PI : 0; fxBodyZap(o, 7, 26); fxRingPop(x, y, A, 18, 170, 12, '200,206,255', 8, 0, 0.35); for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.08 + 0.84 * (i + Math.random()) / 6), l = fxRnd(130, 240); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], i % 3 ? 2.4 : 4.2, fxRnd(8, 13), { z: 0, br: 3, delay: i * 0.3 }); } fxSparks(x, y, 26, A - d * 0.4, 0.6, { blue: true, sp: 1.6, z: 0 }); fxFloorLight(x, 340, '130,120,255', 0.95, 20); fxTrail(F, () => [o.x, o.y - 110], 'volt', 20, f + 13, { life: 12, z: 0 }); }
    }
  }
};

// ---------- 皮带锁链鞭：皮带化成一条青鳞龙窜出去，张嘴咬住，盘着人往回拖 ----------
// 沿一串点铺龙身：一节带鳞的身子切成薄片，一片片顺着路拐弯；P：[x, y, 半宽, 路程, 哪边是背]
function dgBody(c, P, a = 1) {
  const k = BST.db, n = P.length; if (n < 2 || a <= 0.01) return; const st = lite() ? 11 : 7; let s = 0, uu = -FX.T * 0.010; c.globalAlpha = a;
  for (let i = 1; i < n; i++) { const p = P[i - 1], q = P[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = P[Math.min(n - 1, i + 1)], a0 = Math.atan2(q[1] - p[1], q[0] - p[0]), a1 = Math.atan2(e[1] - p[1], e[0] - p[0]), fl = p[4] || 1; let da = a1 - a0; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
    for (; s < L; s += st) { const v = s / L, w = lerp(p[2], q[2], v), u = w / 0.30, sw = Math.min(k[2] - 1, (st * 1.5) / u / k[6] * k[2]), sx = ((((uu / k[6]) % 1) + 1) % 1) * (k[2] - sw); uu += st / u; c.save(); c.translate(lerp(p[0], q[0], v), lerp(p[1], q[1], v)); c.rotate(a0 + da * v); c.scale(1, fl * u); c.drawImage(IMG.fx_beast, k[0] + sx, k[1], sw, k[3], -st * 0.75, k[5], st * 1.5, k[7]); c.restore(); } s -= L; }
}
function spDragon(F, big, until) {
  const ser = F.actSerial, sc = big ? 1.3 : 1.05, st = { L: 0, bite: 0 };
  const alive = () => F.actSerial === ser && F.state === 'action';
  const path = () => {   // 从手里出去，弓着身子游到头那儿
    const h = fxPt(F, 'hdF'); let n = F.beltLen > 14 ? F.beltLen : st.L; if (st.bite > 0) n = clamp((F.opp.x - h[0]) * F.face - 34, 20, n); st.L = Math.max(n, st.L - 12); const N = 22, P = [], T = FX.T * 0.5; for (let i = 0; i <= N; i++) { const u = i / N, am = Math.sin(Math.PI * u) * (20 + 12 * Math.sin(T * 0.6)) * sc; P.push([h[0] + F.face * u * (st.L + 10), h[1] - 6 + Math.sin(u * 7.5 - T) * am - u * 16, (7 + 10 * Math.pow(u, 0.7)) * sc, 0, F.face]); } return P; };
  fxAdd({ z: 0, life: until + 14, step(o, dt) { if (!alive()) o.end = (o.end || 0) + dt; if (F.hitConfirm) st.bite += dt; if (o.end > 9) o.dead = true; }, draw(c, t, o) {
    const k = clamp(Math.max(o.end || 0, t - until) / 10, 0, 1), a = 1 - k; if (F.beltLen < 14 && st.L < 20) return; const P = path(), e = P[22];
    c.globalAlpha = 0.45 * a; drawGlow(c, smokeSprite('6,10,26'), (P[0][0] + e[0]) / 2, e[1], Math.max(90, st.L * 0.62)); fxGlow(c, (P[0][0] + e[0]) / 2, e[1], Math.max(80, st.L * 0.6), CYAN, 0.38 * a, 0.5); dgBody(c, P, a);
    for (let i = 0; i < (lite() ? 1 : 3); i++) { const s = (FX.T >> 1) * 7 + i * 13, p = P[4 + (uHash(s) * 14 | 0)]; fxBolt(c, p[0], p[1] - p[2], p[0] + (uHash(s + 1) - 0.5) * 130, p[1] + (uHash(s + 3) > 0.35 ? -1 : 1) * (p[2] + 80 * uHash(s + 2)), s, { w: i ? 1.6 : 3, a, rgb: CYAN, br: 2 }); } { const i = (FX.T >> 1) * 3 % 16, p = P[i], q = P[i + 6]; fxBolt(c, p[0], p[1], q[0], q[1], FX.T >> 1, { w: 3.6, a, rgb: CYAN, br: lite() ? 0 : 2, amp: 0.35 }); }   // 一股电顺着龙身往头窜
  } });
  fxAdd({ z: 1, life: until + 14, step(o, dt) { if (!alive()) o.end = (o.end || 0) + dt; if (o.end > 9) o.dead = true; }, draw(c, t, o) {   // 龙头：冲出去张着嘴
    const k = clamp(Math.max(o.end || 0, t - until) / 10, 0, 1); if (F.beltLen < 14 && st.L < 20 || !big && st.bite > 2) return; const P = path(), e = P[22], w = P[19], u = big ? 84 : 66, rt = Math.atan2(e[1] - w[1], (e[0] - w[0]) * F.face) * 0.6, nm = st.bite > 0 ? 'dh2' : st.L > 90 ? 'dh1' : 'dh0', x = e[0] + F.face * u * 0.12, y = e[1] - 4;
    if (k > 0) { bstOut(c, nm, x, y, u, F.face, rt, 1, k, 5); return; } bst(c, nm, x, y, u, F.face, rt, 1); if (st.bite > 0 && st.bite < 4) bst(c, nm, x, y, u, F.face, rt, 0.6 * (1 - st.bite / 4), 'lighter'); fxGlow(c, x + F.face * u * 0.24, y - u * 0.16, 20, '190,245,255', 0.9); bstZap(c, nm, x, y, u, F.face, rt, 0.9, CYAN, 0.9);
    c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.8; for (let i = 0; i < 2; i++) { const x0 = x + F.face * u * 0.95, y0 = y - u * 0.05; c.beginPath(); c.moveTo(x0, y0); for (let j = 1; j <= 8; j++) c.lineTo(x0 - F.face * j * 11, y0 + (i ? 1 : -1) * (5 + j * 3) + Math.sin(FX.T * 0.5 + j * 0.8 + i * 2) * j * 1.6); c.strokeStyle = 'rgba(170,235,255,0.85)'; c.stroke(); }   // 龙须
  } });
  if (big) return;
  // 咬住以后盘在对手身上：前半圈画前面，后半圈画后面；龙头从背后昂起来，再低头咬一口
  for (const z of [0, 1]) fxAdd({ z, life: until + 12, step(o, dt) { if (!alive()) o.end = (o.end || 0) + dt; if (o.end > 9) o.dead = true; }, draw(c, t, o) {
    if (st.bite < 2) return; const p = F.opp, d = F.face, g = uOut((st.bite - 2) / 8), a = 1 - clamp((o.end || 0) / 9, 0, 1), tw = 2.0 * g;
    if (!z) { const u = uOut((st.bite - 3) / 7), b = st.bite > 11 ? 1 : 0, hx = p.x + d * (70 - 16 * b), hy = p.y - 126 - 124 * u + 20 * b; fxGlow(c, p.x, p.y - 120, 150, CYAN, 0.45 * g * a); if (st.bite > 3) { const N = []; for (let i = 0; i <= 10; i++) { const v = i / 10; N.push([p.x + d * (34 + 52 * Math.sin(v * Math.PI * 0.8)), p.y - 128 + (hy + 10 - (p.y - 128)) * v, 13 + 3 * v, 0, -d]); } dgBody(c, N, a); bst(c, b ? 'dh2' : 'dh1', hx - d * 20, hy - 6, 74 * (0.7 + 0.3 * u), -d, 0.42 - 0.5 * (1 - u) + 0.16 * b, a); fxGlow(c, hx - d * 38, hy - 18, 22, '190,245,255', 0.9 * a); bstZap(c, b ? 'dh2' : 'dh1', hx - d * 20, hy - 6, 74, -d, 0.42, a * u, CYAN, 0.9); } }
    for (let s = 0; s < 2; s++) { const P = []; for (let i = 0; i <= 14; i++) { const an = (z ? 0 : Math.PI) + i / 14 * Math.PI, turn = s + (z ? 0 : 0.5) + i / 28; if (turn > tw) break; const r = 58 - 10 * g; P.push([p.x + Math.cos(an) * r * d, p.y - 46 - turn * 44 + Math.sin(an) * 15, 11.5, 0, z ? -d : d]); } if (!z) { c.save(); c.filter = 'none'; } dgBody(c, P, a); if (!z) c.restore(); else if (P.length > 6) { const k = (FX.T >> 1) * 3 % (P.length - 5), A1 = P[k], B1 = P[k + 5]; fxBolt(c, A1[0], A1[1], B1[0], B1[1], (FX.T >> 1) + s * 9, { w: s ? 1.8 : 3, a, rgb: CYAN, br: lite() ? 0 : 2, amp: 0.3 }); } }
  } });
}
FXM.gold_s2 = {
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.3); spShade(F.x + F.face * 60, F.y - 110, 260, 0.5, 22); fxGather(() => fxPt(F, 'hdF'), 110, 18, 8, '150,225,255'); fxArc(F, 'volt', { cx: 0, cy: -104, rx: 88, ry: 26, tilt: -0.15, a0: 0.4, sw: 7.5, w: 10, len: 8, life: 11, split: true }); }],
    [10, F => { spDragon(F, false, 24); fxRingPop(F.x + F.face * 60, F.y - 112, A0(F), 10, 76, 10, '170,235,255', 6, 0); fxFoot(F, -1, 6); fxPuff(F.x + F.face * 40, GROUND - 2, 5, { dir: A0(F), spread: 0.4, sp: 2 }); }], [16, F => { if (F.hitConfirm) { fxBodyZap(F.opp, 6, 24, false, CYAN); fxFloorLight(F.opp.x, 220, CYAN, 0.7, 26); } }]],
  run(F, M, f) {
    if (f < 30) fxZap(M, 'hdF', 0.8); const m = M.m; if (F.hitConfirm && !m.h) { m.h = 1; const x = F.opp.x - F.face * 14, y = F.opp.y - 118; fxGlowPop(x, y, 40, '255,255,255', 1, 6, 0); fxRingPop(x, y, A0(F), 10, 96, 10, '170,240,255', 7, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + fxRnd(-0.3, 0.3), l = fxRnd(70, 140); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.6, fxRnd(8, 12), { z: 0, br: 2, rgb: CYAN }); } fxGroundRing(F.opp.x, 150, 12, '150,230,255', 0.8); fxSparks(x, y, 18, A0(F), 1.3, { blue: true, sp: 1.1, z: 0 }); }
    if (F.hitConfirm && f > 17 && f < 30 && f % 3 === 0 && m.pf !== f) { m.pf = f; fxPuff(F.opp.x, GROUND - 2, 3, { dir: A0(F), spread: 0.4, sp: 2 }); }   // 拖回来，鞋底擦着地
  }
};

// ---------- 皮带看破：背后升起一圈雷神鼓，一面面点亮；被打的瞬间全部擂响，对手背后一面巨鼓轰下来 ----------
function spDrums(F, life) {
  const M = fxMem(F); if (M.dr) M.dr.dead = true; const o = M.dr = fxAdd({ z: 0, life, beat: -1, step(q, dt) { if (q.beat >= 0) q.beat += dt; else if (F.actName !== 'gold_d2' || F.state !== 'action') q.end = (q.end || 0) + dt; if (q.end > 8) q.dead = true; }, draw(c, t, q) {
    const n = 8, on = q.beat >= 0, b = on ? q.beat : 0, a = (1 - clamp((q.end || 0) / 8, 0, 1)) * Math.min(1, (life - t) / 6) * (on ? 1 - clamp((b - 12) / 10, 0, 1) : 1), R = 140 + (on ? 46 * uOut(b / 5) : 0), cx = F.x - F.face * 14, cy = F.y - 140, S = [];
    c.globalAlpha = 0.4 * a; drawGlow(c, smokeSprite('26,8,10'), cx, cy, 210); fxGlow(c, cx, cy, 210, '255,140,60', (on ? 0.55 : 0.32) * a); c.globalAlpha = a; c.strokeStyle = '#5a2410'; c.lineWidth = 9; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.94, Math.PI * 2.06); c.stroke(); c.strokeStyle = '#e8a83c'; c.lineWidth = 3; c.stroke();   // 串着鼓的金圈
    for (let i = 0; i < n; i++) { const g = uOut((t - i * 1.1) / 4); if (g <= 0) continue; const an = Math.PI * (0.94 + 1.12 * i / (n - 1)), hit = on ? Math.max(0, 1 - Math.abs(b - 1 - i * 0.5) / 4) : Math.max(0, 1 - ((t * 0.5 - i + 80) % 8) / 2.2), x = cx + Math.cos(an) * R, y = cy + Math.sin(an) * R, u = 37 * g * (1 + 0.22 * hit); S.push([x, y]);
      if (hit > 0.05) fxGlow(c, x, y, 74, RGB.gold, 0.9 * hit * a); bst(c, 'dr0', x, y, u, x < cx ? -1 : 1, 0, a * g); if (hit > 0.05) { bst(c, 'dr0', x, y, u, x < cx ? -1 : 1, 0, 0.7 * hit * a, 'lighter'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8 * hit * a; c.strokeStyle = '#ffe2a0'; c.lineWidth = 3 * hit; c.beginPath(); c.arc(x, y, u * (1.05 + 0.9 * (1 - hit)), 0, TAU); c.stroke(); } }   // 擂到哪面，哪面亮、震出一圈
    if (!lite()) { const tk = FX.T >> 1; for (let i = 0; i + 1 < S.length; i++) { const hot = (tk + i) % 4 === 0; if (hot || uHash(tk + i * 7) > 0.55) fxBolt(c, S[i][0], S[i][1], S[i + 1][0], S[i + 1][1], tk * 3 + i, { w: hot ? 3 : 1.3, a: (hot ? 1 : 0.7) * a, rgb: VOLT, br: hot ? 2 : 1 }); } for (let j = 0; j < 2; j++) { const s = tk * 1.9 + j * 5, p = S[uHash(s) * S.length | 0]; if (p) { const an = Math.atan2(p[1] - cy, p[0] - cx) + uHash(s + 1) - 0.5, l = 60 + 60 * uHash(s + 2); fxBolt(c, p[0], p[1], p[0] + Math.cos(an) * l, p[1] + Math.sin(an) * l, s, { w: 1.8, a: 0.9 * a, rgb: VOLT, br: 2 }); } } }
  } }); return o;
}
FXM.gold_d2 = {
  cues: [[1, F => { spDrums(F, 44); fxFloorLight(F.x, 160, '110,96,255', 0.7, 34); spShade(F.x, F.y - 140, 230, 0.5, 32); const ser = F.actSerial; fxAdd({ z: 1, life: 32, step(o) { if (F.actSerial !== ser) o.dead = true; }, draw(c, t, o) { const k = Math.min(1, t / 5) * Math.min(1, (32 - t) / 5), a = fxPt(F, 'hdB'), b = fxPt(F, 'hdF'), s = o.seed + (FX.T >> 1) * 5; for (let i = 0; i < 3; i++) fxBolt(c, a[0] - F.face * 12, a[1], b[0] + F.face * 16, b[1], s + i * 9, { w: 2 - i * 0.4, a: 0.95 * k, gold: i === 1, br: 2, amp: 0.4 }); fxGlow(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 56, RGB.gold, 0.45 * k); } }); }]]
};
FXM.gold_d2c = {
  cues: [[0, (F, M) => {
    const y = F.y - 130, o = F.opp, dir = F.face; spShade(F.x + dir * 60, y, 460, 0.8, 26); let D = M.dr; if (!D || D.dead) D = spDrums(F, 60); D.beat = 0; D.t = Math.max(D.t, 12); D.life = D.t + 26;
    spFlash(F.x + dir * 40, y, 170, true, 11); fxZap(M, 'hdF', 1.5); fxBeast('dr1', t => [o.x + dir * 34, Math.min(o.y, GROUND) - 150, 150 * (1 + 0.16 * Math.max(0, 1 - Math.abs(t - 9) / 4)), 0, Math.max(0, 1 - Math.abs(t - 9) / 5)], 34, { face: -dir, in: 5, out: 14 });
    for (let i = 0; i < 4; i++) fxRingPop(o.x + dir * 20, o.y - 150, 0, 60, 250 + i * 60, 14 + i * 2, i % 2 ? '255,214,140' : '190,180,255', 9 - i, 0, 1, 0.75);
    for (let i = 0; i < 8; i++) { const an = Math.PI * (0.94 + 1.12 * i / 7); fxZapLine(() => [F.x - dir * 14 + Math.cos(an) * 170, F.y - 142 + Math.sin(an) * 170], () => [o.x, o.y - 128], 3, 12, { delay: 2 + i * 0.7, gold: i % 2, br: 2, z: i % 2 }); }
  }], [2, F => { spDragon(F, true, 16); fxTrail(F, 'hdF', voltK(F), 16, 6, { life: 12 }); }], [4, F => { fxCrackTip(F, 1.2); fxGroundZap(F.opp.x, 260, 8, 0, true, 18); fxFloorLight(F.opp.x, 330, RGB.gold, 0.9, 22); }]],
  run(F, M, f) { if (f < 20) fxZap(M, 'hdF', 0.9); }
};

// 虎爪：三道弯弯的爪痕撕过去，中间白热、边上金红，先长后收
// 虎爪：四道撕开的口子，边是折的电，不是光滑的月牙
const fxClaw = (x, y, d) => { const J = []; for (let i = 0; i < 40; i++) J.push(Math.random() - 0.5); for (let j = 0; j < 4; j++) fxAdd({ z: j % 3 ? 1 : 0, life: 14, delay: j * 0.6, draw(c, t, q) {
  const g = uOut((t + 1) / 3.5), e = uIn(clamp((t - 5) / 9, 0, 1)), L = 112 - Math.abs(j - 1.5) * 16, n = 9; c.translate(x + d * (j - 1.5) * 30, y + (j - 1.5) * 4); c.scale(d, 1); c.rotate(0.46); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
  const at = u => { const v = u * 2 - 1; return [20 * (1 - v * v) + J[(j * 9 + Math.round(u * n)) % 40] * 13, v * L]; };
  for (const [w, col, a] of [[24, '#a83c06', 0.5], [12, '#ffa424', 0.85], [5, '#fffbe8', 1]]) { c.globalAlpha = a * (1 - e); c.fillStyle = col; c.beginPath(); const U = []; for (let i = 0; i <= n; i++) { const u = i / n; if (u >= e * 0.9 && u <= g) U.push(u); } if (U.length < 3) continue; const wd = u => w * 0.5 * Math.sin(Math.PI * clamp(u, 0.02, 0.98)) ** 0.7; for (const u of U) { const p = at(u); c.lineTo(p[0] + wd(u), p[1]); } for (let i = U.length - 1; i >= 0; i--) { const p = at(U[i]); c.lineTo(p[0] - wd(U[i]) * 0.5, p[1]); } c.fill(); }
  if (j === 1 && t < 9) { const p = at(Math.min(1, g)), s = (FX.T >> 1) * 3; fxBolt(c, p[0], p[1], p[0] + 60, p[1] + 50, s, { w: 2, a: 1 - t / 9, rgb: VOLT, br: 2 }); }
} }); };
// 轮廓化成电：身子暗下去，剩一圈电勾着它的样子，再一段段断掉。k 0~1
const bstArc = (c, n, x, y, u, d, rot, a, k, rgb = VOLT) => { const R = BRM[n], m = R.length / 2, C = Math.cos(rot || 0), S = Math.sin(rot || 0), tk = FX.T >> 1, q = 1 + 0.16 * k, st = lite() ? 4 : 2, at = i => { const j = (i % m) * 2; return [x + d * (R[j] * C - R[j + 1] * S) * u * q, y + (R[j] * S + R[j + 1] * C) * u * q]; }; for (let i = 0; i < m; i += st) { if (uHash(i * 3.1 + tk * 0.7) < k * 0.9) continue; const p = at(i), r = at(i + st); fxBolt(c, p[0], p[1], r[0], r[1], tk + i * 5, { w: (i % 6 ? 1.7 : 3.4) * (1 - 0.5 * k), a: a * (1 - k * k), rgb, br: i % 6 ? 0 : 1, amp: 0.42 }); } };
// 爪尖拖的雷弧：T 是爪尖走过的点 [近爪, 远爪, …, 多久了]
function spClawTrail(c, T, d, al0, far = 999) { const n = T.length; if (n < 2) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'; for (const w of lite() ? [0] : [0, 1]) for (const [lw, col, al] of [[11, '#ff8a1e', 0.4], [3.4, '#fff3cf', 0.95]]) { c.strokeStyle = col; for (let q = 0; q < (lite() ? 1 : 3); q++) for (let i = 0; i + 1 < n; i++) { const p = T[i][w], v = T[i + 1][w], L = Math.hypot(p[0] - v[0], p[1] - v[1]); if (L < 16 || L > far) continue; const f = 1 - T[i][T[i].length - 1] / 5.5; if (f <= 0) break; const ox = (q - 1) * 13 * d, mx = (p[0] + v[0]) / 2 + d * Math.min(60, L * 0.24), my = (p[1] + v[1]) / 2 - L * 0.06; c.globalAlpha = al * al0 * f * (q === 1 ? 1 : 0.7); c.lineWidth = lw * f * (q === 1 ? 1 : 0.6); c.beginPath(); c.moveTo(p[0] + ox, p[1]); c.quadraticCurveTo(mx + ox, my, v[0] + ox, v[1]); c.stroke(); } } c.restore(); }
// 飞膝的雷虎：蹲下蓄力 → 蹬地 → 伸开 → 举爪 → 膝盖顶中的同时两只爪子拍下来 → 化成电。七个姿势（BST.tg0~6），爪尖拖着雷弧
function spTiger(F) {
  const ser = F.actSerial, d = F.face, st = { t: 0, h: -1, x: F.x, y: F.y, nm: 'tg0', X: F.x - d * 36, Y: GROUND - 128, r: 0, tr: [] }, U = 138;
  return fxAdd({ z: 0, life: 200, step(o, dt) {
    st.t += dt; const live = F.actSerial === ser; if (!live && st.h < 0) { st.h = 9; st.cut = true; } if (live && F.knF >= 0 || !live) st.h = Math.max(0, st.h) + dt; const t = st.t, h = st.h; if (live && F.knF < 0) { st.x = F.x; st.y = F.y; }
    let nm, X, Y, r;
    if (st.cut) { nm = st.nm; X = st.X; Y = st.Y; r = st.r; }   // 半路被打断：就地散成电
    else if (h < 0) { nm = t < 3 ? 'tg0' : t < 5 ? 'tg1' : t < 7.5 ? 'tg2' : 'tg3'; const k = uOut(clamp((t - 2.6) / 5, 0, 1)); X = st.x - d * (36 - 34 * k); Y = lerp(GROUND - 128 + 8 * Math.min(1, t / 2.5), st.y - 226, k); r = 0; }
    else { if (!st.hx) { st.hx = F.opp.x; st.hy = Math.min(F.opp.y, GROUND) - 20; st.X0 = st.X; st.Y0 = st.Y; } const k = uOut(clamp(h / 1.6, 0, 1)); nm = h < 0.6 ? 'tg3' : h < 1.5 ? 'tg4' : h < 7 ? 'tg5' : 'tg6'; X = lerp(st.X0, st.hx - d * 78, k) + d * 26 * uOut(Math.max(0, h - 5) / 10); Y = lerp(st.Y0, st.hy - 262, k) + 14 * uOut(Math.max(0, h - 1.5) / 3); r = 0.10 * k; }
    st.nm = nm; st.X = X; st.Y = Y; st.r = r; const K = BKP[nm], C = Math.cos(r), S = Math.sin(r), at = p => [X + d * (p[0] * C - p[1] * S) * U, Y + (p[0] * S + p[1] * C) * U]; st.tr.unshift([at(K.pn), at(K.pf), at(K.tl), 0]); for (const p of st.tr) p[3] += dt; while (st.tr.length > 2 && st.tr[st.tr.length - 1][3] > 5) st.tr.pop(); if (h > 19) o.dead = true;
  }, draw(c, t) {
    const LT = lite(), { nm, X, Y, r, h } = st, k = clamp((h - 9) / 10, 0, 1), g = uOut(Math.min(1, (st.t + 0.8) / 3)), a = g, u = U * (0.9 + 0.1 * g) * (st.t < 3 && h < 0 ? 1 - 0.05 * Math.sin(Math.min(1, st.t / 3) * Math.PI) : 1);
    c.save(); c.globalAlpha = 0.66 * a * (1 - k); drawGlow(c, smokeSprite('14,5,22'), X, Y, u * 1.7); fxGlow(c, X, Y, u * 1.5, '255,110,24', 0.16 * a * (1 - k)); fxGlow(c, X, GROUND + 6, u * 1.2, '255,150,50', 0.5 * a * (1 - k), 0.14); c.restore();
    c.save(); if (h < 0) { c.beginPath(); c.rect(X - 700, -900, 1400, 900 + GROUND + 14); c.clip(); }
    if (k > 0) { bst(c, nm, X, Y, u, d, r, 1 - uOut(k * 1.7)); if (!LT) bst(c, nm, X, Y, u * (1 + 0.05 * k), d, r, 0.7 * (1 - uOut(k * 1.4)), 'lighter'); }
    else { bst(c, nm, X, Y, u, d, r, a); const lit = Math.max(1 - g, h >= 0 && h < 2 ? 0.4 * (1 - h / 2) : 0); if (lit > 0.06 && (!LT || lit > 0.4)) bst(c, nm, X, Y, u, d, r, lit * 0.6, 'lighter'); }
    c.restore();
    // 爪尖拖的雷弧：每只爪子三道，越旧越细；中间补点，走的是弯的
const T = st.tr, n = T.length; if (k < 0.6) spClawTrail(c, T, d, 1, h < 0 ? 120 : 999);
    if (n) { const s = (FX.T >> 1) * 2.7, K = T[0], bolt = (p, an, l, w, b) => fxBolt(c, p[0], p[1], p[0] + Math.cos(an) * l, p[1] + Math.sin(an) * l, s + w, { w, a: a * (1 - k), rgb: VOLT, br: b }), back = d > 0 ? Math.PI : 0; bolt(K[2], back + (uHash(s) - 0.5) * 1.2, 90 + 70 * uHash(s + 1), 2.8, LT ? 0 : 2); if (!LT && k < 0.5) bolt(K[uHash(s + 2) > 0.5 ? 0 : 1], Math.PI / 2 - d * 0.5 + (uHash(s + 3) - 0.5) * 1.4, 60 + 50 * uHash(s + 4), 1.9, 1); }
    if (k > 0) bstArc(c, nm, X, Y, u, d, r, 1, k); else bstZap(c, nm, X, Y, u, d, r, a * 0.85, VOLT, 0.62);
  } });
}
// ---------- 皮带飞膝：皮带笔直勾出去，人顺着飞过去，一头金虎跟着扑；顶中以后金虎穿过对手冲上去 ----------
FXM.gold_d3 = {
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.2); spShade(F.x + F.face * 160, F.y - 130, 420, 0.5, 40); }], [9, F => { fxRingPop(F.x + F.face * 60, F.y - 112, A0(F), 10, 76, 10, '255,220,150', 6, 0); fxFoot(F, -1, 5); }]],
  run(F, M, f) {
    const m = M.m, d = F.face; if (F.hkF < 0) { if (f < 16) fxZap(M, 'hdF', 1); return; }
    if (f < F.hkF + 26) fxZap(M, 'knF', 1.5);
    if (!m.go) { m.go = 1; fxFoot(F, -1, 9); fxPuff(F.x, GROUND - 2, 9, { dir: d > 0 ? Math.PI : 0, spread: 0.35, sp: 2.6 }); fxGroundZap(F.x, 170, 5, -d, true); fxBodyZap(F.opp, 5, 14, true); m.tg = spTiger(F); }
    if (F.knF >= 0 && !m.k) { m.k = 1; const x = F.opp.x - d * 20, y = F.y - 130, X = F.opp.x + d * 30; spFlash(x, y, 170, true, 11); fxRingPop(x, y, A0(F), 16, 160, 13, '255,226,170', 9, 0); fxGroundRing(F.x, 200, 15, '255,226,170', 0.7); fxCrack(F.opp.x, 84, RGB.gold, { n: 7, hot: 26, life: 60 }); fxClaw(x + d * 26, y + 6, d); fxFloorLight(F.opp.x, 300, RGB.gold, 0.8, 18);
      // 爪子拍下去，金雷跟着砸到地上：一道粗的，两边几道细的，地上再窜开
      fxZapLine([X, y - 90], [X + d * 16, GROUND + 4], 6.5, 13, { z: 0, br: 3, rgb: VOLT, amp: 0.34 }); fxGroundZap(X, 200, lite() ? 2 : 4, 0, true, 15); fxRocks(X, GROUND, 7, { sp: 0.55, lit: [255, 214, 140], z: 0 });
      for (let i = 0; i < (lite() ? 3 : 6); i++) { const a = -Math.PI * (0.02 + 0.96 * (i + Math.random()) / 6), l = fxRnd(110, 210); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], i % 3 ? 1.9 : 4, fxRnd(8, 13), { z: 0, br: 2, rgb: VOLT }); } }
  }
};

// ---------- 雷霆落：天先暗下来裂开一个口子，人变成一根雷柱贯到地上，地板浮起来再落下去 ----------
FXM.gold_a2 = {
  cues: [[0, (F, M) => { spStorm(() => F.x, 50); spShade(F.x, 250, 620, 0.7, 34); fxSkyBolt(F.x, F.y - 190, 4.4, 9, { top: [F.x + fxRnd(-60, 60), 150] }); fxZap(M, 'hdF', 1.5); fxZap(M, 'hdB', 1.5); fxGather(() => [F.x, F.y - 200], 170, 26, 8, '190,180,255'); }], [3, F => { fxSkyBolt(F.x, F.y - 180, 3.4, 8, { gold: true, top: [F.x + 80, 150] }); fxBodyZap(F, 6, 10); }],
    [7, F => { const ser = F.actSerial; spPillar(() => F.x, 120, () => Math.min(GROUND, F.y - 20), 15, 20); fxTrail(F, G => [G.x - 26, G.y - 80], 'volt', 9, 60, { life: 13, z: 0 }); fxTrail(F, G => [G.x + 26, G.y - 80], 'gold', 9, 60, { life: 13, z: 0 }); fxRingPop(F.x, F.y - 100, Math.PI / 2, 16, 130, 11, '190,180,255', 7, 0); }]],
  run(F, M, f) { if (F.landF < 0) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 1.1); } if (F.landF >= 0 && !M.m.land) { M.m.land = 1; const x = F.x; fxSlam(x, 1.1, false); spPillar(x, 110, GROUND + 4, 25, 20); skSplash(x, 2.3, 1.35, 26, { beads: 22, zap: 1 }); spFloat(x, 260, 11, '140,140,255', 52); for (const d of [-1, 1]) { fxSkyBolt(x + d * 150, GROUND, 3, 12, { delay: 3, ox: -d * 60, gold: d > 0 }); if (!lite() && !fxBusy()) fxSkyBolt(x + d * 260, GROUND, 2, 9, { delay: 7, ox: -d * 120, br: 3 }); } fxAdd({ z: 0, life: 20, draw(c, t) { const k = t / 20, r = 60 + 230 * uOut(k); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, GROUND, r * 0.55, x, GROUND, r); g.addColorStop(0, 'rgba(90,70,255,0)'); g.addColorStop(0.85, `rgba(120,110,255,${0.20 * (1 - k)})`); g.addColorStop(0.97, `rgba(230,238,255,${0.5 * (1 - k)})`); g.addColorStop(1, 'rgba(120,110,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, GROUND, r, Math.PI, TAU); c.fill(); } }); } }
};

// ---------- 雷蝎尾：一条黑甲蝎尾从背后立起来，一节节往后收紧，翻过头顶扎下去，毒光顺着关节灌进去 ----------
FXM.gold_d1 = {
  cues: [[1, (F, M) => { const d = F.face, x = F.x, y = F.y, ser = F.actSerial, S = { out: 0, tip: null }; fxZap(M, 'hdF', 1); spShade(x + d * 60, y - 200, 420, 0.6, 40); fxFloorLight(x, 220, VEN, 0.8, 40); fxCrack(x - d * 34, 62, VEN, { n: 6, hot: 34, life: 60 }); fxRocks(x - d * 30, GROUND, 6, { sp: 0.4, lit: [210, 150, 255], z: 0 }); fxPuff(x - d * 30, GROUND - 2, 5, { dir: -Math.PI / 2, spread: 1.1, sp: 1.6 });
      const o = F.opp, pose = t => {   // 毒针尖在哪、最后一节朝哪：0~9 往后收，9~13 扎下去，之后钉住，收招时抬起来散掉
        const rel = clamp((o.x - x) * d - (o.state === 'guard' ? 62 : 0), 90, 250), T = S.hit || [x + d * rel, clamp(o.y - 100, GROUND - 270, GROUND - 60)], A = [x + d * 6, y - 352], k = t < 9 ? 0 : uIn((t - 9) / 4), b = uOut(Math.min(1, t / 9)); const tx = lerp(lerp(x - d * 40, A[0], b), T[0], k), ty = lerp(lerp(y - 40, A[1], b), T[1], k) - 70 * uOut(S.out / 10) - (t > 13 ? 5 * Math.sin(t * 0.5) * Math.max(0, 1 - (t - 13) / 8) : 0); return [tx, ty, lerp(-0.95 + 0.25 * (1 - b), 0.30, k) - 0.25 * uOut(S.out / 10)]; };
      const chain = t => {   // 从背后到毒针的一条弯，按粗细一节节排
        const [tx, ty, th] = pose(t), us = 72, c = Math.cos(th), s = Math.sin(th), lx = 0.82 + 0.42, ly = 0.80, ex = tx - d * (lx * c - ly * s) * us, ey = ty - (lx * s + ly * c) * us, p0 = [x - d * 30, y - 26], p3 = [ex, ey], k = t < 9 ? 0 : uIn(clamp((t - 9) / 4, 0, 1)), rb = uOut(Math.min(1, (t + 1) / 8)), p2 = [ex - d * c * lerp(95, 150, k) * rb, ey - (s * lerp(95, 150, k) + 40) * rb], p1 = [p0[0] - d * 165 * rb, p0[1] - 130 * rb], Q = []; let L = 0; for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u, q = [0, 1].map(j => v * v * v * p0[j] + 3 * v * v * u * p1[j] + 3 * v * u * u * p2[j] + u * u * u * p3[j]); if (i) L += Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1]); Q.push([q[0], q[1], L]); }
        const n = 8, W = [], G = []; let sum = 0; for (let i = 0; i < n; i++) { W.push(104 - 50 * i / (n - 1)); sum += W[i]; } let at = 0, j = 0; for (let i = 0; i < n; i++) { const w = W[i] / sum * L, m = at + w / 2; while (j < 39 && Q[j + 1][2] < m) j++; const a = Q[j], b2 = Q[j + 1], f = clamp((m - a[2]) / (b2[2] - a[2] || 1), 0, 1); G.push([lerp(a[0], b2[0], f), lerp(a[1], b2[1], f), Math.atan2(b2[1] - a[1], (b2[0] - a[0]) * d), W[i], w]); at += w; } return { G, ex, ey, th, us, tx, ty }; };
      const main = fxAdd({ z: 0, life: 46, step(q, dt) { if (F.actSerial !== ser || F.state !== 'action' || F.actF > 27) S.out += dt; if (S.out > 11) q.dead = true; if (!S.hit && F.hitSer === ser && F.actSerial === ser) { const c0 = chain(q.t); S.hit = [c0.tx, c0.ty]; S.ht = q.t; } }, draw(c, t) {
        const C = S.c = chain(t), a = 1 - clamp((S.out - 3) / 8, 0, 1), n = C.G.length, sh = clamp(1 + t * 1.6, 0, n), pu = S.ht === undefined ? -9 : (t - S.ht) * 1.6; fxGlow(c, x - d * 60, y - 250, 240, VEN, 0.22 * a);
        for (let i = 0; i < n; i++) { const g = C.G[i], gr = clamp(sh - i, 0, 1); if (gr <= 0) break; const hot = Math.max(0, 1 - Math.abs(pu - i) / 1.5, t > 9 && t < 13 ? 0.35 : 0); c.save(); c.translate(g[0], g[1]); c.scale(d, 1); c.rotate(g[2]); const k = BST.sg, u = g[3] * (0.6 + 0.4 * gr), sx = Math.max(0.72, g[4] / (0.70 * u)); c.scale(u * sx, u); c.globalAlpha = a; c.drawImage(IMG.fx_beast, k[0], k[1], k[2], k[3], k[4], k[5], k[6], k[7]); if (hot > 0.05) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * hot; c.drawImage(IMG.fx_beast, k[0], k[1], k[2], k[3], k[4], k[5], k[6], k[7]); } c.restore(); const v = 0.38 * u * sx; fxGlow(c, g[0] - d * Math.cos(g[2]) * v, g[1] - Math.sin(g[2]) * v, u * (0.22 + 0.25 * hot), VEN, (0.55 + hot) * a * gr); }
        { const i = (FX.T >> 1) % Math.max(1, n - 2), g = C.G[i], h = C.G[i + 2]; if (sh > i + 2) fxBolt(c, g[0], g[1] - g[3] * 0.35, h[0], h[1] - h[3] * 0.35, FX.T >> 1, { w: 3.6, a, rgb: VEN, br: lite() ? 0 : 2, amp: 0.4 }); }
        if (!lite()) for (let i = 0; i < 2; i++) { const s = (FX.T >> 1) * 5 + i * 11, g = C.G[Math.min(n - 1, uHash(s) * n | 0)], an = uHash(s + 1) * TAU; if (sh > n - 1) fxBolt(c, g[0], g[1], g[0] + Math.cos(an) * 80, g[1] + Math.sin(an) * 80, s, { w: 1.6, a: 0.85 * a, rgb: VEN, br: 1 }); }
      } });
      fxAdd({ z: 1, life: 46, step(q) { if (main.dead) q.dead = true; }, draw(c, t) { if (t < 1 || !S.c) return; const C = S.c, a = Math.min(1, t / 2) * (1 - clamp((S.out - 3) / 8, 0, 1)), px = C.ex + d * Math.cos(C.th) * C.us * 0.42, py = C.ey + Math.sin(C.th) * C.us * 0.42; bst(c, 'st', px, py, C.us, d, C.th, a); const hot = S.ht === undefined ? (t > 9 && t < 13 ? 0.5 : 0) : Math.max(0, 1 - (t - S.ht) / 10); if (hot > 0.05) bst(c, 'st', px, py, C.us, d, C.th, 0.8 * hot * a, 'lighter'); fxGlow(c, C.tx, C.ty, 26 + 30 * hot, VEN, 0.9 * a); fxGlow(c, C.tx, C.ty, 10, '255,240,255', a); bstZap(c, 'st', px, py, C.us, d, C.th, a, VEN, 0.75); } }); }],
    [12, F => { fxRingPop(F.x + F.face * 200, F.y - 150, F.face > 0 ? 0.9 : Math.PI - 0.9, 14, 120, 11, '232,180,255', 7, 0, 0.45); fxFoot(F, 1, 5); }]],
  run(F, M, f) {
    if (f < 20) fxZap(M, 'hdF', 0.5);
    if (F.hitSer === F.actSerial && !M.m.s) { M.m.s = 1; const o = F.opp, x = o.x, y = o.y - 100, B = []; fxGlowPop(x, y, 46, '255,255,255', 1, 6, 0); fxGlowPop(x, y, 150, VEN, 0.85, 13, 0); fxRingPop(x, y, -Math.PI / 2, 14, 130, 12, '236,190,255', 7, 0, 0.35); for (let i = 0; i < (lite() ? 4 : 7); i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6), l = fxRnd(100, 190); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], i % 3 ? 2.4 : 3.6, fxRnd(9, 14), { z: 0, br: 2, rgb: VEN, delay: i * 0.3 }); } fxBodyZap(o, 7, 24, false, VEN); fxCrack(x, 92, VEN, { n: 8, hot: 30, life: 70 }); fxGroundRing(x, 210, 14, '225,170,255', 0.9); fxRocks(x, GROUND, 7, { sp: 0.55, lit: [215, 160, 255], z: 0 }); fxSparks(x, y, 22, -Math.PI / 2, 1.3, { blue: true, sp: 1.2, z: 0 });
      for (let i = 0; i < (lite() ? 7 : 15); i++) B.push([x, y, fxRnd(-6, 6), -fxRnd(1, 9), fxRnd(1.4, 3.4), 0]); fxAdd({ z: 1, life: 50, step(q, dt) { skBeadStep(B, dt); if (!B.length) q.dead = true; }, draw(c) { skBeadDraw(c, B, '#b030ff', '#f6c8ff'); } }); }   // 毒珠溅出来
  }
};
// ---------- 爆衣变身：电从地里往身上爬，背后金鼓一下一下擂，喊到最后一个字地裂、气浪推开 ----------
FXM.gold_s3 = {
  cues: [[1, F => { for (let i = 0; i < 16; i++) { const a = i * 2.4, x = F.x + Math.cos(a) * fxRnd(70, 170), n = ['knF', 'hdF', 'hdB', 'neck', 'hip', 'knB'][i % 6]; fxZapLine([x, GROUND + fxRnd(0, 10)], () => fxPt(F, n), 1.4 + i * 0.12, 8, { gold: i % 2, br: 2, delay: i * BULK_CHG / 17, z: i % 2 }); } fxFloorLight(F.x, 220, RGB.gold, 0.8, BULK_CHG + 16); spShade(F.x, F.y - 120, 330, 0.6, BULK_CHG + 8);
      const x = F.x, y = F.y - 140; fxBeast('dr1', t => { const b = Math.max(0, 1 - (t % 12) / 5); return [x - F.face * 8, y - 6, 112 + t * 0.7 + b * 10, 0, b * 0.75]; }, BULK_CHG + 8, { in: 8, out: 8, face: F.face }); for (let i = 0; i < 4; i++) fxRingPop(x, y, 0, 90, 230, 12, '255,214,140', 6, 0, 1, 0.55).t = -(i * 12); fxRocks(F.x, GROUND, 8, { sp: 0.2, delay: BULK_CHG - 22, lit: [255, 214, 140] }); }],
    [BULK_CHG, F => { const y = F.y - 120; fxSlam(F.x, 1.15, true); spFlash(F.x, y, 300, true, 16); spDust(F.x, 330, 40, 0.8); spFloat(F.x, 240, 18, RGB.gold, 54); for (let i = 0; i < 2; i++) fxRingPop(F.x, y, 0, 30, 270 - i * 60, 15 + i * 3, '255,240,214', 10 - i * 3, 0, 0.9, 0.5); for (const o of [-120, 0, 130]) fxSkyBolt(F.x + o, GROUND, o ? 3.4 : 6, 16, { gold: true, ox: o * 0.4, delay: Math.abs(o) / 60 }); fxBodyZap(F, 8, 26, true); }]]
};

// ---------- 变身后：分量 ----------
FXM.gold_m1 = {   // 蛮牛冲撞：人裹在一头金牛里往前撞，地板一路掀起来；撞上以后金牛穿过对手继续冲出去
  cues: [[1, (F, M) => { spShade(F.x, F.y - 110, 260, 0.45, 18); fxFoot(F, -1, 6); fxFloorLight(F.x, 170, RGB.gold, 0.6, 14); const ser = F.actSerial, d = F.face; M.m.b = fxBeast(() => 'bl' + (F.actF > 6 ? (F.actF * 0.42 | 0) % 4 : 1), () => [F.x + d * 26, GROUND - 146 - (F.actF > 6 ? Math.abs(Math.sin(F.actF * 0.66)) * 12 : 0), 156, F.actF > 6 ? 0.05 * Math.sin(F.actF * 0.66) : 0.12, 0], 90, { face: d, in: 6, out: 10, echo: 1, step(o) { if (F.actSerial !== ser || F.rushHit || F.actF > 27) { if (!o.off) { o.off = 1; o.dead = true; const x0 = F.x + d * 34, blk = F.rushHit && F.opp.state === 'guard', hit = F.rushHit && !blk; fxBeast(t => 'bl' + (((t * 0.42 | 0) + 2) % 4), t => [x0 - d * 8 + d * (hit ? 330 : blk ? 14 : 90) * uOut(t / 18), GROUND - 146, 156 + (hit ? t : 0), hit ? -0.10 * Math.sin(Math.min(1, t / 10) * Math.PI) : 0, hit && t < 4 ? 0.6 : 0], hit ? 28 : 16, { face: d, in: 0, out: hit ? 15 : 14, echo: 1 }); } } } }); }],
    [6, F => { const d = F.face; fxCrack(F.x, 80, RGB.gold, { n: 8 }); fxPuff(F.x, GROUND - 2, 12, { dir: A0(F) + Math.PI, spread: 0.35, sp: 3 }); fxRocks(F.x - d * 10, GROUND, 8, { sp: 0.4, lit: [255, 214, 140] }); }]],
  run(F, M, f) { const m = M.m; if (f >= 6 && f < 27 && !F.rushHit && (m.n || 0) < (f - 5) / 3) { m.n = (m.n || 0) + 1; const x = F.x + F.face * 20; fxSlabs(x, 66, 5, [255, 206, 120], { life: 44, seed: f }); fxPuff(x - F.face * 30, GROUND - 2, 4, { dir: A0(F) + Math.PI, spread: 0.6, sp: 2, sz: 1.3 }); fxRocks(x, GROUND, 5, { sp: 0.45, lit: [255, 214, 140] }); fxGroundZap(x, 90, 1, -F.face, true, 8); } }
};
// 熊抱背摔的月轮雷熊：立起来举掌吼 → 两臂合拢 → 抱死 → 仰头往后翻 → 砸进地里化成电。五个姿势（BST.br0~4），掌上拖雷弧，胸口的月牙一亮一亮
function spBear(F, ser) {
  const d = F.face, U = 158, st = { t: 0, g: -1, x: F.x - d * 26, nm: 'br0', X: 0, Y: 0, r: 0, tr: [], out: -1 };
  return fxAdd({ z: 0, life: 120, step(o, dt) {
    st.t += dt; const live = F.actSerial === ser; if (live && F.hugF >= 0 || st.g >= 0) st.g = Math.max(0, st.g) + dt; else if (st.out < 0) st.x = F.x - d * 26;
    const t = st.t, g = st.g, r = uOut(t / 7); if (st.out < 0 && (g > 13 || g < 0 && (!live || F.actF > 16))) st.out = 0; else if (st.out >= 0) st.out += dt;
    st.nm = g < 0 ? (F.actF > 7 ? 'br4' : 'br0') : g < 1.2 ? 'br1' : g < 5 ? 'br2' : g < 10 ? 'br3' : 'br4'; const k = g < 0 ? 0 : uIn(clamp((g - 4) / 10, 0, 1)), sq = g >= 0 && g < 5 ? Math.sin(g / 5 * Math.PI) : 0;
    st.X = st.x - d * 120 * k + d * (g < 0 && F.actF > 7 ? 12 : 0); st.Y = GROUND - 138 * r + 96 * k * k + (1 - r) * 200 + 6 * sq; st.r = -0.85 * k + (g < 0 ? -0.05 * Math.sin(Math.min(1, t / 7) * Math.PI) : 0.05 * sq);
    const K = BKP[st.nm], C = Math.cos(st.r), S = Math.sin(st.r), at = p => [st.X + d * (p[0] * C - p[1] * S) * U, st.Y + (p[0] * S + p[1] * C) * U]; st.tr.unshift([at(K.pn), at(K.pf), 0]); for (const p of st.tr) p[2] += dt; while (st.tr.length > 2 && st.tr[st.tr.length - 1][2] > 5) st.tr.pop(); if (st.out > 11) o.dead = true;
  }, draw(c, t) {
    const LT = lite(), { nm, X, Y, r, g } = st, k = clamp(st.out / 11, 0, 1), a = uOut(Math.min(1, (st.t + 0.7) / 4)), h = g >= 0 && g < 4 ? 1 - g / 4 : 0;
    c.save(); c.globalAlpha = 0.55 * a * (1 - k); drawGlow(c, smokeSprite('8,8,26'), X, Y, U * 1.6); fxGlow(c, X, Y - 40, U * 1.5, '90,130,255', 0.26 * a * (1 - k)); fxGlow(c, X, GROUND + 6, U * 1.1, '255,190,90', 0.45 * a * (1 - k), 0.14); c.restore();
    c.save(); c.beginPath(); c.rect(X - 900, -900, 1800, 908 + GROUND); c.clip(); const lit = Math.max(1 - a, h * 0.5); if (k > 0) bst(c, nm, X, Y, U, d, r, 1 - uOut(k * 1.7)); else { bst(c, nm, X, Y, U, d, r, a); if (lit > 0.06 && (!LT || lit > 0.4)) bst(c, nm, X, Y, U, d, r, lit * 0.7, 'lighter'); }
    const m = [0.50, -0.30], C = Math.cos(r), S = Math.sin(r); if (k < 0.7) fxGlow(c, X + d * (m[0] * C - m[1] * S) * U, Y + (m[0] * S + m[1] * C) * U, U * (0.34 + 0.4 * h), '255,206,110', (0.40 + 0.25 * Math.sin(st.t * 0.8) + 0.3 * h) * a * (1 - k)); c.restore();
    spClawTrail(c, st.tr, d, 1 - k); if (k > 0) bstArc(c, nm, X, Y, U, d, r, 1, k); else bstZap(c, nm, X, Y, U, d, r, a * 0.9, VOLT, 0.8);
  } });
}
FXM.gold_m2 = {   // 熊抱背摔：身后立起一头胸口有月牙的雷熊，两只熊掌合上来，抱着人一起往后砸出一个坑
  cues: [[1, (F, M) => { const ser = F.actSerial, d = F.face; spShade(F.x, F.y - 160, 340, 0.6, 30); fxFloorLight(F.x, 200, RGB.gold, 0.6, 20); fxPuff(F.x, GROUND - 2, 8, { dir: -Math.PI / 2, spread: 1.2, sp: 1.5 }); const st = {}; M.m.st = st;
      M.m.b = spBear(F, ser); }],
    [7, F => { fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2.4 }); }]],
  run(F, M, f) { const m = M.m; if (F.hugF >= 0 && !m.g) { m.g = 1; fxTrail(F, G => fxPt(G.opp, 'hip'), 'gold', 22, F.hugF + GTH.slam, { life: 15, z: 0 }); fxBodyZap(F.opp, 5, 16, true); } if (F.hugF >= 0 && f >= F.hugF + GTH.slam && !m.s) { m.s = 1; const x = F.x - F.face * 104; fxSlam(x, 1.35, true); spDust(x, 340, 36, 0.85); spFloat(x, 230, 16, RGB.gold, 46); } }
};
FXM.gold_m3 = {   // 震地踏：抬脚时碎石先浮起来，一脚下去群山拔地而起（往前走的那排山在 Quake 里画）
  cues: [[1, F => { const x = F.x + F.face * 30; spFloat(x, 130, 14, RGB.gold, 26); fxGather(() => fxPt(F, 'ftF'), 130, 18, 12, '255,214,140'); spShade(x, F.y - 90, 280, 0.5, 26); fxFloorLight(x, 200, RGB.gold, 0.6, 20); }],
    [13, F => fxTrail(F, 'ftF', 'gold', 18, 16, { life: 10 })], [14, F => { const x = F.x + F.face * 40; fxSlam(x, 1.1, true); spDust(x, 240, 30, 0.8); }]]
};
// 重东西砸地：尘土贴着地往两边喷出去，中间留空，不挡人
const spDust = (x, w, life, a) => { for (const d of [-1, 1]) fxBurst(x + d * w * 0.42, GROUND - w * 0.10, w * 0.92, d > 0 ? -0.22 : Math.PI + 0.22, life, { tint: 'dust', a, up: 0.5 }); };
const spPeak = (x, h, life, o = {}) => { const n = 'sp' + (Math.random() * 3 | 0), u = h / 3.3, face = Math.random() < 0.5 ? 1 : -1, tl = fxRnd(-0.10, 0.10); fxBeast(n, t => { const g = t / 4.5, up = Math.min(1, g) ** 0.6 + (g > 1 ? 0.07 * Math.sin((g - 1) * 3) * Math.exp(1 - g) : 0) - uIn(clamp((t - life + 13) / 13, 0, 1)); return [x, GROUND + 4 - u * 0.80 + u * 2.1 * (1 - up), u, tl, Math.max(0, 0.8 - t / 7)]; }, life, Object.assign({ in: 0, out: 1, clip: GROUND + 8, face }, o)); };   // 石棱从地里顶出来：冲过头一点再站稳，缝里先是烧着的；最后缩回去
FXM.gold_md1 = {   // 擎天上勾：脚下的地裂开，一只巨大的石拳跟着他一起顶上天
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.5); spShade(F.x, F.y - 160, 340, 0.6, 26); }], [2, F => { const d = F.face, x = F.x + d * 118; fxBeast('fr', t => [x + d * (6 + t * 0.8), GROUND + 210 - 470 * uOut(t / 6) + Math.max(0, t - 22) * 5, 172, 0.04, Math.max(0, 0.7 - t / 12)], 42, { face: d, in: 0, out: 16, brk: 1, clip: GROUND + 8, echo: 1 }); }],
    [3, F => { const x = F.x + F.face * 34; fxCrack(x, 130, RGB.gold, { n: 12 }); fxSlabs(x, 110, 9, [255, 214, 140]); fxGroundRing(x, 280, 17, '255,236,206', 0.9); for (const d of [0, Math.PI]) fxPuff(x, GROUND - 2, 8, { dir: d, spread: 0.35, sp: 2.8 }); spDust(x, 260, 32, 0.8); fxRocks(x, GROUND, 18, { sp: 0.7, lit: [255, 214, 140] }); fxTrail(F, 'hdF', 'gold', 20, 20, { life: 15 }); fxFloorLight(x, 280, RGB.gold, 0.9, 26); }]], run(F, M, f) { if (F.landF < 0 && f < 24) fxZap(M, 'hdF', 1.2); }
};
FXM.gold_md2 = {   // 金刚硬气功：一口金钟从天上罩下来，嗡嗡地响
  cues: [[1, (F, M) => { const ser = F.actSerial, st = M.m.st = {}; spShade(F.x, F.y - 130, 260, 0.5, 30); fxFloorLight(F.x, 190, RGB.gold, 0.8, 34); const step = o => { if (F.actSerial !== ser && !o.off) { o.off = 1; if (F.actName === 'gold_md2c') o.dead = true; else o.life = Math.min(o.life, o.t + 9); } }, by = t => F.y - 146 - 190 * Math.pow(1 - Math.min(1, t / 4), 2), sw = t => 0.05 * Math.sin(t * 0.9) * Math.exp(-Math.max(0, t - 4) / 9); fxBeast('be', t => [F.x, by(t), 146, sw(t), Math.max(0, 0.8 - Math.abs(t - 4.5) / 3)], 40, { in: 2, out: 9, step });
      fxAdd({ z: 1, life: 40, step, draw(c, t, q) {   // 近的那半边：下面实、上面透，脸看得清；一道亮光绕着钟走
        const k = BST.be, a = Math.min(1, (t + 1) / 3) * clamp((q.life - t) / 9, 0, 1), m = 9, y = by(t); c.translate(F.x, y); c.scale(146, 146); c.rotate(sw(t)); for (let i = 2; i < m; i++) { const v = i / (m - 1); c.globalAlpha = a * (v < 0.55 ? 0.05 : 0.05 + 0.80 * Math.pow((v - 0.55) / 0.45, 1.1)); c.drawImage(IMG.fx_beast, k[0], k[1] + k[3] * i / m, k[2], k[3] / m, k[4], k[5] + k[7] * i / m, k[6], k[7] / m + 0.004); } c.rotate(-sw(t)); c.scale(1 / 146, 1 / 146);
        const u = (t * 0.045) % 1, X = Math.cos(u * Math.PI) * 84; fxGlow(c, X, 40, 34, '255,240,190', 0.55 * a, 3.2); if (t > 3 && t < 12) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8 * (1 - (t - 3) / 9); c.strokeStyle = '#ffe9b0'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 146, 110 + (t - 3) * 14, 18 + (t - 3) * 2, 0, 0, TAU); c.stroke(); } } }); fxPuff(F.x, GROUND - 2, 6, { dir: 0, spread: 0.3, sp: 1.6 }); fxPuff(F.x, GROUND - 2, 6, { dir: Math.PI, spread: 0.3, sp: 1.6 }); }], [5, F => { fxCrack(F.x, 90, RGB.gold, { n: 8 }); fxGroundRing(F.x, 190, 15, '255,226,170', 0.9); fxRocks(F.x, GROUND, 8, { sp: 0.35, lit: [255, 214, 140] }); }]]
};
FXM.gold_md2c = {   // 当——金钟震开，一只金拳轰出去
  cues: [[0, (F, M) => { fxZap(M, 'hdF', 1.6); const y = F.y - 142, x = F.x; spShade(x, y, 420, 0.7, 24); fxBeast('be', t => [x, y - 4, 146 * (1 + 0.36 * uOut(t / 14)), 0.06 * Math.sin(t * 1.6), Math.max(0, 1 - t * 0.12)], 24, { in: 0, out: 17 }); for (let i = 0; i < 4; i++) fxRingPop(x, y, 0, 110, 260 + i * 50, 15 + i * 2, '255,220,150', 9 - i * 1.5, 0, 1, 0.7).t = -i * 2.4; spFlash(x + F.face * 50, y, 190, true, 11); fxTrail(F, 'hdF', 'gold', 18, 8, { life: 12 }); }],
    [3, F => { const q = LP(F, 40, 150), d = F.face; fxBeast('fg', t => [q[0] + d * (45 + 125 * uOut(t / 6) + t * 1.2), q[1] - 6, 118, 0, Math.max(0, 0.9 - t / 9)], 34, { face: d, in: 1, out: 15, echo: 1 }); spDust(q[0] + d * 60, 230, 26, 0.6); fxRingPop(q[0] + d * 80, q[1], A0(F), 16, 130, 11, '255,240,214', 9, 0); fxFoot(F, -1, 10); fxFloorLight(q[0], 260, RGB.gold, 0.8, 18); }]]
};
FXM.gold_ma2 = {   // 泰山压顶：头顶真的压着一座山下来，砸到地上山崩成尘土
  cues: [[1, (F, M) => { const ser = F.actSerial, st = M.m.st = {}, d = F.face; spShade(F.x, F.y - 160, 420, 0.6, 26); M.m.b = fxBeast('pk0', t => [st.x === undefined ? F.x - d * 10 : st.x, (st.y === undefined ? F.y - 288 : st.y) - 240 * Math.pow(1 - Math.min(1, t / 7), 2), 150, 0.03 * Math.sin(FX.T * 0.3), (st.h || 0) * 0.5], 90, { face: d, in: 6, out: 15, brk: 1, echo: 1, clip: GROUND + 10, step(o, dt) { if (F.landF >= 0 && st.y === undefined) { st.x = F.x + d * 20; st.y = GROUND - 240; } if (st.y !== undefined) { st.g = (st.g || 0) + dt; st.y = Math.min(GROUND - 60, st.y + 46 * dt); st.h = Math.max(0, 1.5 - st.g * 0.2); if (!st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 16); } } else if (F.actSerial !== ser && !st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 12); } } }); }],
    [8, F => { for (const [dx, w] of [[-60, 22], [50, 22]]) fxTrail(F, G => [G.x + dx, G.y - 170], 'air', w, 60, { z: 0, life: 13 }); }]],
  run(F, M) { if (F.landF >= 0 && !M.m.land) { M.m.land = 1; const x = F.x + F.face * 16; fxSlam(x, 1.5, true); spDust(x, 420, 42, 0.9); spFloat(x, 280, 20, RGB.gold, 54); for (const d of [-1, 1]) for (let i = 1; i < 3; i++) spPeak(x + d * (110 + i * 74), 170 - i * 30, 30, { delay: 2 + i * 3 }); } }
};
