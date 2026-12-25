// ================= 暗 · 一刀（奥义） =================
// 一圈“停住的波”从他手里推出去，碰到人，时间停住、世界褪成黑白，只有他有颜色 → 插着兜、转着小刀，从对手身边走过去 → 收刀，叮
// → 他身后的空中多了一条黑线，背景开始往线里弯 → 虚空被撕开：碎石、灰尘、光线、整片背景都被拉长、吸进去，对手也被拖过去 → 静
// → 口子深处那弯月光，原来是一把影刀的刀口，从深处斩出来，整个世界只剩虚空 → 口子猛地合上，一圈波把颜色推回来，他没有回头
// 口子的边、背景的弯曲、虚空里的每一层都是每帧现算的（只看第几帧，不存状态），联机重算也一样。人物只整体移动和转动，不变形
// k = 停住之后第几帧。DU_EYE0 天上那只眼开始睁、DU_STARE 猛地瞪开、瞪住 DU_HOLD 帧（一秒多）再收、DU_WALK 换镜头开始走、DU_BACK 站定、DU_DING 收刀、DU_LINE 黑线、DU_RIP 撕开、DU_HUSH 静下来、DU_BLADE 影刀、DU_SHUT 合上
const DU_WALK = 48, DU_STARE = 66, DU_HOLD = 72, DU_BACK = 215, DU_DING = 237, DU_LINE = 281, DU_RIP = 293, DU_HUSH = 377, DU_BLADE = 401, DU_SHUT = 443, DU_END = 519, DU_MOFF = DU_END - 30, DU_LSTOP = 12, DU_RSTOP = 14, DU_BURST = 10, DU_BSTOP = 42, DU_SSTOP = 42, DU_PRE = 14;
// 每一下砍中：[第几帧, 停几帧, 伤害, 刀往哪边走（弧度，朝他面前为正）, 多重 0~1, 挨打的样子, 打歪多少, 横推, 往上带]
// 先是走过去时其实已经砍下的六刀，在他身上一起爆开，越来越快、越来越重，第六刀把天也砍出一条线；然后被吸向口子的路上，虚空里的影刀一把把飞出来砍他
const DU_CUTS = [[249, 5, 4, 0.55, 0.15, 'jolt', -0.16, 10, 0], [257, 5, 4, -0.6, 0.25, 'fold', 0.2, -12, 0], [264, 6, 5, 1.25, 0.38, 'jolt', -0.24, 15, 6], [270, 6, 5, -0.2, 0.5, 'fold', 0.28, -17, 10], [275, 7, 6, 0.85, 0.62, 'jolt', -0.34, 20, 16], [281, 9, 8, -2.74, 0.85, 'fold', 0.42, -26, 26]];
const DU_SHADE = [[321, 4, 6, 0.04, 0.2, 'jolt', -0.3, 22, 2], [334, 4, 7, -1.15, 0.28, 'fold', 0.34, -8, 26], [345, 5, 9, 0.75, 0.38, 'jolt', -0.36, 18, -10], [354, 5, 10, 0.1, 0.5, 'fold', 0.44, -30, 6], [361, 6, 12, -0.6, 0.6, 'jolt', -0.9, 16, 14], [367, 6, 15, 2.25, 0.72, 'fold', 0.46, -24, -12], [373, 8, 19, 1.57, 0.95, 'jolt', -0.55, 10, -34]];
const DU_HITS = [...DU_CUTS, ...DU_SHADE], DU_STOPS = [[0, DU_LSTOP], ...DU_CUTS, [DU_RIP, DU_RSTOP], ...DU_SHADE, [DU_BLADE, DU_BSTOP], [DU_SHUT, DU_SSTOP]];
const DU_AT = q => { let t = q; for (const [p, s] of DU_STOPS) if (p < q) t += s; return t; };   // 第 q 帧在“画面钟”（顿帧也走）里是几点
const DU_TR = DU_AT(DU_RIP), DU_TB = DU_AT(DU_BLADE), DU_TS = DU_AT(DU_SHUT);
const DU_EYE0 = 3, DU_FROM = -236, DU_NEAR = -152, DU_TO = 158, DU_STEP = 74;   // 从对手哪一侧多远走到另一侧多远；一步多长
const DU_SN = 13, DU_SNSTOP = 14;   // 起手第几帧打响指、打响那一下停几帧（两个人一起停，看得清手）
const duReach = f => 44 + Math.max(0, f - 13) * 24;   // 停住的波推到多远
const duX = k => uKey(k, [[DU_WALK, DU_FROM], [DU_STARE + DU_HOLD, DU_NEAR, t => t], [DU_BACK - 16, DU_TO - 24, t => t * (0.62 + 0.38 * t)], [DU_BACK, DU_TO, uOut]]);   // 走到哪了（相对对手，朝前为正）：眼睛瞪着的时候只是很慢地逼近，不挡住对手；眼睛一收，才从他身边走过去
// 他每一步落地在第几帧；走过对手身边时，第 j 刀其实是在第几帧砍的；心跳在第几帧
const DU_STEPS = [], DU_PASS = [-64, -36, -8, 20, 48, 76].map(v => { let k = DU_WALK; while (duX(k) < v) k++; return k; }), DU_BEAT = [12, 40, DU_STARE + 24, DU_STARE + 48, DU_BACK - 22, DU_DING - 13];   // 猛地一瞪的那一下心跳停一拍，瞪着的那一秒里再重重跳两下
for (let k = DU_WALK + 1; k <= DU_BACK; k++) if (Math.floor((duX(k) - DU_FROM) / DU_STEP) > Math.floor((duX(k - 1) - DU_FROM) / DU_STEP)) DU_STEPS.push(k);
HELD_POSE.reach = P({ lean: 0.5, bob: 2, hd: -0.28, aF: [1.9, 0.18], aB: [1.45, 0.3], lF: [-0.35, -0.55], lB: [-0.75, -0.75] });   // 被往后吸：手还伸着想抓住什么，腿已经飘起来
HELD_POSE.flat = P({ lean: 0.05, hd: -0.2, aF: [2.4, 0.3], aB: [-1.9, -0.4], lF: [0.7, -0.5], lB: [-0.6, -0.4] });   // 摊在坑里
HELD_POSE.bow = P({ lean: 1.15, bob: 4, hd: 0.5, aF: [2.0, 0.1], aB: [1.75, 0.15], lF: [1.55, -0.25], lB: [1.25, -0.3] });   // 被影刀砍穿：整个人弓起来，手脚都甩到前面
// 对手这一路在哪（相对他本来站的地方；朝后为正）：[横, 高, 转]。每挨一下，都先被打歪、打飞一截，再回来一点
const duHurt = o => { o.squash = 0; o.flash = 0; o.hurtT = Math.min(o.hurtT, 36); };   // 演出里自己打光：不压扁、不泛红，只换受击脸
const DU_LAND = 196;   // 最后砸在哪
function duDrag(k) {
  const up = uSpan(k, DU_CUTS[2][0], DU_RIP), a = uSpan(k, DU_RIP, DU_RIP + 12), b = uSpan(k, DU_RIP + 8, DU_HUSH), h = Math.max(0, k - DU_BLADE), fl = uOut(h / 20), dv = uIn(uSpan(k, DU_BLADE + 21, DU_SHUT));
  let x = 26 * uOut(a) + 126 * uEase(b), y = 26 * uEase(up) + 26 * uOut(a) + 146 * uEase(b), r = 0.3 * uOut(a) + 0.95 * uEase(b);
  for (const [q, , , , , , dr, dx, dy] of DU_HITS) { const e = k - q; if (e < 0 || e > 40) continue; const g = Math.exp(-e / 5.5); r += dr * (e < 1 ? 0.5 : g); x += dx * (e < 1 ? 0.6 : g); y += dy * (e < 1 ? 0.6 : g); }
  x += 206 * fl; y += 74 * fl; r += 1.5 * fl + 0.02 * h;
  return [lerp(x, DU_LAND, dv), lerp(y, -60, dv), lerp(r, 1.45, dv)];
}
ACT.dark_ult = {
  dur: 680, ult: true, lastSpawn: DU_END - 4, noGrav: true,
  start(F) { F.inv = Math.max(F.inv, 40); F.ultLock = -1; F.ultMiss = false; F.vx = 0; AU.play('dt_cut', { o: F.side }); },
  end(F) { if (F.ultLock < 0 || F.actF - F.ultLock < DU_SHUT) duHush(1, 0.8); holdRelease(F); if (F.y < GROUND) F.vy = 0; },
  run(F, f) {
    const o = F.opp; F.vx = 0;
    if (F.ultLock < 0 && F.y < GROUND) F.y = Math.min(GROUND, F.y + 9);
    if (f <= DU_SN) ultAim(F); if (f === 3) sfx('charge'); if (f === DU_SN) { ultStop(DU_SNSTOP); AU.play('ult_dn', { v: 1.1, duck: 1 }); duHush(0.3, 0.08); }
    if (F.maskT <= 0 && (F.ultMiss ? f === 44 : F.ultLock >= 0 && f - F.ultLock === DU_MOFF)) fxq(() => dkUnmask(F));   // 影子散开，口罩从脸上掉下来（只是样子，不是真的变身）
    if (f >= 14 && f < 36 && F.ultLock < 0 && !F.ultMiss) {
      const rot = o.pose.rot, lie = o.pose.ly > 0.3, y = o.y, r = ultRing(F, 'ushade', F.x + F.face * DU_SX, GROUND - DU_SY, duReach(f), { src: 'shade', dmg: 26, stunT: 80, hitstop: 8 });   // 画出来的圈多大，就多大
      if (r === 'hit') {   // 时间停住：他当时是什么姿势就定在什么姿势（跳到一半就停在半空）
        F.ultLock = f; HELD_POSE.still = lie ? HELD_POSE.slump : clonePose(o.pose); ultGrab(F, o, 'still'); o.heldRot = lie ? 0 : rot; o.y = lie ? GROUND : Math.min(y, GROUND);
        F.uf = F.face; F.ux = clamp(o.x, W / 2 + F.uf * 90 - 190, W / 2 + F.uf * 90 + 190); F.px = F.x; F.uy = o.y; F.ur = o.heldRot; ultStop(DU_LSTOP); AU.play('ult_dg', { v: 0.95, duck: 1.4, dr: 0.16 }); duHush(0.03, 0.5); AU.play('du_stop', { d: 0.06, y: [0.05, 0.03] }); AU.play('du_open', { d: 8 / 60 + 0.02 });   // 口子要在画面中间撕开，太靠墙就往里带一点（换镜头的时候）
      } else if (r) { ultWhiff(F); duHush(1, 0.8); }
    }
    if (f === 36 && F.ultLock < 0 && !F.ultMiss) { ultWhiff(F); duHush(1, 0.8); }
    if (F.ultMiss) { if (f >= 52) F.endAct(); return; }
    if (F.ultLock < 0) return;
    F.inv = Math.max(F.inv, 2);
    const k = f - F.ultLock, d = F.uf; F.vy = 0; F.y = GROUND; F.face = d;
    if (DU_BEAT.includes(k)) { const n = DU_BEAT.indexOf(k); AU.play('ult_dh', { v: 0.34 + 0.05 * n }); if (n < 4) AU.play('du_hb' + (n + 1)); }   // 前四下心跳加一层真鼓皮，手机也听得到；画面上的眼睛跟着同一格鼓（duThump）
    if (k === DU_STARE) { AU.play('ult_dh', { v: 0.95, r: 0.52 }); AU.play('du_wide'); AU.play('du_press', { d: 0.06 }); }
    if (k === DU_STARE + DU_HOLD) AU.play('du_shut');   // 开始合眼；23 格后眼皮碰上，那一声闷响录在里面
    if (k === DU_CUTS[0][0]) duHush(0.4, 0.3);
    if (k === DU_WALK) o.y = F.uy = Math.max(F.uy, GROUND - 130);   // 停得太高的，换镜头时放低一点，后面的走位才对得上
    if (k >= DU_WALK && k < DU_SHUT) {   // 换镜头的那一帧两个人就位，之后他一步一步走过去
      const a = duX(k - 1), b = duX(k); F.x = F.ux + d * b; if (k < DU_CUTS[0][0]) o.x = F.ux;
      const st = DU_STEPS.indexOf(k); if (st >= 0) AU.play('ult_de', { v: 0.42 + 0.07 * st, r: st % 2 ? 0.94 : 1 });
      if (k === DU_DING) AU.play('ult_dq');
    }
    if (k >= DU_CUTS[0][0] && k < DU_SHUT) {
      const D = duDrag(k), u = uEase(uSpan(k, DU_CUTS[0][0], DU_RIP)); if (k < DU_BLADE && !DU_HITS.some(h => k - h[0] >= 0 && k - h[0] < 5) && k > DU_RIP + 10) o.heldPose = 'reach'; if (k === DU_BLADE + 21) o.heldPose = 'limp';
      o.x = clamp(F.ux - d * D[0], ARENA_L, ARENA_R); o.y = lerp(F.uy, GROUND, u) - D[1]; o.heldRot = lerp(F.ur, 0, u) + d * D[2];
    }
    for (const [i, h] of DU_HITS.entries()) if (k === h[0]) {
      const p = h[4]; ultHit(F, o, { src: 'shade', dmg: h[2], vib: Math.round(20 + 50 * p) }); o.heldPose = h[5]; duHurt(o); ultStop(h[1]); if (p > 0.55) ultPunch(W / 2, H / 2, 0.3 * p, i % 2 ? d : -d);
      AU.play(i < DU_CUTS.length ? 'ult_dx' : 'ult_dv', { v: 0.25 + 0.42 * p, r: 1.22 - 0.36 * p + (i % 2 ? 0.05 : 0), duck: 0.2 });
      const n = i - DU_CUTS.length; AU.play(n < 0 ? 'du_c' + (i + 1) : 'du_v' + (n + 1), { d: n < 0 ? 0.05 : 0.06, y: [0.045, 0.03] });   // 刀砍下去的那一下只有主声音，过了才有一点裂声
    }
    if (k === DU_RIP) { ultHit(F, o, { src: 'shade', dmg: 23, up: 2, vib: [60, 20, 90] }); o.heldPose = 'jolt'; duHurt(o); ultStop(DU_RSTOP); ultPunch(W / 2, H / 2, 0.7, d); AU.play('ult_dc', { v: 0.9, duck: 1.6 }); }
    if (k === DU_RIP + 21) AU.play('du_wind');   // 撕完了，碎石才从两边被吸进去
    if (k === DU_LINE + 4) duHush(0.12, 0.12);   // 天要裂开之前：憋住半拍
    if (k === DU_BLADE - 16) duHush(0.12, 0.22);   // 影刀举起来的那半拍：什么声音都没有
    if (k === DU_BLADE) { ultHit(F, o, { src: 'shade', dmg: 118, up: 1.83, heavy: true, vib: [90, 30, 220] }); o.heldPose = 'bow'; duHurt(o); ultStop(DU_BSTOP); ultPunch(W / 2, H / 2, 1, d); AU.play('ult_dk', { v: 1.5, duck: 2 }); AU.play('du_spin', { d: 0.24, y: [0.18, 0.1] }); duHush(0.5, 1.2); }
    if (k === DU_SHUT - DU_PRE) AU.play('ult_d1', { v: 1.2, duck: 1.8 });   // 声音里自带前面那口气，早一点放，重音正好落在砸地那一帧
    if (k === DU_SHUT) {
      ultHit(F, o, { src: 'shade', dmg: 100, up: 2.16, heavy: true, vib: [140, 50, 300] }); o.heldPose = 'flat'; duHurt(o); o.heldRot = d * 1.45; o.x = F.ux - d * DU_LAND; o.y = GROUND + o.sk.hipH - 34; ultStop(DU_SSTOP); ultPunch(W / 2, H * 0.7, 1, d); game.shake = 12; duHush(1, 1); AU.play('du_rub', { d: 0.5, y: [0.3, 0.15] }); AU.play('du_echo', { d: 0.75 });
    }
    if (k === DU_SHUT + 1) {   // 从坑里弹起来：最后一下，可以打死人
      o.heldRot = 0; o.y = GROUND; ultHit(F, o, { src: 'shade', dmg: 20, up: 2, keep: 0, type: 'launch', kb: 5, kbY: -13, dirX: -d, heavy: true }); duHurt(o); if (o.state === 'held') holdRelease(F);
    }
    if (k === DU_SHUT + 1) ultPunch(W / 2, H * 0.7, 0.8, d);
    if (k >= DU_END) F.endAct();
  },
  pose(F, f) {
    if (F.ultLock < 0 || F.ultMiss) return f < 40 ? duSnapPose(f) : dkStand(F, 0);
    const k = f - F.ultLock;
    if (k < DU_WALK) return duMix(duSnapPose(f), duStroll(DU_WALK), uEase(uSpan(k, 18, 40)));   // 打完响指，手慢慢收回兜里
    if (k < DU_BACK) return duStroll(k);
    if (k < DU_SHUT + 18) { const u = uEase((k - DU_BACK - 4) / 20); return P({ lean: lerp(-0.1, -0.03, u), hd: lerp(0.03, 0.15, u), tw: lerp(-0.5, -0.12, u), hx: 5, aF: [lerp(0.95, 0.1, u), lerp(1.05, 0.34, u)], aB: [0.1, 0.3], pk: 1, lF: [0.16, -0.03], lB: [-0.2, -0.02], kn: lerp(0.1, 0.5, u) - 0.26 * uEase(uSpan(k, DU_DING - 13, DU_DING - 5)) * (1 - uOut(uSpan(k, DU_DING - 1, DU_DING + 2))), bob: 1.6 * Math.exp(-Math.max(0, k - DU_DING) / 4) * (k >= DU_DING ? 1 : 0) }); }   // 刀慢慢放下来；收刀前拇指把刀顶开一点，“叮”一声压回去；从撕开到合上一动不动
    return dkStand(F, 0);
  },
  view: {
    hudBack: DU_END - 14,
    clipFoe: (F, k) => duFoeOn(F, k) >= 1 ? -3990 : 0,   // 停住的人画的是褪了色的那张（在 back 里），原来的不画
    hits: [[0, DU_LSTOP, 26, 1, 0, 0.09], [DU_STARE, 0, 17, 0.2, 1, 0.022], [DU_STARE + 24, 0, 5, 0, 1, 0.008], [DU_STARE + 48, 0, 6, 0, 1, 0.01], ...DU_STEPS.map((q, i) => [q, 0, 9 + 3 * i, 0, 1, 0.012]),  ...DU_HITS.map(h => [h[0], h[1], 20 + 40 * h[4], Math.cos(h[3]), Math.sin(h[3]), 0.035 + 0.09 * h[4]]), [DU_RIP, DU_RSTOP, 40, -0.9, -0.5, 0.05], [DU_RIP, DU_RSTOP, 130, 0.4, 0.9, 0.02, DU_BURST], [DU_RIP + 9, 0, 70, -0.5, 0.8, 0], [DU_BLADE, DU_BSTOP, 125, 0.75, 0.65, 0.24], [DU_BLADE, DU_BSTOP, 100, 0.75, 0.65, 0.12, DU_BSTOP], [DU_SHUT, DU_SSTOP, 125, 0.15, 1, 0.26], [DU_SHUT, DU_SSTOP, 110, 0, 1, 0.12, DU_SSTOP], [DU_SHUT + 6, 0, 46, 0.4, 0.8, 0]],
    rumble: k => k < DU_LINE ? 0 : k < DU_RIP ? 1.5 : k < DU_HUSH ? 3.2 : k < DU_BLADE ? 3 * (1 - uSpan(k, DU_HUSH, DU_HUSH + 8)) : k < DU_SHUT ? 6 * (1 - uSpan(k, DU_BLADE, DU_BLADE + 14)) + 13 * uSpan(k, DU_BLADE + 20, DU_SHUT) : 14 * (1 - uSpan(k, DU_SHUT + 8, DU_SHUT + 46)),
    cam(F, k) {
      const o = F.opp, d = F.uf, X = F.ux;
      if (k < DU_WALK) { const u = uSpan(k, 4, DU_WALK); return { x: lerp((F.px + o.x) / 2, o.x - d * 70, uEase(u)), y: lerp(390, 424, u) - Math.max(0, GROUND - 130 - F.uy) * 0.7 * uEase(u), z: lerp(1.02, 1.3, uEase(u)), r: d * 0.022 * uEase(u) }; }
      if (k < DU_RIP) return { x: X + d * uKey(k, [[DU_WALK, -118], [DU_STARE + DU_HOLD, -78], [DU_BACK, 84], [DU_DING + 4, 80], [DU_CUTS[1][0], 34], [DU_LINE, 20], [DU_RIP, 0]]), y: uKey(k, [[DU_WALK, 440], [DU_STARE + DU_HOLD, 446], [DU_BACK, 462], [DU_DING, 474], [DU_CUTS[0][0], 480], [DU_LINE, 462], [DU_RIP, 440]]), z: uKey(k, [[DU_WALK, 1.38], [DU_STARE, 1.42], [DU_STARE + DU_HOLD, 1.58], [DU_BACK, 1.74], [DU_DING, 1.84], [DU_CUTS[0][0], 1.84], [DU_CUTS[4][0], 2.0], [DU_LINE, 1.9], [DU_RIP, 1.62]]), r: d * uKey(k, [[DU_WALK, -0.018], [DU_STARE + DU_HOLD, 0.012], [DU_BACK, 0.012], [DU_CUTS[0][0], 0], [DU_CUTS[2][0], -0.025], [DU_CUTS[4][0], 0.03], [DU_RIP, 0]]) };
      if (k < DU_BLADE) return { x: X + d * uKey(k, [[DU_RIP, -52], [DU_RIP + 40, -86], [DU_HUSH, -104], [DU_BLADE, -112]]), y: uKey(k, [[DU_RIP, 400], [DU_RIP + 16, 358, uOut], [DU_HUSH, 356], [DU_BLADE, 348]]), z: uKey(k, [[DU_RIP, 1.34], [DU_RIP + 12, 1.02, uOut], [DU_RIP + 40, 1.05], [DU_HUSH, 1.24], [DU_BLADE - 3, 1.36], [DU_BLADE, 1.3]]), r: d * uKey(k, [[DU_RIP, -0.03], [DU_RIP + 16, -0.008], [DU_SHADE[3][0], 0.012], [DU_HUSH, -0.012], [DU_BLADE, 0]]) };
      if (k < DU_SHUT) return { x: X + d * uKey(k, [[DU_BLADE, -112], [DU_BLADE + 14, -196, uOut], [DU_BLADE + 22, -190], [DU_SHUT, -110]]), y: uKey(k, [[DU_BLADE, 352], [DU_BLADE + 16, 330], [DU_SHUT, 430]]), z: uKey(k, [[DU_BLADE, 1.34], [DU_BLADE + 14, 1.12, uOut], [DU_BLADE + 24, 1.14], [DU_SHUT, 1.04]]), r: d * uKey(k, [[DU_BLADE, 0.04], [DU_BLADE + 20, -0.05], [DU_SHUT, 0]]) };
      return { x: X + d * uKey(k, [[DU_SHUT, -104], [DU_SHUT + 22, -70], [DU_SHUT + 44, DU_TO - 20], [DU_END - 14, DU_TO - 10], [DU_END, 40]]), y: uKey(k, [[DU_SHUT, 455], [DU_SHUT + 16, 425], [DU_SHUT + 44, 470], [DU_END - 14, 474], [DU_END, 400]]), z: uKey(k, [[DU_SHUT, 1.12], [DU_SHUT + 18, 1.08], [DU_SHUT + 44, 1.72], [DU_END - 14, 1.8], [DU_END, 1.02]]), r: 0 };
    },
    back(ctx, F, k, U) {
      duBack(ctx, F, k, U); duHitFx(ctx, F, k, duClock(k), 0);
    },
    front(ctx, F, k, U) {
      duFront(ctx, F, k, U); duHitFx(ctx, F, k, duClock(k), 1); duStrike(ctx, F, k, U);
    }
  }
};
// 人后面的一层、人前面的一层
function duBack(ctx, F, k, U) {
      const o = F.opp, d = F.uf, t = duClock(k);
      if (k < DU_LINE) {
        const age = uHitAge(k, 0, DU_LSTOP), R = duReach(F.ultLock) + age * 26 + age * age * 3.4;   // 停住的波接着往外推，扫过的地方褪成黑白
        if (k < DU_WALK && R < 1900) { ctx.save(); ctx.beginPath(); duRag(ctx, F.px + d * DU_SX, GROUND - DU_SY, R, age); ctx.clip(); duPic(ctx); ctx.restore(); duRagEdge(ctx, F.px + d * DU_SX, GROUND - DU_SY, R, age, 1 - age / 34); } else if (k < DU_CUTS[0][0]) duPic(ctx); else { duReady(); const L = duRips(F, k, t); duWarp(ctx, F, k, t, duT(F), 0, duGape(k, t), L); duCutDim(ctx, t); duRipDraw(ctx, F, k, t, L, 0); }
      } else if (k < DU_SHUT) { if (k === DU_BLADE && t - DU_TB < 12) { duReady(); duWorld(F); return; } if (k < DU_RIP) duScene(ctx, F, k, t, U); else duLayer(ctx, F, k, t, U); if (k >= DU_BLADE) duSplit(ctx, F, k, t); }   // 剪影定格那几拍后面什么都看不见：省下来，只拍一张世界
      if (k < DU_RIP) {
        if (k > 6 && k < DU_CUTS[0][0]) duSmall(ctx, 0.14, true, U, x => duLord(x, F, k, t));   // 画得很小再放大：边缘自然是糊的
        if (k < DU_LINE) U.screen(() => { const v = k < DU_CUTS[0][0] ? 0.35 * uSpan(k, 6, 24) + 0.5 * uSpan(k, 10, DU_BACK) + 0.25 * duThump(k) + 0.22 * duHeld(k) : 0.5; for (const a of [Math.min(1, v), v - 1]) if (a > 0) { ctx.globalAlpha = a; ctx.drawImage(vignette(), -VX - 20, -20, VW + 40, H + 40); } ctx.globalAlpha = 1; });   // 四边一点点往里压
        duSpot(ctx, F, k); duEyes(ctx, F, k, t); duFrozen(ctx, F, k, t, 0); duCreep(ctx, F, k, t, 0);
        duMotes(ctx, F, k, 0); const g = duFoeOn(F, k); if (g > 0) duFoe(ctx, F, g);
        if (k >= DU_WALK) { duLeak(ctx, F, k, t); duTails(ctx, F, k, t); uRim(ctx, F, '#a47cff', -d * 2.4, -1.4, 0.9); dkSweep(ctx, F); }
        if (k >= DU_CUTS[0][0]) { uRim(ctx, o, '#8a4dff', d * 3, -2, 0.8); uRim(ctx, o, '#efe6ff', -d * 2.2, -1.6, 0.95); }
      } else if (k < DU_SHUT) {
        const g = duFoeOn(F, k), v = uSpan(k, DU_RIP, DU_RIP + 24);
        ctx.save(); ctx.translate(ultJolt(F) * 1, 0); for (const [x, y, c, a] of [[d * 3, -2, '#8a4dff', 0.8], [-d * 2.2, -2, '#e6d8ff', 0.95]]) uRim(ctx, o, c, x, y, a * v); ctx.restore();
        duTails(ctx, F, k, t); uRim(ctx, F, '#7c46f0', -d * 3.4, -2, v); uRim(ctx, F, '#eadcff', -d * 1.7, -1.3, v); if (g > 0) duFoe(ctx, F, g);
      } else duAfter(ctx, F, k, U);
}
function duFront(ctx, F, k, U) {
      const o = F.opp, d = F.uf, t = duClock(k);
      if (k < DU_RIP) {
        const g = duFoeOn(F, k); if (g > 0 && g < 1) duFoe(ctx, F, g);
        duCreep(ctx, F, k, t, 1); if (k >= DU_WALK) dkGlint(ctx, F); duKnifeInk(ctx, F, k, t); duGaze(ctx, F, k); duPassCut(ctx, F, k); duFrozen(ctx, F, k, t, 1); duMotes(ctx, F, k, 1);
        if (k >= DU_DING) { const e = k - DU_DING, q = dkGrip(F), a = d > 0 ? q.a : Math.PI - q.a, s = Math.sin(Math.PI * Math.pow(clamp((e + 2) / 34, 0, 1), 0.45)), x = q.x + Math.cos(a) * 50, y = q.y + Math.sin(a) * 50; if (s > 0.02) { uGlow(ctx, x, y, 60 * s, '206,176,255', 0.9 * s); dkSlit(ctx, x, y, 0.22, 78 * s, 3 * s, s); dkSlit(ctx, x, y, 0.22 + Math.PI / 2, 54 * s, 3 * s, s); } }
      } else if (k < DU_SHUT) {   // 虚空的光把两个人压暗一点，和场景在同一个光里
        const v = uSpan(k, DU_RIP, DU_RIP + 24); uBacklit(ctx, o, '#12062e', 0.13 * v); duKnifeInk(ctx, F, k, t); duNear(ctx, F, k, t, U);
      } else { dkGlint(ctx, F); duKnifeInk(ctx, F, k, t); duAfterFront(ctx, F, k, U); }
}
// 时间停住的时候音乐慢慢退远一点（不停、不断），碎掉时再慢慢回来
function duHush(v, sec) {
  if (FXQ.on) { FXQ.fx.push(() => duHush(v, sec)); return; } const n = AU.mus, c = AU.ctx; if (!n || !c) return;
  const t = c.currentTime, g = n.gain, a = g.value, b = v * AU.volM; g.cancelScheduledValues(t); g.setValueAtTime(a, t); for (let i = 1; i <= 8; i++) g.linearRampToValueAtTime(a + (b - a) * (i / 8) * (i / 8) * (3 - i / 4), t + sec * i / 8);
}
// ---------- 响指：没拿刀的那只手抬起来，停一下，打响；时间从这一下停住 ----------
const DU_SX = 56, DU_SY = 152;   // 指尖在哪（相对他自己）
const duMix = (a, b, u) => { const o = clonePose(a); for (const q of ['lean', 'bob', 'ly', 'rot', 'hd', 'kn', 'pk', 'tw', 'hx']) if (a[q] !== undefined || b[q] !== undefined) o[q] = lerp(a[q] || 0, b[q] || 0, u); for (const q of ['aF', 'aB', 'lF', 'lB']) o[q] = [lerp(a[q][0], b[q][0], u), lerp(a[q][1], b[q][1], u)]; return o; };
function duSnapPose(f) {
  const n = KNIFE.n, up = uEase(uSpan(f, 1, 9)), fl = f >= DU_SN ? Math.exp(-(f - DU_SN) / 5) : 0; return P({ ...n, lean: lerp(-0.1, -0.05, up), hd: lerp(0.08, 0.02, up), tw: lerp(0, -0.55, up), aF: [lerp(1.2, 0.42, up), lerp(1.3, 0.62, up)], aB: [lerp(0.2, 1.42, up) + 0.12 * fl, lerp(0.4, 0.55, up) - (f >= DU_SN ? 0.16 : 0)], pk: 0, kn: 0.2 });
}
const duSnapE = F => { const f = F.actF - 1; return f < DU_SN ? f - DU_SN : f === DU_SN ? DU_SNSTOP - Math.min(DU_SNSTOP, game.hitstop) : DU_SNSTOP + f - DU_SN; };   // 打响以后第几拍（停的那几帧也走）
// 哪种手形：先是拇指压着中指，打响以后中指收进掌心、食指还竖着
function duSnapHand(F) { if (F.actName !== 'dark_ult' || F.state !== 'action') return ''; const f = F.actF - 1; if (F.ultLock >= 0 ? f - F.ultLock > 34 : f < 5 || f > 40) return ''; return f < DU_SN ? 'snap0' : 'snap1'; }
// 打响指之前镜头往手上推，打响那一下最近，波纹推出去时退回来（只改画面）
function duSnapCam(c) {
  for (const F of [game.p1, game.p2]) { if (!F || F.state !== 'action' || F.actName !== 'dark_ult' || F.ultLock >= 0 || F.ultMiss) continue; const f = F.actF - 1, e = duSnapE(F), u = e < DU_SNSTOP ? uEase(uSpan(f, 1, 11)) + (e >= 0 ? 0.16 * Math.exp(-e / 4) + 0.012 * e : 0) : 1.1 * Math.pow(1 - uSpan(e, DU_SNSTOP, DU_SNSTOP + 8), 2); if (u <= 0.01) return; const z = 1 + 0.95 * u, x = clamp(F.x + F.face * 62, W / 2 / z - VX * (1 - 1 / z), W - W / 2 / z + VX * (1 - 1 / z)), y = clamp(GROUND - 152, H / 2 / z, H - H / 2 / z); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-lerp(W / 2, x, Math.min(1, u)), -lerp(H / 2, y, Math.min(1, u))); return; }
}
// 风：衣摆被往口子那边扯，每砍一刀再猛地鼓一下；时停里没有风，只有他自己走路带起来的一点
function duGust(F) {
  if (F.ultLock < 0 || F.ultMiss) return 0; const k = F.actF - F.ultLock, t = duClock(k); if (k < DU_WALK) return 0; if (k < DU_CUTS[0][0]) return -0.35 * uSpan(k, DU_WALK, DU_WALK + 10) * (1 - 0.6 * uSpan(k, DU_BACK, DU_DING)) + 0.12 * Math.sin(k * 0.17);
  const s = k < DU_RIP ? 0.35 : k < DU_SHUT ? 1.15 : 1.1 * Math.exp(-(t - DU_TS) / 40); let g = -s * (0.75 + 0.35 * Math.sin(t * 0.33) + 0.2 * Math.sin(t * 0.79)); for (const h of DU_HITS) { const e = t - DU_AT(h[0]); if (e >= 0 && e < 22) g += (k < DU_RIP ? 1.1 : -0.8) * h[4] * Math.exp(-e / 6) * Math.cos(e * 0.6); } const b = t - DU_TS; if (b >= 0) g += 1.9 * Math.exp(-b / 12) * Math.cos(b * 0.35); return clamp(g, -2.2, 2.2);
}
// 口罩后面拖着的两根影子带子，顺着风飘；小刀上也一直缠着一层流动的影子
function duTails(c, F, k, t) {
  const a = 1 - uSpan(k, DU_MOFF - 6, DU_MOFF + 8); if (a <= 0.02) return; const l0 = headLocal(F, 0.14, 0.62), p = toWorld(F, l0[0], l0[1]), g = duGust(F), d = F.face, N = 12; for (const [i, len, w0, dy] of [[0, 104, 5.4, 0], [1, 78, 4.2, 9]]) { const P0 = [], W = []; for (let j = 0; j <= N; j++) { const q = j / N, wv = Math.sin(t * 0.13 - q * 4.4 + i * 1.9) * (4 + 15 * q) * (0.35 + Math.min(1, Math.abs(g)) * 0.65), dr = 0.45 + 0.5 * Math.min(1, Math.abs(g)); P0.push([p[0] - d * (4 + len * q * dr), p[1] + dy + wv + len * 0.8 * q * q * (1.05 - dr)]); W.push(w0 * (0.55 + 0.7 * Math.sin(Math.PI * Math.min(1, q * 0.8 + 0.15))) * Math.pow(1 - q, 0.35) + 0.2); } duLimb(c, P0, W, i * 5 + 60, a, 0.7); } c.globalAlpha = 1;
}
function duKnifeInk(c, F, k, t) {
  const a = uSpan(k, DU_BACK - 8, DU_BACK + 6) * (1 - uSpan(k, DU_MOFF - 10, DU_MOFF)); if (a <= 0.02) return; const q = dkGrip(F), d = F.face, C = d * Math.cos(q.a), S = Math.sin(q.a), g = duGust(F); c.save(); for (const [e, col, al] of [[1.1, '#9a68ff', 0.6], [0, '#07030f', 0.92]]) { c.fillStyle = col; c.globalAlpha = a * al; c.beginPath(); for (let i = 0; i < (lite() ? 5 : 11); i++) { const h = j => uHash(i * 4.9 + j + 15), T0 = 26 + 22 * h(1), u = (t / T0 + h(2)) % 1, r = 10 + 44 * h(3), l = (9 + 20 * h(4)) * Math.sin(Math.PI * u), X = q.x + C * r + g * 8 * u * d, Y = q.y + S * r - 30 * u, z = (1.1 + 2.2 * h(5)) * Math.sin(Math.PI * u) + e * 0.6; duLeaf(c, X - C * l * 0.6, Y + l * 0.7, X + 4 * Math.sin(u * 6 + i), Y, X + C * l * 0.3 + g * 5 * d, Y - l, z); } c.fill(); } c.restore();
}
// 转身站定、收刀之前：眼里闪过一线冷光
function duGaze(c, F, k) {
  const e = k - (DU_BACK + 4); if (e < 0 || e > 16) return; const l = headLocal(F, 0.66, 0.565), p = toWorld(F, l[0], l[1]), s = Math.sin(Math.PI * Math.pow(e / 16, 0.6)), r = (F.pose.rot || 0); uGlow(c, p[0], p[1], 22 * s, '214,196,255', 0.8 * s); dkSlit(c, p[0], p[1], r + 0.06 * F.face, 32 * s, 1.2 * s, s); dkSlit(c, p[0], p[1], r + Math.PI / 2, 7 * s, 0.9 * s, s);
}
// 插着兜走路：步子跟着走过的距离，脚不打滑；和平时走路一个样子，更慢、更松
function duStroll(k) {
  const o = KNIFE.n, ph = (duX(k) - DU_FROM) / DU_STEP * Math.PI, s = Math.sin(ph), c = Math.cos(ph), e = uSpan(k, DU_BACK - 16, DU_BACK), g = 1 - e;
  return P({ lean: o.lean * 0.75 + 0.02 * c * g, bob: 3 - Math.abs(c) * 3.2, hd: o.hd, tw: o.tw * 0.75 + 0.17 * s * g, hx: o.hx * 0.7, aF: [1.0 - 0.06 * s, o.aF[1]], aB: [0.1, 0.3], pk: 1, lF: [lerp(0.08 + 0.47 * s, 0.16, e), -0.08 - 0.56 * Math.max(0, -c) * g], lB: [lerp(0.08 - 0.47 * s, -0.2, e), -0.08 - 0.56 * Math.max(0, c) * g], kn: o.kn });
}
// 演出里小刀怎么转（dkSpin 会来问）：走路时一直慢慢转；画面碎掉以后，再耍一次平时那套“影子转刀”
const DU_SPIN = { n: 1e9, snap: 1e9, sl: 1e9, open: [0, 1e9], body: [[0, null]] };
function duSpin(F) {
  if (F.state !== 'action' || F.ultLock < 0 || F.ultMiss) return null; const k = Math.max(0, F.actF - F.ultLock), t = k - DU_WALK, n = DU_BACK - DU_WALK + 4;
  if (t >= 0 && t < n) { const a = FL_A - 0.5 + 0.34 * t; return { A: DU_SPIN, t: t + 20, a: t > n - 12 ? lerp(a, FL_A + Math.round((a - FL_A) / TAU) * TAU, uEase((t - n + 12) / 12)) : a, w: clamp((n - t) / 8, 0, 1), open: t < n - 8, sa: a * 0.5, r: 62 * clamp((n - t) / 16, 0, 1) * (1 - 0.35 * duHeld(k)) + 30, sl: 1 }; }
  const u = k - DU_SHUT - 26, A = FLO; if (u >= 0 && u < A.n) return { A, t: u, a: flLerp(A.ang, u), w: clamp(Math.min(u / 6, (A.n - u) / 14), 0, 1), open: u >= A.open[0] && u < A.open[1], sa: flLerp(A.sang, u), r: flLerp(A.rad, u), sl: u < A.sl ? 1 : 0 };
  return null;
}
// ---------- 奥义里是变身的样子（只换外观：口罩、缠手、身上的影子；速度、伤害、招式都不变） ----------
const DU_MF = 7;   // 起手第几帧影子缠到脸上，变成口罩
function maskOn(F) {
  if (F.maskT > 0) return true; if (F.id !== 'dark' || F.state !== 'action' || F.actName !== 'dark_ult' || F.actF < DU_MF) return false;
  return F.ultLock >= 0 ? F.actF - F.ultLock < DU_MOFF : F.actF < 44;
}
// 两头尖的一缕（影子、丝、触手都用它画）：P 三个点，w 最粗处
const duWisp = (c, x0, y0, x1, y1, x2, y2, w) => { const a = Math.atan2(y2 - y0, x2 - x0) + Math.PI / 2, X = Math.cos(a) * w, Y = Math.sin(a) * w; c.moveTo(x0 - X, y0 - Y); c.quadraticCurveTo(x1 - X * 0.8, y1 - Y * 0.8, x2, y2); c.quadraticCurveTo(x1 + X * 0.8, y1 + Y * 0.8, x0 + X, y0 + Y); c.closePath(); };
// 两头都尖的一缕
const duLeaf = (c, x0, y0, x1, y1, x2, y2, w) => { const a = Math.atan2(y2 - y0, x2 - x0) + Math.PI / 2, X = Math.cos(a) * w * 2, Y = Math.sin(a) * w * 2; c.moveTo(x0, y0); c.quadraticCurveTo(x1 - X * 0.5, y1 - Y * 0.5, x2, y2); c.quadraticCurveTo(x1 + X * 0.5, y1 + Y * 0.5, x0, y0); c.closePath(); };
// 影子从脚下一圈圈缠上来，最后盖住脸：t 第几帧（1~16），z = -1 身后、1 身前
function duWrap(c, F, t, z) {
  const g = uOut(clamp(t / DU_MF, 0, 1)), off = clamp((t - DU_MF) / 4, 0, 1), d = F.face; if (off >= 1) return; const h = headWorld(F), H = GROUND - h[1] + 70; c.save(); c.globalAlpha *= 1 - off;
  for (const [e, col] of [[2.4, 'rgba(122,70,255,0.55)'], [0, '#07030f']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 11; i++) { const q = j => uHash(i * 5.7 + j), u = (i + 0.5) / 11, on = clamp((g - u * 0.8) / 0.2, 0, 1); if (on <= 0 || (i % 2 ? 1 : -1) !== z && i % 3) continue; const s = i % 2 ? 1 : -1, y = GROUND - H * u * 0.86, x = lerp(F.x, h[0], u), r = lerp(66, 50, u) * (0.9 + 0.35 * q(1)) * (1 + off * 1.4), a = x - s * r, b = x + s * r * (on * 2 - 1); duLeaf(c, a, y + 14 + 12 * q(2), (a + b) / 2, y + 26 * z * (0.5 + q(3)), b, y - 26 - 18 * q(4), (5 + 9 * q(5)) + e); } c.fill(); }
  if (z > 0) { const f = clamp((t - DU_MF + 4) / 4, 0, 1); if (f > 0) for (const [e, col] of [[2, 'rgba(122,70,255,0.5)'], [0, '#07030f']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 9; i++) { const q = j => uHash(i * 3.3 + j + 40), s = i % 2 ? 1 : -1, y = h[1] + 36 - i * 9 + 8 * q(1), r = 58 + 22 * q(2) + off * 50; duLeaf(c, h[0] - s * r, y + 16 * (q(3) - 0.3), h[0] + s * 6, y + 26, h[0] + s * r * (2 * f - 1), y - 20 * q(4), 7 + 8 * q(5) + e); } c.fill(); } }   // 最后几圈缠在脸上，散开就是口罩
  c.restore();
}
// ---------- 时间停住：压迫感 ----------
const duThump = k => { let a = 0; for (const b of DU_BEAT) for (const [o, m] of [[0, 1], [13, 0.6]]) { const e = k - b - o; if (e >= 0 && e < 24) a = Math.max(a, m * Math.exp(-e / 6)); } return a; };   // 心跳
// 他身后那片比天更黑一点的影子：巨大、低着头，边缘溶在黑暗里，若隐若现，不抢人。没有光边、没有火
function duLordEdge(t, m, n) {   // 半边轮廓的点：从头顶到肩膀到脚下；m 边缘散开多少
  const K0 = [[0, -322], [54, -304], [92, -248], [96, -188], [74, -138], [150, -108], [286, -84], [420, -34], [520, 60], [590, 190], [640, 360]], O = [[], []];
  for (const S of [0, 1]) for (let i = 0; i <= n; i++) {
    const u = i / n * (K0.length - 1), a = Math.min(K0.length - 2, u | 0), f = u - a, g = f * f * (3 - 2 * f), x = lerp(K0[a][0], K0[a + 1][0], lerp(f, g, 0.4)), y = lerp(K0[a][1], K0[a + 1][1], lerp(f, g, 0.4)), w = m * (duVn(i / n * 6 + S * 31, t * 0.016) - 0.3);
    O[S].push([(S ? 1 : -1) * (x + w * 0.6), y - w * 0.9]);
  }
  return O;
}
function duLord(c, F, k, t) {
  const up = uEase(uSpan(k, 8, DU_WALK)), out = uEase(uSpan(k, DU_BACK, DU_CUTS[0][0] - 4)); if (up <= 0.01 || out >= 1) return; const C = ULT_C, d = F.uf, z = (0.98 + 0.1 * uSpan(k, 0, DU_DING)) / C.z, al = up * (1 - out);
  c.save(); c.translate(C.x + (F.ux - C.x) * 0.35 - d * 40, C.y + 8 / C.z); c.scale(d * z, z); c.translate(0, 26 + (1 - up) * 120);
  const G = c.createLinearGradient(0, -330, 0, 330); for (const [q, a] of [[0, 0.5], [0.3, 1], [0.6, 0.7], [0.85, 0]]) G.addColorStop(q, `rgba(3,2,8,${a})`); c.fillStyle = G;
  for (const [m, a] of [[150, 0.18], [100, 0.23], [56, 0.27], [24, 0.3]]) { const E = duLordEdge(t + m, m, 22); c.globalAlpha = a * al; c.beginPath(); duPath(c, E[0], E[1]); c.fill(); }   // 一层比一层散，叠起来边就化开了
  c.restore(); c.globalAlpha = 1;
}
// 光只留给两个人：四周沉下去，地上一小块冷光跟着他走，另一小块照着动不了的对手
function duSpot(c, F, k) {
  const a = uEase(uSpan(k, 8, DU_WALK)) * (1 - uSpan(k, DU_DING + 4, DU_CUTS[0][0])); if (a <= 0) return; const o = F.opp; c.globalAlpha = a * (0.36 + 0.24 * uSpan(k, DU_WALK, DU_DING)); c.fillStyle = '#030208'; c.fillRect(-VX - 400, -400, VW + 800, H + 800); c.globalAlpha = 1;
  for (const [x, m] of [[k < DU_WALK ? F.px : F.x, 1], [o.x, 0.62]]) { uGlow(c, x, GROUND - 118, 200, '196,186,236', 0.13 * a * m); uGlow(c, x, GROUND + 4, 190, '206,196,244', 0.34 * a * m, 0.16); }
}
// 一根影子做的触手：粗细一直在变，底下一线紫的反光、上面一道断断续续的油亮、边上翘起几根细丝。P 点，W 每点半宽
function duLimb(c, P, W, sd, al = 1, hair = 1) {
  const n = P.length - 1; if (n < 2 || al < 0.02) return; const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1, s = x >= 0 ? 1 : -1; return [y / l * s, -x / l * s]; }), at = (i, o) => [P[i][0] + N[i][0] * o, P[i][1] + N[i][1] * o], poly = (f, g) => { c.beginPath(); duPath(c, P.map((_, i) => at(i, f(i))), P.map((_, i) => at(i, g(i)))); c.fill(); };
  c.globalAlpha = al * 0.6; c.fillStyle = '#7d49f5'; poly(i => W[i] * 0.4, i => -W[i] - Math.min(1.5, W[i] * 0.5)); c.globalAlpha = al; c.fillStyle = '#06030d'; poly(i => W[i], i => -W[i]);
  c.globalAlpha = al * 0.85; c.fillStyle = '#2c2050'; poly(i => W[i] * 0.86, i => W[i] * (0.1 + 0.5 * duVn(i * 0.5 + sd, 3))); c.globalAlpha = al * 0.8; c.fillStyle = '#b3a2de'; poly(i => W[i] * 0.7, i => W[i] * (0.7 - 0.52 * Math.pow(duVn(i * 0.62 + sd, 8), 2.2)));
  if (hair && !lite()) { c.fillStyle = '#0a0516'; c.globalAlpha = al * 0.9; c.beginPath(); for (let i = 1; i < n; i += 2) { const h = j => uHash(i * 3.3 + j + sd * 7), s = h(1) < 0.6 ? 1 : -1, p = at(i, W[i] * 0.6 * s), l = (5 + 17 * h(2) * h(2)) * hair, b = s * (0.4 + 0.8 * h(3)), dx = P[Math.min(n, i + 1)][0] - P[i][0], dy = P[Math.min(n, i + 1)][1] - P[i][1], q = Math.hypot(dx, dy) || 1; duWisp(c, p[0], p[1], p[0] + dx / q * l * 0.6 + N[i][0] * l * 0.2 * s, p[1] + dy / q * l * 0.6 + N[i][1] * l * 0.2 * s, p[0] + dx / q * l + N[i][0] * l * b, p[1] + dy / q * l + N[i][1] * l * b, 0.6 + 1.1 * h(4)); } c.fill(); }
}
// 地上：他的影子朝对手流过去，爬到了就绕着腿一圈圈往上缠，越缠越紧（心跳一下，收一下）；z = 0 身后、1 身前
function duCreep(c, F, k, t, z) {
  const o = F.opp, d = F.uf, g = uEase(uSpan(k, 10, DU_WALK - 4)), gone = uOut(uSpan(k, DU_CUTS[0][0], DU_CUTS[0][0] + 10)), al = 1 - gone; if (g <= 0 || gone >= 1) return; const near = k < DU_WALK ? F.px : F.x, y = GROUND + 7, lo = lite(); c.save();
  if (!z) { const R = 30 + 95 * uSpan(k, DU_WALK - 10, DU_DING), on = uSpan(k, DU_WALK - 14, DU_WALK), blob = (x, r0, m, e, sd) => { const n = 34; for (let i = 0; i <= n; i++) { const b = i / n * TAU, r = r0 * (1 + m * (duVn(Math.cos(b) * 2 + sd, Math.sin(b) * 2 + t * 0.03) - 0.4) + 0.22 * m * (duVn(Math.cos(b) * 7 + sd, Math.sin(b) * 7 + t * 0.05) - 0.5)) + e * 2; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * r, y + Math.sin(b) * r * 0.18); } c.closePath(); };
    for (const [e, col, a] of [[5, '#7d49f5', 0.14], [1.3, '#8d5cff', 0.5], [0, '#05020c', 0.96]]) { c.fillStyle = col; c.globalAlpha = al * a; c.beginPath(); for (let i = 0; i < (lo ? 6 : 13); i++) { const h = j => uHash(i * 4.7 + j + 3), x0 = near - 30 + 60 * h(1), v = (h(2) - 0.5) * 24, x2 = lerp(x0, o.x + (h(3) - 0.5) * 120, g * (0.75 + 0.3 * h(4))); duLeaf(c, x0 - d * (30 + 40 * h(6)), y + v * 0.4, lerp(x0, x2, 0.4), y + v + 7 * Math.sin(t * 0.05 + i * 2), x2, y + v * 0.9, 3 + 8 * h(5) * h(5) + e); } blob(near, 62 * g, 0.6, e, 14); if (on > 0) blob(o.x, R * on, 0.8, e, 4); c.fill(); }
    // 影子表面：一道道往对手那边流的暗光
    c.fillStyle = '#4c3b80'; c.beginPath(); for (let i = 0; i < (lo ? 5 : 14); i++) { const h = j => uHash(i * 3.9 + j + 61), q = (t * (0.004 + 0.006 * h(1)) + h(2)) % 1, a = near + (h(3) - 0.5) * 70, b = o.x + (h(4) - 0.5) * 90, x = lerp(a, b, q * g), l = (14 + 40 * h(5)) * Math.sin(Math.PI * q), Y = y + (h(6) - 0.5) * 15; duLeaf(c, x - l, Y, x, Y - 1.5, x + l, Y + 1, 0.4 + 0.9 * h(7)); } c.globalAlpha = al * 0.75 * g; c.fill();
  }
  const up = uKey(k, [[DU_WALK - 8, 0], [DU_STARE, 0.3], [DU_STARE + DU_HOLD, 0.86], [DU_DING - 10, 1]]); if (up > 0) {
    const y0 = Math.min(o.y, GROUND) + 2, sq = 1 - 0.09 * duThump(k) - 0.06 * uSpan(k, DU_BACK, DU_DING) - 0.05 * duHeld(k), J = lo ? 7 : 11; for (const [m, turns, w0, ph, top] of lo ? [[0, 4.2, 7, 0.3, 146]] : [[1, 3.4, 3.6, 2.6, 128], [0, 4.2, 7.4, 0.3, 146]]) {   // 一粗一细两根，交错着绕
      const n = Math.round(turns * J * 2), end = uOut(clamp(up * 1.12 - 0.1 * m, 0, 1)) * n; let P0 = [], W = [], from = 0; const flush = () => { if (P0.length > 2) { if (z) { c.globalAlpha = al * 0.32; c.fillStyle = '#05030b'; c.beginPath(); duPath(c, P0.map((p, i) => [p[0], p[1] + W[i] * 0.4]), P0.map((p, i) => [p[0] + 1, p[1] + W[i] * 2.1 + 2])); c.fill(); } duLimb(c, P0, W, from * 1.7 + m * 9, al * (z ? 1 : 0.95)); } P0 = []; W = []; };
      for (let i = 0; i <= Math.min(n, Math.ceil(end)); i++) { const q = i / n, b = ph + i / J * Math.PI, S = Math.sin(b), front = S > -0.16, back = S < 0.16; if (!(z ? front : back)) { flush(); from = i + 1; continue; } const rx = (31 + 13 * Math.sin(Math.PI * Math.min(1, q * 1.15)) + 2.5 * Math.sin(b * 1.7 + m)) * sq, tail = clamp((end - i) / (J * 0.9), 0, 1); P0.push([o.x + d * 2 + Math.cos(b) * rx * (m ? 1.06 : 1), y0 - top * q + S * 9 + 3 * Math.sin(i * 1.3 + t * 0.05) * (m ? 1 : 0.4)]); W.push(Math.max(0.25, w0 * (0.6 + 0.85 * duVn(i * 0.33 + m * 7, 2)) * Math.pow(tail, 0.6) * (1 - 0.35 * q) * Math.min(1, 0.4 + i / 5))); } flush();
    }
    if (!z) for (let i = 0; i < (lo ? 3 : 6); i++) { const h = j => uHash(i * 5.9 + j + 21), on = uEase(clamp(up * 1.6 - i * 0.1, 0, 1)); if (on <= 0.02) continue; const x = o.x + (i - 2.5) * 27 + 8 * (h(1) - 0.5), H0 = (52 + 66 * h(2)) * on, s = i < 3 ? -1 : 1, P0 = [], W = []; for (let j = 0; j <= 9; j++) { const q = j / 9; P0.push([x + s * (20 * Math.sin(q * 2.6) - 26 * q * q) + 5 * Math.sin(t * 0.05 + i * 1.7 + q * 3) * q, y - H0 * q]); W.push((4.6 + 3 * h(3)) * Math.pow(1 - q, 0.8) * (0.8 + 0.4 * duVn(j * 0.6, i)) + 0.2); } duLimb(c, P0, W, i + 30, al, 0.8); }   // 从地上那滩里立起来的几根，尖头朝着他弯
  }
  c.restore(); c.globalAlpha = 1;
}
// 刀和影子里漏出来的光：从刀口往外一丝丝散，脚下的影子边上一缕缕往上冒
function duLeak(c, F, k, t) {
  const a = uSpan(k, DU_WALK, DU_WALK + 10), lo = lite(), q = dkGrip(F), x = q.x + F.face * Math.cos(q.a) * 26, y = q.y + Math.sin(q.a) * 26, calm = k > DU_DING ? 0.6 : 1; c.save(); uGlow(c, x, y, 105, '150,104,255', 0.42 * a * calm); c.globalCompositeOperation = 'lighter';
  for (const [m, col, al] of [[0, '#8a5cff', 0.2], [1, '#d6c4ff', 0.17]]) { c.fillStyle = col; c.globalAlpha = al * a * calm * 0.6; c.beginPath(); for (let i = m; i < (lo ? 8 : 20); i += 2) { const h = j => uHash(i * 5.1 + j + 9), b = h(1) * TAU + t * 0.006 * (h(2) - 0.5), r0 = 18 + 34 * h(3), l = (40 + 110 * h(4) * h(4)) * (0.8 + 0.2 * Math.sin(t * 0.09 + i)), C = Math.cos(b), S = Math.sin(b); duLeaf(c, x + C * r0, y + S * r0, x + C * (r0 + l * 0.35), y + S * (r0 + l * 0.35), x + C * (r0 + l), y + S * (r0 + l), 1 + 5 * h(5)); } c.fill(); }
  c.globalCompositeOperation = 'source-over'; for (const [e, col, al] of [[1.4, '#8d5cff', 0.5], [0, '#07030f', 0.85]]) { c.fillStyle = col; c.globalAlpha = al * a; c.beginPath(); for (let i = 0; i < (lo ? 5 : 11); i++) { const h = j => uHash(i * 7.3 + j + 77), T0 = 46 + 40 * h(1), u = (t / T0 + h(2)) % 1, X = F.x - F.uf * 8 + (h(3) - 0.5) * 104, Y = GROUND + 4 - 128 * u * (0.5 + 0.7 * h(4)), l = (18 + 34 * h(5)) * Math.sin(Math.PI * u), sw = 9 * Math.sin(u * 5 + i + t * 0.02); duLeaf(c, X - sw, Y + l, X + sw * 1.6, Y, X - sw * 0.4 - F.uf * 9 * u, Y - l, (1.6 + 3.4 * h(6)) * Math.sin(Math.PI * u) + e * 0.7); } c.fill(); }
  c.restore(); c.globalAlpha = 1;
}
// 碰到的那一瞬炸出来的东西：碎石、火星、灯笼烧剩的灰、玻璃、灰尘，远的小而暗、近的大而糊。飞到一半就定住，收刀以后才一下子散开
function duFrozen(c, F, k, t, z) {
  const a = uHitAge(k, 0, DU_LSTOP), g = uOut(Math.min(1, a / 9)), e = t - DU_AT(DU_CUTS[0][0]); if (e > 12) return; const x0 = F.ux, y0 = F.uy - 130, L = lite(), al = 1 - clamp(e / 12, 0, 1), go = e > 0 ? e * 26 : 0, je = k - DU_STARE, jt = je >= 0 && je < DU_HOLD ? 5 * Math.exp(-je / 4) + 1.1 + 1.6 * duThump(k) : 0, off = (x, r) => z && (Math.abs(x - x0) < r || Math.abs(x - F.x) < r - 12); c.save();
  const pos = (h, r0, r1) => { const b = h(1) * TAU, r = (r0 + r1 * h(2)) * g + go; return [x0 + Math.cos(b) * r * 1.25 + jt * Math.sin(k * 2.3 + h(9) * 9), y0 + Math.sin(b) * r * 0.82 + jt * Math.cos(k * 2.9 + h(8) * 9), b]; };
  for (let i = z; i < (L ? 12 : 30); i += 2) { const h = j => uHash(i * 6.7 + j + 14), [x, y] = pos(h, 120, 300), q = h(3) * h(3) * h(3), s = (0.05 + 0.4 * q) * (z ? 1.25 : 1); if (y > GROUND + 6 || off(x, 95)) continue; if (i % 5 === 0 && !L) duGlass(c, i, x, y, s * 0.6 + 0.06, h(4) * TAU + a * 0.0015, 0.6 + 0.3 * h(5), al); else { duRub(c, i, x, y, s, h(4) * TAU + a * 0.0012, al, z ? 0 : 0.32 * (1 - q)); if (!L && s > 0.1) for (let j = 0; j < 4; j++) { const b = h(j + 20) * TAU, r = s * 80 * (0.8 + 0.8 * h(j + 30)); duRub(c, i + j, x + Math.cos(b) * r, y + Math.sin(b) * r, s * (0.1 + 0.2 * h(j + 40)), b * 3, al, 0.15); } } }   // 大块旁边都带着刚崩下来的小渣
  if (!z && !L) { c.fillStyle = '#d9d4e6'; for (const g0 of [0.5, 0.24]) { c.globalAlpha = al * g0; c.beginPath(); for (let i = g0 > 0.4 ? 0 : 1; i < 110; i += 2) { const h = j => uHash(i * 2.3 + j + 91), [x, y] = pos(h, 40, 470), s = 0.4 + 1.1 * h(3) * h(3); if (y > GROUND) continue; c.moveTo(x + s, y); c.arc(x, y, s, 0, TAU); } c.fill(); } }   // 灰尘
  for (let i = z; i < (L ? 8 : 26); i += 2) { const h = j => uHash(i * 4.3 + j + 55), [x, y] = pos(h, 90, 380), s = (3 + 6.5 * h(3) * h(3)) * (z ? 1.5 : 1), b = h(4) * TAU, f = 0.25 + 0.75 * h(5); if (y > GROUND || off(x, 90)) continue; c.save(); c.translate(x, y); c.rotate(b + 0.05 * Math.sin(t * 0.02 + i)); c.scale(1, f); c.globalAlpha = al * (0.55 + 0.4 * h(6)); c.fillStyle = ['#2b2833', '#4d4959', '#191620'][i % 3]; c.beginPath(); for (let j = 0; j < 7; j++) { const w = j / 7 * TAU, r = s * (0.55 + 0.7 * h(j + 10)); c[j ? 'lineTo' : 'moveTo'](Math.cos(w) * r * 1.5, Math.sin(w) * r); } c.closePath(); c.fill(); c.globalAlpha *= 0.7; c.fillStyle = '#a9a1bd'; c.beginPath(); duLeaf(c, -s * 1.2, -s * 0.2, 0, -s * 0.75, s * 1.1, -s * 0.1, s * 0.07); c.fill(); c.restore(); }   // 灯笼纸烧剩的灰片，卷着边
  c.globalCompositeOperation = 'lighter'; for (const [col, k0, q0] of [['#8a56ff', 2.4, 0.42], ['#f6f0ff', 1, 0.95]]) { c.fillStyle = col; c.globalAlpha = al * q0; c.beginPath(); for (let i = z; i < (L ? 18 : 56); i += 2) { const h = j => uHash(i * 3.1 + j + 33), b = h(1) * TAU, r = (60 + 330 * h(2)) * g + go * 1.4, x = x0 + Math.cos(b) * r * 1.2, y = y0 + Math.sin(b) * r * 0.85, l = i % 7 < 2 ? 9 + 40 * h(3) * h(3) : 1.6 + 5 * h(3), b2 = b + (h(5) - 0.5) * 0.7, w = (i % 7 < 2 ? 0.5 + 1.1 * h(4) : 0.6 + 1.2 * h(4) * h(4)) * k0; if (y > GROUND + 4 || off(x, 80)) continue; duLeaf(c, x - Math.cos(b2) * l * 0.4, y - Math.sin(b2) * l * 0.4, x + Math.cos(b2) * l * 0.4, y + Math.sin(b2) * l * 0.4, x + Math.cos(b2) * l, y + Math.sin(b2) * l, w); } c.fill(); }   // 火星：多半是一小点，少数拖着长尾
  c.globalCompositeOperation = 'source-over'; if (z && !L && DU_IM.far) { const C = ULT_C; for (let i = 0; i < 5; i++) { const h = j => uHash(i * 9.7 + j + 5), s = i % 2 ? 1 : -1, x = C.x + (s * (330 + 130 * h(1)) - (C.x - F.ux) * 0.9) / C.z, y = C.y + (h(2) - 0.35) * 420 / C.z, r = (60 + 90 * h(3)) / C.z; if (Math.abs(x - x0) < 150 || Math.abs(x - F.x) < 150) continue; c.save(); c.globalAlpha = al * 0.85 * g; c.translate(x, y); c.rotate(h(4) * 6); c.drawImage(DU_IM.far[i % 3], -r, -r, r * 2, r * 2); c.restore(); } }   // 贴着镜头的几块，失焦的
  c.restore();
}
// 走过去的时候其实已经在砍了：每一刀只看得见一根头发细的白线，一闪就没
function duPassCut(c, F, k) {
  const o = F.opp, d = F.uf, x = F.ux, y = F.uy - 112; c.save(); c.globalCompositeOperation = 'lighter';
  DU_PASS.forEach((q, i) => { const e = k - q; if (e < 0 || k >= DU_CUTS[0][0]) return; const h = DU_CUTS[i], a = d > 0 ? h[3] : Math.PI - h[3], L = 210 + 260 * h[4], u = uOut((e + 1) / 3), C = Math.cos(a), S = Math.sin(a), v = Math.exp(-e / 5); c.fillStyle = '#ffffff'; for (const [w, al] of [[0.9 + 1.9 * v, 0.1 + 0.9 * v], [7 * v, 0.3 * v]]) { if (al < 0.02) continue; c.globalAlpha = al; if (w > 3) c.fillStyle = '#8a56ff'; c.beginPath(); const p = [x - C * L * 0.5, y - S * L * 0.5], q2 = [p[0] + C * L * u, p[1] + S * L * u], m = [(p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2]; c.moveTo(p[0], p[1]); c.lineTo(m[0] - S * w, m[1] + C * w); c.lineTo(q2[0], q2[1]); c.lineTo(m[0] + S * w, m[1] - C * w); c.closePath(); c.fill(); } });
  c.restore();
}
// ---------- 玻璃一样的空间碎片：里面还映着原来那个有颜色的世界 ----------
function duGlassBake(i) {
  const c = document.createElement('canvas'); c.width = c.height = 150; const x = c.getContext('2d'), h = j => uHash(i * 7.3 + j + 5), n = 4 + (i % 3), B = getBg(game.stage, K).bg, T = [], lg = 0.4 + 0.45 * h(1); for (let j = 0; j < n; j++) { const a = (j + 0.6 * (h(j + 10) - 0.5)) / n * TAU, r = 66 * (0.72 + 0.28 * h(j + 20)); T.push([75 + Math.cos(a) * r, 75 + Math.sin(a) * r * lg]); }
  const path = () => { x.beginPath(); T.forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); }; x.save(); path(); x.clip(); const w = B.c.width * 0.3; x.drawImage(B.c, B.c.width * (0.04 + 0.64 * h(2)), B.c.height * (0.3 + 0.12 * h(3)), w, w, 0, 0, 150, 150); x.fillStyle = 'rgba(44,16,110,0.42)'; x.fillRect(0, 0, 150, 150);
  x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(20, 20, 130, 130), m = 0.25 + 0.4 * h(4); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(m, 'rgba(255,255,255,0.08)'); g.addColorStop(m + 0.03, 'rgba(255,255,255,0.62)'); g.addColorStop(m + 0.13, 'rgba(230,214,255,0.4)'); g.addColorStop(m + 0.15, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0.12)'); x.fillStyle = g; x.fillRect(0, 0, 150, 150); x.restore();
  path(); x.lineJoin = 'round'; x.strokeStyle = 'rgba(150,100,255,0.55)'; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#f4eeff'; x.lineWidth = 1.6; x.stroke(); return c;
}
// f：翻到哪一面了（0 侧面、1 正面）；转到正对着光的时候闪一下
const duGlass = (c, i, x, y, s, r, f, a = 1) => { const m = DU_IM.gl && DU_IM.gl[i % 6]; if (!m || a <= 0.01 || s < 0.02) return; const q = Math.abs(f) < 0.08 ? 0.08 : f; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(r); c.scale(s * q, s); c.drawImage(m, -75, -75); if (Math.abs(f) > 0.94 && s > 0.16) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * (Math.abs(f) - 0.94) * 14; c.drawImage(m, -75, -75); } c.restore(); };
// ---------- 天上那只巨眼：响指一打、时间停住，天就裂开一条缝，慢慢张开一半；猛地一瞪，盯着对手瞪住一秒多；再暗下来合上，他这才动刀 ----------
const duHeld = k => uSpan(k, DU_STARE, DU_STARE + 3) * (1 - uSpan(k, DU_STARE + DU_HOLD - 2, DU_STARE + DU_HOLD + 10));   // 正瞪着
const duEyeQ = (k, t = duClock(k)) => {   // o 张多开、s 瞳孔缩多小、b 多亮、scar 合上以后剩的那条痕
  const S = DU_STARE, e = k - S, h = DU_HOLD; if (t < DU_EYE0 || e > h + 46) return { o: 0, s: 0, b: 0, scar: 0 }; const u = uSpan(t, DU_EYE0 + 5, S + DU_LSTOP - 4);
  let o = 0.54 * Math.pow(uEase(u), 0.95) + 0.012 * Math.sin(k * 0.42) * u; if (e > -4 && e < 0) o -= 0.13 * (e + 4) / 4;
  if (e >= 0) o = e < 3 ? lerp(0.4, 1.07, uOut((e + 1) / 3)) : e < h ? 1 + 0.07 * Math.exp(-(e - 2) / 2.5) + 0.035 * uSpan(e, 8, h) + 0.022 * duThump(k) : uKey(e, [[h, 1.035], [h + 10, 0.55], [h + 23, 0]]);
  return { o: Math.max(0, o), s: e < 0 ? 0.12 * u : e < h ? uOut((e + 1) / 3) - 0.07 * duThump(k) : 1 - 0.5 * uSpan(e, h, h + 16), b: e < 0 ? 0.3 + 0.28 * u : e < h ? lerp(1, 0.86, uSpan(e, 4, 22)) : lerp(0.86, 0.3, uOut((e - h) / 14)), scar: Math.max(uSpan(t, DU_EYE0, DU_EYE0 + 8) * (1 - uSpan(o, 0.05, 0.2)), uSpan(e, h + 14, h + 23) * (1 - uSpan(e, h + 26, h + 45))) };
};
// 虹膜：几百根粗细长短都不一样的丝从瞳孔边放射出去，中间一圈不规则的浅边、一个个凹下去的小坑，最外面一圈发黑。只画一次
let DU_IRIS = null;
function duIris() {
  if (DU_IRIS) return DU_IRIS; const S = 640, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = 300, h = (i, j) => uHash(i * 5.17 + j * 1.3 + 4); x.translate(S / 2, S / 2); x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip();
  let g = x.createRadialGradient(0, 0, R * 0.1, 0, 0, R); for (const [q, col] of [[0, '#b9aeca'], [0.3, '#8f82aa'], [0.5, '#5d5080'], [0.78, '#352a58'], [0.93, '#150e2a'], [1, '#07040f']]) g.addColorStop(q, col); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2);
  const ray = (i, r0, r1, w, col, al, wob) => { const a0 = h(i, 1) * TAU, n = 9, L = [], Q = []; for (let j = 0; j <= n; j++) { const q = j / n, r = lerp(r0, r1, q), a = a0 + wob * (duVn(q * 3 + i * 0.7, i * 0.31) - 0.5) + 0.03 * Math.sin(q * 5 + i), z = w * Math.sin(Math.PI * Math.min(1, q * 0.92 + 0.08)) / 2; L.push([Math.cos(a) * r - Math.sin(a) * z, Math.sin(a) * r + Math.cos(a) * z]); Q.push([Math.cos(a) * r + Math.sin(a) * z, Math.sin(a) * r - Math.cos(a) * z]); } x.globalAlpha = al; x.fillStyle = col; x.beginPath(); duPath(x, L, Q); x.fill(); };
  for (let i = 0; i < 260; i++) ray(i, R * (0.12 + 0.3 * h(i, 2)), R * (0.62 + 0.36 * h(i, 3)), 2 + 9 * h(i, 4) * h(i, 4), h(i, 5) < 0.55 ? '#120a26' : '#241a42', 0.25 + 0.4 * h(i, 6), 0.22);
  for (let i = 300; i < 700; i++) ray(i, R * (0.14 + 0.34 * h(i, 2)), R * (0.42 + 0.5 * h(i, 3)), 0.8 + 3.4 * h(i, 4) * h(i, 4), ['#cfc6e2', '#a598c8', '#e9e2f2', '#8a7ab6'][i % 4], 0.14 + 0.5 * h(i, 6) * h(i, 6), 0.26);
  for (let i = 0; i < 34; i++) { const a = (i + 0.8 * h(i, 11)) / 34 * TAU, r = R * (0.4 + 0.3 * h(i, 12)), l = R * (0.05 + 0.11 * h(i, 13)), w = R * (0.012 + 0.024 * h(i, 14)); x.save(); x.rotate(a); x.translate(r, 0); x.globalAlpha = 0.4 + 0.35 * h(i, 15); x.fillStyle = '#0b0618'; x.beginPath(); duLeaf(x, -l, 0, 0, w * 0.6, l, 0, w); x.fill(); x.globalAlpha = 0.35; x.fillStyle = '#d6cdea'; x.beginPath(); duLeaf(x, -l * 0.9, w, 0, w * 1.5, l * 0.8, w * 0.6, w * 0.16); x.fill(); x.restore(); }   // 凹坑：一边暗、一边有一线亮
  x.fillStyle = '#e4dcef'; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + 0.04 * h(i, 21), r = R * (0.31 + 0.07 * duVn(Math.cos(a) * 4 + 9, Math.sin(a) * 4 + 9)); x.globalAlpha = 0.1 + 0.4 * h(i, 22) * h(i, 22); x.save(); x.rotate(a); x.beginPath(); duLeaf(x, r - 13 * h(i, 23), -5, r, 0, r + 20 * h(i, 24), 6 * (h(i, 25) - 0.5), 1.6 + 2.4 * h(i, 26)); x.fill(); x.restore(); }
  x.globalAlpha = 1; for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, r = R * (0.99 - 0.12 * h(i, 31)); x.save(); x.rotate(a); x.globalAlpha = 0.5; x.fillStyle = '#05030c'; x.beginPath(); x.ellipse(r, 0, R * (0.05 + 0.1 * h(i, 32)), 5 + 5 * h(i, 33), 0, 0, TAU); x.fill(); x.restore(); }
  x.restore(); return (DU_IRIS = c);
}
// 眼皮就是裂开的天：上下两条毛边，两头收尖
function duLids(W0, H0, o) {
  const n = lite() ? 40 : 84, A = [], B = []; for (let i = 0; i <= n; i++) { const q = i / n, v = q * 2 - 1, e = 1 - v * v, j = (m, z) => duVn(q * m + 3, z) - 0.5, r = H0 * 0.15 * Math.pow(e, 0.5) * Math.min(1, 0.25 + o * 1.5), wv = 7 * j(5, 21) * Math.pow(e, 0.4);
    A.push([v * W0, wv - H0 * Math.pow(e, 0.86) * (1 + 0.1 * v) * o + r * (j(9, 4) + 0.7 * j(26, 5) + 0.4 * j(61, 6)) * 2]); B.push([v * W0, wv + H0 * 0.86 * Math.pow(e, 1.05) * o + r * (j(9, 8) + 0.7 * j(26, 9) + 0.4 * j(61, 10)) * 2]); if (B[i][1] < A[i][1] + 0.8) B[i][1] = A[i][1] + 0.8; }
  return [A, B];
}
function duEyes(c, F, k, t) {
  const q = duEyeQ(k); if (q.o <= 0.004 && q.scar <= 0.01) return; const C = ULT_C, d = F.uf, z = 1 / C.z, O = F.opp, L = lite(), e = k - DU_STARE, W0 = 436, H0 = 116, y0 = -226, x0 = clamp((F.ux - C.x) * 0.5 * d / z, -60, 60) + 10;
  c.save(); c.translate(C.x, C.y); c.scale(d * z, z); const sh = e >= 0 && e < 10 ? 3.4 * Math.exp(-e / 3) : e > 0 && e < DU_HOLD ? 0.55 : 0, dn = e < 0 ? 0 : 13 * uEase(uSpan(e, 4, DU_HOLD)) * (1 - uSpan(e, DU_HOLD, DU_HOLD + 20)); c.translate(x0 + sh * Math.sin(k * 2.1), y0 + dn + sh * Math.cos(k * 2.7));   // 瞪着的时候一点点往下压
  const tx = (O.x - C.x) * d / z - x0, ty = (O.y - 130 - C.y) / z - y0, l = Math.hypot(tx, ty) || 1, lx = tx / Math.max(l, 260), ly = ty / Math.max(l, 200), [A, B] = duLids(W0, H0, q.o), n = A.length - 1, in1 = Math.min(1, q.o * 5);
  if (q.o > 0.004) {
    c.save(); c.scale(1.2, 0.5); uGlow(c, 0, 0, 560, '3,1,9', 0.85 * in1); c.restore();
    // 天的厚度：一层层翻开的边，再是断面上一个个小面
    for (const [g, col, a] of L ? [[14, '#140e22', 0.95]] : [[30, '#08050f', 0.6], [17, '#130d20', 0.92], [8, '#241c38', 0.9]]) { c.globalAlpha = a * in1; c.fillStyle = col; c.beginPath(); duPath(c, A.map((p, i) => [p[0] * (1 + g / 800), p[1] - g * (0.25 + 1.3 * duVn(i * 0.33, 3)) * Math.pow(q.o, 0.6)]), B.map((p, i) => [p[0] * (1 + g / 800), p[1] + g * (0.25 + 1.1 * duVn(i * 0.33, 8)) * Math.pow(q.o, 0.6)])); c.fill(); }
    if (!L) for (const [m, col] of [[0, '#3a2e58'], [1, '#0b0716'], [2, '#574882']]) { c.globalAlpha = in1 * (0.35 + 0.5 * q.b); c.fillStyle = col; c.beginPath(); for (const S of [0, 1]) for (let i = 2 + m; i < n - 3; i += 3) { const P1 = S ? B : A, h = j => uHash(i * 3.7 + j + S * 60), p = P1[i], r = P1[Math.min(n, i + 1 + Math.floor(2 * h(1)))], g = (3 + 11 * h(2)) * Math.pow(q.o, 0.6) * (S ? 1 : -1); c.moveTo(p[0], p[1]); c.lineTo(r[0], r[1]); c.lineTo(lerp(p[0], r[0], h(3)) + 4 * (h(4) - 0.5), p[1] + g); c.closePath(); } c.fill(); }
    // 眼球
    const R = H0 * 1.06, jj = e > 6 && e < DU_HOLD ? Math.floor((e - 6) / 13) : -1, jq = i => i < 0 ? 0 : uHash(i * 7.7 + 3) - 0.5, ju = uOut(clamp((e - 6 - jj * 13) / 3, 0, 1)), X = lx * (W0 - R) * 0.42 + 9 * lerp(jq(jj - 1), jq(jj), ju), Y = 4 + ly * H0 * 0.12 + 5 * lerp(jq(jj + 40), jq(jj + 41), ju) * (jj < 0 ? 0 : 1);   // 眼珠盯着对手，隔一会儿轻轻一跳
    c.save(); c.globalAlpha = 1; c.beginPath(); duPath(c, A, B); c.fillStyle = '#06040c'; c.fill(); c.clip();
    let g = c.createRadialGradient(X, Y, R * 0.8, X, Y, W0 * 0.98); g.addColorStop(0, '#6d667e'); g.addColorStop(0.28, '#474056'); g.addColorStop(0.65, '#1d1829'); g.addColorStop(1, '#06040b'); c.fillStyle = g; c.fillRect(-W0, -H0 * 1.5, W0 * 2, H0 * 3);
    c.lineCap = 'round'; for (const [col, a, sd, m] of [['#0d0818', 0.6, 0, L ? 12 : 34], ['#7a6c98', 0.22, 50, L ? 0 : 26]]) { c.strokeStyle = col; c.globalAlpha = a; for (let i = 0; i < m; i++) { const h = j => uHash(i * 4.3 + j + 27 + sd), S = i % 2 ? 1 : -1; let x = S * W0 * (0.97 - 0.14 * h(1)), y = (h(2) - 0.5) * H0 * 1.1, b = 0; const st = W0 * (0.03 + 0.045 * h(3)), pt = [[x, y]]; for (let j = 0; j < 8; j++) { b = b * 0.5 + (h(j + 10) - 0.5) * 0.9; x -= S * st * Math.cos(b); y += st * Math.sin(b); pt.push([x, y]); } c.lineWidth = 0.5 + 1.7 * h(4) * h(4); c.beginPath(); pt.forEach((p, j) => c[j ? 'lineTo' : 'moveTo'](p[0], p[1])); if (h(5) < 0.55) { const p = pt[4]; c.moveTo(p[0], p[1]); c.lineTo(p[0] - S * st, p[1] + st * 0.7 * (h(6) - 0.5)); c.lineTo(p[0] - S * st * 2.2, p[1] + st * 1.6 * (h(7) - 0.5)); } c.stroke(); } }   // 血丝：从眼角爬过来，会分叉
    c.globalAlpha = 1; c.save(); c.translate(X, Y); c.scale(1 - 0.08 * Math.abs(lx), 1); uGlow(c, 0, 0, R * 1.22, '4,2,10', 0.85); c.save(); c.rotate(0.05 * q.s); c.drawImage(duIris(), -R * 320 / 300, -R * 320 / 300, R * 640 / 300, R * 640 / 300); c.restore();
    g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, 'rgba(4,2,12,0.88)'); g.addColorStop(0.42, 'rgba(4,2,12,0.34)'); g.addColorStop(0.72, 'rgba(110,92,170,0)'); g.addColorStop(1, 'rgba(160,142,214,0.2)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    // 瞳孔：平时松着，一瞪缩成一根线；边上一圈虹膜被扯紧的细褶
    const w = R * lerp(0.4, 0.045, q.s), hh = R * lerp(0.6, 0.84, q.s), pu = (w, h) => { c.beginPath(); c.moveTo(0, -h); c.bezierCurveTo(w * 1.25, -h * 0.35, w * 1.25, h * 0.35, 0, h); c.bezierCurveTo(-w * 1.25, h * 0.35, -w * 1.25, -h * 0.35, 0, -h); c.fill(); };
    if (!L) { c.fillStyle = '#0a0518'; c.globalAlpha = 0.5; c.beginPath(); for (let i = 0; i < 44; i++) { const h = j => uHash(i * 2.9 + j + 7), S = i % 2 ? 1 : -1, v = (i + h(1)) / 44 * 2 - 1, x1 = S * w * 0.9 * Math.sqrt(1 - v * v), le = R * (0.1 + 0.22 * h(2)); duLeaf(c, x1, v * hh, x1 + S * le * 0.5, v * hh * 1.03, x1 + S * le, v * hh * 1.08 + 5 * (h(3) - 0.5), 0.8 + 1.2 * h(4)); } c.fill(); c.globalAlpha = 1; }
    c.fillStyle = 'rgba(3,1,8,0.32)'; pu(w * 2.2 + R * 0.05, hh * 1.07); c.fillStyle = 'rgba(3,1,8,0.5)'; pu(w * 1.5 + R * 0.022, hh * 1.03); c.fillStyle = '#010003'; pu(w, hh);
    const im = DU_FOEIM.get(F); if (im && !L) { c.save(); c.beginPath(); c.arc(0, 0, R * 0.9, 0, TAU); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2 + 0.12 * q.s; c.scale(d, 1); c.drawImage(im.I, -R * 0.36, -R * 0.12, R * 0.72, R * 0.74); c.restore(); } c.restore();   // 眼里映着动不了的对手
    // 眼皮压下来的影子，一层层很软
    const m0 = L ? 5 : 12; c.fillStyle = '#030108'; for (let i = 0; i < m0; i++) { const u = (i + 0.5) / m0; c.globalAlpha = L ? 0.3 : 0.16; c.beginPath(); duPath(c, A.map(p => [p[0], p[1] - H0]), A.map((p, j) => { const v = j / n * 2 - 1; return [p[0], lerp(p[1], -H0 * 0.92 * Math.pow(Math.max(0, 1 - v * v), 0.8) * q.o, u) + H0 * (0.04 + 0.62 * u) * Math.min(1, q.o + 0.12)]; })); c.fill(); }
    // 湿的反光：眼睛越张开，反光越往上滑；下眼皮上积着一线水
    const up = 0.42 * (1 - Math.min(1, q.o)), br = q.b; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ddd4ee'; for (const [x, y, le, wd, a] of [[-0.44, -0.2, 0.3, 0.07, 0.42], [-0.34, -0.1, 0.2, 0.026, 0.3], [-0.56, 0.16, 0.08, 0.03, 0.22], [0.36, 0.34, 0.13, 0.026, 0.26], [0.45, 0.24, 0.05, 0.02, 0.2]]) { c.globalAlpha = a * br; c.beginPath(); const px = X + R * (x + up * 0.25), py = Y + R * (y + up); duLeaf(c, px - R * le * 0.35, py + R * le, px - R * 0.1 + R * 0.06, py, px + R * le * 0.8, py - R * le * 0.75, R * wd); c.fill(); }
    c.fillStyle = '#a99ac8'; c.globalAlpha = 0.4 * br; c.beginPath(); duPath(c, B.map((p, i) => [p[0], p[1] - H0 * (0.012 + 0.08 * Math.pow(duVn(i * 0.35 + 3, 4 + t * 0.004), 2)) * Math.min(1, q.o * 2)]), B.map(p => [p[0], p[1] - 1])); c.fill();
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.86 * (1 - br); c.fillStyle = '#05030c'; c.fillRect(-W0, -H0 * 1.5, W0 * 2, H0 * 3); c.restore();   // 不瞪的时候整只眼都沉在暗里
    // 上眼皮边上一线暗光；剥下来的碎屑
    c.globalAlpha = (0.2 + 0.4 * br) * in1; c.fillStyle = '#8b7bb4'; c.beginPath(); duPath(c, A.map((p, i) => [p[0], p[1] - 0.3 - 2 * Math.pow(duVn(i * 0.4, 13), 2)]), A.map(p => [p[0], p[1] + 0.4])); c.fill();
    for (const [m, col] of [[0, '#120c20'], [1, '#6f6196']]) { c.fillStyle = col; c.globalAlpha = 0.9 * in1; c.beginPath(); for (let i = m; i < (L ? 12 : 44); i += 2) { const h = j => uHash(i * 5.3 + j + 5), T0 = 50 + 60 * h(1), u = (t / T0 + h(2)) % 1, P1 = h(3) < 0.62 ? A : B, p = P1[4 + Math.floor(h(4 + Math.floor(t / T0 + h(2)) * 0.3) * (n - 8))], s = (1 + 3.6 * h(5) * h(5)) * (1 - 0.6 * u) * Math.min(1, u * 8), b = h(6) * 6 + u * 5, X1 = p[0] + 14 * (h(7) - 0.5) * u, Y1 = p[1] + 4 + 74 * u * u; c.moveTo(X1 + Math.cos(b) * s, Y1 + Math.sin(b) * s); c.lineTo(X1 + Math.cos(b + 2.2) * s * 0.8, Y1 + Math.sin(b + 2.2) * s * 0.8); c.lineTo(X1 + Math.cos(b + 4) * s, Y1 + Math.sin(b + 4) * s); c.closePath(); } c.fill(); }
  }
  // 从眼角和边上裂出去的缝：跟着张开一点点爬出去，合上时退回来
  const cr = clamp(q.o * 1.7, 0, 1), sc = Math.max(cr, q.scar); for (const [col, o, a] of [['#7d6fa4', 1, 0.34], ['#030108', 0, 0.95]]) { c.fillStyle = col; c.globalAlpha = a * sc; c.beginPath(); for (let i = 0; i < (L ? 8 : 20); i++) { const h = j => uHash(i * 6.1 + j + 8), end = i < 6, S = i % 2 ? 1 : -1, P1 = i % 4 < 2 ? A : B, p = end ? P1[S > 0 ? n : 0] : P1[Math.floor(n * (0.1 + 0.8 * h(1)))]; let b = end ? (S > 0 ? 0 : Math.PI) + (h(2) - 0.5) * 1.1 : (P1 === A ? -1 : 1) * Math.PI / 2 + (h(2) - 0.5) * 1.5, x = p[0], y = p[1]; const g = (end ? 170 : 26 + 66 * h(3)) * cr, w = (end ? 4 : 1.6 + 1.6 * h(4)) * Math.min(1, cr * 2), Q = [[x, y]]; if (g < 3) continue; for (let e = 0; e < 8; e++) { b += (h(e + 10) - 0.5) * 1.1; x += Math.cos(b) * g / 8; y += Math.sin(b) * g / 8; Q.push([x, y]); } Q.forEach((e, m) => c[m ? 'lineTo' : 'moveTo'](e[0] + o, e[1] - w * (1 - m / 8) + o)); for (let m = 8; m >= 0; m--) c.lineTo(Q[m][0] + o, Q[m][1] + w * (1 - m / 8) + o); c.closePath(); } c.fill(); }
  if (q.scar > 0.01) { const g = uSpan(t, DU_EYE0, DU_EYE0 + 14); for (const [w, col, a] of [[5, '#030108', 0.8], [1.1, '#9d8cc6', 0.5]]) { c.globalAlpha = a * q.scar; c.fillStyle = col; c.beginPath(); duPath(c, A.map((p, i) => [p[0] * g, p[1] - w * (0.15 + duVn(i * 0.5, w)) * Math.sin(Math.PI * i / n)]), A.map((p, i) => [p[0] * g, p[1] + w * (0.15 + duVn(i * 0.6, w + 4)) * Math.sin(Math.PI * i / n)])); c.fill(); } }   // 合上以后只剩淡淡一条痕
  c.restore(); c.globalAlpha = 1;
}
// ---------- 停住的人：褪了色的一张，只画一次 ----------
const duFoeOn = (F, k) => { if (k >= DU_CUTS[0][0]) return 0; const age = uHitAge(k, 0, DU_LSTOP); return clamp((age - 4) / 7, 0, 1); };
const DU_FOEIM = new WeakMap();
function duFoe(c, F, a) {
  const o = F.opp; let m = DU_FOEIM.get(F); const key = F.actSerial + '|' + F.ultLock + '|' + game.round;
  if (!m || m.key !== key) {
    const s = Math.min(2.1, 1.75 * K), w = 420, h = 430, I = document.createElement('canvas'); I.width = Math.round(w * s); I.height = Math.round(h * s); const x = I.getContext('2d'), T = Object.assign(dkSnap(o), { bulkT: o.bulkT, boxT: o.boxT, hurtT: 0 }), put = y => { y.setTransform(s, 0, 0, s, (w / 2 - o.x) * s, (h - 40 - o.y) * s); drawFighter(y, T, null); };
    put(x); const J = document.createElement('canvas'); J.width = I.width; J.height = I.height; J.getContext('2d').drawImage(I, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#000'; x.fillRect(0, 0, I.width, I.height); x.globalCompositeOperation = 'overlay'; x.fillStyle = 'rgba(90,84,120,0.35)'; x.fillRect(0, 0, I.width, I.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(J, 0, 0);
    const y = J.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#e9e6f2'; y.fillRect(0, 0, J.width, J.height); x.globalCompositeOperation = 'destination-over'; x.drawImage(J, -F.uf * 2 * s, -1.6 * s);   // 一圈浅边
    m = { key, I, w, h }; DU_FOEIM.set(F, m);
  }
  const k = ultK(F), sh = k < DU_BEAT[0] ? 0 : 0.5 + 0.5 * uSpan(k, DU_WALK, DU_DING) + 1.3 * duHeld(k);   // 动不了，只有整个人在微微发抖
  c.save(); c.globalAlpha = a; c.translate(o.x + sh * Math.sin(k * 2.3) * (0.6 + 0.4 * Math.sin(k * 0.71)), o.y + sh * 0.4 * Math.sin(k * 3.1)); c.drawImage(m.I, -m.w / 2, -m.h + 40, m.w, m.h); c.restore();
}
// ---------- 画法 ----------
// 停住的波：一圈很薄的亮边，后面跟着两道更淡的
function duWave(c, x, y, R, a) { if (a <= 0.01) return; c.save(); c.globalCompositeOperation = 'lighter'; for (const [dr, w, al, col] of [[0, 16, 0.22, DKV], [0, 6, 0.5, '190,160,255'], [0, 1.8, 1, '250,246,255'], [-26, 2.4, 0.4, '190,160,255'], [-60, 1.6, 0.24, '190,160,255']]) { if (R + dr < 4) continue; c.globalAlpha = a * al; c.strokeStyle = `rgb(${col})`; c.lineWidth = w; c.beginPath(); c.arc(x, y, R + dr, 0, TAU); c.stroke(); } c.restore(); }
// ---------- 提前做好的图：黑白的场景、三张虚空的星云、一把碎块（开场特写那两秒里一帧做一点，演出时只贴图） ----------
let DU_IM = { key: '' }; const DU_NB = { im: [], row: 0 }, DU_NS = [[512, 320], [576, 576], [320, 320]], DU_NW = [5.12, 4.16, 3.2];
const DU_PT = (() => { const T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = uHash(i * 1.37 + 3); return T; })();
const duVn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (p, q) => DU_PT[(p * 73 + q * 1259 + ((p * q) & 31) * 7) & 4095], A = h(xi, yi), B = h(xi + 1, yi), C = h(xi, yi + 1), D = h(xi + 1, yi + 1); return A + (B - A) * u + (C - A + (A - B - C + D) * u) * v; };
const duFb = (x, y, n) => { let s = 0, a = 0.5, m = 0; for (let i = 0; i < n; i++) { s += a * duVn(x, y); m += a; a *= 0.52; const t = x * 1.62 - y * 1.18 + 7.3; y = x * 1.18 + y * 1.62 + 3.1; x = t; } return s / m; };
function duWarm() {   // 做了一点就返回 true
  const L = getBg(game.stage, K), key = L.bg.c; if (DU_IM.key !== key) DU_IM = { key, rb: [] };
  if (!DU_IM.pic) { DU_IM.pic = duBake(L); return true; }
  if (DU_IM.rb.length < 9) { DU_IM.rb.push(duChunk(DU_IM.rb.length)); return true; }
  if (!DU_IM.far) { DU_IM.far = [0, 3, 5].map(i => { const s = document.createElement('canvas'); s.width = s.height = 18; const y = s.getContext('2d'); y.drawImage(DU_IM.rb[i], 2, 2, 14, 14); const o = document.createElement('canvas'); o.width = o.height = 96; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, 96, 96); return o; }); return true; }
  if ((DU_IM.gl ||= []).length < 6) { DU_IM.gl.push(duGlassBake(DU_IM.gl.length)); return true; }
  if (DU_NB.im.length < 3) { duNebula(); return true; }
  return false;
}
function duBake(L) {
  const B = L.bg, N = L.near, p = B.pad, s = Math.min(K, 1.25), c = document.createElement('canvas'), w = W + p * 2, h = H + 30 + p * 2; c.width = Math.round(w * s); c.height = Math.round(h * s); c.pad = p; c.w = w; c.h = h;
  const x = c.getContext('2d'); x.setTransform(s, 0, 0, s, p * s, p * s); x.drawImage(B.c, -p, B.y0 - p, w, B.y1 - B.y0 + p * 2); x.drawImage(N.c, -N.pad, N.y0 - N.pad, W + N.pad * 2, N.y1 - N.y0 + N.pad * 2);
  const f = (op, col) => { x.globalCompositeOperation = op; x.fillStyle = col; x.fillRect(-p, -p, w, h); };
  f('saturation', '#000'); f('multiply', '#e4e2ea'); f('overlay', 'rgba(70,64,92,0.42)'); x.globalCompositeOperation = 'source-over'; return c;
}
const duReady = () => { while (!DU_IM.pic || DU_NB.im.length < 3 || DU_IM.key !== getBg(game.stage, K).bg.c) if (!duWarm()) break; return DU_IM.pic; };
const duPic = c => { while (!DU_IM.pic || DU_IM.key !== getBg(game.stage, K).bg.c) duWarm(); const m = DU_IM.pic; c.drawImage(m, -m.pad, -m.pad, m.w, m.h); };
// 星云：噪声一层拧着一层（域扭曲），亮的地方是一缕一缕的丝。0 铺满的底、1 往中心旋进去的、2 挡在前面的黑尘。一次算几行
function duNebula() {
  const n = DU_NB.im.length, [w, h] = DU_NS[n]; if (!DU_NB.c) { DU_NB.c = document.createElement('canvas'); DU_NB.c.width = w; DU_NB.c.height = h; DU_NB.row = 0; }
  const x = DU_NB.c.getContext('2d'), rows = Math.min(Math.round(11000 / w), h - DU_NB.row), sc = w / DU_NW[n], D = x.createImageData(w, rows), P0 = D.data;
  for (let j = 0; j < rows; j++) for (let i = 0; i < w; i++) {
    let X = (i - w / 2) / sc, Y = (j + DU_NB.row - h / 2) / sc, r = 0, k = 1; const q = (j * w + i) * 4;
    if (n) { r = Math.hypot(X, Y) + 1e-3; const a = Math.atan2(Y, X) + (n === 1 ? 2.3 : 1.7) * Math.log(r + 0.12), R = r * 1.25; X = Math.cos(a) * R + 9 * n; Y = Math.sin(a) * R + 4 * n; const e = clamp((DU_NW[n] / 2 - r) / 0.9, 0, 1), c = clamp((r - 0.1) / 0.5, 0, 1); k = e * e * (3 - 2 * e) * c; }
    const a = duFb(X * 1.5 + 11, Y * 1.5 + 3, 3), b = duFb(X * 1.5 + 2, Y * 1.5 + 17, 3), v = duFb(X * 1.7 + 3.4 * a, Y * 1.7 + 3.4 * b, n === 1 ? 6 : 5);
    if (n === 2) { P0[q] = 5; P0[q + 1] = 2; P0[q + 2] = 14; P0[q + 3] = 255 * k * clamp((v - 0.47) * 6, 0, 0.94); continue; }
    const d = clamp((v - 0.36) * 2.6, 0, 1), f = Math.pow(1 - Math.abs(2 * duFb(X * (n ? 1.5 : 2.3) + 2.6 * b, Y * (n ? 1.5 : 2.3) + 2.6 * v, n === 1 ? 5 : 4) - 1), n ? 7 : 8) * clamp((v - 0.38) * 4, 0, 1), g = d * d * d, hue = clamp((a - 0.42) * 4, 0, 1);
    P0[q] = 5 + 60 * d + 78 * g + 175 * f + 46 * hue * g; P0[q + 1] = 2 + 16 * d + 40 * g + 140 * f; P0[q + 2] = 14 + 112 * d + 120 * g + 170 * f - 26 * hue * g; P0[q + 3] = n ? 255 * k * clamp(d * 1.3 + f * 1.6, 0, 1) : 255;
  }
  x.putImageData(D, 0, DU_NB.row); DU_NB.row += rows; if (DU_NB.row >= h) {   // 抹匀一点点：放大以后丝是顺的，不起毛粒
    const o = document.createElement('canvas'); o.width = w; o.height = h; const y = o.getContext('2d'); [[-0.8, -0.8], [0.8, 0.8], [0.8, -0.8], [-0.8, 0.8]].forEach((q, i) => { y.globalAlpha = 1 / (i + 1); y.drawImage(DU_NB.c, q[0], q[1]); }); DU_NB.im.push(o); DU_NB.c = null;
  }
}
// 从场景里扯下来的一块：不规则的石板，正面是原来的画面，侧面有厚度，断口毛糙、一边被虚空照亮
function duChunk(i) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), h = j => uHash(i * 9.1 + j), n = 9 + (i % 4), T = [], long = 0.45 + 0.5 * h(1), tilt = h(2) * TAU, m = DU_IM.pic; x.scale(1.6, 1.6);
  for (let j = 0; j < n; j++) { const a = (j + 0.7 * (h(j + 10) - 0.5)) / n * TAU, r = 54 * (0.62 + 0.42 * h(j + 30)), X = Math.cos(a) * r, Y = Math.sin(a) * r * long; T.push([80 + X * Math.cos(tilt) - Y * Math.sin(tilt), 70 + X * Math.sin(tilt) + Y * Math.cos(tilt)]); }
  const path = (dx, dy) => { x.beginPath(); T.forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy)); x.closePath(); }, dx = 8 * (h(3) - 0.5), dy = 11 + 10 * h(4);
  for (let j = 0; j < n; j++) { const p = T[j], q = T[(j + 1) % n], s = 0.1 + 0.9 * Math.pow(clamp((p[0] - q[0]) / 60 + 0.4, 0, 1), 1.5); x.fillStyle = uMix([10, 5, 22], [104, 84, 150], s * 0.8); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.lineTo(q[0] + dx + 3 * (h(j) - 0.5), q[1] + dy * (0.7 + 0.5 * h(j + 50))); x.lineTo(p[0] + dx, p[1] + dy * (0.7 + 0.5 * h(j + 49))); x.closePath(); x.fill(); }
  x.save(); path(0, 0); x.clip(); const w = m.width * 0.09, low = i % 3 !== 0; x.drawImage(m, m.width * (0.15 + 0.66 * h(5)), m.height * (low ? 0.8 : 0.3 + 0.3 * h(6)), w, w, 10, 6, 140, 132); x.globalCompositeOperation = 'multiply'; const g = x.createLinearGradient(30, 20, 130, 120); g.addColorStop(0, '#d9cff2'); g.addColorStop(1, '#4a3c72'); x.fillStyle = g; x.fillRect(0, 0, 160, 160); x.globalCompositeOperation = 'source-over';
  x.strokeStyle = 'rgba(8,4,18,0.8)'; for (let j = 0; j < 4; j++) { x.lineWidth = 0.7 + 1.4 * h(j + 70); x.beginPath(); let X = 80 + 60 * (h(j + 71) - 0.5), Y = 70 + 40 * (h(j + 72) - 0.5); x.moveTo(X, Y); for (let e = 0; e < 5; e++) { X += 26 * (h(j * 7 + e + 80) - 0.5) + 9 * Math.cos(j * 2); Y += 22 * (h(j * 7 + e + 90) - 0.5) + 7 * Math.sin(j * 2); x.lineTo(X, Y); } x.stroke(); } x.restore();
  for (let j = 0; j < n; j++) { const p = T[j], q = T[(j + 1) % n], s = clamp((q[0] - p[0]) / 50 + 0.2, 0, 1); if (s < 0.2) continue; x.strokeStyle = `rgba(222,204,255,${0.85 * s})`; x.lineWidth = 0.5 + 1.8 * s * h(j + 100); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
  return c;
}
// ---------- 口子：形状 ----------
// 画面用的钟：顿帧的时候 k 不走，它照走，虚空里的东西不会停
const duClock = k => { let t = k; for (const [q, s] of DU_STOPS) t += k > q ? s : k === q ? uHitAge(k, q, s) : 0; return t; };
const DU_TA = 0.4, DU_U0 = -720, DU_U1 = 960, DU_C = 96;   // 口子的斜度；从他背后（u 小）撕到对手那头的天上（u 大）；最深处在 u = DU_C
const duT = F => { const d = F.uf, c = Math.cos(DU_TA), s = Math.sin(DU_TA); return { x: F.ux - d * 96, y: GROUND - 318, tx: -d * c, ty: -s, nx: -d * s, ny: c }; };
const duW = (T, u, v) => [T.x + T.tx * u + T.nx * v, T.y + T.ty * u + T.ny * v], duUV = (T, x, y) => { x -= T.x; y -= T.y; return [x * T.tx + y * T.ty, x * T.nx + y * T.ny]; };
const duIn = (c, T) => c.transform(T.tx, T.ty, T.nx, T.ny, T.x, T.y);
const duMid = u => { const s = (u - DU_U0) / (DU_U1 - DU_U0); return 34 * Math.sin(s * 3.3 + 0.3) - 16 + (duVn(u * 0.011 + 5, 1) - 0.5) * 60 + (duVn(u * 0.034 + 8, 2) - 0.5) * 30; };
// 开口有多大：先是一条贯穿整个画面的细缝，憋住一口气（DU_BURST 拍），然后猛地往两边扯开、弹两下；之后慢慢越撕越大；影刀斩过，整个世界都没了；最后猛地合上
function duGape(k, t) {
  const tr = k < DU_RIP ? 0 : t - DU_TR, e = k < DU_BLADE ? -1 : t - DU_TB, q = uSpan(k, DU_SHUT - 17, DU_SHUT - 2), sh = 1 - q * q * (3 - 2 * q) * (0.4 + 0.6 * q);
  return { tr, p: uKey(tr, [[0, 0.1], [6, 1.25, uOut]]), g: uKey(tr, [[0, 0.03], [DU_BURST, 0.05], [DU_BURST + 7, 0.86, uOut], [DU_BURST + 14, 0.78], [DU_BURST + 40, 0.92], [128, 1.04]]) * sh, all: e < 0 ? 0 : q > 0 ? Math.pow(1 - q, 1.6) : 1, sh };
}
function duWidth(u, G) {   // u 处的半宽
  const s = (u - DU_U0) / (DU_U1 - DU_U0); let w = 0;
  if (s > 0 && s < 1) { const a = clamp((G.p - s) / 0.2, 0, 1), b = Math.max(0, G.tr - DU_BURST - 5 - 10 * Math.abs(s - 0.47)); w = (0.36 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.9)), 0.6) + 0.74 * Math.exp(-Math.pow((s - 0.48) / 0.24, 2)) * uSpan(s, 0, 0.12) * uSpan(1 - s, 0, 0.12)) * (0.78 + 0.44 * duVn(s * 4.2 + 2, 3)) * uOut(a) * (1 + 0.16 * Math.exp(-b / 11) * Math.sin(b * 0.62)) * G.g * 272; }
  if (G.all <= 0) return w; const x = G.all, e = Math.min(u - lerp(DU_U0, -1500, x), lerp(DU_U1, 1700, x) - u);   // 两头永远是尖的
  return w + x * 1150 * lerp(Math.pow(clamp(e / 420, 0, 1), 0.7), 1, clamp((x - 0.9) * 10, 0, 1));
}
// 一边的断口：几层粗细不同的噪声，加上朝外的尖口和朝里没撕干净的尖茬。噪声跟着开口的大小走，所以越撕形状越不一样，不是同一张形状放大
let DU_E = { id: '' };
function duEdge(F, k, t) {
  const id = k + '|' + t + '|' + lite(); if (DU_E.id === id) return DU_E; const G = duGape(k, t), x = G.all, n = lite() ? 76 : 136, a = lerp(DU_U0, -1500, x), b = lerp(DU_U1, 1700, x), A = [], B = [], q = G.g * 1.5;
  for (let i = 0; i <= n; i++) {
    const u = lerp(a, b, clamp((i + (i > 0 && i < n ? 0.8 * (uHash(i * 3.1) - 0.5) : 0)) / n, 0, 1)), w = duWidth(u, G), m = duMid(u) * clamp(w / 50, 0.12, 1), W0 = Math.min(w, 70 + 0.32 * w);
    for (const S of [0, 1]) {
      const o = S * 40, sp = Math.pow(1 - Math.abs(2 * duVn(u * 0.031 + o, 9 + q * 0.5) - 1), 9), fl = Math.pow(1 - Math.abs(2 * duVn(u * 0.024 + o + 77, 5 + q * 0.35) - 1), 7);
      const hi = W0 * 0.42 * sp, lo = W0 * 0.5 * fl, r = w * (0.9 + 0.5 * (duVn(u * 0.012 + o, q) - 0.5)) + W0 * (0.3 * (duVn(u * 0.041 + o, q * 1.6) - 0.5) + 0.13 * (duVn(u * 0.13 + o, q * 2.2) - 0.5)) + hi - lo + (w > 4 ? 1.5 * Math.sin(t * 0.55 + u * 0.3 + S) : 0);
      (S ? B : A).push([u + (hi * 0.85 + lo * 0.7) * (S ? 1 : -1), m + (S ? 1 : -1) * (w < 1 ? 1.3 : Math.max(0.6, r))]);
    }
  }
  return (DU_E = { id, G, A, B, n });
}
const duPath = (c, A, B) => { c.moveTo(A[0][0], A[0][1]); for (let i = 1; i < A.length; i++) c.lineTo(A[i][0], A[i][1]); for (let i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); };
// ---------- 背景：被吸着弯过去 ----------
// 每个格点往口子的方向挪：越靠近断口挪得越多，画面在边上被拉长；再加一圈圈往里走的波纹
function duWarp(c, F, k, t, T, amt, G, RP = []) {
  const m = DU_IM.pic, M = c.getTransform(), C = ULT_C, cs = lite() ? 100 : k < DU_RIP ? 66 : 76, x0 = Math.floor((C.x - (W / 2 + VX) / C.z) / cs - 1.5) * cs, y0 = Math.floor((C.y - H / 2 / C.z) / cs - 1.5) * cs, nx = Math.ceil((W + VX * 2) / C.z / cs) + 4, ny = Math.ceil(H / C.z / cs) + 4, P0 = [], IN = [], s = m.width / m.w;
  duPic(c);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * cs, y = y0 + j * cs, [u, v0] = duUV(T, x, y), lim = clamp(u, DU_U0 + 40, DU_U1 - 40), v = v0 - duMid(u) * 0.6, w = duWidth(u, G) * 0.8, off = u - lim, D = Math.hypot(off, Math.max(0, Math.abs(v) - w)), f = Math.exp(-D / (120 + 80 * amt)), pull = Math.min(Math.abs(v) * 0.86, amt * 150 * f), rip = amt * 7 * Math.sin(D * 0.062 + t * 0.34) * Math.exp(-D / 210) * clamp(D / 40, 0, 1);
    IN.push(Math.abs(v0 - duMid(u)) < w * 0.55); const du = -(u - DU_C) * 0.16 * amt * f - Math.sign(v) * amt * 74 * f * Math.exp(-Math.abs(u - DU_C) / 260) - off * 0.4 * amt * f, dv = -Math.sign(v) * (pull + rip); const o = [T.tx * du + T.nx * dv, T.ty * du + T.ny * dv]; if (RP.length) duRipPull(RP, x, y, o); P0.push(o[0], o[1]);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const g = j * (nx + 1) + i; if (IN[g] && IN[g + 1] && IN[g + nx + 1] && IN[g + nx + 2]) continue;   // 整格都在口子里，看不见
    const a = g * 2, b = a + (nx + 1) * 2, q = [P0[a], P0[a + 1], P0[a + 2], P0[a + 3], P0[b], P0[b + 1], P0[b + 2], P0[b + 3]]; let mx = 0; for (const e of q) mx = Math.max(mx, Math.abs(e)); if (mx < 0.35) continue;
    const X = x0 + i * cs, Y = y0 + j * cs; if (X < -m.pad || Y < -m.pad || X + cs > m.w - m.pad || Y + cs > m.h - m.pad) continue;
    const ax = 1 + (q[2] - q[0] + q[6] - q[4]) / 2 / cs, ay = (q[3] - q[1] + q[7] - q[5]) / 2 / cs, bx = (q[4] - q[0] + q[6] - q[2]) / 2 / cs, by = 1 + (q[5] - q[1] + q[7] - q[3]) / 2 / cs, h = cs / 2, ex = X + h + (q[0] + q[2] + q[4] + q[6]) / 4, ey = Y + h + (q[1] + q[3] + q[5] + q[7]) / 4;
    c.setTransform(M.a * ax + M.c * ay, M.b * ax + M.d * ay, M.a * bx + M.c * by, M.b * bx + M.d * by, M.a * ex + M.c * ey + M.e, M.b * ex + M.d * ey + M.f); c.drawImage(m, (X + m.pad - 1) * s, (Y + m.pad - 1) * s, (cs + 2) * s, (cs + 2) * s, -h - 1, -h - 1, cs + 2, cs + 2);
  }
  c.setTransform(M);
}
// ---------- 虚空 ----------
// 从远到近：几乎不动的底、三圈往中心旋着退远的星云、挡在前面的黑尘、星星、深处的影刀、飘着的残骸。镜头一动，每层跟的多少不一样
function duVoid(c, F, k, t, T, G) {
  const [A, B, C] = DU_NB.im, cu = duUV(T, ULT_C.x, ULT_C.y), L = lite(), at = p => [DU_C + (cu[0] - 40) * p, (cu[1] - 20) * p], full = G.all;
  c.fillStyle = '#030109'; c.fillRect(-1800, -1400, 3600, 2800); c.globalAlpha = 0.5 + 0.4 * full; { const p = at(0.8); c.save(); c.translate(p[0], p[1]); c.rotate(-0.3 + t * 0.0005); c.drawImage(A, -900, -562, 1800, 1125); c.restore(); }
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (L ? 2 : 3); i++) { const N = L ? 2 : 3, q = (t * 0.0042 + i / N) % 1, s = 5.4 * Math.pow(0.16, q), p = at(0.3 + 0.45 * q); c.save(); c.globalAlpha = Math.sin(Math.PI * q) * (0.72 + 0.23 * full); c.translate(p[0], p[1]); c.rotate(i * 2.1 + t * 0.004 + q * 1.4); c.scale(s, s * 0.8); c.drawImage(B, -208, -208, 416, 416); c.restore(); }
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < (L ? 1 : 2); i++) { const q = (t * 0.0066 + i / 2 + 0.2) % 1, s = 7 * Math.pow(0.16, q), p = at(0.1 + 0.4 * q); c.save(); c.globalAlpha = Math.sin(Math.PI * q) * 0.9; c.translate(p[0], p[1]); c.rotate(1 + i * 2.7 + t * 0.006 + q * 1.8); c.scale(s, s * 0.75); c.drawImage(C, -160, -160); c.restore(); }
  if (full < 0.05 || !L) duStreams(c, t, at(0.42), full);
  // 星：远的是点，近的被拉成短线往中心掉
  c.globalCompositeOperation = 'lighter'; const n = L || duBusy(t) ? 50 : 126, p0 = at(0.6); for (let g = 0; g < 6; g++) { c.fillStyle = ['#ffffff', '#cbb4ff', '#8f7bff'][g % 3]; c.globalAlpha = g < 3 ? 0.9 : 0.42; c.beginPath(); for (let i = g; i < n; i += 6) { const h = j => uHash(i * 3.3 + j), z = h(1), q = (h(2) + t * (0.0012 + 0.006 * z * z)) % 1, r = 900 * Math.pow(1 - q, 1.6) + 8, a = h(3) * TAU + q * 1.5, x = p0[0] + Math.cos(a) * r, y = p0[1] + Math.sin(a) * r * 0.75, l = 1 + 26 * z * z * z * (1 - q), w = (0.5 + 1.5 * h(4) * h(4)) * Math.min(1, q * 8, (1 - q) * 5), X = Math.cos(a) * l, Y = Math.sin(a) * l * 0.75; c.moveTo(x - Y / l * w, y + X / l * w); c.lineTo(x + X, y + Y); c.lineTo(x + Y / l * w, y - X / l * w); c.lineTo(x - X * 0.3, y - Y * 0.3); c.closePath(); } c.fill(); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  { const p = at(0.82), a = on2(t); uGlow(c, p[0], p[1], 420, '124,64,255', 0.55 * a, 0.7); uGlow(c, p[0], p[1], 120, '232,214,255', 0.95 * a, 0.75); if (!L) { c.globalCompositeOperation = 'lighter'; c.fillStyle = '#cdb6ff'; c.globalAlpha = 0.16 * a; c.beginPath(); for (let i = 0; i < 12; i++) { const h = j => uHash(i * 3.9 + j + 12), b = (i + h(1)) / 12 * TAU + t * 0.003, r = 260 + 420 * h(2), w = 0.02 + 0.045 * h(3); c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.cos(b - w) * r, p[1] + Math.sin(b - w) * r * 0.7); c.lineTo(p[0] + Math.cos(b + w) * r, p[1] + Math.sin(b + w) * r * 0.7); c.closePath(); } c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }   // 最深处有一点光，一束束照出来
  duBladeAt(c, F, k, t, at);
  // 残骸：一块块飘着，近的大、慢慢转
  const m = L ? 5 : 15; for (let i = 0; i < m; i++) { const h = j => uHash(i * 5.9 + j + 60), z = 0.12 + 0.88 * h(1) * h(1), p = at(0.7 - 0.9 * z), a = h(2) * TAU + t * (0.0012 + 0.002 * z), r = (90 + 420 * h(3)) * (0.7 + 0.8 * full) * (0.5 + z); const X = p[0] + Math.cos(a) * r * 1.35, Y = p[1] + Math.sin(a) * r * 0.7; if (i % 2 && z > 0.2) duGlass(c, i, X, Y, 0.06 + 0.34 * z * z, h(4) * TAU + t * 0.012 * (h(5) - 0.5), Math.cos(t * (0.02 + 0.03 * h(6)) + i), 0.35 + 0.65 * z); else duRub(c, i, X, Y, 0.07 + 0.5 * z * z, h(4) * TAU + t * 0.006 * (h(5) - 0.5), 1, 0.72 * (1 - z)); }
}
// 顺着旋涡往中心流的一根根细流：先是几条宽的暗带把旋臂分开，再是中间一层紫的，最上面一层很细的亮丝。每根都沿同一条螺线走
function duStreams(c, t, p, full) {
  const lo = lite() || duBusy(t), sp = 2.3; for (const [m, n, col, al, w0, op] of [[0, lo ? 4 : 7, '#04010c', 0.6, 34, 'source-over'], [1, lo ? 10 : 24, '#7c46ea', 0.42, 6.5, 'lighter'], [2, lo ? 12 : 40, '#e8dcff', 0.62, 1.5, 'lighter']]) {
    c.globalCompositeOperation = op; c.fillStyle = col; c.globalAlpha = al * (0.75 + 0.25 * full); c.beginPath();
    for (let i = 0; i < n; i++) { const h = j => uHash(i * 3.9 + j + m * 37 + 5), q = (t * (0.0014 + 0.003 * h(1)) * (1 + m * 0.5) + h(2)) % 1, rA = (900 - 200 * m) * Math.pow(1 - q, 1.7) + 26, rB = rA * (m ? 0.35 + 0.3 * h(3) : 0.3), a0 = h(4) * TAU + t * 0.0035, k = Math.min(1, q * 6, (1 - q) * 7), A = [], B = [], N = m === 2 ? 9 : 12; if (k < 0.05) continue;
      for (let j = 0; j <= N; j++) { const u = j / N, r = lerp(rA, rB, u), b = a0 - sp * Math.log(r / 300), w = w0 * (0.35 + 1.1 * h(5) * h(5)) * Math.sin(Math.PI * Math.pow(u, 0.75)) * Math.pow(r / 420, 0.7) * k, C = Math.cos(b), S = Math.sin(b); A.push([p[0] + C * (r + w), p[1] + S * (r + w) * 0.8]); B.push([p[0] + C * (r - w), p[1] + S * (r - w) * 0.8]); }
      duPath(c, A, B); } c.fill(); }
  // 近处：几粒失焦的大尘
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (!lo && DU_IM.far) for (let i = 0; i < 6; i++) { const h = j => uHash(i * 8.3 + j + 17), q = (t * 0.004 + h(1)) % 1, r = 620 * Math.pow(1 - q, 1.3) + 40, b = h(2) * TAU + q * 1.2, s = (26 + 60 * h(3)) * (1 - 0.8 * q); c.save(); c.globalAlpha = 0.7 * Math.sin(Math.PI * q); c.translate(p[0] + Math.cos(b) * r * 1.2, p[1] + Math.sin(b) * r * 0.75); c.rotate(h(4) * 6 + t * 0.01); c.drawImage(DU_IM.far[i % 3], -s, -s, s * 2, s * 2); c.restore(); }
}
const on2 = t => uSpan(t, DU_TR + DU_BURST, DU_TR + DU_BURST + 24);
const duRub = (c, i, x, y, s, r, a = 1, dk = 0) => { const m = DU_IM.rb[i % 9]; if (!m || a <= 0.01 || s < 0.01) return; c.save(); c.globalAlpha = a * (1 - dk); c.translate(x, y); c.rotate(r); c.scale(s, s); c.drawImage(m, -80, -78, 160, 160); c.restore(); };
// 深处的影刀：一开始只看见一弯光，斩出来才知道是刀口。R 半径，a 刀口朝哪，al 透明度，hot 刀口多亮
function duMoon(c, x, y, R, a, al, hot, sd = 0) {   // sd：拖在后面的残影，不画刀身的丝
  if (al <= 0.01) return; const n = 36, sp = 1.32, O = [], I = [], L = lite(), e = R > 400 ? 1 : 0; c.save(); c.translate(x, y); c.rotate(a);
  for (let i = 0; i <= n; i++) { const q = -1 + 2 * i / n, b = q * sp, th = R * 0.36 * Math.pow(Math.max(0, 1 - q * q), 0.72) * (1 + 0.16 * (duVn(q * 7 + 20 + 0, 3) - 0.5)); O.push([Math.cos(b) * R, Math.sin(b) * R, b, q]); I.push([Math.cos(b) * (R - th), Math.sin(b) * (R - th)]); }
  c.globalAlpha = al; c.beginPath(); duPath(c, O, I); const g = c.createRadialGradient(0, 0, R * 0.62, 0, 0, R); g.addColorStop(0, 'rgba(6,2,14,0.55)'); g.addColorStop(0.5, 'rgba(12,4,30,0.96)'); g.addColorStop(0.86, 'rgba(24,9,62,1)'); g.addColorStop(0.965, 'rgba(66,28,150,1)'); g.addColorStop(1, 'rgba(150,100,255,1)'); c.fillStyle = g; c.fill();
  c.globalCompositeOperation = 'lighter'; const m = sd ? 0 : L ? 12 : e ? 36 : 40;   // 刀身里一道道顺着弧的丝，长短粗细都不一样
  for (let g = 0; g < 3 && m; g++) { c.fillStyle = ['#f6f0ff', '#b48cff', '#7038f0'][g]; c.globalAlpha = al * [0.3, 0.36, 0.42][g] * (0.35 + 0.65 * hot); c.beginPath(); for (let i = g; i < m; i += 3) { const h = j => uHash(i * 4.7 + j), z = h(1), r = R * (1 - 0.34 * Math.pow(z, 1.3)), b0 = (h(2) - 0.5) * 2 * sp * (1 - z * 0.5), l = (0.12 + 0.6 * h(3)) * (1 - z * 0.4), w = R * (0.0012 + (e ? 0.0034 : 0.009) * h(4) * h(4)) * (0.4 + 0.6 * hot) * (1 - z * 0.5); duArcP(c, r, b0 - l / 2, b0 + l / 2, w); } c.fill(); }
  if (e) for (let i = 0; i < 11; i++) { const b = (i / 10 - 0.5) * 2 * sp * 0.86; c.globalAlpha = al * 0.4 * hot * (1 - Math.pow(i / 5 - 1, 2) * 0.7); drawGlow(c, flashSprite(DKV), Math.cos(b) * R, Math.sin(b) * R, R * 0.19); }
  for (const [w, col, k] of e ? [[0.012, '150,96,255', 0.4], [0.0052, '208,180,255', 0.8], [0.0026, '255,252,255', 1]] : [[0.05, DKV, 0.24], [0.022, '150,96,255', 0.5], [0.0095, '208,180,255', 0.85], [0.0042, '255,252,255', 1]]) { c.globalAlpha = al * k * hot; c.fillStyle = `rgb(${col})`; duArc(c, R, -sp * 0.96, sp * 0.96, R * w * (e ? 1.5 : 1), e ? 7 : 1); }
  c.restore();
}

