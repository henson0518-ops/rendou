// 焚天隆 · 拽下夕阳：太阳的外壳。挨打的地方先烧成一层厚厚的焦壳，再一块块裂开、翘起、错位、掉下来，缝里透出熔岩，掉光了露出白热的核心
// 每一块什么时候裂、什么时候掉，只由连打的时间表（RC_HIT）算出来，不存状态。坐标以太阳中心为 0、半径为 1
const RC_HU = (() => { let x = 17, y = 92; return RC_HIT.map(h => { const p = [x / 560, y / 560, h[0], h[5]]; x = h[6]; y = h[7]; return p; }); })();   // 每一拳打在太阳的哪里
let RC_SH = null;
function rcShellMake() {
  const low = lite(); if (RC_SH && RC_SH.low === low) return RC_SH; const n = low ? 46 : 84, G = [], P0 = [];
  for (let i = 0; i < n; i++) { const z = 1 - (i + 0.5) / n, a = i * 2.39996 + 0.7 * (uHash(i) - 0.5), r = Math.sqrt(1 - z * z) * (1 + 0.05 * (uHash(i * 3) - 0.5)); G.push([Math.cos(a) * r + 0.05 * (uHash(i * 5) - 0.5), Math.sin(a) * r + 0.05 * (uHash(i * 7) - 0.5)]); }   // 均匀铺在半个球面上，压平以后边上自然变窄
  for (let i = 0; i < n; i++) {   // 每一块：离它最近的那片地方，再裁到圆里
    let poly = []; for (let j = 0; j < 28; j++) { const a = j / 28 * TAU; poly.push([Math.cos(a) * 1.004, Math.sin(a) * 1.004]); } const [x, y] = G[i];
    for (let j = 0; j < n && poly.length; j++) { if (j === i) continue; const nx = G[j][0] - x, ny = G[j][1] - y, c = (nx * (G[j][0] + x) + ny * (G[j][1] + y)) / 2, out = [], d = p => p[0] * nx + p[1] * ny - c; if (nx * nx + ny * ny > 0.5) continue; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], da = d(a), db = d(b); if (da <= 0) out.push(a); if (da * db < 0) { const u = da / (da - db); out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); } } poly = out; }
    if (poly.length < 3) continue; const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length, E = [];   // 边敲得参差不齐
    poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 0.045)); for (let q = 0; q < m; q++) { const u = q / m, w = q ? 0.013 : 0.006, px = lerp(a[0], b[0], u) - cx, py = lerp(a[1], b[1], u) - cy, s = Math.max(0.6, 1 - w * (0.4 + 1.6 * uHash(i * 31 + k * 7 + q * 3)) / Math.max(0.03, Math.hypot(px, py)) * 1.6); E.push([px * s, py * s]); } });
    const R = Math.max(...E.map(p => Math.hypot(p[0], p[1]))); P0.push({ i, x: cx, y: cy, E, R });
  }
  // 什么时候结壳、每一拳受多少力、什么时候掉
  for (const p of P0) { p.on = 1e9; p.F = []; let sum = 0; p.off = 540; for (const [hx, hy, T, w] of RC_HU) { const last = T === RC_HIT[19][0], d = Math.hypot(p.x - hx, p.y - hy), f = (last ? 2.2 : w) * Math.exp(-Math.pow(d / (last ? 0.62 : 0.2), 2)); p.on = Math.min(p.on, T + d * 58 + 3 * uHash(p.i)); if (f > 0.02) { p.F.push([T + d * 5, f, (p.x - hx) / (d + 0.05), (p.y - hy) / (d + 0.05)]); sum += f; if (sum > 1.15 + 0.75 * uHash(p.i * 9) && p.off > 530) p.off = T + d * (last ? 26 : 8) + 1; } } if (p.off > 530) p.off = uHash(p.i * 13) < 0.3 ? 452 + 6 * uHash(p.i) : 538 + 3 * uHash(p.i); }
  // 每一块画成一张小图：上面是焦黑的壳，下面露出一截厚边，厚边底下被熔岩照红
  const S = low ? 300 : 560, th = 0.022, fil = rsIm('fil'), mk = w => { const c = document.createElement('canvas'); c.width = c.height = w; return c; };
  for (const p of P0) { const w = p.w = Math.ceil((p.R + th + 0.012) * 2 * S) + 4, C = p.c = mk(w), g = C.getContext('2d'), path = (k, dy) => { g.beginPath(); p.E.forEach((e, j) => j ? g.lineTo(e[0] * S * k, e[1] * S * k + dy * S) : g.moveTo(e[0] * S * k, e[1] * S * k + dy * S)); g.closePath(); }; g.save(); g.translate(w / 2, w / 2); g.lineJoin = 'round';
    g.globalAlpha = 0.5; g.fillStyle = '#ff6a14'; path(1.03, th * 1.15); g.fill(); g.globalAlpha = 1; for (const [k, c] of [[1, '#c8380c'], [0.75, '#6a1a0a'], [0.5, '#2c0a08']]) { g.fillStyle = c; path(1, th * k); g.fill(); }
    const v = uHash(p.i * 17), q = g.createLinearGradient(-p.R * S * 0.6, -p.R * S, p.R * S * 0.5, p.R * S); q.addColorStop(0, v > 0.5 ? '#6a2416' : '#541a12'); q.addColorStop(0.45, '#34100d'); q.addColorStop(1, '#180707'); path(1, 0); g.fillStyle = q; g.fill(); g.save(); g.clip(); if (fil) { g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.85; const z = 0.9 * S; g.drawImage(fil, -z / 2 - v * 60, -z / 2 - uHash(p.i * 5) * 60, z, z); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 0.55; for (let j = 0; j < 7; j++) { const h = m => uHash(p.i * 7 + j * 3.1 + m); g.fillStyle = h(1) > 0.5 ? '#0e0404' : '#7c2c18'; g.beginPath(); g.ellipse((h(2) - 0.5) * p.R * S * 1.4, (h(3) - 0.5) * p.R * S * 1.4, (3 + 13 * h(4)) * S / 560, (2 + 6 * h(5)) * S / 560, h(6) * 3, 0, TAU); g.fill(); }   // 坑坑洼洼
    g.globalAlpha = 0.85; path(1, 0); g.lineWidth = 0.016 * S; g.strokeStyle = '#120505'; g.stroke(); g.globalAlpha = 0.8; path(1, 0.007); g.lineWidth = 0.008 * S; g.strokeStyle = '#b8552a'; g.stroke(); g.restore(); g.restore(); }
  return (RC_SH = { low, P: P0, S });
}
const rcCore = t => uKey(t, [[190, 0], [234, 0.12], [305, 0.35], [357, 0.7], [368, 0.72], [374, 1], [470, 0.9], [500, 0.85], [538, 1.25]]);   // 里头多白热
function rcShell(ctx, S, a, t, off) {   // 画在太阳上面。off：1 只画掉下来的（可以盖在人前面），2 只画还挂着的壳，不画底下的熔岩
  if (t < 188 || S.r < 4) return; const B = rcShellMake(), k = S.r, z = 1 / B.S, ca = Math.cos(a), sa = Math.sin(a), bx = (VX + W / 2) + 80;
  if (!off) {   // 壳底下的熔岩：先是橙红，打得越狠越白
    const w = rcCore(t); ctx.save(); ctx.beginPath(); ctx.arc(S.x, S.y, k * 0.992, 0, TAU); ctx.clip(); const cx = S.x + (0.13 * ca - 0.13 * sa) * k, cy = S.y + (0.13 * sa + 0.13 * ca) * k, on = uSpan(t, 190, 206); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, k * 1.15); g.addColorStop(0, `rgba(255,${200 + 40 * Math.min(1, w) | 0},${90 + 130 * Math.min(1, w) | 0},${on * Math.min(1, 0.3 + 0.75 * w)})`); g.addColorStop(0.16 + 0.12 * w, `rgba(255,170,60,${on * (0.3 + 0.4 * Math.min(1, w))})`); g.addColorStop(0.6, `rgba(255,110,24,${on * 0.3})`); g.addColorStop(1, 'rgba(255,70,10,0)'); ctx.fillStyle = g; ctx.fillRect(S.x - k, S.y - k, k * 2, k * 2); ctx.restore(); rdSeam(ctx, S, a, t);
  }
  for (const p of B.P) {
    if (t < p.on) continue; const e = t - p.off; if (off === 1 ? e < 0 : e >= 0) continue; if (e > 70) continue;
    let ox = 0, oy = 0, up = 0, rot = 0, b = 0; for (const [T, f, dx, dy] of p.F) { const q = t - T; if (q < 0) continue; const j = Math.exp(-q / 4) * Math.cos(q * 0.8), s = uOut((q + 1) / 3); ox += dx * f * (0.034 * s + 0.05 * j); oy += dy * f * (0.034 * s + 0.05 * j); up += f * (0.05 * s + 0.16 * Math.exp(-q / 5)); rot += (uHash(p.i * 3 + T) - 0.5) * f * 0.34 * s; b += f * s; }
    let x = p.x + ox, y = p.y + oy, sc = (1 + up) * (1 - 0.045 * Math.min(1, b)), px = S.x + (x * ca - y * sa) * k, py = S.y + (x * sa + y * ca) * k;
    if (e >= 0) { const h = j => uHash(p.i * 5.3 + j), d = Math.hypot(p.x - 0.1, p.y - 0.12) + 0.05, big = p.off >= 536 ? 3.2 : p.off > 368 && p.off < 420 ? 1.8 : 1, vx = (p.x - 0.1) / d * (7 + 10 * h(1)) * big + (h(6) - 0.5) * 6, vy = (p.y - 0.12) / d * (5 + 8 * h(2)) * big - 5 * big, zs = k / 900; px += vx * e * zs; py += (vy * e + 0.85 * e * e) * zs; rot += e * (h(3) - 0.5) * 0.22; sc *= 1 + e * 0.012 * h(4); sc *= 1 - uIn(uSpan(e, 40, 70)); }
    const w = p.w * z * k * sc; if (px < W / 2 - bx - w || px > W / 2 + bx + w || py < -w - 60 || py > H + w + 60) continue; const tilt = e >= 0 ? 0.35 + 0.65 * Math.abs(Math.cos(e * (0.09 + 0.1 * uHash(p.i * 2)))) : 1 - 0.22 * Math.min(1, Math.max(0, b - 0.5));
    if (!lite() && t < 383 && b > 0.4 && e < 0) uGlow(ctx, px, py + w * 0.08, w * 0.62, '255,140,40', Math.min(0.6, 0.5 * b));
    ctx.save(); ctx.translate(px, py); ctx.rotate(a + rot); ctx.scale(1, tilt); ctx.drawImage(p.c, -w / 2, -w / 2, w, w); ctx.restore(); if (t - p.on < 7 && e < 0) uGlow(ctx, px, py, w * 0.6, '255,150,60', 0.8 * (1 - (t - p.on) / 7));   // 刚烧成壳的那几格还是红的
  }
}
