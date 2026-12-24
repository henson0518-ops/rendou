// ================= 暗黑汶帝 · 活的墨影 =================
// 用户 12-23：「太奇怪了，贴图的感觉」= 不要平涂的硬块加一圈亮边；要像背身斩那样一大笔活的浓墨。
// 画法：一股墨是十几根笔毛拧在一起，前后有深浅，边上是飞白和烟；亮光只在力气到的那一小段；
// 从影子里拔起来、甩、拧紧，松劲以后一根根散开、落回地上。每一帧的形状都不一样。只画画面，不碰对战状态。
const IK_SUN = 640;   // 夕阳在哪（朝它的一侧带一点暖色）
const IK_INK = ['#05030b', '#080412', '#0e0720', '#170c34', '#25144f'];
// 一股墨的骨架：从 (x, y) 朝 a 长出去。g 长到几成，t 时间（会摆），o.whip 甩的劲，o.bend 弯多少
function ikSpine(x, y, a, L, W, g, t, o = {}) {
  const m = o.m || 12, P = [], ph = o.ph || 0, lag = (1 - Math.min(1, g)) * (o.whip || 0); let X = x, Y = y; for (let j = 0; j <= m; j++) {
    const v = j / m, th = a + (o.bend || 0) * (v - 0.3) * v * 1.6 + lag * v * v * 2.4 + 0.075 * v * Math.sin(v * 5.5 - t * 0.3 + ph) + 0.03 * v * Math.sin(v * 13 - t * 0.55 + ph * 2);
    const w = W * (1.5 * Math.pow(Math.min(1, g * 1.15), 3) * Math.exp(-v * 9) + (0.35 * Math.pow(1 - v, 0.6) + 0.65 * Math.pow(1 - v, 1.35)) * (0.86 + 0.2 * Math.sin(v * 9 + ph - t * 0.16)) * (1 - 0.3 * (o.tight || 0) * Math.sin(Math.PI * Math.min(1, v * 1.3)))); P.push([X, Y, Math.max(0.3, w * 0.5 * (o.root === 0 ? 1 : 0.18 + 0.82 * Math.sqrt(Math.min(1, v / 0.13)))), th]); X += Math.cos(th) * L * g / m; Y += Math.sin(th) * L * g / m;
  } return P;
}
// 两条边围成的一笔，边走圆弧不走折线
function ikRib(c, A, B) {
  const go = Q => { for (let j = 1; j < Q.length - 1; j++) c.quadraticCurveTo(Q[j][0], Q[j][1], (Q[j][0] + Q[j + 1][0]) / 2, (Q[j][1] + Q[j + 1][1]) / 2); c.lineTo(Q[Q.length - 1][0], Q[Q.length - 1][1]); };
  c.beginPath(); c.moveTo(A[0][0], A[0][1]); go(A); B.reverse(); c.lineTo(B[0][0], B[0][1]); go(B); B.reverse(); c.closePath(); c.fill();
}
// soft：细小的墨（跳跃），不要亮毛和暖边，散开时直接淡掉不留碎线
// 把一股墨画出来。br 散开多少（0 整股～1 没了）；tw 拧几圈；hot 尖上那一段光
// 省着画：一帧里墨太多（两边同时放、连着放）时，每股少画几根，少哪几根是固定的，不会闪；背面被盖住的不画
const IK_Q = { t: -1, want: 0, k: 1 }, IK_MAX = 240;
function ikQuota() { if (IK_Q.t === FX.fr) return; IK_Q.t = FX.fr; const k = clamp((lite() ? IK_MAX * 0.6 : IK_MAX) / Math.max(1, IK_Q.want), 0.35, 1); IK_Q.k += (k - IK_Q.k) * (k < IK_Q.k ? 0.5 : 0.12); IK_Q.want = 0; }
function ikStroke(c, P, sd, o = {}) {
  ikQuota();
  const m = P.length - 1, n = Math.max(4, Math.round((o.n || 16) * (lite() ? 0.55 : 1))), br = o.br || 0, tw = (o.tw || 0) * (1 - 0.75 * br), t = o.t || 0, A0 = (o.a === undefined ? 1 : o.a) * c.globalAlpha * (o.soft ? Math.min(1, 1.35 * (1 - br)) : 1), sun = P[0][0] < IK_SUN ? 1 : -1, dim = o.far || 0; if (br >= 1 || A0 <= 0.01) return;
  const N = P.map(p => [-Math.sin(p[3]), Math.cos(p[3])]);
  // 外面一层烟：边不是一条线
  if (!lite() && !o.flat) { const sp = smokeSprite('16,8,36'); for (let j = 1; j < m; j += 3) { const p = P[j], r = p[2] * (2.3 + 2.4 * br) + 6; c.globalAlpha = A0 * 0.34 * (1 - br); drawGlow(c, sp, p[0] + 6 * Math.sin(t * 0.2 + j), p[1], r); } }
  // 里面最浓的一股：根先断
  if (br < 0.7) { const s0 = br * 1.2, A = [], B = []; for (let j = 0; j <= m; j++) { const v = j / m; if (v < s0 - 1 / m) continue; const p = P[j], w = p[2] * 0.62 * (1 - br * 1.2) * (0.82 + 0.36 * uHash(sd + j * 2.3)), q = p[2] * 0.62 * (1 - br * 1.2) * (0.82 + 0.36 * uHash(sd + j * 3.7 + 50)); A.push([p[0] + N[j][0] * w, p[1] + N[j][1] * w]); B.push([p[0] - N[j][0] * q, p[1] - N[j][1] * q]); } if (A.length > 2) { c.globalAlpha = A0 * (1 - br); c.fillStyle = dim ? '#160b28' : IK_INK[0]; ikRib(c, A, B); } }
  // 一根根笔毛：绕着中间拧，转到后面的深，转到前面的浅
  const L = []; for (let i = 0; i < n; i++) { const h = j => uHash(sd + i * 4.7 + j), p0 = (i + 0.5 * h(1)) / n * TAU; IK_Q.want++; const z = Math.cos(p0 + tw * 0.45 * TAU + t * 0.085); if (h(20) > IK_Q.k || (br < 0.12 && n > 7 && z < -0.5)) continue; L.push({ i, h, p0, z }); } L.sort((a, b) => a.z - b.z);
  for (const { i, h, p0, z } of L) {
    const s0 = clamp(0.05 * h(2) + br * (0.55 + 0.7 * h(3)), 0, 1), s1 = 0.72 + 0.3 * h(4); if (s0 >= s1 - 0.04) continue; const A = [], B = [], ow = 0.62 + 0.5 * h(5), drift = (h(6) - 0.5) * 2, C = []; let big = 0;
    for (let j = 0; j <= m; j++) { const v = j / m; if (v < s0 - 0.5 / m || v > s1 + 0.5 / m) continue; const p = P[j], k = clamp((v - s0) / (s1 - s0), 0, 1), of = Math.sin(p0 + tw * v * TAU + t * 0.085) * ow * (1 + br * 1.6) + 0.12 * Math.sin(v * 17 + h(7) * 6 + t * 0.2), X = p[0] + N[j][0] * p[2] * of + br * (26 * drift * v + 9 * Math.sin(v * 8 + t * 0.2 + i)), Y = p[1] + N[j][1] * p[2] * of + br * br * (30 + 130 * h(8)) * v, hw = p[2] * (0.05 + 0.13 * h(9) * h(9))  * (0.5 + 0.5 * Math.min(1, k * 5)) * Math.pow(Math.max(0, 1 - Math.pow(k, 5)), 0.8) * (0.72 + 0.55 * uHash(sd + i * 3 + j * 1.9)) * (1 - 0.72 * br) + 0.35; big = Math.max(big, hw); C.push([X, Y]); A.push([X + N[j][0] * hw, Y + N[j][1] * hw]); B.push([X - N[j][0] * hw, Y - N[j][1] * hw]); }
    if (A.length < 3) continue; const lit = z > 0.25, warm = lit && !o.soft && Math.sin(p0 + tw * 0.4 * TAU) * N[m >> 1][0] * sun > 0.25; c.globalAlpha = A0 * Math.min(1, (1 - br) * 1.5) * (z < -0.2 ? 0.95 : 0.9);
    c.fillStyle = dim ? (lit ? '#3a2054' : '#1d0f33') : warm && h(10) < 0.22 ? '#3d1a35' : lit && h(16) < (o.soft ? 0.62 : 0.3) ? (h(16) < (o.soft ? 0.3 : 0.13) ? (o.soft ? '#7a52f2' : '#5f3be0') : '#4125a6') : IK_INK[Math.min(4, Math.floor((z + 1) * 1.7 + h(11) * 1.4))]; if (big < 1.9) { c.strokeStyle = c.fillStyle; c.lineWidth = big * 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(C[0][0], C[0][1]); for (let j = 1; j < C.length - 1; j++) c.quadraticCurveTo(C[j][0], C[j][1], (C[j][0] + C[j + 1][0]) / 2, (C[j][1] + C[j + 1][1]) / 2); c.stroke(); } else ikRib(c, A, B);
    // 受光的毛边：只有一小段，粗细不匀；朝夕阳的是暖的，其余是冷紫
    if (lit && !o.flat && h(12) < 0.55) { const j0 = Math.floor(A.length * (0.1 + 0.5 * h(13))), j1 = Math.min(A.length - 1, j0 + 2 + Math.floor(4 * h(14))); c.globalCompositeOperation = 'lighter'; c.globalAlpha = A0 * (1 - br) * (dim ? 0.3 : warm ? 0.75 : o.soft ? 0.9 : 0.65); c.fillStyle = warm ? 'rgb(255,146,104)' : o.soft ? 'rgb(140,96,255)' : 'rgb(118,72,226)'; const S = warm === sun > 0 ? A : B; c.beginPath(); c.moveTo(S[j0][0], S[j0][1]); for (let j = j0 + 1; j <= j1; j++) c.lineTo(S[j][0], S[j][1]); for (let j = j1 - 1; j > j0; j--) { const e = 1.1 + 1.7 * h(15 + j); c.lineTo(S[j][0] + e, S[j][1] + e * 0.6); } c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; }
  }
  // 飞白：甩出边外的细毛，断断续续
  if (!o.flat) { const k = lite() ? 3 : Math.round(n * 0.5 * IK_Q.k); c.lineCap = 'round'; for (let i = 0; i < k; i++) { const h = j => uHash(sd + 300 + i * 3.9 + j), s0 = clamp(0.12 + 0.55 * h(1) + br * 0.5, 0, 0.95), s1 = Math.min(1, s0 + 0.16 + 0.34 * h(2)), sg = h(3) < 0.5 ? -1 : 1, of = 0.85 + 0.75 * h(4); c.beginPath(); for (let j = 0; j <= 4; j++) { const v = lerp(s0, s1, j / 4) * m, a = Math.min(m - 1, Math.floor(v)), u = v - a, p = P[a], q = P[a + 1], w = lerp(p[2], q[2], u) * of * sg * (1 - 0.35 * j / 4) + sg * (3 + br * 34 * h(5)), X = lerp(p[0], q[0], u) + N[a][0] * w, Y = lerp(p[1], q[1], u) + N[a][1] * w + br * br * 70 * h(6); c[j ? 'lineTo' : 'moveTo'](X, Y); } c.globalAlpha = A0 * (0.9 - 0.8 * br); c.strokeStyle = dim ? '#1d0f33' : h(7) < 0.72 ? '#07040f' : h(7) < 0.9 || o.soft ? '#4a28a8' : `rgb(${DKL})`; c.lineWidth = 0.7 + 1.9 * h(8) * (1 - br); c.stroke(); } }
  // 劲走到哪亮到哪：靠近尖上的一小截刀口光
  const hot = o.hot || 0; if (hot > 0.02 && !dim) { const j1 = m - 1, j0 = Math.max(1, Math.round(m * (0.5 + 0.2 * (1 - hot)))), sg = o.side || 1, S = q => { const p = P[q], w = p[2] * 0.7 * sg; return [p[0] + N[q][0] * w, p[1] + N[q][1] * w]; }; c.globalCompositeOperation = 'lighter'; for (const [w0, col, al] of [[15, `rgb(${DKV})`, 0.4], [5.5, 'rgb(176,132,255)', 0.75], [2.1, '#fff', 1]]) { c.globalAlpha = A0 * hot * al; c.fillStyle = col; const U = [], D = []; for (let q = j0; q <= j1; q++) { const k = (q - j0) / Math.max(1, j1 - j0), p = S(q), w = w0 * Math.sin(Math.PI * Math.min(0.98, 0.04 + k * 0.96)) * (0.7 + 0.6 * uHash(sd + q)); U.push([p[0] + N[q][0] * w / 2, p[1] + N[q][1] * w / 2]); D.push([p[0] - N[q][0] * w / 2, p[1] - N[q][1] * w / 2]); } c.beginPath(); U.forEach((p, j) => c[j ? 'lineTo' : 'moveTo'](p[0], p[1])); for (let j = D.length - 1; j >= 0; j--) c.lineTo(D[j][0], D[j][1]); c.closePath(); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = A0;
}
// 地上的一摊墨：中间浓，边上一笔笔往外扫、会缩会涨
function ikPool(c, x, R, sd, t, k, o = {}) {
  if (R < 4 || k <= 0.01) return; c.save(); c.translate(x, GROUND + 9); c.scale(1, 0.17); const sp = smokeSprite('7,3,16'); c.globalAlpha = 0.95 * k; drawGlow(c, sp, 0, 0, R * 1.5); drawGlow(c, sp, -R * 0.35, R * 0.1, R * 1.1); drawGlow(c, sp, R * 0.4, -R * 0.1, R * 1.05); c.globalAlpha = k;
  const n = lite() ? 9 : 17; for (let i = 0; i < n; i++) { const h = j => uHash(sd + i * 5.3 + j), a = (i + 0.7 * h(1)) / n * TAU + 0.04 * Math.sin(t * 0.13 + i), ca = Math.cos(a), sa = Math.sin(a), w = R * (0.1 + 0.16 * h(4)) * (0.35 + 0.65 * Math.abs(ca)), l = R * (0.7 + 0.65 * h(2) + 0.12 * Math.sin(t * 0.22 + h(3) * 6)) * (0.62 + 0.45 * Math.abs(ca)), b = (h(5) - 0.5) * 0.5; c.fillStyle = IK_INK[Math.floor(h(6) * 3.4)]; c.beginPath(); c.moveTo(-sa * w - ca * R * 0.2, ca * w - sa * R * 0.2); c.quadraticCurveTo(ca * l * 0.6 - sa * w * 0.9, sa * l * 0.6 + ca * w * 0.9, Math.cos(a + b) * l, Math.sin(a + b) * l); c.quadraticCurveTo(ca * l * 0.55 + sa * w * 0.7, sa * l * 0.55 - ca * w * 0.7, sa * w - ca * R * 0.2, -ca * w - sa * R * 0.2); c.closePath(); c.fill(); }
  if (o.lit) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const h = j => uHash(sd + i * 9.1 + j), a = h(1) * TAU, r = R * (0.75 + 0.3 * h(2)); c.globalAlpha = o.lit * k * (0.3 + 0.6 * h(3)); c.strokeStyle = h(4) < 0.4 ? `rgb(${DKL})` : `rgb(${DKV})`; c.lineWidth = 2 + 5 * h(5); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r, a, a + 0.12 + 0.3 * h(6)); c.stroke(); } } c.restore();
}
const ikGround = c => { c.beginPath(); c.rect(-1500, -900, 4500, GROUND + 916); c.clip(); };
const ikFlag = (e, k, v) => { if (e[k] === undefined) Object.defineProperty(e, k, { value: v, writable: true, enumerable: false }); };
// 压暗背景，人和招还看得清
const ikDim = (life, a, fi, fo, off) => fxAdd({ z: 0, life, step(q) { if (off && off()) q.dead = true; }, draw(c, t) { c.globalAlpha = a * clamp(t / fi, 0, 1) * clamp((life - t) / fo, 0, 1); c.fillStyle = '#07030f'; c.fillRect(-VX - 120, -500, VW + 240, 1900); } });
function ikPunch(x, y, k, qk, px, py) { if (VFX2.cam < k) { VFX2.cam = k; VFX2.cx = x; VFX2.cy = y; VFX2.tilt = 0; } FX.qk = Math.max(FX.qk || 0, qk); FX.px = px; FX.py = py; }
// 紫光打在人身上：背着光的一圈，只在下半身重
const ikLight = (F, life, a, up) => fxAdd({ z: 0, life, draw(c, t) { const k = a * clamp(t / 1.5, 0, 1) * Math.pow(1 - t / life, 1.3); if (F.hidden || k < 0.02) return; c.globalAlpha = k; uRimAt(c, F, '#8a5cff', 0, up ? 4.5 : 2.5); uRimAt(c, F, '#b48cff', F.x < up ? 3 : -3, 1); } });

