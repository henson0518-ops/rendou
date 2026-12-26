// ================= 奥义演出（纯画面） =================
// 每个奥义招式带一个 view：{ cam(F, k) 镜头, back(ctx, F, k, U) 人物后面, front(ctx, F, k, U) 人物前面 }。
// k = 抓住 / 撞上对手之后的第几帧。画什么只由 k 和角色状态算出来（不存粒子），所以联机回滚重算也不会错。
// 火焰、爆炸、云是先用三维流体算好、烘成的贴图（assets/fx），这里只负责按帧画。

// 被抓住的人的几种姿势（heldPose 由招式每帧设，两边一致）
const HELD_POSE = {
  slump: P({ lean: 0.42, bob: 10, hd: 0.45, aF: [0.25, 0.25], aB: [-0.05, 0.3], lF: [0.5, -0.75], lB: [-0.3, -0.5] }),   // 站不住、垂着头
  jolt: P({ lean: -0.42, bob: 4, hd: -0.5, aF: [1.15, 0.5], aB: [0.7, 0.7], lF: [0.55, -0.3], lB: [-0.35, -0.35] }),     // 挨了一拳往后仰
  fold: P({ lean: 0.95, bob: 6, hd: 0.35, aF: [1.5, 0.2], aB: [1.3, 0.3], lF: [1.1, -0.5], lB: [0.7, -0.4] }),           // 肚子挨拳折起来
  limp: P({ lean: -0.3, hd: -0.45, aF: [2.3, 0.35], aB: [-1.0, -0.2], lF: [0.55, -0.8], lB: [-0.35, -0.5] }),            // 飘在空中，四肢松开
  hang: P({ lean: 0.12, hd: 0.12, aF: [2.6, 0.35], aB: [-2.5, -0.3], lF: [0.75, -1.25], lB: [-0.35, -0.75] }),            // 被倒提着：手往下垂，腿一屈一伸
  plant: P({ lean: 0.05, hd: 0, aF: [1.7, 0.7], aB: [-1.6, 0.6], lF: [0.35, -0.55], lB: [-0.4, -0.2] })                  // 倒插在地里
};

