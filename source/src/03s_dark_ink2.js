// ================= 暗黑汶帝 · 活的墨影（二）：其余八招 =================
// 用户 12-23 看过地刺点头：「可以，照这样做」。画法同一套（03r_dark_ink.js），每招的形状和动作要一眼分得开：
// 影抓=贴地窜出去的一只长手；双手影抓=一上一下两只手合起来夹；挡反=竖起来的一面墨墙，再反手一大弯；
// 空中坠斩=从天上灌下来的一道墨瀑，落地溅成一圈；影牢=绕着人拧紧的墨带；刀浪=卷起来往前扑的浪；
// 影遁=人被吹成墨丝，再横着拉开一笔；黑月坠=毛笔画出来的一轮月，被一刀拽下来，砸成一弯朝上的月牙。
// 只画画面，不碰对战状态。

// 任意一条弯线变成一股墨：f(v) 给 [x, y, 半宽]
function ikLine(f, m = 14) { const P = []; for (let j = 0; j <= m; j++) P.push(f(j / m)); return ikTheta(P); }
function ikTheta(P) { const n = P.length - 1; for (let j = 0; j <= n; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(n, j + 1)]; P[j][3] = Math.atan2(b[1] - a[1], b[0] - a[0]); P[j][2] = Math.max(0.3, P[j][2]); } return P; }
const ikGnd = P => { for (const p of P) p[1] = Math.min(GROUND + 13, p[1]); return P; };
const ikDie = (t, from, n) => { const r = clamp((t - from) / n, 0, 1); return r * r * (1.6 - 0.6 * r); };
// 从一点溅开的墨：有重力，甩出去、拉细、掉下来
function ikBurst(x, y, o) {
  const n = Math.max(3, Math.ceil(o.n * (lite() || fxBusy() ? 0.6 : 1))), life = o.life || 34, W = o.W || 24, G = o.g === undefined ? 1 : o.g, sd = o.sd || 1;
  return fxAdd({ z: o.z === undefined ? 0 : o.z, life, delay: o.delay || 0, draw(c, t) { c.save(); for (let i = 0; i < n; i++) {
    const h = j => uHash(sd + i * 5.9 + j), u = t * 1.25 - 1.6 * h(1); if (u <= 0) continue; const a = o.a + ((i + 0.7 * (h(2) - 0.5)) / Math.max(1, n - 1) - 0.5) * o.sp, V = o.v * 1.75 * (0.45 + 0.8 * h(3)), dr = q => (1 - Math.pow(0.8, Math.max(0, q))) / 0.2, th = dr(u), tt = dr(u - 8 - 6 * h(4)) * 0.75, br = ikDie(u, life * (0.3 + 0.12 * h(5)), life * 0.5), w = W * (0.45 + 0.6 * h(6));
    const cu = (o.cu === undefined ? 0.62 : o.cu) * (Math.cos(a) < 0 ? -1 : 1) * clamp(Math.abs(Math.cos(a)) * 3, 0.55, 1) * (0.5 + h(8)) * (Math.sin(a) < 0.1 ? 1 : 0); ikStroke(c, ikLine(v => { const q = lerp(tt, th, v), A = a + cu * Math.pow(q / 5, 1.5); return [x + Math.cos(A) * V * q + 5 * Math.sin(v * 7 + i + t * 0.2) * v, Math.min(GROUND + 12, y + Math.sin(A) * V * q + G * q * q * (0.7 + u * 0.13)), w * 0.55 * Math.pow(Math.sin(Math.PI * Math.min(0.99, 0.16 + v * 0.83)), 0.85)]; }, 10), sd + i * 17, { n: o.k || 7, tw: i % 2 ? 0.9 : -0.9, t, br, hot: (o.hot || 0) * Math.max(0, 1 - u / 7), side: i % 2 ? 1 : -1, soft: o.soft });
  } c.restore(); } });
}
// 地上被掀开的一摊墨
const ikBase = (x, R, life, sd = 19) => fxAdd({ z: -1, life, draw(c, t) { ikPool(c, x, R * uOut(t / 5) * (1 - 0.25 * clamp((t - life * 0.5) / (life * 0.5), 0, 1)), sd, t, clamp((life - t) / 20, 0, 1), { lit: Math.max(0, 1 - t / 14) }); } });
// 砸在地上：石头、裂纹、尘土、余烬；k 多重
function ikQuake(x, k, y = GROUND - 90) {
  fxFloorLight(x, 380 * k, RGB.dark, 0.95, 26); fxGlowPop(x, y, 230 * k, DKV, 0.75, 9, 0); fxRocks(x, GROUND, Math.round(10 * k), { sp: 0.7, sz: 1, lit: [206, 140, 130], dark: [36, 24, 40], z: 0 }); fxCrack(x, 130 * k, RGB.dark, { n: 9, hot: 22, life: 95 });
  for (const s of [0, Math.PI]) fxPuff(x + (s ? -50 : 50), GROUND - 6, 6, { dir: s, spread: 0.3, sp: 3.2 * k, sz: 1.5, a: 0.4, rgb: '96,66,92', life: 38 }); dsDrops(x, GROUND - 50, Math.round(22 * k), -Math.PI / 2, 1, 1.35, 0); dsEmbers(x, GROUND - 160, Math.round(13 * k), 190 * k, { delay: 10, life: 66 });
}
// 小伤口：路过时划到的一下
function ikNick(att, x, y, d) { const b = DK_ANG[att.actName] === undefined ? -0.4 : DK_ANG[att.actName], sd = Math.random() * 60; fxAdd({ z: 1, life: 20, draw(c, t) { const g = uOut(t / 2.5), L = 210; ikStroke(c, ikLine(v => { const q = (v - 0.45) * L * g; return [x + d * Math.cos(b) * q, y + Math.sin(b) * q + 14 * Math.sin(v * 3), 15 * Math.pow(Math.sin(Math.PI * Math.min(0.99, 0.05 + v * 0.9)), 0.7)]; }, 9), sd, { n: 9, tw: 0.8, t, br: ikDie(t, 6, 13), hot: Math.max(0, 1 - t / 7), side: d }); } }); fxGlowPop(x, y, 110, RGB.dark, 0.7, 9, 0); dsDrops(x, y, 9, d > 0 ? b : Math.PI - b, 0.8, 1, 1); }

