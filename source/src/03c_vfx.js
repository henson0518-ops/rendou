// ================= 画面特效（只管画，不碰对战状态） =================
// 这里的东西都只影响画面：粒子用 rnd、计时用渲染次数，联机两边画得不一样也没关系。
// 手机上要流畅：光晕用预先画好的贴图（不在每个粒子上新建渐变），粒子总数有上限。

// ---------- 光晕贴图缓存 ----------
const GLOW = {};
function glowSprite(key, stops) {
  if (GLOW[key]) return GLOW[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (GLOW[key] = c);
}
const FIRE_HOT = () => glowSprite('fireHot', [[0, 'rgba(255,250,200,1)'], [0.45, 'rgba(255,110,30,0.8)'], [1, 'rgba(200,20,10,0)']]);
const FIRE_WARM = () => glowSprite('fireWarm', [[0, 'rgba(255,200,80,1)'], [0.45, 'rgba(255,110,30,0.8)'], [1, 'rgba(200,20,10,0)']]);
function flashSprite(rgb) { return glowSprite('f' + rgb, [[0, `rgba(${rgb},0.9)`], [1, `rgba(${rgb},0)`]]); }
function drawGlow(ctx, sp, x, y, r) { ctx.drawImage(sp, x - r, y - r, r * 2, r * 2); }

// ---------- 渲染层状态：冲击帧、暗场 ----------
const VFX = { impactT: 0, ix: 0, iy: 0, icol: '255,255,255', dim: 0 };
// 重击 / 奥义收尾：画面压暗 3 帧，打击点炸出白光（漫画里的“冲击帧”）
function impactFrame(x, y, rgb) { VFX.impactT = 4; VFX.ix = x; VFX.iy = y; VFX.icol = rgb || '255,255,255'; }

// 四角压暗的暗角贴图（画一次缓存起来）
function vignette() {
  if (GLOW.vig) return GLOW.vig;
  const c = document.createElement('canvas'); c.width = 320; c.height = 180;
  const x = c.getContext('2d'), g = x.createRadialGradient(160, 90, 54, 160, 90, 172);
  g.addColorStop(0, 'rgba(6,2,14,0.5)'); g.addColorStop(1, 'rgba(3,1,8,0.82)');
  x.fillStyle = g; x.fillRect(0, 0, 320, 180);
  return (GLOW.vig = c);
}
// 奥义 / 变身起手时背景压暗，突出人物
function stageDimTarget() {
  for (const F of [game.p1, game.p2]) {
    if (!F) continue;
    if (F.state === 'ultwait') return 1;
    if (F.state === 'action' && F.act) {
      if (F.act.ult && F.actF < (F.act.lastSpawn || 0) + 30) return 1;
      if ((F.actName === 'gold_s3' || F.actName === 'red_s3') && F.actF < 34) return 0.7;
    }
  }
  for (const e of game.ents) if (e instanceof GiantSlam && e.t < GIANT_LAND[3] + 10) return 1;
  return 0;
}
function drawStageDim(ctx) {
  const tgt = stageDimTarget();
  VFX.dim += (tgt - VFX.dim) * (tgt > VFX.dim ? 0.18 : 0.08);
  if (VFX.dim < 0.01) return;
  ctx.save();
  ctx.globalAlpha = VFX.dim; ctx.drawImage(vignette(), -40, -40, W + 80, H + 80);   // 一张贴图画完：整体压暗 + 四角更暗
  ctx.restore();
}
// 冲击帧：画在整个战斗画面上面（HUD 下面）
function drawImpact(ctx) {
  if (VFX.impactT <= 0) return;
  const k = VFX.impactT / 4; VFX.impactT--;
  ctx.save();
  ctx.fillStyle = `rgba(10,4,18,${(0.55 * k).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  drawGlow(ctx, flashSprite(VFX.icol), VFX.ix, VFX.iy, 260 + (1 - k) * 200);
  drawGlow(ctx, flashSprite('255,255,255'), VFX.ix, VFX.iy, 120);
  ctx.restore();
}

// ---------- 粒子：新类型 ----------
// burst：漫画式打击火花（锯齿星形）
function hitBurst(x, y, col, size, life = 9) {
  const pts = []; const n = 12;
  for (let i = 0; i < n * 2; i++) pts.push(i % 2 ? rnd(0.28, 0.45) : rnd(0.8, 1.15));
  part({ x, y, type: 'burst', col, size, life, rot: rnd(TAU), pts, drag: 1 });
}
// focus：集中线（从四周往打击点收的细线）
function focusFx(x, y, col = '#ffffff', life = 10, n = 34) {
  n = Math.round(n * 1.8);
  const ls = []; for (let i = 0; i < n; i++) ls.push([rnd(TAU), rnd(0.7, 1), rnd(0.5, 1.6)]);
  part({ x, y, type: 'focus', col, life, ls, drag: 1 });
}
// shard：飞溅的碎石块
function shards(x, y, n, col = '#7a6656', up = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + rnd(-1.2, 1.2) * up;
    part({ x: x + rnd(-20, 20), y, vx: Math.cos(a) * rnd(3, 10), vy: Math.sin(a) * rnd(5, 14), grav: 0.6, drag: 0.99, type: 'shard', col, size: rnd(4, 10), life: rnd(28, 46) | 0, rot: rnd(TAU), vr: rnd(-0.3, 0.3) });
  }
}
// pillar：竖直光柱 / 火柱
function lightPillar(x, rgb, life = 22, w = 90) { part({ x, y: 0, type: 'pillar', col: rgb, life, size: w, drag: 1 }); }
// rays：围着一点转的放射光芒
function lightRays(x, y, rgb, life = 30, size = 320) { part({ x, y, type: 'rays', col: rgb, life, size, rot: rnd(TAU), vr: 0.03, drag: 1 }); }
// ember：往上飘、会闪的火星 / 光点
function embers(x, y, n, col = '#ffb347', spread = 40) {
  for (let i = 0; i < n; i++) part({ x: x + rnd(-spread, spread), y: y + rnd(-spread, spread) * 0.6, vx: rnd(-0.8, 0.8), vy: rnd(-3, -1), type: 'ember', col, size: rnd(1.5, 3.2), life: rnd(24, 44) | 0, glow: true, drag: 0.97, rot: rnd(TAU) });
}

function drawPartX(ctx, p, k) {
  switch (p.type) {
    case 'burst': {
      const t = 1 - k, r = p.size * (0.55 + 0.6 * Math.min(1, t * 3));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      const poly = (s) => { ctx.beginPath(); const n = p.pts.length; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * s * p.pts[i]; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); };
      ctx.globalAlpha = Math.min(1, k * 2.2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.col; poly(1.15); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff'; poly(0.72); ctx.fill();
      ctx.strokeStyle = 'rgba(20,8,20,0.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore(); break;
    }
    case 'focus': {
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6) * 0.55; ctx.fillStyle = p.col;
      const R0 = 230 + (1 - k) * 50, R1 = 1000;
      for (const [a, s, w] of p.ls) {
        const r0 = R0 / s, c = Math.cos(a), sn = Math.sin(a), nx = -sn * w, ny = c * w;
        ctx.beginPath(); ctx.moveTo(p.x + c * r0, p.y + sn * r0);
        ctx.lineTo(p.x + c * R1 + nx * 3, p.y + sn * R1 + ny * 3); ctx.lineTo(p.x + c * R1 - nx * 3, p.y + sn * R1 - ny * 3); ctx.closePath(); ctx.fill();
      }
      ctx.restore(); break;
    }
    case 'shard': {
      ctx.globalAlpha = Math.min(1, k * 3);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-p.size, p.size * 0.6); ctx.lineTo(p.size * 0.2, -p.size); ctx.lineTo(p.size, p.size * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore(); break;
    }
    case 'pillar': {
      const t = 1 - k, w = p.size * (0.4 + 0.8 * Math.min(1, t * 4)) * (0.6 + 0.4 * k);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 1.8);
      const g = ctx.createLinearGradient(p.x - w, 0, p.x + w, 0);
      g.addColorStop(0, `rgba(${p.col},0)`); g.addColorStop(0.3, `rgba(${p.col},0.35)`); g.addColorStop(0.5, 'rgba(255,250,235,0.6)'); g.addColorStop(0.7, `rgba(${p.col},0.35)`); g.addColorStop(1, `rgba(${p.col},0)`);
      ctx.fillStyle = g; ctx.fillRect(p.x - w, 0, w * 2, GROUND + 10);
      drawGlow(ctx, flashSprite(p.col), p.x, GROUND - 10, w * 1.6);
      ctx.restore(); break;
    }
    case 'rays': {
      const t = 1 - k, a0 = p.rot + t * 0.9, R = p.size * (0.6 + 0.5 * Math.min(1, t * 3));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 2) * 0.7;
      ctx.translate(p.x, p.y);
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, R); g.addColorStop(0, `rgba(${p.col},0.85)`); g.addColorStop(1, `rgba(${p.col},0)`);
      ctx.fillStyle = g;
      for (let i = 0; i < 14; i++) { const a = a0 + i / 14 * TAU, d = 0.07 + (i % 3) * 0.025; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * (i % 2 ? 0.8 : 1), a - d, a + d); ctx.closePath(); ctx.fill(); }
      ctx.restore(); break;
    }
    case 'ember': {
      const fl = 0.6 + 0.4 * Math.sin(p.rot + p.life * 0.8);
      ctx.globalAlpha = Math.min(1, k * 2) * fl; ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 2.6, 0, TAU); ctx.fill();
      break;
    }
  }
}

// ---------- 变身气场 ----------
function drawAura(ctx, F) {
  if (F.hp <= 0 || F.state === 'ko') return;
  const cx = F.x, cy = F.y - 115;
  if (F.bulkT > 0) {   // 安皇：油亮的金色光晕 + 一圈热气
    const a = 0.3 + 0.12 * Math.sin(FRAME * 0.12);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    drawGlow(ctx, flashSprite('255,205,120'), cx, cy, 140);
    ctx.globalAlpha = a * 0.6;
    for (let i = 0; i < 3; i++) { const ph = (FRAME * 0.02 + i / 3) % 1; ctx.strokeStyle = `rgba(255,230,170,${(1 - ph) * 0.6})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, F.y - 4, 50 + ph * 70, 10 + ph * 12, 0, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  if (F.boxT > 0) {   // 隆帝：背后跳动的火焰气场 + 拳套发光
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const ph = (FRAME * 0.05 + i / 7) % 1, x = cx + Math.sin(i * 2.3 + FRAME * 0.07) * 34, y = F.y - 30 - ph * 210, r = (1 - ph) * 34 + 10;
      ctx.globalAlpha = (1 - ph) * 0.55; drawGlow(ctx, ph < 0.4 ? FIRE_HOT() : FIRE_WARM(), x, y, r);
    }
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(FRAME * 0.4);
    for (const hd of [F.sk.hdF, F.sk.hdB]) { const q = toWorld(F, hd[0], hd[1]); drawGlow(ctx, flashSprite('255,80,50'), q[0], q[1], 30); }
    ctx.restore();
  }
}
