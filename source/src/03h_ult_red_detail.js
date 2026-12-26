// 焚天隆 · 拽下夕阳：第六版加的细节（只画画面，不碰对战状态；低画质每样减半或不画）。用户 12-26：「再加入一点细节」
// 心跳：声音里太阳跳一下（make_sfx_sun2.py 的 pa、fq），画面上太阳也鼓一下、地上的碎瓦跟着蹦一下，同一格
const RD_BEAT = [93, 117, 130, 139.5, 146, 487, 498.5], rdBeat = T => { let v = 0; for (const b of RD_BEAT) { const e = T - b; if (e >= 0 && e < 16) v += Math.min(1, (e + 1) / 2) * Math.exp(-e / 3.6); const g = e - 5; if (g >= 0 && g < 12) v += 0.55 * Math.exp(-g / 3.2); } return Math.min(1, v); };
const rdSun = (S, T) => { const b = rdBeat(T); return b < 0.02 ? S : Object.assign({}, S, { r: S.r * (1 + 0.045 * b) }); };
function rdPulse(ctx, S, T) { const b = rdBeat(T); if (b > 0.02 && T < 160) uGlow(ctx, S.x, S.y, S.r * 1.75 + 30, '255,196,110', 0.46 * b); }
// 人在地上的影子：太阳在哪边，影子就往另一边拖；太阳升到头顶，影子缩短、变深，像被压在脚下
function rdShadow(ctx, S, C, M, a) {
  if (a <= 0.02 || M.y < glPj(C, 0, GROUND - 60, 0)[1]) return; const g = glPj(C, 0, GROUND, 0), y = g[1] + 5 * M.s, x = M.hip[0], el = clamp((y - S.y) / 620, 0.06, 1), dx = clamp((x - S.x) / 420, -1.3, 1.3), L = (90 + 330 * (1 - el)) * M.s * dx, w = 34 * M.s, dy = 26 * M.s;
  ctx.save(); const q = ctx.createLinearGradient(x, 0, x + (Math.abs(L) < 60 ? 60 * Math.sign(L || 1) : L), 0); q.addColorStop(0, `rgba(18,4,10,${0.62 * a})`); q.addColorStop(0.55, `rgba(18,4,10,${0.34 * a})`); q.addColorStop(1, 'rgba(18,4,10,0)'); ctx.fillStyle = q;
  ctx.beginPath(); ctx.moveTo(x - w, y - 5 * M.s); ctx.quadraticCurveTo(x + L * 0.5, y - 9 * M.s + dy * 0.3, x + L, y + dy * 0.55 - 15 * M.s); ctx.quadraticCurveTo(x + L * 1.12, y + dy * 0.8, x + L, y + dy); ctx.quadraticCurveTo(x + L * 0.5, y + dy * 0.8, x + w, y + 8 * M.s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(14,3,8,${0.5 * a})`; ctx.beginPath(); ctx.ellipse(x, y + 1, (54 + 30 * el) * M.s, 9 * M.s, 0, 0, TAU); ctx.fill(); ctx.restore();
}
function rdHop(ctx, C, T) {   // 太阳每跳一下，地上的碎瓦、小石子就被震起来一点
  let e = -1, k = 0; RD_BEAT.forEach((b, i) => { if (i < 5 && T >= b && T < b + 15) { e = T - b; k = i; } }); if (e < 0) return; const n = lite() ? 8 : 20, P0 = [new Path2D(), new Path2D()];
  for (let i = 0; i < n; i++) { const h = j => uHash(i * 4.3 + j + k * 17), v = (2.2 + 3.6 * h(1)) * (0.7 + 0.14 * k), y = v * e - 0.5 * e * e; if (y < 0) continue; const p = glPj(C, C.x + (h(2) - 0.5) * 1500, GROUND + 4 + 26 * h(3) - y, 0), s = (3 + 6 * h(4)) * p[2], a = i + e * (h(5) - 0.5) * 0.5, c = Math.cos(a) * s, d = Math.sin(a) * s; P0[0].moveTo(p[0] - c, p[1] - d); P0[0].lineTo(p[0] + d * 0.55, p[1] - c * 0.55); P0[0].lineTo(p[0] + c, p[1] + d); P0[0].lineTo(p[0] - d * 0.4, p[1] + c * 0.4); P0[0].closePath(); P0[1].moveTo(p[0] - c, p[1] - d); P0[1].lineTo(p[0] + d * 0.55, p[1] - c * 0.55); P0[1].lineTo(p[0] + c, p[1] + d); }
  ctx.save(); ctx.fillStyle = '#2c1012'; ctx.fill(P0[0]); ctx.strokeStyle = '#ffa050'; ctx.lineWidth = 1.2; ctx.stroke(P0[1]); ctx.restore();
}
// 每一拳的力气顺着裂缝往外跑：一圈亮光在壳底下推出去，只从缝里透出来
function rdSeam(ctx, S, a, t) {
  if (t < 234 || t > 470) return; const ca = Math.cos(a), sa = Math.sin(a), k = S.r; let m = 0; const q = lite() ? 1 : 2; const HU = t > 451 ? [[0.1, 0.3, 452, 1]] : RC_HU;
  for (let i = HU.length - 1; i >= 0 && m < q; i--) { const [hx, hy, T, w] = HU[i], e = t - T, life = w >= 1 ? 20 : i < 3 ? 14 : 9; if (e < 0) continue; if (e > life) break; m++; const x = S.x + (hx * ca - hy * sa) * k, y = S.y + (hx * sa + hy * ca) * k, r = (0.14 + (w >= 1 ? 1.35 : 0.95) * uOut(e / life)) * k, al = (0.55 + 0.45 * w) * (1 - e / life); ctx.save(); ctx.beginPath(); ctx.arc(S.x, S.y, k * 0.99, 0, TAU); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r); g.addColorStop(0, 'rgba(255,190,90,0)'); g.addColorStop(0.36, `rgba(255,190,100,${0.35 * al})`); g.addColorStop(0.6, `rgba(255,238,196,${0.85 * al})`); g.addColorStop(0.8, `rgba(255,190,100,${0.35 * al})`); g.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
}
// 打下来的碎壳：就是太阳壳上的石块缩小了，朝四周和镜头飞。near 的从两个人外面开始飞，不挡脸
function rdChips(ctx, F, T, C, near) {
  const low = lite(), B = rcShellMake(), hd = near ? [rcSelf(F, C.w, C).sh, glPj(C, ...rcFoe(C.w).slice(0, 2), 0)] : null; ctx.save(); const m0 = ctx.getTransform();
  RC_HIT.forEach((h, i) => { const e = T - h[0], big = i < 3 || i === 19, life = big ? 30 : 20; if (e < 0 || e > life) return; const p = rcTip(F, i, C), s = C.Z / 1.7, n = Math.round((near ? (big ? 5 : 2) : big ? 12 : 6) * (low ? 0.5 : 1)) * (i === 19 ? 2 : 1);
    for (let j = 0; j < n; j++) { const u = m => uHash(i * 13.7 + j * 5.9 + m + (near ? 300 : 0)), an = near ? (u(1) > 0.5 ? 0.45 : Math.PI - 0.45) + (u(2) - 0.5) * 1.2 : u(1) * TAU, v = (near ? 24 + 20 * u(3) : 9 + 17 * u(3)) * s, d = (near ? 210 : 40) * s + v * e, x = p[0] + Math.cos(an) * d, y = p[1] + Math.sin(an) * d + 0.45 * e * e * s, w = (near ? 34 + 60 * u(4) * u(4) : 14 + 30 * u(4) * u(4)) * s * (1 + e * (near ? 0.05 : 0.015)) * (1 - uSpan(e, life - 7, life)); if (w < 3 || x < -VX - 60 || x > W + VX + 60 || y > H + 60 || y < -80 || near && hd.some(q => Math.hypot(q[0] - x, q[1] - 40 * s - y) < 130 * s + w)) continue;
      ctx.translate(x, y); ctx.rotate(u(5) * 6 + e * (u(6) - 0.5) * 0.7); ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(e * (0.12 + 0.2 * u(7)) + j))); ctx.drawImage(B.P[(i * 7 + j * 3) % B.P.length].c, -w / 2, -w / 2, w, w); ctx.setTransform(m0); } }); ctx.restore();
}
// 最后一拳碰到的那六格：全黑里只有拳头那一点光，照出太阳满身的裂缝和熔岩，越远越暗；光从拳头底下一条条漏出来，一格比一格长
function rdBlack(ctx, F, S, a, t, M, T) {
  const X = M.hF[0], Y = M.hF[1], e = T - RC_T.hit, g0 = uOut((e + 2) / 7), R = 330 + 260 * g0; ctx.save(); ctx.fillStyle = '#040103'; ctx.fillRect(-VX - 300, -300, VW + 600, H + 600);
  ctx.save(); ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, TAU); ctx.clip(); ctx.drawImage(rsBall(510, 0), S.x - S.r, S.y - S.r, S.r * 2, S.r * 2); rcShell(ctx, S, a, t, 2);
  ctx.globalCompositeOperation = 'multiply'; const d = ctx.createRadialGradient(X, Y, 0, X, Y, R); d.addColorStop(0, '#ffffff'); d.addColorStop(0.3, '#ffd9a8'); d.addColorStop(0.55, '#b04a22'); d.addColorStop(0.8, '#3c0e0a'); d.addColorStop(1, '#0a0204'); ctx.fillStyle = d; ctx.fillRect(-VX - 300, -300, VW + 600, H + 600); ctx.restore();
  uRays(ctx, X, Y, 40, 520 + 460 * g0, 7, '255,136,48', 0.95, 18); uRays(ctx, X, Y, 20, 330 + 200 * g0, 31, '255,240,206', 0.9, 12); ctx.restore(); uGlow(ctx, X, Y, 300, '255,140,50', 0.8); uGlow(ctx, X, Y, 120, '255,250,232', 1);
}
// 太阳爆开以后，大块的壳一块块掉回场上：哪一格落地，声音里就「咚」哪一下（make_sfx_sun2.py 的 fx 最后几下）
const RD_FALL = [[600, -205, 0.17, 3], [619, 735, 0.24, 11], [631, 985, 0.2, 20], [650, -420, 0.15, 33]];
function rdFall(ctx, C, T) {
  if (T < 570 || T > RC_T.back) return; const B = rcShellMake(), a0 = 1 - uSpan(T, 656, 674); if (a0 <= 0) return;
  RD_FALL.forEach(([t0, x, sz, j], i) => { if (lite() && i === 3) return; const e = T - t0; if (e < -30) return; const p = B.P[j % B.P.length], g = glPj(C, x, GROUND + 6, 0), f = Math.min(0, e), h = -f * 34 + (e > 0 && e < 9 ? 1.4 * e * (9 - e) * 0.5 : 0), px = g[0] - f * (i & 1 ? 7 : -7), py = g[1] - h * g[2], w = p.w / B.S * 560 * sz * 3.2 * g[2], hot = e < 0 ? 1 : Math.exp(-e / 26);
    if (e < 0) { for (let q = 0; q < (lite() ? 1 : 3); q++) uFlame(ctx, px + (i & 1 ? 1 : -1) * q * 5, py - q * 24 * g[2], (110 + 34 * q) * g[2], T * 0.8 + q * 4 + i * 7, { rot: i & 1 ? 0.2 : -0.2, wide: 0.9, a: 0.85 - 0.2 * q, flip: q & 1 }); }
    else { ctx.save(); ctx.globalAlpha = 0.5 * a0; ctx.fillStyle = '#0c0306'; ctx.beginPath(); ctx.ellipse(g[0], g[1] + 3, w * 0.5, w * 0.09, 0, 0, TAU); ctx.fill(); ctx.restore(); uGlow(ctx, g[0], g[1], w * 1.1, '255,120,40', 0.75 * hot * a0, 0.3); if (e < 26) { const z = -RS_F / C.z; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-C.x, -C.y); uRocks(ctx, x, GROUND, lite() ? 5 : 11, 60 + i, e * 1.6, { sp: 0.55, sz: 0.8 }); if (e < 18) uRing(ctx, x, GROUND + 6, 16 + 150 * uOut(e / 18), 7 * (1 - e / 18), '255,150,70', 0.7 * (1 - e / 18)); ctx.restore(); } }
    ctx.save(); ctx.globalAlpha = a0; ctx.translate(px, py - w * 0.16); ctx.rotate(e < 0 ? i + e * 0.13 : i * 0.7); ctx.scale(1, e < 0 ? 0.8 : 0.62); ctx.drawImage(p.c, -w / 2, -w / 2, w, w); ctx.restore(); });
}
function rdSmoke(ctx, M, T) {   // 收招以后拳套还冒着烟
  const a = uSpan(T, 598, 612) * (1 - uSpan(T, 650, 672)), sm = a > 0 && gpkPuffT('rgba(92,58,52,0.9)'); if (!sm) return; const n = lite() ? 3 : 6; for (let i = 0; i < n; i++) { const u = ((T * 0.022 + i / n) % 1), x = M.hF[0] + Math.sin(u * 5 + i) * 9 * M.s * u, y = M.hF[1] - 12 * M.s - 96 * u * M.s; gpkPuff(ctx, sm, i, x, y, (9 + 26 * u) * M.s, 0.42 * a * Math.min(1, u * 5) * (1 - u), i + u * 2); }
}
// 冲击把头顶的云推开：一圈暗云往外退，中间透出亮的天
function rdCloud(ctx, x, y, e, n) {
  if (e < 0 || e > n) return; const u = uOut(e / n), r = 160 + 1250 * u, a = Math.min(1, e / 3) * (1 - uSpan(e, n * 0.45, n)); ctx.save(); const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, `rgba(255,190,104,${0.42 * a})`); g.addColorStop(0.5, `rgba(255,140,64,${0.2 * a})`); g.addColorStop(0.64, 'rgba(120,30,20,0)'); g.addColorStop(0.82, `rgba(62,12,14,${0.5 * a})`); g.addColorStop(1, 'rgba(60,10,12,0)'); ctx.fillStyle = g; ctx.translate(0, y); ctx.scale(1, 0.62); ctx.translate(0, -y); ctx.fillRect(-VX - 300, y - r, VW + 600, r * 2); ctx.restore();
}
