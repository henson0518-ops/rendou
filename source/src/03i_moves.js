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

// ---------- 安皇 平A：手脚划过的地方留电，越重越粗 ----------
const goldLow = (F, x, w) => { fxGroundZap(x, 110, 3, 0, F.bulkT > 0, 10); fxPuff(x, GROUND - 2, 4, { dir: A0(F), spread: 0.4, sp: 1.2, sz: 0.8, a: 0.35 }); };
FXM.gold_n1 = {   // 重掌：从头顶劈到身前，掌心压着一道电往下砸
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.2); }], [2, F => fxArc(F, voltK(F), { cx: 6, cy: -122, rx: 86, ry: 112, tilt: 0.1, a0: -2.35, sw: 2.75, w: 17, len: 4, life: 12 })],
    [5, F => { const q = LP(F, 86, 108); for (let i = 0; i < 3; i++) fxZapLine(q, [q[0] + F.face * fxRnd(-10, 60), q[1] + fxRnd(50, 104)], 2, 9, { br: 2, gold: i === 2, delay: i }); fxSparks(q[0], q[1], 10, Math.PI / 2 - F.face * 0.5, 0.7, { blue: true, sp: 0.7, life: 16 }); }]] };
FXM.gold_n2 = {   // 双拳抡下来：两道电并着走，砸到底往地上炸开
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.2); fxZap(M, 'hdB', 1.2); }], [4, F => { const k = voltK(F); fxArc(F, k, { cx: 8, cy: -112, rx: 104, ry: 126, tilt: 0.25, a0: -2.7, sw: 3.35, w: 21, len: 5, life: 14 }); fxArc(F, k, { cx: 8, cy: -112, rx: 78, ry: 98, tilt: 0.25, a0: -2.6, sw: 3.2, w: 8, len: 5, life: 12, delay: 1 }); }],
    [8, F => { const x = F.x + F.face * 96; goldLow(F, x); fxFloorLight(x, 130, RGB.volt, 0.7, 12); fxZapLine([x - F.face * 8, F.y - 70], [x + F.face * 16, GROUND], 3, 9, { br: 3, node: true }); }]] };
FXM.gold_n3 = {   // 回旋鞭腿：电绕着身体转整整一圈，近的在前、远的在后
  cues: [[2, (F, M) => fxZap(M, 'ftF', 1)], [4, F => { const k = voltK(F), s = { cx: 6, cy: -128, rx: 138, ry: 34, tilt: -0.2, a0: Math.PI * 1.05, sw: -7.2, w: 17, len: 9, life: 14, split: true }; fxArc(F, k, s); fxArc(F, k, Object.assign({}, s, { rx: 112, ry: 25, w: 7, delay: 1.5 })); }],
    [8, F => { const q = fxPt(F, 'ftF'); fxRingPop(q[0], q[1], AG(F, 0.1), 8, 54, 9, '190,226,255', 5); fxSparks(q[0], q[1], 14, AG(F, 0.2), 0.6, { blue: true, sp: 0.9, life: 18 }); }]], run(F, M, f) { if (f < 15) fxZap(M, 'ftF', 0.9); } };
FXM.gold_n4 = {   // 下劈腿：脚后跟带着一道雷从天上直直砸下来
  cues: [[2, (F, M) => { fxZap(M, 'ftF', 1.2); fxTrail(F, 'ftF', voltK(F), 17, 13, { life: 13 }); fxPuff(F.x, GROUND - 2, 4, { dir: A0(F) + Math.PI, spread: 0.6, sp: 1 }); }],
    [8, F => { const x = F.x + F.face * 84; fxSkyBolt(x, F.y - 96, 3.6, 9, { ox: F.face * 26, gold: F.bulkT > 0 }); }], [10, F => { const x = F.x + F.face * 80; fxGroundZap(x, 150, 5, 0, F.bulkT > 0, 12); fxFloorLight(x, 170, RGB.volt, 0.8, 14); fxGroundRing(x, 130, 12, '170,214,255'); fxPuff(x, GROUND - 2, 5, { dir: A0(F), spread: 0.4, sp: 1.6 }); }]], run(F, M, f) { if (f < 13) fxZap(M, 'ftF', 1); } };
