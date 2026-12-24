// ================= 隆帝的火（纯画面） =================
// 每招一个形状，但都是火自己烧出来的：烈焰拳风＝火凤凰，隆帝连拳＝一只只挂在空中的火拳最后一起砸上去，升龙炎拳＝火龙卷，流星火踵＝流星，火焰地雷＝地底的熔岩。
// 附身以后，身后站着一个火拳王，跟着他慢半拍打同一拳。
// 形状来自 assets/fx/make/flame.py：把形状当燃料丢进风里烧，每帧都不同、边是撕开的；这里管它从哪只手长出来、什么时候散、照亮谁。
const bz = F => F.boxT > 0 ? 'crim' : 'burn';
// 火星：从一块地方不断飘出来
function bzEmbers(c, x, y, w, h, t, n, k, dx, dy, crim) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let i = 0; i < (lite() ? n >> 1 : n); i++) { const u = (t * (0.035 + 0.03 * uHash(i * 3)) + uHash(i)) % 1, r = uHash(i + 31 + Math.floor(t * 0.05 + uHash(i)) * 7), X = x + (r - 0.5) * w + dx * u + Math.sin(t * 0.3 + i) * 6 * u, Y = y + (uHash(i * 5 + r) - 0.5) * h + dy * u; c.globalAlpha = k * (1 - u) * 0.95; c.strokeStyle = u < 0.35 ? '#fff0c0' : crim ? '#ff5a30' : '#ff9a3a'; c.lineWidth = 2.6 * (1 - u) + 0.6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - dx * 0.07, Y - dy * 0.07); c.stroke(); } c.restore(); }
// 一段火的形状：pos(t) → [x, y, 宽, 旋转]，fr(t) → 第几帧，al(t) → 浓淡
function bzSeq(name, tint, pos, fr, life, o = {}) {
  const S = FB[name]; return fxAdd({ z: o.z === undefined ? 0 : o.z, life, delay: o.delay, step: o.step, draw(c, t, q) {
    const P = pos(t), i = fr(t); if (!P || i < 0 || (!S.loop && i >= S.n)) return; const a = o.al ? o.al(t) : 1, w = P[2], h = w * S.h / S.w * (P[4] || 1), f = o.face || 1, m = { ax: o.ax === undefined ? 0.5 : o.ax, ay: o.ay === undefined ? 0.5 : o.ay, tint, flip: f < 0, rot: P[3] || 0, a };
    if (o.dark) { c.globalAlpha = 0.55 * a; drawGlow(c, smokeSprite('24,4,10'), P[0] + (o.gx || 0) * f * w, P[1] + (o.gy || 0) * h, w * 0.5); c.globalAlpha = 1; }
    if (o.glow) fxGlow(c, P[0] + (o.gx || 0) * f * w, P[1] + (o.gy || 0) * h, w * 0.62, tint === 'crim' ? RGB.crim : '255,140,50', o.glow * a);
    fbDraw(c, name, i, P[0], P[1], w, h, m); if (o.hot && !lite()) fbDraw(c, name, i, P[0], P[1], w, h, Object.assign({}, m, { a: a * o.hot, add: 1 }));
    if (o.ember) bzEmbers(c, P[0] + (o.gx || 0) * f * w, P[1] + (o.gy || 0) * h, w * 0.7, h * 0.6, t + (q.seed || 0), o.ember, a, (o.ex || 0) * f, o.ey === undefined ? -70 : o.ey, tint === 'crim');
  } });
}
// 身后的火拳王：整个人是真的火在烧。起手比他慢半拍，打完被自己的风吹散。h 多高；hit 他打出去那一下是第几格（t）
function bzKing(F, pose, h, hit, o = {}) {
  const d = F.face, ser = F.actSerial, st = { x: F.x, y: F.y }, hold = o.hold || 10, life = hit + hold + 16, w = h * 1.17; fxShade(F.x - d * 20, F.y - 190, h * 0.75, 0.6, hit + 16); fxFloorLight(F.x - d * 30, h * 0.6, RGB.crim, 0.8, life);
  return bzSeq(pose, 'crim', t => { if (F.actSerial === ser && t < hit + 3) { st.x = F.x; st.y = F.y; } const p = t < hit ? 0 : Math.max(0, 1 - (t - hit) / 6); return [st.x - d * ((o.back === undefined ? 50 : o.back) - 30 * uIn(clamp(t / hit, 0, 1)) - p * 12), st.y - 34 + (o.dy || 0), w * (1 + p * 0.03), (o.rot || 0) * d]; },
    t => t < hit ? 2.6 * Math.pow(t / hit, 1.3) : t < hit + hold ? 2.6 + 2.6 * (t - hit) / hold : 5.2 + (t - hit - hold) / 16 * 3.7, life, { face: d, ax: 0.42, ay: 0.95, glow: 0.45, ember: 14, gy: -0.5, ey: -130, dark: !lite(), al: t => Math.min(1, (t + 1) / 4) });
}
// 飞出去的火拳：从 (x, y) 往 a 方向冲 L 远
function bzFist(x, y, a, L, w, life, tint, o = {}) { const c0 = Math.cos(a), s0 = Math.sin(a), f = c0 < 0 ? -1 : 1; return bzSeq('ffist', tint, t => { const u = uOut(Math.min(1, t / (o.go || life))) * L; return [x + c0 * u, y + s0 * u, w * (0.75 + 0.25 * Math.min(1, t / 3)), Math.atan2(s0 * f, c0 * f)]; }, t => t * 0.6 + (o.ph || 0), life, { face: f, ax: 0.90, ay: 0.48, z: o.z, delay: o.delay, glow: o.glow === undefined ? 0.35 : o.glow, al: t => Math.min(1, t / 1.5) * (1 - uIn(clamp((t - life * 0.5) / (life * 0.5), 0, 1))) }); }
// 熔岩坑：地裂开、烧红、鼓泡，再结成黑壳
function bzLava(x, w, life, o = {}) { fxAdd({ z: -1, life, delay: o.delay, draw(c, t) { const i = t < 14 ? t / 14 * 4 : 4 + (t - 14) / (life - 14) * 5.9, k = 1 - uIn(clamp((t - life + 14) / 14, 0, 1)); fbDraw(c, 'lava', i, x, GROUND + 7, w, w * 0.25, { tint: 'burn', a: k }); c.globalCompositeOperation = 'lighter'; if (!lite()) fbDraw(c, 'lava', i, x, GROUND + 7, w, w * 0.25, { tint: 'burn', a: 0.35 * k }); c.globalCompositeOperation = 'source-over'; } }); fxFloorLight(x, w * 0.8, RGB.fire, 0.8, life * 0.7); fxAdd({ z: 1, life, draw(c, t) { bzEmbers(c, x, GROUND - 4, w * 0.7, 8, t, 12, 1 - t / life, 0, -110); } }); }
// 熔岩块：带着火尾巴抛出去
function bzBlobs(x, n, sp) { for (let i = 0; i < (lite() ? Math.ceil(n / 2) : n); i++) { const vx = fxRnd(-1, 1) * 5.5 * sp, vy = -fxRnd(8, 15) * sp, r = fxRnd(4, 9); const X = t => x + vx * t, Y = t => GROUND - 6 + vy * t + 0.42 * t * t; fxAdd({ z: i % 2, life: 46, draw(c, t) { const y = Y(t); if (y > GROUND + 2) return; for (let j = 5; j >= 0; j--) { const u = Math.max(0, t - j * 1.1); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - j / 6) * 0.8; c.fillStyle = j < 1 ? '#fff2c4' : j < 3 ? '#ffb040' : '#e2400e'; c.beginPath(); c.ellipse(X(u), Y(u), r * (1 - j * 0.12), r * (1 - j * 0.12) * 0.86, 0, 0, TAU); c.fill(); } } }); } }

