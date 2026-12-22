// ================= 每一招的特效编排（纯画面） =================
// FXM[招式名] = { cues: [[第几帧, (F, M) => …], …], run(F, M, f, dt) }：fxWatch 每帧按 F.actF 放。
// 出招第 f 帧算完后画的是 actF = f + 1，所以第 hitF 帧打中的招，火 / 电在 hitF 那一格就要已经冲出去。
// 坐标用 LP(F, 前, 上)：脚下往前 / 往上多少。
const FXM = {};
const LP = (F, x, y) => [F.x + x * F.face, F.y - y], A0 = F => F.face > 0 ? 0 : Math.PI, AG = (F, up) => F.face > 0 ? -up : Math.PI + up;   // AG：往前、往上偏 up 弧度
const fireK = F => F.boxT > 0 ? 'crim' : 'fire', fireRgb = F => F.boxT > 0 ? RGB.crim : RGB.fire, tintK = F => F.boxT > 0 ? 'crim' : undefined, voltK = F => F.bulkT > 0 ? 'gold' : 'volt';
const fxFoot = (F, dir, n = 4) => fxPuff(F.x - F.face * 14, F.y - 2, n, { dir: dir > 0 ? A0(F) : A0(F) + Math.PI, spread: 0.35, sp: 1.2, sz: 0.8, a: 0.4 });
// 一拳：手上带火 → 拳头划过的地方留一条火带 → 从拳面往前喷出去一道火刺 + 一圈被打穿的空气
function fxPunch(F, nm, f0, len, w, up, o = {}) { const q = fxPt(F, nm), a = AG(F, up); fxLance(q[0] - Math.cos(a) * 14, q[1] - Math.sin(a) * 14, a, len, w, o.kind || fireK(F), Object.assign({ grow: 2.4, life: 12 }, o)); if (o.ring !== 0) fxRingPop(q[0] + Math.cos(a) * 16, q[1] + Math.sin(a) * 16, a, 5, o.ring || 26, 7, F.boxT > 0 ? '255,150,130' : '255,206,150', 3, 1, 0.28, 0.65); fxSparks(q[0], q[1], o.sp || 5, a, 0.3, { sp: 0.6, life: 16 }); }

// ---------- 隆帝 平A：每一拳形状不同，火跟着拳走 ----------
FXM.red_n1 = { cues: [[1, (F, M) => { fxFire(M, 'hdF', 0.9); fxTrail(F, 'hdF', fireK(F), 11, 6, { life: 11 }); }], [3, F => fxPunch(F, 'hdF', 3, 122, 13, 0.02)], [4, F => fxFoot(F, -1, 2)]] };   // 刺拳：一条直火刺
FXM.red_n2 = { cues: [[1, (F, M) => { fxFire(M, 'hdF', 1); fxTrail(F, 'hdF', fireK(F), 11, 6, { life: 11 }); }], [3, F => { fxPunch(F, 'hdF', 3, 128, 12, 0.1); const q = fxPt(F, 'hdF'); fxLance(q[0] - F.face * 20, q[1] + 16, AG(F, 0.2), 96, 7, fireK(F), { grow: 3, delay: 1, bend: 0.1 }); }]] };   // 第二下：双股，微微上挑
FXM.red_n3 = {   // 后手直拳：拧腰，后手从身后穿出来，火更粗，绕着手臂拧一圈
  cues: [[1, (F, M) => { fxFire(M, 'hdB', 1.1); fxTrail(F, 'hdB', fireK(F), 15, 7, { life: 14 }); }], [4, F => { fxPunch(F, 'hdB', 4, 168, 19, -0.02, { ring: 40, sp: 10 }); const q = fxPt(F, 'hdB'); fxRingPop(q[0] + F.face * 62, q[1], A0(F), 6, 30, 9, '255,190,120', 3, 1, 0.28, 0.5); fxFoot(F, -1, 5); }]] };
FXM.red_n4 = {   // 勾拳：火从身后绕到身前，兜住对手再甩到后面去
  cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.1); }], [2, F => { const q = fxPt(F, 'hdF'); fxArc(F, fireK(F), { cx: 40, cy: q[1] - F.y - 18, rx: 92, ry: 27, tilt: -0.1, a0: Math.PI * 1.12, sw: -4.5, w: 16, len: 5, life: 15, split: true }, { st: 1.5, rise: 26 }); }], [5, F => { const q = fxPt(F, 'hdF'); fxSparks(q[0] + F.face * 20, q[1], 12, AG(F, 0.5), 0.6, { sp: 0.8 }); }]] };
FXM.red_n5 = {   // 上勾：贴地起火，竖着掀上去，拳头顶上再蹿一截
  cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.2); }], [2, F => { fxArc(F, fireK(F), { cx: 34, cy: -150, rx: 58, ry: 140, tilt: 0.06, a0: 1.75, sw: -3.1, w: 17, len: 5, life: 16 }, { st: 1.6, rise: 40 }); fxFloorLight(F.x + F.face * 50, 120, fireRgb(F), 0.6, 14); }],
    [6, F => { const q = fxPt(F, 'hdF'); fxLance(q[0], q[1] + 20, -Math.PI / 2 + F.face * 0.12, 130, 15, fireK(F), { grow: 3, push: 0.2 }); fxSparks(q[0], q[1], 14, -Math.PI / 2, 0.5, { sp: 0.9 }); }]] };
FXM.red_n6 = {   // 双拳劈出 X，收拳蓄火，再一记炎·重拳：一股火从拳面炸出去，地上犁出一道火
  cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.2); fxFire(M, 'hdB', 1.2); }],
    [3, F => { fxLance(...LP(F, 14, 232), AG(F, -0.9), 190, 14, fireK(F), { grow: 3, life: 15 }); }], [4, F => fxLance(...LP(F, 10, 78), AG(F, 0.9), 190, 14, fireK(F), { grow: 3, life: 15 })],
    [7, (F, M) => { fxGather(() => fxPt(F, 'hdF'), 92, 16, 10, '255,190,110'); fxFire(M, 'hdF', 1.6); }],
    [10, (F, M) => { const q = fxPt(F, 'hdF'), k = fireK(F), a = A0(F), x = F.x + F.face * 66, y = F.y - 138; fxFire(M, 'hdF', 1.8);
      fxLance(x - F.face * 20, y, a, 262, 32, k, { grow: 3, life: 18, st: 1.6, push: 0.1 }); fxLance(x, y - 16, AG(F, 0.2), 210, 17, k, { grow: 4, life: 17, delay: 1, bend: 0.12 }); fxLance(x, y + 18, AG(F, -0.16), 210, 17, k, { grow: 4, life: 17, delay: 1, bend: -0.06 });
      fxRingPop(x + F.face * 30, y, a, 12, 66, 10, '255,214,160', 6); fxRingPop(x + F.face * 96, y, a, 10, 50, 11, '255,180,120', 5); fxSparks(x, y, 26, a, 0.35, { sp: 1.3 });
      fxFoot(F, -1, 8); fxFloorLight(F.x + F.face * 150, 300, fireRgb(F), 0.8, 26); const x0 = F.x + F.face * 40; fxAdd({ z: 0, life: 34, draw(c, t) { const e = uOut(t / 7), h = 58 * (1 - t / 34) * Math.min(1, t / 3), xa = x0, xb = x0 + F0 * 230 * e; uFireWall(c, Math.min(xa, xb), Math.max(xa, xb), GROUND + 6, h, t * 0.9, { step: 30, seed: 4, env: u => Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.8)) }); } }); const F0 = F.face; }]] };
