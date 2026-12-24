// ================= 暗黑汶帝 · 起跳 / 二段跳 / 落地：影子弹射 =================
// 用户 12-24：上一版（一根根描了亮边的墨）「像贴图」，三种新样子里选了「1 影子弹射」。
// 起跳=影子先吸到脚下，人从影子里弹出去，影子粘着脚被扯长、扯断，下半截塌回地上；
// 二段跳=把自己的影子踩在脚下当台阶，影子被蹬得往下塌，散成烟；落地=影子贴着地冲回脚下，撞在一起再滚开一圈。
// 不像贴图靠四样：没有描边，只有厚薄和受光面；烟尘贴着地的透视滚；先快后慢，各散各的；地上有影有光。
// 烟、尘、丝都在一张小图 fx_jump 里（assets/fx/make/jump_smoke.py 算的），每帧只贴图。只画画面，不碰对战状态。
const JF_SW = 340, JF_SH = 400, JF_SF = 330, JF_SN = [];   // 影子快照的大小，脚底在 (170, 330)
let JF_I = 0;
// 一团烟：k 0 刚冒出来～1 散光，s 哪种样子，rot 转，sx / sy 顺着 rot 拉长压扁
function jfPuff(c, dust, s, k, x, y, r, a, rot, sx, sy) { const im = IMG.fx_jump; if (!im || a <= 0.01 || k >= 1 || r < 2) return; const T = c.getTransform(), p = Math.cos(rot), q = Math.sin(rot); c.transform(p * sx, q * sx, -q * sy, p * sy, x, y); c.globalAlpha = Math.min(1, a); r *= 0.86; c.drawImage(im, (dust ? 384 : 0) + (s & 3) * 96 + 7, Math.min(7, Math.max(0, k) * 8 | 0) * 96 + 7, 82, 82, -r, -r, r * 2, r * 2); c.setTransform(T); }
// 一道丝，从 A 到 B，半宽 w。q：0 飘带，1 / 2 扯长的影子（A 是根）
function jfSilk(c, q, x0, y0, x1, y1, w, a, flip) { const im = IMG.fx_jump, l = Math.hypot(x1 - x0, y1 - y0); if (!im || a <= 0.01 || l < 3) return; const T = c.getTransform(), p = (x1 - x0) / l, s = (y1 - y0) / l; c.transform(p, s, -s * flip, p * flip, x0, y0); c.globalAlpha = Math.min(1, a); c.drawImage(im, q === 1 ? 384 : 0, (q === 2 ? 1032 : 960) + 0.5, 320, 71, 0, -w, l, w * 2); c.setTransform(T); }
// 飞出去的几团烟：各有各的初速，d 每帧剩多少速度，del 晚几帧，st 跑得快时拉长多少
function jfCloud(n, f) { if (lite() || fxBusy()) n = Math.ceil(n * 0.55); const L = []; let life = 0; for (let i = 0; i < n; i++) { const p = f(i); p.s = Math.random() * 4 | 0; life = Math.max(life, p.del + p.life); L.push(p); }
  fxAdd({ z: 0, life, draw(c, t) { for (const p of L) { const u = t - p.del; if (u < 0 || u >= p.life) continue; const k = u / p.life, dk = Math.pow(p.d, u), g = (1 - dk) / (1 - p.d), st = 1 + p.st * Math.min(2.2, dk * Math.hypot(p.vx, p.vy) * 0.09); jfPuff(c, 0, p.s, 0.04 + 0.96 * Math.pow(k, 0.8), p.x + p.vx * g, p.y + p.vy * g, lerp(p.r0, p.r1, uOut(k * 1.15)), p.a * Math.min(1, (u + 0.6) / 1.6) * (1 - k * k * k), Math.atan2(p.vy, p.vx), st, 1 / Math.sqrt(st)); } } }); }