// ---------- 烈焰拳风：火从拳头里挣出来，展开翅膀，变成一只火凤凰 ----------
function drawPhx(c, x, y, dir, t, w, k, rot = 0) {
  const op = uOut(Math.min(1, (t + 1) / 8)); c.save(); c.globalAlpha = 0.6 * k; drawGlow(c, smokeSprite('24,4,10'), x - dir * w * 0.42, y, w * 0.5); c.globalAlpha = 1;
  fxGlow(c, x - dir * w * 0.3, y, w * 0.8, '255,120,36', 0.38 * k); fxGlow(c, x - dir * w * 0.2, GROUND + 6, w * 0.8, '255,120,40', 0.55 * k, 0.16);
  const o = { ax: 0.93, ay: 0.46, tint: 'burn', flip: dir < 0, rot, a: k }, i = t * 0.52; fbDraw(c, 'phx', i, x, y, w * (0.6 + 0.4 * op), w * 0.88 * (0.30 + 0.70 * op), o); if (!lite()) fbDraw(c, 'phx', i, x, y, w * (0.6 + 0.4 * op), w * 0.88 * (0.30 + 0.70 * op), Object.assign({}, o, { a: 0.10 * k, add: 1 }));
  bzEmbers(c, x - dir * w * 0.5, y, w * 0.7, w * 0.5, t, 18, k, -dir * 130, -30); c.restore();
}
FlameWave.prototype.draw = function (ctx) { const w = clamp(46 + 13.4 * this.t, 74, 290);   // 飞多远长多大：翅膀始终在他身前，不挡脸
  drawPhx(ctx, this.x + this.dir * 34, this.y - 4 + 5 * Math.sin(this.t * 0.4), this.dir, this.t, w, 1); };
