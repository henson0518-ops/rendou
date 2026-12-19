// ================= 场景背景 =================
const STAGES = { roof: '黄昏屋顶', mall: '美食广场' };
let bgCache = { id: null, k: 0, c: null };
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function getBg(id, k) {
  if (bgCache.id === id && bgCache.k === k && bgCache.c) return bgCache.c;
  const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
  const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0);
  if (id === 'mall') paintMall(x); else paintRoof(x);
  bgCache = { id, k, c };
  return c;
}
function paintRoof(ctx) {
  const R = seeded(7);
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#1d1238'); sky.addColorStop(0.35, '#5b2a5e'); sky.addColorStop(0.62, '#c4515a'); sky.addColorStop(0.82, '#f39a4f'); sky.addColorStop(1, '#ffd68a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // 星星
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 60; i++) { const y = R() * 200; ctx.globalAlpha = (1 - y / 200) * 0.8; ctx.fillRect(R() * W, y, 1.5, 1.5); }
  ctx.globalAlpha = 1;
  // 太阳
  const sx = 860, sy = 420;
  let g = ctx.createRadialGradient(sx, sy, 20, sx, sy, 330); g.addColorStop(0, 'rgba(255,240,190,0.9)'); g.addColorStop(0.3, 'rgba(255,170,90,0.35)'); g.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(sx, sy - 20, 10, sx, sy, 95); g.addColorStop(0, '#fffbe6'); g.addColorStop(0.7, '#ffd27a'); g.addColorStop(1, '#ff9a4a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 95, 0, TAU); ctx.fill();
  // 云带
  for (let i = 0; i < 9; i++) { ctx.fillStyle = `rgba(255,${150 + R() * 60 | 0},${140 + R() * 40 | 0},${0.12 + R() * 0.15})`; ctx.beginPath(); ctx.ellipse(R() * W, 120 + R() * 260, 120 + R() * 200, 6 + R() * 10, 0, 0, TAU); ctx.fill(); }
  // 远山
  const mount = (base, amp, col, seed) => {
    const r = seeded(seed); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, GROUND);
    let y = base;
    for (let x = 0; x <= W; x += 20) { y += (r() - 0.5) * amp; y = clamp(y, base - amp * 2.5, base + amp); ctx.lineTo(x, y); }
    ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
  };
  mount(400, 22, 'rgba(120,60,110,0.55)', 3);
  mount(450, 18, 'rgba(80,38,80,0.75)', 11);
  // 远处楼阁剪影
  ctx.fillStyle = '#3a1d3e';
  const pagoda = (x, base, w, floors) => {
    let y = base;
    for (let i = 0; i < floors; i++) {
      const ww = w * (1 - i * 0.16), hh = 26;
      ctx.fillRect(x - ww * 0.36, y - hh, ww * 0.72, hh);
      ctx.beginPath(); ctx.moveTo(x - ww * 0.62, y - hh + 2); ctx.quadraticCurveTo(x - ww * 0.3, y - hh - 6, x, y - hh - 16); ctx.quadraticCurveTo(x + ww * 0.3, y - hh - 6, x + ww * 0.62, y - hh + 2); ctx.closePath(); ctx.fill();
      y -= hh + 12;
    }
    ctx.fillRect(x - 2, y - 20, 4, 22);
  };
  pagoda(170, 500, 120, 5); pagoda(1130, 505, 100, 4);
  for (let i = 0; i < 14; i++) { const x = i * 95 + R() * 40, h = 30 + R() * 50; ctx.fillRect(x, 520 - h, 70, h + 20); ctx.beginPath(); ctx.moveTo(x - 12, 522 - h); ctx.quadraticCurveTo(x + 35, 505 - h - 10, x + 82, 522 - h); ctx.fill(); }
  ctx.fillStyle = '#2a1430'; ctx.fillRect(0, 520, W, GROUND - 520);
  // 灯笼线
  ctx.strokeStyle = 'rgba(40,20,30,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, 250); ctx.quadraticCurveTo(W / 2, 330, W + 10, 250); ctx.stroke();
  for (let i = 1; i < 12; i++) {
    const t = i / 12, x = t * W, y = 250 + 80 * 4 * t * (1 - t) * 0.95;
    g = ctx.createRadialGradient(x, y + 16, 2, x, y + 16, 40); g.addColorStop(0, 'rgba(255,160,80,0.5)'); g.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 40, y - 24, 80, 80);
    ctx.fillStyle = '#d8322a'; ctx.beginPath(); ctx.ellipse(x, y + 16, 11, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2b1210'; ctx.fillRect(x - 6, y + 1, 12, 3); ctx.fillRect(x - 6, y + 29, 12, 3);
    ctx.fillStyle = 'rgba(255,220,120,0.6)'; ctx.fillRect(x - 2, y + 6, 4, 20);
  }
  // 地面：瓦片屋顶
  g = ctx.createLinearGradient(0, GROUND - 30, 0, H); g.addColorStop(0, '#5a3446'); g.addColorStop(0.15, '#3c2232'); g.addColorStop(1, '#170b12');
  ctx.fillStyle = g; ctx.fillRect(0, GROUND - 22, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let y = GROUND - 8, i = 0; y < H; y += 10 + i * 4, i++) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let i = -20; i <= 20; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 70, GROUND - 22); ctx.lineTo(W / 2 + i * 200, H); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,190,120,0.35)'; ctx.fillRect(0, GROUND - 22, W, 3);
  ctx.fillStyle = '#251420'; ctx.fillRect(0, GROUND - 30, W, 9);
}
function paintMall(ctx) {
  const R = seeded(21);
  // 天花板
  let g = ctx.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#0e0f13'); g.addColorStop(1, '#22242b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 330);
  ctx.strokeStyle = '#33363e'; ctx.lineWidth = 10;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, 40 + i * 55); ctx.lineTo(W, 30 + i * 60); ctx.stroke(); }
  ctx.strokeStyle = '#c2551d'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(380, 0); ctx.lineTo(520, 140); ctx.lineTo(1280, 160); ctx.stroke();
  ctx.strokeStyle = '#555a63'; ctx.lineWidth = 4; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 180 + 40, 0); ctx.lineTo(i * 180 + 90, 300); ctx.stroke(); }
  // 后墙：左边做旧白砖墙，中间店面，右边蓝绿墙
  g = ctx.createLinearGradient(0, 300, 0, GROUND); g.addColorStop(0, '#d9d2c8'); g.addColorStop(1, '#b8ada0');
  ctx.fillStyle = g; ctx.fillRect(0, 300, 360, GROUND - 300);
  for (let y = 300; y < GROUND; y += 22) for (let x = ((y / 22) % 2) * 30 - 30; x < 360; x += 60) {
    ctx.fillStyle = R() < 0.3 ? 'rgba(160,40,40,0.55)' : 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 2, y + 2, 56, 18);
  }
  ctx.fillStyle = '#e8dfc9'; ctx.fillRect(40, 330, 110, 90); ctx.strokeStyle = '#6d6150'; ctx.lineWidth = 4; ctx.strokeRect(40, 330, 110, 90);
  ctx.fillStyle = '#2f4a2f'; ctx.font = 'bold 28px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('Fun!', 95, 388);
  // 中间店面
  ctx.fillStyle = '#1b1c22'; ctx.fillRect(360, 300, 560, GROUND - 300);
  for (let i = 0; i < 3; i++) {
    const x = 400 + i * 120;
    g = ctx.createLinearGradient(x, 380, x, 460); g.addColorStop(0, '#f7d774'); g.addColorStop(1, '#e19a3c');
    ctx.fillStyle = g; ctx.fillRect(x, 380, 100, 70);
    ctx.fillStyle = 'rgba(120,40,10,0.5)'; ctx.fillRect(x + 8, 392, 50, 8); ctx.fillRect(x + 8, 408, 70, 6); ctx.fillRect(x + 8, 422, 40, 6);
  }
  ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; ctx.fillStyle = '#fff'; ctx.font = '900 44px Arial,sans-serif'; ctx.fillText('PIZZA', 560, 355); ctx.restore();
  ctx.fillStyle = '#3b3e47'; ctx.fillRect(360, 470, 560, GROUND - 470);
  // 右边蓝绿墙 + DESSERT
  ctx.fillStyle = '#1f4d55'; ctx.fillRect(920, 300, 360, GROUND - 300);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; for (let x = 930; x < W; x += 14) { ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x, GROUND); ctx.stroke(); }
  ctx.save(); ctx.shadowColor = '#ffd9f0'; ctx.shadowBlur = 14; ctx.fillStyle = '#fff'; ctx.font = '800 30px Arial,sans-serif'; ctx.fillText('DESSERT', 1080, 360); ctx.restore();
  ctx.fillStyle = '#ff9fc4'; roundRect(ctx, 960, 380, 70, 50, 10); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('甜品', 995, 412);
  // 粉色柜台 + 植物
  ctx.fillStyle = '#ea5f9a'; ctx.fillRect(930, 470, 350, GROUND - 470); ctx.fillStyle = '#f9e9d8'; ctx.fillRect(930, 462, 350, 12);
  for (let i = 0; i < 26; i++) { ctx.fillStyle = ['#3f8f3a', '#5aa846', '#2f6d2c', '#89b94a'][i % 4]; ctx.beginPath(); ctx.ellipse(1090 + R() * 150, 380 + R() * 90, 16 + R() * 10, 9 + R() * 6, R() * 3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ddd'; ctx.fillRect(1120, 455, 80, 12);
  // 地面
  g = ctx.createLinearGradient(0, GROUND - 25, 0, H); g.addColorStop(0, '#d8cdbd'); g.addColorStop(1, '#8c8173');
  ctx.fillStyle = g; ctx.fillRect(0, GROUND - 25, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2;
  for (let y = GROUND - 10, i = 0; y < H; y += 14 + i * 6, i++) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let i = -16; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 80, GROUND - 25); ctx.lineTo(W / 2 + i * 220, H); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, GROUND - 25, W, 3);
}
const RINGS = [[260, 150, 140, 42], [720, 105, 170, 50], [1080, 210, 100, 30], [500, 255, 80, 22], [920, 70, 90, 26]];
function drawStageAnim(ctx, id) {
  if (id === 'mall') {
    const pulse = 0.85 + 0.15 * Math.sin(FRAME * 0.05);
    for (const [x, y, rx, ry] of RINGS) {
      ctx.strokeStyle = '#33363e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - ry); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, y, rx * 0.3, x, y, rx * 1.7); g.addColorStop(0, `rgba(255,220,140,${0.18 * pulse})`); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx * 1.7, ry * 2.6, 0, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#ecebe6'; ctx.lineWidth = ry * 0.55; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = `rgba(255,214,110,${0.9 * pulse})`; ctx.lineWidth = ry * 0.25; ctx.beginPath(); ctx.ellipse(x, y + ry * 0.12, rx * 0.86, ry * 0.7, 0, 0, TAU); ctx.stroke();
    }
    // 地面倒影
    ctx.fillStyle = 'rgba(255,230,170,0.06)'; ctx.fillRect(0, GROUND - 22, W, 40);
  }
}
function stageTick(id) {
  if (id === 'roof') {
    if (FRAME % 9 === 0 && game.parts.length < 600) part({ x: rnd(-50, W), y: -10, vx: rnd(0.4, 1.4), vy: rnd(0.8, 1.6), life: 400, size: rnd(3, 5), col: Math.random() < 0.5 ? '#ffb7c9' : '#ffd1dc', type: 'leaf', vr: rnd(-0.08, 0.08), drag: 1 });
  }
}
