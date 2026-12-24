// ================= 安皇的雷灵（纯画面） =================
// 每个技能有一个看一次就记得的形象：雷电连掌＝天雷大掌，皮带锁链鞭＝雷龙，皮带看破＝雷神鼓，雷蝎尾＝蝎尾，皮带飞膝＝金虎，雷霆落＝天裂雷柱；
// 变身后靠重量：蛮牛冲撞＝金牛，熊抱背摔＝巨熊，震地踏＝拔地而起的山，擎天上勾＝破土巨拳，金刚硬气功＝金钟，泰山压顶＝真的一座山。平A 每打一下身边多一颗雷珠，第六下全部放出去。
// 形体先立体雕出来（assets/fx/make/spirit.py），再顺着明暗描成一把丝（strand.py → 03j_a_strands.js）；这里按亮度套色：volt 紫黑 → 靛 → 白热，gold 黑褐 → 金 → 白热。
const SP_RAMP = {
  volt: [[0, 9, 5, 32], [0.16, 44, 20, 118], [0.38, 86, 78, 240], [0.62, 140, 198, 255], [0.84, 236, 248, 255], [1, 255, 255, 255]],
  red: [[0, 18, 0, 8], [0.16, 92, 4, 14], [0.36, 206, 18, 22], [0.58, 255, 84, 40], [0.80, 255, 206, 120], [1, 255, 252, 236]],
  rock: [[0, 14, 8, 18], [0.18, 52, 38, 50], [0.42, 126, 100, 98], [0.60, 236, 176, 104], [0.80, 255, 206, 120], [1, 255, 232, 176]],
  gold: [[0, 20, 7, 14], [0.16, 74, 26, 16], [0.38, 196, 94, 24], [0.62, 255, 190, 84], [0.84, 255, 244, 206], [1, 255, 255, 250]]
};
const SPR = { bear: [0, 0, 400, 420], bear2: [402, 0, 400, 420], mount: [804, 0, 420, 360], palm: [1226, 0, 300, 360], bull: [0, 422, 520, 340], dragon: [522, 422, 400, 320], dragon2: [924, 422, 400, 320], drum: [1326, 422, 200, 200], fist: [0, 764, 300, 360], bell: [302, 764, 320, 400], scorp: [0, 1172, 460, 460], tiger: [468, 1172, 560, 340] };
const SP_C = {}, SP_B = {};
// 身体里那团光：低清的体积图，4 帧来回翻涌（被乱流扯歪、啃出洞），越靠后越淡，边是糊的；清楚的只有外面织的丝
function spBody4(name, pal, step) {   // step：开场准备时一次只做一帧，不会顿
  const id = name + pal, F = SP_B[id] || []; if (F.length === 4) return F; const src = IMG.fx_spirit; if (!src) return null; const [sx, sy, sw, sh] = SPR[name].map(v => v / 4), w = Math.round(sw), h = Math.round(sh), M = SPM[name], q = document.createElement('canvas'); q.width = w; q.height = h; const x = q.getContext('2d', { willReadFrequently: true }); x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  const S = x.getImageData(0, 0, w, h).data, R = SP_RAMP[pal], T = []; for (let i = 0; i < 256; i++) { const l = i / 255; let k = 1; while (k < R.length - 1 && R[k][0] < l) k++; const a = R[k - 1], b = R[k], t = clamp((l - a[0]) / (b[0] - a[0]), 0, 1); T.push([1, 2, 3].map(j => lerp(a[j], b[j], t))); }
  for (let f = F.length; f < (step ? F.length + 1 : 4); f++) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'), D = y.createImageData(w, h), d = D.data, p = f * Math.PI / 2;
    for (let v = 0, i = 0; v < h; v++) for (let u = 0; u < w; u++, i += 4) {
      const n1 = Math.sin(u * 0.21 + p) * Math.sin(v * 0.25 - p + u * 0.07) + 0.6 * Math.sin(u * 0.43 - v * 0.31 + p), n2 = Math.sin(u * 0.17 - v * 0.23 - p) + 0.6 * Math.sin(v * 0.47 + u * 0.13 + p), U = clamp(Math.round(u + n1 * 1.7), 0, w - 1), V = clamp(Math.round(v + n2 * 1.7), 0, h - 1), k = (V * w + U) * 4, al = S[k + 3] / 255; if (al < 0.03) continue;
      const e = M.lead[0] || M.lead[1] ? clamp(0.5 + ((u / w - 0.5) * 2 * M.lead[0] + (v / h - 0.5) * 2 * M.lead[1]) * 0.62, 0, 1) : 0.8, hole = clamp(0.75 + 0.42 * (n1 - n2 * 0.6) + e * 0.5, 0.05, 1), L = T[Math.min(255, S[k] * 0.86 | 0)]; d[i] = L[0]; d[i + 1] = L[1]; d[i + 2] = L[2]; d[i + 3] = 255 * al * al * hole * (0.22 + 0.78 * e) * Math.min(1, 0.45 + S[k] / 150);
    }
    y.putImageData(D, 0, 0); F.push(c); if (step) break;
  }
  return (SP_B[id] = F);
}
function spWarm() { const L = [['palm', 'volt'], ['dragon', 'volt'], ['dragon2', 'volt'], ['drum', 'gold'], ['drum', 'volt'], ['bull', 'gold'], ['bear', 'gold'], ['bear2', 'gold'], ['fist', 'gold'], ['bell', 'gold'], ['scorp', 'volt'], ['tiger', 'gold']]; const go = () => { if (!IMG.fx_spirit) { setTimeout(go, 400); return; } const q = L[0]; if (q) { if (!SP_C[q[0]]) spGet(q[0]); else if (spBody4(q[0], q[1], true).length === 4) L.shift(); setTimeout(go, 24); } else spGet('mount'); }; setTimeout(go, 1500); }
// 每个造型是一把“丝”（SPS，顺着形体描出来的线）。没有一张整图：每帧用电、金火现场把丝织出来，
// 从 org 那头一根根窜出来，一直有断的、跳的，后半身被风拖散，最后一根根飞掉。
// org 从哪儿长出来；lead 哪一头最清楚（越靠那头越实）；warp 骨头怎么动（归一化坐标，y 往下）
const SPM = {
  bull: { org: [-0.75, 0.1], lead: [1, 0], warp: (x, y, T, o) => { const l = y > 0.06 ? (y - 0.06) * 0.55 * Math.sin(T * 0.8 + (x > 0 ? 0 : 2.5)) : 0; o[0] = l; o[1] = 0.022 * Math.sin(T * 0.8 + x * 3) + (x > 0.35 ? 0.05 * Math.sin(T * 0.4) * (x - 0.35) : 0); } },
  bear: { org: [0, 0.6], lead: [0.6, -0.8], warp: (x, y, T, o) => { o[0] = 0.012 * Math.sin(T * 0.22 + y * 5); o[1] = x > 0.12 && y < 0.1 ? 0.03 * Math.sin(T * 0.3) * (x - 0.12) * 4 : 0; } },
  mount: { org: [0, 0.6], lead: [0, -1], warp: (x, y, T, o) => { o[0] = o[1] = 0; } },
  palm: { org: [0, 0.65], lead: [0, -1], warp: (x, y, T, o) => { const f = Math.max(0, -0.1 - y); o[0] = 0.16 * f * Math.sin(T * 0.2 + x * 7); o[1] = 0.10 * f * Math.sin(T * 0.26 + x * 11); } },
  fist: { org: [0, 0.6], lead: [0, -1], warp: (x, y, T, o) => { const f = Math.max(0, y - 0.05); o[0] = 0.14 * f * Math.sin(T * 0.5 + y * 9); o[1] = 0; } },
  dragon: { org: [-0.7, 0], lead: [1, 0], warp: (x, y, T, o) => { const f = Math.max(0, -0.05 - x); o[1] = 0.22 * f * Math.sin(T * 0.45 - x * 8); o[0] = 0.05 * f * Math.sin(T * 0.6 + y * 9); } },
  bell: { org: [0, -0.6], lead: [0, 1], warp: (x, y, T, o) => { o[0] = 0.03 * (y + 0.5) * Math.sin(T * 0.35); o[1] = 0.01 * Math.sin(T * 0.9 + x * 9); } },
  scorp: { org: [-0.35, 0.48], lead: [0.5, -0.4], warp: (x, y, T, o) => { o[0] = 0.010 * Math.sin(T * 0.3 + y * 6); o[1] = 0.008 * Math.sin(T * 0.36 + x * 6); } },
  tiger: { org: [-0.75, 0.1], lead: [1, 0], warp: (x, y, T, o) => { const l = y > 0.06 ? (y - 0.06) * 0.4 * Math.sin(T * 0.8 + (x > 0 ? 0 : 2.5)) : 0; o[0] = l; o[1] = 0.012 * Math.sin(T * 0.8 + x * 3); } },
  drum: { org: [0, 0], lead: [0, 0], warp: (x, y, T, o) => { const r = Math.hypot(x, y), k = 0.035 * Math.sin(T * 0.9 - r * 16); o[0] = x * k; o[1] = y * k; } },
};
SPM.bear2 = SPM.bear; SPM.dragon2 = SPM.dragon;
function spGet(name) {
  if (SP_C[name]) return SP_C[name]; const [w, h, a, b] = SPS[name], B = atob(a), K = atob(b), M = SPM[name], r = w / h, L = [], N = [];
  for (let i = 0; i < B.length;) { const n = B.charCodeAt(i++), l = B.charCodeAt(i++) / 255, P = new Float32Array(n * 2); let sx = 0, sy = 0; for (let j = 0; j < n; j++) { P[j * 2] = (B.charCodeAt(i++) / 255 - 0.5) * r; P[j * 2 + 1] = B.charCodeAt(i++) / 255 - 0.5; sx += P[j * 2] / n; sy += P[j * 2 + 1] / n; } L.push({ P, n, l, d: Math.hypot(sx - M.org[0] * r, sy - M.org[1]), e: sx / r * 2 * M.lead[0] + sy * 2 * M.lead[1], x: sx, y: sy, s: uHash(L.length * 3.7 + 1) }); }
  for (let i = 0; i < K.length; i += 3) N.push([(K.charCodeAt(i) / 255 - 0.5) * r, K.charCodeAt(i + 1) / 255 - 0.5, K.charCodeAt(i + 2) / 255]);
  let dm = 0; for (const q of L) dm = Math.max(dm, q.d); for (const q of L) { q.d /= dm; q.e = M.lead[0] || M.lead[1] ? clamp(0.5 + q.e * 0.6, 0, 1) : 0.8; }
  return (SP_C[name] = { L, N, r, M, dm });
}
// 按亮度取颜色
const SP_COL = {}; function spCol(pal, l) { const k = pal + (l * 10 | 0); if (SP_COL[k]) return SP_COL[k]; const R = SP_RAMP[pal]; let i = 1; while (i < R.length - 1 && R[i][0] < l) i++; const p = R[i - 1], q = R[i], t = clamp((l - p[0]) / (q[0] - p[0]), 0, 1); return (SP_COL[k] = `rgb(${[1, 2, 3].map(j => Math.round(lerp(p[j], q[j], t))).join(',')})`); }
// 织一个雷灵：(x, y) 中心，h 高；grow 0→1 长出来，worn 0→1 散掉；vx, vy 正在往哪儿动（拖尾）；part 0 身后那层 / 1 身前那层（少数几根绕到人前面）
const SP_O = [0, 0];
function spDraw(c, name, pal, x, y, h, o = {}) {
  const S = spGet(name), a = o.a === undefined ? 1 : o.a, wn = clamp(o.worn || 0, 0, 1), f = o.face || 1, gr = o.grow === undefined ? 1 : o.grow, T = FX.T, tk = T >> 1, sd = o.seed || 0, LT = lite(), part = o.part || 0, hot = o.hot || 1; if (a <= 0.01 || gr <= 0) return;
  const rock = pal === 'rock', cr = Math.cos(o.rot || 0), sr = Math.sin(o.rot || 0), sy = o.sy || 1, vx = (o.vx || 0) * f / h, vy = (o.vy || 0) / h, G = [new Path2D(), new Path2D(), new Path2D()], tips = [];
  c.save(); if (o.clip) { c.beginPath(); c.rect(x - 900, -900, 1800, 900 + o.clip); c.clip(); }
  if (!part && o.halo !== 0) { c.globalAlpha = 0.5 * a * gr * (1 - wn); drawGlow(c, smokeSprite('14,5,22'), x, y, h * 0.66); fxGlow(c, x, y, h * 0.58, pal === 'volt' ? '92,70,255' : pal === 'red' ? '255,40,24' : '255,130,40', 0.42 * a * gr * (1 - wn)); }
  c.translate(x, y); c.scale(f, 1);
  if (!rock && !part && o.body !== false) { const B = spBody4(name, pal), al = 0.95 * a * clamp(gr * 1.3 - 0.3, 0, 1) * Math.max(0, 1 - wn * 1.8); if (B && al > 0.01) { const u = T / 3.2, i = Math.floor(u) % 4, fr = u - Math.floor(u), w = h * S.r; c.save(); c.rotate(o.rot || 0); c.scale(1, sy); S.M.warp(0, 0.3, T, SP_O); c.transform(1, 0, SP_O[0] * 0.8, 1, 0, 0); c.globalAlpha = al; c.drawImage(B[i], -w / 2, -h / 2, w, h); if (h > 260 && fr > 0.25) { c.globalAlpha = al * fr; c.drawImage(B[(i + 1) % 4], -w / 2, -h / 2, w, h); } if (hot > 1.2) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * Math.min(0.6, (hot - 1) * 0.6); c.drawImage(B[i], -w / 2, -h / 2, w, h); } c.restore(); } }
  if (rock && !part) spRubble(c, S, h, gr, wn, a, sd, cr, sr);
  for (let i = 0; i < S.L.length; i++) {
    const q = S.L[i]; if (((LT || o.thin) && i % 2) || (part ? q.s > 0.2 || q.e < 0.35 : false)) continue;
    const r1 = uHash(i * 1.7 + sd), r2 = uHash(i * 2.9 + tk * 5.1 + sd), rear = 1 - q.e, u = clamp((gr * 1.35 - q.d) / 0.3, 0, 1); if (u <= 0 || r2 < 0.03 + rear * 0.22 + (part ? 0.35 : 0) || rock && r1 < 0.68) continue;
    let br = 0, ox = 0, oy = 0; if (wn > 0) { br = clamp((wn * 1.5 - r1 * 0.7) / 0.5, 0, 1); if (br >= 1) continue; const an = Math.atan2(q.y, q.x) + (r1 - 0.5) * 2, v = br * br * (0.25 + r1 * 0.45); ox = Math.cos(an) * v; oy = Math.sin(an) * v + (rock ? br * br * 0.5 : -br * 0.10); }
    const tr = rear * rear * (0.5 + r2 * 2.2), hop = r2 > 0.86 - rear * 0.12, jx = (hop ? 0.030 : 0.0035 + 0.006 * rear) + br * 0.03, g = G[q.l * hot + (hop ? 0.35 : 0) + r2 * 0.12 > 0.76 ? 2 : q.l + r2 * 0.2 > 0.40 ? 1 : 0], m = Math.max(2, Math.ceil(q.n * u * (1 - br * 0.6))), dx = 0.007 * Math.sin(T * 0.31 + i * 1.9), dy = 0.007 * Math.cos(T * 0.27 + i * 2.3); let lx = 0, ly = 0;
    for (let j = 0; j < m; j += hop || j >= m - 2 ? 1 : 2) {   // 平滑的丝隔一个点取一个就够了
      const px = q.P[j * 2], py = q.P[j * 2 + 1]; S.M.warp(px, py, T, SP_O); const z = uHash(i * 7 + j * 3.3 + tk * 2.7) - 0.5, z2 = uHash(i * 5 + j * 4.1 + tk * 3.9) - 0.5, X = px + SP_O[0] + dx + ox + z * jx - vx * tr, Y = (py + SP_O[1] + dy + oy + z2 * jx - vy * tr) * sy, A = (X * cr - Y * sr) * h, C = (X * sr + Y * cr) * h;
      if (!j) g.moveTo(A, C); else if (hop) g.lineTo(A, C); else if (j < m - 1) g.quadraticCurveTo(lx, ly, (lx + A) / 2, (ly + C) / 2); else g.quadraticCurveTo(lx, ly, A, C); lx = A; ly = C; if (j === m - 1 && (u < 1 || hop && r1 > 0.5)) tips.push(A, C);
    }
  }
  const lw = h / 300 * (LT ? 1.2 : 1), al = a * (part ? 0.8 : 1) * (1 - wn * 0.35); c.lineJoin = 'round'; c.lineCap = 'round';
  if (!LT && !part && h > 260) { c.globalAlpha = 0.42 * al; c.strokeStyle = pal === 'volt' ? '#150a3a' : pal === 'red' ? '#2a0208' : '#2a1008'; c.lineWidth = 5 * lw; c.stroke(G[1]); }   // 亮丝底下压一道暗边，亮的背景上也看得清
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 6.5 * lw; c.globalAlpha = 0.34 * al; c.strokeStyle = spCol(pal, 0.45); if (h > 160) c.stroke(G[2]);
  c.globalAlpha = 0.85 * al; c.lineWidth = 1.7 * lw; c.strokeStyle = spCol(pal, 0.42); c.stroke(G[0]); c.strokeStyle = spCol(pal, 0.62); c.lineWidth = 2.1 * lw; c.stroke(G[1]); c.globalAlpha = Math.min(1, al * (0.8 + 0.3 * hot)); c.strokeStyle = spCol(pal, 0.92); c.lineWidth = 2.7 * lw; c.stroke(G[2]);
  c.fillStyle = spCol(pal, 0.95); c.globalAlpha = al; for (let i = 0; i < tips.length; i += 2) c.fillRect(tips[i] - 1.6 * lw, tips[i + 1] - 1.6 * lw, 3.2 * lw, 3.2 * lw);
  if (!LT && o.zap !== 0) for (let i = 0; i < 3; i++) { const s = tk * 3.7 + i * 11 + sd, q = S.L[uHash(s) * S.L.length | 0], r = h * (0.10 + 0.18 * uHash(s + 1)), an = Math.atan2(q.y, q.x) + (uHash(s + 2) - 0.5) * 1.8, X = q.x * h, Y = q.y * h * sy; fxBolt(c, X, Y, X + Math.cos(an) * r, Y + Math.sin(an) * r, s, { w: 1.8, a: a * gr * (1 - wn * 0.6), gold: pal !== 'volt', br: 1 }); }
  c.restore();
}
// 石头做的（山、石拳）：里面是一股往上顶的沙石流，外面裹着一块块滚动的石头，缝里漏金光；石头一直在翻、在掉渣，散的时候整座塌成沙
function spRubble(c, S, h, gr, wn, a, sd, cr, sr) {
  const T = FX.T, big = S.N.length > 90, R = big ? 0.058 : 0.056, LT = lite(), seam = new Path2D();
  if (!LT) for (let i = 0; i < (h > 330 ? 4 : 2); i++) {   // 沙石流：几股翻卷的沙，跟着形体往上爬
    const q = S.N[(i * 37 + 11) % S.N.length], u = clamp(gr * 1.4 - (0.5 - q[1]) * 0.5, 0, 1); if (u <= 0) continue; const k = h * (0.42 + 0.16 * uHash(i + sd)), X = (q[0] * cr - q[1] * sr) * h, Y = (q[0] * sr + q[1] * cr) * h + h * 0.3 * (1 - u) + wn * h * 0.22;
    fbDraw(c, 'boom', 9 + ((T * 0.18 + i * 2.7) % 7), X, Y, k * 1.25, k * 1.25, { tint: 'dust', rot: i * 1.7 + T * 0.012 * (i % 2 ? 1 : -1), a: 0.62 * a * u * (1 - wn * 0.8) });
  }
  for (let i = 0; i < S.N.length; i++) {
    if ((LT || h < 330) && i % 3 === 2) continue; const q = S.N[i], r = uHash(i * 3.1 + sd), r2 = uHash(i * 7.7 + sd), d = 0.5 - q[1], u = clamp((gr * 1.5 - d * 0.7 - r * 0.25) / 0.35, 0, 1); if (u <= 0) continue; const b = clamp((wn * 1.7 - r * 0.6 - (0.5 + q[1]) * 0.1) / 0.8, 0, 1); if (b >= 1) continue;
    const fl = r2 > 0.80 ? ((T * 0.03 + r * 5) % 1) : 0, e = 1 - uOut(u), ph = T * (0.05 + 0.05 * r) + i, x = q[0] + (r - 0.5) * 0.5 * e + (r - 0.5) * b * 0.6 + 0.007 * Math.sin(ph) + (r - 0.5) * fl * 0.22, y = q[1] + 0.45 * e + b * b * 0.9 - b * 0.16 * r + 0.008 * Math.cos(ph * 1.3) + fl * fl * 0.30 - fl * 0.12;
    const k = R * (0.55 + 1.15 * r2 * r2) * (0.5 + 0.5 * u) * (1 - b * 0.4) * (1 - fl * 0.5) * h, rt = r * 6 + e * 3 + b * (r - 0.5) * 9 + (r - 0.5) * T * 0.05 + fl * 4, X = (x * cr - y * sr) * h, Y = (x * sr + y * cr) * h, V = [], n = 7;
    for (let j = 0; j < n; j++) { const an = rt + j / n * TAU + 0.45 * uHash(i * 9 + j), l = k * (0.70 + 0.55 * uHash(i * 4 + j * 7)); V.push([X + Math.cos(an) * l, Y + Math.sin(an) * l * 0.86]); }
    // 从下面的裂口往上打的光：石头底下烫，顶上只有一点天光
    const l = clamp(q[2] * 1.2 + 0.05, 0, 1), mx = X + (r - 0.5) * k * 0.6, my = Y + (r2 - 0.5) * k * 0.5; c.globalAlpha = a * (1 - b * b) * (1 - fl * 0.7);
    const sh = (up, dn, side) => { const v = 0.10 + 0.55 * up * (0.35 + 0.65 * l) + 0.10 * side, w = dn * (0.35 + 0.65 * uHash(i * 2.3)); return `rgb(${Math.min(255, Math.round(24 + 120 * v + 150 * w * w))},${Math.round(17 + 92 * v + 72 * w * w)},${Math.round(28 + 84 * v + 12 * w)})`; };
    c.fillStyle = sh(0.1, 0.35, 0.3); c.beginPath(); for (let j = 0; j < n; j++) j ? c.lineTo(V[j][0], V[j][1]) : c.moveTo(V[0][0], V[0][1]); c.fill();   // 先铺一块底，再点亮朝上的和朝下的面
    for (let j = 0; j < n; j++) { const p = V[j], z = V[(j + 1) % n], ny = ((p[1] + z[1]) / 2 - Y) / k; if (Math.abs(ny) < 0.42) continue; c.fillStyle = sh(clamp(-ny, 0, 1), clamp(ny * 0.9 + 0.12, 0, 1), clamp((X - (p[0] + z[0]) / 2) / k, 0, 1)); c.beginPath(); c.moveTo(mx, my); c.lineTo(p[0], p[1]); c.lineTo(z[0], z[1]); c.fill(); }
    if (!fl && b < 0.4 && (r > 0.45)) { const j = i % n, p = V[j], z = V[(j + 1) % n], w = V[(j + 2) % n]; seam.moveTo(p[0], p[1]); seam.lineTo(z[0], z[1]); if (r > 0.75) seam.lineTo(w[0], w[1]); }
  }
  const fk = 0.75 + 0.25 * Math.sin(T * 0.6 + sd); c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.globalAlpha = 0.35 * a * fk * (1 - wn); c.strokeStyle = '#ff7a1e'; c.lineWidth = h / 48; if (!LT) c.stroke(seam); c.globalAlpha = 0.85 * a * fk * (1 - wn); c.strokeStyle = '#ffc870'; c.lineWidth = h / 210; c.stroke(seam); c.restore(); c.globalAlpha = 1;
}
// 会自己来去的雷灵：pos(t) 给 [x, y, 高, 旋转, 多亮, 竖着压扁]；in 几帧织出来，out 几帧散掉
function fxSpirit(name, pal, pos, life, o = {}) {
  const tin = o.in === undefined ? 3 : o.in, tout = o.out || 12, mk = part => ({ z: part ? 1 : o.z === undefined ? 0 : o.z, life, delay: o.delay, face: o.face || 1, draw(c, t, q) {
    const g = tin ? Math.min(1, (t + 0.6) / (tin * 1.5)) : 1, k = clamp((t - (q.m.life - tout)) / tout, 0, 1), nm = typeof name === 'function' ? name(t) : name, P = pos(Math.max(0, t)), E = pos(Math.max(0, t - 1.5)); if (!P) return;
    spDraw(c, nm, pal, P[0], P[1], P[2], { face: q.m.face, rot: P[3], a: o.a || 1, grow: g, worn: k, seed: q.m.seed, clip: o.clip, sy: P[5], hot: (o.hot || 1) + 0.8 * (1 - g) + (P[4] || 0), halo: o.halo, zap: o.zap, part, thin: o.thin, body: o.body, vx: (P[0] - E[0]) * 1.5, vy: (P[1] - E[1]) * 1.5 });
    if (!part && !lite()) for (const F of [game.p1, game.p2]) if (F && !F.hidden && Math.abs(F.x - P[0]) < P[2] * 0.7) fxGlow(c, F.x, GROUND + 6, 120, pal === 'volt' ? '110,96,255' : pal === 'red' ? '255,60,40' : '255,190,100', 0.35 * g * (1 - k), 0.16);   // 照亮脚下
  } });
  const m = mk(0); m.step = o.step; const r = fxAdd(m); r.m = r; if (o.z !== 1 && o.front !== false) { const f = mk(1); f.step = q => { q.life = r.life; if (r.dead) q.dead = true; }; fxAdd(f).m = r; } return r;
}
// 天裂：整片天压下来两层翻滚的雷云，正上方裂开一道口子透出白光
const spStorm = (x, life) => fxAdd({ z: 0, life, draw(c, t, q) {
  const X = typeof x === 'function' ? x() : x, k = Math.min(1, t / 7) * Math.min(1, (life - t) / 14); c.globalAlpha = 0.62 * k; const g = c.createLinearGradient(0, -20, 0, 330); g.addColorStop(0, '#07041a'); g.addColorStop(1, 'rgba(12,6,40,0)'); c.fillStyle = g; c.fillRect(-VX - 40, -40, VW + 80, 380); c.globalAlpha = 1;
  uClouds(c, 30 - 60 * (1 - k), 250, t * 5 + q.seed, '#0a0722', '#6a62c8', 0.95 * k); if (!lite()) uClouds(c, -30 - 60 * (1 - k), 230, -t * 8 + 300, '#0c0826', '#8f88ee', 0.8 * k, true);
  fxGlow(c, X, 150, 330, '120,104,255', 0.8 * k, 0.40); fxGlow(c, X, 160, 120, '238,242,255', 1 * k, 0.42);
  for (let i = 0; i < (lite() ? 2 : 4); i++) { const s = (FX.T >> 1) * 5.1 + i * 17, d = i % 2 ? 1 : -1, l = 160 + 300 * uHash(s); fxBolt(c, X + d * 30, 156, X + d * l, 110 + 90 * uHash(s + 1), s, { w: 2.4, a: k, gold: i === 2, br: 3 }); }
} });
// 雷柱：外面一层暗紫，中间靛蓝，芯子白热，边上缠着两股转着的电；r 是半宽，会先撑开再收成一线
const spPillar = (x, y0, y1, r, life, o = {}) => fxAdd({ z: o.z || 0, life, delay: o.delay, draw(c, t, q) {
  const X = typeof x === 'function' ? x() : x, Y1 = typeof y1 === 'function' ? y1() : y1, k = t / life, w = r * (t < 3 ? 0.4 + t * 0.22 : 1.06 - 0.06 * k) * Math.pow(1 - k, 0.65), al = 1 - k * k, m = 9; c.globalCompositeOperation = 'lighter';
  const band = (ww, rgb, a, j) => { c.beginPath(); for (const sd of [-1, 1]) for (let i = 0; i <= m; i++) { const u = sd < 0 ? i / m : 1 - i / m, n = (uHash(q.seed + (t >> 1) * 3 + i * 2.3 + j * 40 + (sd > 0 ? 9 : 0)) - 0.5) * ww * 0.35, X2 = X + sd * (ww * (0.8 + 0.5 * u * u) + n); i || sd > 0 ? c.lineTo(X2, y0 + (Y1 - y0) * u) : c.moveTo(X2, y0 + (Y1 - y0) * u); } c.closePath(); c.fillStyle = `rgba(${rgb},${(a * al).toFixed(3)})`; c.fill(); };
  band(w * 1.9, '58,30,170', 0.34, 0); band(w * 1.25, '84,84,245', 0.42, 1); band(w * 0.72, '150,205,255', 0.6, 2); band(w * 0.36, '255,255,255', 0.95, 3); fxGlow(c, X, Y1, w * 3.4, '150,170,255', 0.9 * al, 0.5); c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 2; j++) { c.beginPath(); for (let i = 0; i <= 22; i++) { const u = i / 22, a = u * 13 - t * 0.9 + j * Math.PI, px = X + Math.sin(a) * w * (1.5 + 0.5 * u), py = y0 + (Y1 - y0) * u; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.strokeStyle = `rgba(${j ? RGB.gold : '150,150,255'},${0.32 * al})`; c.lineWidth = 9; c.stroke(); c.strokeStyle = `rgba(${j ? '255,240,200' : '240,248,255'},${0.95 * al})`; c.lineWidth = 2; c.stroke(); }
} });
// 地板碎块浮起来停一会儿再掉下去
const spFloat = (x, R, n, rgb, life = 46, o = {}) => fxAdd({ z: o.z || 0, life, delay: o.delay, draw(c, t, q) { const m = lite() ? n >> 1 : n, up = uOut(t / 14) * (1 - uIn((t - life + 14) / 14)); for (let i = 0; i < m; i++) { const h = j => uHash(q.seed + i * 7.1 + j), px = x + (h(0) - 0.5) * 2 * R, d = 1 - Math.abs(px - x) / R, py = GROUND + 6 - up * (26 + 120 * h(1)) * (0.4 + 0.8 * d) - Math.sin(t * 0.16 + i) * 3 * up, r = 6 + 13 * h(2), a0 = h(3) * TAU + t * 0.03 * (h(4) - 0.5) * 3, P = []; for (let j = 0; j < 6; j++) { const a = a0 + j / 6 * TAU, rr = r * (0.7 + 0.5 * h(10 + j)); P.push([px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.62]); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, (life - t) / 6); c.fillStyle = '#241a2c'; c.beginPath(); P.forEach((p, j) => j ? c.lineTo(p[0], p[1] + r * 0.45) : c.moveTo(p[0], p[1] + r * 0.45)); c.closePath(); c.fill(); c.fillStyle = '#4d3c4e'; c.beginPath(); P.forEach((p, j) => j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${rgb},${0.85 * up})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(P[2][0], P[2][1]); c.lineTo(P[3][0], P[3][1]); c.lineTo(P[4][0], P[4][1]); c.stroke(); } } });
const spFlash = (x, y, r, gold, life = 10) => { fxGlowPop(x, y, r, gold ? '255,170,70' : '110,90,255', 0.85, life, 0); fxGlowPop(x, y, r * 0.35, '255,255,255', 0.9, life * 0.6, 0); };

