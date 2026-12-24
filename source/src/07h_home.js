// ================= 主页画面：黑日（用户 12-23 从 7 张示例图里选定，「可以，就这个了」） =================
// 一轮黑日在正中：火从左边烧上去，电从右边劈下来，在黑日顶上撞在一起；墨影从第三个人脚下长出来缠住黑日。
// 三个人位置固定，刷新、返回都不换人（以前是随机挑两个头面对面，背后还有两个随机的人对打，都拿掉了）。
// 纯画面：只读 IMG、CHARS，不碰对战状态；这时 game.mode 是 'home'，tick() 直接返回。只有主页开着才画，去别的菜单就停在最后一格，开打后完全不画。
// 省手机：不动的东西（天、城、屋脊、三个人和打在身上的光）先画成图，分几帧做完；火、远处的电画在小一号的画布上再放大；一秒画 30 次；卡了自动再减（HM.q）。
// 节奏（给主页音乐对）：60 格 = 1 秒，大闪电每 HM.BAR 格劈一次（100 格 = 144 拍/分钟的一小节，1.67 秒），开着音乐时慢慢挪到正拍上（homeStep）。
const HM = { BAR: 100, t: 0, q: 0, slow: 0, last: 0, key: '', L: null, jobs: null, s: 1, vx: 0, vw: 0, pop: { red: 0, dark: 0, gold: 0 }, still: false, A: null, drawn: -9, up: 0, wait: 0 };
const HM_CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;   // 手机设了“减弱动态效果”：只画一张不动的
const HM_SUN = { x: 640, y: 232, r: 214 };
// 每个人站哪、摆什么架势、身上照什么光（at：光从哪只手 / 哪个点来，r：照多远）。加第四个人：在这里加一行，再把大家的 x 挪开
const HM_MEN = {
  red: { x: 268, z: 1.6, face: 1, amb: '#5a4250', pose: { lean: 0.1, hd: -0.03, bob: 6, aF: [0.98, 0.75], aB: [-0.35, 1.5], lF: [0.72, -0.55], lB: [-0.62, -0.06] },
    lights: [{ col: ['#ffd9a8', '#c06a3c', '#3a150c'], at: ['hdF', 10, -10], r: 330, rim: [[9, 3, 8, '#ff7a2a', 0.8], [-6, 5, 7, '#ffae5a', 0.55]] }, { col: ['#5a7ad0', '#1c2c60', '#05070f'], at: [640, 160], r: 520 }] },
  gold: { x: 1012, z: 1.6, face: -1, amb: '#434c6c', pose: { lean: 0.04, hd: -0.03, bob: 4, aF: [1.12, 0.55], aB: [-0.75, 0.55], lF: [0.66, -0.5], lB: [-0.58, -0.06] },
    lights: [{ col: ['#d8e6ff', '#5c84d8', '#101c40'], at: ['hdF', 10, -10], r: 340, rim: [[9, 3, 8, '#6aa8ff', 0.7], [-6, 5, 7, '#b8d6ff', 0.5]] }, { col: ['#ffffff', '#a8c4ff', '#2a4488'], at: [1180, 60], r: 720, rim: [[7, 8, 9, '#e4f0ff', 1], [-7, 8, 9, '#e4f0ff', 0.8]] }] },
  dark: { x: 636, z: 1.44, face: 1, amb: '#544e62', pose: { lean: 0.08, hd: -0.02, bob: 3, aF: [0.72, 0.7], aB: [-0.35, 0.4], lF: [0.56, -0.36], lB: [-0.5, -0.05] },
    lights: [{ col: ['#fff8ee', '#b0a4c8', '#2e264a'], at: ['hdF', -10, -60], r: 320, rim: [[7, 3, 8, '#ff9a5a', 0.55], [-7, 3, 8, '#7ab0ff', 0.6]] }, { col: ['#8a5cf0', '#3a1c88', '#0c0420'], at: ['ftF', 0, 20], r: 210 }] }
};
const hmGy = x => 598 - 26 * (1 - Math.pow((x - 640) / 760, 2));   // 屋脊的弧
// 画在一块只有这么大的图上，(x0, y0) 到 (x1, y1) 是主页坐标
function hmLayer(x0, y0, x1, y1, fn, k = HM.s) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round((x1 - x0) * k)); c.height = Math.max(1, Math.round((y1 - y0) * k));
  const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); q.imageSmoothingQuality = 'high'; c.b = [x0, y0, x1 - x0, y1 - y0]; fn(q, c); return c;
}
const hmPut = (c, o, a = 1, op) => { if (!o || a <= 0.004) return; c.save(); c.globalAlpha *= Math.min(1, a); if (op) c.globalCompositeOperation = op; c.drawImage(o, o.b[0], o.b[1], o.b[2], o.b[3]); c.restore(); };
// 模糊：缩小再放大（苹果手机的画布没有 filter）
function hmBlur(src, px) {
  let a = src, n = Math.max(1, Math.round(Math.log2(Math.max(2, px)))); const L = [];
  for (; n > 0 && a.width > 4 && a.height > 4; n--) { const b = document.createElement('canvas'); b.width = Math.max(2, a.width >> 1); b.height = Math.max(2, a.height >> 1); b.getContext('2d').drawImage(a, 0, 0, b.width, b.height); L.push(b); a = b; }
  for (let i = L.length - 2; i >= -1; i--) { const w = i < 0 ? src.width : L[i].width, h = i < 0 ? src.height : L[i].height, b = document.createElement('canvas'); b.width = w; b.height = h; const q = b.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, w, h); a = b; }
  return a;
}
// 从边上照进来的光：只在身体里面，靠光那一侧柔柔一条，不在外面描边
function hmInner(q, mask, [dx, dy, b, col, al]) {
  const e = document.createElement('canvas'); e.width = mask.width; e.height = mask.height; const k = e.getContext('2d'), s = HM.s, bl = hmBlur(mask, b * s * 0.9);
  k.drawImage(mask, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, e.width, e.height); k.globalCompositeOperation = 'destination-out'; k.drawImage(bl, dx * s, dy * s); k.drawImage(bl, dx * s, dy * s); k.globalCompositeOperation = 'destination-in'; k.drawImage(mask, 0, 0);
  q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'lighter'; q.globalAlpha = al; q.drawImage(e, 0, 0); q.restore();
}
// 一个人：本色 × 环境光一张，每盏灯照出来的各一张（之后只调亮度叠上去）。照片只做整体明暗和色调
function hmMan(id) {
  const M = HM_MEN[id], y = hmGy(M.x) + 3, F = new Fighter(id, 0, ''); F.opp = F; F.state = 'x'; F.x = 0; F.y = GROUND; F.face = M.face; F.pose = clonePose(P(M.pose)); computeSkel(F);
  const box = [M.x - 170, y - 370, M.x + 170, y + 14], at = (k, dx = 0, dy = 0) => { const p = toWorld(F, F.sk[k][0] + dx, F.sk[k][1] + dy); return [M.x + p[0] * M.z, y + (p[1] - GROUND) * M.z]; };
  const body = hmLayer(...box, q => { q.translate(M.x, y); q.scale(M.z, M.z); q.translate(0, -GROUND); drawFighter(q, F, null); }), all = q => q.fillRect(box[0] - 9, box[1] - 9, 400, 420);
  const lit = (fn, rim) => hmLayer(...box, q => { const raw = () => { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(body, 0, 0); q.restore(); }; raw(); q.globalCompositeOperation = 'saturation'; q.globalAlpha = 0.16; q.fillStyle = '#808080'; all(q); q.globalAlpha = 1; q.globalCompositeOperation = 'multiply'; fn(q); q.globalCompositeOperation = 'destination-in'; raw(); q.globalCompositeOperation = 'source-over'; for (const r of rim || []) hmInner(q, body, r); });
  const base = lit(q => { q.fillStyle = M.amb; all(q); const g = q.createLinearGradient(0, y - 120 * M.z, 0, y); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a8090'); q.fillStyle = g; all(q); });
  const L = M.lights.map(l => { const p = typeof l.at[0] === 'string' ? at(...l.at) : l.at; return lit(q => { const g = q.createRadialGradient(p[0], p[1], 0, p[0], p[1], l.r); g.addColorStop(0, l.col[0]); g.addColorStop(0.45, l.col[1]); g.addColorStop(1, l.col[2]); q.fillStyle = g; all(q); }, l.rim); });
  return { x: M.x, y, base, L, hdF: at('hdF', 2, 4), hdB: at('hdB', 0, 4), t0: HM.L === HM.N && homeOpen() && !HM_CALM ? HM.t : -99 };
}
// 不动的东西要做哪几样；一帧做一样，做好一样就能先看到一样
function hmJobs() {
  const L = HM.N = { men: {} }, { x: CX, y: CY, r: R } = HM_SUN, X0 = -HM.vx, X1 = HM.vw - HM.vx, h = uHash;
  const ns = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (h(i + s * 57) * (1 - u) + h(i + 1 + s * 57) * u) * 2 - 1; };
  const clouds = (c, y, hh, dx, dark, light, a) => { const im = uCloudImg(dark, light); if (!im) return; const px = v => Math.round(v * HM.s / 2) * 2 / HM.s, w = px(im.width * hh / im.height); let x = X0 + px(-60 - (((dx % w) + w) % w));   /* 对齐到整格像素，接缝处不会叠出一条线 */ c.save(); c.globalAlpha = a; for (; x < X1 + 60; x += w) c.drawImage(im, x, y, w, hh); c.restore(); };
  const sky = hmLayer(X0, 0, X1, H, () => {}), sc = sky.getContext('2d');
  return [
    () => {
      const c = sc; let g = c.createLinearGradient(0, 0, 0, H); for (const [p, q] of [[0, '#07050c'], [0.5, '#170c1c'], [0.8, '#241019'], [1, '#07050a']]) g.addColorStop(p, q); c.fillStyle = g; c.fillRect(X0, 0, HM.vw, H);
      for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(255,240,225,${0.08 + 0.4 * h(i + 900) ** 2})`; c.fillRect(X0 + h(i) * HM.vw, h(i + 500) * 300, 1.3, 1.3); }
      uGlow(c, 60, 330, 640, '255,70,20', 0.5, 0.85); uGlow(c, 1220, 300, 640, '48,112,255', 0.6, 0.85); uGlow(c, CX, 330, 450, '112,52,235', 0.5);
      clouds(c, 60, 260, 200, '#1b0a12', '#c4603c', 0.34); clouds(c, 20, 220, 900, '#0a0c1a', '#7f98d8', 0.2); L.sky = sky;
    },
    () => {   // 云里的光只照自己那一侧；光束画在很小的图上再放大，边就是柔的
      const c = sc;
      for (const [x0, x1, a, b, dx] of [[X0, 560, '#ff8040', 'rgba(255,128,64,0)', 420], [X1, 720, '#5a9aff', 'rgba(90,154,255,0)', 60]]) { const o = hmLayer(X0, 240, X1, 540, q => { clouds(q, 240, 300, dx, '#120609', '#ffffff', 0.8); q.globalCompositeOperation = 'source-in'; const m = q.createLinearGradient(x0, 0, x1, 0); m.addColorStop(0, a); m.addColorStop(1, b); q.fillStyle = m; q.fillRect(X0, 0, HM.vw, H); }, HM.s * 0.5); hmPut(c, o, 0.2, 'lighter'); }
      const r = hmLayer(X0, 0, X1, 540, q => { uRays(q, CX - 30, CY, R * 0.9, R * 3.6, 30, '255,150,80', 0.3, 15); uRays(q, CX + 30, CY, R * 0.9, R * 3.6, 90, '130,180,255', 0.3, 15); }, 0.16); hmPut(c, r, 1, 'lighter');
      let x = X0; for (let i = 0; x < X1; i++) { const w = 30 + 58 * h(i), hh = 16 + 46 * h(i * 3), y0 = 516; c.fillStyle = '#160b13'; if (h(i * 7) < 0.5) { c.beginPath(); c.moveTo(x - 12, y0 - hh * 0.5); c.quadraticCurveTo(x + w * 0.22, y0 - hh * 0.62, x + w / 2, y0 - hh); c.quadraticCurveTo(x + w * 0.78, y0 - hh * 0.62, x + w + 12, y0 - hh * 0.5); c.lineTo(x + w, H); c.lineTo(x, H); c.fill(); } else c.fillRect(x, y0 - hh, w + 0.6, hh + 220); for (let j = 0; j < 4; j++) if (h(i * 13 + j) < 0.28) { c.fillStyle = 'rgba(255,170,96,0.4)'; c.fillRect(x + 6 + h(j + i) * (w - 14), y0 - hh * 0.45 + j * 9, 3.2, 4.4); } x += w; }
      clouds(c, 452, 150, 300, '#13080f', '#6a3a3c', 0.5);
      const g = c.createRadialGradient(CX, 280, 480, CX, 280, 900); g.addColorStop(0, 'rgba(4,3,7,0)'); g.addColorStop(1, 'rgba(4,3,7,0.6)'); c.fillStyle = g; c.fillRect(X0, 0, HM.vw, H);
    },
    () => {   // 黑日里一圈圈影子丝，之后整张慢慢转
      L.disc = hmLayer(-R, -R, R, R, q => { q.beginPath(); q.arc(0, 0, R, 0, TAU); q.clip(); const g = q.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, '#0a0514'); g.addColorStop(0.75, '#06030c'); g.addColorStop(1, '#020104'); q.fillStyle = g; q.fillRect(-R, -R, R * 2, R * 2); q.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 170; i++) { const r = R * (0.52 + 0.47 * Math.sqrt(h(i))), a = h(i * 3) * TAU, l = 0.3 + 1.1 * h(i * 5), w = 0.5 + 2.6 * h(i + 4), A = [], B = []; for (let j = 0; j <= 14; j++) { const t = j / 14, rr = r - 26 * t * h(i + 2) + 6 * ns(t * 3 + i, i), k = Math.sin(Math.PI * t) * w, ca = Math.cos(a + l * t), sa = Math.sin(a + l * t); A.push([ca * (rr + k), sa * (rr + k)]); B.unshift([ca * (rr - k), sa * (rr - k)]); } q.beginPath(); A.concat(B).forEach((p, j) => q[j ? 'lineTo' : 'moveTo'](p[0], p[1])); q.fillStyle = `rgba(${h(i + 8) < 0.25 ? '180,130,255' : '96,52,210'},${0.05 + 0.2 * h(i + 6)})`; q.fill(); } });
      const RR = R + 8; L.rim = hmLayer(CX - RR, CY - RR, CX + RR, CY + RR, q => { const g = q.createLinearGradient(CX - R, 0, CX + R, 0); for (const [p, col] of [[0, '#ffe9c0'], [0.36, '#ffb060'], [0.5, '#c79bff'], [0.64, '#9cc4ff'], [1, '#f4faff']]) g.addColorStop(p, col); q.strokeStyle = g; for (const [w, a] of [[9, 0.25], [3.2, 1]]) { q.globalAlpha = a; q.lineWidth = w; q.beginPath(); q.arc(CX, CY, R, 0, TAU); q.stroke(); } });
    },
    () => {   // 日冕：左火右电各一张
      const D = R * 1.9; L.cor = [['255,226,170', '255,140,50', '255,80,20'], ['235,244,255', '120,175,255', '60,110,255']].map((col, s) => hmLayer(s ? CX - R * 0.45 : CX - D, -60, s ? CX + D : CX + R * 0.45, CY + D, q => { const g = q.createRadialGradient(CX, CY, R * 0.97, CX, CY, D); g.addColorStop(0, `rgba(${col[0]},0.95)`); g.addColorStop(0.06, `rgba(${col[1]},0.62)`); g.addColorStop(0.3, `rgba(${col[2]},0.26)`); g.addColorStop(1, `rgba(${col[2]},0)`); q.fillStyle = g; q.beginPath(); q.arc(CX, CY, D, 0, TAU); q.fill(); q.globalCompositeOperation = 'destination-in'; const m = q.createLinearGradient(CX - R * 0.45, 0, CX + R * 0.45, 0); m.addColorStop(s ? 1 : 0, '#000'); m.addColorStop(s ? 0 : 1, 'rgba(0,0,0,0)'); q.fillStyle = m; q.fillRect(CX - D, -60, D * 2, H + 60); }, HM.s * 0.5));   // 顶上多画 60：开场镜头远的时候看得到
    },
    () => {   // 屋脊，三种光各照一段
      L.roof = hmLayer(X0, 560, X1, H, c => { const top = () => { c.beginPath(); c.moveTo(X0, H); for (let x = X0; x <= X1 + 20; x += 20) c.lineTo(x, hmGy(x)); c.lineTo(X1 + 20, H); c.closePath(); }; c.save(); top(); let g = c.createLinearGradient(0, 570, 0, H); g.addColorStop(0, '#1b1118'); g.addColorStop(1, '#060308'); c.fillStyle = g; c.fill(); c.clip();
        for (let r = 0; r < 4; r++) for (let x = Math.floor(X0 / 34) * 34 + (r % 2) * 17 - 34; x < X1; x += 34) { const y = hmGy(x) + 16 + r * 25; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 17, y + 14, x + 34, y); c.lineTo(x + 34, y + 28); c.lineTo(x, y + 28); c.fillStyle = r % 2 ? '#0d070c' : '#120a11'; c.fill(); const k = x / W; c.strokeStyle = `rgba(${k < 0.4 ? '255,130,60' : k < 0.6 ? '150,100,255' : '110,170,255'},${0.34 * (1 - r * 0.2)})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 17, y + 14, x + 34, y); c.stroke(); }
        uGlow(c, 250, 592, 330, '255,110,40', 0.75, 0.24); uGlow(c, 1030, 592, 330, '80,150,255', 0.75, 0.24); uGlow(c, CX, 592, 250, '130,70,255', 0.7, 0.24); c.restore();
        g = c.createLinearGradient(X0, 0, X1, 0); for (const [p, col] of [[0, 'rgba(255,150,70,0.5)'], [0.24, 'rgba(255,190,110,1)'], [0.5, 'rgba(180,130,255,0.8)'], [0.76, 'rgba(180,212,255,1)'], [1, 'rgba(120,170,255,0.5)']]) g.addColorStop(p, col); c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); for (let x = X0; x <= X1 + 20; x += 20) c[x === X0 ? 'moveTo' : 'lineTo'](x, hmGy(x)); c.stroke();
        for (const id in HM_MEN) { const x = HM_MEN[id].x, sp = smokeSprite('2,1,4'); c.save(); c.translate(x, hmGy(x) + 3); c.scale(1, 0.1); drawGlow(c, sp, 0, 0, 120); drawGlow(c, sp, 0, 0, 120); c.restore(); } });
    },
    ...['dark', 'red', 'gold'].map(id => () => { HM.N.men[id] = hmMan(id); }),
    () => { HM.L = HM.N; HM.wait = 60; fxWarm(); }   // 全做好了；顺手把打架要用的贴图慢慢备好
  ];
}
// 火河：从左下角烧上去，绕到黑日顶上
function hmRiver(u) {
  const pts = [[-90 - HM.vx, 560], [Math.min(-40, 20 - HM.vx), 360], [70 - HM.vx * 0.3, 190], [230, 70], [430, -10], [600, -20]], m = pts.length - 1, f = clamp(u, 0, 0.9999) * m, i = Math.floor(f), t = f - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(m, i + 2)];
  const q = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t), v = j => 0.5 * ((c[j] - a[j]) + 2 * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t + 3 * (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t);
  return [q(0), q(1), Math.atan2(v(1), v(0))];
}
// 大闪电：一下亮，再慢慢暗（不连闪，免得刺眼）
const hmFlash = t => { const k = t % HM.BAR; return Math.max(k < 4 ? 1 : Math.max(0, 1 - (k - 4) / 26) * 0.75, HM.pop.gold > 0 ? HM.pop.gold / 40 : 0); };
// 黑日后面的火和电（画在小一号的画布上）
function hmBehind(c, t, q, fl, ff) {
  const { x: CX, y: CY, r: R } = HM_SUN, h = uHash, X1 = HM.vw - HM.vx, F = q ? Math.floor : v => v, N = [1, 0.8, 0.62, 0.5][q];   // 省的时候：火不做两帧叠化，根数变少
  for (let k = 0; k < 2; k++) for (let i = 0, n = Math.round((k ? 24 : 18) * N); i < n; i++) {
    const u = ((i + h(i + k * 40) * 0.6) / n + t * (k ? 0.0016 : 0.0009)) % 1, p = hmRiver(u), e = Math.min(1, u * 6) * Math.min(1, (1 - u) * 5), w = (h(i * 3 + k) - 0.5) * (k ? 95 : 190) * (1 - u * 0.55);
    uFlame(c, p[0] - Math.sin(p[2]) * w, p[1] + Math.cos(p[2]) * w, (k ? 190 : 330) * (0.65 + 0.6 * h(i + k * 9)) * (1 - u * 0.4) * (0.4 + 0.6 * e) * (1 + 0.12 * (1 - N) * 2), F(t * (0.34 + 0.1 * h(i)) + i * 5.3), { tint: k ? undefined : 'crim', rot: p[2] + Math.PI / 2 - 0.22 + (h(i + 5) - 0.5) * 0.42, flip: i % 2, wide: k ? 1.35 : 1.9, a: (k ? 0.8 : 0.75) * e * ff });
  }
  hmPut(c, HM.L.cor && HM.L.cor[0], ff, 'lighter'); hmPut(c, HM.L.cor && HM.L.cor[1], 0.75 + 0.25 * Math.max(fl, 0.5 + 0.5 * Math.sin(t * 0.9)), 'lighter');
  for (let k = 0; k < 2; k++) for (let i = 0, n = Math.round(24 * N); i < n; i++) { const u = (i + h(i + k * 50) * 0.8) / n, a = Math.PI * 0.5 + u * Math.PI * 1.02, e = Math.sqrt(Math.sin(Math.PI * u)), l = (56 + 110 * Math.pow(h(i * 3 + k), 1.4)) * e * (k ? 0.7 : 1); uFlame(c, CX + Math.cos(a) * (R - 10), CY + Math.sin(a) * (R - 10), l + 16, F(t * (0.4 + 0.1 * h(i)) + i * 7.3 + k * 3), { rot: a + Math.PI / 2 + 0.35 + (h(i + 7) - 0.4) * 0.4, flip: i % 2, wide: 1.9 / Math.sqrt(N), a: 0.9 }); }
  const s3 = Math.floor(t / 4), s8 = Math.floor(t / 7), q8 = 1 - (t % 7) / 11, br = q > 1 ? 1 : 2;
  for (let i = 0, n = Math.round(9 * N); i < n; i++) { const a = -Math.PI * 0.5 + (i + h(i + s3 * 3)) / n * Math.PI, b = a + 0.25 + 0.35 * h(i + s3); uBolt(c, CX + Math.cos(a) * (R + 3), CY + Math.sin(a) * (R + 3), CX + Math.cos(b) * (R + 5), CY + Math.sin(b) * (R + 5), i * 7.7 + s3 * 3.1, { w: 2.6, a: 0.5 + 0.5 * h(i + s3 * 7), br, lv: 5, amp: 0.5 }); }
  for (const [x0, y0, x1, y1, sd, w, al] of [[X1 + 48, 40, CX + R * 0.93, CY - 60, 3, 9, 1], [X1 + 48, 330, CX + R * 0.95, CY + 70, 8, 6, 0.85], [1010, -40, CX + R * 0.75, CY - R * 0.66, 27, 4.6, 0.8], [1130, -30, 1190, hmGy(1190) - 6, 15, 3.4, 0.55]].slice(0, q > 1 ? 2 : 4)) uBolt(c, x0, y0 + 30 * h(sd + s8), x1, y1, sd + s8 * 5.3, { w, a: al * q8, br: br * 2, amp: 0.36 });
  if (fl > 0.03) { const ss = Math.floor(t / HM.BAR); uGlow(c, 1230, 140, 560, '120,170,255', 0.5 * fl); uBolt(c, 1290, -40, 1236, hmGy(1236), ss * 9 + 31, { w: 9 * Math.max(0.4, fl), a: fl, br: 7, amp: 0.34 }); }
  uGlow(c, CX - 6, CY - R - 4, 120 + 14 * Math.sin(t * 0.7), '255,230,240', 0.7); uGlow(c, CX - 6, CY - R - 4, 52, '255,255,255', 0.9);   // 顶上：火和电正面撞
  if (q < 2) for (const [o, blue] of [[0, 0], [20, 1]]) uSparks(c, CX - 6, CY - R, 18, 5 + blue * 50 + Math.floor((t + o) / 40) * 13, (t + o) % 40, { dir: -Math.PI / 2, spread: 1.5, sp: 1.1, blue });
}
// 镜头（只有开场推门进来那两秒用，07j_door.js 设 HM.cam）：主页分三层，天在最远不动，黑日和火、电在中间，屋脊和人最近；
// 镜头往前走时各层照自己的远近放大，走完正好都是 1 倍，和平时的主页一格不差。
// 镜头动的时候一秒要画 60 次，全部现画手机会顿，所以火电一张、人和影子一张，三格里各换一次（一秒 20 次），每格只是把现成的两张按镜头贴上去。
// 剩最后千分之五、几乎不动了，就换回平时的画法（一秒 30 次）
const hmCam = (c, k) => { c.save(); if (k !== 1) { c.translate(640, 330); c.scale(k, k); c.translate(-640, -330); } };
function hmDraw(c, t, q) {
  const cam = HM.cam, ks = cam ? cam.sun : 1, km = cam ? cam.men : 1, L = HM.L, { x: CX, y: CY, r: R } = HM_SUN, h = uHash, fl = cam ? 0 : hmFlash(t), ff = 0.86 + 0.1 * Math.sin(t * 0.31) + 0.07 * Math.sin(t * 0.83 + 1), s3 = Math.floor(t / 4), N = [1, 0.8, 0.62, 0.5][q], F = q ? Math.floor : v => v, P0 = HM.pop, X0 = -HM.vx, lay = cam && cam.men < 0.995, turn = lay ? HM.turn = ((HM.turn || 0) + 1) % 3 : 0;
  // 小一号的画布：火和电本来就糊，看不出来，省一大半
  // 镜头还在推的时候这块画布四周多画一圈，缩小了也看不到边；火一秒换 30 次样子，贴上去跟着镜头一秒走 60 次
  const k = HM.s * [0.62, 0.5, 0.42, 0.36][q], px = cam ? Math.round(110 * k) : 0, py = cam ? Math.round(70 * k) : 0, w = Math.round(HM.vw * k) + px * 2, hh = Math.round(608 * k) + py; let A = HM.A; if (!A || A.width !== w || A.height !== hh) { A = HM.A = A || document.createElement('canvas'); A.width = w; A.height = hh; A.t = -9; }
  if (lay ? turn === 1 || A.t < 0 : q < 3 || t - A.t >= 4) { const a = A.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.clearRect(0, 0, w, hh); a.setTransform(k, 0, 0, k, px - X0 * k, py); hmBehind(a, t, q, fl, ff); A.t = t; }
  let M = null; if (lay) {
    const z = HM.s; M = HM.M; if (!M || M.z !== z) { M = HM.M = M || document.createElement('canvas'); M.width = Math.round(1280 * z); M.height = Math.round(600 * z); M.z = z; M.b = [0, 120, M.width / z, M.height / z]; M.t = -9; }
    if (turn === 2 || M.t < 0) { const m = M.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, M.width, M.height); m.setTransform(z, 0, 0, z, 0, -120 * z); hmFront(m, t, q, fl, ff, 0); M.t = t; }
    if (cam.hide) return;   // 门还没开缝，后面看不见：只把两张备好
  }
  c.fillStyle = '#07050c'; c.fillRect(X0, 0, HM.vw, H); hmPut(c, L.sky);
  hmCam(c, ks); c.drawImage(A, X0 - px / k, -py / k, w / k, hh / k);
  if (L.disc) { c.save(); c.translate(CX, CY); c.rotate(t * 0.004); c.drawImage(L.disc, -R, -R, R * 2, R * 2); c.restore(); } hmPut(c, L.rim, 0.8 + 0.2 * Math.sin(t * 0.4)); c.restore();
  hmCam(c, km); if (cam && L.roof) { const b = L.roof.b; for (const x of [b[0], b[0] + b[2]]) { c.save(); c.translate(x * 2, 0); c.scale(-1, 1); c.drawImage(L.roof, b[0], b[1], b[2], b[3]); c.restore(); } c.fillStyle = '#060308'; c.fillRect(b[0] - b[2], H - 1, b[2] * 3, 420); }   // 屋脊往两边、往下接着画，镜头远的时候看不到头
  hmPut(c, L.roof);
  if (M) { hmPut(c, M); c.restore(); uEmbers(c, Math.round(26 * N), t + 400, 0.75); } else { hmFront(c, t, q, fl, ff, 1); c.restore(); }
}
// 影子、火、三个人（emb：火星夹在中间一起画）
function hmFront(c, t, q, fl, ff, emb) {
  const L = HM.L, CX = HM_SUN.x, h = uHash, s3 = Math.floor(t / 4), N = [1, 0.8, 0.62, 0.5][q], F = q ? Math.floor : v => v, P0 = HM.pop;
  // 墨影：从第三个人脚下长出来，往两边缠上黑日
  const pd = P0.dark / 40; uGlow(c, CX, 570, 300, '120,60,255', 0.5 + 0.08 * Math.sin(t * 0.12) + 0.4 * pd, 0.5);
  for (const [x, a, l, W0, b, ph] of [[560, -2.35, 430, 62, 1.75, 0], [720, -0.79, 430, 62, -1.75, 2], [590, -2.75, 330, 44, 1.5, 4], [690, -0.39, 330, 44, -1.5, 5], [610, -1.95, 300, 40, 0.9, 7], [670, -1.2, 300, 40, -0.9, 9]].slice(0, q > 1 ? 4 : 6)) ikStroke(c, ikSpine(x, hmGy(x) + 14, a + 0.05 * Math.sin(t * 0.035 + ph), l * (1 + 0.05 * Math.sin(t * 0.05 + ph) + 0.12 * pd), W0 * (1 + 0.3 * pd), 1, t * 0.32, { bend: b + 0.16 * Math.sin(t * 0.04 + ph * 2), ph, m: q ? 10 : 12 }), ph * 9.3 + 3, { n: q ? 9 : 11, tw: 1, t: t * 0.32, hot: 0.35 + 0.3 * Math.sin(t * 0.09 + ph) + 0.35 * pd });
  // 脚边：高的火、黑火在人后面
  for (let i = 0, n = Math.round(12 * N); i < n; i++) { const u = i / (n - 1) * 2 - 1; uFlame(c, 262 + u * 165, hmGy(262 + u * 165) + 12, ((96 + 80 * h(i + 13)) * (1 - 0.6 * u * u) + 14) * (1 + P0.red / 70), F(t * (0.4 + 0.1 * h(i)) + i * 5.7), { wide: 1.7 / N, a: 0.85, flip: i % 2, rot: -0.1 + (h(i) - 0.5) * 0.3 }); }
  for (let i = 0, n = Math.round(9 * N); i < n; i++) { const u = i / (n - 1) * 2 - 1; uFlame(c, CX + u * 135, hmGy(CX) + 16, (74 + 60 * h(i + 31)) * (1 - 0.5 * u * u) * (1 + 0.5 * pd), F(t * (0.3 + 0.1 * h(i)) + i * 6.1), { tint: 'dark', wide: 1.9 / N, a: 0.9, flip: i % 2 }); }
  if (emb) uEmbers(c, Math.round(26 * N), t + 400, 0.75);
  // 三个人：一点点呼吸；灯的亮度跟着火和闪电走
  const man = (id, a, ph) => { const M = L.men[id]; if (!M) return; const b = 1 + 0.006 * Math.sin(t * 0.075 + ph), k0 = Math.min(1, (t - M.t0) / 16); if (k0 <= 0) return; c.save(); c.globalAlpha = k0; c.translate(0, M.y); c.scale(1, b); c.translate(0, -M.y); hmPut(c, M.base); M.L.forEach((l, i) => hmPut(c, l, a[i], 'lighter')); c.restore(); };
  man('red', [ff + P0.red / 120, 0.18 + 0.4 * fl], 0); man('gold', [0.82 + 0.14 * h(s3), 0.1 + 0.42 * fl], 2); man('dark', [0.92, 0.45 + 0.12 * Math.sin(t * 0.12) + 0.5 * pd], 4);
  { const M = L.men.red; if (M) { const p = M.hdF, b = M.hdB, u = 1 + P0.red / 40; for (let i = 0; i < 3; i++) uFlame(c, p[0] - 4 + i * 4, p[1] + 10, (86 - 14 * i) * u, F(t * 0.45 + i * 8), { rot: -0.12 + 0.14 * i, wide: 1.5, a: 0.85, flip: i % 2 }); uGlow(c, p[0], p[1] - 14, 110 * u, '255,140,55', 0.5 * ff); uFlame(c, b[0], b[1] + 8, 58, F(t * 0.42 + 5), { rot: -0.3, wide: 1.5, a: 0.85 }); } }
  { const M = L.men.gold; if (M) { const p = M.hdF, b = M.hdB; uGlow(c, p[0], p[1], 110, '120,175,255', 0.55 + 0.3 * fl); for (let i = 0; i < (q > 1 ? 2 : 4); i++) { const a = Math.PI + (h(i + s3 * 5) - 0.5) * 2.3; uBolt(c, p[0], p[1], p[0] + Math.cos(a) * (46 + 40 * h(i + s3)), p[1] + Math.sin(a) * 56, i * 5 + s3 * 2.7, { w: 2.2, br: 2, lv: 5, a: 0.95 }); } uBolt(c, b[0], b[1], b[0] + 26 + 30 * h(s3), hmGy(b[0]) - 2, s3 * 1.9 + 4, { w: 2.4, br: 2, lv: 5, a: 0.8 }); } }
  // 脚前面只留矮的一排，不盖住人
  for (let i = 0, n = Math.round(11 * N); i < n; i++) { const u = i / (n - 1) * 2 - 1; uFlame(c, 268 + u * 140, hmGy(268 + u * 140) + 9, (24 + 20 * h(i + 3)) * (1 - 0.4 * u * u), F(t * (0.4 + 0.1 * h(i)) + i * 5.1), { wide: 2 / N, a: 0.9, flip: i % 2, rot: (h(i) - 0.5) * 0.3 }); }
  for (let i = 0, n = Math.round(7 * N); i < n; i++) { const u = i / (n - 1) * 2 - 1; uFlame(c, CX + u * 110, hmGy(CX) + 13, (28 + 18 * h(i + 31)) * (1 - 0.4 * u * u), F(t * (0.32 + 0.1 * h(i)) + i * 6.7), { tint: 'dark', wide: 2.1 / N, a: 0.9, flip: i % 2 }); }
  for (let i = 0; i < (q > 1 ? 1 : 3); i++) { const x = 930 + i * 90 + 20 * h(i + s3); uBolt(c, x, hmGy(x) + 2, x + 60 + 50 * h(i + s3 * 2), hmGy(x + 80) + 4, i * 3 + s3 * 1.3, { w: 1.9, amp: 0.4, br: 2, lv: 5, a: 0.75 }); }
}
const homeOpen = () => game.mode === 'home' && $('scrTitle').classList.contains('show');
// 屏幕大小变了才重做那些图；一帧做一样，不会卡住。第一次边做边看得到，之后重做时先用旧的
function hmPrep() {
  const s = Math.min(1.6, K), key = `${VX}|${s.toFixed(3)}`;
  if (key !== HM.key) { HM.key = key; HM.s = s; HM.vx = VX; HM.vw = VW; HM.jobs = hmJobs(); if (!HM.L) { HM.L = HM.N; HM.up = 0; } }
  if (HM.jobs) { HM.jobs.shift()(); if (!HM.jobs.length) HM.jobs = null; }
}
function hmFree() { HM.L = HM.N = HM.jobs = HM.A = HM.M = null; HM.key = ''; HM.still = false; }
// 跑不动就一级一级减：火的根数、小画布的大小、分叉的电；最后一级火一秒只换 15 次
function hmPerf(now) {
  const dt = now - HM.last; HM.last = now; if (!(dt > 0 && dt < 400) || HM.jobs) return; PERF.push(dt); if (HM.wait > 0) { HM.wait--; return; }
  HM.slow = clamp(HM.slow + (dt > 42 ? 1 : -0.4), 0, 60); if (HM.slow > 18 && HM.q < 3) { HM.q++; HM.slow = 0; HM.wait = 15; }
}
// tick() 里每走一格叫一次：只有主页开着时间才走
function homeStep() {
  if (!homeOpen() && !HM.cam) return;
  // 大闪电对着音乐的第一拍：差一点就走快或走慢一半，两秒内追上，画面不停不跳
  const m = AU.musPos(), d = m === null ? 0 : ((Math.round(m * 60) - HM.t - 1) % HM.BAR + HM.BAR * 1.5) % HM.BAR - HM.BAR / 2;
  HM.t += 1 + (Math.abs(d) > 1 && (HM.beat = !HM.beat) ? Math.sign(d) : 0);
  for (const id in HM.pop) if (HM.pop[id] > 0) HM.pop[id]--;
}
// 走两格画一次（一秒 30 次）。别的菜单盖在上面时停在最后一格，只在画布被清空后补画
function drawHome(force) {
  const cam = HM.cam; if (cam && cam.hide > 1) return;
  const open = (homeOpen() || !!cam) && !(HM_CALM && !HM.jobs && HM.L); if (open) HM.still = false;
  if (!force && (open ? HM.t - HM.drawn < (cam && cam.men < 0.995 ? 1 : 2) : HM.still)) return;
  hmPrep(); if (open) hmPerf(performance.now()); else HM.still = !HM.jobs; HM.drawn = HM.t; if (HM.L.disc) HM.up = open ? HM.up + 1 : 99;
  const lt = VFX2.lite, q = Math.max(HM.q, SETTINGS.fx === 'low' ? 2 : resMode() === 'low' ? 1 : 0); VFX2.lite = q > 1; ctx.setTransform(K, 0, 0, K, VX * K, 0); ctx.globalAlpha = 1; ctx.save();
  try { hmDraw(ctx, HM.t, q); } finally { ctx.restore(); VFX2.lite = lt; }
  if (!homeOpen()) { ctx.fillStyle = `rgba(5,4,8,${0.55 * (cam ? cam.ui : 1)})`; ctx.fillRect(-VX, 0, VW, H); }   // 盖着别的菜单：压暗，字才看得清
  if (HM.up < 14) { ctx.save(); ctx.globalAlpha = 1 - HM.up / 14; ctx.fillStyle = '#07050c'; ctx.fillRect(-VX, 0, VW, H); ctx.restore(); }   // 刚打开：从黑里亮起来
  PERF.draw(ctx, cv);
}
// 戳人物：说一句话，身上的火 / 电 / 影子也窜一下
const HM_SAY = { red: ['看我百裂拳！', '直播开麦了啊', '别跑！', '再戳我收费了'], gold: ['衣服要炸了…', '眼镜别打！', '皮带看破！', '再戳就爆衣'], dark: ['影子，上', '别踩我影子', '口罩别扯！', '再戳就关灯'] };
function hmNames() { for (const el of document.querySelectorAll('#scrTitle .hero')) el.querySelector('em').textContent = SETTINGS.names[el.dataset.id] || CHARS[el.dataset.id].defName; }
function hmBind() {
  for (const el of document.querySelectorAll('#scrTitle .hero')) { const id = el.dataset.id, bub = el.querySelector('.say'); let n = 0, tm = null;
    el.onclick = () => { AU.init(); sfx('select'); HM.pop[id] = 40; bub.textContent = HM_SAY[id][n++ % HM_SAY[id].length]; bub.classList.add('show'); clearTimeout(tm); tm = setTimeout(() => bub.classList.remove('show'), 1500); }; }
}