FXM.airk = {
  cues: [[1, (F, M) => { if (F.id === 'red') { fxFire(M, 'ftF', 1.1); fxTrail(F, 'ftF', fireK(F), 14, 16, { life: 14 }); } else { fxZap(M, 'ftF', 1.1); fxTrail(F, 'ftF', voltK(F), 15, 16, { life: 11 }); } }],
    [3, F => { const q = fxPt(F, 'ftF'), a = AG(F, -0.3); if (F.id === 'red') fxPunch(F, 'ftF', 3, 104, 14, -0.3); else { fxZapLine([q[0], q[1]], [q[0] + Math.cos(a) * 110, q[1] + Math.sin(a) * 110], 3, 9, { br: 3 }); fxRingPop(q[0], q[1], a, 6, 34, 8, '190,226,255', 3); } }]],
  run(F, M) { if (F.id === 'red') fxFire(M, 'ftF', 0.8); else fxZap(M, 'ftF', 0.7); }
};

// ---------- 隆帝 技能 ----------
FXM.red_s1 = {   // 烈焰拳风：拉拳时四周的火往拳头上收，一拳打出去，火离手变成一头往前扑的火弧（FlameWave）
  cues: [[1, (F, M) => { fxGather(() => fxPt(F, 'hdF'), 110, 20, 10, '255,184,96'); fxGather(() => fxPt(F, 'hdF'), 60, 10, 10, '255,236,190'); }], [8, F => fxTrail(F, 'hdF', fireK(F), 20, 14, { life: 14 })],
    [10, F => { const q = LP(F, 66, 140); fxRingPop(q[0], q[1], A0(F), 12, 76, 11, '255,206,150', 6); fxFan(q[0], q[1], A0(F), 0.6, 5, 110, 11, fireK(F), { z: 1, life: 13 }); fxSparks(q[0], q[1], 22, A0(F), 0.5, { sp: 1.1 }); fxFoot(F, -1, 8); fxFloorLight(F.x + F.face * 70, 200, fireRgb(F), 0.7, 18); }]],
  run(F, M, f) { fxFire(M, 'hdF', f < 10 ? 0.5 + f * 0.11 : 0.7); }
};
// 冲刺时身后拖的火：贴着地和背的两条火带
function fxRushFire(F, until) { fxTrail(F, G => [G.x - G.face * 26, G.y - 120], fireK(F), 26, until, { z: 0, age0: 0.24, life: 15, rise: 46, a: 0.9 }); fxTrail(F, G => [G.x - G.face * 20, G.y - 12], fireK(F), 13, until, { z: 0, age0: 0.24, life: 19, rise: 34 }); fxTrail(F, G => [G.x - G.face * 24, G.y - 74], fireK(F), 17, until, { z: 0, age0: 0.24, life: 13, rise: 36, a: 0.85 }); }
FXM.red_s2 = {   // 冲上去一顿连拳，最后一记上勾把人连着火柱掀上天
  cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.3); fxFire(M, 'hdB', 1.3); fxFoot(F, -1, 5); }], [6, F => { fxRushFire(F, 40); fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }],
    ...[10, 16, 22, 28, 34].map((f, i) => [f, F => fxPunch(F, i % 2 ? 'hdB' : 'hdF', f, 118, 13, [0.12, -0.1, 0.02, 0.2, -0.04][i], { ring: 30 })]),
    [40, F => { fxArc(F, fireK(F), { cx: 30, cy: -140, rx: 62, ry: 150, tilt: 0.05, a0: 1.9, sw: -3.3, w: 24, len: 5, life: 18 }, { st: 1.5, rise: 50 }); fxBlast(F.x + F.face * 52, GROUND + 4, -Math.PI / 2, 260, 34, { tint: tintK(F), tall: 1.5 }); fxFloorLight(F.x + F.face * 50, 280, fireRgb(F), 0.8, 26); fxGroundRing(F.x + F.face * 40, 220, 16, '255,176,110'); fxCrack(F.x + F.face * 46, 80, RGB.fire); fxRocks(F.x + F.face * 50, GROUND, 10, { sp: 0.6, lit: [236, 140, 80] }); }],
    [44, F => { const q = fxPt(F, 'hdF'); fxLance(q[0], q[1] + 30, -Math.PI / 2 + F.face * 0.08, 190, 22, fireK(F), { grow: 4, life: 18, push: 0.2 }); }]],
  run(F, M, f) { if (f < 50) { fxFire(M, 'hdF', 0.9); if (f < 40) fxFire(M, 'hdB', 0.8); } }
};
// 变身：火从脚下一圈圈卷上来，喊到最后一个字炸开
FXM.red_s3 = {
  cues: [[1, F => { fxGather(() => fxPt(F, 'chest'), 190, 26, BOX_CHG, '255,150,84'); const n = 3; for (let j = 0; j < n; j++) { const ph = j / n * TAU; let R = null; for (const z of [0, 1]) fxAdd({ z, life: BOX_CHG + 4, draw(c, t) { const g = Math.min(1, t / BOX_CHG), P = [], m = 26; let on = []; for (let i = 0; i <= m; i++) { const u = i / m, a = ph + t * 0.17 + u * 2.6, near = Math.sin(a) > 0; if ((z === 1) !== near) { if (on.length > 2) stripDraw(c, on, 'fire', 1.3, 0.92); on = []; continue; } const r = 74 - 22 * u + 6 * Math.sin(t * 0.2 + i), h = 10 + u * (60 + 170 * g); on.push([F.x + Math.cos(a) * r, F.y - h + Math.sin(a) * 15, (11 + 13 * g) * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.86)), 0.12 + (1 - u) * 0.62, u * 260 + t * 5 + j * 90]); } if (on.length > 2) stripDraw(c, on, 'fire', 1.3, 0.92); } }); } fxFloorLight(F.x, 190, RGB.fire, 0.7, BOX_CHG + 20); }],
    [BOX_CHG, (F, M) => { const y = F.y - 120; fxShade(F.x, y, 320, 0.6, 26); fxBlast(F.x, GROUND + 6, -Math.PI / 2, 420, 42, { tint: 'crim', tall: 1.2 }); fxGlowPop(F.x, y, 300, RGB.crim, 0.8, 16, 0); fxGroundRing(F.x, 380, 24, '255,120,96', 0.9); fxGroundRing(F.x, 250, 30, '255,196,140', 0.7); fxCrack(F.x, 150, RGB.crim, { n: 12, hot: 70, life: 150 }); fxSlabs(F.x, 120, 10, [255, 120, 80]); fxRocks(F.x, GROUND, 20, { lit: [255, 120, 80], z: 0 }); fxSparks(F.x, y, 50, -Math.PI / 2, 2.2, { sp: 1.4, r0: 40 }); for (const h of ['hdF', 'hdB']) fxFire(M, h, 2); fxPuff(F.x, GROUND - 4, 10, { dir: 0, spread: 0.3, sp: 3 }); fxPuff(F.x, GROUND - 4, 10, { dir: Math.PI, spread: 0.3, sp: 3 }); }]]
};
FXM.red_d1 = {   // 火焰地雷：一掌把火按进地里
  cues: [[2, F => fxTrail(F, 'hdF', fireK(F), 13, 13, { life: 13 })], [12, F => { const x = clamp(F.x + F.face * 130, ARENA_L + 20, ARENA_R - 20), q = fxPt(F, 'hdF'); fxLance(q[0], q[1], Math.atan2(GROUND - q[1], x - q[0]), Math.hypot(x - q[0], GROUND - q[1]), 13, fireK(F), { grow: 3, life: 14, bend: 0.1 }); fxGroundRing(x, 110, 14, '255,170,100'); fxSparks(x, GROUND - 4, 16, -Math.PI / 2, 1.1, { sp: 0.7 }); fxFloorLight(x, 150, RGB.fire, 0.8, 22); }]],
  run(F, M, f) { if (f < 16) fxFire(M, 'hdF', 1); }
};
// 身体周围螺旋上升的火 / 电 / 气浪（升龙）
function fxHelix(F, kind, w, turns, o = {}) { const ser = F.actSerial; for (const ph of o.two === false ? [0] : [0, Math.PI]) { let R0 = null, a = ph; const mk = z => fxRib(Object.assign({ kind, w, life: 16, z, feed: () => { } }, o.rib)); fxAdd({ z: 1, life: 60, draw() { }, step(s, dt) { if (F.actSerial !== ser || F.landF >= 0 || F.actF > (o.until || 22)) { if (R0) R0.feeding = false; s.dead = true; return; } const n = 3; for (let i = 1; i <= n; i++) { a += turns * dt / n * F.face; const z = Math.sin(a) > 0 ? 1 : 0; if (!R0 || R0.z !== z) { const old = R0; R0 = mk(z); if (old) { old.feeding = false; const l = old.P[old.P.length - 1]; if (l) { R0.s = l.s; R0.last = old.last.slice(); R0.P.push(Object.assign({}, l)); } } } ribPush(R0, F.x + Math.cos(a) * (o.r || 62) - F.vx * (1 - i / n), F.y - 96 - F.vy * (1 - i / n) + Math.sin(a) * 15 - 40 * (ph ? 1 : 0), 1); } } }); } }
FXM.red_d2 = {   // 升龙炎拳：脚下炸开，两条火绕着身体拧上去，拳头顶着一根火柱
  cues: [[2, F => { fxBlast(F.x + F.face * 14, GROUND + 6, -Math.PI / 2, 300, 34, { tint: tintK(F), tall: 1.25 }); fxGroundRing(F.x, 230, 16, '255,176,110', 0.9); fxCrack(F.x, 84, fireRgb(F)); fxFloorLight(F.x, 260, fireRgb(F), 0.8, 26); fxRocks(F.x, GROUND, 10, { lit: [236, 140, 80], sp: 0.5 }); fxPuff(F.x, GROUND - 2, 5, { dir: 0, spread: 0.3, sp: 2 }); fxPuff(F.x, GROUND - 2, 5, { dir: Math.PI, spread: 0.3, sp: 2 }); fxHelix(F, fireK(F), 16, 0.62, { rib: { rise: 16, st: 1.4 } }); fxTrail(F, 'hdF', fireK(F), 22, 24, { life: 18, rise: 10, st: 1.5, z: 0 }); }]],
  run(F, M, f) { if (F.landF < 0 && f < 28) fxFire(M, 'hdF', 0.8); }
};
// 斜着砸下来（流星火踵 / 天降重拳）：前面一道被压出来的弧形火壳，后面拖长火
function fxMeteor(F, nm, k, w) {
  const ser = F.actSerial, tint = tintK(F); fxTrail(F, nm, k, w, 60, { life: 17, rise: 8, st: 1.8, z: 0 }); fxTrail(F, G => { const q = fxPt(G, nm); return [q[0] - G.face * 10, q[1] - 24]; }, k, w * 0.6, 60, { life: 14, rise: 8, st: 1.8, z: 0 });
  fxAdd({ z: 1, life: 70, draw(c, t) { const q = fxPt(F, nm), a = Math.atan2(F.vy || 1, F.vx || F.face), g = Math.min(1, t / 3), P = []; for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1, r = (w * 2.1) * g, b = u * 1.9; P.push([q[0] + Math.cos(a) * (Math.cos(b) * r * 1.05 - r * 0.25) - Math.sin(a) * Math.sin(b) * r, q[1] + Math.sin(a) * (Math.cos(b) * r * 1.05 - r * 0.25) + Math.cos(a) * Math.sin(b) * r, w * 0.42 * (1 - Math.abs(u) * 0.75), 0.1 + Math.abs(u) * 0.45 + 0.05 * Math.sin(t), u * 90 + t * 9]); } stripDraw(c, P.slice(0, 8).reverse(), k, 1.2); stripDraw(c, P.slice(7), k, 1.2); uFlame(c, q[0], q[1], 120 * g, t * 1.1, { rot: a - Math.PI / 2 , a: 0.9, wide: 1.5, tint }); fxGlow(c, q[0], q[1], w * 3.2, k === 'crim' ? RGB.crim : '255,170,80', 0.6); }, step(o) { if (F.actSerial !== ser || F.state !== 'action' || F.landF >= 0) o.dead = true; } });
}
function fxFireLand(F, sc) { const x = F.x + F.face * 26, k = fireK(F); fxBlast(x, GROUND + 6, -Math.PI / 2 + F.face * 0.25, 240 * sc, 32, { tint: tintK(F) }); fxGroundRing(x, 210 * sc, 17, '255,176,110', 0.9); fxCrack(x, 90 * sc, fireRgb(F)); fxFloorLight(x, 260 * sc, fireRgb(F), 0.8, 28); fxRocks(x, GROUND, 10, { lit: [236, 140, 80], sp: 0.5 }); fxPuff(x, GROUND - 2, 7, { dir: A0(F), spread: 0.3, sp: 2.4 }); fxLance(x, GROUND - 8, A0(F), 200 * sc, 15, k, { grow: 5, life: 20, rise: 34, push: 0.1 }); fxSparks(x, GROUND - 6, 20, AG(F, 0.7), 0.7, { sp: 1 }); }
FXM.red_a2 = { cues: [[1, (F, M) => { fxGather(() => fxPt(F, 'ftF'), 80, 12, 6, '255,184,96'); }], [6, F => { fxMeteor(F, 'ftF', fireK(F), 22); fxRingPop(F.x - F.face * 20, F.y - 80, Math.PI / 4 * F.face + (F.face < 0 ? Math.PI : 0), 14, 80, 12, '255,206,150', 6, 0); }]],
  run(F, M, f) { fxFire(M, 'ftF', 1.2); if (F.landF >= 0 && !M.m.land) { M.m.land = 1; fxFireLand(F, 1); } } };
