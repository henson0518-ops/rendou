// ================= 场景背景 =================
// 背景分三层画：远景（天空）、中景（山 / 楼阁 / 店面）、近景（地面）。远景、中景连同定格的灯笼、云、霓虹、人影、光束合成一张缓存图，
// 随两人中点轻微平移（视差）；手机流畅优先，背景不再每帧动（只剩屋顶飘落的花瓣和商场地砖倒影）。
// 这里只读 FRAME 和两个人的位置，不改任何对战状态；随机数用固定种子，联机两边画得一样也无所谓。
const STAGES = { roof: '黄昏屋顶', mall: '美食广场' };
const BG_PAD = 40;   // 远景 / 中景四周多画一圈，平移时不露边
// 屏幕比 16:9 宽时左右多看一截（见 01_core.js 的 VX）：缓存图两边再多画 BG_SIDE。
// 原来 1280 宽那块的东西（含随机种子顺序）一点不动，多出来的两边用单独的种子补画同一类景物（远山、远城、屋脊、树、星星、砖墙…）
let BG_SIDE = BG_PAD;
let bgCache = { id: null, k: 0, side: 0, L: null };
// 两边多出来的天空补几颗星星（单独的种子，不影响中间）
function sideStars(ctx, seed, n, y1, col2) {
  const R = seeded(seed), ext = BG_SIDE - BG_PAD;
  if (ext <= 0) return;
  for (let i = 0; i < n; i++) {
    const y = R() * y1, side = R() < 0.5, x = side ? -BG_PAD - R() * ext : W + BG_PAD + R() * ext;
    ctx.globalAlpha = (1 - y / y1) * (0.4 + R() * 0.6); ctx.fillStyle = col2 && R() < 0.15 ? col2 : '#fff'; const s = R() < 0.1 ? 2.2 : 1.2; ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
}
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function layerCanvas(k, y0, y1, pad) {
  const c = document.createElement('canvas');
  c.width = Math.round((W + pad * 2) * k); c.height = Math.round((y1 - y0 + pad * 2) * k);
  const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, pad * k, (pad - y0) * k);
  return { c, x, y0, y1, pad };
}
const BG_FRAME = 120;   // 背景里会动的东西（灯笼、云、飞鸟、霓虹、人影、光束、热气）定格在这一帧，画进缓存，不再每帧画
function getBg(id, k) {
  const side = Math.ceil(VX) + BG_PAD;
  if (bgCache.id === id && bgCache.k === k && bgCache.side === side && bgCache.L) return bgCache.L;
  BG_SIDE = side;
  const far = layerCanvas(k * 0.6, 0, H, side);          // 天空糊一点没关系，省内存
  const mid = layerCanvas(k, id === 'mall' ? 0 : 140, GROUND, side);
  const near = layerCanvas(k, GROUND - 40, H + 30, side);
  if (id === 'mall') paintMall(far.x, mid.x, near.x); else paintRoof(far.x, mid.x, near.x);
  // 远景 + 定格的天空动画 + 中景 + 定格的中景动画 → 合成一层，每帧只贴一次（手机上少画一整屏）
  const bg = layerCanvas(k, 0, GROUND, side), P = side;
  bg.x.drawImage(far.c, -P, -P, W + P * 2, H + P * 2);
  drawStageSky(bg.x, id, 0, BG_FRAME);
  bg.x.drawImage(mid.c, -P, mid.y0 - P, W + P * 2, mid.y1 - mid.y0 + P * 2);
  drawStageMid(bg.x, id, 0, BG_FRAME);
  bgCache = { id, k, side, L: { bg, near } };
  return bgCache.L;
}
// 视差：两人中点偏左，背景就往右挪一点
function drawStageBg(ctx, id, k) {
  const L = getBg(id, k), g = game, Ly = L.bg;
  const dx = g.p1 && g.p2 ? -((g.p1.x + g.p2.x) / 2 - W / 2) * 0.035 : 0;
  ctx.drawImage(Ly.c, -Ly.pad + dx, Ly.y0 - Ly.pad, W + Ly.pad * 2, Ly.y1 - Ly.y0 + Ly.pad * 2);
  const N = L.near; ctx.drawImage(N.c, -N.pad, N.y0 - N.pad, W + N.pad * 2, N.y1 - N.y0 + N.pad * 2);   // 近景两边也多画了一圈，震屏时不露边
}