// ---------- 小工具 ----------
const uEase = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const uIn = t => { t = clamp(t, 0, 1); return t * t * t; };
const uOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const uSpan = (k, a, b) => clamp((k - a) / (b - a), 0, 1);
const uHash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// 关键帧：[[帧, 值, 缓动], …]，缓动写在后一个点上
function uKey(k, K) {
  if (k <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (k < K[i][0]) return lerp(K[i - 1][1], K[i][1], (K[i][2] || uEase)((k - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return K[K.length - 1][1];
}

// ---------- 序列图：火焰（循环）/ 空中爆炸 / 地面爆炸 ----------
const FB = { flame: { n: 24, c: 6, w: 128, h: 256, loop: true }, boom: { n: 22, c: 6, w: 256, h: 256 }, ground: { n: 24, c: 6, w: 352, h: 256 }, hit: { n: 15, c: 5, w: 236, h: 192 }, bow: { n: 8, c: 4, w: 300, h: 240, loop: true },
  phx: { n: 8, c: 4, w: 300, h: 264, loop: true }, ffist: { n: 8, c: 4, w: 300, h: 156, loop: true }, twf: { n: 8, c: 4, w: 224, h: 312, loop: true }, twb: { n: 8, c: 4, w: 224, h: 312, loop: true }, meteor: { n: 8, c: 4, w: 320, h: 160, loop: true }, lava: { n: 10, c: 2, w: 340, h: 96 }, jab: { n: 9, c: 3, w: 300, h: 256 }, hook: { n: 9, c: 3, w: 300, h: 256 }, rise: { n: 9, c: 3, w: 300, h: 256 }, slam: { n: 9, c: 3, w: 300, h: 256 }, wheel: { n: 8, c: 4, w: 300, h: 300, loop: true },   // 隆帝：会烧出形状的火（assets/fx/make/flame.py）
};
const FB_TINT = {};
// 换色：把火的颜色整张换成电的蓝白（只算一次）
function fbImg(name, tint) {
  const im = IMG['fx_' + name]; if (!im || !tint) return im;
  const id = name + tint; if (FB_TINT[id]) return FB_TINT[id];
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'color';
  const S = FB[name];
  for (let i = 0; i < S.n; i++) {   // 有火光的帧是电蓝；后面只剩烟的帧退成灰蓝，不然满屏都是颜料蓝
    const q = S.loop ? 0 : clamp((i - S.n * 0.42) / (S.n * 0.3), 0, 1), px = [parseInt(tint.slice(1, 3), 16), parseInt(tint.slice(3, 5), 16), parseInt(tint.slice(5, 7), 16)], sm = [92, 104, 132];
    x.fillStyle = `rgb(${px.map((v, j) => Math.round(lerp(v, sm[j], q))).join(',')})`; x.fillRect((i % S.c) * S.w, Math.floor(i / S.c) * S.h, S.w, S.h);
  }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
  return (FB_TINT[id] = c);
}
const fbCell = (name, tint, i) => { const S = FB[name]; return tintCell(IMG['fx_' + name], name, tint, (i % S.c) * S.w, Math.floor(i / S.c) * S.h, S.w, S.h); };   // 深红火 / 沙尘的第 i 帧（03e_fx.js）
// 贴第 i 帧（可以是小数，前后两帧叠着过渡）；(ax, ay) 是图里对准 (x, y) 的点
function fbDraw(ctx, name, i, x, y, w, h, o = {}) {
  const S = FB[name], ram = !!FX_RAMP[o.tint], im = ram ? IMG['fx_' + name] : fbImg(name, o.tint); if (!im) return;
  if (S.loop) i = ((i % S.n) + S.n) % S.n; else if (i < 0 || i >= S.n) return;
  const ax = o.ax === undefined ? 0.5 : o.ax, ay = o.ay === undefined ? 0.5 : o.ay, a = o.a === undefined ? 1 : o.a, i0 = Math.floor(i), fr = i - i0;
  if (a <= 0.004) return;
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1); if (o.flipY) ctx.scale(1, -1);
  if (o.add) ctx.globalCompositeOperation = 'lighter';
  const one = (j, al) => { ctx.globalAlpha = al; const q = ram && TINT_S[name] || 1; ctx.drawImage(ram ? fbCell(name, o.tint, j) : im, (j % S.c) * S.w * q + 0.5, Math.floor(j / S.c) * S.h * q + 0.5, S.w * q - 1, S.h * q - 1, -w * ax, -h * ay, w, h); };
  // 爆炸刚炸开的几帧长得太快，前后两帧叠着会在外圈多出一层灰边：改成只画一帧、跟着往外撑
  const early = !S.loop && i0 < 9 && S.n > 10;
  if (early) { const g = 1 + 0.13 * fr * (1 - i0 / 9); ctx.scale(g, g); }
  if (S.n <= 10 && w * h > 40000) { const j = fr > 0.7 && (S.loop || i0 + 1 < S.n) ? (i0 + 1) % S.n : i0; one(j, a); if (j === i0 && fr > 0.3 && !lite() && (S.loop || i0 + 1 < S.n)) one((i0 + 1) % S.n, a * (fr - 0.3) * 1.6); ctx.restore(); return; }   // 大块的火：前后两帧靠近时只画一帧，省一半
  one(i0, a);
  if (!early && fr > 0.05 && !lite() && (S.loop || i0 + 1 < S.n)) one((i0 + 1) % S.n, a * fr);
  ctx.restore();
}
// 一条火舌：根在 (x, y)，往 rot 方向烧（0 = 往上），长 h
function uFlame(ctx, x, y, h, t, o = {}) { fbDraw(ctx, 'flame', t, x, y, h * 0.5 * (o.wide || 1), h, Object.assign({ ay: 0.86 }, o)); }

// 一片连着的火（不是一根根排开）：前后两层、间距不等、高矮不一，根部互相盖住，底下一层热光把它们接在一起
function uFireWall(ctx, x0, x1, y, h, t, o = {}) {
  const a = o.a === undefined ? 1 : o.a; if (a <= 0.01 || h < 4) return; const step = o.step || 34, n = Math.ceil((x1 - x0) / step), sd = o.seed || 0, env = o.env || (() => 1);
  ctx.save(); ctx.beginPath(); ctx.rect(x0 - 400, y - 2000, x1 - x0 + 800, 2006); ctx.clip();
  for (let L = 0; L < 2; L++) for (let i = 0; i <= n; i++) {
    const s = sd + i * 5.3 + L * 77, x = x0 + (i + (uHash(s) - 0.5) * 1.1 + L * 0.5) * step, e = env((x - x0) / (x1 - x0)); if (e <= 0.02 || (L && lite())) continue;
    const hh = h * e * (0.45 + 0.75 * uHash(s + 1) * (0.75 + 0.25 * Math.sin(t * 0.13 + s))) * (L ? 0.72 : 1);
    uFlame(ctx, x, y + hh * 0.16, hh, t * (0.85 + 0.3 * uHash(s + 2)) + s * 3.1, { a: a * (L ? 0.9 : 0.72), flip: uHash(s + 3) > 0.5, wide: 1.5 + 0.9 * uHash(s + 4), rot: (uHash(s + 5) - 0.5) * 0.24 + (o.rot ? o.rot(x) : 0) });
  }
  ctx.restore();
  uGlow(ctx, (x0 + x1) / 2, y - 4, (x1 - x0) * 0.62, '255,110,30', 0.5 * a, 0.09);
}
// ---------- 电弧：中点偏移折线，三层描边 ----------
function uBoltPts(x1, y1, x2, y2, seed, amp, lv = 6) {
  let P0 = [[x1, y1], [x2, y2]], s = seed * 13.7;
  for (let l = 0; l < lv; l++) {
    const Q = [P0[0]];
    for (let i = 1; i < P0.length; i++) {
      const a = P0[i - 1], b = P0[i], dx = b[0] - a[0], dy = b[1] - a[1], d = (uHash(s += 1.31) - 0.5) * amp;
      Q.push([(a[0] + b[0]) / 2 - dy * d, (a[1] + b[1]) / 2 + dx * d], b);
    }
    P0 = Q; amp *= 0.92;
  }
  return P0;
}
function uBolt(ctx, x1, y1, x2, y2, seed, o = {}) {
  const w = o.w || 6, a = o.a === undefined ? 1 : o.a, rgb = o.rgb || '90,170,255'; if (a <= 0.01) return;
  const main = uBoltPts(x1, y1, x2, y2, seed, o.amp || 0.42, o.lv || 6), L = [[main, 1]];
  const len = Math.hypot(x2 - x1, y2 - y1);
  for (let j = 0; j < (o.br === undefined ? 4 : o.br); j++) {   // 分叉：从主干中段斜着岔出去，越岔越细
    const i = Math.floor(main.length * (0.12 + 0.7 * uHash(seed + j * 3.3))), p = main[i], q = main[Math.min(main.length - 1, i + 6)];
    const an = Math.atan2(q[1] - p[1], q[0] - p[0]) + (uHash(seed + j * 7.1) - 0.5) * 1.9, r = len * (0.1 + 0.2 * uHash(seed + j * 5.7));
    L.push([uBoltPts(p[0], p[1], p[0] + Math.cos(an) * r, p[1] + Math.sin(an) * r, seed + j * 11, 0.5, 4), 0.45]);
  }
  ctx.save(); ctx.globalCompositeOperation = o.op || 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [pts, m] of L) {
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.globalAlpha = a * 0.13; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = w * 6 * m; ctx.stroke();
    ctx.globalAlpha = a * 0.4; ctx.lineWidth = w * 2.2 * m; ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = o.core || (m === 1 ? '#f6fbff' : '#cfe6ff'); ctx.lineWidth = Math.max(1, w * 0.7 * m); ctx.stroke();
  }
  ctx.restore();
}
function uGlow(ctx, x, y, r, rgb, a = 1, sy = 1) {
  if (a <= 0.004) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, sy); drawGlow(ctx, flashSprite(rgb), 0, 0, r); ctx.restore();
}
// ---------- 地裂：一圈锯齿裂缝（压扁成地面透视），里面透光 ----------
function uCracks(ctx, x, y, R, seed, rgb, k, glow) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.24); ctx.lineJoin = 'miter';
  const arms = [], arm = (x0, y0, a0, L, w, s, n) => {
    const pts = []; let a = a0, px = x0, py = y0;
    for (let j = 0; j <= n; j++) { pts.push([px, py, w * Math.pow(1 - j / n, 1.4) * (0.55 + 0.9 * uHash(s + j)) + 0.5]); a += (uHash(s + j * 2.3 + 9) - 0.5) * 0.85; a += (a0 - a) * 0.35; px += Math.cos(a) * L / n; py += Math.sin(a) * L / n; }
    arms.push(pts); return pts;
  };
  for (let i = 0; i < 13; i++) {
    const a0 = i / 13 * TAU + (uHash(seed + i) - 0.5) * 0.4, L = R * (0.4 + 0.65 * uHash(seed + i * 3.1)) * k, m = arm(0, 0, a0, L, R * 0.034, seed + i * 5, 13);
    for (let q = 0; q < 2; q++) { const p = m[3 + Math.floor(uHash(seed + i * 7 + q) * 7)]; arm(p[0], p[1], a0 + (uHash(seed + i + q * 3) > 0.5 ? 0.75 : -0.75), L * (0.18 + 0.25 * uHash(seed + i * 2 + q)), p[2] * 0.55, seed + i * 11 + q * 29, 6); }
  }
  const shape = m => { ctx.beginPath(); for (const p of arms) { for (let j = 0; j < p.length; j++) { const q = p[j], n = p[Math.min(j + 1, p.length - 1)], b = p[Math.max(0, j - 1)], t = Math.atan2(n[1] - b[1], n[0] - b[0]) + Math.PI / 2; ctx.lineTo(q[0] + Math.cos(t) * q[2] * m, q[1] + Math.sin(t) * q[2] * m); } for (let j = p.length - 1; j >= 0; j--) { const q = p[j], n = p[Math.min(j + 1, p.length - 1)], b = p[Math.max(0, j - 1)], t = Math.atan2(n[1] - b[1], n[0] - b[0]) + Math.PI / 2; ctx.lineTo(q[0] - Math.cos(t) * q[2] * m, q[1] - Math.sin(t) * q[2] * m); } ctx.closePath(); } };
  shape(1.35); ctx.fillStyle = 'rgba(8,4,10,0.92)'; ctx.fill();
  if (glow > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, glow); shape(0.8); ctx.fillStyle = `rgb(${rgb})`; ctx.fill(); shape(0.32); ctx.fillStyle = '#fff'; ctx.globalAlpha = Math.min(1, glow) * 0.7; ctx.fill(); }
  ctx.restore();
}
// ---------- 碎石：小块多、大块少；每块是多面体，按光的方向算每个面的明暗，快的时候顺着飞的方向拖长 ----------
const uMix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
function uRocks(ctx, x, y, n, seed, t, o = {}) {
  if (t < 0) return;
  const sp = o.sp || 1, lit = o.lit || [226, 132, 70], dark = o.dark || [26, 17, 18]; if (lite()) n >>= 1;
  for (let i = 0; i < n; i++) {
    const h = j => uHash(seed + i * 17.3 + j), a = -Math.PI / 2 + (h(1) - 0.5) * 2.7, v = (8 + h(2) * 22) * sp, g = 0.62, life = 40 + h(3) * 46; if (t > life) continue;
    const px = x + Math.cos(a) * v * t * 0.92 + (h(4) - 0.5) * 110, py = y + Math.sin(a) * v * t + g * t * t * 0.5; if (py > y + 8 && t > 4) continue;
    const vx = Math.cos(a) * v * 0.92, vy = Math.sin(a) * v + g * t, spd = Math.hypot(vx, vy), sz = (1.6 + 3.2 * h(5) + 15 * Math.pow(h(8), 5)) * (o.sz || 1), mv = Math.atan2(vy, vx), rot = h(6) * TAU + t * (h(7) - 0.5) * 0.5, k = 1 + Math.min(1.3, spd * 0.045), fade = Math.min(1, (life - t) / 14);
    const lx = x - px, ly = y - 90 - py, la = Math.atan2(ly, lx), near = clamp(1.25 - Math.hypot(lx, ly) / 620, 0.12, 1) * clamp(1.15 - t / 70, 0.25, 1);
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(px, py); ctx.rotate(mv); ctx.scale(k, 1 / Math.sqrt(k)); ctx.rotate(rot - mv);
    const m = sz > 6 ? 8 : 5, pt = []; for (let j = 0; j < m; j++) { const b = (j + 0.5 * h(20 + j)) / m * TAU, r = sz * (0.7 + 0.42 * h(10 + j)); pt.push([Math.cos(b) * r, Math.sin(b) * r]); }
    const cx = (h(30) - 0.5) * sz * 0.5, cy = (h(31) - 0.5) * sz * 0.5;
    for (let j = 0; j < m; j++) { const p = pt[j], q = pt[(j + 1) % m], na = Math.atan2(p[1] + q[1], p[0] + q[0]) + rot, l = Math.max(0, Math.cos(na - la)); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p[0] * 1.03, p[1] * 1.03); ctx.lineTo(q[0] * 1.03, q[1] * 1.03); ctx.closePath(); ctx.fillStyle = uMix(dark, lit, clamp((0.06 + 0.94 * l * l) * near + 0.05 * h(40 + j), 0, 1)); ctx.fill(); }
    ctx.restore();
  }
}
// ---------- 火星 / 电火花：一条短亮线，顺着飞的方向，慢慢冷却 ----------
function uSparks(ctx, x, y, n, seed, t, o = {}) {
  if (t < 0) return; if (lite()) n >>= 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const dir = o.dir === undefined ? -Math.PI / 2 : o.dir, spr = o.spread === undefined ? Math.PI : o.spread, sp = o.sp || 1, blue = o.blue, g = o.g === undefined ? 0.25 : o.g;
  for (let i = 0; i < n; i++) {
    const h = j => uHash(seed + i * 9.7 + j), life = (o.life || 40) * (0.4 + 0.9 * h(1)); if (t > life) continue;
    const a = dir + (h(2) - 0.5) * 2 * spr, v = (4 + 22 * h(3) * h(3)) * sp, dr = 0.93, f = (1 - Math.pow(dr, t)) / (1 - dr), f0 = (1 - Math.pow(dr, Math.max(0, t - 2.2))) / (1 - dr);
    const r0 = (o.r0 === undefined ? 14 : o.r0) + 46 * h(6) * sp, X = q => x + Math.cos(a) * (v * q + r0) + Math.sin(t * 0.11 + i) * 5, Y = (q, tt) => y + Math.sin(a) * (v * q + r0) + g * tt * tt * 0.5 * (0.3 + h(4)), c = t / life;
    ctx.globalAlpha = Math.min(1, (1 - c) * 1.6); ctx.lineWidth = (0.8 + 1.9 * h(5) * h(5)) * (1 - c * 0.6) * (o.sz || 1);
    ctx.strokeStyle = blue ? (c < 0.35 ? '#f4fbff' : c < 0.7 ? '#8fd0ff' : '#3f7bff') : (c < 0.25 ? '#fff3c4' : c < 0.6 ? '#ffab3d' : '#e2400f');
    ctx.beginPath(); ctx.moveTo(X(f0), Y(f0, Math.max(0, t - 2.2))); ctx.lineTo(X(f), Y(f, t)); ctx.stroke();
  }
  ctx.restore();
}
// 满屏慢慢往上飘的余烬（屏幕坐标）
function uEmbers(ctx, n, t, a, blue) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const s = 0.6 + 2.4 * uHash(i + 3), y = H + 30 - ((t * s * 1.6 + uHash(i + 9) * (H + 60)) % (H + 60)), x = -VX + uHash(i) * VW + Math.sin(t * 0.03 * s + i) * 34, tw = 0.55 + 0.45 * Math.sin(t * 0.21 * s + i * 2);
    ctx.globalAlpha = a * tw; drawGlow(ctx, flashSprite(blue ? '110,180,255' : '255,120,40'), x, y, 4 + s * 4); ctx.fillStyle = blue ? '#e8f6ff' : '#ffe2a0'; ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
  }
  ctx.restore();
}
// 贴地气浪：一圈厚薄不匀的光，外缘柔、里面透，不是一条画出来的线
function uRing(ctx, x, y, r, th, rgb, a, sy = 0.22) {
  if (a <= 0.01 || r <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, sy);
  const w = th * 4.5 + r * 0.16, r0 = Math.max(1, r - w), g = ctx.createRadialGradient(0, 0, r0, 0, 0, r + th * 2);
  g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.62, `rgba(${rgb},0.22)`); g.addColorStop(0.86, `rgba(${rgb},0.75)`); g.addColorStop(0.93, `rgba(255,250,240,0.55)`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  for (let i = 0; i < 24; i++) { const a0 = i / 24 * TAU, k = 0.35 + 0.65 * uHash(i * 3.7 + 1); ctx.globalAlpha = a * k; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r + th * 2, a0, a0 + TAU / 24 + 0.02); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
// 云层：横着铺满、可以平移（tint 是云的颜色，亮部会更亮）
function uCloudImg(dark, light) {
  const id = 'cl' + dark + light; if (FB_TINT[id]) return FB_TINT[id];
  const im = IMG.fx_cloud; if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = light; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = dark; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
  return (FB_TINT[id] = c);
}
function uClouds(ctx, y, h, dx, dark, light, a = 1, flip) {
  const im = uCloudImg(dark, light); if (!im || a <= 0.01) return;
  const w = im.width * h / im.height; let x = -VX - 60 - (((dx % w) + w) % w);
  ctx.save(); ctx.globalAlpha = a;
  for (; x < W + VX + 60; x += w) { if (flip) { ctx.save(); ctx.translate(0, y); ctx.scale(1, -1); ctx.drawImage(im, x, -h, w + 1, h); ctx.restore(); } else ctx.drawImage(im, x, y, w + 1, h); }
  ctx.restore();
}
// 逆光：人物正面压暗、边上一圈亮边（站在月亮 / 火光前面时用）
function uBacklit(ctx, F, dark, a) { if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; drawFighter(ctx, F, dark); ctx.restore(); } }
// 人物轮廓光：剪影往一边错开几像素垫在身后（人物本身照常画在上面）
function uRim(ctx, F, col, dx, dy, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(dx, dy); drawFighter(ctx, F, col); ctx.restore();
}
function uFill(ctx, col) { ctx.fillStyle = col; ctx.fillRect(-VX - 60, -60, VW + 120, H + 120); }