const duArc = (c, r, a, b, w, pk = 1, ns = 1) => { c.beginPath(); duArcP(c, r, a, b, w, pk, ns); c.fill(); };
const duArcP = (c, r, a, b, w, pk = 1, ns = 1) => { const n = Math.max(6, Math.ceil((b - a) * 26)); for (let i = 0; i <= n; i++) { const q = i / n, t = a + (b - a) * q, R = r + w * Math.pow(Math.sin(Math.PI * q), pk) * (1 + ns * (1.1 * duVn(t * 9 + r, w) - 0.55)); c[i ? 'lineTo' : 'moveTo'](Math.cos(t) * R, Math.sin(t) * R); } for (let i = n; i >= 0; i--) { const q = i / n, t = a + (b - a) * q, R = r - w * Math.pow(Math.sin(Math.PI * q), pk) * (1 + ns * (1.1 * duVn(t * 13 + r, w + 5) - 0.55)); c.lineTo(Math.cos(t) * R, Math.sin(t) * R); } c.closePath(); };
const DU_CUTA = 0.92;   // 斩出来的那道弧朝哪边（口子的坐标里），弧正好从对手身后扫过
function duBladeAt(c, F, k, t, at) {
  if (DU_NOB) return;
  const p = at(0.66), D = duDrag(Math.min(k, DU_BLADE)), T = duT(F), o = duUV(T, F.ux - F.uf * D[0], GROUND - D[1] - 105), q = uKey(k, [[DU_BLADE - 25, 0], [DU_BLADE - 13, 0.68, uOut], [DU_BLADE - 3, 0.7], [DU_BLADE, 1, t => t * t]]), e = k < DU_BLADE ? 0 : t - DU_TB, on = uSpan(t, DU_TR + 28, DU_TR + 70);
  const slow = -2.5 + (t - DU_TR) * 0.0026, one = (q, al, hot, sd) => { const v = Math.pow(q, 2.4), R = lerp(74, 860, v), a = lerp(slow, DU_CUTA, uOut(q)), cx = o[0] - Math.cos(DU_CUTA) * 860, cy = o[1] - Math.sin(DU_CUTA) * 860; duMoon(c, lerp(p[0], cx, v), lerp(p[1], cy, v), R, a, al, hot, sd); };
  if (e <= 0) {
    const tw = 1 + 0.6 * Math.exp(-Math.abs(k - DU_BLADE + 12) / 3); uGlow(c, p[0], p[1], 300, DKV, 0.55 * on); if (q > 0.25) for (const s of [0.16, 0.08]) one(Math.max(0, q - s), 0.35, 0.8, 1); one(q, on, clamp((0.75 + 0.25 * Math.sin(t * 0.05)) * tw, 0, 1.4), 0);
    if (q === 0) { const a = slow + 0.5, x = p[0] + Math.cos(a) * 74, y = p[1] + Math.sin(a) * 74, s = on * (0.35 + 1.2 * Math.exp(-Math.abs(k - DU_BLADE + 27) / 3.5)); dkSlit(c, x, y, 0, 80 * s, 2.2 * s, s); dkSlit(c, x, y, Math.PI / 2, 46 * s, 2 * s, s); }
  } else {   // 斩过之后：刀身散成丝，只剩刀口那道光慢慢细下去
    const a = 1 - uSpan(e, 14, 44), cx = o[0] - Math.cos(DU_CUTA) * 860, cy = o[1] - Math.sin(DU_CUTA) * 860; uGlow(c, o[0], o[1], 640, DKV, 0.75 * Math.exp(-e / 26)); duMoon(c, cx, cy, 860, DU_CUTA, a, 1, 0);
    c.save(); c.translate(cx, cy); c.rotate(DU_CUTA); c.globalCompositeOperation = 'lighter'; const g = Math.exp(-e / 24); for (const [w, col, al] of [[9 * g + 3, '150,96,255', 0.5], [4 * g + 0.8, '255,252,255', 1]]) { c.globalAlpha = al * (1 - uSpan(e, 50, 92)); c.fillStyle = `rgb(${col})`; duArc(c, 860, -1.32, 1.32, w * 1.4, 5); } c.restore();
    c.save(); c.translate(cx, cy); c.rotate(DU_CUTA); c.globalCompositeOperation = 'lighter'; const n = lite() ? 24 : 70; for (let i = 0; i < n; i++) { const h = j => uHash(i * 6.7 + j + 9), l = 30 + 24 * h(1), u = clamp(e / l, 0, 1); if (u >= 1) continue; const b = (h(2) - 0.5) * 2.2, r = 860 + (h(3) < 0.7 ? 1 : -1) * (20 + 330 * h(4) * h(4) + 200 * h(5)) * uOut(u), L = 0.03 + 0.2 * h(6) * (1 - u); c.globalAlpha = (1 - u) * (0.3 + 0.7 * h(7)); c.fillStyle = h(8) < 0.4 ? '#f6f0ff' : '#9c66ff'; duArc(c, r, b, b + L, 0.6 + 3.4 * h(9) * h(9) * (1 - u)); } c.restore();
  }
}
// ---------- 整个场景：弯掉的世界 + 口子 ----------
function duScene(c, F, k, t, U) {
  duReady(); const T = duT(F), RP = duRips(F, k, t), E0 = duEdge(F, k, t), G = E0.G, ln = uSpan(k, DU_LINE, DU_RIP), amt = k < DU_RIP ? 0.34 * ln * ln * (1 + 0.1 * Math.sin(k * 0.9)) : (0.4 + 0.72 * uSpan(G.tr, DU_BURST, DU_BURST + 50) + 0.5 * (G.tr < DU_BURST ? 0 : Math.exp(-(G.tr - DU_BURST) / 8))) * (0.35 + 0.65 * G.sh), op = k < DU_RIP ? 0 : uOut((G.tr - DU_BURST + 3) / 14);
  if (G.all < 0.98) {
    duWarp(c, F, k, t, T, amt, G, RP); c.save(); duIn(c, T);
    c.globalAlpha = 0.1 * op + 0.16 * ln * (1 - op); c.fillStyle = '#07040e'; c.fillRect(-1800, -1400, 3600, 2800); c.globalAlpha = 1;   // 世界的光也被吸走，暗下来
    if (op > 0) { uGlow(c, DU_C, 0, 560, DKV, 0.26 * op, 0.66); duFlow(c, k, t, G, op); }
    c.restore();
  }
  if (k < DU_RIP) duCutDim(c, t); if (G.all < 0.98) { duRipDraw(c, F, k, t, RP, k < DU_RIP ? 0 : 2); if (k < DU_RIP + 14) duLinks(c, F, k, RP); }
  c.save(); duIn(c, T);
  if (k < DU_RIP) duLine(c, k, t); else duTear(c, F, k, t, T, E0, op, G.all < 0.98 ? RP : []);
  c.restore(); if (k < DU_BLADE) duRipDraw(c, F, k, t, duHeal(F, k, t, RP), 1); if (k >= DU_RIP) duSuck(c, F, k, t, T, G);
  U.screen(() => { c.globalAlpha = 0.5; c.drawImage(vignette(), -VX - 20, -20, VW + 40, H + 40); c.globalAlpha = 1; });   // 四角压暗，画在人后面：人一直是清楚的
}
// 天撕开以后背景占满整个画面：先画在小一号的画布上再放大，人和刀光照样是原来的清楚程度。手机上省一小半时间
let DU_LC = null;
function duSmall(c, s, clear, U, fn) {   // 在小一号（s 倍）的画布上画 fn，再贴回来
  const C = c.canvas, w = Math.ceil(C.width * s), h = Math.ceil(C.height * s); if (!DU_LC) DU_LC = document.createElement('canvas'); if (DU_LC.width !== w || DU_LC.height !== h) { DU_LC.width = w; DU_LC.height = h; }
  const x = DU_LC.getContext('2d'), M = c.getTransform(); let B = M; U.screen(() => { B = c.getTransform(); }); const S = m => x.setTransform(m.a * s, m.b * s, m.c * s, m.d * s, m.e * s, m.f * s);
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; if (clear) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); } S(M); fn(x, { c: U.c, screen(f) { x.save(); S(B); f(); x.restore(); } });
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(DU_LC, 0, 0, C.width, C.height); c.restore();
}
const duLayer = (c, F, k, t, U) => duSmall(c, lite() ? 0.45 : 0.6, false, U, (x, V) => duScene(x, F, k, t, V));
// 收刀以后那条黑线：细得几乎看不见，从他背后划到天上；之后微微发颤，两边的光往里掉
function duLine(c, k, t) {
  const e = k - DU_LINE, g = uOut((t - DU_AT(DU_LINE) + 1) / 5), q = uIn(uSpan(k, DU_LINE + 1, DU_RIP)), u1 = lerp(DU_U0, DU_U1, g), n = 60, w = 0.9 + 2.6 * q, A = [], B = [], P0 = [];
  for (let i = 0; i <= n; i++) { const u = lerp(DU_U0, u1, i / n), s = Math.sin(Math.PI * i / n), m = duMid(u) * 0.12 + q * 2.4 * Math.sin(u * 0.21 + t * 1.7) * s, r = w * Math.pow(s, 0.4) * (0.5 + duVn(u * 0.09, t * 0.05)); P0.push([u, m]); A.push([u, m - r]); B.push([u, m + r]); }
  c.lineJoin = 'round'; for (const [lw, a] of [[60, 0.12], [26, 0.16], [9, 0.3]]) { c.globalAlpha = a * (0.4 + 1.6 * q); c.strokeStyle = '#06020f'; c.lineWidth = lw * (0.4 + 0.6 * q); c.beginPath(); P0.forEach(p => c.lineTo(p[0], p[1])); c.stroke(); }
  c.globalAlpha = 1; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(0, -w - 0.7); c.globalAlpha = 0.5 + 0.4 * Math.exp(-e / 8); c.fillStyle = '#d9c6ff'; c.beginPath(); duPath(c, A.map(p => [p[0], p[1] + w * 0.7]), B); c.fill(); c.restore();
  c.fillStyle = '#000'; c.beginPath(); duPath(c, A, B); c.fill(); if (g < 1) { uGlow(c, u1, 0, 80, '214,190,255', 0.9); dkSlit(c, u1 - 40, 0, 0, 70, 2.4, 1); }
}
// 被吸进去的光和灰：一条条顺着弯掉的方向往断口掉，越近越快、越细长
function duFlow(c, k, t, G, op) {
  const n = lite() || duBusy(t) ? 34 : 100; for (const col of ['#cfc4ea', '#7a4be0', '#0a0416']) { c.globalCompositeOperation = col === '#0a0416' ? 'source-over' : 'lighter'; c.fillStyle = col; c.globalAlpha = op * (col === '#cfc4ea' ? 0.5 : 0.55); c.beginPath();
    for (let i = col === '#cfc4ea' ? 0 : col === '#7a4be0' ? 1 : 2; i < n; i += 3) { const h = j => uHash(i * 2.9 + j), T0 = 26 + 34 * h(1), q = (t / T0 + h(2)) % 1, cy = Math.floor(t / T0 + h(2)), S = h(3 + cy * 0.37) < 0.5 ? -1 : 1, u0 = lerp(DU_U0 + 20, DU_U1 - 20, h(4 + cy * 0.53)), far = 130 + 330 * h(5 + cy), at = q => { const z = Math.pow(q, 2.1), u = lerp(u0 + S * 150, lerp(u0, DU_C, 0.3), z), e = duMid(u) + S * duWidth(u, G) * 0.8; return [u, e + S * far * (1 - z)]; }, a = at(q), b = at(Math.min(1, q + 0.05 + 0.1 * q)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (0.5 + 2 * h(6)) * Math.min(1, q * 5) * (1.1 - q * 0.7); c.moveTo(a[0], a[1]); c.lineTo(a[0] + dx * 0.4 - dy / l * w, a[1] + dy * 0.4 + dx / l * w); c.lineTo(b[0], b[1]); c.lineTo(a[0] + dx * 0.4 + dy / l * w, a[1] + dy * 0.4 - dx / l * w); c.closePath(); } c.fill(); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
// 口子本身：外面一圈发暗 → 裂到世界里的细缝 → 断口的厚度 → 虚空 → 拉丝 → 粗细不匀的亮边。同一种颜色的都攒成一条路径一次填，手机上省
function duTear(c, F, k, t, T, E0, op, RP = []) {
  const { A, B, G, n } = E0, L = lite(), lip = 1 - G.all; c.lineJoin = 'miter'; c.miterLimit = 3;
  if (lip > 0.02) {
    for (let i = 0, m = L ? 7 : 9; i <= m; i++) { const u = lerp(DU_U0 + 20, DU_U1 - 20, i / m), w = duWidth(u, G); if (w < 6 || w > 500) continue; c.globalAlpha = 0.34 * lip; drawGlow(c, flashSprite('4,1,12'), u, duMid(u), w * 1.3 + 80); }
    c.globalAlpha = lip; const cr = L ? 7 : 16, Q = []; for (let i = 0; i < cr; i++) {   // 从尖口往外裂的缝
      const h = j => uHash(i * 8.3 + j), S = i % 2, P1 = S ? B : A, j = Math.floor((0.08 + 0.84 * (i + h(1)) / cr) * n), p = P1[j], w = duWidth(p[0], G); if (w < 14) continue; const g = clamp(w / 90, 0, 1) * (50 + 150 * h(2)), W0 = 5 * h(4) + 2.5; let a = (S ? 1 : -1) * (Math.PI / 2 + (h(3) - 0.5) * 1.5), x = p[0], y = p[1]; const q = [[x, y, W0, S]];
      for (let e = 1; e <= 7; e++) { a += (h(e + 10) - 0.5) * 1.3; x += Math.cos(a) * g / 7; y += Math.sin(a) * g / 7; q.push([x, y, W0 * Math.pow(1 - e / 7, 1.3)]); } Q.push(q); }
    for (const [col, o] of [['rgba(178,140,255,0.55)', 1.3], ['#04010b', 0]]) { c.fillStyle = col; c.beginPath(); for (const q of Q) { const dy = q[0][3] ? -o : o; q.forEach((p, e) => c[e ? 'lineTo' : 'moveTo'](p[0] - p[2] * 0.7 + o, p[1] + dy)); for (let e = 7; e >= 0; e--) c.lineTo(q[e][0] + q[e][2] * 0.7 + o, q[e][1] + dy); c.closePath(); } c.fill(); }
  }
  c.globalAlpha = 1;
  // 断口有厚度：一层层往里缩，外沿亮、往里越来越黑，下沿看得见更多；最里面才是虚空
  const D = lip > 0.02 ? [0, 1].map(S => (S ? B : A).map(p => { const w = duWidth(p[0], G); return Math.min(w * 0.4, (10 + 104 * Math.pow(duVn(p[0] * 0.03 + S * 30, 4 + G.g), 1.7)) * (S ? 1.25 : 0.8)) * lip; })) : null;
  const uv = (x, y) => duUV(T, x, y), inn = p => RP.some(R => { const [x, y] = duW(T, p[0], p[1]), X = x - R.x, Y = y - R.y, u = X * R.C + Y * R.S, n = R.M.length - 1, m = R.M[clamp(Math.round((u / R.len + 1) / 2 * n), 0, n)]; return Math.abs(u) < R.len && Math.abs(-X * R.S + Y * R.C - m[1]) < m[2] * 0.75; });   // 这一点在某道小口子里：大口子的边在这里是断开的
  const hole = [0, 1].map(S => (S ? B : A).map(p => RP.length > 0 && inn(p)));
  const inner = z => { c.beginPath(); duPath(c, A.map((p, i) => [p[0] + (DU_C - p[0]) * 0.03 * z, p[1] + D[0][i] * z]), B.map((p, i) => [p[0] + (DU_C - p[0]) * 0.03 * z, p[1] - D[1][i] * z])); };
  c.save(); if (D) { for (const [z, col] of L ? [[0, '#24124a']] : [[0, '#4a3a86'], [0.1, '#2a1a58'], [0.42, '#170a36'], [0.72, '#0a041d']]) { inner(z); c.fillStyle = col; c.fill(); } if (!L) duFacets(c, E0, D, lip); inner(1); } else { c.beginPath(); duPath(c, A, B); }
  for (const R of RP) duRing(c, R, -0.2, 0, uv);
  c.clip(); duVoid(c, F, k, t, T, G);
  if (lip > 0.02) { if (RP.length) { inner(1); c.clip(); } c.translate(DU_C + 14, 8); c.rotate(0.03); c.scale(2.7, 1); const R = 40 + 262 * G.g, g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.12); g.addColorStop(0, 'rgba(3,1,8,0)'); g.addColorStop(0.45, 'rgba(3,1,8,0.22)'); g.addColorStop(0.8, 'rgba(3,1,8,0.6)'); g.addColorStop(1, 'rgba(3,1,8,0.86)'); c.globalAlpha = lip; c.fillStyle = g; c.fillRect(-900, -900, 1800, 1800); }
  c.restore(); if (lip <= 0.02) return;
  duFlaps(c, E0, lip, hole, t);
  // 拉丝：断口上一根根往里扯的纤维，长短不一，尖头弯向最深处
  for (const [q0, col, a, W0, m] of [[0, '#8d74c4', 0.75, 1, 74], [1, '#0a0418', 0.9, 1.3, 60], [2, '#e2d4ff', 0.6, 0.55, 60]]) { c.fillStyle = col; c.globalAlpha = lip * a; c.beginPath(); for (let i = 1; i < m >> (L ? 1 : 0); i++) { const h = j => uHash(i * 3.7 + j + q0 * 31), S = i % 2, P1 = S ? B : A, pi = 1 + Math.floor(h(2) * (n - 2)), p = P1[pi], w = duWidth(p[0], G); if (w < 6 || hole[S][pi]) continue; const l = Math.min(w * 0.95, 14 + 160 * h(3) * h(3) * h(3)) * clamp(w / 40, 0, 1), s = S ? -1 : 1, bw = (1.4 + 4.6 * h(4)) * W0, x = p[0] + (DU_C - p[0]) * 0.13 * l / 60 + 4 * Math.sin(t * 0.13 + i); c.moveTo(p[0] - bw, p[1] - s); c.quadraticCurveTo(p[0], p[1] + s * l * 0.4, x, p[1] + s * l); c.quadraticCurveTo(p[0] + bw * 0.4, p[1] + s * l * 0.4, p[0] + bw, p[1] - s); } c.fill(); }
  // 还连着两边的筋：越撕越细，绷到头就断，断了往两边弹回去
  for (let i = 0; i < (L ? 6 : 16); i++) { const h = j => uHash(i * 7.7 + j + 5), j = Math.floor((0.12 + 0.76 * h(1)) * n), a = A[j], b = B[clamp(j + Math.round((h(2) - 0.5) * 9), 1, n - 1)], w = duWidth(a[0], G), lim = 26 + 120 * h(3), r = w / lim; if (w < 3 || r > 1.7) continue; const W0 = (2 + 5 * h(4)), mx = (a[0] + b[0]) / 2 + (DU_C - a[0]) * 0.2 + 14 * Math.sin(t * 0.2 + i), my = (a[1] + b[1]) / 2; c.globalAlpha = lip; c.fillStyle = i % 3 ? '#3b2272' : '#c9b2ff';
    const half = (p, q, g) => { const ex = lerp(p[0], mx, g), ey = lerp(p[1], my, g), z = W0 * Math.max(0.25, 1.1 - r * 0.6); c.beginPath(); c.moveTo(p[0] - z * 1.6, p[1]); c.quadraticCurveTo(lerp(p[0], mx, 0.6) - z * 0.3, lerp(p[1], my, 0.5 * g), ex - 0.4, ey); c.lineTo(ex + 0.4, ey); c.quadraticCurveTo(lerp(p[0], mx, 0.6) + z * 0.3, lerp(p[1], my, 0.5 * g), p[0] + z * 1.6, p[1]); c.fill(); }, g = r < 1 ? 1 : Math.max(0, 1 - (r - 1) / 0.7); half(a, b, g); half(b, a, g); }
  // 亮边：贴着断口，时亮时灭、粗细一直在变；光晕只在亮的地方有
  c.globalCompositeOperation = 'lighter'; const lit = [0, 1].map(S => (S ? B : A).map((p, i) => { const e = hole[S][i] ? 0 : clamp(duWidth(p[0], G) / 14, 0, 1); return [0.12 * e, e * Math.pow(clamp(duVn(p[0] * 0.021 + S * 17 - t * 0.012, 6 + t * 0.01) * 1.45, 0, 1), 3)]; })), hot = 0.7 + 0.5 * Math.exp(-G.tr / 10);
  if (!L) for (const S of [0, 1]) for (let i = 5; i < n; i += 12) { const p = (S ? B : A)[i], a = lit[S][i][1]; if (a < 0.08) continue; c.globalAlpha = lip * a * 0.5 * hot; drawGlow(c, flashSprite(DKV), p[0], p[1], 46 + 34 * a); }
  for (const [w, col, a] of L ? [[2.8, '232,218,255', 0.95]] : [[7, '150,96,255', 0.3], [2.5, '240,230,255', 1]]) { c.globalAlpha = Math.min(1, lip * a * hot); c.fillStyle = `rgb(${col})`; c.beginPath(); for (const S of [0, 1]) { const P1 = S ? B : A, s = S ? 1 : -1, l = lit[S]; for (let i = 0; i <= n; i++) c[i ? 'lineTo' : 'moveTo'](P1[i][0], P1[i][1] + s * (l[i][0] + l[i][1]) * w); for (let i = n; i >= 0; i--) c.lineTo(P1[i][0], P1[i][1] - s * l[i][1] * w * 0.5); c.closePath(); } c.fill(); }
  if (G.tr < DU_BURST + 4) for (let i = 0; i < 9; i++) { const u = lerp(DU_U0, DU_U1, 0.08 + 0.105 * i); if (G.p > 0.08 + 0.105 * i) uGlow(c, u, duMid(u) * 0.3, 110, '206,176,255', 0.7); }   // 还憋着的时候：整条缝都在漏光
  if (!L && G.tr > DU_BURST) {   // 细电沿着断口窜（每三拍换一条路）；断口上一直有碎屑往里掉
    const s0 = Math.floor(t / 3); c.lineJoin = 'round'; for (const [w, col, a] of [[3.4, '#7a45ff', 0.5], [1.1, '#ffffff', 0.95]]) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = lip * a; c.beginPath(); for (let i = 0; i < 5; i++) { const h = j => uHash(i * 5.3 + s0 * 1.9 + j); if (h(1) < 0.3) continue; const P1 = h(2) < 0.5 ? A : B, S = P1 === B ? 1 : -1, q0 = 8 + Math.floor(h(3) * (n - 30)), m = 6 + Math.floor(9 * h(4)); for (let j = 0; j <= m; j++) { const p = P1[q0 + j], r = (h(j + 6) - 0.35) * 26 * Math.sin(Math.PI * j / m + 0.2); c[j ? 'lineTo' : 'moveTo'](p[0] + (h(j + 26) - 0.5) * 10, p[1] - S * r); } } c.stroke(); }
    c.globalCompositeOperation = 'source-over'; for (const [m, col] of [[0, '#0a0418'], [1, '#c4a8ff']]) { c.fillStyle = col; c.globalAlpha = lip * 0.9; c.beginPath(); for (let i = m; i < 64; i += 2) { const h = j => uHash(i * 4.9 + j + 60), T0 = 30 + 34 * h(1), q = (t / T0 + h(2)) % 1, P1 = h(3) < 0.5 ? A : B, p = P1[4 + Math.floor(h(4 + Math.floor(t / T0 + h(2)) * 0.31) * (n - 8))], f = q * q, x = lerp(p[0], DU_C, f * 0.75), y = lerp(p[1], 0, f * 0.8), s = (1.5 + 5 * h(5) * h(5)) * (1 - 0.7 * q), b = h(6) * TAU + q * 9; c.moveTo(x + Math.cos(b) * s, y + Math.sin(b) * s); c.lineTo(x + Math.cos(b + 2) * s * 0.8, y + Math.sin(b + 2) * s * 0.8); c.lineTo(x + Math.cos(b + 4) * s, y + Math.sin(b + 4) * s); c.closePath(); } c.fill(); }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
// 断口的断面：不是平的一条，是一个个朝向不同的小面，迎着虚空那边亮；再加几道顺着边的岩层
function duFacets(c, E0, D, lip) {
  const { A, B, n } = E0, T = [[], [], [], []], at = (S, i, z) => { const p = (S ? B : A)[i]; return [p[0] + (DU_C - p[0]) * 0.03 * z, p[1] + (S ? -1 : 1) * D[S][i] * z]; };
  for (const S of [0, 1]) for (let i = 0; i < n; i += 2) { if (D[S][i] < 5) continue; const j = Math.min(n, i + 2), h = q => uHash(i * 3.3 + q + S * 70), m = 0.3 + 0.45 * h(1), a = at(S, i, 0), b = at(S, j, 0), e = at(S, i, 1), f = at(S, j, 1), g = at(S, Math.min(n, i + 1), m), sl = clamp((b[1] - a[1]) / (Math.abs(b[0] - a[0]) + 6) * (S ? -0.5 : 0.5) + 0.5, 0, 1); T[clamp(Math.floor(4 * (0.55 * sl + 0.45 * h(2))), 0, 3)].push([a, b, g]); T[clamp(Math.floor(3 * h(3)), 0, 3)].push([a, g, e]); T[clamp(Math.floor(3.4 * h(4) * (0.4 + sl)), 0, 3)].push([b, f, g]); }
  ['#0c0620', '#22124a', '#44307c', '#8168c0'].forEach((col, q) => { c.globalAlpha = lip * [1, 0.95, 0.85, 0.7][q]; c.fillStyle = col; c.beginPath(); for (const [a, b, e] of T[q]) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.closePath(); } c.fill(); });
  c.globalAlpha = lip * 0.5; c.fillStyle = '#b9a2f0'; c.beginPath(); for (const S of [0, 1]) for (let i = 1; i < n - 4; i += 5) { const h = q => uHash(i * 5.7 + q + S * 90), z = 0.15 + 0.7 * h(1); if (D[S][i] < 14) continue; const a = at(S, i, z), b = at(S, i + 2, z + 0.06 * (h(2) - 0.5)), e = at(S, i + 4, z); duLeaf(c, a[0], a[1], b[0], b[1], e[0], e[1], 0.5 + 0.7 * h(3)); } c.fill(); c.globalAlpha = 1;
}
// 断口上翻卷起来的厚皮：一片片天空从口子边上往外翻，露出背面，底下有影子
function duFlaps(c, E0, lip, hole, t) {
  const { A, B, G, n } = E0, m = lite() ? 6 : 12, Q = []; const o = clamp((G.tr - DU_BURST - 1) / 9, 0, 1); if (o <= 0) return;
  for (let i = 0; i < m; i++) { const h = j => uHash(i * 6.3 + j + 2), S = i % 2, P1 = S ? B : A, s = S ? 1 : -1, a = 3 + Math.floor((0.05 + 0.86 * (i + h(1)) / m) * (n - 6)), b = Math.min(n - 1, a + 2 + Math.floor(3 * h(2))), p = P1[a], q = P1[b], w = duWidth(p[0], G); if (w < 40 || hole[S][a] || hole[S][b]) continue; const l = (26 + 70 * h(3) * h(3)) * clamp(w / 120, 0.4, 1) * uOut(o) * (1 + 0.05 * Math.sin(t * 0.16 + i * 2) + 0.35 * Math.exp(-(G.tr - DU_BURST) / 9) * Math.sin(G.tr * 0.5 + i)), mx = lerp(p[0], q[0], 0.3 + 0.4 * h(4)) + (p[0] < DU_C ? -1 : 1) * l * (0.3 + 0.5 * h(5)), my = (S ? Math.max(p[1], q[1]) : Math.min(p[1], q[1])) + s * l; Q.push([p, q, mx, my, s, l, h(6)]); }
  const F1 = (f, col, al) => { c.globalAlpha = lip * al; c.fillStyle = col; c.beginPath(); Q.forEach(f); c.fill(); }, body = (dx, dy, k) => ([p, q, x, y, s, l]) => { c.moveTo(p[0], p[1]); c.quadraticCurveTo(lerp(p[0], x, 0.25), lerp(p[1], y, 0.75), x + dx, y + dy * s); c.quadraticCurveTo(lerp(q[0], x, 0.35), lerp(q[1], y, 0.5), q[0], q[1]); c.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - s * 6, p[0], p[1]); c.closePath(); };
  F1(body(8, 16), '#05020c', 0.55); F1(body(0, 0), '#4b3d72', 1);
  F1(([p, q, x, y, s, l]) => { c.moveTo(lerp(p[0], q[0], 0.45), lerp(p[1], q[1], 0.45)); c.quadraticCurveTo(lerp(p[0], x, 0.5), lerp(p[1], y, 0.7), x, y); c.quadraticCurveTo(lerp(q[0], x, 0.35), lerp(q[1], y, 0.5), q[0], q[1]); c.closePath(); }, '#241a40', 1);   // 背光的那半
  F1(([p, q, x, y, s, l, r]) => { const X = lerp(p[0], x, 0.25), Y = lerp(p[1], y, 0.75), w = 1 + 1.8 * r; c.moveTo(p[0], p[1]); c.quadraticCurveTo(X, Y, x, y); c.quadraticCurveTo(X + w, Y - s * w * 0.6, p[0], p[1]); c.closePath(); }, '#dccbff', 0.9);
}
// 猛地扯开的那一下：堵在口子上的天空碎成大块，先朝镜头崩出来，再转着往最深处掉，越远越小
function duPlates(c, T, t, G, z) {
  const e = G.tr - DU_BURST, n = lite() ? 9 : 24; if (e < 0) return; for (let i = 0; i < n; i++) { const h = j => uHash(i * 7.9 + j + 40), first = i < n * 0.7, a = first ? 3 * h(1) : 26 + 60 * h(1), l = 46 + 44 * h(2), q = (e - a) / l; if (q <= 0 || q >= 1) continue; const nearCam = h(9) < 0.35 && Math.abs(lerp(DU_U0 + 160, DU_U1 - 220, (i % 9 + h(3)) / 9) + 130) > 260; if (z !== (nearCam && q < 0.3 ? 1 : 0)) continue; const u0 = lerp(DU_U0 + 160, DU_U1 - 220, (i % 9 + h(3)) / 9), S = i % 2 ? 1 : -1, v0 = duMid(u0) + S * duWidth(u0, G) * (first ? 0.35 + 0.6 * h(4) : 0.95), out = Math.sin(Math.PI * Math.min(1, Math.pow(q, 0.42))) * (first ? 1 : 0.3), f = uIn(clamp((q - 0.16) / 0.84, 0, 1)), sz = (0.55 + 1.0 * h(5) * h(5)) * (1 + 0.55 * out) * (1 - 0.95 * f), u = lerp(u0 + (u0 - DU_C) * 0.22 * out, DU_C, f), v = lerp(v0 + S * 70 * out, 0, f), p = duW(T, u, v); if (i % 3 === 1) duGlass(c, i, p[0], p[1], sz * 0.62, h(6) * TAU + (h(7) - 0.5) * 7 * q, Math.cos(q * 9 + i), Math.min(1, (1 - q) * 5)); else duRub(c, i, p[0], p[1], sz * Math.min(1, 0.6 + q * 14), h(6) * TAU + (h(7) - 0.5) * 7 * q, Math.min(1, (1 - q) * 5), 0.25 * f); }
}
// 被扯起来的碎块：先从地上、房子上掀起来，越来越快地掉进口子，越远越小；影刀一斩，全部炸开、飘在虚空里；合上时又被扯回去
function duSuck(c, F, k, t, T, G) {
  const L = lite(), d = F.uf; if (k < DU_BLADE) duPlates(c, T, t, G, 0); if (k < DU_BLADE) for (let i = 0, n = L ? 14 : 34; i < n; i++) { const h = j => uHash(i * 6.1 + j + 20), a = DU_TR + 4 + 112 * h(1), l = 44 + 40 * h(2), q = (t - a) / l; if (q <= 0 || q >= 1) continue; const x0 = F.ux - d * 96 + (h(3) - 0.5) * 1250, y0 = h(4) < 0.72 ? GROUND + 4 + 50 * h(5) : 260 + 260 * h(5), z = Math.pow(q, 2.3), up = 70 * Math.sin(Math.PI * Math.min(1, q * 1.1)) * (0.4 + h(6)), e = duW(T, DU_C + (h(7) - 0.5) * 90, (h(8) - 0.5) * 40), s = (0.12 + 0.95 * h(9) * h(9) * h(9)) * (1 - 0.86 * z); if (Math.abs(x0 - F.x) < 120 && q < 0.4) continue; duRub(c, i, lerp(x0, e[0], z), lerp(y0, e[1], z) - up * (1 - z), s * Math.min(1, q * 9), h(10) * TAU + q * 5 * (h(11) - 0.5), Math.min(1, (1 - q) * 6), 0.3 * z); }
  else { const e = t - DU_TB, q = uSpan(k, DU_SHUT - 17, DU_SHUT - 2), p = duW(T, DU_C, 0), n = L ? 10 : 26; for (let i = 0; i < n; i++) { const h = j => uHash(i * 9.3 + j + 70), a = h(1) * TAU, r = (110 + 560 * Math.sqrt(h(2))) * (uOut(e / 20) + e * 0.0012) * (1 - uIn(q)), s = (0.08 + 0.85 * Math.pow(h(3), 4)) * (1 - 0.7 * uIn(q)); duRub(c, i, p[0] + Math.cos(a) * r * 1.25, p[1] + Math.sin(a) * r * 0.75 + 30, s, h(4) * TAU + 0.5 * uOut(e / 30) * (h(5) - 0.5) * 6 + e * 0.004 * (h(5) - 0.5), Math.min(1, e / 3), 0.12); }
    const g = duFloor; g(c, F, Math.min(uOut((e - 1) / 7), 1 - uSpan(k, DU_SHUT - 9, DU_SHUT - 2))); }
}
// 整个世界都没了的时候，他脚下还剩一块地：边缘碎开，底下是断口
function duFloor(c, F, a) {
  if (a <= 0.01) return; const m = DU_IM.pic, x = F.x, y = GROUND - 14, n = 26, P0 = [], Q = []; c.save(); c.globalAlpha = a;
  for (let i = 0; i <= n; i++) { const q = -1 + 2 * i / n, e = Math.sqrt(Math.max(0, 1 - q * q)); P0.push([x + q * 176 + 9 * (uHash(i + 3) - 0.5), y + 14 - 17 * e * (0.8 + 0.4 * uHash(i + 60))]); Q.push([x + q * 176 + 12 * (uHash(i + 9) - 0.5), y + 14 + 24 * e * (0.7 + 0.6 * uHash(i + 40)), y + 16 + e * (30 + 86 * Math.pow(1 - Math.abs(q), 0.9) * (0.35 + 1.1 * uHash(i * 1.7 + 21)))]); }
  c.beginPath(); Q.forEach(p => c.lineTo(p[0], p[1])); for (let i = n; i >= 0; i--) c.lineTo(lerp(Q[i][0], x, 0.12), Q[i][2]); c.closePath(); const g = c.createLinearGradient(0, y + 20, 0, y + 120); g.addColorStop(0, '#54408a'); g.addColorStop(0.25, '#1d0f3a'); g.addColorStop(1, '#06020f'); c.fillStyle = g; c.fill();
  c.fillStyle = 'rgba(170,140,235,0.13)'; for (let i = 1; i < n; i += 2) { const p = Q[i], q = Q[i + 1] || p; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(lerp(q[0], x, 0.12), lerp(q[1], q[2], 0.4 + 0.5 * uHash(i))); c.fill(); }
  c.save(); c.beginPath(); P0.forEach(p => c.lineTo(p[0], p[1])); for (let i = n; i >= 0; i--) c.lineTo(Q[i][0], Q[i][1]); c.closePath(); c.clip(); const s = m.width / m.w; c.drawImage(m, (x - 200 + m.pad) * s, (y - 40 + m.pad) * s, 400 * s, 100 * s, x - 200, y - 40, 400, 100); c.fillStyle = 'rgba(40,16,96,0.42)'; c.fillRect(x - 200, y - 40, 400, 100); c.restore();
  c.globalCompositeOperation = 'lighter'; c.fillStyle = '#d8c6ff'; c.globalAlpha = 0.8 * a; c.beginPath(); P0.forEach((p, i) => c.lineTo(p[0], p[1] - 1.6 * uHash(i * 2.3))); for (let i = n; i >= 0; i--) c.lineTo(P0[i][0], P0[i][1] + 0.4); c.fill(); c.restore();
}
// 最前面：贴着镜头飞过的大碎块、斩击那一下的光
function duNear(c, F, k, t, U) {
  const d = F.uf; if (k < DU_BLADE && !DU_NOB) duPlates(c, duT(F), t, duGape(k, t), 1); U.screen(() => { const e = k < DU_BLADE ? -1 : t - DU_TB; 
    if (k < DU_BLADE) for (let i = 0; i < (lite() ? 2 : 4); i++) { const h = j => uHash(i * 4.9 + j + 7), q = (t - DU_TR - 12 - 80 * h(1)) / (20 + 12 * h(2)); if (q <= 0 || q >= 1) continue; const z = q * q, x = lerp(W / 2 - d * (330 + 420 * h(3)), W / 2 - d * 70, z), y = lerp(H + 110, 320, z); duRub(c, i + 3, x, y, 2.1 * (1 - z) + 0.1, h(4) * TAU + q * 2, Math.min(1, (1 - q) * 3), 0.1); }
    if (k >= DU_RIP && t - DU_TR < 3) { c.globalAlpha = 0.2; uFill(c, '#cbb2ff'); c.globalAlpha = 1; } });
}
// 一圈毛边的波：半径沿着一圈起伏，边上是一根根顺着推出去的光丝
const duRagR = (a, R, e) => R * (1 + 0.11 * (duVn(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2 + e * 0.05) - 0.5) + 0.05 * (duVn(Math.cos(a) * 9 + 30, Math.sin(a) * 9 + e * 0.1) - 0.5));
const duRag = (c, x, y, R, e) => { for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = duRagR(a, R, e); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
function duRagEdge(c, x, y, R, e, al) {
  if (al <= 0.01) return; c.save(); c.globalCompositeOperation = 'lighter'; const n = lite() ? 60 : 170, T = Math.min(1, R / 200); for (const [w, col, k] of [[34, DKV, 0.07], [16, DKV, 0.1], [5, '170,120,255', 0.24]]) { c.globalAlpha = al * k; c.strokeStyle = `rgb(${col})`; c.lineWidth = w * T; c.lineJoin = 'round'; c.beginPath(); duRag(c, x, y, R - w * 0.4, e); c.stroke(); }
  for (const [m, col] of [[0, '#f7f1ff'], [1, '#a478ff']]) { c.fillStyle = col; c.globalAlpha = al * (m ? 0.6 : 0.85); c.beginPath(); for (let i = m; i < n; i += 2) { const h = j => uHash(i * 3.1 + j + 11), a = (i + h(1)) / n * TAU, r = duRagR(a, R, e), l = 0.03 + 0.09 * h(2), w = (0.6 + 3 * h(3) * h(3)) * T, o = -34 * h(4) * h(4) * T, r1 = duRagR(a - l, R, e) + o, r2 = duRagR(a + l, R, e) + o; c.moveTo(x + Math.cos(a - l) * r1, y + Math.sin(a - l) * r1); c.quadraticCurveTo(x + Math.cos(a) * (r + o + w * 2), y + Math.sin(a) * (r + o + w * 2), x + Math.cos(a + l) * r2, y + Math.sin(a + l) * r2); c.quadraticCurveTo(x + Math.cos(a) * (r + o - w), y + Math.sin(a) * (r + o - w), x + Math.cos(a - l) * r1, y + Math.sin(a - l) * r1); } c.fill(); }
  c.restore();
}
// ---------- 合上以后 ----------
// 一圈波把颜色推回来：圈外还是黑白的世界，圈里是原来的样子；空中留一道细疤，慢慢淡掉
function duAfter(c, F, k, U) {
  const d = F.uf, T = duT(F), e = uHitAge(k, DU_SHUT, DU_SSTOP), p = [F.ux - d * DU_LAND, GROUND - 30], R = e < DU_SSTOP ? 30 + 330 * uOut(e / 9) + e * 2.2 : 452 + 40 * (e - DU_SSTOP), fade = 1 - uSpan(k, DU_END - 40, DU_END - 8), q = clamp(1 - e / 46, 0, 1);
  if (R < 1500) { c.save(); c.beginPath(); c.rect(-VX - 600, -600, VW + 1200, H + 1200); duRag(c, p[0], p[1], R, e); c.clip('evenodd'); duPic(c); c.globalAlpha = 0.4; c.fillStyle = '#07040e'; c.fillRect(-VX - 600, -600, VW + 1200, H + 1200); c.restore(); duRagEdge(c, p[0], p[1], R, e, clamp(1.3 - R / 1250, 0, 1)); }
  c.globalAlpha = 0.34 * fade; c.fillStyle = '#150a34'; c.fillRect(-VX - 400, -400, VW + 800, H + 800); c.globalAlpha = 1;
  if (q > 0) { c.save(); duIn(c, T); const w = 5 * q * q; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const u = lerp(DU_U0, DU_U1, (i + 0.5) / 14); c.globalAlpha = 0.4 * q; drawGlow(c, flashSprite(DKV), u, duMid(u) * 0.5, 34); } for (const [m, col, a] of [[0.8, '170,120,255', 0.45], [0.42, '255,252,255', 1]]) { c.fillStyle = `rgb(${col})`; c.globalAlpha = a * Math.min(1, q * 1.6); c.beginPath(); const n = 70, P0 = [], Q = []; for (let i = 0; i <= n; i++) { const u = lerp(lerp(DU_U0, DU_C, 0.5 * (1 - q)), lerp(DU_U1, DU_C, 0.5 * (1 - q)), i / n), s = Math.pow(Math.sin(Math.PI * i / n), 0.6) * w * m * (0.35 + 1.0 * duVn(u * 0.03, 3)), y = duMid(u) * 0.5; P0.push([u, y - s]); Q.push([u, y + s]); } duPath(c, P0, Q); c.fill(); }
    const n = lite() ? 22 : 60; for (let i = 0; i < n; i++) { const h = j => uHash(i * 5.3 + j + 3), l = 18 + 26 * h(1), v = e / l; if (v >= 1) continue; const u = lerp(DU_U0, DU_U1, h(2)), S = h(3) < 0.5 ? -1 : 1, D = (30 + 300 * h(4) * h(4)) * uOut(v), L = (14 + 60 * h(5)) * (1 - v), x = u + (u - DU_C) * 0.3 * uOut(v), y = duMid(u) * 0.5 + S * D, w = (0.6 + 2 * h(6)) * (1 - v); c.globalAlpha = (1 - v) * (0.4 + 0.6 * h(7)); c.fillStyle = h(8) < 0.5 ? '#f3ecff' : '#a274ff'; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x, y + S * L); c.lineTo(x + w, y); c.lineTo(x, y - S * L * 0.3); c.fill(); } c.restore(); }
  duScars(c, F, e);
  // 地面被砸塌：裂缝、翘起来的地板、炸开的黑烟
  uCracks(c, p[0], GROUND + 10, e < DU_SSTOP ? 330 + 150 * uOut(e / 5) : 520, 23, '150,96,255', uOut((e + 1) / 5), (1.25 - e / 90) * fade); c.globalAlpha = 1;
  uGlow(c, p[0], GROUND - 40, 620, DKV, 0.85 * Math.exp(-e / 26), 0.7); { const a = 1 - uSpan(e, 58, 92), b = e * 0.4; if (a > 0) { for (const [dx, dl, w, H1, q, f] of [[-285, 3, 560, 230, 0.7, 0], [285, 4, 580, 215, 0.7, 1], [-110, 1.5, 520, 380, 0.85, 1], [60, 0, 640, 520, 1, 0]]) fbDraw(c, 'ground', b - dl, p[0] + dx, GROUND + 16, w, H1, { ay: 1, a: q * a, flip: f, tint: 'dark' }); } }
  uSlabs(c, p[0], GROUND + 8, 22, 235, 31, e * 0.8, [196, 170, 255], [20, 12, 34], -1, 1.1 * Math.exp(-e / 60), uSpan(k, DU_END - 40, DU_END - 10));
  uRocks(c, p[0], GROUND, lite() ? 34 : 54, 57, e * 0.62, { sz: 1.5, sp: 1.05, lit: [170, 132, 255], dark: [18, 11, 28] });
  duReturn(c, F, p[0], e, fade); duFall(c, p[0], e, 0, fade); duTails(c, F, k, duClock(k)); uGlow(c, F.x, F.y - 105, 170, RGB.dark, 0.2 * fade); uRim(c, F, '#a47cff', -d * 2.6, -1.6, fade); dkSweep(c, F);
}
// 炸上天的石头一块一块掉回来：砸在地上弹一下，溅起一点灰，停住
function duFall(c, x, e, z, fade) {
  if (fade <= 0.02) return; for (let i = z; i < (lite() ? 8 : 22); i += 2) { const h = j => uHash(i * 6.9 + j + 31), T1 = 34 + 66 * h(1), a = -Math.PI / 2 + (h(2) - 0.5) * 1.5, X1 = x + (h(3) < 0.5 ? -1 : 1) * (50 + 330 * h(4)), Y1 = GROUND + 6 + (z ? 18 : -2) + 8 * h(5), H1 = 170 + 300 * h(6), s = (0.07 + 0.36 * h(7) * h(7)) * (z ? 1.25 : 1), u = e / T1; if (e < 2) continue; let X = lerp(x, X1, Math.min(1, u)), Y = u < 1 ? lerp(GROUND - 20, Y1, u) - 4 * H1 * u * (1 - u) : Y1, r = h(8) * 6 + e * 0.16 * (h(9) - 0.5) * 2; const b = e - T1; if (b >= 0) { r = h(8) * 6 + (T1 + 14 * uOut(b / 16)) * 0.32 * (h(9) - 0.5); if (b < 11) Y -= 13 * Math.sin(Math.PI * b / 11) * (0.5 + h(10)); X = X1 + (X1 - x) * 0.05 * uOut(b / 14); if (b < 20) { c.fillStyle = '#6a5d8c'; c.globalAlpha = 0.5 * (1 - b / 20) * fade; c.beginPath(); for (let j = 0; j < 6; j++) { const q = (j - 2.5) * 0.7, l = (12 + 60 * s) * uOut(b / 9); duLeaf(c, X1 + q * 5, Y1 + 5, X1 + q * l * 0.7, Y1 - 3 - l * 0.12 * (3 - Math.abs(q)), X1 + q * l * 1.3, Y1 - l * 0.2, 1 + 3 * s * 6 * (1 - b / 20)); } c.fill(); } } duRub(c, i, X, Y - s * 26, s, r, fade, 0.12); }
}
// 影子一缕缕贴着地面流回他脚下；裂缝里还剩一点光，往上飘着余烬
function duReturn(c, F, x, e, fade) {
  const a = uSpan(e, 34, 50) * fade; c.save(); c.globalCompositeOperation = 'lighter'; for (const [m, col] of [[0, '#b48cff'], [1, '#f4ecff']]) { c.fillStyle = col; c.globalAlpha = 0.85 * fade * uSpan(e, 8, 20); c.beginPath(); for (let i = m; i < (lite() ? 14 : 44); i += 2) { const h = j => uHash(i * 4.3 + j + 51), T0 = 36 + 40 * h(1), u = (e / T0 + h(2)) % 1, X = x + (h(3) - 0.5) * 760 + 8 * Math.sin(u * 7 + i), Y = GROUND + 10 + 22 * (h(4) - 0.5) - 120 * u * (0.3 + h(5)), s = (0.7 + 1.8 * h(6) * h(6)) * Math.sin(Math.PI * u); c.moveTo(X + s, Y); c.ellipse(X, Y, s, s * 1.7, 0, 0, TAU); } c.fill(); } c.restore(); if (a <= 0.02) return;
  c.save(); const y = GROUND + 7, n = lite() ? 7 : 18; for (const [w, col, al] of [[1.8, '#8d5cff', 0.5], [0, '#05020c', 0.95]]) { c.fillStyle = col; c.globalAlpha = al * a; c.beginPath(); for (let i = 0; i < n; i++) { const h = j => uHash(i * 5.3 + j + 91), T0 = 34 + 26 * h(1), u = (e / T0 + h(2)) % 1, q = uEase(u), X = lerp(x + (h(3) - 0.5) * 240, F.x + (h(4) - 0.5) * 40, q), l = (26 + 70 * h(5)) * Math.sin(Math.PI * u), s = F.x > x ? 1 : -1, Y = y + (h(6) - 0.5) * 20 * (1 - q), v = 7 * Math.sin(u * 9 + i); duLeaf(c, X - s * l, Y + v * 0.4, X, Y - v, X + s * l, Y, (1.4 + 4 * h(7)) * Math.sin(Math.PI * u) + w * 0.5); } const R = 34 + 40 * uSpan(e, 40, 90); for (let i = 0; i <= 26; i++) { const b = i / 26 * TAU, r = R * (1 + 0.5 * (duVn(Math.cos(b) * 2 + 7, Math.sin(b) * 2 + e * 0.05) - 0.4)) + w; c[i ? 'lineTo' : 'moveTo'](F.x + Math.cos(b) * r, y + Math.sin(b) * r * 0.18); } c.closePath(); c.fill(); } c.restore();
}
function duAfterFront(c, F, k, U) {   // 光屑慢慢熄掉
  const d = F.uf, e0 = uHitAge(k, DU_SHUT, DU_SSTOP), e = e0 - DU_SSTOP, T = duT(F), p = duW(T, DU_C, 0), x = F.ux - d * DU_LAND;
  uSlabs(c, x, GROUND + 12, 16, 215, 47, e0 * 0.8, [206, 184, 255], [22, 13, 38], 1, 1.1 * Math.exp(-e0 / 60), uSpan(k, DU_END - 40, DU_END - 10)); uRocks(c, x, GROUND + 6, lite() ? 8 : 18, 91, e0 * 0.7, { sz: 2.1, sp: 0.95, lit: [190, 156, 255], dark: [18, 11, 28] });
  if (e0 < 46) { c.save(); for (const [m, col, a] of [[0, '#d9c6ff', 0.5], [1, '#8a6ad8', 0.4]]) { c.fillStyle = col; c.globalAlpha = a * (1 - e0 / 46); c.beginPath(); for (let i = m; i < (lite() ? 20 : 56); i += 2) { const h = j => uHash(i * 3.7 + j + 130), s = h(1) < 0.5 ? -1 : 1, u = uOut(Math.min(1, e0 / (22 + 22 * h(2)))), X = x + s * (60 + (260 + 620 * h(3)) * u), Y = GROUND + 6 - 150 * h(4) * h(4) * (0.4 + u) - 30 * u * h(5), l = (60 + 190 * h(6)) * (1 - 0.75 * u) + 6; duLeaf(c, X - s * l, Y + 4, X - s * l * 0.4, Y, X, Y - 5 * h(7), (0.8 + 2.8 * h(8)) * (1 - 0.5 * u)); } c.fill(); } c.restore();
    if (!lite()) for (let i = 0; i < 14; i++) { const h = j => uHash(i * 6.1 + j + 150), b = -0.25 - 2.6 * h(1), q = e0 / (30 + 16 * h(2)); if (q >= 1) continue; const r = (180 + 420 * h(3)) * uOut(q); duGlass(c, i, x + Math.cos(b) * r, GROUND - 40 + Math.sin(b) * r * 0.8 + 260 * q * q, 0.12 + 0.34 * h(4) * h(4), h(5) * 6 + e0 * 0.12 * (h(6) - 0.5), Math.cos(e0 * (0.12 + 0.2 * h(7)) + i), Math.min(1, (1 - q) * 3)); } }
  uSparks(c, x, GROUND - 10, 60, 71, e0 * 0.8, { spread: 1.5, sp: 1.35, blue: true, life: 44, sz: 1.3 }); duFall(c, x, e0, 1, 1 - uSpan(k, DU_END - 40, DU_END - 10)); if (e < 0) return;
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0, m = lite() ? 16 : 44; i < m; i++) { const h = j => uHash(i * 3.9 + j + 90), l = 50 + 50 * h(1), q = e / l; if (q >= 1) continue; const x = p[0] + (h(2) - 0.5) * 900 + 14 * Math.sin(e * 0.05 + i), y = p[1] + (h(3) - 0.5) * 380 + e * (0.5 + 1.1 * h(4)), s = 0.7 + 1.9 * h(5) * h(5); c.globalAlpha = Math.sin(Math.PI * Math.min(1, q * 1.2 + 0.1)) * 0.9; c.fillStyle = h(6) < 0.4 ? '#ffffff' : '#b58cff'; c.beginPath(); c.ellipse(x, y, s, s * 1.8, h(7) * 3, 0, TAU); c.fill(); } c.restore();
}
// 停在半空的灰尘：一动不动，只有镜头在动；黑线出现以后，慢慢往线上掉（z：0 远 1 近）
function duMotes(c, F, k, z) {
  const a = uSpan(k, 8, 22), T = duT(F), g = uIn(uSpan(k, DU_LINE, DU_RIP + 14)); if (a <= 0) return; const n = (lite() ? 14 : 34) >> z, C = ULT_C, p = z ? 1.35 : 0.8; c.save(); c.fillStyle = '#f2effa';
  for (let i = 0; i < n; i++) { const h = j => uHash(i * 3.7 + j + z * 50); let x = F.ux + (h(1) - 0.5) * 1150, y = GROUND - 20 - 430 * h(2); const s = (z ? 2.4 : 1.3) + 2.6 * h(3) * h(3); if (z && Math.abs(x - F.ux) < 260) continue; const v = duUV(T, x, y)[1] * g; x -= T.nx * v; y -= T.ny * v; c.globalAlpha = a * (0.22 + 0.5 * h(4)); c.save(); c.translate(x + (x - C.x) * (p - 1) * (1 - g), y + (y - C.y) * (p - 1) * (1 - g)); c.rotate(g > 0.01 ? Math.atan2(T.ny, T.nx) : h(5) * TAU); c.beginPath(); c.ellipse(0, 0, s * (1.7 + 9 * g), s * 0.7 * (1 - 0.5 * g), 0, 0, TAU); c.fill(); c.restore(); }
  c.restore();
}