// ================= 影抓：一条拧着的长胳膊贴地窜出去，前头张开一只手；攥住、拖回来、往地上一摔 =================
// 手：掌根在 (wx, wy)，朝 d 伸，rot 往下转多少，s 多大，grip 攥多紧。part 0 掌和拇指，1 四根手指，2 全部
function ikHand(c, wx, wy, d, s, grip, t, o = {}) {
  const ca = Math.cos(o.rot || 0), sa = Math.sin(o.rot || 0), W = (x, y) => [wx + d * (x * ca - y * sa) * s, wy + (x * sa + y * ca) * s], op = 1 - grip, sd = o.sd || 3, br = o.br || 0, hot = o.hot || 0;
  const bez = (Q, w, m = 9) => ikLine(v => { const a = 1 - v, B = [a * a * a, 3 * a * a * v, 3 * a * v * v, v * v * v], p = W(B[0] * Q[0][0] + B[1] * Q[1][0] + B[2] * Q[2][0] + B[3] * Q[3][0], B[0] * Q[0][1] + B[1] * Q[1][1] + B[2] * Q[2][1] + B[3] * Q[3][1]); return [p[0], Math.min(GROUND + 15, p[1]), w * s * (1.05 - 0.5 * v + 0.16 * Math.sin(v * 9 + w)) * (0.7 + 0.3 * Math.min(1, v * 4))]; }, m);
  if (o.part !== 1) { for (let i = 0; i < 3; i++) { const y = -26 + i * 25; ikStroke(c, bez([[-46, y * 0.4], [-8, y * 0.9], [30, y * 1.25], [84, y * 0.95]], 27), sd + i * 13, { n: 9, tw: 0.7, t, br }); }
    ikStroke(c, bez([[6, -24], [32, -78 - 16 * op], [92, -96 - 26 * op], [132 + 6 * op, -58 - 58 * op + 22 * grip]], 14), sd + 50, { n: 8, tw: 0.8, t, br, hot, side: -d }); }
  if (o.part !== 0) for (let i = 0; i < 4; i++) { const y = -36 + i * 27, sp = (i - 1.2) * 30 * op, wv = 5 * Math.sin(t * 0.32 + i * 1.7) * (0.4 + op), len = [0, 10, 4, -12][i]; ikStroke(c, bez([[10, y], [66, y - 14 + sp * 0.5], [134 + len, y - 10 + sp + wv], [118 + len + 58 * op, y + 34 * grip + sp * 1.35 + wv * 1.5]], 11 - i * 0.6), sd + 70 + i * 11, { n: 8, tw: i % 2 ? 0.9 : -0.9, t: t + i * 4, br, hot, side: i % 2 ? d : -d }); }
}
function ikArm(c, f, W, t, o = {}) {   // 胳膊：一股粗的拧着，外面缠两根细的
  ikStroke(c, ikLine(v => { const p = f(v), w = 9 * Math.sin(v * 9 - t * 0.55) * Math.sin(Math.PI * v); return [p[0], Math.min(GROUND + 12, p[1] + w), W * 0.5 * (1.15 - 0.42 * Math.sin(Math.PI * v) + 0.1 * Math.sin(v * 15 - t * 0.4))]; }, 17), o.sd, { n: 17, tw: 2.3, t: t * 1.5, br: o.br, hot: 0 });
  if (!lite()) for (let i = 0; i < 2; i++) ikStroke(c, ikLine(v => { const p = f(Math.min(1, 0.04 + v * 0.96)), w = (W * 0.62 + 10) * Math.sin(v * (8.5 + i * 2.4) - t * 0.5 + i * 2.6) * Math.pow(Math.sin(Math.PI * v), 0.6); return [p[0], Math.min(GROUND + 13, p[1] + w), 6.5 * Math.sin(Math.PI * (0.08 + v * 0.84))]; }, 17), o.sd + 90 + i * 20, { n: 4, tw: 0.6, t, br: o.br });
}
function dkHandFx(F, H, two) {
  const ser = F.actSerial, d = F.face, o = F.opp, s = two ? 1.28 : 1.3, hw = F.hw, pf = f => f < H.f0 + hw ? f * H.f0 / (H.f0 + hw) : f - hw;   // hw：平时单独出手多蓄的几帧，画面跟着放慢
  if (hw) fxAdd({ z: -1, life: H.f0 + hw + 5, step(q) { if (F.actSerial !== ser || F.state !== 'action') q.dead = true; }, draw(c, t) {   // 蓄的时候影子先贴着地往前爬：看得见，来得及跳或者按防御
    const u = uOut(clamp(t / (H.f0 + hw - 2), 0, 1)), L = 90 + (two ? 250 : 210) * u, k = 1 - clamp((t - H.f0 - hw) / 5, 0, 1), x = F.x + d * 20; c.globalAlpha = k;
    for (let i = 0; i < (two ? 4 : 3); i++) { const l = L * (1 - 0.13 * Math.abs(i - 1)), g = (i - 1) * 7; ikStroke(c, ikLine(v => [x + d * l * v, GROUND + 7 + g * v + 3 * Math.sin(v * 7 - t * 0.35 + i * 2), (11 - i * 1.5) * Math.sin(Math.PI * (0.12 + v * 0.83))], 12), 260 + i * 9, { n: 5, tw: 0.5, t, flat: 1 }); }
    fxGlow(c, x + d * L * 0.85, GROUND + 6, 70, DKV, 0.55 * u * k, 0.2);
  } });
  fxAdd({ z: -1, life: H.end + hw + 26, draw(c, t) { ikPool(c, F.x + d * 14, 118 * uOut(t / 9), 23, t, clamp((H.end + hw + 26 - t) / 14, 0, 1), { lit: 0.35 }); } });
  for (const z of [0, 1]) fxAdd({ z, life: 100, p: 0, step(q, dt) {
    const on = F.actSerial === ser && F.state === 'action'; if (on) { q.p = pf(F.actF); q.hug = F.hugF < 0 ? -1 : F.hugF - hw; if (q.hug >= 0 && q.sx === undefined) { q.sx = o.x; if (!z) { ikDim(HAND_PULL + 8, 0.34, 4, 7); ikLight(o, 22, 0.8, F.x); ikPunch(o.x, GROUND - 130, 0.07, 6, d * 8, 0); fxGlowPop(o.x, o.y - 110, 170, DKV, 0.6, 8, 0); dsDrops(o.x + d * 30, o.y - 110, 12, d > 0 ? -0.5 : Math.PI + 0.5, 1.1, 1.1, 1); } } } else q.off = (q.off || 0) + dt; if (q.off > 12 || q.p > H.end + 22) q.dead = true; }, draw(c, t, q) {
    const f = q.p, held = q.hug >= 0, k0 = held ? f - q.hug : 0, slam = held && k0 >= HAND_PULL, reach = Math.min(H.far, dkHandX(H, f)), br = Math.max(q.off ? ikDie(q.off, 0, 12) : 0, held ? ikDie(k0, HAND_PULL + 1, 13) : ikDie(f, H.f0 + H.far / H.v + 2, 15)); if (br >= 1) return; const x0 = F.x + d * 14, y0 = GROUND + 9;
    if (f < H.f0) { if (z || f < 4) return; for (let i = 0; i < 4; i++) { const u = clamp((f - 4 - i * 0.7) / 4, 0, 1) * (1 - 0.65 * uIn(clamp((f - H.f0 + 3) / 3, 0, 1))); ikStroke(c, ikSpine(x0 + d * (-34 + i * 27), y0, -Math.PI / 2 - d * (0.5 - i * 0.12), 96 * u + 6, 34, 1, t + i * 5, { m: 8, bend: d * 1.7, ph: i * 2 }), 40 + i * 9, { n: 7, tw: 0.6, t }); } return; }   // 先从影子里冒出几根指尖
    let hx, hy, gr, rot = 0; if (held && !slam) { hx = o.x - d * 64 * s * 0.8; hy = o.y - (two ? 66 : 84); gr = clamp(k0 / 3 + 0.45, 0, 1); rot = two ? -0.05 : -0.1; } else if (held) { const u = uOut((k0 - HAND_PULL + 1) / 3); hx = F.x + d * 60; hy = GROUND - lerp(100, 40, u); gr = 1 - 0.5 * u; rot = 0.3 * u; } else { hx = x0 + d * Math.max(20, reach - 128 * s); hy = GROUND - 70 - 16 * Math.sin(f * 0.5); gr = 0.12; }
    if (z && !held) return;
    if (!z) {
      if (held && q.sx !== undefined && Math.abs(q.sx - o.x) > 24 && !slam) { const a = q.sx + d * 40, b = o.x; for (let i = 0; i < 3; i++) ikStroke(c, ikLine(v => [lerp(a, b, v), GROUND + 4 + i * 5 + 2 * Math.sin(v * 9 + i * 2), 6 * Math.sin(Math.PI * (0.1 + v * 0.85))], 10), 200 + i * 7, { n: 5, tw: 0.4, t, flat: 1 }); }   // 拖过去的墨痕
      const e = [hx - d * 26 * s, hy]; ikArm(c, v => { const u = v * v * (3 - 2 * v); return [lerp(x0, e[0], v), lerp(y0, e[1], u)]; }, 50 * s * 0.72, t, { sd: 11, br });
      ikHand(c, hx, hy, d, s, gr, t, { sd: 31, br, rot, part: held && !slam ? 0 : 2, hot: held ? 0 : 0.8 * Math.max(0, 1 - (f - H.f0) / 7) });
    } else if (!slam) ikHand(c, hx, hy, d, s, gr, t, { sd: 31, br, rot, part: 1, hot: Math.max(0, 1 - k0 / 5) });
    if (!two) return;
    // 第二只手：从头顶翻过去，从他背后往回扣
    const over = held ? 1 : uOut((f - H.f0) / 6), tx = held ? o.x : x0 + d * reach, wx = slam ? F.x + d * 190 : tx + d * lerp(20, 104, over), wy = slam ? GROUND - lerp(170, 56, uOut((k0 - HAND_PULL + 1) / 3)) : (held ? o.y - 214 : GROUND - lerp(150, 330, over)), r2 = slam ? 0.95 : held ? 0.42 : 0.95 - 0.3 * over;
    if (!z) { const A = [x0 - d * 30, y0], C = [lerp(A[0], wx, 0.42), Math.min(wy, GROUND - 260) - 250 * over], E = [wx + d * 26, wy - 24]; ikArm(c, v => { const w = 1 - v; return [w * w * A[0] + 2 * w * v * C[0] + v * v * E[0], w * w * A[1] + 2 * w * v * C[1] + v * v * E[1]]; }, 42 * s * 0.72, t + 30, { sd: 311, br }); ikHand(c, wx, wy, -d, s * 0.94, gr, t + 9, { sd: 331, br, rot: r2, part: held && !slam ? 0 : 2, hot: held ? 0 : 0.6 }); }
    else if (!slam) ikHand(c, wx, wy, -d, s * 0.94, gr, t + 9, { sd: 331, br, rot: r2, part: 1, hot: Math.max(0, 1 - k0 / 5) });
  } });
}
// 摔在地上：墨贴着地往两边泼开，矮而宽
function dkDrop(x, two) {
  ikPunch(x, GROUND - 60, two ? 0.13 : 0.1, two ? 14 : 11, 0, 22); ikBase(x, two ? 300 : 235, 52); ikQuake(x, two ? 1.2 : 1, GROUND - 40); ikBurst(x, GROUND - 6, { n: two ? 13 : 11, a: -Math.PI / 2, sp: 2.6, v: two ? 54 : 46, g: 2.2, W: 40, sd: 401, hot: 0.8, life: 36, k: 9 });
  for (const s of [-1, 1]) { ikBurst(x + s * 30, GROUND + 2, { n: 4, a: -Math.PI / 2 + s * 1.34, sp: 0.34, v: two ? 60 : 48, g: 0.7, W: 40, sd: 430 + s * 9, hot: 0.7, life: 34, k: 9 }); if (two) for (let i = 0; i < 2; i++) uSprout(x + s * (120 + i * 62), s, 210 - i * 60, 46, 500 + s * 20 + i * 7, i * 1.5); }
  if (game.phase === 'fight') sfx('slam');
}
// 一股从地里翻出来又落回去的墨（两只手拍在地上时两边掀起来的）
const uSprout = (x, s, L, W, sd, delay) => fxAdd({ z: 0, life: 34, delay, draw(c, t) { const g = uOut(t / 4); ikStroke(c, ikSpine(x, GROUND + 12, -Math.PI / 2 + s * (0.25 + 0.02 * t), L * g, W, 1, t, { m: 10, bend: s * (1.2 + 0.05 * t), ph: sd }), sd, { n: 10, tw: 1.1, t, br: ikDie(t, 11, 22), hot: Math.max(0, 1 - t / 8), side: s }); } });