// 终结一击的冲击帧：打中后画面停住的那一小段，先白底黑剪影（带放射墨线），再褪开露出爆炸
const uHitAge = (k, q, stop = 22) => k < q ? -1 : k === q ? Math.max(0, stop - game.hitstop) : stop + (k - q);
// 顿帧：奥义每一下停几帧写死（联机两边一样），打中的声音也是照这个长度拼的
function ultStop(n) { game.hitstop = n; }
// 震屏：不是乱抖。每一下先顺着打的方向猛推一把，再来回晃着衰减，带一点转动和推近；越重晃得越久。
// view.hits：[第几帧, 停几帧, 力度, 方向x, 方向y, 推近, 晚几帧]；view.rumble(k)：持续的轰隆（俯冲、太阳变大）
function ultShake(F, k) {
  const V = F.act.view, d = F.uf || F.face; let x = 0, y = 0, r = 0, z = 0;
  for (const [q, stop, amp, dx, dy, zm, late] of V.hits || []) {
    const a = uHitAge(k, q, stop) - (late || 0); if (a < 0 || a > 70) continue;
    const e = amp * Math.exp(-a / (5 + amp * 0.13)), c = Math.cos(a * 1.9), n = i => (uHash(a * 3.7 + q + i) - 0.5) * 0.9;
    x += e * (dx * d * c + n(1)); y += e * (dy * c + n(2)); r += e * 0.0007 * Math.sin(a * 1.5 + 1) * d; z += zm * (late ? Math.exp(-a / 9) : a < stop ? 0.72 + 0.28 * a / stop + 0.5 * Math.exp(-a / 3) : Math.exp(-(a - stop) / 7));   // 顿帧时镜头猛地顶上去、还在慢慢往里压，一放开就弹回来
  }
  const b = V.rumble ? V.rumble(k) : 0; if (b > 0) { x += (uHash(k * 1.3) - 0.5) * 2 * b; y += (uHash(k * 1.7 + 9) - 0.5) * 2 * b; }
  return { x, y, r, z };
}
// 顿帧时挨打的人原地高频发抖（只是画的位置）
function ultJolt(F) { return game.hitstop > 1 ? (game.hitstop % 2 ? 1 : -1) * Math.min(20, 5 + game.hitstop * 0.6) : 0; }
// 重击时整个画面的冲击：放射模糊、红青错开（流畅特效下自动不画）
function ultPunch(x, y, k, dir) {
  if (FXQ.on) { FXQ.fx.push(() => ultPunch(x, y, k, dir)); return; }
  VFX2.ca = Math.max(VFX2.ca, 16 * k); VFX2.caX = dir || 1; VFX2.rb = Math.max(VFX2.rb, 22 * k); VFX2.rx = x; VFX2.ry = y;
}
function uImpact(ctx, U, k, q, F, x, y, paper, ink, hue = '255,120,40', stop = 22, hold = 10, fade = 16) {
  const e = uHitAge(k, q, stop); if (e < 0 || e > hold + fade) return;
  const a = e < hold ? 1 : 0.62 * (1 - (e - hold) / fade);   // 剪影一收就露出后面的爆炸，不留一片空白
  const neg = e >= 4 && e < Math.min(9, hold - 3);   // 剪影反一次色：亮底黑影 → 黑底亮影 → 再翻回来，像被闪了一下
  if (neg) { const t = paper; paper = ink; ink = t; }
  U.screen(() => { ctx.globalAlpha = a; uFill(ctx, paper); });
  if (e < hold) {
    // 底色从爆心往外由亮变深，第二层细线带颜色；地上裂开、碎块飞起，都是剪影
    { const g = ctx.createRadialGradient(x, y, 60, x, y, 900); g.addColorStop(0, `rgba(${hue},0)`); g.addColorStop(0.3, `rgba(${hue},0.16)`); g.addColorStop(1, `rgba(${hue},0.85)`); ctx.fillStyle = g; ctx.fillRect(x - 1800, y - 1400, 3600, 2800); }
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = `rgba(${hue},0.75)`;
    for (let i = 0; i < 80; i++) { const an = i / 80 * TAU + (uHash(i + 31 + (e >> 1) * 5) - 0.5) * 0.1, r = 190 + 330 * uHash(i * 5 + (e >> 1)), w = 0.003 + 0.009 * uHash(i + 18); ctx.beginPath(); ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r); ctx.lineTo(Math.cos(an - w) * 1700, Math.sin(an - w) * 1700); ctx.lineTo(Math.cos(an + w) * 1700, Math.sin(an + w) * 1700); ctx.fill(); }
    ctx.restore();
    { const gy = GROUND + 8, rk = [parseInt(ink.slice(1, 3), 16), parseInt(ink.slice(3, 5), 16), parseInt(ink.slice(5, 7), 16)]; uCracks(ctx, x, gy, 520, 3, hue, 0.45 + e * 0.05, 0.5); uSlabs(ctx, x, gy, 16, 170, 7, 3 + e * 0.5, rk, rk, -1, 0); uRocks(ctx, x, GROUND, 34, 13, 4 + e * 0.7, { sz: 1.5, lit: rk, dark: rk }); }
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = ink;
    for (let i = 0; i < 46; i++) { const an = i / 46 * TAU + (uHash(i + (e >> 1) * 7) - 0.5) * 0.12, r = 300 + 260 * uHash(i * 3 + (e >> 1)), w = 0.006 + 0.022 * uHash(i + 8); ctx.beginPath(); ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r); ctx.lineTo(Math.cos(an - w) * 1700, Math.sin(an - w) * 1700); ctx.lineTo(Math.cos(an + w) * 1700, Math.sin(an + w) * 1700); ctx.fill(); }
    ctx.restore(); drawFighter(ctx, F, ink); drawFighter(ctx, F.opp, ink);
  }
}
// ---------- 细节 ----------
// 砸地后翘起来的地板：薄薄的碎板从坑边往外掀，朝着爆心的断面被照亮，越往上越暗。side：-1 只画坑后面那圈（人身后），1 只画前面那圈（矮，不挡人）
function uSlabs(ctx, x, y, n, R, seed, t, lit, dark, side, hot, sink = 0) {
  if (t < 0 || sink >= 1) return; if (lite()) n = Math.ceil(n * 0.6);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 900, y - 400, 1800, 400 + (side > 0 ? 60 : 8)); ctx.clip();
  for (let i = 0; i < n; i++) {
    const h = j => uHash(seed + i * 13.1 + j), u = ((i + 0.8 * h(0)) / n - 0.5) * 2, cs = Math.sin(u * 1.5), r = R * (0.8 + 0.35 * h(1)), bx = x + cs * r, by = y + side * Math.sqrt(Math.max(0, 1 - cs * cs)) * r * 0.17;
    const up = uOut((t - h(2) * 3) / 6) * (1 - sink) * (10 + 50 * h(3) * h(4) * (0.4 + 0.6 * Math.abs(cs))) * (side > 0 ? 0.45 : 1), w = 12 + 34 * h(5) * h(12), out = cs * up * (0.5 + 0.9 * h(6)); if (up < 1.5) continue;
    // 上沿是碎开的折线
    const m = 5, top = []; for (let j = 0; j <= m; j++) { const q = j / m; top.push([bx - w * 0.8 + w * 1.6 * q + out, by - up * (0.45 + 0.75 * Math.sin(Math.PI * (0.12 + 0.76 * q)) * (0.55 + 0.6 * h(20 + j)))]); }
    const g = ctx.createLinearGradient(bx - out * 0.3, by + 2, bx + out, by - up), glow = hot * (0.45 + 0.55 * h(7));
    g.addColorStop(0, uMix(dark, lit, 0.08 + 0.75 * glow)); g.addColorStop(0.45, uMix(dark, lit, 0.05 + 0.26 * glow)); g.addColorStop(1, uMix(dark, lit, 0.03 + 0.07 * glow));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - w, by + 6); for (const q of top) ctx.lineTo(q[0], q[1]); ctx.lineTo(bx + w, by + 6); ctx.fill();
    // 断口的厚度：上沿一条细亮边，板面几道裂纹
    ctx.lineJoin = 'round'; ctx.strokeStyle = uMix(dark, lit, 0.2 + 0.6 * glow); ctx.lineWidth = 1.2; ctx.beginPath(); top.forEach((q, j) => j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
    ctx.strokeStyle = uMix(dark, [0, 0, 0], 0.6); ctx.lineWidth = 0.9; ctx.beginPath(); for (let j = 1; j < 3; j++) { const q = top[j + 1]; ctx.moveTo(q[0], q[1]); ctx.lineTo(lerp(q[0], bx, 0.45) + (h(30 + j) - 0.5) * w * 0.6, lerp(q[1], by, 0.5)); ctx.lineTo(bx + (h(33 + j) - 0.5) * w, by); } ctx.stroke();
  }
  ctx.restore();
}
// 光束：从光源往外散的一道道光，长短宽窄不一、慢慢转
function uRays(ctx, x, y, r0, R, k, rgb, a, n = 16) {
  if (a <= 0.01) return; if (lite()) n >>= 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, r0, x, y, R); g.addColorStop(0, `rgba(${rgb},0.5)`); g.addColorStop(0.45, `rgba(${rgb},0.16)`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g;
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const an = i / n * TAU + (uHash(i + 2) - 0.5) * 0.5 + k * 0.0022 * (i % 2 ? 1 : -1), w = (0.02 + 0.07 * uHash(i + 9)) * (j ? 0.45 : 1); ctx.globalAlpha = a * (0.35 + 0.65 * uHash(i + 4)) * (0.8 + 0.2 * Math.sin(k * 0.07 + i * 2)); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0 * 0.6, y + Math.sin(an) * r0 * 0.6); ctx.lineTo(x + Math.cos(an - w) * R, y + Math.sin(an - w) * R); ctx.lineTo(x + Math.cos(an + w) * R, y + Math.sin(an + w) * R); ctx.fill(); }
  ctx.restore();
}
// 天边划过的流星（屏幕坐标）：头亮尾细
function uMeteors(ctx, k, n, seed, dir, rgb, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const T = 26 + 26 * uHash(seed + i), q = (k + uHash(seed + i + 9) * T) / T, c = Math.floor(q), u = q - c, h = j => uHash(seed + i * 7.3 + c * 3.1 + j), L = 70 + 170 * h(1), an = 0.5 + 0.22 * h(2);
    const x = -VX + h(3) * VW + dir * u * 420, y = -40 + h(4) * 330 + u * 420 * Math.tan(an), tx = x - dir * Math.cos(an) * L, ty = y - Math.sin(an) * L, g = ctx.createLinearGradient(x, y, tx, ty);
    g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.12, `rgba(${rgb},0.8)`); g.addColorStop(1, `rgba(${rgb},0)`);
    const w = 0.8 + 1.7 * h(5), nx = -Math.sin(an) * w, ny = dir * Math.cos(an) * w; ctx.globalAlpha = a * Math.sin(u * Math.PI) * (0.4 + 0.6 * h(6)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + nx, y + ny); ctx.lineTo(tx, ty); ctx.lineTo(x - nx, y - ny); ctx.fill();
  }
  ctx.restore();
}
// 雷雨：斜着的雨丝（屏幕坐标），闪电时被照亮
function uRain(ctx, k, n, a, fl) {
  if (a <= 0.01) return; if (lite()) n >>= 1;
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#a9c6f5';
  for (let L = 0; L < 3; L++) { ctx.globalAlpha = a * (0.12 + 0.1 * L + 0.3 * fl); ctx.lineWidth = 0.7 + 0.55 * L; ctx.beginPath(); for (let i = L; i < n; i += 3) { const v = 24 + 9 * L + 6 * uHash(i), len = 20 + 15 * L, y = ((uHash(i + 40) * 900 + k * v) % (H + 80)) - 60, x = -VX - 40 + ((uHash(i + 7 + Math.floor((uHash(i + 40) * 900 + k * v) / (H + 80))) * (VW + 160))) - y * 0.12; ctx.moveTo(x, y); ctx.lineTo(x - len * 0.12, y + len); } ctx.stroke(); }
  ctx.restore();
}
// 雨点打在地上溅起的小水花（世界坐标）
function uSplash(ctx, k, n, a) {
  if (a <= 0.01) return; if (lite()) n >>= 1;
  ctx.save(); ctx.strokeStyle = '#bcd6ff'; ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) { const T = 9 + 6 * uHash(i), q = (k + uHash(i + 5) * T) / T, c = Math.floor(q), u = q - c, x = -VX + uHash(i * 3.7 + c) * VW, y = GROUND + 6 + 70 * uHash(i * 5.1 + c), r = 2 + 9 * u; ctx.globalAlpha = a * (1 - u) * 0.55; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.24, 0, 0, TAU); if (u < 0.6) { ctx.moveTo(x - 2, y - 2); ctx.lineTo(x - 3 - 6 * u, y - 5 - 9 * u); ctx.moveTo(x + 2, y - 2); ctx.lineTo(x + 3 + 6 * u, y - 4 - 8 * u); } ctx.stroke(); }
  ctx.restore();
}
// 奥义开场（眼部特写）那一秒里先把这一招要用的大图画一遍：解码、换色都在这时候做完，演出中间不会卡一下
const ULT_WARM = {};
function ultWarm(id) {
  if (id === 'dark' && duWarm()) return;   // 一刀要用的黑白场景和碎玻璃（换场地、换画质要重做，所以每次都问）
  if (ULT_WARM[id]) return; const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d');
  const L = id === 'dark' ? [() => IMG.fx_flame, () => tintCell && fbCell('flame', 'dark', 0), () => dkBladeImg(1), () => dkBladeImg(0)] : id === 'red' ? [() => IMG.fx_flame, ...['hot', 'crust', 'fil', 'link', 'sky'].map(n => () => IMG['fx_rs_' + n]), () => IMG.fx_gl_puff, ...[0, 2, 3].map(i => () => rsCityIm(i)), () => gpkPuffT(RS_SMK[0]), () => gpkPuffT(RS_SMK[1]), () => rsBall(1, 0), () => rsBall(1, 0.5)]
    : [...['vtx', 'city', 'floor', 'lm', 'lt', 'lh', 'lr', 'ring', 'cone', 'shk', 'roof', 'lan', 'pk1', 'pk0', 'hole', 'met', 'puff'].map(n => () => IMG['fx_gl_' + n]), ...['night', 'deep', 'lit', 'near'].map(n => () => glClW(n)), ...GPK_TINT.map(c => () => gpkPuffT(c)), () => { gpkSim(); gpkVeins(); return null; }, ...['#ffd98a', '#07040c'].flatMap(c => ['lm', 'lt', 'lh'].map(n => [c, n])).concat([['#030208', 'pk0'], ['#030208', 'pk1']]).map(([c, n]) => () => { GL_SIL = c; const im = glIm(n); GL_SIL = null; return im; })];
  const i = ULT_WARM[id + 'n'] || 0; if (i >= L.length) { ULT_WARM[id] = true; return; }   // 一帧做一张
  const im = L[i](); if (im) x.drawImage(im, 0, 0, 8, 8); ULT_WARM[id + 'n'] = i + 1;
}