// ---------- 雷珠：平A 每打一下多一颗，绕着人转，第六下全部飞进对手身上 ----------
function spOrbs(F, n) {
  const M = fxMem(F); let O = M.orbs; const pop = i => { const p = orbPos(F, O, i); spFlash(p[0], p[1], 46, F.bulkT > 0, 7); };
  if (!O || O.dead) { O = M.orbs = fxAdd({ z: 0, life: 9999, n: 0, idle: 0, pos: [], step(o, dt) { o.idle += dt; if (o.idle > 46 || F.hp <= 0 || F.state === 'launched' || F.state === 'down') o.fade = (o.fade || 0) + dt; if (o.fade > 12) o.dead = true; }, draw(c, t, o) { for (const front of [0, 1]) for (let i = 0; i < o.n; i++) { const p = orbPos(F, o, i); if ((p[2] > 0) !== !!front) continue; orbDraw(c, p[0], p[1], (12 + o.n * 1.4) * (1 - (o.fade || 0) / 12), F.bulkT > 0, i + o.seed); } if (o.n > 1 && !lite()) { const i = (FX.T >> 2) % o.n, a = orbPos(F, o, i), b = orbPos(F, o, (i + 1) % o.n); fxBolt(c, a[0], a[1], b[0], b[1], (FX.T >> 1) * 3, { w: 1.4, a: 0.7 * (1 - (o.fade || 0) / 12), gold: F.bulkT > 0, br: 1 }); } } }); }
  O.idle = 0; O.fade = 0; while (O.n < n) { O.n++; pop(O.n - 1); }
}
const orbPos = (F, o, i) => { const a = FX.T * 0.10 + i / Math.max(1, o.n) * TAU; return [F.x + Math.cos(a) * 98, F.y - 142 + Math.sin(a) * 30 - i * 5, Math.sin(a)]; };
function orbDraw(c, x, y, r, gold, s) {   // 一团缠着的电：几圈转着的丝，中间一颗小小的白芯，没有壳
  if (r <= 1) return; const T = FX.T, tk = T >> 1, p = new Path2D(), n = lite() ? 3 : 5, m = 9; c.globalAlpha = 0.5; c.globalCompositeOperation = 'source-over'; drawGlow(c, smokeSprite('14,5,22'), x, y, r * 2.1); fxGlow(c, x, y, r * 4, gold ? '255,140,40' : '96,70,255', 0.7);
  for (let i = 0; i < n; i++) { const an = i * 1.26 + T * 0.05 * (i % 2 ? 1 : -1.4) + s, sq = 0.25 + 0.6 * Math.abs(Math.sin(T * 0.09 + i * 1.7)), ca = Math.cos(an), sa = Math.sin(an), a0 = uHash(tk * 1.3 + i + s) * TAU, sw = 3.4 + 2.4 * uHash(i + tk); for (let j = 0; j <= m; j++) { const a = a0 + sw * j / m, k = r * (1.05 + 0.34 * (uHash(tk * 3 + i * 11 + j + s * 5) - 0.5)), u = Math.cos(a) * k, v = Math.sin(a) * k * sq; const X = x + u * ca - v * sa, Y = y + u * sa + v * ca; j ? p.lineTo(X, Y) : p.moveTo(X, Y); } }
  c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.globalAlpha = 0.35; c.strokeStyle = gold ? '#ff9a30' : '#7a5cff'; c.lineWidth = 5; c.stroke(p); c.globalAlpha = 0.95; c.strokeStyle = gold ? '#ffe6b0' : '#d8e4ff'; c.lineWidth = 1.4; c.stroke(p); fxGlow(c, x, y, r * 0.85, '255,255,255', 0.95);
  for (let j = 0; j < (lite() ? 1 : 2); j++) { const q = tk * 5 + s * 9 + j * 3, a = uHash(q) * TAU, l = r * (1.6 + 1.6 * uHash(q + 1)); fxBolt(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, q, { w: 1.3, gold, br: 0 }); }
}
function spOrbShot(F, tx, ty) {   // 全部飞过去，一颗接一颗炸
  const M = fxMem(F), O = M.orbs, gold = F.bulkT > 0; const n = O && !O.dead ? O.n : 0; if (O) O.dead = true; M.orbs = null;
  for (let i = 0; i < n; i++) { const p = O ? orbPos(F, O, i) : [F.x, F.y - 140], d = i * 1.5, x1 = tx + fxRnd(-46, 46), y1 = ty + fxRnd(-30, 26); fxAdd({ z: 1, life: 6, delay: d, draw(c, t) { const u = uIn(t / 6 * 0.95 + 0.05), X = lerp(p[0], x1, u), Y = lerp(p[1], y1, u) - Math.sin(u * Math.PI) * 60; orbDraw(c, X, Y, 13, gold, i); } }); fxAdd({ z: 1, life: 1, delay: d + 6, draw() { }, step(o) { o.dead = true; spFlash(x1, y1, 120, gold, 9); for (let j = 0; j < 4; j++) { const a = fxRnd(0, TAU), l = fxRnd(50, 130); fxZapLine([x1, y1], [x1 + Math.cos(a) * l, y1 + Math.sin(a) * l], 2.6, 9, { gold: gold || j === 0, z: 0, br: 2 }); } } }); }
}