FXM.gold_n5 = {   // 锁抱：上下两圈电从两边合过来，越收越紧，把人捆住
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.2); fxZap(M, 'hdB', 1.2); }], [3, F => { const k = voltK(F); fxArc(F, k, { cx: 48, cy: -170, rx: 92, ry: 24, tilt: 0.1, a0: Math.PI * 1.2, sw: 3.6, w: 12, len: 5, life: 12, split: true }); fxArc(F, k, { cx: 48, cy: -104, rx: 92, ry: 24, tilt: -0.1, a0: Math.PI * 0.9, sw: -3.6, w: 12, len: 5, life: 12, split: true }); }]],
  run(F, M) { if (F.hitConfirm && !M.m.tie) { M.m.tie = 1; const o = F.opp, gold = F.bulkT > 0; for (const z of [0, 1]) for (let j = 0; j < 3; j++) fxAdd({ z, life: 18, draw(c, t, q) { const k = t / 18, r = 78 - 44 * uOut(t / 7), y = o.y - 84 - j * 46, s = q.seed + (t >> 1) * 5 + j * 9; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = (z ? 0 : Math.PI) + i / 12 * Math.PI, n = (uHash(s + i) - 0.5) * 16, X = o.x + Math.cos(a) * (r + n), Y = y + Math.sin(a) * 13 + n * 0.6 + (uHash(s + i * 2) - 0.5) * 8; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; for (const [w, a, col] of [[9, 0.18, gold || j === 1 ? RGB.gold : RGB.volt], [2, 1, '236,247,255']]) { c.strokeStyle = `rgba(${col},${a * (1 - k * k)})`; c.lineWidth = w * (1 - k * 0.5); c.stroke(); } } }); fxBodyZap(o, 6, 22, gold); } } };
FXM.gold_n6 = {   // 过肩摔：被抡的人身上拖着电画出一个大弧，砸地那一下地板掀起来、电往四面爬
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.2); fxZap(M, 'hdB', 1.2); }]],
  run(F, M, f) {
    const m = M.m, gold = F.bulkT > 0, k = voltK(F);
    if (F.hugF >= 0 && !m.grab) { m.grab = 1; const o = F.opp; fxBodyZap(o, 7, 20, gold); for (const [n, w] of [['hip', 20], ['neck', 11]]) fxTrail(F, G => fxPt(G.opp, n), k, w, F.hugF + 14, { life: 14, z: 0 }); }
    if (F.hugF >= 0 && f < F.hugF + 14) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 0.9); }
    if (F.hugF >= 0 && f >= F.hugF + 15 && !m.slam) { m.slam = 1; fxSlam(F.x - F.face * 90, 1, gold); }
    if (F.hugF < 0 && f >= 9 && !m.stomp && F.hitSer !== F.actSerial) { m.stomp = 1; const x = F.x + F.face * 60; fxGroundZap(x, 200, 5, F.face, gold); fxGroundRing(x, 150, 14, '170,214,255'); fxFloorLight(x, 190, RGB.volt, 0.8, 16); fxCrack(x, 60, RGB.volt, { n: 7 }); fxPuff(x, GROUND - 2, 6, { dir: A0(F), spread: 0.4, sp: 1.6 }); }
  }
};
// 安皇砸地：裂坑 + 翘起的地板 + 碎石 + 地面电弧 + 从坑里倒着窜上去的雷
function fxSlam(x, sc, gold) {
  const rgb = gold ? RGB.gold : RGB.volt, lit = gold ? [255, 214, 140] : [150, 206, 255];
  fxShade(x, GROUND - 60, 260 * sc, 0.5, 22); fxCrack(x, 130 * sc, rgb, { n: 12, hot: 60, life: 150 }); fxSlabs(x, 104 * sc, Math.round(9 * sc), lit); fxRocks(x, GROUND, Math.round(18 * sc), { sp: 0.62, lit, z: 0 }); fxRocks(x, GROUND, 7, { sp: 0.5, lit });
  fxGroundRing(x, 330 * sc, 20, gold ? '255,226,186' : '170,214,255', 1); fxGroundRing(x, 210 * sc, 15, '255,255,255', 0.7); fxGroundZap(x, 290 * sc, 8, 0, gold, 20); fxFloorLight(x, 340 * sc, rgb, 0.9, 26); fxGlowPop(x, GROUND - 20, 130 * sc, rgb, 0.7, 10, 0);
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.36 + fxRnd(-0.1, 0.1), l = fxRnd(110, 230) * sc; fxZapLine([x + (i - 2) * 16, GROUND], [x + (i - 2) * 16 + Math.cos(a) * l, GROUND + Math.sin(a) * l], 3.4 - Math.abs(i - 2) * 0.6, fxRnd(9, 14), { z: 0, gold: gold || i === 3, br: 3 }); }
  for (const d of [0, Math.PI]) fxPuff(x, GROUND - 4, 9, { dir: d, spread: 0.45, sp: 3.2 * sc, sz: 1.3, a: 0.55, life: 42 }); fxPuff(x, GROUND - 8, 6, { dir: -Math.PI / 2, spread: 0.7, sp: 2, sz: 1.3, a: 0.4, up: 0.5, life: 44 }); fxSparks(x, GROUND - 6, 30, -Math.PI / 2, 1.2, { blue: !gold, sp: 1.1 });
}