FXM.red_d3 = {};
// 拳王附身：火更红更集中，一拳就是一道冲击
FXM.red_b1 = { cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.1); fxTrail(F, 'hdF', 'crim', 14, 7, { life: 12 }); }], [3, F => { fxPunch(F, 'hdF', 3, 150, 17, 0, { ring: 48, sp: 12 }); fxRingPop(...LP(F, 128, 150), A0(F), 6, 34, 10, '255,150,130', 4, 1, 0.28, 0.6); fxFoot(F, -1, 5); }]] };
FXM.red_b2 = {
  cues: [[1, (F, M) => { fxFire(M, 'hdF', 1.2); fxFire(M, 'hdB', 1.2); }], [6, F => { fxRushFire(F, 38); fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }],
    ...[8, 12, 16, 20, 24, 28, 32, 36].map((f, i) => [f, F => { const y = [150, 128, 168, 138, 116, 160, 132, 150][i], q = LP(F, 44, y); fxLance(q[0], q[1], AG(F, [0.1, -0.06, 0.16, 0, -0.1, 0.12, -0.04, 0.05][i]), 132, 10, 'crim', { grow: 2, life: 9 }); fxRingPop(q[0] + F.face * 52, q[1], A0(F), 4, 24, 6, '255,160,140', 3, 1, 0.28, 0.55); }]),
    [39, F => { const x = F.x + F.face * 60, y = F.y - 142; fxLance(x - F.face * 16, y, A0(F), 270, 30, 'crim', { grow: 3, life: 17, push: 0.1 }); for (let i = 0; i < 3; i++) fxRingPop(x + F.face * (20 + i * 56), y, A0(F), 10, 74 - i * 14, 10 + i * 2, '255,170,150', 6 - i); fxSparks(x, y, 26, A0(F), 0.35, { sp: 1.3 }); fxFoot(F, -1, 10); fxFloorLight(x, 260, RGB.crim, 0.7, 22); }]],
  run(F, M, f) { if (f < 46) { fxFire(M, 'hdF', 0.8); if (f < 38) fxFire(M, 'hdB', 0.7); } }
};
FXM.red_b3 = {   // 致命勾拳：全身的火抽到一只拳头上，兜一个大圈砸过去
  cues: [[1, F => { fxGather(() => fxPt(F, 'hdF'), 170, 30, 13, '255,110,84'); fxGather(() => fxPt(F, 'hdF'), 80, 14, 13, '255,226,196'); fxFloorLight(F.x, 170, RGB.crim, 0.7, 22); fxAdd({ z: 1, life: 14, draw(c, t) { const q = fxPt(F, 'hdF'), k = t / 14; fxGlow(c, q[0], q[1], 30 + 60 * k, RGB.crim, 0.7 * k); fxGlow(c, q[0], q[1], 8 + 16 * k, '255,250,240', k); } }); }],
    [11, F => { fxArc(F, 'crim', { cx: 34, cy: -128, rx: 128, ry: 40, tilt: -0.22, a0: Math.PI * 1.15, sw: -4.7, w: 30, len: 6, life: 19, split: true }, { st: 1.5, rise: 24 }); fxArc(F, 'crim', { cx: 34, cy: -146, rx: 100, ry: 28, tilt: -0.22, a0: Math.PI * 1.1, sw: -4.2, w: 13, len: 6, life: 16, split: true, delay: 1 }, { st: 1.8, rise: 24 }); }],
    [13, F => { fxFoot(F, -1, 10); const q = LP(F, 84, 146); fxRingPop(q[0], q[1], AG(F, 0.3), 14, 110, 12, '255,170,150', 8); }]],
  run(F, M, f) { if (f < 24) fxFire(M, 'hdF', f < 13 ? 0.6 + f * 0.09 : 1.8); }
};
FXM.red_bd1 = {   // 摇闪：低头钻过去，身后留两条蛇形的火线，再一拳掏在肚子上
  cues: [[1, F => { fxTrail(F, G => [G.x - G.face * 8, G.y - 100 - 34 * Math.sin(G.actF * 0.5)], 'crim', 15, 17, { z: 0, life: 15, rise: 8 }); fxTrail(F, G => [G.x - G.face * 20, G.y - 14], 'crim', 10, 17, { z: 0, life: 17, rise: 24 }); fxPuff(F.x, GROUND - 2, 7, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }],
    [15, (F, M) => { fxFire(M, 'hdF', 1.6); fxTrail(F, 'hdF', 'crim', 20, 23, { life: 14 }); }], [17, F => { fxPunch(F, 'hdF', 17, 160, 24, 0.12, { ring: 60, sp: 14 }); fxFloorLight(F.x + F.face * 60, 190, RGB.crim, 0.7, 18); fxFoot(F, -1, 6); }]]
};
FXM.red_ba2 = { cues: [[1, F => fxGather(() => fxPt(F, 'hdF'), 110, 20, 6, '255,130,96')], [6, F => { fxMeteor(F, 'hdF', 'crim', 28); fxRingPop(F.x - F.face * 10, F.y - 110, Math.PI / 4 * F.face + (F.face < 0 ? Math.PI : 0), 16, 100, 12, '255,170,150', 7, 0); }]],
  run(F, M, f) { fxFire(M, 'hdF', 1.4); if (F.landF >= 0 && !M.m.land) { M.m.land = 1; fxFireLand(F, 1.25); } } };

// ---------- 安皇通用（每一招的编排在 03j_spirit.js） ----------
const goldLow = (F, x, w) => { fxGroundZap(x, 110, 3, 0, F.bulkT > 0, 10); fxPuff(x, GROUND - 2, 4, { dir: A0(F), spread: 0.4, sp: 1.2, sz: 0.8, a: 0.35 }); };
// 安皇砸地：裂坑 + 翘起的地板 + 碎石 + 地面电弧 + 从坑里倒着窜上去的雷
function fxSlam(x, sc, gold) {
  const rgb = gold ? RGB.gold : RGB.volt, lit = gold ? [255, 214, 140] : [150, 206, 255];
  fxShade(x, GROUND - 60, 260 * sc, 0.5, 22); fxCrack(x, 130 * sc, rgb, { n: 12, hot: 60, life: 150 }); fxSlabs(x, 104 * sc, Math.round(9 * sc), lit); fxRocks(x, GROUND, Math.round(18 * sc), { sp: 0.62, lit, z: 0 }); fxRocks(x, GROUND, 7, { sp: 0.5, lit });
  fxGroundRing(x, 330 * sc, 20, gold ? '255,226,186' : '170,214,255', 1); fxGroundRing(x, 210 * sc, 15, '255,255,255', 0.7); fxGroundZap(x, 290 * sc, 8, 0, gold, 20); fxFloorLight(x, 340 * sc, rgb, 0.9, 26); fxGlowPop(x, GROUND - 20, 130 * sc, rgb, 0.7, 10, 0);
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.36 + fxRnd(-0.1, 0.1), l = fxRnd(110, 230) * sc; fxZapLine([x + (i - 2) * 16, GROUND], [x + (i - 2) * 16 + Math.cos(a) * l, GROUND + Math.sin(a) * l], 3.4 - Math.abs(i - 2) * 0.6, fxRnd(9, 14), { z: 0, gold: gold || i === 3, br: 3 }); }
  for (const d of [0, Math.PI]) fxPuff(x, GROUND - 4, 9, { dir: d, spread: 0.45, sp: 3.2 * sc, sz: 1.3, a: 0.55, life: 42 }); fxPuff(x, GROUND - 8, 6, { dir: -Math.PI / 2, spread: 0.7, sp: 2, sz: 1.3, a: 0.4, up: 0.5, life: 44 }); fxSparks(x, GROUND - 6, 30, -Math.PI / 2, 1.2, { blue: !gold, sp: 1.1 });
}
function fxRushVolt(F, until) { const k = voltK(F); fxTrail(F, G => [G.x - G.face * 18, G.y - 150], k, 9, until, { z: 0, life: 10 }); fxTrail(F, G => [G.x - G.face * 24, G.y - 92], k, 16, until, { z: 0, life: 12 }); fxTrail(F, G => [G.x - G.face * 14, G.y - 6], k, 8, until, { z: 0, life: 15 }); }
const fxCrackTip = (F, sc) => { const h = fxPt(F, 'hdF'), x = h[0] + F.face * (F.beltLen || 200), y = h[1] + 4; fxGlowPop(x, y, 34 * sc, '255,255,255', 1, 7); fxGlowPop(x, y, 110 * sc, RGB.volt, 0.7, 11, 0); fxRingPop(x, y, A0(F), 8, 74 * sc, 9, '200,230,255', 5, 1, 0.5); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + fxRnd(-0.3, 0.3), l = fxRnd(46, 96) * sc; fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.2, fxRnd(6, 11), { br: 2, gold: i % 3 === 0, z: i % 2 }); } fxSparks(x, y, 20, A0(F), 1.6, { blue: true, sp: 0.9, life: 18 }); };

