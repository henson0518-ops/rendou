// ================= 实时招式特效：火焰、电弧（纯画面，不碰对战状态） =================
// 不用预先画好的贴图：每一帧按人物骨骼、手的速度、飞行道具的位置现场生成火苗和电弧，所以会跟着拳脚走、跟着受击方向喷。
// 这些粒子放在 LIVE 里（不是 game.parts），只在渲染时按 FRAME 推进；随机数用 rnd，两边画得不一样也没关系。
// tick 里触发的（爆燃、火雷、麻痹）走 FXQ，联机回滚重算时不会重复放。
const LIVE = { ps: [], bolts: [], scorch: [], f: -1 };
const LIVE_MAX = 520, BOLT_MAX = 40;
const FIRE_DEEP = glowOnce('fireDeep', [[0, 'rgba(255,96,30,0.85)'], [0.5, 'rgba(170,30,8,0.45)'], [1, 'rgba(70,0,0,0)']]);
const VOLT_GLOW = glowOnce('voltGlow', [[0, 'rgba(230,250,255,0.95)'], [0.35, 'rgba(120,200,255,0.45)'], [1, 'rgba(40,90,255,0)']]);
// 火舌贴图：底部圆、顶上尖、两边有起伏的水滴形，三种温度 × 三种形状，第一次用时画好
const TONGUE = { hot: [], warm: [], deep: [] };
const TONGUE_COL = {
  hot: [[0, 'rgba(255,120,30,0)'], [0.35, 'rgba(255,160,60,0.8)'], [0.7, 'rgba(255,215,130,0.95)'], [1, 'rgba(255,245,215,1)']],
  warm: [[0, 'rgba(230,60,20,0)'], [0.35, 'rgba(255,110,30,0.8)'], [0.75, 'rgba(255,180,70,0.95)'], [1, 'rgba(255,215,130,1)']],
  deep: [[0, 'rgba(120,15,5,0)'], [0.4, 'rgba(190,40,12,0.55)'], [0.8, 'rgba(240,80,25,0.7)'], [1, 'rgba(255,120,40,0.75)']]
};
function tongue(kind, v) {
  const T = TONGUE[kind]; if (T[v]) return T[v];
  const c = document.createElement('canvas'); c.width = 48; c.height = 96;
  const x = c.getContext('2d'), sway = [0, -7, 6][v], wav = [2.5, 4, 3][v];
  if ('filter' in x) x.filter = 'blur(1.6px)';
  const g = x.createLinearGradient(0, 4, 0, 92); for (const [o, col] of TONGUE_COL[kind]) g.addColorStop(o, col);
  x.fillStyle = g; x.beginPath(); x.moveTo(24 + sway, 5);
  for (let i = 1; i <= 10; i++) { const t = i / 10, y = 5 + t * 65, w = Math.sin(t * Math.PI * 0.62) * 17 + Math.sin(t * 9 + v) * wav * (1 - t); x.lineTo(24 + sway * (1 - t) + w, y); }
  x.arc(24, 70, 17, 0, Math.PI);
  for (let i = 10; i >= 1; i--) { const t = i / 10, y = 5 + t * 65, w = Math.sin(t * Math.PI * 0.62) * 17 + Math.sin(t * 7 + v * 2) * wav * (1 - t); x.lineTo(24 + sway * (1 - t) - w, y); }
  x.closePath(); x.fill();
  return (T[v] = c);
}
function lp(o) { if (LIVE.ps.length < LIVE_MAX) LIVE.ps.push(o); }
// 一团火苗：heat 越高越白热；r 半径；会往上飘、慢慢变暗变红再散成烟
function flame(x, y, vx, vy, r, life, heat = 1, fk = 0) { lp({ k: 'fl', x, y, vx, vy, r, life, t: 0, heat, w: rnd(TAU), fk }); }   // fk：跳跃火舌，亮度会跳动
function ember(x, y, vx, vy, cool = 0) { lp({ k: 'em', x, y, vx, vy, r: rnd(1.2, 2.4), life: rnd(14, 26) | 0, t: 0, cool, hx: x, hy: y }); }   // cool：跳跃火星，从黄白慢慢冷成暗红，拖一条尾巴
// 飘浮的余烬：慢慢往上飘、左右摆、一闪一闪
function floatEmber(x, y) { lp({ k: 'ek', x, y, vx: rnd(-0.8, 0.8), vy: -rnd(0.6, 1.8), r: rnd(1.2, 2.6), life: rnd(40, 75) | 0, t: 0, w: rnd(TAU) }); }
// 电火花：蓝白色、带重力的细线
function vspark(x, y, a, sp) { lp({ k: 'sp', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(0.9, 1.8), life: rnd(8, 16) | 0, t: 0 }); }
// 地面打光（火光 / 电光照亮脚下）
function groundLight(x, rgb, w, life) { lp({ k: 'gl', x, y: GROUND, rgb, r: w, life, t: 0, vx: 0, vy: 0 }); }
// 地面焦痕：一圈黑印 + 先发亮后冷却的裂纹
function scorch(x, w, rgb) {
  if (LIVE.scorch.length > 6) LIVE.scorch.shift();
  const cr = []; for (let i = 0; i < 7; i++) { let a = rnd(TAU), px = 0, py = 0; const pts = [[0, 0]]; for (let j = 0; j < 4; j++) { a += rnd(-0.6, 0.6); const l = rnd(6, 14) * w / 60; px += Math.cos(a) * l * 1.8; py += Math.sin(a) * l * 0.35; pts.push([px, py]); } cr.push(pts); }
  LIVE.scorch.push({ x, w, rgb, t: 0, life: 300, cr });
}
function smoke(x, y, vx, vy, r, curl = 0) { lp({ k: 'sm', x, y, vx, vy, r, life: rnd(30, 46) | 0, t: 0, curl, w: rnd(TAU) }); }   // curl：烟一边上升一边打卷
// 一道电弧：get() 每帧给出起点终点（可以跟着人走），路径每 2 帧重新抖一次
function bolt(get, life, w, col = '150,215,255', disp = 0.22, br = 1) {
  if (LIVE.bolts.length >= BOLT_MAX) LIVE.bolts.shift();
  LIVE.bolts.push({ get, life, t: 0, w, col, disp, br, pts: null });
}
const lite = () => VFX2.lite;