// ---------- 安皇 技能 ----------
function fxRushVolt(F, until) { const k = voltK(F); fxTrail(F, G => [G.x - G.face * 18, G.y - 150], k, 9, until, { z: 0, life: 10 }); fxTrail(F, G => [G.x - G.face * 24, G.y - 92], k, 16, until, { z: 0, life: 12 }); fxTrail(F, G => [G.x - G.face * 14, G.y - 6], k, 8, until, { z: 0, life: 15 }); }
FXM.gold_s1 = {   // 雷电连掌：人变成一道电冲过去，每一掌在对手身上炸开一朵电，最后天雷跟着掌一起到
  cues: [[1, (F, M) => { fxGather(() => fxPt(F, 'hdF'), 100, 16, 7, '170,214,255'); fxZap(M, 'hdF', 1.3); fxBodyZap(F, 4, 8); }], [6, F => { fxRushVolt(F, 24); fxGroundZap(F.x, 120, 3, -F.face); fxPuff(F.x, GROUND - 2, 7, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }]],
  run(F, M, f) {
    const m = M.m; if (f < 40) fxZap(M, 'hdF', 0.8); if (F.palmS < 0) return; const k = f - F.palmS;
    const i = Math.floor((k - 1) / 5); if (k >= 1 && k < 26 && i !== m.i) { m.i = i; const y = [152, 122, 168, 134, 146][i % 5], q = LP(F, 58, y), a = AG(F, [0.1, -0.1, 0.2, 0, 0.06][i % 5]); fxZap(M, i % 2 ? 'hdB' : 'hdF', 1.2); fxLance(q[0] - F.face * 20, q[1], a, 96, 12, voltK(F), { grow: 2, life: 8 }); fxRingPop(q[0] + F.face * 34, q[1], a, 6, 38, 7, '190,226,255', 4, 1, 0.32); }
    if (k >= 22 && !m.c) { m.c = 1; fxGather(() => fxPt(F, 'hdF'), 120, 18, 5, '200,230,255'); }
    if (k >= 26 && !m.fin) { m.fin = 1; const q = LP(F, 78, 138); fxLance(q[0] - F.face * 40, q[1], A0(F), 230, 26, voltK(F), { grow: 2.4, life: 13 }); for (let j = 0; j < 2; j++) fxRingPop(q[0] + F.face * (20 + j * 60), q[1], A0(F), 12, 92 - j * 26, 11, '200,230,255', 7 - j * 2); fxSkyBolt(q[0] + F.face * 24, GROUND, 6, 15, { ox: -F.face * 70 }); fxGroundZap(q[0], 230, 6, 0, false, 16); fxFloorLight(q[0], 280, RGB.volt, 0.9, 20); fxFoot(F, -1, 8); }
  }
};
// 皮带上跑的电：沿着皮带的形状走（和 drawProp 用同一条曲线），头上一团，越往后越细
function fxBelt(F, gold) { const ser = F.actSerial; fxAdd({ z: 1, life: 40, step(o) { if (F.actSerial !== ser || F.state !== 'action') o.dead = true; }, draw(c, t, o) { const n = F.beltLen || 0; if (n < 14) return; const h = fxPt(F, 'hdF'), P = []; for (let i = 0; i <= 16; i++) { const u = i / 16; P.push([h[0] + F.face * u * n, h[1] + Math.sin(u * 7 + FRAME * 0.6) * (F.beltAmp || 0) * u + u * 6]); } c.globalCompositeOperation = 'lighter'; c.lineJoin = c.lineCap = 'round'; const T = o.seed + (FX.T >> 1) * 3.7;
  for (let j = 0; j < 3; j++) { c.beginPath(); P.forEach((p, i) => { const k = 5 + 13 * Math.sin(Math.PI * i / 16) * (j ? 1 : 0.4), X = p[0] + (uHash(T + i + j * 40) - 0.5) * 10, Y = p[1] + (uHash(T + i * 3 + j * 20) - 0.5) * 2 * k; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.strokeStyle = `rgba(${j === 1 ? RGB.gold : RGB.volt},0.25)`; c.lineWidth = 7; c.stroke(); c.strokeStyle = j === 1 ? '#fff0c4' : '#eaf6ff'; c.lineWidth = j ? 1.3 : 2; c.stroke(); } const e = P[16]; fxGlow(c, e[0], e[1], 46, RGB.volt, 0.7); fxGlow(c, e[0], e[1], 13, '255,255,255', 1); } }); }
const fxCrackTip = (F, sc) => { const h = fxPt(F, 'hdF'), x = h[0] + F.face * (F.beltLen || 200), y = h[1] + 4; fxGlowPop(x, y, 34 * sc, '255,255,255', 1, 7); fxGlowPop(x, y, 110 * sc, RGB.volt, 0.7, 11, 0); fxRingPop(x, y, A0(F), 8, 74 * sc, 9, '200,230,255', 5, 1, 0.5); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + fxRnd(-0.3, 0.3), l = fxRnd(46, 96) * sc; fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.2, fxRnd(6, 11), { br: 2, gold: i % 3 === 0, z: i % 2 }); } fxSparks(x, y, 20, A0(F), 1.6, { blue: true, sp: 0.9, life: 18 }); };
FXM.gold_s2 = { cues: [[3, (F, M) => { fxZap(M, 'hdF', 1.2); fxTrail(F, 'hdF', voltK(F), 12, 12, { life: 12 }); }], [10, F => fxBelt(F)], [15, F => fxCrackTip(F, 1)], [18, F => { const o = F.opp; if (F.hitConfirm) { fxBodyZap(o, 6, 20); fxTrail(F, G => fxPt(G.opp, 'hip'), voltK(F), 12, 30, { z: 0, life: 10 }); } }]], run(F, M, f) { if (f < 30) fxZap(M, 'hdF', 0.7); } };
FXM.gold_s3 = {   // 爆衣变身：电从地里往身上爬，喊到最后一个字地裂、气浪推开
  cues: [[1, F => { for (let i = 0; i < 16; i++) { const a = i * 2.4, x = F.x + Math.cos(a) * fxRnd(70, 170), n = ['knF', 'hdF', 'hdB', 'neck', 'hip', 'knB'][i % 6]; fxZapLine([x, GROUND + fxRnd(0, 10)], () => fxPt(F, n), 1.4 + i * 0.12, 8, { gold: i % 2, br: 2, delay: i * BULK_CHG / 17, z: i % 2 }); } fxFloorLight(F.x, 200, RGB.gold, 0.7, BULK_CHG + 16); for (let i = 0; i < 4; i++) fxAdd({ z: 0, life: 14, delay: 4 + i * 10, draw(c, t) { const k = t / 14; uRing(c, F.x, GROUND + 2, 210 * (1 - uIn(k)) + 20, 3, RGB.gold, 0.7 * Math.sin(Math.PI * k), 0.17); } }); fxRocks(F.x, GROUND, 8, { sp: 0.2, delay: BULK_CHG - 22, lit: [255, 214, 140] }); }],
    [BULK_CHG, F => { const y = F.y - 120; fxSlam(F.x, 1.15, true); fxGlowPop(F.x, y, 280, RGB.gold, 0.75, 16, 0); for (let i = 0; i < 3; i++) fxRingPop(F.x, y, 0, 30, 250 - i * 50, 15 + i * 3, '255,240,214', 10 - i * 3, i ? 0 : 1, 0.9, 0.5); for (const o of [-120, 0, 130]) fxSkyBolt(F.x + o, GROUND, o ? 3.4 : 6, 16, { gold: true, ox: o * 0.4, delay: Math.abs(o) / 60 }); fxBodyZap(F, 8, 26, true); }]]
};
FXM.gold_d1 = {   // 对空激光：红光从四周收进眼睛
  cues: [[4, F => { const e = () => { const q = eyesWorld(F); return [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; }; fxGather(e, 120, 26, 10, '255,96,84'); fxAdd({ z: 1, life: 10, draw(c, t) { const k = t / 10; for (const q of eyesWorld(F)) { fxGlow(c, q[0], q[1], 14 + 26 * k, '255,40,30', k); fxGlow(c, q[0], q[1], 5 + 5 * k, '255,240,230', k); } } }); }]]
};
FXM.gold_d2 = {   // 看破架势：绷紧的皮带嗡嗡响，电顺着手臂往身上爬，脚边一圈细电贴着地
  cues: [[1, F => { const ser = F.actSerial; fxFloorLight(F.x, 130, RGB.volt, 0.55, 34); for (const z of [0, 1]) fxAdd({ z, life: 32, step(o) { if (F.actSerial !== ser) o.dead = true; }, draw(c, t, o) { const k = Math.min(1, t / 5) * Math.min(1, (32 - t) / 5), a = fxPt(F, 'hdB'), b = fxPt(F, 'hdF'), s = o.seed + (FX.T >> 1) * 5;
    if (!z) { fxGlow(c, F.x, F.y - 110, 130, RGB.volt, 0.4 * k); return; }
    for (let i = 0; i < 3; i++) fxBolt(c, a[0] - F.face * 12, a[1], b[0] + F.face * 16, b[1], s + i * 9, { w: 2 - i * 0.4, a: 0.95 * k, gold: i === 1, br: 2, amp: 0.4 }); fxGlow(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 56, RGB.gold, 0.45 * k); } }); }]],
  run(F, M, f) { if (f < 28 && (f & 1) === 0) { const p = [['hdF', 'elF'], ['hdB', 'elB'], ['elF', 'neck'], ['hip', 'knF'], ['knF', 'ftF'], ['knB', 'ftB']][(f >> 1) % 6]; fxZapLine(() => fxPt(F, p[0]), () => fxPt(F, p[1]), 1.7, 7, { br: 1, amp: 0.6, gold: f % 3 === 0, z: f % 4 ? 1 : 0 }); if (f % 6 === 0) fxGroundZap(F.x, 74, 2, 0, false, 9); } }
};
FXM.gold_d2c = { cues: [[0, (F, M) => { const y = F.y - 130; fxShade(F.x, y, 240, 0.55, 18); fxGlowPop(F.x + F.face * 40, y, 40, '255,255,255', 1, 9); fxRingPop(F.x + F.face * 40, y, A0(F), 14, 150, 14, '255,236,190', 8); fxGlowPop(F.x, y, 190, RGB.gold, 0.6, 14, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, l = fxRnd(90, 160); fxZapLine([F.x + F.face * 40, y], [F.x + F.face * 40 + Math.cos(a) * l, y + Math.sin(a) * l], 2.6, 12, { gold: i % 2, br: 2, z: i % 2 }); } fxZap(M, 'hdF', 1.5); }], [2, F => { fxBelt(F); fxTrail(F, 'hdF', voltK(F), 16, 6, { life: 12 }); }], [4, F => fxCrackTip(F, 1.5)]], run(F, M, f) { if (f < 20) fxZap(M, 'hdF', 0.9); } };
FXM.gold_d3 = { cues: [[2, (F, M) => { fxZap(M, 'hdF', 1); fxTrail(F, 'hdF', voltK(F), 11, 11, { life: 11 }); }], [10, F => { const x = clamp(F.x - F.face * 55, ARENA_L + 10, ARENA_R - 10); fxGroundZap(x, 110, 5, 0); fxGroundRing(x, 100, 13, '255,226,160'); fxSkyBolt(x, GROUND - 70, 2.4, 9, { gold: true }); fxPuff(x, GROUND - 2, 5, { sp: 1.2 }); }]] };
FXM.gold_d3w = {   // 铃铛瞬雷：人化成一道雷钻过去，路上劈一路
  cues: [[0, (F, M) => { const b = F.bell(); M.m.x = F.x; fxBodyZap(F, 8, 8); if (b) { fxZapLine([b.x, GROUND], [b.x + fxRnd(-20, 20), GROUND - 210], 2.4, 8, { br: 4, gold: true }); fxFloorLight(b.x, 150, RGB.gold, 0.7, 14); } }],
    [6, (F, M) => { const x0 = M.m.x === undefined ? F.x : M.m.x, x1 = F.x, n = Math.max(2, Math.round(Math.abs(x1 - x0) / 120)); for (let i = 0; i < 4; i++) fxZapLine([x0, GROUND - 40 - i * 46], [x1, GROUND - 180 + i * 46], 5.4 - i * 0.9, 15 - i, { br: 5, amp: 0.16, gold: i === 1, z: i % 2 }); fxLance(x0, GROUND - 110, x1 > x0 ? 0 : Math.PI, Math.abs(x1 - x0), 24, 'volt', { grow: 1.5, life: 11, head: 20, tail: 60 });
      for (let i = 0; i <= n; i++) fxSkyBolt(lerp(x0, x1, i / n), GROUND, i === n ? 5.5 : 2.6, 12, { delay: i * 0.9, gold: i % 2 }); fxPuff(x0, GROUND - 80, 6, { rgb: '90,104,140', sp: 1.2, sz: 1.3 }); fxGroundZap(x1, 220, 7, 0, false, 16); fxGroundRing(x1, 230, 16, '190,226,255', 0.9); fxFloorLight(x1, 260, RGB.volt, 0.9, 20); fxBodyZap(F, 5, 16); }]]
};
FXM.gold_a2 = {   // 雷霆落：先引一道雷上身，再整个人变成雷砸到地上
  cues: [[0, (F, M) => { fxSkyBolt(F.x, F.y - 190, 4.4, 9, { top: [F.x + fxRnd(-60, 60), -60] }); fxZap(M, 'hdF', 1.5); fxZap(M, 'hdB', 1.5); }], [3, F => { fxSkyBolt(F.x, F.y - 180, 3.4, 8, { gold: true }); fxBodyZap(F, 6, 10); }],
    [7, F => { fxTrail(F, G => [G.x, G.y - 40], 'volt', 30, 60, { life: 13, z: 0 }); fxTrail(F, G => [G.x - 26, G.y - 80], 'volt', 9, 60, { life: 13, z: 0 }); fxTrail(F, G => [G.x + 26, G.y - 80], 'gold', 9, 60, { life: 13, z: 0 }); fxRingPop(F.x, F.y - 100, Math.PI / 2, 16, 110, 11, '200,230,255', 6, 0); }]],
  run(F, M, f) { if (F.landF < 0) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 1.1); } if (F.landF >= 0 && !M.m.land) { M.m.land = 1; fxSlam(F.x, 1.05, false); fxSkyBolt(F.x, GROUND, 7, 16, { ox: 10 }); for (const d of [-1, 1]) fxSkyBolt(F.x + d * 130, GROUND, 2.8, 11, { delay: 2, ox: d * 30, gold: d > 0 }); } }
};
// 一面被身体顶出来的弧形气浪：沙尘从正中间往两边翻过去，前沿有一道薄薄的亮边
function fxBow(c, x, y, a, r, t) {
  const C = Math.cos(a), S = Math.sin(a), at = (b, k, w, ag, s) => { const u = Math.cos(b) * r * 0.62 * k - r * 0.2, v = Math.sin(b) * r * k; return [x + C * u - S * v, y + S * u + C * v, w, ag, s]; };
  for (const sd of [-1, 1]) for (let j = 0; j < (lite() ? 1 : 2); j++) { const P = []; for (let i = 0; i <= 9; i++) { const u = i / 9; P.push(at(sd * (0.02 + u * 2.05), 1 - j * 0.24 + u * u * 0.12, r * (0.2 + 0.05 * j) * (0.75 + 0.5 * u), 0.42 + u * 0.5 + j * 0.06, u * 190 - t * 22 + j * 70 + sd * 40)); } stripDraw(c, P, 'air', 1.7, 1); }
  c.globalCompositeOperation = 'lighter'; for (const [w, al] of [[0.16, 0.12], [0.05, 0.4]]) { c.beginPath(); for (let i = -7; i <= 7; i++) { const q = at(i / 7 * 1.1, 1.13, 0, 0, 0); i > -7 ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } for (let i = 7; i >= -7; i--) { const q = at(i / 7 * 1.1, 1.13 - w * Math.cos(i / 7 * Math.PI / 2), 0, 0, 0); c.lineTo(q[0], q[1]); } c.closePath(); c.fillStyle = `rgba(255,236,200,${al})`; c.fill(); } c.globalCompositeOperation = 'source-over';
}
// 变身后的肌肉招：靠重量，气浪 + 碎石 + 金色电弧
FXM.gold_m1 = {   // 蛮牛冲撞：身前顶着一面弓形气浪，身后尘土和地裂
  cues: [[2, F => { fxFoot(F, -1, 6); fxFloorLight(F.x, 150, RGB.gold, 0.5, 14); }], [6, F => {
    const ser = F.actSerial; fxCrack(F.x, 70, RGB.gold, { n: 7 }); fxPuff(F.x, GROUND - 2, 12, { dir: A0(F) + Math.PI, spread: 0.35, sp: 3 }); fxRocks(F.x - F.face * 10, GROUND, 8, { sp: 0.4, lit: [255, 214, 140] }); for (const [y, w] of [[176, 9], [112, 16], [34, 10]]) fxTrail(F, G => [G.x - G.face * 20, G.y - y], y === 112 ? 'gold' : 'air', w, 27, { z: 0, life: 12 });
    fxAdd({ z: 1, life: 30, step(o) { if (F.actSerial !== ser || F.rushHit || F.actF > 27) o.dead = true; o.k = (o.k || 0) + 1; if (o.k % 3 === 0) { fxPuff(F.x - F.face * 20, GROUND - 2, 3, { dir: A0(F) + Math.PI, spread: 0.5, sp: 1.8, sz: 1.2 }); fxGroundZap(F.x, 90, 1, -F.face, true, 8); } }, draw(c, t, o) { const g = Math.min(1, t / 4), x = F.x + F.face * 70, y = F.y - 112; fxBow(c, x + F.face * 4, y, F.face > 0 ? 0 : Math.PI, 112 * g, t); const s = o.seed + (t >> 1) * 5; for (let i = 0; i < 2; i++) { const u = uHash(s + i) * 1.6 - 0.8; fxBolt(c, x + F.face * 14, y + u * 60, x - F.face * 46, y + u * 130, s + i * 7, { w: 1.8, a: 0.8 * g, gold: true, br: 1, amp: 0.4 }); } } }); }]] };