// ---------- 平A ----------
// 掌、腿带出来的雷：一条从手上（脚上）舔出去的电舌，舌尖到哪就打到哪（03_combat.js 里 ACT.gold_n* 的 x1 + 约 25）。一根主电、一根绕着它的细电，尖上一点白热；没打中也看得见
function gnTongue(F, nm, x, y, w, o = {}) {
  const ser = F.actSerial, tip = LP(F, x, y), gold = F.bulkT > 0, life = o.life || 9, z = o.z === undefined ? 1 : o.z, sg = o.bow || 0;
  return fxAdd({ z, life, delay: o.delay, p: null, draw(c, t, q) {
    if (F.actSerial === ser || !q.p) q.p = fxPt(F, nm); const h = q.p, g = uOut(Math.min(1, (t + 1) / 2)), k = t / life, e = clamp((k - 0.35) / 0.65, 0, 1), dx = tip[0] - h[0], dy = tip[1] - h[1], n = 9, up = [], dn = [], s = q.seed + (t >> 1) * 5;
    // 从手里往前收的一条尖舌头：头先冲出去，再从手那头断开、往舌尖缩
    for (let i = 0; i <= n; i++) { const u = lerp(e * 0.85, g, i / n), v = i / n, j = i && i < n ? (uHash(s + i * 3.1) - 0.5) * w * 0.9 : 0, b = Math.sin(Math.PI * u) * sg, W = w * Math.pow(1 - v, 0.75) * Math.min(1, v * 4 + 0.35) * (1 - e * 0.7), X = h[0] + dx * u, Y = h[1] + dy * u + b + j; up.push([X, Y - W * 0.5]); dn.push([X, Y + W * 0.5]); }
    c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
    for (const [m, col, al] of [[2.6, gold ? '255,150,50' : '80,90,255', 0.22], [1.3, gold ? RGB.gold : RGB.volt, 0.5], [0.5, '250,252,255', 1]]) { c.beginPath(); up.forEach((p, i) => { const y0 = (p[1] + dn[i][1]) / 2, y1 = y0 + (p[1] - y0) * m; i ? c.lineTo(p[0], y1) : c.moveTo(p[0], y1); }); for (let i = n; i >= 0; i--) { const y0 = (up[i][1] + dn[i][1]) / 2; c.lineTo(dn[i][0], y0 + (dn[i][1] - y0) * m); } c.closePath(); c.fillStyle = `rgba(${col},${(al * (1 - e * e)).toFixed(3)})`; c.fill(); }
    const T = up[n], ty = (T[1] + dn[n][1]) / 2, B = up[0], by = (B[1] + dn[0][1]) / 2; fxBolt(c, B[0], by, T[0] + dx * 0.06 * g, ty, s + 9, { w: 1.7 * (1 - e * 0.6), a: 1 - e * e, gold: gold || o.gold, amp: 0.4, br: 1 });
    fxGlow(c, T[0], ty, 26 + w * 0.8, gold ? RGB.gold : RGB.volt, 0.75 * (1 - k)); if (t < 5) fxGlow(c, T[0], ty, 12, '255,255,255', 1 - t / 5);
  } });
}
FXM.gold_n1 = {   // 正手一巴掌：掌风从脑后兜到身前，掌心甩出一条电舌
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.2); spOrbs(F, 1); fxArc(F, voltK(F), { cx: 22, cy: -142, rx: 104, ry: 70, tilt: 0.2, a0: -2.5, sw: 2.75, w: 15, len: 3, life: 9 }); }], [3, F => { gnTongue(F, 'hdF', 176, 116, 22, { bow: -8 }); fxFoot(F, -1, 3); }]] };
FXM.gold_n2 = {   // 反手扇回来：从低处往上撩，电舌往上翘
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.3); spOrbs(F, 2); fxArc(F, voltK(F), { cx: 22, cy: -126, rx: 108, ry: 88, tilt: -0.15, a0: 2.1, sw: -2.7, w: 16, len: 3, life: 10 }); }], [3, F => { gnTongue(F, 'hdF', 181, 172, 24, { bow: 12 }); fxFoot(F, -1, 3); }]] };
FXM.gold_n3 = {   // 回旋鞭腿：电绕着身体转整整一圈，近的在前、远的在后，脚尖甩出去
  cues: [[1, (F, M) => { fxZap(M, 'ftF', 1); spOrbs(F, 3); }], [3, F => { fxShade(F.x + F.face * 90, F.y - 120, 200, 0.6, 18); const k = voltK(F), s = { cx: 14, cy: -126, rx: 164, ry: 36, tilt: -0.16, a0: Math.PI * 1.05, sw: -7.2, w: 21, len: 7, life: 14, split: true }; fxArc(F, k, s); fxArc(F, k, Object.assign({}, s, { rx: 126, ry: 25, w: 8, delay: 1.5 })); fxPuff(F.x, GROUND - 2, 5, { sp: 1.6, sz: 0.9, a: 0.4 }); }],
    [7, F => { const q = fxPt(F, 'ftF'); gnTongue(F, 'ftF', 198, 128, 26, { life: 10 }); fxRingPop(q[0] + F.face * 30, q[1], A0(F), 8, 62, 9, '190,226,255', 5); fxSparks(q[0], q[1], 10, AG(F, 0.1), 0.5, { blue: true, sp: 1, life: 16 }); }]], run(F, M, f) { if (f < 13) fxZap(M, 'ftF', 0.9); } };
