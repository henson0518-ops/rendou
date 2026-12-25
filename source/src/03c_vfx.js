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
// 每帧要叫几百次：先查缓存再拼颜色字符串，省得每次都新建一堆临时数组和字符串（手机上垃圾回收会卡一下）
const glowOnce = (key, stops) => { let c = null; return () => c || (c = glowSprite(key, stops)); };
const FIRE_HOT = glowOnce('fireHot', [[0, 'rgba(255,250,200,1)'], [0.45, 'rgba(255,110,30,0.8)'], [1, 'rgba(200,20,10,0)']]);
const FIRE_WARM = glowOnce('fireWarm', [[0, 'rgba(255,200,80,1)'], [0.45, 'rgba(255,110,30,0.8)'], [1, 'rgba(200,20,10,0)']]);
const FLASH = new Map();
function flashSprite(rgb) { return FLASH.get(rgb) || (FLASH.set(rgb, glowSprite('f' + rgb, [[0, `rgba(${rgb},0.9)`], [1, `rgba(${rgb},0)`]])), FLASH.get(rgb)); }
// 烟团：高光偏左上的渐变圆（和以前每帧现做的渐变一样）
function smokeSprite(rgb) {
  const key = 'smk' + rgb;
  if (GLOW[key]) return GLOW[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32 - 9.6, 32 - 9.6, 3.2, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},0.9)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 32, 0, TAU); x.fill();
  return (GLOW[key] = c);
}
function drawGlow(ctx, sp, x, y, r) { ctx.drawImage(sp, x - r, y - r, r * 2, r * 2); }

// ---------- 渲染层状态：冲击帧、暗场 ----------
const VFX = { impactT: 0, ix: 0, iy: 0, icol: '255,255,255', dim: 0 };
// 重击 / 奥义收尾：画面压暗 3 帧，打击点炸出白光（漫画里的“冲击帧”）
function impactFrame(x, y, rgb) { if (FXQ.on) { FXQ.fx.push(() => impactFrame(x, y, rgb)); return; } VFX.impactT = 4; VFX.ix = x; VFX.iy = y; VFX.icol = rgb || '255,255,255'; }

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
      if ((F.actName === 'gold_s3' || F.actName === 'red_s3') && F.actF < F.act.hitF + 12) return 0.7;
    }
  }
  return 0;
}
function drawStageDim(ctx) {
  const tgt = stageDimTarget();
  VFX.dim += (tgt - VFX.dim) * (tgt > VFX.dim ? 0.18 : 0.08);
  if (VFX.dim < 0.01) return;
  ctx.save();
  ctx.globalAlpha = VFX.dim; ctx.drawImage(vignette(), -VX - 40, -40, VW + 80, H + 80);   // 一张贴图画完：整体压暗 + 四角更暗
  ctx.restore();
}
// 冲击帧：画在整个战斗画面上面（HUD 下面）
function drawImpact(ctx) {
  if (VFX.impactT <= 0) return;
  const k = VFX.impactT / 4; VFX.impactT--;
  ctx.save();
  ctx.fillStyle = `rgba(10,4,18,${(0.34 * k).toFixed(3)})`; ctx.fillRect(-VX, 0, VW, H);   // 只压暗，不再盖一大团白光挡住人
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 * k;
  drawGlow(ctx, flashSprite(VFX.icol), VFX.ix, VFX.iy, 130 + (1 - k) * 90);
  ctx.restore();
}