FXM.gold_m2 = {   // 熊抱背摔
  cues: [[7, F => { fxTrail(F, G => [G.x - G.face * 16, G.y - 110], 'air', 16, 15, { z: 0, life: 11 }); fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2.4 }); }]],
  run(F, M, f) { const m = M.m; if (F.hugF >= 0 && !m.g) { m.g = 1; for (const [n, w] of [['hip', 26], ['neck', 12]]) fxTrail(F, G => fxPt(G.opp, n), n === 'hip' ? 'air' : 'gold', w, F.hugF + 22, { life: 15, z: 0 }); fxBodyZap(F.opp, 5, 16, true); fxSlam(F.x - F.face * 60, 1.2, true); } }
};
FXM.gold_m3 = {   // 震地踏：抬脚时地上的碎石先浮起来，一脚踩下去
  cues: [[2, F => { const x = F.x + F.face * 30; fxAdd({ z: 0, life: 13, draw(c, t, q) { for (let i = 0; i < 9; i++) { const h = j => uHash(q.seed + i * 7 + j), y = GROUND - uOut(t / 13) * (14 + 50 * h(1)), r = 3 + 5 * h(2); c.globalAlpha = 1; c.fillStyle = h(3) > 0.5 ? '#6e5a58' : '#4c3c42'; c.beginPath(); for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + t * 0.08 * (h(4) - 0.5) * 4; c.lineTo(x + (h(5) - 0.5) * 190 + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); } c.closePath(); c.fill(); } } }); fxGather(() => fxPt(F, 'ftF'), 120, 14, 12, '255,214,140'); }],
    [13, F => fxTrail(F, 'ftF', 'gold', 16, 16, { life: 10 })], [14, F => { fxSlam(F.x + F.face * 40, 1, true); }]]
};
FXM.gold_md1 = { cues: [[1, (F, M) => fxZap(M, 'hdF', 1.5)], [3, F => { const x = F.x + F.face * 14; fxCrack(x, 100, RGB.gold, { n: 10 }); fxSlabs(x, 84, 7, [255, 214, 140]); fxGroundRing(x, 260, 17, '255,236,206', 0.9); for (const d of [0, Math.PI]) fxPuff(x, GROUND - 2, 7, { dir: d, spread: 0.35, sp: 2.6 }); fxRocks(x, GROUND, 14, { sp: 0.62, lit: [255, 214, 140] }); fxHelix(F, 'air', 17, 0.6, { r: 78 }); fxHelix(F, 'gold', 9, 0.6, { r: 66, two: false }); fxTrail(F, 'hdF', 'gold', 20, 20, { life: 15 }); }]], run(F, M, f) { if (F.landF < 0 && f < 24) fxZap(M, 'hdF', 1.2); } };   // 擎天上勾
FXM.gold_md2 = {   // 硬气功：气沉到脚下，沙尘一圈一圈贴着身体往上卷，金电在两侧护着
  cues: [[1, F => { const ser = F.actSerial; fxPuff(F.x, GROUND - 2, 6, { dir: 0, spread: 0.3, sp: 1.6 }); fxPuff(F.x, GROUND - 2, 6, { dir: Math.PI, spread: 0.3, sp: 1.6 }); fxCrack(F.x, 64, RGB.gold, { n: 7 }); fxFloorLight(F.x, 170, RGB.gold, 0.7, 34); fxRocks(F.x, GROUND, 8, { sp: 0.3, lit: [255, 214, 140] });
    for (const z of [0, 1]) fxAdd({ z, life: 32, step(o) { if (F.actSerial !== ser) o.dead = true; }, draw(c, t, o) { const k = Math.min(1, t / 5) * Math.min(1, (32 - t) / 5); if (!z) fxGlow(c, F.x, F.y - 118, 170, RGB.gold, (0.34 + 0.08 * Math.sin(t * 0.55)) * k);
      for (let j = 0; j < (lite() ? 1 : 2); j++) { const h = ((t * 5.2 + j * 118) % 236), e = Math.sin(Math.PI * h / 236), P = []; if (e < 0.08) continue; for (let i = 0; i <= 12; i++) { const a = (z ? 0 : Math.PI) + i / 12 * Math.PI, r = 74 + 34 * e; P.push([F.x + Math.cos(a) * r, F.y - 6 - h + Math.sin(a) * r * 0.2, 13 * e, 0.3 + 0.42 * (1 - e) + 0.06 * Math.sin(i), i * 18 + t * 9 + (z ? 0 : 216)]); } stripDraw(c, P, 'air', 1.2, 0.8 * k); }
      if (z) for (const s of [-1, 1]) { const q = o.seed + (FX.T >> 1) * 3 + s * 5, y = F.y - 40 - 150 * uHash(q); fxBolt(c, F.x + s * 66, y, F.x + s * (74 + 14 * uHash(q + 2)), y - 70, q, { w: 1.7, a: 0.9 * k, gold: true, br: 2, amp: 0.45 }); } } }); }]] };