FXM.gold_n4 = {   // 下劈腿：脚后跟带着一道雷从天上直直砸下来
  cues: [[1, (F, M) => { fxZap(M, 'ftF', 1.2); spOrbs(F, 4); fxTrail(F, 'ftF', voltK(F), 21, 11, { life: 12 }); fxPuff(F.x, GROUND - 2, 4, { dir: A0(F) + Math.PI, spread: 0.6, sp: 1 }); }],
    [6, F => { const x = F.x + F.face * 108; fxShade(x, F.y - 130, 190, 0.55, 16); spPillar(x, -60, GROUND - 6, 15, 10); fxSkyBolt(x, GROUND - 30, 3.6, 9, { ox: F.face * 26, gold: F.bulkT > 0 }); }], [7, F => { const x = F.x + F.face * 108; fxGroundZap(x, 150, 5, 0, F.bulkT > 0, 12); fxFloorLight(x, 200, RGB.volt, 0.8, 14); fxPuff(x, GROUND - 2, 5, { dir: A0(F), spread: 0.4, sp: 1.6 }); }]], run(F, M, f) { if (f < 11) fxZap(M, 'ftF', 1); } };
FXM.gold_n5 = {   // 电绳：两手一上一下甩出两股电，捆住了就一圈圈收紧，绳子连着人往回拽；五颗雷珠齐了，一起亮
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.4); fxZap(M, 'hdB', 1.4); spOrbs(F, 5); fxShade(F.x, F.y - 130, 190, 0.45, 18); }], [3, F => { gnTongue(F, 'hdF', 190, 158, 19, { bow: -22, life: 10 }); gnTongue(F, 'hdB', 190, 92, 19, { bow: 22, life: 10, gold: true }); }]],
  run(F, M) { if (F.hitConfirm && !M.m.tie) { M.m.tie = 1; const o = F.opp, gold = F.bulkT > 0, ser = F.actSerial; for (const [h, y] of [['hdF', 128], ['hdB', 88]]) fxZapLine(() => fxPt(F, h), () => [o.x - F.face * 26, o.y - y], 3, 16, { br: 1, amp: 0.3, gold: gold || h === 'hdB' }); for (const z of [0, 1]) for (let j = 0; j < 3; j++) fxAdd({ z, life: 18, draw(c, t, q) { const k = t / 18, r = 78 - 44 * uOut(t / 6), y = o.y - 84 - j * 46, s = q.seed + (t >> 1) * 5 + j * 9; if (o.state === 'held') return; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = (z ? 0 : Math.PI) + i / 12 * Math.PI, n = (uHash(s + i) - 0.5) * 16, X = o.x + Math.cos(a) * (r + n), Y = y + Math.sin(a) * 13 + n * 0.6 + (uHash(s + i * 2) - 0.5) * 8; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; for (const [w, a, col] of [[9, 0.18, gold || j === 1 ? RGB.gold : RGB.volt], [2.4, 1, '236,247,255']]) { c.strokeStyle = `rgba(${col},${a * (1 - k * k)})`; c.lineWidth = w * (1 - k * 0.5); c.stroke(); } } }); } } };
FXM.gold_n6 = {   // 过肩摔：被抡的人身上拖着电画出一个大弧，砸地那一下雷珠全部灌进去，地板掀起来
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.4); fxZap(M, 'hdB', 1.4); }]],
  run(F, M, f) {
    const m = M.m, gold = F.bulkT > 0, k = voltK(F), S = GTH.slam; if (M.orbs) M.orbs.idle = 0;
    if (F.hugF >= 0 && !m.grab) { m.grab = 1; for (const [n, w] of [['hip', 20], ['neck', 26]]) fxTrail(F, G => fxPt(G.opp, n), k, w, F.hugF + S, { life: 13, z: 0 }); fxShade(F.x, F.y - 170, 260, 0.5, 20); }
    if (F.hugF >= 0 && f < F.hugF + S) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 0.9); }
    if (F.hugF >= 0 && f >= F.hugF + S - 5 && !m.shot) { m.shot = 1; spOrbShot(F, F.x - F.face * 104, GROUND - 24); }
    if (F.hugF < 0 && f >= 9 && !m.stomp && F.hitSer !== F.actSerial) { m.stomp = 1; const x = F.x + F.face * 60; spOrbShot(F, x + F.face * 60, GROUND - 40); fxGroundZap(x, 200, 5, F.face, gold); fxGroundRing(x, 150, 14, '170,214,255'); fxFloorLight(x, 190, RGB.volt, 0.8, 16); fxCrack(x, 60, RGB.volt, { n: 7 }); fxPuff(x, GROUND - 2, 6, { dir: A0(F), spread: 0.4, sp: 1.6 }); }
  }
};