// ---------- 砍中 ----------
const duBusy = t => DU_SHADE.some(h => { const e = t - DU_AT(h[0]); return e >= 0 && e < 9; });   // 刚砍中的几拍：眼睛只看刀，背景少画一点，把时间让给刀光
// 他胸口现在在哪（人转了多少就跟着转）
const duChest = o => { const r = o.heldRot || 0; return [o.x + o.face * Math.sin(r) * 38, o.y - o.sk.hipH - Math.cos(r) * 38]; };   // 人是绕着胯转的
// 一刀砍进去：一道带弧的刀光（尾巴细、刀头宽，边是毛的）从身上划过去，旁边跟着几根断开的细丝，碎光顺着刀走的方向喷出去。p 多重，e 砍中后第几拍（顿帧也走）
function duSlash(c, x, y, a, p, e, sd, z = 2, f = {}) {   // z：0 人后面（整道刀光）、1 人前面（一线白、细丝、碎光：人一直是完整的）、2 都画
  if (e < 0 || e > 14 + 12 * p) return; const L = lite(), h = j => uHash(sd * 7.7 + j), len = f.len || (125 + 250 * p) * (0.8 + 0.5 * h(1)), bend = f.len ? f.bend : (h(2) < 0.5 ? -1 : 1) * len * (0.13 + 0.16 * h(3)), run = uOut((e + 1.6) / 2.6), tail = e < 4 ? 0 : uIn((e - 4) / 15), w = (e < 3 ? 1 : Math.exp(-(e - 3) / 3.4)) * (7 + 15 * p) * (f.w || 1) + 0.5, al = 1 - uSpan(e, 9, 14 + 6 * p);
  c.save(); c.translate(x, y); c.rotate(a);
  const arc = (o, k, u0, u1, seed) => { const n = k < 0.3 ? 9 : 18, A = [], B = []; for (let i = 0; i <= n; i++) { const q = lerp(u0, u1, i / n), v = q * 2 - 1, W0 = w * k * Math.pow(Math.sin(Math.PI * Math.pow(i / n, 1.55)), 0.8) * (0.75 + 0.6 * duVn(q * 9 + seed, sd)), Y = bend * (1 - v * v) - bend * 0.86 + o; A.push([v * len, Y - W0]); B.push([v * len, Y + W0 * 0.55]); } c.beginPath(); duPath(c, A, B); c.fill(); };
  if (run > tail) {
    if (z !== 1) { c.globalAlpha = al * 0.7; c.fillStyle = '#06020e'; arc(1 + w * 0.3, 1.5, tail, run, 1); } c.globalCompositeOperation = 'lighter';
    for (const [k, col, q] of z === 1 ? [[0.42, '#b084ff', 0.7], [0.26, '#ffffff', 1]] : [[2.1, `rgb(${DKV})`, 0.45], [1.3, '#b084ff', 0.7], [0.62, '#ffffff', 1]]) { c.globalAlpha = al * q; c.fillStyle = col; arc(0, k, tail, run, 2); }
    if (z !== 1 && !L && w > 3) { for (let i = 0; i < (w > 16 ? 16 : 10); i++) { const u0 = h(i + 60) * 0.35, u1 = Math.min(run, u0 + 0.4 + 0.5 * h(i + 70)); if (u1 <= u0 + tail) continue; const ink = i % 3 === 0, o = (h(i + 80) - 0.45) * w * (ink ? 0.95 : 2.3); c.globalCompositeOperation = ink ? 'source-over' : 'lighter'; c.globalAlpha = al * (ink ? 0.75 : 0.8); c.fillStyle = ink ? '#6a3ae0' : i % 3 === 1 ? '#e9dcff' : '#7a45ff'; arc(o, (0.05 + 0.1 * h(i + 90)) * (ink ? 1.2 : 1), u0 + tail, u1, i + 9); } c.globalCompositeOperation = 'lighter'; }   // 刀光里一根根的丝：几根墨色、几根紫、几根亮
    if (z) for (let i = 0; i < (L ? 2 : 5); i++) { const u0 = h(i + 10) * 0.5, u1 = Math.min(run, u0 + 0.25 + 0.4 * h(i + 20)); if (u1 <= u0 + tail) continue; c.globalAlpha = al * (0.45 + 0.5 * h(i + 30)); c.fillStyle = i % 2 ? '#b691ff' : '#f7f2ff'; arc((h(i + 40) - 0.5) * (34 + 60 * p), 0.1 + 0.16 * h(i + 50), u0 + tail, u1, i + 5); }
  }
  // 喷出去的碎光：大半往刀头那边，几根往回溅；长短差很多，越飞越细
  const m = z ? Math.round(((L ? 9 : 13) + 16 * p) * (f.few || 1)) : 0; if (m) for (const [k, col, bs] of [[2.1, '#07020f', 'source-over'], [1, '#a978ff', 'lighter'], [0.55, '#ffffff', 'lighter']]) { c.globalCompositeOperation = bs; c.fillStyle = col; c.globalAlpha = k > 2 ? 0.7 : 0.95; c.beginPath(); for (let i = 0; i < m; i++) { const g = j => uHash(sd * 3.1 + i * 5.3 + j), lf = 7 + 15 * g(1), u = (e + 0.8) / lf; if (u >= 1 || (k > 2 && (i % 2 || uOut(u) * (60 + 330 * g(5) * g(5)) < 110))) continue; const back = g(2) > 0.74, b = (back ? Math.PI : 0) + (g(3) - 0.5) * (back ? 1.1 : 1.5) * (0.35 + g(4)), v = (60 + 330 * g(5) * g(5)) * (0.55 + 0.75 * p), r = 10 + v * uOut(u), l = (26 + 150 * g(6) * g(6) * g(6)) * (0.6 + 0.6 * p) * (1 - u), z = (1 + 3.6 * g(7) * g(7)) * (1 - u * 0.8) * k, C = Math.cos(b), S = Math.sin(b), X = C * r, Y = S * r + 34 * u * u * (Math.cos(a) > 0 ? 1 : -1); c.moveTo(X + C * l, Y + S * l); c.lineTo(X - S * z, Y + C * z); c.lineTo(X - C * l * 0.35, Y - S * l * 0.35); c.lineTo(X + S * z, Y - C * z); c.closePath(); } c.fill(); }
  c.restore();
}
// 每砍一刀，世界暗一下
function duCutDim(c, t) { let g = 0; for (const h of DU_CUTS) { const e = t - DU_AT(h[0]); if (e >= 0) g = Math.max(g, (0.25 + 0.4 * h[4]) * Math.exp(-e / 7)); } if (g > 0.02) { c.globalAlpha = g; c.fillStyle = '#05020c'; c.fillRect(-VX - 400, -400, VW + 800, H + 800); c.globalAlpha = 1; } }
// 十三刀的画面：z = 0 在人后面（影子月牙、飞过来的影刀），z = 1 在人前面（刀光、尖刺、飞出去的影刀）
function duHitFx(c, F, k, t, z) {
  if (k < DU_CUTS[0][0] - 8 || k >= DU_BLADE) return; const o = F.opp, d = F.uf, [x, y] = duChest(o), T = duT(F);
  let fl = 0; if (z === 1) { for (const h of DU_HITS) { const e = t - DU_AT(h[0]); if (e >= 0 && e < 2) fl = 0.35 + 0.35 * h[4]; } if (k >= DU_RIP && t - DU_TR < 2) fl = 0.7; if (fl) { c.save(); c.translate(ultJolt(F), 0); uBacklit(c, o, '#f1e9ff', fl); c.restore(); } }
  DU_HITS.forEach((h, i) => {
    const e = t - DU_AT(h[0]), p = h[4], a = d > 0 ? h[3] : Math.PI - h[3], cut = i < DU_CUTS.length; if (e < -7 || e > 26) return;
    if (z === 0 && e >= 0) uGlow(c, x, y, 170 + 240 * p, DKV, (0.6 + 0.4 * p) * Math.exp(-e / 6));
    if (cut) {
      if (z === 0 && e >= 0 && e < 14) { const R = 120 + 150 * p; duMoon(c, x - Math.cos(a - 1.57) * R, y - Math.sin(a - 1.57) * R, R, a - 1.57, Math.exp(-e / 4.5), 1, 0); }
    } else duBladeFly(c, F, i, i - DU_CUTS.length, e, x, y, p, z, t);
    const fm = duForm(F, i); for (const [n, f] of fm.entries()) if (e >= f.dl) duSlash(c, x + f.ox, y + f.oy, f.a, p, e - f.dl, i + 3 + n * 11, z, { ...f, few: fm.length > 1 ? 0.55 : 1 });
    duHitBits(c, F, i, cut ? -1 : i - DU_CUTS.length, e, x, y, a, p, z);
    if (z && !cut && e >= 0 && e < 18 && !lite()) for (let n = 0; n < 3 + 5 * p; n++) { const h = q => uHash(i * 7.1 + n * 3.3 + q), b = h(1) * TAU, r = 40 + (120 + 230 * h(2)) * uOut(e / 18) * (0.6 + 0.6 * p); duGlass(c, n + i, x + Math.cos(b) * r, y + Math.sin(b) * r * 0.85 + 0.5 * e * e * 0.5, (0.1 + 0.24 * h(3)) * (0.7 + 0.5 * p), b + e * 0.2 * (h(4) - 0.5), Math.cos(e * (0.2 + 0.3 * h(5)) + h(6) * 6), 1 - e / 18); }   // 碎掉的空间溅出来，像玻璃
  });
  if (k >= DU_RIP) { const e = t - DU_TR; if (e < 27) duSlash(c, x, y, Math.atan2(T.ty, T.tx), 1.15, e, 40, z); }
}
// 衣服的碎片是什么颜色（对手穿什么就飞什么）
const DU_RAG = { red: ['#a01c26', '#7a121b', '#24242b'], gold: ['#e9e6ee', '#b9b5c4', '#2c2c34'], dark: ['#8fd0c8', '#5f9f99', '#34383f'] };
// 一圈被砍开的气：粗细不匀、断断续续，rx ry 扁圆，r 转多少
function duAir(c, x, y, rx, ry, r, w, al, sd) {
  if (al <= 0.02 || rx < 4) return; const n = 48, A = [], B = []; c.save(); c.translate(x, y); c.rotate(r); c.globalAlpha = al; for (let i = 0; i <= n; i++) { const b = i / n * TAU, C = Math.cos(b), S = Math.sin(b), q = Math.pow(clamp(duVn(C * 2.4 + sd, S * 2.4 + sd) * 1.7 - 0.25, 0, 1), 2) * w, g = 1 + 0.08 * (duVn(C * 5 + sd, S * 5) - 0.5); A.push([C * rx * g + C * q, S * ry * g + S * q]); B.push([C * rx * g - C * q * 0.5, S * ry * g - S * q * 0.5]); } c.beginPath(); duPath(c, A, B); c.fill(); c.restore();
}
// 每一下砍中，除了刀光还有什么：碎布、火星、气浪圈。七把影刀各不一样（n < 0 是身上爆开的六刀）
function duHitBits(c, F, i, n, e, x, y, a, p, z) {
  if (e < 0 || e > 26) return; const lo = lite(), o = F.opp, C = Math.cos(a), S = Math.sin(a), u = e / 26, col = DU_RAG[o.id] || DU_RAG.red; c.save();
  if (z) for (let q = 0, m = lo ? 2 : Math.round(2 + 4 * p); q < m; q++) { const h = j => uHash(i * 9.1 + q * 5.7 + j + 3), b = a + (h(1) - 0.5) * 2.2 + (h(2) < 0.3 ? Math.PI : 0), v = 46 + (30 + 190 * h(3)) * (0.6 + 0.6 * p) * uOut(u), X = x + Math.cos(b) * v, Y = y + Math.sin(b) * v + 60 * u * u, l = 9 + 13 * h(4), w = 3 + 3.5 * h(5), f = Math.cos(e * (0.22 + 0.25 * h(5)) + h(6) * 6), bd = 7 * Math.sin(e * 0.35 + q * 2), T = []; if (Math.cos(b + Math.PI / 2 - (o.heldRot || 0)) > 0.35) continue; for (let j = 0; j <= 6; j++) { const r = j / 6 * 2 - 1; T.push([r * l, bd * (1 - r * r) - w * (0.8 + 0.5 * h(j + 10))]); } for (let j = 6; j >= 0; j--) { const r = j / 6 * 2 - 1; T.push([r * l + 2 * (h(j + 30) - 0.5), bd * (1 - r * r) + w * (0.7 + 0.6 * h(j + 20))]); }
    c.save(); c.translate(X, Y); c.rotate(h(7) * 6 + e * 0.13 * (h(8) - 0.5)); c.scale(1, (0.25 + 0.75 * Math.abs(f)) * (f < 0 ? -1 : 1)); c.globalAlpha = Math.min(1, (1 - u) * 3); c.fillStyle = col[h(9) < 0.45 ? 0 : 2]; c.strokeStyle = '#0a0612'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.beginPath(); T.forEach((g, j) => c[j ? 'lineTo' : 'moveTo'](g[0], g[1])); c.closePath(); c.stroke(); c.fill(); c.globalAlpha *= 0.45; c.fillStyle = '#07040d'; c.beginPath(); duLeaf(c, -l, 1, 0, bd + w * 0.8, l, 1, w * 0.4); c.fill(); c.restore(); }   // 碎布条：打着卷，翻着飘
  c.globalCompositeOperation = 'lighter'; const g = uOut(e / 13), k = Math.max(0, 1 - e / 14), w = (3 + 7 * p) * k; c.fillStyle = '#b594ff';
  if (z) ;   // 气浪在人后面，不挡脸
  else if (n < 0 || lo) duAir(c, x, y, (70 + 150 * p) * g, (26 + 50 * p) * g, a + Math.PI / 2, w, 0.75 * k, i * 3.1);
  else if (n === 0) for (let j = 0; j < 3; j++) { const q = clamp((e - j * 2) / 12, 0, 1); duAir(c, x + C * (j * 62 - 40 + 60 * q), y + S * (j * 62 - 40 + 60 * q), 15 + 12 * j + 26 * q, 48 + 30 * j * (1 - q) + 46 * q, a, w * 0.9, 0.8 * (1 - q), j * 5 + 2); }   // 直刺：一串气环顺着刀穿过去
  else if (n === 1) { c.globalAlpha = 0.8 * k; c.beginPath(); for (let j = 0; j < 22; j++) { const h = q => uHash(j * 4.1 + q + 200), b = -Math.PI / 2 + (h(1) - 0.5) * 1.1, r = (50 + 260 * h(2)) * g, l = (20 + 70 * h(3)) * k; duLeaf(c, x + Math.cos(b) * r, y + 60 + Math.sin(b) * r, x + Math.cos(b) * (r + l * 0.5) + 6, y + 60 + Math.sin(b) * (r + l * 0.5), x + Math.cos(b) * (r + l), y + 60 + Math.sin(b) * (r + l), 0.6 + 2 * h(4)); } c.fill(); duAir(c, x, y + 74, 150 * g, 24 * g, 0, w, 0.7 * k, 7); }   // 上挑：一蓬往上喷，脚下一圈
  else if (n === 2) { for (const b of [a, a + 1.64]) for (const s of [0, Math.PI]) { const l = 190 * g; c.globalAlpha = k; c.beginPath(); duLeaf(c, x, y, x + Math.cos(b + s) * l * 0.3, y + Math.sin(b + s) * l * 0.3, x + Math.cos(b + s) * l, y + Math.sin(b + s) * l, 9 * k); c.fill(); } duAir(c, x, y, 96 * g, 96 * g, 0, w * 0.8, 0.6 * k, 12); }   // 十字：四个角的星芒
  else if (n === 3) { duAir(c, x, y, 330 * g, 34 * g, a, w * 1.5, 0.85 * k, 15); duAir(c, x, y, 210 * uOut(e / 18), 60 * g, a, w * 0.8, 0.5 * k, 18); }   // 横扫：拦腰一圈很宽的扁环
  else if (n === 4) { c.globalAlpha = 0.85 * k; for (let j = 0; j < 5; j++) { const b0 = j / 5 * TAU + e * 0.22, A = [], B = []; for (let q = 0; q <= 14; q++) { const v = q / 14, r = (46 + 140 * v) * (0.5 + 0.5 * g), b = b0 + 2.1 * v, z = (0.5 + 3.2 * p) * Math.sin(Math.PI * v) * k; A.push([x + Math.cos(b) * (r + z), y + Math.sin(b) * (r + z) * 0.75]); B.push([x + Math.cos(b) * (r - z), y + Math.sin(b) * (r - z) * 0.75]); } c.beginPath(); duPath(c, A, B); c.fill(); } }   // 回旋：甩出去的五条旋臂
  else if (n === 5) { c.globalAlpha = 0.9 * k; c.beginPath(); for (let j = 0; j < 27; j++) { const h = q => uHash(j * 3.7 + q + 260), o = (j % 3 - 1) * 60, r = (h(1) * 330 - 90) + 90 * g, l = (14 + 60 * h(2)) * k, X = x - S * o + C * r, Y = y + C * o + S * r; duLeaf(c, X, Y, X + C * l * 0.5, Y + S * l * 0.5, X + C * l, Y + S * l, 0.8 + 2.4 * h(3)); } c.fill(); for (const o of [-60, 0, 60]) duAir(c, x - S * o, y + C * o, 24 * g, 62 * g, a, w * 0.6, 0.6 * k, 20 + o); }   // 三爪：三排火星
  else { for (const [r, z] of [[270, 1.6], [160, 0.9]]) duAir(c, x, y + 30, r * g, r * 0.2 * g, 0, w * z, 0.9 * k, r); c.globalAlpha = 0.7 * k; c.beginPath(); for (let j = 0; j < 20; j++) { const h = q => uHash(j * 5.3 + q + 300), X = x + (h(1) - 0.5) * 420, Y = y - 200 + 420 * h(2) + 60 * g, l = 40 + 150 * h(3); duLeaf(c, X, Y - l, X, Y, X, Y + l, 0.7 + 2 * h(4)); } c.fill(); }   // 断头：往下压的风，横着推开两圈
  // 火星：甩出去、往下掉、越来越小
  if (z) { c.fillStyle = '#ffffff'; c.beginPath(); for (let q = 0, m = lo ? 8 : 18 + 16 * p; q < m; q++) { const h = j => uHash(i * 6.3 + q * 3.9 + j + 70), b = a + (h(1) - 0.5) * 2.6, r = (30 + 260 * h(2) * h(2)) * uOut(e / 20) * (0.7 + 0.5 * p), X = x + Math.cos(b) * r, Y = y + Math.sin(b) * r + 90 * u * u * (0.5 + h(3)), s = (0.7 + 1.9 * h(4) * h(4)) * (1 - u); if (s < 0.1) continue; c.moveTo(X + s, Y); c.arc(X, Y, s, 0, TAU); } c.globalAlpha = 0.95; c.fill(); } c.restore();
}
// 影刀的刀身：刀脊、一道道水波一样的刀纹；后面拖着被带起来的墨丝。画在 dkBlade 上面，坐标跟着刀走
function duGrain(c, x, y, a, len, th, al, flip, t, sd) {
  if (al < 0.05 || lite()) return; const w = len * 0.17 * th; c.save(); c.translate(x, y); c.rotate(a); c.scale(1, flip ? -1 : 1);
  for (const [m, col, q] of [[0, '#5b34c0', 0.75], [1, '#c9b2ff', 0.5]]) { c.fillStyle = col; c.globalAlpha = al * q; c.beginPath(); for (let i = m; i < 14; i += 2) { const h = j => uHash(i * 4.7 + j + sd), x0 = len * (0.06 + 0.6 * h(1)), l = len * (0.1 + 0.2 * h(2)), Y = w * (h(3) * 0.62 - 0.2) * (1 - 0.55 * x0 / len), v = w * 0.09 * (h(4) - 0.5) * 4; duLeaf(c, x0, Y, x0 + l * 0.5, Y + v, x0 + l, Y - v * 0.4 - w * 0.08, (0.6 + 1.3 * h(5)) * (1 - 0.3 * m)); } c.fill(); }
  c.fillStyle = '#f4edff'; c.globalAlpha = al * 0.7; c.beginPath(); duLeaf(c, len * 0.05, -w * 0.04, len * 0.5, w * 0.03, len * 0.95, -w * 0.12, 1.5); c.fill();   // 刀脊
  for (const [e, col, q] of [[1.2, '#8a5cff', 0.45], [0, '#07030f', 0.9]]) { c.fillStyle = col; c.globalAlpha = al * q; c.beginPath(); for (let i = 0; i < 13; i++) { const h = j => uHash(i * 5.9 + j + sd + 30), x0 = len * 0.7 * h(1), Y = w * (h(2) - 0.55) * 0.9, l = len * (0.22 + 0.5 * h(3)), s = Math.sin(t * 0.22 + i * 1.7) * w * 0.3; duLeaf(c, x0 + 14, Y, x0 - l * 0.5, Y + s, x0 - l, Y - s * 1.4 - w * 0.1, 1.2 + 3.4 * h(4) * h(4) + e); } c.fill(); }   // 墨丝
  c.restore();
}
// 影刀飞过来、穿过去：每把的刀形、来的方向都不同，后面拖着两道残影和破开的风
const DU_FLY = [0.72, 0, 1.15, 1.7, 0, 1.05, 2.1];
function duBladeFly(c, F, i, n, e, x, y, p, z, t) {
  const h = DU_HITS[i], d = F.uf, T = duT(F), v0 = duW(T, DU_C, 0), fm = duForm(F, i), PRE = n === 6 ? 7 : 6;
  if (n === 1 || n === 4) {   // 月牙：2 从脚下翻上来，5 转着绕他一圈
    if (e < -PRE || e > 13 || z !== (e < 0 || n === 1 ? 0 : 1) && n === 1) return; const u = clamp((e + PRE) / PRE, 0, 1), al = e > 6 ? 1 - (e - 6) / 7 : Math.min(1, u * 2.5), R = n === 1 ? 150 : 128, X = lerp(v0[0], x, uIn(u)), Y = lerp(n === 1 ? y + 260 : v0[1], y, n === 1 ? uOut(u) : uIn(u)), k = n === 1 ? 0.4 + 0.6 * u : 0.35 + 0.65 * u;
    c.save(); c.translate(X, Y); c.scale(d, 1); if (n === 1) for (const g of [0.5, 0]) dkMoon(c, 0, R * k * 1.15, 0.7 - 2.5 * uOut(clamp((e - g * 3 + PRE) / 11, 0, 1)), 0.7, -1, al * (g ? 0.35 : 1)); else { const s = (e + PRE) * 0.62; c.scale(1, 0.62); if (z || e < 0) dkMoon(c, 1, R * k * 1.2, s, s - 5.6, 1, al, e < 0 ? 0 : 1); if (!z && e >= 0) dkMoon(c, 1, R * k * 1.2, s, s - 5.6, 1, al, -1); } c.restore(); return;
  }
  for (const [j, f] of fm.entries()) {
    const q = e - f.dl, len = Math.min(560, f.len * 1.05), th = DU_FLY[n], C = Math.cos(f.a), S = Math.sin(f.a), cx = x + f.ox, cy = y + f.oy;
    if (q < 0 && q >= -PRE && !z) { const at = u => { const w = Math.pow(u, 1.8); if (n === 0) return [lerp(v0[0], cx - C * len * 0.55, w), lerp(v0[1], cy - S * len * 0.55, w), lerp(Math.atan2(cy - v0[1], cx - v0[0]), f.a, w), 0.25 + 0.75 * w]; if (n === 3) { const b = f.a - d * (1 - w) * 1.5; return [cx - Math.cos(b) * len * 0.62, cy - Math.sin(b) * len * 0.62 - 90 * (1 - w), b, 0.7 + 0.3 * w]; } const back = (n === 6 ? 620 : 420) * (1 - w); return [cx - C * (len * 0.5 + back), cy - S * (len * 0.5 + back), f.a, n === 6 ? 1 : 0.5 + 0.5 * w]; }, u = (q + PRE) / PRE;
      for (const [g, a] of lite() ? [[0, 1]] : [[0.34, 0.16], [0.17, 0.34], [0, 1]]) { const m = at(Math.max(0, u - g)); dkBlade(c, m[0], m[1], m[2], len * m[3], { hot: 1, th, a: a * Math.min(1, u * 3), flip: n === 3 && d < 0 || n === 2 && j }); if (!g) duGrain(c, m[0], m[1], m[2], len * m[3], th, Math.min(1, u * 3), n === 3 && d < 0 || n === 2 && j, t, n * 7 + j); }
      const m = at(u); if (!lite()) { c.save(); c.translate(m[0], m[1]); c.rotate(m[2]); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#b89aff'; c.globalAlpha = 0.5 * u; c.beginPath(); for (let w = 0; w < 7; w++) { const r = o => uHash(w * 3.7 + o + i), Y = (r(1) - 0.5) * 120 * th, l = 120 + 260 * r(2); duLeaf(c, -l, Y, -l * 0.4, Y, 40 + 60 * r(3), Y * 0.6, 0.7 + 1.6 * r(4)); } c.fill(); c.restore(); }
    }
    if (q >= 0 && q < 11 && z === (q < h[1] ? 0 : 1)) { const g = q < h[1] - 1 ? q * 5 : h[1] * 5 + (q - h[1] + 1) * (n === 3 ? 30 : 78), o = 1 - uSpan(q, 7, 11), b = n === 3 ? f.a + d * 0.05 * q : f.a; for (const s of lite() ? [0] : [0.6, 0.3, 0]) dkBlade(c, cx + Math.cos(b) * (g - len * 0.5 - g * s * 0.5), cy + Math.sin(b) * (g - len * 0.5 - g * s * 0.5), b, len, { hot: 1, th, a: o * (s ? 0.42 - s * 0.4 : 1), flip: n === 3 && d < 0 || n === 2 && j }); duGrain(c, cx + Math.cos(b) * (g - len * 0.5), cy + Math.sin(b) * (g - len * 0.5), b, len, th, o, n === 3 && d < 0 || n === 2 && j, t, n * 7 + j); }
  }
}
// 全场最重的两下：影刀砍穿、砸到地上。先是一瞬间的剪影定格（只剩黑白紫），再露出颜色
function duStrike(c, F, k, U) {
  const o = F.opp, d = F.uf;
  if (k === DU_BLADE || (k > DU_BLADE && k < DU_BLADE + 16)) {
    const e = uHitAge(k, DU_BLADE, DU_BSTOP), [x, y] = duChest(o), ang = duStrikeA(F);
    if (e < 15) {   // 0~4 浅紫底黑影；5~14 黑底亮影，身上一道口子
      const neg = e >= 5, p2 = neg ? 1 - uSpan(e, 12, 15) * 0.5 : 1; U.screen(() => { c.globalAlpha = p2; uFill(c, neg ? '#07020f' : '#cdb8f4'); });
      c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = p2; c.fillStyle = neg ? '#5a2bc0' : '#08030f'; c.beginPath(); for (let i = 0; i < 46; i++) { const h = j => uHash(i * 3.3 + j + (e >> 1)), Y = (h(1) - 0.5) * 1100, X = (h(2) - 0.5) * 1900, l = 160 + 620 * h(3), w = (1 + 9 * h(4) * h(4)) * (0.4 + Math.min(1, Math.abs(Y) / 260)); if (Math.abs(Y) < 60) continue; c.moveTo(X - l, Y); c.lineTo(X, Y - w); c.lineTo(X + l, Y); c.lineTo(X, Y + w); c.closePath(); } c.fill(); c.restore();   // 顺着刀走的速度线
    }
    // 砍穿他的那道光：和虚空里那把影刀是同一道弧，从画面这头到那头，停顿里慢慢收细
    const w = (e < 5 ? 26 : 26 * Math.exp(-(e - 5) / 11)) + 1.6, al = 1 - uSpan(e, 30, 46), g = uOut((e + 1.5) / 3); if (al > 0) { const T = duT(F), D = duDrag(DU_BLADE), q = duUV(T, F.ux - d * D[0], GROUND - D[1] - 105); c.save(); duIn(c, T); c.translate(q[0] - Math.cos(DU_CUTA) * 860, q[1] - Math.sin(DU_CUTA) * 860); c.rotate(DU_CUTA); const b = -1.1 + 2.2 * g; c.globalAlpha = al * 0.95; c.fillStyle = '#05010c'; if (e >= 5) duArc(c, 864, -1.1, b, w * 1.5 + 3, 2.2, 0.3);
      if (e < 5) { c.fillStyle = '#08030f'; duArc(c, 860, -1.1, b, w * 2.1, 2.2, 0.3); c.fillStyle = '#ffffff'; duArc(c, 860, -1.1, b, w * 1.2, 2.2, 0.3); } else { c.globalCompositeOperation = 'lighter'; for (const [m, col, q2] of [[2, `rgb(${DKV})`, 0.45], [1.2, '#b88eff', 0.7], [0.68, '#ffffff', 1]]) { c.globalAlpha = al * q2; c.fillStyle = col; duArc(c, 860, -1.1, b, w * m + 0.6, 2.2, 0.3); } } c.restore(); }
    if (e >= 5 && e < 15) duSlash(c, x, y, ang, 1.35, (e - 5) * 0.6, 61);
    if (e < 15) {   // 人的剪影压在刀光上面：人是完整的，只有一道细光从身上过去
      const neg = e >= 5, p2 = neg ? 1 - uSpan(e, 12, 15) * 0.5 : 1; c.globalAlpha = p2; drawFighter(c, F, neg ? '#e9ddff' : '#08030f'); c.save(); c.translate(ultJolt(F), 0); if (neg) { uRimAt(c, o, '#08030f', 4, 3); uRimAt(c, o, '#08030f', -4, -3); } drawFighter(c, o, neg ? '#efe6ff' : '#08030f'); c.restore(); c.globalAlpha = 1; const T = duT(F), D = duDrag(DU_BLADE), q = duUV(T, F.ux - d * D[0], GROUND - D[1] - 105); c.save(); duIn(c, T); c.translate(q[0] - Math.cos(DU_CUTA) * 860, q[1] - Math.sin(DU_CUTA) * 860); c.rotate(DU_CUTA); c.fillStyle = neg ? '#3a1690' : '#ffffff'; duArc(c, 860, -0.2, 0.2, 5, 1, 0.3); c.restore();
    }
    if (e >= 15) duSlash(c, x, y, ang, 1.35, (e - 5) * 0.6, 61, 1);
  }
  if (k >= DU_SHUT) uImpact(c, U, k, DU_SHUT, F, F.ux - d * DU_LAND, GROUND - 40, '#d5c3f7', '#0a0316', '132,74,255', DU_SSTOP, 8, 7);
  if (k > DU_BLADE + 20 && k < DU_SHUT) { const [x, y] = duChest(o), D0 = duDrag(k - 2), D1 = duDrag(k), dx = -d * (D1[0] - D0[0]), dy = -(D1[1] - D0[1]), v = Math.hypot(dx, dy) || 1; c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const h = j => uHash(i * 4.1 + j + k * 0.37), Y = (h(1) - 0.5) * 150, l = Math.min(420, v * (3 + 9 * h(2))), w = 1 + 3.4 * h(3) * h(3); c.globalAlpha = 0.65 * uSpan(v, 4, 24); c.fillStyle = i % 3 ? '#a478ff' : '#f3ecff'; c.beginPath(); c.moveTo(-l - 40, Y); c.lineTo(-30 - 40 * h(4), Y - w); c.lineTo(-10, Y); c.lineTo(-30 - 40 * h(4), Y + w); c.fill(); } c.restore(); }   // 被砸下去时拖在后面的风
}
// 影刀那道光在屏幕世界里的方向：沿着大弧在他身上的切线
const duStrikeA = F => { const T = duT(F), b = DU_CUTA + Math.PI / 2, u = Math.cos(b), v = Math.sin(b); return Math.atan2(T.ty * u + T.ny * v, T.tx * u + T.nx * v); };
// ---------- 每一刀都撕开一道口子 ----------
// 六刀 + 七把影刀，每一刀的刀路上空间都真的裂开：和刀光同一道弧，看得到里面的虚空，有断口、有厚度，留在原地不合上。形状、长短、歪的方向各不相同。
// 收刀后那六道先开着，第七下天空沿着它们整个崩开（duLinks 是连过去的裂缝）；影刀那七道把大口子的边又劈出去；最后和大口子一起猛地合上
const DU_RN = 40;
// 七把影刀的样子：每把由几道刀路拼成 [偏多少角度, 半长, 弯多少, 离他胸口多远（垂直刀路）, 晚几拍, 粗细]
// 1 直刺：细长一根穿过去；2 上挑：小月牙从脚下翻上来；3 十字：两把从两边交叉；4 横扫：很长的大刀拦腰扫过；5 回旋：转着的月牙绕他割一圈；6 三爪：三道一起抓下来；7 断头：整把从天上直落
const DU_FORM = [
  [[0, 235, 4, 0, 0, 0.55]],
  [[0, 205, -104, 0, 0, 1]],
  [[0, 215, 22, 0, 0, 0.8], [1.64, 215, -22, 0, 4, 0.95]],
  [[0, 440, 96, 0, 0, 1.15]],
  [[0, 168, 84, 96, 0, 0.8], [2.09, 168, 84, 96, 3, 0.9], [4.19, 168, 84, 96, 6, 1]],
  [[0, 262, 40, -62, 0, 0.8], [0, 300, 44, 0, 2, 1], [0, 262, 40, 62, 4, 0.8]],
  [[0, 640, 14, 0, 0, 1.75]]
];
const duForm = (F, i) => { const h = DU_HITS[i], d = F.uf, S = DU_FORM[i - DU_CUTS.length]; return S ? S.map(([a, len, bend, off, dl, w]) => { const A = h[3] + a; return { a: d > 0 ? A : Math.PI - A, len, bend: bend * d, ox: -Math.sin(A) * off * d, oy: Math.cos(A) * off, dl, w }; }) : [{ a: d > 0 ? h[3] : Math.PI - h[3], ox: 0, oy: 0, dl: 0, w: 1 }]; };
// 第 i 刀的口子在哪、多大（只看这一局奥义定下来的位置，不看当前画面）
function duRipAt(F, i, f = duForm(F, i)[0], n = 0) {
  const h = DU_HITS[i], cut = i < DU_CUTS.length, d = F.uf, D = duDrag(h[0]), p = h[4], j = q => uHash((i + 3) * 7.7 + q), u = uEase(uSpan(h[0], DU_CUTS[0][0], DU_RIP)), hip = F.opp.sk.hipH, r = lerp(F.ur, 0, u) + d * D[2];
  const len0 = f.len || (125 + 250 * p) * (0.8 + 0.5 * j(1)), bend = f.len ? f.bend : (j(2) < 0.5 ? -1 : 1) * len0 * (0.13 + 0.16 * j(3)), ex = cut ? 0.92 : 1.08;
  return { i, cut, t0: DU_AT(h[0]) + f.dl, x: F.ux - d * D[0] - d * Math.sin(r) * 38 + f.ox, y: lerp(F.uy, GROUND, u) - D[1] - hip - Math.cos(r) * 38 + f.oy, a: f.a, len: len0 * ex, bend: bend * ex * ex, off: -0.86 * bend, w: cut ? 10 + 17 * p : (15 + 18 * p) * f.w, sk: (j(5 + n) - 0.5) * 0.9, sd: i * 13.7 + 2 + n * 5.3 };
}
// 口子现在开多大：沿着刀路从头撕到尾，弹开、晃两下；后面每砍一刀，前面的都跟着被震得张一下
function duRipOpen(R, t, sh) {
  const e = t - R.t0; let g = 1 + 0.16 * clamp(e / 60, 0, 1); for (let i = R.i + 1; i < DU_HITS.length; i++) { const q = t - DU_AT(DU_HITS[i][0]); if (q >= 0 && q < 20) g += 0.22 * Math.exp(-q / 5) * Math.cos(q * 0.7); }
  const b = t - DU_TR; if (R.cut && b >= 0) g += 0.5 * uOut(b / 10) + 0.2 * Math.exp(-b / 8) * Math.sin(b * 0.6);
  return g * sh;
}
function duRips(F, k, t) {   // 这一帧有哪些口子（算好形状）
  const O = []; if (k < DU_CUTS[0][0] || k >= DU_SHUT) return O; const q = uSpan(k, DU_SHUT - 15, DU_SHUT - 1), sh = k < DU_BLADE ? 1 : 1 - q * q, n = lite() ? 18 : DU_RN;
  for (let i = 0; i < DU_HITS.length; i++) for (const [fi, f] of duForm(F, i).entries()) {
    const R = duRipAt(F, i, f, fi), e = t - R.t0; if (e < 1) continue; const g = duRipOpen(R, t, sh), A = [], B = [], M = []; if (g < 0.02) continue;
    for (let j = 0; j <= n; j++) {
      const s = clamp((j + (j && j < n ? 0.7 * (uHash(j * 3.3 + R.sd) - 0.5) : 0)) / n, 0, 1), v = s * 2 - 1, v2 = clamp(v + R.sk * (1 - v * v) * 0.6, -1, 1), op = uOut((e - 0.6 - 3.4 * s) / 4.5) * (1 + 0.3 * Math.exp(-e / 7) * Math.sin(Math.max(0, e - 4 * s) * 0.75));
      const w = R.w * g * op * Math.pow(1 - v2 * v2, 1.15) * (0.4 + 1.25 * duVn(s * 4.6 + R.sd, 3)), my = R.bend * (1 - v * v) + R.off + (duVn(s * 7 + R.sd, 8) - 0.5) * R.w * 0.7 * op, x = v * R.len; M.push([x, my, w]);
      for (const S of [0, 1]) { const o = S * 40 + R.sd, sp = Math.pow(1 - Math.abs(2 * duVn(s * 9 + o, 9) - 1), 5), fl = Math.pow(1 - Math.abs(2 * duVn(s * 13 + o + 77, 5) - 1), 5), r = w * (0.8 + 0.7 * (duVn(s * 17 + o, 1.5) - 0.45) + 0.5 * (duVn(s * 47 + o, 2.5) - 0.5) + 1.0 * sp - 0.6 * fl); (S ? B : A).push([x + (S ? 1 : -1) * w * (0.7 * sp + 0.4 * fl), my + (S ? 1 : -1) * Math.max(0.5, r)]); }
    }
    const C = Math.cos(R.a), Z = Math.sin(R.a), W2 = P1 => P1.map(p => [R.x + C * p[0] - Z * p[1], R.y + Z * p[0] + C * p[1]]);
    O.push(Object.assign(R, { e, g, C, S: Z, M, LA: A, LB: B, A: W2(A), B: W2(B), W: Math.max(...M.map(m => m[2])) }));
  }
  return O;
}
// 影刀砍在虚空里的那一段：把虚空本身也撕开一层，露出更亮的底，过一会儿自己长回去
const duHeal = (F, k, t, L) => L.filter(R => !R.cut && R.e < 30).map(R => { const q = 1 - uIn(clamp((R.e - 6) / 24, 0, 1)), f = (P1, s) => P1.map((p, i) => { const m = R.M[i], x = R.x + R.C * m[0] - R.S * m[1], y = R.y + R.S * m[0] + R.C * m[1]; return [lerp(x, p[0], q * 0.85), lerp(y, p[1], q * 0.85)]; }); return { ...R, A: f(R.A), B: f(R.B), M: R.M.map(m => [m[0], m[1], m[2] * q * 0.85]), W: R.W * q * 0.85 + 0.01, g: Math.min(1, R.g) * q, heal: 1 }; });
// 背景被这些口子往里拉：给 duWarp 的每个格点用
function duRipPull(L, x, y, o) {
  for (const R of L) { const X = x - R.x, Y = y - R.y, u = X * R.C + Y * R.S, v0 = -X * R.S + Y * R.C, s = clamp(u / R.len, -1, 1), v = v0 - R.bend * (1 - s * s) - R.off, w = R.W * (1 - s * s) * 0.8, a = Math.abs(v), D = Math.hypot(Math.max(0, Math.abs(u) - R.len), Math.max(0, a - w)); if (D > 190) continue; const f = Math.exp(-D / 46), q = -Math.sign(v) * Math.min(a * 0.8, R.W * 1.15 * f), m = -u * 0.1 * f; o[0] += R.C * m - R.S * q; o[1] += R.S * m + R.C * q; }
}
// 口子的轮廓：z > 0 往外扩、< 0 往里缩（按这道口子多宽的比例）；un = 粗细不匀的程度，亮边是断断续续的
function duRing(c, R, z, un = 0, f = null) {
  const n = R.M.length - 1, pt = (P1, i, s) => { const p = P1[i], w = R.M[i][2], q = z * R.W * Math.min(1, w / (R.W * 0.3 + 0.01)) * (un ? 0.12 + 2.6 * Math.pow(duVn(i * 0.42 + R.sd + s * 9, 6), 2.6) : 0.6 + 0.8 * duVn(i * 0.7 + R.sd, s + 3)), x = p[0] - R.S * q * s, y = p[1] + R.C * q * s; return f ? f(x, y) : [x, y]; }, P0 = [];
  for (let i = 0; i <= n; i++) P0.push(pt(R.A, i, -1)); for (let i = n; i >= 0; i--) P0.push(pt(R.B, i, 1));
  if (f) { let a = 0; P0.forEach((p, i) => { const q = P0[(i + 1) % P0.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a < 0) P0.reverse(); }   // 几条路径叠在一起裁剪：绕的方向要一样
  P0.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath();
}
// 画一批口子：外圈发暗、亮边 → 断口厚度 → 同一个虚空（几道口子看进去是连着的一片，镜头动的时候跟着错开）
function duRipDraw(c, F, k, t, L, hot) {
  if (!L.length) return; const T = duT(F), lo = lite(), [A, B, C] = DU_NB.im, all = f => { c.beginPath(); for (const R of L) f(R); };
  c.save(); c.lineJoin = 'round';
  if (!hot) for (const R of L) { const a = 0.6 * Math.min(1, R.g), m = 2; for (let i = 0; i < m; i++) { const p = R.M[Math.round((0.2 + 0.6 * i / (m - 1)) * (R.M.length - 1))], x = R.x + R.C * p[0] - R.S * p[1], y = R.y + R.S * p[0] + R.C * p[1]; c.globalAlpha = a; drawGlow(c, flashSprite('4,1,12'), x, y, p[2] * 1.5 + R.len * 0.4); } }
  c.globalAlpha = 1; c.fillStyle = '#04010b'; all(R => duRing(c, R, 0.12)); c.fill();
  // 从断口往外崩的细缝
  c.beginPath(); for (const R of L) for (let i = 0; i < (lo ? 3 : 6); i++) { const h = j => uHash(i * 8.3 + j + R.sd), S = i % 2 ? 1 : -1, j = 2 + Math.floor(h(1) * (R.M.length - 4)), p = (S > 0 ? R.B : R.A)[j], w = R.M[j][2]; if (w < 5) continue; let a = R.a + S * (Math.PI / 2 + (h(3) - 0.5) * 1.6), x = p[0], y = p[1]; const g = (22 + 70 * h(2)) * uOut((R.e - 2) / 7) * Math.min(1, R.g), W0 = 1.4 + 2.2 * h(4), q = [[x, y]]; for (let e = 0; e < 5; e++) { a += (h(e + 10) - 0.5) * 1.4; x += Math.cos(a) * g / 5; y += Math.sin(a) * g / 5; q.push([x, y]); } q.forEach((e, z) => c[z ? 'lineTo' : 'moveTo'](e[0] - W0 * (1 - z / 5), e[1])); for (let z = 5; z >= 0; z--) c.lineTo(q[z][0] + W0 * (1 - z / 5), q[z][1] + 0.4); c.closePath(); } c.fill();
  // 亮边：刚撕开时最亮
  c.globalCompositeOperation = 'lighter'; for (const [z, col, al] of lo || hot === 2 ? hot === 2 ? [[0.13, '#d9c6ff', 0.9]] : [[0.12, '#b48cff', 0.8]] : [[0.3, '#5a2bc8', 0.3], [0.1, '#efe6ff', 1]]) { c.globalAlpha = al * (0.65 + 0.35 * Math.exp(-(t - Math.max(...L.map(R => R.t0))) / 9)); c.fillStyle = col; c.beginPath(); for (const R of L) duRing(c, R, z, 1); c.fill(); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#38216e'; all(R => duRing(c, R, 0)); c.fill(); c.fillStyle = '#12072a'; all(R => duRing(c, R, -0.1)); c.fill();
  if (!lo) { for (const [q0, col, al] of [[0, '#6a4fb0', 0.55], [1, '#03010a', 0.6]]) { c.fillStyle = col; c.globalAlpha = al; c.beginPath(); for (const R of L) { if (R.W < 7) continue; const n = R.M.length - 1; for (let j = 3 + q0 * 2; j < n - 3; j += 6) for (const S of [-1, 1]) { const h = q => uHash(j * 3.7 + q + R.sd + S * 5), p = (S > 0 ? R.B : R.A)[j], m = R.M[j], w = m[2]; if (w < 5 || h(1) < 0.25) continue; const g = 0.2 + 0.35 * h(2), k0 = R.len * (0.03 + 0.06 * h(3)), x = p[0] + R.S * S * w * g, y = p[1] - R.C * S * w * g; duLeaf(c, x - R.C * k0, y - R.S * k0, x - R.S * S * 2, y + R.C * S * 2, x + R.C * k0, y + R.S * k0 * 0.8, 0.5 + 1.6 * h(4)); } } c.fill(); } c.globalAlpha = 1; }   // 断面上顺着边的岩层
  if (hot === 2) { c.restore(); duRipBits(c, L, lo); return; }   // 天已经撕开：里面的虚空和大口子一起画（duTear 把这些形状并进同一个洞）
  // 虚空
  all(R => duRing(c, R, -0.2)); c.clip(); const cx = F.ux - F.uf * (hot ? 90 : 0), cy = GROUND - (hot ? 230 : 150), X = cx + (ULT_C.x - cx) * 0.55, Y = cy + (ULT_C.y - cy) * 0.55, s = hot ? 1.25 : 1, q0 = lo || hot ? 1 : 2;
  c.fillStyle = hot ? '#2c1266' : '#080318'; c.fillRect(X - 1000, Y - 800, 2000, 1600); if (!hot || L.length < 3) { c.save(); c.translate(X, Y); c.rotate(0.5 - t * 0.002); c.globalAlpha = hot ? 0.95 : 0.7; c.drawImage(A, -520 * s, -325 * s, 1040 * s, 650 * s); c.restore(); }
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < q0; i++) { const q = (t * 0.007 + i / q0) % 1, z = 3.6 * Math.pow(0.2, q) * s; c.save(); c.translate(X, Y); c.globalAlpha = Math.sin(Math.PI * q) * (hot ? 1 : 0.95); c.rotate(i * 2.1 + t * 0.008 + q * 1.4); c.scale(z, z * 0.85); c.drawImage(B, -208, -208, 416, 416); c.restore(); }
  c.fillStyle = '#efe6ff'; c.globalAlpha = 0.9; c.beginPath(); for (let i = 0, n = lo || hot ? 16 : 54; i < n; i++) { const h = j => uHash(i * 3.3 + j), q = (h(2) + t * (0.002 + 0.007 * h(1))) % 1, r = 430 * s * Math.pow(1 - q, 1.4), a = h(3) * TAU + q * 1.5, x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r * 0.8, z = 0.5 + 1.2 * h(4) * h(4), l = 1 + 14 * h(1) * h(1) * (1 - q); c.moveTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.lineTo(x - Math.sin(a) * z, y + Math.cos(a) * z); c.lineTo(x - Math.cos(a) * z, y - Math.sin(a) * z); c.lineTo(x + Math.sin(a) * z, y - Math.cos(a) * z); c.closePath(); } c.fill();
  // 断口的影子压在虚空上缘：口子是有深度的一个洞
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.55; c.strokeStyle = '#05010d'; for (const R of L) { c.lineWidth = R.W * 0.5; c.beginPath(); R.A.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); }
  c.restore();
  // 掀起来的碎片：沿着断口翘起、慢慢往里掉
  duRipBits(c, L, lo);
}
function duRipBits(c, L, lo) {
  if (!lo) for (const R of L) for (let i = 0; i < 4; i++) { const h = j => uHash(i * 5.1 + j + R.sd * 3), q = clamp((R.e - 1 - 3 * h(1)) / (34 + 40 * h(2)), 0, 1); if (q <= 0 || q >= 1) continue; const p = R.M[2 + Math.floor(h(3) * (R.M.length - 4))], S = h(4) < 0.5 ? -1 : 1, out = p[2] * 1.1 + (30 + 60 * h(5)) * Math.sin(Math.PI * Math.pow(q, 0.45)) , v = p[1] + S * out * (1 - q * q * 0.95), x = R.x + R.C * p[0] - R.S * v, y = R.y + R.S * p[0] + R.C * v; duRub(c, i + R.i, x, y, (0.09 + 0.2 * h(6)) * (1 - 0.8 * q * q), h(7) * TAU + q * 5 * (h(8) - 0.5), Math.min(1, (1 - q) * 4), 0.2); }
}
// 第七下之前：裂缝从六道口子的尖头窜出去，接到天上那条线，整片天顺着它们崩开
function duLinks(c, F, k, L) {
  const T = duT(F), z = uSpan(k, DU_RIP, DU_RIP + 14); if (z >= 1) return; c.save(); for (const [o, col] of [[1.2, 'rgba(196,166,255,0.8)'], [0, '#04010b']]) { c.fillStyle = col; c.beginPath(); for (const R of L) { if (!R.cut) continue; const g = uOut((k - DU_LINE - 1 - R.i) / 5); if (g <= 0) continue; const e0 = R.A[0], e1 = R.A[R.A.length - 1], a = duUV(T, e0[0], e0[1]), b = duUV(T, e1[0], e1[1]), p = Math.abs(a[1]) < Math.abs(b[1]) ? e0 : e1, uv = Math.abs(a[1]) < Math.abs(b[1]) ? a : b, q = duW(T, clamp(uv[0] + 120 * (uHash(R.sd) - 0.5), DU_U0 + 30, DU_U1 - 30), 0), n = 9, Q = []; for (let i = 0; i <= n; i++) { const s = i / n * g, w = Math.sin(Math.PI * i / n) * 34; Q.push([lerp(p[0], q[0], s) + w * (uHash(i * 2.7 + R.sd) - 0.5) + o, lerp(p[1], q[1], s) + w * (uHash(i * 4.9 + R.sd) - 0.5) + o]); } const W0 = 3.4 * (1 - z); Q.forEach((e, i) => c[i ? 'lineTo' : 'moveTo'](e[0] - W0 * (1 - 0.7 * i / n), e[1])); for (let i = n; i >= 0; i--) c.lineTo(Q[i][0] + W0 * (1 - 0.7 * i / n), Q[i][1]); c.closePath(); } c.fill(); } c.restore();
}
// ---------- 大影刀：整个画面被劈成两半 ----------
// 斩下去之前的那一幕（弯掉的世界、大口子、所有小口子）拍成一张，沿着刀走的那道弧裂开，两半往两边滑、往深处掉，中间是没有尽头的虚空。每次奥义只拍一次
const DU_SNAP = new WeakMap(); let DU_NOB = false;
function duWorld(F) {
  const key = F.actSerial + '|' + F.ultLock + '|' + game.round + '|' + lite(); let m = DU_SNAP.get(F); if (m && m.key === key) return m;
  const z = ULT_C.z, w = (W + VX * 2) / z * 1.7, h = H / z * 1.95, s = Math.min(K, 1.2) * z * (lite() ? 0.38 : 0.52), x0 = ULT_C.x - w / 2, y0 = ULT_C.y - h / 2, I = m ? m.I : document.createElement('canvas'); I.width = Math.round(w * s); I.height = Math.round(h * s);
  const c = I.getContext('2d'); c.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); DU_NOB = true; duScene(c, F, DU_BLADE - 1, DU_TB - 1, { screen() {} }); DU_NOB = false; m = { key, I, x0, y0, w, h }; DU_SNAP.set(F, m); return m;
}
function duSplit(c, F, k, t) {
  const e = t - DU_TB; if (e < 5 || e > 66 || k >= DU_SHUT - 17) return; const m = duWorld(F), T = duT(F), D = duDrag(DU_BLADE), o = duUV(T, F.ux - F.uf * D[0], GROUND - D[1] - 105), n = lite() ? 70 : 140, nu = Math.cos(DU_CUTA), nv = Math.sin(DU_CUTA), N = [T.tx * nu + T.nx * nv, T.ty * nu + T.ny * nv], V = [-N[1], N[0]], O = duW(T, o[0], o[1]);
  const go = uOut((e - 8) / 9) * 74 + 34 * uSpan(e, 14, 40) + 620 * uIn(uSpan(e, 36, 66)), z = 1 - 0.14 * uIn(uSpan(e, 34, 66)), al = 1 - uSpan(e, 50, 66);
  const Q = []; for (let i = 0; i <= n; i++) { const b = (i / n * 2 - 1) * 1.25, r = 860, p = [Math.cos(b) * r - r, Math.sin(b) * r * 1.15], u = i * 66 / n, v = (f, o) => duVn(u * f, o) - 0.5, j = 26 * v(0.42, 4) + 17 * v(1.15, 14) + 11 * v(3.1, 24) + 6 * v(7.7, 34) + 15 * Math.pow(1 - Math.abs(2 * duVn(u * 0.77, 7) - 1), 9) - 13 * Math.pow(1 - Math.abs(2 * duVn(u * 0.83, 17) - 1), 9); Q.push([p[0] + j, p[1] + 5 * v(4.3, 44)]); }   // 刀走的弧，边上是大小不一的碎茬；坐标：[朝外, 顺着刀]
  for (const S of [-1, 1]) {
    c.save(); c.globalAlpha = al; c.translate(O[0] + N[0] * S * go, O[1] + N[1] * S * go); c.rotate(S * (0.012 * uOut((e - 8) / 12) + 0.16 * uIn(uSpan(e, 36, 66)))); c.scale(z, z); const at = (a, b) => [N[0] * a + V[0] * b, N[1] * a + V[1] * b];
    const path = (g, far) => { c.beginPath(); Q.forEach((p, i) => { const q = at(p[0] + g * S * (0.4 + 1.2 * duVn(i * 0.35, S * 3 + 9)), p[1]); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); for (const [a, b] of [[S * far, 1300], [S * far, -1300]]) { const q = at(a, b); c.lineTo(q[0], q[1]); } c.closePath(); };
    // 断面：厚薄一直在变，由一个个朝向不同的小面拼成；边上的亮是断断续续的一线，不是描边
    const op = uOut((e - 7) / 10), th = i => op * (7 + 46 * Math.pow(duVn(i * 0.16, S * 5 + 21), 2.2)), T = [[], [], [], []], P1 = (i, g) => at(Q[i][0] - S * g, Q[i][1]), st = lite() ? 3 : 2;
    c.fillStyle = '#0a0419'; c.beginPath(); for (let i = 0; i <= n; i++) { const q = P1(i, th(i)); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } for (let i = n; i >= 0; i--) { const q = P1(i, -26); c.lineTo(q[0], q[1]); } c.closePath(); c.fill();
    for (let i = 0; i < n; i += st) { const j = Math.min(n, i + st), h = q => uHash(i * 3.1 + q + S * 50 + 60), a = P1(i, 0), b = P1(j, 0), f = P1(i, th(i)), g = P1(j, th(j)), m = P1(Math.min(n, i + 1), th(i) * (0.25 + 0.5 * h(1))), sl = clamp(0.5 + (Q[j][0] - Q[i][0]) * S * 0.05, 0, 1); T[clamp(Math.floor(4 * (0.5 * sl + 0.5 * h(2))), 0, 3)].push([a, b, m]); T[clamp(Math.floor(3 * h(3)), 0, 3)].push([a, m, f]); T[clamp(Math.floor(3.6 * h(4) * (0.4 + sl)), 0, 3)].push([b, g, m]); T[clamp(Math.floor(2.6 * h(5)), 0, 3)].push([f, g, m]); }
    ['#0e0726', '#26154f', '#4a3588', '#8a72ca'].forEach((col, q) => { c.fillStyle = col; c.beginPath(); for (const [a, b, f] of T[q]) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(f[0], f[1]); c.closePath(); } c.fill(); });
    c.save(); c.globalCompositeOperation = 'lighter'; const hot = Math.exp(-(e - 6) / 22); for (const [w, col, a] of [[5, '#6a3de0', 0.34 + 0.4 * hot], [1.5, '#f3ebff', 0.55 + 0.45 * hot]]) { c.fillStyle = col; c.globalAlpha = al * Math.min(1, a); c.beginPath(); const z = i => w * op * Math.pow(clamp(duVn(i * 0.13 + e * 0.02, S * 7 + 33) * 1.5 - 0.15, 0, 1), 3) * 1.6 + 0.02; for (let i = 0; i <= n; i++) { const q = P1(i, th(i) + z(i)); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } for (let i = n; i >= 0; i--) { const q = P1(i, th(i) - z(i) * 0.4); c.lineTo(q[0], q[1]); } c.closePath(); c.fill(); }
    if (!lite()) { const s0 = Math.floor(e / 3); c.lineJoin = 'round'; for (const [w, col, a] of [[3, '#7a45ff', 0.5], [0.9, '#ffffff', 0.9]]) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = al * a * (0.4 + 0.6 * hot); c.beginPath(); for (let q = 0; q < 3; q++) { const h = j => uHash(q * 5.3 + s0 * 1.9 + j + S * 9 + 20), i0 = Math.floor(h(1) * (n - 26)), m = 10 + Math.floor(12 * h(2)); for (let j = 0; j <= m; j++) { const p = P1(i0 + j, th(i0 + j) + (h(j + 6) - 0.3) * 15 * Math.sin(Math.PI * j / m)); c[j ? 'lineTo' : 'moveTo'](p[0], p[1]); } } c.stroke(); } } c.restore();
    path(0, 1700); c.save(); c.clip(); c.drawImage(m.I, m.x0 - O[0], m.y0 - O[1], m.w, m.h); const dk = 0.55 * uSpan(e, 30, 60); if (dk > 0) { c.fillStyle = `rgba(8,2,22,${dk})`; c.fillRect(m.x0 - O[0], m.y0 - O[1], m.w, m.h); } c.restore();
    c.restore();
  }
  const cr = lite() ? 10 : 34, w2 = (a, b) => [O[0] + N[0] * a + V[0] * b, O[1] + N[1] * a + V[1] * b]; for (let q = 0; q < cr; q++) { const h = j => uHash(q * 6.3 + j + 41), i = Math.floor((0.08 + 0.84 * h(1)) * n), S = h(2) < 0.5 ? -1 : 1, u = clamp((e - 6 - 6 * h(3)) / (40 + 30 * h(4)), 0, 1); if (u <= 0 || u >= 1) continue; const p = w2(Q[i][0] + S * go * (1 - 0.75 * u) * (0.9 - 0.5 * h(5)), Q[i][1] + 40 * u * (h(6) - 0.5)); duRub(c, q, p[0], p[1], (0.04 + 0.2 * h(7) * h(7)) * (1 - 0.6 * u), h(8) * TAU + u * 4 * (h(9) - 0.5), Math.min(1, u * 8, (1 - u) * 4) * al, 0.1); }   // 从断口上剥下来、往缝里掉的碎片
  const tn = lite() ? 5 : 12; for (let q = 0; q < tn; q++) { const h = j => uHash(q * 7.9 + j + 81), i = Math.floor((0.12 + 0.76 * h(1)) * n), i2 = clamp(i + Math.round((h(2) - 0.5) * 12), 0, n), lim = 26 + 60 * h(3), r = go / lim; if (r > 1.9) continue; const a = w2(Q[i][0] - go, Q[i][1]), b = w2(Q[i2][0] + go, Q[i2][1]), g = r < 1 ? 0.5 : Math.max(0, 0.5 - (r - 1) * 0.55), z = (1.2 + 3 * h(4)) * Math.max(0.3, 1.1 - 0.5 * r); c.globalAlpha = al; c.fillStyle = q % 3 ? '#160a30' : '#a98be8'; c.beginPath(); for (const [p, m] of [[a, b], [b, a]]) { const ex = lerp(p[0], m[0], g), ey = lerp(p[1], m[1], g) + 7 * Math.sin(t * 0.3 + q); duWisp(c, p[0], p[1], lerp(p[0], ex, 0.5), lerp(p[1], ey, 0.5) + 4, ex, ey, z); } c.fill(); } c.globalAlpha = 1;   // 还连着两边的筋，拉断了缩回去
}
// 合上那一瞬：每道口子只剩一条发亮的疤，马上灭掉
function duScars(c, F, e) {
  const q = 1 - e / 20; if (q <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const [w, col, a] of [[7, '#7a45ff', 0.35], [2.2, '#f3ecff', 0.9]]) { c.strokeStyle = col; c.globalAlpha = a * q; c.lineWidth = w * q; c.beginPath(); for (let i = 0; i < DU_HITS.length; i++) { const R = duRipAt(F, i), C = Math.cos(R.a), S = Math.sin(R.a), n = 12; for (let j = 0; j <= n; j++) { const v = (j / n * 2 - 1) * (0.35 + 0.6 * q), x = v * R.len, y = R.bend * (1 - v * v) + R.off + (duVn(j * 0.9 + R.sd, 8) - 0.5) * 12; c[j ? 'lineTo' : 'moveTo'](R.x + C * x - S * y, R.y + S * x + C * y); } } c.stroke(); } c.restore();
}
// 起手：小刀往前一指，一圈停住的波推出去，扫过的地方先褪色；没碰到人就缩回来
FXM.dark_ult = { cues: [[1, F => { if (F.maskT > 0) return; const ser = F.actSerial; dkPool(() => [F.x], 120, 26, { grow: 5 }); for (const z of [-1, 1]) fxAdd({ z, life: 20, draw(c, t) { if (F.actSerial === ser) duWrap(c, F, t, z); } }); }], [3, F => fxGather(() => fxPt(F, 'hdF'), 110, 16, 10, DKL)], [DU_SN, F => {
  const ser = F.actSerial, d = F.face, x0 = F.x + d * DU_SX, y0 = GROUND - DU_SY; duWarm();
  const q = { p: DU_SN, off: 0, e: 0 }, R = () => { const r = q.off ? duReach(q.p) * (1 - uIn(q.off / 14)) : duReach(q.p) * (q.e < DU_SNSTOP ? uOut(q.e / DU_SNSTOP) : 1); return Math.max(1, r); }, clk = () => { if (F.actSerial === ser && F.state === 'action') q.e = Math.max(q.e, duSnapE(F)); };
  fxAdd({ z: 1, life: 80, step(_, dt) { clk(); if (F.actSerial === ser && F.state === 'action') { q.p = Math.min(35, Math.max(q.p, F.actF - 1)); q.hit = F.ultLock >= 0; if (F.actF > 36 || F.ultMiss) q.off += dt; } else q.off += dt; if (q.off > 13 || q.hit) _.dead = true; }, draw(c) { clk(); if (duSnapE(F) < 0 && q.e <= 0) return; const al = 1 - q.off / 14, e = q.e; duWave(c, x0, y0, R(), al);
    c.save(); c.globalCompositeOperation = 'lighter'; for (const g of [5, 10]) if (e > g && e < 34) { const r = R() * (1 - g * 0.05) - g * 1.5; if (r > 4) { c.strokeStyle = '#b594ff'; c.globalAlpha = 0.5 * al * (1 - e / 34); c.lineWidth = 1.3; c.beginPath(); c.arc(x0, y0, r, 0, TAU); c.stroke(); } }
    const k = Math.max(0, 1 - e / 15); if (k > 0) { uGlow(c, x0, y0, 70 * k + 14, '214,190,255', 0.95 * k); dkSlit(c, x0, y0, 0.3, 74 * k, 2.2 * k, k); dkSlit(c, x0, y0, 0.3 + Math.PI / 2, 40 * k, 2 * k, k); c.fillStyle = '#f6f0ff'; c.globalAlpha = 0.95 * k; c.beginPath(); for (let i = 0; i < 16; i++) { const h = j => uHash(i * 4.3 + j + 7), b = h(1) * TAU, r = (10 + 74 * h(2)) * uOut(e / 11), l = (5 + 20 * h(3)) * k; duLeaf(c, x0 + Math.cos(b) * r, y0 + Math.sin(b) * r, x0 + Math.cos(b) * (r + l * 0.5), y0 + Math.sin(b) * (r + l * 0.5), x0 + Math.cos(b) * (r + l), y0 + Math.sin(b) * (r + l), 0.6 + 1.4 * h(4)); } c.fill(); } c.restore(); } });
  fxAdd({ z: -1, life: 80, step(_) { if (q.off > 13 || q.hit) _.dead = true; }, draw(c) { clk(); if (lite() || q.e <= 0) return; c.save(); c.beginPath(); c.arc(x0, y0, R(), 0, TAU); c.clip(); duPic(c); c.restore(); } });
}]] };