// ================= 跳跃 / 落地 =================
// 起跳：隆帝脚下一圈火往外卷、火舌跟着脚往上抽；安皇是一道雷从地里倒着劈到脚底，地面电弧爬开。
// 二段跳：在空中踩一脚——隆帝踩出一片往下喷的火，安皇踩碎一圈电。落地小一号。
function jumpFx(F, air) { const id = F.id, x = F.x, y = F.y; fxq(() => fxJumpAt(id, x, y, air, F)); }
function landFx(F) { const id = F.id, x = F.x, h = Math.min(1, Math.abs(F.vx) / 10), bulk = F.bulkT > 0, box = F.boxT > 0; fxq(() => fxLandAt(id, x, bulk, box)); }
// 贴地一圈火：沿压扁的椭圆铺火带，近的画前面、远的画后面，往外推、往上烧
function fxFireRing(x, y, r1, w, life, o = {}) { for (const z of [0, 1]) fxAdd({ z, life, draw(c, t, q) { const k = t / life, r = r1 * (0.25 + 0.75 * uOut(k * 1.5)), P = [], m = 18; for (let i = 0; i <= m; i++) { const u = i / m, a = (z ? 0 : Math.PI) + u * Math.PI, n = uHash(q.seed + i * 1.3) - 0.5; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r * (o.sq || 0.17) - (o.rise || 26) * k * (0.6 + n) + n * 5, w * (0.7 + 0.5 * Math.sin(Math.PI * u)) * (0.7 + 0.6 * uHash(q.seed + i)) * (0.6 + 0.7 * uOut(k * 2)), Math.min(0.99, 0.05 + k * 0.95), u * r * 2.4 + (z ? 0 : 130)]); } stripDraw(c, P, o.kind || 'fire', 1.1, z ? 0.92 : 1); } }); }
function fxStepUp(F, kind, w, n) { const T0 = FX.T, st = { y: F.y }; for (const l of ['ftF', 'ftB']) fxRib({ kind, w: l === 'ftF' ? w : w * 0.7, life: 13, z: 0, rise: kind === 'fire' || kind === 'crim' ? 12 : 0, feed: (R, t) => { if (t > n || F.state !== 'air' || F.hidden) return false; const q = fxPt(F, l); ribPush(R, q[0], q[1] + 6, 1 - t / n * 0.55); } }); }
function fxJumpAt(id, x, y, air, F) {
  const box = F.boxT > 0, bulk = F.bulkT > 0;
  if (id === 'red') {
    const k = box ? 'crim' : 'fire', rgb = box ? RGB.crim : RGB.fire, tint = box ? 'crim' : undefined;
    if (!air) { fxFireRing(x, GROUND + 4, 120, 13, 24, { kind: k }); fxBlast(x, GROUND + 6, -Math.PI / 2, 170, 26, { tint, tall: 0.85 }); fxGroundRing(x, 170, 14, '255,184,120', 0.8); fxFloorLight(x, 230, rgb, 0.8, 24); fxCrack(x, 58, rgb, { n: 7, life: 70 }); for (const d of [0, Math.PI]) fxPuff(x, GROUND - 2, 5, { dir: d, spread: 0.3, sp: 1.9, a: 0.4 }); fxSparks(x, GROUND - 6, 18, -Math.PI / 2, 1, { sp: 0.8 }); fxStepUp(F, k, 14, 15); }
    else { fxFireRing(x, y + 6, 92, 13, 19, { kind: k, sq: 0.24, rise: -14 }); fxBlast(x, y - 2, Math.PI / 2, 190, 26, { tint, tall: 0.95 }); fxRingPop(x, y + 4, Math.PI / 2, 12, 96, 11, '255,206,150', 5, 0, 0.24); fxSparks(x, y + 6, 20, Math.PI / 2, 0.8, { sp: 0.9 }); fxGlowPop(x, y + 10, 100, rgb, 0.6, 12, 0); fxStepUp(F, k, 13, 12); }
  } else {
    const g = bulk;
    if (!air) { fxGlowPop(x, GROUND - 26, 120, g ? RGB.gold : RGB.volt, 0.85, 12, 0); fxGlowPop(x, GROUND - 6, 60, '255,255,255', 0.9, 7, 0, 0.4); for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.62 + fxRnd(-0.12, 0.12), l = fxRnd(80, 150); fxZapLine([x + (i - 1.5) * 14, GROUND], [x + (i - 1.5) * 14 + Math.cos(a) * l, GROUND + Math.sin(a) * l], 3, fxRnd(8, 13), { br: 3, gold: g || i === 2, z: 0 }); }
      for (let i = 0; i < 4; i++) fxZapLine([x + fxRnd(-40, 40), GROUND + 2], () => { const q = fxPt(F, i % 2 ? 'ftB' : 'ftF'); return [q[0], q[1] + 4]; }, 5 - i, 12 + i * 2, { br: 3, gold: g || i === 1, z: i % 2, amp: 0.34 }); fxGroundZap(x, 210, 9, 0, g, 20); fxGroundRing(x, 190, 13, g ? '255,226,186' : '170,214,255', 0.9); fxFloorLight(x, 220, g ? RGB.gold : RGB.volt, 0.85, 18); fxCrack(x, g ? 90 : 56, g ? RGB.gold : RGB.volt, { n: 8, life: 70, hot: 36 }); for (const d of [0, Math.PI]) fxPuff(x, GROUND - 2, g ? 8 : 4, { dir: d, spread: 0.3, sp: g ? 2.6 : 1.7, a: 0.45 }); if (g) fxRocks(x, GROUND, 10, { sp: 0.45, lit: [255, 214, 140] }); fxSparks(x, GROUND - 4, 16, -Math.PI / 2, 1.2, { blue: !g, sp: 0.7, life: 18 }); fxStepUp(F, g ? 'gold' : 'volt', 13, 14); }
    else { const yy = y + 8; for (const z of [0, 1]) fxAdd({ z, life: 14, draw(c, t, q) { const k = t / 14, r = 24 + 66 * uOut(k * 1.6), s = q.seed + (t >> 1) * 7; c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; for (let j = 0; j < 2; j++) { c.beginPath(); let on = false; for (let i = 0; i <= 14; i++) { if (uHash(s + i * 3 + j) < k * 0.7) { on = false; continue; } const a = (z ? 0 : Math.PI) + i / 14 * Math.PI, n = (uHash(s + i + j * 20) - 0.5) * 20, X = x + Math.cos(a) * (r + n - j * 12), Y = yy + Math.sin(a) * (r + n) * 0.22 + n * 0.3; on ? c.lineTo(X, Y) : c.moveTo(X, Y); on = true; } c.strokeStyle = `rgba(${g || j ? RGB.gold : RGB.volt},${0.24 * (1 - k)})`; c.lineWidth = 9; c.stroke(); c.strokeStyle = `rgba(238,248,255,${1 - k * k})`; c.lineWidth = 2 - j * 0.6; c.stroke(); } } });
      for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i - 2) * 0.4 + fxRnd(-0.1, 0.1), l = fxRnd(60, 130); fxZapLine([x + (i - 2) * 9, yy], [x + (i - 2) * 9 + Math.cos(a) * l, yy + Math.sin(a) * l], 2.8 - Math.abs(i - 2) * 0.5, fxRnd(7, 12), { br: 2, gold: g || i === 3, z: 0 }); } fxRingPop(x, yy, Math.PI / 2, 10, 84, 10, '200,230,255', 4, 0, 0.22); fxGlowPop(x, yy, 90, g ? RGB.gold : RGB.volt, 0.6, 9, 0); fxSparks(x, yy, 14, Math.PI / 2, 1, { blue: !g, sp: 0.7, life: 16 }); fxStepUp(F, g ? 'gold' : 'volt', 12, 12); }
  }
}
function fxLandAt(id, x, bulk, box) {
  for (const d of [0, Math.PI]) fxPuff(x, GROUND - 2, bulk ? 7 : 4, { dir: d, spread: 0.25, sp: bulk ? 2.4 : 1.6, sz: bulk ? 1.2 : 0.9, a: 0.42 });
  if (id === 'red') { const rgb = box ? RGB.crim : RGB.fire; fxFireRing(x, GROUND + 4, 112, 13, 24, { kind: box ? 'crim' : 'fire', rise: 26 }); fxBlast(x, GROUND + 6, -Math.PI / 2, 120, 24, { tint: box ? 'crim' : undefined, tall: 0.75 }); fxGroundRing(x, 150, 13, '255,184,120', 0.7); fxFloorLight(x, 200, rgb, 0.75, 20); fxSparks(x, GROUND - 4, 10, -Math.PI / 2, 1.2, { sp: 0.55, life: 18 }); }
  else { for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.7, l = fxRnd(50, 96); fxZapLine([x + (i - 1.5) * 16, GROUND], [x + (i - 1.5) * 16 + Math.cos(a) * l, GROUND + Math.sin(a) * l], 2.4, fxRnd(7, 11), { br: 2, gold: bulk || i === 1, z: 0 }); } fxGroundZap(x, 160, 7, 0, bulk, 16); fxGroundRing(x, bulk ? 190 : 150, 13, bulk ? '255,226,186' : '170,214,255', 0.7); fxFloorLight(x, 210, bulk ? RGB.gold : RGB.volt, 0.8, 16); if (bulk) { fxCrack(x, 70, RGB.gold, { n: 7, life: 60 }); fxRocks(x, GROUND, 6, { sp: 0.35, lit: [255, 214, 140] }); } fxSparks(x, GROUND - 4, 8, -Math.PI / 2, 1.3, { blue: !bulk, sp: 0.5, life: 14 }); }
}

