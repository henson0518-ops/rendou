// ================= 安皇的雷灵（纯画面） =================
// 每个技能有一个看一次就记得的形象：雷电连掌＝天雷大掌，皮带锁链鞭＝雷龙，皮带看破＝雷神鼓，铃铛瞬雷＝雷牛，对空激光＝天眼，雷霆落＝天裂雷柱；
// 变身后靠重量：蛮牛冲撞＝金牛，熊抱背摔＝巨熊，震地踏＝拔地而起的山，擎天上勾＝破土巨拳，金刚硬气功＝金钟，泰山压顶＝真的一座山。平A 每打一下身边多一颗雷珠，第六下全部放出去。
// 形象是立体雕出来再打光的灰度图（assets/fx/make/spirit.py → fx_spirit.webp），这里按亮度套色：volt 紫黑 → 靛 → 白热，gold 黑褐 → 金 → 白热。暗处半透明，看着是一团雷凝成的，不是贴图。
const SPR = { bear: [0, 0, 400, 420], bear2: [402, 0, 400, 420], mount: [804, 0, 420, 360], palm: [1226, 0, 300, 360], bull: [0, 422, 520, 340], dragon: [522, 422, 400, 320], dragon2: [924, 422, 400, 320], drum: [1326, 422, 200, 200], fist: [0, 764, 300, 360], bell: [302, 764, 320, 400], scales: [624, 764, 256, 96], eye: [882, 764, 360, 220] };
const SP_RAMP = {
  volt: [[0, 9, 5, 32], [0.16, 44, 20, 118], [0.38, 86, 78, 240], [0.62, 140, 198, 255], [0.84, 236, 248, 255], [1, 255, 255, 255]],
  red: [[0, 18, 0, 8], [0.16, 92, 4, 14], [0.36, 206, 18, 22], [0.58, 255, 84, 40], [0.80, 255, 206, 120], [1, 255, 252, 236]],
  rock: [[0, 14, 8, 18], [0.18, 52, 38, 50], [0.42, 126, 100, 98], [0.60, 236, 176, 104], [0.80, 255, 236, 180], [1, 255, 255, 250]],
  gold: [[0, 20, 7, 14], [0.16, 74, 26, 16], [0.38, 196, 94, 24], [0.62, 255, 190, 84], [0.84, 255, 244, 206], [1, 255, 255, 250]]
};
const SP_C = {};
// 取一张上好色的：im 整张，worn 被风化成一缕缕的（散掉时用），pts 轮廓上的点（往外窜电）
function spImg(name, pal) {
  const id = name + pal; if (SP_C[id]) return SP_C[id]; const src = IMG.fx_spirit; if (!src) return null;
  const [sx, sy, w, h] = SPR[name], mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, tmp = mk(), a = mk(), b = mk(), x = tmp.getContext('2d', { willReadFrequently: true }), y = b.getContext('2d');
  x.drawImage(src, sx, sy, w, h, 0, 0, w, h); const D = x.getImageData(0, 0, w, h), d = D.data, R = SP_RAMP[pal], LT = new Uint8Array(256 * 4), pts = [];
  for (let i = 0; i < 256; i++) { const l = i / 255; let k = 1; while (k < R.length - 1 && R[k][0] < l) k++; const p = R[k - 1], q = R[k], t = clamp((l - p[0]) / (q[0] - p[0]), 0, 1); for (let j = 0; j < 3; j++) LT[i * 4 + j] = p[j + 1] + (q[j + 1] - p[j + 1]) * t; LT[i * 4 + 3] = Math.min(255, ((pal === 'red' ? 0.94 : pal === 'rock' ? 0.85 : pal === 'gold' ? 0.62 : 0.5) + l * 1.1) * 255); }
  for (let i = 0; i < d.length; i += 4) { const l = d[i] * 4, al = d[i + 3]; d[i] = LT[l]; d[i + 1] = LT[l + 1]; d[i + 2] = LT[l + 2]; d[i + 3] = al * LT[l + 3] / 255; }
  x.putImageData(D, 0, 0); a.getContext('2d').drawImage(tmp, 0, 0);
  for (let i = 0; i < 26; i++) { const an = i / 26 * TAU, r0 = Math.max(w, h) * 0.5; for (let r = r0; r > 6; r -= 4) { const px = w / 2 + Math.cos(an) * r | 0, py = h / 2 + Math.sin(an) * r | 0; if (px >= 0 && py >= 0 && px < w && py < h && d[(py * w + px) * 4 + 3] > 60) { pts.push([px / w - 0.5, py / h - 0.5, an]); break; } } }
  if (name !== 'scales') {   // 风化：用云团贴图当蒙版啃掉一块块
    y.drawImage(a, 0, 0); const cl = IMG.fx_strip; y.globalCompositeOperation = 'destination-out'; if (cl) for (let i = 0; i < 9; i++) { y.save(); y.translate(w * (0.1 + 0.8 * uHash(i * 3.1)), h * (i + 0.5) / 9); y.rotate((uHash(i * 7.7) - 0.5) * 0.7); y.drawImage(cl, 0, 72 * 3, 256, 72, -w * 0.8, -h * 0.09, w * 1.6, h * 0.15); y.restore(); } }
  return (SP_C[id] = { im: a, worn: b, pts, w, h });
}
// 开场时先把这个人要用的上好色
function spWarm(gold) { const L = gold ? [['palm', 'volt'], ['dragon', 'volt'], ['dragon2', 'volt'], ['scales', 'volt'], ['drum', 'gold'], ['drum', 'volt'], ['bull', 'volt'], ['bull', 'gold'], ['bear', 'gold'], ['bear2', 'gold'], ['mount', 'rock'], ['fist', 'rock'], ['fist', 'gold'], ['bell', 'gold'], ['eye', 'red']] : []; const go = () => { if (!IMG.fx_spirit) { setTimeout(go, 400); return; } const q = L.shift(); if (q) { spImg(q[0], q[1]); setTimeout(go, 90); } }; if (gold && !SP_C.palmvolt) setTimeout(go, 1700); }
// 画一个雷灵：(x, y) 中心，h 高，a 浓淡，worn 0→1 风化，face 朝向，rot 旋转（按朝右算）
function spDraw(c, name, pal, x, y, h, o = {}) {
  const S = spImg(name, pal); if (!S) return; const a = o.a === undefined ? 1 : o.a, wn = clamp(o.worn || 0, 0, 1), w = h * S.w / S.h, f = o.face || 1; if (a <= 0.01) return;
  c.save(); if (o.clip) { c.beginPath(); c.rect(x - 900, -900, 1800, 900 + o.clip); c.clip(); }
  if (o.halo !== 0) { c.globalAlpha = 0.5 * a * Math.min(1, o.halo || 1); drawGlow(c, smokeSprite('14,5,22'), x, y, h * 0.72); if (!lite()) fxGlow(c, x, y, h * 0.6, pal !== 'volt' ? '255,130,40' : '92,70,255', 0.34 * a * (o.halo || 1)); }
  c.translate(x, y); c.scale(f * (o.sx || 1), o.sy || 1); c.rotate(o.rot || 0);
  const one = (im, al) => { if (al > 0.01) { c.globalAlpha = al; c.drawImage(im, -w / 2, -h / 2, w, h); } };
  one(S.im, a * (1 - wn)); one(S.worn, a * Math.min(1, wn * 1.6) * (1 - wn * 0.35));
  c.globalCompositeOperation = 'lighter'; if (!lite() || (o.hot || 1) > 1.25) { const fl = (pal !== 'volt' ? 0.08 : 0.26) + 0.22 * uHash((FX.T >> 1) + (o.seed || 0)); one(wn > 0.5 ? S.worn : S.im, a * fl * (o.hot || 1)); }
  if (!lite() && o.zap !== 0) for (let i = 0; i < 3; i++) { const s = (FX.T >> 1) * 3.7 + i * 11 + (o.seed || 0), p = S.pts[uHash(s) * S.pts.length | 0]; if (!p) continue; const r = h * (0.08 + 0.16 * uHash(s + 1)), an = p[2] + (uHash(s + 2) - 0.5) * 1.6; fxBolt(c, p[0] * w, p[1] * h, p[0] * w + Math.cos(an) * r, p[1] * h + Math.sin(an) * r, s, { w: 1.7, a: a * (1 - wn * 0.6), gold: pal !== 'volt', br: 1 }); }
  c.restore();
}
// 会自己来去的雷灵：pos(t) 给 [x, y, 高, 旋转]；in 几帧凝出来，out 几帧散掉；echo 拖几个残影
function fxSpirit(name, pal, pos, life, o = {}) {
  const tin = o.in === undefined ? 3 : o.in, tout = o.out || 12;
  return fxAdd({ z: o.z === undefined ? 0 : o.z, life, delay: o.delay, face: o.face || 1, step: o.step, draw(c, t, q) {
    const g = tin ? uOut(t / tin) : 1, k = clamp((t - (life - tout)) / tout, 0, 1), nm = typeof name === 'function' ? name(t) : name, at = u => pos(Math.max(0, u)), P = at(t); if (!P) return;
    if (o.echo && !lite()) for (let i = o.echo; i > 0; i--) { const E = at(t - i * 1.6); spDraw(c, nm, pal, E[0], E[1], E[2], { face: q.face, rot: E[3], a: (o.a || 1) * g * (1 - k) * 0.26 / i, worn: 0.5, halo: 0, zap: 0, clip: o.clip }); }
    spDraw(c, nm, pal, P[0], P[1], P[2] * (0.72 + 0.28 * g) * (1 + 0.10 * k), { face: q.face, rot: P[3], a: (o.a || 1) * g * (1 - k * k), worn: k * 1.15, seed: q.seed, clip: o.clip, sy: P[5], hot: (o.hot || 1) + 1.4 * (1 - g) + (P[4] || 0), halo: o.halo, zap: o.zap });
  } });
}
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
function orbDraw(c, x, y, r, gold, s) { if (r <= 1) return; fxGlow(c, x, y, r * 4.2, gold ? '255,150,50' : '96,70,255', 0.75); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.9; c.fillStyle = gold ? '#5a2408' : '#1c0f5e'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); fxGlow(c, x - r * 0.2, y - r * 0.25, r * 1.1, '255,255,255', 1); for (let j = 0; j < (lite() ? 1 : 2); j++) { const q = (FX.T >> 1) * 5 + s * 9 + j * 3, a = uHash(q) * TAU, l = r * (1.6 + 1.6 * uHash(q + 1)); fxBolt(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, q, { w: 1.3, gold, br: 0 }); } }
function spOrbShot(F, tx, ty) {   // 全部飞过去，一颗接一颗炸
  const M = fxMem(F), O = M.orbs, gold = F.bulkT > 0; const n = O && !O.dead ? O.n : 0; if (O) O.dead = true; M.orbs = null;
  for (let i = 0; i < n; i++) { const p = O ? orbPos(F, O, i) : [F.x, F.y - 140], d = i * 1.5, x1 = tx + fxRnd(-46, 46), y1 = ty + fxRnd(-30, 26); fxAdd({ z: 1, life: 6, delay: d, draw(c, t) { const u = uIn(t / 6 * 0.95 + 0.05), X = lerp(p[0], x1, u), Y = lerp(p[1], y1, u) - Math.sin(u * Math.PI) * 60; orbDraw(c, X, Y, 13, gold, i); } }); fxAdd({ z: 1, life: 1, delay: d + 6, draw() { }, step(o) { o.dead = true; spFlash(x1, y1, 120, gold, 9); for (let j = 0; j < 4; j++) { const a = fxRnd(0, TAU), l = fxRnd(50, 130); fxZapLine([x1, y1], [x1 + Math.cos(a) * l, y1 + Math.sin(a) * l], 2.6, 9, { gold: gold || j === 0, z: 0, br: 2 }); } } }); }
}