// ---------- 接到主画面 ----------
// 演出中，平时那些小粒子（拳风碎光、汗珠、星星、灼烧火点）都不画（喷血也不画：一粒粒红点在演出里像贴上去的）
function ultView() {
  for (const F of [game.p1, game.p2]) if (F && F.state === 'action' && F.act && F.act.view && F.ultLock >= 0 && !F.ultMiss) return F;
  return null;
}
const ultK = F => Math.max(0, F.actF - 1 - F.ultLock);   // actF 在这一帧算完后已经 +1，画的是刚算完的那一帧
let ULT_C = null;   // 这一帧的镜头（只给画面用）
function ultCam(ctx, F) {
  const k = ultK(F), C = F.act.view.cam(F, k), S = ultShake(F, k), r = (C.r || 0) + S.r;
  const z = (C.z || 1) * (1 + S.z) * (C.sky && !C.cov ? 1 : 1 + (Math.max(Math.abs(S.x), Math.abs(S.y) * W / H) + Math.abs(S.r) * 700) / (W / 2));   // 震得越大推得越近，边上不会露出黑边
  const cx = C.sky ? C.x : clamp(C.x, W / 2 / z + (VX / z - VX), W - W / 2 / z - (VX / z - VX)), cy = C.sky ? C.y : clamp(C.y, H / 2 / z, H - H / 2 / z);
  ctx.translate(W / 2 + S.x, H / 2 + S.y); ctx.scale(z, z); if (r) ctx.rotate(r); ctx.translate(-cx, -cy);
  ULT_C = { x: cx, y: cy, z };
}
function ultLayer(ctx, F, name, base) {
  const V = F.act.view; if (!V[name]) return;
  // U.screen(fn)：在屏幕坐标里画（不跟镜头动）
  const U = { c: ULT_C, screen(fn) { ctx.save(); ctx.setTransform(base); fn(); ctx.restore(); } };
  ctx.save(); V[name](ctx, F, ultK(F), U); ctx.restore();
}
function ultHideHud(F) { const k = ultK(F), V = F.act.view; return k >= 0 && k < (V.hudBack || 9999); }