// ================= tick 里触发的几下（走 FXQ） =================
// 爆燃：身上叠满的火一下子炸开
function liveBoom(x, y, sc, ground) { fxq(() => { fxShade(x, y, 280 * sc, 0.55, 22); if (ground) { fxBlast(x, GROUND + 6, -Math.PI / 2, 360 * sc, 44, { tall: 1.45 }); fxFireRing(x, GROUND + 4, 170 * sc, 17, 26); fxCrack(x, 120 * sc, RGB.fire, { n: 11, hot: 70, life: 150 }); fxSlabs(x, 90 * sc, 7, [255, 150, 80]); fxGroundRing(x, 300 * sc, 18, '255,184,120', 1); fxPuff(x, GROUND - 120, 7, { rgb: '58,38,42', sp: 1.4, sz: 1.8, up: 1.2, a: 0.5, life: 50, delay: 10 }); } else { fxBoom(x, y, 380 * sc, 36); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + fxRnd(-1.9, 1.9), l = fxRnd(90, 210) * sc; fxLance(x + Math.cos(a) * 20, y + Math.sin(a) * 20, a, l, fxRnd(14, 26), 'fire', { z: 0, delay: fxRnd(0, 4), grow: 4, push: 0.12, bend: fxRnd(-0.35, 0.35), life: fxRnd(14, 22) }); } fxPuff(x, y - 20, 7, { rgb: '58,38,42', sp: 1.6, sz: 1.8, up: 0.8, a: 0.5, life: 46, delay: 7 }); } fxGlowPop(x, y - (ground ? 60 : 0), 230 * sc, RGB.fire, 0.8, 15, 0); fxFloorLight(x, 320 * sc, RGB.fire, 0.9, 34); fxSparks(x, y, 40, -Math.PI / 2, ground ? 0.8 : 2.6, { sp: 1.3 }); fxRocks(x, GROUND, 12, { lit: [236, 140, 80] }); }); }
// 麻痹：天雷劈在头顶，顺着身体灌进地里
function liveSky(def) { const x = def.x; fxq(() => { fxShade(x, def.y - 120, 280, 0.6, 24); const h = fxPt(def, 'neck'); fxSkyBolt(h[0], h[1] - 40, 8, 20, {}); fxSkyBolt(h[0], GROUND, 4, 15, { gold: true, delay: 2 }); fxBodyZap(def, 14, 46); fxGroundZap(x, 260, 9, 0, false, 22); fxGroundRing(x, 280, 18, '170,214,255', 1); fxFloorLight(x, 340, RGB.volt, 0.95, 28); fxCrack(x, 90, RGB.volt, { n: 10, hot: 56 }); fxGlowPop(h[0], h[1], 200, RGB.volt, 0.7, 12, 0); fxSparks(x, def.y - 150, 34, -Math.PI / 2, 2.4, { blue: true, sp: 1.1 }); }); }