// ---------- 平A ----------
FXM.gold_n1 = {   // 重掌：从头顶劈到身前，掌心压着一道电往下砸
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.2); spOrbs(F, 1); }], [2, F => fxArc(F, voltK(F), { cx: 6, cy: -122, rx: 86, ry: 112, tilt: 0.1, a0: -2.35, sw: 2.75, w: 17, len: 4, life: 12 })],
    [5, F => { const q = LP(F, 86, 108); for (let i = 0; i < 3; i++) fxZapLine(q, [q[0] + F.face * fxRnd(-10, 60), q[1] + fxRnd(50, 104)], 2, 9, { br: 2, gold: i === 2, delay: i }); fxSparks(q[0], q[1], 10, Math.PI / 2 - F.face * 0.5, 0.7, { blue: true, sp: 0.7, life: 16 }); }]] };
FXM.gold_n2 = {   // 双拳抡下来：两道电并着走，砸到底往地上炸开
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.2); fxZap(M, 'hdB', 1.2); spOrbs(F, 2); }], [4, F => { const k = voltK(F); fxArc(F, k, { cx: 8, cy: -112, rx: 104, ry: 126, tilt: 0.25, a0: -2.7, sw: 3.35, w: 21, len: 5, life: 14 }); fxArc(F, k, { cx: 8, cy: -112, rx: 78, ry: 98, tilt: 0.25, a0: -2.6, sw: 3.2, w: 8, len: 5, life: 12, delay: 1 }); }],
    [8, F => { const x = F.x + F.face * 96; goldLow(F, x); fxFloorLight(x, 130, RGB.volt, 0.7, 12); fxZapLine([x - F.face * 8, F.y - 70], [x + F.face * 16, GROUND], 3, 9, { br: 3, node: true }); }]] };
FXM.gold_n3 = {   // 回旋鞭腿：电绕着身体转整整一圈，近的在前、远的在后
  cues: [[2, (F, M) => { fxZap(M, 'ftF', 1); spOrbs(F, 3); }], [4, F => { const k = voltK(F), s = { cx: 6, cy: -128, rx: 138, ry: 34, tilt: -0.2, a0: Math.PI * 1.05, sw: -7.2, w: 19, len: 9, life: 14, split: true }; fxArc(F, k, s); fxArc(F, k, Object.assign({}, s, { rx: 112, ry: 25, w: 8, delay: 1.5 })); }],
    [8, F => { const q = fxPt(F, 'ftF'); fxRingPop(q[0], q[1], AG(F, 0.1), 8, 54, 9, '190,226,255', 5); fxSparks(q[0], q[1], 14, AG(F, 0.2), 0.6, { blue: true, sp: 0.9, life: 18 }); }]], run(F, M, f) { if (f < 15) fxZap(M, 'ftF', 0.9); } };