// shard：飞溅的碎石块
function shards(x, y, n, col = '#7a6656', up = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + rnd(-1.2, 1.2) * up;
    part({ x: x + rnd(-20, 20), y, vx: Math.cos(a) * rnd(3, 10), vy: Math.sin(a) * rnd(5, 14), grav: 0.6, drag: 0.99, type: 'shard', col, size: rnd(4, 10), life: rnd(28, 46) | 0, rot: rnd(TAU), vr: rnd(-0.3, 0.3) });
  }
}
function drawPartX(ctx, p, k) {
  if (p.type !== 'shard') return;
  ctx.globalAlpha = Math.min(1, k * 3);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-p.size, p.size * 0.6); ctx.lineTo(p.size * 0.2, -p.size); ctx.lineTo(p.size, p.size * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------- 变身气场 ----------
// 隆帝附身的火在 03e_fx.js 的 fxBodyBack；安皇：背后一层暖光 + 身上偶尔窜过一道金色电弧
function drawAura(ctx, F) {
  if (F.hp <= 0 || F.state === 'ko' || F.bulkT <= 0) return;
  const act = F.state === 'action' && (F.actName || '').startsWith('gold_m') ? 0.25 : 1;   // 出招时背后有大家伙，暖光收小，不把它洗白
  uGlow(ctx, F.x, F.y - 115, 140, '255,205,120', (0.26 + 0.08 * Math.sin(FRAME * 0.12)) * act); uGlow(ctx, F.x, F.y + 2, 110, '255,205,120', 0.45, 0.17);
  const q = Math.floor(FRAME / 3) + F.side * 50, N = ['neck', 'hdF', 'hdB', 'knF', 'knB', 'elF', 'elB'];
  if (uHash(q) < 0.45) { const a = fxPt(F, N[uHash(q + 1) * 7 | 0]), b = fxPt(F, N[uHash(q + 2) * 7 | 0]); ctx.save(); fxBolt(ctx, a[0], a[1], b[0], b[1], q, { w: 1.3, a: 0.75, gold: true, br: 1 }); ctx.restore(); }
}

// =====================================================================
// 特效 2.0：冲击波扭曲、色差、径向模糊、镜头推拉、漫画分镜收尾
// 全部只在画面层：状态放在 VFX / TRAIL 里，从不写对战状态。
// =====================================================================

// ---------- 每招的颜色和形状语言 ----------
// fire 隆帝普通招：橙红火焰，尖刀光；box 拳王：猩红拳风，冲击环；volt 安皇普通招：电黄刀光带锯齿；bulk 肉山：琥珀色粗重拖尾，油花
function moveStyle(F) {
  const n = F.actName || '';
  if (F.id === 'red') {
    if (F.boxT > 0 || n.startsWith('red_b') || n === 'red_ult') return { kind: 'box' };
    return { kind: 'fire' };
  }
  if (F.id === 'dark') return { kind: 'dark' };
  if (F.bulkT > 0 || n.startsWith('gold_m') || n === 'gold_ult') return { kind: 'bulk' };
  return { kind: 'volt' };
}

// ---------- 画质：默认满清晰度；设置里可选 高清 / 均衡 / 省电 / 自动（自动 = 卡了先降清晰度，特效照常） ----------
const VFX2 = { lite: false, autoLite: false, lastT: 0, slowN: 0, waves: [], ca: 0, caX: 0, rb: 0, rx: 0, ry: 0, cam: 0, cx: 0, cy: 0, tilt: 0 };
// 画布清晰度（只是本机画面的像素多少，不影响对战）。pending：下一帧开头再改画布大小（画到一半改会清空画面）
const RES = { lv: 0, steps: [1, 0.82, 0.68, 0.56], pending: false };
const RES_FIXED = { high: 1, mid: 0.82, low: 0.68 };
const RES_NAME = { high: '高清', mid: '均衡', low: '省电', auto: '自动' };
try { localStorage.removeItem('rendou_res'); } catch (e) { /* 上一版会记住降过的档位，现在不用了，清掉免得一直糊 */ }
function resMode() { return RES_NAME[SETTINGS.res] ? SETTINGS.res : 'high'; }
function resScale() { const m = resMode(); return m === 'auto' ? RES.steps[RES.lv] : RES_FIXED[m]; }
function vfxPerf() {
  const now = performance.now(), dt = now - VFX2.lastT; VFX2.lastT = now;
  if (dt > 0 && dt < 200) { if (dt > 26) VFX2.slowN = Math.min(120, VFX2.slowN + 1); else VFX2.slowN = Math.max(0, VFX2.slowN - 0.5); }
  if (resMode() === 'auto' && RES.lv < RES.steps.length - 1 && VFX2.slowN > 40 && !VFX2.autoLite) { RES.lv++; VFX2.slowN = 0; RES.pending = true; }   // 自动：持续卡顿大半秒先降一档清晰度
  else if (!VFX2.autoLite && VFX2.slowN > 60) VFX2.autoLite = true;   // 还卡（或者选了固定画质）→ 关掉全屏后期
  VFX2.lite = VFX2.autoLite || SETTINGS.fx === 'low';   // 设置里也能手动选“流畅”
  PERF.push(dt);
}
// 帧率小窗：网址后面加 ?fps 才显示，方便在手机上看实际帧率
const PERF = {
  on: /[?&]fps\b/.test(location.search), ts: [], fps: 0, n: 0,
  push(dt) { if (!this.on || !(dt > 0 && dt < 500)) return; this.ts.push(dt); if (this.ts.length > 60) this.ts.shift(); if (++this.n % 15 === 0) this.fps = 1000 * this.ts.length / this.ts.reduce((a, b) => a + b, 0); },
  draw(ctx, canvas) {
    if (!this.on) return;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(W - 254, 140, 246, 30);
    ctx.font = '700 16px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = this.fps < 50 ? '#ff8a7a' : '#9f9';
    ctx.fillText(`${this.fps.toFixed(0)}fps ${canvas.width}x${canvas.height}${VFX2.lite ? ' 流畅' : ''}`, W - 246, 155);
    ctx.restore();
  }
};

// ---------- 命中时触发（applyHit 里调用；只改画面层的状态和粒子） ----------
function vfxHit(att, def, x, y, dmg, big, ult, dirX, blood, late) {
  if (FXQ.on) { FXQ.fx.push(() => vfxHit(att, def, x, y, dmg, big, ult, dirX, blood, late)); return; }
  const S = moveStyle(att);
  // 镜头：往打击点推一下，重击带一点倾斜
  const z = ult && big ? 0.13 : big ? 0.075 : 0.025;
  if (z >= VFX2.cam) { VFX2.cam = z; VFX2.cx = x; VFX2.cy = y; VFX2.tilt = big ? (dirX || 1) * (ult ? 0.035 : 0.02) : 0; }
  if (big) {
    VFX2.waves.push({ x, y, t: 0, life: ult ? 26 : 18, str: ult ? 1.4 : 1 });
    if (VFX2.waves.length > 4) VFX2.waves.shift();
    VFX2.ca = Math.max(VFX2.ca, ult ? 10 : 5); VFX2.caX = dirX || 1;
    if (dmg >= 70 || ult) { VFX2.rb = Math.max(VFX2.rb, ult ? 14 : 9); VFX2.rx = x; VFX2.ry = y; }
  }
  // 手机震动（只是本机的感觉，不影响对战）
  vibrateHit(ult && big ? 90 : big ? 40 : dmg >= 25 ? 18 : 0);
  // 火 / 电 / 气浪：从对手身后喷出去（03e_fx.js）
  if (late === 4) { bloodFx(x, y, dirX, blood || 0); return; }   // 惊雷安平A：打中的雷在 gPop 里各画各的
  if (late) { if (late === 3) ikNick(att, x, y, dirX || 1); return; }   // 拔刀斩：伤口慢半拍自己爆（03o_dark_basic.js）；3 = 墨影招路过划到的一下（03s_dark_ink2.js）
  fxImpact(att, def, x, y, dirX || 1, big ? (dmg >= 70 || ult ? 3 : 2) : dmg >= 25 ? 1 : 0, S);
  // 喷血最后发，画在火光上面，不会被爆炸的亮光盖掉
  if (blood !== undefined && att.id !== 'dark') bloodFx(x, y, dirX, blood);
}
// ---------- 喷血（纯画面）：顺着挨打方向喷出血珠、细雾，落地成一摊血，重击还会溅到屏幕上 ----------
// 写实的关键：血是深红不是大红、有光泽（高光 + 边缘更暗）、大小差别大（少量大滴 + 大量细沫）、飞的时候是拖尾的水滴形。
// 所有形状都预先画成贴图（第一次用时生成），每帧只 drawImage，手机也扛得住。
const BS = { ok: false };
function bsMk(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
// 一块不规则的血：几个圆叠出主体 + 往外甩的尖刺 + 散落的小点；先画暗边，再缩一圈画亮一点的血面，最后点高光
function bsSplat(S, spikes, dirBias) {
  return bsMk(S, S, (x, w) => {
    const c = w / 2, R = w * 0.14, shapes = [];
    // 主体用很多大小不一的圆拼，边缘坑坑洼洼，不会像个气球
    for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, q = Math.pow(Math.random(), 0.6) * R * 1.05; shapes.push(['c', c + Math.cos(a) * q, c + Math.sin(a) * q * 0.85, R * (0.18 + Math.random() * 0.42)]); }
    for (let i = 0; i < spikes; i++) {
      const a = dirBias === undefined ? Math.random() * TAU : dirBias + (Math.random() - 0.5) * 1.6, L = R * (1.3 + Math.random() * 2.2), wd = R * (0.1 + Math.random() * 0.16);
      shapes.push(['s', c, c, a, L, wd]);
      shapes.push(['c', c + Math.cos(a) * L, c + Math.sin(a) * L, wd * (1 + Math.random())]);
    }
    for (let i = 0; i < spikes * 2; i++) { const a = dirBias === undefined ? Math.random() * TAU : dirBias + (Math.random() - 0.5) * 2, q = R * (1.4 + Math.random() * 3); shapes.push(['c', c + Math.cos(a) * q, c + Math.sin(a) * q, R * (0.04 + Math.random() * 0.1)]); }
    const paint = (k, col) => {
      x.fillStyle = col;
      for (const s of shapes) {
        x.beginPath();
        if (s[0] === 'c') x.arc(c + (s[1] - c) * 1, s[2], s[3] * k, 0, TAU);
        else { const [, cx, cy, a, L, wd] = s, ux = Math.cos(a), uy = Math.sin(a); x.moveTo(cx - uy * wd * 2 * k, cy + ux * wd * 2 * k); x.lineTo(cx + ux * L, cy + uy * L); x.lineTo(cx + uy * wd * 2 * k, cy - ux * wd * 2 * k); }
        x.fill();
      }
    };
    paint(1, '#3e0005');            // 边：最暗
    paint(0.8, '#6c0009');          // 血面
    const g = x.createRadialGradient(c - R * 0.25, c - R * 0.3, 1, c, c, R * 1.1);   // 中间厚的地方更红更亮
    g.addColorStop(0, 'rgba(190,10,30,0.85)'); g.addColorStop(1, 'rgba(150,0,20,0)');
    x.fillStyle = g; x.beginPath(); x.arc(c, c, R * 1.1, 0, TAU); x.fill();
    x.globalCompositeOperation = 'source-atop';   // 光泽只落在血上
    // 湿的光泽：几条细碎的反光，而不是一大块高光
    x.strokeStyle = 'rgba(255,220,220,0.4)'; x.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const sx = shapes[i]; if (sx[0] !== 'c') continue; x.lineWidth = Math.max(1, sx[3] * 0.12); x.beginPath(); x.arc(sx[1], sx[2], sx[3] * 0.7, Math.PI * 1.1, Math.PI * 1.45); x.stroke(); }
  });
}
function bloodSprites() {
  if (BS.ok) return BS; BS.ok = true;
  // 飞行的血滴：圆头 + 细尾巴（朝 +x 飞），径向渐变 + 一点高光
  BS.drop = bsMk(64, 24, (x) => {
    const g = x.createRadialGradient(47, 9, 1, 46, 12, 11); g.addColorStop(0, '#d01a2c'); g.addColorStop(0.55, '#8e000f'); g.addColorStop(1, '#3a0004');
    x.fillStyle = g; x.beginPath(); x.moveTo(2, 12); x.quadraticCurveTo(30, 8.5, 46, 3); x.arc(46, 12, 9, -Math.PI / 2, Math.PI / 2); x.quadraticCurveTo(30, 15.5, 2, 12); x.fill();
    x.fillStyle = 'rgba(255,230,230,0.9)'; x.beginPath(); x.ellipse(49, 8, 3, 1.5, -0.2, 0, TAU); x.fill();
  });
  BS.dot = bsMk(16, 16, (x) => {
    const g = x.createRadialGradient(6, 6, 0.5, 8, 8, 8); g.addColorStop(0, '#c81628'); g.addColorStop(0.6, '#86000e'); g.addColorStop(1, '#3a0004');
    x.fillStyle = g; x.beginPath(); x.arc(8, 8, 7.5, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,230,230,0.8)'; x.beginPath(); x.arc(5.5, 5.5, 1.6, 0, TAU); x.fill();
  });
  // 血雾：很淡的暗红一团，边缘散开
  BS.mist = bsMk(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(130,0,14,0.55)'); g.addColorStop(0.5, 'rgba(110,0,12,0.22)'); g.addColorStop(1, 'rgba(90,0,10,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
  BS.floor = []; for (let i = 0; i < 6; i++) BS.floor.push(bsSplat(128, 4 + (i % 3) * 2));
  BS.burst = []; for (let i = 0; i < 3; i++) BS.burst.push(bsSplat(160, 12, 0));   // 打击点炸开的血（朝 +x 甩）
  BS.screen = []; for (let i = 0; i < 4; i++) BS.screen.push(bsSplat(256, 10, Math.random() * TAU));
  return BS;
}
function bloodFx(x, y, dirX, lv) {
  const d = dirX || 1, m = VFX2.lite ? 0.6 : 1;
  // 大血滴：主要往被打飞的方向喷、偏上，少量往回溅；大小差别拉开
  const n = Math.round([5, 9, 15, 24][lv] * m);
  for (let i = 0; i < n; i++) {
    const back = i % 7 === 6, sp = rnd(3, 8 + lv * 3), big = Math.random() < 0.3;
    part({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: (back ? -0.5 : 1) * d * sp, vy: rnd(-5 - lv * 2.2, 1.5), grav: 0.45, drag: 0.985,
      type: 'blood', size: (big ? rnd(3.2, 4.6) : rnd(1.6, 3)) + lv * 0.45, life: 90 });
  }
  // 细沫：一大把很小、很快的血点，几帧就散，真实喷溅里最多的就是这个
  const fine = Math.round([8, 16, 28, 44][lv] * m);
  for (let i = 0; i < fine; i++) {
    const a = Math.atan2(rnd(-0.9, 0.35), d) + rnd(-0.45, 0.45), sp = rnd(6, 15 + lv * 3);
    part({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 0.35, drag: 0.93, type: 'bspray', size: rnd(0.7, 1.7), life: rnd(10, 22) | 0 });
  }
  // 中击以上：一股血柱，前粗后细、速度逐渐变化，看起来像一道拉开的弧
  if (lv >= 1) {
    const a = -rnd(0.25, 0.7), k = 5 + lv * 3;
    for (let i = 0; i < k; i++) { const sp = 5 + i * (0.9 + lv * 0.35); part({ x, y, vx: Math.cos(a) * sp * d, vy: Math.sin(a) * sp, grav: 0.45, drag: 0.985, type: 'blood', size: Math.max(1.4, 2.4 + lv * 0.7 - i * 0.12), life: 90 }); }
  }
  // 血雾：顺着喷的方向飘开的淡淡一团
  if (lv >= 1) for (let i = 0; i < 1 + lv; i++) part({ x: x + d * rnd(10, 30), y: y + rnd(-12, 6), vx: d * rnd(1.5, 3.5), vy: rnd(-1.2, 0.3), type: 'bmist', size: rnd(16, 26) * (1 + lv * 0.3), grow: rnd(1, 1.8), life: rnd(18, 28) | 0, drag: 0.92 });
  // 重击：打击点“炸开”的一下血（贴图，几帧内放大淡出）
  if (lv >= 2) part({ x, y, type: 'bcrown', rot: d > 0 ? rnd(-0.3, 0.2) : Math.PI + rnd(-0.2, 0.3), size: 40 + lv * 18, life: 9, drag: 1, tex: (Math.random() * 3) | 0 });
  if (lv >= 3) screenBlood(d);
}
// 血滴落地：大滴变成地上一摊（慢慢摊开），还会溅起两三颗小点；小滴直接没了（纯画面，在 updateParts 里调用）
function bloodLand(p) {
  if (p.size < 2) { p.life = 0; return; }
  p.type = 'bsplat'; p.y = GROUND + rnd(-2, 8); p.vx = p.vy = p.grav = 0; p.vr = 0;
  p.tex = (Math.random() * 6) | 0; p.flip = Math.random() < 0.5 ? -1 : 1;
  p.size *= rnd(4.8, 7); p.life = p.max = rnd(240, 360) | 0;
  for (let i = 0; i < 2; i++) part({ x: p.x, y: GROUND - 2, vx: rnd(-2.5, 2.5), vy: rnd(-3, -1.2), grav: 0.4, drag: 0.97, type: 'bspray', size: rnd(0.8, 1.4), life: rnd(10, 16) | 0 });
}
// 溅到屏幕上的血（屏幕坐标，慢慢往下流、淡掉）
function screenBlood(d) {
  if (VFX2.lite) return;
  bloodSprites();
  const L = VFX2.sb || (VFX2.sb = []);
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? d : (Math.random() < 0.5 ? d : -d), x = side > 0 ? rnd(W * 0.68, W - 70) : rnd(70, W * 0.32), y = rnd(H * 0.16, H * 0.6), r = rnd(80, 125);
    const drips = []; for (let j = 0; j < 3; j++) drips.push([rnd(-0.12, 0.12) * r, rnd(2.5, 4.5), rnd(0.6, 1.6)]);
    L.push({ x, y, r, t: 0, life: 130, tex: (Math.random() * 4) | 0, rot: rnd(TAU), drips });
  }
  while (L.length > 6) L.shift();
}
function drawScreenBlood(ctx) {
  const L = VFX2.sb; if (!L || !L.length) return;
  ctx.save();
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i]; b.t++; if (b.t > b.life) { L.splice(i, 1); continue; }
    const a = Math.min(1, (b.life - b.t) / 50) * 0.8, flow = Math.min(1, b.t / 110), pop = Math.min(1, 0.55 + b.t / 6);
    ctx.globalAlpha = a;
    // 往下流的几道：暗红线 + 一条细高光，末端挂一颗
    for (const q of b.drips) {
      const x0 = b.x + q[0], y0 = b.y + b.r * 0.02, y1 = y0 + flow * b.r * 1.4 * q[2];
      ctx.lineCap = 'round'; ctx.strokeStyle = '#4a0006'; ctx.lineWidth = q[1]; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.stroke();
      ctx.strokeStyle = '#7e000c'; ctx.lineWidth = q[1] * 0.55; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,210,210,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 - q[1] * 0.2, y0); ctx.lineTo(x0 - q[1] * 0.2, y1 - 2); ctx.stroke();
      ctx.drawImage(BS.dot, x0 - q[1] * 0.85, y1 - q[1] * 0.6, q[1] * 1.7, q[1] * 1.9);
    }
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); const s = b.r * pop;
    ctx.drawImage(BS.screen[b.tex], -s, -s, s * 2, s * 2); ctx.restore();
  }
  ctx.restore();
}
// 地上的血：画在人物脚下（比人物先画），压扁成透视；刚落下时几帧内摊开
function drawBloodFloor(ctx) {
  let any = false, fl = 1;
  for (const p of game.parts) {
    if (p.type !== 'bsplat') continue;
    if (!any) { any = true; bloodSprites(); ctx.save(); }
    const age = p.max - p.life, sc = Math.min(1, 0.3 + age / 14), w = p.size * 2 * sc, h = w * 0.3;
    ctx.globalAlpha = Math.min(1, p.life / 70) * 0.95;
    if (p.flip !== fl) { ctx.scale(-1, 1); fl = p.flip; } ctx.drawImage(BS.floor[p.tex], p.x * fl - w / 2, p.y - h / 2, w, h);
  }
  if (any) ctx.restore();
}
let VIB_T = 0;
function vibrateHit(ms) {
  if (!ms || !navigator.vibrate || !(typeof IS_TOUCH !== 'undefined' && IS_TOUCH) || SETTINGS.fx === 'low') return;
  // 主页背景里电脑自己打的演示不震；玩家还没点过页面时浏览器也不让震（硬调会在控制台刷一条条警告）
  if (game.demo || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
  const now = performance.now(); if (now - VIB_T < 60) return; VIB_T = now;   // 连打时别一直嗡嗡
  try { navigator.vibrate(ms); } catch (e) { /* 有的浏览器不让震 */ }
}
// ---------- 新粒子的画法 ----------
function drawPartV2(ctx, p, k) {
  switch (p.type) {
    case 'blood': {   // 血滴：水滴形贴图，飞得越快拉得越长
      const B = bloodSprites(), sp = Math.hypot(p.vx, p.vy), h = p.size * 2.1, L = h * (1.2 + Math.min(2.6, sp * 0.22));
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, k * 4); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.drawImage(B.drop, -L * 0.75, -h / 2, L, h); ctx.restore(); return true;
    }
    case 'bspray': {   // 细沫
      const B = bloodSprites(), z = p.size * 2;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, k * 2.5); ctx.drawImage(B.dot, p.x - z / 2, p.y - z / 2, z, z); return true;
    }
    case 'bmist': {
      const B = bloodSprites(), r = p.size + (p.max - p.life) * p.grow;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.8 * k; ctx.drawImage(B.mist, p.x - r, p.y - r, r * 2, r * 2); return true;
    }
    case 'bcrown': {   // 打击点炸开的一下血：贴图从小放大、很快淡掉
      const B = bloodSprites(), t = 1 - k, R = p.size * (0.45 + Math.min(1, t * 2.2) * 0.75);
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, k * 1.8); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.drawImage(B.burst[p.tex || 0], -R * 0.7, -R, R * 2, R * 2); ctx.restore(); return true;
    }
    case 'bsplat': return true;   // 地上血迹在 drawBloodFloor 里画
    case 'spk': {   // 高速火星：拉成线
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, k * 1.8);
      ctx.strokeStyle = p.col; ctx.lineWidth = p.size; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke();
      ctx.restore(); return true;
    }
    case 'gring': {   // 地面冲击波（压扁的椭圆）
      const r = p.size + (p.max - p.life) * p.grow;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * 0.9; ctx.strokeStyle = p.col; ctx.lineWidth = 6 * k + 1;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.16, 0, 0, TAU); ctx.stroke(); ctx.restore(); return true;
    }
  }
  return false;
}