// 贴着地滚出去的一圈：远的半圈在人后面，近的在前面、淡一点，身体不会被挡
function jfRoll(dust, x, y, o) { const n = Math.ceil(o.n * (lite() || fxBusy() ? 0.55 : 0.8)), sd = Math.random() * 90, L = []; for (let i = 0; i < n; i++) { const h = j => uHash(sd + i * 7.3 + j), a = (i + 0.7 * h(1)) / n * TAU; L.push({ ca: Math.cos(a), sa: Math.sin(a), R: o.R * (0.72 + 0.45 * h(2)), sz: o.sz * (0.7 + 0.6 * h(3)), lf: o.life * (0.72 + 0.28 * h(4)), up: o.up * (0.4 + h(5)), s: h(6) * 4 | 0, r: h(7) * TAU }); } L.sort((p, q) => p.sa - q.sa);
  for (const z of [0, 1]) fxAdd({ z, life: o.life, delay: o.delay, draw(c, t) { for (const p of L) { if (p.sa > 0.25 !== (z === 1) || t >= p.lf) continue; const k = t / p.lf, g = 1 - Math.pow(1 - Math.min(1, k * 1.1), 3.2), r = lerp(o.r0, p.R, g), sz = p.sz * (0.42 + 0.75 * uOut(k * 1.2)); jfPuff(c, dust, p.s, 0.06 + 0.9 * k, x + p.ca * r + (o.vx || 0) * t, y + p.sa * r * 0.2 - sz * 0.35 - p.up * uOut(k), sz * (1 + 0.16 * p.sa), o.a * (z ? 0.72 : 1) * Math.min(1, (t + 0.8) / 1.5) * Math.pow(1 - k, 0.75), p.r + (p.ca < 0 ? -1.5 : 1.5) * g, 1.15, 0.9); } } }); }
// 地面上：r0 → r1 冲开（或收回）的一圈；暗下去的一块；人后面一层软光，影子在黑房子前面才看得见
const jfRing = (x, r0, r1, life, a, o = {}) => fxAdd({ z: -1, life, delay: o.delay, rt: Math.random() * TAU, draw(c, t, q) { const im = IMG.fx_jump, k = t / life, r = lerp(r0, r1, uOut(Math.min(1, k * 1.25))); if (!im) return; c.translate(x + (o.vx || 0) * t, GROUND + 8); c.scale(1, 0.2); c.rotate(q.rt); c.globalAlpha = a * Math.min(1, (t + 1) / 2) * Math.pow(1 - k, 0.9); c.drawImage(im, Math.min(3, k * 4 | 0) * 192, 768, 192, 192, -r, -r, r * 2, r * 2); } });
const jfDark = (x, R, a, life, f) => fxAdd({ z: -1, life, draw(c, t) { c.globalAlpha = a * Math.min(1, (t + 1) / 2) * Math.pow(1 - t / life, 0.8); c.translate(x, GROUND + 8); c.scale(1, 0.17); drawGlow(c, smokeSprite('8,4,16'), R * 0.3, R * 0.3, R * 1.45 * f(t)); } });
const jfBack = (x, y, R, sy, a, life) => fxAdd({ z: 0, life, draw(c, t) { fxGlow(c, x, y, R * (0.6 + 0.4 * uOut(t / 5)), RGB.dark, a * Math.min(1, (t + 0.5) / 1.5) * Math.pow(1 - t / life, 1.4), sy); } });
// 他自己的影子：第一次画时照现在的姿势存一小张（几张轮着用），放大画边就是软的；散的时候用烟的样子一口口啃掉
function jfSnap(F) { const Z = 0.36, i = JF_I = (JF_I + 1) % 6, w = Math.round(JF_SW * Z), h = Math.round(JF_SH * Z), cv = JF_SN[i] || (JF_SN[i] = document.createElement('canvas')); if (cv.width !== w) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.setTransform(Z, 0, 0, Z, (170 - F.x) * Z, (JF_SF - F.y) * Z); drawFighter(g, F, '#120a22'); return cv; }
function jfBite(cv, low) { const g = cv.getContext('2d'), Z = cv.width / JF_SW; g.setTransform(Z, 0, 0, Z, 0, 0); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2; i++) jfPuff(g, 0, Math.random() * 4 | 0, 0.25, fxRnd(90, 250), lerp(60, 350, Math.pow(Math.random(), low ? 0.6 : 1.4)), fxRnd(34, 70), 0.85, Math.random() * TAU, 1, 1); g.globalCompositeOperation = 'source-over'; }
// f(t) 给 [x, 脚底 y, 宽, 高]
function jfShade(F, life, t0, low, f) { fxAdd({ z: 0, life, step(q) { if (q.cv && q.t > t0) jfBite(q.cv, low); }, draw(c, t, q) { if (!q.cv) q.cv = jfSnap(F); const [x, y, w, h] = f(t, uOut(t / 7)), u = t / life; c.globalAlpha = 0.95 * (1 - u * u * u); c.drawImage(q.cv, x - w / 2, y - h * JF_SF / JF_SH, w, h); } }); }