FXM.gold_n4 = {   // 下劈腿：脚后跟带着一道雷从天上直直砸下来
  cues: [[2, (F, M) => { fxZap(M, 'ftF', 1.2); spOrbs(F, 4); fxTrail(F, 'ftF', voltK(F), 19, 13, { life: 13 }); fxPuff(F.x, GROUND - 2, 4, { dir: A0(F) + Math.PI, spread: 0.6, sp: 1 }); }],
    [8, F => { const x = F.x + F.face * 84; spPillar(x, -60, F.y - 90, 13, 11); fxSkyBolt(x, F.y - 96, 3.6, 9, { ox: F.face * 26, gold: F.bulkT > 0 }); }], [10, F => { const x = F.x + F.face * 80; fxGroundZap(x, 170, 6, 0, F.bulkT > 0, 12); fxFloorLight(x, 190, RGB.volt, 0.8, 14); fxGroundRing(x, 140, 12, '170,214,255'); fxPuff(x, GROUND - 2, 5, { dir: A0(F), spread: 0.4, sp: 1.6 }); }]], run(F, M, f) { if (f < 13) fxZap(M, 'ftF', 1); } };
FXM.gold_n5 = {   // 锁抱：上下两圈电从两边合过来，越收越紧，把人捆住；五颗雷珠齐了，一起亮
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.4); fxZap(M, 'hdB', 1.4); spOrbs(F, 5); fxShade(F.x, F.y - 130, 190, 0.45, 18); }], [3, F => { const k = voltK(F); fxArc(F, k, { cx: 48, cy: -170, rx: 92, ry: 24, tilt: 0.1, a0: Math.PI * 1.2, sw: 3.6, w: 13, len: 5, life: 12, split: true }); fxArc(F, k, { cx: 48, cy: -104, rx: 92, ry: 24, tilt: -0.1, a0: Math.PI * 0.9, sw: -3.6, w: 13, len: 5, life: 12, split: true }); }]],
  run(F, M) { if (F.hitConfirm && !M.m.tie) { M.m.tie = 1; const o = F.opp, gold = F.bulkT > 0; for (const z of [0, 1]) for (let j = 0; j < 3; j++) fxAdd({ z, life: 18, draw(c, t, q) { const k = t / 18, r = 78 - 44 * uOut(t / 7), y = o.y - 84 - j * 46, s = q.seed + (t >> 1) * 5 + j * 9; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = (z ? 0 : Math.PI) + i / 12 * Math.PI, n = (uHash(s + i) - 0.5) * 16, X = o.x + Math.cos(a) * (r + n), Y = y + Math.sin(a) * 13 + n * 0.6 + (uHash(s + i * 2) - 0.5) * 8; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; for (const [w, a, col] of [[9, 0.18, gold || j === 1 ? RGB.gold : RGB.volt], [2, 1, '236,247,255']]) { c.strokeStyle = `rgba(${col},${a * (1 - k * k)})`; c.lineWidth = w * (1 - k * 0.5); c.stroke(); } } }); fxBodyZap(o, 6, 22, gold); } } };
FXM.gold_n6 = {   // 过肩摔：被抡的人身上拖着电画出一个大弧，砸地那一下雷珠全部灌进去，地板掀起来
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.4); fxZap(M, 'hdB', 1.4); }]],
  run(F, M, f) {
    const m = M.m, gold = F.bulkT > 0, k = voltK(F); if (M.orbs) M.orbs.idle = 0;
    if (F.hugF >= 0 && !m.grab) { m.grab = 1; const o = F.opp; fxBodyZap(o, 7, 20, gold); for (const [n, w] of [['hip', 22], ['neck', 12]]) fxTrail(F, G => fxPt(G.opp, n), k, w, F.hugF + 14, { life: 14, z: 0 }); }
    if (F.hugF >= 0 && f < F.hugF + 14) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 0.9); }
    if (F.hugF >= 0 && f >= F.hugF + 10 && !m.shot) { m.shot = 1; spOrbShot(F, F.x - F.face * 90, GROUND - 24); }
    if (F.hugF >= 0 && f >= F.hugF + 15 && !m.slam) { m.slam = 1; const x = F.x - F.face * 90; fxSlam(x, 1.1, gold); spPillar(x, -60, GROUND, 30, 18, { delay: 2 }); spFloat(x, 170, 12, gold ? RGB.gold : '130,150,255', 40); }
    if (F.hugF < 0 && f >= 9 && !m.stomp && F.hitSer !== F.actSerial) { m.stomp = 1; const x = F.x + F.face * 60; spOrbShot(F, x + F.face * 60, GROUND - 40); fxGroundZap(x, 200, 5, F.face, gold); fxGroundRing(x, 150, 14, '170,214,255'); fxFloorLight(x, 190, RGB.volt, 0.8, 16); fxCrack(x, 60, RGB.volt, { n: 7 }); fxPuff(x, GROUND - 2, 6, { dir: A0(F), spread: 0.4, sp: 1.6 }); }
  }
};