// ================= 挡反：地上竖起一面往上淌的墨墙；挡到了被砸得溅开，反手一大弯墨从下撩上去 =================
const IK_WALL = [[178, 66, 1.02, -1.2, 0], [200, 34, 0.92, -1.05, 1], [158, 44, 1.06, -1.34, 0.8], [214, 20, 0.76, -0.9, 2], [140, 30, 1.1, -1.46, 2], [192, 16, 0.98, -1.3, 3], [168, 14, 1.0, -1.1, 3]];   // [半径, 粗, 从哪, 到哪, 晚几帧]
function dkShield(F) {
  const ser = F.actSerial, d = F.face; fxAdd({ z: -1, life: 60, draw(c, t, q) { if (q.x === undefined) q.x = F.x + d * 74; ikPool(c, q.x, 118 * uOut(t / 6), 29, t, clamp((52 - t) / 14, 0, 1), { lit: 0.4 }); } });
  fxAdd({ z: 1, life: 84, p: 0, x: F.x, step(q, dt) { const on = F.actSerial === ser && F.state === 'action'; if (on) { q.p = F.actF; q.x = F.x; } else { if (q.off === undefined && F.actName === 'dark_d2c') q.hit = 1; q.off = (q.off || 0) + dt; } if (q.off > 14 || q.p > 50) q.dead = true; }, draw(c, t, q) {
    const f = q.p, u = clamp((f - 25) / 7, 0, 1), fall = u * u * u, br = Math.max(q.off ? ikDie(q.off, 0, 14) : 0, ikDie(f, 33, 16)), bow = q.hit ? uOut((q.off || 0) / 3) : 0, bx = q.x + d * 52, cs = Math.cos(1.42 * fall), sn = Math.sin(1.42 * fall); if (br >= 1) return;
    IK_WALL.forEach(([R, W, b0, b1, dl], i) => { if (f <= dl) return; const g = uOut((f - dl) / 6), wob = 1 + 0.02 * Math.sin(t * 0.5 + i * 2);
      ikStroke(c, ikLine(v => { const b = lerp(b0, b1, v * g), rr = R * wob * (1 + 0.03 * Math.sin(v * 9 - t * 0.5 + i)); let X = Math.cos(b) * rr - 128 - 74 * bow * Math.exp(-Math.pow((v - 0.55) / 0.22, 2)), Y = Math.sin(b) * rr * 1.12 - 158; const y1 = Math.min(0, Y), X2 = X * cs - y1 * sn, Y2 = X * sn + y1 * cs; return [bx + d * X2, Math.min(GROUND + 13, GROUND + 10 + Y2 + Math.max(0, Y) * 0.1), W * 0.5 * (0.35 + 0.75 * Math.sin(Math.PI * Math.min(0.98, 0.14 + v * 0.8))) * (1 + 0.12 * Math.sin(v * 12 - t * 0.6 + i))]; }, 15), 600 + i * 19, { n: W > 80 ? 24 : W > 50 ? 15 : 7, tw: (0.8 + 0.12 * i) * (i % 2 ? 1 : -1), br, t: t * 1.6 + i * 3, hot: Math.max(0, 1 - Math.abs(f - 6 - dl) / 6) * 0.8 + (u > 0 ? 0.7 * (1 - br) : 0), side: d }); });
    if (f < 26 && !q.off) for (let i = 0; i < (lite() ? 2 : 5); i++) { const h = j => uHash(650 + i * 6.1 + j), p = (t * (0.028 + 0.012 * h(1)) + h(2)) % 1, b = lerp(0.7, -1.5, p), R = 214 + 30 * h(3); ikStroke(c, ikLine(v => { const a = b - v * 0.42; return [bx + d * (Math.cos(a) * R * (1 + 0.12 * v) - 128), Math.min(GROUND + 10, GROUND - 148 + Math.sin(a) * R * 1.1), 6 * Math.sin(Math.PI * (0.06 + v * 0.88))]; }, 7), 660 + i * 8, { n: 4, tw: 0.5, t, a: Math.sin(Math.PI * p) }); }   // 往上淌的几缕
  } });
}
function dkClash(x, y, d) {   // 墙被砸到：墨往对面溅成一把扇子
  const a = d > 0 ? 0 : Math.PI; ikPunch(x, y, 0.09, 9, -d * 14, 0); ikDim(16, 0.4, 2, 9); ikBurst(x, y, { n: 12, a: a - d * 0.12, sp: 2.5, v: 27, g: 1, W: 26, sd: 701, hot: 1, life: 32, k: 8 }); fxGlowPop(x + d * 14, y, 62, '255,246,255', 0.95, 6); fxGlowPop(x, y, 210, DKV, 0.8, 12, 0); fxSparks(x, y, 20, a, 1.4, { sp: 1 }); dsDrops(x, y, 22, a, 1.3, 1.3, 1); dsEmbers(x, y, 10, 110);
}
// 反手一撩：从身后脚下绕到头顶前面的一大弯
function ikCrescent(F) {
  const d = F.face, x = F.x + d * 6, y = GROUND - 138, k = dkL(F) > 1 ? 1.06 : 1, hit = () => F.hitSer === F.actSerial && F.actName === 'dark_d2c';
  for (let i = 0; i < 4; i++) fxAdd({ z: i === 3 ? 1 : 0, life: 34, delay: i * 0.6, draw(c, t) { const R = [282, 246, 316, 262][i] * k, W = [96, 60, 36, 20][i], g = uOut(t / 5), a0 = 2.5 - i * 0.12, a1 = -1.9 + i * 0.16; ikStroke(c, ikLine(v => { const a = lerp(a0, a1, v * g), r = R * (1 + 0.07 * Math.sin(v * 6 + t * 0.12 + i)) * (1 + 0.004 * t); return [x + d * Math.cos(a) * r, Math.min(GROUND + 12, y + Math.sin(a) * r * 0.86), W * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.04 + v * 0.92)), 0.8) * (1 + 0.1 * Math.sin(v * 13 + t * 0.2))]; }, 20), 740 + i * 21, { n: [26, 15, 9, 6][i], tw: [1.1, -1.4, 0.8, 0.6][i], t, br: ikDie(t, 10 + i, 20), hot: i < 2 ? Math.max(0, 1 - t / 9) : 0, side: d }); } });
  ikBase(x + d * 90, 190, 40, 37); fxFloorLight(x + d * 90, 300, RGB.dark, 0.85, 22); fxAdd({ z: 0, life: 12, draw(c, t, q) { if (!q.h && hit()) { q.h = 1; q.dead = true; const o = F.opp; ikLight(o, 24, 0.9, F.x); ikPunch(o.x, o.y - 120, 0.12, 13, d * 24, -8); ikBurst(o.x + d * 10, o.y - 120, { n: 9, a: d > 0 ? -0.5 : Math.PI + 0.5, sp: 1.4, v: 32, g: 1, W: 26, sd: 780, hot: 1, life: 32, k: 8 }); ikQuake(o.x, 0.9); } } });
}
Object.assign(FXM, {
  dark_d2: { cues: [[1, F => dkShield(F)], [32, F => { const x = F.x + F.face * 230; fxFloorLight(x, 260, RGB.dark, 0.7, 20); ikBase(x, 170, 36, 41); fxPuff(x, GROUND - 4, 7, { sp: 1.8, a: 0.45, rgb: '96,66,92' }); for (const s of [-1, 1]) ikBurst(x, GROUND, { n: 4, a: -Math.PI / 2 + s * 0.95, sp: 0.7, v: 19, g: 1.8, W: 22, sd: 790 + s * 5, life: 28 }); }]] },
  dark_d2c: { cues: [[1, F => ikCrescent(F)]] },
  dark_d3: { cues: [[1, F => dkHandFx(F, HAND.s, false)]] }, dark_kd3: { cues: [[1, F => dkHandFx(F, HAND.b, true)]] }
});

