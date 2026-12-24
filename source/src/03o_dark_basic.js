// ================= 暗黑汶帝 · 平A「拔刀斩」的画法 =================
// 小刀出手，影子接上去变成一把巨刀：每一下都看得见巨刀扫过去，留一弯紫黑的刀光，刀口一线白亮，尾巴收尖、很快散掉（照隆帝、安皇平A 的分量做：用户 12-23“不够帅、没力、怪”）
//   1 弓步横切  2 顺势转一圈往上撩  3 落身贴地扫脚  4 弹起来竖劈到地  5 落地回身两刀交叉
//   6 压低蓄满 → 转身横扫一整圈，巨刀穿过对手 → 滑成背对他的收势 → 「咔」收刀，伤口这时才炸开，刀路上裂一小道虚空，很快合上
// 前五下刀到就爆：打中、扣血、打歪、声音同一刻；对手每一下往不同的方向歪，一下比一下重
// 全部是画面：判定、扣血、硬直由 ACT.dark_n* 算好，这里只读对战状态。他一接技能 / 变身 / 奥义 / 被打断，剩下的几帧内淡掉
const dnHit = (F, ser, k) => F.hitSer === ser && F.hitAt >= ACT['dark_' + k].hitF;   // 这一招真的砍中了（戴口罩时影子补的那一刀落在下一招开头几帧，不算）
const dnIsN = F => F.state === 'action' && /^dark_n\d$/.test(F.actName || '');
// 一条极细的刀线：两头收尖，底下一道暗影让它在亮背景上也看得清。r0～r1 画出来的那一段（-1～1）
function dnLine(c, l, w, al, r0 = -1, r1 = 1) {
  if (al <= 0.01 || w < 0.05) return; const A = c.globalAlpha, m = (r0 + r1) / 2 * l, L = (r1 - r0) / 2 * l; if (L < 2) return;
  const lens = (x, W) => { c.beginPath(); c.moveTo(m - L, 0); c.quadraticCurveTo(m, -W, m + L, 0); c.quadraticCurveTo(m, W, m - L, 0); c.fill(); };
  c.globalAlpha = A * al * 0.6; c.fillStyle = '#05020c'; c.save(); c.translate(0, 2.4); lens(0, w * 3.4); c.restore(); c.globalCompositeOperation = 'lighter';
  for (const [q, col, z] of [[8, DKV, 0.22], [3.4, '172,122,255', 0.5], [1.15, '255,252,255', 1]]) { c.globalAlpha = A * al * z; c.fillStyle = `rgb(${col})`; lens(0, w * q); }
  c.globalAlpha = A; c.globalCompositeOperation = 'source-over';
}
// 伤口爆开：从线上往两边炸的黑刺和白光。t 第几帧，life 多久，R 多大
function dnBurst(c, l, R, t, life, sd, al, many) {
  const u = clamp(t / life, 0, 1), g = uOut(Math.min(1, t / 3.2)), k = 1 - Math.pow(u, 1.8), n = lite() ? 12 : many ? 18 : 24, A = c.globalAlpha * al; if (k <= 0.01) return;
  for (let pass = 0; pass < 2; pass++) { c.globalCompositeOperation = pass ? 'lighter' : 'source-over';
    for (let i = 0; i < n; i++) { const h = j => uHash(sd + i * 7.3 + j), dark = h(4) < (many ? 0.5 : 0.4); if (dark === !!pass) continue; const v = (i + 0.5) / n * 2 - 1, s = i % 2 ? 1 : -1, b = v * l * 0.8, H = R * (0.32 + 1.0 * Math.pow(h(1), 1.6)) * Math.sqrt(1 - v * v * 0.85) * (0.35 + 0.65 * g), T = v * 0.75 * H + (h(2) - 0.5) * R * 0.45, w = (2 + 6.5 * h(3)) * k, r = H * Math.max(0, u - 0.35) * 0.9;   // 后半段从根部开始断开，往外飞走
      c.globalAlpha = A * (dark ? Math.min(1, k * 1.6) : k); c.fillStyle = dark ? '#0c041c' : h(5) < (many ? 0.74 : 0.5) ? 'rgb(152,94,255)' : 'rgb(248,240,255)'; c.beginPath(); c.moveTo(b - w + T * r / H, s * r); c.lineTo(b + T, s * H); c.lineTo(b + w + T * r / H, s * r); c.closePath(); c.fill(); if (dark) { c.strokeStyle = 'rgba(178,130,255,0.85)'; c.lineWidth = 0.9; c.stroke(); } } }
  c.globalAlpha = A; dnLine(c, l * (1.05 + 0.25 * g), 3.6 * (1 - u) * (1 - u), k); c.globalCompositeOperation = 'source-over';
}
const dnNoHead = c => { for (const F of [game.p1, game.p2]) { const q = headWorld(MOTION.view(F)), k = F.bulkT > 0 ? BULK_SIZE : 1; c.beginPath(); c.rect(-900, -900, 4200, 2600); c.ellipse(F.x + (q[0] - F.x) * k, F.y + (q[1] - F.y) * k, 52 * k, 62 * k, 0, 0, TAU); c.clip('evenodd'); } };   // 爆开的刺绕开两个人的脸
// ---------- 影子巨刀的刀路 ----------
// cx / cy 圆心（离他多远、离地多高），rx / ry 半径（ry 小 = 横着扫，看起来是扁的；cx + rx 要和 DK_BOX 的 x1 差不多，别画得比打得到的远），a0 → a1 从哪扫到哪（0 是正前方，往下为正），t0 → t1 第几帧到第几帧，W 刀光多厚
const DN_ARC = {
  n1: [{ cx: 18, cy: 100, rx: 183, ry: 47, a0: 2.9, a1: -0.4, t0: 3, t1: 6.8, W: 0.46 }],
  n2: [{ cx: 34, cy: 128, rx: 161, ry: 172, a0: 2.1, a1: -1.95, t0: 4, t1: 8.4, W: 0.36 }],
  n3: [{ cx: 40, cy: 20, rx: 176, ry: 27, a0: -2.8, a1: 0.75, t0: 4, t1: 8.2, W: 0.5 }],
  n4: [{ cx: 6, cy: 146, rx: 191, ry: 200, a0: -2.5, a1: 0.86, t0: 4.8, t1: 8.8, W: 0.42 }],
  n5: [{ cx: 16, cy: 124, rx: 186, ry: 165, a0: -2.2, a1: 0.85, t0: 3, t1: 5.8, W: 0.34 }, { cx: 16, cy: 124, rx: 195, ry: 177, a0: 1.7, a1: -1.35, t0: 5.8, t1: 9.2, W: 0.4 }],
  n6: [{ cx: 6, cy: 100, rx: 230, ry: 53, a0: 3.0, a1: -3.7, t0: 2.4, t1: 8.6, W: 0.5 }]
};
const dnEase = u => { u = clamp(u, 0, 1); return u < 0.5 ? 0.5 * Math.pow(u * 2, 1.7) : 1 - 0.5 * Math.pow(2 - u * 2, 1.7); };
// 一弯刀光：at 尾、ah 头。一整块一次填，不分段，看不出接缝
function dnFan(c, G, m, at, ah, al, thin) {
  const R = G.rx * m, q = G.ry / G.rx, dir = ah > at ? 1 : -1, span = Math.abs(ah - at); if (span < 0.05 || al <= 0.01) return; const n = Math.max(8, Math.ceil(span / 0.11)), W = R * G.W * thin * Math.min(1, span / 1.3), fat = q < 0.5 ? 2.1 : 1, tp = u => Math.pow(u, 1.15) * Math.pow(Math.min(1, (1.02 - u) * 7), 0.6);
  const shape = (o, i) => { c.beginPath(); for (let j = 0; j <= n; j++) { const u = j / n, a = at + dir * span * u, r = R + o(u); c[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * q); } for (let j = n; j >= 0; j--) { const u = j / n, a = at + dir * span * u, r = R - i(u); c.lineTo(Math.cos(a) * r, Math.sin(a) * r * q); } c.closePath(); c.fill(); }, A = c.globalAlpha;
  c.save(); c.scale(1, q); const g = c.createRadialGradient(0, 0, R - W, 0, 0, R); for (const [o, col] of [[0, 'rgba(12,4,30,0)'], [0.3, 'rgba(16,6,40,0.72)'], [0.62, 'rgba(54,20,148,0.86)'], [0.86, 'rgba(124,66,255,0.94)'], [1, 'rgba(206,170,255,1)']]) g.addColorStop(o, col); c.restore();
  c.save(); c.globalAlpha = A * al; c.save(); c.scale(1, q); c.fillStyle = g; c.beginPath(); for (let j = 0; j <= n; j++) { const a = at + dir * span * j / n; c[j ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } for (let j = n; j >= 0; j--) { const u = j / n, a = at + dir * span * u, r = R - W * tp(u); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore();
  c.globalCompositeOperation = 'lighter'; const N = lite() ? 2 : 5; for (let i = 0; i < N; i++) { const r0 = 0.2 + 0.7 * uHash(i * 3 + G.t0), s0 = 0.15 + 0.4 * uHash(i + 7); c.fillStyle = i % 2 ? 'rgba(168,116,255,0.5)' : 'rgba(224,204,255,0.55)'; shape(u => u < s0 ? -W * r0 * tp(u) : -W * r0 * tp(u) + 1.2 * fat * (u - s0), u => W * r0 * tp(u)); }   // 里面几条丝
  c.fillStyle = `rgba(${DKV},0.4)`; shape(u => 11 * fat * tp(u), u => 9 * fat * tp(u)); c.fillStyle = 'rgba(196,150,255,0.75)'; shape(u => 4.5 * fat * tp(u), u => 4.5 * fat * tp(u)); c.fillStyle = '#fff'; shape(u => 1.8 * fat * tp(u), u => 2.2 * fat * tp(u)); c.restore();
}
function dnSwing(F, k) {
  const ser = F.actSerial, d = F.face, m = dnL(F), hot = F.maskT > 0, x0 = F.x, L = DN_ARC[k]; if (k !== 'n6') sfx('swing'); if (k === 'n4' || k === 'n5') sfx('dash');   // 破风声
  L.forEach((G, gi) => { const D = G.t1 - G.t0, flat = G.ry < G.rx * 0.5, hd = p => lerp(G.a0, G.a1, dnEase((p - G.t0) / D)), T = { p: F.actF, off: 0 };
    for (const z of flat ? [0, 1] : [1]) fxAdd({ z, life: 60, step(q, dt) {
      if (z === 0 || !flat) { T.p += dt; if (!dnIsN(F)) T.off += dt / 4; T.x = F.actSerial === ser ? F.x : T.x || x0; } q.dead = T.off >= 1 || T.p > G.t1 + 14;
    }, draw(c, t, q) {
      const p = T.p, after = Math.max(0, p - G.t1); if (p < G.t0 - 0.2) return; const ah = hd(p), at = after > 0 || p - G.t0 > 2.4 ? lerp(hd(Math.min(p, G.t1) - 2.8), ah, clamp(after / 12, 0, 1) * 0.7) : G.a0, max = flat ? 3.6 : 2.5, tail = Math.abs(ah - at) > max ? ah - Math.sign(ah - at) * max : at, al = (1 - T.off) * (1 - Math.pow(clamp(after / 9.5, 0, 1), 1.25));
      const X = (T.x || x0) + d * G.cx, Y = GROUND - G.cy; c.save(); if (z) dnNoHead(c); if (flat) { c.beginPath(); c.rect(-900, z ? Y : -900, 4000, z ? 2000 : 900 + Y); c.clip(); }
      c.save(); c.translate(X, Y); c.scale(d, 1); dnFan(c, G, m, tail, ah, al, 1 - 0.45 * clamp(after / 12, 0, 1)); c.restore();
      // 巨刀：从手里的小刀一直到刀光的头；挥的那几格后面拖两个淡影
      const bl = clamp((p - G.t0 + 0.6) / 1.2, 0, 1) * (1 - clamp((after - (k === 'n6' ? 0.6 : 1.2)) / 3.2, 0, 1)) * (1 - T.off); if (bl > 0.02 && F.actSerial === ser) { const h = fxPt(F, 'hdF'); for (const [lag, a] of p < G.t1 && !lite() ? [[1.1, 0.22], [0.55, 0.4], [0, 1]] : [[0, 1]]) { const e = hd(p - lag), ex = X + d * Math.cos(e) * G.rx * m, ey = Y + Math.sin(e) * G.ry * m, dx = ex - h[0], dy = ey - h[1], l = Math.hypot(dx, dy), an = Math.atan2(dy, dx); if ((Math.sin(e) >= 0 ? 1 : 0) !== z && flat) continue; dkBlade(c, h[0], h[1], an, l * lerp(0.5, 1.02, bl), { hot: 1, a: a * bl, th: 1.5 * bl, flip: Math.cos(an) < 0 }); } }
      c.restore();
    } }); });
}
// 挥刀那一两格，身体拖一道紫影
function dnSmear(F) { if (lite() || fxBusy()) return; const S = dkSnap(F); fxAdd({ z: 0, life: 8, draw(c, t) { dkShadow(c, S, S.x - F.face * 6, S.y, 1, 0.5 * (1 - t / 8), 0); } }); }
// ---------- 打中 ----------
const dnOn = (F, life, draw, o = {}) => { const T = F.opp, x0 = T.x, y0 = T.y; return fxAdd(Object.assign({ z: 1, life, off: 0, step(q, dt) { if (!dnIsN(F)) q.off += dt / 5; if (q.off >= 1) q.dead = true; }, draw(c, t, q) { c.save(); if (!o.head) dnNoHead(c); c.translate(o.fix ? x0 : T.x, GROUND + (o.fix ? 0 : Math.min(0, T.y - GROUND))); c.scale(F.face, 1); c.globalAlpha = 1 - q.off; draw(c, t, 1 - q.off); c.restore(); } }, o.fx || {})); };
// 切进去的那一下：顺着刀的方向一道白光穿过去，底下一团紫光。a 角度（朝右时，往下为正），y 离地多高
function dnGash(F, a, y, l, w, life = 10) {
  dnOn(F, life + 2, (c, t) => { const u = t / (life + 2); fxGlow(c, 4, -y, l * 1.35, DKV, 0.95 * (1 - u)); if (t < 5) fxGlow(c, 4, -y, l * 0.8, '226,206,255', 1 - t / 5); }, { head: 1, fx: { z: 0 } });   // 光在两个人后面，不糊脸
  dnOn(F, life, (c, t) => { const u = t / life; c.translate(4, -y); if (t < 3) fxGlow(c, 0, 0, l * 0.3, '244,236,255', 0.9 * (1 - t / 3)); c.rotate(a); dnLine(c, l * (0.8 + 0.3 * uOut(Math.min(1, t / 3))), w * Math.pow(1 - u, 1.3), 1 - u * u, -1 + 1.1 * clamp((t - 4) / (life - 4), 0, 1), 1); c.globalCompositeOperation = 'lighter'; dkSlit(c, 0, 0, Math.PI / 2, l * 0.42 * (1 - u), w * 0.55 * (1 - u), 1 - u); }); }
const DN_POP = {
  n1(F, o, d, m) { dnGash(F, -0.03, 104, 150 * m, 6); dkShards(o.x + d * 20, GROUND - 104, 8, d > 0 ? 0 : Math.PI, 0.5, 0.9, 0); fxSparks(o.x + d * 10, GROUND - 104, 12, d > 0 ? 0 : Math.PI, 0.35, { blue: true, sp: 1.4, life: 15, z: 0 }); },
  n2(F, o, d, m) { dnGash(F, -1.05, 124, 168 * m, 7); dkShards(o.x, GROUND - 150, 11, -Math.PI / 2 + d * 0.35, 0.6, 1, 0); fxSparks(o.x, GROUND - 140, 15, -Math.PI / 2 + d * 0.35, 0.45, { blue: true, sp: 1.5, life: 18, z: 0 }); fxPuff(o.x, GROUND - 4, lite() ? 3 : 5, { dir: -Math.PI / 2, spread: 0.9, sp: 1.8, sz: 0.9, a: 0.45, rgb: '86,66,116' }); },
  // 扫脚：碎石和土从地上掀起来，一圈扁扁的浪
  n3(F, o, d, m) {
    const sd = Math.random() * 900 | 0, n = lite() ? 7 : 13, x = o.x;
    dnOn(F, 22, (c, t) => { const u = t / 22; for (let i = 0; i < n; i++) { const h = j => uHash(sd + i * 6.3 + j), vx = (1.5 + 8 * h(1)) * (h(4) < 0.25 ? -0.5 : 1), vy = -(5 + 7.5 * h(2)), X = -30 + 50 * h(3) + vx * t, Y = vy * t + 0.42 * t * t, z = (4 + 9 * h(5)) * (1 - u * 0.4); if (Y > 6) continue; c.save(); c.translate(X, Y - 4); c.rotate(t * (h(6) - 0.5) * 0.7 + h(7) * 6); c.globalAlpha = Math.min(1, (1 - u) * 2.4); c.beginPath(); for (let j = 0; j < 5; j++) { const a = j / 5 * TAU, r = z * (0.6 + 0.6 * uHash(sd + i + j * 2.2)); c.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 0.8); } c.closePath(); c.fillStyle = '#1c1430'; c.fill(); c.strokeStyle = 'rgba(178,136,255,0.75)'; c.lineWidth = 1; c.stroke(); c.restore(); } }, { fix: 1, head: 1 });
    dnOn(F, 12, (c, t) => { const u = t / 12, R = 40 + 120 * uOut(u) * m; c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgb(${DKL})`; c.globalAlpha = (1 - u) * 0.9; c.lineWidth = 3.4 * (1 - u) + 0.3; c.beginPath(); c.ellipse(10, 2, R, R * 0.12, 0, 0, TAU); c.stroke(); }, { fix: 1, head: 1, fx: { z: 0 } });
    fxPuff(x - d * 20, GROUND - 4, lite() ? 4 : 8, { dir: d > 0 ? -0.35 : Math.PI + 0.35, spread: 0.7, sp: 2.4, sz: 1.2, a: 0.5, rgb: '86,66,116' }); fxFloorLight(x, 200, RGB.dark, 0.7, 12);
    dnGash(F, 0.02, 40, 160 * m, 7);
  },
  // 从头劈到地：地上往两边崩开
  n4(F, o, d, m) {
    const sd = Math.random() * 900 | 0, x = o.x; dnGash(F, 1.42, 120, 200 * m, 9, 12); fxCrack(x + d * 20, 84, RGB.dark, { n: 7, hot: 22, life: 60 }); dkShards(x, GROUND - 14, 13, -Math.PI / 2, 1.2, 1.1, 0); fxSparks(x + d * 20, GROUND - 10, 16, -Math.PI / 2, 1.1, { blue: true, sp: 1.5, life: 20, z: 0 });
    dnOn(F, 20, (c, t) => { const k = 1 - Math.pow(t / 20, 2), g = uOut(Math.min(1, t / 4)); for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { let X = 0, Y = 3; const L = (j ? 80 : 150) * g * m; c.beginPath(); c.moveTo(0, 3); for (let i = 1; i <= 6; i++) { X = s * L * i / 6; Y = 3 + (uHash(sd + i * 3 + j * 11 + s) - 0.5) * 9 + j * 10 * i / 6; c.lineTo(X, Y); } c.globalAlpha = k; c.strokeStyle = '#08030f'; c.lineWidth = 5 * (1 - j * 0.4); c.stroke(); c.strokeStyle = 'rgba(190,150,255,0.9)'; c.lineWidth = 1.3; c.stroke(); } }, { fix: 1, head: 1, fx: { z: 0 } });
    for (const s of [0, Math.PI]) fxPuff(x, GROUND - 3, lite() ? 3 : 6, { dir: s, spread: 0.35, sp: 3, sz: 1.1, a: 0.5, rgb: '86,66,116' }); fxGroundRing(x, 170 * m, 13, '176,130,255', 0.7); fxFloorLight(x, 260, RGB.dark, 0.9, 16);
  },
  // 两刀交叉：一个大 X
  n5(F, o, d, m) { dnGash(F, 0.78, 118, 196 * m, 8, 12); dnOn(F, 12, (c, t) => { const u = t / 12; c.translate(4, -118); c.rotate(-0.8); dnLine(c, 210 * m, 10 * Math.pow(1 - u, 1.3), 1 - u * u); }); dkShards(o.x, GROUND - 120, 16, d > 0 ? 0 : Math.PI, 1.5, 1.15, 0); fxSparks(o.x, GROUND - 120, 18, d > 0 ? -0.15 : Math.PI + 0.15, 1, { blue: true, sp: 1.6, life: 20, z: 0 }); fxFloorLight(o.x, 280, RGB.dark, 0.9, 16); fxGroundRing(o.x, 190 * m, 13, '176,130,255', 0.7); }
};
// 对手被打成什么样（按他面向砍他的人来写），画面上顶 n 帧；后仰 / 被挑离地 / 脚被扫起来往后坐 / 被劈得蹲下去 / 整个人往后甩
const DN_BEND = {
  n1: [9, { lean: -0.6, bob: 0, hd: -0.55, aF: [1.0, 0.4], aB: [-0.3, 0.4], lF: [0.6, -0.1], lB: [-0.45, -0.5], tw: 0.9, hx: -14 }],
  n2: [11, { lean: -0.5, bob: -34, hd: -0.75, aF: [2.3, 0.3], aB: [1.7, 0.5], lF: [0.35, -0.35], lB: [-0.05, -0.8], tw: -0.6, hx: -10 }],
  n3: [12, { lean: -0.62, bob: 6, hd: 0.25, aF: [1.9, 0.3], aB: [1.3, 0.5], lF: [1.5, -0.35], lB: [1.05, -0.6], tw: 0.3, hx: -16 }],
  n4: [13, { lean: -0.2, bob: 42, hd: 0.55, aF: [0.2, 0.3], aB: [-0.4, 0.4], lF: [1.05, -1.8], lB: [-0.6, -1.5], tw: 0.2, hx: -38 }],
  n5: [13, { lean: -0.85, bob: -18, hd: -0.65, aF: [2.0, 0.2], aB: [-1.3, 0.3], lF: [0.95, -0.3], lB: [-0.3, -0.95], tw: -1.2, hx: -20 }],
  cut: [6, { lean: -0.12, bob: 2, hd: -0.12, aF: [0.5, 0.9], aB: [-0.3, 0.7], lF: [0.35, -0.2], lB: [-0.35, -0.2], tw: 0.8, hx: -5 }]
};
const DN_QK = { n1: [5, 9, 0, 0], n2: [6, 4, -11, 0.02], n3: [7, 9, 2, 0.02], n4: [12, 2, 15, 0.055], n5: [11, 14, -3, 0.05] };   // 震多大、镜头往哪边推（横、竖）、推近多少
const DN_SND = { n1: ['el_dp', 'thM', 'hitM'], n2: ['el_dp', 'thM', 'hitM', 'thump'], n3: ['el_dp', 'thH', 'thump'], n4: ['el_dp', 'thH', 'heavy', 'thump'], n5: ['el_dp', 'thX', 'hitM', 'thump'] };
function dnPop(F, k) {   // 刀到的那一帧：伤口、打歪、震、声音一起来
  const o = F.opp, d = F.face, [n, P] = DN_BEND[k], [qk, px, py, cam] = DN_QK[k]; MOTION.bend(o, P, n, o.face === -d ? 1 : -1); DN_POP[k](F, o, d, dnL(F)); FX.qk = Math.max(FX.qk || 0, qk); FX.px = d * px; FX.py = py;
  if (cam && VFX2.cam < cam) { VFX2.cam = cam; VFX2.cx = o.x; VFX2.cy = GROUND - 120; VFX2.tilt = 0; }
  if (o.hp > 0) { for (const s of DN_SND[k]) sfx(s); }   // 切开的一声 + 闷重的一声 + 底下的低频，越往后越厚
}
// ---------- 一小道虚空：锯齿的口子，看得到里面的星云（奥义那条线合进来以后，贴图换成同一张） ----------
const DN_NB = { c: null };
function dnNebula() {
  if (DN_NB.c) return DN_NB.c; const N = 150, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N), H = new Float32Array(4096); for (let i = 0; i < 4096; i++) H[i] = uHash(i * 1.37 + 3);
  const vn = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), h = (i, j) => H[((i * 73 + j * 1259 + ((i * j) & 63)) % 4096 + 4096) % 4096]; return (h(a, b) * (1 - p) + h(a + 1, b) * p) * (1 - q) + (h(a, b + 1) * (1 - p) + h(a + 1, b + 1) * p) * q; };
  const fb = (x, y) => { let s = 0, a = 0.5; for (let i = 0; i < 4; i++) { s += a * vn(x, y); a *= 0.52; const t = x * 1.62 - y * 1.18 + 7.3; y = x * 1.18 + y * 1.62 + 3.1; x = t; } return s; };
  const R = [[0, 5, 2, 12], [0.28, 20, 9, 54], [0.48, 78, 34, 184], [0.66, 156, 78, 246], [0.84, 228, 156, 255], [1, 255, 240, 255]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = i / N - 0.5, dy = j / N - 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + 2.8 * Math.exp(-r * 3.4), X = Math.cos(a) * r * 7 + 20, Y = Math.sin(a) * r * 7 + 20; let v = clamp((fb(X + 1.6 * fb(X * 0.7, Y * 0.7 + 9), Y + 0.8) - 0.26) * 2, 0, 1) * Math.min(1, 0.3 + r * 3.2), k = 1; while (k < 5 && v > R[k][0]) k++; const A = R[k - 1], B = R[k], u = (v - A[0]) / (B[0] - A[0]), p = (j * N + i) * 4; for (let z = 0; z < 3; z++) im.data[p + z] = A[z + 1] + (B[z + 1] - A[z + 1]) * u; im.data[p + 3] = 255; }
  x.putImageData(im, 0, 0); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,240,255,${0.3 + 0.7 * uHash(i + 5)})`; x.fillRect(uHash(i) * N, uHash(i + 99) * N, 1, 1); } return (DN_NB.c = cv);
}
// 坐标：x 沿着口子，y 横着裂开。g 开多大 0～1，t 画面钟
function dnRift(c, len, w, sd, g, t) {
  if (g <= 0.02) { return; } const n = 18, A = [], B = [], mid = [], ln = len * (0.55 + 0.45 * Math.min(1, g * 1.6)); for (let i = 0; i <= n; i++) { const u = i / n, m = (uHash(sd + Math.floor(u * 4.99) * 3.1) - 0.5) * w * 0.7 * Math.sin(Math.PI * u), q = Math.pow(Math.sin(Math.PI * clamp(u, 0.001, 0.999)), 0.72) * w * g, X = (u - 0.5) * ln; mid.push(m); A.push([X + (uHash(sd + i) - 0.5) * 8, m - q * (0.58 + 0.8 * uHash(sd + i * 3.7 + 1))]); B.push([X + (uHash(sd + i + 40) - 0.5) * 8, m + q * (0.58 + 0.8 * uHash(sd + i * 3.7 + 2))]); }
  const path = k => { c.beginPath(); for (let i = 0; i <= n; i++) c[i ? 'lineTo' : 'moveTo'](A[i][0], mid[i] + (A[i][1] - mid[i]) * k); for (let i = n; i >= 0; i--) c.lineTo(B[i][0], mid[i] + (B[i][1] - mid[i]) * k); c.closePath(); }, al = c.globalAlpha;
  c.save(); c.scale(1, Math.max(0.3, w * 3 / len)); fxGlow(c, 0, 0, len * 0.6, DKV, 0.8 * g * al); c.restore(); c.globalAlpha = al; c.lineJoin = 'miter';
  path(1.45); c.fillStyle = 'rgba(18,8,42,0.82)'; c.fill(); c.strokeStyle = 'rgba(150,104,255,0.4)'; c.lineWidth = 1; c.stroke();   // 翻起来的边
  c.save(); path(1); c.clip(); const S = len * 0.72; c.rotate(t * 0.03); c.drawImage(dnNebula(), -S, -S, 2 * S, 2 * S); c.restore();
  c.save(); path(1); c.clip(); path(1); c.strokeStyle = 'rgba(4,1,10,0.8)'; c.lineWidth = w * 0.24; c.stroke(); c.restore();
  c.globalCompositeOperation = 'lighter'; for (const [lw, col] of [[7, `rgba(${DKV},0.3)`], [2.6, 'rgba(178,128,255,0.6)'], [1.2, 'rgba(250,242,255,0.95)']]) { path(1); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, p = i < 2 ? (i ? A[n] : A[0]) : (s > 0 ? B : A)[Math.floor(n * (0.15 + 0.7 * uHash(sd + i * 5)))], b = i < 2 ? (i ? 0 : Math.PI) : s * Math.PI / 2 + (uHash(sd + i + 9) - 0.5) * 1.4, L = len * (0.1 + 0.12 * uHash(sd + i * 7)) * g; c.strokeStyle = 'rgba(206,176,255,0.6)'; c.lineWidth = 0.9; c.beginPath(); let X = p[0], Y = p[1], e = b; c.moveTo(X, Y); for (let j = 0; j < 4; j++) { e += (uHash(sd + i * 11 + j) - 0.5) * 1.1; X += Math.cos(e) * L / 4; Y += Math.sin(e) * L / 4; c.lineTo(X, Y); } c.stroke(); }
  c.globalCompositeOperation = 'source-over';
}
// 一点点虚空，掺在原本的特效里（千刃、瞬影连斩、紫烟）：用户要“保留原本的特效，再加入一点虚空元素”，所以只有几片小碎片、一条细裂缝，不开大口子
function dnBits(x, y, n, R, ang, spread, o = {}) {   // 几片碎掉的天空，边飞边转边变小，里面看得到星云
  if (lite() || fxBusy()) n = Math.ceil(n * 0.5); const life = o.life || 24, k = o.k || 1;
  fxAdd({ z: o.z === undefined ? 1 : o.z, life, delay: o.delay || 0, draw(c, t, q) { const u = t / life, nb = dnNebula(); dnNoHead(c); for (let i = 0; i < n; i++) { const h = j => uHash(q.seed + i * 5.3 + j), a = ang + (h(1) - 0.5) * 2 * spread, r = R * (0.25 + 0.75 * h(2)) * uOut(u) + 14, s = (7 + 9 * h(3)) * k * (1 - 0.75 * u * u), al = Math.min(1, (1 - u) * 2.2), m = 4 + i % 2; if (s < 1.5) continue;
    c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r + 26 * u * u); c.rotate(h(4) * 6 + t * (h(5) - 0.5) * 0.22); c.beginPath(); for (let j = 0; j < m; j++) { const e = j / m * TAU, w = s * (0.6 + 0.6 * h(6 + j)); c.lineTo(Math.cos(e) * w * 1.5, Math.sin(e) * w * 0.85); } c.closePath(); c.globalAlpha = al; c.save(); c.clip(); c.drawImage(nb, -46 - 20 * h(7), -46 - 20 * h(8), 110, 110); c.restore(); c.strokeStyle = 'rgba(232,214,255,0.95)'; c.lineWidth = 1.1; c.stroke(); c.restore(); } } });
}
function dnCrack(x, y, a, len, w) { const sd = Math.random() * 900 | 0; fxAdd({ z: 1, life: 9, draw(c, t) { dnNoHead(c); c.translate(x, y); c.rotate(a); c.globalAlpha = 1 - Math.pow(t / 9, 3); dnRift(c, len, w, sd, t < 2.5 ? uOut(t / 2.5) : 1 - uIn((t - 2.5) / 6.5), t); } }); }   // 一条很细的裂缝，一闪就没了
// ---------- 第六下 ----------
const DN_SHUT = 19;   // 口子从撕开到合上几帧（画面钟）：再按平A 时，对手弹起来接第一刀之前一定合上
// 巨刀穿过他的那一格：一条白线横着划过身体，人只是一愣，还没炸
function dnThru(F) { const o = F.opp, d = F.face, gap = (o.x - F.x) * d; sfx('el_dl'); FX.px = d * 10; FX.qk = Math.max(FX.qk || 0, 4); if (gap < 0 || gap > DK_BOX.n6.x1 * dnL(F) + 34 || o.y < GROUND - 230 || !(o.combo > 0)) return; MOTION.bend(o, DN_BEND.cut[1], DN_BEND.cut[0], o.face === -d ? 1 : -1);
  const ser = F.actSerial; fxAdd({ z: 1, life: 14, step(q) { if (F.actSerial !== ser || dnHit(F, ser, 'n6') || !(o.combo > 0)) q.dead = true; }, draw(c, t) { dnNoHead(c); c.translate(o.x, Math.min(o.y, GROUND) - 104); c.scale(d, 1); c.rotate(-0.06); dnLine(c, 150, t < 3 ? 5.5 - t : 1.3 + 0.5 * Math.sin(t * 2.2), 1, -1, -1 + 2 * uOut(Math.min(1, t / 1.8))); fxGlow(c, 0, 0, 90, DKV, 0.5); } }); }
function dnBoom(F) {
  const o = F.opp, d = F.face, ser = F.actSerial, hot = F.maskT > 0, m = hot ? 1.12 : 1, x0 = o.x, y0 = Math.min(o.y, GROUND) - 106, sd = Math.random() * 900 | 0, A = -0.1;
  fxAdd({ z: 1, life: 1.6, draw(c) { c.globalAlpha = 0.8; c.fillStyle = '#05030a'; c.fillRect(-VX - 80, -400, VW + 160, H + 800); c.globalAlpha = 1; drawFighter(c, F, '#b9a9da'); if (o.state !== 'ko') drawFighter(c, o, '#8f7fb6'); } });   // 一格压暗，两个人只剩灰白剪影
  fxShade(x0, y0, 330, 0.5, 18); fxFloorLight(x0, 320, RGB.dark, 1, 20); fxGroundRing(x0, 280 * m, 17, '176,130,255', 0.9); dkShards(x0, y0, 24, d > 0 ? 0 : Math.PI, 1.3, 1.3, 0); fxSparks(x0, y0, 26, d > 0 ? -0.2 : Math.PI + 0.2, 0.9, { blue: true, sp: 1.6, life: 22, z: 0 }); FX.qk = Math.max(FX.qk || 0, 12); FX.px = d * 18; FX.py = -4;
  fxAdd({ z: 0, life: 15, draw(c, t) { fxGlow(c, x0, y0, 300, DKV, 1 - t / 15); if (t < 6) fxGlow(c, x0, y0, 170, '226,206,255', 1 - t / 6); } });
  // 伤口沿着刚才那条线炸开：白光往两头冲，黑刺往上下喷
  fxAdd({ z: 1, life: 13, off: 0, step(q, dt) { if (!dnIsN(F) || F.actSerial !== ser) q.off += dt / 5; }, draw(c, t, q) { if (q.off >= 1) return; const u = t / 13; dnNoHead(c); c.globalAlpha = 1 - q.off; c.translate(x0, y0); c.scale(d, 1); c.rotate(A); dnBurst(c, 128 * m, 116 * m, t, 13, sd, 1); dnLine(c, 300 * m * (0.6 + 0.4 * uOut(Math.min(1, t / 3))), 11 * Math.pow(1 - u, 1.4), 1 - u * u); } });
  // 口子：顺着刀路横着裂开。再按平A 时一边合上一边往他面前收，像把对手吸回来
  const N = lite() ? 8 : 14, tx = () => F.x + d * 96;
  fxAdd({ z: 0, life: 80, k: 0, off: 0, x: x0, step(q, dt) { q.k += dt * (F.n6Again && F.actSerial === ser ? (q.k > 7 ? 1.25 : 1) : q.k > 9 ? 0.72 : 1); if (F.actSerial !== ser || !dnIsN(F)) q.off += dt / 4; if (F.n6Again && q.k > 6) q.x += (tx() - q.x) * Math.min(1, 0.22 * dt); if (q.off >= 1 || q.k > DN_SHUT + 4) q.dead = true; }, draw(c, t, q) {
    const k = q.k, g = k < 3 ? uOut(k / 3) * 1.12 : k < 9 ? 1.12 - 0.12 * uOut((k - 3) / 4) : 1 - uIn(clamp((k - 9) / (DN_SHUT - 9), 0, 1)), al = 1 - q.off; c.save(); c.translate(q.x + d * 26, y0 - 26); c.scale(d, 1); c.rotate(-0.42); c.globalAlpha = al; dnRift(c, 370 * m, 38 * m, sd, g, t); c.restore();
    if (k > 5 && k < DN_SHUT + 1) for (let i = 0; i < N; i++) { const h = j => uHash(sd + i * 6.7 + j), v = clamp((k - 5 - 3 * h(1)) / (DN_SHUT - 8), 0, 1), a = h(2) * TAU, r = (70 + 130 * h(3)) * m * (1 - v * v), s = (3 + 8 * h(4)) * (1 - v * 0.7); if (v >= 1) continue; const b = a + v * 1.6; c.save(); c.translate(q.x + Math.cos(b) * r * 1.2, y0 - 4 + Math.sin(b) * r * 0.7); c.rotate(b + Math.PI); c.globalAlpha = al * Math.min(1, v * 5); c.fillStyle = '#12062a'; c.strokeStyle = `rgb(${DKL})`; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 1.7, 0); c.lineTo(0, -s * 0.6); c.lineTo(s, 0); c.lineTo(0, s * 0.6); c.closePath(); c.fill(); c.stroke(); c.restore(); }   // 碎片被吸回口子里
    if (k > DN_SHUT - 1) { c.globalAlpha = al; const z = clamp((k - DN_SHUT + 1) / 5, 0, 1); c.translate(q.x, y0 - 4); c.scale(d, 1); c.rotate(A - 0.12); dnLine(c, 180 * m * (1 - z * 0.5), 2.2 * (1 - z), 1 - z); } } });
  if (o.hp > 0) { sfx('el_dr'); sfx('el_db'); sfx('thX'); sfx('slam'); }
}
// 戴口罩：影子补的那一刀只在第二、四下看得到（伤害每下照算，用户嫌每下都补太重复）；同一条弧，晚 ECHO_T 帧，偏一点
function dnEcho(F, k) {
  if (!(F.maskT > 0)) return; if (k === 'n2') dkGhost(F, ECHO_T); const up = k === 'n2', d = F.face, o = F.opp, x = F.x + d * 52, y = GROUND - 132, R = 166;
  fxAdd({ z: 1, life: 13, delay: ECHO_T - 3, off: 0, step(q, dt) { if (!dnIsN(F)) q.off += dt / 5; if (q.off >= 1) q.dead = true; }, draw(c, t, q) { const g = uOut(Math.min(1, t / 3.4)), k2 = 1 - clamp((t - 4) / 9, 0, 1), a0 = up ? 1.15 : -1.5, a1 = up ? -1.35 : 1.1, tail = lerp(a0, a1, clamp((t - 3) / 8, 0, 0.8)), hd = lerp(a0, a1, g), n = 18; dnNoHead(c); c.translate(x, y); c.scale(d, 1); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - q.off) * k2; for (const [w, col] of [[8, `rgba(${DKV},0.3)`], [2, `rgb(${DKL})`]]) { c.strokeStyle = col; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; c.lineWidth = w * Math.sin(Math.PI * u) + 0.1; c.beginPath(); c.arc(0, 0, R, lerp(tail, hd, i / n), lerp(tail, hd, (i + 1.05) / n), hd < tail); c.stroke(); } } } });
}
const dnM = (k, from, echo, ex = []) => ({ cues: [[from, F => dnSwing(F, k)], [ACT['dark_' + k].hitF - 1, F => dnSmear(F)], [ACT['dark_' + k].hitF, F => dnSmear(F)], ...(echo ? [[ACT['dark_' + k].hitF, F => dnEcho(F, k)]] : []), ...ex].sort((a, b) => a[0] - b[0]), run(F, M) { if (!M.m.p && dnHit(F, F.actSerial, k)) { M.m.p = 1; dnPop(F, k); } } });
FXM.dark_n1 = dnM('n1', 2, 0, [[4, F => dkFoot(F, 4)]]);
FXM.dark_n2 = dnM('n2', 3, 1, [[2, F => dkFoot(F, 3)]]);
FXM.dark_n3 = dnM('n3', 3, 0, [[4, F => fxPuff(F.x + F.face * 30, F.y - 2, 6, { dir: A0(F) + Math.PI, spread: 0.25, sp: 2.4, sz: 1, a: 0.5, rgb: '70,52,96' })], [7, F => dkFoot(F, 4)]]);
FXM.dark_n4 = dnM('n4', 4, 1, [[2, F => dkFoot(F, 5)], [8, F => { FX.qk = Math.max(FX.qk || 0, 5); dkFoot(F, 6); }]]);
FXM.dark_n5 = dnM('n5', 2, 0, [[2, F => dkFoot(F, 3)], [5, F => dkFoot(F, 4)]]);
FXM.dark_n6 = { cues: [[2, F => { dnSwing(F, 'n6'); dkFoot(F, 5); fxFloorLight(F.x, 240, RGB.dark, 0.7, 14); }], [4, F => dnSmear(F)], [5, F => { dnSmear(F); dnThru(F); }], [7, F => fxPuff(F.x - F.face * 20, F.y - 2, 7, { dir: A0(F), spread: 0.3, sp: 2.4, sz: 1, a: 0.5, rgb: '70,52,96' })], [11, F => dkSheath(F)]], run(F, M) { if (!M.m.h && dnHit(F, F.actSerial, 'n6')) { M.m.h = 1; dnBoom(F); } } };
