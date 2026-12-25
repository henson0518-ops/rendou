// 雷枪贯山 · 后半段：撞进山 → 裂缝爬满 → 从山背后打穿 → 上半座山断开、歪倒、碎成大块砸下来 → 雪尘冲过来盖住镜头 → 尘散开已经在场上 → 人斜着砸进地里
// 都是画面：时间按 03h_ult_gold.js 的 glT（片子第几格）走，不碰对战状态；山怎么碎是写死的（uHash），每次都一样，只算一次
// 坐标：山的图（fx_gl_pk0）里的点，洞口在 (296, 412)
const GPK_X = 296, GPK_Y = 412, GPK_BACK = 470;   // GPK_BACK：尘最浓的那一格，镜头回到场上
const GPK_SK = [305, 305, 285, 259, 223, 201, 174, 152, 129, 106, 80, 72, 84, 118, 136, 134, 135, 138, 152, 153, 138, 141, 135, 129, 119, 107, 102, 91, 104, 118, 128, 133, 135, 135, 123, 110, 126, 135, 119, 112, 107, 87, 71, 67, 56, 46, 34, 24, 15, 7, 16, 30, 48, 78, 113, 149, 184, 203, 213, 238, 256, 263, 270];   // 山顶的轮廓：x 从 84 起，每 6 点一个高度
const GPK_BRK = [[84, 306], [112, 300], [138, 312], [166, 304], [196, 318], [226, 312], [258, 326], [290, 318], [322, 332], [352, 326], [384, 340], [410, 338], [434, 322], [456, 270]];   // 断口：往右下斜，上半座顺着它滑、往右倒
const gpkSky = (a, b) => { const o = [[a, gpkY(a)]]; for (let i = 0; i < GPK_SK.length; i++) { const x = 84 + i * 6; if (x > a + 1 && x < b - 1) o.push([x, GPK_SK[i]]); } o.push([b, gpkY(b)]); return o; };
const gpkY = x => { const q = clamp((x - 84) / 6, 0, GPK_SK.length - 1.001), i = Math.floor(q); return lerp(GPK_SK[i], GPK_SK[i + 1], q - i); };
// 裂口的边：两点之间掰出毛边，左右两块共用一条边，掰得一样
function gpkJag(p, sky) {
  const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push(a); if (L < 17 || sky(a, b)) continue; const f = a[0] + a[1] * 1.7 < b[0] + b[1] * 1.7, s = f ? a : b, e = f ? b : a, n = Math.min(4, Math.round(L / 13)), q = []; for (let j = 1; j < n; j++) { const u = j / n + (uHash(s[0] * 3.1 + s[1] + j) - 0.5) * 0.4 / n, h = (uHash(s[0] + s[1] * 2.3 + j * 7) - 0.5) * 11; q.push([lerp(s[0], e[0], u) - (e[1] - s[1]) / L * h, lerp(s[1], e[1], u) + (e[0] - s[0]) / L * h]); } if (!f) q.reverse(); o.push(...q); }
  return o;
}
const gpkArea = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const gpkMid = p => { let s = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return [x / (3 * s), y / (3 * s)]; };
const gpkCut = (p, c, an, m) => { const n = [Math.cos(an) * m, Math.sin(an) * m], D = q => (q[0] - c[0]) * n[0] + (q[1] - c[1]) * n[1], o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = D(a), v = D(b); if (u >= 0) o.push(a); if (u * v < 0) o.push([lerp(a[0], b[0], u / (u - v)), lerp(a[1], b[1], u / (u - v))]); } return o; };
let GPKP = null;
const GPK_HIT = 60;   // 主峰砸上右边山脊的那一格（从打穿开始数）
const GPK_PV = [448, 322], gpkCap = e => { const u = Math.max(0, e - 2), q = Math.min(1, e / 4); return [0.045 * uOut(q) + 0.019 * (Math.cosh(u / 12.4) - 1), 7 * uOut(q) + 34 * uEase(u / 34), 7 * uOut(q) + 6 * uEase(u / 34)]; };   // 断开那一刻先往下一坐，顺着斜口往右滑，再绕着断口右边那个角越倒越快
const gpkAt = (c, e) => { const [th, dx, dy] = gpkCap(e), x = c[0] + dx - GPK_PV[0], y = c[1] + dy - GPK_PV[1], C = Math.cos(th), s = Math.sin(th); return [GPK_PV[0] + x * C - y * s, GPK_PV[1] + x * s + y * C, th]; };
// 上半座山怎么塌：先整块绕着右边的断口往右歪倒，左边、中间撑不住先掉，主峰最后倒在右边的山脊上摔碎。每块有重量、会转、会撞、会再碎
function gpkSim() {
  if (GPKP) return GPKP; const S = gpkSky, R = (...a) => a;
  const seed = [   // [哪一格脱开, 形状]：左边的尖峰先垮；中间和主峰连在一起整座歪倒，砸到右边的山脊才碎
    [15, [...S(106, 197), R(206, 182), R(200, 214), R(160, 230), R(130, 212)]], [17, [R(106, 226), R(130, 212), R(160, 230), R(200, 214), R(190, 240), R(204, 280), R(196, 318), R(166, 304), R(138, 312), R(112, 300), ...S(88, 106).slice(0, -1)]],
    [GPK_HIT + 1, [...S(197, 307), R(316, 175), R(306, 210), R(280, 238), R(250, 222), R(224, 240), R(200, 214), R(206, 182)]], [GPK_HIT, [R(200, 214), R(224, 240), R(250, 222), R(262, 270), R(250, 300), R(258, 326), R(226, 312), R(196, 318), R(204, 280), R(190, 240)]],
    [GPK_HIT + 1, [R(250, 222), R(280, 238), R(306, 210), R(324, 250), R(312, 290), R(322, 332), R(290, 318), R(258, 326), R(250, 300), R(262, 270)]], [GPK_HIT, [...S(318, 407), R(385, 122), R(350, 104)]],
    [GPK_HIT, [...S(307, 318), R(350, 104), R(385, 122), ...S(407, 430), R(385, 208), R(345, 228), R(306, 210), R(316, 175)]], [GPK_HIT + 2, [R(306, 210), R(345, 228), R(385, 208), R(376, 262), R(388, 300), R(384, 340), R(352, 326), R(322, 332), R(312, 290), R(324, 250)]],
    [GPK_HIT + 1, [R(385, 208), ...S(430, 450), R(434, 322), R(410, 338), R(384, 340), R(388, 300), R(376, 262)]]];
  const onSky = (a, b) => Math.abs(a[1] - gpkY(a[0])) < 2 && Math.abs(b[1] - gpkY(b[0])) < 2 && Math.abs(a[0] - b[0]) < 7, B = [], N = 118, dust = [];
  const at = gpkAt;
  const mk = (p, te, gen, id) => { const c = gpkMid(p), A = Math.abs(gpkArea(p)); return { p: p.map(q => [q[0] - c[0], q[1] - c[1]]), c, te, gen, id, r: Math.sqrt(A / Math.PI), T: [], hit: 0, h: j => uHash(id * 5.3 + j), rx: 0, ry: 0, wx: 0, wy: 0 }; };
  seed.forEach(([te, p], i) => B.push(mk(gpkJag(p, onSky), te, 0, i + 1)));
  const floor = x => { if (x >= 84 && x <= 452) { for (let i = 1; i < GPK_BRK.length; i++) if (x <= GPK_BRK[i][0]) return lerp(GPK_BRK[i - 1][1], GPK_BRK[i][1], (x - GPK_BRK[i - 1][0]) / (GPK_BRK[i][0] - GPK_BRK[i - 1][0])); } return uKey(x, [[-120, 460], [0, 380], [50, 352], [84, 306], [452, 270], [480, 282], [510, 280], [540, 254], [580, 292], [620, 304], [700, 340], [860, 420]]); };
  // 一块裂成两块：各带着原来的速度往两边散
  const split = (b, e, k0) => { b.dead = e; const an = 0.3 + b.h(9) * 2.4; for (const m of [1, -1]) { const p = gpkCut(b.p, [0, 0], an, m); if (p.length < 3 || Math.abs(gpkArea(p)) < 60) continue; const q = gpkMid(p), n = mk(gpkJag(p.map(v => [v[0] + b.c[0], v[1] + b.c[1]]), () => 0), e, b.gen + 1, b.id * 2 + (m > 0 ? 20 : 41)), C = Math.cos(b.a), s = Math.sin(b.a); n.go = 1; n.from = e; n.x = b.x + q[0] * C - q[1] * s; n.y = b.y + q[0] * s + q[1] * C; n.a = b.a; n.rx = b.rx; n.ry = b.ry; const ox = n.x - b.x, oy = n.y - b.y, ol = Math.hypot(ox, oy) || 1, k = k0 + n.h(6) * 1.6; n.vx = b.vx + ox / ol * k; n.vy = b.vy + oy / ol * k * 0.6; n.w = b.w + (n.h(7) - 0.5) * 0.1 + n.vx * 0.004; n.wx = b.wx + (n.h(8) - 0.5) * 0.1; n.wy = b.wy + (n.h(9) - 0.5) * 0.1; n.vz = b.vz || 0.006 + 0.012 * n.h(12); n.hit = 1; B.push(n); n.T[e] = [n.x, n.y, n.a, n.rx, n.ry, 1]; } };
  for (let e = 0; e < N; e++) {
    for (const b of B.slice()) {
      if (b.dead <= e || b.from > e) continue;
      if (e < b.te && !b.gen) { const q = at(b.c, e); b.T[e] = [q[0], q[1], q[2], 0, 0]; continue; }
      if (!b.go) { b.go = 1; if (!b.gen) { const a = at(b.c, e - 1), q = at(b.c, e); b.x = q[0]; b.y = q[1]; b.a = q[2]; b.vx = q[0] - a[0] + (b.h(1) - 0.5) * 1.6; b.vy = q[1] - a[1]; b.w = (q[2] - a[2]) * (b.c[0] < 200 ? 0.3 : 0.75) + (b.h(2) - 0.5) * 0.04 - (b.c[0] < 200 ? 0.022 : 0); b.wx = (b.h(3) - 0.35) * 0.05; b.wy = (b.h(4) - 0.5) * 0.06; if (b.c[0] < 200) b.vx -= 2.2; else { const top = b.c[1] < 215 && b.c[0] > 307 ? 1 : 0; b.vx *= top ? 0.75 : 0.3; b.vy = b.vy * 0.7 + (top ? 1 : 3.5); b.w *= top ? 1.1 : 0.5; b.vz = 0.004 + 0.016 * b.h(12); if (b.id % 2) dust.push([e, b.x + 60, 290, b.r * 0.7, 2.5, b.id + 60]); if (!top || b.id === 7) { split(b, e, 2.2); continue; } } } }
      b.vy += e > GPK_HIT ? 0.92 : 0.62; b.vx *= 0.996; b.x += b.vx; b.y += b.vy; b.a += b.w; b.rx += b.wx; b.ry += b.wy; b.sc = (b.sc || 1) + (b.vz || 0);
      for (const o of B) if (o !== b && o.go && !(o.dead <= e) && !(o.from > e)) { const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, m = (b.r + o.r) * 0.72; if (0.6 < Math.abs((b.sc || 1) / (o.sc || 1)) && d < m && e > Math.max(b.te, o.te) + 14) { const nx = dx / d, ny = dy / d, v = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny; if (v < 0) { const w = o.r * o.r / (b.r * b.r + o.r * o.r), j = -v * 1.15; b.vx += nx * j * w; b.vy += ny * j * w; o.vx -= nx * j * (1 - w); o.vy -= ny * j * (1 - w); b.w += (b.h(e) - 0.5) * 0.05; } } }
      const fy = floor(b.x); if (b.hit < 1 && b.vy > 0 && b.y + b.r * 0.7 > fy && b.y < fy + 60) {   // 砸在断口或山脊上：弹一点点，大的当场碎开，扬一大团尘
        const sl = Math.atan2(floor(b.x + 12) - floor(b.x - 12), 24), nx = Math.sin(sl), ny = -Math.cos(sl), v = b.vx * nx + b.vy * ny, F = Math.abs(v); b.hit++; if (v < 0) { b.vx -= nx * v * 1.22; b.vy -= ny * v * 1.22; } b.w = b.w * 0.5 + b.vx * 0.012; b.wx += (b.h(e) - 0.4) * 0.09; b.wy += (b.h(e + 1) - 0.5) * 0.08;
        dust.push([e, b.x, fy, b.r * (0.55 + F * 0.055), b.vx * 0.3, b.id]);
        if (b.r > 26 && F > 2.5) { split(b, e, 1.6); continue; }
      }
      if (b.y > 565 && !b.spl) { b.spl = 1; dust.push([e - 3, b.x, 568, b.r * 1.9, 0, b.id + 7]); } if (b.y - b.r * b.sc > 640) { b.dead = e; continue; }
      b.T[e] = [b.x, b.y, b.a, b.rx, b.ry, b.sc];
    }
  }
  return (GPKP = { B, dust });
}
// 一块有厚度的石头：正面贴山的图，侧面按朝向上明暗，转起来看得到厚度
function gpkRock(ctx, im, b, T, X, Y, s, dim) {
  const [, , a, rx, ry] = T, ca = Math.cos(a), sa = Math.sin(a), cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
  const ex = [ca * cy - sa * sx * sy, sa * cy + ca * sx * sy, -cx * sy], ey = [-sa * cx, ca * cx, sx], ez = [ca * sy + sa * sx * cy, sa * sy - ca * sx * cy, cx * cy], D = b.r * 0.6, f = 0;
  const V = (u, v, w) => [X + s * (ex[0] * u + ey[0] * v + ez[0] * w), Y + s * (ex[1] * u + ey[1] * v + ez[1] * w), ex[2] * u + ey[2] * v + ez[2] * w], n = b.p.length, path = w => { ctx.beginPath(); for (let i = 0; i < n; i++) { const q = V(b.p[i][0], b.p[i][1], w); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.closePath(); };
  // 三圈：正面、中间、背面；越往后越收，每圈的点都有点歪，所以不是一个方盒子
  if (!b.R3) b.R3 = [[1, 0, 0], [0.98, 0.16, -0.9], [0.62, 0.2, -1.9]].map(([k, j, z], m) => b.p.map((p, i) => { const q = k + (uHash(b.id * 1.7 + i * 3.1 + m * 50) - 0.5) * j * 2; return [p[0] * q, p[1] * q, z * D * (1 + (uHash(b.id + i * 7.7 + m * 9) - 0.5) * j * 2)]; }));
  const G3 = b.R3.map(g => g.map(p => V(p[0], p[1], p[2]))), Q = [], sg = gpkArea(b.p) > 0 ? 1 : -1, tri = (a, c, d, h) => { const ux = c[0] - a[0], uy = c[1] - a[1], uz = (c[2] - a[2]) * s, vx = d[0] - a[0], vy = d[1] - a[1], vz = (d[2] - a[2]) * s; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) * -sg || 1; nx /= L; ny /= L; nz /= L; if (nz <= 0.01) return; Q.push([a, c, d, clamp(0.3 - nx * 0.34 - ny * 0.6 + nz * 0.14 + (h - 0.5) * 0.14, 0.03, 1), a[2] + c[2] + d[2]]); };
  for (let m = 0; m < 2; m++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = G3[m][i], B0 = G3[m][j], C = G3[m + 1][j], E = G3[m + 1][i], h = uHash(b.id + i * 3 + m * 17); tri(A, E, B0, h); tri(B0, E, C, h * 0.7 + 0.1); }
  Q.sort((p, q) => p[4] - q[4]); ctx.lineWidth = 0.8;
  for (const [A, B0, C, l] of Q) { ctx.fillStyle = ctx.strokeStyle = `rgb(${lerp(22, 176, l) * dim | 0},${lerp(30, 202, l) * dim | 0},${lerp(58, 246, l) * dim | 0})`; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B0[0], B0[1]); ctx.lineTo(C[0], C[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (s * b.r > 14) { ctx.lineCap = 'round'; for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = G3[0][i], B0 = G3[0][j], C = G3[1][j], E = G3[1][i], c2 = (B0[0] - A[0]) * (E[1] - A[1]) - (B0[1] - A[1]) * (E[0] - A[0]); if (c2 * sg <= 4) continue; for (const [u, c, w] of [[0.3, `rgba(6,9,24,${0.75 * dim})`, 1.5], [0.42, `rgba(190,212,250,${0.42 * dim})`, 0.8], [0.72, `rgba(6,9,24,${0.6 * dim})`, 1.1]]) { const v = u + 0.12 * (uHash(b.id + i * 5) - 0.5); ctx.strokeStyle = c; ctx.lineWidth = w * s * 0.8; ctx.beginPath(); ctx.moveTo(lerp(A[0], E[0], v), lerp(A[1], E[1], v)); ctx.lineTo(lerp(B0[0], C[0], v), lerp(B0[1], C[1], v)); ctx.stroke(); } } }   // 断面上一层层的石头
  if (ez[2] < 0) { ctx.beginPath(); G3[2].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fillStyle = `rgb(${34 * dim | 0},${44 * dim | 0},${82 * dim | 0})`; ctx.fill(); return; }
  ctx.save(); path(f); ctx.clip(); const o = V(0, 0, f); ctx.transform(ex[0] * s, ex[1] * s, ey[0] * s, ey[1] * s, o[0], o[1]); ctx.drawImage(im, -b.c[0], -b.c[1], 592, 545); ctx.fillStyle = 'rgba(140,176,246,0.17)'; ctx.fillRect(-220, -330, 440, 660); const dk = clamp(0.02 + 0.5 * Math.abs(ez[1]) + (ez[2] < 0 ? 0.25 : 0) + (1 - dim), 0, 0.75); ctx.fillStyle = `rgba(8,12,30,${dk * Math.min(1, Math.abs(rx) + Math.abs(ry) + Math.abs(a) * 0.6)})`; ctx.fillRect(-220, -330, 440, 660); ctx.restore();
}
// 两边的山（没有洞的那段左右翻着接下去），中间留给会碎的主峰
function gpkSides(ctx, x, y, s) {
  const im = glIm('pk1'); if (!im) return; const y0 = y - GPK_Y * s, L = x - GPK_X * s, R = L + 592 * s, put = (sx, sw, X, f) => { if (X > W + VX + 80 || X + sw * s < -VX - 80) return; ctx.save(); ctx.translate(f ? X + sw * s : X, y0); ctx.scale(f ? -1 : 1, 1); ctx.drawImage(im, sx, 0, sw, 545, -1, 0, sw * s + 2, 545 * s); ctx.restore(); };
  for (let i = 0, X = L - 576 * s; i < 8 && X > -VX - 80 - 576 * s; i++, X -= 540 * s) put(0, i ? 540 : 576, i ? X + 0 * s : X, i & 1); for (let i = 0, X = R; i < 8 && X < W + VX + 80; i++) { put(i ? 1190 : 1168, i ? 410 : 432, X, i & 1); X += (i ? 410 : 432) * s; }
}
// 裂缝：几条粗的从洞口先裂，细的从粗的上面岔出去；[几时开始, 长多久, 多粗, 点…]
const GPK_FZ = 4;   // 打穿那一刻定格几格
const GPK_VEIN = [
  [0, 0.5, 5.2, [296, 412], [284, 372], [302, 334], [280, 290], [262, 242], [274, 190], [250, 142], [246, 92]],
  [0.04, 0.62, 5.6, [300, 406], [330, 360], [342, 300], [364, 240], [350, 180], [374, 110], [377, 14]],
  [0, 0.55, 5, [290, 412], [240, 392], [205, 352], [170, 331], [138, 308], [112, 322], [88, 306]],
  [0.03, 0.5, 5, [304, 414], [350, 388], [390, 345], [420, 330], [450, 270]],
  [0.36, 0.5, 3.6, [205, 352], [194, 300], [162, 240], [150, 170], [148, 78]],
  [0.24, 0.6, 3.4, [350, 388], [430, 400], [500, 360], [566, 384], [640, 372]],
  [0.2, 0.6, 3.4, [240, 392], [160, 410], [90, 398], [20, 424], [-60, 430]],
  [0.5, 0.45, 2.6, [342, 300], [392, 262], [410, 210], [402, 140]], [0.55, 0.45, 2.4, [262, 242], [222, 226], [206, 182], [197, 156]], [0.5, 0.45, 2.4, [274, 190], [306, 210], [318, 160]],
  [0.12, 0.5, 3, [294, 420], [280, 470], [262, 520]], [0.12, 0.5, 3, [306, 420], [342, 482], [360, 530]]
];
let GPKV = null;
function gpkVeins() {
  if (GPKV) return GPKV; const O = []; GPK_VEIN.forEach((v, n) => {
    const K = v.slice(3), P0 = []; for (let i = 1; i < K.length; i++) { const a = K[i - 1], b = K[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(2, Math.round(L / 11)); for (let j = 0; j < m; j++) { const u = j / m, h = j ? (uHash(n * 31 + i * 7 + j * 2.3) - 0.5) * 13 : 0; P0.push([lerp(a[0], b[0], u) - (b[1] - a[1]) / L * h, lerp(a[1], b[1], u) + (b[0] - a[0]) / L * h]); } } P0.push(K[K.length - 1]); O.push([v[0], v[1], v[2], P0]);
    for (let q = 3; q < P0.length - 2; q += 3) { const h = j => uHash(n * 17 + q * 3.7 + j), a = Math.atan2(P0[q + 1][1] - P0[q][1], P0[q + 1][0] - P0[q][0]) + (h(1) > 0.5 ? 1 : -1) * (0.6 + 0.5 * h(2)), m = 3 + Math.floor(h(3) * 6), S = [P0[q]]; let x = P0[q][0], y = P0[q][1], b = a; for (let j = 0; j < m; j++) { b = a + (h(10 + j) - 0.5) * 1.7; x += Math.cos(b) * 9; y += Math.sin(b) * 9; S.push([x, y]); } O.push([v[0] + v[1] * q / P0.length, 0.2, v[2] * 0.42 * (1 - 0.5 * q / P0.length), S]); }
  }); return (GPKV = O.map(([a, b, w, p]) => [a, b, w, p.filter((q, i) => Math.hypot((q[0] - 296) / 1.1, (q[1] - 412) / 0.9) > 33).filter((q, i) => q[0] < 84 || q[0] > 452 || q[1] > gpkY(q[0]) + 3)]).filter(v => v[3].length > 2));
}
function gpkCrack(ctx, at, s, p, w, al, t) {   // p：裂到几成（0～1.1）
  if (al <= 0.01 || p <= 0) return; const A = []; for (const [t0, d, wd, P0] of gpkVeins()) { const q = clamp((p - t0) / d, 0, 1); if (q <= 0) continue; const n = Math.max(2, Math.ceil(P0.length * q)), m = P0.slice(0, n), L = [], R = []; for (let j = 0; j < m.length; j++) { const a = m[Math.max(0, j - 1)], b = m[Math.min(m.length - 1, j + 1)], g = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, nz = 0.5 + 0.5 * Math.sin(j * 0.9 + wd * 7 + 2 * uHash(j * 0.31 + wd)), r = wd * w * (1 - 0.86 * Math.min(1, j / (P0.length * q))) * (0.22 + 1.25 * nz * nz * (0.4 + 0.6 * uHash(j * 3.3 + wd)) + 0.35 * uHash(j * 7.7 + wd)); L.push([m[j], g, r]); } A.push([L, q]); }
  const fk = 0.8 + 0.2 * uHash(t >> 1);   // 从外到里：翻起来的石头边受光、黑的裂口、里壁、深处的金光、最里面一线白
  ctx.save(); ctx.lineJoin = 'round'; for (const [c, m, op, a, ox, oy, ad] of [['#ff8a24', 3.2, 'lighter', 0.10 * fk, 0, 0, 3.5], ['#ff9a34', 1.9, 'lighter', 0.16 * fk, 0, 0, 1.6], ['#b9cdf5', 1.0, 'source-over', 0.75, 1.0, 1.5, 0], ['#03050e', 1.0, 'source-over', 0.95, -0.5, -0.7, 0], ['#7a3408', 0.80, 'source-over', 0.9, 0.1, 0.2, 0], ['#ff9a2c', 0.62, 'source-over', 0.95 * fk, 0.2, 0.4, 0], ['#ffd98a', 0.42, 'source-over', 0.95, 0.2, 0.4, 0], ['#fffaf0', 0.20, 'source-over', 1, 0.2, 0.4, 0]]) { ctx.globalCompositeOperation = op; ctx.globalAlpha = a * al; ctx.fillStyle = c; ctx.beginPath(); for (const [L] of A) { const u = [], v = []; for (const [q, g, r] of L) { const X = at(q[0], q[1]), k = (r * m + ad * Math.min(1, r)) * s; u.push([X[0] + ox * s + Math.cos(g) * k, X[1] + oy * s + Math.sin(g) * k]); v.unshift([X[0] + ox * s - Math.cos(g) * k, X[1] + oy * s - Math.sin(g) * k]); } u.concat(v).forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); } ctx.fill(); }   // 从外到里：金光染到两边的石头 → 背光那边的黑、受光那边翻起来的石头边 → 里壁 → 深处的金光、最里面一线白
  for (const [L] of A) if (L[0][2] > 3) for (let i = 4; i < L.length; i += 7) { const X = at(L[i][0][0], L[i][0][1]); uGlow(ctx, X[0], X[1], (12 + 5 * L[i][2]) * s, '255,150,50', 0.30 * al * fk); }   // 金光从裂缝里漏到旁边的石头上
  ctx.restore(); for (const [L, q] of A) if (q < 1 && L[0][2] > 2) { const e = L[L.length - 1][0], X = at(e[0], e[1]); uGlow(ctx, X[0], X[1], 9 * s, '255,214,140', 0.55 * al); }   // 裂缝尖上一点亮光，看得出往哪爬
}
function gpkMount(ctx, x, y, s, t) {   // 主峰：没塌以前是整座，塌了以后只剩断口下面那半
  const im = glIm('pk0'), e = t - GT.out; if (!im) return; gpkSides(ctx, x, y, s); const at = (u, v) => [x + (u - GPK_X) * s, y + (v - GPK_Y) * s];
  ctx.save(); ctx.beginPath(); const top = e < 0 ? [[84, 304], ...gpkSky(84, 456)] : GPK_J || (GPK_J = gpkJag(GPK_BRK.slice(), (a, b) => a[0] > b[0])); [[-6, 550], [-6, -10], [84, -10], ...top, [456, -10], [598, -10], [598, 550]].forEach((q, i) => { const p = at(q[0], q[1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.clip(); ctx.drawImage(im, x - GPK_X * s, y - GPK_Y * s, 592 * s, 545 * s);
  if (e >= 0) { const b = Math.max(0.25, 1 - e / 70); ctx.lineJoin = 'round'; for (const [w, c, o] of [[15, 'rgba(8,11,28,0.8)', 'source-over'], [5, `rgba(150,184,246,${0.55 * b})`, 'source-over'], [1.6, `rgba(214,230,255,${0.6 * b})`, 'lighter']]) { ctx.globalCompositeOperation = o; ctx.lineWidth = w * s; ctx.strokeStyle = c; ctx.beginPath(); top.forEach((q, i) => { const p = at(q[0], q[1] + (w > 9 ? 7 : 0)); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); } }   // 断面：一道被掰开的新石头边
  ctx.restore();
}
let GPK_J = null;
const gpkHoleP = (r, sd) => { const o = []; for (let i = 0; i < 34; i++) { const a = (i + 0.7 * uHash(sd + i)) / 34 * TAU, q = r * (0.56 + 0.2 * uHash(sd + i * 3.7) + 0.44 * uHash(sd + Math.floor(i / 3) * 5.1)); o.push([Math.cos(a) * q * 1.12, Math.sin(a) * q * 0.86]); } return o; };
function gpkHole(ctx, x, y, s, t) {   // 洞：石壁一块块往里塌（一张立体打好光的图），越往里越黑；里面的金光一明一暗地照出来，打穿那一刻灌满
  const im = IMG.fx_gl_hole, m = t - GT.mt, e = t - GT.out; if (m < 0 || !im) return; const r = glS(t, [[GT.mt, 8], [GT.mt + 5, 26], [GT.mt + 12, 57], [GT.mt + 24, 62], [GT.out, 62.5], [GT.out + 4, 66]]) * s, k = r / 100, w = 360 * k, h = 320 * k;
  const li = e < 0 ? 0.62 * (1 - uSpan(m, 10, 26)) + 0.58 + 0.08 * uHash(t >> 1) + 0.6 * uSpan(t, GT.out - 6, GT.out) : Math.pow(1 - uSpan(e, 6, 34), 1.4) * (0.9 + 0.2 * uHash(t >> 1));   // 打穿以后金光很快灭下去，只剩一个黑的洞
  ctx.save(); ctx.globalAlpha = Math.min(1, m / 5); ctx.drawImage(im, 0, 0, 360, 320, x - w / 2, y - h / 2, w, h); ctx.globalCompositeOperation = 'lighter'; if (li > 0.01) { ctx.globalAlpha = Math.min(1, li * 1.05) * Math.min(1, m / 4); ctx.drawImage(im, 360, 0, 360, 320, x - w / 2, y - h / 2, w, h); } ctx.restore();
  uGlow(ctx, x + r * 0.2, y, r * 2.5, '255,140,50', 0.42 * li); if (li > 0.5) uGlow(ctx, x + r * 0.2, y, r * 1.0, '255,236,200', (li - 0.5) * 1.3);
}
// 钻进去那几格：岩壁炸开，碎石和雪往外喷（朝着镜头这边），跟枪走的方向相反
function gpkEnter(ctx, x, y, s, t) {
  const m = t - GT.mt; if (m < 0 || m > 60) return; const q = s / 2.2; uGlow(ctx, x, y, 420 * q, '170,208,255', Math.max(0, 0.6 - m / 12));
  for (let i = 0; i < 2; i++) glDisc(ctx, x, y, (70 + uOut((m - i * 4) / 26) * (520 - 130 * i)) * q, 0.86, 0.2, m >= i * 4 ? Math.max(0, 0.9 - (m - i * 4) / 24) : 0);
  for (let i = 0; i < 26; i++) { const b = i < 14 ? 0 : 5 + (i & 3), e = m - b; if (e < 0) continue; const h = j => uHash(i * 7.7 + j), a = Math.PI * 1.02 + (h(1) - 0.5) * 3.4, d = (60 + 430 * h(2)) * uOut(e / 24), r = (34 + 74 * h(3)) * (0.5 + 0.9 * uOut(e / 30)); glPuff(ctx, i, x + Math.cos(a) * d * q * 1.5, y + (Math.sin(a) * d - 0.02 * e * e * -1) * q * 1.3, r * q * 1.5, 0.62 * Math.min(1, e / 4) * (1 - uSpan(e, 8, 26)), h(4) * 6 + e * 0.02 * (h(5) - 0.5)); }
  uRocks(ctx, x - 20 * q, y + 30 * q, 70, 9, m, { sp: 1.7 * q, sz: 1.35 * q, lit: [196, 220, 255], dark: [18, 27, 56] }); uSparks(ctx, x, y, 70, 5, m, { blue: 1, sp: 2.2 * q, sz: 1.5 * q, dir: Math.PI, spread: 1.4, life: 30 });
}
const gpkExit = t => { const e = t - GT.out, H0 = glPath().H, d = 1150 + e * 190, a = 0.2; return [H0[0] + Math.cos(a) * d, H0[1] - Math.sin(a) * d, a, d]; };   // 从山背后冲出来，方向不变，一直往前飞远
function gpkBehind(ctx, F, C, x, y, s, t, k) {   // 山背后：雷喷出去，枪顶着人从另一边钻出来，飞成天边一颗星
  const e = t - GT.out; if (e < 0) return; const fl = Math.max(0, 1 - e / 34);
  uGlow(ctx, x + 60 * s, y - 100 * s, 1000 * s, '70,130,255', 0.25 + 0.4 * fl); uGlow(ctx, x + 90 * s, y - 90 * s, 300 * s, '190,218,255', 0.75 * fl); for (let i = 0; i < 3; i++) { const q = e - i * 4; if (q >= 0) glDisc(ctx, x + 120 * s, y - 60 * s, (170 + uOut(q / 44) * (1150 - 230 * i)) * s, 0.62, -0.35, Math.max(0, 0.95 - q / 46)); }
  uRays(ctx, x + 30 * s, y - 40 * s, 90 * s, 1100 * s, k * 3 + e, '130,185,255', 0.55 * (1 - uSpan(e, 24, 70)), 20);
  const nb = lite() ? 6 : 11; for (let i = 0; i < nb; i++) { const s0 = i * 11 + (e >> 1) * 1.9, a = -Math.PI * (0.02 + 0.8 * (i + 0.5) / nb) + (uHash(s0) - 0.5) * 0.25, l = (420 + 760 * uHash(i * 3.3)) * Math.min(1, 0.4 + e / 6) * s, al = clamp(1.3 - e / (24 + 26 * uHash(i)), 0, 1); if (al > 0 && uHash(s0 + 5) < 0.85) glTrunk(ctx, x + Math.cos(a) * 50 * s, y + Math.sin(a) * 50 * s, x + Math.cos(a) * l * 1.15, y + Math.sin(a) * l * 1.15, s0, (7 + 12 * uHash(i)) * (0.4 + 0.6 * al) * s, al, { end: 0.12, br: i % 3 ? 1 : 2, ...(i % 5 === 2 ? GL_AU : {}) }); }
  const X = gpkExit(t), q = glPj(C, X[0], X[1], 0), a = 1 - uSpan(e, 44, 56); if (a <= 0) return;
  glLance(ctx, C, X[0], X[1], X[2], Math.min(GL_LEN, X[3] - 500), GL_U * 1.35, k, { fl: 0.7, a }); uGlow(ctx, q[0], q[1], 420 * q[2] + 40, '200,226,255', 0.9 * a);
  const g = 70, p = glPj(C, X[0] + Math.cos(X[2]) * g, X[1] - Math.sin(X[2]) * g, 0); if (e < 40) glMan(ctx, F.opp, { ...glFold(t), hd: -0.35, lean: 0.7 }, p[0], p[1], 1.35 * p[2], -0.55, -1, 0.9);
  if (e > 24) { const u = uSpan(e, 24, 34) * (1 - uSpan(e, 44, 58)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#eef6ff'; ctx.globalAlpha = u; for (const [l, w, r] of [[92, 3, 0], [92, 3, Math.PI / 2], [38, 2, Math.PI / 4], [38, 2, -Math.PI / 4]]) { ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(-l * u, 0); ctx.lineTo(0, -w); ctx.lineTo(l * u, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore(); }
}
function gpkFall(ctx, x, y, s, t) {   // 上半座山塌下来
  const e = t - GT.out, im = IMG.fx_gl_pk0; if (e < 0 || !im) return; const S = gpkSim(), at = (u, v) => [x + (u - GPK_X) * s, y + (v - GPK_Y) * s], n = Math.min(117, Math.floor(e));
  if (e < GPK_HIT + 3) {   // 还没倒下去的那座：底下露出来的断面，缝里漏出来的一点光
    const [th] = gpkCap(e), E = GPK_BRK.slice(4).map(q => gpkAt(q, e)), dn = 26 * Math.min(1, th * 2.4), a = 1 - uSpan(e, GPK_HIT - 2, GPK_HIT + 3); ctx.save(); ctx.globalAlpha = a;
    if (th > 0.05) { const g0 = at(E[0][0], E[0][1]), g = ctx.createLinearGradient(g0[0], g0[1], g0[0] + 60 * s, g0[1] + 90 * s); g.addColorStop(0, 'rgba(150,196,255,0.95)'); g.addColorStop(1, 'rgba(60,110,230,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * uSpan(th, 0.05, 0.3) * 0.8; ctx.fillStyle = g; ctx.beginPath(); E.forEach((q, i) => { const p = at(q[0], q[1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); GPK_BRK.slice(4).reverse().forEach(q => { const p = at(q[0], q[1] + 6); ctx.lineTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#1c2850'; ctx.beginPath(); E.forEach((q, i) => { const p = at(q[0], q[1] - 6); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); E.slice().reverse().forEach((q, i) => { const p = at(q[0] - dn * 0.5 * Math.sin(th), q[1] + dn * (0.75 + 0.4 * uHash(i * 3.3)) * Math.cos(th)); ctx.lineTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); ctx.restore();
    for (let i = 0; i < 5; i++) if (uHash((e >> 1) * 1.7 + i * 5) > 0.45) { const b = GPK_BRK[2 + Math.floor(uHash(i * 3 + (e >> 2)) * 10)], p = at(b[0] + 10, b[1]); uGlow(ctx, p[0], p[1], (22 + 26 * uHash(i + (e >> 1))) * s, '170,208,255', 0.75, 0.5); }
  }
  for (const b of S.B) { const T = b.T[n]; if (!T || (b.dead <= n)) continue; const p = at(T[0], T[1]); gpkRock(ctx, im, b, T, p[0], p[1], s * (T[5] || 1), 1 - 0.15 * uSpan(T[1], 320, 560)); }
  if (e < GPK_HIT + 4) for (let i = 0; i < 7; i++) { const q0 = i * 2.3, q = (e + q0) % 11, n0 = Math.floor((e + q0) / 11), g = GPK_BRK[3 + Math.floor(uHash(n0 * 3.7 + i) * 10)], p = at(g[0], g[1]); uSparks(ctx, p[0], p[1], 9, 40 + i + n0 * 13, q, { blue: 1, sp: 0.75 * s, sz: 0.9 * s, dir: 0.5, spread: 0.9, life: 12 }); }   // 上半座磨着下半座：碎石、火花
  { const q = e - GPK_HIT; if (q >= 0 && q < 40) { const p = at(560, 268); uGlow(ctx, p[0], p[1], 330 * s, '190,216,255', Math.max(0, 0.75 - q / 9), 0.6); glDisc(ctx, p[0], p[1], (60 + uOut(q / 22) * 420) * s, 0.34, 0.1, Math.max(0, 0.75 - q / 20)); uRocks(ctx, p[0], p[1], 46, 77, q * 1.5, { sp: 0.36 * s, sz: 0.75 * s, lit: [206, 226, 255], dark: [40, 54, 100] }); } }   // 主峰砸上山脊
  // 断开时沿着断口喷出来的雪粉、小碎石：小的快，先飞出去
  for (let i = 0; i < 24; i++) { const h = j => uHash(i * 4.3 + j), b = h(1) * 26, q = e - b; if (q < 0 || q > 40) continue; const g = GPK_BRK[1 + Math.floor(h(2) * 12)], m = g[0] < 270 ? -1 : 1, p = at(g[0] + m * (30 + 90 * h(3)) * uOut(q / 30), g[1] - 6 + 0.05 * q * q - 10 * h(4)); glPuff(ctx, i, p[0], p[1], (13 + 40 * uOut(q / 30)) * s, 0.6 * Math.min(1, q / 3) * (1 - uSpan(q, 16, 40)), i + q * 0.02 * m); }
  const nr = lite() ? 50 : 120; ctx.save(); for (let i = 0; i < nr; i++) { const h = j => uHash(i * 6.1 + j + 300), b = 2 + 74 * h(1), q = e - b; if (q < 0) continue; const g = GPK_BRK[1 + Math.floor(h(2) * 12)], X = g[0] + (h(3) - 0.35) * 8 * q, Y = g[1] - 8 - (1 + 5 * h(4)) * q + 0.36 * q * q; if (Y > 600) continue; const p = at(X, Y), z = (1.2 + 7.5 * h(5) * h(6)) * s; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(q * (h(7) - 0.5) * 0.7); ctx.fillStyle = h(8) > 0.6 ? '#9db8ea' : h(8) > 0.3 ? '#46598f' : '#1a2446'; ctx.beginPath(); ctx.moveTo(-z, -z * 0.5); ctx.lineTo(z * 0.2, -z); ctx.lineTo(z, z * 0.3); ctx.lineTo(-z * 0.3, z * 0.8); ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore();
  // 每一块砸到的地方，慢一点才扬起来的尘
  for (const [e0, X, Y, r, v, id] of S.dust) { const q = e - e0 - 3; if (q < 0 || q > 70) continue; const m = Y > 560 ? 5 : 4; for (let i = 0; i < m; i++) { const h = j => uHash(id * 3.1 + i * 5.7 + j), b = q - i * 1.6; if (b < 0) continue; const u = uOut(b / 40) * (0.8 + 0.006 * b), p = at(X + ((h(1) - 0.5) * 3.4 * r + v * 8) * (0.3 + u), Y - r * (0.1 + (0.2 + 2.2 * h(2) * h(2)) * u)); glPuff(ctx, id + i, p[0], p[1], r * (0.55 + 1.5 * u) * (0.7 + 0.5 * h(3)) * s, 0.72 * Math.min(1, b / 9) * (1 - uSpan(b, 16, 54)), h(4) * 6 + b * 0.012 * (h(5) - 0.5)); } }
  // 雪崩：顺着左右两边的坡往下冲，越冲越快
  const N = lite() ? 22 : 46; for (let i = 0; i < N; i++) { const h = j => uHash(i * 3.9 + j + 70), a0 = e - 8 - 66 * h(1); if (a0 < 0) continue; const T = 34 + 18 * h(2), u = a0 / T; if (u > 1) continue; const L = i & 1, p = L ? at(lerp(96 - 20 * h(3), -40 - 80 * h(4), Math.pow(u, 1.5)), lerp(318, 520, Math.pow(u, 1.4))) : at(lerp(440, 560 + 110 * h(4), Math.pow(u, 1.4)), lerp(290, 540, Math.pow(u, 1.6))); glPuff(ctx, i, p[0], p[1], (13 + 58 * u * (0.5 + 0.8 * h(5))) * s, Math.min(1, u * 6) * (1 - uSpan(u, 0.7, 1)) * 0.7, i + u * 2); }
}
// ---------- 山塌的雪尘像浪一样冲过来：同一团尘，盖住镜头的时候换到场上，再被风吹开 ----------
const GPK_PT = {}; function gpkPuffT(c) { if (GPK_PT[c]) return GPK_PT[c]; const im = IMG.fx_gl_puff; if (!im) return null; const m = document.createElement('canvas'); m.width = 704; m.height = 176; const g = m.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = c; g.fillRect(0, 0, 704, 176); return (GPK_PT[c] = m); }
const gpkPuff = (ctx, im, i, x, y, r, a, rot) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, (i & 3) * 176, 0, 176, 176, -r, -r, r * 2, r * 2); ctx.restore(); };
const GPK_TINT = ['rgba(150,174,226,0.35)', 'rgba(92,116,180,0.55)', 'rgba(38,54,110,0.76)', 'rgba(236,168,140,0.62)', 'rgba(150,96,124,0.72)', 'rgba(58,36,74,0.84)', 'rgba(150,116,128,0.62)'];   // 尘的颜色：山上的冷色、场上的暖色、落地扬起来的
function gpkVeil(ctx, t, X0, Y0, s) {   // X0、Y0：山脚在屏幕哪里（回到场上以后就不用了，尘已经在镜头前面）
  const B = GPK_BACK, D = GT.drop; if (t < B - 52 || t > D + 26) return; const warm = uEase(uSpan(t, B - 6, B + 14)), full = uSpan(t, B - 8, B - 3) * (1 - uEase(uSpan(t, B, B + 5))), bl = Math.max(0, t - D);
  if (full > 0) { ctx.save(); ctx.globalAlpha = full; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, glHex('#7d94c8', '#7c6488', warm)); g.addColorStop(1, glHex('#4c62a0', '#4f3a62', warm)); ctx.fillStyle = g; ctx.fillRect(-VX - 40, -40, VW + 80, H + 80); ctx.restore(); }
  const cA = GPK_TINT.slice(0, 3).map(gpkPuffT), cB = GPK_TINT.slice(3, 6).map(gpkPuffT), low = lite(), N = low ? 58 : 112; if (!cA[0]) return;
  const hx = 262 + GPK_LAG, ix = W / 2 + 120, iy = 560;
  for (let i = 0; i < N; i++) {   // 先画远的、暗的，再画近的、亮的：前后分得开
    const L = i / N, h = j => uHash(i * 9.7 + j + 11), b = B - 52 + 32 * h(0) + 6 * L, q = t - b; if (q <= 0) continue; const gx = (i * 0.6180340 + 0.31) % 1, gy = (i * 0.7548777 + 0.5) % 1, T = B - 2 - b - 7 * h(1), u = Math.min(1.2, q / T), z = Math.pow(u, 2.1), wx = Math.max(0, t - B + 6), wind = (2.2 + 5.5 * L) * wx * (0.8 + 0.4 * h(3)) + 0.05 * wx * wx * (1 + L);
    let x = lerp(X0 + (gx - 0.5) * 760 * s, -VX - 60 + gx * (VW + 460), z) - wind, y = lerp(Y0 + (h(4) - 0.6) * 70 * s - 100 * s * h(5) * Math.sin(Math.min(1, u) * 1.9), gy * (H + 60) - 30, z) - wx * 0.5 * L; const r0 = (low ? 1.35 : 1) * (150 + 110 * h(6)) * (0.8 + 0.5 * L), r = (30 * s + 34 * u) * (1 - Math.min(1, z)) + r0 * Math.min(1.1, z) + wx * 1.2 + bl * 6;
    if (bl > 0) { const dx = x - ix, dy = y - iy, m = Math.hypot(dx, dy) || 1, p = 780 * uOut(bl / 16) * clamp(1.2 - m / 1300, 0.25, 1); x += dx / m * p; y += dy / m * p * 0.7; }   // 人砸下来，剩下的尘一下被推开
    const th = (h(7) < 0.7 ? 1 : 0.45) * uEase(uSpan(t, B - 3 + 13 * h(10), B + 6 + 13 * h(10))), al = Math.min(1, q / 5) * (1 - th) * (1 - uSpan(bl, 1 + 4 * h(8), 12 + 10 * h(8))); if (al <= 0.01 || x < -VX - r || x > W + VX + r) continue;
    const c = L < 0.3 ? 2 : (i % 5 === 0 ? 2 : i % 5 < 3 ? 1 : 0), ro = h(8) * 6 + (h(9) - 0.5) * 0.06 * q - wx * 0.012; gpkPuff(ctx, cA[c], i, x, y, r, al * Math.min(1, 2 - warm * 2), ro); gpkPuff(ctx, cB[c], i, x, y, r, al * Math.min(1, warm * 2), ro);
  }
  const nr = low ? 26 : 52; ctx.save(); for (let i = 0; i < nr; i++) {   // 夹在尘里飞过来的碎石：从山那边冲过来，擦过镜头往左去
    const h = j => uHash(i * 5.9 + j + 400), b = B - 26 + 40 * h(1), q = (t - b) / (15 + 9 * h(2)); if (q <= 0 || q > 1) continue; const z = Math.pow(q, 2.2), X = q2 => lerp(X0 + (h(3) - 0.5) * 420 * s, W / 2 - 200 + (h(4) - 0.62) * 2300, Math.pow(q2, 2.2)), Y = q2 => lerp(Y0 - 60 * s, H / 2 + (h(5) - 0.45) * 1100, Math.pow(q2, 2.2)), x = X(q), y = Y(q), a = Math.atan2(y - Y(q - 0.04), x - X(q - 0.04)), r = (2 + 34 * z * (0.25 + h(6) * h(6))), v = 1 + 1.6 * z; ctx.save(); ctx.globalAlpha = Math.min(1, q * 6) * (1 - uSpan(q, 0.85, 1)); ctx.translate(x, y); ctx.rotate(a); ctx.scale(v, 1); ctx.rotate(q * 9 * (h(7) - 0.5)); ctx.fillStyle = glHex(h(8) > 0.5 ? '#25315c' : '#4a5f9a', h(8) > 0.5 ? '#2c1d38' : '#6e4f70', warm); ctx.beginPath(); for (let j = 0; j < 6; j++) { const A = j / 6 * TAU, R = r * (0.6 + 0.5 * uHash(i * 3 + j)); j ? ctx.lineTo(Math.cos(A) * R, Math.sin(A) * R * 0.8) : ctx.moveTo(R, 0); } ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.lineCap = 'round'; const ns = low ? 40 : 90; for (let i = 0; i < ns; i++) {   // 雪粒
    const h = j => uHash(i * 3.7 + j + 900), a = uSpan(t, B - 22, B - 8) * (1 - uSpan(t, D, D + 14)); if (a <= 0) break; const v = 16 + 30 * h(2), x = W + VX + 120 - ((h(1) * 3000 + (t - B + 60) * v) % (VW + 260)), y = h(3) * H + 40 * Math.sin(t * 0.06 + i), l = v * 1.4; ctx.globalAlpha = a * (0.25 + 0.6 * h(4)); ctx.strokeStyle = '#f2f6ff'; ctx.lineWidth = 1 + 2.6 * h(5); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y - l * 0.1); ctx.stroke(); } ctx.restore();
}
// ---------- 从天上斜着砸进地里 ----------
const GPK_FA = 64 / 180 * Math.PI, GPK_LAG = 64;
const gpkRest = F => clamp(F.uc + F.uf * (F.opp.hp > 0 ? 262 : 449), ARENA_L, ARENA_R);   // 对战里他最后停在哪
const gpkLandX = (F, t) => { const X = lerp(gpkRest(F), F.opp.x, uEase(uSpan(t, GT.drop + 26, GT.end - 6))); return (X - F.uc) * F.uf + GPK_LAG * Math.exp(-Math.max(0, t - GT.drop) / 5); };   // 落地后贴着地往左滑一小段，停住
const gpkMet = (F, t) => { const u = Math.pow(uSpan(t, GT.drop - 15, GT.drop), 1.12), L = (1 - u) * 960; return [gpkLandX(F, GT.drop) + Math.cos(GPK_FA) * L, GROUND - 44 - Math.sin(GPK_FA) * L]; };
function gpkMeteor(ctx, F, C, t) {   // 从他飞走的那边砸回来：右上往左下，一下就到
  if (t < GT.drop - 15 || t >= GT.drop) return; const p = gpkMet(F, t), q = glPj(C, p[0], p[1], 0), s = q[2], dx = -Math.cos(GPK_FA), dy = Math.sin(GPK_FA);
  const im = IMG.fx_gl_met, an = Math.atan2(dy, dx), f = t >> 1; uGlow(ctx, q[0], q[1], 260 * s, '255,150,60', 0.5);
  if (im) for (const [l, w, al, fl] of lite() ? [[980, 300, 1, 1]] : [[1180, 400, 0.6, -1], [960, 270, 1, 1]]) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (0.85 + 0.15 * uHash(f + l)); ctx.translate(q[0], q[1]); ctx.rotate(an); ctx.scale(1, (uHash(f * 3 + l) > 0.5 ? 1 : -1) * fl); ctx.drawImage(im, -(l - 70) * s, -w / 2 * s, l * s, w * s); ctx.restore(); }   // 烧着的雷尾：一缕缕往后撕
  for (let i = 0; i < 3; i++) glTrunk(ctx, q[0], q[1], q[0] - dx * (420 + 240 * i) * s + dy * (i - 1) * 90 * s, q[1] - dy * (420 + 240 * i) * s - dx * (i - 1) * 90 * s, f * 2.1 + i * 9, 6 * s, 0.95, i === 1 ? GL_AU : {});
  for (let i = 0; i < (lite() ? 9 : 20); i++) { const h = j => uHash(i * 5.7 + j + 30), u = ((t * 0.13 + h(1)) % 1), d = (60 + 620 * u) * s, o = (h(2) - 0.5) * (70 + 190 * u) * s; glTile(ctx, q[0] - dx * d + dy * o, q[1] - dy * d - dx * o, (3 + 8 * h(3) * h(4)) * s * (1 - 0.5 * u), t * 0.4 * (h(5) - 0.5) + i, Math.cos(t * 0.5 + i), 1 - u, h(6) > 0.7); }   // 被带下来的碎石碎冰
  const G = glPj(C, gpkLandX(F, GT.drop), GROUND, 0); uGlow(ctx, G[0], G[1], 380 * s, '255,190,120', 0.8 * uSpan(t, GT.drop - 12, GT.drop), 0.25); glMan(ctx, F.opp, { ...glFold(t), hd: -0.3, lean: 0.8 }, q[0], q[1], s, -GPK_FA + 0.2 - uSpan(t, GT.drop - 15, GT.drop) * 0.35, -1, 0.9);
}
function gpkLying(ctx, F, C, t) {   // 倒着，不再弹起来
  const o = F.opp, q = Object.create(o); q.update = null; q.sk = {}; q.x = 0; q.y = 0; q.state = 'down'; q.heldRot = 0; const w = uOut((t - GT.drop) / 5); q.pose = P({ ly: 1, rot: -Math.PI / 2, lean: 0, aF: [lerp(1.2, 2.6, w), 0.2], aB: [lerp(3.6, 2.9, w), 0.1], lF: [lerp(0.9, 0.15, w), lerp(-0.8, -0.05, w)], lB: [lerp(0.5, -0.05, w), lerp(-0.6, -0.1, w)], hd: 0.2 }); computeSkel(q);
  const p = glPj(C, gpkLandX(F, t), GROUND, 0); ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(p[0], p[1] + 4 * p[2], 110 * p[2], 11 * p[2], 0, 0, TAU); ctx.fill(); ctx.translate(p[0], p[1]); ctx.scale(p[2], p[2]); uRim(ctx, q, '#cfe4ff', 0, -2, 0.7 * (1 - uSpan(t, GT.end - 26, GT.end - 6))); drawFighter(ctx, q); ctx.restore();
}

// ---------- 裂缝爬满、最静的那一下：山尖上的雪往下滑，冰屑浮在半空 ----------
function gpkHush(ctx, at, s, t) {
  const a = uSpan(t, 334, 344) * (1 - uSpan(t, GT.out + 2, GT.out + 14)); if (a <= 0) return; const e = t - 334, low = lite();
  for (let i = 0; i < (low ? 9 : 18); i++) {   // 雪：从雪檐上断开，贴着山面淌下来，越淌越散
    const h = j => uHash(i * 6.7 + j + 21), b = 10 * h(1), q = e - b; if (q < 0) continue; const x = 96 + 350 * h(2), y0 = gpkY(x) + 4 + 26 * h(3), L = Math.min(1, q / 16) * (26 + 60 * h(4)), dr = (h(5) - 0.5) * 16; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#eaf2ff'; for (let j = 0; j < 7; j++) { const o = (h(10 + j) - 0.5) * 15, l = L * (0.45 + 0.55 * h(20 + j)), u0 = 0.25 * h(30 + j) + ((t * 0.05 + h(40 + j)) % 1) * 0.35, p = at(x + o + dr * u0 * u0, y0 + l * u0), r = at(x + o * 1.25 + dr, y0 + l); ctx.globalAlpha = a * (0.22 + 0.5 * h(50 + j)) * Math.min(1, q / 4); ctx.lineWidth = (0.5 + 1.5 * h(60 + j)) * s; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo((p[0] + r[0]) / 2 + 2 * s, (p[1] + r[1]) / 2, r[0], r[1]); ctx.stroke(); } ctx.restore(); { const p = at(x + dr, y0 + L); glPuff(ctx, i, p[0], p[1], (9 + 10 * h(6)) * s, a * 0.45 * Math.min(1, q / 6), i); } }
  ctx.save(); for (let i = 0; i < (low ? 26 : 60); i++) {   // 冰屑：几乎停在半空，慢慢转，转到某个角度亮一下
    const h = j => uHash(i * 5.1 + j + 77), x = 40 + 520 * h(1), y = 60 + 420 * h(2) - 1.1 * e * h(3), p = at(x, y), z = (0.9 + 3.6 * h(4) * h(4)) * s, r = t * 0.05 * (h(5) - 0.5) + i, f = Math.pow(Math.abs(Math.sin(t * 0.09 * (0.5 + h(6)) + i)), 8); ctx.save(); ctx.globalAlpha = a * (0.5 + 0.5 * f); ctx.translate(p[0], p[1]); ctx.rotate(r); ctx.fillStyle = f > 0.5 ? (i % 4 ? '#ffffff' : '#ffe2a0') : '#8fb4f2'; ctx.beginPath(); ctx.moveTo(-z, 0); ctx.lineTo(-z * 0.1, -z * 0.55); ctx.lineTo(z * 1.2, -z * 0.1); ctx.lineTo(z * 0.1, z * 0.45); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(20,40,100,0.6)'; ctx.beginPath(); ctx.moveTo(-z, 0); ctx.lineTo(z * 1.2, -z * 0.1); ctx.lineTo(z * 0.1, z * 0.45); ctx.closePath(); ctx.fill(); ctx.restore(); if (f > 0.8 && h(7) > 0.6) uGlow(ctx, p[0], p[1], 13 * s, i % 4 ? '200,224,255' : '255,214,140', a * (f - 0.8) * 4); } ctx.restore();
}
// ---------- 打穿那一刻的定格：黑底，只有白和金。山是剪影，裂缝从洞口炸到画面边上，枪和人的剪影从山后面冲出来 ----------
function gpkFreeze(ctx, F, C, t) {
  const H0 = glPath().H, p = glPj(C, H0[0], H0[1], 0), s = p[2] * GL_MS0, x = p[0], y = p[1], e = t - GT.out, at = (u, v) => [x + (u - GPK_X) * s, y + (v - GPK_Y) * s], X = gpkExit(GT.out + 5 + e * 0.4), g = 1 + e * 0.02;
  ctx.fillStyle = '#030208'; ctx.fillRect(-VX - 300, -300, VW + 600, H + 600); const cx = x + 90 * s, cy = y - 130 * s;
  { const r = ctx.createRadialGradient(cx, cy, 20, cx, cy, 580 * s * g); r.addColorStop(0, '#ffffff'); r.addColorStop(0.24, '#fffaf0'); r.addColorStop(0.40, '#ffd06a'); r.addColorStop(0.56, '#a4570e'); r.addColorStop(0.76, '#2c1204'); r.addColorStop(1, '#030208'); ctx.fillStyle = r; ctx.fillRect(-VX - 300, -300, VW + 600, H + 600); }
  ctx.fillStyle = '#030208'; for (let i = 0; i < 34; i++) { const h = j => uHash(i * 3.3 + j), a = i / 34 * TAU + 0.1 * h(1), w = 0.018 + 0.05 * h(2), r0 = (170 + 300 * h(3)) * s, r1 = 2400; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1); ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1); ctx.closePath(); ctx.fill(); }   // 黑的放射线，从外往里扎
  for (let i = 0; i < 8; i++) { const h = j => uHash(i * 7.3 + j + 5), a = -Math.PI * (0.06 + 0.88 * (i + 0.5) / 8) + 0.16 * (h(1) - 0.5), r = (760 + 700 * h(2)) * s; glTrunk(ctx, x + 60 * s, y - 90 * s, x + 60 * s + Math.cos(a) * r, y - 90 * s + Math.sin(a) * r, i * 13 + 3, (11 + 9 * h(3)) * s, 1, { rgb: '150,70,8', core: '#fffdf2', amp: 0.3, end: 0.1 }); }   // 从山背后炸出去的雷
  const mg = 88, m = glPj(C, X[0] + Math.cos(X[2]) * mg, X[1] - Math.sin(X[2]) * mg, 0);
  GL_SIL = '#ffd98a'; ctx.save(); ctx.translate(-2, -3); glLance(ctx, C, X[0], X[1], X[2], 1400, GL_U * 1.5, 0, { glow: 0, plain: 1 }); ctx.restore(); GL_SIL = '#07040c'; glLance(ctx, C, X[0], X[1], X[2], 1400, GL_U * 1.5, 0, { glow: 0, plain: 1 });
  glMan(ctx, F.opp, { ...glFold(t), hd: -0.35, lean: 0.7 }, m[0], m[1], 2.3 * m[2], -0.55, -1, 0, ['#ffffff', '#07040c']);
  GL_SIL = '#030208'; gpkMount(ctx, x, y, s, GT.out - 1); GL_SIL = null; ctx.fillStyle = '#030208'; ctx.beginPath(); ctx.moveTo(-VX - 300, H + 300); for (let i = 0; i <= 40; i++) ctx.lineTo(-VX - 300 + (VW + 600) * i / 40, y + (6 + 18 * uHash(i * 1.9)) * s); ctx.lineTo(W + VX + 300, H + 300); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffdf9a'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); gpkSky(84, 456).forEach((v, i) => { const c = at(v[0], v[1]); i ? ctx.lineTo(c[0], c[1]) : ctx.moveTo(c[0], c[1]); }); ctx.stroke(); ctx.restore();   // 山脊上一线金光
gpkFzCrack(ctx, at, s);
  { const im = IMG.fx_gl_hole, k = 0.72 * s, hx = x + 14 * s; uGlow(ctx, hx, y, 250 * s, '255,150,40', 0.55); if (im) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(im, 360, 0, 360, 320, x - 180 * k, y - 160 * k, 360 * k, 320 * k); ctx.drawImage(im, 360, 0, 360, 320, x - 180 * k, y - 160 * k, 360 * k, 320 * k); ctx.restore(); } uGlow(ctx, hx, y, 120 * s, '255,214,130', 0.9); uGlow(ctx, hx, y, 60 * s, '255,255,240', 1);
    ctx.fillStyle = '#fff3cf'; for (let i = 0; i < 26; i++) { const h = j => uHash(i * 4.7 + j + 60), a = h(1) * TAU, d = (58 + 120 * h(2) * h(3)) * s, z = (1 + 5 * h(4) * h(5)) * s, px = hx + Math.cos(a) * d * 1.1, py = y + Math.sin(a) * d * 0.85; ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * z * 2.6, py + Math.sin(a) * z * 2.6); ctx.lineTo(px + Math.cos(a + 1.9) * z, py + Math.sin(a + 1.9) * z); ctx.lineTo(px + Math.cos(a - 2.2) * z, py + Math.sin(a - 2.2) * z); ctx.closePath(); ctx.fill(); } }   // 洞口：里面的光往外灌，石头边碎着飞出来
}
function gpkFzCrack(ctx, at, s) { ctx.save(); ctx.lineJoin = 'round'; for (const [c, k] of [['#ff9d28', 1.5], ['#fffaf0', 0.72]]) { ctx.strokeStyle = c; for (const [, , w, P0] of gpkVeins()) { ctx.lineWidth = Math.max(0.6, w * k * 0.9 * s); ctx.beginPath(); P0.forEach((q, i) => { const p = at(q[0], q[1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); } } ctx.restore(); }
// 打穿以后：断口以下的裂缝留在原地，断口以上的跟着上半座一起倒
function gpkCracks(ctx, at, s, p, w, al, t, up) {
  const e = t - GT.out; if (e < 0) { gpkCrack(ctx, at, s, p, w, al, t); return; } if (al <= 0.01) return;
  { const A = up ? (u, v) => { const q = gpkAt([u, v], e); return at(q[0], q[1]); } : at; ctx.save(); ctx.beginPath(); [[-900, 306], ...GPK_BRK, [1500, 270], ...(up ? [[1500, -900], [-900, -900]] : [[1500, 1400], [-900, 1400]])].forEach((q, i) => { const c = A(q[0], q[1]); i ? ctx.lineTo(c[0], c[1]) : ctx.moveTo(c[0], c[1]); }); ctx.closePath(); ctx.clip(); gpkCrack(ctx, A, s, p, w, al, t); ctx.restore(); }
}
