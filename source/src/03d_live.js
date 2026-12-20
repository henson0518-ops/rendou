// ================= 实时招式特效：火焰、电弧（纯画面，不碰对战状态） =================
// 不用预先画好的贴图：每一帧按人物骨骼、手的速度、飞行道具的位置现场生成火苗和电弧，所以会跟着拳脚走、跟着受击方向喷。
// 这些粒子放在 LIVE 里（不是 game.parts），只在渲染时按 FRAME 推进；随机数用 rnd，两边画得不一样也没关系。
// tick 里触发的（爆燃、火雷、麻痹）走 FXQ，联机回滚重算时不会重复放。
const LIVE = { ps: [], bolts: [], f: -1, mem: new WeakMap() };
const LIVE_MAX = 520, BOLT_MAX = 40;
const FIRE_DEEP = () => glowSprite('fireDeep', [[0, 'rgba(255,96,30,0.85)'], [0.5, 'rgba(170,30,8,0.45)'], [1, 'rgba(70,0,0,0)']]);
const VOLT_GLOW = () => glowSprite('voltGlow', [[0, 'rgba(230,250,255,0.95)'], [0.35, 'rgba(120,200,255,0.45)'], [1, 'rgba(40,90,255,0)']]);
function lp(o) { if (LIVE.ps.length < LIVE_MAX) LIVE.ps.push(o); }
// 一团火苗：heat 越高越白热；r 半径；会往上飘、慢慢变暗变红再散成烟
function flame(x, y, vx, vy, r, life, heat = 1) { lp({ k: 'fl', x, y, vx, vy, r, life, t: 0, heat, w: rnd(TAU) }); }
function ember(x, y, vx, vy) { lp({ k: 'em', x, y, vx, vy, r: rnd(1.2, 2.4), life: rnd(14, 26) | 0, t: 0 }); }
function smoke(x, y, vx, vy, r) { lp({ k: 'sm', x, y, vx, vy, r, life: rnd(30, 46) | 0, t: 0 }); }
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

// ---------- 命中：顺着受击方向喷火 / 炸出电弧（vfxHit 里调用，已在 FXQ 之后） ----------
function liveHit(S, x, y, dmg, big, dirX) {
  const d = dirX || 1, n = (big ? 22 : dmg >= 25 ? 10 : 5) * (lite() ? 0.5 : 1);
  if (S.kind === 'fire' || S.kind === 'box') {
    const hot = S.kind === 'fire' ? 1 : 0.7;
    for (let i = 0; i < n; i++) {
      const a = (d > 0 ? 0 : Math.PI) + rnd(-0.55, 0.55) - 0.15 * d, sp = rnd(3, big ? 13 : 8);
      flame(x + rnd(-8, 8), y + rnd(-8, 8), Math.cos(a) * sp, Math.sin(a) * sp - 1, rnd(10, big ? 26 : 18), rnd(14, 26) | 0, hot);
    }
    for (let i = 0; i < n * 0.8; i++) { const a = (d > 0 ? 0 : Math.PI) + rnd(-0.8, 0.8), sp = rnd(6, 16); ember(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 2); }
  } else if (S.kind === 'volt') {
    const m = big ? 6 : dmg >= 25 ? 4 : 2;
    for (let i = 0; i < m; i++) {
      const a = (d > 0 ? 0 : Math.PI) + rnd(-1.3, 1.3), L = rnd(60, big ? 190 : 110);
      bolt(() => [x, y, x + Math.cos(a) * L, y + Math.sin(a) * L], rnd(6, big ? 12 : 8) | 0, big ? 2.6 : 1.8);
    }
  }
}
// 火焰炸开（爆燃 / 火雷）：ground = 从地面往上喷的火柱
function liveBoom(x, y, sc, ground) {
  if (FXQ.on) { FXQ.fx.push(() => liveBoom(x, y, sc, ground)); return; }
  const k = lite() ? 0.5 : 1;
  for (let i = 0; i < 34 * sc * k; i++) { const a = rnd(TAU), sp = rnd(2, 10) * sc; flame(x + Math.cos(a) * 10, y + Math.sin(a) * 10, Math.cos(a) * sp, Math.sin(a) * sp * (ground ? 0.5 : 1) - (ground ? 3 : 1), rnd(16, 32) * sc, rnd(18, 32) | 0, 1); }
  if (ground) for (let i = 0; i < 30 * sc * k; i++) flame(x + rnd(-26, 26), y - rnd(0, 20), rnd(-1.2, 1.2), -rnd(6, 17) * sc, rnd(12, 26) * sc, rnd(20, 34) | 0, 1);
  for (let i = 0; i < 20 * sc * k; i++) { const a = rnd(TAU), sp = rnd(6, 18); ember(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 4); }
  for (let i = 0; i < 8 * sc * k; i++) smoke(x + rnd(-40, 40), y - rnd(0, 60), rnd(-1, 1), -rnd(1, 2.5), rnd(26, 44) * sc);
}
// 麻痹：天上劈下一道雷，打在头顶，再顺着身体往脚下的地面散开
function liveSky(def) {
  if (FXQ.on) { FXQ.fx.push(() => liveSky(def)); return; }
  const ox = rnd(-90, 90);
  const head = () => bodyPt(def, 'neck');
  bolt(() => { const h = head(); return [h[0] + ox, -40, h[0], h[1] - 30]; }, 26, 6, '170,225,255', 0.16, 3);
  bolt(() => { const h = head(); return [h[0] + ox * 0.4 + 40, -40, h[0], h[1] - 30]; }, 14, 3, '150,210,255', 0.2, 2);
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5, L = rnd(70, 150); bolt(() => [def.x, GROUND - 4, def.x + Math.cos(a) * L * 1.6, GROUND - 4 + Math.sin(a) * L * 0.25], rnd(14, 22) | 0, 2); }
  for (let i = 0; i < 5; i++) bolt(() => { const a = bodyPt(def, 'neck'), b = bodyPt(def, i % 2 ? 'knF' : 'knB'); return [a[0], a[1], b[0], b[1]]; }, 18 + i * 3, 2.2);
}

