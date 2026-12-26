// 焚天隆 · 拽下夕阳 的画面：天、太阳、城、火链、两个人。时间表和伤害在 03g_ult_red.js
// 画什么只由「片子走到第几格」t 算出来，不存粒子，联机两边、回滚重算都一样
// 坐标：glScr 里的屏幕坐标（永远当作朝右打，朝左时整张翻过来）；地面上的东西用 glPj 从场地投到屏幕上
const RS_F = 1000, rsIm = n => IMG['fx_rs_' + n];
const rsLift = (h, t) => h > 0 && t < 28 ? ultLift(h, Math.max(0, t - 14)) : 0;   // 半空抓到：还差多高落地
// ---------- 镜头 ----------
// 给出「他的脚落在屏幕哪里、放多大」，反推镜头在哪；整段只有一个镜头，全是平滑曲线
const RS_CZ = [[0, 1], [14, 1.36], [24, 1.52], [30, 1.36], [40, 1.14], [50, 1.16], [60, 1.28], [68, 1.42], [74, 1.08], [82, 1.02], [90, 1.2], [104, 1.4], [122, 1.7], [134, 1.6], [142, 1.55], [152, 1.66], [158, 1.5], [164, 1.28], [171, 1.12], [178, 1.12], [190, 1.24], [201, 1.32], [209, 1.0], [222, 0.9], [240, 0.95], [280, 1.02], [298, 0.84], [312, 0.96], [324, 1.12], [344, 1.02], [364, 1.06], [396, 1.06], [416, 1]];
const RS_CX = [[14, 500], [27, 480], [38, 500], [50, 500], [60, 480], [68, 470], [74, 360], [82, 290], [92, 260], [104, 270], [122, 260], [136, 330], [152, 420], [160, 600], [170, 700], [180, 740], [190, 760], [202, 780], [222, 620], [240, 430], [280, 400], [298, 520], [312, 560], [324, 520], [344, 460], [364, 420], [396, 380]];
const RS_CY = [[14, 640], [24, 668], [32, 700], [40, 704], [50, 676], [66, 680], [76, 664], [92, 668], [104, 672], [122, 676], [136, 672], [152, 676], [159, 656], [164, 678], [171, 730], [176, 730], [184, 676], [187, 650], [189, 612], [193, 626], [202, 656], [212, 860], [224, 1130], [240, 1500], [280, 1540], [296, 1010], [312, 652], [324, 646], [338, 612], [350, 588], [366, 618], [396, 632]];
const RS_ORB = t => glS(t, [[46, 0], [55, 0.13], [63, -0.13], [71, 0.05], [80, 0], [104, 0], [122, -0.05], [140, -0.05], [154, 0.07], [168, -0.05], [186, 0]]);   // 抡链时镜头绕着他转一点，扛拽时跟着偏
function rsCamAt(F, t) {
  const hx = (W / 2 - F.uc) * F.uf, z = glS(t, RS_CZ), w = uEase(uSpan(t, 0, 24)) * (1 - uEase(uSpan(t, 384, 415))), px = glS(t, RS_CX), py = glS(t, RS_CY);
  let x = lerp(hx, -(px - W / 2) / z, w), y = lerp(H / 2, GROUND - (py - H / 2) / z, w);
  y -= 0.62 * rsLift(Math.max(F.uh, F.uoh), t);   // 半空抓到的，镜头跟着抬一点
  const c = Math.max(1 - uEase(uSpan(t, 34, 58)), uEase(uSpan(t, 366, 392)));   // 场地还看得见的时候，不能拍到背景外面
  if (c > 0) { const q = Math.max(1, z), ww = W / 2 / q + (VX / q - VX), cx = clamp(F.uc + F.uf * x, Math.min(ww, W / 2), Math.max(W - ww, W / 2)); x = lerp(x, (cx - F.uc) * F.uf, c); y = lerp(y, clamp(y, H / 2 / q, H - H / 2 / q), c); }
  const r = glS(t, [[0, 0], [22, 0.05], [30, -0.06], [44, 0.0], [54, 0.045], [62, -0.045], [69, 0.04], [75, -0.035], [84, 0.02], [104, -0.015], [122, -0.045], [128, -0.02], [138, -0.05], [152, 0.03], [161, -0.05], [178, -0.02], [190, 0.0], [204, 0.05], [216, -0.03], [234, 0.04], [241, -0.055], [280, -0.07], [300, 0.04], [314, -0.03], [330, 0], [344, 0.012], [366, 0]]);
  const th = RS_ORB(t), d = RS_F / z; return { x: x - d * Math.sin(th), y, z: -d * Math.cos(th), s: Math.sin(th), c: Math.cos(th), ps: 0, r, t, Z: z, x0: x };
}
// 前半段：片子第几格画原来那张动作表的第几格。打中时整张画面停住几格，再快一点追回来；拽太阳那段收紧
const RS_W = [[0, 0], [28, 28], [32, 28], [40, 40], [76, 82], [78, 82], [84, 91], [94, 107], [101, 131], [107, 137], [109, 137], [113, 143], [117, 148], [121, 153], [132, 164], [152, 189], [156, 189.4], [158, 190.5], [168, 202], [180, 219], [184, 227], [900, 943]];
const rsW = t => { let i = 1; while (i < RS_W.length - 1 && t > RS_W[i][0]) i++; const a = RS_W[i - 1], b = RS_W[i]; return lerp(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); };
let RS_CC = null;
function rsCam(F, k) { const T = rsT(k); if (T >= RC_T.go) return rcCam(F, T); const t = rsW(T); if (RS_CC && RS_CC.T === T && RS_CC.F === F && RS_CC.uc === F.uc && RS_CC.d === F.uf) return RS_CC.C; const C = rsCamAt(F, t), B = T > 1 && !(T >= 239 && T < 247) ? rsCamAt(F, rsW(T - 1)) : C; C.v = [C.x - B.x, C.y - B.y, C.z - B.z]; C.T = T; RS_CC = { T, F, uc: F.uc, d: F.uf, C }; return C; }
// 演出自己的天和城盖上来多少（0 = 平常的场地）
const rsA = t => uEase(uSpan(t, 12, 56)) * (1 - uEase(uSpan(t, 366, 406)));
// ---------- 太阳在哪、多大 ----------
const RS_SR = [[0, 92], [40, 96], [60, 100], [82, 108], [104, 122], [124, 128], [137, 130], [141, 142], [152, 146], [157, 150], [161, 162], [164, 188], [167, 232], [170, 284], [174, 340], [178, 384], [186, 440], [194, 492], [202, 540], [212, 640], [222, 800], [231, 1000], [238, 1060], [241, 900], [247, 890], [256, 900], [260, 980], [267, 990], [271, 1090], [278, 1100], [281, 1130], [286, 760], [292, 500], [304, 400], [322, 330], [344, 312], [420, 280]];
const RS_SX = [[0, 880], [58, 890], [82, 910], [112, 912], [137, 908], [141, 890], [152, 886], [159, 880], [200, 610], [212, 650], [222, 740], [230, 800], [237.5, 800], [240, 690], [280, 700], [288, 640],  [296, 640], [310, 660], [322, 670], [420, 670]];
const RS_SY = [[0, 400], [58, 372], [82, 344], [112, 340], [137, 338], [141, 366], [152, 360], [159, 352], [200, 40], [212, 70], [224, 120], [232, 130], [240, 170], [280, 150], [286, 230],  [292, 290], [304, 380], [322, 560], [334, 584], [362, 610], [420, 900]];
const RS_AN = [[157, 0.87], [159, 0.86], [161, 0.8], [163, 0.7], [166, 0.46], [169, 0.18], [172, -0.02], [176, -0.17], [181, -0.18], [189, -0.08], [202, 0]], RS_AD = [[157, 441], [161, 452], [164, 505], [167, 580], [170, 634], [174, 660], [178, 676], [184, 684], [186.5, 668], [189, 592], [192, 604], [196, 612], [202, 620]];   // 角度（0 = 正头顶，正 = 右边）、离他的脚多远
function rsSun(F, t, C) {
  let x = glS(t, RS_SX), y = glS(t, RS_SY), r = glS(t, RS_SR); const w = uEase(uSpan(t, 14, 54));
  if (w < 1) { const roof = game.stage === 'roof', dx = -((F.x + F.opp.x) / 2 - W / 2) * 0.035, p = glPj(C, ((roof ? ROOF_SUN[0] + dx : W / 2 + F.uf * 240) - F.uc) * F.uf, ROOF_SUN[1], 0); x = lerp(p[0], x, w); y = lerp(p[1], y, w); r = lerp(92 * p[2], r, w); }   // 从场地上那颗夕阳的位置接过来
  if (t > 156 && t < 214) {   // 过肩摔：太阳吊在链子那头，绕着他划一道大弧，从右边甩过头顶；过了头顶就一直往下压，不停
    const T = Math.min(t, 202), c = T === t ? C : rsCamAt(F, T), a = glPj(c, rsMot(T)[14] + 30, GROUND, 0), an = glS(T, RS_AN), d = glS(T, RS_AD), v = uEase(uSpan(t, 156, 159)) * (1 - uEase(uSpan(t, 201, 214))); x = lerp(x, a[0] + Math.sin(an) * d, v); y = lerp(y, a[1] - Math.cos(an) * d, v); }
  // 链子绷紧以后：一下一下被扯得发抖，松动那一下猛地一沉
  if (t > 82 && t < 186) { const j = q => { const e = t - q; return e < 0 ? 0 : Math.exp(-e / 7) * Math.cos(e * 0.9); }, m = 9 * j(83) + 16 * j(138) + 22 * j(160); x -= m; y += m * 0.55; }
  x -= Math.sin(RS_ORB(t)) * 760;   // 镜头绕着转，远处的太阳跟着横移
  return { x, y, r };
}
// ---------- 太阳：一颗在滚的火球 ----------
let RS_BALL = null;
function rsBall(t, crust) {   // 贴图按球面弯过去，一条条贴到小画布上；同一格只算一次
  const D = lite() ? 384 : 768, key = t + '|' + D + '|' + crust.toFixed(2); if (RS_BALL && RS_BALL.key === key) return RS_BALL.c;
  if (!RS_BALL || RS_BALL.D !== D) { const c = document.createElement('canvas'); c.width = c.height = D; RS_BALL = { c, D }; } RS_BALL.key = key;
  const c = RS_BALL.c, g = c.getContext('2d'), R = D / 2, n = D / 6, w = 6; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, D, D);
  const lay = (im, rot, al, op, flip) => { if (!im || al <= 0.01) return; g.save(); g.globalAlpha = al; g.globalCompositeOperation = op || 'source-over'; if (flip) { g.translate(0, D); g.scale(1, -1); } const iw = im.width, ih = im.height; rot -= Math.floor(rot);
    for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = a + 2 / n, m = (a + b) / 2, h = Math.sqrt(Math.max(0, 1 - m * m)), ua = Math.asin(a) / TAU, ub = Math.asin(Math.min(1, b)) / TAU, sw = Math.max(1, (ub - ua) * iw); let sx = ((ua + rot) % 1 + 1) % 1 * iw; if (sx + sw > iw) sx = iw - sw; g.drawImage(im, sx, 0, sw, ih, i * w, R - h * R, w, 2 * h * R); } g.restore(); };
  const hot = rsIm('hot'), ck = rsIm('crust'), fil = rsIm('fil'); if (crust < 1) { lay(hot, t * 0.0016, 1); lay(hot, 0.37 - t * 0.0011, 0.46, 'source-over', 1); }
  if (crust > 0) lay(ck, 0.2 + t * 0.0009, crust);
  if (fil) { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.55 * (1 - 0.7 * crust); const s = D * 0.62, ox = (t * 0.9) % s, oy = (t * 0.55) % s; for (let y = -oy; y < D; y += s) for (let x = -ox; x < D; x += s) g.drawImage(fil, x, y, s, s); g.restore(); }
  g.globalCompositeOperation = 'multiply'; { const q = g.createRadialGradient(R * 0.92, R * 1.02, R * 0.1, R, R, R); q.addColorStop(0, '#ffffff'); q.addColorStop(0.55, '#ffe9c8'); q.addColorStop(0.84, '#ff9a4c'); q.addColorStop(1, '#c43a12'); g.fillStyle = q; g.fillRect(0, 0, D, D); }
  g.globalCompositeOperation = 'lighter'; { const q = g.createRadialGradient(R * 0.9, R, 0, R, R, R * 0.9); q.addColorStop(0, `rgba(255,176,70,${0.34 * (1 - crust)})`); q.addColorStop(0.6, `rgba(255,120,30,${0.2 * (1 - crust)})`); q.addColorStop(1, 'rgba(255,80,10,0)'); g.fillStyle = q; g.fillRect(0, 0, D, D); }
  { const q = g.createRadialGradient(R, R, R * 0.8, R, R, R); q.addColorStop(0, 'rgba(255,120,30,0)'); q.addColorStop(0.8, `rgba(255,130,40,${0.32 * (1 - 0.6 * crust)})`); q.addColorStop(1, `rgba(255,190,90,${0.75 * (1 - 0.5 * crust)})`); g.fillStyle = q; g.fillRect(0, 0, D, D); }
  g.globalCompositeOperation = 'destination-in'; { const q = g.createRadialGradient(R, R, R * 0.975, R, R, R * 0.998); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, D, D); }
  return c;
}
function rsCorona(ctx, S, t, n, a, front) {   // 边上的火舌：根埋在球里，长短不一，顺着球面往一边倒
  for (let i = 0; i < n; i++) { const h = j => uHash(i * 7.3 + j + (front ? 90 : 0)), an = (i + 0.7 * h(1)) / n * TAU + Math.sin(t * 0.013 + i) * 0.06, L = S.r * (0.2 + 0.34 * h(2) * h(3)) * (0.86 + 0.14 * Math.sin(t * 0.09 + i * 2)), q = front ? 0.97 : 0.9; if (S.y + Math.sin(an) * S.r > H + 200) continue; uFlame(ctx, S.x + Math.cos(an) * S.r * q, S.y + Math.sin(an) * S.r * q, L * (front ? 0.55 : 1), t * (0.55 + 0.25 * h(4)) + i * 5.7, { rot: an + Math.PI / 2 + 0.35 * (h(5) - 0.3), wide: 1.5 + h(6), a: a * (0.5 + 0.4 * h(7)), flip: i & 1, add: 1 }); }
}
const rsCrust = t => 0.92 * uEase(uSpan(t, 286, 346)), rsLife = t => 1 - 0.85 * uEase(uSpan(t, 346, 410));   // 结壳多少、还剩多亮
function rsTrail(ctx, F, t, C) {   // 太阳被抡过来，后面拖一大片火
  const g = uSpan(t, 160, 164) * (1 - uSpan(t, 176, 188)); if (g <= 0) return; const low = lite(), n = low ? 3 : 6, P0 = rsSun(F, t, C); ctx.save();
  for (let i = n; i > 0; i--) { const S = rsSun(F, t - i * 1.3, C); uGlow(ctx, S.x, S.y, S.r * 1.5, '255,96,26', 0.34 * g * (1 - i / (n + 1))); }
  const B = rsSun(F, t - 2, C), an = Math.atan2(B.y - P0.y, B.x - P0.x), m = low ? 6 : 13; for (let i = 0; i < m; i++) { const h = j => uHash(i * 5.7 + j), q = an + ((i + 0.5) / m - 0.5) * 2.3, r = P0.r * 0.93; uFlame(ctx, P0.x + Math.cos(q) * r, P0.y + Math.sin(q) * r, P0.r * (0.55 + 0.75 * h(1)) * Math.cos((q - an) * 0.62) * g, t * 0.8 + i * 5.1, { rot: lerp(q, an, 0.6) + Math.PI / 2, wide: 1.3 + 0.6 * h(2), a: 0.75 * g, flip: i & 1, add: 1 }); } ctx.restore();
}
function rsSunDraw(ctx, S, t, a, o) {
  if (a <= 0.01 || !rsIm('hot')) return; const near = o ? 1 : uEase(uSpan(t, 30, 100)), cr = o ? o.cr : rsCrust(t), li = o ? o.li : rsLife(t), low = lite(), pt = o && o.part || 0;
  if (pt !== 2) uGlow(ctx, S.x, S.y, S.r * 3.6 + 160, '255,86,24', 0.75 * a * li); if (pt !== 2) uGlow(ctx, S.x, S.y, S.r * 1.9 + 40, '255,170,84', 0.85 * a * li);
  if (pt !== 2) uRays(ctx, S.x, S.y, S.r, S.r * 2.2 + 460, t, '255,150,76', 0.22 * a * li * (1 - cr), 14);
  if (pt === 1) return; const f = near * a * li * (1 - 0.8 * cr); if (f > 0.03) rsCorona(ctx, S, t, low ? (o ? 9 : 14) : o ? 20 : 30, f);
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(rsBall(o ? Math.floor(t / (low ? 6 : 3)) * (low ? 6 : 3) : t, cr), S.x - S.r, S.y - S.r, S.r * 2, S.r * 2);
  if (near < 1) { ctx.globalAlpha = a * (1 - near); const g = ctx.createRadialGradient(S.x, S.y - S.r * 0.27, S.r * 0.09, S.x, S.y, S.r); g.addColorStop(0, '#fffdf0'); g.addColorStop(0.6, '#ffe08a'); g.addColorStop(1, '#ff9a4a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, TAU); ctx.fill(); }   // 远远看还是场地上那颗夕阳
  if (li < 1) { ctx.globalAlpha = a * (1 - li) * 0.8; ctx.fillStyle = '#1c0a0e'; ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, TAU); ctx.fill(); } ctx.restore();
  if (f > 0.03 && S.r > 150 && !(o && low)) rsCorona(ctx, S, t + 40, low ? 8 : o ? 11 : 20, f * 0.7, 1);
}
// ---------- 天 ----------
function rsSky(ctx, S, t, C, a) {
  const m = glS(t, [[14, 0], [82, 0.25], [144, 0.55], [202, 1], [280, 1], [322, 0.8], [372, 0.35], [414, 0]]), dk = glS(t, [[300, 0], [350, 0.35], [380, 0.45], [414, 0.2]]);   // 越拽越红
  ctx.save(); ctx.globalAlpha = a; const mix = (p, q) => glHex(p, q, m), g = ctx.createLinearGradient(0, 0, 0, GROUND + 60); g.addColorStop(0, mix('#1c0f36', '#1a0508')); g.addColorStop(0.38, mix('#5c2352', '#5c120e')); g.addColorStop(0.7, mix('#d9575a', '#c43c14')); g.addColorStop(1, mix('#ffc07a', '#ff9238')); ctx.fillStyle = g; ctx.fillRect(-VX - 260, -260, VW + 520, H + 520);
  const im = rsIm('sky'); if (im) { const w = Math.max(1980, VW + 700) + 0.35 * S.r, h = w * 900 / 1600, hz = 560 - (C.y - H / 2) * 0.12, x = clamp(lerp(S.x, W / 2, 0.4) - w * 0.49 - (t - 200) * 0.25, W + VX + 90 - w, -VX - 90), y = hz - h * 0.68; ctx.globalAlpha = a * 0.9; ctx.drawImage(im, x, y, w, h); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a * 0.75; ctx.fillStyle = mix('#c88a96', '#d0502c'); ctx.fillRect(-VX - 260, -260, VW + 520, H + 520); }
  if (dk > 0) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a * dk; ctx.fillStyle = '#12060f'; ctx.fillRect(-VX - 260, -260, VW + 520, H + 520); } ctx.restore();
}
// ---------- 城 ----------
const RS_CT = {};
function rsCityIm(kind) {   // 0 最前面一排（逆光的黑影）3 中间一排 2 最远一排；朝着太阳的上沿都带一道亮边
  if (RS_CT[kind]) return RS_CT[kind]; const im = IMG.fx_gl_city; if (!im) return null; const mk = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; return [c, c.getContext('2d')]; }, [c, g] = mk(), [e, h] = mk();
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(0, 0, 0, c.height); for (const [p, col] of kind === 3 ? [[0, 'rgba(66,20,20,0.86)'], [1, 'rgba(112,40,26,0.92)']] : kind ? [[0, 'rgba(120,34,22,0.9)'], [1, 'rgba(190,70,34,0.95)']] : [[0, 'rgba(26,9,16,0.72)'], [1, 'rgba(52,16,16,0.8)']]) q.addColorStop(p, col); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height);
  h.drawImage(im, 0, 0); h.globalCompositeOperation = 'source-atop'; h.fillStyle = '#ffa04a'; h.fillRect(0, 0, c.width, c.height); h.globalCompositeOperation = 'destination-out'; h.drawImage(im, 0, 3); h.drawImage(im, 0, 3); g.globalCompositeOperation = 'source-over'; g.drawImage(e, 0, 0, 1600, 240, 0, 0, 1600, 240);
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = kind === 3 ? '#5c2019' : kind ? '#8a3a20' : '#1d0a12'; g.fillRect(0, 242, 1600, 148);   // 屋脚的空隙补满，不透出后面的火
  return (RS_CT[kind] = c);
}
const rsCityZ = t => 1500 * uEase(uSpan(t, 34, 110)) * (1 - uEase(uSpan(t, 352, 398)));
function rsCity(ctx, F, S, t, C, a) {
  const hz = uSpan(t, 120, 200) * (1 - uSpan(t, 330, 380)), low = lite();
  const FL = C.flat, row = (z, sc, y0, kind, al, off) => { const im = rsCityIm(kind); if (!im || al < 0.01) return; const p = glPj(C, 0, y0, z), s = p[2] * sc, w = 1600 * s, h = 390 * s, yb = p[1]; if (yb - h > H + 80 || w < 40) return; const X0 = glPj(C, off, 0, z)[0], i0 = Math.floor((-VX - 80 - X0) / w), i1 = Math.ceil((W + VX + 80 - X0) / w);
    for (let i = i0; i < i1; i++) { ctx.save(); ctx.translate(X0 + i * w, yb - h); if (i & 1) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.globalAlpha = al;
      const n = hz > 0.05 && !low && !kind ? 9 : 1; if (FL) { const m = low ? 14 : 28; for (let j = 0; j < m; j++) { const jj = i & 1 ? m - 1 - j : j, X = (X0 + (i + (jj + 0.5) / m) * w - W / 2) / p[2] + C.x, ds = Math.hypot(X - FL.x, z * 0.55), q = uOut((FL.r - ds) / 900), hh = h * (1 - q * (0.5 + 0.22 * uHash(jj * 3 + i * 7 + kind))); ctx.drawImage(im, j * 1600 / m, 0, 1600 / m, 390, j * w / m, h - hh, w / m + 1, hh); } } else if (n === 1) ctx.drawImage(im, 0, 0, w + 1, h); else { const top = 0.36, dh = top / n; for (let j = 0; j < n; j++) { const v = j * dh; ctx.drawImage(im, 0, v * 390, 1600, dh * 390, Math.sin(t * 0.32 + v * 40 + i) * hz * 4 * s * (1 - v / top), v * h, w + 1, dh * h + 0.8); } ctx.drawImage(im, 0, top * 390, 1600, (1 - top) * 390, 0, top * h, w + 1, (1 - top) * h); } ctx.restore(); }
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = kind === 3 ? '#6a261c' : kind ? '#8c3a22' : '#241014'; if (yb < H + 200) ctx.fillRect(-VX - 260, yb - 1, VW + 520, H + 300 - yb); ctx.restore(); };
  const dp = rsCityZ(t), at = (z, yb, sc, kind, al, xo) => { const m = 1 + z / RS_F; row(z, m * sc, H / 2 + (yb - H / 2) * m, kind, al, (xo - F.uc) * F.uf * m + (1 - m) * (W / 2 - F.uc) * F.uf); };
  at(dp * 2.1, 560, 0.62, 2, a * 0.8 * uSpan(t, 40, 80) * (1 - uSpan(t, 360, 392)), F.uf > 0 ? -420 : 1700); at(dp * 1.5, 610, 0.78, 3, a * uSpan(t, 40, 80) * (1 - uSpan(t, 360, 392)), F.uf > 0 ? -900 : 2100); at(dp, 655, 1, 0, a, F.uf > 0 ? -180 : 1420);
}
function rsGround(ctx, F, S, t, C, a) {   // 就是这个场地自己的地，被天上的火照红；两边不够宽就翻过来接上
  const y0 = glPj(C, 0, GROUND - 40, 0), z = y0[2], N = getBg(game.stage, K).near; if (y0[1] > H + 60) return; const w = (W + N.pad * 2) * z, top = glPj(C, 0, N.y0 - N.pad, 0)[1], h = (N.y1 - N.y0 + N.pad * 2) * z, X0 = glPj(C, F.uf > 0 ? -N.pad - F.uc : F.uc - W - N.pad, 0, 0)[0], yb = glPj(C, 0, H + 24, 0)[1], yt = glPj(C, 0, GROUND - 31, 0)[1];
  ctx.save(); ctx.globalAlpha = a; const i0 = Math.floor((-VX - 80 - X0) / w), one = i => { ctx.save(); ctx.translate(X0 + i * w, top); if ((i & 1) !== (F.uf > 0 ? 0 : 1)) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.drawImage(N.c, 0, 0, w + 1, h); ctx.restore(); };
  if (yb < H + 60) { ctx.fillStyle = '#150a14'; ctx.fillRect(-VX - 260, yb - 6, VW + 520, H + 400 - yb); } const orn = 1 - uSpan(t, 34, 52) * (1 - uSpan(t, 372, 392)); for (const up of orn >= 1 ? [2] : orn > 0 ? [1, 0] : [0]) { ctx.save(); if (up < 2) { ctx.beginPath(); up ? ctx.rect(-VX - 260, -900, VW + 520, yt + 900) : ctx.rect(-VX - 260, yt, VW + 520, H + 400); ctx.clip(); if (up) ctx.globalAlpha = a * orn; } for (let i = i0; X0 + i * w < W + VX + 80; i++) one(i); ctx.restore(); }   // 屋脊上的小兽只在头尾露面，中间不挡火
  ctx.beginPath(); ctx.rect(-VX - 260, yt, VW + 520, H + 400); ctx.clip(); const m = uSpan(t, 40, 160) * (1 - uSpan(t, 330, 392)); if (game.stage !== 'roof') { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a * m; ctx.fillStyle = '#7c4638'; ctx.fillRect(-VX - 260, yt, VW + 520, 900); } ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a * m * 0.75; ctx.fillStyle = '#e0541c'; ctx.fillRect(-VX - 260, yt, VW + 520, 900);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; uGlow(ctx, S.x, yt + 40 * z, 560 * z + S.r * 1.2, '255,120,44', a * 0.75 * rsLife(t) * (0.4 + 0.6 * m), 0.16); uGlow(ctx, S.x, yt + 34 * z, 220 * z + S.r * 0.5, '255,200,110', a * 0.55 * rsLife(t) * m, 0.12); ctx.restore();
}
// 屋瓦、灯笼、碎木片被太阳吸起来，绕着弯往上飞
function rsDebris(ctx, S, t, C) {
  if (t < 146 || t > 300) return; const n = lite() ? 26 : 64, y0 = glPj(C, 0, H / 2 + (470 - H / 2) * 2.5, 1500)[1], out = Math.max(0, t - 240);
  for (let i = 0; i < n; i++) { const h = j => uHash(i * 4.9 + j), T0 = 146 + 64 * h(1), T = 60 + 50 * h(2), u = (t - T0) / T; if (u < 0 || u > 1.6) continue; const x0 = -60 + 1400 * h(3), an = Math.atan2(y0 - S.y, x0 - S.x) + u * (h(4) - 0.5) * 1.6, r0 = Math.hypot(x0 - S.x, y0 + 60 * h(5) - S.y), r = lerp(r0, S.r * (0.75 + 0.5 * h(6)), u * u * (0.6 + 0.4 * u)) + out * (10 + 14 * h(9)), x = S.x + Math.cos(an) * r, y = S.y + Math.sin(an) * r, sz = (4 + 9 * h(7)) * (0.7 + 0.8 * u); if (r < S.r * 0.6) continue;
    ctx.save(); ctx.globalAlpha = Math.min(1, u * 8) * (1 - uSpan(u, 1.2, 1.6)); ctx.translate(x, y); ctx.rotate(i + t * 0.16 * (h(8) - 0.5)); if (i % 7 === 0 && IMG.fx_gl_lan) ctx.drawImage(IMG.fx_gl_lan, -sz * 1.6, -sz * 2, sz * 3.2, sz * 4.2); else { const sq = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.11 + i)); ctx.fillStyle = '#2a0f10'; ctx.beginPath(); ctx.moveTo(-sz, -sz * 0.5 * sq); ctx.lineTo(sz * 0.9, -sz * 0.6 * sq); ctx.lineTo(sz, sz * 0.45 * sq); ctx.lineTo(-sz * 0.8, sz * 0.6 * sq); ctx.fill(); ctx.strokeStyle = '#ffb060'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-sz, -sz * 0.5 * sq); ctx.lineTo(sz * 0.9, -sz * 0.6 * sq); ctx.stroke(); } ctx.restore(); }
}
// ---------- 人 ----------
// [第几格, 往前几步, 前倾, 下蹲, 头, 前手(大臂 小臂), 后手, 前脚(大腿 小腿), 后脚, 拧腰, 弓背]
// 他在屏幕哪里：脚的位置 [x, y, 多大, 转多少]。被链子弹上去 → 翻一圈 → 打 → 顺着力气翻下来滑行（姿势在 03h_ult_red_act.js）
const RS_HX = 0.03, RS_HY = 0.2;   // 对手绑在太阳上的哪里（按半径算）
const rsPush = t => glS(t, [[241, 0], [247, 3], [255.5, 0], [258.8, 15], [267, 12], [270.5, 32], [278, 27], [281.5, 60]]);   // 打中以后拳头往里推多深：两次加力，第三次打穿
const RS_SRG = [[245, 1], [258, 0.38], [269, 0.6], [280, 1]], rsPulse = (t, w) => RS_SRG.reduce((v, [q, m]) => v + (t >= q ? m * Math.exp(-(t - q) / w) : 0), 0);   // 炸开、加力一、加力二、打穿：各多重
const rsFoeS = r => r * 0.0019;
function rsSelfAt(F, t, C) {
  const m = rsMot(t), gp = (x, l) => glPj(C, x, GROUND - rsLift(F.uh, t) - l, 0), p = gp(m[14] + rsOff(F, t), 0); if (t < RS_FLY || t >= RS_DOWN) return [p[0], p[1], p[2], 0];
  // 出拳时：反推脚在哪，让拳头正好落在对手肚子上
  const hitAt = T => { const c = rsCamAt(F, T), S = rsSun(F, T, c), fs = rsFoeS(S.r), h = rsHand(F, Math.max(T, 241)); return [S.x + RS_HX * S.r + (rsPush(T) - 78) * fs - h[0] * fs * 1.04, S.y + RS_HY * S.r - 8 * fs - h[1] * fs * 1.04, fs * 1.04]; };
  if (t <= 282) { const h = hitAt(Math.max(t, 222)), g = [p[0], glS(t, [[200, p[1]], [206, 650], [240, 600]])], ex = glS(t, [[202, 0], [206, 0.03], [214, 0.3], [222, 0.78], [228, 1]]), ey = glS(t, [[202, 0], [204, 0.12], [208, 0.6], [212, 0.86], [218, 1.0], [224, 1.04], [230, 1]]), gap = glS(t, [[222, 70], [229, 36], [233, 24], [238, 34], [240, 0]]) * h[2], dy = glS(t, [[222, 40], [232, 14], [238, 16], [240, 0]]) * h[2]; return [lerp(g[0], h[0] - gap, ex), lerp(g[1], h[1] + dy, ey), lerp(p[2], h[2], uEase(uSpan(t, 203, 222))), 0]; }
  const a = hitAt(282), u = uSpan(t, 282, RS_DOWN), q = gp(m[14], 0); return [lerp(a[0], q[0], uEase(u)) + 150 * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - u * 0.4), lerp(a[1], q[1], Math.pow(u, 1.9)) - 90 * Math.sin(u * Math.PI), lerp(a[2], q[2], uOut(u * 0.8 + 0.2 * u)), 0];
}
const RS_FLY = 202, RS_DOWN = 312, RS_AIR = 60;   // 脚离地的时候整个人往上抬一点画，脚就不会被压在地面上
function rsBody(F, t) {   // 摆好第 t 格的身体，脚底在 (0, GROUND)
  const m = rsMot(t), q = Object.create(F), p = new Array(14).fill(0), c = Math.cos(m[17]), air = m[15] > 2 || (t >= RS_FLY && t < RS_DOWN - 1) || Math.abs(Math.sin(m[16] / 2)) > 0.1; p[11] = m[11]; p[12] = m[12]; p[13] = m[13]; q.update = null; q.pose = rsPoseM(m); if (t < 8) { const k = uEase(t / 8), g = glMix(F.pose, q.pose, k); g.tw = m[11]; q.pose = g; } q.pose.rot = air ? m[16] : 0;
  q.hk = [0, 0]; q.sk = {}; q.face = c >= 0 ? 1 : -1; q.fsx = Math.max(0.46, Math.abs(c)); q.x = 0; q.y = GROUND - (air ? RS_AIR : 0); q.state = 'action'; q.mo = Object.assign({ bx: 0, by: 0 }, F.mo, { p, hem: m[18], wF: m[19], wB: m[20] }); computeSkel(q); q.dy = air ? RS_AIR - m[15] : 0; return q;
}
const rsOf = (q, a) => { const w = toWorld(q, a[0], a[1]); return [w[0] * q.fsx, w[1] - GROUND + q.dy]; };
let RS_HD = null; const rsHand = (F, T) => { if (!RS_HD || RS_HD.T !== T) { const q = rsBody(F, T); RS_HD = { T, h: rsOf(q, q.sk.hdF) }; } return RS_HD.h; };
function rsSelf(F, t, C) {   // 摆好这一格的他：q 是另存的一份，hF / hB / sh 是两只手、肩膀在屏幕哪里
  const q = rsBody(F, t), A = rsSelfAt(F, t, C), at = a => { const w = rsOf(q, a); return [A[0] + w[0] * A[2], A[1] + w[1] * A[2]]; };
  return { q, x: A[0], y: A[1], s: A[2], r: 0, hF: at(q.sk.hdF), hB: at(q.sk.hdB), eF: at(q.sk.elF), sh: at([q.sk.sh[0] - 5, q.sk.sh[1] - 7]), hip: at([0, 0]), face: q.face };
}
function rsMan(ctx, q, x, y, s, r, rim, ra, dark) {   // rim：[颜色, 往哪边错开]
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); if (q.dy !== undefined) ctx.translate(0, q.dy - GROUND); if (ra > 0.02) for (const [col, dx, dy, a] of rim) uRim(ctx, q, col, dx, dy, a * ra); drawFighter(ctx, q); if (dark) uBacklit(ctx, q, dark[0], dark[1]); ctx.restore();
}
const RS_RIM = [['#ff7a2c', 3.0, 0.9, 0.3], ['#ff7a2c', 3.4, -0.9, 0.3], ['#ff8a3a', 2.6, -2.2, 0.32], ['#ff9a48', 1.9, 0.2, 0.4], ['#ffb866', 1.3, -1.3, 0.45]];   // 几层淡的叠起来，毛边不会变成锯齿
function rsSelfDraw(ctx, F, t, C, M) {
  if (t < 206 || t > 306) { const l = (rsLift(F.uh, t) + rsMot(t)[15]) * M.s, gy = t < 206 && t >= RS_FLY || t > 306 && t < RS_DOWN ? glPj(C, 0, GROUND, 0)[1] - M.y : l; ctx.save(); ctx.globalAlpha *= 0.4 / (1 + gy * 0.012); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(M.x, M.y + gy + 4 * M.s, 66 * M.s, 11 * M.s, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  const w = uSpan(t, 40, 90) * (1 - uSpan(t, 380, 410)); rsMan(ctx, M.q, M.x, M.y, M.s, M.r, lite() ? RS_RIM.slice(2) : RS_RIM, w, w > 0 ? ['#2a0a0c', 0.16 * w * (t > 240 && t < 284 ? 0.4 : 1)] : null);
}
// 对手：被打上天 → 被链子缠住拖到太阳上 → 绑在上面 → 被打进去 → 从火里喷出来，斜着砸回地上
const RS_LX = 384, RS_LS = 52;   // 砸在离他多远、再滑多远
const rsLandX = (F, t) => { const X = lerp(clamp(F.uc + F.uf * RS_LX, ARENA_L, ARENA_R), F.opp.x, uEase(uSpan(t, 364, 410))); return (X - F.uc) * F.uf + RS_LS * Math.exp(-Math.max(0, t - 344) / 6); };
// 胸口在屏幕哪里 [x, y, 多大, 转多少, 看得见多少]
function rsFoeAt(F, t, C) {
  const S = rsSun(F, t, C), fs = rsFoeS(S.r), on = [S.x + RS_HX * S.r, S.y + RS_HY * S.r - 20 * fs];
  if (t < 82) { const g = glPj(C, 92 + rsOff(F, t), GROUND - 118, 0), K = [[28, g[0], g[1], g[2], -0.1], [38, g[0] + 22, g[1] - 86 * g[2], g[2], -0.5], [47, 668, 190, 0.66, -2.0], [58, 742, 82, 0.44, -3.6], [70, 776, 66, 0.36, -5.0], [75, 780, 84, 0.34, -5.5], [82, on[0], on[1], fs, -TAU + 0.12]], c = j => glS(t, K.map(q => [q[0], q[j]])); return [c(1), c(2), c(3), c(4), 1]; }
  if (t < 240) { const j = 0.12 * Math.sin((t - 159) * 0.45) * Math.exp(-Math.max(0, t - 159) / 14) * (t > 159) + 0.1 * Math.sin((t - 138) * 0.6) * Math.exp(-Math.max(0, t - 138) / 9) * (t > 138) + 0.05 * Math.sin(t * 0.7) * Math.exp(-(t - 82) / 12); return [on[0], on[1], fs, glS(t, [[82, 0.12], [104, 0.06], [146, 0.16], [200, 0.05], [240, 0.08]]) + j, 1]; }
  if (t < 280) return [on[0] + (6 + rsPush(t)) * fs, on[1] - 2 * fs, fs, 0.1 + 0.05 * rsPulse(t, 6), 1];
  if (t < 324) {   // 打穿：从太阳背面带着火柱喷出去，翻着飞上天
    const c = rsCamAt(F, 280), S1 = rsSun(F, 280, c), f1 = rsFoeS(S1.r), x0 = S1.x + RS_HX * S1.r + (6 + rsPush(280)) * f1, y0 = S1.y + RS_HY * S1.r - 22 * f1;
    return [glS(t, [[280, x0], [284, x0 + 150], [289, 1000], [295, 1120], [304, 1190], [314, 1170], [324, 1120]]), glS(t, [[280, y0], [284, y0 - 30], [289, 210], [295, 120], [304, 44], [314, 20], [324, 70]]), glS(t, [[280, f1], [284, f1 * 0.62], [289, 0.72], [295, 0.44], [304, 0.27], [314, 0.23], [324, 0.24]]), glS(t, [[280, 0.2], [284, 0.5], [324, 5.88]]), 1]; }
  const g = glPj(C, rsLandX(F, 344), GROUND - 34, 0), u = uSpan(t, 324, 344), e = Math.pow(u, 1.7); return [lerp(1120, g[0], e), lerp(70, g[1], e), lerp(0.24, g[2], Math.pow(u, 2)), lerp(-0.4, -0.95, uEase(u)), 1];
}
function rsFoe(F, pose, face, lying) { const o = F.opp, q = Object.create(o); q.update = null; q.pose = pose; q.sk = {}; q.face = face; q.x = 0; q.y = 0; q.state = lying ? 'down' : 'held'; q.heldRot = 0; computeSkel(q); return q; }
let RS_OC = null;
const rsBend = t => t < 240 || t > 286 ? 0 : glS(t, [[241, 26], [247, 20], [255.5, 14], [258.8, 28], [267, 20], [270.5, 33], [278, 22], [281, 34], [286, 0]]);   // 肚子被顶进去多深
function rsBent(ctx, q, sc, by, B) {   // 先画到一张小图上，再一条条往后错：只有肚子那一圈凹进去，头（照片）和手脚不动
  const D = 168, S = Math.round(clamp(sc * K * (lite() ? 0.8 : 1), 1, 2.4) * 4) / 4, n = Math.ceil(D * 2 * S); if (!RS_OC) RS_OC = document.createElement('canvas'); if (RS_OC.width !== n) RS_OC.width = RS_OC.height = n; const g = RS_OC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.setTransform(S, 0, 0, S, D * S, (D - by) * S); for (const [dx, dy, col, a] of lite() ? [[2.6, -1.4, '#ffd890', 0.9]] : [[-2.6, 0, '#ffe9b0', 0.9], [2.4, -1.6, '#ffc264', 0.85]]) uRim(g, q, col, dx, dy, a); drawFighter(g, q);
  const top = -34, bot = 38, st = lite() ? 6 : 3; ctx.drawImage(RS_OC, 0, 0, n, (D + top) * S, -D, by - D, D * 2, D + top + 0.4); ctx.drawImage(RS_OC, 0, (D + bot) * S, n, (D - bot) * S, -D, by + bot, D * 2, D - bot);
  const dx = y => { const u = (y - 2) / 17; return B * Math.exp(-u * u) * clamp((y - top) / 8, 0, 1) * clamp((bot - y) / 8, 0, 1); };
  for (let y = top; y < bot; y += st) { const d0 = dx(y), m = (dx(y + st) - d0) / st; ctx.save(); ctx.transform(1, 0, m, 1, d0 - m * (by + y), 0); ctx.drawImage(RS_OC, 0, (D + y) * S, n, (st + 0.35) * S, -D, by + y, D * 2, st + 0.35); ctx.restore(); }   // 每一条都斜着接上下一条，边是顺的
}
function rsFoeDraw(ctx, F, t, C) {
  if (t >= 344) {   // 斜着撞进地面，停住；再顺着坑往前滑一小段
    const hit = 1 - uOut((t - 344) / 6), w = uOut((t - 344) / 6), q = rsFoe(F, P({ ly: 1, rot: -Math.PI / 2, lean: 0, aF: [lerp(1.2, 2.6, w), 0.2], aB: [lerp(3.6, 2.9, w), 0.1], lF: [lerp(0.9, 0.15, w), lerp(-0.8, -0.05, w)], lB: [lerp(0.5, -0.05, w), lerp(-0.6, -0.1, w)], hd: 0.2 }), -1, 1), p = glPj(C, rsLandX(F, t), GROUND, 0), a = 1 - uSpan(t, 388, 412);
    { const fi = 1 - uSpan(t, 368, 392); uGlow(ctx, p[0], p[1] + 2 * p[2], 210 * p[2], '255,120,36', 0.75 * fi, 0.16); uGlow(ctx, p[0], p[1], 120 * p[2], '255,206,120', 0.6 * fi, 0.14); if (fi < 1) { ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.4 * (1 - fi)})`; ctx.beginPath(); ctx.ellipse(p[0], p[1] + 4 * p[2], 110 * p[2], 11 * p[2], 0, 0, TAU); ctx.fill(); ctx.restore(); } }   // 火里没有影子，是被火照亮的地；火退了影子才回来
    ctx.save(); if (hit > 0) { ctx.beginPath(); ctx.rect(p[0] - 600, p[1] - 700, 1200, 700 + 20 * p[2]); ctx.clip(); } rsMan(ctx, q, p[0] + 16 * hit * p[2], p[1] + (8 + 2 * hit) * p[2], p[2], -0.6 * hit, [['#ff9a50', 0, -2.4, 0.9]], a, ['#1c0608', 0.16 * a]); ctx.restore(); return;
  }
  const A = rsFoeAt(F, t, C); if (A[4] <= 0.01) return; const q = rsFoe(F, rsFoePose(t), -1), c = [q.sk.sh[0] * 0.45 * -1, -q.sk.hipH + q.pose.bob + q.sk.sh[1] * 0.45], j = t < 38 && game.hitstop > 1 ? (game.hitstop % 2 ? 3 : -3) : 0, w = uSpan(t, 44, 78), fz = t >= 240 && t < 288, bd = rsBend(t);
  ctx.save(); ctx.globalAlpha *= A[4]; ctx.translate(A[0] + j, A[1]); ctx.rotate(A[3]); ctx.scale(A[2], A[2]); ctx.translate(-c[0], -c[1]); const e = 1 / Math.max(0.35, A[2]);
  if (bd > 0) { rsBent(ctx, q, A[2], -q.sk.hipH + q.pose.bob - 17, bd); ctx.restore(); return; }
  if (w > 0) for (const [dx, dy, col] of fz ? [[3, 0, '#fffbe6'], [-3, 0, '#fffbe6'], [0, -3, '#ffe9a8']] : [[2.4, 0, '#fff0c4'], [-2.4, -1, '#ffd890']]) uRim(ctx, q, col, dx * e, dy * e, w); drawFighter(ctx, q); if (w > 0) uBacklit(ctx, q, '#2a0608', (fz ? 0.12 : 0.3) * w); ctx.restore();
}
// ---------- 火链：一节扣一节，扁的侧的轮着来 ----------
// 一节：中心 (x, y)，朝 an，长 L，压扁 sq（顺着链子的方向被透视缩短）；roll 0～7 滚到哪面，hot 0～1 多红
function rsLink(ctx, x, y, an, L, roll, hot, sq = 1, a = 1) {
  const im = rsIm('link'); if (!im || L < 1.5) return; const j = ((roll % 8) + 8) % 8 | 0, h = L * 112 / 176; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(an); ctx.scale(sq, 1); ctx.drawImage(im, j * 176, 0, 176, 112, -L / 2, -h / 2, L, h); if (hot > 0.02) { ctx.globalAlpha = a * Math.min(1, hot); ctx.drawImage(im, j * 176, 112, 176, 112, -L / 2, -h / 2, L, h); } ctx.restore();
}
// 沿着一条线排链子。pt(u) → [x, y]，len(u) 这里一节多长；先画躺平的再画立着的，看着才是互相扣住
function rsRun(ctx, pt, len, u0, u1, hot, a = 1, ph = 0) {
  const N = 260, Q = [], du = 1 / 90; let u = u0, i = ph, p = pt(u); for (let g = 0; g < N && u < u1; g++) { const L = len(u), st = L * 0.64; let v = u, q = p, d = 0; while (d < st && v < u1) { const w = Math.min(u1, v + du * 0.25), z = pt(w); d += Math.hypot(z[0] - q[0], z[1] - q[1]); v = w; q = z; } if (d < st * 0.3) break; Q.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0]), L, i++, (u + v) / 2]); u = v; p = q; }
  for (const k of [0, 1]) for (const [x, y, an, L, n, m] of Q) if ((n & 1) === k) rsLink(ctx, x, y, an, L, k ? 4 + (uHash(n) > 0.6 ? 1 : 0) : (uHash(n) > 0.5 ? 0 : 7), hot(m), 1, a);
  return Q.length;
}
const RS_BD = [[-0.35, 0.22], [0.55, 0.19], [-1.12, 0.24]];   // 绕在太阳上的几圈：斜多少、鼓出来多少
// 绕在太阳上的一圈：贴着球面走，到边上越来越短，再往后就被球挡住（画的时候按球的圆裁掉）
const rsBand = (S, b, a) => { const [tl, bw] = RS_BD[b], c = Math.cos(tl), s = Math.sin(tl), X = Math.cos(a) * 1.012, Y = Math.sin(a) * bw * 1.02; return [S.x + (X * c - Y * s) * S.r, S.y + (X * s + Y * c) * S.r]; };
const RS_QA = 0.6 * Math.PI;   // 手上那条链子从这里搭上球面，右半圈就是它自己接着绕过去的
function rsBands(ctx, S, t, a) {
  const L = S.r * 0.172, rim = f => { ctx.save(); ctx.beginPath(); ctx.arc(S.x, S.y, S.r * 0.982, 0, TAU); ctx.clip(); f(); ctx.restore(); };   // 只有靠边的几节要按球的圆裁，中间的照常画（省手机）
  for (const [b, t0, t1] of [[2, 80, 86], [1, 78, 84], [0, 76, 81]]) { const g = uSpan(t, t0, t1); if (g <= 0) continue; const D = 0.64 * L / (S.r * 1.012), A0 = b ? Math.PI + D * 1.6 : RS_QA, A1 = lerp(A0, -D * 1.6, g), Q = []; for (let i = 0, q = A0; q > A1 && i < 80; i++, q -= D) Q.push([q, i]);
    if (!lite()) rim(() => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a1004'; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const p = rsBand(S, b, clamp(lerp(A0, A1, i / 24), 0.34, Math.PI - 0.34)); i ? ctx.lineTo(p[0], p[1] + L * 0.14) : ctx.moveTo(p[0], p[1] + L * 0.14); } for (const [w, q] of [[0.5, 0.1], [0.34, 0.12], [0.18, 0.12]]) { ctx.globalAlpha = a * q; ctx.lineWidth = L * w; ctx.stroke(); } });   // 压在球面上的影子
    const one = (q, i) => { const p = rsBand(S, b, q); if (p[0] < -VX - L || p[0] > W + VX + L || p[1] < -L || p[1] > H + L) return; const p0 = rsBand(S, b, q + D / 2), p1 = rsBand(S, b, q - D / 2), z = Math.max(0, Math.sin(q)), d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / (0.64 * L), hot = 0.2 + 0.34 * uHash(i * 3 + b) + 0.2 * Math.sin(t * 0.15 + i) + 0.3 * (1 - z); rsLink(ctx, p[0], p[1], Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), L * (0.8 + 0.22 * z), i & 1 ? 4 : z < 0.5 ? 2 : 0, hot, clamp(d * 1.02, 0.3, 1), a); }, edge = q => Math.sin(q) < 0.42;
    rim(() => { for (const k of [0, 1]) for (const [q, i] of Q) if ((i & 1) === k && edge(q)) one(q, i); }); for (const k of [0, 1]) for (const [q, i] of Q) if ((i & 1) === k && !edge(q)) one(q, i); }
}
// 手到太阳那一段。甩出去时尖端先飞，追上人，再绕过去；绷直是从手这头一节节传过去的
function rsChainEnd(F, t, C) { const S = rsSun(F, t, C); return [S, rsBand(S, 0, RS_QA)]; }
const rsPhi = t => { const q = t - 46; return Math.PI + TAU * (0.035 * q + 0.002 * q * q); };   // 抡到哪个方向：越转越快
function rsWhirlAt(M, t, u) {   // 抡圈时链子上 u 处（0 手 1 尖）：[x, y, 远近（正 = 靠镜头）]。从手里升到头顶那个圈上，尖端拖在后面，转得慢时往下坠
  const f = uEase(uSpan(t, 45, 56)), sp = uSpan(t, 46, 66), an = rsPhi(t) - (1.5 - 0.7 * sp) * u, R = (80 + 190 * f + 50 * sp) * M.s * u, w = uEase(uSpan(u, 0, 0.45)), ox = M.sh[0] + (M.sh[0] - M.hip[0]) * 1.4, oy = M.sh[1] - 74 * M.s; return [lerp(M.hF[0], ox, w) + Math.cos(an) * R, lerp(M.hF[1], oy, w) + Math.sin(an) * R * 0.3 + (1 - sp) * 80 * M.s * u * u, Math.sin(an)];
}
function rsWhirl(ctx, F, t, C, M, near) {   // near：只画靠镜头的那半圈（画在人前面）
  if (t < 44 || t >= 71) return; const a = uSpan(t, 44, 48), L = 34 * M.s, R = (80 + 190 * uEase(uSpan(t, 45, 56))) * M.s, n = Math.max(3, Math.round(R * 1.35 / (L * 0.64)));
  const N = 26, Q = []; for (let g = 0; g <= N; g++) { const T = t - g * 0.4; if (T < 46) break; Q.push(rsWhirlAt(M, T, 0.98)); }   // 链子尖扫过的火带：前头亮、尾巴散
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (const [w, col, al] of [[34, '#ff4a10', 0.28], [18, '#ff8a2a', 0.5], [7, '#ffe6a0', 0.85]]) for (let g = 0; g + 1 < Q.length; g++) { if ((Q[g][2] > 0) !== near) continue; const f = 1 - g / N; ctx.globalAlpha = a * al * f; ctx.strokeStyle = col; ctx.lineWidth = w * M.s * (0.25 + 0.75 * f); ctx.beginPath(); ctx.moveTo(Q[g][0], Q[g][1]); ctx.lineTo(Q[g + 1][0], Q[g + 1][1]); ctx.stroke(); } ctx.restore();
  for (let g = 0; g < Q.length - 2; g += 2) { if ((Q[g][2] > 0) !== near) continue; const f = 1 - g / N; uFlame(ctx, Q[g][0], Q[g][1], (50 + 70 * f) * M.s, t * 0.9 + g * 3.7, { rot: Math.atan2(Q[g][1] - Q[g + 2][1], Q[g][0] - Q[g + 2][0]) - Math.PI / 2, a: 0.7 * f * a, wide: 1.1, add: 1, flip: g & 2 }); }
  for (const k of [0, 1]) for (let i = 0; i < n; i++) { if ((i & 1) !== k) continue; const u = (i + 0.5) / n, p = rsWhirlAt(M, t, u); if ((p[2] > 0 || u < 0.2) !== near) continue; const p0 = rsWhirlAt(M, t, i / n), p1 = rsWhirlAt(M, t, (i + 1) / n), l = L * (1 + 0.28 * p[2]), d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / (l * 0.64); rsLink(ctx, p[0], p[1], Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), l, k ? 4 : 0, 0.35 + 0.6 * u, clamp(d, 0.45, 1.3), a); }
}
function rsChain(ctx, F, t, C, M, a) {
  if (t < 71 || t >= 241) return; const [S, A] = rsChainEnd(F, t, C), sd = uEase(uSpan(t, 100, 107)) * (1 - uEase(uSpan(t, 188, 196))), rel = 213, h0 = [lerp(M.hF[0], M.sh[0], sd), lerp(M.hF[1], M.sh[1], sd)]; let h = h0;
  const L0 = 40 * M.s, L1 = S.r * 0.172, vib = [[83, 9], [138, 10], [160, 12], [202, 10]].reduce((v, [q, m]) => v + (t >= q ? m * Math.exp(-(t - q) / 6) * Math.sin((t - q) * 2.4) : 0), 0) + (t > 90 && t < 158 ? (uHash(t) - 0.5) * 2 : 0);
  if (t < 81) {   // 甩出去：尖端先飞，后面的跟着甩成一道弧，追上半空的人，再绕上太阳
    const W0 = rsWhirlAt(M, 71, 1), tipAt = q => { const f = rsFoeAt(F, Math.min(q, 81), C), K = [[71, W0[0], W0[1]], [72.6, M.sh[0] - 60 * M.s, M.sh[1] - 260 * M.s], [75.5, f[0], f[1]], [80, A[0], A[1]]]; return [glS(q, K.map(z => [z[0], z[1]])), glS(q, K.map(z => [z[0], z[2]]))]; }, T = tipAt(t), Q = tipAt(Math.max(71, t - 2.2)), k = 1 - uSpan(t, 77, 81), mx = (h[0] + T[0]) / 2, my = (h[1] + T[1]) / 2, c = [lerp(mx, Q[0], 0.75 * k), lerp(my, Q[1] - 60 * k, 0.75 * k)], pt = u => { const v = 1 - u; return [v * v * h[0] + 2 * v * u * c[0] + u * u * T[0], v * v * h[1] + 2 * v * u * c[1] + u * u * T[1]]; };
    rsRun(ctx, pt, u => L0 * Math.pow(Math.max(L0 * 0.45, L1) / L0, u), 0, 1, u => 0.4 + 0.6 * u, a); uFlame(ctx, T[0], T[1], 170, t, { rot: Math.atan2(T[1] - Q[1], T[0] - Q[0]) - Math.PI / 2, a: 0.9, add: 1 }); uGlow(ctx, T[0], T[1], 90, '255,150,60', 0.8); return;
  }
  if (t > rel) { const e = t - rel, d = Math.min(1, e / 9); h = [lerp(h0[0], A[0] - 150 + 70 * Math.sin(e * 0.3), d), lerp(h0[1], A[1] + 250 - 30 * Math.sin(e * 0.45), d)]; }   // 松手以后，断头还挂在太阳上晃
  const dx = A[0] - h[0], dy = A[1] - h[1], D = Math.hypot(dx, dy) || 1, nx = -dy / D, ny = dx / D, sag = glS(t, [[159, 0], [166, 0], [172, 8], [177, 16], [186, 6], [194, 0], [213, 0], [220, 26]]);
  const V = rsBand(S, 0, RS_QA - 0.05), W0 = rsBand(S, 0, RS_QA + 0.05), vl = Math.hypot(V[0] - W0[0], V[1] - W0[1]) || 1, on = (1 - uSpan(t, 160, 166)), BU = 0.6, ln = u => { if (u <= BU || !on) return [h[0] + dx * u, h[1] + dy * u]; const v = (u - BU) / (1 - BU), v2 = v * v, v3 = v2 * v, q0 = 2 * v3 - 3 * v2 + 1, m0 = v3 - 2 * v2 + v, q1 = 3 * v2 - 2 * v3, m1 = v3 - v2, k = D * (1 - BU), f = j => { const e0 = [dx, dy][j], T1 = lerp(e0 / D, (V[j] - W0[j]) / vl, on); return q0 * (h[j] + e0 * BU) + m0 * e0 * (1 - BU) + q1 * A[j] + m1 * T1 * k; }; return [f(0), f(1)]; };
  const pt = u => { const [bx, by] = ln(u), w = (vib + sag * (1 + 0.25 * Math.sin(u * 7 - t * 0.35))) * Math.sin(u * Math.PI); return [bx + nx * w, by + ny * w]; }, len = u => L0 * Math.pow(L1 / L0, u);
  for (let i = 0; i <= 9; i++) { const u = i / 9, p = pt(u); uGlow(ctx, p[0], p[1], len(u) * 2.6, '255,96,24', (0.10 + 0.08 * uHash(i + (t >> 2))) * a); }
  const heat = u => clamp(0.15 + 0.75 * uHash(Math.floor(u * 34) * 1.7) * (0.6 + 0.4 * Math.sin(t * 0.2 + u * 30)) + 0.6 * Math.max(0, 1 - Math.abs(u - ((t * 0.035) % 1.4 - 0.1)) * 9) + (u > 0.86 ? (u - 0.86) * 4 : 0) + (u < 0.1 ? 0.5 : 0), 0, 1);
  rsRun(ctx, pt, len, 0, 1, heat, a);
}
function rsChainNear(ctx, t, M) {   // 搭在肩上、攥在两手里的那一段：画在人前面；手底下还拖着一截
  if (t < 98 || t > 196) return; const L = 38 * M.s, w = uSpan(t, 101, 106) * (1 - uSpan(t, 188, 194)); if (w > 0) { const s = M.sh, b = M.hB, f = M.hF; rsRun(ctx, u => [lerp(s[0], f[0], u), lerp(s[1], f[1], u) - Math.sin(u * Math.PI) * 9 * M.s], () => L, 0, 1, () => 0.45, w); }
  const h = M.hF, d = M.face, gy = M.y + 3 * M.s, g = [h[0] + d * 20 * M.s, Math.max(gy - 2, h[1])]; rsRun(ctx, u => [lerp(h[0], g[0], u) + d * Math.sin(u * 3 + t * 0.25) * 8 * M.s, lerp(h[1], g[1], u)], () => L, 0, 1, () => 0.3, uSpan(t, 98, 104)); rsRun(ctx, u => [g[0] + d * u * 90 * M.s, gy + Math.sin(u * 8 + t * 0.1) * 6 * M.s], () => L, 0, 1, () => 0.12, uSpan(t, 98, 104));
}
function rsWrap(ctx, t, M, a) {   // 缠在手上的几圈：真的攥住；链子崩了，剩下的还缠在手腕上，站起来时才滑下来
  if (t < 40 || t >= 371) return; const g = uSpan(t, 40, 48), h = M.hF, e = M.eF, an = Math.atan2(h[1] - e[1], h[0] - e[0]), L = 27 * M.s, sl = uEase(uSpan(t, 366, 371)) * 14; for (let i = 0; i < 3; i++) { const d = (-6 - i * 9 + sl) * M.s; rsLink(ctx, h[0] + Math.cos(an) * d, h[1] + Math.sin(an) * d, an + Math.PI / 2 + 0.25 * (i - 1), L, i & 1 ? 5 : 3, 0.45 + 0.3 * Math.sin(t * 0.2 + i), 1, a * g); }
}
// ---------- 打进太阳那一下 ----------
function rsFist(ctx, t, M) {   // 拳头拉到身后：火从肩膀一路烧到拳头，拉满时最亮；打出去时拖成一条
  const g = uSpan(t, 226, 233), a = g * (1 - uSpan(t, 241, 245)); if (a <= 0) return; const full = uSpan(t, 231, 234), n = lite() ? 8 : 14; uGlow(ctx, M.hF[0], M.hF[1], (90 + 40 * full) * M.s, '255,120,36', 0.8 * a);
  for (let i = 0; i < n; i++) { const u = i / (n - 1); if (u > g * 1.1) break; const e = u < 0.45 ? [lerp(M.sh[0], M.eF[0], u / 0.45), lerp(M.sh[1], M.eF[1], u / 0.45)] : [lerp(M.eF[0], M.hF[0], (u - 0.45) / 0.55), lerp(M.eF[1], M.hF[1], (u - 0.45) / 0.55)]; uFlame(ctx, e[0], e[1] + 6 * M.s, (40 + 92 * u * u + 26 * uHash(i * 3 + (t >> 1))) * M.s * (0.5 + 0.5 * g), t * 0.9 + i * 4.1, { rot: -0.5 - 0.75 * u + 0.5 * (uHash(i) - 0.5), a: 0.8 * a, wide: 1.15, add: i & 1, flip: i & 1 }); }
  uGlow(ctx, M.hF[0], M.hF[1], 46 * M.s * (1 + 0.15 * Math.sin(t * 1.9)), '255,226,150', 0.95 * a * full);
}
function rsLaunch(ctx, F, t, C, M) {   // 弹上去：脚下拖一条火，身体两边一道道风
  const g = uSpan(t, 202, 205) * (1 - uSpan(t, 212, 218)); if (g <= 0) return; const A = [M.x, M.y - 30 * M.s], n = lite() ? 3 : 6; for (let i = 0; i < n; i++) uFlame(ctx, A[0] + (uHash(i) - 0.5) * 34 * M.s, A[1] + 10 * M.s, (70 + 150 * uHash(i * 3)) * M.s * g, t * 0.9 + i * 4.7, { rot: Math.PI + (uHash(i * 5) - 0.5) * 0.4 - 0.12, a: 0.55 * g, wide: 0.7, add: i < 2, flip: i & 1 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffe9bc'; for (let i = 0; i < 12; i++) { const h = j => uHash(i * 6.3 + j + (t >> 1) * 1.7), x = A[0] + (h(1) - 0.5) * 420 * M.s, y = A[1] - 120 * M.s + (h(2) - 0.4) * 460 * M.s, l = (90 + 190 * h(3)) * M.s; if (Math.abs(x - A[0]) < 62 * M.s) continue; ctx.globalAlpha = 0.5 * g * h(4); ctx.beginPath(); ctx.moveTo(x - 2, y + l); ctx.lineTo(x, y); ctx.lineTo(x + 2, y + l); ctx.fill(); } ctx.restore();
}
// 出拳前六格：四周暗下来，火一缕缕往拳头里收
const rsDim = t => uEase(uSpan(t, 232, 239)) * (t < 240 ? 1 : 0);
function rsSuck(ctx, t, M) {
  const g = rsDim(t); if (g <= 0) return; const X = M.hF[0], Y = M.hF[1], n = lite() ? 9 : 20; for (let i = 0; i < n; i++) { const h = j => uHash(i * 6.1 + j), an = h(1) * TAU, u = ((t - 232) / 7 * (0.7 + 0.5 * h(2)) + h(3) * 0.5) % 1, r = lerp(560, 24, u * u) * (0.7 + 0.5 * h(4)), L = (190 * (1 - u) + 40) * (0.6 + 0.6 * h(5)), a = an + 0.7 * (1 - u); uFlame(ctx, X + Math.cos(a) * r, Y + Math.sin(a) * r, L, t * 0.8 + i * 5.3, { rot: a + Math.PI / 2 + 0.35, wide: 0.55, a: 0.85 * g * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), flip: i & 1, add: 1 }); }
}
function rsRift(ctx, X, Y, s) {   // 接触那五格：全黑，只有从拳头那一点裂开的白金色的光
  ctx.save(); ctx.fillStyle = '#050206'; ctx.fillRect(-VX - 300, -300, VW + 600, H + 600); { const g = ctx.createRadialGradient(X, Y, 0, X, Y, 620 * s); g.addColorStop(0, 'rgba(150,60,14,0.75)'); g.addColorStop(0.4, 'rgba(74,20,8,0.5)'); g.addColorStop(1, 'rgba(5,2,6,0)'); ctx.fillStyle = g; ctx.fillRect(-VX - 300, -300, VW + 600, H + 600); }
  const B = [], arm = (x, y, a0, L, w, q, n) => { const P0 = []; let a = a0; for (let j = 0; j <= n; j++) { P0.push([x, y, w * Math.pow(1 - j / n, 1.25) * (0.6 + 0.8 * uHash(q + j * 1.7))]); a = a0 + (uHash(q + j * 2.9) - 0.5) * (j % 3 === 1 ? 1.0 : 0.16); const l = L / n * (0.5 + uHash(q + j * 4.1)); x += Math.cos(a) * l; y += Math.sin(a) * l; } B.push(P0); return P0; };
  for (let i = 0; i < 13; i++) { const h = j => uHash(i * 8.3 + j), an = (i + 0.7 * (h(1) - 0.5)) / 13 * TAU + 0.2, L = (380 + 760 * h(2)) * s, w = (12 + 34 * h(3) * h(3)) * s, m = arm(X, Y, an, L, w, i * 17, 8); if (h(5) > 0.35) { const p = m[2 + Math.floor(h(6) * 3)]; arm(p[0], p[1], an + (h(9) > 0.5 ? 0.42 : -0.42), L * (0.2 + 0.2 * h(13)), p[2] * 0.62, i * 31, 4); } }
  const shape = m => { ctx.beginPath(); for (const p of B) { const N = p.map((q, j) => { const n = p[Math.min(j + 1, p.length - 1)], b = p[Math.max(0, j - 1)], t = Math.atan2(n[1] - b[1], n[0] - b[0]) + Math.PI / 2; return [Math.cos(t) * q[2] * m, Math.sin(t) * q[2] * m]; }); p.forEach((q, j) => j ? ctx.lineTo(q[0] + N[j][0], q[1] + N[j][1]) : ctx.moveTo(q[0] + N[j][0], q[1] + N[j][1])); for (let j = p.length - 1; j >= 0; j--) ctx.lineTo(p[j][0] - N[j][0], p[j][1] - N[j][1]); ctx.closePath(); } ctx.fill(); };
  ctx.globalCompositeOperation = 'lighter'; for (const [m, c] of [...(lite() ? [] : [[3.2, 'rgba(255,80,14,0.07)'], [2.7, 'rgba(255,80,14,0.08)'], [2.25, 'rgba(255,90,16,0.10)']]), [1.85, 'rgba(255,100,20,0.16)'], [1.5, 'rgba(255,130,30,0.28)'], [1.2, 'rgba(255,190,80,0.6)'], [0.85, '#fff4d4']]) { ctx.fillStyle = c; shape(m); } ctx.restore(); uGlow(ctx, X, Y, 190 * s, '255,196,96', 0.9); uGlow(ctx, X, Y, 84 * s, '255,250,232', 1);
}
// ---------- 地上：绷紧时裂开、脚往后滑、落地、砸地 ----------
function rsPit(ctx, x, R, sd, e, a, dep) {   // 地面整块塌下去：碗口一圈翘起来的瓦，里面往下暗、底下透着火
  if (e < 0 || a <= 0) return; const k = uOut((e + 1.5) / 5); ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, GROUND + 10); const r = R * k, h = r * 0.17 * dep;
  const rim = (m, y) => { ctx.beginPath(); for (let i = 0; i <= 26; i++) { const an = i / 26 * TAU, q = r * m * (1 + 0.13 * (uHash(sd + (i % 26) * 3.1) - 0.5)); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * q, y + Math.sin(an) * q * 0.17); } ctx.closePath(); };
  let g = ctx.createLinearGradient(0, -h, 0, h * 1.6); g.addColorStop(0, '#0b0406'); g.addColorStop(0.55, '#2a0d0c'); g.addColorStop(1, '#6a2412'); rim(1, 0); ctx.fillStyle = g; ctx.fill(); ctx.save(); rim(1, 0); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; g = ctx.createRadialGradient(0, h, 0, 0, h, r * 0.9); g.addColorStop(0, 'rgba(255,120,36,0.5)'); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); rim(1, 0); ctx.strokeStyle = 'rgba(255,150,70,0.55)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}
// 太阳砸到头顶那一下：满城的屋瓦、灯笼同时往上弹起来再落下去
function rsPop(ctx, t, C, near) {
  const e = t - 189; if (e < 0 || e > 52) return; const n = (lite() ? 14 : 34) * (near ? 0.6 : 1), z = near ? 0 : rsCityZ(t), m = 1 + z / RS_F; for (let i = 0; i < n; i++) { const h = j => uHash(i * 9.1 + j + (near ? 70 : 0)), x = near ? -172 + (h(1) - 0.5) * 900 : (h(1) - 0.5) * 2300 * m * 0.62, y0 = near ? GROUND + 2 : H / 2 + (430 + 50 * h(2) - H / 2) * m, v = (near ? 9 + 9 * h(3) : (11 + 12 * h(3)) * m * 0.75), y = y0 - v * e + 0.32 * (near ? 1 : m * 0.8) * e * e; if (y > y0 + (near ? 0 : 60)) continue; const p = glPj(C, x + (h(4) - 0.5) * e * 3, y, z), s = p[2] * (near ? 1 : m * 0.8), sz = (6 + 9 * h(5)) * s; if (p[1] > H + 40 || p[1] < -40) continue; ctx.save(); ctx.translate(p[0], p[1]);
    if (i % 4 === 0 && IMG.fx_gl_lan) { ctx.rotate(Math.sin(e * 0.3 + i) * 0.5); ctx.drawImage(IMG.fx_gl_lan, -sz * 1.4, -sz * 1.8, sz * 2.8, sz * 3.7); } else { ctx.rotate(i + e * 0.22 * (h(6) - 0.5)); ctx.fillStyle = '#2a1114'; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.62, sz, -sz * 0.1); ctx.lineTo(sz * 0.9, sz * 0.5); ctx.quadraticCurveTo(0, sz * 0.02, -sz * 0.92, sz * 0.58); ctx.fill(); ctx.strokeStyle = '#ffa050'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.62, sz, -sz * 0.1); ctx.stroke(); } ctx.restore(); }
}
function rsFeet(ctx, F, t, C) {
  if (t > 183 && t < 232) { const n = lite() ? 10 : 22; for (let i = 0; i < n; i++) { const h = j => uHash(i * 7.9 + j), T0 = 184 + 14 * h(1), e = t - T0; if (e < 0) continue; const p = glPj(C, -172 + (h(2) - 0.5) * 760, GROUND + 6, (h(3) - 0.4) * 60), up = 2.2 * e + 0.09 * e * e + (t > 203 ? (t - 203) * 9 : 0), sz = (7 + 12 * h(4)) * p[2], x = p[0] + Math.sin(t * 0.1 + i) * 5, y = p[1] - up * p[2]; if (y < -40) continue; ctx.save(); ctx.globalAlpha = Math.min(1, e / 4); ctx.translate(x, y); ctx.rotate((h(5) - 0.5) * (0.6 + e * 0.12)); ctx.fillStyle = '#2a1114'; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.62, sz, -sz * 0.1); ctx.lineTo(sz * 0.9, sz * 0.5); ctx.quadraticCurveTo(0, sz * 0.02, -sz * 0.92, sz * 0.58); ctx.fill(); ctx.strokeStyle = '#ffa050'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.62, sz, -sz * 0.1); ctx.stroke(); ctx.restore(); } }
  if (glPj(C, 0, GROUND, 0)[1] > H + 260) return; const low = lite();   // 地面不在画面里就不画
  const z = -RS_F / C.z, at = x => glPj(C, x, GROUND, 0), fl = fn => { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-C.x, -C.y); fn(); ctx.restore(); }, end = 1 - uSpan(t, 384, 410);
  fl(() => {
    if (t < 80) rsPit(ctx, 40, 130, 5, t - 28, 1 - uSpan(t, 48, 70), 0.7); if (t > 188 && t < 330) rsPit(ctx, -172, 330, 27, t - 189, 1 - uSpan(t, 214, 230), 1.1);
    for (const [q, x, R, sd, sc] of [[28, 40, 170, 5, 0.6], [47, 6, 170, 7, 0.5], [73, 90, 170, 8, 0.6], [93, 168, 220, 9, 0.8], [137, 40, 300, 14, 1], [161, -110, 380, 23, 1.3], [189, -172, 560, 27, 1.7], [198, -172, 360, 33, 0.6], [203, -172, 260, 31, 1.2], [313, -110, 240, 41, 1]]) { const e = t - q; if (e < 0 || e > (low ? 70 : 110)) continue; uCracks(ctx, x, GROUND + 10, R, sd, '255,110,30', uOut((e + 1) / 6), Math.max(0, 1.1 - e / 60) * end); uSlabs(ctx, x, GROUND + 8, low ? 6 : 11, R * 0.55, sd, e, [255, 150, 70], [40, 20, 22], -1, Math.max(0, 0.8 - e / 40), uSpan(e, 60, 100)); uRocks(ctx, x, GROUND, (12 + 16 * sc) * (low ? 0.5 : 1) | 0, sd, e * 1.6, { sp: 0.5 * sc + 0.1, sz: 0.7 + 0.4 * sc }); if (e < 26) uRing(ctx, x, GROUND + 6, 30 + uOut(e / 24) * R * 1.5, 11 * (1 - e / 26), '255,150,70', 0.8 * (1 - e / 26)); }
    const groove = (x0, x1, a) => { if (a <= 0 || Math.abs(x1 - x0) < 6) return; ctx.save(); ctx.globalAlpha = 0.85 * a; ctx.fillStyle = '#160709'; ctx.beginPath(); ctx.moveTo(x0, GROUND + 3); for (let i = 0; i <= 8; i++) ctx.lineTo(lerp(x0, x1, i / 8), GROUND - 1 - 4 * uHash(i)); for (let i = 8; i >= 0; i--) ctx.lineTo(lerp(x0, x1, i / 8), GROUND + 9 + 6 * uHash(i * 5)); ctx.fill(); ctx.restore(); uGlow(ctx, x1, GROUND + 5, 60, '255,120,40', 0.4 * a, 0.3); };
    const X = q => rsMot(q)[14]; if (t > 84) groove(X(84) + 40, X(Math.min(t, 98)) + 44, 1 - uSpan(t, 176, 200));   // 鞋底犁出来的沟
    if (t > 312) groove(X(312) + 40, X(Math.min(t, 343)) + 46, 1 - uSpan(t, 384, 404));                                  // 膝盖和拳头刹住的沟
    for (const [a0, a1, o] of [[84, 100, 46], [312, 342, 48]]) if (t > a0 && t < a1) { const v = Math.min(1, Math.abs(X(t) - X(t - 1)) / 4); for (let i = 0; i < 2; i++) uSparks(ctx, X(t) + o, GROUND + 2, 30, (t >> 2) * 3 + i * 7, ((t + i * 2) % 4) * 2 + 1, { sp: 1.3 * v + 0.2, dir: -2.6, spread: 0.6, life: 14 }); uGlow(ctx, X(t) + o, GROUND + 4, 110, '255,150,60', 0.8 * v, 0.4); }
    if (t > 46 && t < 72) { const an = rsPhi(t), f = uSpan(t, 46, 58); uGlow(ctx, X(t) + Math.cos(an) * 170, GROUND + 6 + Math.sin(an) * 10, 260, '255,130,44', 0.75 * f, 0.22); uGlow(ctx, X(t), GROUND + 6, 420, '255,96,30', 0.4 * f, 0.16); }   // 火圈照亮地面
  });
}
const RS_SMK = ['rgba(116,34,20,0.93)', 'rgba(38,14,18,0.95)'], rsPf = () => gpkPuffT(RS_SMK[0]);
// ---------- 一层层叠起来 ----------
function rsBack(ctx, F, k, U, C) {
  const t = C.t, a = rsA(t); if (t < 30) U.screen(() => { ctx.globalAlpha = VFX.dim * (1 - uEase(t / 30)); ctx.drawImage(vignette(), -VX - 40, -40, VW + 80, H + 80); }); else VFX.dim = 0;
  glScr(ctx, F, k, U, C, () => {
    const S = rsSun(F, t, C), M = rsSelf(F, t, C), dm = rsDim(t), dark = q => { if (dm <= 0) return; const g = ctx.createRadialGradient(M.hF[0], M.hF[1], 60, M.hF[0], M.hF[1], 760); g.addColorStop(0, `rgba(30,6,4,${0.35 * q * dm})`); g.addColorStop(1, `rgba(6,1,4,${q * dm})`); ctx.fillStyle = g; ctx.fillRect(-VX - 300, -300, VW + 600, H + 600); };
    if (a > 0) {
      const over = t >= 169 && t < 240, sun = () => { rsTrail(ctx, F, t, C); rsSunDraw(ctx, rdSun(S, C.T), t, a); rdPulse(ctx, S, C.T); dark(0.86); if (t >= 80 && t < 280 && over) { rsBands(ctx, S, t, a); dark(0.5); rsFoeDraw(ctx, F, t, C); } }; rsSky(ctx, S, t, C, a); if (!over) sun();   // over：太阳被抡过城顶，盖在城前面
      if (t >= 80 && t < 280 && !over) { rsFoeDraw(ctx, F, t, C); if (t < 240) rsBands(ctx, S, t, a); }
      rsCity(ctx, F, S, t, C, a); rsPop(ctx, t, C, 0); if (over) sun(); rsDebris(ctx, S, t, C); rsGround(ctx, F, S, t, C, a);
    }
    if (C.T < 170) rdShadow(ctx, S, C, M, uSpan(t, 40, 70) * (1 - uSpan(C.T, 164, 170))); rsFeet(ctx, F, t, C); rdHop(ctx, C, C.T); if (t >= 28 && t < 80) rsFoeDraw(ctx, F, t, C);
    if (t < 80) { ctx.save(); rsBands(ctx, S, t, a); ctx.restore(); } rsWhirl(ctx, F, t, C, M, false); rsChain(ctx, F, t, C, M, 1); rsPop(ctx, t, C, 1); rsSuck(ctx, t, M);
  });
  U.screen(() => { uEmbers(ctx, lite() ? 26 : 60, t, 0.85 * uSpan(t, 40, 100) * (1 - uSpan(t, 380, 412))); });   // 余烬画在人后面，不落在脸上
}
function rsFront(ctx, F, k, U, C) {
  const t = C.t;
  glScr(ctx, F, k, U, C, () => {
    const S = rsSun(F, t, C), M = rsSelf(F, t, C);
    rsLaunch(ctx, F, t, C, M); rsFist(ctx, t, M); rsSelfDraw(ctx, F, t, C, M); if (C.T >= 28 && C.T < 44) { const e = C.T - 28, h = [M.hF[0] + 8 * M.s, M.hF[1] - 14 * M.s]; if (e < 5) { uGlow(ctx, h[0] + 6 * M.s, h[1] - 4 * M.s, 50 * M.s * (1 - e / 7), '255,214,140', 0.8); ctx.save(); ctx.translate(h[0], h[1]); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff2c8'; for (let i = 0; i < 8; i++) { const an = -1.25 + (i / 7 - 0.5) * 2.5, L = (50 + 66 * uHash(i * 3)) * M.s; ctx.save(); ctx.rotate(an); ctx.globalAlpha = 1 - e / 6; ctx.beginPath(); ctx.moveTo(16 * M.s, -3.2 * M.s); ctx.lineTo(L, 0); ctx.lineTo(16 * M.s, 3.2 * M.s); ctx.fill(); ctx.restore(); } ctx.restore(); } uSparks(ctx, h[0], h[1], 34, 12, e + 1.5, { sp: 0.85, spread: 1.3, life: 18 }); } rsWhirl(ctx, F, t, C, M, true); rsChainNear(ctx, t, M); rsWrap(ctx, t, M, 1);
  });
}