function fxPhxOut(x, y, dir, t0) {   // 穿过对手，拐上天，越飞越散
  fxAdd({ z: 0, life: 34, draw(c, t) { const u = t / 34, a = -1.25 * uOut(Math.min(1, t / 20)), X = x + dir * (40 + 250 * Math.sin(Math.min(1.57, u * 2.2))), Y = y - 330 * u * u - 20 * u; drawPhx(c, X, Y, dir, t0 + t * 1.3, 280 + 90 * u, 1 - uIn(clamp((t - 12) / 22, 0, 1)), a * dir * 0.75); } });
  fxAdd({ z: 1, life: 44, draw(c, t) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (lite() ? 6 : 14); i++) { const r = uHash(i * 3.3), s = uHash(i * 7.1), u = clamp((t - r * 8) / 34, 0, 1); if (u <= 0 || u >= 1) continue; const X = x + dir * (30 + 240 * r * uOut(u)) + Math.sin(t * 0.2 + i * 2) * 16, Y = y - 150 * s * uOut(u) + 130 * u * u, an = Math.sin(t * 0.17 + i) * 0.9 + dir * 0.6; uFlame(c, X, Y, 30 + 20 * s, t * 0.8 + i * 4, { rot: an, a: (1 - u) * 0.9, wide: 0.7 }); } } });   // 掉下来的火羽毛
}
FXM.red_s1 = {
  cues: [[1, F => { fxGather(() => fxPt(F, 'hdF'), 130, 24, 10, '255,184,96'); fxGather(() => fxPt(F, 'hdF'), 60, 10, 10, '255,236,190'); fxShade(F.x + F.face * 40, F.y - 130, 300, 0.45, 24);
      const d = F.face; fxAdd({ z: 0, life: 11, draw(c, t) { const q = fxPt(F, 'hdF'), k = t / 11; for (let i = 0; i < 5; i++) uFlame(c, q[0], q[1], 50 + 70 * k * (0.7 + 0.5 * uHash(i)), t * 0.9 + i * 5, { rot: -d * 1.2 + (i - 2) * 0.42, a: k, wide: 1.1, flip: i % 2 }); fxGlow(c, q[0], q[1], 40 + 70 * k, '255,160,60', 0.7 * k); } }); }], [8, F => fxTrail(F, 'hdF', fireK(F), 20, 14, { life: 14 })],
    [10, F => { const q = LP(F, 66, 140); fxRingPop(q[0], q[1], A0(F), 12, 86, 11, '255,206,150', 7); fxFan(q[0], q[1], A0(F), 0.9, 5, 120, 12, fireK(F), { z: 0, life: 13 }); fxSparks(q[0], q[1], 24, A0(F), 0.6, { sp: 1.2 }); fxFoot(F, -1, 8); fxFloorLight(F.x + F.face * 70, 240, fireRgb(F), 0.8, 22); }]],
  run(F, M, f) { fxFire(M, 'hdF', f < 10 ? 0.5 + f * 0.11 : 0.7); }
};

// ---------- 隆帝连拳：打出去的火拳不散，一只只挂在对手周围烧着；最后一记上勾，全部一起砸上去 ----------
FXM.red_s2 = {
  cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.3); fxFire(M, 'hdB', 1.3); fxFoot(F, -1, 5); M.m.L = []; }], [6, F => { fxRushFire(F, 40); fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); fxShade(F.x + F.face * 60, F.y - 130, 330, 0.4, 44); }],
    ...[10, 16, 22, 28, 34].map((f, i) => [f, (F, M) => { fxPunch(F, i % 2 ? 'hdB' : 'hdF', f, 118, 12, [0.12, -0.1, 0.02, 0.2, -0.04][i], { ring: 30 }); if (!M.m.L) return; const d = F.face, ser = F.actSerial, o = F.opp, q = LP(F, 40, [150, 118, 176, 134, 160][i]), hx = [-96, -84, -58, -112, -20][i], hy = [-186, -96, -262, -140, -300][i], s = { t0: 0, go: -1 }; M.m.L.push(s);
      bzSeq('ffist', bz(F), t => { const k = uOut(Math.min(1, t / 7)), X = lerp(q[0], o.x + d * hx, k), Y = lerp(q[1], o.y + hy + 5 * Math.sin(t * 0.25 + i), k), tx = o.x + d * 6, ty = o.y - 140; if (s.go >= 0) { const u = uIn(Math.min(1, (t - s.go) / 4)); s.x = lerp(s.x0, tx, u); s.y = lerp(s.y0, ty, u); } else { s.x = s.x0 = X; s.y = s.y0 = Y; } const an = Math.atan2(ty - s.y, (tx - s.x) * d); return [s.x, s.y, 215 * (0.6 + 0.4 * k), (s.go >= 0 ? an : an * k) * d]; }, t => t * 0.55 + i * 3, 70, { face: d, ax: 0.66, ay: 0.48, z: i % 2, glow: 0.35, ember: 5, ey: -50, al: t => s.go >= 0 ? clamp(1.4 - (t - s.go) / 6, 0, 1) * 0.95 : 0.92 * Math.min(1, t / 2), step(r) { if (s.go < 0 && (F.actSerial !== ser || F.actF >= 38)) { s.go = r.t; if (F.actSerial !== ser) r.life = r.t + 8; } if (s.go >= 0 && r.t > s.go + 7) r.dead = true; } }); }]),
    [40, F => { const x = F.x + F.face * 52; fxArc(F, fireK(F), { cx: 30, cy: -140, rx: 62, ry: 150, tilt: 0.05, a0: 1.9, sw: -3.3, w: 24, len: 5, life: 18 }, { st: 1.5, rise: 50 }); bzLava(x, 260, 46); fxBurst(x, GROUND - 130, 400, -Math.PI / 2, 34, { tint: tintK(F) }); fxFloorLight(x, 300, fireRgb(F), 0.9, 28); fxGroundRing(F.x + F.face * 40, 240, 16, '255,176,110'); fxCrack(x, 80, RGB.fire); fxRocks(x, GROUND, 12, { sp: 0.6, lit: [236, 140, 80] }); bzBlobs(x, 7, 0.9); }],
    [44, F => { const q = fxPt(F, 'hdF'); bzFist(q[0], q[1] + 30, -Math.PI / 2 + F.face * 0.10, 190, 270, 22, bz(F), { go: 12 }); fxLance(q[0], q[1] + 30, -Math.PI / 2 + F.face * 0.08, 190, 20, fireK(F), { grow: 4, life: 18, push: 0.2 }); }]],
  run(F, M, f) { if (f < 50) { fxFire(M, 'hdF', 0.9); if (f < 40) fxFire(M, 'hdB', 0.8); } }
};