// ================= 空中坠斩：一道墨瀑从天上灌下来，人和刀是它的头；落地溅成一圈 =================
FXM.dark_a2 = { cues: [[1, F => fxGather(() => fxPt(F, 'hdF'), 110, 12, 7, DKL)], [2, F => {
  const ser = F.actSerial, d = F.face, X0 = F.x - d * 26, Y0 = F.y - 640;
  for (const z of [0, 1]) fxAdd({ z, life: 100, p: 0, x: F.x, y: F.y, l: -1, step(q, dt) { const on = F.actSerial === ser && F.state === 'action'; if (on) { q.p = F.actF; q.x = F.x; q.y = F.y; q.l = F.landF; } else { q.off = (q.off || 0) + dt; q.p += dt; } if (q.off > 14 || (q.l >= 0 && q.p > q.l + 24)) q.dead = true; }, draw(c, t, q) {
    const land = q.l >= 0 ? q.p - q.l : -1, fallen = land >= 0 ? uIn(clamp(land / 9, 0, 1)) : 0, br = Math.max(q.off ? ikDie(q.off, 0, 14) : 0, land >= 0 ? ikDie(land, 5, 17) : 0), pour = uOut((q.p - 2) / 7), down = q.p >= 8; if (br >= 1) return;
    const hx = q.x + d * 34, hy = q.y - (down ? 118 : 236), L = down ? 176 : 60, tx = hx + d * 40 * (down ? 1 : 0.3), ty = Math.min(GROUND + 14, hy + L * (down ? 1 : pour)), y0 = lerp(Y0, ty - 60, fallen);
    if (z) { if (q.p < 5) return; const g = uOut((q.p - 5) / 4), th = down ? 1.35 : -1.9; ikStroke(c, ikGnd(ikSpine(q.x + d * (down ? 58 : 14), q.y - (down ? 92 : 216), d > 0 ? th : Math.PI - th, down ? 206 : 190, 32, g, t, { m: 9, ph: 2 })), 820, { n: 12, tw: 1.2, t, br, hot: land < 0 ? 0.9 : Math.max(0, 0.9 - land / 6), side: -d }); return; }
    for (let i = 0; i < (lite() ? 4 : 6); i++) { const h = j => uHash(830 + i * 7.7 + j), main = i === 0, o = main ? 0 : (h(1) - 0.5) * 190, lag = main ? 0 : 40 + 150 * h(2), W = main ? 122 : 30 + 34 * h(3), Yt = main ? y0 : lerp(Y0 + 160 * h(4), ty - 80, fallen); if (Yt > ty - 30) continue;
      ikStroke(c, ikLine(v => { const s = 1 - Math.pow(1 - v, 2.2); return [lerp(X0 + o * 1.25, tx + o * 0.16, s) + (6 + 10 * (1 - v)) * Math.sin(v * 7 + t * 0.35 + i * 2), lerp(Yt, ty - lag * (1 - fallen), v * (down ? 1 : pour)), W * 0.5 * (main ? 0.42 + 0.75 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.12 + v * 0.8)), 1.2) : Math.sin(Math.PI * Math.min(0.97, 0.05 + v * 0.9)))]; }, 15), 840 + i * 23, { n: main ? 28 : 9, tw: (main ? 1.8 : 1) * (i % 2 ? 1 : -1), t: t * 1.6 + i * 6, br: Math.max(br, main ? 0 : 0.12), a: clamp((q.p - 2) / 3, 0, 1), side: d }); }
  } }); }]],
  run(F, M) { if (F.landF < 0 || M.m.l) return; M.m.l = 1; const d = F.face, x = F.x + d * 74; ikPunch(x, GROUND - 80, 0.11, 13, 0, 26); ikDim(14, 0.34, 1, 11); ikLight(F.opp, 22, 0.8, F.x); ikBase(x, 250, 54, 47); ikQuake(x, 1.05, GROUND - 60);
    ikBurst(x, GROUND + 4, { n: 14, a: -Math.PI / 2, sp: 2.3, v: 56, g: 2.4, W: 40, sd: 861, hot: 0.9, life: 38, k: 9 }); ikBurst(x, GROUND + 6, { n: 6, a: -Math.PI / 2, sp: 2.6, v: 32, g: 2.2, W: 26, sd: 881, hot: 0.5, life: 34, delay: 4, z: 1 }); if (game.phase === 'fight') sfx('slam'); } };

