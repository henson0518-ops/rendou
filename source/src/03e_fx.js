// ================= 平A / 跳跃 / 技能特效：引擎（纯画面，不碰对战状态） =================
// 原则（用户定的口味）：不要贴上去的感觉，要有细节、有力、连贯；两个人一眼分得开。
//   · 特效长在动作上：拳、脚、身体划过的轨迹直接铺成火带 / 电弧（每帧从 MOTION 给的“看得见的动作”取手脚位置），
//     所以一下接一下是连着的，不会有一块弧光飘在拳头外面。
//   · 打中的力量往对手身后喷：大的火、烟、碎石画在两个人后面（z 0），前面（z 1）只留小而亮的接触点、火星、细电弧，脸不会被挡住。
//   · 隆帝是火：体积感的火焰（三维流体算好的火带 fx_strip、火舌 fx_flame、爆炸 fx_boom / fx_ground），会翻卷、会冷成烟。拳王附身后火变深红、更集中。
//     安皇是电：又细又利的蓝白电弧带一丝金，只闪几帧，断断续续地灭。爆衣变身后是重量：气浪、碎石、尘土、金色电弧。
// 时间：FX.T 跟着 FRAME 走；打击停顿时头几下照常走（炸开），后面放慢（挂住），停顿一放开再散。联机回滚只重放 FXQ，不会重复。
// 每样东西只存“出生时的参数”，怎么画由年龄 t 算出来。
const FX = { L: [], T: 0, f: -1, hs: 0, n: 0, mem: new WeakMap() };
const FX_MAX = 110;
const FIREK = { fire: 1, crim: 1, dark: 1 };   // 像火一样翻卷的几种材质
window.__FX = FX;   // 测试用
function fxReset() { FX.L.length = 0; FX.f = -1; FX.mem = new WeakMap(); fxWarm(); }
// 变身后用的深红火、沙尘贴图：开场时一张一张先换好色，不要等到第一次打出来才算（会卡一下）
// 只备用得上的：红火（拳王附身）等隆帝开始变身或放奥义才备，变回来 12 秒后丢掉，省手机的显存
const WARM = { q: [], on: false };
const WARM_BASE = [['hit', 'burn'], ['hit', 'dust'], ['bow', 'burn'], ['ffist', 'burn'], ['wheel', 'burn'], ['phx', 'burn'], ['twf', 'burn'], ['twb', 'crim'], ['meteor', 'burn'], ['lava', 'burn'], ['boom', 'dust'], ['boom', 'burn'], ['ground', 'burn']];
const WARM_CRIM = [['rise', 'crim'], ['strip', 'crim'], ['flame', 'crim'], ['hit', 'crim'], ['jab', 'crim'], ['ffist', 'crim'], ['wheel', 'crim'], ['bow', 'crim'], ['hook', 'crim'], ['slam', 'crim'], ['ground', 'crim'], ['boom', 'crim']];
function warmAdd(L) {
  for (const [n, k] of L) if (n === 'strip') for (let r = 0; r < STRIP_ROWS; r++) WARM.q.push(() => stripRow(k, r)); else for (let i = 0; i < FB[n].n; i++) WARM.q.push(() => fbCell(n, k, i));
  if (WARM.on) return; WARM.on = true;
  const go = () => { if (!IMG.fx_strip || !IMG.fx_boom || !IMG.fx_hit) { setTimeout(go, 400); return; } const j = WARM.q.shift(); if (j) { j(); setTimeout(go, 16); } else WARM.on = false; }; setTimeout(go, 60);
}
function fxWarm() { if (FX.warm) return; FX.warm = true; warmAdd([['strip', 'air']].concat(WARM_BASE)); }
function warmCrim() {   // 每次画面推进时看一眼
  const need = [game.p1, game.p2].some(F => F && F.id === 'red' && (F.boxT > 0 || F.actName === 'red_s3' || F.actName === 'red_ult' || F.state === 'ultwait'));
  if (need) { FX.crimT = FX.T; if (!FX.crim) { FX.crim = true; warmAdd(WARM_CRIM); } }
  else if (FX.crim && (FX.T - FX.crimT > 720 || FX.T < FX.crimT)) { FX.crim = false; WARM.q.length = 0; for (const [n, k] of WARM_CRIM) { const C = TINT_C[n + k]; if (C) { C.c.width = C.c.height = 0; delete TINT_C[n + k]; } } }
}
const fxBusy = () => FX.L.length > 28;   // 同时太多东西：细枝末节先不画，大的照旧
const fxq = fn => { if (FXQ.on) FXQ.fx.push(fn); else fn(); };
// z：-1 地面，0 人物后面，1 人物前面；life 画多少帧；draw(ctx, t, o)；step(o, dt) 每帧推进（可以不写）
function fxAdd(o) {
  if (FX.L.length >= FX_MAX) FX.L.shift();
  o.t = -(o.delay || 0); if (o.z === undefined) o.z = 1; if (o.seed === undefined) o.seed = Math.random() * 900 | 0; FX.L.push(o); return o;
}
const fxRnd = (a, b) => a + Math.random() * (b - a);
const RGB = { dark: '132,74,255', fire: '255,110,34', crim: '255,48,40', volt: '96,170,255', gold: '255,196,96', air: '255,236,214' };

