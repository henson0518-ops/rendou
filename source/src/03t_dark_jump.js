// ================= 暗黑汶帝 · 活的墨影（三）：起跳 / 二段跳 / 落地 =================
// 用户 12-23：「跳跃特效呢」。跳得多，所以比技能轻：墨细、时间短、压在人后面，三个样子一眼分得开——
// 起跳=脚把影子里的墨扯起来，拉成两根丝，拉断了弹回去；二段跳=在空中踩开一小片墨，往两边溅、往下滴；
// 落地=墨贴着地往两边泼出去，前头卷一下就散。戴口罩时多一根墨、多一点光。只画画面，不碰对战状态。

// 脚后面拖着的墨丝：记住脚走过的地方，越旧越细，松劲了散开。只跟着这一跳
function dkFootInk(F, foot, W, n, life, sd) {
  const H = []; fxAdd({ z: 0, life: n + life, step(q, dt) { if (F.hidden) q.dead = true; if (q.end === undefined) { const p = fxPt(F, foot), l = H[H.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 5) H.push([p[0], p[1] + 6]); if (H.length > 11) H.shift(); if (F.state !== 'air') q.end = 0; } if (q.end !== undefined || q.t > n) q.end = (q.end || 0) + dt; }, draw(c, t, q) {
    if (H.length < 3) return; const br = q.end ? ikDie(q.end, 0, life) : 0, m = H.length - 1; if (br >= 0.8) return;
    c.save(); ikStroke(c, ikLine(v => { const f = v * m, i = Math.min(m - 1, Math.floor(f)), u = f - i, a = H[i], b = H[i + 1]; return [lerp(a[0], b[0], u) + (1 - v) * 7 * Math.sin(v * 6 - t * 0.4 + sd), lerp(a[1], b[1], u) + (1 - v) * t * 0.5, W * Math.pow(0.12 + 0.88 * v, 1.2) * (v > 0.94 ? 0.7 : 1)]; }, 10), sd, { n: 6, tw: 0.7, t, br, soft: 1 }); c.restore();
  } });
}
// 墨后面一层很软的紫光：背景是黑房子时，墨的样子才看得出来
const dkBack = (x, y, R, sy, a, life) => fxAdd({ z: -1, life, draw(c, t) { fxGlow(c, x, y, R * (0.5 + 0.5 * uOut(t / 5)), RGB.dark, a * clamp(t / 1.5, 0, 1) * Math.pow(1 - t / life, 1.2), sy); } });
function dkJump(F, x, y, air) {
  const hot = F.maskT > 0, sd = Math.random() * 60, dir = Math.abs(F.vx) > 1 ? sgn(F.vx) : 0;
  if (air) { dkSkip(F, x, y + 6, dir, hot, sd); return; }
  // 地上那摊影子：先被扯得一缩，再慢慢淡掉
  fxAdd({ z: -1, life: 26, draw(c, t) { ikPool(c, x, (74 - 34 * uOut(t / 7)) * (0.7 + 0.3 * uOut(t / 2)), sd, t, clamp((26 - t) / 15, 0, 1), { lit: (hot ? 0.8 : 0.45) * Math.max(0, 1 - t / 9) }); } });
  // 被脚扯起来的墨：下头连着影子，上头粘着脚；拉到头就从中间断，断口弹回地上
  const T = 8; [['ftF', 1, 20], ['ftB', -1, 15]].concat(hot ? [['hip', 0, 11]] : []).forEach(([l, s, W], i) => fxAdd({ z: 0, life: 25, step(q) { if (q.t <= T && !F.hidden) { const p = l === 'hip' ? [F.x - F.face * 10, F.y - 40] : fxPt(F, l); q.e = [p[0], p[1] + 8]; } }, draw(c, t, q) {
    if (!q.e) return; const u = clamp((t - T) / 15, 0, 1), bx = x + s * 20 - dir * 4, top = [lerp(q.e[0], bx + dir * 26 + s * 10, uIn(u)), lerp(q.e[1], GROUND + 6, u * u)], h = GROUND + 10 - top[1]; if (h < 24) return; const thin = clamp(h / 260, 0, 0.72);
    ikStroke(c, ikLine(v => { const e = v * v * (3 - 2 * v); return [lerp(bx, top[0], e) + s * 15 * Math.sin(Math.PI * v) * (1 - u) + 5 * Math.sin(v * 8 - t * 0.6 + i * 2) * v, lerp(GROUND + 10, top[1], v), W * (1.15 * Math.pow(1 - v, 2.2) + (1 - thin) * 0.55 + 0.25 * Math.pow(v, 6)) * (1 - 0.5 * u)]; }, 11), sd + i * 23, { n: i ? 7 : 9, tw: i % 2 ? -1.1 : 1.1, t, br: ikDie(t, T, 16), hot: (hot ? 1 : 0.75) * Math.max(0, 1 - t / 10), side: s || 1, soft: 1 });
  } }));
  dkBack(x, GROUND - 46, 120, 0.85, hot ? 0.85 : 0.65, 20);
  // 影子边上翻起来的一小圈，矮，往外歪
  if (!lite()) ikBurst(x, GROUND + 6, { n: hot ? 7 : 5, a: -Math.PI / 2, sp: 2.2, v: hot ? 19 : 15, g: 1.4, W: 18, soft: 1, sd: sd + 90, hot: hot ? 0.6 : 0.2, life: 24, delay: 1, k: 6 });
  dsDrops(x, GROUND - 10, hot ? 9 : 6, -Math.PI / 2, 0.8, 0.75, 0); for (const s of [0, Math.PI]) fxPuff(x + (s ? -14 : 14), GROUND - 3, 3, { dir: s, spread: 0.3, sp: 1.7, sz: 0.8, a: 0.34, rgb: '96,66,92', life: 24 }); fxFloorLight(x, 170, RGB.dark, hot ? 0.6 : 0.4, 14);
  dkFootInk(F, 'ftF', hot ? 8 : 6.5, 15, 12, sd + 7);
}
// 二段跳：像踩在水面上，一笔墨绕着脚底甩成一圈往外荡，圈断开、往下坠；另一股被蹬到身后，往下滴
function dkSkip(F, x, y, dir, hot, sd) {
  const R = hot ? 112 : 94, b = dir ? -dir : sd < 30 ? 1 : -1, tilt = b * 0.16;
  dkBack(x, y + 10, hot ? 170 : 145, 0.5, hot ? 1 : 0.85, 19);
  // 一笔圈：从身后起笔，绕过前面收笔，头粗尾细；近的半圈压得低一点
  for (let i = 0; i < (hot && !lite() ? 2 : 1); i++) fxAdd({ z: 0, life: 21, delay: i * 1.5, draw(c, t) { const g = uOut(t / 6.5), sw = uOut(t / 5), r = R * (0.3 + 0.7 * g) * (1 - i * 0.34), a0 = i ? 2.2 : -0.5; ikStroke(c, ikLine(v => { const a = a0 + v * 5.3 * sw, X = Math.cos(a) * b * r, Y = Math.sin(a) * r * 0.27; return [x + b * 6 + X, y + 4 + Y + X * tilt + t * t * 0.05 + 4 * Math.sin(v * 13 + t * 0.35), (i ? 7 : 15) * Math.pow(Math.sin(Math.PI * Math.min(0.99, 0.1 + v * 0.88)), 0.7) * (0.6 + 0.55 * Math.max(0, Math.sin(a))) * (1 - 0.3 * g)]; }, 20), sd + i * 41, { n: i ? 6 : 10, tw: 1.4, t, br: ikDie(t, 6, 15), hot: (hot ? 1 : 0.85) * Math.max(0, 1 - t / 12), side: b, soft: 1 }); } });
  // 蹬出去的墨：往身后斜下方甩，拉成长尾巴
  ikBurst(x + b * 14, y + 10, { n: hot ? 5 : 4, a: Math.PI / 2 - b * 0.8, sp: 1.1, v: hot ? 13 : 11, g: 0.45, W: 17, soft: 1, sd: sd + 60, hot: 0, life: 23, k: 6, cu: 0.25 });
  dsDrops(x, y + 6, hot ? 10 : 7, Math.PI / 2 - b * 0.5, 0.9, 0.75, 0);
  dkFootInk(F, 'ftF', hot ? 8 : 6.5, 10, 9, sd + 7); if (hot) dkFootInk(F, 'ftB', 5.5, 8, 9, sd + 17);
}
// 落地：墨从脚下被压出去，贴着地往两边泼，前头卷起来一下就散；往前落时，前面那边泼得远
function dkLand(F, x) {
  const hot = F.maskT > 0, sd = Math.random() * 60, v0 = clamp(F.vx * 0.12, -0.35, 0.35);
  fxAdd({ z: -1, life: 30, draw(c, t) { ikPool(c, x, (hot ? 112 : 96) * uOut(t / 6), sd, t, clamp((30 - t) / 20, 0, 1), { lit: (hot ? 0.9 : 0.5) * Math.max(0, 1 - t / 10) }); } });
  for (const s of [-1, 1]) for (let i = 0; i < (lite() ? 2 : hot ? 4 : 3); i++) { const h = uHash(sd + i * 3.1 + s * 7), far = [190, 132, 84, 236][i] * (0.86 + 0.28 * h) * (hot ? 1.08 : 1) * (1 + s * v0), W = [20, 17, 14, 10][i], H = [13, 30, 44, 6][i] * (0.75 + 0.5 * uHash(sd + i * 5 + s)); fxAdd({ z: i === 1 ? 1 : 0, life: 25, delay: i * 0.6, draw(c, t) {
    const g = uOut(t / 9), tail = 0.62 * uOut((t - 5) / 14), up = H * Math.sin(Math.PI * clamp(0.12 + t / 17, 0, 1)); ikStroke(c, ikLine(v => { const r = lerp(tail, 1, v) * far * g, cu = clamp((v - 0.6) / 0.4, 0, 1); return [x + s * (8 + r - 15 * cu * cu * cu * g * (i === 1 ? 1 : 0.3)), GROUND + 10 + i * 2.5 - up * Math.pow(v, 1.9) + 3.5 * Math.sin(v * 7 + i * 2 - t * 0.5) * v, W * 0.6 * Math.pow(Math.sin(Math.PI * Math.min(0.99, 0.3 + v * 0.69)), 0.85) * (1 - 0.45 * uOut(t / 16))]; }, 12), sd + i * 19 + (s > 0 ? 7 : 0), { n: [9, 8, 6, 5][i], tw: s * 0.9, t, br: ikDie(t, 8, 16), hot: (hot ? 0.9 : 0.6) * Math.max(0, 1 - t / 10), side: -s, soft: 1 });
  } }); }
  dkBack(x, GROUND + 2, hot ? 220 : 185, 0.26, hot ? 0.9 : 0.7, 20);
  for (const s of [0, Math.PI]) { fxPuff(x + (s ? -26 : 26), GROUND - 3, 4, { dir: s, spread: 0.22, sp: 2.2, sz: 0.95, a: 0.38, rgb: '96,66,92', life: 28 }); dsDrops(x + (s ? -20 : 20), GROUND - 6, hot ? 6 : 4, s ? Math.PI + 0.45 : -0.45, 0.6, 0.75, 0); } fxFloorLight(x, 200, RGB.dark, hot ? 0.65 : 0.45, 16);
}