// ================= 影牢：脚下的影子打着旋，几条墨带绕着人缠上来，越勒越紧，一拧，冲天散开 =================
const IK_RIB = [[0.4, 1, 62, 285, 1.3, 0], [2.7, -1, 44, 240, 1.15, 1.2], [4.4, 1, 34, 330, 1.7, 2], [1.6, -1, 24, 190, 1.9, 2.8]];
function dkCage(c, e, front) {
  const t = e.t, x = e.x, T = LAO.rise, q = e.cl >= 0 ? t - e.cl : -1, g = uOut(t / 11), br = q >= 0 ? ikDie(q, e.boom ? 1 : 0, e.boom ? 9 : 14) : 0, hold = clamp((t - T) / LAO.hold, 0, 1), beat = e.got ? Math.pow(Math.max(0, Math.sin(t * 0.62)), 3) : 0, shut = q >= 0 && !e.cut ? uIn(clamp((q + 3) / 4, 0, 1)) : 0; c.save();
  const RX = lerp(lerp(138, e.got ? 82 : 120, uOut(hold * 1.4)) - 9 * beat, 24, shut);
  if (!front) {
    const near = clamp((t - 2) / 8, 0, 1), k = q >= 0 ? clamp((14 - q) / 10, 0, 1) : 1; ikPool(c, x, (36 + 128 * near) * g, 53, t, k, { lit: 0.55 });
    for (let i = 0; i < 5; i++) { const r = (52 + i * 25) * g, a0 = i * 1.9 + t * (0.17 - i * 0.012); ikStroke(c, ikLine(v => { const a = a0 + v * (2.2 - i * 0.14), rr = r * (1 - 0.18 * v); return [x + Math.cos(a) * rr, GROUND + 9 + Math.sin(a) * rr * 0.18, (3 + 4.5 * Math.sin(Math.PI * v)) * near]; }, 10), 900 + i * 13, { n: 5, tw: 0.4, t, flat: 1, a: k, hot: t < T ? 0.55 * near : 0, side: 1 }); }
  }
  if (t >= T - 3 && br < 1) IK_RIB.forEach(([ph, dir, W, H, turn, dl], i) => { if (lite() && i === 3) return; const gr = uOut((t - T + 3 - dl) / 8); if (gr <= 0) return; const M = 40, spin = dir * (t * 0.075 + 1.6 * shut), run = []; let P = [];
    for (let j = 0; j <= M; j++) { const v = j / M, a = ph + dir * v * turn * TAU * (1 + 0.35 * shut) + spin, s = Math.sin(a), on = front ? s > -0.22 : s < 0.22, R = RX * (1.06 - 0.34 * v + 0.07 * Math.sin(v * 9 + t * 0.4 + i)); if (on) P.push([x + Math.cos(a) * R, GROUND + 12 - v * H * gr * (1 + 0.16 * shut) + s * 21, W * 0.5 * (0.62 + 0.38 * Math.abs(s)) * Math.pow(1 - v, 0.55) * (0.6 + 0.4 * Math.min(1, v * 6)) * (1 - 0.25 * shut) * (front && v > 0.52 ? 0.62 : 1) + 1]); if (!on || j === M) { if (P.length > 3) run.push(P); P = []; } }
    run.forEach((p, r) => ikStroke(c, ikTheta(p), 920 + i * 37 + r * 5, { n: W > 50 ? 13 : W > 30 ? 9 : 6, tw: 0.9 * dir, t: t * 1.3 + i * 4, br, hot: r === run.length - 1 ? Math.max(0, 1 - Math.abs(t - T - 3 - dl) / 6) + 0.8 * shut * (1 - br) : 0, side: dir })); });
  c.restore();
}
const dkCageUp = x => { fxFloorLight(x, 320, RGB.dark, 0.8, 24); dsDrops(x, GROUND - 30, 14, -Math.PI / 2, 1.2, 1.2, 0); fxRocks(x, GROUND, 7, { sp: 0.45, lit: [206, 140, 130], dark: [36, 24, 40], z: 0 }); fxPuff(x, GROUND - 4, 6, { sp: 2, sz: 1.2, a: 0.4, rgb: '96,66,92' }); ikDim(LAO.hold + 12, 0.42, 8, 8); };
function dkCageShut(x) {
  const y = GROUND - 150; ikPunch(x, y, 0.14, 16, 0, -20); ikBase(x, 230, 54, 59); ikQuake(x, 1.15, y);
  for (const z of [0, 1]) fxAdd({ z, life: 40, draw(c, t) { const g = uOut(t / 4), br = ikDie(t, 10, 26); if (z === 0) ikStroke(c, ikSpine(x, GROUND + 14, -Math.PI / 2, 760, 168 * (1 - 0.3 * uOut(t / 12)), g, t, { m: 16, tight: 1, ph: 1 }), 960, { n: 32, tw: 2.6 + t * 0.03, t: t * 2, br, hot: Math.max(0, 1 - t / 9) });
    for (let i = 0; i < (lite() ? 2 : 4); i++) { const u = t - i * 0.8, M = 30, run = []; if (u <= 0) continue; let P = []; const y1 = GROUND - [26, 128, 236, 370][i], R1 = [330, 250, 200, 150][i] * uOut(u / 7) + u * 1.6, dir = i % 2 ? -1 : 1; for (let j = 0; j <= M; j++) { const v = j / M, a = i * 2.1 + dir * (v * TAU * [0.8, 0.66, 0.74, 0.6][i] + u * 0.15), s = Math.sin(a), on = z ? s > -0.2 : s < 0.2, R = R1 * (1 - 0.3 * v); if (on) P.push([x + Math.cos(a) * R, Math.min(GROUND + 14, y1 + s * R * 0.2 - 60 * v + Math.cos(a) * R * [0, 0.24, -0.3, 0.34][i]), [30, 27, 22, 17][i] * Math.sin(Math.PI * Math.min(0.98, 0.06 + v * 0.88)) * (0.6 + 0.4 * Math.abs(s)) + 1]); if (!on || j === M) { if (P.length > 3) run.push(P); P = []; } } run.forEach((p, r) => ikStroke(c, ikTheta(p), 970 + i * 21 + r * 4, { n: 9, tw: dir, t: t * 1.5, br: Math.max(br, ikDie(u, 7, 20)), hot: Math.max(0, 1 - u / 8), side: dir })); } } });   // 绞紧的一松，几圈墨旋着甩开
  ikBurst(x, y, { n: 12, a: 0, sp: TAU * 0.92, v: 26, g: 1, W: 24, sd: 990, hot: 0.9, life: 34 }); if (game.phase === 'fight') { sfx('el_dk'); sfx('slam'); }
}