// ---------- 骨骼上的点（世界坐标） ----------
const BODY_PTS = ['neck', 'sh', 'elF', 'elB', 'hdF', 'hdB', 'knF', 'knB', 'hip'];
function bodyPt(F, name) { const s = F.sk; if (!s) return [F.x, F.y - 120]; const p = name === 'hip' ? [0, 0] : s[name]; return p ? toWorld(F, p[0], p[1]) : [F.x, F.y - 120]; }
function randBodyPt(F) { const p = bodyPt(F, BODY_PTS[(Math.random() * BODY_PTS.length) | 0]); return [p[0] + rnd(-10, 10), p[1] + rnd(-10, 10)]; }

// ---------- 每帧：按状态现场生成 ----------
function liveEmit(F) {
  if (!F || F.hidden || !F.sk) return;
  const k = lite() ? 0.5 : 1;
  // 身上着火（灼烧层数越多火越大）：火苗从身体各处冒出来往上舔
  if (F.burn > 0 && F.hp > 0) {
    for (let j = 0; j < F.burn * 0.9 * k; j++) { const p = randBodyPt(F); flame(p[0], p[1], rnd(-0.6, 0.6) + F.vx * 0.3, -rnd(1.5, 3.5), rnd(7, 12) + F.burn * 2, rnd(14, 22) | 0, 0.85); }
    if (Math.random() < 0.08 * F.burn * k) { const p = randBodyPt(F); floatEmber(p[0], p[1]); }
    if (Math.random() < 0.12 * F.burn * k) { const p = bodyPt(F, 'neck'); smoke(p[0] + rnd(-20, 20), p[1] - 10, rnd(-0.4, 0.4), -rnd(1, 2), rnd(14, 22)); }
  }
  // 感电：身上关节之间窜电流；麻痹时更密
  const sh = F.paraT > 0 ? 3 : F.shock;
  if (sh > 0 && F.hp > 0 && Math.random() < (0.12 + 0.16 * sh) * k) {
    const a = BODY_PTS[(Math.random() * BODY_PTS.length) | 0], b = BODY_PTS[(Math.random() * BODY_PTS.length) | 0];
    if (a !== b) bolt(() => { const p = bodyPt(F, a), q = bodyPt(F, b); return [p[0], p[1], q[0], q[1]]; }, rnd(3, 7) | 0, F.paraT > 0 ? 2 : 1.3, '160,220,255', 0.3, 0);
  }
}
// ---------- 电弧路径：中点位移 + 分叉 ----------
function boltPath(x1, y1, x2, y2, disp, depth, out) {
  if (depth <= 0) { out.push([x2, y2]); return; }
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, L = Math.hypot(x2 - x1, y2 - y1), o = rnd(-1, 1) * L * disp;
  const nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1);
  boltPath(x1, y1, mx + nx * o, my + ny * o, disp, depth - 1, out); boltPath(mx + nx * o, my + ny * o, x2, y2, disp, depth - 1, out);
}
function makeBolt(B, c) {
  const [x1, y1, x2, y2] = c, L = Math.hypot(x2 - x1, y2 - y1), dep = L > 300 ? 6 : L > 90 ? 5 : 4;
  const main = [[x1, y1]]; boltPath(x1, y1, x2, y2, B.disp, dep, main);
  const paths = [main];
  for (let i = 0; i < B.br; i++) {   // 分叉：从主干中段长出去的细枝
    const s = main[(main.length * rnd(0.2, 0.8)) | 0], a = Math.atan2(y2 - y1, x2 - x1) + rnd(-0.9, 0.9), bl = L * rnd(0.2, 0.45);
    const p = [[s[0], s[1]]]; boltPath(s[0], s[1], s[0] + Math.cos(a) * bl, s[1] + Math.sin(a) * bl, B.disp * 1.2, dep - 2, p); paths.push(p);
  }
  return paths;
}
function strokePath(ctx, P) { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); }