// ---------- 升龙炎拳：脚下裂开熔岩，一根火龙卷跟着他拧上天，人在风眼里 ----------
function bzTwister(F) {
  const x0 = F.x + F.face * 16, ser = F.actSerial, st = { h: 120, x: x0, end: -1 };
  for (const z of [0, 1]) fxAdd({ z, life: 90, step(o, dt) { if (!z) { if (st.end < 0) { st.h = Math.max(st.h, Math.min(560, GROUND - F.y + 250)); st.x += (F.x - st.x) * 0.10 * dt; if (F.actSerial !== ser || F.vy > 2 || F.landF >= 0) st.end = o.t; } } if (st.end >= 0 && o.t > st.end + 20) o.dead = true; }, draw(c, t) {
    const e = st.end >= 0 ? clamp((t - st.end) / 20, 0, 1) : 0, g = uOut(Math.min(1, t / 7)), h = st.h * g * (1 + 0.28 * e), w = Math.min(520, h * 1.12) * (1 + 0.25 * e), a = (1 - uIn(e)), x = st.x + Math.sin(t * 0.22) * 5; c.save();
    if (!z) { c.globalAlpha = 0.5 * a; drawGlow(c, smokeSprite('24,4,10'), x, GROUND - h * 0.45, h * 0.55); c.globalAlpha = 1; fxGlow(c, x, GROUND - h * 0.4, h * 0.6, '255,130,40', 0.45 * a); }
    const tw = k => fbDraw(c, z ? 'twf' : 'twb', t * 0.62, x, GROUND + 10, w, h, { tint: z ? 'burn' : 'crim', ay: 0.965, flip: F.face < 0, a: a * k });
    if (!z) tw(1);
    else { const n = lite() ? 3 : 6, y0 = F.y - 132, b = 84 / n; for (let i = 0; i <= n; i++) { const Y = i < n ? y0 + i * b : y0 + 84; if (Y > GROUND + 20) break; c.save(); c.beginPath(); c.rect(x - 400, Y, 800, i < n ? b : 1200); c.clip(); tw(0.82 * (i + 0.5) / (n + 0.5)); c.restore(); } }   // 前半圈到胸口往上慢慢化开，脸露出来
    c.restore(); if (!z) bzEmbers(c, x, GROUND - h * 0.5, w * 0.9, h * 0.7, t, 20, a, F.face * 40, -190);
  } });
}
FXM.red_d2 = {
  cues: [[1, F => bzLava(F.x + F.face * 14, 250, 50)], [2, F => { const x = F.x + F.face * 14; bzTwister(F); fxBurst(x, GROUND - 100, 340, -Math.PI / 2, 30, { tint: tintK(F) }); fxGroundRing(F.x, 260, 16, '255,176,110', 0.9); fxCrack(F.x, 84, fireRgb(F)); fxFloorLight(F.x, 300, fireRgb(F), 0.9, 34); fxShade(F.x, F.y - 170, 380, 0.5, 34); fxRocks(F.x, GROUND, 12, { lit: [236, 140, 80], sp: 0.6 }); fxPuff(F.x, GROUND - 2, 5, { dir: 0, spread: 0.3, sp: 2 }); fxPuff(F.x, GROUND - 2, 5, { dir: Math.PI, spread: 0.3, sp: 2 }); fxTrail(F, 'hdF', fireK(F), 22, 24, { life: 18, rise: 10, st: 1.5, z: 0 }); bzBlobs(x, 5, 0.8); }]],
  run(F, M, f) { if (F.landF < 0 && f < 28) fxFire(M, 'hdF', 0.9); }
};

// ---------- 流星火踵：整个人是一颗砸下来的流星，前面顶着激波；落点烧出一个红坑 ----------
function bzMeteor(F, nm, w, tint) {
  const ser = F.actSerial; fxShade(F.x + F.face * 60, F.y, 420, 0.5, 26); fxTrail(F, nm, tint === 'crim' ? 'crim' : 'fire', 20, 60, { life: 20, rise: 8, st: 1.8, z: 0 });
  const st = {}; return bzSeq('meteor', tint, t => { const q = fxPt(F, nm), a = Math.atan2(F.vy || 1, Math.abs(F.vx) || 1); if (!st.off) { st.x = q[0]; st.y = q[1]; st.a = a; } return [st.x + Math.cos(st.a) * F.face * w * 0.10, st.y + Math.sin(st.a) * w * 0.10, w * (0.5 + 0.5 * Math.min(1, t / 5)), st.a * st.f, 1.35]; }, t => t * 0.7, 70, { face: F.face, ax: 0.84, ay: 0.5, z: 0, glow: 0.6, gx: -0.2, ember: 16, ex: -90, ey: -120, dark: !lite(), al: t => st.off ? Math.max(0, 1 - (t - st.off) / 8) : 1, step(o) { st.f = F.face; if (!st.off && (F.actSerial !== ser || F.state !== 'action' || F.landF >= 0)) { st.off = o.t; } if (st.off && o.t > st.off + 8) o.dead = true; } });
}
function bzCrater(F, sc) { const x = F.x + F.face * 26; bzLava(x, 300 * sc, 60); fxFireLand(F, sc); fxFireRing(x, GROUND + 4, 150 * sc, 16, 22); bzBlobs(x, 8, sc * 0.85); fxSlabs(x, 80 * sc, 6, [255, 150, 80]); fxGlowPop(x, GROUND - 30, 200 * sc, RGB.fire, 0.7, 12, 0); }
FXM.red_a2 = {
  cues: [[1, F => { fxGather(() => fxPt(F, 'ftF'), 100, 16, 6, '255,184,96'); }], [6, F => { bzMeteor(F, 'ftF', 600, bz(F)); fxRingPop(F.x - F.face * 20, F.y - 80, Math.PI / 4 * F.face + (F.face < 0 ? Math.PI : 0), 14, 100, 12, '255,206,150', 7, 0); fxRingPop(F.x - F.face * 60, F.y - 120, Math.PI / 4 * F.face + (F.face < 0 ? Math.PI : 0), 10, 70, 14, '255,180,120', 4, 0); }]],
  run(F, M, f) { fxFire(M, 'ftF', 1.2); if (F.landF >= 0 && !M.m.land) { M.m.land = 1; bzCrater(F, 1); } }
};