// ---------- 打中：对手被打成什么样 + 镜头往哪推 + 雷怎么炸（纯画面，判定不看这里） ----------
// 对手的样子按他面向打他的人来写，顶 n 帧再慢慢回来。巴掌扇左扇右、拦腰抽飞、劈蹲下去、捆直了抖，每一下都不一样
const GP_BEND = {
  n1: [9, { lean: -0.46, bob: 6, hd: 0.5, aF: [0.1, 0.5], aB: [-0.9, 0.5], lF: [0.6, -0.4], lB: [-0.5, -0.5], tw: 1.2, hx: -16 }],   // 脸被扇下去
  n2: [10, { lean: -0.6, bob: -8, hd: -0.8, aF: [1.6, 0.3], aB: [0.9, 0.5], lF: [0.55, -0.15], lB: [-0.35, -0.6], tw: -1.2, hx: -12 }],   // 又被扇回来
  n3: [13, { lean: -1.05, bob: 8, hd: 0.3, aF: [2.0, 0.1], aB: [1.6, 0.15], lF: [1.25, -0.1], lB: [0.55, -0.55], tw: 0.5, hx: -40 }],   // 腰被抽得整个人横着往后甩
  n4: [13, { lean: -0.3, bob: 46, hd: 0.55, aF: [-0.5, 0.3], aB: [-0.9, 0.3], lF: [1.2, -2.0], lB: [-0.7, -1.6], tw: 0.1, hx: -46 }],   // 劈得蹲下去
  n5: [12, { lean: -0.16, bob: -12, hd: 0, aF: [2.5, 0.15], aB: [-2.4, -0.15], lF: [0.42, -0.02], lB: [-0.42, 0], tw: 0, hx: 0 }],   // 触电：手脚绷直
  up: [14, { lean: -0.8, bob: -10, hd: -0.2, aF: [2.7, 0.2], aB: [2.2, 0.3], lF: [0.6, -0.2], lB: [-0.1, -0.7], tw: -0.6, hx: -16 }],
  far: [14, { lean: -0.95, bob: 4, hd: 0.15, aF: [1.9, 0.1], aB: [1.5, 0.2], lF: [1.2, -0.15], lB: [0.6, -0.5], tw: 0.4, hx: -30 }],
  tap: [6, { lean: -0.35, bob: 0, hd: -0.4, aF: [1.1, 0.5], aB: [0.2, 0.6], lF: [0.4, -0.2], lB: [-0.35, -0.3], tw: 0.9, hx: -10 }]
};
// 每一招：[样子, 震多大, 镜头往前推, 往上推, 推近多少, 看见骨头几帧]。技能原来的画面照旧，这里只加力道
const GP_MOVE = {
  gold_n1: ['n1', 5, 9, 5, 0.02, 0], gold_n2: ['n2', 6, 7, -9, 0.025, 0], gold_n3: ['n3', 11, 17, 0, 0.05, 0], gold_n4: ['n4', 12, 3, 17, 0.055, 0], gold_n5: ['n5', 5, -8, 0, 0.03, 9], gold_n6: ['up', 14, 6, 18, 0.07, 9], n6far: ['far', 9, 12, -6, 0.04, 0], airk: ['n1', 6, 8, 6, 0.03, 0],
  gold_s1: ['tap', 4, 6, 0, 0.02, 0], fin: ['far', 13, 20, -4, 0.07, 10], gold_s2: ['n5', 8, 14, 0, 0.04, 8], gold_d1: ['up', 12, 4, -16, 0.06, 11], gold_d2c: ['far', 14, 20, -5, 0.07, 11], hk: ['n5', 5, 8, 0, 0.03, 0], gold_d3: ['up', 13, 12, -14, 0.07, 8], gold_a2: ['up', 11, 0, 16, 0.05, 8],
  gold_m1: ['far', 15, 24, 0, 0.075, 0], gold_m2: ['up', 14, -12, -12, 0.07, 0], gold_m3: ['up', 12, 4, -14, 0.05, 0], gold_md1: ['up', 14, 4, -20, 0.07, 0], gold_md2c: ['far', 15, 24, -2, 0.08, 0], gold_ma2: ['up', 15, 0, 18, 0.07, 0]
};
// 电得看见骨头：人还是他自己，骨头在里面一闪一闪地透出来
const gpBones = (o, n) => fxAdd({ z: 1, life: n, draw(c, t) { if (o.hidden || (t >> 1) % 3 === 2) return; uBones(c, o, 0.85 * (1 - 0.5 * t / n)); } });
const gpGone = (o, n) => fxAdd({ z: 0, life: n, draw(c, t) { c.globalAlpha = 0.72 * Math.pow(1 - t / n, 0.7); c.fillStyle = '#040720'; c.fillRect(-VX - 60, -200, VW + 120, H + 400); } });   // 身后整个黑一下，人和雷更亮
const GP_POP = {
  n1(F, o, x, y, d) {   // 啪：掌印那么大一团电拍在脸上，往斜下甩开
    for (let i = 0; i < 4; i++) { const a = (d > 0 ? 0.55 : Math.PI - 0.55) + (i - 1.5) * 0.34, l = fxRnd(80, 140); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.6 - i % 2, fxRnd(7, 11), { z: 0, br: 2, gold: F.bulkT > 0 || i === 3 }); } fxRingPop(x, y, d > 0 ? 0.5 : Math.PI - 0.5, 8, 58, 8, '210,232,255', 6); fxSparks(x, y, 14, d > 0 ? 0.5 : Math.PI - 0.5, 0.6, { blue: true, sp: 1.2, life: 16, z: 0 }); },
  n2(F, o, x, y, d) { const A = d > 0 ? -0.75 : Math.PI + 0.75; for (let i = 0; i < 4; i++) { const a = A + (i - 1.5) * 0.32, l = fxRnd(90, 160); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 2.8 - i % 2, fxRnd(7, 12), { z: 0, br: 2, gold: F.bulkT > 0 || i === 0 }); } fxRingPop(x, y, A, 8, 66, 9, '210,232,255', 6); fxSparks(x, y, 18, A, 0.55, { blue: true, sp: 1.4, life: 18, z: 0 }); },
  n3(F, o, x, y, d) {   // 腿风横着抽穿过去：一道粗电从背后穿出，扁扁的气浪，脚下拖出两道土
    const yy = y + 4; fxZapLine([x - d * 20, yy], [x + d * 250, yy - 14], 5.5, 12, { z: 0, br: 4, amp: 0.22, node: true, gold: F.bulkT > 0 }); for (const s of [-1, 1]) fxZapLine([x + d * 20, yy], [x + d * fxRnd(130, 190), yy + s * fxRnd(46, 86)], 2.6, 10, { z: 0, br: 2, gold: s > 0 });
    fxRingPop(x + d * 8, yy, d > 0 ? 0 : Math.PI, 14, 118, 11, '190,218,255', 9, 0, 0.3); fxRingPop(x + d * 44, yy, d > 0 ? 0 : Math.PI, 10, 74, 12, '255,236,200', 5, 0, 0.3); fxSparks(x, yy, 24, d > 0 ? 0 : Math.PI, 0.4, { blue: true, sp: 1.7, life: 20, z: 0 }); fxPuff(x + d * 10, GROUND - 3, 7, { dir: d > 0 ? 0 : Math.PI, spread: 0.25, sp: 3, sz: 1.1, a: 0.5 }); fxFloorLight(x, 240, RGB.volt, 0.8, 14); },
  n4(F, o, x, y, d) {   // 从头劈到地：地上裂开，碎石弹起来
    const X = o.x; fxCrack(X, 92, F.bulkT > 0 ? RGB.gold : RGB.volt, { n: 8, hot: 26, life: 70 }); fxRocks(X, GROUND, 6, { sp: 0.55, lit: [150, 206, 255], z: 0 }); fxGroundRing(X, 210, 15, '190,220,255', 0.9); for (const s of [0, Math.PI]) fxPuff(X, GROUND - 3, 6, { dir: s, spread: 0.35, sp: 2.8, sz: 1.1, a: 0.5 }); fxSparks(X, GROUND - 30, 18, -Math.PI / 2, 1, { blue: true, sp: 1.3, life: 20, z: 0 }); },
  n5(F, o, x, y) { fxGlowPop(o.x, y + 10, 130, F.bulkT > 0 ? RGB.gold : RGB.volt, 0.7, 12, 0); fxBodyZap(o, 5, 16, F.bulkT > 0); fxSparks(o.x, y, 12, -Math.PI / 2, 2.6, { blue: true, sp: 1, life: 16, z: 0 }); }
};
function gPop(F, o, nm, x, y, d, late) {
  const key = F.hitIds.has('fin') && nm === 'gold_s1' ? 'fin' : nm === 'gold_d3' && F.knF < 0 && !F.hitIds.has('kn') ? 'hk' : nm, G = GP_MOVE[key]; if (!G) return;
  const [bk, qk, px, py, cam, bone] = G, [n, P] = GP_BEND[bk], thrown = nm === 'gold_n6' || nm === 'gold_m2';
  if (o.state !== 'held' && !(thrown && o.pose.ly > 0.5)) MOTION.bend(o, P, n, o.face === -d ? 1 : -1);
  if (thrown && !late) return;
  if (thrown && o.pose.ly < 0.5) { FX.qk = Math.max(FX.qk || 0, 5); FX.py = -10; fxGlowPop(o.x, y, 90, RGB.volt, 0.6, 8, 0); fxBodyZap(o, 4, 14, F.bulkT > 0); return; }   // 过肩摔抓起来的那一下：轻轻一顿
  FX.qk = Math.max(FX.qk || 0, qk); FX.px = d * px; FX.py = py; if (VFX2.cam < cam) { VFX2.cam = cam; VFX2.cx = o.x; VFX2.cy = Math.min(o.y, GROUND) - 110; VFX2.tilt = cam > 0.045 ? d * 0.016 : 0; }
  if (bone) gpBones(o, bone);
  if (thrown) {   // 砸地
    const X = o.x, gold = F.bulkT > 0; gpGone(o, 7); if (nm === 'gold_n6') { fxSlam(X, 1, gold, true); spPillar(X, -60, GROUND, 28, 13, { delay: 1 }); spFloat(X, 170, 6, gold ? RGB.gold : '130,150,255', 34); } fxGlowPop(X, GROUND - 26, 210, '235,242,255', 0.9, 7, 0); return;
  }
  if (late === 4) { const k = nm.slice(5), f = GP_POP[k]; fxGlowPop(x, y, k === 'n3' || k === 'n4' ? 38 : 26, '255,255,255', 1, 6); if (f) f(F, o, x, y, d); }
}

// ---------- 雷电连掌：每一掌在空中烙下一只雷掌印，最后一掌把它们连环引爆，后面压上来一只天雷大掌 ----------
FXM.gold_s1 = {
  cues: [[1, (F, M) => { fxGather(() => fxPt(F, 'hdF'), 110, 18, 7, '176,160,255'); fxZap(M, 'hdF', 1.3); fxBodyZap(F, 4, 8); fxShade(F.x, F.y - 120, 210, 0.45, 16); }], [6, F => { fxRushVolt(F, 24); fxGroundZap(F.x, 120, 3, -F.face); fxPuff(F.x, GROUND - 2, 7, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2 }); }]],
  run(F, M, f) {
    const m = M.m; if (f < 40) fxZap(M, 'hdF', 0.8); if (F.palmS < 0) return; const k = f - F.palmS, dir = F.face; m.S = m.S || [];
    const i = Math.floor((k - 1) / 5); if (k >= 1 && k < 26 && i !== m.i) {
      m.i = i; const y = [196, 104, 236, 150, 286][i % 5], x = [118, 150, 176, 212, 226][i % 5], q = LP(F, 58, 146), P = LP(F, x, y), r0 = [-0.3, 0.35, -0.12, 0.2, 0][i % 5];
      fxZap(M, i % 2 ? 'hdB' : 'hdF', 1.2); fxLance(q[0] - dir * 20, q[1], AG(F, [0.2, -0.2, 0.35, 0, 0.3][i % 5]), 100, 11, voltK(F), { grow: 2, life: 8 });
      const s = { x: P[0], y: P[1], a: fxSpirit('palm', 'volt', t => s.go === undefined ? [s.x, s.y + Math.sin(FX.T * 0.12 + i) * 3, 132 + 10 * uHash(FX.T >> 1), r0] : [s.x, s.y, 132 + (FX.T - s.go) * 9, r0], 60, { face: dir, in: 3, out: 7 }) }; m.S.push(s);
      spFlash(P[0], P[1], 90, false, 8); const pv = m.S[i - 1]; if (pv) fxZapLine([pv.x, pv.y], [s.x, s.y], 2.6, 24 - k + 6, { z: 0, br: 2, gold: i % 2 });
    }
    if (k >= 20 && !m.c) { m.c = 1; fxGather(() => fxPt(F, 'hdF'), 140, 22, 6, '210,200,255'); fxShade(F.x + dir * 120, F.y - 150, 400, 0.75, 22); }
    if (k >= 24 && !m.big) { m.big = 1; const x0 = F.x - dir * 90, y = F.y - 176; fxSpirit('palm', 'volt', t => [x0 + dir * 330 * uOut(t / 7) + dir * t * 1.5, y, 400, 0.10 - 0.16 * uOut(t / 7), t < 8 ? 0.6 : 0], 34, { face: dir, in: 2, out: 18, echo: 2 }); }
    if (k >= 26 && !m.fin) {
      m.fin = 1; const q = LP(F, 78, 138); m.S.forEach((s, j) => { fxAdd({ z: 0, life: 1, delay: 1 + j * 2, draw() { }, step(o) { o.dead = true; s.go = FX.T; s.a.life = Math.min(s.a.life, s.a.t + 7); spFlash(s.x, s.y, 170, false, 11); for (let n = 0; n < 5; n++) { const a = n / 5 * TAU + fxRnd(-0.4, 0.4), l = fxRnd(70, 160); fxZapLine([s.x, s.y], [s.x + Math.cos(a) * l, s.y + Math.sin(a) * l], 3, 10, { z: 0, br: 2, gold: n === 0 }); } } }); });
      fxRingPop(q[0] + dir * 70, q[1] - 20, A0(F), 20, 190, 13, '190,190,255', 11, 0, 0.34); fxGroundZap(q[0], 280, 8, 0, false, 18); fxFloorLight(q[0] + dir * 60, 360, '110,96,255', 0.95, 24); fxCrack(q[0] + dir * 60, 110, RGB.volt, { n: 9 }); fxFoot(F, -1, 8); fxSparks(q[0], q[1], 34, A0(F), 0.5, { blue: true, sp: 1.5 });
    }
  }
};