FXM.gold_md2c = { cues: [[0, (F, M) => { fxZap(M, 'hdF', 1.6); const y = F.y - 130; fxRingPop(F.x + F.face * 40, y, A0(F), 14, 150, 13, '255,240,214', 9); fxGlowPop(F.x, y, 180, RGB.gold, 0.55, 12, 0); fxTrail(F, 'hdF', 'gold', 18, 8, { life: 12 }); fxTrail(F, G => [G.x - G.face * 16, G.y - 100], 'air', 16, 7, { z: 0, life: 11 }); }], [4, F => { const q = LP(F, 88, 150); fxLance(q[0] - F.face * 30, q[1], A0(F), 270, 34, 'air', { grow: 2.4, life: 16, a: 0.9 }); fxLance(q[0] - F.face * 20, q[1], A0(F), 230, 14, 'gold', { grow: 2.4, life: 11 }); fxRingPop(q[0] + F.face * 40, q[1], A0(F), 12, 100, 10, '255,240,214', 7, 0); fxFoot(F, -1, 10); fxFloorLight(q[0], 220, RGB.gold, 0.6, 16); }]] };
FXM.gold_ma2 = {   // 泰山压顶：整个人压下来，下面的空气先被压出一个弧
  cues: [[8, F => { const ser = F.actSerial; for (const [dx, k, w] of [[0, 'air', 40], [-30, 'air', 20], [22, 'gold', 12]]) fxTrail(F, G => [G.x + dx - G.face * 20, G.y - 130], k, w, 60, { z: 0, life: 13 }); fxAdd({ z: 1, life: 60, step(o) { if (F.actSerial !== ser || F.landF >= 0 || F.state !== 'action') o.dead = true; }, draw(c, t) { const g = Math.min(1, t / 3), a = Math.atan2(F.vy || 1, F.vx || F.face), x = F.x + F.face * 14, y = F.y - 60; fxBow(c, x - Math.cos(a) * 18, y - Math.sin(a) * 18, a, 108 * g, t); } }); }]],
  run(F, M) { if (F.landF >= 0 && !M.m.land) { M.m.land = 1; fxSlam(F.x + F.face * 16, 1.35, true); } }
};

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