// ---------- 雷电连掌：每一掌在空中烙下一只雷掌印，最后一掌把它们连环引爆，后面压上来一只天雷大掌 ----------
FXM.gold_s1 = {
  cues: [[1, (F, M) => { fxGather(() => fxPt(F, 'hdF'), 110, 18, 7, '176,160,255'); fxZap(M, 'hdF', 1.3); fxBodyZap(F, 4, 8); fxShade(F.x, F.y - 120, 210, 0.45, 16); }], [6, F => { fxRushVolt(F, 24); fxGroundZap(F.x, 120, 3, -F.face); fxPuff(F.x, GROUND - 2, 7, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }]],
  run(F, M, f) {
    const m = M.m; if (f < 40) fxZap(M, 'hdF', 0.8); if (F.palmS < 0) return; const k = f - F.palmS, dir = F.face; m.S = m.S || [];
    const i = Math.floor((k - 1) / 5); if (k >= 1 && k < 26 && i !== m.i) {
      m.i = i; const y = [196, 104, 236, 150, 286][i % 5], x = [118, 150, 176, 212, 226][i % 5], q = LP(F, 58, 146), P = LP(F, x, y), r0 = [-0.3, 0.35, -0.12, 0.2, 0][i % 5];
      fxZap(M, i % 2 ? 'hdB' : 'hdF', 1.2); fxLance(q[0] - dir * 20, q[1], AG(F, [0.2, -0.2, 0.35, 0, 0.3][i % 5]), 100, 11, voltK(F), { grow: 2, life: 8 });
      const s = { x: P[0], y: P[1], a: fxSpirit('palm', 'volt', t => s.go === undefined ? [s.x, s.y + Math.sin(FX.T * 0.12 + i) * 3, 132 + 10 * uHash(FX.T >> 1), r0] : [s.x, s.y, 132 + (FX.T - s.go) * 9, r0], 60, { face: dir, in: 3, out: 7 }) }; m.S.push(s);
      spFlash(P[0], P[1], 90, false, 8); const pv = m.S[i - 1]; if (pv) fxZapLine([pv.x, pv.y], [s.x, s.y], 2.6, 24 - k + 6, { z: 0, br: 2, gold: i % 2 });
    }
    if (k >= 20 && !m.c) { m.c = 1; fxGather(() => fxPt(F, 'hdF'), 140, 22, 6, '210,200,255'); fxShade(F.x + dir * 120, F.y - 150, 400, 0.75, 22); }
    if (k >= 24 && !m.big) { m.big = 1; const x0 = F.x - dir * 90, y = F.y - 176; fxSpirit('palm', 'volt', t => [x0 + dir * 330 * uOut(t / 7) + dir * t * 1.5, y, 400, 0.10 - 0.16 * uOut(t / 7), t < 8 ? 0.6 : 0], 34, { face: dir, in: 2, out: 18, echo: 2 }); }
    if (k >= 26 && !m.fin) {
      m.fin = 1; const q = LP(F, 78, 138); m.S.forEach((s, j) => { fxAdd({ z: 0, life: 1, delay: 1 + j * 2, draw() { }, step(o) { o.dead = true; s.go = FX.T; s.a.life = Math.min(s.a.life, s.a.t + 7); spFlash(s.x, s.y, 170, false, 11); for (let n = 0; n < 5; n++) { const a = n / 5 * TAU + fxRnd(-0.4, 0.4), l = fxRnd(70, 160); fxZapLine([s.x, s.y], [s.x + Math.cos(a) * l, s.y + Math.sin(a) * l], 3, 10, { z: 0, br: 2, gold: n === 0 }); } } }); });
      fxRingPop(q[0] + dir * 70, q[1] - 20, A0(F), 20, 190, 13, '190,190,255', 11, 0, 0.34); fxGroundZap(q[0], 280, 8, 0, false, 18); fxFloorLight(q[0] + dir * 60, 360, '110,96,255', 0.95, 24); fxCrack(q[0] + dir * 60, 110, RGB.volt, { n: 9 }); fxFoot(F, -1, 8); fxSparks(q[0], q[1], 34, A0(F), 0.5, { blue: true, sp: 1.5 });
    }
  }
};

// ---------- 皮带锁链鞭：皮带化成一条雷龙窜出去，咬住，盘着人往回拖 ----------
// 沿一串点铺龙身（鳞片贴图），P：[x, y, 半宽, 路程]
function spBody(c, P, pal, a = 1) {
  const S = spImg('scales', pal), n = P.length; if (!S || n < 2 || a <= 0.01) return; const B = c.getTransform(); c.globalAlpha = a;
  for (let i = 0; i < n - 1; i++) { const p = P[i], q = P[i + 1], r = P[Math.min(n - 1, i + 2)], o = P[Math.max(0, i - 1)], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy); if (d < 0.6) continue; const e = Math.hypot(r[0] - o[0], r[1] - o[1]) || 1, fl = p[4] || 1, nx = -(r[1] - o[1]) / e * fl, ny = (r[0] - o[0]) / e * fl, hh = (p[2] + q[2]) / 2 * 1.4, g = (d + 1.2) / d, k = 96 / (2 * hh); let sx = ((p[3] * k) % 200 + 200) % 200; const sw = Math.min(54, (d + 1) * k);
    const A = dx * g, Bb = dy * g, C = nx * 2 * hh, D = ny * 2 * hh, ox = p[0] - nx * hh * 1.12, oy = p[1] - ny * hh * 1.12; c.setTransform(B.a * A + B.c * Bb, B.b * A + B.d * Bb, B.a * C + B.c * D, B.b * C + B.d * D, B.a * ox + B.c * oy + B.e, B.b * ox + B.d * oy + B.f); c.drawImage(S.im, sx, 0, sw, 96, 0, 0, 1, 1); }
  c.setTransform(B);
}
function spDragon(F, pal, big, until) {
  const ser = F.actSerial, sc = big ? 1.25 : 1, st = { L: 0, bite: 0, coil: 0 };
  const alive = () => F.actSerial === ser && F.state === 'action';
  const path = () => {   // 从手里出去，弓着身子游到头那儿
    const h = fxPt(F, 'hdF'); let n = F.beltLen > 14 ? F.beltLen : st.L; if (st.bite > 0) n = clamp((F.opp.x - h[0]) * F.face - 34, 20, n); st.L = Math.max(n, st.L - 12); const N = 22, P = [], T = FX.T * 0.5; for (let i = 0; i <= N; i++) { const u = i / N, am = Math.sin(Math.PI * u) * (22 + 14 * Math.sin(T * 0.6)) * sc; P.push([h[0] + F.face * u * (st.L + 24), h[1] - 6 + Math.sin(u * 8.5 - T) * am - u * 16, (9 + 12 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.75))) * sc, u * st.L * 1.1, F.face]); } return P; };
  for (const z of [0, 1]) fxAdd({ z, life: until + 14, step(o, dt) { if (!alive()) o.end = (o.end || 0) + dt; if (F.hitConfirm && z) st.bite += dt; if (o.end > 9) o.dead = true; }, draw(c, t, o) {
    const k = clamp(Math.max(o.end || 0, t - until) / 10, 0, 1), a = 1 - k; if (F.beltLen < 14 && st.L < 20) return; const P = path(), e = P[22], w = P[20], hit = st.bite > 0 && F.beltLen > 14, hd = (big ? 176 : 140), rt = Math.atan2(e[1] - w[1], (e[0] - w[0]) * F.face) * 0.6;
    if (!z) { c.globalAlpha = 0.5 * a; drawGlow(c, smokeSprite('14,5,22'), (P[0][0] + e[0]) / 2, e[1], Math.max(90, st.L * 0.62));
    fxGlow(c, (P[0][0] + e[0]) / 2, e[1], Math.max(80, st.L * 0.6), pal === 'gold' ? '255,150,60' : '92,70,255', 0.5 * a, 0.5); spBody(c, P, pal, a); c.globalCompositeOperation = 'lighter'; spBody(c, P, pal, a * 0.4 * uHash(FX.T >> 1)); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 2; i++) { const s = (FX.T >> 1) * 7 + i * 13, p = P[4 + (uHash(s) * 14 | 0)]; fxBolt(c, p[0], p[1], p[0] + (uHash(s + 1) - 0.5) * 120, p[1] + (uHash(s + 2) - 0.5) * 120, s, { w: 1.8, a, gold: pal === 'gold' || i, br: 1 }); } return; }
    if (hit) return;
    spDraw(c, 'dragon', pal, e[0] + F.face * hd * 0.32, e[1] - 4, hd, { face: F.face, rot: rt - 0.1, a, worn: k, seed: 3 });
    for (let i = 0; i < 2; i++) { const x0 = e[0] + F.face * hd * 0.66, y0 = e[1] - hd * 0.08; c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(x0, y0); for (let j = 1; j <= 8; j++) c.lineTo(x0 - F.face * j * 12, y0 + (i ? 1 : -1) * (6 + j * 3) + Math.sin(FX.T * 0.5 + j * 0.8 + i * 2) * j * 1.6); c.strokeStyle = `rgba(200,220,255,${0.85 * a})`; c.lineWidth = 2; c.stroke(); }   // 龙须
  } });
  // 咬住以后盘在对手身上：前半圈画前面，后半圈画后面
  for (const z of [0, 1]) fxAdd({ z, life: until + 12, step(o, dt) { if (!alive()) o.end = (o.end || 0) + dt; if (o.end > 9) o.dead = true; }, draw(c, t, o) { if (st.bite < 2 || big) return; const p = F.opp, g = uOut((st.bite - 2) / 8), a = 1 - clamp((o.end || 0) / 9, 0, 1), tw = 2.1 * g; if (!z) { const u = uOut((st.bite - 3) / 7), bt = st.bite > 11 ? 1 : 0, hx = p.x + F.face * (74 - 14 * bt), hy = p.y - 120 - 128 * u + 16 * bt, N = []; if (st.bite > 3) { for (let i = 0; i <= 8; i++) { const v = i / 8; N.push([p.x + F.face * (40 + 46 * Math.sin(v * Math.PI * 0.8)), p.y - 140 + (hy + 14 - (p.y - 140)) * v, 14 - 2 * v, v * 90, -1]); } spBody(c, N, pal, a); spDraw(c, bt ? 'dragon2' : 'dragon', pal, hx - F.face * 44, hy, 196 * (0.6 + 0.4 * u), { face: -F.face, rot: 0.34 - 0.5 * (1 - u) + 0.12 * bt, a, worn: 1 - a, seed: 3, hot: 1 + 1.6 * Math.max(0, 1 - Math.abs(st.bite - 12) / 4) }); } } for (let seg = 0; seg < 3; seg++) { const P = []; for (let i = 0; i <= 12; i++) { const an = (z ? 0 : Math.PI) + i / 12 * Math.PI, turn = seg + (z ? 0 : 0.5) + i / 24; if (turn > tw) break; const r = 62 - 12 * g; P.push([p.x + Math.cos(an) * r * F.face, p.y - 58 - turn * 42 + Math.sin(an) * 15, 11, turn * 230 - FX.T * 5, F.face]); } spBody(c, P, pal, a * (z ? 0.95 : 1)); } if (z) fxGlow(c, p.x, p.y - 110, 110, '92,70,255', 0.4 * g * a); } });
}
FXM.gold_s2 = {
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.3); fxShade(F.x + F.face * 60, F.y - 110, 260, 0.5, 22); fxGather(() => fxPt(F, 'hdF'), 110, 18, 8, '176,160,255'); fxArc(F, 'volt', { cx: 0, cy: -104, rx: 88, ry: 26, tilt: -0.15, a0: 0.4, sw: 7.5, w: 14, len: 8, life: 12, split: true }); }],
    [10, F => { spDragon(F, 'volt', false, 24); fxRingPop(F.x + F.face * 60, F.y - 112, A0(F), 10, 76, 10, '190,180,255', 6, 0); fxFoot(F, -1, 6); }], [15, F => fxCrackTip(F, 1.1)], [16, F => { if (F.hitConfirm) { fxBodyZap(F.opp, 8, 26); fxFloorLight(F.opp.x, 220, '110,96,255', 0.8, 26); } }]],
  run(F, M, f) { if (f < 30) fxZap(M, 'hdF', 0.8); }
};