// ================= 飞行道具 / 召唤物的画法 =================
// 往前飞的火：最前面一道被风压弯的火弧，后面拖着三条长火舌，火是在烧、在翻的
function drawFireBow(ctx, x, y, dir, t, R, k, kind, tail) {
  const tint = kind === 'crim' ? 'crim' : undefined, rgb = RGB[kind];
  fxGlow(ctx, x - dir * 10, y, R * 2.6, rgb, 0.5 * k); fxGlow(ctx, x, GROUND + 6, R * 3, rgb, 0.55 * k, 0.15);
  for (let i = 0; i < (lite() ? 2 : 5); i++) { const u = lite() ? i * 2 - 1 : (i - 2) / 2, h = tail * (1.05 - 0.4 * Math.abs(u)) * (0.9 + 0.1 * Math.sin(t * 0.8 + i * 2)); uFlame(ctx, x + dir * 6 - dir * 14 * u * u, y + u * R * 0.62, h, t * 1.15 + i * 5.3, { rot: -dir * Math.PI / 2 + dir * u * -0.12, a: 0.95 * k, wide: 1.25, flip: i % 2 === 1, tint }); }
  const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16 * 2 - 1, b = u * 1.25; P.push([x + dir * (Math.cos(b) * R * 0.62 - R * 0.34), y + Math.sin(b) * R * 1.04, R * 0.23 * Math.pow(1 - u * u * 0.92, 0.7), 0.06 + 0.42 * u * u + 0.04 * Math.sin(t * 1.3 + i), u * R * 1.6 + t * 11]); }
  stripDraw(ctx, P.slice(0, 9).reverse(), kind, 1.15, k); stripDraw(ctx, P.slice(8), kind, 1.15, k);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85 * k; ctx.strokeStyle = '#fff6da'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 3; i <= 13; i++) { const p = P[i]; i === 3 ? ctx.moveTo(p[0] + dir * 5, p[1]) : ctx.lineTo(p[0] + dir * 5, p[1]); } ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  for (let i = 0; i < (lite() ? 4 : 10); i++) { const u = (t * 0.09 + uHash(i)) % 1, h = uHash(i + 9 + Math.floor(t * 0.09 + uHash(i)) * 3) - 0.5; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * k; ctx.strokeStyle = u < 0.4 ? '#fff0c0' : '#ff9a3a'; ctx.lineWidth = 1.8 - u; ctx.beginPath(); const X = x - dir * u * tail * 1.3, Y = y + h * R * 2 * (1 + u) - u * u * 26; ctx.moveTo(X, Y); ctx.lineTo(X - dir * 11, Y - 2); ctx.stroke(); }
}
FlameWave.prototype.draw = function (ctx) { ctx.save(); drawFireBow(ctx, this.x, this.y, this.dir, this.t, 54 * Math.min(1, 0.5 + this.t * 0.17), 1, 'fire', Math.min(150, 16 + this.t * 13)); ctx.restore(); };
N6Flame.prototype.draw = function (ctx) { const k = clamp((this.life - this.t + 2) / 6, 0, 1); ctx.save(); drawFireBow(ctx, this.x, this.y, this.dir, this.t, 74, k, this.owner.boxT > 0 ? 'crim' : 'fire', Math.min(170, 60 + this.t * 14)); ctx.restore(); };
// 刺拳风压：一枚压缩的深红火弹，前面顶着一圈被压扁的空气
FistWave.prototype.draw = function (ctx) {
  const k = this.t > 16 ? (22 - this.t) / 6 : 1, d = this.dir, x = this.x, y = this.y, t = this.t; ctx.save(); fxGlow(ctx, x, y, 74, RGB.crim, 0.55 * k); fxGlow(ctx, x, GROUND + 6, 110, RGB.crim, 0.4 * k, 0.15);
  for (let i = 0; i < 3; i++) uFlame(ctx, x + d * 12, y + (i - 1) * 9, 118 - Math.abs(i - 1) * 34, t * 1.2 + i * 6, { rot: -d * Math.PI / 2 + (i - 1) * -0.1 * d, a: 0.95 * k, wide: 1.1, tint: 'crim', flip: i % 2 }); fxGlow(ctx, x + d * 6, y, 20, '255,246,230', k);
  ctx.globalCompositeOperation = 'lighter'; for (const [o, r, a] of [[20, 26, 0.85], [2, 33, 0.35], [-22, 38, 0.18]]) { ctx.globalAlpha = a * k; ctx.strokeStyle = '#ffd0b8'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(x + d * o, y, 8, r + 2 * Math.sin(t), 0, 0, TAU); ctx.stroke(); } ctx.restore();
};
// 安皇跺出去的电：一排竖着的雷贴着地往前插，前面的最亮，后面的在灭
N6Bolt.prototype.draw = function (ctx) {
  const k = clamp((this.life - this.t + 2) / 6, 0, 1), d = this.dir, x = this.x, gold = this.owner.bulkT > 0, C = gold ? RGB.gold : RGB.volt; ctx.save();
  fxGlow(ctx, x, GROUND + 4, 190, C, 0.8 * k, 0.17); fxGlow(ctx, x, GROUND - 46, 100, C, 0.5 * k);
  for (let i = 0; i < (lite() ? 3 : 6); i++) { const q = Math.floor(this.t / 2) - i, X = x - d * i * 30, a = k * (1 - i / 6), s = q * 13.3 + i, h = (134 - i * 17) * (0.75 + 0.4 * uHash(s)); if (this.t < i * 2) break; fxBolt(ctx, X, GROUND + 2, X + d * (22 + 20 * uHash(s + 1)), GROUND - h, s, { w: 4 - i * 0.5, a, br: i < 3 ? 3 : 1, gold: gold || i === 1, amp: 0.34 }); }
  for (let i = 0; i < 2; i++) fxBolt(ctx, x + d * 16, GROUND + 2 + i * 6, x - d * Math.min(180, this.t * 15), GROUND + 4 + i * 5, Math.floor(this.t / 2) * 7 + i * 30, { w: 2.4 - i, a: 0.9 * k, amp: 0.14, br: 2, gold });
  const p = Math.floor(this.t / 2) * 3.7; ctx.globalAlpha = 1; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (uHash(p + i) - 0.5) * 2, r = 20 + 46 * uHash(p + i * 2); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(230,244,255,${0.8 * k})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, GROUND - 10 + Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * (r + 10), GROUND - 10 + Math.sin(a) * (r + 10)); ctx.stroke(); }
  ctx.restore();
};
// 埋在地里的火：没有铁片，是地面裂开、底下在烧；准备好以后裂缝里往外舔火
FireMine.prototype.draw = function (ctx) {
  const t = this.t, on = this.armed, f = t > this.life - 40 ? (this.life - t) / 40 : 1, k = Math.min(1, t / 8) * f, hot = on ? 0.75 + 0.25 * Math.sin(t * 0.22) : 0.28 + 0.3 * (t / 70) + (t > 50 ? 0.2 * Math.sin(t * 0.9) : 0);
  if (!this.cr) Object.defineProperty(this, 'cr', { value: fxMineCracks(), enumerable: false }); ctx.save();
  fxGlow(ctx, this.x, GROUND + 5, 96, RGB.fire, 0.75 * hot * k, 0.2); ctx.translate(this.x, GROUND + 5); ctx.scale(k, 0.26 * k); ctx.globalAlpha = 0.85 * f; ctx.fillStyle = '#140808'; ctx.fill(this.cr[0]); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hot * f; ctx.fillStyle = '#ff5a16'; ctx.fill(this.cr[1]); ctx.globalAlpha = hot * hot * 0.9 * f; ctx.fillStyle = '#ffd88a'; ctx.fill(this.cr[2]); ctx.restore();
  if (on) { ctx.save(); for (let i = 0; i < 4; i++) uFlame(ctx, this.x + (i - 1.5) * 17, GROUND + 8, (28 + 16 * uHash(i)) * (0.8 + 0.3 * Math.sin(t * 0.15 + i * 2)), t * 0.7 + i * 6, { a: 0.8 * f, flip: i % 2, wide: 1.2 }); ctx.restore(); }
};
function fxMineCracks() { const G = [new Path2D(), new Path2D(), new Path2D()]; for (let i = 0; i < 9; i++) { let a = i / 9 * TAU + fxRnd(-0.2, 0.2), x = 0, y = 0; const A = [], l = fxRnd(30, 56); for (let j = 0; j < 6; j++) { A.push([x, y, 7 * (1 - j / 6)]); a += fxRnd(-0.5, 0.5); x += Math.cos(a) * l / 5; y += Math.sin(a) * l / 5; } [1.3, 0.8, 0.35].forEach((m, g) => { A.forEach((p, j) => { const w = p[2] * m; j ? G[g].lineTo(p[0] - Math.sin(a) * w, p[1] + Math.cos(a) * w) : G[g].moveTo(p[0], p[1]); }); for (let j = 5; j > 0; j--) G[g].lineTo(A[j][0] + Math.sin(a) * A[j][2] * m, A[j][1] - Math.cos(a) * A[j][2] * m); G[g].closePath(); }); } return G; }
// 热视线：中间一根实心的光，外面裹着抖动的热流，打在人身上溅火星
function drawHeatBeams(ctx, eyes, dx, dy, len, k, t) {
  if (k <= 0) return; const nx = -dy, ny = dx, a0 = Math.atan2(dy, dx); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  eyes.forEach((e, n) => {
    const g = ctx.createLinearGradient(e[0], e[1], e[0] + dx * len, e[1] + dy * len); g.addColorStop(0, 'rgba(255,40,26,1)'); g.addColorStop(0.7, 'rgba(255,40,26,0.75)'); g.addColorStop(1, 'rgba(255,30,20,0)');
    ctx.strokeStyle = g; for (const [w, a] of [[46, 0.1], [24, 0.24], [11, 0.75]]) { ctx.globalAlpha = a * k; ctx.lineWidth = w * (0.85 + 0.15 * Math.sin(t * 2.1 + n)); ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + dx * len, e[1] + dy * len); ctx.stroke(); }
    ctx.globalAlpha = k; ctx.strokeStyle = '#fff4ea'; ctx.lineWidth = 3.6 * k; ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + dx * len * 0.9, e[1] + dy * len * 0.9); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,150,120,0.8)'; ctx.lineWidth = 1.2; for (let j = 0; j < (lite() ? 1 : 2); j++) { ctx.beginPath(); for (let s = 0; s <= len; s += 26) { const w = Math.sin(s * 0.045 - t * 1.6 + j * Math.PI + n) * (5 + s * 0.012), X = e[0] + dx * s + nx * w, Y = e[1] + dy * s + ny * w; s ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); }
    fxGlow(ctx, e[0], e[1], 44 * k, '255,50,36', 0.9); fxGlow(ctx, e[0], e[1], 13 * k, '255,250,244', 1);
  });
  for (let i = 0; i < 12; i++) { const u = (t * 0.06 + uHash(i * 3)) % 1, s = u * len * 0.8, w = (uHash(i + Math.floor(t * 0.06 + uHash(i * 3)) * 5) - 0.5) * 40 * (0.4 + u); ctx.globalAlpha = (1 - u) * k; ctx.strokeStyle = '#ffb49a'; ctx.lineWidth = 1.6; ctx.beginPath(); const X = eyes[0][0] + dx * s + nx * w, Y = eyes[0][1] + dy * s + ny * w; ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a0) * 15, Y + Math.sin(a0) * 15); ctx.stroke(); } ctx.restore();
}
// 地裂：地板一块块顶起来往前跑，缝里漏着金光
Quake.prototype.draw = function (ctx) {
  const x = this.x, d = this.dir, t = this.t; ctx.save(); fxGlow(ctx, x, GROUND + 6, 150, RGB.gold, 0.7, 0.17); fxGlow(ctx, x, GROUND - 24, 80, RGB.gold, 0.45);
  for (let i = 7; i >= 0; i--) {
    const c = Math.floor(t / 2) - i; if (c < 0) continue; const u = (i + (t % 2) / 2) / 8, X = x - d * (i * 22 + (t % 2) * 11), h = j => uHash(c * 7.7 + j), up = Math.sin(Math.PI * Math.min(1, 0.32 + u * 0.68)) * (54 + 34 * h(1)), w = 13 + 12 * h(2), lean = d * (8 + 16 * h(3)), g = ctx.createLinearGradient(X, GROUND + 4, X + lean, GROUND - up);
    g.addColorStop(0, i < 4 ? '#ffcf86' : '#8a6a58'); g.addColorStop(0.22, '#8d6f62'); g.addColorStop(1, '#3a2a34'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X - w, GROUND + 6); ctx.lineTo(X - w * 0.5 + lean * 0.5, GROUND - up * 0.72); ctx.lineTo(X + lean, GROUND - up); ctx.lineTo(X + w * 0.6 + lean * 0.7, GROUND - up * 0.6); ctx.lineTo(X + w, GROUND + 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,180,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X - w * 0.5 + lean * 0.5, GROUND - up * 0.72); ctx.lineTo(X + lean, GROUND - up); ctx.lineTo(X + w * 0.6 + lean * 0.7, GROUND - up * 0.6); ctx.stroke(); ctx.strokeStyle = 'rgba(20,10,18,0.6)'; ctx.beginPath(); ctx.moveTo(X + lean, GROUND - up); ctx.lineTo(X + lean * 0.4 + 2, GROUND - up * 0.4); ctx.lineTo(X - 3, GROUND); ctx.stroke();
  }
  const s = Math.floor(t / 2) * 9.1; fxBolt(ctx, x + d * 14, GROUND, x + d * 40, GROUND - 92, s, { w: 2.6, gold: true, br: 3 }); fxBolt(ctx, x + d * 20, GROUND + 4, x - d * Math.min(170, t * 11), GROUND + 5, s + 5, { w: 2, gold: true, amp: 0.12 }); ctx.restore();
};