// 柔光：中间亮、边上很慢地化掉，看不出一个圆
const SOFT = {};
function fxGlow(ctx, x, y, r, rgb, a = 1, sy = 1) {
  if (a <= 0.004 || r <= 0) return; const c = SOFT[rgb] || (SOFT[rgb] = glowSprite('soft' + rgb, [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map(o => [o, `rgba(${rgb},${(Math.pow(1 - o, 2.4) * 0.95).toFixed(3)})`])));
  r *= 1.35; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(c, x - r, y - r * sy, r * 2, r * 2 * sy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// ---------- 时钟 ----------
function fxClock() {
  const d = FRAME - FX.f, hs = game.hitstop || 0; let dt = 0;
  if (d > 0 && d < 12) { dt = d; FX.n = 0; }
  else if (d === 0) { if (hs !== FX.hs && hs > 0) dt = ++FX.n <= 4 ? 1 : 0.22; }   // 停顿里：先炸开，再挂住
  else { FX.L.length = 0; FX.mem = new WeakMap(); }
  FX.f = FRAME; FX.hs = hs; return dt;
}
function fxFrame() {   // render 开头调用一次
  FX.fr = (FX.fr || 0) + 1; const dt = fxClock(); if (!FX.spw && game.p1 && (game.p1.id === 'gold' || game.p2.id === 'gold')) { FX.spw = true; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 2; for (const n of ['fx_shark', 'fx_beast']) if (IMG[n]) x.drawImage(IMG[n], 0, 0, 2, 2); }
  if (!FX.dkW && game.p1 && (game.p1.id === 'dark' || game.p2.id === 'dark')) dkWarm();
  if (dt > 0) {
    FX.T += dt; warmCrim(); if (FX.qk) { FX.qk *= Math.pow(0.8, dt); if (FX.qk < 0.3) FX.qk = 0; } if (FX.px || FX.py) { const k = Math.pow(0.7, dt); FX.px *= k; FX.py *= k; if (Math.abs(FX.px) + Math.abs(FX.py) < 0.4) FX.px = FX.py = 0; }
    for (const F of [game.p1, game.p2]) if (F) fxWatch(F, dt);
    for (const o of FX.L) { const t0 = o.t; o.t += dt; if (o.step && o.t > 0) o.step(o, t0 < 0 ? o.t : dt); }
    FX.L = FX.L.filter(o => o.t < o.life && !o.dead);
  }
}
function fxDraw(ctx, z) {
  for (const o of FX.L) if (o.z === z && o.t >= 0) { ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; o.draw(ctx, o.t, o); ctx.restore(); }   // 每样东西单独存取画布状态：有的画法会平移、旋转
  for (const F of [game.p1, game.p2]) if (F && !F.hidden) { if (z === 0) fxBodyBack(ctx, F); if (z === 1) fxBodyFront(ctx, F); }
}

// ---------- 看得见的手脚在哪（世界坐标） ----------
function fxPt(F, nm) {
  const V = MOTION.view(F), p = nm === 'hip' ? [0, 0] : nm === 'chest' ? [(V.sk.neck[0]) * 0.55, V.sk.neck[1] * 0.55] : V.sk[nm], q = toWorld(V, p[0], p[1]);
  if (F.bulkT > 0) { q[0] = F.x + (q[0] - F.x) * BULK_SIZE; q[1] = F.y + (q[1] - F.y) * BULK_SIZE; }
  return q;
}
const FX_LIMBS = ['hdF', 'hdB', 'ftF', 'ftB'];
function fxMem(F) { let M = FX.mem.get(F); if (!M) FX.mem.set(F, M = { p: {}, v: {}, ser: -1, cue: 0, fire: {}, zap: {}, last: null }); return M; }
// 每帧：记手脚位置和速度，按出招帧放这一招的特效（FXM 在 03i_moves.js）
function fxWatch(F, dt) {
  const M = fxMem(F);
  for (const n of FX_LIMBS) { const q = fxPt(F, n), L = M.p[n]; M.v[n] = L ? [(q[0] - L[0]) / dt, (q[1] - L[1]) / dt] : [0, 0]; if (M.v[n][0] ** 2 + M.v[n][1] ** 2 > 9000) M.v[n] = [0, 0]; M.p[n] = q; }
  for (const k in M.fire) { M.fire[k] *= Math.pow(0.86, dt); if (M.fire[k] < 0.05) delete M.fire[k]; }
  for (const k in M.zap) { M.zap[k] *= Math.pow(0.84, dt); if (M.zap[k] < 0.05) delete M.zap[k]; }
  if (F.state !== 'action' || !F.act || (F.hidden && !F.act.keepFx)) { M.ser = -1; return; }
  const C = FXM[F.actName]; if (!C) return;
  if (M.ser !== F.actSerial) { M.ser = F.actSerial; M.cue = 0; M.m = {}; }
  const cu = C.cues || [];
  while (M.cue < cu.length && F.actF >= cu[M.cue][0]) cu[M.cue++][1](F, M);
  if (C.run) C.run(F, M, F.actF, dt);
}
// 手脚带火 / 带电：level 0~1.5，自己慢慢熄
const fxFire = (M, nm, k) => { M.fire[nm] = Math.max(M.fire[nm] || 0, k); };
const fxZap = (M, nm, k) => { M.zap[nm] = Math.max(M.zap[nm] || 0, k); };
function fxBodyBack(ctx, F) {
  if (maskOn(F) && F.hp > 0 && F.state !== 'ko' && !lite()) dkAura(ctx, F);
  if (F.id === 'dark') { dkPulse(ctx, F); dkSweep(ctx, F); }
  if (F.boxT > 0 && F.hp > 0 && F.state !== 'ko' && !lite()) {   // 拳王附身：背后几条深红火舌贴着身体往上烧，两头长中间短，不是一圈光
    const t = FX.T, n = fxBusy() ? 2 : 3; for (let i = 0; i < n; i++) { const x = F.x + (i - (n - 1) / 2) * 32 - F.vx * 3, h = 120 + 60 * Math.sin(t * 0.09 + i * 2.1) + (i % 2) * 40; uFlame(ctx, x, F.y - 34, h, t * 0.7 + i * 7, { a: 0.6, wide: 1.25, tint: 'crim', flip: i % 2, rot: clamp(-F.vx * 0.05, -0.6, 0.6) + (i - 1) * 0.08 }); }
    fxGlow(ctx, F.x, F.y - 90, 120, RGB.crim, 0.22);
  }
}
function fxBodyFront(ctx, F) {
  if (F.mark > 0 || F.markCd > 0) dkMarks(ctx, F);
  if (F.id === 'dark') { dkWall(ctx, F); dkGlint(ctx, F); }
  const M = FX.mem.get(F); if (!M) return;
  for (const n in M.fire) {
    const k = M.fire[n], q = fxPt(F, n), v = M.v[n] || [0, 0], sp = Math.hypot(v[0], v[1]), box = F.boxT > 0;
    // 火舌根在拳头上，往手运动的反方向拖，手一停就往上舔
    const ax = -v[0] * 0.9, ay = -v[1] * 0.9 - 9, rot = Math.atan2(ax, -ay), h = (36 + Math.min(44, sp * 1.8)) * (0.6 + 0.5 * Math.min(1.2, k));
    fxGlow(ctx, q[0], q[1], 46 * k + 14, box ? RGB.crim : RGB.fire, 0.4 * Math.min(1, k));
    uFlame(ctx, q[0], q[1] + 4, h, FX.T * 0.9 + F.side * 5, { rot, a: Math.min(1, k), wide: 1.15, tint: box ? 'crim' : undefined });
    if (!lite()) uFlame(ctx, q[0], q[1] + 2, h * 0.66, FX.T * 1.1 + 11, { rot: rot + 0.3 * Math.sin(FX.T * 0.4), a: 0.85 * Math.min(1, k), wide: 1.3, flip: true, tint: box ? 'crim' : undefined });
  }
  for (const n in M.zap) {
    const k = M.zap[n], q = fxPt(F, n), s = (FX.T >> 1) * 7.3 + F.side * 3, gold = F.bulkT > 0;
    fxGlow(ctx, q[0], q[1], 30 * k + 10, gold ? RGB.gold : RGB.volt, 0.5 * Math.min(1, k)); fxGlow(ctx, q[0], q[1], 9 * k + 4, '255,255,255', 0.8 * Math.min(1, k));
    for (let i = 0; i < (lite() ? 1 : 3); i++) { const a = uHash(s + i) * TAU, r = (26 + 40 * uHash(s + i + 5)) * (0.5 + 0.5 * k); fxBolt(ctx, q[0], q[1], q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, s + i * 9, { w: 1.6 * k, a: Math.min(1, k), gold, br: 0 }); }
  }
}

// ---------- 贴图条：火带 ----------
const STRIP = { n: 20, c: 2, w: 256, cw: 264, h: 72 };
const STRIP_ROWS = STRIP.n / STRIP.c, stripRow = (kind, r) => tintCell(IMG.fx_strip, 'strip', kind === 'crim' || kind === 'dark' ? kind : 'dust', 0, r * STRIP.h, STRIP.c * STRIP.cw, STRIP.h);
function stripImg(kind) {
  const im = IMG.fx_strip; if (!im || kind === 'fire') return im;
  let c; for (let r = 0; r < STRIP_ROWS; r++) c = stripRow(kind, r); return c;
}
// 同一套流体贴图换材质：先把局部明暗拉开（褶皱更深、亮的更亮），再按亮度套色。
// crim 拳王附身：黑红的褶、猩红的身、橙黄到白的芯；dust 肉山掀起来的沙尘
// dark 黑火：芯子是黑的，亮的是外沿那圈紫
const FX_RAMP = { dark: [[0, 14, 6, 34], [0.12, 44, 20, 112], [0.23, 112, 62, 236], [0.31, 196, 166, 255], [0.40, 112, 60, 236], [0.54, 34, 14, 84], [0.72, 11, 5, 28], [1, 4, 2, 10]], burn: [[0, 26, 6, 10], [0.14, 110, 22, 10], [0.32, 226, 70, 14], [0.50, 255, 134, 30], [0.68, 255, 198, 78], [0.84, 255, 240, 176], [1, 255, 254, 240]], crim: [[0, 18, 2, 8], [0.16, 70, 4, 12], [0.36, 176, 14, 14], [0.55, 240, 52, 16], [0.72, 255, 128, 36], [0.86, 255, 214, 120], [1, 255, 250, 226]], dust: [[0, 34, 26, 26], [0.25, 92, 74, 64], [0.5, 158, 134, 112], [0.75, 214, 192, 164], [1, 250, 236, 212]] };
// 一格一格地换（开场时每次只换一格，不会顿一下）；真要用到还没换的那格，当场补上
const TINT_C = {}, TINT_T = {}, TINT_S = { ground: 0.7, boom: 0.7 };   // TINT_S：大团的烟火本来就糊，存小一号省显存
function tintTable(id) {
  if (TINT_T[id]) return TINT_T[id]; const R = FX_RAMP[id], T = new Uint8Array(1024);
  for (let i = 0; i < 256; i++) { const l = i / 255; let k = 1; while (k < R.length - 1 && R[k][0] < l) k++; const p = R[k - 1], q = R[k], t = clamp((l - p[0]) / (q[0] - p[0]), 0, 1); for (let j = 0; j < 3; j++) T[i * 4 + j] = p[j + 1] + (q[j + 1] - p[j + 1]) * t; }
  return (TINT_T[id] = T);
}
function tintCell(im, name, id, x0, y0, W, H) {   // 回传整张的画布
  const key = name + id; let C = TINT_C[key]; if (!C) { const c = document.createElement('canvas'); const s = TINT_S[name] || 1; c.width = Math.ceil(im.width * s); c.height = Math.ceil(im.height * s); C = TINT_C[key] = { c, x: c.getContext('2d'), ok: {}, s }; }
  const k = x0 + ',' + y0; if (C.ok[k]) return C.c; C.ok[k] = 1;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); }, sw = W >> 3, sh = H >> 3, a = mk(W, H), b = mk(sw, sh), T = tintTable(id);
  a.drawImage(im, x0, y0, W, H, 0, 0, W, H); b.drawImage(im, x0, y0, W, H, 0, 0, sw, sh);
  const f = mk(W, H); f.imageSmoothingEnabled = true; f.drawImage(b.canvas, 0, 0, W, H);   // 缩小再放大 = 糊掉的底子
  const D = a.getImageData(0, 0, W, H), d = D.data, B = f.getImageData(0, 0, W, H).data, raw = /^(hit|ground|flame|strip|boom|jab|hook|rise|slam|ffist|meteor|twf|twb)$/.test(name), deep = id === 'burn' && /^(ffist|meteor|tw.|hit|ground|boom)$/.test(name), lc = deep ? (/^[hgb]/.test(name) ? 1.7 : 2.3) : raw ? 1.5 : 0, off = deep ? (/^[hgb]/.test(name) ? 38 : 52) : raw ? 14 : 0;   // deep：黄火容易糊成一片，褶皱再压深一点
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = d[i] * 0.22 + d[i + 1] * 0.58 + d[i + 2] * 0.2, q = lc ? B[i] * 0.22 + B[i + 1] * 0.58 + B[i + 2] * 0.2 : l, g = clamp(l * 0.98 - off + (l - q) * lc, 0, 255) << 2; d[i] = T[g]; d[i + 1] = T[g + 1]; d[i + 2] = T[g + 2]; }
  a.putImageData(D, 0, 0); C.x.drawImage(a.canvas, 0, 0, W, H, x0 * C.s, y0 * C.s, W * C.s, H * C.s); return C.c;
}
// 沿一串点铺火：P = [[x, y, 半宽, 年龄 0~1, 路程 s], …]（头在最后）。每小段取贴图上对应年龄的那一行、对应路程的那一格，火是在原地翻卷着烧掉的
function stripDraw(ctx, P, kind, st = 1, alpha = 1) {
  const im = stripImg(kind), n = P.length; if (!im || n < 2) return;
  const B = ctx.getTransform(); let nx0 = 0, ny0 = 0;
  for (let i = 0; i < n - 1; i++) {
    const p = P[i], q = P[i + 1], r = P[Math.min(n - 1, i + 2)]; let dx = q[0] - p[0], dy = q[1] - p[1]; const d = Math.hypot(dx, dy); if (d < 0.5) continue;
    let ex = r[0] - p[0], ey = r[1] - p[1]; const e = Math.hypot(ex, ey) || 1; const nx = -ey / e, ny = ex / e;
    if (!i) { nx0 = nx; ny0 = ny; }
    const a = q[3]; if (a >= 1) { nx0 = nx; ny0 = ny; continue; }
    const hh = Math.max(2, (p[2] + q[2]) / 2) * 1.9, k = STRIP.h / (2 * hh) / st, fr = Math.min(STRIP.n - 1, Math.pow(a, 1.25) * STRIP.n | 0), mx = (nx + nx0) / 2, my = (ny + ny0) / 2, g = (d + 0.9) / d;
    let sw = Math.min(40, (d + 0.9) * k), sx = ((q[4] * k) % STRIP.w + STRIP.w) % STRIP.w; if (sx + sw > STRIP.cw - 1) sx = Math.max(0, STRIP.cw - 1 - sw);
    // 一小段 → 平行四边形
    const A = dx * g, Bb = dy * g, C = mx * 2 * hh, D = my * 2 * hh, ox = p[0] - mx * hh, oy = p[1] - my * hh;
    ctx.setTransform(B.a * A + B.c * Bb, B.b * A + B.d * Bb, B.a * C + B.c * D, B.b * C + B.d * D, B.a * ox + B.c * oy + B.e, B.b * ox + B.d * oy + B.f);
    ctx.globalAlpha = alpha * (a > 0.72 ? (1 - a) / 0.28 : 1);
    ctx.drawImage(im, (fr % STRIP.c) * STRIP.cw + sx, (fr / STRIP.c | 0) * STRIP.h + 0.5, sw, STRIP.h - 1, 0, 0, 1, 1);
    nx0 = nx; ny0 = ny;
  }
  ctx.setTransform(B); ctx.globalAlpha = 1;
}