// ---------- 火焰地雷：把一颗铁壳火雷砸进地里，先是冷的铁，缝里一格一格烧红；烧透了才会炸，一眼看得出来 ----------
FXM.red_d1 = {
  cues: [[2, F => fxTrail(F, 'hdF', fireK(F), 13, 13, { life: 13 })], [12, F => { const x = clamp(F.x + F.face * 130, ARENA_L + 20, ARENA_R - 20), q = fxPt(F, 'hdF'); fxLance(q[0], q[1], Math.atan2(GROUND - q[1], x - q[0]), Math.hypot(x - q[0], GROUND - q[1]), 13, fireK(F), { grow: 3, life: 14, bend: 0.1 }); fxGroundRing(x, 130, 14, '255,170,100'); fxSparks(x, GROUND - 4, 18, -Math.PI / 2, 1.1, { sp: 0.8 }); fxFloorLight(x, 170, RGB.fire, 0.6, 12); fxRocks(x, GROUND, 8, { sp: 0.4, lit: [180, 120, 90] }); fxPuff(x, GROUND - 2, 8, { dir: -Math.PI / 2, spread: 1.4, sp: 1.6 }); }]],
  run(F, M, f) { if (f < 16) fxFire(M, 'hdF', 1); }
};
// 铁壳是雕出来渲好的（assets/fx/make/mine.py）：左边一格是冷的铁，右边一格只有会发光的地方，按烧到几成叠上去
FireMine.prototype.draw = function (ctx) {
  const im = IMG.fx_mine, t = this.t, x = this.x, on = this.armed, f = t > this.life - 40 ? (this.life - t) / 40 : 1, u = clamp(t / MINE.arm, 0, 1), drop = Math.max(0, 1 - t / 4), y = GROUND + 17 - drop * 40;
  const pop = on ? Math.max(0, 1 - (t - MINE.arm) / 12) : 0, beat = on ? 1.25 + 0.2 * Math.sin(t * 0.22) : 0, W = 116, H = 58; ctx.save(); ctx.globalAlpha = f;
  // 压在地上的影子、地砖被砸出来的焦痕
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 78); g.addColorStop(0, 'rgba(8,2,6,0.85)'); g.addColorStop(0.62, 'rgba(12,4,8,0.6)'); g.addColorStop(1, 'rgba(12,4,8,0)'); ctx.save(); ctx.translate(x + 3, GROUND + 7); ctx.scale(1, 0.2); ctx.globalAlpha = f * (1 - drop); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 78, 0, TAU); ctx.fill(); ctx.restore();
  if (on) { fxGlow(ctx, x, GROUND + 6, 128 + 50 * pop, RGB.fire, (0.75 * beat + 0.4 * pop) * f, 0.2); if (!lite()) for (let j = 0; j < 4; j++) uFlame(ctx, x + (j - 1.5) * 24, GROUND + 2, (44 + 26 * uHash(j)) * (0.8 + 0.35 * Math.sin(t * 0.15 + j * 2)) * (1 + pop), t * 0.7 + j * 6, { a: 0.75 * f, flip: j % 2, wide: 1.2 }); }
  if (im) {
    ctx.globalAlpha = f; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(im, 0, 0, im.width / 2, im.height, x - W / 2, y - H, W, H); ctx.globalCompositeOperation = 'lighter';
    const hot = on ? beat + 0.7 * pop : 0.12 + 0.26 * u; ctx.save(); if (!on) { ctx.beginPath(); ctx.rect(x - W / 2, y - H, W * u, H); ctx.clip(); }   // 没好：从一头慢慢红到另一头，暗的
    for (let a = hot; a > 0.02; a -= 1) { ctx.globalAlpha = Math.min(1, a) * f; ctx.drawImage(im, im.width / 2, 0, im.width / 2, im.height, x - W / 2, y - H, W, H); } ctx.restore();
  }
  if (on) { fxGlow(ctx, x, y - 30, 40, '255,170,80', 0.55 * beat * f, 0.55); bzEmbers(ctx, x, GROUND - 14, 90, 8, t, 9, f, 0, -96);
    if (!lite()) { ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { const v = (t * 0.02 + i / 4) % 1, X = x + (i - 1.5) * 24; ctx.globalAlpha = 0.05 * Math.sin(v * Math.PI) * f; ctx.strokeStyle = '#ffc890'; ctx.beginPath(); for (let j = 0; j <= 6; j++) { const Y = GROUND - 30 - v * 70 - j * 9, Q = X + Math.sin(t * 0.13 + j * 0.8 + i * 2) * 5; j ? ctx.lineTo(Q, Y) : ctx.moveTo(Q, Y); } ctx.stroke(); } } }   // 热气
  ctx.restore();
};
function mineBurst(x) { fxRocks(x, GROUND - 8, 14, { sp: 0.7, lit: [255, 150, 80] }); fxCrack(x, 96, RGB.fire); bzLava(x, 210, 40); bzBlobs(x, 6, 0.9); fxGroundRing(x, 230, 16, '255,176,110'); }   // 铁壳炸碎