// ================= 地刺：墨从刀尖贴着地流过去，他脚下的影子鼓起来，一缩，猛地拔地而起 =================
// [横向偏, 朝哪歪, 多长, 多粗, 晚几帧, 弯, 甩, 前后]
const D1K = [[168, 0.8, 520, 72, 2.2, -0.5, 0.7, -1], [-150, -0.7, 300, 52, 3.6, 0.7, -0.8, -1], [84, 0.36, 760, 88, 1.1, 0.2, -0.5, -1], [-96, -0.3, 480, 70, 1.8, 0.35, 0.6, -1], [-52, -0.1, 590, 88, 1.4, -0.3, 0.6, 0], [62, 0.6, 600, 98, 0.8, -0.45, -0.6, 0], [2, 0.17, 930, 156, 0, 0.1, 0.45, 0], [138, 1.02, 380, 66, 2.4, -0.7, 0.9, 0], [-122, -0.95, 230, 50, 3.6, 0.8, -0.9, 0], [232, 1.24, 230, 40, 4.2, -0.8, 0.9, 0], [-66, -0.2, 270, 62, 2, 0.9, -0.9, 1], [96, 0.34, 360, 70, 1.4, -0.9, 0.9, 1], [30, -0.5, 170, 44, 3, 0.7, 0.9, 1]];
const D1H = 13;   // 立住多少帧才松劲
function dkSpikes(c, e) {
  const t = e.t, x = e.x, d = e.dir || 1, T = SP_T; if (t < 0 || t > T + 2) return; ikFlag(e, 'ik', 0);
  if (e.ik === 0) { e.ik = 1; ikDim(T + 12, 0.42, 9, 9); }
  if (e.ik === 1 && t >= T) { e.ik = 2; ikErupt(x, d, e.k, e.owner); }
  const suck = uIn(clamp((t - T + 4) / 4, 0, 1)), g = uOut(t / 11); c.save();
  // 一道墨贴着地流过去：头粗，左右扭，后面断成几截
  const D = (x - e.x0), u = clamp(t / 11, 0, 1), hd = 1 - Math.pow(1 - u, 1.7), tl = clamp((t - 6) / 9, 0, 1); if (tl < 1) { const P = [], m = 16; for (let j = 0; j <= m; j++) { const v = lerp(tl * 0.95, hd, j / m), k = j / m; P.push([e.x0 + D * v, GROUND + 7 + 5 * Math.sin(v * 15 - t * 0.5), (2 + 10 * Math.pow(k, 0.7) * (0.7 + 0.5 * Math.sin(k * 11 - t * 0.7))) * (1 - 0.6 * tl), 0.12 * Math.cos(v * 15 - t * 0.5)]); } ikStroke(c, P, 31, { n: 9, tw: 1, t, flat: 1 }); }
  // 对手脚下的影子：铺开、鼓动，最后一缩
  const near = clamp((t - 4) / 7, 0, 1); ikPool(c, x, (34 + 165 * near + 9 * Math.sin(t * 0.9) * near) * (1 - 0.66 * suck), 7, t, 0.4 + 0.6 * near, { lit: 0.5 * near + 0.5 * suck });
  if (near > 0) for (let i = 0; i < (lite() ? 4 : 7); i++) { const h = j => uHash(i * 6.7 + j), p = t * (0.3 + 0.2 * h(1)) + h(2) * 6, l = Math.max(0, Math.sin(p)) * (48 + 92 * h(3)) * near * (1 - suck); if (l < 6) continue; const bx = x + (h(4) - 0.5) * 270; ikStroke(c, ikSpine(bx, GROUND + 12, -Math.PI / 2 + (h(5) - 0.5) * 0.9, l, 34 + 22 * h(6), 1, t, { m: 7, bend: (h(7) - 0.5) * 2, ph: h(8) * 6 }), 60 + i * 9, { n: 6, tw: 0.4, t }); }
  c.restore();
}
function ikErupt(x, d, k, F) {
  const o = F.opp, end = D1H + 30; ikPunch(x, GROUND - 190, 0.14, 15, 0, 26); ikLight(o, 26, 0.95, 1); ikLight(F, 22, 0.6, x);
  fxFloorLight(x, 520, RGB.dark, 1, 30); fxGlowPop(x, GROUND - 50, 300, DKV, 0.8, 9, 0);
  // 根：地上那摊墨被掀开，越往外越干
  fxAdd({ z: -1, life: end + 14, draw(c, t) { ikPool(c, x, 235 * uOut(t / 5) * (1 - 0.25 * clamp((t - D1H - 8) / 24, 0, 1)), 19, t, clamp((end + 14 - t) / 22, 0, 1), { lit: Math.max(0, 1 - t / 16) }); } });
  const layer = z => fxAdd({ z: z > 0 ? 1 : 0, life: end, draw(c, t) { c.save(); D1K.forEach((s, i) => { if ((s[7] > 0) !== (z > 0) || (z === -1) !== (s[7] < 0)) return; const [dx, lean, L, W, dl, bend, whip] = s, u = t - dl; if (u <= 0) return;
    const g = uOut(u / 2.8) * (0.9 + 0.1 * uOut((u - 4) / 5) + 0.06 * Math.sin(u * 0.85) * Math.exp(-u * 0.14)), rel = clamp((t - D1H - dl * 1.4 - 2.5 * uHash(i)) / 23, 0, 1), br = rel * rel * (1.6 - 0.6 * rel), tight = uOut(u / 9) * (1 - rel);
    const P = ikSpine(x + dx * d * k, GROUND + 9 + 13 * uHash(i * 3.1) + (z > 0 ? 8 : z < 0 ? -8 : 0), -Math.PI / 2 + lean * d, L * k * (1 + 0.06 * rel), W * k, g, t + i * 7, { bend: bend * d * (1 - 0.35 * tight), whip: whip * d, ph: i * 1.9, tight }); ikStroke(c, P, 100 + i * 23, { n: z < 0 ? 9 : W > 100 ? 26 : W > 70 ? 18 : 11, tw: (0.5 + 1.5 * tight) * (i % 2 ? 1 : -1), br, t: t + i * 5, far: z === -1 ? 1 : 0, hot: z === -1 ? 0 : Math.max(0, 1 - u / 9) + 0.35 * Math.max(0, 1 - Math.abs(t - 9) / 5), side: i % 2 ? 1 : -1 }); }); c.restore(); } });
  layer(-1); if (!lite()) fxAdd({ z: 0, life: 34, draw(c, t) { for (let i = 0; i < 4; i++) uFlame(c, x + [-120, -40, 60, 140][i] * d, GROUND + 16, [170, 270, 240, 150][i] * uOut(t / 6), t * 1.05 + i * 6, { tint: 'dark', wide: 1.7, a: 0.55 * clamp((34 - t) / 20, 0, 1), flip: i % 2, rot: [-0.3, -0.08, 0.1, 0.34][i] * d }); } }); layer(0); layer(1);
  fxAdd({ z: 0, life: end, draw(c, t) { const k = clamp((end - t) / 20, 0, 1) * uOut(t / 3); c.save(); c.globalAlpha = 0.85 * k; const sp = smokeSprite('8,4,18'); for (let i = 0; i < 7; i++) { const X = x + d * (-170 + i * 62) + 8 * Math.sin(t * 0.17 + i * 2), r = 62 + 26 * uHash(i * 2.7); c.save(); c.translate(X, GROUND + 7 + 5 * uHash(i)); c.scale(1.5, 0.42); drawGlow(c, sp, 0, 0, r); c.restore(); } c.restore(); } });
  // 甩出去的墨点、带起来的沙石；松劲以后飘着的墨丝
  dsDrops(x, GROUND - 60, 30, -Math.PI / 2, 0.8, 1.5, 0); fxRocks(x, GROUND, 13, { sp: 0.75, sz: 1, lit: [206, 140, 130], dark: [36, 24, 40], z: 0 }); fxCrack(x, 170, RGB.dark, { n: 10, hot: 22, life: 100 }); for (const s of [0, Math.PI]) fxPuff(x + (s ? -60 : 60), GROUND - 6, 7, { dir: s, spread: 0.3, sp: 3.6, sz: 1.7, a: 0.4, rgb: '96,66,92', life: 40 });
  dsEmbers(x, GROUND - 230, 18, 260, { delay: D1H, life: 70 }); if (game.phase === 'fight') sfx('slam');
}