// ---------- 轨迹带：火 / 深红火 / 电 / 金电 / 气浪 ----------
// w 半宽，life 每一点活几帧，feed(R, t, dt) 往里喂点（返回 false = 不再喂），rise 往上飘多少，drag 顺着初速滑多远
function fxRib(o) {
  if (o.kind === 'air') o = Object.assign({ st: 1.5, rise: 8, lick: 0 }, o);
  const R = Object.assign({ P: [], s: Math.random() * 200, w: 12, len: 0, kind: 'fire', fat: 1, feeding: true, rise: FIREK[o.kind] ? 22 : 0 }, o);
  R.life = 400; R.span = o.life || 12; if (o.kind !== 'volt' && o.kind !== 'gold') { R.w *= 1.4; R.span *= 1.2; }
  R.step = (_, dt) => { if (R.feeding && R.feed(R, R.t, dt) === false) R.feeding = false; const P = R.P; while (P.length && FX.T - P[0].b > R.span) P.shift(); if (!R.feeding && !P.length) R.dead = true; };
  R.draw = fxRibDraw; return fxAdd(R);
}
// 加一个点；离上一个点远就补中间的（二次曲线，顺着上一段的方向拐，不会折）
function ribPush(R, x, y, w = 1, vx = 0, vy = 0) {
  const L = R.last; if (!L) { R.last = [x, y, 0, 0, w]; R.P.push({ x, y, b: FX.T, s: R.s, w, vx, vy }); return; }
  const dx = x - L[0], dy = y - L[1], d = Math.hypot(dx, dy); if (d < 2) return;
  const n = Math.min(24, Math.ceil(d / (lite() ? 16 : 10))), cx = L[0] + (L[2] || dx / d) * d * 0.45, cy = L[1] + (L[3] || dy / d) * d * 0.45, b0 = R.P.length ? R.P[R.P.length - 1].b : FX.T; let px = L[0], py = L[1];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t, qx = u * u * L[0] + 2 * u * t * cx + t * t * x, qy = u * u * L[1] + 2 * u * t * cy + t * t * y;
    R.s += Math.hypot(qx - px, qy - py); px = qx; py = qy; R.P.push({ x: qx, y: qy, b: b0 + (FX.T - b0) * t, s: R.s, w: L[4] + (w - L[4]) * t, vx, vy });
  }
  const ex = x - cx, ey = y - cy, e = Math.hypot(ex, ey) || 1; R.last = [x, y, ex / e, ey / e, w]; if (R.P.length > 120) R.P.splice(0, R.P.length - 120);
}
function ribPts(R) {   // 现在的样子：年龄、飘动、头尾收尖
  const P = R.P, n = P.length, out = []; if (n < 2) return out; const s0 = P[0].s, s1 = P[n - 1].s, tl = Math.min(R.tail || 60, (s1 - s0) * 0.7), hl = Math.min(R.head || R.w * 1.1, (s1 - s0) * 0.5);
  for (const p of P) {
    const g = FX.T - p.b, a = Math.max(0, g / R.span), k = (1 - Math.exp(-g * 0.16)) / 0.16, u = (p.s - s0) / tl, v = (s1 - p.s) / hl;
    const w = R.w * p.w * Math.min(1, Math.sqrt(Math.max(0.02, u))) * Math.min(1, Math.sqrt(Math.max(0.05, v))) * (1 + (R.fat - 1) * a);
    out.push([p.x + p.vx * k, p.y + p.vy * k - R.rise * a * a, w, a, p.s]);
  }
  return out;
}
// 直的地方点可以疏一点：少画几段，看不出差别
function thinPts(Q) { const n = Q.length; if (n < 5) return Q; const O = [Q[0]]; for (let i = 1; i < n - 1; i++) { const a = O[O.length - 1], q = Q[i]; if (q[4] - a[4] >= Math.max(13, q[2] * 0.8)) O.push(q); } O.push(Q[n - 1]); return O; }
function bandPath(ctx, Q, up, dn) {   // 两边半宽不同的带子
  const n = Q.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = Q[i][2] * Math.pow(Math.max(0, 1 - Q[i][3]), 1.2); L.push(Q[i][0] - nx * w * up, Q[i][1] - ny * w * up); R.push(Q[i][0] + nx * w * dn, Q[i][1] + ny * w * dn); }
  ctx.beginPath(); ctx.moveTo(L[0], L[1]); for (let i = 1; i < n; i++) ctx.lineTo(L[i * 2], L[i * 2 + 1]); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i * 2], R[i * 2 + 1]); ctx.closePath();
}
function fxRibDraw(ctx, t, R) {
  const Q = ribPts(R), n = Q.length; if (n < 2) return; const h = Q[n - 1], k0 = Math.max(0, 1 - h[3] * 1.3), fire = FIREK[R.kind], al = R.a === undefined ? 1 : R.a;
  if (fire) {
    if (k0 > 0.05) for (let i = n - 1, m = 0; i > 0 && m < (lite() || fxBusy() ? 1 : 2) && Q[i][3] < 0.6; i -= Math.max(4, n / 2 | 0), m++) fxGlow(ctx, Q[i][0], Q[i][1], R.w * 3.6 + 18, RGB[R.kind], 0.5 * k0 * al);   // 火光照亮周围
    // 从火带上往上舔的火舌：隔一段一条，刚划过去时冒出来，烧完缩回去；这样是一片火，不是一根绳
    if (!lite() && !fxBusy() && R.lick !== 0) { const G = R.w > 15 ? 44 : 34; let sN = Math.ceil(Q[0][4] / G) * G; for (let i = 1; i < n; i++) { const q = Q[i]; if (q[4] < sN) continue; sN += G; const j = Math.round(q[4] / G), g = Math.sin(Math.PI * Math.min(1, q[3] * 1.25)); if (g < 0.08 || q[3] > 0.8) continue; uFlame(ctx, q[0], q[1] + q[2] * 0.4, (q[2] * 3.4 + 14) * g * (0.7 + 0.6 * uHash(j + R.seed)), Math.round(FX.T * 0.9 + j * 5.1), { a: 0.9 * al * Math.min(1, g * 1.4), rot: (uHash(j * 3 + R.seed) - 0.5) * 0.9, wide: 1.35, flip: j % 2 === 0, tint: R.kind === 'fire' ? undefined : R.kind }); } }
    const a0 = R.age0 || 0.17; for (const q of Q) q[3] = a0 + (1 - a0) * q[3];   // 一出来就是烧开的火，不是一块实心的
    stripDraw(ctx, thinPts(Q), R.kind, R.st || 1.25, al);
    if (R.feeding || h[3] < 0.2) fxGlow(ctx, h[0], h[1], R.w * 2.4, R.kind === 'crim' ? '255,120,90' : R.kind === 'dark' ? '176,130,255' : '255,200,110', 0.5 * k0 * al);
    return;
  }
  if (R.kind === 'air') { for (const q of Q) q[3] = 0.34 + 0.66 * q[3]; stripDraw(ctx, thinPts(Q), 'air', R.st, al); return; }   // 气浪：被带起来的沙尘，一卷一卷的
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = ctx.lineJoin = 'round';
  // 电：一层薄薄的电离光 + 一条利的白芯（只亮头几帧）+ 几条沿着轨迹乱窜的电丝，越老断口越多
  const gold = R.kind === 'gold', C = gold ? RGB.gold : RGB.volt;
  bandPath(ctx, Q, 1.1, 1.1); ctx.fillStyle = `rgba(${C},${(0.16 * al).toFixed(3)})`; ctx.fill();
  bandPath(ctx, Q, 0.5, 0.5); ctx.fillStyle = `rgba(${C},${(0.34 * al).toFixed(3)})`; ctx.fill();
  if (k0 > 0) { bandPath(ctx, Q, 0.2 * k0, 0.2 * k0); ctx.fillStyle = `rgba(245,250,255,${(0.95 * al).toFixed(3)})`; ctx.fill(); }
  const T = FX.T >> 1, m = lite() ? 1 : R.w > 16 ? 4 : 3, gp = Math.max(1, Math.round(12 / Math.max(3, (Q[n - 1][4] - Q[0][4]) / n)));
  for (let j = 0; j < m; j++) {
    const s = R.seed + T * 5.3 + j * 31; ctx.beginPath(); let on = false;
    for (let i = 0; i < n; i += gp) {
      const q = Q[i], a = q[3]; if (uHash(s * 0.7 + i * 1.7) < a * 1.15 - 0.12) { on = false; continue; }   // 断口
      const A = Q[Math.max(0, i - 1)], B = Q[Math.min(n - 1, i + 1)], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, o = (uHash(s + i * 2.9) - 0.5) * 2 * R.w * (0.5 + 1.25 * a) * (j ? 1 : 0.55), x = q[0] - (B[1] - A[1]) / d * o, y = q[1] + (B[0] - A[0]) / d * o;
      on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true;
    }
    const kk = al * Math.min(1, 1.35 - h[3]); ctx.strokeStyle = `rgba(${j === 1 && !gold ? RGB.gold : C},${(0.2 * kk).toFixed(3)})`; ctx.lineWidth = j ? 5 : 8; ctx.stroke(); ctx.strokeStyle = `rgba(${j === 1 && !gold ? '255,232,170' : gold ? '255,240,205' : '225,243,255'},${(0.95 * kk).toFixed(3)})`; ctx.lineWidth = j ? 1.3 : 2; ctx.stroke();
  }
  // 往外岔的短枝
  if (!lite() && !fxBusy()) for (let j = 0; j < 3; j++) { const i = Math.floor(n * (0.35 + 0.6 * uHash(R.seed + T * 3.1 + j))), q = Q[Math.min(n - 1, i)]; if (q[3] > 0.7) continue; const an = uHash(R.seed + T + j * 7) * TAU, r = R.w * (1.3 + 2.2 * uHash(R.seed + T * 2 + j)); fxBolt(ctx, q[0], q[1], q[0] + Math.cos(an) * r, q[1] + Math.sin(an) * r, R.seed + T + j * 13, { w: 1.3, a: (1 - q[3]) * al, gold, br: 0 }); }
  if (R.feeding || h[3] < 0.15) { fxGlow(ctx, h[0], h[1], R.w * 2.6, C, 0.55 * k0 * al); fxGlow(ctx, h[0], h[1], R.w * 0.8, '255,255,255', 0.9 * k0 * al); }
}
// 一道电弧：uBolt 的轻量版（两遍描边），gold = 金色
function fxBolt(ctx, x1, y1, x2, y2, seed, o = {}) {
  const a = o.a === undefined ? 1 : o.a; if (a <= 0.02) return; const w = Math.max(0.6, o.w || 2), len = Math.hypot(x2 - x1, y2 - y1), lv = len > 220 ? 6 : len > 70 ? 5 : 4, main = uBoltPts(x1, y1, x2, y2, seed, o.amp || 0.45, lv), C = o.rgb || (o.gold ? RGB.gold : RGB.volt);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = ctx.lineJoin = 'round'; ctx.globalAlpha = 1;
  const line = (P, m, wm) => { ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = `rgba(${C},${(0.13 * a * m).toFixed(3)})`; ctx.lineWidth = w * 7 * wm; ctx.stroke(); ctx.strokeStyle = `rgba(${C},${(0.5 * a * m).toFixed(3)})`; ctx.lineWidth = w * 2.6 * wm; ctx.stroke(); ctx.strokeStyle = o.gold ? `rgba(255,246,222,${(a * m).toFixed(3)})` : `rgba(240,249,255,${(a * m).toFixed(3)})`; ctx.lineWidth = Math.max(0.8, w * wm); ctx.stroke(); };
  line(main, 1, 1); const br = o.br === undefined ? 2 : o.br;
  for (let j = 0; j < (lite() || fxBusy() ? br >> 1 : br); j++) { const i = Math.floor(main.length * (0.15 + 0.65 * uHash(seed + j * 3.3))), p = main[i], q = main[Math.min(main.length - 1, i + 5)], an = Math.atan2(q[1] - p[1], q[0] - p[0]) + (uHash(seed + j * 7.1) - 0.5) * 2, r = len * (0.12 + 0.22 * uHash(seed + j * 5.7)); line(uBoltPts(p[0], p[1], p[0] + Math.cos(an) * r, p[1] + Math.sin(an) * r, seed + j * 11, 0.5, 3), 0.7, 0.5); }
}