// ---------- 皮带看破：背后升起一圈雷神鼓，一面面点亮；被打的瞬间全部擂响，对手背后一面巨鼓轰下来 ----------
function spDrums(F, life) {
  const M = fxMem(F); if (M.dr) M.dr.dead = true; const o = M.dr = fxAdd({ z: 0, life, beat: -1, step(q, dt) { if (q.beat >= 0) q.beat += dt; else if (F.actName !== 'gold_d2' || F.state !== 'action') q.end = (q.end || 0) + dt; if (q.end > 8) q.dead = true; }, draw(c, t, q) {
    const n = 8, on = q.beat >= 0, b = on ? q.beat : 0, a = (1 - clamp((q.end || 0) / 8, 0, 1)) * Math.min(1, (life - t) / 6) * (on ? 1 - clamp((b - 12) / 10, 0, 1) : 1), R = 128 + (on ? 46 * uOut(b / 5) : 0), cx = F.x - F.face * 14, cy = F.y - 142, S = [];
    fxGlow(c, cx, cy, 210, on ? '255,170,70' : '92,70,255', 0.45 * a); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${on ? RGB.gold : '130,120,255'},${0.5 * a})`; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.94, Math.PI * 2.06); c.stroke();
    for (let i = 0; i < n; i++) { const g = uOut((t - i * 1.2) / 4); if (g <= 0) continue; const an = Math.PI * (0.94 + 1.12 * i / (n - 1)), hit = on ? Math.max(0, 1 - Math.abs(b - 1 - i * 0.5) / 4) : Math.max(0, 1 - ((t * 0.5 - i + 80) % 8) / 2.2); const x = cx + Math.cos(an) * R, y = cy + Math.sin(an) * R; S.push([x, y]); spDraw(c, 'drum', on || hit > 0.5 ? 'gold' : 'volt', x, y, 62 * g * (1 + 0.24 * hit), { a: a * g, halo: 0.5 + hit * 1.6, hot: 1 + hit * 2, zap: 0, seed: i }); }
    if (!lite()) for (let i = 0; i + 1 < S.length; i += 2) fxBolt(c, S[i][0], S[i][1], S[i + 1][0], S[i + 1][1], (FX.T >> 1) * 3 + i, { w: 1.5, a: 0.7 * a, gold: on, br: 1 });
  } }); return o;
}
FXM.gold_d2 = {
  cues: [[1, F => { spDrums(F, 44); fxFloorLight(F.x, 160, '110,96,255', 0.7, 34); fxShade(F.x, F.y - 140, 230, 0.5, 32); const ser = F.actSerial; fxAdd({ z: 1, life: 32, step(o) { if (F.actSerial !== ser) o.dead = true; }, draw(c, t, o) { const k = Math.min(1, t / 5) * Math.min(1, (32 - t) / 5), a = fxPt(F, 'hdB'), b = fxPt(F, 'hdF'), s = o.seed + (FX.T >> 1) * 5; for (let i = 0; i < 3; i++) fxBolt(c, a[0] - F.face * 12, a[1], b[0] + F.face * 16, b[1], s + i * 9, { w: 2 - i * 0.4, a: 0.95 * k, gold: i === 1, br: 2, amp: 0.4 }); fxGlow(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 56, RGB.gold, 0.45 * k); } }); }]]
};
FXM.gold_d2c = {
  cues: [[0, (F, M) => {
    const y = F.y - 130, o = F.opp, dir = F.face; fxShade(F.x + dir * 60, y, 460, 0.8, 26); let D = M.dr; if (!D || D.dead) D = spDrums(F, 60); D.beat = 0; D.t = Math.max(D.t, 12); D.life = D.t + 26;
    spFlash(F.x + dir * 40, y, 170, true, 11); fxZap(M, 'hdF', 1.5); fxSpirit('drum', 'gold', t => [o.x + dir * 26, o.y - 150, 350 * (1 + 0.16 * Math.max(0, 1 - Math.abs(t - 9) / 4)), t * 0.02, Math.max(0, 1 - Math.abs(t - 9) / 5) * 2], 34, { in: 5, out: 16, zap: 1 });
    for (let i = 0; i < 4; i++) fxRingPop(o.x + dir * 20, o.y - 150, 0, 60, 250 + i * 60, 14 + i * 2, i % 2 ? '255,214,140' : '190,180,255', 9 - i, 0, 1, 0.75);
    for (let i = 0; i < 8; i++) { const an = Math.PI * (0.94 + 1.12 * i / 7); fxZapLine(() => [F.x - dir * 14 + Math.cos(an) * 170, F.y - 142 + Math.sin(an) * 170], () => [o.x, o.y - 128], 3, 12, { delay: 2 + i * 0.7, gold: i % 2, br: 2, z: i % 2 }); }
  }], [2, F => { spDragon(F, 'gold', true, 16); fxTrail(F, 'hdF', voltK(F), 16, 6, { life: 12 }); }], [4, F => { fxCrackTip(F, 1.5); fxGroundZap(F.opp.x, 260, 8, 0, true, 18); fxFloorLight(F.opp.x, 330, RGB.gold, 0.9, 22); }]],
  run(F, M, f) { if (f < 20) fxZap(M, 'hdF', 0.9); }
};

// ---------- 奶牛铃铛 / 铃铛瞬雷：人化成一头雷牛，沿路冲回铃铛 ----------
FXM.gold_d3 = { cues: [[2, (F, M) => { fxZap(M, 'hdF', 1); fxTrail(F, 'hdF', voltK(F), 11, 11, { life: 11 }); }], [10, F => { const x = clamp(F.x - F.face * 55, ARENA_L + 10, ARENA_R - 10); fxGroundZap(x, 130, 6, 0); fxGroundRing(x, 120, 14, '255,226,160'); fxSkyBolt(x, GROUND - 70, 3, 10, { gold: true }); fxFloorLight(x, 170, RGB.gold, 0.7, 18); fxPuff(x, GROUND - 2, 5, { sp: 1.2 }); for (let i = 0; i < 3; i++) fxRingPop(x, GROUND - 56, 0, 14, 70 + i * 34, 12 + i * 5, '255,226,160', 4 - i, 0, 1, 0.6); }]] };
FXM.gold_d3w = {
  cues: [[0, (F, M) => { const b = F.bell(); M.m.x = F.x; fxBodyZap(F, 8, 8); fxShade(F.x, F.y - 110, 240, 0.6, 14); const d = b ? sgn(b.x - F.x) || F.face : F.face, x = F.x; fxSpirit('bull', 'volt', t => [x - d * 20, GROUND - 118, 250, 0], 9, { face: d, in: 5, out: 3 }); if (b) { fxZapLine([b.x, GROUND], [b.x + fxRnd(-20, 20), GROUND - 210], 2.4, 8, { br: 4, gold: true }); fxFloorLight(b.x, 150, RGB.gold, 0.7, 14); } }],
    [7, (F, M) => { const x0 = M.m.x === undefined ? F.x : M.m.x, x1 = F.x, L = Math.abs(x1 - x0), d = sgn(x1 - x0) || F.face, n = Math.max(2, Math.round(L / 110)), T = clamp(L / 60, 5, 11), ox = F.opp.x, mid = (ox - x0) * (x1 - ox) > 0;
      fxSpirit('bull', 'volt', t => { const u = Math.min(1, t / T), X = mid ? (t < 4 ? lerp(x0, ox - d * 40, t / 4) : lerp(ox - d * 40, x1 + d * 60, Math.min(1, (t - 4) / 7))) : lerp(x0, x1 + d * 60, u); return [X + d * Math.max(0, t - T) * 3, GROUND - 122 - Math.abs(Math.sin(t * 0.8)) * 14, 270, -0.05 + 0.08 * Math.sin(t * 0.8), 0.4]; }, T + 16, { face: d, in: 1, out: 14, echo: 4 });
      for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), dl = i / n * T; fxAdd({ z: 0, life: 1, delay: dl, draw() { }, step(o) { o.dead = true; fxSlabs(x, 60, 4, [150, 150, 255], { life: 40 }); fxRocks(x, GROUND, 6, { sp: 0.42, lit: [170, 170, 255] }); fxPuff(x, GROUND - 2, 4, { dir: -Math.PI / 2, spread: 1, sp: 1.6, rgb: '96,88,150' }); fxGroundZap(x, 110, 2, 0); } }); if (i) fxSkyBolt(x, GROUND, i === n ? 5.5 : 2.4, 12, { delay: dl, gold: i % 2 }); }
      fxFloorLight((x0 + x1) / 2, L * 0.6 + 120, '110,96,255', 0.9, 26); fxGroundRing(x1, 250, 17, '190,190,255', 0.9); spFlash(x1, F.y - 110, 200, false, 12); fxBodyZap(F, 5, 16); }]]
};

// ---------- 雷霆落：天先暗下来裂开一个口子，人变成一根雷柱贯到地上，地板浮起来再落下去 ----------
FXM.gold_a2 = {
  cues: [[0, (F, M) => { spStorm(() => F.x, 50); fxShade(F.x, 250, 620, 0.7, 34); fxSkyBolt(F.x, F.y - 190, 4.4, 9, { top: [F.x + fxRnd(-60, 60), 150] }); fxZap(M, 'hdF', 1.5); fxZap(M, 'hdB', 1.5); fxGather(() => [F.x, F.y - 200], 170, 26, 8, '190,180,255'); }], [3, F => { fxSkyBolt(F.x, F.y - 180, 3.4, 8, { gold: true, top: [F.x + 80, 150] }); fxBodyZap(F, 6, 10); }],
    [7, F => { const ser = F.actSerial; spPillar(() => F.x, 120, () => Math.min(GROUND, F.y - 20), 26, 22); fxTrail(F, G => [G.x - 26, G.y - 80], 'volt', 9, 60, { life: 13, z: 0 }); fxTrail(F, G => [G.x + 26, G.y - 80], 'gold', 9, 60, { life: 13, z: 0 }); fxRingPop(F.x, F.y - 100, Math.PI / 2, 16, 130, 11, '190,180,255', 7, 0); }]],
  run(F, M, f) { if (F.landF < 0) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 1.1); } if (F.landF >= 0 && !M.m.land) { M.m.land = 1; const x = F.x; fxSlam(x, 1.15, false); spPillar(x, 110, GROUND + 4, 62, 26); spFloat(x, 260, 20, '140,140,255', 52); spFloat(x, 230, 7, '190,190,255', 50, { z: 1 }); for (const d of [-1, 1]) { fxSkyBolt(x + d * 150, GROUND, 3, 12, { delay: 3, ox: -d * 60, gold: d > 0 }); fxSkyBolt(x + d * 260, GROUND, 2, 10, { delay: 7, ox: -d * 120 }); } fxAdd({ z: 0, life: 20, draw(c, t) { const k = t / 20, r = 60 + 230 * uOut(k); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, GROUND, r * 0.55, x, GROUND, r); g.addColorStop(0, 'rgba(90,70,255,0)'); g.addColorStop(0.85, `rgba(120,110,255,${0.34 * (1 - k)})`); g.addColorStop(0.97, `rgba(230,238,255,${0.8 * (1 - k)})`); g.addColorStop(1, 'rgba(120,110,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, GROUND, r, Math.PI, TAU); c.fill(); } }); } }
};

// ---------- 对空激光：头顶的天慢慢睁开一只红色的天眼，和他一起瞪上去 ----------
FXM.gold_d1 = {
  cues: [[2, F => { const ser = F.actSerial, d = F.face, x = F.x - d * 30, y = F.y - 330; fxShade(x, y + 60, 420, 0.7, 34);
      fxSpirit('eye', 'red', t => { const op = t < 5 ? 0.06 + 0.10 * t / 5 : t < 11 ? 0.16 + 0.84 * uOut((t - 5) / 6) : t > 32 ? Math.max(0.04, 1 - (t - 32) / 7) : 1 + 0.02 * Math.sin(t * 2.1); return [x + d * (t > 11 ? 3 * Math.sin(t * 3.3) : 0), y, 250, d * -0.10, t > 10 && t < 17 ? 1 - (t - 10) / 8 : 0, op]; }, 42, { face: d, in: 3, out: 5, zap: 0, step(o) { if (F.actSerial !== ser && !o.off && o.t < 32) { o.off = 1; o.t = 32; } } });
      fxAdd({ z: 0, life: 40, draw(c, t) { const k = uOut(clamp((t - 6) / 6, 0, 1)) * Math.min(1, (40 - t) / 10); if (k <= 0) return; c.globalCompositeOperation = 'lighter'; fxGlow(c, x, y, 260, '255,50,30', 0.45 * k); fxGlow(c, x, y, 70, '255,190,120', 0.7 * k * (0.7 + 0.3 * Math.sin(t * 1.9))); } }); }],
    [4, F => { const e = () => { const q = eyesWorld(F); return [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; }; fxGather(e, 150, 30, 10, '255,96,84'); fxAdd({ z: 1, life: 10, draw(c, t) { const k = t / 10; for (const q of eyesWorld(F)) { fxGlow(c, q[0], q[1], 14 + 30 * k, '255,40,30', k); fxGlow(c, q[0], q[1], 5 + 6 * k, '255,240,230', k); } } }); }],
    [13, F => { const d = F.face, x = F.x - d * 30, y = F.y - 330; spFlash(x, y, 150, true, 9); for (let i = 0; i < 2; i++) fxRingPop(x, y, 0, 40, 230 + i * 70, 14 + i * 4, '255,120,90', 8 - i * 3, 0, 1, 0.62); fxFoot(F, 1, 5); fxFoot(F, -1, 5); fxGroundRing(F.x, 170, 15, '255,130,110', 0.8); fxFloorLight(F.x, 240, '255,60,40', 0.9, 24); }]]
};
// ---------- 爆衣变身：电从地里往身上爬，背后金鼓一下一下擂，喊到最后一个字地裂、气浪推开 ----------
FXM.gold_s3 = {
  cues: [[1, F => { for (let i = 0; i < 16; i++) { const a = i * 2.4, x = F.x + Math.cos(a) * fxRnd(70, 170), n = ['knF', 'hdF', 'hdB', 'neck', 'hip', 'knB'][i % 6]; fxZapLine([x, GROUND + fxRnd(0, 10)], () => fxPt(F, n), 1.4 + i * 0.12, 8, { gold: i % 2, br: 2, delay: i * BULK_CHG / 17, z: i % 2 }); } fxFloorLight(F.x, 220, RGB.gold, 0.8, BULK_CHG + 16); fxShade(F.x, F.y - 120, 330, 0.6, BULK_CHG + 8);
      const x = F.x, y = F.y - 140; fxSpirit('drum', 'gold', t => { const b = Math.max(0, 1 - (t % 12) / 5); return [x, y, 250 + t * 1.6 + b * 26, t * 0.012, b * 1.2]; }, BULK_CHG + 6, { in: 8, out: 6, a: 0.62 }); for (let i = 0; i < 4; i++) fxRingPop(x, y, 0, 90, 230, 12, '255,214,140', 6, 0, 1, 0.55).t = -(i * 12); fxRocks(F.x, GROUND, 8, { sp: 0.2, delay: BULK_CHG - 22, lit: [255, 214, 140] }); }],
    [BULK_CHG, F => { const y = F.y - 120; fxSlam(F.x, 1.15, true); spFlash(F.x, y, 300, true, 16); spDust(F.x, 330, 40, 0.8); spFloat(F.x, 240, 18, RGB.gold, 54); for (let i = 0; i < 2; i++) fxRingPop(F.x, y, 0, 30, 270 - i * 60, 15 + i * 3, '255,240,214', 10 - i * 3, 0, 0.9, 0.5); for (const o of [-120, 0, 130]) fxSkyBolt(F.x + o, GROUND, o ? 3.4 : 6, 16, { gold: true, ox: o * 0.4, delay: Math.abs(o) / 60 }); fxBodyZap(F, 8, 26, true); }]]
};

// ---------- 变身后：分量 ----------
FXM.gold_m1 = {   // 蛮牛冲撞：人裹在一头金牛里往前撞，地板一路掀起来；撞上以后金牛穿过对手继续冲出去
  cues: [[1, (F, M) => { fxShade(F.x, F.y - 110, 260, 0.45, 18); fxFoot(F, -1, 6); fxFloorLight(F.x, 170, RGB.gold, 0.6, 14); const ser = F.actSerial, d = F.face; M.m.b = fxSpirit('bull', 'gold', () => [F.x + d * 34, GROUND - 146 - (F.actF > 6 ? Math.abs(Math.sin(F.actF * 0.7)) * 12 : 0), 322, F.actF > 6 ? 0.05 * Math.sin(F.actF * 0.7) : 0.10, 0.2], 90, { face: d, in: 6, out: 10, echo: 2, step(o) { if (F.actSerial !== ser || F.rushHit || F.actF > 27) { if (!o.off) { o.off = 1; o.dead = true; const x0 = F.x + d * 34, hit = F.rushHit; fxSpirit('bull', 'gold', t => [x0 + d * (hit ? 300 : 90) * uOut(t / 16), GROUND - 146, 322 + (hit ? t * 2 : 0), 0, hit && t < 6 ? 0.8 : 0], hit ? 26 : 16, { face: d, in: 0, out: hit ? 20 : 14, echo: 3 }); } } } }); }],
    [6, F => { const d = F.face; fxCrack(F.x, 80, RGB.gold, { n: 8 }); fxPuff(F.x, GROUND - 2, 12, { dir: A0(F) + Math.PI, spread: 0.35, sp: 3 }); fxRocks(F.x - d * 10, GROUND, 8, { sp: 0.4, lit: [255, 214, 140] }); }]],
  run(F, M, f) { const m = M.m; if (f >= 6 && f < 27 && !F.rushHit && (m.n || 0) < (f - 5) / 3) { m.n = (m.n || 0) + 1; const x = F.x + F.face * 20; fxSlabs(x, 66, 5, [255, 206, 120], { life: 44, seed: f }); fxPuff(x - F.face * 30, GROUND - 2, 4, { dir: A0(F) + Math.PI, spread: 0.6, sp: 2, sz: 1.3 }); fxRocks(x, GROUND, 5, { sp: 0.45, lit: [255, 214, 140] }); fxGroundZap(x, 90, 1, -F.face, true, 8); } }
};
FXM.gold_m2 = {   // 熊抱背摔：身后立起一头巨熊，两只熊掌合上来，抱着人一起往后砸出一个坑
  cues: [[1, (F, M) => { const ser = F.actSerial, d = F.face; fxShade(F.x, F.y - 160, 340, 0.6, 30); fxFloorLight(F.x, 200, RGB.gold, 0.6, 20); fxPuff(F.x, GROUND - 2, 8, { dir: -Math.PI / 2, spread: 1.2, sp: 1.5 }); const st = {}; M.m.st = st;
      M.m.b = fxSpirit(() => F.hugF >= 0 && F.actSerial === ser ? 'bear2' : 'bear', 'gold', t => { const r = uOut(t / 7), k = st.k || 0; return [(st.x === undefined ? F.x - d * 26 : st.x) - d * 120 * k, GROUND - 205 * r + 110 * k * k + (1 - r) * 60, 460, -0.8 * k, st.h || 0]; }, 60, { face: d, in: 5, out: 12, clip: GROUND + 8, step(o, dt) { if (F.actSerial === ser && F.hugF >= 0) { st.g = (st.g || 0) + dt; if (st.x === undefined) st.x = F.x - d * 26; st.h = Math.max(0, 1 - st.g / 6); st.k = uIn(clamp((st.g - 2) / 8, 0, 1)); if (st.g > 8 && !st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 10); } } else if (F.actSerial !== ser || F.actF > 16) { if (!st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 12); } } } }); }],
    [7, F => { fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2.4 }); }]],
  run(F, M, f) { const m = M.m; if (F.hugF >= 0 && !m.g) { m.g = 1; fxTrail(F, G => fxPt(G.opp, 'hip'), 'gold', 14, F.hugF + 22, { life: 15, z: 0 }); fxBodyZap(F.opp, 5, 16, true); } if (F.hugF >= 0 && f >= F.hugF + 7 && !m.s) { m.s = 1; const x = F.x - F.face * 120; fxSlam(x, 1.35, true); spDust(x, 340, 36, 0.85); spFloat(x, 230, 16, RGB.gold, 46); } }
};
FXM.gold_m3 = {   // 震地踏：抬脚时碎石先浮起来，一脚下去群山拔地而起（往前走的那排山在 Quake 里画）
  cues: [[1, F => { const x = F.x + F.face * 30; spFloat(x, 130, 14, RGB.gold, 26); fxGather(() => fxPt(F, 'ftF'), 130, 18, 12, '255,214,140'); fxShade(x, F.y - 90, 280, 0.5, 26); fxFloorLight(x, 200, RGB.gold, 0.6, 20); }],
    [13, F => fxTrail(F, 'ftF', 'gold', 18, 16, { life: 10 })], [14, F => { const x = F.x + F.face * 40; fxSlam(x, 1.1, true); spDust(x, 240, 30, 0.8); }]]
};
// 重东西砸地：尘土贴着地往两边喷出去，中间留空，不挡人
const spDust = (x, w, life, a) => { for (const d of [-1, 1]) fxBurst(x + d * w * 0.42, GROUND - w * 0.10, w * 0.92, d > 0 ? -0.22 : Math.PI + 0.22, life, { tint: 'dust', a, up: 0.5 }); };
const spPeak = (x, h, life, o = {}) => fxSpirit('mount', 'rock', t => { const up = uOut(t / 5) * (1 - uIn((t - life + 12) / 12)); return [x, GROUND - h * 0.10 + h * 0.64 * (1 - up), h, 0, Math.max(0, 1 - t / 6)]; }, life, Object.assign({ in: 0, out: 8, clip: GROUND + 6, face: Math.random() < 0.5 ? 1 : -1 }, o));
FXM.gold_md1 = {   // 擎天上勾：脚下的地裂开，一只巨大的石拳跟着他一起顶上天
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.5); fxShade(F.x, F.y - 160, 340, 0.6, 26); }], [2, F => { const d = F.face, x = F.x + d * 118; fxSpirit('fist', 'rock', t => [x + d * t * 0.8, GROUND + 200 - 456 * uOut(t / 6) + Math.max(0, t - 22) * 4, 520, 0.04, t < 7 ? 0.7 : 0], 40, { face: d, in: 1, out: 18, clip: GROUND + 8, echo: 2 }); }],
    [3, F => { const x = F.x + F.face * 34; fxCrack(x, 130, RGB.gold, { n: 12 }); fxSlabs(x, 110, 9, [255, 214, 140]); fxGroundRing(x, 280, 17, '255,236,206', 0.9); for (const d of [0, Math.PI]) fxPuff(x, GROUND - 2, 8, { dir: d, spread: 0.35, sp: 2.8 }); spDust(x, 260, 32, 0.8); fxRocks(x, GROUND, 18, { sp: 0.7, lit: [255, 214, 140] }); fxTrail(F, 'hdF', 'gold', 20, 20, { life: 15 }); fxFloorLight(x, 280, RGB.gold, 0.9, 26); }]], run(F, M, f) { if (F.landF < 0 && f < 24) fxZap(M, 'hdF', 1.2); }
};
FXM.gold_md2 = {   // 金刚硬气功：一口金钟从天上罩下来，嗡嗡地响
  cues: [[1, (F, M) => { const ser = F.actSerial, st = M.m.st = {}; fxShade(F.x, F.y - 130, 260, 0.5, 30); fxFloorLight(F.x, 190, RGB.gold, 0.8, 34); for (const z of [0, 1]) { const q = fxSpirit('bell', 'gold', t => [F.x, F.y - 142 - 130 * Math.pow(1 - Math.min(1, t / 4), 2) + 2, 350, 0.012 * Math.sin(t * 1.4), 0.25 * Math.max(0, Math.sin(t * 0.4))], 40, { z, in: 3, out: 9, a: z ? 0.30 : 1, zap: z, halo: z ? 0 : 1, step(o) { if (F.actSerial !== ser && !o.off) { o.off = 1; if (F.actName === 'gold_md2c') o.dead = true; else o.life = Math.min(o.life, o.t + 9); } } }); } fxPuff(F.x, GROUND - 2, 6, { dir: 0, spread: 0.3, sp: 1.6 }); fxPuff(F.x, GROUND - 2, 6, { dir: Math.PI, spread: 0.3, sp: 1.6 }); }], [5, F => { fxCrack(F.x, 90, RGB.gold, { n: 8 }); fxGroundRing(F.x, 190, 15, '255,226,170', 0.9); fxRocks(F.x, GROUND, 8, { sp: 0.35, lit: [255, 214, 140] }); }]]
};
FXM.gold_md2c = {   // 当——金钟震开，一只金拳轰出去
  cues: [[0, (F, M) => { fxZap(M, 'hdF', 1.6); const y = F.y - 142, x = F.x; fxShade(x, y, 420, 0.7, 24); fxSpirit('bell', 'gold', t => [x, y, 350 * (1 + 0.42 * uOut(t / 14)), 0.05 * Math.sin(t * 1.6), Math.max(0, 1.6 - t * 0.2)], 24, { in: 0, out: 20, z: 0 }); for (let i = 0; i < 4; i++) fxRingPop(x, y, 0, 110, 260 + i * 50, 15 + i * 2, '255,220,150', 9 - i * 1.5, 0, 1, 0.7).t = -i * 2.4; spFlash(x + F.face * 50, y, 190, true, 11); fxTrail(F, 'hdF', 'gold', 18, 8, { life: 12 }); }],
    [3, F => { const q = LP(F, 40, 150), d = F.face; fxSpirit('fist', 'gold', t => [q[0] + d * 230 * uOut(t / 6) + d * t * 2, q[1] - 10, 410, 1.5, t < 7 ? 0.8 : 0], 34, { face: d, in: 1, out: 17, echo: 3 }); spDust(q[0] + d * 60, 230, 26, 0.6); fxRingPop(q[0] + d * 80, q[1], A0(F), 16, 130, 11, '255,240,214', 9, 0); fxFoot(F, -1, 10); fxFloorLight(q[0], 260, RGB.gold, 0.8, 18); }]]
};
FXM.gold_ma2 = {   // 泰山压顶：头顶真的压着一座山下来，砸到地上山崩成尘土
  cues: [[1, (F, M) => { const ser = F.actSerial, st = M.m.st = {}, d = F.face; fxShade(F.x, F.y - 160, 420, 0.6, 26); M.m.b = fxSpirit('mount', 'rock', () => [st.x === undefined ? F.x - d * 10 : st.x, st.y === undefined ? F.y - 232 : st.y, 400, 0.03 * Math.sin(FX.T * 0.3), st.h || 0], 90, { face: d, in: 8, out: 12, echo: 2, clip: GROUND + 10, step(o, dt) { if (F.landF >= 0 && st.y === undefined) { st.x = F.x + d * 20; st.y = GROUND - 210; } if (st.y !== undefined) { st.g = (st.g || 0) + dt; st.y = Math.min(GROUND - 60, st.y + 46 * dt); st.h = Math.max(0, 1.5 - st.g * 0.2); if (!st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 16); } } else if (F.actSerial !== ser && !st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 12); } } }); }],
    [8, F => { for (const [dx, w] of [[-60, 22], [50, 22]]) fxTrail(F, G => [G.x + dx, G.y - 170], 'air', w, 60, { z: 0, life: 13 }); }]],
  run(F, M) { if (F.landF >= 0 && !M.m.land) { M.m.land = 1; const x = F.x + F.face * 16; fxSlam(x, 1.5, true); spDust(x, 420, 42, 0.9); spFloat(x, 280, 20, RGB.gold, 54); for (const d of [-1, 1]) for (let i = 1; i < 3; i++) spPeak(x + d * (110 + i * 74), 170 - i * 30, 30, { delay: 2 + i * 3 }); } }
};