// ---------------- 黄昏屋顶 ----------------
const ROOF_SUN = [860, 400];
function paintRoof(fx, mx, nx) {
  const R = seeded(7);
  // —— 远景：天空、太阳、光芒、云 ——
  let ctx = fx;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#120a2e'); sky.addColorStop(0.25, '#3a1d55'); sky.addColorStop(0.48, '#8a3466'); sky.addColorStop(0.66, '#d9575a'); sky.addColorStop(0.82, '#f6964c'); sky.addColorStop(1, '#ffd38a');
  ctx.fillStyle = sky; ctx.fillRect(-BG_SIDE, -BG_SIDE, W + BG_SIDE * 2, H + BG_SIDE * 2);
  for (let i = 0; i < 140; i++) { const y = R() * 230, a = (1 - y / 230) * 0.9; ctx.globalAlpha = a * (0.4 + R() * 0.6); ctx.fillStyle = R() < 0.15 ? '#ffe7c0' : '#ffffff'; const s = R() < 0.1 ? 2.2 : 1.2; ctx.fillRect(R() * W, y, s, s); }
  ctx.globalAlpha = 1;
  sideStars(ctx, 77, Math.round(140 * (BG_SIDE - BG_PAD) / W * 2), 230, '#ffe7c0');
  const [sx, sy] = ROOF_SUN;
  // 太阳光芒（很淡的放射扇形）
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(sx, sy);
  for (let i = 0; i < 18; i++) { const a = -Math.PI + i / 17 * Math.PI, d = 0.025 + R() * 0.04; const g = ctx.createRadialGradient(0, 0, 60, 0, 0, 700); g.addColorStop(0, 'rgba(255,200,140,0.16)'); g.addColorStop(1, 'rgba(255,160,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 700, a - d, a + d); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  let g = ctx.createRadialGradient(sx, sy, 20, sx, sy, 420); g.addColorStop(0, 'rgba(255,240,190,0.95)'); g.addColorStop(0.25, 'rgba(255,170,90,0.4)'); g.addColorStop(1, 'rgba(255,110,80,0)');
  ctx.fillStyle = g; ctx.fillRect(-BG_SIDE, -BG_SIDE, W + BG_SIDE * 2, H + BG_SIDE * 2);
  g = ctx.createRadialGradient(sx, sy - 25, 8, sx, sy, 92); g.addColorStop(0, '#fffdf0'); g.addColorStop(0.6, '#ffe08a'); g.addColorStop(1, '#ff9a4a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 92, 0, TAU); ctx.fill();
  // 太阳上的横向云影条
  ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, 92, 0, TAU); ctx.clip();
  for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(214,90,90,${0.18 + i * 0.05})`; ctx.fillRect(sx - 100, sy + 18 + i * 14, 200, 4 + i); }
  ctx.restore();
  // 层云：底部被夕阳照亮
  const cloud = (cx, cy, w, h, lit) => {
    for (let j = 0; j < 7; j++) {
      const ex = cx + (R() - 0.5) * w, ey = cy + (R() - 0.5) * h * 0.6, rw = w * (0.25 + R() * 0.3), rh = h * (0.35 + R() * 0.3);
      const cg = ctx.createLinearGradient(0, ey - rh, 0, ey + rh); cg.addColorStop(0, `rgba(90,40,90,${0.5})`); cg.addColorStop(0.65, `rgba(190,80,100,0.55)`); cg.addColorStop(1, `rgba(255,${170 + lit * 50 | 0},120,0.75)`);
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(ex, ey, rw, rh, 0, 0, TAU); ctx.fill();
    }
  };
  cloud(250, 150, 360, 40, 0.3); cloud(620, 90, 300, 30, 0.2); cloud(1100, 170, 380, 44, 0.6); cloud(420, 300, 260, 22, 0.9); cloud(1180, 320, 200, 18, 1);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = `rgba(255,${160 + R() * 60 | 0},${130 + R() * 40 | 0},${0.1 + R() * 0.16})`; ctx.beginPath(); ctx.ellipse(R() * W, 230 + R() * 190, 140 + R() * 220, 3 + R() * 6, 0, 0, TAU); ctx.fill(); }
  if (BG_SIDE > BG_PAD) { const RC = seeded(41); for (const sx0 of [-BG_SIDE * 0.6, W + BG_SIDE * 0.6]) for (let i = 0; i < 2; i++) { ctx.fillStyle = `rgba(255,${160 + RC() * 60 | 0},${130 + RC() * 40 | 0},${0.1 + RC() * 0.16})`; ctx.beginPath(); ctx.ellipse(sx0 + (RC() - 0.5) * 120, 240 + RC() * 170, 120 + RC() * 120, 3 + RC() * 5, 0, 0, TAU); ctx.fill(); } }

  // —— 中景：远山、雾、远城灯火、楼阁、屋脊 ——
  ctx = mx;
  const mount = (base, amp, top, bot, seed, step = 20) => {
    const r = seeded(seed), mg = ctx.createLinearGradient(0, base - amp * 2.5, 0, GROUND); mg.addColorStop(0, top); mg.addColorStop(1, bot);
    const pts = [], walk = (y, rr) => clamp(y + (rr() - 0.5) * amp, base - amp * 2.5, base + amp);
    let y = base;
    for (let x = -BG_PAD; x <= W + BG_PAD; x += step) { y = walk(y, r); pts.push([x, y]); }
    const re = seeded(seed + 500), xr = pts[pts.length - 1][0];   // 两边多出来的部分接着原来的山势往外走
    for (let x = xr + step, yy = y; x <= W + BG_SIDE + step; x += step) { yy = walk(yy, re); pts.push([x, yy]); }
    for (let x = -BG_PAD - step, yy = pts[0][1]; x >= -BG_SIDE - step; x -= step) { yy = walk(yy, re); pts.unshift([x, yy]); }
    ctx.fillStyle = mg; ctx.beginPath(); ctx.moveTo(pts[0][0], GROUND);
    for (const [px, py] of pts) ctx.lineTo(px, py);
    ctx.lineTo(pts[pts.length - 1][0], GROUND); ctx.closePath(); ctx.fill();
  };
  mount(380, 26, 'rgba(160,80,120,0.55)', 'rgba(200,100,110,0.2)', 3, 24);
  mount(430, 22, 'rgba(110,50,100,0.8)', 'rgba(150,70,100,0.5)', 11);
  // 山间薄雾
  g = ctx.createLinearGradient(0, 420, 0, 520); g.addColorStop(0, 'rgba(255,170,140,0)'); g.addColorStop(0.6, 'rgba(255,170,140,0.25)'); g.addColorStop(1, 'rgba(255,170,140,0)');
  ctx.fillStyle = g; ctx.fillRect(-BG_SIDE, 420, W + BG_SIDE * 2, 100);
  // 远城：小方块楼 + 窗灯
  const town = (x, R) => {
    const h = 20 + R() * 46, w = 16 + R() * 18;
    ctx.fillStyle = '#4a2350'; ctx.fillRect(x, 488 - h, w, h + 40);
    ctx.fillStyle = 'rgba(255,200,120,0.75)';
    for (let wy = 492 - h; wy < 486; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (R() < 0.22) ctx.fillRect(wx, wy, 2, 3);
  };
  for (let i = 0; i < 46; i++) town(-BG_PAD + i * 30 + R() * 12, R);
  const RS = seeded(31);
  for (let x = -BG_PAD - 30; x > -BG_SIDE - 40; x -= 30) town(x + RS() * 12, RS);
  for (let x = -BG_PAD + 46 * 30; x < W + BG_SIDE; x += 30) town(x + RS() * 12, RS);
  // 楼阁剪影（翘角飞檐 + 窗灯）
  const pagoda = (x, base, w, floors) => {
    let y = base;
    for (let i = 0; i < floors; i++) {
      const ww = w * (1 - i * 0.15), hh = 28;
      ctx.fillStyle = '#2e1534'; ctx.fillRect(x - ww * 0.34, y - hh, ww * 0.68, hh);
      ctx.fillStyle = 'rgba(255,190,100,0.85)';
      for (let k2 = -1; k2 <= 1; k2++) ctx.fillRect(x + k2 * ww * 0.18 - 3, y - hh + 9, 6, 11);
      ctx.fillStyle = '#26102b';
      ctx.beginPath(); ctx.moveTo(x - ww * 0.66, y - hh - 2); ctx.quadraticCurveTo(x - ww * 0.55, y - hh + 4, x - ww * 0.7, y - hh - 10);
      ctx.quadraticCurveTo(x - ww * 0.3, y - hh - 8, x, y - hh - 20); ctx.quadraticCurveTo(x + ww * 0.3, y - hh - 8, x + ww * 0.7, y - hh - 10);
      ctx.quadraticCurveTo(x + ww * 0.55, y - hh + 4, x + ww * 0.66, y - hh - 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,150,110,0.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - ww * 0.7, y - hh - 10); ctx.quadraticCurveTo(x - ww * 0.3, y - hh - 8, x, y - hh - 20); ctx.stroke();   // 檐口迎光
      y -= hh + 14;
    }
    ctx.fillStyle = '#26102b'; ctx.fillRect(x - 2, y - 26, 4, 28);
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(x, y - 6 - j * 6, 4 - j * 0.6, 0, TAU); ctx.fill(); }
  };
  pagoda(160, 512, 130, 5); pagoda(1135, 516, 106, 4);
  // 近处屋脊一排（瓦顶 + 檐角 + 暖色窗）
  const ridgeXs = [];
  for (let i = 0; i < 15; i++) ridgeXs.push([-BG_PAD + i * 92, R]);
  for (let x = -BG_PAD - 92; x > -BG_SIDE - 110; x -= 92) ridgeXs.push([x, RS]);
  for (let x = -BG_PAD + 15 * 92; x < W + BG_SIDE; x += 92) ridgeXs.push([x, RS]);
  for (const [x0, R] of ridgeXs) {
    const x = x0 + R() * 30, h = 34 + R() * 46, w = 74;
    ctx.fillStyle = '#2a1230'; ctx.fillRect(x, 532 - h, w, h + 40);
    if (R() < 0.7) { ctx.fillStyle = 'rgba(255,170,90,0.75)'; ctx.fillRect(x + 14, 548 - h, 14, 12); if (R() < 0.6) ctx.fillRect(x + 44, 548 - h, 14, 12); }
    ctx.fillStyle = '#220e27'; ctx.beginPath(); ctx.moveTo(x - 14, 536 - h); ctx.quadraticCurveTo(x - 6, 530 - h, x - 16, 526 - h); ctx.quadraticCurveTo(x + w / 2, 512 - h, x + w + 16, 526 - h); ctx.quadraticCurveTo(x + w + 6, 530 - h, x + w + 14, 536 - h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,140,110,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 16, 526 - h); ctx.quadraticCurveTo(x + w / 2, 512 - h, x + w + 16, 526 - h); ctx.stroke();
  }
  // 树影
  const tree = (x, R) => { const y = 545; ctx.fillStyle = '#1d0b22'; for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.arc(x + (R() - 0.5) * 50, y - R() * 40, 14 + R() * 12, 0, TAU); ctx.fill(); } };
  for (let i = 0; i < 8; i++) tree(R() * W, R);
  for (let x = -60; x > -BG_SIDE; x -= 150) tree(x - RS() * 60, RS);
  for (let x = W + 60; x < W + BG_SIDE; x += 150) tree(x + RS() * 60, RS);
  ctx.fillStyle = '#1e0c22'; ctx.fillRect(-BG_SIDE, 545, W + BG_SIDE * 2, GROUND - 545 + BG_PAD);

  // —— 近景：瓦片屋顶 ——
  ctx = nx;
  g = ctx.createLinearGradient(0, GROUND - 30, 0, H); g.addColorStop(0, '#6a3a4c'); g.addColorStop(0.12, '#43243a'); g.addColorStop(1, '#140812');
  const NL = -BG_SIDE, NW = W + BG_SIDE * 2;   // 近景铺满整个视野
  ctx.fillStyle = g; ctx.fillRect(NL, GROUND - 24, NW, H);
  // 瓦片：一排排弧形筒瓦
  for (let row = 0, y = GROUND - 14; y < H + 10; row++) {
    const hgt = 9 + row * 3.2, step = 26 + row * 6, off = (row % 2) * step / 2;
    for (let x = -step + off - Math.ceil(BG_SIDE / step) * step; x < W + BG_SIDE + step; x += step) {
      const tg = ctx.createLinearGradient(x, 0, x + step, 0); tg.addColorStop(0, 'rgba(0,0,0,0.25)'); tg.addColorStop(0.45, 'rgba(255,160,130,0.10)'); tg.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(x + step / 2, y, step / 2 - 1, hgt / 2, 0, Math.PI, 0); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(NL, y, NW, 2);
    y += hgt;
  }
  // 夕阳在瓦面上的反光带
  g = ctx.createRadialGradient(ROOF_SUN[0], GROUND + 10, 10, ROOF_SUN[0], GROUND + 10, 520);
  g.addColorStop(0, 'rgba(255,190,120,0.32)'); g.addColorStop(1, 'rgba(255,150,100,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(NL, GROUND - 24, NW, 160); ctx.restore();
  // 屋脊 + 两头的鸱吻
  ctx.fillStyle = '#2a1424'; ctx.fillRect(NL, GROUND - 32, NW, 11);
  ctx.fillStyle = 'rgba(255,190,130,0.5)'; ctx.fillRect(NL, GROUND - 32, NW, 2);
  for (const [x, d] of [[34, 1], [W - 34, -1]]) {
    ctx.fillStyle = '#2a1424'; ctx.beginPath(); ctx.moveTo(x - 18 * d, GROUND - 22); ctx.quadraticCurveTo(x - 24 * d, GROUND - 60, x + 2 * d, GROUND - 70);
    ctx.quadraticCurveTo(x + 14 * d, GROUND - 58, x + 4 * d, GROUND - 48); ctx.quadraticCurveTo(x + 16 * d, GROUND - 40, x + 18 * d, GROUND - 22); ctx.closePath(); ctx.fill();
  }
  g = ctx.createLinearGradient(0, H - 90, 0, H); g.addColorStop(0, 'rgba(10,4,10,0)'); g.addColorStop(1, 'rgba(10,4,10,0.55)');
  ctx.fillStyle = g; ctx.fillRect(NL, H - 90, NW, 90);
}
// 灯笼：挂在弧线上，左右摇、火光呼吸
const ROOF_LANTERNS = Array.from({ length: 11 }, (_, i) => { const t = (i + 1) / 12; return [t * W, 250 + 80 * 4 * t * (1 - t) * 0.95, i * 1.7]; });
// 远处飞鸟 / 飞舞的萤火（位置由 FRAME 和固定种子算出来）
const ROOF_MOTES = (() => { const R = seeded(99); return Array.from({ length: 26 }, () => [R() * W, 300 + R() * 300, R() * TAU, 0.3 + R() * 0.7]); })();
function drawRoofSky(ctx, dx, f) {
  // 太阳呼吸光晕
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 + 0.06 * Math.sin(f * 0.02);
  drawGlow(ctx, flashSprite('255,200,130'), ROOF_SUN[0] + dx, ROOF_SUN[1], 260);
  ctx.restore();
  // 慢慢飘过的薄云
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const x = ((i * 397 + f * (0.12 + i * 0.05)) % (W + 600)) - 300 + dx, y = 200 + i * 48;
    ctx.globalAlpha = 0.22; ctx.fillStyle = i % 2 ? '#ffb39a' : '#e98aa0';
    ctx.beginPath(); ctx.ellipse(x, y, 180, 7 + i, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 70, y - 6, 90, 5, 0, 0, TAU); ctx.fill();
  }
  // 一群归鸟
  ctx.globalAlpha = 0.75; ctx.strokeStyle = '#2a1230'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const t = (f * 0.6 + i * 37) % (W + 400), x = W + 200 - t + (i % 3) * 22 + dx, y = 160 + (i % 3) * 14 + Math.sin(f * 0.03 + i) * 6, w = Math.sin(f * 0.25 + i * 1.3) * 5;
    ctx.beginPath(); ctx.moveTo(x - 8, y - w); ctx.quadraticCurveTo(x - 3, y - 3, x, y); ctx.quadraticCurveTo(x + 3, y - 3, x + 8, y - w); ctx.stroke();
  }
  ctx.restore();
}
function drawRoofMid(ctx, dx, f) {
  // 灯笼线 + 灯笼
  ctx.save();
  ctx.strokeStyle = 'rgba(30,12,24,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, 250); ctx.quadraticCurveTo(W / 2, 330, W + 10, 250); ctx.stroke();
  // 屏幕更宽时：灯笼线往两边接着挂（微微上扬），两边各多挂几只灯笼
  const extL = [];
  if (BG_SIDE > BG_PAD) {
    ctx.beginPath(); ctx.moveTo(-10, 250); ctx.lineTo(-BG_SIDE, 250 - (BG_SIDE - 10) * 0.12); ctx.moveTo(W + 10, 250); ctx.lineTo(W + BG_SIDE, 250 - (BG_SIDE - 10) * 0.12); ctx.stroke();
    for (let i = 1; -i * W / 12 > -BG_SIDE + 10; i++) { const d = i * W / 12; extL.push([-d, 250 - (d - 10) * 0.12, 20 + i * 2.3], [W + d, 250 - (d - 10) * 0.12, 30 + i * 1.9]); }
  }
  for (const [x, y, ph] of ROOF_LANTERNS.concat(extL)) {
    const sw = Math.sin(f * 0.035 + ph) * 0.12, br = 0.8 + 0.2 * Math.sin(f * 0.11 + ph * 3) + 0.08 * Math.sin(f * 0.53 + ph);
    ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * br; drawGlow(ctx, FIRE_WARM(), 0, 18, 52); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#2b1210'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 3); ctx.stroke();
    const lg = ctx.createRadialGradient(-3, 14, 2, 0, 18, 16); lg.addColorStop(0, `rgb(255,${200 + 40 * br | 0},120)`); lg.addColorStop(0.5, '#e8402e'); lg.addColorStop(1, '#8e1a18');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(0, 18, 12, 15, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,20,14,0.6)'; ctx.lineWidth = 1; for (const k2 of [-6, 0, 6]) { ctx.beginPath(); ctx.ellipse(0, 18, Math.abs(k2) ? 7 : 0.5, 15, 0, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#2b1210'; ctx.fillRect(-7, 2, 14, 4); ctx.fillRect(-7, 30, 14, 4);
    ctx.strokeStyle = '#e8b040'; ctx.lineWidth = 1; for (let j = -3; j <= 3; j += 2) { ctx.beginPath(); ctx.moveTo(j, 34); ctx.lineTo(j + sw * 20, 44); ctx.stroke(); }   // 流苏
    ctx.restore();
  }
  // 萤火 / 暖色浮尘
  ctx.globalCompositeOperation = 'lighter';
  for (const [x0, y0, ph, s] of ROOF_MOTES) {
    const x = x0 + Math.sin(f * 0.01 * s + ph) * 40 + dx * 2, y = y0 + Math.cos(f * 0.013 * s + ph * 2) * 25 - ((f * 0.2 * s) % 60);
    const a = 0.35 + 0.35 * Math.sin(f * 0.07 * s + ph * 5);
    if (a <= 0.05) continue;
    ctx.globalAlpha = a; drawGlow(ctx, flashSprite('255,210,140'), x, y, 7 + s * 5);
  }
  ctx.restore();
}

// ---------------- 美食广场 ----------------
const MALL_RINGS = [[260, 150, 140, 42], [720, 105, 170, 50], [1080, 210, 100, 30], [500, 255, 80, 22], [920, 70, 90, 26]];
function paintMall(fx, mx, nx) {
  const R = seeded(21);
  // —— 远景：天窗夜空 ——
  let ctx = fx;
  let g = ctx.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#0a0d1c'); g.addColorStop(1, '#1c2236');
  ctx.fillStyle = g; ctx.fillRect(-BG_SIDE, -BG_SIDE, W + BG_SIDE * 2, H + BG_SIDE * 2);
  for (let i = 0; i < 80; i++) { ctx.globalAlpha = 0.3 + R() * 0.6; ctx.fillStyle = '#fff'; ctx.fillRect(R() * W, R() * 260, 1.3, 1.3); }
  ctx.globalAlpha = 1;
  sideStars(ctx, 83, Math.round(80 * (BG_SIDE - BG_PAD) / W * 2), 260);
  g = ctx.createRadialGradient(1040, 70, 5, 1040, 70, 60); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.3, 'rgba(230,235,255,0.6)'); g.addColorStop(1, 'rgba(160,180,255,0)');
  ctx.fillStyle = g; ctx.fillRect(980, 10, 120, 120);
  // —— 中景：天花板钢架、墙面、店面 ——
  ctx = mx;
  // 天花板（天窗格子里透出夜空，所以这里画格子框）
  ctx.fillStyle = '#16181f';
  const beam0 = -BG_PAD - Math.ceil((BG_SIDE - BG_PAD) / 210) * 210, beamN = Math.ceil((W + BG_SIDE - beam0) / 210);   // 天窗格子铺满视野
  for (let i = 0; i < beamN; i++) ctx.fillRect(beam0 + i * 210, 0, 26, 300);
  for (let j = 0; j < 5; j++) ctx.fillRect(-BG_SIDE, j * 66, W + BG_SIDE * 2, 14);
  ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = 3;
  for (let i = 0; i < beamN; i++) { const x = beam0 + i * 210; ctx.beginPath(); for (let j = 0; j < 5; j++) { ctx.moveTo(x + 13, j * 66 + 7); ctx.lineTo(x + 223, (j + 1) * 66 + 7); } ctx.stroke(); }
  g = ctx.createLinearGradient(0, 230, 0, 310); g.addColorStop(0, '#1d2029'); g.addColorStop(1, '#2a2e38'); ctx.fillStyle = g; ctx.fillRect(-BG_SIDE, 260, W + BG_SIDE * 2, 50);
  ctx.strokeStyle = '#d2601f'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(360, 0); ctx.lineTo(520, 150); ctx.lineTo(Math.max(1320, W + BG_SIDE), 150 + (Math.max(1320, W + BG_SIDE) - 520) * 0.025); ctx.stroke();   // 橙色风管
  ctx.strokeStyle = 'rgba(255,200,150,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(360, -4); ctx.lineTo(520, 146); ctx.lineTo(Math.max(1320, W + BG_SIDE), 146 + (Math.max(1320, W + BG_SIDE) - 520) * 0.025); ctx.stroke();
  // 左：做旧白砖墙
  g = ctx.createLinearGradient(0, 300, 0, GROUND); g.addColorStop(0, '#ddd5ca'); g.addColorStop(1, '#ad a094'.replace(' ', ''));
  ctx.fillStyle = g; ctx.fillRect(-BG_SIDE, 300, 400 + BG_SIDE - BG_PAD, GROUND - 300);
  for (let y = 300; y < GROUND; y += 22) for (let x = ((y / 22) % 2) * 30 - 30 - BG_PAD; x < 360; x += 60) {
    ctx.fillStyle = R() < 0.3 ? 'rgba(160,50,40,0.5)' : 'rgba(255,255,255,0.32)'; ctx.fillRect(x + 2, y + 2, 56, 18);
  }
  { const RB = seeded(53); for (let y = 300; y < GROUND; y += 22) for (let x = ((y / 22) % 2) * 30 - 30 - BG_PAD - 60; x > -BG_SIDE - 60; x -= 60) {   // 砖墙往左接着砌
    ctx.fillStyle = RB() < 0.3 ? 'rgba(160,50,40,0.5)' : 'rgba(255,255,255,0.32)'; ctx.fillRect(x + 2, y + 2, 56, 18);
  } }
  ctx.fillStyle = '#e8dfc9'; ctx.fillRect(40, 330, 110, 90); ctx.strokeStyle = '#6d6150'; ctx.lineWidth = 4; ctx.strokeRect(40, 330, 110, 90);
  ctx.fillStyle = '#2f4a2f'; ctx.font = 'bold 28px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('Fun!', 95, 388);
  // 左边小吃摊：奶茶
  ctx.fillStyle = '#3a2a24'; ctx.fillRect(180, 420, 160, GROUND - 420);
  ctx.fillStyle = '#f2c98a'; ctx.fillRect(176, 412, 168, 12);
  for (let i = 0; i < 5; i++) { const x = 196 + i * 28; ctx.fillStyle = 'rgba(255,255,255,0.75)'; roundRect(ctx, x, 384, 18, 28, 3); ctx.fill(); ctx.fillStyle = ['#c98a54', '#8a5a3a', '#e6b0c4', '#b6d48a', '#d9a066'][i]; ctx.fillRect(x + 2, 394, 14, 16); ctx.fillStyle = '#222'; ctx.fillRect(x + 5, 400, 2, 2); ctx.fillRect(x + 10, 404, 2, 2); }
  // 中间店面（玻璃柜 + 菜单灯箱）
  ctx.fillStyle = '#17181e'; ctx.fillRect(360, 300, 560, GROUND - 300);
  ctx.fillStyle = '#23252e'; ctx.fillRect(360, 300, 560, 30);
  for (let i = 0; i < 4; i++) {
    const x = 384 + i * 132;
    g = ctx.createLinearGradient(x, 378, x, 452); g.addColorStop(0, '#ffe38a'); g.addColorStop(1, '#e39538');
    ctx.fillStyle = g; roundRect(ctx, x, 378, 116, 72, 4); ctx.fill();
    ctx.fillStyle = 'rgba(120,40,10,0.55)'; ctx.fillRect(x + 10, 390, 56, 8); ctx.fillRect(x + 10, 406, 78, 5); ctx.fillRect(x + 10, 418, 46, 5); ctx.fillRect(x + 10, 430, 64, 5);
    ctx.fillStyle = ['#d9442a', '#f5f0e0', '#6aa84f', '#c0392b'][i]; ctx.beginPath(); ctx.arc(x + 94, 420, 14, 0, TAU); ctx.fill();
  }
  // 柜台 + 玻璃反光
  g = ctx.createLinearGradient(0, 470, 0, GROUND); g.addColorStop(0, '#4a4e5a'); g.addColorStop(1, '#2c2f37');
  ctx.fillStyle = g; ctx.fillRect(360, 470, 560, GROUND - 470);
  ctx.fillStyle = '#c9ccd4'; ctx.fillRect(360, 464, 560, 8);
  ctx.fillStyle = 'rgba(180,220,255,0.12)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(380 + i * 95, 476); ctx.lineTo(410 + i * 95, 476); ctx.lineTo(380 + i * 95, GROUND); ctx.lineTo(350 + i * 95, GROUND); ctx.fill(); }
  // 披萨、汉堡摆在柜台上
  for (let i = 0; i < 4; i++) { const x = 420 + i * 130; ctx.fillStyle = '#e8b04c'; ctx.beginPath(); ctx.moveTo(x, 462); ctx.lineTo(x + 36, 462); ctx.lineTo(x + 18, 440); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(x + 14, 455, 3, 0, TAU); ctx.arc(x + 22, 452, 3, 0, TAU); ctx.fill(); }
  // 右：蓝绿墙 + 甜品柜
  ctx.fillStyle = '#1d4a53'; ctx.fillRect(920, 300, W + BG_SIDE - 920, GROUND - 300);
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 2; for (let x = 930; x < W + BG_SIDE; x += 14) { ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x, GROUND); ctx.stroke(); }
  ctx.fillStyle = '#ff9fc4'; roundRect(ctx, 960, 380, 70, 50, 10); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('甜品', 995, 412);
  g = ctx.createLinearGradient(0, 470, 0, GROUND); g.addColorStop(0, '#f06aa4'); g.addColorStop(1, '#b8386e');
  ctx.fillStyle = g; ctx.fillRect(930, 470, W + BG_SIDE - 930, GROUND - 470); ctx.fillStyle = '#f9e9d8'; ctx.fillRect(930, 462, W + BG_SIDE - 930, 12);
  for (let i = 0; i < 6; i++) { const x = 950 + i * 44; ctx.fillStyle = ['#fff0f5', '#ffe08a', '#c4f0e8'][i % 3]; ctx.beginPath(); ctx.arc(x, 452, 10, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#e74c7c'; ctx.beginPath(); ctx.arc(x, 442, 3, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 30; i++) { ctx.fillStyle = ['#3f8f3a', '#5aa846', '#2f6d2c', '#89b94a'][i % 4]; ctx.beginPath(); ctx.ellipse(1100 + R() * 160, 370 + R() * 90, 16 + R() * 10, 9 + R() * 6, R() * 3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ddd'; ctx.fillRect(1130, 455, 80, 12);
  // —— 近景：亮面地砖 ——
  ctx = nx;
  g = ctx.createLinearGradient(0, GROUND - 25, 0, H); g.addColorStop(0, '#d9cfc0'); g.addColorStop(0.4, '#b0a596'); g.addColorStop(1, '#6f665b');
  const NL = -BG_SIDE, NW = W + BG_SIDE * 2;   // 近景铺满整个视野
  ctx.fillStyle = g; ctx.fillRect(NL, GROUND - 40, NW, H);
  // 地砖缝（透视）
  ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 2;
  for (let y = GROUND - 10, i = 0; y < H; y += 14 + i * 6, i++) { ctx.beginPath(); ctx.moveTo(NL, y); ctx.lineTo(NL + NW, y); ctx.stroke(); }
  for (let i = -20; i <= 20; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 80, GROUND - 25); ctx.lineTo(W / 2 + i * 220, H); ctx.stroke(); }
  // 店面灯光在地上的倒影（竖向光条）
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, w, c] of [[560, 260, '255,220,140'], [1080, 200, '255,150,200'], [260, 160, '255,230,200']]) {
    const rg = ctx.createLinearGradient(0, GROUND - 25, 0, H); rg.addColorStop(0, `rgba(${c},0.28)`); rg.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = rg; ctx.fillRect(x - w / 2, GROUND - 25, w, H - GROUND + 25);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(NL, GROUND - 25, NW, 3);
  ctx.fillStyle = '#3a3d46'; ctx.fillRect(NL, GROUND - 40, NW, 15);   // 踢脚线
  g = ctx.createLinearGradient(0, H - 90, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g; ctx.fillRect(NL, H - 90, NW, 90);
}
// 远处走动的人影（只是剪影，往返走）
const MALL_PEOPLE = (() => { const R = seeded(5); return Array.from({ length: 7 }, (_, i) => [R() * W, 0.25 + R() * 0.5, R() < 0.5 ? 1 : -1, ['#3b3346', '#2e3a44', '#4a3a3a', '#34303e'][i % 4], 0.85 + R() * 0.3]); })();
function drawMallSky(ctx, dx, f) {
  // 天窗月光的光束，缓慢摆动
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x = 180 + i * 300 + dx * 2 + Math.sin(f * 0.004 + i) * 30, a = 0.07 + 0.03 * Math.sin(f * 0.01 + i * 2);
    const g = ctx.createLinearGradient(0, 0, 0, GROUND); g.addColorStop(0, `rgba(190,210,255,${a * 1.6})`); g.addColorStop(1, 'rgba(190,210,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 190, GROUND); ctx.lineTo(x + 30, GROUND); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// 霓虹字（描边 + 填色）画一次存成贴图，每帧只贴图：描边字每帧现画在手机上很费
const NEON = {};
function neonSprite(text, size, col, glow) {
  const key = text + '|' + K;
  if (NEON[key]) return NEON[key];
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = `900 ${size}px Arial,sans-serif`;
  x.font = font; const w = Math.ceil(x.measureText(text).width + 16), h = Math.ceil(size * 1.5 + 10);
  c.width = Math.ceil(w * K); c.height = Math.ceil(h * K); c.w = w; c.h = h;
  x.setTransform(K, 0, 0, K, 0, 0); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 5; x.strokeStyle = `rgba(${glow},0.9)`; x.strokeText(text, w / 2, h / 2); x.fillStyle = col; x.fillText(text, w / 2, h / 2);
  return (NEON[key] = c);
}
function drawMallMid(ctx, dx, f) {
  // 霓虹招牌：偶尔闪一下
  const neon = (text, x, y, size, col, glow, ph) => {
    const flick = (Math.floor(f / 7 + ph) * 7919 % 97) < 3 ? 0.25 : 1;
    ctx.save(); ctx.translate(dx, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * flick; drawGlow(ctx, flashSprite(glow), x, y, size * 2.6);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = flick;
    const sp = neonSprite(text, size, col, glow); ctx.drawImage(sp, x - sp.w / 2, y - sp.h / 2, sp.w, sp.h);
    ctx.restore();
  };
  neon('PIZZA', 640, 352, 44, '#fffaf0', '255,170,80', 0);
  neon('DESSERT', 1080, 352, 30, '#fff5fb', '255,120,190', 13);
  neon('奶茶', 260, 372, 24, '#fffbe8', '120,230,255', 29);
  // 人影（在柜台后面走，只露出上半身）
  ctx.save(); ctx.beginPath(); ctx.rect(-BG_SIDE, 300, W + BG_SIDE * 2, 164); ctx.clip();
  for (const [x0, sp, d, col, sc] of MALL_PEOPLE) {
    const span = W + 200, t = (f * sp) % (span * 2), p = t < span ? t : span * 2 - t, dir = t < span ? d : -d;
    const x = (d > 0 ? p : span - p) - 100 + dx, y = 500, b = Math.abs(Math.sin(f * sp * 0.12)) * 2;
    ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = col; ctx.translate(x, y - b); ctx.scale(sc * (dir > 0 ? 1 : -1), sc);
    ctx.beginPath(); ctx.arc(0, -78, 9, 0, TAU); ctx.fill();
    roundRect(ctx, -10, -68, 20, 38, 7); ctx.fill();
    const s = Math.sin(f * sp * 0.24) * 7; ctx.fillRect(-7 + s * 0.5, -32, 6, 30); ctx.fillRect(1 - s * 0.5, -32, 6, 30);
    ctx.restore();
  }
  ctx.restore();
  // 吊环灯
  const pulse = 0.85 + 0.15 * Math.sin(f * 0.05);
  for (const [x0, y, rx, ry] of MALL_RINGS) {
    const x = x0 + dx * 0.6;
    ctx.strokeStyle = '#33363e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - ry); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * pulse;
    drawGlow(ctx, flashSprite('255,215,140'), x, y, rx * 1.6);
    ctx.restore();
    ctx.strokeStyle = '#ecebe6'; ctx.lineWidth = ry * 0.55; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(255,214,110,${0.9 * pulse})`; ctx.lineWidth = ry * 0.25; ctx.beginPath(); ctx.ellipse(x, y + ry * 0.12, rx * 0.86, ry * 0.7, 0, 0, TAU); ctx.stroke();
  }
  // 柜台上的热气
  ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = 430 + i * 90 + dx, ph = (f * 0.012 + i * 0.37) % 1, y = 455 - ph * 70;
    ctx.globalAlpha = 0.22 * Math.sin(ph * Math.PI);
    ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + 10, y - 10, bx - 10, y - 20, bx + Math.sin(f * 0.05 + i) * 6, y - 30); ctx.stroke();
  }
  ctx.restore();
}
function drawStageSky(ctx, id, dx, f) { if (id === 'mall') drawMallSky(ctx, dx, f); else drawRoofSky(ctx, dx, f); }
function drawStageMid(ctx, id, dx, f) { if (id === 'mall') drawMallMid(ctx, dx, f); else drawRoofMid(ctx, dx, f); }
// 画在地面之上、人物之下：商场地砖上的人物倒影
function drawStageAnim(ctx, id) {
  if (id !== 'mall') return;
  const g = game;
  ctx.save();
  ctx.beginPath(); ctx.rect(-VX, GROUND, VW, H - GROUND); ctx.clip();
  for (const F of [g.p1, g.p2]) {
    if (!F || F.hidden > 0 || !F.sk) continue;
    ctx.save(); ctx.globalAlpha = 0.24 * Math.max(0, 1 - (GROUND - F.y) / 240);
    ctx.translate(0, GROUND * 2 + 6); ctx.scale(1, -1);
    drawFighter(ctx, F);
    ctx.restore();
  }
  ctx.restore();
}
function stageTick(id) {
  if (id === 'roof') {
    // 屏幕再宽也能看到花瓣：固定按最宽视野撒（这里在 tick 里，不能读本机窗口大小）
    if (FRAME % 7 === 0 && game.parts.length < 600) part({ x: rnd(-50 - H * VIEW_MAX / 2 + W / 2, W + H * VIEW_MAX / 2 - W / 2), y: -10, vx: rnd(0.4, 1.4), vy: rnd(0.8, 1.6), life: 400, size: rnd(3, 5), col: Math.random() < 0.5 ? '#ffb7c9' : '#ffd1dc', type: 'leaf', vr: rnd(-0.08, 0.08), drag: 1 });
  }
}