// ================= 拳王附身：身后站着火拳王 =================
FXM.red_b1 = {   // 刺拳风压：两个人同一拳，火拳王那一拳慢半拍，拳头自己飞出去
  cues: [[1, (F, M) => { bzKing(F, 'jab', 400, 7); fxFire(M, 'hdF', 1.1); fxTrail(F, 'hdF', 'crim', 14, 7, { life: 12 }); }], [3, F => { fxPunch(F, 'hdF', 3, 150, 17, 0, { ring: 48, sp: 12 }); fxFoot(F, -1, 5); }]]
};
FistWave.prototype.draw = function (ctx) {
  const k = this.t > 16 ? (22 - this.t) / 6 : 1, d = this.dir, x = this.x, y = this.y, t = this.t, w = 190 + 50 * uOut(Math.min(1, t / 8)); ctx.save(); fxGlow(ctx, x - d * 20, y, 120, RGB.crim, 0.6 * k); fxGlow(ctx, x, GROUND + 6, 150, RGB.crim, 0.5 * k, 0.15);
  fbDraw(ctx, 'ffist', t * 0.6, x + d * 40, y, w, w * 0.52, { ax: 0.93, tint: 'crim', flip: d < 0, a: k });
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 * k; ctx.strokeStyle = '#ffd0b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + d * 48, y, 7, 30 + 3 * Math.sin(t), 0, -1.9, 1.9); ctx.stroke(); bzEmbers(ctx, x - d * 50, y, 120, 60, t, 10, k, -d * 110, -30, true); ctx.restore();
};
FXM.red_b2 = {   // 疾风连打：火拳王在身后一起打，四面八方全是火拳
  cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.2); fxFire(M, 'hdB', 1.2); }], [4, F => { bzKing(F, 'rise', 390, 10, { hold: 20 }); fxShade(F.x + F.face * 60, F.y - 140, 360, 0.4, 40); }], [6, F => { fxRushFire(F, 38); fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }],
    ...[8, 12, 16, 20, 24, 28, 32, 36].map((f, i) => [f, F => { const d = F.face, y = [150, 128, 168, 138, 116, 160, 132, 150][i], q = LP(F, 44, y); fxLance(q[0], q[1], AG(F, [0.1, -0.06, 0.16, 0, -0.1, 0.12, -0.04, 0.05][i]), 120, 9, 'crim', { grow: 2, life: 8 }); fxRingPop(q[0] + d * 52, q[1], A0(F), 4, 24, 6, '255,160,140', 3, 1, 0.28, 0.55);
      for (let j = 0; j < 2; j++) { const oy = [-90, 60, -140, 20, -40, 84, -110, 40][(i + j * 3) % 8], a = AG(F, clamp(oy * 0.0035, -0.5, 0.5) * -1); bzFist(F.x - d * (60 + j * 30), F.y - 140 + oy, a, 230, 190 + 50 * uHash(i * 3 + j), 11, 'crim', { delay: j * 2, z: j && oy > 24 ? 1 : 0, ph: i, glow: 0.15 }); } }]),
    [35, F => bzKing(F, 'jab', 430, 5)],
    [39, F => { const x = F.x + F.face * 60, y = F.y - 142; bzFist(x - F.face * 40, y, A0(F), 330, 330, 22, 'crim', { go: 16, glow: 0.6 }); for (let i = 0; i < 3; i++) fxRingPop(x + F.face * (20 + i * 56), y, A0(F), 10, 80 - i * 14, 10 + i * 2, '255,170,150', 6 - i); fxSparks(x, y, 28, A0(F), 0.35, { sp: 1.3 }); fxFoot(F, -1, 10); fxFloorLight(x, 300, RGB.crim, 0.8, 24); }]],
  run(F, M, f) { if (f < 46) { fxFire(M, 'hdF', 0.8); if (f < 38) fxFire(M, 'hdB', 0.7); } }
};
FXM.red_b3 = {   // 致命勾拳：火拳王抡圆了同一拳；一道火从左到右把天划开
  cues: [[1, F => { fxGather(() => fxPt(F, 'hdF'), 170, 30, 13, '255,110,84'); fxGather(() => fxPt(F, 'hdF'), 80, 14, 13, '255,226,196'); fxFloorLight(F.x, 200, RGB.crim, 0.8, 24); fxAdd({ z: 1, life: 14, draw(c, t) { const q = fxPt(F, 'hdF'), k = t / 14; fxGlow(c, q[0], q[1], 30 + 60 * k, RGB.crim, 0.7 * k); fxGlow(c, q[0], q[1], 8 + 16 * k, '255,250,240', k); } }); }], [3, F => bzKing(F, 'hook', 450, 11, { back: 76 })],
    [11, F => { fxArc(F, 'crim', { cx: 34, cy: -128, rx: 122, ry: 42, tilt: -0.22, a0: Math.PI * 1.15, sw: -4.7, w: 30, len: 6, life: 19, split: true }, { st: 1.5, rise: 24 }); fxArc(F, 'crim', { cx: 34, cy: -146, rx: 100, ry: 28, tilt: -0.22, a0: Math.PI * 1.1, sw: -4.2, w: 13, len: 6, life: 16, split: true, delay: 1 }, { st: 1.8, rise: 24 }); }],
    [13, F => { fxFoot(F, -1, 10); const q = LP(F, 84, 146), d = F.face, y0 = F.y - 330, x0 = F.x - d * 330; fxRingPop(q[0], q[1], AG(F, 0.3), 14, 120, 12, '255,170,150', 8); fxLance(x0, y0 + 60, AG(F, 0.10), 900, 26, 'crim', { grow: 6, life: 26, st: 1.4, z: 0, bend: 0.05, push: 0.05 }); fxLance(x0 + d * 60, y0 + 40, AG(F, 0.12), 760, 9, 'fire', { grow: 5, life: 18, st: 1.6, z: 0, bend: 0.05 }); fxShade(F.x + d * 80, y0 + 60, 520, 0.6, 26); }]],
  run(F, M, f) { if (f < 24) fxFire(M, 'hdF', f < 13 ? 0.6 + f * 0.09 : 1.8); }
};
FXM.red_bd1 = {   // 摇闪反击：钻过去的地方留下一串烧着的影子，火拳王从影子里跟上一拳
  cues: [[1, F => { fxTrail(F, G => [G.x - G.face * 8, G.y - 100 - 34 * Math.sin(G.actF * 0.5)], 'crim', 18, 17, { z: 0, life: 17, rise: 8 }); fxTrail(F, G => [G.x - G.face * 20, G.y - 14], 'crim', 10, 17, { z: 0, life: 17, rise: 24 }); fxPuff(F.x, GROUND - 2, 7, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }],
    ...[2, 6, 10].map((f, i) => [f, F => { const x = F.x - F.face * 14, y = F.y; for (let j = 0; j < 4; j++) { const hh = [150, 118, 170, 96][j]; fxAdd({ z: 0, life: 20 + i * 2, draw(c, t) { uFlame(c, x + (j - 1.5) * 20, y + 4, hh * (0.6 + 0.4 * uOut(t / 5)), t * 0.8 + j * 6 + i * 3, { tint: 'crim', a: 0.85 * (1 - t / (20 + i * 2)), flip: j % 2, wide: 1.1, rot: -F.face * 0.12 }); } }); } }]),
    [8, F => bzKing(F, 'jab', 390, 10, { dy: 40, rot: 0.08 })], [15, (F, M) => { fxFire(M, 'hdF', 1.6); fxTrail(F, 'hdF', 'crim', 20, 23, { life: 14 }); }],
    [17, F => { fxPunch(F, 'hdF', 17, 125, 24, 0.12, { ring: 60, sp: 14 }); const q = LP(F, 60, 108); bzFist(q[0], q[1], A0(F), 230, 250, 18, 'crim', { go: 5, glow: 0.55 }); fxFloorLight(F.x + F.face * 60, 230, RGB.crim, 0.8, 20); fxFoot(F, -1, 6); }]]
};
FXM.red_ba2 = {   // 天降重拳：火拳王从云里往下砸，一只大火拳跟着他落地
  cues: [[1, F => { fxGather(() => fxPt(F, 'hdF'), 120, 22, 6, '255,130,96'); bzKing(F, 'slam', 430, 7, { back: 50, dy: 30 }); }], [6, F => { const ser = F.actSerial, st = {}; fxShade(F.x + F.face * 60, F.y, 420, 0.5, 26); fxTrail(F, 'hdF', 'crim', 24, 60, { life: 19, rise: 8, st: 1.8, z: 0 });
      bzSeq('ffist', 'crim', t => { const q = fxPt(F, 'hdF'); if (!st.off) { st.x = q[0]; st.y = q[1]; st.a = Math.atan2(F.vy || 1, Math.abs(F.vx) || 1); } return [st.x + Math.cos(st.a) * F.face * 60, st.y + Math.sin(st.a) * 60, 400 * (0.5 + 0.5 * Math.min(1, t / 5)), st.a * st.f]; }, t => t * 0.65, 70, { face: F.face, ax: 0.93, z: 0, glow: 0.6, gx: -0.25, ember: 16, ex: -90, ey: -130, dark: !lite(), al: t => st.off ? Math.max(0, 1 - (t - st.off) / 9) : 1, step(o) { st.f = F.face; if (!st.off && (F.actSerial !== ser || F.state !== 'action' || F.landF >= 0)) st.off = o.t; if (st.off && o.t > st.off + 9) o.dead = true; } });
      fxRingPop(F.x - F.face * 10, F.y - 110, Math.PI / 4 * F.face + (F.face < 0 ? Math.PI : 0), 16, 120, 12, '255,170,150', 8, 0); }]],
  run(F, M, f) { fxFire(M, 'hdF', 1.4); if (F.landF >= 0 && !M.m.land) { M.m.land = 1; bzCrater(F, 1.25); } }
};
// ---------- 风火轮：人缩起来卷进一个火轮里滚过去，地上一路烧过去；最后一脚从轮子里踢出来 ----------
FXM.red_d3 = {
  cues: [[1, (F, M) => { fxFire(M, 'ftF', 1.4); fxFire(M, 'ftB', 1.4); fxShade(F.x + F.face * 120, F.y - 130, 400, 0.45, 44); fxGather(() => [F.x, F.y - 100], 150, 24, 8, F.boxT > 0 ? '255,130,96' : '255,190,110'); }],
    [6, F => { const d = F.face, ser = F.actSerial, st = {}, tn = bz(F), rgb = F.boxT > 0 ? RGB.crim : '255,120,36';
      for (const z of [0, 1]) fxAdd({ z, life: 60, step(o) { if (!st.e && (F.actF >= 33 || F.wlB >= 0 || F.actSerial !== ser)) st.e = FX.T; if (st.e && FX.T - st.e > 16) o.dead = true; if (!st.e) { st.x = F.x; st.y = F.y - 118; } }, draw(c, t) {
        const e = st.e ? (FX.T - st.e) / 16 : 0, k = Math.min(1, t / 4) * (1 - e), w = 318 * (0.7 + 0.3 * Math.min(1, t / 5)) * (1 + 0.5 * e);
        if (!z) { c.globalAlpha = 0.5 * k; drawGlow(c, smokeSprite('24,4,10'), st.x, st.y, 190); c.globalAlpha = 1; fxGlow(c, st.x, st.y, 210, rgb, 0.5 * k); fxGlow(c, st.x, GROUND + 6, 230, rgb, 0.7 * k, 0.16); if (!lite()) fbDraw(c, 'wheel', t * 0.75 + 5, st.x, st.y, w * 1.2, w * 1.2, { tint: tn, flip: d < 0, rot: d * t * 0.09, a: 0.45 * k }); }
        fbDraw(c, 'wheel', t * 0.75 + z * 3, st.x, st.y, w * (z ? 0.94 : 1.06), w * (z ? 0.94 : 1.06), { tint: tn, flip: d < 0, rot: d * t * 0.12, a: k * (z ? 0.62 : 1) }); if (z) bzEmbers(c, st.x - d * 40, st.y, 260, 240, t, 12, k, -d * 150, -40, tn === 'crim');
      } });
      let lx = F.x; fxAdd({ z: 0, life: 50, step(o) { if (F.actSerial !== ser) o.dead = true; else if (Math.abs(F.x - lx) > 46 && !st.e) { lx = F.x; const x = F.x - d * 30, i = lx; fxAdd({ z: 0, life: 24, draw(c, t) { for (let j = 0; j < (lite() ? 1 : 3); j++) uFlame(c, x + (j - 1) * 17, GROUND + 6, (74 + 40 * uHash(i + j)) * (0.5 + 0.5 * uOut(t / 4)) * (1 - 0.4 * t / 24), t * 0.8 + j * 6 + i, { a: 0.9 * (1 - t / 24), flip: j % 2, wide: 1.2, rot: -d * 0.15, tint: tn === 'crim' ? 'crim' : undefined }); } }); fxPuff(x, GROUND - 2, 2, { dir: d > 0 ? Math.PI : 0, spread: 0.5, sp: 1.8 }); } }, draw() { } }); }],
    [33, F => { if (F.wlB >= 0) return; const x = F.x + F.face * 60, tn = bz(F); fxArc(F, fireK(F), { cx: 30, cy: -120, rx: 80, ry: 150, tilt: 0.05, a0: 1.9, sw: -3.3, w: 26, len: 5, life: 18 }, { st: 1.5, rise: 50 }); if (F.wlH < 0) return; fxBurst(x, GROUND - 130, 420, -Math.PI / 2, 32, { tint: tn }); fxFloorLight(x, 300, RGB.fire, 0.9, 26); fxGroundRing(x, 240, 16, '255,176,110'); bzBlobs(x, 6, 0.9); fxRocks(x, GROUND, 10, { sp: 0.6, lit: [236, 140, 80] }); }]],
  run(F, M, f) { if (f < 40 && F.wlB < 0) fxFire(M, 'ftF', 1); if (F.wlB >= 0 && !M.m.b) { M.m.b = 1; const x = F.x + F.face * 80; fxSparks(x, F.y - 120, 24, A0(F) + Math.PI, 1.1, { sp: 1.1 }); fxPuff(x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.6, sp: 2 }); } }
};
// 附身：火圈卷满以后，火拳王从他身后站起来举拳
{ const s3 = FXM.red_s3, old = s3.cues; s3.cues = [old[0], [Math.max(2, BOX_CHG - 9), F => { bzKing(F, 'rise', 520, 12, { back: 20, hold: 24 }); }], [BOX_CHG, (F, M) => { old[1][1](F, M); bzLava(F.x, 340, 56); bzBlobs(F.x, 8, 1); }]]; }