// ---------- 喂点的几种方式 ----------
// 跟着手 / 脚走，直到第 until 帧（或者招式结束）
function fxTrail(F, nm, kind, w, until, o = {}) {
  const ser = F.actSerial; return fxRib(Object.assign({ kind, w, feed: R => { if (F.actSerial !== ser || F.state !== 'action' || F.actF > until || F.hidden) return false; const q = typeof nm === 'function' ? nm(F) : fxPt(F, nm), M = FX.mem.get(F), v = M && M.v[nm] || [0, 0]; ribPush(R, q[0], q[1], 1, v[0] * 0.06, v[1] * 0.06); } }, o));
}
// 沿椭圆划一道（相对脚下、朝右为正）；split = 绕着身体转：近的半圈画在人前面，远的半圈画在人后面
function fxArc(F, kind, s, o = {}) {
  const ser = F.actSerial, d0 = F.face; let u = 0, R0 = null; const len = s.len || 4, mk = z => fxRib(Object.assign({ kind, w: s.w, life: s.life || 12, z, feed: () => { } }, o));
  const pt = a => { const c = Math.cos(s.tilt || 0), n = Math.sin(s.tilt || 0), ex = s.rx * Math.cos(a), ey = s.ry * Math.sin(a), f = F.actSerial === ser ? F.face : d0; return [F.x + (s.cx + ex * c - ey * n) * f, F.y + s.cy + ex * n + ey * c]; };
  const near = a => !s.split || Math.sin(a) > 0;
  return fxAdd({ z: 1, life: len + 2, delay: s.delay, draw() { }, step(o2) {
    const u1 = Math.min(1, o2.t / len), e = x => 1 - Math.pow(1 - x, 1.8), m = Math.max(2, Math.ceil(Math.abs(s.sw) * (u1 - u) * 5)), T1 = FX.T;
    for (let i = 1; i <= m; i++) {
      const v = u + (u1 - u) * i / m, a = s.a0 + s.sw * e(v), q = pt(a), z = near(a) ? 1 : 0;
      if (!R0 || R0.z !== z) { const old = R0; R0 = mk(z); if (old) { old.feeding = false; const l = old.P[old.P.length - 1]; if (l) { R0.s = l.s; R0.last = old.last.slice(); R0.P.push(Object.assign({}, l)); R0.tail = 1; old.head = 1; } } }
      ribPush(R0, q[0], q[1], 0.55 + 0.45 * Math.min(1, v * 2)); const lp0 = R0.P[R0.P.length - 1]; if (lp0) lp0.b = Math.min(lp0.b, T1);
    }
    u = u1; if (u >= 1 && R0) { R0.feeding = false; o2.dead = true; }
  } });
}
// 一道喷出去的火舌 / 气刺：从 (x, y) 往 ang 射 len 远，中间粗两头尖；bend 往上弯
function fxLance(x, y, ang, len, w, kind, o = {}) {
  const c = Math.cos(ang), n = Math.sin(ang), T = o.grow || 3, sp = (o.push === undefined ? 0.05 : o.push) * len; let u = 0;
  return fxRib(Object.assign({ kind, w, life: 13, head: w * 2.2, tail: len * 0.45, st: 1.9, rise: 10, feed(R, t) {
    const u1 = Math.min(1, t / T), m = lite() ? 2 : 4; for (let i = 1; i <= m; i++) { const v = u + (u1 - u) * i / m, e = 1 - Math.pow(1 - v, 1.6), l = e * len, b = (o.bend || 0) * e * e * len; ribPush(R, x + c * l + n * b, y + n * l - c * b * (c < 0 ? -1 : 1), Math.pow(Math.sin(Math.PI * (0.12 + 0.72 * e)), 0.8), c * sp, n * sp); }
    u = u1; return u < 1; } }, o));
}
// 扇形喷出去的几道火舌 / 电弧（打中以后从对手背后穿出去）
function fxFan(x, y, ang, spread, n, len, w, kind, o = {}) {
  if (lite() || fxBusy()) n = Math.ceil(n * 0.6);
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0, a = ang + u * spread * 2 + fxRnd(-0.1, 0.1), l = len * (1 - Math.abs(u) * 0.7) * fxRnd(0.75, 1.15); fxLance(x + Math.cos(a) * 8, y + Math.sin(a) * 8 + u * 18, a, l, w * (1 - Math.abs(u) * 0.5) * fxRnd(0.8, 1.15), kind, Object.assign({ z: 0, delay: Math.abs(u) * 1.6, grow: 3, push: 0.09, life: fxRnd(12, 18), bend: fxRnd(-0.05, 0.12) }, o)); }
}