// ---------- 每帧：按状态现场生成 ----------
function liveEmit(F) {
  if (!F || F.hidden || !F.sk) return;
  let M = LIVE.mem.get(F); if (!M) { M = { h: [null, null] }; LIVE.mem.set(F, M); }
  const S = moveStyle(F), acting = F.state === 'action' && F.hp > 0 && F.actName !== 'dash';
  const hands = [bodyPt(F, 'hdF'), bodyPt(F, 'hdB')];
  const k = lite() ? 0.5 : 1;
  for (let i = 0; i < 2; i++) {
    const h = hands[i], L = M.h[i]; M.h[i] = h; if (!L) continue;
    const vx = h[0] - L[0], vy = h[1] - L[1], sp = Math.hypot(vx, vy);
    if (!acting) continue;
    // 火拳：手动得越快火越旺，火苗沿着拳头划过的路径留下来，往后飘
    if (S.kind === 'fire' || S.kind === 'box') {
      const n = Math.min(4, sp / 7) * k;
      for (let j = 0; j < n; j++) { const t = Math.random(); flame(L[0] + vx * t + rnd(-5, 5), L[1] + vy * t + rnd(-5, 5), -vx * 0.12 + rnd(-0.6, 0.6), -vy * 0.12 - rnd(0.5, 1.8), rnd(8, 15) * (S.kind === 'box' ? 0.8 : 1), rnd(10, 18) | 0, S.kind === 'fire' ? 1 : 0.65); }
      if (sp > 12 && Math.random() < 0.5 * k) ember(h[0], h[1], vx * 0.3 + rnd(-2, 2), vy * 0.3 - rnd(1, 3));
    }
    // 雷掌：手上噼啪冒短电弧，贴近对手时直接连到对手身上
    if (S.kind === 'volt' && Math.random() < (sp > 6 ? 0.7 : 0.3) * k) {
      const a = rnd(TAU), Ln = rnd(24, 60), fi = i ? 'hdB' : 'hdF';
      bolt(() => { const p = bodyPt(F, fi); return [p[0], p[1], p[0] + Math.cos(a) * Ln, p[1] + Math.sin(a) * Ln]; }, rnd(3, 6) | 0, 1.4, '170,230,255', 0.3, 0);
      const o = F.opp;
      if (o && Math.abs(o.x - h[0]) < 150 && Math.random() < 0.35) { const tg = randBodyPt(o); bolt(() => { const p = bodyPt(F, fi); return [p[0], p[1], tg[0], tg[1]]; }, 4, 2, '190,235,255', 0.25, 1); }
    }
  }
  // 身上着火（灼烧层数越多火越大）：火苗从身体各处冒出来往上舔
  if (F.burn > 0 && F.hp > 0) {
    for (let j = 0; j < F.burn * 0.9 * k; j++) { const p = randBodyPt(F); flame(p[0], p[1], rnd(-0.6, 0.6) + F.vx * 0.3, -rnd(1.5, 3.5), rnd(7, 12) + F.burn * 2, rnd(14, 22) | 0, 0.85); }
    if (Math.random() < 0.12 * F.burn * k) { const p = bodyPt(F, 'neck'); smoke(p[0] + rnd(-20, 20), p[1] - 10, rnd(-0.4, 0.4), -rnd(1, 2), rnd(14, 22)); }
  }
  // 感电：身上关节之间窜电流；麻痹时更密
  const sh = F.paraT > 0 ? 3 : F.shock;
  if (sh > 0 && F.hp > 0 && Math.random() < (0.12 + 0.16 * sh) * k) {
    const a = BODY_PTS[(Math.random() * BODY_PTS.length) | 0], b = BODY_PTS[(Math.random() * BODY_PTS.length) | 0];
    if (a !== b) bolt(() => { const p = bodyPt(F, a), q = bodyPt(F, b); return [p[0], p[1], q[0], q[1]]; }, rnd(3, 7) | 0, F.paraT > 0 ? 2 : 1.3, '160,220,255', 0.3, 0);
  }
}
// 烈焰拳风：月牙后面拖着一长条火舌，火苗从月牙边缘被风往后吹
function liveEnts() {
  const k = lite() ? 0.5 : 1;
  for (const e of game.ents) {
    if (!(e instanceof FlameWave) || e.dead) continue;
    for (let j = 0; j < 9 * k; j++) { const u = rnd(-1, 1), uu = u * Math.abs(u); flame(e.x - e.dir * (Math.abs(uu) * 20 - 6 + rnd(0, 10)), e.y + uu * 50, -e.dir * rnd(4, 9), uu * 1.2 - rnd(0.2, 1), rnd(13, 22) * (1 - Math.abs(uu) * 0.45), rnd(8, 14) | 0, 1); }
    if (Math.random() < 0.5 * k) ember(e.x, e.y + rnd(-40, 40), -e.dir * rnd(4, 9), rnd(-2, 1));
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
    if (p.t >= p.life) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; }
    if (p.k === 'fl') { p.vy -= 0.22; p.vx *= 0.92; p.vy *= 0.93; p.x += p.vx + Math.sin(p.w + p.t * 0.5) * 0.6; p.y += p.vy; }
    else if (p.k === 'em') { p.vy += 0.25; p.vx *= 0.96; p.x += p.vx; p.y += p.vy; }
    else { p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx; p.y += p.vy; p.r += 0.6; }
  }
  for (let i = LIVE.bolts.length - 1; i >= 0; i--) { const B = LIVE.bolts[i]; B.t++; if (B.t >= B.life) LIVE.bolts.splice(i, 1); else if (B.t % 2 === 0) B.pts = null; }
}
function drawLive(ctx) {
  const g = game;
  if (LIVE.f !== FRAME) {   // 每个对战帧只推进 / 生成一次（暂停、停顿时画面也跟着停）
    const d = FRAME - LIVE.f; LIVE.f = FRAME;
    if (d > 0 && d < 10) { for (let i = 0; i < d; i++) liveStep(); if (g.mode !== 'demo' || !lite()) { liveEmit(g.p1); liveEmit(g.p2); liveEnts(); } }
    else { LIVE.ps.length = 0; LIVE.bolts.length = 0; for (const F of [g.p1, g.p2]) if (F) LIVE.mem.delete(F); }   // 开新局 / 回滚跳太远：清空
  }
  ctx.save();
  // 烟：普通叠加，暗色
  for (const p of LIVE.ps) if (p.k === 'sm') { const a = p.t / p.life; ctx.globalAlpha = 0.28 * (1 - a) * Math.min(1, p.t / 4); drawGlow(ctx, smokeSprite('40,30,32'), p.x, p.y, p.r); }
  ctx.globalCompositeOperation = 'lighter';
  for (const p of LIVE.ps) {
    const a = p.t / p.life;
    if (p.k === 'fl') {
      // 白热 → 橙黄 → 暗红：越老越暗越大，往上拉长成火舌
      const sp = a < 0.22 * p.heat ? FIRE_HOT() : a < 0.55 ? FIRE_WARM() : FIRE_DEEP(), r = p.r * (0.55 + Math.sin(Math.min(1, a * 1.6) * Math.PI * 0.5) * 0.65) * (1 - a * 0.35);
      ctx.globalAlpha = Math.pow(1 - a, 1.3) * (0.55 + 0.45 * p.heat);
      // 顺着飞行方向拉长成火舌（静止时朝上）
      const v = Math.hypot(p.vx, p.vy), ang = v > 0.5 ? Math.atan2(p.vy, p.vx) + Math.PI / 2 : 0, len = 1.25 + Math.min(1.6, v * 0.14);
      ctx.translate(p.x, p.y); ctx.rotate(ang); ctx.drawImage(sp, -r, -r * len * 0.75, r * 2, r * 2 * len); ctx.rotate(-ang); ctx.translate(-p.x, -p.y);
    } else if (p.k === 'em') {
      ctx.globalAlpha = 1 - a; ctx.strokeStyle = a < 0.4 ? '#fff2c0' : '#ff9a40'; ctx.lineWidth = p.r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6); ctx.stroke();
    }
  }
  // 电弧：外层宽而淡的蓝光 → 中层亮蓝 → 白芯；末尾几帧闪烁
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const B of LIVE.bolts) {
    if (!B.pts) B.pts = makeBolt(B, B.get());
    const left = B.life - B.t, fl = left < 4 ? (left % 2 ? 0.35 : 1) : 1, w = B.w;
    for (let i = 0; i < B.pts.length; i++) {
      const P = B.pts[i], ww = i ? w * 0.55 : w;
      ctx.globalAlpha = 0.22 * fl; ctx.strokeStyle = `rgb(${B.col})`; ctx.lineWidth = ww * 5; strokePath(ctx, P);
      ctx.globalAlpha = 0.75 * fl; ctx.lineWidth = ww * 1.8; strokePath(ctx, P);
      ctx.globalAlpha = fl; ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = Math.max(1, ww * 0.6); strokePath(ctx, P);
    }
    const e = B.pts[0][B.pts[0].length - 1]; ctx.globalAlpha = 0.5 * fl; drawGlow(ctx, VOLT_GLOW(), e[0], e[1], w * 9);
  }
  ctx.restore();
}