// ---------- 镜头：推近 + 倾斜（在世界坐标变换里套一层） ----------
function vfxCamera(ctx) {
  if (VFX2.cam < 0.002) { VFX2.cam = 0; return; }
  const z = 1 + VFX2.cam, cx = clamp(VFX2.cx, W * 0.25, W * 0.75), cy = clamp(VFX2.cy, H * 0.35, H * 0.75);
  ctx.translate(cx, cy); ctx.scale(z, z); ctx.rotate(VFX2.tilt * VFX2.cam / 0.075); ctx.translate(-cx, -cy);
  VFX2.cam *= 0.86;
}

// ---------- 全屏后期：冲击波扭曲、色差、径向模糊（半分辨率缓冲，手机也扛得住） ----------
// 缓冲盖住整个视野（屏幕比 16:9 宽时比 1280 宽），坐标还是对战区坐标：视野左边是 -VX
const PB = { buf: null, a: null, b: null };
function pbuf(name) {
  const w = Math.round(VW / 2);
  if (!PB[name] || PB[name].width !== w) { const c = PB[name] || document.createElement('canvas'); c.width = w; c.height = H / 2; PB[name] = c; }
  return PB[name];
}
function postFx(ctx, canvas) {
  const need = VFX2.waves.length || VFX2.ca > 0 || VFX2.rb > 0;
  if (!need) return;
  if (!VFX2.lite && (VFX2.waves.length || VFX2.ca > 0 || VFX2.rb > 0)) {
    const buf = pbuf('buf'), bx = buf.getContext('2d');
    bx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, buf.width, buf.height);
    // 1) 径向模糊：往打击点方向放大叠几层
    if (VFX2.rb > 0) {
      const k = VFX2.rb / 14;
      ctx.save();
      for (let i = 1; i <= 2; i++) { const s = 1 + 0.04 * i * k, lx = VFX2.rx + VX; ctx.globalAlpha = 0.18 * k + 0.05; ctx.drawImage(buf, VFX2.rx - lx * s, VFX2.ry - VFX2.ry * s, VW * s, H * s); }
      ctx.restore();
    }
    // 2) 冲击波：环形区域里把画面放大一点，像空气被挤开
    for (const w of VFX2.waves) {
      const k = 1 - w.t / w.life, r = 30 + w.t * 34 * w.str, th = 26 + 18 * w.str;
      ctx.save(); ctx.beginPath(); ctx.arc(w.x, w.y, r + th, 0, TAU); ctx.arc(w.x, w.y, Math.max(1, r - th), 0, TAU, true); ctx.clip();
      const s = 1 + 0.085 * k * w.str, R = r + th;
      // 只取环外接方块那一块（省得每帧画整屏）：目标方块 [w.x-R, w.y-R, 2R]，对应源图里缩小 s 倍的方块
      const sx = clamp(w.x - R / s, -VX, W + VX), sy = clamp(w.y - R / s, 0, H), sx2 = clamp(w.x + R / s, -VX, W + VX), sy2 = clamp(w.y + R / s, 0, H);
      if (sx2 > sx && sy2 > sy) ctx.drawImage(buf, (sx + VX) / 2, sy / 2, (sx2 - sx) / 2, (sy2 - sy) / 2, w.x + (sx - w.x) * s, w.y + (sy - w.y) * s, (sx2 - sx) * s, (sy2 - sy) * s);
      ctx.restore();
    }
    // 3) 色差：红、青两层错开
    if (VFX2.ca > 0) {
      const k = VFX2.ca / 12, d = 10 * k * VFX2.caX;
      const tint = (name, col) => { const c = pbuf(name), x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.drawImage(buf, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
      ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.35 * k;
      ctx.drawImage(tint('a', '#ff0000'), d - VX, 0, VW, H);
      ctx.drawImage(tint('b', '#00ffff'), -d - VX, 0, VW, H);
      ctx.restore();
    }
  }
  if (VFX2.rb > 0) VFX2.rb--;
  if (VFX2.ca > 0) VFX2.ca--;
  for (const w of VFX2.waves) w.t++;
  VFX2.waves = VFX2.waves.filter(w => w.t < w.life);
}

// ---------- 网点贴图（漫画质感） ----------
function halftone() {
  if (GLOW.ht) return GLOW.ht;
  const c = document.createElement('canvas'); c.width = c.height = 12;
  const x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(3, 3, 2.1, 0, TAU); x.arc(9, 9, 2.1, 0, TAU); x.fill();
  return (GLOW.ht = c);
}

// 技能取消：残影 + 一圈光 + 「取消!」字样 + 一声"唰"（纯画面和声音；n：这段连击第几次取消，3 = 接奥义）
function cancelFx(F, n) {
  F.addGhost(); F.addGhost();
  const col = { red: '#ff8a4a', gold: '#ffd46b' }[F.id] || '#fff';
  part({ x: F.x, y: F.y - 120, type: 'ring', col, life: 14, size: 26, grow: 9, glow: true });
  part({ x: F.x, y: F.y - 120, type: 'ring', col: '#fff', life: 9, size: 16, grow: 13, glow: true });
  popText(F.x - F.face * 40, F.y - 300, n === 9 ? '取消→奥义!' : n >= 2 ? '再取消!' : '取消!', '#bff4ff', n >= 2 ? 28 : 24, 36);
  AU.play('cancel', Math.min(n, 3));
}

// =====================================================================
// 防守特效（有质感、多层次）：纯画面，只读 state / blockstun / flash，记忆和光尘、火花都放在 GUARD（WeakMap）里，
// 用 rnd 只做视觉抖动，不碰任何对战状态。
//   举防：一道光沿着弧线从中间划向上下两端，往前推出一圈透明气浪；身体朝前一侧亮起冷白边缘光。
//   举着：前后两层细光弧（慢慢呼吸）、高光游走、细光尘往上飘、地面一抹倒影。
//   挡下：光弧压弯，光脉冲从接触点沿弧线跑向两端；横向镜头光晕、扁平冲击波、带拖尾往回弹的火花；
//         重击时光弧上闪出几道裂纹，脚下擦出火星。
//   完美防御：光弧变金并向外一扩，细金环 + 一圈细光芒。
//   松开：光弧收拢，化成光尘往前散掉。
// =====================================================================
const GUARD = new WeakMap();
// 防守体力（只读 gst）：光弧本身就是体力条——越用越短、从冷白慢慢变成橙红，快用完时弧上一直留着裂纹、还会轻轻发抖；脚边另有一条细细的光，写清楚还剩多少
const grdLow = F => clamp(1 - F.gst / GRD.max, 0, 1);
const GRD_RAMP = [[190, 228, 255], [255, 224, 170], [255, 150, 90]];
function grdCol(u) { const v = clamp((u - 0.3) / 0.6, 0, 1) * 2, i = v < 1 ? 0 : 1, k = v - i, a = GRD_RAMP[i], b = GRD_RAMP[i + 1]; return a.map((x, j) => Math.round(lerp(x, b[j], k))).join(','); }
function drawGrdBar(ctx, F, m) {
  const want = F.hp > 0 && F.gst < GRD.max - 1 && F.state !== 'stun' && F.state !== 'held' && !(game.phase === 'ko'); m.bar = clamp((m.bar || 0) + (want ? 0.14 : -0.07) * m.dt, 0, 1); if (m.bar <= 0) return;
  const w = 46, y = GROUND + 17, k = clamp(F.gst / GRD.max, 0, 1), low = F.gst < GRD.low, a = m.bar * (low ? 0.75 + 0.25 * Math.sin(FRAME * 0.45) : 0.8), rgb = grdCol(1 - k);
  ctx.save(); ctx.lineCap = 'round'; const seg = (hw, lw, st, al) => { ctx.globalAlpha = al; ctx.strokeStyle = st; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i <= 10; i++) { const x = lerp(-hw, hw, i / 10); ctx[i ? 'lineTo' : 'moveTo'](F.x + x, y + 5 * (1 - (x / w) * (x / w))); } ctx.stroke(); };
  seg(w, 5, 'rgba(8,8,16,1)', a * 0.55); if (k > 0.02) { ctx.globalCompositeOperation = 'lighter'; seg(w * k, 6, `rgb(${rgb})`, a * 0.22); ctx.globalCompositeOperation = 'source-over'; seg(w * k, 2.4, `rgb(${rgb})`, a); } ctx.restore();
}
// 破防：光弧整道碎开——断成一截截弧片往后飞，边飞边转边暗，中间留一条横着裂开的光
function guardShatter(F) {
  const d = F.face, x = F.x + d * 52, y = F.y - 112, H = 118, n = lite() ? 7 : 13, L = [];
  for (let i = 0; i < n; i++) { const t = -0.94 + 1.88 * (i + 0.5) / n, bx = 18 * (1 - t * t); L.push({ x: x + d * bx, y: y + t * H, a: Math.atan2(H, -d * 36 * t), l: 188 / n * fxRnd(0.35, 0.62), vx: -d * fxRnd(1.5, 7.5) + d * (i % 3 === 0 ? 7 : 0), vy: t * 4 + fxRnd(-4.5, 1), r: fxRnd(-0.22, 0.22), w: fxRnd(1.6, 3.4), f: fxRnd(24, 40) }); }
  fxShade(F.x, F.y - 110, 330, 0.4, 16); fxGlowPop(x, y, 120, '255,196,150', 0.8, 9); fxRingPop(x, y, d > 0 ? 0 : Math.PI, 14, 150, 15, '255,214,180', 4, 1, 0.3, 0.8);
  fxAdd({ z: 1, life: 40, draw(c, t) { c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const p of L) { if (t >= p.f) continue; const g = (1 - Math.pow(0.9, t)) / 0.1, k = 1 - t / p.f, px = p.x + p.vx * g, py = p.y + p.vy * g + 0.13 * t * t, a = p.a + p.r * g, q = Math.abs(Math.cos(t * 0.35 + p.x)), u = Math.cos(a) * p.l * (0.45 + 0.55 * q), v = Math.sin(a) * p.l * (0.45 + 0.55 * q); for (const [w, al, s] of [[p.w * 3.4, 0.2, '255,140,80'], [p.w, 0.95 * k + 0.05, t < 5 ? '255,250,240' : '255,206,168']]) { c.globalAlpha = al * k; c.strokeStyle = `rgb(${s})`; c.lineWidth = w; c.beginPath(); c.moveTo(px - u, py - v); c.quadraticCurveTo(px + v * 0.14, py - u * 0.14, px + u, py + v); c.stroke(); } } } });
  fxAdd({ z: 1, life: 9, draw(c, t) { const k = 1 - t / 9; c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.fillStyle = '#fff3e6'; c.translate(x, y); c.rotate(-0.3 * d); c.beginPath(); c.ellipse(0, 0, 150 * uOut(t / 3), 2.6 * k, 0, 0, TAU); c.fill(); } });
  fxSparks(x, y, 18, d > 0 ? Math.PI : 0, 1.1, { sp: 0.9 }); fxPuff(F.x, GROUND - 3, 6, { dir: d > 0 ? Math.PI : 0, spread: 0.5, sp: 1.6, sz: 0.9, a: 0.4 });
}
const easeOutCubic = t => 1 - (1 - t) * (1 - t) * (1 - t);
function guardMem(F) {
  let m = GUARD.get(F);
  if (!m) { m = { a: 0, f: FRAME, last: 0, hitT: 0, hitK: 0, perfT: 0, flashLast: 0, upT: 0, on: false, sparks: [], motes: [], cracks: [] }; GUARD.set(F, m); }
  return m;
}
// 光弧的几何：贴着前臂，t∈[-1,1] 从上到下
function guardGeo(F, m) {
  const sc = F.bulkT > 0 ? 1.2 : 1, f = F.face;
  const open = m.on ? easeOutCubic(m.a) : 0.6 + 0.4 * m.a;
  const hk = m.hitT / 16 * m.hitK, pk = m.perfT / 22;
  const hand = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]);
  const cx = F.x + f * (46 + pk * 14 * (1 - pk)) * sc, cy = Math.min(F.y - 110 * sc, hand[1]), H = 125 * sc * open * (1 - 0.42 * grdLow(F));
  const bow = (16 - hk * 26 + pk * 10) * sc;
  return { sc, f, open, hk, pk, cx, cy, H, bow, pt: (t, off = 0, b = bow) => [cx + f * (b * (1 - t * t) + off), cy + t * H] };
}
function guardStep(F, m, dt) {
  const on = F.state === 'guard' && F.hp > 0;
  if (on && F.blockstun > m.last + 1) {   // blockstun 往上跳 = 刚挡下一下
    m.hitT = 16; m.hitK = Math.min(1, (F.blockstun - 8) / 18 + 0.35);
    m.hitSpawn = true;
  }
  if (on && F.flash > m.flashLast && F.blockstun <= 3) { m.perfT = 22; m.perfSpawn = true; }   // 完美防御
  m.last = F.blockstun; m.flashLast = F.flash;
  if (on && !m.on && m.a < 0.3) m.upT = 12;          // 刚举起来：划光 + 气浪
  if (!on && m.on && F.state === 'stun' && F.gImm > GRD.imm) { m.a = 0; m.bar = 0; m.cracks = []; m.motes = []; }   // 破防：弧已经碎了（guardShatter），不再慢慢淡掉
  if (!on && m.on && m.a > 0.4) m.dropSpawn = true;  // 刚松开：化成光尘
  m.on = on;
  // 举防约 7 帧展开，松开约 12 帧淡出；中途反悔从当前进度接着走
  m.a = on ? Math.min(1, m.a + dt / 7) : Math.max(0, m.a - dt / 12);
  for (let i = 0; i < dt; i++) { if (m.hitT > 0) m.hitT--; if (m.perfT > 0) m.perfT--; if (m.upT > 0) m.upT--; }
  // 光尘、火花按帧走
  for (let i = 0; i < dt; i++) {
    for (const q of m.motes) { q.x += q.vx; q.y += q.vy; q.vx *= 0.97; q.vy = q.vy * 0.97 - 0.02; q.life--; }
    for (const q of m.sparks) { q.px = q.x; q.py = q.y; q.x += q.vx; q.y += q.vy; q.vx *= 0.9; q.vy = q.vy * 0.9 + 0.55; q.life--; }
    for (const c of m.cracks) c.life--;
  }
  m.motes = m.motes.filter(q => q.life > 0); m.sparks = m.sparks.filter(q => q.life > 0); m.cracks = m.cracks.filter(c => c.life > 0);
}
// 画在人物身后：边缘光、地面倒影
function drawGuardBack(ctx, F) {
  const m = guardMem(F);
  const dt = Math.max(0, Math.min(3, FRAME - m.f)); m.f = FRAME;   // 按对战帧推进，和刷新率无关；回滚倒退时不动
  m.dt = dt; guardStep(F, m, dt); drawGrdBar(ctx, F, m);
  if (m.a <= 0) return;
  const G = guardGeo(F, m), a = m.on ? easeOutCubic(m.a) : m.a * m.a, f = G.f;
  const col = G.pk > 0 ? '#fff4d6' : '#d8eeff', breathe = 0.5 + 0.5 * Math.sin(FRAME * 0.09);
  ctx.save();
  ctx.globalAlpha = a * (0.5 + 0.12 * breathe + G.hk * 0.4); ctx.translate(f * 3, -1); drawFighter(ctx, F, col);
  ctx.globalAlpha = a * (0.2 + 0.08 * breathe + G.hk * 0.3); ctx.translate(f * 3, 0); drawFighter(ctx, F, col);
  ctx.restore();
  // 地面一抹冷光倒影
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * (0.3 + G.hk * 0.4); ctx.translate(G.cx + f * G.bow * 0.6, F.y - 2); ctx.scale(1, 0.16);
  drawGlow(ctx, flashSprite(G.pk > 0 ? '255,225,160' : '140,200,255'), 0, 0, 70 * G.sc);
  ctx.restore();
}
// 画在人物前面
function drawGuard(ctx, F) {
  const m = guardMem(F);
  const busy = m.motes.length || m.sparks.length;
  if (m.a <= 0 && !busy) return;
  const G = guardGeo(F, m), { sc, f, hk, pk, cx, cy, H, bow, pt } = G;
  const a = m.on ? easeOutCubic(m.a) : m.a * m.a, gold = pk > 0, lite = VFX2.lite;
  const c3 = gold ? '255,228,160' : grdCol(grdLow(F)), worn = m.on && F.gst < GRD.low;
  if (worn && !m.cracks.length) for (let i = 0; i < 2; i++) { const segs = []; let t = i ? 0.42 : -0.5, o = 0; for (let k = 0; k < 4; k++) { segs.push([t, o]); t += rnd(-0.1, 0.1); o += f * rnd(3, 9); } m.cracks.push({ segs, life: 14 }); }   // 快用完：裂纹一直在
  // ---- 生成（只在画面层）----
  if (m.on && m.a >= 1 && !lite && Math.random() < 0.35) { const t = rnd(-0.9, 0.9), q = pt(t); m.motes.push({ x: q[0] + rnd(-6, 6), y: q[1], vx: f * rnd(0.1, 0.5), vy: rnd(-0.9, -0.3), life: rnd(30, 55) | 0, max: 55, r: rnd(1.2, 2.6) }); }
  if (m.dropSpawn) { m.dropSpawn = false; for (let i = 0; i < (lite ? 8 : 22); i++) { const t = rnd(-1, 1), q = pt(t); m.motes.push({ x: q[0], y: q[1], vx: f * rnd(0.8, 2.6), vy: rnd(-1.2, 0.2), life: rnd(18, 34) | 0, max: 34, r: rnd(1.4, 3) }); } }
  if (m.hitSpawn) {
    m.hitSpawn = false;
    const hx = cx + f * bow * 0.9, n = (lite ? 4 : 8) + Math.round(m.hitK * 8);
    for (let i = 0; i < n; i++) { const an = rnd(-1.1, 0.7), sp = rnd(5, 13) * (0.6 + m.hitK * 0.6); m.sparks.push({ x: hx, y: cy + rnd(-20, 20), px: hx, py: cy, vx: f * Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rnd(10, 20) | 0, max: 20, w: rnd(1, 2.2) }); }
    if (m.hitK > 0.55) {   // 重击：光弧上闪几道裂纹，脚下擦出火星
      for (let i = 0; i < 3; i++) { const t0 = rnd(-0.5, 0.5), segs = []; let t = t0, o = 0; for (let k = 0; k < 4; k++) { segs.push([t, o]); t += rnd(-0.12, 0.12); o += f * rnd(4, 12); } m.cracks.push({ segs, life: 14 }); }
      for (let i = 0; i < 6; i++) m.sparks.push({ x: F.x - f * 10, y: F.y - 2, px: F.x, py: F.y, vx: -f * rnd(2, 6), vy: rnd(-4, -1), life: rnd(10, 16) | 0, max: 16, w: 1.2 });
    }
    for (let i = 0; i < (lite ? 3 : 8); i++) { const q = pt(rnd(-0.5, 0.5)); m.motes.push({ x: q[0], y: q[1], vx: f * rnd(1, 3), vy: rnd(-1.5, 0.5), life: rnd(16, 28) | 0, max: 28, r: rnd(1.4, 2.6) }); }
  }
  if (m.perfSpawn) { m.perfSpawn = false; for (let i = 0; i < (lite ? 6 : 16); i++) { const an = rnd(TAU), sp = rnd(1.5, 4); m.motes.push({ x: cx, y: cy, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rnd(20, 36) | 0, max: 36, r: rnd(1.5, 3), gold: true }); } }

  if (m.a > 0) {
    // 1. 身上一层很淡的冷色（受挡瞬间稍亮）
    ctx.globalAlpha = a * (0.07 + hk * 0.18) * (1 - pk); drawFighter(ctx, F, '#a9d4ff'); ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (m.a > 0) {
    const g = ctx.createLinearGradient(0, cy - H, 0, cy + H);
    g.addColorStop(0, `rgba(${c3},0)`); g.addColorStop(0.5, `rgba(${c3},1)`); g.addColorStop(1, `rgba(${c3},0)`);
    const path = (off, b, t0 = -1, t1 = 1) => { ctx.beginPath(); for (let k = 0; k <= 24; k++) { const q = pt(t0 + (t1 - t0) * k / 24, off, b); ctx[k ? 'lineTo' : 'moveTo'](q[0], q[1]); } };
    const breathe = 0.5 + 0.5 * Math.sin(FRAME * 0.09);
    // 举起时：光弧从中间划向两端（用 upT 控制可见长度）
    const reach = m.upT > 0 ? easeOutCubic(1 - m.upT / 12) : 1;
    ctx.strokeStyle = g;
    // 后层：更靠前、更淡、慢慢呼吸
    ctx.globalAlpha = a * (0.16 + 0.1 * breathe + hk * 0.2); ctx.lineWidth = 1.2 * sc; path(14 * sc + breathe * 4, bow * 1.15, -reach, reach); ctx.stroke();
    // 主层：柔光 + 中光 + 细亮芯
    ctx.globalAlpha = a * (0.10 + hk * 0.25); ctx.lineWidth = (16 + hk * 14) * sc; path(0, bow, -reach, reach); ctx.stroke();
    ctx.globalAlpha = a * (0.30 + hk * 0.4); ctx.lineWidth = 6 * sc; path(0, bow, -reach, reach); ctx.stroke();
    ctx.globalAlpha = a * (0.75 + hk * 0.25); ctx.lineWidth = 1.6 * sc; path(0, bow, -reach, reach); ctx.stroke();
    // 举起时两端的亮头
    if (m.upT > 0) for (const s of [-1, 1]) { const q = pt(s * reach); ctx.globalAlpha = m.upT / 12; drawGlow(ctx, flashSprite('230,245,255'), q[0], q[1], 22 * sc); }
    // 举起时往前推的一圈透明气浪
    if (m.upT > 0 && !lite) {
      const k = 1 - m.upT / 12;
      ctx.globalAlpha = (1 - k) * 0.45; ctx.strokeStyle = '#dff1ff'; ctx.lineWidth = 2 * (1 - k) + 0.5;
      ctx.beginPath(); ctx.ellipse(cx + f * k * 40 * sc, cy, (6 + k * 20) * sc, H * (0.7 + k * 0.4), 0, f > 0 ? -1.2 : Math.PI - 1.2, f > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke();
      ctx.strokeStyle = g;
    }
    // 高光沿光弧缓慢游走（两颗，一上一下）
    for (const s of [1, -1]) { const ph = Math.sin(FRAME * 0.045 + (s > 0 ? 0 : 2.2)), q = pt(ph * 0.85 * reach); ctx.globalAlpha = a * 0.45 * (1 - Math.abs(ph) * 0.6); drawGlow(ctx, flashSprite(c3), q[0], q[1], (s > 0 ? 16 : 11) * sc); }
    // 2. 挡下：沿弧线跑向两端的光脉冲、横向光晕、扁平冲击波
    if (m.hitT > 0) {
      const k = 1 - m.hitT / 16, hx = cx + f * bow * 0.9;
      for (const s of [-1, 1]) {
        const t = s * easeOutCubic(k) * 0.95, q = pt(t);
        ctx.globalAlpha = hk * 1.2; drawGlow(ctx, flashSprite('235,248,255'), q[0], q[1], (14 + m.hitK * 10) * sc);
        ctx.globalAlpha = hk; ctx.lineWidth = 3 * sc; ctx.strokeStyle = '#f2fbff'; path(0, bow, Math.min(0, t) * (s < 0 ? 1 : 0) + (s < 0 ? 0 : t * 0.6), s < 0 ? t * 0.6 : t); ctx.stroke();
      }
      ctx.globalAlpha = hk * 0.9; drawGlow(ctx, flashSprite(gold ? '255,235,180' : '200,232,255'), hx, cy, (40 + 50 * m.hitK) * sc * (1 - k * 0.5));
      if (!lite) {   // 横向镜头光晕：一道细长亮线
        ctx.save(); ctx.translate(hx, cy); ctx.scale(1, 0.06); ctx.globalAlpha = hk * 0.9;
        drawGlow(ctx, flashSprite('220,240,255'), 0, 0, (120 + 120 * m.hitK) * sc); ctx.restore();
      }
      ctx.globalAlpha = (1 - k) * 0.8 * m.hitK + 0.1; ctx.strokeStyle = '#eef8ff'; ctx.lineWidth = 2.2 * (1 - k) + 0.6;
      ctx.beginPath(); ctx.ellipse(hx, cy, (8 + k * 26) * sc, (24 + k * 90) * sc, 0, 0, TAU); ctx.stroke();
      if (m.hitK > 0.55) { ctx.globalAlpha = (1 - k) * 0.5; ctx.beginPath(); ctx.ellipse(hx + f * k * 20, cy, (4 + k * 40) * sc, (14 + k * 130) * sc, 0, 0, TAU); ctx.stroke(); }
    }
    // 重击裂纹
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3;
    for (const c of m.cracks) {
      ctx.globalAlpha = c.life / 14 * a; ctx.beginPath();
      c.segs.forEach(([t, o], k) => { const q = pt(t, o); ctx[k ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ctx.stroke();
    }
    // 3. 完美防御：细金环 + 一圈细光芒
    if (pk > 0) {
      const k = 1 - pk;
      ctx.globalAlpha = pk * 0.9; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5 * pk + 0.5;
      ctx.beginPath(); ctx.arc(cx, cy, (30 + easeOutCubic(k) * 150) * sc, 0, TAU); ctx.stroke();
      if (!lite) {
        ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff3cf';
        for (let i = 0; i < 14; i++) {
          const an = i / 14 * TAU + 0.2, r0 = (20 + easeOutCubic(k) * 60) * sc, r1 = r0 + (30 + (i % 3) * 18) * sc * pk;
          ctx.globalAlpha = pk * 0.7; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.stroke();
        }
      }
    }
  }
  // 4. 火花（带拖尾）和光尘
  for (const q of m.sparks) {
    const k = q.life / q.max;
    ctx.globalAlpha = k; ctx.strokeStyle = gold ? '#fff1c0' : '#ffffff'; ctx.lineWidth = q.w * (0.5 + k);
    ctx.beginPath(); ctx.moveTo(q.px - (q.x - q.px) * 1.5, q.py - (q.y - q.py) * 1.5); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  for (const q of m.motes) {
    const k = q.life / q.max;
    ctx.globalAlpha = Math.min(1, k * 1.5) * 0.85; drawGlow(ctx, flashSprite(q.gold || gold ? '255,230,170' : '200,232,255'), q.x, q.y, q.r * 3.2);
  }
  ctx.restore();
}