// ---------- 皮带锁链鞭：皮带化成一条雷龙窜出去，咬住，盘着人往回拖 ----------
// 沿一串点织龙身：两条脊线、一片片鳞弧、背上的鳍，全是跳着的电；P：[x, y, 半宽, 路程, 哪边是背]
function spBody(c, P, pal, a = 1) {
  const n = P.length; if (n < 3 || a <= 0.01) return; const G = [new Path2D(), new Path2D(), new Path2D()], tk = FX.T >> 1, LT = lite(), J = s => uHash(s + tk * 3.7) - 0.5; let N = [];
  for (let i = 0; i < n; i++) { const p = P[i], q = P[Math.min(n - 1, i + 1)], o = P[Math.max(0, i - 1)], e = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, fl = p[4] || 1; N.push([(q[1] - o[1]) / e * fl, -(q[0] - o[0]) / e * fl, (q[0] - o[0]) / e, (q[1] - o[1]) / e]); }
  for (const [v, g] of [[1.15, 1], [-1.0, 1], [0.35, 0], [-0.45, 0]]) for (let i = 0; i < n; i++) { const p = P[i], m = N[i], w = p[2] * v + J(i * 3 + v * 9) * 3.2; if (uHash(i * 5 + v * 7 + tk) < 0.12 || !i) G[g].moveTo(p[0] + m[0] * w, p[1] + m[1] * w); else G[g].lineTo(p[0] + m[0] * w, p[1] + m[1] * w); }
  let s = 0; for (let i = 1; i < n; i++) { const p = P[i - 1], q = P[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; s < d && k < 12; k++, s += LT ? 11 : 6.5) { const u = s / d, x = lerp(p[0], q[0], u), y = lerp(p[1], q[1], u), w = lerp(p[2], q[2], u), m = N[i], id = i * 17 + k * 3; if (uHash(id + tk * 1.3) < 0.18) continue; const lit = uHash(id + tk) > 0.62 ? 2 : 1, b = w * 0.75, j = J(id) * 2.4; G[lit].moveTo(x + m[0] * w * 1.05, y + m[1] * w * 1.05); G[lit].quadraticCurveTo(x + m[2] * b + j, y + m[3] * b + j, x - m[0] * w * 0.9, y - m[1] * w * 0.9); if (k % 2 === 0) { const l = w * (0.7 + 0.5 * uHash(id)); G[2].moveTo(x + m[0] * w * 1.1, y + m[1] * w * 1.1); G[2].lineTo(x + m[0] * (w * 1.1 + l) - m[2] * l * 0.9, y + m[1] * (w * 1.1 + l) - m[3] * l * 0.9 + J(id + 2) * 5); } } s -= d; }
  c.lineCap = 'round'; c.lineJoin = 'round'; if (!LT) { c.globalAlpha = 0.45 * a; c.strokeStyle = pal === 'gold' ? '#2a1008' : '#150a3a'; c.lineWidth = 6; for (const g of G) c.stroke(g); }
  const B = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.28 * a; c.lineWidth = 6; c.strokeStyle = spCol(pal, 0.45); c.stroke(G[1]); c.stroke(G[2]); c.globalAlpha = 0.9 * a; c.lineWidth = 1.5; c.strokeStyle = spCol(pal, 0.45); c.stroke(G[0]); c.lineWidth = 1.9; c.strokeStyle = spCol(pal, 0.62); c.stroke(G[1]); c.lineWidth = 2; c.strokeStyle = spCol(pal, 0.92); c.stroke(G[2]); c.globalCompositeOperation = B; c.globalAlpha = 1;
}
function spDragon(F, pal, big, until) {
  const ser = F.actSerial, sc = big ? 1.25 : 1, st = { L: 0, bite: 0, coil: 0 };
  const alive = () => F.actSerial === ser && F.state === 'action';
  const path = () => {   // 从手里出去，弓着身子游到头那儿
    const h = fxPt(F, 'hdF'); let n = F.beltLen > 14 ? F.beltLen : st.L; if (st.bite > 0) n = clamp((F.opp.x - h[0]) * F.face - 34, 20, n); st.L = Math.max(n, st.L - 12); const N = 22, P = [], T = FX.T * 0.5; for (let i = 0; i <= N; i++) { const u = i / N, am = Math.sin(Math.PI * u) * (22 + 14 * Math.sin(T * 0.6)) * sc; P.push([h[0] + F.face * u * (st.L + 24), h[1] - 6 + Math.sin(u * 8.5 - T) * am - u * 16, (9 + 12 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.75))) * sc, u * st.L * 1.1, F.face]); } return P; };
  for (const z of [0, 1]) fxAdd({ z, life: until + 14, step(o, dt) { if (!alive()) o.end = (o.end || 0) + dt; if (F.hitConfirm && z) st.bite += dt; if (o.end > 9) o.dead = true; }, draw(c, t, o) {
    const k = clamp(Math.max(o.end || 0, t - until) / 10, 0, 1), a = 1 - k; if (F.beltLen < 14 && st.L < 20) return; const P = path(), e = P[22], w = P[20], hit = st.bite > 0 && F.beltLen > 14, hd = (big ? 176 : 140), rt = Math.atan2(e[1] - w[1], (e[0] - w[0]) * F.face) * 0.6;
    if (!z) { c.globalAlpha = 0.5 * a; drawGlow(c, smokeSprite('14,5,22'), (P[0][0] + e[0]) / 2, e[1], Math.max(90, st.L * 0.62));
    fxGlow(c, (P[0][0] + e[0]) / 2, e[1], Math.max(80, st.L * 0.6), pal === 'gold' ? '255,150,60' : '92,70,255', 0.5 * a, 0.5); spBody(c, P, pal, a);
    for (let i = 0; i < 2; i++) { const s = (FX.T >> 1) * 7 + i * 13, p = P[4 + (uHash(s) * 14 | 0)]; fxBolt(c, p[0], p[1], p[0] + (uHash(s + 1) - 0.5) * 120, p[1] + (uHash(s + 2) - 0.5) * 120, s, { w: 1.8, a, gold: pal === 'gold' || i, br: 1 }); } return; }
    if (hit) return;
    spDraw(c, 'dragon', pal, e[0] + F.face * hd * 0.32, e[1] - 4, hd, { face: F.face, rot: rt - 0.1, a, worn: k, seed: 3 });
    for (let i = 0; i < 2; i++) { const x0 = e[0] + F.face * hd * 0.66, y0 = e[1] - hd * 0.08; c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(x0, y0); for (let j = 1; j <= 8; j++) c.lineTo(x0 - F.face * j * 12, y0 + (i ? 1 : -1) * (6 + j * 3) + Math.sin(FX.T * 0.5 + j * 0.8 + i * 2) * j * 1.6); c.strokeStyle = `rgba(200,220,255,${0.85 * a})`; c.lineWidth = 2; c.stroke(); }   // 龙须
  } });
  // 咬住以后盘在对手身上：前半圈画前面，后半圈画后面
  for (const z of [0, 1]) fxAdd({ z, life: until + 12, step(o, dt) { if (!alive()) o.end = (o.end || 0) + dt; if (o.end > 9) o.dead = true; }, draw(c, t, o) { if (st.bite < 2 || big) return; const p = F.opp, g = uOut((st.bite - 2) / 8), a = 1 - clamp((o.end || 0) / 9, 0, 1), tw = 2.1 * g; if (!z) { const u = uOut((st.bite - 3) / 7), bt = st.bite > 11 ? 1 : 0, hx = p.x + F.face * (74 - 14 * bt), hy = p.y - 120 - 128 * u + 16 * bt, N = []; if (st.bite > 3) { for (let i = 0; i <= 8; i++) { const v = i / 8; N.push([p.x + F.face * (40 + 46 * Math.sin(v * Math.PI * 0.8)), p.y - 140 + (hy + 14 - (p.y - 140)) * v, 14 - 2 * v, v * 90, -1]); } spBody(c, N, pal, a); spDraw(c, bt ? 'dragon2' : 'dragon', pal, hx - F.face * 44, hy, 196 * (0.6 + 0.4 * u), { face: -F.face, rot: 0.34 - 0.5 * (1 - u) + 0.12 * bt, a, worn: 1 - a, seed: 3, hot: 1 + 1.6 * Math.max(0, 1 - Math.abs(st.bite - 12) / 4) }); } } for (let seg = 0; seg < 3; seg++) { const P = []; for (let i = 0; i <= 12; i++) { const an = (z ? 0 : Math.PI) + i / 12 * Math.PI, turn = seg + (z ? 0 : 0.5) + i / 24; if (turn > tw) break; const r = 62 - 12 * g; P.push([p.x + Math.cos(an) * r * F.face, p.y - 58 - turn * 42 + Math.sin(an) * 15, 11, turn * 230 - FX.T * 5, F.face]); } spBody(c, P, pal, a * (z ? 0.95 : 1)); } if (z) fxGlow(c, p.x, p.y - 110, 110, '92,70,255', 0.4 * g * a); } });
}
FXM.gold_s2 = {
  cues: [[2, (F, M) => { fxZap(M, 'hdF', 1.3); fxShade(F.x + F.face * 60, F.y - 110, 260, 0.5, 22); fxGather(() => fxPt(F, 'hdF'), 110, 18, 8, '176,160,255'); fxArc(F, 'volt', { cx: 0, cy: -104, rx: 88, ry: 26, tilt: -0.15, a0: 0.4, sw: 7.5, w: 14, len: 8, life: 12, split: true }); }],
    [10, F => { spDragon(F, 'volt', false, 24); fxRingPop(F.x + F.face * 60, F.y - 112, A0(F), 10, 76, 10, '190,180,255', 6, 0); fxFoot(F, -1, 6); }], [15, F => fxCrackTip(F, 1.1)], [16, F => { if (F.hitConfirm) { fxBodyZap(F.opp, 8, 26); fxFloorLight(F.opp.x, 220, '110,96,255', 0.8, 26); } }]],
  run(F, M, f) { if (f < 30) fxZap(M, 'hdF', 0.8); }
};