// ---------- 零件 ----------
const fxSparks = (x, y, n0, dir, spread, o = {}) => { const n = Math.ceil(n0 * (lite() ? 0.55 : fxBusy() ? 0.75 : 1)); return fxAdd({ z: o.z === undefined ? 1 : o.z, life: (o.life || 26) * 1.3, x, y, draw(c, t, q) { uSparks(c, x, y, n, q.seed, t, Object.assign({ dir, spread, sp: 0.8, life: 26, r0: 4 }, o)); } }); };
const fxGlowPop = (x, y, r, rgb, a, life, z = 1, sy = 1) => fxAdd({ z, life, draw(c, t) { const k = 1 - t / life; fxGlow(c, x, y, r * (0.7 + 0.5 * (1 - k)), rgb, a * k * k, sy); } });
// 空气被打穿的一圈：正对着打击方向的薄椭圆，一下子撑开
const fxRingPop = (x, y, ang, r0, r1, life, rgb = '255,244,226', w = 5, z = 1, sq = 0.3, a0 = 0.8) => fxAdd({ z, life, draw(c, t) { const k = t / life, r = r0 + (r1 - r0) * uOut(k), a = (1 - k) * (1 - k) * a0; c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.rotate(ang); c.scale(sq, 1); for (const [m, b] of [[2.6, 0.22], [1, 1]]) { c.globalAlpha = a * b; c.strokeStyle = `rgb(${rgb})`; c.lineWidth = Math.max(0.5, w * (1 - k) * m); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.scale(1 / sq, 1); c.rotate(-ang); c.translate(-x, -y); } });
// 贴地气浪
const fxGroundRing = (x, r1, life, rgb, a = 0.8, z = 0, y = GROUND + 2) => fxAdd({ z, life, draw(c, t) { const k = t / life; uRing(c, x, y, r1 * (0.15 + 0.85 * uOut(k)), 5 * (1 - k) + 1, rgb, a * (1 - k) * (1 - k), 0.17); } });
// 软烟 / 尘土：一团团往外滚，慢慢胀开
const fxPuff = (x, y, n, o = {}) => { n = Math.ceil(n * (lite() || fxBusy() ? 0.5 : 0.8)); const life = o.life || 34, sp = o.sp || 1, rgb = o.rgb || '196,176,160', L = []; for (let i = 0; i < n; i++) { const a = (o.dir === undefined ? fxRnd(0, TAU) : o.dir + fxRnd(-1, 1) * (o.spread || 0.5)); L.push([fxRnd(-1, 1) * (o.w || 14), fxRnd(-1, 0) * (o.h || 6), Math.cos(a) * fxRnd(1, 4.2) * sp, Math.sin(a) * fxRnd(0.4, 1.6) * sp - 0.3, fxRnd(9, 18) * (o.sz || 1), fxRnd(0.6, 1)]); }
  return fxAdd({ z: o.z === undefined ? 0 : o.z, life, delay: o.delay, draw(c, t) { for (const p of L) { const u = t / (life * p[5]); if (u >= 1) continue; const f = (1 - Math.pow(0.91, t)) / 0.09; c.globalAlpha = (o.a || 0.5) * (1 - u) * Math.min(1, t / 2 + 0.3); drawGlow(c, smokeSprite(rgb), x + p[0] + p[2] * f, y + p[1] + p[3] * f - (o.up || 0) * t, p[4] * (1 + 1.9 * uOut(u))); } } }); };
// 碎石
const fxRocks = (x, y, n, o = {}) => fxAdd({ z: o.z === undefined ? 1 : o.z, life: 80, delay: o.delay, draw(c, t, q) { uRocks(c, x, y, n, q.seed, t, Object.assign({ sp: 0.55, sz: 0.8, lit: [198, 158, 132], dark: [40, 28, 34] }, o)); } });
// 爆炸 / 火舌贴图（奥义那套流体火）
const fxBoom = (x, y, w, life, o = {}) => fxAdd({ z: o.z === undefined ? 0 : o.z, life, delay: o.delay, draw(c, t) { const g = 0.55 + 0.45 * uOut(t / 4); fbDraw(c, 'boom', (o.from || 5) + t / life * (21 - (o.from || 5)), x, y - t * (o.up || 0.2), w * g, w * g, { tint: o.tint, rot: o.rot, flip: o.flip, a: o.a }); } });
// 打中炸开的一大股火：往 ang 喷；边是撕开的，里面有褶有芯（fx_hit）
const fxBurst = (x, y, w, ang, life, o = {}) => fxAdd({ z: o.z === undefined ? 0 : o.z, life, delay: o.delay, fl: Math.random() < 0.5, draw(c, t, q) { const g = 0.62 + 0.38 * uOut(t / 5), i = 0.6 + 13.2 * Math.pow(t / life, 0.86); fbDraw(c, 'hit', i, x + Math.cos(ang) * w * 0.10 * uOut(t / 8), y + Math.sin(ang) * w * 0.10 * uOut(t / 8) - t * (o.up || 0.3), w * g, w * g * 0.81, { tint: o.tint, rot: ang, a: o.a, flipY: q.fl }); if (t < 5 && o.tint !== 'dust') fxGlow(c, x - Math.cos(ang) * w * 0.2, y - Math.sin(ang) * w * 0.2, w * 0.4, o.tint === 'crim' ? '255,120,60' : '255,214,120', 0.8 * (1 - t / 5)); } });
// 贴着一个面炸出去的一大股火：把“地面爆炸”转个方向用，ang 是喷的方向
const fxBlast = (x, y, ang, w, life, o = {}) => { if (Math.sin(ang) > -0.965) { const c = Math.cos(ang), n = Math.sin(ang); fxBurst(x + c * w * 0.40, y + n * w * 0.40, w * 1.18, ang, life, o); return; } fxAdd({ z: o.z === undefined ? 0 : o.z, life, delay: o.delay, draw(c, t) { const g = 0.5 + 0.5 * uOut(t / 4); fbDraw(c, 'ground', (o.from || 6) + t / life * (22 - (o.from || 6)), x, y, w * g, w * g * 256 / 352 * (o.tall || 1), { ay: 0.94, rot: ang + Math.PI / 2, tint: o.tint, flip: o.flip, a: o.a }); } }); };
// 裂缝：路径只算一次
function fxCrack(x, R, rgb, o = {}) {
  const n = o.n || 9, p = new Path2D(), g = new Path2D(), arm = (path, x0, y0, a0, L, w, m) => { const A = []; let a = a0, px = x0, py = y0; for (let j = 0; j <= m; j++) { A.push([px, py, w * Math.pow(1 - j / m, 1.3) * fxRnd(0.6, 1.3) + 0.4]); a += fxRnd(-0.42, 0.42); a += (a0 - a) * 0.35; px += Math.cos(a) * L / m; py += Math.sin(a) * L / m; }
    for (const [pt, k] of [[p, 1.3], [g, 0.55]]) { A.forEach((q, j) => { const r = A[Math.min(m, j + 1)], b = A[Math.max(0, j - 1)], t = Math.atan2(r[1] - b[1], r[0] - b[0]) + Math.PI / 2, X = q[0] + Math.cos(t) * q[2] * k, Y = q[1] + Math.sin(t) * q[2] * k; j ? pt.lineTo(X, Y) : pt.moveTo(X, Y); }); for (let j = m; j >= 0; j--) { const q = A[j], r = A[Math.min(m, j + 1)], b = A[Math.max(0, j - 1)], t = Math.atan2(r[1] - b[1], r[0] - b[0]) + Math.PI / 2; pt.lineTo(q[0] - Math.cos(t) * q[2] * k, q[1] - Math.sin(t) * q[2] * k); } pt.closePath(); } return A; };
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU + fxRnd(-0.25, 0.25), L = R * fxRnd(0.45, 1.05), A = arm(p, 0, 0, a0, L, R * 0.04, 8), q = A[2 + (Math.random() * 4 | 0)]; arm(p, q[0], q[1], a0 + (Math.random() < 0.5 ? 0.8 : -0.8), L * 0.35, q[2] * 0.6, 4); }
  const life = o.life || 110; return fxAdd({ z: -1, life, x, draw(c, t) { const k = 0.35 + 0.65 * uOut(t / 5), f = Math.min(1, (life - t) / 26), hot = Math.max(0, 1 - t / (o.hot || 46)); c.translate(x, GROUND + 4); c.scale(k, 0.24 * k); c.globalAlpha = 0.72 * f; c.fillStyle = '#0c0710'; c.fill(p); if (hot > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = hot; c.fillStyle = `rgb(${rgb})`; c.fill(g); c.globalAlpha = hot * hot * 0.7; c.fillStyle = '#fff'; c.fill(g); } c.scale(1 / k, 1 / (0.24 * k)); c.translate(-x, -GROUND - 4); } });
}
// 翘起来的地板
function fxSlabs(x, R, n, rgbLit, o = {}) { const life = o.life || 70; for (const side of [-1, 1]) fxAdd({ z: side < 0 ? 0 : 1, life, seed: o.seed || 5, draw(c, t, q) { uSlabs(c, x, GROUND + 4, side < 0 ? n : Math.ceil(n * 0.7), R, q.seed + side, t, rgbLit, [52, 34, 44], side, Math.max(0, 1 - t / 30), uIn((t - life + 20) / 20)); } }); }
// 地上的热光 / 电光
const fxFloorLight = (x, r, rgb, a, life) => fxAdd({ z: -1, life, draw(c, t) { const k = 1 - t / life; fxGlow(c, x, GROUND + 6, r, rgb, a * k * k, 0.17); } });
// 一串地面电弧往两边 / 一边爬
function fxGroundZap(x, L, n, dirs, gold, life = 14) { for (let i = 0; i < (lite() ? Math.ceil(n / 2) : n); i++) { const d = dirs === 0 ? (i % 2 ? 1 : -1) : dirs, l = L * fxRnd(0.5, 1.05), yo = fxRnd(0, 12), lf = fxRnd(life * 0.6, life * 1.2), w = fxRnd(1.4, 2.8); fxAdd({ z: yo > 7 ? 1 : 0, life: lf, delay: fxRnd(0, 2), draw(c, t, q) { const k = t / lf, g = uOut(t / 4), s = q.seed + (t >> 1) * 7; if (k > 0.5 && uHash(s) < k * 0.6) return; fxBolt(c, x + d * l * Math.max(0, k - 0.45), GROUND + yo, x + d * l * g, GROUND + yo + 3 * Math.sin(s), s, { w: w * (1 - k * 0.6), a: 1 - k * k, amp: 0.2, gold, br: 2 }); } }); } }
// 定点电弧：from / to 可以是函数（跟着人动）
const fxZapLine = (from, to, w, life, o = {}) => fxAdd({ z: o.z === undefined ? 1 : o.z, life, delay: o.delay, draw(c, t, q) { const k = t / life, s = q.seed + (t >> 1) * 7; if (k > 0.55 && uHash(s) < (k - 0.4)) return; const a = typeof from === 'function' ? from() : from, b = typeof to === 'function' ? to() : to; fxBolt(c, a[0], a[1], b[0], b[1], s, Object.assign({ w: w * (1 - 0.55 * k), a: 1 - k * k }, o)); if (o.node) fxGlow(c, b[0], b[1], w * 11, o.rgb || (o.gold ? RGB.gold : RGB.volt), 0.8 * (1 - k)); } });
// 电缠在一个人身上：关节之间窜
function fxBodyZap(o, n, life, gold, rgb) { const N = ['neck', 'hdF', 'hdB', 'knF', 'knB', 'elF', 'hip']; for (let i = 0; i < n; i++) { const a = N[Math.random() * N.length | 0], b = N[Math.random() * N.length | 0]; if (a !== b) fxZapLine(() => fxPt(o, a), () => fxPt(o, b), fxRnd(1.2, 2.2), life * fxRnd(0.6, 1), { gold, rgb, br: 1, delay: fxRnd(0, life * 0.4), amp: 0.5 }); } }
// 天上劈到地上的一道雷
function fxSkyBolt(x, y, w, life, o = {}) { const ox = o.ox === undefined ? fxRnd(-90, 90) : o.ox; fxZapLine(o.top || [x + ox, -60], [x, y], w, life, Object.assign({ z: 0, br: 5, amp: 0.2, node: true }, o)); fxZapLine(o.top || [x + ox * 0.6 + 30, -60], [x, y], w * 0.5, life * 0.7, Object.assign({ z: 0, br: 3, amp: 0.26 }, o)); fxAdd({ z: 0, life: 7, draw(c, t) { const k = 1 - t / 7; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3 * k; const r = 90; c.drawImage(flashSprite(o.gold ? RGB.gold : RGB.volt), x - r, -140, r * 2, y + 200); } }); }
// 蓄力：四周的火星 / 电丝往手上收
const fxGather = (get, r, n, life, rgb) => fxAdd({ z: 1, life, draw(c, t, q) { const p = get(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = (t / 11 + uHash(q.seed + i)) % 1, a = uHash(q.seed + i * 3.3 + Math.floor(t / 11 + uHash(q.seed + i)) * 7) * TAU, d0 = r * (1 - u * u), d1 = r * (1 - Math.max(0, u - 0.1) ** 2); c.globalAlpha = Math.sin(Math.PI * u) * 0.9; c.strokeStyle = `rgb(${rgb})`; c.lineWidth = 1 + 1.4 * uHash(i); c.beginPath(); c.moveTo(p[0] + Math.cos(a) * d1, p[1] + Math.sin(a) * d1); c.lineTo(p[0] + Math.cos(a + 0.12) * d0, p[1] + Math.sin(a + 0.12) * d0); c.stroke(); } } });
// 打击点后面压暗一圈：亮的火、电在粉色晚霞前也显得出来
const fxShade = (x, y, r, a, life) => {   // 身后压暗一块，火和雷才亮得起来；同时只留一块（大片叠着画最费）
  const o = FX.shade; if (o && FX.L.includes(o) && !o.dead) { if (o.a0 * o.r0 > a * r && o.t < 6) return o; o.dead = true; } r = Math.min(r, 390);
  const q = fxAdd({ z: 0, life, r0: r, a0: a, draw(c, t) { const k = 1 - t / life; c.globalAlpha = a * Math.min(1, k * 1.5); drawGlow(c, smokeSprite('16,6,20'), x, y, r * 1.05); } }); return (FX.shade = q);
};