// ================= 刀浪：墨浪贴着地涌过去，越涌越高，浪头卷起来；扑到人身上就碎 =================
function dkWave(c, e) {
  const d = e.dir, T = e.stop >= 0 ? e.stop : e.t, t = e.t, hx = e.x, h = langH(T) * 1.32, s0 = e.stop >= 0 ? t - e.stop : 0, br = e.stop >= 0 ? ikDie(s0, 3, 20) : 0, cr = e.stop >= 0 ? uOut(s0 / 9) : 0, grow = uOut(t / 5); ikFlag(e, 'ik', 0); c.save();
  if (e.stop >= 0 && !e.ik) { e.ik = 1; if (Math.abs(this_opp(e) - hx) < 130) { ikPunch(hx, GROUND - h * 0.5, 0.12, 13, d * 24, 0); ikLight(e.owner.opp, 24, 0.9, e.x0); ikQuake(hx, 0.95); ikBurst(hx + d * 20, GROUND - h * 0.45, { n: 12, a: d > 0 ? -0.75 : Math.PI + 0.75, sp: 1.9, v: 36, g: 1.6, W: 30, sd: 1101, hot: 1, life: 36, k: 9 }); if (game.phase === 'fight') sfx('slam'); } }
  if (br >= 1) { c.restore(); return; }
  const back = Math.min(Math.abs(hx - e.x0) + 70, 430); fxGlow(c, hx - d * 40, GROUND - 30, 190, RGB.dark, 0.45 * (1 - br));
  for (let i = 0; i < 3; i++) ikStroke(c, ikLine(v => [hx - d * back * (1 - v) * (1 - 0.12 * i) - d * 64 * v, GROUND + 4 + i * 5 + 3 * Math.sin(v * 13 - t * 0.5 + i * 2), 18 * Math.pow(Math.sin(Math.PI * (0.01 + v * 0.98)), 1.5) * grow], 14), 1010 + i * 9, { n: 7, tw: 0.8, t, br, flat: 1 });
  const gap = 54, n = Math.floor(T * LANG.v / gap); for (let j = Math.max(0, n - 7); j < n - 1; j++) { const age = t - j * gap / LANG.v, b = ikDie(age, 2, 11); if (b >= 1) continue; const H = langH(j * gap / LANG.v) * (0.4 + 0.3 * uHash(j * 3.3)); ikStroke(c, ikSpine(e.x0 + d * j * gap, GROUND + 12, -Math.PI / 2 + d * 0.5, H, 30, uOut(age / 3), t + j * 5, { m: 8, bend: d * 1.5, ph: j }), 1030 + j * 7, { n: 7, tw: 0.8, t, br: b }); }   // 浪尾一撮一撮落下去
  // 浪身：从后面贴地涌上来，到顶往前卷
  const L = lite() ? 5 : 8; for (let i = 0; i < L; i++) { const q = i / (L - 1), h2 = j => uHash(1050 + i * 8.3 + j), k = (0.62 + 0.42 * Math.sin(Math.PI * (0.25 + q * 0.5)) - 0.1 * h2(1)) * grow, H = h * k, off = lerp(-92, 34, q), r0 = H * 0.3, cx = off + H * 0.1 + 70 * cr, cy = -H * (0.68 - 0.3 * cr), tail = back * (0.95 - 0.55 * q), sw = 5 * Math.sin(t * 0.34 + i * 1.3), W = lerp(38, 58, Math.sin(Math.PI * q)) * (0.55 + 0.45 * h / 340);
    ikStroke(c, ikLine(v => { let X, Y, w; if (v < 0.5) { const u = v * 2, a = 1 - u; X = a * a * (cx - r0 - tail) + 2 * a * u * (cx - r0 - 6) + u * u * (cx - r0); Y = a * a * 0 + 2 * a * u * 4 + u * u * cy; w = 0.5 + 0.6 * u; } else { const u = (v - 0.5) * 2, ph = Math.PI + u * (1.32 * Math.PI + 0.5 * cr), r = r0 * (1 - 0.42 * u); X = cx + Math.cos(ph) * r + 16 * u; Y = cy + Math.sin(ph) * r * 1.05; w = 1.1 * Math.pow(1 - u, 0.75) + 0.1; } return [hx + d * (X + sw * v), Math.min(GROUND + 12, GROUND + 10 + Y), W * 0.5 * w]; }, 19), 1060 + i * 17, { n: 11, tw: i % 2 ? 1.3 : -1.1, t: t * 1.5 + i * 5, br, hot: (0.35 + 0.5 * h2(3)) * (1 - br), side: i % 2 ? d : -d }); }
  // 浪尖上抓出去的一撮撮
  for (let i = 0; i < (lite() ? 3 : 7); i++) { const h2 = j => uHash(1090 + i * 4.9 + j), p = (t * (0.07 + 0.03 * h2(1)) + h2(2)) % 1, a = lerp(-1.35, 0.5, h2(3)), X = hx + d * (18 + 40 * h2(4) + 60 * p + 60 * cr), Y = GROUND - h * (0.62 + 0.36 * h2(5)) * grow * (1 - 0.3 * cr) + 46 * p * p; ikStroke(c, ikSpine(X, Y, d > 0 ? a : Math.PI - a, (34 + 60 * h2(6)) * Math.sin(Math.PI * p) + 5, 12 + 7 * h2(7), 1, t, { m: 6, bend: d * 1.9, ph: i }), 1095 + i * 9, { n: 5, tw: 0.6, t, a: Math.sin(Math.PI * p) * (1 - br), side: d }); }
  c.restore();
}
const this_opp = e => e.owner.opp.x;
FXM.dark_kd1 = { cues: [[2, F => { fxGather(() => fxPt(F, 'hdF'), 100, 12, LANG.cast - 3, DKL); fxAdd({ z: -1, life: 34, draw(c, t) { ikPool(c, F.x + F.face * 40, 120 * uOut(t / 8), 61, t, clamp((34 - t) / 12, 0, 1), { lit: 0.4 }); } }); }],
  [LANG.cast - 3, F => { const d = F.face, x = F.x, y = GROUND - 52; fxAdd({ z: 1, life: 20, draw(c, t) { const g = uOut(t / 4); ikStroke(c, ikLine(v => { const a = lerp(2.75, -0.3, v * g), r = 176; return [x + d * (10 + Math.cos(a) * r), Math.min(GROUND + 12, y + Math.sin(a) * r * 0.36), 21 * Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.05 + v * 0.9)), 0.8)]; }, 14), 1130, { n: 13, tw: 0.9, t, br: ikDie(t, 5, 14), hot: Math.max(0, 1 - t / 8), side: d }); } }); }],
  [LANG.cast, F => { const d = F.face, x = F.x + d * 96; fxFloorLight(x, 240, RGB.dark, 0.85, 22); ikBurst(x, GROUND, { n: 7, a: d > 0 ? -0.9 : Math.PI + 0.9, sp: 1.3, v: 21, g: 1.9, W: 22, sd: 1140, life: 28 }); dsGrit(x, 130, 14, 0.9); fxPuff(F.x - d * 20, GROUND - 4, 6, { dir: d > 0 ? Math.PI : 0, spread: 0.35, sp: 2, rgb: '96,66,92', a: 0.4 }); }]] };