function dkJump(F, x, y, air) {
  const hot = F.maskT > 0, m = hot ? 1.18 : 1, dir = Math.abs(F.vx) > 1 ? sgn(F.vx) : 0; if (air) { dkStep(F, x, y, dir, m, hot); return; }
  jfBack(x, GROUND - 24, 150 * m, 0.7, hot ? 0.8 : 0.6, 18); jfBack(x + dir * 14, GROUND - 95, 125 * m, 1, hot ? 0.75 : 0.55, 22);
  // 影子先被吸到脚下，再跟着人站起来
  jfDark(x, 120 * m, 0.95, 28, t => 1.2 - 0.65 * uOut(t / 5) + 0.4 * uOut((t - 9) / 9)); jfRing(x, 185 * m, 60, 9, 0.9);
  jfShade(F, 15, 4, true, (t, g) => [x + dir * 8 * g, GROUND + 8, 340 * (1.04 - 0.24 * g), 400 * (0.9 + 0.24 * g)]);
  // 粘在两只脚上的影子：下宽上窄，像扯开的湿布；第 T 帧断开，上半截跟着脚走、越来越细，下半截塌回去
  const T = 9; for (const [l, s, W, f] of [['hip', 0, 62, 1], ['ftF', 1, 44, -1], ['ftB', -1, 40, 1]]) fxAdd({ z: 0, life: 26, draw(c, t, q) {
    if (t <= T + 8 && !F.hidden) { const p = s ? fxPt(F, l) : [F.x - F.face * 4, F.y - 34]; q.e = [p[0], p[1] + 8]; } if (!q.e) return;
    const [ex, ey] = q.e, bx = x + s * 15, by = GROUND + 13, H = by - ey, u = clamp((t - T) / 17, 0, 1), w = m * W * (1.05 - 0.35 * clamp(H / 170, 0, 1)), i = s ? 2 : 1; if (H < 12 || u >= 1) return;
    if (!u) { jfSilk(c, i, bx, by, ex, ey, w, 1, f); if (s >= 0) jfSilk(c, 3 - i, bx - s * 8, by, ex + 3, ey + 14, w * 0.7, 0.8, -f); return; }
    const up = 1 - uOut(u * 1.8), dn = 1 - uOut(u * 1.25); if (up > 0.04) jfSilk(c, 0, lerp(ex, bx, 0.62 * up), lerp(ey, by, 0.62 * up), ex, ey, w * 0.5 * (0.4 + 0.6 * up), up * 2, f); if (dn > 0.04) jfSilk(c, i, bx, by, lerp(bx, ex, 0.5 * dn) + 10 * u * f, by - H * 0.62 * dn, w * (1 + 0.5 * u), dn * 1.8, f);
  } });
  jfRoll(0, x, GROUND + 8, { n: hot ? 15 : 12, r0: 16, R: 92 * m, sz: 44 * m, life: 27, a: 0.85, up: 12 });
  jfCloud(5, i => ({ del: 3 + i * 1.6, x: x + fxRnd(-12, 12) + dir * i * 5, y: GROUND - 34 - i * 27, vx: fxRnd(-1, 1), vy: -3, d: 0.9, r0: 16, r1: fxRnd(30, 42), life: 16, a: 0.7, st: 0.5 }));
  jfRoll(1, x, GROUND + 9, { n: 9, r0: 70, R: 150 * m, sz: 34, life: 22, a: 0.4, up: 6, delay: 3 }); fxFloorLight(x, 170 * m, RGB.dark, hot ? 0.8 : 0.5, 14);
}
// 二段跳：把自己的影子踩在脚下当台阶
function dkStep(F, x, y, dir, m, hot) {
  jfBack(x, y + 20, 165 * m, 0.7, hot ? 0.95 : 0.8, 18); jfShade(F, 17, 3, false, (t, g) => [x - dir * 16 * g, y + 6 + 96 * g + t * t * 0.1, 340 * (1 + 0.2 * g), 400 * (1 - 0.4 * g)]);
  const T = 6; for (const [l, W, f] of [['ftF', 26, 1], ['ftB', 20, -1]]) fxAdd({ z: 0, life: 17, draw(c, t, q) { if (t <= T + 5 && !F.hidden) { const p = fxPt(F, l); q.e = [p[0], p[1] + 5]; } if (!q.e) return; const u = clamp((t - T) / 10, 0, 1), k = 1 - uOut(u); if (k < 0.04) return; jfSilk(c, u ? 0 : f > 0 ? 1 : 2, lerp(q.e[0], x + f * 10, k), lerp(q.e[1], y - 30 + 80 * uOut(t / 8), k), q.e[0], q.e[1], m * W * (u ? 0.5 * k + 0.15 : 1), k * 1.6, f); } });
  jfCloud(hot ? 14 : 11, i => { const a = Math.PI / 2 + fxRnd(-1, 1) * 0.9 + dir * 0.35, v = fxRnd(4, 11) * m; return { del: i * 0.3, x: x + fxRnd(-26, 26), y: y - 10 + fxRnd(-20, 10), vx: Math.cos(a) * v * 1.2, vy: Math.sin(a) * v, d: 0.87, r0: 18, r1: fxRnd(34, 54) * m, life: fxRnd(16, 25), a: 0.8, st: 0.5 }; });
  const h = clamp(1 - (GROUND - y) / 420, 0.25, 1); jfRing(x, 30, 150 * m, 18, 0.7 * h, { delay: 3 }); jfDark(x, 90, 0.6 * h, 16, () => 1);   // 正下方的地面也动一下，越高越淡
}
// 落地：影子冲回脚下，撞在一起，再滚开一圈；往前落时整圈往前推
function dkLand(F, x) {
  const hot = F.maskT > 0, m = hot ? 1.18 : 1, vx = clamp(F.vx * 0.4, -2.5, 2.5);
  jfBack(x, GROUND - 8, 210 * m, 0.42, hot ? 0.95 : 0.75, 20); jfDark(x, 165 * m, 0.95, 30, t => 0.45 + 0.6 * uOut(t / 8)); jfRing(x, 230 * m, 80, 6, 0.8); jfRing(x, 40, 215 * m, 22, 1, { vx: vx * 0.3 });
  jfRoll(0, x, GROUND + 9, { n: hot ? 21 : 17, r0: 22, R: 138 * m, sz: 50 * m, life: 30, a: 0.88, up: 16, vx }); jfRoll(1, x, GROUND + 10, { n: 12, r0: 90, R: 210 * m, sz: 38, life: 25, a: 0.42, up: 8, vx, delay: 3 });
  fxFloorLight(x, 210 * m, RGB.dark, hot ? 0.85 : 0.55, 16);
}