// ---------- 推进 + 画 ----------
function liveStep() {
  const ps = LIVE.ps;
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i]; p.t++;
    if (p.t >= p.life) {
      if (p.k === 'fl' && p.r > 11 && Math.random() < 0.12) smoke(p.x, p.y - p.r, p.vx * 0.5, -rnd(0.8, 1.6), p.r * 1.2);   // 烧完的火苗散成烟
      ps[i] = ps[ps.length - 1]; ps.pop(); continue;
    }
    if (p.k === 'ek') { p.x += p.vx + Math.sin(p.w + p.t * 0.15) * 0.7; p.y += p.vy; p.vy *= 0.995; continue; }
    if (p.k === 'sp') { p.vy += 0.35; p.vx *= 0.95; p.x += p.vx; p.y += p.vy; if (p.y > GROUND) { p.y = GROUND; p.vy *= -0.35; } continue; }
    if (p.k === 'gl') continue;
    if (p.k === 'fl') {
      if (p.t === (p.life * 0.6 | 0) && Math.random() < 0.05) floatEmber(p.x, p.y); p.vy -= 0.22; p.vx *= 0.92; p.vy *= 0.93; p.x += p.vx + Math.sin(p.w + p.t * 0.5) * 0.6; p.y += p.vy; }
    else if (p.k === 'em') { if (p.cool) { p.hx += (p.x - p.hx) * 0.35; p.hy += (p.y - p.hy) * 0.35; } p.vy += 0.25; p.vx *= 0.96; p.x += p.vx; p.y += p.vy; }
    else { p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx + (p.curl ? Math.sin(p.w + p.t * 0.17) * 0.7 : 0); p.y += p.vy - (p.curl ? 0.25 : 0); p.r += p.curl ? 0.45 : 0.6; }
  }
  for (let i = LIVE.bolts.length - 1; i >= 0; i--) { const B = LIVE.bolts[i]; B.t++; if (B.t >= B.life) LIVE.bolts.splice(i, 1); else if (B.t % 2 === 0) { B.prev = B.pts; B.pts = null; } }
  for (let i = LIVE.scorch.length - 1; i >= 0; i--) if (++LIVE.scorch[i].t >= LIVE.scorch[i].life) LIVE.scorch.splice(i, 1);
}
function drawLive(ctx) {
  const g = game;
  if (LIVE.f !== FRAME) {   // 每个对战帧只推进 / 生成一次（暂停、停顿时画面也跟着停）
    const d = FRAME - LIVE.f; LIVE.f = FRAME;
    if (d > 0 && d < 10) { for (let i = 0; i < d; i++) liveStep(); if (g.mode !== 'demo' || !lite()) { liveEmit(g.p1); liveEmit(g.p2); } }
    else { LIVE.ps.length = 0; LIVE.bolts.length = 0; LIVE.scorch.length = 0; }   // 开新局 / 回滚跳太远：清空
  }
  ctx.save();
  // 烟：普通叠加，暗色
  for (const p of LIVE.ps) if (p.k === 'sm') { const a = p.t / p.life; ctx.globalAlpha = 0.28 * (1 - a) * Math.min(1, p.t / 4); drawGlow(ctx, smokeSprite('40,30,32'), p.x, p.y, p.r); }
  ctx.globalCompositeOperation = 'lighter';
  for (const p of LIVE.ps) if (p.k === 'gl') { const a = p.t / p.life; ctx.globalAlpha = 0.45 * (1 - a) * (1 - a); ctx.drawImage(flashSprite(p.rgb), p.x - p.r, p.y - p.r * 0.16, p.r * 2, p.r * 0.32); }
  for (const F of [g.p1, g.p2]) if (F && F.burn > 0 && !F.hidden && F.y > GROUND - 120) { ctx.globalAlpha = (0.12 + 0.05 * Math.sin(FRAME * 0.5)) * F.burn; ctx.drawImage(flashSprite('255,110,40'), F.x - 110, GROUND - 16, 220, 34); }   // 身上着火照亮脚下
  for (const p of LIVE.ps) {
    const a = p.t / p.life;
    if (p.k === 'ek') { ctx.globalAlpha = (1 - a) * (0.55 + 0.45 * Math.sin(p.t * 0.6 + p.w)); drawGlow(ctx, flashSprite('255,150,60'), p.x, p.y, p.r * 4); ctx.fillStyle = '#fff0c8'; ctx.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r); continue; }
    if (p.k === 'sp') { ctx.globalAlpha = 1 - a; ctx.strokeStyle = a < 0.5 ? '#f4fbff' : '#8fd0ff'; ctx.lineWidth = p.r; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.4, p.y - p.vy * 1.4); ctx.stroke(); continue; }
    if (p.k === 'fl') {
      // 白热 → 橙黄 → 暗红：越老越暗越大，往上拉长成火舌
      // 火舌形状（外焰）+ 年轻火苗底部一颗白热内焰 + 每隔几颗垫一圈柔光
      const v3 = p.v === undefined ? (p.v = (Math.random() * 3) | 0) : p.v;
      const sp = tongue(a < 0.22 * p.heat ? 'hot' : a < 0.55 ? 'warm' : 'deep', v3), r = p.r * (0.55 + Math.sin(Math.min(1, a * 1.6) * Math.PI * 0.5) * 0.65) * (1 - a * 0.35);
      ctx.globalAlpha = Math.pow(1 - a, 1.3) * (0.55 + 0.45 * p.heat) * (p.fk ? 0.8 + 0.2 * Math.sin(p.w * 3 + p.t * 1.4) : 1);
      // 顺着飞行方向拉长成火舌（静止时朝上）
      const v = Math.hypot(p.vx, p.vy), ang = v > 0.5 ? Math.atan2(p.vy, p.vx) + Math.PI / 2 : 0, len = 1.25 + Math.min(1.6, v * 0.14);
      ctx.translate(p.x, p.y); ctx.rotate(ang);
      ctx.drawImage(sp, -r, -r * len * 1.45, r * 2, r * 2 * len);
      if (a < 0.35 && p.heat > 0.8) { ctx.globalAlpha *= 0.9; ctx.drawImage(tongue('hot', v3), -r * 0.45, -r * len * 0.55, r * 0.9, r * len * 0.9); }
      ctx.rotate(-ang); ctx.translate(-p.x, -p.y);
      if (v3 === 0 && !lite()) { ctx.globalAlpha = 0.18 * (1 - a); drawGlow(ctx, FIRE_WARM(), p.x, p.y, r * 2.6); }
    } else if (p.k === 'em') {
      if (p.cool) {   // 黄白 → 橙 → 暗红，后面拖一条更淡的尾巴
        const col = a < 0.3 ? '255,240,190' : a < 0.65 ? '255,140,50' : '190,45,20';
        ctx.globalAlpha = (1 - a) * 0.45; ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = p.r * 0.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.hx - p.vx * 2, p.hy - p.vy * 2); ctx.stroke();
        ctx.globalAlpha = 1 - a * 0.8; ctx.lineWidth = p.r; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.2, p.y - p.vy * 1.2); ctx.stroke(); continue;
      }
      ctx.globalAlpha = 1 - a; ctx.strokeStyle = a < 0.4 ? '#fff2c0' : '#ff9a40'; ctx.lineWidth = p.r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6); ctx.stroke();
    }
  }
  // 电弧：外层宽而淡的蓝光 → 中层亮蓝 → 白芯；末尾几帧闪烁
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const B of LIVE.bolts) {
    if (!B.pts) { B.pts = makeBolt(B, B.get()); if (B.w >= 1.8 && !lite()) { const e = B.pts[0][B.pts[0].length - 1]; for (let i = 0; i < 2; i++) vspark(e[0], e[1], rnd(TAU), rnd(3, 9)); } }
    if (B.prev) { ctx.globalAlpha = B.fade ? 0.35 * Math.pow((B.life - B.t) / B.life, 0.7) : 0.25; ctx.strokeStyle = `rgb(${B.col})`; ctx.lineWidth = B.w * 1.2; strokePath(ctx, B.prev[0]); }   // 上一次的路径留一道残影
    if (B.fade) { ctx.globalAlpha = 0.07 * Math.pow((B.life - B.t) / B.life, 0.7); ctx.strokeStyle = 'rgb(120,190,255)'; ctx.lineWidth = B.w * 10; strokePath(ctx, B.pts[0]); }   // 跳跃电弧：周围一圈很淡的电离蓝光
    const left = B.life - B.t, fl = B.fade ? Math.pow(left / B.life, 0.7) * (left < 6 && left % 2 ? 0.55 : 1) : left < 4 ? (left % 2 ? 0.35 : 1) : 1, w = B.w;   // fade：跳跃的电弧慢慢变暗、闪着熄灭
    for (let i = 0; i < B.pts.length; i++) {
      const P = B.pts[i], ww = i ? w * 0.55 : w;
      if (i && Math.random() < 0.3) continue;   // 分叉一闪一闪
      ctx.globalAlpha = 0.22 * fl; ctx.strokeStyle = `rgb(${B.col})`; ctx.lineWidth = ww * 5; strokePath(ctx, P);
      ctx.globalAlpha = 0.75 * fl; ctx.lineWidth = ww * 1.8; strokePath(ctx, P);
      ctx.globalAlpha = fl; ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = Math.max(1, ww * 0.6); strokePath(ctx, P);
    }
    const e = B.pts[0][B.pts[0].length - 1]; ctx.globalAlpha = 0.5 * fl; drawGlow(ctx, VOLT_GLOW(), e[0], e[1], w * 9);
  }
  ctx.restore();
}

// ---------- 地上的焦痕（画在人物脚下，render 里紧跟着血迹画） ----------
function drawLiveFloor(ctx) {
  if (!LIVE.scorch.length) return;
  ctx.save();
  for (const S of LIVE.scorch) {
    const a = S.t / S.life, fade = a > 0.7 ? (1 - a) / 0.3 : 1;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.5 * fade;
    ctx.drawImage(smokeSprite('20,14,12'), S.x - S.w, GROUND - S.w * 0.16, S.w * 2, S.w * 0.36);
    const hot = Math.max(0, 1 - S.t / 70);   // 裂纹先烧得发亮，再慢慢冷却
    ctx.globalCompositeOperation = hot > 0 ? 'lighter' : 'source-over';
    ctx.strokeStyle = hot > 0 ? `rgba(${S.rgb},${(0.9 * hot).toFixed(3)})` : `rgba(15,10,8,${(0.55 * fade).toFixed(3)})`; ctx.globalAlpha = 1;
    ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const P of S.cr) { ctx.beginPath(); ctx.moveTo(S.x + P[0][0], GROUND + P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(S.x + P[i][0], GROUND + P[i][1]); ctx.stroke(); }
  }
  ctx.restore();
}