// ================= 影遁：人松开成一缕缕墨，被打中就吹散；从他背后浮出来，横着拉开一笔 =================
function ikScatter(S, d) {
  const cv = document.createElement('canvas'), Z = 1.1; cv.width = 300 * Z; cv.height = 330 * Z; const g = cv.getContext('2d'); g.setTransform(Z, 0, 0, Z, (150 - S.x) * Z, (310 - S.y) * Z); uRimAt(g, S, '#4a2a6e', S.x < IK_SUN ? 1.6 : -1.6, -1); drawFighter(g, S, '#08040f');
  const N = lite() ? 20 : 46, H = 320 / N, x = S.x, y = S.y - 310, lf = 30;
  fxAdd({ z: 1, life: lf, draw(c, t) { for (let i = 0; i < N; i++) { const h = j => uHash(1200 + i * 3.7 + j), wv = 0.5 + 0.5 * Math.sin(i * 0.42 + 1), v = Math.max(0, t * 1.3 - 5 * wv - 2 * h(1)), k = 1 - clamp(v / (lf - 11), 0, 1); if (k <= 0) continue; const X = x - 150 - d * (v * (2 + 9 * h(2)) + v * v * 0.16) + 5 * Math.sin(t * 0.4 + i * 0.5) * Math.min(1, v / 3), Y = y + i * H - v * (0.2 + 1.8 * h(3)), sq = 1 - 0.85 * (1 - k); c.globalAlpha = k; c.drawImage(cv, 0, i * H * Z, 300 * Z, (H + 0.6) * Z, X - d * v * 3, Y + H * (1 - sq) / 2, 300 + v * 5, (H + 0.6) * sq); } } });
  fxAdd({ z: 0, life: 36, draw(c, t) { for (let i = 0; i < (lite() ? 7 : 13); i++) { const h = j => uHash(1230 + i * 6.3 + j), u = t - 4 * h(1); if (u <= 0) continue; const dr = q => (1 - Math.pow(0.91, Math.max(0, q))) / 0.09, V = 14 + 20 * h(2), hd = dr(u) * V, tl = dr(u - 7) * V * 0.75, y0 = S.y - 24 - 232 * h(3); ikStroke(c, ikLine(v => { const p = lerp(tl, hd, v); return [x + d * 26 * (h(4) - 0.5) - d * p, Math.min(GROUND + 10, y0 - p * 0.12 * h(5) + (8 + p * 0.09) * Math.sin(p * 0.021 + h(6) * 6 - t * 0.12)), (7 + 11 * h(7)) * Math.sin(Math.PI * (0.12 + v * 0.8))]; }, 12), 1240 + i * 11, { n: 8, tw: i % 2 ? 1 : -1, t, br: ikDie(u, 9, 22) }); } } });
  ikBase(x, 140, 40, 67); dsDrops(x, S.y - 120, 14, d > 0 ? Math.PI : 0, 0.9, 1.1, 0); fxPuff(x, S.y - 110, 7, { rgb: '26,12,48', dir: d > 0 ? Math.PI : 0, spread: 0.8, sp: 2.2, sz: 1.4, a: 0.5, life: 34, up: 0.4 });
}
FXM.dark_kd2 = { cues: [[1, F => { const ser = F.actSerial; fxAdd({ z: -1, life: DUN.parry + 14, draw(c, t) { ikPool(c, F.x, 126 * uOut(t / 6), 71, t, clamp((DUN.parry + 14 - t) / 10, 0, 1), { lit: 0.3 }); } });
  for (const z of [0, 1]) fxAdd({ z, life: 60, p: 0, step(q, dt) { dkFollow(F, ser, q, dt, 8); if (q.p > DUN.parry + 8) q.dead = true; }, draw(c, t, q) {   // 身上一缕缕往外化
    const k = uOut(q.p / 6), br = Math.max(q.off ? ikDie(q.off, 0, 8) : 0, ikDie(q.p, DUN.parry - 3, 11)), d = F.face; if (z) { dkShadow(c, F, F.x, F.y, 1, (0.42 + 0.2 * Math.sin(t * 0.5)) * k * (1 - br), 0); }
    for (let i = z; i < (lite() ? 6 : 10); i += 2) { const h = j => uHash(1260 + i * 5.7 + j), y = F.y - 20 - 24 * i, X = F.x + (h(1) - 0.5) * 54; ikStroke(c, ikSpine(X, y, -Math.PI / 2 - d * (0.7 + 0.5 * h(2)), (76 + 92 * h(3)) * k, 20 + 12 * h(4), 1, t + i * 4, { m: 9, bend: d * (1.6 * h(5) - 0.4), ph: h(6) * 6 }), 1270 + i * 13, { n: 8, tw: 0.9, t, br }); }
  } }); }]] };
FXM.dark_kd2c = { cues: [[1, F => { const x0 = F.x, o = F.opp; let x1 = o.x - o.face * 156; if (x1 < ARENA_L + 10 || x1 > ARENA_R - 10) x1 = o.x + o.face * 156; ikDim(20, 0.5, 5, 8);
  fxAdd({ z: -1, life: 24, draw(c, t) { const g = uOut(t / 5), e = uIn(clamp((t - 6) / 15, 0, 1)); for (let i = 0; i < 3; i++) ikStroke(c, ikLine(v => { const u = lerp(e, g, v); return [lerp(x0, x1, u), GROUND + 4 + i * 5 + 4 * Math.sin(u * 11 + i * 2 - t * 0.4), (12 - 3 * i) * Math.sin(Math.PI * (0.06 + v * 0.88))]; }, 14), 1290 + i * 9, { n: 8, tw: 1, t, flat: 1 }); } }); }],   // 一道墨从地上绕到他背后
  [DUN.out, F => { const x = F.x; ikBase(x, 150, 38, 73); for (let i = 0; i < 3; i++) uSprout(x - F.face * (10 + i * 34), -F.face, 150 - i * 30, 32, 1310 + i * 8, i * 0.7); }],
  [DUN.hit - 3, F => { const d = F.face, x = F.x - d * 70, y = GROUND - 136, L = 560;   // 一笔横：起笔重、中间快、收笔飞白
    for (let i = 0; i < 4; i++) fxAdd({ z: i > 1 ? 1 : 0, life: 40, delay: i * 0.5, draw(c, t) { const g = uOut(t / 5), W = [168, 58, 20, 11][i], oy = [0, -58, 44, 8][i]; ikStroke(c, ikLine(v => { const u = lerp(i > 1 ? 0.24 : 0, 1, v) * g; return [x + d * L * u * (1 + 0.05 * i), y + oy * (1 - 0.4 * u) + 34 * Math.sin(Math.PI * Math.min(1, u * 1.5)) - 215 * u * u + 4 * Math.sin(u * 14 + t * 0.12 + i), W * 0.5 * (0.62 + 0.55 * Math.exp(-u * 7) + 0.3 * Math.sin(u * 5.2 + 0.6)) * Math.pow(Math.min(1, v * 7), 0.7) * Math.pow(1 - Math.pow(v, 6), 0.7)]; }, 18), 1330 + i * 19, { n: [30, 13, 7, 5][i], tw: [0.8, 0.9, -0.6, 0.4][i], t, br: ikDie(t, 12 + i, 24), hot: i < 2 ? Math.max(0, 1 - t / 8) : 0, side: d }); } });
    fxFloorLight(F.x + d * 90, 280, RGB.dark, 0.75, 20); dkFoot(F, 5); }], [DUN.hit, F => { const o = F.opp, d = F.face; if (Math.abs(o.x - F.x) > 320) return; ikPunch(o.x, o.y - 130, 0.12, 13, d * 26, 0); ikLight(o, 24, 0.9, F.x); ikBurst(o.x + d * 16, o.y - 130, { n: 8, a: d > 0 ? -0.1 : Math.PI + 0.1, sp: 1.1, v: 34, g: 0.7, W: 24, sd: 1360, hot: 0.7, life: 32 }); ikQuake(o.x, 0.8); }]] };