// ---------- 皮带看破：背后升起一圈雷神鼓，一面面点亮；被打的瞬间全部擂响，对手背后一面巨鼓轰下来 ----------
function spDrums(F, life) {
  const M = fxMem(F); if (M.dr) M.dr.dead = true; const o = M.dr = fxAdd({ z: 0, life, beat: -1, step(q, dt) { if (q.beat >= 0) q.beat += dt; else if (F.actName !== 'gold_d2' || F.state !== 'action') q.end = (q.end || 0) + dt; if (q.end > 8) q.dead = true; }, draw(c, t, q) {
    const n = 8, on = q.beat >= 0, b = on ? q.beat : 0, a = (1 - clamp((q.end || 0) / 8, 0, 1)) * Math.min(1, (life - t) / 6) * (on ? 1 - clamp((b - 12) / 10, 0, 1) : 1), R = 128 + (on ? 46 * uOut(b / 5) : 0), cx = F.x - F.face * 14, cy = F.y - 142, S = [];
    fxGlow(c, cx, cy, 210, on ? '255,170,70' : '92,70,255', 0.45 * a); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${on ? RGB.gold : '130,120,255'},${0.5 * a})`; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, Math.PI * 0.94, Math.PI * 2.06); c.stroke();
    for (let i = 0; i < n; i++) { const g = uOut((t - i * 1.2) / 4); if (g <= 0) continue; const an = Math.PI * (0.94 + 1.12 * i / (n - 1)), hit = on ? Math.max(0, 1 - Math.abs(b - 1 - i * 0.5) / 4) : Math.max(0, 1 - ((t * 0.5 - i + 80) % 8) / 2.2); const x = cx + Math.cos(an) * R, y = cy + Math.sin(an) * R; S.push([x, y]); spDraw(c, 'drum', on || hit > 0.5 ? 'gold' : 'volt', x, y, 62 * g * (1 + 0.24 * hit), { a: a * g, halo: 0.5 + hit * 1.6, hot: 1 + hit * 2, zap: 0, seed: i }); }
    if (!lite()) for (let i = 0; i + 1 < S.length; i += 2) fxBolt(c, S[i][0], S[i][1], S[i + 1][0], S[i + 1][1], (FX.T >> 1) * 3 + i, { w: 1.5, a: 0.7 * a, gold: on, br: 1 });
  } }); return o;
}
FXM.gold_d2 = {
  cues: [[1, F => { spDrums(F, 44); fxFloorLight(F.x, 160, '110,96,255', 0.7, 34); fxShade(F.x, F.y - 140, 230, 0.5, 32); const ser = F.actSerial; fxAdd({ z: 1, life: 32, step(o) { if (F.actSerial !== ser) o.dead = true; }, draw(c, t, o) { const k = Math.min(1, t / 5) * Math.min(1, (32 - t) / 5), a = fxPt(F, 'hdB'), b = fxPt(F, 'hdF'), s = o.seed + (FX.T >> 1) * 5; for (let i = 0; i < 3; i++) fxBolt(c, a[0] - F.face * 12, a[1], b[0] + F.face * 16, b[1], s + i * 9, { w: 2 - i * 0.4, a: 0.95 * k, gold: i === 1, br: 2, amp: 0.4 }); fxGlow(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 56, RGB.gold, 0.45 * k); } }); }]]
};
FXM.gold_d2c = {
  cues: [[0, (F, M) => {
    const y = F.y - 130, o = F.opp, dir = F.face; fxShade(F.x + dir * 60, y, 460, 0.8, 26); let D = M.dr; if (!D || D.dead) D = spDrums(F, 60); D.beat = 0; D.t = Math.max(D.t, 12); D.life = D.t + 26;
    spFlash(F.x + dir * 40, y, 170, true, 11); fxZap(M, 'hdF', 1.5); fxSpirit('drum', 'gold', t => [o.x + dir * 26, o.y - 150, 350 * (1 + 0.16 * Math.max(0, 1 - Math.abs(t - 9) / 4)), t * 0.02, Math.max(0, 1 - Math.abs(t - 9) / 5) * 2], 34, { in: 5, out: 16, zap: 1 });
    for (let i = 0; i < 4; i++) fxRingPop(o.x + dir * 20, o.y - 150, 0, 60, 250 + i * 60, 14 + i * 2, i % 2 ? '255,214,140' : '190,180,255', 9 - i, 0, 1, 0.75);
    for (let i = 0; i < 8; i++) { const an = Math.PI * (0.94 + 1.12 * i / 7); fxZapLine(() => [F.x - dir * 14 + Math.cos(an) * 170, F.y - 142 + Math.sin(an) * 170], () => [o.x, o.y - 128], 3, 12, { delay: 2 + i * 0.7, gold: i % 2, br: 2, z: i % 2 }); }
  }], [2, F => { spDragon(F, 'gold', true, 16); fxTrail(F, 'hdF', voltK(F), 16, 6, { life: 12 }); }], [4, F => { fxCrackTip(F, 1.5); fxGroundZap(F.opp.x, 260, 8, 0, true, 18); fxFloorLight(F.opp.x, 330, RGB.gold, 0.9, 22); }]],
  run(F, M, f) { if (f < 20) fxZap(M, 'hdF', 0.9); }
};

// ---------- 皮带飞膝：皮带笔直勾出去，人顺着飞过去，一头金虎跟着扑；顶中以后金虎穿过对手冲上去 ----------
FXM.gold_d3 = {
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.2); fxShade(F.x + F.face * 160, F.y - 130, 420, 0.5, 40); }], [9, F => { fxRingPop(F.x + F.face * 60, F.y - 112, A0(F), 10, 76, 10, '255,220,150', 6, 0); fxFoot(F, -1, 5); }]],
  run(F, M, f) {
    const m = M.m, d = F.face; if (F.hkF < 0) { if (f < 16) fxZap(M, 'hdF', 1); return; }
    if (f < F.hkF + 26) fxZap(M, 'knF', 1.5);
    if (!m.go && f >= F.hkF + 1) { m.go = 1; const ser = F.actSerial, st = {};
      fxFoot(F, -1, 9); fxPuff(F.x, GROUND - 2, 9, { dir: d > 0 ? Math.PI : 0, spread: 0.35, sp: 2.6 }); fxGroundZap(F.x, 170, 5, -d, true); fxBodyZap(F.opp, 5, 14, true);
      fxSpirit('tiger', 'gold', t => { if (F.actSerial === ser && F.knF < 0) { st.x = F.x; st.y = F.y; } else if (st.t === undefined) st.t = t; const u = st.t === undefined ? 0 : t - st.t; return [st.x + d * (26 + 260 * uOut(u / 14)), st.y - 150 - 90 * uOut(u / 14), 300, -0.10 - 0.12 * uOut(u / 8), u && u < 5 ? 0.9 : 0.3]; }, 36, { face: d, in: 2, out: 12, step(o) { if (st.t !== undefined) o.life = Math.min(o.life, st.t + 22); } });
      fxTrail(F, G => [G.x - d * 20, G.y - 120], 'gold', 16, 20, { life: 14, z: 0 }); }
    if (F.knF >= 0 && !m.k) { m.k = 1; const x = F.opp.x - d * 20, y = F.y - 130; spFlash(x, y, 190, true, 12); fxRingPop(x, y, A0(F), 16, 160, 13, '255,226,170', 9, 0); fxGroundRing(F.x, 200, 15, '255,226,170', 0.7);
      for (let i = 0; i < (lite() ? 4 : 7); i++) { const a = i / 7 * TAU, l = fxRnd(80, 170); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 3, 12, { z: i % 2, br: 2, gold: i % 2 }); } }
  }
};

// ---------- 雷霆落：天先暗下来裂开一个口子，人变成一根雷柱贯到地上，地板浮起来再落下去 ----------
FXM.gold_a2 = {
  cues: [[0, (F, M) => { spStorm(() => F.x, 50); fxShade(F.x, 250, 620, 0.7, 34); fxSkyBolt(F.x, F.y - 190, 4.4, 9, { top: [F.x + fxRnd(-60, 60), 150] }); fxZap(M, 'hdF', 1.5); fxZap(M, 'hdB', 1.5); fxGather(() => [F.x, F.y - 200], 170, 26, 8, '190,180,255'); }], [3, F => { fxSkyBolt(F.x, F.y - 180, 3.4, 8, { gold: true, top: [F.x + 80, 150] }); fxBodyZap(F, 6, 10); }],
    [7, F => { const ser = F.actSerial; spPillar(() => F.x, 120, () => Math.min(GROUND, F.y - 20), 26, 22); fxTrail(F, G => [G.x - 26, G.y - 80], 'volt', 9, 60, { life: 13, z: 0 }); fxTrail(F, G => [G.x + 26, G.y - 80], 'gold', 9, 60, { life: 13, z: 0 }); fxRingPop(F.x, F.y - 100, Math.PI / 2, 16, 130, 11, '190,180,255', 7, 0); }]],
  run(F, M, f) { if (F.landF < 0) { fxZap(M, 'hdF', 1.1); fxZap(M, 'hdB', 1.1); } if (F.landF >= 0 && !M.m.land) { M.m.land = 1; const x = F.x; fxSlam(x, 1.15, false); spPillar(x, 110, GROUND + 4, 62, 26); spFloat(x, 260, 20, '140,140,255', 52); spFloat(x, 230, 7, '190,190,255', 50, { z: 1 }); for (const d of [-1, 1]) { fxSkyBolt(x + d * 150, GROUND, 3, 12, { delay: 3, ox: -d * 60, gold: d > 0 }); fxSkyBolt(x + d * 260, GROUND, 2, 10, { delay: 7, ox: -d * 120 }); } fxAdd({ z: 0, life: 20, draw(c, t) { const k = t / 20, r = 60 + 230 * uOut(k); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, GROUND, r * 0.55, x, GROUND, r); g.addColorStop(0, 'rgba(90,70,255,0)'); g.addColorStop(0.85, `rgba(120,110,255,${0.34 * (1 - k)})`); g.addColorStop(0.97, `rgba(230,238,255,${0.8 * (1 - k)})`); g.addColorStop(1, 'rgba(120,110,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, GROUND, r, Math.PI, TAU); c.fill(); } }); } }
};

// ---------- 雷蝎尾：一条雷电蝎尾从背后立起来，往后一收，翻过头顶扎下去 ----------
FXM.gold_d1 = {
  cues: [[1, (F, M) => { const d = F.face, h = 450, x = F.x, y = F.y; fxZap(M, 'hdF', 1); fxBodyZap(F, 6, 14); fxShade(x + d * 60, y - 200, 420, 0.6, 40); fxFloorLight(x, 220, '110,96,255', 0.8, 40); const ser = F.actSerial;
      fxSpirit('scorp', 'volt', t => { const st = t < 9 ? -0.62 * uOut(t / 9) : t < 13 ? lerp(-0.62, 0.20, uIn((t - 9) / 4)) : 0.20 - 0.10 * uOut((t - 13) / 14), bx = x - d * 34, by = y - 74, cx = 0.34 * h, cy = -0.47 * h, c = Math.cos(st), s = Math.sin(st); return [bx + d * (cx * c - cy * s), by + cx * s + cy * c, h, st, t > 12 && t < 18 ? 1 : 0.2]; }, 44, { face: d, in: 6, out: 10, step(o) { if (F.actSerial !== ser && !o.off) { o.off = 1; o.life = Math.min(o.life, o.t + (F.hitSer >= ser ? 14 : 8)); } } }); }],
    [12, F => { fxRingPop(F.x + F.face * 236, F.y - 190, F.face > 0 ? 1.0 : Math.PI - 1.0, 14, 150, 12, '190,190,255', 8, 0, 0.5); fxFoot(F, 1, 5); }]],
  run(F, M, f) {
    if (f < 20) fxZap(M, 'hdF', 0.8);
    if (F.hitSer === F.actSerial && !M.m.s) { M.m.s = 1; const o = F.opp, x = o.x, y = o.y - 150; spFlash(x, y, 170, false, 12); for (let i = 0; i < (lite() ? 4 : 7); i++) { const a = i / 7 * TAU, l = fxRnd(90, 180); fxZapLine([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 3, 13, { z: i % 2, br: 2, gold: i % 3 === 0 }); } fxBodyZap(o, 9, 26); fxGroundZap(x, 220, 7, 0); fxSparks(x, y, 30, Math.PI / 2, 1.4, { blue: true, sp: 1.3 }); }
  }
};
// ---------- 爆衣变身：电从地里往身上爬，背后金鼓一下一下擂，喊到最后一个字地裂、气浪推开 ----------
FXM.gold_s3 = {
  cues: [[1, F => { for (let i = 0; i < 16; i++) { const a = i * 2.4, x = F.x + Math.cos(a) * fxRnd(70, 170), n = ['knF', 'hdF', 'hdB', 'neck', 'hip', 'knB'][i % 6]; fxZapLine([x, GROUND + fxRnd(0, 10)], () => fxPt(F, n), 1.4 + i * 0.12, 8, { gold: i % 2, br: 2, delay: i * BULK_CHG / 17, z: i % 2 }); } fxFloorLight(F.x, 220, RGB.gold, 0.8, BULK_CHG + 16); fxShade(F.x, F.y - 120, 330, 0.6, BULK_CHG + 8);
      const x = F.x, y = F.y - 140; fxSpirit('drum', 'gold', t => { const b = Math.max(0, 1 - (t % 12) / 5); return [x, y, 250 + t * 1.6 + b * 26, t * 0.012, b * 1.2]; }, BULK_CHG + 6, { in: 8, out: 6, a: 0.62 }); for (let i = 0; i < 4; i++) fxRingPop(x, y, 0, 90, 230, 12, '255,214,140', 6, 0, 1, 0.55).t = -(i * 12); fxRocks(F.x, GROUND, 8, { sp: 0.2, delay: BULK_CHG - 22, lit: [255, 214, 140] }); }],
    [BULK_CHG, F => { const y = F.y - 120; fxSlam(F.x, 1.15, true); spFlash(F.x, y, 300, true, 16); spDust(F.x, 330, 40, 0.8); spFloat(F.x, 240, 18, RGB.gold, 54); for (let i = 0; i < 2; i++) fxRingPop(F.x, y, 0, 30, 270 - i * 60, 15 + i * 3, '255,240,214', 10 - i * 3, 0, 0.9, 0.5); for (const o of [-120, 0, 130]) fxSkyBolt(F.x + o, GROUND, o ? 3.4 : 6, 16, { gold: true, ox: o * 0.4, delay: Math.abs(o) / 60 }); fxBodyZap(F, 8, 26, true); }]]
};

// ---------- 变身后：分量 ----------
FXM.gold_m1 = {   // 蛮牛冲撞：人裹在一头金牛里往前撞，地板一路掀起来；撞上以后金牛穿过对手继续冲出去
  cues: [[1, (F, M) => { fxShade(F.x, F.y - 110, 260, 0.45, 18); fxFoot(F, -1, 6); fxFloorLight(F.x, 170, RGB.gold, 0.6, 14); const ser = F.actSerial, d = F.face; M.m.b = fxSpirit('bull', 'gold', () => [F.x + d * 34, GROUND - 146 - (F.actF > 6 ? Math.abs(Math.sin(F.actF * 0.7)) * 12 : 0), 322, F.actF > 6 ? 0.05 * Math.sin(F.actF * 0.7) : 0.10, 0.2], 90, { face: d, in: 6, out: 10, echo: 2, step(o) { if (F.actSerial !== ser || F.rushHit || F.actF > 27) { if (!o.off) { o.off = 1; o.dead = true; const x0 = F.x + d * 34, hit = F.rushHit; fxSpirit('bull', 'gold', t => [x0 + d * (hit ? 300 : 90) * uOut(t / 16), GROUND - 146, 322 + (hit ? t * 2 : 0), 0, hit && t < 6 ? 0.8 : 0], hit ? 26 : 16, { face: d, in: 0, out: hit ? 20 : 14, echo: 3 }); } } } }); }],
    [6, F => { const d = F.face; fxCrack(F.x, 80, RGB.gold, { n: 8 }); fxPuff(F.x, GROUND - 2, 12, { dir: A0(F) + Math.PI, spread: 0.35, sp: 3 }); fxRocks(F.x - d * 10, GROUND, 8, { sp: 0.4, lit: [255, 214, 140] }); }]],
  run(F, M, f) { const m = M.m; if (f >= 6 && f < 27 && !F.rushHit && (m.n || 0) < (f - 5) / 3) { m.n = (m.n || 0) + 1; const x = F.x + F.face * 20; fxSlabs(x, 66, 5, [255, 206, 120], { life: 44, seed: f }); fxPuff(x - F.face * 30, GROUND - 2, 4, { dir: A0(F) + Math.PI, spread: 0.6, sp: 2, sz: 1.3 }); fxRocks(x, GROUND, 5, { sp: 0.45, lit: [255, 214, 140] }); fxGroundZap(x, 90, 1, -F.face, true, 8); } }
};
FXM.gold_m2 = {   // 熊抱背摔：身后立起一头巨熊，两只熊掌合上来，抱着人一起往后砸出一个坑
  cues: [[1, (F, M) => { const ser = F.actSerial, d = F.face; fxShade(F.x, F.y - 160, 340, 0.6, 30); fxFloorLight(F.x, 200, RGB.gold, 0.6, 20); fxPuff(F.x, GROUND - 2, 8, { dir: -Math.PI / 2, spread: 1.2, sp: 1.5 }); const st = {}; M.m.st = st;
      M.m.b = fxSpirit(() => F.hugF >= 0 && F.actSerial === ser ? 'bear2' : 'bear', 'gold', t => { const r = uOut(t / 7), k = st.k || 0; return [(st.x === undefined ? F.x - d * 26 : st.x) - d * 120 * k, GROUND - 205 * r + 110 * k * k + (1 - r) * 60, 460, -0.8 * k, st.h || 0]; }, 60, { face: d, in: 5, out: 12, clip: GROUND + 8, step(o, dt) { if (F.actSerial === ser && F.hugF >= 0) { st.g = (st.g || 0) + dt; if (st.x === undefined) st.x = F.x - d * 26; st.h = Math.max(0, 1 - st.g / 6); st.k = uIn(clamp((st.g - 4) / 10, 0, 1)); if (st.g > 12 && !st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 10); } } else if (F.actSerial !== ser || F.actF > 16) { if (!st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 12); } } } }); }],
    [7, F => { fxPuff(F.x, GROUND - 2, 8, { dir: A0(F) + Math.PI, spread: 0.3, sp: 2.4 }); }]],
  run(F, M, f) { const m = M.m; if (F.hugF >= 0 && !m.g) { m.g = 1; fxTrail(F, G => fxPt(G.opp, 'hip'), 'gold', 22, F.hugF + GTH.slam, { life: 15, z: 0 }); fxBodyZap(F.opp, 5, 16, true); } if (F.hugF >= 0 && f >= F.hugF + GTH.slam && !m.s) { m.s = 1; const x = F.x - F.face * 104; fxSlam(x, 1.35, true); spDust(x, 340, 36, 0.85); spFloat(x, 230, 16, RGB.gold, 46); } }
};
FXM.gold_m3 = {   // 震地踏：抬脚时碎石先浮起来，一脚下去群山拔地而起（往前走的那排山在 Quake 里画）
  cues: [[1, F => { const x = F.x + F.face * 30; spFloat(x, 130, 14, RGB.gold, 26); fxGather(() => fxPt(F, 'ftF'), 130, 18, 12, '255,214,140'); fxShade(x, F.y - 90, 280, 0.5, 26); fxFloorLight(x, 200, RGB.gold, 0.6, 20); }],
    [13, F => fxTrail(F, 'ftF', 'gold', 18, 16, { life: 10 })], [14, F => { const x = F.x + F.face * 40; fxSlam(x, 1.1, true); spDust(x, 240, 30, 0.8); }]]
};
// 重东西砸地：尘土贴着地往两边喷出去，中间留空，不挡人
const spDust = (x, w, life, a) => { for (const d of [-1, 1]) fxBurst(x + d * w * 0.42, GROUND - w * 0.10, w * 0.92, d > 0 ? -0.22 : Math.PI + 0.22, life, { tint: 'dust', a, up: 0.5 }); };
const spPeak = (x, h, life, o = {}) => fxSpirit('mount', 'rock', t => { const up = uOut(t / 5) * (1 - uIn((t - life + 12) / 12)); return [x, GROUND - h * 0.10 + h * 0.64 * (1 - up), h, 0, Math.max(0, 1 - t / 6)]; }, life, Object.assign({ in: 0, out: 8, clip: GROUND + 6, face: Math.random() < 0.5 ? 1 : -1 }, o));
FXM.gold_md1 = {   // 擎天上勾：脚下的地裂开，一只巨大的石拳跟着他一起顶上天
  cues: [[1, (F, M) => { fxZap(M, 'hdF', 1.5); fxShade(F.x, F.y - 160, 340, 0.6, 26); }], [2, F => { const d = F.face, x = F.x + d * 118; fxSpirit('fist', 'rock', t => [x + d * t * 0.8, GROUND + 200 - 456 * uOut(t / 6) + Math.max(0, t - 22) * 4, 520, 0.04, t < 7 ? 0.7 : 0], 40, { face: d, in: 1, out: 18, clip: GROUND + 8, echo: 2 }); }],
    [3, F => { const x = F.x + F.face * 34; fxCrack(x, 130, RGB.gold, { n: 12 }); fxSlabs(x, 110, 9, [255, 214, 140]); fxGroundRing(x, 280, 17, '255,236,206', 0.9); for (const d of [0, Math.PI]) fxPuff(x, GROUND - 2, 8, { dir: d, spread: 0.35, sp: 2.8 }); spDust(x, 260, 32, 0.8); fxRocks(x, GROUND, 18, { sp: 0.7, lit: [255, 214, 140] }); fxTrail(F, 'hdF', 'gold', 20, 20, { life: 15 }); fxFloorLight(x, 280, RGB.gold, 0.9, 26); }]], run(F, M, f) { if (F.landF < 0 && f < 24) fxZap(M, 'hdF', 1.2); }
};
FXM.gold_md2 = {   // 金刚硬气功：一口金钟从天上罩下来，嗡嗡地响
  cues: [[1, (F, M) => { const ser = F.actSerial, st = M.m.st = {}; fxShade(F.x, F.y - 130, 260, 0.5, 30); fxFloorLight(F.x, 190, RGB.gold, 0.8, 34); for (const z of [0, 1]) { const q = fxSpirit('bell', 'gold', t => [F.x, F.y - 142 - 130 * Math.pow(1 - Math.min(1, t / 4), 2) + 2, 350, 0.012 * Math.sin(t * 1.4), 0.25 * Math.max(0, Math.sin(t * 0.4))], 40, { z, in: 3, out: 9, a: z ? 0.34 : 1, zap: z, halo: z ? 0 : 1, thin: z, body: !z, front: false, step(o) { if (F.actSerial !== ser && !o.off) { o.off = 1; if (F.actName === 'gold_md2c') o.dead = true; else o.life = Math.min(o.life, o.t + 9); } } }); } fxPuff(F.x, GROUND - 2, 6, { dir: 0, spread: 0.3, sp: 1.6 }); fxPuff(F.x, GROUND - 2, 6, { dir: Math.PI, spread: 0.3, sp: 1.6 }); }], [5, F => { fxCrack(F.x, 90, RGB.gold, { n: 8 }); fxGroundRing(F.x, 190, 15, '255,226,170', 0.9); fxRocks(F.x, GROUND, 8, { sp: 0.35, lit: [255, 214, 140] }); }]]
};
FXM.gold_md2c = {   // 当——金钟震开，一只金拳轰出去
  cues: [[0, (F, M) => { fxZap(M, 'hdF', 1.6); const y = F.y - 142, x = F.x; fxShade(x, y, 420, 0.7, 24); fxSpirit('bell', 'gold', t => [x, y, 350 * (1 + 0.42 * uOut(t / 14)), 0.05 * Math.sin(t * 1.6), Math.max(0, 1.6 - t * 0.2)], 24, { in: 0, out: 20, z: 0 }); for (let i = 0; i < 4; i++) fxRingPop(x, y, 0, 110, 260 + i * 50, 15 + i * 2, '255,220,150', 9 - i * 1.5, 0, 1, 0.7).t = -i * 2.4; spFlash(x + F.face * 50, y, 190, true, 11); fxTrail(F, 'hdF', 'gold', 18, 8, { life: 12 }); }],
    [3, F => { const q = LP(F, 40, 150), d = F.face; fxSpirit('fist', 'gold', t => [q[0] + d * 230 * uOut(t / 6) + d * t * 2, q[1] - 10, 410, 1.5, t < 7 ? 0.8 : 0], 34, { face: d, in: 1, out: 17, echo: 3 }); spDust(q[0] + d * 60, 230, 26, 0.6); fxRingPop(q[0] + d * 80, q[1], A0(F), 16, 130, 11, '255,240,214', 9, 0); fxFoot(F, -1, 10); fxFloorLight(q[0], 260, RGB.gold, 0.8, 18); }]]
};
FXM.gold_ma2 = {   // 泰山压顶：头顶真的压着一座山下来，砸到地上山崩成尘土
  cues: [[1, (F, M) => { const ser = F.actSerial, st = M.m.st = {}, d = F.face; fxShade(F.x, F.y - 160, 420, 0.6, 26); M.m.b = fxSpirit('mount', 'rock', () => [st.x === undefined ? F.x - d * 10 : st.x, st.y === undefined ? F.y - 232 : st.y, 400, 0.03 * Math.sin(FX.T * 0.3), st.h || 0], 90, { face: d, in: 8, out: 12, echo: 2, clip: GROUND + 10, step(o, dt) { if (F.landF >= 0 && st.y === undefined) { st.x = F.x + d * 20; st.y = GROUND - 210; } if (st.y !== undefined) { st.g = (st.g || 0) + dt; st.y = Math.min(GROUND - 60, st.y + 46 * dt); st.h = Math.max(0, 1.5 - st.g * 0.2); if (!st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 16); } } else if (F.actSerial !== ser && !st.end) { st.end = 1; o.life = Math.min(o.life, o.t + 12); } } }); }],
    [8, F => { for (const [dx, w] of [[-60, 22], [50, 22]]) fxTrail(F, G => [G.x + dx, G.y - 170], 'air', w, 60, { z: 0, life: 13 }); }]],
  run(F, M) { if (F.landF >= 0 && !M.m.land) { M.m.land = 1; const x = F.x + F.face * 16; fxSlam(x, 1.5, true); spDust(x, 420, 42, 0.9); spFloat(x, 280, 20, RGB.gold, 54); for (const d of [-1, 1]) for (let i = 1; i < 3; i++) spPeak(x + d * (110 + i * 74), 170 - i * 30, 30, { delay: 2 + i * 3 }); } }
};
