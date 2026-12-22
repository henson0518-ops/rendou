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
const GB_JMP = 30, GB_TOP = 66, GB_BOLT = 98, GB_DIVE = 110, GB_LAND = 134, GB_POP = 196, GB_END = 240, GB_Y = -1500, GB_BSTOP = 28, GB_LSTOP = 44;   // 后两个是顿帧
// 三层云海：[高度, 厚度, 视差, 漂移速度, 暗部, 亮部]
const GB_CLOUDS = [[430, 300, 0.28, 0.5, '#0a1430', '#7d9cd6'], [520, 360, 0.5, 0.9, '#070f26', '#5a7cbd'], [620, 420, 0.85, 1.6, '#040916', '#34508a']];
ACT.gold_ult = {
  dur: 330, ult: true, lastSpawn: 236, noGrav: true,
  start(F) { F.inv = Math.max(F.inv, 40); F.vx = 0; F.ultLock = -1; F.ultMiss = false; },
  end(F) { holdRelease(F); if (F.y < GROUND) F.vy = 0; },
  run(F, f) {
    const o = F.opp, k = goldRush(F, f); if (k < 0) return; const d = F.uf;
    if (k === 0) F.uc = clamp(F.x, 330, W - 330);
    if (k < 14) holdSwing(F, lerp(-0.25, -Math.PI / 2, uEase(k / 13)), 150);
    if (k === 4) sfx('swing'); 
    if (k < GB_JMP) F.y = GROUND; else if (k < GB_DIVE) F.y = lerp(GROUND, GB_Y, uOut((k - GB_JMP) / (GB_TOP - GB_JMP))) + (k > GB_TOP ? Math.sin((k - GB_TOP) * 0.07) * 8 : 0);
    if (k > GB_JMP) F.x = lerp(F.x, F.uc, 0.1);
    if (k === GB_JMP) { ultStop(10); AU.play('ult_g1', { duck: 0.4, solo: 1 }); }
    if (k === GB_BOLT - 46) AU.play('ult_gm');   // 冲出云层、见到月亮的那一刻
    if (k === GB_BOLT - 18) AU.play('ult_gc');
    if (k === GB_BOLT) { ultHit(F, o, { src: 'bulk', dmg: 22, vib: [90, 30, 90] }); ultStop(GB_BSTOP); ultPunch(W / 2, H / 2, 0.8, d); AU.play('ult_g2', { duck: 1.1, solo: 1 }); }
    if (k >= GB_DIVE && k < GB_LAND) { const q = uIn((k - GB_DIVE) / (GB_LAND - GB_DIVE)); F.y = lerp(GB_Y, GROUND, q); F.face = Math.floor((k - GB_DIVE) / 3) % 2 ? -d : d; }
    if (k === GB_DIVE) AU.play('ult_g3');
    if (k >= 14 && k < GB_LAND) { holdPile(F, clamp((k - 14) / 12, 0, 1), 0, uKey(k, [[26, 48], [46, 88], [GB_DIVE, 88], [GB_DIVE + 8, 66], [GB_LAND, 48]])); if (k > 24) o.heldPose = 'hang'; }   // 升空后把人往前提开，两个人看得清楚
    if (k === GB_LAND) {
      F.face = d; F.y = GROUND; F.x = F.uc;
      ultHit(F, o, { src: 'bulk', dmg: 112, heavy: true, vib: [120, 60, 260] }); ultStop(GB_LSTOP); ultPunch(W / 2, H * 0.7, 1, d); AU.play('ult_g4', { duck: 2, solo: 1 });
    }
    if (k === GB_LAND + 1) ultPunch(W / 2, H * 0.7, 1, d);
    if (k >= GB_LAND && k < GB_POP) {   // 倒插在坑里抽两下；安皇往后撤一步起身
      o.heldPose = 'plant'; o.heldRot = Math.PI + Math.sin(k * 0.9) * 0.05 * (1 - uSpan(k, 160, 185)); o.x = clamp(F.uc + d * 48, ARENA_L, ARENA_R); o.y = GROUND - 78 + o.sk.hipH;
      if (k > 158) F.x = lerp(F.uc, F.uc - d * 130, uEase((k - 158) / 22));
      o.face = -d;
    }
    if (k === GB_POP) { ultHit(F, o, { src: 'bulk', dmg: 16, keep: 0, type: 'launch', kb: 3, kbY: -11, vib: 40 }); ultStop(12); AU.play('ult_gp', { r: 1.12 }); sfx('el_gx'); if (o.state === 'held') holdRelease(F); }
    if (k >= GB_END) F.endAct();
  },
  pose(F, f) {
    if (F.ultLock < 0 || F.ultMiss) return goldRushPose(F, f); const k = f - F.ultLock;
    if (k < 14) { const a = Math.PI / 2 + F.holdTh; return P({ lean: a > 1 ? -0.1 : 0.1, bob: 8, aF: [a, 0.1], aB: [a - 0.2, 0.15], lF: [0.6, -0.45], lB: [-0.5, -0.2], hd: -0.1 }); }
    if (k < GB_JMP) return P({ lean: 0.12, bob: 14 + 26 * uSpan(k, 18, 28), aF: [2.0, 0.7], aB: [1.85, 0.8], lF: [1.0, -1.5], lB: [-0.7, -1.1], hd: 0.12 });
    if (k < GB_LAND) return P({ lean: 0.05 - 0.12 * uSpan(k, 40, 60), aF: [lerp(2.0, 1.62, uSpan(k, 30, 46)), lerp(0.7, 0.25, uSpan(k, 30, 46))], aB: [lerp(1.85, 1.35, uSpan(k, 30, 46)), lerp(0.8, 0.3, uSpan(k, 30, 46))], lF: k < GB_DIVE ? [0.9, -1.5] : [1.3, -1.9], lB: [-0.3, -1.2], hd: 0.1 });
    if (k < 158) return P({ lean: 0.18, bob: 34, aF: [1.6, 0.7], aB: [1.4, 0.8], lF: [1.4, -2.0], lB: [-0.9, -1.4], hd: 0.25 });
    if (k < 182) return P({ lean: 0.05, bob: 6, aF: [0.5, 0.6], aB: [-0.3, 0.5], lF: [0.4, -0.4], lB: [-0.4, -0.2], hd: 0.1 });
    return G_FLEX;
  },
  view: {
    hudBack: GB_END - 12,
    hits: [[0, 18, 45, 1, 0.2, 0.12], [GB_JMP, 10, 50, 0, 1, 0.1], [GB_BOLT, GB_BSTOP, 85, 0.2, 1, 0.2], [GB_LAND, GB_LSTOP, 120, 0.15, 1, 0.3], [GB_LAND, GB_LSTOP, 110, 0, 1, 0.14, GB_LSTOP], [GB_POP, 12, 36, 0.3, -1, 0.08]],
    rumble: k => k < GB_BOLT ? 3 * uSpan(k, GB_BOLT - 18, GB_BOLT) : k >= GB_DIVE && k < GB_LAND ? 15 * uSpan(k, GB_DIVE, GB_LAND) : k >= GB_LAND ? 14 * (1 - uSpan(k, GB_LAND + 10, GB_LAND + 60)) : 0,
    clipFoe(F, k) { return k >= GB_LAND && k < GB_POP ? GROUND + 8 : 0; },
    cam(F, k) {
      const d = F.uf;
      if (k < GB_JMP + 2) return { x: F.x, y: uKey(k, [[0, 420], [12, 360], [28, 430]]), z: uKey(k, [[0, 1.15], [12, 1.35, uOut], [29, 1.6]]), r: d * uKey(k, [[0, 0], [28, 0.04]]) };
      if (k < GB_LAND) { const q = uIn((k - GB_DIVE - 1) / (GB_LAND - GB_DIVE - 1)); return { sky: 1, x: lerp(F.x, W / 2, k > GB_DIVE ? q : 0), y: k < GB_DIVE ? F.y - 130 + uKey(k, [[32, 90], [46, 160], [GB_TOP, 0], [GB_DIVE, 10]]) : lerp(GB_Y - 120, H / 2, q), z: uKey(k, [[32, 1.6], [46, 1.1], [GB_TOP, 1.15], [GB_BOLT - 2, 1.45], [GB_DIVE, 1.3], [GB_LAND, 1.02]]), r: d * uKey(k, [[32, 0.04], [GB_TOP, -0.06], [GB_BOLT, 0.03], [GB_DIVE, 0.0], [GB_LAND - 4, -0.05]]) }; }
      return { x: F.uc, y: uKey(k, [[GB_LAND, 640], [GB_LAND + 24, 430], [186, 440]]), z: uKey(k, [[GB_LAND, 1.02], [GB_LAND + 24, 1.15], [186, 1.55], [GB_END - 26, 1.5], [GB_END, 1]]), r: 0 };
    },
    back(ctx, F, k, U) {
      const d = F.uf, x0 = clamp(F.uc + d * 40, ARENA_L, ARENA_R);
      const sky = k < GB_DIVE ? uSpan(k, GB_JMP + 6, GB_JMP + 14) : 1 - uSpan(k, GB_LAND - 6, GB_LAND - 2);
      const fl = Math.max(0, 1 - Math.abs(k - GB_BOLT - 1) / 8, k > GB_LAND - 1 ? 1 - (k - GB_LAND) / 20 : 0);
      U.screen(() => {
        uStorm(ctx, k, k < GB_LAND - 6 ? uSpan(k, 2, 26) * (k < 60 ? 1 : 0) + (k >= GB_LAND - 14 ? 1 : 0) : 1 - uSpan(k, GB_END - 30, GB_END), fl);
        if (sky > 0) {
          const rel = U.c.y - (GB_Y - 130);   // 0 = 到顶，越大越低
          ctx.globalAlpha = sky; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#02040d'); g.addColorStop(0.55, '#0a1634'); g.addColorStop(1, '#1d3666'); uFill(ctx, g);
          for (let i = 0; i < 130; i++) { ctx.globalAlpha = sky * (0.2 + 0.75 * uHash(i + 50)) * (0.75 + 0.25 * Math.sin(k * 0.12 + i)); ctx.fillStyle = uHash(i + 5) > 0.8 ? '#bcd6ff' : '#fff'; const z = 0.9 + uHash(i + 80) * uHash(i + 81) * 2.4; ctx.fillRect(-VX + uHash(i + 20) * VW, uHash(i) * 620 - rel * 0.05, z, z); }
          uMeteors(ctx, k, 4, 70, -d, '150,190,255', sky * uSpan(k, GB_TOP - 6, GB_TOP + 6) * 0.8);
          gbMoon(ctx, W / 2 + d * 20, 316 + rel * 0.14, 262, sky, k);
          for (const [y, h, p, v, a, b] of GB_CLOUDS) { const y0 = y - rel * p, fg = ctx.createLinearGradient(0, y0 + h * 0.5, 0, y0 + h * 0.95); fg.addColorStop(0, 'rgba(8,16,38,0)'); fg.addColorStop(1, a); ctx.globalAlpha = sky; ctx.fillStyle = fg; ctx.fillRect(-VX - 60, y0 + h * 0.5, VW + 120, H * 2); uClouds(ctx, y0, h, k * v + p * 900, a, b, sky); }
          // 云里闷着的闪电
          for (let i = 0; i < 4; i++) { const s = (k >> 3) + i * 17, on = uHash(s) > 0.55 ? 1 - (k % 8) / 8 : 0; uGlow(ctx, W * uHash(s + 2), 560 - rel * 0.4, 280, '120,170,255', on * 0.55 * sky, 0.5); }
          if (rel > 260) { const t = clamp((rel - 260) / 200, 0, 1); ctx.globalAlpha = sky * t * 0.75; ctx.fillStyle = '#0b1530'; ctx.fillRect(-VX - 60, -60, VW + 120, H + 120); uClouds(ctx, ((k * 97) % 1200) - 500, 460, k * 9, '#0a1430', '#4a679f', sky * t); uClouds(ctx, ((k * 97 + 600) % 1200) - 500, 460, 500 + k * 9, '#0a1430', '#3b568e', sky * t); }
        }
      });
      if (k >= GB_JMP && k < GB_JMP + 26) { const t = k - GB_JMP; uCracks(ctx, F.uc, GROUND + 10, 260, 5, '90,170,255', uOut(t / 5), 1 - t / 24); uRing(ctx, F.uc, GROUND + 4, 40 + t * 20, 14, '120,180,255', 1 - t / 24); }
      if (k >= GB_BOLT && k < GB_LAND) { const t = k - GB_BOLT; uGlow(ctx, F.x, F.y - 150, 420, '80,150,255', 0.8); }
      if (k >= GB_DIVE && k < GB_LAND) {   // 下坠：身后拖一条雷柱
        uPillar(ctx, F.x, F.y - 1500, F.y - 60, 74, k, uSpan(k, GB_DIVE, GB_DIVE + 6)); }
      if (k >= GB_LAND) uSplash(ctx, k, 60, uSpan(k, GB_LAND, GB_LAND + 14) * (1 - uSpan(k, GB_END - 26, GB_END - 4)));
      if (k >= GB_LAND && k < GB_END - 16) { const e = 0.9 * (1 - uSpan(k, GB_LAND + 40, GB_END - 16)); uRim(ctx, F, '#9cc8ff', 0, -4, e); if (k > GB_POP) uRim(ctx, F.opp, '#9cc8ff', 0, -4, e); }   // 身后的雷光勾边
      if (k >= GB_LAND) { const t = k - GB_LAND, fade = 1 - uSpan(k, GB_END - 26, GB_END);
        ctx.globalAlpha = fade; uCracks(ctx, x0, GROUND + 10, 620, 9, '80,160,255', uOut(t / 6), (1.25 - t / 75) * fade); uRing(ctx, x0, GROUND + 4, 60 + uOut(t / 26) * 1000, 26 * (1 - t / 26), '120,180,255', Math.pow(Math.max(0, 1 - t / 26), 1.8));
        fbDraw(ctx, 'ground', t * 0.36, x0, GROUND + 20, 1180, 860, { ay: 1, a: fade, tint: BLUE }); fbDraw(ctx, 'ground', t * 0.46, x0 - 310, GROUND + 14, 680, 400, { ay: 1, a: 0.85 * fade, tint: BLUE, flip: 1 }); fbDraw(ctx, 'ground', (t - 5) * 0.4, x0 + 390, GROUND + 14, 820, 330, { ay: 1, a: 0.8 * fade, tint: BLUE });
        uSlabs(ctx, x0, GROUND + 8, 24, 235, 53, t, [160, 200, 255], [11, 14, 26], -1, Math.max(0.12, 1 - t / 70), uEase(uSpan(k, GB_END - 28, GB_END - 4))); }
      if (k > GB_TOP - 14 && k < GB_LAND) { const e = uSpan(k, GB_TOP - 14, GB_TOP); for (const [dx, dy] of [[-4, -2], [3, -3], [0, 3]]) { uRim(ctx, F, '#dcebff', dx, dy, 0.8 * e); uRim(ctx, F.opp, '#dcebff', dx, dy, 0.8 * e); } }   // 月光从背后勾边
    },
    front(ctx, F, k, U) {
      const d = F.uf, o = F.opp, x0 = clamp(F.uc + d * 40, ARENA_L, ARENA_R), cy = F.y - 150;
      if (k > 16 && k < GB_JMP) uGroundArcs(ctx, F.x, 3, 240, k, uSpan(k, 16, 28));
      if (k >= GB_JMP && k < GB_JMP + 30) { const t = k - GB_JMP; uRocks(ctx, F.uc, GROUND, 22, 15, t, { lit: [150, 190, 255], dark: [14, 17, 30] }); uSparks(ctx, F.uc, GROUND, 40, 8, t, { blue: 1, life: 26, spread: 1.4 }); fbDraw(ctx, 'ground', 6 + t * 0.6, F.uc, GROUND + 10, 460, 220, { ay: 1, tint: BLUE, a: 0.6 }); }
      { const e = uSpan(k, GB_TOP - 16, GB_TOP) * (1 - uSpan(k, GB_BOLT - 1, GB_BOLT + 1)) * 0.22 + (k > GB_BOLT + 12 && k < GB_LAND ? 0.2 : 0); uBacklit(ctx, F, '#071129', e); uBacklit(ctx, o, '#071129', e); }   // 逆光：正面压暗
      // 月下：几道细电先绕上身，再一道天雷劈下来
      if (k > GB_TOP && k < GB_LAND) { const c = uSpan(k, GB_TOP, GB_BOLT); for (let i = 0; i < 3; i++) { const s = (k >> 1) * 2.7 + i * 11; if (uHash(s) < 0.25 + 0.75 * c) uBolt(ctx, F.x + (uHash(s + 1) - 0.5) * 190, cy - 130 + 330 * uHash(s + 2), F.x + (uHash(s + 3) - 0.5) * 190, cy - 130 + 330 * uHash(s + 4), s, { w: 1.4 + 1.4 * c, br: 2, lv: 5, a: 0.5 + 0.5 * c }); } }
      if (k >= GB_BOLT && k < GB_DIVE + 4) { const t = k - GB_BOLT; uPillar(ctx, F.x, cy - 900, cy + 40, 84 * (1 - t / 18), k, 1 - uSpan(t, 6, 16)); uSparks(ctx, F.x, cy, 70, 23, t, { blue: 1, life: 34, sp: 1.2 }); }
      if (k >= GB_DIVE && k < GB_LAND) {   // 螺旋电：绕着两人转的两股
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (let j = 0; j < 2; j++) for (const [w, c, al] of [[16, '#2f6dff', 0.25], [6, '#7fbaff', 0.6], [2.4, '#ffffff', 1]]) { ctx.beginPath(); for (let i = 0; i <= 46; i++) { const a = i * 0.34 + k * 1.1 + j * Math.PI, r = 74 + i * 2.6, x = F.x + Math.cos(a) * r + (uHash(i + k * 7 + j) - 0.5) * 14, y = F.y - 10 - i * 15 + Math.sin(a) * r * 0.2; if (Math.sin(a) < -0.2) ctx.moveTo(x, y); else i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.globalAlpha = al; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
        ctx.restore(); uGlow(ctx, F.x, F.y - 20, 210, '150,200,255', 0.9); }
      if (k >= GB_LAND) { const t = k - GB_LAND; uPillar(ctx, x0, -120, GROUND + 6, 165 * (1 - uIn(t / 30)), k, 1 - uSpan(t, 12, 30)); uGroundArcs(ctx, x0, 12, 640, k, 1 - uSpan(t, 14, 62)); uRocks(ctx, x0, GROUND, 50, 51, t, { sp: 1.2, lit: [170, 208, 255], dark: [12, 15, 28] }); uSparks(ctx, x0, GROUND - 40, 130, 61, t, { blue: 1, sp: 1.8, life: 66, spread: 1.6 });
        uSlabs(ctx, x0, GROUND + 14, 15, 235, 57, t, [160, 200, 255], [11, 14, 26], 1, Math.max(0.12, 1 - t / 70), uEase(uSpan(k, GB_END - 28, GB_END - 4)));
        // 坑沿：盖住插进地里的头
        if (k < GB_POP) {   // 坑沿：一圈大小不一的碎块，遮住插进地里的那一截
          ctx.fillStyle = '#07080e'; ctx.beginPath(); ctx.ellipse(o.x, GROUND + 9, 66, 9, 0, 0, TAU); ctx.fill();
          for (let i = 0; i < 46; i++) { const u = (uHash(i + 3) - 0.5) * 2, e = 1 - u * u, bx = o.x + u * 84, by = GROUND + 15 - 4 * e * uHash(i + 60), s = 3 + 9 * uHash(i + 8) * uHash(i + 9), m = 7, pc = [bx - s * 0.2, by - s * 0.45];
            for (let j = 0; j < m; j++) { const a0 = j / m * TAU, a1 = (j + 1) / m * TAU, p = z => [bx + Math.cos(z) * s * (0.8 + 0.4 * uHash(i * 9 + Math.round(z * 3))), by + Math.sin(z) * s * 0.62], p0 = p(a0), p1 = p(a1); const l = Math.max(0, -Math.sin((a0 + a1) / 2)) * (0.35 + 0.65 * Math.max(0, 1 - t / 60)); ctx.beginPath(); ctx.moveTo(pc[0], pc[1]); ctx.lineTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.closePath(); ctx.fillStyle = uMix([12, 14, 24], [128, 158, 214], 0.08 + 0.62 * l); ctx.fill(); } }
          if (t > 24) { const s = (k >> 1) * 3.1; if (uHash(s) > 0.5) uBolt(ctx, o.x - 40, GROUND - 60 - 90 * uHash(s + 1), o.x + 40, GROUND - 40 - 110 * uHash(s + 2), s, { w: 1.5, br: 2, lv: 4 }); } } }
      if (k > GB_JMP + 10 && k < GB_DIVE + 12) U.screen(() => { const rel = U.c.y - (GB_Y - 130), a = uSpan(k, GB_JMP + 14, GB_TOP) * (1 - uSpan(k, GB_DIVE + 2, GB_DIVE + 12)); uClouds(ctx, 500 - rel * 1.1, 330, 260 + k * 3.4, '#0a1734', '#86a6df', a * 0.34); uClouds(ctx, 590 - rel * 1.3, 380, 900 + k * 5.2, '#060d20', '#46659f', a * 0.85); });
      U.screen(() => {
        uRain(ctx, k, 210, uSpan(k, GB_LAND - 2, GB_LAND + 8) * (1 - uSpan(k, GB_END - 26, GB_END - 2)) + 0.8 * uSpan(k, 10, 26) * (k < GB_JMP + 8 ? 1 : 0), k >= GB_LAND ? Math.max(0, 1 - (k - GB_LAND) / 26) : 0);
        uEmbers(ctx, 34, k, 0.6 * uSpan(k, GB_LAND, GB_LAND + 10) * (1 - uSpan(k, GB_END - 24, GB_END)), true);
        const dv = uSpan(k, GB_JMP + 2, GB_JMP + 6) * (1 - uSpan(k, GB_TOP - 18, GB_TOP - 6)) + (k >= GB_DIVE && k < GB_LAND ? uSpan(k, GB_DIVE + 3, GB_DIVE + 8) : 0);
        if (dv > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 44; i++) { const x = -VX + uHash(i + k * 3) * VW, L = 160 + 420 * uHash(i + 9 + k), y = uHash(i + 30 + k * 7) * (H + L) - L; ctx.globalAlpha = 0.16 * dv; ctx.fillStyle = i % 3 ? '#7fb0ff' : '#f0f7ff'; ctx.fillRect(x, y, 1 + 2.4 * uHash(i + 2), L); } ctx.restore(); }
        const f1 = k >= GB_BOLT ? 0.75 - Math.max(0, uHitAge(k, GB_BOLT, GB_BSTOP) - 13) / 12 : 0; if (f1 > 0) { ctx.globalAlpha = f1; ctx.fillStyle = '#e9f3ff'; ctx.fillRect(-VX - 60, -60, VW + 120, H + 120); ctx.globalAlpha = 1; }
      });
      uImpact(ctx, U, k, GB_LAND, F, x0, GROUND - 60, '#e9f3ff', '#060a1c', '60,130,255', GB_LSTOP, 26, 18);
      if (k < GB_BOLT + 2) uImpact(ctx, U, k, GB_BOLT, F, F.x, cy, '#e9f3ff', '#060a1c', '60,130,255', GB_BSTOP, 12, 10);
    }
  }
};
// 月亮：球面高度场算出来的真实月面；外面三层月晕，薄云从它前面飘过去，被月光照亮
function gbMoon(ctx, x, y, r, a, k) {
  const im = IMG.fx_moon; if (!im) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x - r * 0.12, y - r * 0.08, r * 0.8, x, y, r * 3.1); g.addColorStop(0, 'rgba(190,215,255,0.55)'); g.addColorStop(0.09, 'rgba(140,180,250,0.34)'); g.addColorStop(0.28, 'rgba(80,125,215,0.17)'); g.addColorStop(0.6, 'rgba(50,85,170,0.07)'); g.addColorStop(1, 'rgba(30,60,140,0)');
  ctx.globalAlpha = a * (0.95 + 0.05 * Math.sin(k * 0.05)); ctx.fillStyle = g; ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); ctx.restore();
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(-0.18); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore();
  // 受光那一侧的边溢出一点光，月亮下沿化进云海的雾里
  uGlow(ctx, x - r * 0.42, y - r * 0.3, r * 0.95, '205,224,255', 0.13 * a);
  ctx.save(); ctx.globalAlpha = a; const f = ctx.createLinearGradient(0, y + r * 0.15, 0, y + r * 1.25); f.addColorStop(0, 'rgba(24,46,92,0)'); f.addColorStop(1, 'rgba(24,46,92,0.85)'); ctx.fillStyle = f; ctx.fillRect(-VX - 60, y + r * 0.15, VW + 120, r * 2.2); ctx.restore();
  uClouds(ctx, y - r * 0.15, r * 0.9, 500 + k * 1.1, '#101f40', '#b4cdf8', a * 0.22); 
}
