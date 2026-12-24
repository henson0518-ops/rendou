// ================= 暗黑汶帝 · 隔空斩（U）的画法 =================
// 对着空气划一刀 → 对手身边裂开一小道虚空（先细细一条，给人看清楚）→ 慢半拍，影子巨刀从里面冲出来 → 刀缩回去、口子合上
// 打中后再按一次（dark_s1w）：他化成影子踏进去，从同一道口子里走出来。只读对战状态；招式本身在 03l_dark.js（GEKO）
const GK_Y = 104;   // 刀离地多高（和判定那一条对上）
function gkRift(F) {
  const ser = F.actSerial, o = F.opp, m = dkL(F), sd = Math.random() * 900 | 0, S = F.gkS, K = S - GEKO.lock, L0 = GEKO.reach + 14, L1 = GEKO.reach + 94, N = lite() ? 6 : 12; let d = F.gkD;
  const T = { x: F.gkX, g: 0, b: 0, off: 0, st: 0, L: L0, lk: 0, w0: 0 };   // g 口子张多大；lk 停住了没有；b 刀伸出多少；L 刀多长：没砍到人就只到判定那么远，不会看着穿过去却没打中；st 0 还没出刀 / 1 出刀了 / 2 等他走出来
  fxGroundRing(F.gkX, 90, 10, '176,130,255', 0.6);
  for (const z of [0, 1]) fxAdd({ z, life: 200, k: 0, step(q, dt) {
    if (z) return void (q.dead = T.off >= 1); const mine = F.state === 'action' && F.actSerial === ser, f = F.actF; q.k += dt;
    if (mine && T.st === 0) { d = F.gkD; T.x += (F.gkX - T.x) * Math.min(1, 0.75 * dt); }   // 跟着对手走
    if (mine && !T.lk && T.st === 0 && f >= K && !F.gkF) { T.lk = 1; fxShade(T.x, GROUND - 130, 300, 0.45, 16); fxGlowPop(T.x, GROUND - GK_Y - 20, 150, DKL, 0.9, 8, 0); fxGroundRing(T.x, 130, 10, '206,170,255', 0.9); dsGrit(T.x, 110, 14, 0.7); }   // 停住了：口子撑大、闪一下，看到这个就该跳或防
    if (T.lk) T.w0 += dt;
    if (T.st === 0) { if (!mine) { T.off += dt / 5; } else { T.g += ((T.lk ? 0.92 + 0.08 * Math.sin(q.k * 2.4) : q.k < 4 ? 0.62 : 0.4 + 0.06 * Math.sin(q.k * 1.7)) - T.g) * 0.45 * dt; if (f >= S - 1) { T.st = 1; T.t = 0; fxFloorLight(T.x + d * 90, 260, RGB.dark, 0.85, 16); dkShards(T.x + d * 20, GROUND - GK_Y, 10, d > 0 ? 0 : Math.PI, 0.9, 0.9, 0); dsChips(T.x + d * 30, GROUND - GK_Y, 10, d > 0 ? 0 : Math.PI, 0.5, 1); dsGrit(T.x + d * 110, 170, 16, 1.05); } } }
    else {
      T.t += dt; if (F.hitSer === ser || F.actName === 'dark_s1w') T.L += (L1 - T.L) * Math.min(1, 0.7 * dt); const walk = F.actName === 'dark_s1w' && F.state === 'action'; if (walk && T.st === 1) { T.st = 2; T.w = 0; }
      T.b = T.t < 3 ? uOut(T.t / 3) : T.t < 9 && T.st === 1 ? 1 : Math.max(0, T.b - dt / 5); T.g += ((T.st === 2 ? 1.25 : T.t < 9 ? 1.15 : 0.7) - T.g) * 0.45 * dt;
      if (T.st === 2) { T.w += dt; if (F.actF < GEKO.out) T.x += (o.x - d * (GEKO.near + 34) - T.x) * 0.45 * dt; if (T.w > GEKO.out + 5) T.off += dt / 8; } else if (T.t > 15 && !(F.gkT > 0 && gkCan(F))) T.off += dt / 8;
    }
    if (T.off > 0.55 && !T.em) { T.em = 1; dsEmbers(T.x, GROUND - GK_Y - 22, 14, 80); dsHair(T.x, GROUND - GK_Y - 22, d > 0 ? -1.2 : Math.PI + 1.2, 120, { delay: 1 }); }   // 合上以后留一根细线和几点余烬
    if (T.off >= 1 || q.k > 150) q.dead = true;
  }, draw(c, t, q) {
    const al = 1 - T.off, y = GROUND - GK_Y - 22; if (al <= 0.01) return;
    if (!z) {
      c.save(); c.translate(T.x, y); c.scale(d, 1); c.rotate(-1.2); c.globalAlpha = Math.min(1, al * 1.4); dnRift(c, 290 * m, 38 * m, sd, T.g * (1 - uIn(T.off)), t); if (T.lk && T.w0 < 7) dnLine(c, 210 * m * uOut(Math.min(1, T.w0 / 3)), 5 * (1 - T.w0 / 7), 1 - T.w0 / 7); c.restore();
      if (T.g > 0.3 && !lite()) { c.save(); c.translate(T.x, y); c.scale(d, 1); c.rotate(-1.2); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, v0 = ((t * 0.021 + uHash(sd + i * 3.3)) % 1) * 2 - 1, sd2 = sd + i * 7 + (t >> 2); c.beginPath(); for (let j = 0; j <= 5; j++) { const v = v0 + j * 0.055, X = 145 * m * v + 6 * (uHash(sd2 + j + 3) - 0.5), Y = s * (17 * m * T.g * Math.sqrt(Math.max(0, 1 - v * v)) + 4 + 17 * uHash(sd2 + j)); c[j ? 'lineTo' : 'moveTo'](X, Y); } const A = al * T.g * Math.sin(Math.PI * (v0 + 1) / 2); for (const [lw, k, m2] of [[6, `rgb(${DKV})`, 0.5], [2.2, i % 2 ? '#fff' : `rgb(${DKL})`, 1]]) { c.globalAlpha = A * m2; c.strokeStyle = k; c.lineWidth = lw; c.stroke(); } } c.restore(); }   // 口子边上爬的细电丝
      if (T.st === 0) for (let i = 0; i < N; i++) { const h = j => uHash(sd + i * 4.7 + j), v = (t * 0.05 + h(1)) % 1, a = h(2) * TAU, r = 90 * (1 - v), s = 2 + 4 * h(3); c.save(); c.translate(T.x + Math.cos(a) * r, y + Math.sin(a) * r * 1.1); c.rotate(a); c.globalAlpha = al * v * 0.9; c.fillStyle = '#12062a'; c.strokeStyle = `rgb(${DKL})`; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-s * 1.6, 0); c.lineTo(0, -s * 0.6); c.lineTo(s, 0); c.lineTo(0, s * 0.6); c.closePath(); c.fill(); c.stroke(); c.restore(); }   // 碎光往口子里吸：告诉人这里要出事
      return;
    }
    if (T.b > 0.01) { const L = T.L; dnNoHead(c); c.save(); c.beginPath(); c.moveTo(T.x + d * 108, y - 280); c.lineTo(T.x - d * 108, y + 280); c.lineTo(T.x + d * 800, y + 280); c.lineTo(T.x + d * 800, y - 280); c.closePath(); c.clip(); c.globalAlpha = Math.min(1, al * 1.5); dkFine(c, T.x - d * (L * (1 - T.b) + 16), GROUND - GK_Y + 6, d > 0 ? 0.03 : Math.PI - 0.03, L, { hot: 1, th: 0.85 * DK_LEN / L, flip: d < 0, a: 1, gz: 1.5, gl: (T.t - 1) / 9 }); c.restore();
      if (T.t < 9) { c.globalAlpha = al; dkSlit(c, T.x + d * L * 0.5, GROUND - GK_Y + 50, d > 0 ? 0.03 : -0.03, L * 0.56 * T.b, 4 * (1 - T.t / 9), 1 - T.t / 9); } }
  } });
}
function gkCut(F) {   // 他这边：对着空气划出去的那条细线
  const ser = F.actSerial, d = F.face, p = fxPt(F, 'hdF'), x = p[0] + d * 40, y = p[1] - 6; fxGlowPop(p[0] + d * 26, p[1], 50, DKL, 0.7, 9);
  fxAdd({ z: 1, life: 15, draw(c, t) { const u = t / 15; c.translate(x + d * 110, y); c.scale(d, 1); c.rotate(-0.16); dnLine(c, 150, 2.8 * (1 - u), 1 - u * u, -1 + 1.4 * uOut(clamp((t - 5) / 9, 0, 1)), -1 + 2 * uOut(Math.min(1, t / 3))); } });
}
FXM.dark_s1 = { cues: [[1, F => { fxGather(() => fxPt(F, 'hdF'), 100, 14, GEKO.open - 2, DKL); dkPool(() => [F.x], 80, 26, { grow: 6 }); }], [GEKO.open - 1, F => { gkCut(F); dkFoot(F, 4); }]], run(F, M) { if (F.gkS >= 0 && !M.m.r) { M.m.r = 1; gkRift(F); } } };
FXM.dark_s1w = { cues: [[1, F => {
  const x = F.gkX, d = F.face, S = dkSnap(F), sd = 40; dkPool(x, 70, 16, { grow: 3 }); fxPuff(x, F.y - 90, lite() ? 4 : 8, { rgb: '34,18,58', sp: 1.4, a: 0.5 });
  fxAdd({ z: 0, life: 14, draw(c, t) { const u = t / 14, g = Math.sin(Math.PI * Math.min(1, u * 1.1)); dkShadow(c, S, x + d * 10 * u, S.y, 1 - 0.25 * u, 0.85 * (1 - u)); c.save(); c.translate(x + d * 14, F.y - 126); c.scale(d, 1); c.rotate(-1.35); c.globalAlpha = 1 - u * u; dnRift(c, 210, 17, sd, g, t); c.restore(); } });
}], [GEKO.out + 1, F => { const d = F.face; fxGlowPop(F.x - d * 10, F.y - 120, 130, RGB.dark, 0.9, 10, 0); fxPuff(F.x, F.y - 4, lite() ? 3 : 6, { dir: d > 0 ? 0 : Math.PI, spread: 0.4, sp: 2, sz: 0.9, a: 0.45, rgb: '70,52,96' }); dkShards(F.x - d * 20, F.y - 120, 8, d > 0 ? 0 : Math.PI, 1.6, 0.8, 0); }]] };