// ---------- 打中 ----------
// lv：0 轻，1 中，2 重，3 爆。S 是谁打的（moveStyle）。喷血、镜头、震动还在 vfxHit 里
function fxImpact(att, def, x, y, dir, lv, S) {
  const d = dir || 1, a0 = d > 0 ? 0 : Math.PI, up = /_n5$|_d2$|_md1$|_b3$/.test(att.actName || '') || (att.actName === 'red_s2' && lv >= 2) ? -1.05 : /_a2$|_ba2$|_ma2$/.test(att.actName || '') ? 0.35 : -0.12;
  const ang = d > 0 ? up : Math.PI - up, ex = x + d * 26, big = lv >= 2, gy = y > GROUND - 260;
  if (big) { const q = fxShade(x + d * 40, y, 190 + lv * 40, 0.55, 20); if (/^gold_[^n]/.test(att.actName || '')) q.z = -1; }   // 安皇的技能背后有大家伙，压暗垫在它后面
  // 接触点：一小颗白热，顺着打的方向一道细长的闪
  fxGlowPop(x, y, 22 + lv * 7, '255,255,255', 0.95, 7);
  fxAdd({ z: 1, life: 8, draw(c, t) { const k = 1 - t / 8; c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.rotate(ang + Math.PI / 2); c.scale(1, 0.07); c.globalAlpha = k; drawGlow(c, flashSprite('255,255,255'), 0, 0, (46 + lv * 26) * (0.6 + 0.6 * (1 - k))); c.scale(1, 1 / 0.07); c.rotate(-ang - Math.PI / 2); c.translate(-x, -y); } });
  if (S.kind === 'fire' || S.kind === 'box') {
    const K = S.kind === 'box' ? 'crim' : 'fire', rgb = RGB[K], tint = K === 'crim' ? 'crim' : 'burn';
    fxGlowPop(ex, y, 80 + lv * 40, rgb, 0.75, 14, 0);
    fxFan(ex, y, ang, 0.42 + lv * 0.08, 3 + lv, 86 + lv * 38, 9 + lv * 3.4, K);
    fxSparks(x, y, 14 + lv * 10, ang, 0.55, { sp: 0.7 + lv * 0.22 }); fxSparks(x, y, 6 + lv * 4, ang + Math.PI, 0.9, { sp: 0.4 });
    fxRingPop(x + d * 10, y, ang, 12, 44 + lv * 24, 9, K === 'crim' ? '255,150,130' : '255,214,150', 4 + lv, 0);
    if (big) {
      fxBlast(ex + d * 6, y, ang, 250 + lv * 60, 30, { tint, tall: 1.15 }); fxPuff(ex + d * 40, y, 7, { rgb: '62,42,44', dir: ang, spread: 0.7, sp: 1.6, sz: 1.3, a: 0.4, life: 38, up: 0.6, delay: 5 });
      if (gy) { fxFloorLight(x + d * 40, 260, rgb, 0.7, 30); fxGroundRing(x, 200 + lv * 40, 18, K === 'crim' ? '255,120,96' : '255,176,110', 0.6); fxPuff(x + d * 30, GROUND - 2, 6, { dir: a0, spread: 0.5, sp: 1.5, rgb: '170,140,124' }); }
    }
  } else if (S.kind === 'volt') {
    fxGlowPop(ex, y, 90 + lv * 36, RGB.volt, 0.7, 10, 0);
    const n = (4 + lv * 2) * (lite() ? 0.6 : 1);
    for (let i = 0; i < n; i++) { const an = ang + fxRnd(-1, 1) * (0.5 + 0.12 * lv), l = fxRnd(60, 110) + lv * 44, lf = fxRnd(6, 12) + lv * 2; fxZapLine([x + d * 8, y], [x + Math.cos(an) * l, y + Math.sin(an) * l], 1.8 + lv * 0.7, lf, { z: 0, br: 3, gold: i % 4 === 3, delay: i % 3 }); }
    for (let i = 0; i < 2; i++) { const an = fxRnd(0, TAU), l = fxRnd(26, 46); fxZapLine([x, y], [x + Math.cos(an) * l, y + Math.sin(an) * l], 1.5, 6, { br: 1 }); }
    fxBodyZap(def, 2 + lv * 2, 12 + lv * 4);
    fxSparks(x, y, 16 + lv * 10, ang, 0.9, { sp: 0.8 + lv * 0.2, blue: true, life: 18 });
    if (big) { fxRingPop(x, y, ang, 10, 96 + lv * 22, 8, '170,214,255', 6, 0, 0.34); fxSkyBolt(x + d * 20, y, 3.4 + lv, 12, {}); if (gy) { fxGroundZap(x, 200, 5, 0); fxFloorLight(x, 240, RGB.volt, 0.75, 20); } fxPuff(ex, y, 5, { rgb: '72,84,120', dir: ang, spread: 0.8, sp: 1.3, sz: 1.3, a: 0.42, life: 34, delay: 4 }); }
  } else if (S.kind === 'dark') dkImpact(att, def, x, y, d, lv, ang); else {   // 肉山：气浪 + 尘土 + 金色电弧，重
    fxGlowPop(ex, y, 80 + lv * 34, RGB.gold, 0.5, 10, 0);
    fxRingPop(x + d * 14, y, ang, 14, 78 + lv * 26, 9, '255,240,214', 7, 0, 0.32, 0.6);
    fxFan(ex, y, ang, 0.5, 3 + lv, 96 + lv * 40, 11 + lv * 4, 'air', { life: 14 }); if (big && !/_m2$|_md1$|_md2c$/.test(att.actName)) fxBlast(ex + d * 4, y, ang, 240 + lv * 56, 30, { tint: 'dust', a: 0.85, tall: 1.1 });
    for (let i = 0; i < 2 + lv; i++) { const an = ang + fxRnd(-0.9, 0.9), l = fxRnd(80, 150) + lv * 20; fxZapLine([x + d * 10, y], [x + Math.cos(an) * l, y + Math.sin(an) * l], 2 + lv * 0.5, fxRnd(7, 12), { z: 0, gold: true, br: 2 }); }
    fxPuff(ex, y, 6 + lv * 2, { dir: ang, spread: 0.6, sp: 2 + lv * 0.4, sz: 1.3, a: 0.6, life: 32, rgb: '206,186,168' }); fxRocks(x, Math.min(GROUND, y + 30), 6 + lv * 4, { sp: 0.42 + lv * 0.07, z: 0 });
    fxSparks(x, y, 10 + lv * 6, ang, 0.8, { sp: 0.9 });
    if (big && gy) { fxGroundRing(x, 240 + lv * 40, 18, '255,226,186', 0.7); fxCrack(x, 90 + lv * 14, RGB.gold, { n: 8, life: 80 }); fxPuff(x, GROUND - 2, 8, { dir: a0, spread: 0.4, sp: 2 }); fxPuff(x, GROUND - 2, 6, { dir: a0 + Math.PI, spread: 0.4, sp: 1.6 }); }
  }
}