// ================= 黑月坠：一笔画出一轮墨月；一刀把它从天上拽下来，砸进地里，翻起一弯朝上的月牙 =================
const IK_MR = 168;
FXM.dark_ka2 = { cues: [[1, F => {
  const ser = F.actSerial, d = F.face, T = YUE.hang; let mx = F.x - d * 14, my = F.y - 128; fxGather(() => fxPt(F, 'hdF'), 130, 16, T - 2, DKL); ikDim(T + 26, 0.46, 8, 12);
  for (const z of [0, 1]) fxAdd({ z, life: 120, p: 0, x: F.x, y: F.y, l: -1, step(q, dt) { const on = dkFollow(F, ser, q, dt, 16); if (on) { q.x = F.x; q.y = F.y; q.l = F.landF; if (q.p < T) { mx = F.x - d * 14; my = F.y - 128; } } if (q.l >= 0 && q.p > q.l + 26) q.dead = true; }, draw(c, t, q) {
    const v = q.p - T, land = q.l >= 0 ? q.p - q.l + 1 : -1, off = q.off ? ikDie(q.off, 0, 16) : 0, a = v < -3 ? lerp(-2.0, -2.45, uOut(q.p / T)) : lerp(-2.45, 1.0, uOut((v + 3) / 4.5)), hx = q.x + d * (v < -3 ? 6 : 26), hy = q.y - (v < -3 ? 178 : 130);
    if (z) {   // 刀：一股拧紧的墨；劈下来时拖出一弯
      const br = Math.max(off, land >= 0 ? ikDie(land, 4, 16) : 0); if (br >= 1 || q.p < 2) return; const g = uOut((q.p - 2) / 7), wa = v > -2 ? clamp((v - 3) / 9, 0, 1) : 0;
      if (v > -2 && wa < 1) ikStroke(c, ikLine(u => { const b = lerp(lerp(-2.45, a, wa * wa), a, u); return [hx + d * Math.cos(b) * 262, Math.min(GROUND + 12, hy + Math.sin(b) * 262), 46 * Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.04 + u * 0.8)), 0.9)]; }, 16), 1400, { n: 18, tw: 0.9, t, br: Math.max(br, wa * 0.8), side: -d, hot: 1 - wa });
      const P = ikSpine(hx, hy, d > 0 ? a : Math.PI - a, 340, 54, g, t, { m: 11, root: 0, ph: 3 }); for (const p of P) p[1] = Math.min(GROUND + 12, p[1]); ikStroke(c, P, 1420, { n: 15, tw: 1.5, t, br, hot: land < 0 ? 0.95 : Math.max(0, 0.95 - land / 6), side: d }); return;
    }
    // 月亮：外面一大圈是毛笔转出来的，里面几层墨在旋
    const g = uOut(q.p / 10), gone = v > 0 ? ikDie(v, 1, 13) : 0, br = Math.max(off, gone); if (br < 1) { const pul = v > 0 ? uIn(clamp(v / 12, 0, 1)) : 0, X = mx + (q.x - mx) * 0.5 * pul, Y = my + (q.y - 100 - my) * 0.5 * pul; c.save(); c.globalAlpha = Math.min(1, q.p / 5) * (1 - br); const sp = smokeSprite('7,3,16'); drawGlow(c, sp, X, Y, 250 * g); drawGlow(c, sp, X + 12, Y - 8, 190 * g); drawGlow(c, sp, X, Y, 170 * g); c.restore();
      const L = lite() ? 5 : 8; for (let i = 0; i < L; i++) { const r = lerp(30, 128, i / (L - 1)) * (0.5 + 0.5 * g), a0 = i * 2.3 + t * (0.1 - i * 0.006); ikStroke(c, ikLine(u => { const b = a0 + u * (3.6 - i * 0.16), rr = r * (1 - 0.16 * u); return [X + d * Math.cos(b) * rr, Y + Math.sin(b) * rr * (1 + 0.7 * pul), (17 + 5 * Math.sin(i * 2)) * Math.sin(Math.PI * (0.08 + u * 0.84))]; }, 13), 1440 + i * 13, { n: 7, tw: 0.7, t, br }); }
      for (let i = 0; i < 2; i++) ikStroke(c, ikLine(u => { const b = -2.5 + i * 0.5 + u * g * (6.1 - i * 1.3), rr = (IK_MR - i * 14) * (1 + 0.045 * Math.sin(b * 3 + t * 0.1) + 0.05 * u) * (0.8 + 0.2 * g); return [X + d * Math.cos(b) * rr, Y + Math.sin(b) * rr * (1 + 0.8 * pul), (i ? 15 : 31) * (0.42 + 0.9 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.1 + u * 0.82)), 1.3))]; }, 30), 1460 + i * 41, { n: i ? 8 : 20, tw: 1.1, t, br, hot: i ? 0 : 0.75 * (1 - Math.abs(clamp(q.p / T, 0, 1) - 0.6)), side: -d }); }
    if (v > 0) { const bs = Math.max(off, land >= 0 ? ikDie(land, 1, 14) : 0); if (bs < 1) for (let i = 0; i < (lite() ? 4 : 7); i++) { const h = j => uHash(1500 + i * 7.1 + j), b = h(1) * TAU, M = [mx + Math.cos(b) * IK_MR * 0.85, my + Math.sin(b) * IK_MR * 0.85], s = clamp((v + 3 - 3 * h(2)) / 5, 0, 1); ikStroke(c, ikLine(u => { const w = u * s, k = 1 - Math.pow(1 - w, 1.7); return [lerp(M[0], q.x - d * 16, k) + 12 * Math.sin(w * 6 + t * 0.3 + i), Math.min(GROUND + 10, lerp(M[1], q.y - 120, w) - d * 0), (7 + 13 * h(3)) * (0.35 + 0.95 * Math.sin(Math.PI * Math.min(0.96, 0.1 + u * 0.8)))]; }, 14), 1510 + i * 15, { n: 9, tw: i % 2 ? 1.4 : -1.4, t: t * 1.5, br: bs, side: i % 2 ? 1 : -1 }); } }   // 月亮的墨被刀拽着往下淌
  } });
}]],
  run(F, M) { if (F.landF < 0 || M.m.l) return; M.m.l = 1; const d = F.face, x = F.x + d * 104; ikPunch(x, GROUND - 130, 0.16, 18, 0, 30); ikLight(F.opp, 28, 0.95, F.x); ikDim(18, 0.4, 1, 14); ikBase(x, 340, 66, 79); ikQuake(x, 1.4, GROUND - 60);
    const cy = GROUND - 262, H = [[1, 300, 118, 0, 2.05, 0], [-1, 300, 112, 0.6, 2.0, 0], [1, 246, 54, 1.8, 1.7, 0], [-1, 252, 50, 2.2, 1.78, 0], [1, 352, 44, 1.2, 1.62, 0], [-1, 346, 46, 1.6, 1.55, 0], [1, 292, 34, 2.6, 1.05, 1], [-1, 290, 34, 3, 1.1, 1]];   // [哪边, 半径, 粗, 晚几帧, 卷到多高, 前后]
    H.forEach(([s, R, W, dl, end, z], i) => { if (lite() && (i === 3 || i === 5)) return; fxAdd({ z, life: 50, delay: dl, draw(c, t) { const g = uOut(t / 5.5) * (1 + 0.03 * Math.sin(t * 0.5) * Math.exp(-t * 0.1)), sag = uIn(clamp((t - 16) / 30, 0, 1)); ikStroke(c, ikLine(v => { const b = Math.PI / 2 - s * v * end * g * (1 - 0.18 * sag), rr = R * (1 + 0.035 * Math.sin(v * 8 + t * 0.2 + i)) * (1 + 0.12 * sag * v); return [x + Math.cos(b) * rr, Math.min(GROUND + 14, cy + Math.sin(b) * rr * 0.93 + 60 * sag * v), W * 0.5 * Math.pow(1 - v, 0.8) * (0.5 + 0.5 * Math.min(1, v * 5)) * (1 + 0.12 * Math.sin(v * 11 + t * 0.25)) + 1]; }, 18), 1600 + i * 23, { n: W > 90 ? 26 : W > 45 ? 13 : 9, tw: (1.3 + 0.2 * i) * s, t: t + i * 3, br: ikDie(t, 15 + dl, 30), hot: W > 40 ? Math.max(0, 1 - t / 10) + 0.3 * Math.max(0, 1 - Math.abs(t - 11) / 4) : 0, side: s }); } }); });
    ikBurst(x, GROUND, { n: 11, a: -Math.PI / 2, sp: 1.5, v: 40, g: 1.7, W: 30, sd: 1700, hot: 0.8, life: 40, k: 8 }); if (game.phase === 'fight') sfx('slam'); } };
