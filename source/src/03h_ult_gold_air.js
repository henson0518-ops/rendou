// 雷枪贯山 · 经过的地方有反应：窗、积水、瓦片、云里的隧道、云海上的沟，还有有主干有分叉的雷
// 都是画面：时间按 glT（片子第几格）走，不碰对战状态
// ---------- 有粗有细的雷：主干从粗到细，枝杈越岔越细，打完留一点余光 ----------
function glTrunk(ctx, x1, y1, x2, y2, seed, w, a, o = {}) {
  if (a <= 0.02) return; const L = [], rgb = o.rgb || '96,160,255', core = o.core || '#f4f9ff', low = lite();
  const add = (ax, ay, bx, by, s, w0, w1, lv, n) => { const P0 = uBoltPts(ax, ay, bx, by, s, o.amp || 0.36, lv); L.push([P0, w0, w1, s]); if (n <= 0) return; const len = Math.hypot(bx - ax, by - ay), m = low ? 2 : n + 2; for (let j = 0; j < m; j++) { const u = 0.14 + 0.72 * uHash(s + j * 3.3), i = Math.floor(P0.length * u), p = P0[i], q = P0[Math.min(P0.length - 1, i + 5)], g = Math.atan2(q[1] - p[1], q[0] - p[0]) + (uHash(s + j * 7.1) > 0.5 ? 1 : -1) * (0.35 + 0.6 * uHash(s + j * 5.9)), r = len * (0.16 + 0.26 * uHash(s + j * 5.7)) * (1 - 0.35 * u), wb = lerp(w0, w1, u) * 0.5; add(p[0], p[1], p[0] + Math.cos(g) * r, p[1] + Math.sin(g) * r, s + 11 + j * 17, wb, wb * 0.12, lv - 1, n - 1); } };
  add(x1, y1, x2, y2, seed, w, w * (o.end === undefined ? 0.28 : o.end), 6, o.br === undefined ? 2 : o.br);
  // 每一条都画成一片两头收尖的带子：外面两层光、里面一条芯，末端跟着收细，不会像断掉的管子
  const A = L.map(([P0, w0, w1, s], li) => { const n = P0.length, q = []; for (let i = 0; i < n; i++) { const p = P0[Math.max(0, i - 1)], r = P0[Math.min(n - 1, i + 1)], g = Math.atan2(r[1] - p[1], r[0] - p[0]) + Math.PI / 2, v = i / (n - 1), tp = Math.min(1, (1 - v) * (li ? 2.2 : 4)) * (o.free && !li ? Math.min(1, v * 5) : 1); q.push([P0[i][0], P0[i][1], Math.cos(g), Math.sin(g), lerp(w0, w1, v) * 0.5 * (0.55 + 0.9 * uHash(s + i * 1.7)) * tp, tp]); } return q; });
  const band = k => { ctx.beginPath(); for (const q of A) { q.forEach((p, i) => { const r = p[4] * k + 0.25 * p[5]; i ? ctx.lineTo(p[0] + p[2] * r, p[1] + p[3] * r) : ctx.moveTo(p[0] + p[2] * r, p[1] + p[3] * r); }); for (let i = q.length - 1; i >= 0; i--) { const p = q[i], r = p[4] * k + 0.25 * p[5]; ctx.lineTo(p[0] - p[2] * r, p[1] - p[3] * r); } ctx.closePath(); } ctx.fill(); };
  // 外面的光：主干一段一段叠软的光团（不描边，不会出现一层层硬边）；贴着芯那一层才是带子
  ctx.save(); ctx.globalCompositeOperation = o.op || 'lighter'; { const P0 = L[0][0], len = Math.hypot(x2 - x1, y2 - y1), gr = Math.max(16, w * 5.5), sp = flashSprite(rgb), m = Math.min(low ? 8 : 16, Math.max(3, Math.ceil(len / (gr * 0.55)))); for (let i = 0; i <= m; i++) { const v = i / m, k = P0[Math.min(P0.length - 1, Math.round(v * (P0.length - 1)))], e = lerp(1, Math.max(0.35, w > 0 ? L[0][2] / w : 1), v) * (o.free ? 0.35 + 0.65 * Math.min(1, v * 5) : 1) * (0.4 + 0.6 * Math.min(1, (1 - v) * 4)); ctx.globalAlpha = a * 0.34 * (0.5 + 0.5 * e); drawGlow(ctx, sp, k[0], k[1], gr * e); } }
  ctx.fillStyle = `rgb(${rgb})`; for (const [k, al] of [[4.4, 0.14], [2.4, 0.40]]) { ctx.globalAlpha = a * al; band(k); }
  if (!(o.after >= 1)) { ctx.globalAlpha = a * (1 - (o.after || 0)); ctx.fillStyle = core; band(1); } ctx.restore();
}
// ---------- 城里的窗：雷一下一下往下扯，一盏盏亮起来，又一盏盏灭掉 ----------
const GL_WIN = [[320, 65, 3], [320, 107, 3], [320, 149, 3], [320, 191, 3], [1295, 111, 3], [1295, 153, 3], [173, 224, 2], [241, 223, 1], [344, 254, 2], [456, 214, 2], [555, 223, 2], [626, 209, 2], [788, 238, 1], [879, 219, 1], [976, 228, 1], [1183, 230, 2], [1530, 211, 1]];
function glWin(ctx, U, a, t, x0) {
  if (t < GT.p[0] - 4 || t > 236 || a < 0.3) return; const z = U.c.z, L = U.c.x - (W / 2 + VX + 40) / z, R = U.c.x + (W / 2 + VX + 40) / z;
  for (let i = Math.floor((L + 180) / 1600); i * 1600 - 180 < R; i++) for (const [wx, wy, n] of GL_WIN) {
    const X = i * 1600 - 180 + (i & 1 ? 1600 - wx : wx), Y = 265 + wy; if (X < L || X > R) continue; const h = uHash(wx + i * 7.7), D = Math.abs(X - x0) / 26 * (0.8 + 0.4 * h); let lit = -9, off = 0;   // 从他那里往两边传开
    for (const q of [GT.p[0], GT.p[1], GT.p[2], GT.throw]) { const e = t - q - D * 0.5; if (e >= 0) lit = e; } if (lit >= 0) { off = uSpan(lit, 9 + 5 * h, 11 + 5 * h) * (1 - uSpan(lit, 26 + 14 * h, 30 + 14 * h)); if (t > GT.throw) off = Math.max(off, uSpan(lit, 6, 8)); }
    const w = n === 3 ? 34 : n === 2 ? 46 : 16; if (off > 0) { ctx.save(); ctx.globalAlpha = off * a; ctx.fillStyle = '#0e1440'; ctx.fillRect(X - w / 2 - 2, Y - 8, w + 4, 15); ctx.restore(); } if (lit >= 0 && lit < 12) uGlow(ctx, X, Y, 26 + w * 0.7, '255,196,96', a * 0.95 * (1 - lit / 12) * (uHash((t >> 1) + h * 90) > 0.25 ? 1 : 0.35));
  }
}
// ---------- 地上的积水：映着天上那根雷柱；拔枪的时候石子、瓦片浮起来 ----------
const GL_PUD = [[-250, 34, 96, 8], [-96, 22, 60, 6], [196, 30, 120, 9], [372, 18, 74, 6], [-420, 20, 84, 6], [560, 36, 110, 8]];
function glPud(ctx, t, x0) {
  const a = uSpan(t, 58, 80) * (1 - uSpan(t, 200, 226)); if (a <= 0) return; const L = Math.max(0.25, ...GT.p.map(q => t >= q ? 1 - (t - q) / 16 : 0), t >= GT.grip ? 0.85 - (t - GT.grip) / 14 : 0) * (0.75 + 0.25 * uHash(t >> 1)), sx = t < GT.p[2] ? GL_GX : null;
  for (const [i, [px, dy, w, h]] of GL_PUD.entries()) { const X = x0 + px, Y = GROUND + 12 + dy, wob = 1 + 0.05 * Math.sin(t * 0.4 + i); ctx.save(); ctx.globalAlpha = a; const pt = k => { ctx.beginPath(); for (let j = 0; j <= 20; j++) { const an = j / 20 * TAU, r = 0.82 + 0.26 * uHash(i * 9 + (j % 20)); const x = X + Math.cos(an) * w * r * k, y = Y + Math.sin(an) * h * r * k; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); };
    pt(1); ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#16245c'; ctx.fill(); ctx.save(); ctx.clip(); const g = ctx.createLinearGradient(0, Y - h, 0, Y + h); g.addColorStop(0, `rgba(120,168,255,${0.30 + 0.5 * L})`); g.addColorStop(0.6, 'rgba(40,70,160,0.25)'); g.addColorStop(1, 'rgba(120,168,255,0.22)'); ctx.fillStyle = g; ctx.fillRect(X - w * 1.2, Y - h * 1.2, w * 2.4, h * 2.4);
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#eaf3ff'; ctx.lineCap = 'round'; const cx = clamp((sx === null ? 0 : sx) - px, -w * 0.7, w * 0.7) * 0.75 + X; for (let j = 0; j < 5; j++) { const y = Y - h + (j + 0.5) / 5 * h * 2, l = (w * 0.10 + w * 0.16 * uHash(j + i * 5 + (t >> 1))) * wob; ctx.globalAlpha = a * L * (0.4 + 0.6 * uHash(j * 3 + (t >> 1) + i)); ctx.lineWidth = 1 + 1.6 * uHash(j + i); ctx.beginPath(); ctx.moveTo(cx - l + 6 * (uHash(j * 7 + (t >> 1)) - 0.5), y); ctx.lineTo(cx + l, y); ctx.stroke(); } ctx.restore();
    ctx.globalAlpha = a * (0.12 + 0.35 * L); ctx.strokeStyle = '#a9c8ff'; ctx.lineWidth = 1; pt(1); ctx.stroke(); ctx.restore(); }
}
function glFloat(ctx, t) {   // 浮起来的石子、碎瓦
  const a = uSpan(t, GT.grip - 6, GT.grip + 10), e = t - GT.p[2]; if (a <= 0 || e > 34) return; const n = lite() ? 12 : 26;
  for (let i = 0; i < n; i++) { const h = j => uHash(i * 7.9 + j + 40), X = -430 + 960 * h(1); if (Math.abs(X - 20) < 90) continue; const up = uEase(uSpan(t, GT.grip - 4 + 26 * h(2), GT.grip + 26 + 26 * h(2))), pl = GT.p.reduce((m, q) => { const d = t - q; return m + (d >= 0 && d < 16 ? Math.sin(d / 16 * Math.PI) * 26 : 0); }, 0), Y = GROUND + 26 * h(3) - up * (40 + 170 * h(4)) - pl * h(5) + 5 * Math.sin(t * 0.12 + i) + (e > 0 ? e * e * 0.42 : 0), x = X + (X > 0 ? 1 : -1) * Math.max(0, e) * 7 * h(6), z = 4 + 10 * h(7) * h(8); if (Y > GROUND + 30) continue;
    glTile(ctx, x, Y, z, i + t * 0.05 * (h(9) - 0.5) * 2, Math.cos(t * 0.09 * (0.5 + h(10)) + i), a, h(11) > 0.55); }
}
// 一片瓦 / 一块碎石：有厚度、上沿受光
function glTile(ctx, x, y, r, rot, fl, a, tile) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); const s = Math.max(0.22, Math.abs(fl)); ctx.scale(1, s);
  if (tile) { ctx.fillStyle = '#060a1c'; ctx.beginPath(); ctx.moveTo(-r, -r * 0.42 + 3 / s); ctx.quadraticCurveTo(0, -r * 0.95 + 3 / s, r, -r * 0.42 + 3 / s); ctx.lineTo(r, r * 0.7 + 3 / s); ctx.quadraticCurveTo(0, r * 0.15 + 3 / s, -r, r * 0.7 + 3 / s); ctx.fill(); ctx.fillStyle = fl > 0 ? '#22336c' : '#131d44'; ctx.beginPath(); ctx.moveTo(-r, -r * 0.42); ctx.quadraticCurveTo(0, -r * 0.95, r, -r * 0.42); ctx.lineTo(r, r * 0.7); ctx.quadraticCurveTo(0, r * 0.15, -r, r * 0.7); ctx.fill(); ctx.strokeStyle = '#a6c6ff'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-r, -r * 0.42); ctx.quadraticCurveTo(0, -r * 0.95, r, -r * 0.42); ctx.stroke(); }
  else { ctx.fillStyle = '#0a1028'; ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.lineTo(-r * 0.2, -r * 0.8); ctx.lineTo(r * 0.9, -r * 0.35); ctx.lineTo(r * 0.7, r * 0.6); ctx.lineTo(-r * 0.4, r * 0.75); ctx.fill(); ctx.fillStyle = '#4f6cb0'; ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.lineTo(-r * 0.2, -r * 0.8); ctx.lineTo(r * 0.9, -r * 0.35); ctx.lineTo(r * 0.05, -r * 0.12); ctx.fill(); }
  ctx.restore();
}
// ---------- 大屋顶：枪擦着屋脊过去，瓦一排排被掀起来 ----------
function glTiles(ctx, C, t, X, z, y, sc) {
  const T = glTip(t), tx = T[0] + 900; if (tx < X - 620 * sc || tx > X + 9000) return; const low = lite(), nu = low ? 9 : 17, nv = low ? 3 : 5;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const h = q => uHash(i * 3.7 + j * 19.3 + q + X), u = (i + 0.5) / nu * 2 - 1, v = (j + 0.4) / nv, ix = u * lerp(270, 420, Math.pow(v, 1.3)), iy = lerp(82, lerp(272, 196, u * u), v), wx = X + ix * 1.197 * sc, e = (tx - wx) / 330 - j * 0.55 - 1.1 * h(1); if (e < 0 || h(2) < 0.18) continue;
    const p = glPj(C, wx, y + iy * 1.197 * sc, z), s = p[2] * sc; if (p[0] > W + VX + 60 || p[0] < -VX - 900) continue;
    ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#04060f'; ctx.fillRect(p[0] - 13 * s, p[1] - 8 * s, 26 * s, 17 * s); ctx.restore(); if (e > 30) continue;   // 掀掉以后露出来的底
    const dx = (18 + 34 * h(3)) * e, dy = -(17 + 24 * h(4)) * e + 0.62 * e * e, q = glPj(C, wx + dx, y + iy * 1.197 * sc + dy, z - 40 * h(5) - 14 * e * h(6)); if (q[3] < 160) continue; glTile(ctx, q[0], q[1], 19 * q[2] * sc, e * 0.3 * (h(7) - 0.35), Math.cos(e * 0.5 * (0.5 + h(8))), Math.min(1, (30 - e) / 6), true);
  }
}
// ---------- 云里钻出来的一条隧道：四周一圈圈云壁，被枪上的雷照亮 ----------
function glTunnel(ctx, C, t, m, front) {
  if (m <= 0.02) return; const low = lite(), T = glTip(t), c0 = glPj(C, T[0] - 260 * Math.cos(T[2]), T[1] + 260 * Math.sin(T[2]), 0), A = glPj(C, T[0] - 500 * Math.cos(T[2]), T[1] + 500 * Math.sin(T[2]), 0), an = Math.atan2(c0[1] - A[1], c0[0] - A[0]), z = c0[2], sc = 1.32, op = uEase(uSpan(t, 262, 272)), run = T[0];
  ctx.save(); ctx.translate(c0[0], c0[1]); ctx.rotate(an); ctx.scale(sc, sc); ctx.translate(-W / 2, 0); const bk = (y, h, v, c, a, fl) => glCl(ctx, y, h, run * v, c, a, fl);
  if (!front) {
    bk(-560, 580, 0.16, 'deep', m, true); bk(-20, 580, 0.16, 'deep', m); uGlow(ctx, W / 2 + 60, 0, 700, '56,112,255', 0.75 * m, 0.34); uGlow(ctx, W / 2 + 200, 0, 360, '160,200,255', 0.55 * m, 0.4);   // 远处那面云壁，中间被枪照亮
    const R = lerp(60, 150, op) * z; for (const g of [-1, 1]) { const y = g < 0 ? -R - 430 : R, k = 1 + 0.03 * Math.sin(t * 0.5 + g); bk(y * k, 430, 0.42, 'night', m, g < 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const f = 0.35 + 0.5 * uHash((t >> 1) + g * 5); bk(y * k, 430, 0.42, 'lit', m * f * 0.7, g < 0); ctx.restore(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 0; i < (low ? 16 : 36); i++) { const h = j => uHash(i * 4.1 + j), v = 0.7 + 0.9 * h(1), x = W / 2 + 800 - ((run * v * 0.8 + h(2) * 2400) % 2400), y = (h(3) > 0.5 ? 1 : -1) * R * (0.7 + 1.1 * h(4)), l = 90 + 210 * h(5); ctx.globalAlpha = m * (0.12 + 0.34 * h(6)); ctx.strokeStyle = h(7) > 0.8 ? '#ffd690' : '#a9ccff'; ctx.lineWidth = 1 + 2.4 * h(8); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y * 0.97, x + l, y * 0.9); ctx.stroke(); } ctx.restore();   // 云壁上被带着往后跑的丝
    for (let i = 0; i < (low ? 2 : 4); i++) { const s = (t >> 1) * 1.7 + i * 9, g = i & 1 ? 1 : -1, x = W / 2 - 560 + 900 * uHash(s + 1); if (uHash(s) > 0.3) glTrunk(ctx, x, g * R * 1.25, x + 260 + 260 * uHash(s + 2), g * R * (1.0 + 0.8 * uHash(s + 3)), s, 7, m * 0.95, i ? { free: 1 } : { ...GL_AU, free: 1 }); }   // 云壁里窜的雷
  } else {   // 最靠近镜头的两片云边：压在画面上下，暗的，看得出是从洞里往外看
    for (const g of [-1, 1]) { const R = 262 - 10 * op; ctx.save(); ctx.globalAlpha = m; bk(g < 0 ? -R - 380 : R, 380, 0.95, 'near', m * 0.96, g < 0); ctx.restore(); }
  }
  ctx.restore();
}
// ---------- 云海上：枪贴着飞过去，犁出一条长沟 ----------
function glTrench(ctx, C, t) {
  const Y = glPath().deck, T = glTip(t), a = uSpan(t, 279, 290) * (1 - uSpan(t, GT.mt - 2, GT.mt + 10)) * uSpan(Y - C.y, 60, 240), dk = gpkPuffT('rgba(24,44,112,0.80)'); if (a <= 0 || !dk) return; const N = lite() ? 14 : 26, ST = 150, x0 = Math.floor((T[0] + 1700) / ST) * ST, E = [];
  for (let i = N - 1; i >= 0; i--) { const X = x0 - i * ST, u = clamp((T[0] + 1700 - X) / 3000, 0, 1), w = 20 + 210 * uOut(u), h = j => uHash(X * 0.013 + j), c = glPj(C, X, Y + 30, 0); if (c[3] < 260) continue; const al = a * Math.min(1, (c[3] - 260) / 260) * uSpan(u, 0, 0.12); E.push([c, w, X, u, al, h]); }
  E.sort((p, q) => q[0][3] - p[0][3]);
  for (const [c, w, X, u, al, h] of E) { ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, 0.5); gpkPuff(ctx, dk, X / ST & 3, 0, 0, w * 1.2 * c[2], al * 0.8, h(1) * 6); ctx.restore(); }   // 沟底
  { const q = E.filter(e => e[3] > 0.1), n = q.length; if (n > 4) for (let i = 0; i < 2; i++) { const s = (t >> 1) * 1.3 + i * 5, j = Math.floor(uHash(s) * (n - 4)), p = q[j][0], r = q[j + 3][0]; if (uHash(s + 3) > 0.35) glTrunk(ctx, p[0] + (uHash(s + 1) - 0.5) * 60 * p[2], p[1], r[0], r[1], s, 4 * Math.min(1.5, p[2]), a * 0.85, i ? { br: 1 } : { ...GL_AU, br: 1 }); } }   // 沟里还窜着的电
  for (const [, w, X, u, al, h] of E) for (const m of [1, -1]) { const up = Math.sin(Math.min(1, u * 1.35) * Math.PI) * (70 + 120 * h(3 + m)), p = glPj(C, X + 60 * h(5 + m), Y - 10 - up, m * (w + 15 + 50 * h(13 + m))); if (p[3] < 260) continue; glPuff(ctx, Math.floor(h(7 + m) * 4), p[0], p[1], (70 + 90 * u + 60 * h(9 + m)) * p[2], al * 0.9 * (1 - 0.6 * u), h(11 + m) * 6 + t * 0.01 * m); }   // 两边被翻起来的云浪
}
// ---------- 地上的裂缝：往下陷，近的那边露出石板的断面，里面有雷光，边上翘起碎石 ----------
function glCracks(ctx, x, y, R, seed, k, glow, a = 1) {
  if (k <= 0) return; const low = lite(), arms = [], arm = (x0, y0, a0, L, w, s, n) => { const P0 = []; let g = a0, px = x0, py = y0; for (let j = 0; j <= n; j++) { P0.push([px, py, w * Math.pow(1 - j / n, 1.3) * (0.35 + 1.2 * uHash(s + j)) + 0.4]); g += (uHash(s + j * 2.3 + 9) - 0.5) * 1.15; g += (a0 - g) * 0.35; px += Math.cos(g) * L / n; py += Math.sin(g) * L / n; } arms.push(P0); return P0; };
  for (let i = 0; i < 12; i++) { const a0 = i / 12 * TAU + (uHash(seed + i) - 0.5) * 0.5, L = R * (0.38 + 0.67 * uHash(seed + i * 3.1)) * k, m = arm(0, 0, a0, L, R * 0.040, seed + i * 5, 12); for (let q = 0; q < 2; q++) { const p = m[3 + Math.floor(uHash(seed + i * 7 + q) * 6)]; arm(p[0], p[1], a0 + (uHash(seed + i + q * 3) > 0.5 ? 0.8 : -0.8), L * (0.18 + 0.25 * uHash(seed + i * 2 + q)), p[2] * 0.6, seed + i * 11 + q * 29, 6); } }
  const SY = 0.24, band = (m, dy, ad = 0) => { ctx.beginPath(); for (const p of arms) { const U = [], V = []; for (let j = 0; j < p.length; j++) { const q = p[j], n = p[Math.min(j + 1, p.length - 1)], b = p[Math.max(0, j - 1)], t = Math.atan2(n[1] - b[1], n[0] - b[0]) + Math.PI / 2, r = q[2] * m + ad; U.push([q[0] + Math.cos(t) * r, (q[1] + Math.sin(t) * r) * SY + dy]); V.push([q[0] - Math.cos(t) * r, (q[1] - Math.sin(t) * r) * SY + dy]); } U.concat(V.reverse()).forEach((q, j) => j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); } ctx.fill(); };
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a; const A0 = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = A0 * Math.min(1, glow) * 0.22; ctx.fillStyle = '#4f94ff'; band(1.6, 0, 9); ctx.globalCompositeOperation = 'source-over';   // 光漏到旁边的地面
  ctx.globalAlpha = A0; ctx.fillStyle = '#7391d8'; band(1.42, 1.7, 0.6); ctx.fillStyle = '#26356e'; band(1.42, 0.6, 0.4); ctx.fillStyle = '#04060f'; band(1.2, -0.6);   // 石板边受光 → 断面 → 黑的缝
  if (glow > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = A0 * Math.min(1, glow) * 0.9; ctx.fillStyle = '#2f74ee'; band(0.75, 0.4); ctx.globalAlpha = A0 * Math.min(1, glow); ctx.fillStyle = '#ffe2a6'; band(0.26, 0.6); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = A0; for (let i = 0; i < (low ? 10 : 22); i++) { const p = arms[Math.floor(uHash(seed + i * 3.3) * arms.length)], q = p[Math.floor(uHash(seed + i * 5.1) * (p.length - 2)) + 1], z = (2 + 8 * uHash(seed + i * 7.9) * uHash(seed + i)) * Math.min(1, k * 1.2), rx = q[0] + (uHash(seed + i * 9) - 0.5) * 26, ry = q[1] * SY + (uHash(seed + i * 11) - 0.6) * 9; ctx.fillStyle = '#0c1330'; ctx.beginPath(); ctx.moveTo(rx - z, ry + z * 0.4); ctx.lineTo(rx - z * 0.4, ry - z * 0.7); ctx.lineTo(rx + z * 0.7, ry - z * 0.5); ctx.lineTo(rx + z, ry + z * 0.45); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#7f9fe0'; ctx.beginPath(); ctx.moveTo(rx - z * 0.4, ry - z * 0.7); ctx.lineTo(rx + z * 0.7, ry - z * 0.5); ctx.lineTo(rx + z * 0.2, ry - z * 0.05); ctx.lineTo(rx - z * 0.75, ry); ctx.closePath(); ctx.fill(); }   // 边上的碎石
  ctx.restore();
}
