// 安皇奥义的抓人开头（两套共用）：爆衣冲上去擒住；返回抓住后的第几帧，没抓住返回 -1
function goldRush(F, f) {
  const o = F.opp;
  if (F.ultLock < 0 && F.y < GROUND) F.y = Math.min(GROUND, F.y + 9);
  if (f === 6) { if (F.bulkT <= 0) sfx('crack'); F.bulkT = Math.max(F.bulkT, 600); sfx('heavy'); game.shake = Math.max(game.shake, 8); }
  if (f === 12) { sfx('dash'); sfx('swing'); }
  if (f >= 12 && f < 36 && F.ultLock < 0 && !F.ultMiss) {
    const rel = (o.x - F.x) * F.face; F.vx = rel > 70 ? F.face * 21 : F.face * 2; if (f % 2 === 0) F.addGhost();
    const r = F.strike('ugrab', { x0: 0, x1: 100, y0: -215, y1: -25 }, { src: 'bulk', dmg: 15, type: 'stun', stunT: 200, unblock: true, noScale: true, otg: true, keep: 1, clean: 1, mute: 1, hitstop: 8 });
    if (r === 'hit') { F.ultLock = f; ultGrab(F, o, ''); F.uf = F.face; F.ux = F.x; ultStop(18); AU.play('ult_gp', { duck: 0.2 }); }
  }
  if (f === 36 && F.ultLock < 0) F.ultMiss = true;
  if (F.ultMiss) { F.vx *= 0.8; if (f >= 50) F.endAct(); return -1; }
  if (F.ultLock < 0) return -1;
  F.inv = Math.max(F.inv, 2); F.vx = 0; F.vy = 0;   // 演出中不会被地雷之类打断
  return f - F.ultLock;
}
function goldRushPose(F, f) {
  if (f < 12) return P({ lean: -0.08, bob: 8, aF: [2.05, 1.45], aB: [2.35, 1.3], lF: [0.5, -0.4], lB: [-0.45, -0.25], hd: -0.15 });
  return F.ultMiss && f > 30 ? P({ lean: 0.2, bob: 10, aF: [1.2, 0.6], aB: [1.0, 0.7], lF: [0.7, -0.8], lB: [-0.5, -0.4] }) : P({ lean: 0.5, bob: 10, aF: [1.5, 0.5], aB: [1.3, 0.6], lF: [1.0, -1.0], lB: [-0.9, -0.6], hd: 0.2 });
}
const G_FLEX = P({ lean: -0.1, bob: 6, aF: [2.05, 1.45], aB: [-2.1, -1.4], lF: [0.5, -0.25], lB: [-0.5, -0.15], hd: -0.18 }), G_UP = P({ lean: -0.05, bob: 8, aF: [2.9, 0.15], aB: [-2.95, -0.1], lF: [0.5, -0.4], lB: [-0.45, -0.25], hd: -0.1 });
const BLUE = '#2f86ff';
// 雷暴天：深蓝夜空 + 头顶倒扣的雷云，闪电时整片云亮一下
function uStorm(ctx, k, a, fl) {
  if (a <= 0) return;
  ctx.globalAlpha = a * 0.86; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04060f'); g.addColorStop(0.6, '#0b1228'); g.addColorStop(1, '#05070f'); uFill(ctx, g); ctx.globalAlpha = 1;
  const dn = (1 - uEase(a)) * -260;
  uClouds(ctx, dn - 40, 300, 200 + k * 0.7, '#04060e', '#2a3a66', a, true); uClouds(ctx, dn - 90, 270, k * 1.3, '#03040a', '#33477c', a, true);
  if (fl > 0) { ctx.globalCompositeOperation = 'lighter'; uClouds(ctx, dn - 40, 300, 200 + k * 0.7, '#000000', '#5f8fe0', a * fl, true); uClouds(ctx, dn - 90, 270, k * 1.3, '#000000', '#7fb0ff', a * fl * 0.8, true); ctx.globalCompositeOperation = 'source-over'; }
}
// 天雷光柱：外面一圈蓝、中间白，边上缠着乱窜的电
function uPillar(ctx, x, y0, y1, w, k, a) {
  if (a <= 0.01 || w < 1) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [m, col, al] of [[2.6, '30,90,255', 0.35], [1.4, '90,160,255', 0.55], [0.62, '235,246,255', 1]]) {
    const ww = w * m * (0.94 + 0.12 * uHash(k * 3.1 + m)), g = ctx.createLinearGradient(x - ww, 0, x + ww, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.32, `rgba(${col},${al * a * 0.75})`); g.addColorStop(0.5, `rgba(${col},${al * a})`); g.addColorStop(0.68, `rgba(${col},${al * a * 0.75})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - ww, y0, ww * 2, y1 - y0);
  }
  ctx.restore();
  for (let i = 0; i < 5; i++) uBolt(ctx, x + (uHash(i + (k >> 1)) - 0.5) * w * 3.4, y0, x + (uHash(i * 3 + (k >> 1)) - 0.5) * w * 1.6, y1, i * 9 + (k >> 1) * 1.7, { w: 3.4, a, amp: 0.3, br: 3 });
}
// 贴地乱窜的电
function uGroundArcs(ctx, x, n, R, k, a) { for (let i = 0; i < n; i++) { const s = i * 7.7 + (k >> 1) * 2.3, d = i % 2 ? 1 : -1, r = R * (0.4 + 0.6 * uHash(s)); uBolt(ctx, x + d * 14, GROUND + 4, x + d * r, GROUND + (uHash(s + 1) - 0.4) * 26, s, { w: 3.4, a: a * (0.5 + 0.5 * uHash(s + 2)), amp: 0.24, br: 3, lv: 5 }); } }

// 安皇 · 天雷坠：倒提对手 → 一跃冲破云层 → 月亮前定格 → 引雷上身，旋转着倒栽葱砸回地面 → 对手倒插在坑里
// 时间表：抓住 → 抡着左右连摔三下（GB_SL）→ 倒提 → 起跳 → 月亮前先挨两道雷（GB_PRE）（月亮一口一口被吞成月食）→ 大雷 → 整个人化成一道闪电劈到地上 → 起身背过去，碎石浮在半空 → 抬手引下最大的一道雷
const GB_SL = [24, 42, 62], GB_SSTOP = [9, 9, 16], GB_JMP = 96, GB_TOP = 132, GB_PRE = [146, 162], GB_BOLT = 194, GB_DIVE = 206, GB_LAND = 220, GB_POP = 306, GB_END = 374, GB_Y = -1500, GB_BSTOP = 28, GB_LSTOP = 28, GB_FSTOP = 42;   // 后三个是顿帧：大雷 / 落地 / 最后的天罚雷
// 三层云海：[高度, 厚度, 视差, 漂移速度, 暗部, 亮部]
const GB_CLOUDS = [[430, 300, 0.28, 0.5, '#0a1430', '#7d9cd6'], [520, 360, 0.5, 0.9, '#070f26', '#5a7cbd'], [620, 420, 0.85, 1.6, '#040916', '#34508a']];
// 抡人的角度：0 = 正前方平举，-90° = 头顶，-180° = 身后。前摔 → 后摔 → 前面再来最重的一下
const gbSwing = k => uKey(k, [[0, -0.25], [15, -1.9, uOut], [GB_SL[0], 0.62, uIn], [GB_SL[0] + 4, 0.62], [GB_SL[1], -Math.PI - 0.62, t => t * t], [GB_SL[1] + 4, -Math.PI - 0.62], [GB_SL[2], 0.62, t => t * t], [GB_SL[2] + 6, 0.62], [GB_JMP - 16, -Math.PI / 2, uEase]]);
ACT.gold_ult = {
  dur: 470, ult: true, lastSpawn: 370, noGrav: true,
  start(F) { F.inv = Math.max(F.inv, 40); F.vx = 0; F.ultLock = -1; F.ultMiss = false; },
  end(F) { holdRelease(F); if (F.y < GROUND) F.vy = 0; },
  run(F, f) {
    const o = F.opp, k = goldRush(F, f); if (k < 0) return; const d = F.uf;
    if (k === 0) F.uc = clamp(F.x, 330, W - 330);
    if (k < GB_JMP - 16) { F.x = lerp(F.x, F.uc, 0.08); holdSwing(F, gbSwing(k), 158); o.heldPose = 'limp'; }
    const sl = GB_SL.indexOf(k); if (sl >= 0) { ultHit(F, o, { src: 'bulk', dmg: sl === 2 ? 14 : 8, vib: sl === 2 ? 80 : 40 }); ultStop(GB_SSTOP[sl]); AU.play('ult_gs', { r: [1.06, 1, 0.86][sl], v: [0.8, 0.85, 1][sl], solo: 1, duck: 0.25 }); }
    const pr = GB_PRE.indexOf(k); if (pr >= 0) { ultHit(F, o, { src: 'bulk', dmg: 5, vib: 30 }); ultStop(6); AU.play('ult_gb', { r: 1.12 - pr * 0.12, v: 0.8 + pr * 0.1, duck: 0.3 }); }
    
    if (k < GB_JMP) F.y = GROUND; else if (k < GB_DIVE) F.y = lerp(GROUND, GB_Y, uOut((k - GB_JMP) / (GB_TOP - GB_JMP))) + (k > GB_TOP ? Math.sin((k - GB_TOP) * 0.07) * 8 : 0);
    if (k > GB_JMP) F.x = lerp(F.x, F.uc, 0.1);
    if (k === GB_JMP) { ultStop(10); AU.play('ult_g1', { duck: 0.4, solo: 1 }); }
    if (k === GB_TOP - 14) AU.play('ult_gm');   // 冲出云层、见到月亮的那一刻
    if (k === GB_BOLT - 18) AU.play('ult_gc');
    if (k === GB_BOLT) { ultHit(F, o, { src: 'bulk', dmg: 12, vib: [90, 30, 90] }); ultStop(GB_BSTOP); ultPunch(W / 2, H / 2, 0.8, d); AU.play('ult_g2', { duck: 1.1, solo: 1 }); }
    if (k >= GB_DIVE && k < GB_LAND) { const q = uSpan(k, GB_DIVE + 6, GB_LAND); F.y = lerp(GB_Y, GROUND, q); F.face = Math.floor((k - GB_DIVE) / 3) % 2 ? -d : d; }
    if (k === GB_DIVE) AU.play('ult_g3');
    if (k >= GB_JMP - 16 && k < GB_LAND) { holdPile(F, clamp((k - GB_JMP + 16) / 12, 0, 1), 0, uKey(k, [[GB_JMP - 4, 48], [GB_JMP + 16, 88], [GB_DIVE, 88], [GB_DIVE + 8, 66], [GB_LAND, 48]])); if (k > GB_JMP - 6) o.heldPose = 'hang'; }   // 升空后把人往前提开，两个人看得清楚
    if (k === GB_LAND) {
      F.face = d; F.y = GROUND; F.x = F.uc;
      ultHit(F, o, { src: 'bulk', dmg: 34, heavy: true, vib: 120 }); ultStop(GB_LSTOP); ultPunch(W / 2, H * 0.7, 1, d); AU.play('ult_g4', { duck: 2, solo: 1 });
    }
    if (k >= GB_LAND && k < GB_POP) {   // 倒插在坑里抽两下；安皇往后撤一步起身
      o.heldPose = 'plant'; o.heldRot = Math.PI + Math.sin(k * 0.9) * 0.05 * (1 - uSpan(k, GB_LAND + 26, GB_LAND + 51)); o.x = clamp(F.uc + d * 48, ARENA_L, ARENA_R); o.y = GROUND - 78 + o.sk.hipH;
      if (k > GB_LAND + 24) F.x = lerp(F.uc, F.uc - d * 190, uEase((k - GB_LAND - 22) / 34)); if (k > GB_LAND + 40) F.face = -d;   // 背过身去，不看他
      o.face = -d;
    }
    if (k === GB_POP) {   // 抬手一引，天罚雷落在倒插着的人身上
      ultHit(F, o, { src: 'bulk', dmg: 64, keep: 0, type: 'launch', kb: 5, kbY: -17, dirX: d, shock: 1, heavy: true, vib: [140, 50, 300] }); ultStop(GB_FSTOP); ultPunch(W / 2, H * 0.6, 1, d); AU.play('ult_g5', { duck: 2, solo: 1 });
      if (o.state === 'held') holdRelease(F); game.shake = 12;
    }
    if (k === GB_POP + 1) ultPunch(W / 2, H * 0.6, 1, d);
    if (k === GB_POP - 40) AU.play('ult_gh');
    if (k >= GB_END) F.endAct();
  },
  pose(F, f) {
    if (F.ultLock < 0 || F.ultMiss) return goldRushPose(F, f); const k = f - F.ultLock;
    if (k < GB_JMP - 16) {   // 抡人：身体跟着手臂甩，砸下去的时候整个人压下去
      const th = gbSwing(k), a = Math.PI / 2 - th, dn = Math.max(0, Math.sin(th)), side = Math.cos(th);
      return P({ lean: 0.55 * side * (0.35 + 0.65 * dn), bob: 6 + 30 * dn, aF: [a, 0.08], aB: [a - 0.18, 0.12], lF: [0.75 + 0.4 * dn, -0.5 - 1.1 * dn], lB: [-0.65, -0.2 - 0.7 * dn], hd: 0.15 * side });
    }
    if (k < GB_JMP) return P({ lean: 0.12, bob: 14 + 26 * uSpan(k, GB_JMP - 12, GB_JMP - 2), aF: [2.0, 0.7], aB: [1.85, 0.8], lF: [1.0, -1.5], lB: [-0.7, -1.1], hd: 0.12 });
    if (k < GB_LAND) return P({ lean: 0.05 - 0.12 * uSpan(k, GB_JMP + 10, GB_JMP + 30), aF: [lerp(2.0, 1.62, uSpan(k, GB_JMP, GB_JMP + 16)), lerp(0.7, 0.25, uSpan(k, GB_JMP, GB_JMP + 16))], aB: [lerp(1.85, 1.35, uSpan(k, GB_JMP, GB_JMP + 16)), lerp(0.8, 0.3, uSpan(k, GB_JMP, GB_JMP + 16))], lF: k < GB_DIVE ? [0.9, -1.5] : [1.3, -1.9], lB: [-0.3, -1.2], hd: 0.1 });
    if (k < GB_LAND + 24) return P({ lean: 0.18, bob: 34, aF: [1.6, 0.7], aB: [1.4, 0.8], lF: [1.4, -2.0], lB: [-0.9, -1.4], hd: 0.25 });
    if (k < GB_LAND + 48) return P({ lean: 0.05, bob: 6, aF: [0.5, 0.6], aB: [-0.3, 0.5], lF: [0.4, -0.4], lB: [-0.4, -0.2], hd: 0.1 });
    if (k < GB_POP - 30) return P({ lean: -0.04, bob: 2, aF: [0.25, 0.3], aB: [-0.2, 0.3], lF: [0.28, -0.1], lB: [-0.3, -0.05], hd: -0.05 });
    if (k < GB_POP + 8) return P({ lean: -0.06, bob: 2, aF: [2.35, 0.12], aB: [-0.25, 0.35], lF: [0.32, -0.1], lB: [-0.34, -0.05], hd: -0.12 });   // 背对着，一只手举向天
    return G_FLEX;
  },
  view: {
    hudBack: GB_END - 12,
    hits: [[0, 18, 45, 1, 0.2, 0.12], ...GB_SL.map((q, i) => [q, GB_SSTOP[i], [45, 50, 85][i], i === 1 ? -0.4 : 0.4, 1, [0.07, 0.07, 0.16][i]]), ...GB_PRE.map((q, i) => [q, 6, 26 + i * 8, 0.2, 1, 0.05]), [GB_JMP, 10, 50, 0, 1, 0.1], [GB_BOLT, GB_BSTOP, 85, 0.2, 1, 0.2], [GB_LAND, GB_LSTOP, 90, 0.15, 1, 0.18], [GB_POP, GB_FSTOP, 125, 0.2, 1, 0.3], [GB_POP, GB_FSTOP, 110, 0, 1, 0.12, GB_FSTOP], [GB_POP + 5, 0, 50, 0.5, 0.6, 0], [GB_POP + 11, 0, 42, -0.5, 0.6, 0]],
    rumble: k => k < GB_BOLT ? 3 * uSpan(k, GB_BOLT - 18, GB_BOLT) : k >= GB_DIVE && k < GB_LAND ? 15 * uSpan(k, GB_DIVE, GB_LAND) : k >= GB_POP ? 14 * (1 - uSpan(k, GB_POP + 8, GB_POP + 50)) : k >= GB_LAND ? 7 * (1 - uSpan(k, GB_LAND + 6, GB_LAND + 30)) + 4 * uSpan(k, GB_POP - 30, GB_POP) : 0,
    clipFoe(F, k) { return k >= GB_LAND && k < GB_POP ? GROUND + 8 : 0; },
    cam(F, k) {
      const d = F.uf;
      if (k < GB_JMP + 2) return { x: F.x, y: uKey(k, [[0, 420], [14, 400], [GB_SL[2], 440], [GB_JMP - 2, 430]]), z: uKey(k, [[0, 1.15], [14, 1.3, uOut], [GB_SL[2], 1.42], [GB_JMP - 1, 1.6]]), r: d * uKey(k, [[0, 0], [GB_SL[0], 0.03], [GB_SL[1], -0.04], [GB_SL[2], 0.05], [GB_JMP - 2, 0.04]]) };
      if (k < GB_DIVE + 5) { const q = 0; return { sky: 1, x: lerp(F.x, W / 2, k > GB_DIVE ? q : 0), y: k < GB_DIVE + 5 ? F.y - 130 + uKey(k, [[GB_JMP + 2, 90], [GB_JMP + 16, 160], [GB_TOP, 0], [GB_DIVE, 10]]) : lerp(GB_Y - 120, H / 2, q), z: uKey(k, [[GB_JMP + 2, 1.6], [GB_JMP + 16, 1.1], [GB_TOP, 1.12], [GB_PRE[0], 1.18], [GB_BOLT - 2, 1.5], [GB_DIVE, 1.3], [GB_LAND, 1.02]]), r: d * uKey(k, [[GB_JMP + 2, 0.04], [GB_TOP, -0.06], [GB_BOLT, 0.03], [GB_DIVE, 0.0], [GB_LAND - 4, -0.05]]) }; }
      if (k < GB_LAND) return { x: W / 2, y: H / 2, z: 1, r: 0 };   // 切回地面：镜头不跟，等那道闪电自己劈下来
      if (k < GB_POP) return { x: F.uc - d * uKey(k, [[GB_LAND, 0], [GB_LAND + 40, 40], [GB_POP - 10, 60]]), y: uKey(k, [[GB_LAND, 640], [GB_LAND + 24, 440], [GB_POP - 4, 425]]), z: uKey(k, [[GB_LAND, 1.05], [GB_LAND + 30, 1.2], [GB_POP - 4, 1.42]]), r: d * uKey(k, [[GB_LAND + 20, 0], [GB_POP - 4, -0.025]]) };
      return { x: F.uc, y: uKey(k, [[GB_POP, 640], [GB_POP + 22, 420]]), z: uKey(k, [[GB_POP, 1.02], [GB_POP + 24, 1.06], [GB_END - 20, 1.3], [GB_END, 1]]), r: 0 };
    },
    back(ctx, F, k, U) {
      const d = F.uf, x0 = clamp(F.uc + d * 40, ARENA_L, ARENA_R);
      const sky = k < GB_DIVE + 5 ? uSpan(k, GB_JMP + 6, GB_JMP + 14) : 0;
      const fl = Math.max(0, ...GB_SL.map(q => k >= q ? 0.8 - (k - q) / 10 : 0), 1 - Math.abs(k - GB_BOLT - 1) / 8, k > GB_LAND - 1 ? 1 - (k - GB_LAND) / 20 : 0, k >= GB_POP ? 1.2 - (k - GB_POP) / 34 : 0, k > GB_POP - 40 && k < GB_POP ? 0.3 * uSpan(k, GB_POP - 40, GB_POP) * uHash(k >> 1) : 0);
      U.screen(() => {
        uStorm(ctx, k, k < GB_DIVE + 5 ? uSpan(k, 2, 26) * (k < GB_JMP + 30 ? 1 : 0) : 1 - uSpan(k, GB_END - 30, GB_END), fl);
        if (sky > 0) {
          const rel = U.c.y - (GB_Y - 130);   // 0 = 到顶，越大越低
          ctx.globalAlpha = sky; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#02040d'); g.addColorStop(0.55, '#0a1634'); g.addColorStop(1, '#1d3666'); uFill(ctx, g);
          for (let i = 0; i < 130; i++) { ctx.globalAlpha = sky * (0.2 + 0.75 * uHash(i + 50)) * (0.75 + 0.25 * Math.sin(k * 0.12 + i)); ctx.fillStyle = uHash(i + 5) > 0.8 ? '#bcd6ff' : '#fff'; const z = 0.9 + uHash(i + 80) * uHash(i + 81) * 2.4; ctx.fillRect(-VX + uHash(i + 20) * VW, uHash(i) * 620 - rel * 0.05, z, z); }
          uMeteors(ctx, k, 4, 70, -d, '150,190,255', sky * uSpan(k, GB_TOP - 6, GB_TOP + 6) * 0.8);
          gbMoon(ctx, W / 2 + d * 20, 316 + rel * 0.14, 262, sky, k, uKey(k, [[GB_PRE[0], 0], [GB_PRE[0] + 9, 0.34], [GB_PRE[1], 0.36], [GB_PRE[1] + 10, 0.68], [GB_BOLT - 18, 0.76], [GB_BOLT - 3, 1]]), d);
          for (const [y, h, p, v, a, b] of GB_CLOUDS) { const y0 = y - rel * p, fg = ctx.createLinearGradient(0, y0 + h * 0.5, 0, y0 + h * 0.95); fg.addColorStop(0, 'rgba(8,16,38,0)'); fg.addColorStop(1, a); ctx.globalAlpha = sky; ctx.fillStyle = fg; ctx.fillRect(-VX - 60, y0 + h * 0.5, VW + 120, H * 2); uClouds(ctx, y0, h, k * v + p * 900, a, b, sky); }
          // 云里闷着的闪电
          for (let i = 0; i < 4; i++) { const s = (k >> 3) + i * 17, on = uHash(s) > 0.55 ? 1 - (k % 8) / 8 : 0; uGlow(ctx, W * uHash(s + 2), 560 - rel * 0.4, 280, '120,170,255', on * 0.55 * sky, 0.5); }
          if (rel > 260) { const t = clamp((rel - 260) / 200, 0, 1); ctx.globalAlpha = sky * t * 0.75; ctx.fillStyle = '#0b1530'; ctx.fillRect(-VX - 60, -60, VW + 120, H + 120); uClouds(ctx, ((k * 97) % 1200) - 500, 460, k * 9, '#0a1430', '#4a679f', sky * t); uClouds(ctx, ((k * 97 + 600) % 1200) - 500, 460, 500 + k * 9, '#0a1430', '#3b568e', sky * t); }
        }
      });
      gbSlamBack(ctx, F, k);
      if (k >= GB_JMP && k < GB_JMP + 26) { const t = k - GB_JMP; uCracks(ctx, F.uc, GROUND + 10, 260, 5, '90,170,255', uOut(t / 5), 1 - t / 24); uRing(ctx, F.uc, GROUND + 4, 40 + t * 20, 14, '120,180,255', 1 - t / 24); }
      if (k >= GB_BOLT && k < GB_LAND) { const t = k - GB_BOLT; uGlow(ctx, F.x, F.y - 150, 420, '80,150,255', 0.8); }
      if (k >= GB_DIVE + 5 && k < GB_LAND) uGlow(ctx, F.x, Math.max(-100, F.y - 100), 520, '90,160,255', 0.9);
      if (k >= GB_LAND) uSplash(ctx, k, 60, uSpan(k, GB_LAND, GB_LAND + 14) * (1 - uSpan(k, GB_END - 26, GB_END - 4)));
      if (k >= GB_LAND && k < GB_END - 16) { const e = 0.9 * (1 - uSpan(k, GB_LAND + 40, GB_END - 16)); uRim(ctx, F, '#9cc8ff', 0, -4, e); if (k > GB_POP) uRim(ctx, F.opp, '#9cc8ff', 0, -4, e); }   // 身后的雷光勾边
      if (k >= GB_LAND) { const t = k - GB_LAND, fade = 1 - uSpan(k, GB_END - 26, GB_END);
        ctx.globalAlpha = fade; uCracks(ctx, x0, GROUND + 10, k < GB_POP ? 430 : lerp(430, 800, uOut((k - GB_POP) / 6)), 9, '80,160,255', uOut(t / 6), (k < GB_POP ? 0.75 + 0.3 * Math.sin(k * 0.3) : 1.3 - (k - GB_POP) / 60) * fade);
gbDome(ctx, x0, t, 430, 30); if (k >= GB_POP) gbDome(ctx, x0, k - GB_POP, 900, 44);; }
      if (k >= GB_LAND) gbFloat(ctx, x0, k);   // 画在人身后，不挡脸
      if (k > GB_TOP - 14 && k < GB_DIVE + 3) { const e = uSpan(k, GB_TOP - 14, GB_TOP); for (const [dx, dy] of [[-4, -2], [3, -3], [0, 3]]) { uRim(ctx, F, '#dcebff', dx, dy, 0.8 * e); uRim(ctx, F.opp, '#dcebff', dx, dy, 0.8 * e); } }   // 月光从背后勾边
    },
    front(ctx, F, k, U) {
      const d = F.uf, o = F.opp, x0 = clamp(F.uc + d * 40, ARENA_L, ARENA_R), cy = F.y - 150;
      if (k > GB_JMP - 14 && k < GB_JMP) uGroundArcs(ctx, F.x, 3, 240, k, uSpan(k, GB_JMP - 14, GB_JMP - 2));
      if (k < GB_JMP - 16) gbSlamFront(ctx, F, k);
      if (k >= GB_JMP && k < GB_JMP + 30) { const t = k - GB_JMP; uRocks(ctx, F.uc, GROUND, 22, 15, t, { lit: [150, 190, 255], dark: [14, 17, 30] }); uSparks(ctx, F.uc, GROUND, 40, 8, t, { blue: 1, life: 26, spread: 1.4 }); gbCrown(ctx, F.uc, t, 0.7); }
      { const e = uSpan(k, GB_TOP - 16, GB_TOP) * (1 - uSpan(k, GB_BOLT - 1, GB_BOLT + 1)) * 0.22 + 0; uBacklit(ctx, F, '#071129', e); uBacklit(ctx, o, '#071129', e); }   // 逆光：正面压暗
      // 大雷之前先来两道，一道比一道粗
      for (let i = 0; i < 2; i++) { const e = uHitAge(k, GB_PRE[i], 6); if (e < 0 || e > 20) continue; const a = 1 - e / 20, s = i * 31 + (e >> 1) * 1.7; for (let j = 0; j < 3 + i; j++) uBolt(ctx, F.x + (uHash(s + j) - 0.5) * 420, cy - 760, F.x + (uHash(s + j + 5) - 0.5) * 60, cy - 60 + 60 * j, s + j * 9, { w: (6 + 3 * i) * a, a, br: 5, amp: 0.34 }); uGlow(ctx, F.x, cy, 300 + 60 * i, '120,180,255', a); uSparks(ctx, F.x, cy, 34 + 14 * i, 90 + i, e, { blue: 1, life: 26 }); }
      // 月下：几道细电先绕上身，再一道天雷劈下来
      if (k > GB_TOP && k < GB_DIVE) { const c = uSpan(k, GB_TOP, GB_BOLT); for (let i = 0; i < 3; i++) { const s = (k >> 1) * 2.7 + i * 11; if (uHash(s) < 0.25 + 0.75 * c) uBolt(ctx, F.x + (uHash(s + 1) - 0.5) * 190, cy - 130 + 330 * uHash(s + 2), F.x + (uHash(s + 3) - 0.5) * 190, cy - 130 + 330 * uHash(s + 4), s, { w: 1.4 + 1.4 * c, br: 2, lv: 5, a: 0.5 + 0.5 * c }); } }
      if (k >= GB_BOLT && k < GB_DIVE + 4) { const t = k - GB_BOLT; uPillar(ctx, F.x, cy - 900, cy + 40, 84 * (1 - t / 18), k, 1 - uSpan(t, 6, 16)); uSparks(ctx, F.x, cy, 70, 23, t, { blue: 1, life: 34, sp: 1.2 }); }
      // 整个人化成一道闪电：先白成一团，从月亮前斜着窜出去；切到地面，那道闪电一折一折劈到底
      if (k >= GB_DIVE - 4 && k < GB_DIVE + 5) { const e = uSpan(k, GB_DIVE - 4, GB_DIVE + 1); uBacklit(ctx, F, '#eaf4ff', e); uBacklit(ctx, o, '#eaf4ff', e); uGlow(ctx, F.x, cy, 330, '170,210,255', e); if (k >= GB_DIVE) for (let j = 0; j < 3; j++) uBolt(ctx, F.x, cy, F.x + d * (260 + 90 * j), cy + 900, k * 1.7 + j * 9, { w: 13 - j * 3, br: 6, amp: 0.4 }); }
      if (k >= GB_DIVE + 5 && k < GB_LAND) { const q = uSpan(k, GB_DIVE + 6, GB_LAND), P0 = uBoltPts(F.uc - d * 420, -140, x0, GROUND, 41, 0.75, 4), n = Math.max(1, Math.ceil(q * (P0.length - 1)));
        for (let j = 0; j < n; j++) { const a = P0[j], b = P0[j + 1]; uBolt(ctx, a[0], a[1], b[0], b[1], j * 5 + (k >> 1), { w: 15, br: 2, amp: 0.22, lv: 4 }); } const h = P0[n]; uGlow(ctx, h[0], h[1], 260, '190,220,255', 1); uSparks(ctx, h[0], h[1], 26, k * 3, 4, { blue: 1, sp: 1.3 }); }
      if (k >= GB_LAND) { const t = k - GB_LAND; uPillar(ctx, x0, -120, GROUND + 6, 90 * (1 - uIn(t / 16)), k, 1 - uSpan(t, 6, 16)); uGroundArcs(ctx, x0, k < GB_POP ? 5 : 12, k < GB_POP ? 330 : 700, k, k < GB_POP ? 0.75 : 1 - uSpan(k, GB_POP + 10, GB_POP + 54)); gbCrown(ctx, x0, t, 1); uSparks(ctx, x0, GROUND - 40, 70, 61, t, { blue: 1, sp: 1.3, life: 44, spread: 1.6 });
        // 坑沿：盖住插进地里的头
        if (k < GB_POP) {   // 坑沿：一圈大小不一的碎块，遮住插进地里的那一截
          ctx.fillStyle = '#07080e'; ctx.beginPath(); ctx.ellipse(o.x, GROUND + 9, 66, 9, 0, 0, TAU); ctx.fill();
          for (let i = 0; i < 46; i++) { const u = (uHash(i + 3) - 0.5) * 2, e = 1 - u * u, bx = o.x + u * 84, by = GROUND + 15 - 4 * e * uHash(i + 60), s = 3 + 9 * uHash(i + 8) * uHash(i + 9), m = 7, pc = [bx - s * 0.2, by - s * 0.45];
            for (let j = 0; j < m; j++) { const a0 = j / m * TAU, a1 = (j + 1) / m * TAU, p = z => [bx + Math.cos(z) * s * (0.8 + 0.4 * uHash(i * 9 + Math.round(z * 3))), by + Math.sin(z) * s * 0.62], p0 = p(a0), p1 = p(a1); const l = Math.max(0, -Math.sin((a0 + a1) / 2)) * (0.35 + 0.65 * Math.max(0, 1 - t / 60)); ctx.beginPath(); ctx.moveTo(pc[0], pc[1]); ctx.lineTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.closePath(); ctx.fillStyle = uMix([12, 14, 24], [128, 158, 214], 0.08 + 0.62 * l); ctx.fill(); } }
          if (t > 24) { const s = (k >> 1) * 3.1; if (uHash(s) > 0.5) uBolt(ctx, o.x - 40, GROUND - 60 - 90 * uHash(s + 1), o.x + 40, GROUND - 40 - 110 * uHash(s + 2), s, { w: 1.5, br: 2, lv: 4 }); } } }
      if (k > GB_JMP + 10 && k < GB_DIVE + 5) U.screen(() => { const rel = U.c.y - (GB_Y - 130), a = uSpan(k, GB_JMP + 14, GB_TOP) * (1 - uSpan(k, GB_DIVE + 2, GB_DIVE + 12)); uClouds(ctx, 500 - rel * 1.1, 330, 260 + k * 3.4, '#0a1734', '#86a6df', a * 0.34); uClouds(ctx, 590 - rel * 1.3, 380, 900 + k * 5.2, '#060d20', '#46659f', a * 0.85); });
      U.screen(() => {
        uRain(ctx, k, 210, uSpan(k, GB_LAND - 2, GB_LAND + 8) * (1 - uSpan(k, GB_END - 26, GB_END - 2)) + 0.8 * uSpan(k, 10, 26) * (k < GB_JMP + 8 ? 1 : 0), k >= GB_LAND ? Math.max(0, 1 - (k - GB_LAND) / 26) : 0);
        uEmbers(ctx, 34, k, 0.6 * uSpan(k, GB_LAND, GB_LAND + 10) * (1 - uSpan(k, GB_END - 24, GB_END)), true);
        const dv = uSpan(k, GB_JMP + 2, GB_JMP + 6) * (1 - uSpan(k, GB_TOP - 18, GB_TOP - 6)) + 0;
        if (dv > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 44; i++) { const x = -VX + uHash(i + k * 3) * VW, L = 160 + 420 * uHash(i + 9 + k), y = uHash(i + 30 + k * 7) * (H + L) - L; ctx.globalAlpha = 0.16 * dv; ctx.fillStyle = i % 3 ? '#7fb0ff' : '#f0f7ff'; ctx.fillRect(x, y, 1 + 2.4 * uHash(i + 2), L); } ctx.restore(); }
        let f0 = 0; for (const q of GB_PRE) if (k >= q) f0 = Math.max(f0, 0.45 - uHitAge(k, q, 6) / 14); if (f0 > 0) { ctx.globalAlpha = f0; ctx.fillStyle = '#dbe9ff'; ctx.fillRect(-VX - 60, -60, VW + 120, H + 120); ctx.globalAlpha = 1; }
        const f1 = k >= GB_BOLT ? 0.75 - Math.max(0, uHitAge(k, GB_BOLT, GB_BSTOP) - 13) / 12 : 0; if (f1 > 0) { ctx.globalAlpha = f1; ctx.fillStyle = '#e9f3ff'; ctx.fillRect(-VX - 60, -60, VW + 120, H + 120); ctx.globalAlpha = 1; }
      });
      // 天罚雷：主雷劈在他身上，往两边一道接一道劈开去
      if (k >= GB_POP) { const t = k - GB_POP; uPillar(ctx, x0, -120, GROUND + 6, 210 * (1 - uIn(t / 40)), k, 1 - uSpan(t, 18, 40)); gbCrown(ctx, x0, t, 1.7); uRocks(ctx, x0, GROUND, 40, 51, t, { sp: 1.25, lit: [170, 208, 255], dark: [12, 15, 28] }); uSparks(ctx, x0, GROUND - 60, 130, 67, t, { blue: 1, sp: 1.9, life: 66, spread: 1.6 });
        for (let i = 1; i < 4; i++) for (const m of [-1, 1]) { const q = t - i * 5 - (m > 0 ? 0 : 2), x = x0 + m * i * 215; if (q < 0 || q > 26) continue; uPillar(ctx, x, -120, GROUND + 6, (84 - i * 10) * (1 - uIn(q / 24)), k + i * 7, 1 - uSpan(q, 8, 24)); gbCrown(ctx, x, q, 0.8); uGroundArcs(ctx, x, 3, 240, k + i, 1 - q / 26); uGlow(ctx, x, GROUND - 20, 260, '140,190,255', 1 - q / 26); } }
      // 抬手之后：云里一根细电伸下来接到指尖
      if (k > GB_POP - 26 && k < GB_POP) { const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]), e = uSpan(k, GB_POP - 26, GB_POP - 10); if (uHash((k >> 1) * 1.9) > 0.25) uBolt(ctx, h[0] + (uHash(k >> 2) - 0.5) * 160, -80, h[0], h[1], (k >> 1) * 3, { w: 2 + 3 * e, br: 5, a: 0.6 + 0.4 * e }); uGlow(ctx, h[0], h[1], 50 + 90 * e, '180,215,255', e); }
      uXray(ctx, U, k, GB_BOLT, F, F.x, cy, GB_BSTOP, 20); uXray(ctx, U, k, GB_LAND, F, x0, GROUND - 80, GB_LSTOP, 7, 0); uXray(ctx, U, k, GB_POP, F, x0, GROUND - 120, GB_FSTOP, 30, 2);
    }
  }
};
// 连摔：每摔一下，落点炸开一团电、地裂开、碎石飞起；抡的路上拖一道弧光
const gbSpot = (F, i) => clamp(F.uc + F.uf * (i === 1 ? -1 : 1) * 150, ARENA_L, ARENA_R);
function gbSlamBack(ctx, F, k) {
  for (let i = 0; i < 3; i++) { const t = k - GB_SL[i]; if (t < 0 || k > GB_JMP + 14) continue; const x = gbSpot(F, i), m = i === 2 ? 1.5 : 1, fade = 1 - uSpan(k, GB_JMP - 4, GB_JMP + 12);
    ctx.globalAlpha = fade; uCracks(ctx, x, GROUND + 10, 250 * m, 11 + i * 4, '90,170,255', uOut((t + 1) / 5), Math.max(0, 1.1 - t / 30) * fade); ctx.globalAlpha = 1;
    uRing(ctx, x, GROUND + 4, 40 + uOut(t / 18) * 420 * m, 16 * Math.max(0, 1 - t / 18), '120,180,255', Math.pow(Math.max(0, 1 - t / 18), 1.6));
    gbDome(ctx, x, t, 170 * m, 18);
    uSlabs(ctx, x, GROUND + 8, 12, 95 * m, 71 + i * 9, t + 1, [160, 200, 255], [11, 14, 26], -1, Math.max(0.12, 1 - t / 36), uEase(uSpan(k, GB_JMP - 6, GB_JMP + 12)));
    uGlow(ctx, x, GROUND - 60, 420 * m, '90,160,255', Math.max(0, 0.9 - t / 14)); }
}
function gbSlamFront(ctx, F, k) {
  const px = F.x, py = F.y - 165, pt = (th, R) => [px + F.uf * Math.cos(th) * R, py + Math.sin(th) * R];
  // 抡人的拖影：几十根粗细长短都不一样的细弧，头粗尾尖，像长曝光里的光丝（整片的扇面看着像贴纸，不要）
  const mv = Math.min(1, Math.abs(gbSwing(k) - gbSwing(k - 1)) * 6); if (mv > 0.1) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < 46; s++) { const u = uHash(s * 3.1 + 2), v = uHash(s * 7.7 + 5), R = 96 + 196 * Math.pow(uHash(s * 1.9 + 1), 0.8), t0 = gbSwing(Math.max(0, k - 0.9 * v)), t1 = lerp(t0, gbSwing(Math.max(0, k - 4 - 5 * u)), 0.35 + 0.65 * u * u), n = 4 + Math.ceil(Math.abs(t1 - t0) * 9), hw = (0.5 + 2.6 * v * v) * (s % 9 ? 1 : 2.2), A = [], B = [];
      for (let j = 0; j <= n; j++) { const q = lerp(t0, t1, j / n), w = hw * Math.pow(1 - j / n, 1.3) * Math.min(1, j / n * 9 + 0.1), a = pt(q, R - w), b = pt(q, R + w); A.push(a); B.unshift(b); }
      ctx.globalAlpha = mv * (0.16 + 0.5 * uHash(s * 5.3)) * (1 - 0.5 * Math.abs(R - 200) / 100); ctx.fillStyle = s % 4 ? '#5c9bff' : '#e2efff'; ctx.beginPath(); A.concat(B).forEach((c, j) => j ? ctx.lineTo(c[0], c[1]) : ctx.moveTo(c[0], c[1])); ctx.fill(); }
    ctx.restore(); }
  for (let i = 0; i < 3; i++) { const t = k - GB_SL[i]; if (t < 0 || t > 40) continue; const x = gbSpot(F, i), m = i === 2 ? 1.5 : 1;
    gbCrown(ctx, x, t, 0.55 * m); uRocks(ctx, x, GROUND, 16 + 14 * (i === 2), 81 + i * 7, t, { sp: 0.75 * m, sz: 0.85 * m, lit: [170, 208, 255], dark: [12, 15, 28] }); uSparks(ctx, x, GROUND - 20, 40 * m, 91 + i, t, { blue: 1, life: 30, spread: 1.5, sp: 1.1 * m }); uGroundArcs(ctx, x, 5, 300 * m, k, 1 - uSpan(t, 4, 22));
    if (t < 9) uBolt(ctx, x + (uHash(k >> 1) - 0.5) * 260, -60, x, GROUND, i * 17 + (k >> 1), { w: 8 * m * (1 - t / 9), a: 1 - t / 9, br: 5 }); }
  if (uHash((k >> 1) * 3.3) > 0.45) { const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]), o = F.opp; uBolt(ctx, h[0], h[1], o.x + (uHash(k) - 0.5) * 60, o.y - 90 - 50 * uHash(k + 3), k >> 1, { w: 2.4, br: 2, lv: 5 }); }   // 手上的电缠着被抡的人
}
// 月亮：球面高度场算出来的真实月面；外面三层月晕，薄云从它前面飘过去，被月光照亮
function gbMoon(ctx, x, y, r, a, k, ecl = 0, d = 1) {
  const im = IMG.fx_moon; if (!im) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x - r * 0.12, y - r * 0.08, r * 0.8, x, y, r * 3.1); g.addColorStop(0, 'rgba(190,215,255,0.55)'); g.addColorStop(0.09, 'rgba(140,180,250,0.34)'); g.addColorStop(0.28, 'rgba(80,125,215,0.17)'); g.addColorStop(0.6, 'rgba(50,85,170,0.07)'); g.addColorStop(1, 'rgba(30,60,140,0)');
  ctx.globalAlpha = a * (0.95 + 0.05 * Math.sin(k * 0.05)); ctx.fillStyle = g; ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); ctx.restore();
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(-0.18); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore();
  if (ecl > 0) {   // 月食：一块黑影从旁边压过来，把月亮吞掉；全黑之后只剩边上一圈电光
    ctx.save(); ctx.globalAlpha = a * ecl * 0.62; uFill(ctx, '#01030b'); ctx.restore();
    ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r * 1.004, 0, TAU); ctx.clip(); const ex = x + d * (1 - ecl) * r * 2.04, g2 = ctx.createRadialGradient(ex, y, r * 0.9, ex, y, r * 1.05); g2.addColorStop(0, 'rgba(3,6,16,0.985)'); g2.addColorStop(0.55, 'rgba(6,14,36,0.95)'); g2.addColorStop(1, 'rgba(20,50,110,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(ex, y, r * 1.05, 0, TAU); ctx.fill(); ctx.restore();
    const c = uSpan(ecl, 0.72, 1); if (c > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * c; const g3 = ctx.createRadialGradient(x, y, r * 0.985, x, y, r * 1.5); g3.addColorStop(0, 'rgba(235,246,255,0.95)'); g3.addColorStop(0.05, 'rgba(150,200,255,0.7)'); g3.addColorStop(0.3, 'rgba(70,130,255,0.25)'); g3.addColorStop(1, 'rgba(30,70,200,0)'); ctx.fillStyle = g3; ctx.beginPath(); ctx.arc(x, y, r * 1.5, 0, TAU); ctx.arc(x, y, r * 0.985, 0, TAU, true); ctx.fill(); ctx.restore();
      uRays(ctx, x, y, r * 1.02, r * 2.5, k * 2, '110,170,255', 0.55 * c * a, 22);
      for (let i = 0; i < 6; i++) { const s = i * 7.7 + (k >> 1) * 2.1, a0 = uHash(s) * TAU, a1 = a0 + 0.5 + 0.7 * uHash(s + 1); uBolt(ctx, x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r * 1.03, y + Math.sin(a1) * r * 1.03, s, { w: 3, a: c * a * uHash(s + 2), br: 3, lv: 5 }); }
      uGlow(ctx, x - d * r * 0.72, y - r * 0.7, r * 0.5 * (1 + 0.2 * Math.sin(k * 0.5)), '225,240,255', c * a); }
    ctx.globalAlpha = a * (1 - ecl * 0.8);
  }
  if (ecl > 0.5) return;
  // 受光那一侧的边溢出一点光，月亮下沿化进云海的雾里
  uGlow(ctx, x - r * 0.42, y - r * 0.3, r * 0.95, '205,224,255', 0.13 * a);
  ctx.save(); ctx.globalAlpha = a; const f = ctx.createLinearGradient(0, y + r * 0.15, 0, y + r * 1.25); f.addColorStop(0, 'rgba(24,46,92,0)'); f.addColorStop(1, 'rgba(24,46,92,0.85)'); ctx.fillStyle = f; ctx.fillRect(-VX - 60, y + r * 0.15, VW + 120, r * 2.2); ctx.restore();
  uClouds(ctx, y - r * 0.15, r * 0.9, 500 + k * 1.1, '#101f40', '#b4cdf8', a * 0.22); 
}
// 电球罩：贴着地面撑开的半球，边上亮、中间透，电顺着球面往下爬
function gbDome(ctx, x, t, R, life) {
  if (t < 0 || t > life) return; const e = uOut((t + 1) / (life * 0.55)), r = R * e, a = Math.pow(1 - t / life, 1.3), y = GROUND + 6;
  ctx.save(); ctx.beginPath(); ctx.rect(x - r - 60, y - r - 60, r * 2 + 120, r + 60); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r + 1); g.addColorStop(0, 'rgba(60,120,255,0.10)'); g.addColorStop(0.62, 'rgba(60,130,255,0.14)'); g.addColorStop(0.9, 'rgba(120,180,255,0.42)'); g.addColorStop(0.975, 'rgba(225,240,255,0.8)'); g.addColorStop(1, 'rgba(120,180,255,0)');
  ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r + 1, Math.PI, TAU); ctx.fill(); ctx.restore();
  for (let i = 0; i < (lite() ? 4 : 9); i++) { const s = i * 5.1 + (t >> 1) * 1.9 + R, u = (uHash(s) - 0.5) * 1.9, v = (uHash(s + 1) - 0.5) * 1.9, px = q => x + q * r, py = q => y - Math.sqrt(Math.max(0, 1 - q * q)) * r * 0.99; uBolt(ctx, px(u), py(u), px(v), py(v), s, { w: 3.6, a: a * (0.4 + 0.6 * uHash(s + 2)), br: 2, lv: 5, amp: 0.3 }); }
}
// 积水被炸起来：一圈水花往外甩，底下一层水雾（这里在下暴雨，不是着火）
function gbCrown(ctx, x, t, m) {
  if (t < 0 || t > 46) return; const n = Math.round((lite() ? 34 : 74) * Math.min(1.4, m)), y = GROUND + 8;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const h = j => uHash(i * 5.3 + j + m * 9), a = -Math.PI / 2 + (h(1) - 0.5) * 2.5, v = (7 + 15 * h(2)) * Math.sqrt(m), T = 20 + 24 * h(3); if (t > T) continue; const X = q => x + Math.cos(a) * v * q * 1.15 + (h(4) - 0.5) * 60 * m, Y = q => y + Math.sin(a) * v * q + 0.5 * q * q * 0.95, q0 = Math.max(0, t - 1.7); if (Y(t) > y + 6 && t > 3) continue;
    ctx.globalAlpha = (1 - t / T) * 0.8; ctx.strokeStyle = i % 3 ? '#a9cbf7' : '#f2f8ff'; ctx.lineWidth = 0.8 + 2.4 * h(5) * h(6); ctx.beginPath(); ctx.moveTo(X(q0), Y(q0)); ctx.lineTo(X(t), Y(t)); ctx.stroke(); }
  ctx.restore();
  for (let i = -2; i <= 2; i++) uGlow(ctx, x + i * (50 + t * 7) * m, y - 14 - t * 0.8, (110 + t * 5) * m, '110,140,185', 0.42 * (1 - t / 46), 0.42);
}
// 碎石被电浮在半空：慢慢升起来、自己转，之间偶尔跳一道电；最后一道雷落下时全部崩飞
function gbFloat(ctx, x, k) {
  const t = k - GB_LAND - 4; if (t < 0) return; const b = Math.max(0, k - GB_POP), n = lite() ? 14 : 26; if (b > 40) return; const L = [];
  ctx.save(); ctx.globalAlpha = 1 - uSpan(b, 16, 40);
  for (let i = 0; i < n; i++) {
    const h = j => uHash(i * 7.9 + j), side = i % 2 ? 1 : -1, R = 70 + 400 * h(1), up = (40 + 300 * h(2) * (1 - 0.4 * R / 470)) * uEase(t / (46 + 26 * h(3))), v = b ? (10 + 16 * h(8)) : 0;
    const px = x + side * R + Math.sin(k * 0.05 + i) * 5 + side * v * b, py = GROUND + 6 - up + Math.sin(k * 0.07 + i * 2) * 6 - v * b * 0.5 + b * b * 0.35, sz = 5 + 24 * Math.pow(h(4), 2), rot = h(5) * TAU + k * (h(6) - 0.5) * 0.09 * (b ? 4 : 1), m = 9; if (up < 3) continue; L.push([px, py]);
    const pt = []; for (let j = 0; j < m; j++) { const a = (j + 0.5 * h(20 + j)) / m * TAU + rot, q = sz * (0.72 + 0.4 * h(10 + j)); pt.push([px + Math.cos(a) * q, py + Math.sin(a) * q]); }
    const lx = Math.sign(x - px); for (let j = 0; j < m; j++) { const p = pt[j], q = pt[(j + 1) % m], nx = (p[0] + q[0]) / 2 - px, ny = (p[1] + q[1]) / 2 - py, l = Math.max(0, (nx * lx + ny * 0.8) / sz); ctx.beginPath(); ctx.moveTo(px - sz * 0.12, py - sz * 0.15); ctx.lineTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fillStyle = ctx.strokeStyle = uMix([15, 17, 26], [104, 126, 168], 0.05 + 0.12 * uHash(i * 3 + j) + 0.6 * l * l * (0.6 + 0.4 * uHash(k >> 2))); ctx.lineWidth = 0.6; ctx.fill(); ctx.stroke(); }
  }
  ctx.restore();
  if (!b) for (let j = 0; j < 3; j++) { const s = (k >> 1) * 1.7 + j * 9, p = L[Math.floor(uHash(s) * L.length)], q = L[Math.floor(uHash(s + 3) * L.length)]; if (p && q && p !== q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 260) uBolt(ctx, p[0], p[1], q[0], q[1], s, { w: 2, br: 1, lv: 4, a: 0.8 }); }
}
// 触电的一瞬：四周全黑，人被电得透亮、看得见骨头，一闪一闪（和隆帝那种白底墨线的定格完全不同）
function uXray(ctx, U, k, q, F, x, y, stop, hold, who = 3) {   // who：谁身上看得见骨头（1 自己 2 对手 3 两个 0 都不）
  const e = uHitAge(k, q, stop); if (e < 0 || e > hold + 8) return; const a = e < hold ? 1 : 1 - (e - hold) / 8, on = e < 3 || (e >> 1) % 3 !== 2;
  U.screen(() => { ctx.globalAlpha = a * 0.94; uFill(ctx, on ? '#01030c' : '#040b22'); }); ctx.globalAlpha = 1;
  uGlow(ctx, x, y, 620, '50,110,255', (on ? 0.42 : 0.6) * a); for (let i = 0; i < 7; i++) { const s = i * 13 + (e >> 1) * 3.7, an = -Math.PI / 2 + (uHash(s) - 0.5) * 2.6; uBolt(ctx, x + Math.cos(an) * 900, y + Math.sin(an) * 900, x + (uHash(s + 1) - 0.5) * 70, y + (uHash(s + 2) - 0.5) * 120, s, { w: (i ? 4 : 13), a, br: 6, amp: 0.36 }); }
  for (const f of [F.opp, F]) { ctx.save(); ctx.globalAlpha = a; for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) uRim(ctx, f, '#8fc4ff', dx, dy, a); drawFighter(ctx, f, '#071238'); ctx.globalAlpha = a * (on ? 0.3 : 0.85); drawFighter(ctx, f); ctx.restore(); if (who & (f === F ? 1 : 2)) uBones(ctx, f, a * (on ? 1 : 0)); }
}
// 骨头：半透明、发蓝光，外面一层柔光；头骨按真的比例画（颧骨、眼窝、鼻孔、牙），不是贴一个骷髅头图案
function uBones(ctx, F, a) {
  const b = BODY.skel(F), s = { sh: F.sk.sh, neck: F.sk.neck, knF: b.knF, knB: b.knB, ftF: b.ftF, ftB: b.ftB, elF: b.elF, elB: b.elB, hdF: b.hdF, hdB: b.hdB }, W0 = p => toWorld(F, p[0], p[1]), hh = (F.ch.headH || 100), th = F.pose.lean, up = [Math.sin(th), -Math.cos(th)], bulk = F.bulkT > 0 ? 1.35 : 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const L = [], add = (pts, w) => L.push([pts.map(W0), w * bulk]);
  add([[0, 0], s.knF], 4); add([s.knF, s.ftF], 3); add([[0, 0], s.knB], 3.4); add([s.knB, s.ftB], 2.6);
  add([s.sh, s.elF], 3.4); add([s.elF, s.hdF], 2.6); add([s.sh, s.elB], 3); add([s.elB, s.hdB], 2.2);
  const n = [-up[1], up[0]], at = (q, w, dy = 0) => [s.sh[0] * q + n[0] * w - up[0] * dy, s.sh[1] * q + n[1] * w - up[1] * dy];
  add([at(1, -15 * bulk), at(1.04, 0), at(1, 15 * bulk)], 2.4); add([at(-0.04, -10), at(0.1, 0, -2), at(-0.04, 10)], 5);   // 锁骨、骨盆
  for (let i = 0; i < 6; i++) { const q = 0.4 + i * 0.1, w = (15 - Math.abs(i - 3) * 1.7) * bulk; add([at(q, -w * 0.25, 9), at(q, -w, 5), at(q, -w * 0.5, -1), at(q, 0, -2), at(q, w * 0.5, -1), at(q, w, 5), at(q, w * 0.25, 9)], 1.5); }
  for (const [wm, al, col] of [[4.2, 0.12, '#3f7dff'], [2, 0.3, '#79b0ff'], [1, 0.72, '#e6f1ff']]) { ctx.globalAlpha = a * al; ctx.strokeStyle = col; for (const [p, w] of L) { ctx.lineWidth = w * wm; ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); } }
  ctx.fillStyle = '#dcebff'; ctx.globalAlpha = a * 0.6; for (const p of [s.knF, s.knB, s.elF, s.elB, s.sh]) { const c = W0(p); ctx.beginPath(); ctx.arc(c[0], c[1], 3.4 * bulk, 0, TAU); ctx.fill(); } for (let i = 0; i <= 7; i++) { const c = W0([s.sh[0] * i / 7, s.sh[1] * i / 7]); ctx.beginPath(); ctx.ellipse(c[0], c[1], 3.2, 2.2, 0, 0, TAU); ctx.fill(); }
  const c = W0([s.neck[0] + up[0] * hh * 0.45, s.neck[1] + up[1] * hh * 0.45]), z = hh * 0.33; ctx.translate(c[0], c[1]); ctx.rotate(F.pose.rot * F.face + (F.pose.lean + F.pose.hd) * F.face * 0.6); ctx.scale(z, z);
  const sk = new Path2D('M-.02 -1.12C.5 -1.14 .84 -.8 .84 -.3C.84 -.02 .74 .1 .72 .26C.71 .42 .6 .5 .5 .54L.46 .98C.4 1.16 .2 1.24 0 1.24C-.2 1.24 -.4 1.16 -.46 .98L-.5 .54C-.6 .5 -.71 .42 -.72 .26C-.74 .1 -.84 -.02 -.84 -.3C-.84 -.8 -.5 -1.14 -.02 -1.12ZM-.58 .02C-.6 .26 -.44 .36 -.3 .33C-.14 .3 -.1 .14 -.12 -.02C-.14 -.18 -.54 -.2 -.58 .02ZM.58 .02C.6 .26 .44 .36 .3 .33C.14 .3 .1 .14 .12 -.02C.14 -.18 .54 -.2 .58 .02ZM0 .26C-.06 .36 -.13 .48 -.1 .54C-.06 .58 -.02 .54 0 .5C.02 .54 .06 .58 .1 .54C.13 .48 .06 .36 0 .26ZM-.34 .78L.34 .78L.33 .83L-.33 .83Z');
  const g = ctx.createRadialGradient(-0.2, -0.5, 0.05, 0, 0, 1.3); g.addColorStop(0, 'rgba(235,245,255,0.8)'); g.addColorStop(0.55, 'rgba(150,195,255,0.6)'); g.addColorStop(1, 'rgba(60,120,255,0.35)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fill(sk, 'evenodd');
  ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 0.03; ctx.stroke(sk); ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = 'rgba(10,30,90,0.6)'; ctx.lineWidth = 0.028; ctx.beginPath(); for (let i = -3; i <= 3; i++) { ctx.moveTo(i * 0.095, 0.66); ctx.lineTo(i * 0.095, 0.96); } ctx.stroke();
  ctx.restore();
}
