// 安皇奥义的抓人开头（两套共用）：爆衣冲上去擒住；返回抓住后的第几帧，没抓住返回 -1
function goldRush(F, f) {
  const o = F.opp;
  if (F.ultLock < 0 && F.y < GROUND) F.y = Math.min(GROUND, F.y + 9);
  if (f < 12) ultAim(F);
  if (f === 6) { if (F.bulkT <= 0) sfx('crack'); F.bulkT = Math.max(F.bulkT, 600); sfx('heavy'); game.shake = Math.max(game.shake, 8); }
  if (f === 12) { sfx('dash'); sfx('swing'); }
  if (f >= 12 && f < 36 && F.ultLock < 0 && !F.ultMiss) {
    if (f % 2 === 0) F.addGhost();
    const r = ultRush(F, 'ugrab', { v: 21, near: 70, creep: 2, x1: 100, y1: -25 }, { src: 'bulk', dmg: 15, stunT: 200, hitstop: 8 });
    if (r === 'hit') { F.ultLock = f; ultGrab(F, o, ''); o.heldRot = F.uor; F.uf = F.face; F.ux = F.x; ultStop(18); AU.play('ult_gp', { duck: 0.2 }); }
  }
  if (f === 36 && F.ultLock < 0) { ultWhiff(F); F.vx *= 0.3; }   // 没抓到就刹住，不从人身边滑过去
  if (F.ultMiss) { F.vx *= 0.8; ultDrop(F); if (f >= 50) F.endAct(); return -1; }
  if (F.ultLock < 0) return -1;
  F.inv = Math.max(F.inv, 2); F.vx = 0; F.vy = 0;   // 演出中不会被地雷之类打断
  return f - F.ultLock;
}
function goldRushPose(F, f) {
  if (f < 12) return P({ lean: -0.08, bob: 8, aF: [2.05, 1.45], aB: [2.35, 1.3], lF: [0.5, -0.4], lB: [-0.45, -0.25], hd: -0.15 });
  return F.ultMiss && f > 30 ? P({ lean: 0.2, bob: 10, aF: [1.2, 0.6], aB: [1.0, 0.7], lF: [0.7, -0.8], lB: [-0.5, -0.4] }) : P({ lean: 0.5, bob: 10, aF: [1.5, 0.5], aB: [1.3, 0.6], lF: [1.0, -1.0], lB: [-0.9, -0.6], hd: 0.2 });
}
// 贴地乱窜的电
function uGroundArcs(ctx, x, n, R, k, a) { for (let i = 0; i < n; i++) { const s = i * 7.7 + (k >> 1) * 2.3, d = i % 2 ? 1 : -1, r = R * (0.4 + 0.6 * uHash(s)); uBolt(ctx, x + d * 14, GROUND + 4, x + d * r, GROUND + (uHash(s + 1) - 0.4) * 26, s, { w: 3.4, a: a * (0.5 + 0.5 * uHash(s + 2)), amp: 0.24, br: 3, lv: 5 }); } }
// 惊雷安 · 雷枪贯山：把人抛上天 → 一手伸进雷云抓住一道天雷，三下拔成一杆比屏幕还长的雷枪 → 举过头顶、后拉、掷出去
//   → 镜头跟着枪走：掠过屋顶、钻进云、冲出云，雪山由小变大 → 撞上去，镜头往后拉，看着整座山打穿、塌掉 → 人被炸回来，镜头跟着他一路飞回城里摔地
// 从抓住到摔地只有一个镜头：城、云海、雪山都放在同一个空间里（x 往前飞、y 往下、z 往里），镜头是空间里的一个点加一个朝向，走一条不断的线，没有切换、没有黑屏
// 惊雷安一直站在场上（F.x / F.y 不离开地面）；飞出去、穿山都是画面（view.solo），对手的位置只在场内动，联机两边一样
const GL_TOSS = 24, GL_GRIP = 50, GL_P = [62, 78, 81], GL_THROW = 136, GL_TIP = 155, GL_NEAR = 230, GL_MT = 233, GL_OUT = 247, GL_WIND = 330, GL_DROP = 350, GL_END = 388;
const GL_PS = [5, 9, 15], GL_TS = 6, GL_IS = 13, GL_NS = 13, GL_MS = 26, GL_OS = 36, GL_DS = 18;   // 顿帧：三下拔枪 / 掷出 / 枪尖顶上 / 撞山前那一静 / 撞上 / 打穿 / 摔地
const GL_GX = 54, GL_LEN = 2900, GL_U = 128;   // 雷枪多长、粗细
// 片子走到第几格：把顿帧也算进去（顿帧时镜头和枪还在慢慢走，不会一格一格卡住再跳）。GT(k) = 第 k 帧开始时是第几格
const GL_STOP = [[0, 18], [GL_TOSS, 5], [GL_P[0], 5], [GL_P[1], 9], [GL_P[2], 15], [GL_THROW, GL_TS], [GL_TIP, GL_IS], [GL_NEAR, GL_NS], [GL_MT, GL_MS], [GL_OUT, GL_OS], [GL_DROP, GL_DS]];
const glGT = k => GL_STOP.reduce((t, [q, s]) => t + (k > q ? s : 0), k), glT = k => { let t = glGT(k); for (const [q, s] of GL_STOP) if (k === q) t += Math.max(0, s - game.hitstop); return t; };
const GT = { toss: glGT(GL_TOSS), grip: glGT(GL_GRIP), p: GL_P.map(glGT), throw: glGT(GL_THROW), tip: glGT(GL_TIP), near: glGT(GL_NEAR), mt: glGT(GL_MT), out: glGT(GL_OUT), wind: glGT(GL_WIND), drop: glGT(GL_DROP), end: glGT(GL_END) };   // 42 73 [85 106 118] 188 213 301 317 357 476 496 552
// ---------- 快慢 ----------
// 关键点之间连成一条平滑的曲线：经过每个点的时候速度不断（uKey 每到一个点都会停一下，动作就一顿一顿的）；不会冲过头。[[第几格, 值], …]
function glS(t, K) {
  const n = K.length; if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 1; while (t >= K[i][0]) i++;
  const dl = j => (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]), sl = j => { if (j <= 0 || j >= n - 1) return 0; const a = dl(j - 1), b = dl(j); if (a * b <= 0) return 0; const h0 = K[j][0] - K[j - 1][0], h1 = K[j + 1][0] - K[j][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = K[i][0] - K[i - 1][0], u = (t - K[i - 1][0]) / h, a = K[i - 1][1], b = K[i][1], m0 = sl(i - 1) * h, m1 = sl(i) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b + (u3 - u2) * m1;
}
// ---------- 动作 ----------
const glP = (lean, bob, hd, aF, aB, lF, lB) => ({ lean, bob, hd, aF, aB, lF, lB });
// 惊雷安从抓住到掷出去：一张时间表连到底，每个关节各走一条平滑曲线。按片子的格数走，顿帧时身体也还在动
// [第几格, 往前几步, 前倾, 下蹲, 头, 前手(大臂 小臂), 后手, 前脚(大腿 小腿), 后脚, 拧腰(正 = 后肩往后), 弓背]
const GL_ACT = [
  [0, 0, 0.5, 10, 0.2, 1.5, 0.5, 1.3, 0.6, 1.0, -1.0, -0.9, -0.6, 0, 0],
  [8, 2, 0.52, 11, 0.22, 1.3, 0.62, 1.12, 0.7, 1.12, -1.35, -0.85, -0.8, 0, 0.1],          // 抱紧
  [25, 3, 0.56, 9, 0.24, 0.82, 0.6, 0.66, 0.7, 1.42, -2.12, -0.75, -1.45, 0, 0.35],        // 沉到最低，兜住
  [34, 2, 0.2, 5, 0.02, 1.35, 0.5, 1.2, 0.55, 1.0, -1.3, -0.62, -0.75, 0, 0],              // 蹬起来
  [43, 0, -0.24, -5, -0.26, 2.25, 0.12, 2.1, 0.16, 0.55, -0.25, -0.58, -0.02, 0, -0.5],    // 送到头顶，脱手
  [51, 0, -0.32, -5, -0.32, 2.75, 0.04, 2.6, 0.08, 0.52, -0.22, -0.56, 0, 0, -0.6],
  [60, 0, -0.12, 2, -0.22, 2.1, 0.5, 1.4, 0.75, 0.72, -0.75, -0.5, -0.4, 0, -0.1],
  [66, 0, 0.1, 7, -0.12, 1.35, 1.1, 0.1, 0.85, 1.0, -1.42, -0.6, -0.88, 0.4, 0.2],         // 蹲下蓄力
  [73, 0, -0.08, -5, -0.22, 2.55, 0.02, -0.5, 0.45, 0.45, -0.1, -0.55, 0, -0.5, -0.4],     // 一手捅进云里抓住
  [79, 0, -0.05, 1, -0.2, 2.48, 0.03, 2.1, 0.08, 0.6, -0.6, -0.5, -0.3, 0, -0.2],
  [86, 0, 0.13, 8, 0.0, 1.55, 0.36, 1.3, 0.46, 1.2, -1.82, -0.7, -1.22, 0, 0.3],           // 第一下：整个人往下坠
  [91, 0, 0.14, 8, 0.0, 1.55, 0.36, 1.3, 0.46, 1.2, -1.82, -0.7, -1.22, 0, 0.3],
  [99, 0, -0.1, -2, -0.22, 2.5, 0.03, 2.25, 0.06, 0.55, -0.35, -0.5, -0.1, 0, -0.3],
  [107, 0, 0.29, 10, 0.02, 1.28, 0.37, 1.03, 0.47, 1.42, -2.12, -0.8, -1.47, 0, 0.5],      // 第二下：枪尾砸进地里
  [114, 0, 0.3, 10, 0.03, 1.3, 0.36, 1.05, 0.46, 1.4, -2.1, -0.8, -1.45, 0.2, 0.5],
  [121, 0, 0.0, 4, -0.12, 1.75, 0.18, 1.55, 0.24, 1.05, -1.05, -0.7, -0.75, 0, 0],         // 第三下：腿一蹬，仰着身子连根扯出来
  [130, -8, -0.38, 3, -0.28, 2.35, 0.08, 2.25, 0.12, 0.9, -0.6, -0.72, -0.9, 0, -0.8],
  [142, -16, -0.16, 3, -0.1, 2.45, 0.1, 3.0, 0.1, 0.75, -0.5, -0.65, -0.6, 0.4, -0.3],     // 抡过头顶，枪放平
  [154, -26, -0.16, 5, 0.02, 2.15, 0.12, 3.75, 0.2, 0.8, -0.55, -0.6, -0.8, 0.8, -0.2],
  [166, -40, -0.36, 7, 0.12, 2.04, 0.08, 4.5, 0.22, 0.92, -0.36, -0.46, -1.0, 1.0, -0.5],     // 前脚伸出去撑住，身体往后沉、往后拉，越拉越紧
  [177, -54, -0.55, 8, 0.22, 1.58, 0.02, 4.86, 0.12, 1.02, -0.18, -0.34, -1.14, 1.12, -0.9],
  [180, -55, -0.565, 8.5, 0.23, 1.64, 0.0, 4.9, 0.1, 1.03, -0.17, -0.33, -1.16, 1.15, -0.95],   // 拉满
  [183, -46, -0.42, 7, 0.16, 1.5, 0.25, 4.63, 0.42, 0.95, -0.3, -0.62, -0.72, 0.8, -0.9],     // 后脚蹬地，腰先转
  [185.5, -22, -0.06, 4, 0.05, 0.6, 0.6, 4.12, 0.5, 0.82, -0.5, -0.9, -0.25, 0, -0.3],          // 肩膀跟上，手臂甩过头顶
  [188, 14, 0.3, 4, -0.1, 0.05, 0.8, 2.2, 0.12, 0.8, -0.72, -1.02, -0.08, -0.8, 0.4],       // 脱手：手甩到最前面
  [191, 50, 0.52, 5, -0.18, -0.45, 0.8, 1.55, 0.04, 0.98, -1.08, -1.1, -0.04, -1.12, 0.6],
  [196, 84, 0.64, 7, -0.26, -0.85, 0.7, 0.95, 0.12, 1.14, -1.36, -1.12, -0.08, -1.15, 0.7],          // 身体顺着冲出去半步
  [206, 104, 0.62, 8, -0.26, -0.9, 0.6, 0.5, 0.35, 1.16, -1.42, -1.06, -0.2, -0.8, 0.5],
  [224, 108, 0.5, 6, -0.2, -0.6, 0.6, 0.3, 0.45, 1.1, -1.35, -0.95, -0.25, -0.3, 0.2]
];
const GL_ACTK = GL_ACT[0].slice(1).map((_, j) => GL_ACT.map(r => [r[0], r[j + 1]]));
const glAct = t => GL_ACTK.map(K => glS(t, K));
// 他这一格的姿势、站哪、两只手在哪（x 是离场上站位多远，往前为正）
function glThrower(t) { const v = glAct(t), q = { pose: P({ lean: v[1], bob: v[2], hd: v[3], aF: [v[4], v[5]], aB: [v[6], v[7]], lF: [v[8], v[9]], lB: [v[10], v[11]] }), sk: {}, face: 1, x: v[0], y: GROUND, tw: v[12], bd: v[13] }; computeSkel(q); const W0 = p => toWorld(q, p[0], p[1]), S0 = p => { const w = W0(p); return [q.x + (w[0] - q.x) * BULK_SIZE, GROUND + (w[1] - GROUND) * BULK_SIZE]; }; q.h0F = W0(q.sk.hdF); q.h0B = W0(q.sk.hdB); q.hF = S0(q.sk.hdF); q.hB = S0(q.sk.hdB); q.eF = S0(q.sk.elF); q.eB = S0(q.sk.elB); q.shW = S0(q.sk.sh); return q; }   // 变身后人画大了两成：hF / hB 是画出来的手在哪（握枪用），h0F / h0B 是没放大的（抱人用，和对战里的位置一致）
// 回到场上以后的姿势（这时画的是场上真的那个他）
const GL_POSE = [
  [302, glP(0.42, 6, -0.1, [-0.35, 0.6], [0.7, 0.5], [0.95, -1.15], [-0.9, -0.25])],     // 还停在掷出去的那个姿势里
  [GL_END - 8, glP(0.03, 1, 0, [0.12, 0.22], [-0.14, 0.24], [0.26, -0.18], [-0.26, -0.08])]      // 手慢慢放下、站直：只有这一个动作
];
const glMix = (a, b, t) => { const m = (x, y) => lerp(x, y, t); return P({ lean: m(a.lean, b.lean), bob: m(a.bob, b.bob), hd: m(a.hd, b.hd), aF: [m(a.aF[0], b.aF[0]), m(a.aF[1], b.aF[1])], aB: [m(a.aB[0], b.aB[0]), m(a.aB[1], b.aB[1])], lF: [m(a.lF[0], b.lF[0]), m(a.lF[1], b.lF[1])], lB: [m(a.lB[0], b.lB[0]), m(a.lB[1], b.lB[1])] }); };
function glPose(k) { if (k < 302) return glThrower(glGT(k)).pose; const K = GL_POSE; for (let i = 1; i < K.length; i++) if (k < K[i][0]) return glMix(K[i - 1][1], K[i][1], uEase((k - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return P(K[K.length - 1][1]); }
const glSwing = k => uKey(k, [[0, -0.1], [9, 0.55], [GL_TOSS, -1.15, uIn]]);   // 抱着人：先往下沉，再往上抛
ACT.gold_ult = {
  dur: 480, ult: true, lastSpawn: 380, noGrav: true,
  start(F) { F.inv = Math.max(F.inv, 40); F.vx = 0; F.ultLock = -1; F.ultMiss = false; },
  end(F) { holdRelease(F); if (F.y < GROUND) F.vy = 0; },
  run(F, f) {
    const o = F.opp, k = goldRush(F, f); if (k < 0) return; const d = F.uf;
    if (k === 0) { F.uc = clamp(F.x, 330, W - 330); F.ugx = o.x; F.ugy = o.y; AU.play('ult_lw', { bed: 1 }); }   // 风和闷雷从抓住一直响到摔完，一条声音，中间每一下都叠在它上面
    F.y = GROUND; F.x = lerp(F.x, F.uc, 0.1); if (k > 60) F.x = F.uc; F.face = d;
    if (k < GL_TOSS) { holdSwing(F, glSwing(k), 150); const e = uEase(k / 9); o.x = lerp(F.ugx, o.x, e); o.y = lerp(F.ugy, o.y, e); o.heldRot = lerp(F.uor, o.heldRot, e); o.heldPose = 'limp'; }   // 从站着被抓的样子，几帧里被抱起来放倒，不是一下翻过去
    if (k >= GL_TOSS && k < GL_WIND) { const p = glFoeA(Math.min(glGT(k), 140)); o.x = clamp(F.uc + d * p[0], ARENA_L, ARENA_R); o.y = p[1] + 130; o.face = -d; o.heldPose = k < GL_THROW ? 'limp' : 'fold'; o.heldRot = -p[2]; }
    if (k === GL_TOSS) { ultHit(F, o, { src: 'bulk', dmg: 16, vib: 40 }); ultStop(5); AU.play('ult_l1', { duck: 0.4, solo: 1, cut: 0.22 }); }
    if (k === GL_GRIP) AU.play('ult_l2', { duck: 0.5 });
    const p = GL_P.indexOf(k); if (p >= 0) { ultStop(GL_PS[p]); AU.play(p === 2 ? 'ult_l4' : 'ult_l3', { r: p ? 0.9 : 1, v: p ? 1 : 0.85, duck: 0.6, solo: p === 2 ? 1 : 0, cut: 0.22 }); if (p) vibrateHit(p === 2 ? [40, 20, 90] : 40); if (p === 2) ultPunch(W / 2, H * 0.4, 0.5, d); }
    if (k === GL_THROW) { ultStop(GL_TS); AU.play('ult_l5', { duck: 1.2, solo: 1, cut: 0.06 }); }
    if (k === GL_TIP) { ultHit(F, o, { src: 'bulk', dmg: 40, up: 1, vib: [70, 30, 60] }); ultStop(GL_IS); ultPunch(W / 2, H / 2, 0.5, d); AU.play('ult_l6', { duck: 1.4 }); }
    if (k === GL_NEAR) { ultStop(GL_NS); }
    if (k === GL_MT) { ultHit(F, o, { src: 'bulk', dmg: 40, up: 1.8, heavy: true, vib: [120, 30, 120] }); ultStop(GL_MS); ultPunch(W / 2, H / 2, 0.8, d); AU.play('ult_l7', { duck: 2, solo: 1, cut: 0.22 }); }
    if (k === GL_OUT) { ultHit(F, o, { src: 'bulk', dmg: 60, up: 2, heavy: true, vib: [160, 40, 320] }); ultStop(GL_OS); AU.play('ult_l8', { duck: 2.4, solo: 1, cut: 0.22 }); }
    if (k === GL_WIND - 14) AU.play('ult_l9', { duck: 0.8 });
    if (k >= GL_WIND && k < GL_DROP) { const q = uSpan(k, GL_WIND, GL_DROP); o.x = clamp(F.uc + d * 222, ARENA_L, ARENA_R); o.y = lerp(-560, GROUND - 26, q * (0.6 + 0.4 * q)); o.heldPose = 'limp'; o.heldRot = -(1.1 + 1.9 * (1 - q)); }
    if (k === GL_DROP) {   // 摔回场上：最后一下，K.O. 也在这里
      o.y = GROUND - 26; ultHit(F, o, { src: 'bulk', dmg: 40, up: 2.42, keep: 0, type: 'launch', kb: 2.4, kbY: -4, dirX: d, shock: 1, heavy: true, vib: [140, 50, 200] }); ultStop(GL_DS); ultPunch(W / 2, H * 0.6, 0.6, d); AU.play('ult_l0', { duck: 1.6, solo: 1, cut: 0.22 });
      if (o.state === 'held') holdRelease(F); game.shake = 10;
    }
    if (k === GL_TIP || k === GL_MT || k === GL_OUT) game.flash = 0;   // 这几下要看得清，不盖白光
    if (k >= GL_END) F.endAct();
  },
  pose(F, f) {
    if (F.ultLock < 0 || F.ultMiss) return goldRushPose(F, f); const k = f - F.ultLock;
    return glPose(k);
  },
  view: {
    hudBack: GL_END - 14,
    // 谁不画：1 自己 2 对手 4 场地。都在镜头里看不见的时候才拿掉
    solo: (k, F) => (k <= GL_DROP || GL_FELL[F.opp.state] ? 2 : 0) | (glT(k) < GPK_BACK ? 1 : 0) | (k >= 80 && glT(k) < GPK_BACK ? 4 : 0),
    hits: [[0, 18, 34, 1, 0.2, 0.05], [GL_TOSS, 5, 18, 0.2, -1, 0.02], [GL_GRIP, 0, 14, 0, 1, 0.02], [GL_P[0], GL_PS[0], 16, 0, 1, 0.02], [GL_P[1], GL_PS[1], 26, 0, 1, 0.03], [GL_P[2], GL_PS[2], 38, -0.4, 1, 0.045], [GL_THROW, GL_TS, 16, 1, -0.2, 0], [GL_TIP, GL_IS, 54, 1, -0.4, 0.05], [GL_MT, GL_MS, 72, 1, 0.1, 0.07], [GL_OUT, GL_OS, 60, 0.5, 0.8, 0.04], [271, 0, 76, 0.6, 1, 0.045], [GL_DROP, GL_DS, 62, -0.4, 1, 0.05]],
    rumble: k => { const t = glT(k); return uKey(t, [[GT.grip, 0], [GT.p[2], 5], [140, 1.5], [165, 0.8], [180, 3.5], [GT.throw, 2], [200, 5], [GT.tip + 13, 6], [262, 7], [285, 4], [GT.near - 2, 9], [GT.mt - 1, 6], [GT.mt + 16, 1], [GT.out - 1, 2], [GT.out, 13], [GT.out + 12, 6], [GT.out + GPK_HIT - 2, 7], [GT.out + GPK_HIT + 14, 9], [GPK_BACK - 8, 7], [GPK_BACK + 8, 3], [GT.drop - 14, 3], [GT.drop, 0]]); },
    cam(F, k) { const C = glCam(F, k); return { sky: 1, cov: 1, x: F.uc + F.uf * C.x, y: C.y, z: -GL_F / C.z, r: F.uf * C.r }; },
    back(ctx, F, k, U) { glBack(ctx, F, k, U, glCam(F, k)); },
    front(ctx, F, k, U) { glFront(ctx, F, k, U, glCam(F, k)); }
  }
};
// ---------- 画面小工具 ----------
let GL_SIL = null; const GL_SILC = {};   // 剪影：把图染成一个颜色（打穿定格用）
const glIm = n => { const im = IMG['fx_gl_' + n]; if (!GL_SIL || !im) return im; const k = n + GL_SIL; if (GL_SILC[k]) return GL_SILC[k]; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = GL_SIL; g.fillRect(0, 0, c.width, c.height); return (GL_SILC[k] = c); };
const glImg = (ctx, n, x, y, w, h, a = 1, op) => { const im = IMG['fx_gl_' + n]; if (!im || a <= 0.004) return; const g = ctx.globalAlpha, c = ctx.globalCompositeOperation; ctx.globalAlpha = Math.min(1, a); if (op) ctx.globalCompositeOperation = op; ctx.drawImage(im, x, y, w, h); ctx.globalAlpha = g; ctx.globalCompositeOperation = c; };
const GL_C = { night: ['#060c1e', '#5f82c4'], deep: ['#040814', '#2f4a86'], lit: ['#0a1836', '#a8c8ff'], near: ['#02040b', '#182a56'] };
const GL_CLW = {}, glClW = c => { if (GL_CLW[c]) return GL_CLW[c]; const im = uCloudImg(GL_C[c][0], GL_C[c][1]); if (!im) return null; const q = document.createElement('canvas'); q.width = im.width * 2; q.height = im.height; const g = q.getContext('2d'); g.drawImage(im, 0, 0); g.drawImage(im, im.width, 0); return (GL_CLW[c] = q); };
// 一条云：两份接在一起一次画完，半透明的时候两张之间才不会有一条细直线
function glCl(ctx, y, h, dx, c, a = 1, flip) {
  const im = glClW(c); if (!im || a <= 0.01) return; const W1 = im.width / 2, k = h / im.height, w = W1 * k, need = VW + 120; let x = -VX - 60, sx = ((dx % w) + w) % w / k; ctx.save(); ctx.globalAlpha = a; if (flip) { ctx.translate(0, y + h); ctx.scale(1, -1); ctx.translate(0, -y); }
  for (const end = x + need; x < end - 0.5;) { const sw = Math.min(im.width - sx, (end - x) / k); ctx.drawImage(im, sx, 0, sw, im.height, x, y, sw * k, h); x += sw * k; sx = 0; } ctx.restore();
}
const glVig = (ctx, a) => { const g = ctx.createRadialGradient(W / 2, H / 2, 330, W / 2, H / 2, 900); g.addColorStop(0, 'rgba(2,3,10,0)'); g.addColorStop(1, `rgba(2,3,10,${a})`); uFill(ctx, g); };
// 雷枪：枪尖在 (x, y)，朝 th；L 多长、u 多粗。枪头 + 一节节接上的枪身 + 枪尾（都是雕好打过光的）；电绕着枪身爬
// 气浪（都是体积云打光算出来的图）。glRing：枪从中间穿过去的一圈水汽，half 0 远半圈（画在枪后面）、1 近半圈（画在枪前面）；glCone：枪尖前面被压紧的气锥，尖在 (x, y)；glDisc：正对着镜头炸开的一圈
function glRing(ctx, x, y, r, rot, a, half, wd = 1) { const im = IMG.fx_gl_ring; if (!im || a <= 0.01) return; ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, half ? 190 : 0, 0, 190, 360, -0.62 * r * wd, -1.05 * r, 1.04 * r * wd, 2.1 * r); ctx.restore(); }
function glCone(ctx, x, y, r, rot, a, ln = 1) { const im = IMG.fx_gl_cone; if (!im || a <= 0.01) return; ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, -1.55 * r * ln, -1.16 * r, 1.61 * r * ln, 2.32 * r); ctx.restore(); }
function glDisc(ctx, x, y, r, sq, rot, a) { const im = IMG.fx_gl_shk; if (!im || a <= 0.01 || r < 2) return; ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, sq); ctx.rotate(r * 0.0004); ctx.drawImage(im, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2); ctx.restore(); }
const glPuff = (ctx, i, x, y, r, a, rot = 0) => { const im = IMG.fx_gl_puff; if (!im || a <= 0.01) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, (i & 3) * 176, 0, 176, 176, -r, -r, r * 2, r * 2); ctx.restore(); };
// 摆一个人（胸口对准 x, y），s 倍大、转 r；画的是另存的一份，不碰对战状态
function glMan(ctx, F, pose, x, y, s, r, face, rim = 0.9, sil = null) {
  const q = Object.create(F); q.update = null; q.pose = P(pose); q.sk = {}; q.face = face; q.x = 0; q.y = 0; q.state = 'held'; computeSkel(q); const c = [q.sk.sh[0] * 0.45 * face, -q.sk.hipH + q.pose.bob + q.sk.sh[1] * 0.45], j = game.hitstop > 1 ? (game.hitstop % 2 ? 1 : -1) * Math.min(6, 2 + game.hitstop * 0.3) : 0;
  ctx.save(); ctx.translate(x + j, y); ctx.rotate(r); ctx.scale(s, s); ctx.translate(-c[0], -c[1]); if (sil) {   // 剪影：照片头顶是裁平的，这里补一个头发的弧，不然认不出是人（照片本身不动）
    const hr = (col, dx, dy) => { const ch = F.ch, h = ch.hitHead && IMG[ch.hitHead], im = h || IMG[ch.head], dh = h && ch.hitHeadH || ch.headH, dw = im ? im.width / im.height * dh : dh * 0.8, x0 = -(h ? ch.hitChinX : ch.chinX) * dw, y0 = -dh + 8; ctx.save(); ctx.fillStyle = col; ctx.translate(dx, dy - q.sk.hipH + q.pose.bob); ctx.scale(face, 1); ctx.translate(q.sk.neck[0], q.sk.neck[1]); ctx.rotate(q.pose.lean * 0.4 + q.pose.hd); ctx.beginPath(); ctx.moveTo(x0 + dw * 0.06, y0 + dh * 0.40); ctx.bezierCurveTo(x0 + dw * 0.05, y0 + dh * 0.10, x0 + dw * 0.22, y0 - dh * 0.09, x0 + dw * 0.52, y0 - dh * 0.09); ctx.bezierCurveTo(x0 + dw * 0.80, y0 - dh * 0.09, x0 + dw * 0.95, y0 + dh * 0.10, x0 + dw * 0.94, y0 + dh * 0.40); ctx.closePath(); ctx.fill(); ctx.restore(); };
    for (const [dx, dy] of [[-2.2, 0.8], [1.4, -2.2]]) { uRim(ctx, q, sil[0], dx, dy, 1); hr(sil[0], dx, dy); } drawFighter(ctx, q, sil[1]); hr(sil[1], 0, 0); ctx.restore(); return; } if (rim > 0) for (const [dx, dy] of [[-2, 0.5], [1, -2]]) uRim(ctx, q, '#a9ccff', dx, dy, rim * 0.6); drawFighter(ctx, q); ctx.restore();
}
const GL_FOLD = [glP(0.98, 0, 0.42, [0.85, 0.15], [0.6, 0.3], [1.5, -0.25], [1.15, -0.45]), glP(1.06, 0, 0.36, [1.0, 0.05], [0.45, 0.45], [1.35, -0.1], [1.4, -0.5])];   // 肚子被顶着，手脚往后甩
const glFold = k => glMix(GL_FOLD[0], GL_FOLD[1], 0.5 + 0.5 * Math.sin(k * 0.55));
// ================= 一个镜头跟到底：空间和镜头 =================
// 坐标：x = 离惊雷安多远（往前打的方向为正；朝左打时最后整张左右翻过来），y 往下，z 往里。z = 0 就是场地那个平面，镜头正对着它时和平常的 2D 画面一模一样
const GL_F = 1000;   // 焦距：离镜头 1000 的东西正好原大
let GLP = null;      // 枪尖和人一路上每一格的位置（写死的速度表加起来的，只算一次）
function glPath() {
  if (GLP) return GLP; const R = GT.throw, sp = [], tip = [], up = [];
  // 枪在手里的时候：枪杆跟着手走，枪尾一直擦着地（枪越放平，往后滑得越多，就是「往后拉」），角度走一条平滑曲线
  for (let t = GT.p[2] - 2; t <= R; t++) { const q = glThrower(t), w = uEase(uSpan(t, 124, 148)), hx = lerp(lerp(q.hF[0], q.hB[0], 0.5), q.hB[0], w), hy = t > 176 ? glS(t, [[172, sp[172].hy], [176, sp[176].hy], [181, sp[176].hy - 2], [184, 500], [186.4, 450], [R, 438], [R + 5, 420]]) : lerp(lerp(q.hF[1], q.hB[1], 0.5), q.hB[1], w) - 2, el = glS(t, [[GT.p[2] - 1, 1.571], [127, 1.8], [135, 1.6], [143, 1.08], [151, 0.6], [159, 0.33], [167, 0.19], [175, 0.104], [181, 0.09], [R + 6, 0.086]]), X = lerp(GL_GX, hx, uEase(uSpan(t, GT.p[2] - 1, 128))), gs = t > 176 ? sp[176].gs + uEase(uSpan(t, 176, 184)) * 14 : (GROUND + 5 + 52 * uEase(uSpan(t, 146, 174)) - hy) / Math.sin(el); sp[t] = { hx: X, hy, th: el, gs, x: X + Math.cos(el) * (GL_LEN - gs), y: hy - Math.sin(el) * (GL_LEN - gs) }; }
  // 脱手以后：从手上那一刻的速度接着往上加，一格都不停；碰到人那一下短短一沉，马上更快地带走
  let { x, y, th: th0 } = sp[R]; const v0 = [x - sp[R - 1].x, y - sp[R - 1].y], s0 = Math.hypot(...v0);
  const V = [[R, s0], [194, Math.max(80, s0 * 1.12)], [204, 104], [GT.tip - 1, 118], [GT.tip + 2, 46], [GT.tip + 4, 50], [GT.tip + 13, 235], [238, 340], [292, 372], [GT.near + 1, 235], [GT.near + 9, 185], [GT.mt - 1, 270], [GT.mt, 20], [GT.mt + 5, 9], [GT.mt + 9, 90], [GT.mt + 16, 165], [GT.mt + 60, 175]], TH = [[R, th0], [GT.tip, 0.088], [230, 0.092], [248, 0.1], [262, 0.5], [282, 0.03]];
  for (let t = R; t <= GT.end; t++) { const th = glS(t, TH), v = glS(t, V), w = uEase(uSpan(t, R, R + 9)); tip[t] = [x, y, th]; x += lerp(v0[0], Math.cos(th) * v, w); y += lerp(v0[1], -Math.sin(th) * v, w); }
  // 被抛的人：先贴着他的手被兜起来，脱手那一刻带着手的速度往上飞，重力慢慢拉住，云里的雷接住他，再被拖到前面高处
  let fx = 0, fy = 0, vx = 0, vy = 0; const T0 = tip[GT.tip], G = [T0[0] + 40 * Math.cos(T0[2]), T0[1] - 40 * Math.sin(T0[2])];
  for (let t = 0; t < GT.tip; t++) {
    if (t <= GT.toss) { const q = glThrower(t), nx = (q.h0F[0] + q.h0B[0]) / 2 + glS(t, [[0, 26], [25, 24], [36, 38], [GT.toss, 60], [50, 92]]), ny = (q.h0F[1] + q.h0B[1]) / 2 + glS(t, [[0, -4], [25, -10], [34, -24], [38, -62], [GT.toss, -124], [50, -330]]); vx = nx - fx; vy = ny - fy; fx = nx; fy = ny; }
    else { const w = uEase(uSpan(t, 57, 72)); vx += lerp(0, (400 - fx) * 0.012 - vx * 0.16, uEase(uSpan(t, 46, 70))); vy += lerp(1.55, (216 - fy) * 0.012 - vy * 0.16, w); fx += vx; fy += vy; }
    const e = uEase(uSpan(t, 136, GT.tip - 3)); up[t] = [lerp(fx, G[0], e), lerp(fy, G[1], e) + Math.sin(t * 0.07) * 7 * uSpan(t, 90, 110) * (1 - uSpan(t, 190, 208)), glS(t, [[0, 0], [14, 0.02], [25, 0.3], [36, 0.05], [GT.toss + 1, -0.5], [58, -1.15], [74, -0.35], [92, 0.24], [118, 0.12], [150, 0.28], [190, 0.2], [GT.tip, 0.05]])];
  }
  const H0 = [tip[GT.mt][0] + 92, tip[GT.mt][1]];   // 洞口：枪尖顶着的人先碰到山
  return (GLP = { sp, tip, up, H: H0, deck: tip[290][1] + 330 });
}
const glFoeA = t => { const U = glPath().up; return U[clamp(Math.round(t), 0, GT.tip - 1)]; }, glSp = t => glPath().sp[clamp(Math.round(t), GT.p[2] - 2, GT.throw)];
const glTip = t => { const T = glPath().tip; return T[clamp(Math.round(t), GT.throw, GT.end)]; };
// 跟着某一点拍：离它 D 远、转过 ps 角、让它落在屏幕的 (sx, sy)
const glLook = (A, D, ps, sx, sy) => { const s = Math.sin(ps), c = Math.cos(ps), X = (sx - W / 2) / GL_F * D; return [A[0] - s * D - c * X, A[1] - (sy - H / 2) / GL_F * D, -c * D + s * X, ps]; };
function glCamAt(F, k, t) {
  const cl = (x, y, z) => { const w = W / 2 / z + (VX / z - VX); return [clamp(F.uc + F.uf * x, Math.min(w, W / 2), Math.max(W - w, W / 2)) * F.uf - F.uc * F.uf, clamp(y, H / 2 / z, H - H / 2 / z)]; };   // 场地还看得见的时候，镜头不能拍到背景外面
  let P0, r = 0;
  if (t < 240) {   // 场上：从平常的镜头推过去；掷枪时靠近他，脱手后被枪带着冲出去
    const z = glS(t, [[0, 1], [26, 1.2], [44, 1.12], [62, 1.0], [76, 1.05], [87, 1.1], [108, 1.04], [119, 0.98], [134, 0.74], [146, 0.76], [162, 1.08], [178, 1.68], [186, 1.76], [196, 1.4], [212, 1.0], [232, 0.9]]), x0 = (W / 2 - F.uc) * F.uf; let x = lerp(x0, glS(t, [[0, 30], [26, 52], [46, 84], [64, 132], [86, 92], [107, 130], [119, 165], [135, 330], [148, 320], [164, 130], [179, 22], [186, 36], [196, 170], [208, 420], [240, 700]]), uEase(uSpan(t, 0, 30))), y = lerp(H / 2, GROUND - glS(t, [[0, 236], [26, 262], [46, 300], [62, 296], [86, 272], [119, 276], [136, 290], [160, 256], [180, 214], [190, 214], [212, 285]]) / z, uEase(uSpan(t, 0, 30)));
    const w = 1 - uEase(uSpan(t, 74, 112)), q = cl(x, y, Math.max(1, z)); x = lerp(x, q[0], w); y = lerp(y, q[1], w); P0 = [x, y, -GL_F / z, 0]; r = glS(t, [[0, 0], [26, 0.015], [46, -0.025], [64, 0], [107, 0.015], [130, -0.028], [150, -0.01], [180, 0.034], [192, -0.02], [214, -0.012], [236, 0]]);
  }
  if (t > GT.throw - 3 && t < GPK_BACK) {   // 跟着枪尖飞；撞山后往后拉，看得到整座山
    const G = glPath(), tp0 = t < GT.throw ? [glSp(t).x, glSp(t).y] : glTip(t), hw = uEase(uSpan(t, GT.mt - 8, GT.mt + 2)), tp = [lerp(tp0[0], G.H[0], hw), lerp(tp0[1], G.H[1], hw)], B = glLook(tp, glS(t, [[GT.throw, 1000], [206, 1240], [222, 1290], [244, 1180], [266, 1060], [292, 1000], [GT.near, 990], [GT.mt, 900], [GT.mt + 6, 880], [GT.mt + 22, 1500], [GT.out - 4, 1860], [GT.out + 12, 1960], [GT.out + 44, 1840], [GPK_BACK, 1640]]), glS(t, [[252, 0], [296, 1.08], [GT.mt + 6, 1.1], [GT.out, 0.92], [GPK_BACK, 0.86]]), glS(t, [[GT.throw, 700], [GT.tip, 860], [250, 800], [290, 800], [GT.mt, 760], [GT.mt + 6, 740], [GT.out, 545], [GT.out + 44, 500], [GPK_BACK, 500]]), glS(t, [[GT.throw, 330], [240, 335], [262, 372], [290, 388], [GT.mt, 380], [GT.mt + 6, 384], [GT.out, 536], [GT.out + 44, 552], [GPK_BACK, 560]]));
    const w = glS(t, [[GT.throw - 3, 0], [193, 0.12], [201, 0.5], [209, 0.86], [219, 1]]); P0 = P0 && w < 1 ? P0.map((v, i) => lerp(v, B[i], w)) : B;
    r = r * (1 - w) - 0.05 * glS(t, [[226, 0], [246, 1], [270, -1.6], [292, 0.4], [GT.mt, 0], [GT.out + 14, -0.3], [GT.out + 44, 0.5], [GT.out + 60, 0.1]]);
  }
  if (t >= GPK_BACK) {   // 尘最浓的时候换到场上；尘还在镜头前面翻
    const z = glS(t, [[GPK_BACK, 1.16], [GT.drop - 6, 1.06], [GT.drop + 14, 1.12], [GT.end - 24, 1.1], [GT.end - 2, 1]]), x = glS(t, [[GPK_BACK, 90], [GT.drop, 160], [GT.drop + 16, 172], [GT.end - 24, 130]]), y = glS(t, [[GPK_BACK, 385], [GT.drop - 6, 366], [GT.drop + 8, 388], [GT.end - 24, 372], [GT.end - 2, H / 2]]), q = cl(lerp(x, (W / 2 - F.uc) * F.uf, uEase(uSpan(t, GT.end - 26, GT.end - 2))), y, z); P0 = [q[0], q[1], -GL_F / z, 0]; r = glS(t, [[GPK_BACK, 0.012], [GT.drop, 0], [GT.drop + 3, 0.014], [GT.drop + 24, 0]]);
  }
  return { x: P0[0], y: P0[1], z: P0[2], ps: P0[3], s: Math.sin(P0[3]), c: Math.cos(P0[3]), r, t };
}
let GL_CC = null;
function glCam(F, k) { const t = glT(k); if (GL_CC && GL_CC.t === t && GL_CC.F === F && GL_CC.uc === F.uc && GL_CC.d === F.uf) return GL_CC.C; const C = glCamAt(F, k, t), B = t > 1 && t !== GPK_BACK ? glCamAt(F, k, t - 1) : C; C.v = [C.x - B.x, C.y - B.y, C.z - B.z]; GL_CC = { t, F, uc: F.uc, d: F.uf, C }; return C; }
// 空间里的一点落在屏幕哪里：[x, y, 多大, 多深]
const glPj = (C, x, y, z) => { const dx = x - C.x, dz = z - C.z, X = dx * C.c - dz * C.s, Z = dx * C.s + dz * C.c, s = GL_F / Math.max(1, Z); return [W / 2 + X * s, H / 2 + (y - C.y) * s, s, Z]; };
// 在镜头的画面上画：震屏、转动、朝左时翻面都在这里，和 2D 场地对得上
function glScr(ctx, F, k, U, C, fn) { U.screen(() => { const S = ultShake(F, k), z = (1 + S.z) * (1 + (Math.max(Math.abs(S.x), Math.abs(S.y) * W / H) + Math.abs(S.r) * 700) / (W / 2)); ctx.translate(W / 2 + S.x, H / 2 + S.y); ctx.scale(z, z); ctx.rotate(C.r * F.uf + S.r); ctx.scale(F.uf, 1); ctx.translate(-W / 2, -H / 2); fn(); }); }
// 同上，但坐标直接用「离惊雷安多远、多高」（镜头正对场地的时候用）
const glFlat = (ctx, F, k, U, C, fn) => glScr(ctx, F, k, U, C, () => { const z = -GL_F / C.z; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-C.x, -C.y); fn(); });
const glHex = (a, b, t) => { const v = i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)); return `rgb(${v(1)},${v(3)},${v(5)})`; };
// 天色：场地被压暗多少 / 夜城盖上来多少 / 收尾时黄昏的光回来多少
const glDark = t => t < GPK_BACK ? uEase(uSpan(t, -8, 80)) : 0.6 - 0.2 * uEase(uSpan(t, GPK_BACK, GT.drop)) - 0.4 * uEase(uSpan(t, GT.drop + 16, GT.end - 2)), glNight = t => t < GPK_BACK ? uEase(uSpan(t, 30, 100)) : 0, glDusk = t => 0;
// ---------- 雷枪 ----------
// 枪尖在空间里 (x, y)，往上抬 th；离镜头近的那头自然变粗。t0～t1：只画枪尖往后数这一段
// o.g：手握在离枪尖多远的地方（箍的位置从这里排起）；o.pin：被手捏细的几处 [离枪尖多远, …]
const GL_RG = 270, GL_J = -3.31;   // 每隔多远一道金箍
function glLance(ctx, C, x, y, th, L, u, k, o = {}) {
  const a = o.a === undefined ? 1 : o.a; if (a <= 0.01) return; const c = Math.cos(th), s = Math.sin(th), Q = t => glPj(C, x - c * t, y + s * t, 0), p0 = Q(0); let t0 = Math.max(o.t0 || 0, 0), t1 = Math.min(L, o.t1 === undefined ? L : o.t1); if (C.s > 0.001) { const m = (p0[3] - 95) / (c * C.s); t1 = Math.min(t1, m); } if (t1 <= t0) return;
  const qa = Q(t0), qb = Q(t1), an = Math.atan2(qa[1] - qb[1], qa[0] - qb[0]), ca = Math.cos(an), sa = Math.sin(an), R = p => (p[0] - p0[0]) * ca + (p[1] - p0[1]) * sa, S = 1 / 240, gl = o.glow === undefined ? 1 : o.glow, plain = o.plain, hd = o.noHead ? 0 : 0.42, pin = o.pin, g = o.g === undefined ? L * 0.55 : o.g, bare = o.bare;
  const thin = q => { let v = 1; if (pin) for (const h of pin) { const d = Math.abs(q - h[0]); if (d < 90) v *= 1 - h[1] * (0.40 * Math.exp(-d * d / 420) - 0.13 * Math.exp(-(d - 46) * (d - 46) / 340)); } return v; };
  const seg = (n, w, hh, xa, y0, ox = 0, fit = 0) => {   // 一张图沿着枪身切成几段贴上去，每段按远近缩放；手捏着的地方切得很细，跟着收窄
    const im = glIm(n); if (!im) return; const ta = -(xa + w * S) * u, tb = -xa * u, A0 = Math.max(ta, t0 > 0 ? t0 : -hd * u), B0 = Math.min(tb, t1); if (B0 - A0 < 0.5) return;
    const cut = [A0, B0]; if (fit && pin) for (const h of pin) for (const v of [h[0] - 88, h[0] + 88]) if (v > A0 + 1 && v < B0 - 1) cut.push(v); cut.sort((p, q) => p - q);
    for (let e = 0; e < cut.length - 1; e++) { const A = cut[e], B = cut[e + 1], za = p0[3] - A * c * C.s, zb = p0[3] - B * c * C.s, md0 = (A + B) / 2, near = fit && pin && pin.some(h => Math.abs(md0 - h[0]) < 90), m = clamp(Math.max(Math.ceil(Math.abs(Math.log(za / zb)) / (n === 'lh' ? 0.0032 / clamp(GL_F / za, 1, 2.5) : n === 'lr' ? 0.012 : 0.03)), near ? Math.ceil((B - A) / 0.9) : 1), 1, 340);
      for (let i = 0; i < m; i++) { const q0 = lerp(A, B, i / m), q1 = lerp(A, B, (i + 1) / m), r0 = R(Q(q0)), r1 = R(Q(q1)); if (C.s > 0.001 && r0 < -1700 - VX * 2) return; const md = (q0 + q1) / 2, sc = GL_F / (p0[3] - md * c * C.s) * u, tn = near ? thin(md) : 1, sx0 = clamp((-q1 / u - xa) / S, 0, w), sx1 = clamp((-q0 / u - xa) / S, 0, w); if (sx1 - sx0 < 0.05) continue; ctx.drawImage(im, ox + sx0, 0, sx1 - sx0, hh, r1 - ov / 2, y0 * sc * tn, r0 - r1 + ov, hh * S * sc * tn); } }
  };
  const Ln = L / u, rx = -g / u, rn = Math.floor((k * 0.34) % 6), rings = []; if (!bare && !plain) for (let i = -12; i < 24; i++) { const q = g + 74 + i * GL_RG; if (q > 4.3 * u && q < L - 1.4 * u && q > t0 - 60 && q < t1 + 60) rings.push(q); }
  let ov = 1.2; const pass = (al, op) => { ov = op ? 0 : 1.2; ctx.save(); ctx.globalAlpha *= al; if (op) ctx.globalCompositeOperation = op;
    if (bare) seg('lm', 735, 297, rx - 1.5, -0.62, 0, 1); else for (let i = Math.floor((-Ln - rx + 1.5) / 3); i < 9; i++) { const xa = rx - 1.5 + 3 * i; if (xa < GL_J) seg('lm', Math.min(735, (GL_J + 0.2 - xa) * 240), 297, xa, -0.62, 0, 1); }
    if (!o.noTail && !bare) seg('lt', 408, 297, -Ln, -0.62); for (const [i, q] of rings.entries()) seg('lr', 192, 216, -q / u - 0.4, -0.45, 192 * ((rn + i) % 6)); if (!o.noHead && !(op && C.s > 0.02)) seg('lh', 1068, 504, -4.06, -1.05); ctx.restore(); };
  ctx.save(); ctx.translate(p0[0], p0[1]); ctx.rotate(an);
  if (gl <= 0) ; else if (C.s > 0.02) { ctx.restore(); for (let t = t0 + 40, i = 0; t < t1 && i < 14; i++) { const q = Q(t), w = u * 1.7 * q[2]; if (q[0] < -VX - w) break; uGlow(ctx, q[0], q[1], w, '70,130,255', 0.12 * a * gl); t += Math.max(60, u * 0.9); } ctx.save(); ctx.translate(p0[0], p0[1]); ctx.rotate(an); }
  else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const w = u * 1.2 * p0[2], ra = R(qa) - w * 0.4, rb = R(qb) + w * 0.6, col = `rgba(84,150,255,${0.40 * a * gl})`, g = ctx.createLinearGradient(0, -w, 0, w); g.addColorStop(0, 'rgba(60,130,255,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(60,130,255,0)'); ctx.fillStyle = g; ctx.fillRect(rb, -w, ra - rb, w * 2); for (const [X, m] of [[ra, 0], [rb, -w]]) { const c2 = ctx.createRadialGradient(X, 0, 0, X, 0, w); c2.addColorStop(0, col); c2.addColorStop(1, 'rgba(60,130,255,0)'); ctx.fillStyle = c2; ctx.fillRect(X + m, -w, w, w * 2); } ctx.restore(); }
  pass(a); const fl = o.fl || 0.12 * uHash((k >> 1) * 1.7); if (fl > 0.03 && (gl > 0 || bare)) pass(a * fl * (C.s > 0.02 ? 0.6 : 1), 'lighter'); ctx.restore(); if (bare || gl <= 0) return;
  // 枪头槽里的光一段段往枪尖冲；箍和箍之间跳着金色的电；枪身上爬着蓝白的电
  if (!o.noHead && t0 < 2 * u) for (let i = 0; i < 2; i++) { const v = (k * 0.09 + i / 2) % 1, q = Q(lerp(2.75, 0.5, v) * u); if (q[2] < 5) uGlow(ctx, q[0], q[1], u * (0.42 - 0.22 * v) * q[2], '255,206,130', 0.45 * a * Math.sin(v * Math.PI)); }
  const vs = Math.min(t1, o.vis || t1), on = (t, v) => { const q = Q(t), w = v * u * q[2]; return [q[0] - sa * w, q[1] + ca * w, q[2]]; };
  for (let i = 0, n = 0; i < rings.length - 1 && n < (lite() ? 1 : 2); i++) { const b = (k >> 1) * 1.9 + i * 7, q0 = rings[i], q1 = rings[i + 1]; if (q0 < t0 || q1 > vs || uHash(b) < 0.45) continue; const A = on(q0, (uHash(b + 1) > 0.5 ? 1 : -1) * 0.36), B = on(q1, (uHash(b + 2) > 0.5 ? 1 : -1) * 0.36); if (A[2] > 4 || A[2] < 0.03 || A[0] < -VX - 300 || Math.abs(A[1] - B[1]) + Math.abs(A[0] - B[0]) > 1100) continue; n++; uBolt(ctx, A[0], A[1], B[0], B[1], b, { w: (u * 0.013 + 0.6) * Math.min(2.4, A[2]), br: 1, lv: 5, amp: 0.24, ...GL_AU, a: a * 0.85 }); }
  const m = lite() ? 3 : 5; for (let i = 0; i < m; i++) { const q = i * 7.3 + (k >> 1) * 2.9, t = lerp(t0, vs, uHash(q)), w = u * (1.0 + 1.2 * uHash(q + 1)), A = on(t, (uHash(q + 2) - 0.5) * 0.4), B = on(clamp(t - (uHash(q + 5) - 0.3) * w * 2, t0, t1), (uHash(q + 3) - 0.5) * 1.9); if (A[2] > 4) continue; uBolt(ctx, A[0], A[1], B[0], B[1], q, { w: (u * 0.015 + 0.7) * Math.min(2.4, A[2]), br: 2, lv: 4, a: a * 0.9 }); }
}
// 握住：手掌在枪杆后面，枪杆压在手掌上，四根手指从前面扣过来，大拇指顺着枪杆压住。an：枪杆朝哪（屏幕上），sd：手从哪边伸过来（1 = 枪杆下面），op：0 握紧～1 松开
const GL_SK = [{ l: '#ecc7ab', b: '#c99c80', s: '#94694f', d: '#33201c', h: '#fbe2cd' }, { l: '#c99c80', b: '#b0866b', s: '#7d5743', d: '#33201c', h: '#ecc7ab' }];
const GL_AU = { rgb: '255,168,48', core: '#fff0c4', op: 'source-over' };   // 金色的电
function glPalm(ctx, x, y, an, sd, s, m, op) {   // 手掌：在枪杆后面托着，枪杆下面露出掌根
  ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.scale(s, s * sd); ctx.lineJoin = 'round'; bCurveGl(ctx, [[-15, -13], [-17, 0], [-15.5, 11], [-11, 19], [-5, 23.5], [5, 24], [12, 20.5], [16.5, 13], [17, 2], [15, -13]]); ctx.strokeStyle = m.d; ctx.lineWidth = 2.2; ctx.stroke(); const g = ctx.createLinearGradient(0, 8, 0, 25); g.addColorStop(0, m.s); g.addColorStop(0.45, m.b); g.addColorStop(1, m.s); ctx.fillStyle = g; ctx.fill(); ctx.restore();
}
const bCurveGl = (c, P) => { const n = P.length; c.beginPath(); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (!i) { const z = P[n - 1]; c.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); } c.quadraticCurveTo(a[0], a[1], x, y); } c.closePath(); };
function glGrip(ctx, x, y, an, sd, s, m, op) {   // 四根手指从枪杆后面翻过来，扣到前面；大拇指横着压住指尖
  ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.scale(s, s * sd); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; const R = 13.4, cap = (x0, y0, x1, y1, r0, r1) => { const a = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2); ctx.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2); ctx.closePath(); }, k = 1 - op;
  ctx.save(); ctx.globalAlpha *= 0.55 * k; ctx.fillStyle = '#040817'; bCurveGl(ctx, [[-19, -R], [-20, 4], [-18, R + 1], [18, R + 1], [21, 4], [19, -R]]); ctx.fill(); ctx.restore();   // 手压在枪杆上的影子
  for (let i = 0; i < 4; i++) {   // 小指到食指
    const X = -12 + i * 7.9, w = [3.9, 4.3, 4.4, 4.2][i], sp = op * (i - 1.5) * 6, y0 = -R - 0.6 - op * 3, y1 = lerp([R * 0.44, R * 0.58, R * 0.58, R * 0.46][i], -R - 13, op), x1 = X + 1 + sp;
    cap(X, y0, x1, y1, w, w - 0.35); ctx.strokeStyle = m.d; ctx.lineWidth = 2.2; ctx.stroke(); const g = ctx.createLinearGradient(0, -R - 5, 0, R * 0.9); g.addColorStop(0, m.s); g.addColorStop(0.2, m.b); g.addColorStop(0.42, m.l); g.addColorStop(0.72, m.b); g.addColorStop(1, m.s); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.globalAlpha *= 0.8; ctx.fillStyle = m.h; ctx.beginPath(); ctx.ellipse(X - 0.6, lerp(y0, y1, 0.42), w * 0.42, 3.4, 0, 0, TAU); ctx.fill(); ctx.globalAlpha *= 0.7; ctx.strokeStyle = m.d; ctx.lineWidth = 0.9; for (const v of [0.12, 0.66]) { const yy = lerp(y0, y1, v), xx = lerp(X, x1, v); ctx.beginPath(); ctx.moveTo(xx - w * 0.6, yy); ctx.quadraticCurveTo(xx, yy + (v < 0.5 ? -1.4 : 1.4), xx + w * 0.6, yy); ctx.stroke(); } ctx.restore();
  }
  if (op < 0.5) { cap(17, R + 1.5, -3.5, R * 0.72, 5.6, 4.3); ctx.strokeStyle = m.d; ctx.lineWidth = 2.2; ctx.stroke(); const g = ctx.createLinearGradient(4, R * 0.4, 6, R + 7); g.addColorStop(0, m.l); g.addColorStop(0.55, m.b); g.addColorStop(1, m.s); ctx.fillStyle = g; ctx.fill(); ctx.save(); ctx.globalAlpha *= 0.85; ctx.fillStyle = m.h; ctx.beginPath(); ctx.ellipse(-4.6, R * 0.66, 2.6, 2.1, -0.1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, R * 0.72, 4.6, 1.1, 0.17, 0, TAU); ctx.fill(); ctx.globalAlpha *= 0.6; ctx.strokeStyle = m.d; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(5, R * 0.45); ctx.quadraticCurveTo(6.6, R * 0.85, 5, R * 1.2); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
// 风：空间里飘着的细丝，镜头怎么动它就怎么往后刷，转弯时也是连着的
function glWind(ctx, C, n, a, len = 0.8) {
  const sp = Math.hypot(...C.v); a *= uSpan(sp, 12, 120); if (a <= 0.01) return; if (lite()) n >>= 1; const L = 2600, w = (h, c) => ((h * L - c) % L + L) % L - L / 2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = C.x + w(uHash(i), C.x) + C.s * 900, y = C.y + w(uHash(i + 300), C.y) * 0.7, z = C.z + w(uHash(i + 700), C.z) + C.c * 900, p = glPj(C, x, y, z); if (p[3] < 160) continue; const l = len * (0.5 + uHash(i * 3)), q = glPj(C, x + C.v[0] * l, y + C.v[1] * l, z + C.v[2] * l); if (q[3] < 90 || Math.abs(p[0] - W / 2) > 900 + VX && Math.abs(q[0] - W / 2) > 900 + VX) continue; ctx.globalAlpha = a * (0.12 + 0.4 * uHash(i * 1.3)) * Math.min(1, 700 / p[3]); ctx.strokeStyle = i % 3 ? '#7fb2ff' : '#eef6ff'; ctx.lineWidth = Math.min(4, 0.7 + 1.5 * p[2] * uHash(i * 9)); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
  ctx.restore();
}
// 云海：一层一层铺到天边的云；镜头在云底下时翻过来当天花板，在云上面时是海。wn：只画比这更远 / 更近的（山插在中间）
function glDeck(ctx, C, a, far, near) {
  const Y = glPath().deck, N = lite() ? 7 : 11, DZ = lite() ? 1150 : 780, R = N * DZ, fw = C.x * C.s + C.z * C.c, lt = C.x * C.c - C.z * C.s, up = C.y > Y; const B = [];
  for (let i = 0; i < N; i++) { const u = i * DZ - fw, n = Math.floor(u / R), d = u - n * R; if (d < 250 || d < near || d >= far) continue; B.push([d, i - n * N]); } B.sort((p, q) => q[0] - p[0]);
  for (const [d, id] of B) { const s = GL_F / d, y = H / 2 + (Y - C.y) * s, h = 620 * s, al = a * Math.min(1, (R - d) / 1500) * Math.min(1, (d - 250) / 380), dx = -VX - 60 - W / 2 - (uHash(id * 3.7) * 3000 - lt) * s;  if (up) { const y0 = y - h * 0.6; if (y0 + h < -60) continue; glCl(ctx, y0, h, dx, id & 1 ? 'night' : 'deep', al, true); } else { const y0 = y - h * 0.36; if (y0 > H + 60) continue; glCl(ctx, y0, h, dx, id & 1 ? 'night' : 'lit', al); if (y0 + h * 0.8 < H + 60) { const g = ctx.createLinearGradient(0, y0 + h * 0.55, 0, y0 + h * 1.1); g.addColorStop(0, 'rgba(70,104,176,0)'); g.addColorStop(1, id & 1 ? 'rgba(52,80,146,1)' : 'rgba(80,116,190,1)'); ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = g; ctx.fillRect(-VX - 60, y0 + h * 0.55, VW + 120, H + 120 - y0 - h * 0.55); ctx.restore(); } } }
}
// 贴着云层高度的一团团云：从旁边刷过去
function glWisps(ctx, C, n, a, spread) { const Y = glPath().deck, L = 3400; if (lite()) n = n * 0.6 | 0; const w = (h, c) => ((h * L - c) % L + L) % L - L / 2, B = []; for (let i = 0; i < n; i++) { const p = glPj(C, C.x + w(uHash(i + 40), C.x) + C.s * 1300, Y + (uHash(i + 90) - 0.5) * spread, C.z + w(uHash(i + 170), C.z) + C.c * 1300); if (p[3] < 230) continue; B.push([p, i]); } B.sort((p, q) => q[0][3] - p[0][3]); for (const [p, i] of B) { const r = (190 + 260 * uHash(i * 5)) * p[2]; if (p[0] < -VX - r || p[0] > W + VX + r || p[1] < -r || p[1] > H + r) continue; glPuff(ctx, i, p[0], p[1], r, a * Math.min(1, (p[3] - 230) / 300) * Math.min(1, (3000 - p[3]) / 900) * (0.45 + 0.4 * uHash(i * 7)), i); } }
// ---------- 场上：云漩涡、拔枪 ----------
const glVortY = t => glS(t, [[38, -300], [70, 10], [86, 0], [107, -90], [119, -170], [142, -470]]);
function glStrip(ctx, U, n, y, h, w, a, off = 0) { const z = U.c.z, x0 = U.c.x - (W / 2 + VX + 260) / z, x1 = U.c.x + (W / 2 + VX + 260) / z; for (let i = Math.floor((x0 - off) / w); i * w + off < x1; i++) { ctx.save(); ctx.translate(i * w + off, y); if (i & 1) { ctx.translate(w, 0); ctx.scale(-1, 1); } glImg(ctx, n, 0, 0, w + 1, h, a); ctx.restore(); } }
const glHit = t => Math.max(t >= GT.toss ? 0.5 - (t - GT.toss) / 18 : 0, t >= GT.grip ? 0.9 - (t - GT.grip) / 14 : 0, ...GT.p.map((q, i) => t >= q ? 0.6 + 0.3 * i - (t - q) / 18 : 0), t >= GT.tip ? 0.8 - (t - GT.tip) / 16 : 0, t < 300 ? 0.3 * uHash((t >> 2) * 3.7) * uSpan(t, GT.grip, GT.p[2]) : 0, 0);   // 云里闪一下
function glBack(ctx, F, k, U, C) {
  const t = C.t, d = F.uf, Y = glPath().deck, hg = Y - C.y, a = glNight(t), dk = glDark(t), du = glDusk(t), fl = glHit(t), up = uSpan(hg, -500, 300), below = hg < 160, lo = 1 - uSpan(hg, -120, 160);   // hg：镜头比云层高多少
  if (t < 30) U.screen(() => { ctx.globalAlpha = VFX.dim * (1 - uEase(t / 30)); ctx.drawImage(vignette(), -VX - 40, -40, VW + 80, H + 80); }); else VFX.dim = 0;   // 冲上去抓人那段的压暗，接着慢慢放开，不是一下亮起来
  if (dk > 0 && a < 1) { U.screen(() => { ctx.globalCompositeOperation = 'multiply'; uFill(ctx, glHex('#ffffff', '#2c3c78', dk)); }); if (t < 120) glLampsOut(ctx, F, t); }   // 天一点点压下来，原来的场地先变暗、灯笼闪几下灭掉，夜城才慢慢显出来
  if (t >= GPK_BACK) { glHomeBack(ctx, F, k, U, C); return; }
  const ceil = uEase(uSpan(t, 14, 66)), oc = 0;
  glScr(ctx, F, k, U, C, () => {
    if (a > 0) {
      const S = [['#050816', '#2a1740', '#050a1e'], ['#132a5e', '#7a3868', '#1a3d84'], ['#3c6cc0', '#e88a5c', '#8fb6f0']].map(([n, m, h]) => { const q = glHex(n, m, du); return up > 0 ? glMixRgb(q, h, up) : q; }), g = ctx.createLinearGradient(0, -80, 0, lerp(H, H / 2 + 40, up)); g.addColorStop(0, S[0]); g.addColorStop(lerp(0.5, 0.55, up), S[1]); g.addColorStop(1, S[2]); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(-VX - 260, -260, VW + 520, H + 520); ctx.restore();
      if (up > 0) { ctx.save(); ctx.fillStyle = '#eaf2ff'; for (let i = 0; i < 80; i++) { ctx.globalAlpha = up * (0.2 + 0.7 * uHash(i + 50)); const z = 0.8 + uHash(i + 80) * 1.8, X = ((uHash(i + 20) * 2400 - C.ps * GL_F) % 2400 + 2400) % 2400 - 560; ctx.fillRect(X, uHash(i) * 300 - 60, z, z); } ctx.restore(); }
    }
    if (below) {   // 天边的云、头顶的云：镜头往上飞它就往下压过来，最后一头扎进去
      const dy = Math.max(0, 300 - C.y); if (a > 0) glCl(ctx, 250 - (C.y - 380) * 0.1, 320, 700 + t * 0.6 + C.x * 0.05, 'deep', a * 0.9 * (1 - du * 0.6) * lo);
      if (ceil > 0) { const y = lerp(-330, -80, uEase(uSpan(t, 14, 70))) + Math.min(150, dy * 0.05) - 220 * oc, x = 100 + t * 1.1 + C.x * 0.12; glCl(ctx, y, 320, x, 'night', ceil * lo, true); if (fl > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glCl(ctx, y, 320, x, 'lit', ceil * fl * 0.8, true); ctx.restore(); } }
      glDeck(ctx, C, uSpan(t, 215, 240) * a * (1 - du * 0.7), 1e9, 0);
    }
  });
  if (below) {
    if (t > 36 && t < 300) glVortex(ctx, F, t, 1);
    if (a > 0 && C.ps < 0.03) glCity(ctx, F, k, U, C, a, fl, du);
  }
  if (hg > -420) glScr(ctx, F, k, U, C, () => glSkyHigh(ctx, F, k, C));
  { const m = hg < 0 ? 1 - Math.min(1, -hg / 760) : 1 - Math.min(1, Math.max(0, hg - 40) / 240); if (m > 0 && t > 220) glScr(ctx, F, k, U, C, () => { ctx.globalAlpha = Math.min(0.92, m * 1.7); const g = ctx.createLinearGradient(0, 0, 0, H); const w = t > 400 ? glDusk(t) * 0.5 : 0; g.addColorStop(0, glHex('#0c1840', '#8a5a86', w)); g.addColorStop(0.55, glHex('#1c3478', '#8a5a86', w)); g.addColorStop(1, glHex('#2c4c9c', '#c98a80', w)); ctx.fillStyle = g; ctx.fillRect(-VX - 260, -260, VW + 520, H + 520); ctx.globalAlpha = 1; if (t < 300) glTunnel(ctx, C, t, Math.min(1, m * 1.6), 0); glWisps(ctx, C, 12, m * 0.8, 1300); }); }   // 穿云：一团团云从身边刷过去，枪和人一直看得见
  if (t < 240) { glFlat(ctx, F, k, U, C, () => glPull(ctx, F, t, C)); if (t < GT.throw) glScr(ctx, F, k, U, C, () => glHeld(ctx, F, t, C)); }
  if (t >= GT.throw && t < GT.out) glScr(ctx, F, k, U, C, () => { glAir(ctx, C, t, 0); glSpearFly(ctx, F, k, C, 0); glAir(ctx, C, t, 1); });
}
const glMixRgb = (q, h, t) => { const m = q.match(/\d+/g).map(Number), v = i => Math.round(lerp(m[i], parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), t)); return `rgb(${v(0)},${v(1)},${v(2)})`; };
// 黄昏屋顶那串灯笼：天暗下来的时候反而更亮，被风吹得一闪一闪，一盏接一盏灭掉
function glLampsOut(ctx, F, t) { if (game.stage !== 'roof') return; const o = F.opp, dx = -((F.x + o.x) / 2 - W / 2) * 0.035; for (const [x, y, ph] of ROOF_LANTERNS) { const off = 34 + 34 * uHash(ph * 3.1), e = uSpan(t, 4, 22) * (1 - uSpan(t, off, off + 9)) * (uHash((t >> 1) + ph * 9) > 0.35 ? 1 : 0.35); uGlow(ctx, x + dx + 5 * Math.sin(t * 0.33 + ph) * uSpan(t, 4, 30), y + 18, 46, '255,150,70', 0.9 * e); } }
function glVortex(ctx, F, t, a) {   // 头顶的云被搅成漩涡：先慢后快，枪一拔出来中间留下一个洞
  const d = F.uf, y = glVortY(t), v = uEase(uSpan(t, 38, GT.grip)) * a, x = F.uc + d * GL_GX, R = 820, open = uSpan(t, GT.p[2], GT.p[2] + 12), rot = d * (t * 0.045 + 0.0007 * Math.max(0, t - GT.grip) * Math.max(0, t - GT.grip));
  uGlow(ctx, x, y, 760, '80,150,255', 0.6 * v, 0.4); const low = lite(), hit = Math.min(1, glHit(t) * 1.6);
  // 四层云各转各的：最外面一圈又大又慢，越往里越快、越往上收（看得到往里陷下去的深度）
  for (const [k, dy, sp, al] of low ? [[1, 0, 1, 1], [0.6, -26, 1.5, 0.85]] : [[1.45, 26, 0.45, 0.65], [1, 0, 1, 1], [0.66, -24, 1.35, 0.85], [0.36, -52, 2.1, 0.9]]) { ctx.save(); ctx.translate(x, y + dy); ctx.scale(1, 0.3); ctx.rotate(rot * sp + k * 5); glImg(ctx, 'vtx', -R * k, -R * k, R * k * 2, R * k * 2, v * al); if (hit > 0.05) glImg(ctx, 'vtx', -R * k, -R * k, R * k * 2, R * k * 2, v * al * hit * 0.55, 'lighter'); ctx.restore(); }
  for (let i = 0; i < (low ? 3 : 6); i++) { const s = (t >> 2) * 1.3 + i * 9, an = uHash(s) * TAU + rot * 0.4, r0 = 180 + 520 * uHash(s + 1), p = (t & 3) / 4; if (uHash(s + 2) > 0.62) uGlow(ctx, x + Math.cos(an) * r0, y + Math.sin(an) * r0 * 0.3, 130 + 120 * uHash(s + 3), i % 3 ? '120,170,255' : '255,196,120', v * 0.75 * (1 - p), 0.5); }   // 云里滚着的闷雷：这里亮一下，那里亮一下
  uGlow(ctx, x, y - 40, 250 + 160 * open, '255,176,84', v * 0.5, 0.34); uGlow(ctx, x, y - 34, 110 + 180 * open, '255,246,224', v * (0.55 + 0.3 * uHash(t >> 1)), 0.34);   // 漩涡深处透下来的光
  { const g = ctx.createLinearGradient(0, y - 30, 0, y + 420); g.addColorStop(0, `rgba(190,214,255,${0.30 * v})`); g.addColorStop(1, 'rgba(120,170,255,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 60, y - 30); ctx.lineTo(x + 60, y - 30); ctx.lineTo(x + 210, y + 420); ctx.lineTo(x - 210, y + 420); ctx.closePath(); ctx.fill(); ctx.restore(); }
  for (let i = 0; i < (low ? 3 : 5); i++) { const T = 9, ph = (t + i * 4) % T, s = Math.floor((t + i * 4) / T) * 1.9 + i * 7, an = uHash(s) * TAU, r0 = 60 + 90 * uHash(s + 1), r1 = r0 + 320 + 460 * uHash(s + 2); if (uHash(s + 4) < 0.72 * v) glTrunk(ctx, x + Math.cos(an) * r0, y + Math.sin(an) * r0 * 0.3, x + Math.cos(an + 0.5) * r1, y + Math.sin(an + 0.5) * r1 * 0.3 + 30, s, 8.5, ph < 3 ? 1 : 0.9 * (1 - (ph - 3) / 6), { after: ph < 3 ? 0 : Math.min(1, 0.45 + (ph - 3) / 6), end: 0.14, ...(i === 2 ? GL_AU : {}) }); }   // 有主干有分叉，打完留一点余光
}
// 城：最前面一排就是场地后面那排屋子（同一张剪影），再往远是一排排更高的楼、大屋顶、灯笼串，飞出去的时候按远近错开
const GL_TWR = [[6600, 260, 60, 1], [8700, 900, -230, 1.25], [10300, 180, -60, 1.05], [12200, 700, -330, 1.3], [14300, 260, -300, 1.15], [16600, 900, -560, 1.4]];   // 大屋顶：x、多远、屋顶多高、多大
function glCity(ctx, F, k, U, C, a, fl, du) {
  const d = F.uf, add = (al, fn) => { if (al <= 0.01) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; fn(al); ctx.restore(); };
  if (C.y < -2600) return;
  glScr(ctx, F, k, U, C, () => {   // 远处更高的两排
    for (const [z, sc, xs] of [[3600, 3.7, 900], [1500, 2.3, 300]]) { const p0 = glPj(C, 0, GROUND + 70, z), s = p0[2] * sc, w = 1600 * s, h = 390 * s; if (p0[1] - h > H + 60) continue; const xl = -VX - 260, ha = (z > 2000 ? 0.62 : 0.86) * lerp(0.3, 1, C.t < 300 ? uEase(uSpan(C.t, 140, 215)) : 1 - uEase(uSpan(C.t, 470, 500))); if (p0[1] < H + 260) { ctx.save(); ctx.globalAlpha = a * ha; ctx.fillStyle = '#121b4f'; ctx.fillRect(xl, p0[1] - 2, W + VX + 260 - xl, H + 262 - p0[1]); ctx.restore(); } for (let i = -3; i < 14; i++) { const x = glPj(C, xs + i * 1600 * sc, 0, z)[0]; if (x > W + VX + 260) break; if (x + w < -VX - 260) continue; ctx.save(); ctx.translate(x, p0[1] - h); if (i & 1) { ctx.translate(w, 0); ctx.scale(-1, 1); } glImg(ctx, 'city', 0, 0, w + 1, h, a * ha); ctx.restore(); } }
  });
  glStrip(ctx, U, 'city', 265, 390, 1600, a, -180); add(a * fl * 0.35, al => glStrip(ctx, U, 'city', 265, 390, 1600, al, -180));
  { const z = U.c.z, x0 = U.c.x - (W / 2 + VX + 260) / z; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = glHex('#070b1b', '#2a1428', du * 0.6); ctx.fillRect(x0, GROUND + 60, (VW + 520) / z, 1400); ctx.restore(); }
  glWin(ctx, U, a, C.t, F.uc + d * GL_GX); glStrip(ctx, U, 'floor', 575, 200, 1600, a, -180);
  if (k < GL_WIND) uGlow(ctx, F.x + d * 30, GROUND + 14, 560, '110,165,255', a * (0.3 + 0.5 * uSpan(k, GL_GRIP, GL_P[2])) * (1 - uSpan(C.t, 206, 236)), 0.16);
  glScr(ctx, F, k, U, C, () => {
    for (const [X, z, y, sc] of GL_TWR) { const p = glPj(C, X, y, z), s = p[2] * sc, w = 1130 * s, h = 536 * s; if (p[0] > W + VX + w || p[0] < -VX - w * 1.5) continue; for (let i = 4; i >= 0; i--) { const q = 1 + 0.16 * i, Y1 = p[1] + i * 330 * s; if (Y1 > H + 60) continue; glImg(ctx, 'roof', p[0] - w * q / 2, Y1, w * q, h * q, a); } if (C.t > GT.tip && C.t < 262) glTiles(ctx, C, C.t, X, z, y, sc); }
    glLanStr(ctx, C, a, C.t);
  });
}
// 街上拉的灯笼串：枪飞过去，气浪把它们掀得横过来，慢慢荡回去
function glLanStr(ctx, C, a, t) {
  const tx = t < 300 ? glTip(t)[0] : -1e9; for (let g = 0; g < 5; g++) { const X0 = 5300 + g * 2300, Y0 = [-80, -330, -260, -520, -640][g], z = [60, 300, -140, 260, 40][g], n = 9, P0 = []; for (let i = 0; i <= n; i++) P0.push(glPj(C, X0 + i * 150, Y0 + 130 * Math.sin(i / n * Math.PI), z)); if (P0[n][0] < -VX - 200 || P0[0][0] > W + VX + 200 || P0[0][3] < 200) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#080b17'; ctx.lineWidth = 3 * P0[0][2]; ctx.beginPath(); P0.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore();
    for (let i = 0; i < n; i++) { const p = P0[i], ps = clamp((tx - (X0 + i * 150)) / 1500, 0, 1), sw = ps > 0 ? -1.35 * Math.exp(-ps * 1.4) * Math.min(1, ps * 9) : 0.06 * Math.sin(t * 0.15 + i), s = p[2]; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-sw); glImg(ctx, 'lan', -48 * s, 0, 96 * s, 125 * s, a); ctx.restore(); } }
}
// ---------- 拔枪、抡、后拉、脱手 ----------
const glPullY = t => glS(t, [[GT.grip, 440], [79, 436], [86, 552], [91, 556], [100, 551], [107, GROUND + 5], [130, GROUND + 5]]);   // 竖着的时候枪尾的高度
function glPull(ctx, F, t, C) {   // 地上的裂缝、碎石、水花（都画在人身后，不挡脸）
  glPud(ctx, t, 0); glFloat(ctx, t);
  const x0 = GL_GX;
  for (const [q, R] of [[GT.toss, 200], [GT.p[1], 270], [GT.p[2], 300]]) { const e = t - q; if (e < 0 || e > 100) continue; glCracks(ctx, x0, GROUND + 12, R, 5 + q, uOut((e + 1) / 6), Math.max(0.35, 1.2 - e / 46), 1 - uSpan(e, 84, 100)); if (e < 26) uRing(ctx, x0, GROUND + 6, 40 + uOut(e / 22) * R * 1.9, 15 * (1 - e / 26), '120,180,255', 1 - e / 26); gbDome(ctx, x0, e, R * 0.9, 22); }
  for (let i = 1; i < 3; i++) { const e = t - GT.p[i]; if (e < 0 || e > 60) continue; uRocks(ctx, x0, GROUND, 14 + 18 * i, 41 + i, e, { sp: 0.7 + 0.35 * i, sz: 1 + 0.4 * i, lit: [170, 208, 255], dark: [12, 15, 28] }); gbCrown(ctx, x0, e, 0.6 + 0.5 * i); }
  { const a = uEase(uSpan(t, 152, 178)), e = t - GT.throw; if (a > 0 && e < 40) for (let i = 0; i < (lite() ? 10 : 22); i++) { const h = j => uHash(i * 9.1 + j), T = 22 + 20 * h(1), u = ((t + h(2) * T) / T) % 1, X = -150 + 330 * h(3), Y = GROUND + 6 - u * (60 + 120 * h(4)) * a, z = (2 + 5 * h(5)) * Math.sin(u * Math.PI), dx = e > 0 ? e * (16 + 26 * h(6)) : 0; ctx.save(); ctx.globalAlpha = a * (1 - uSpan(e, 4, 26)); ctx.translate(X + dx, Y - (e > 0 ? e * 3 * h(7) : 0)); ctx.rotate(t * 0.08 * (h(8) - 0.5) + i); ctx.fillStyle = i % 3 ? '#1b2440' : '#5f7fb8'; ctx.beginPath(); ctx.moveTo(-z, -z * 0.5); ctx.lineTo(z * 0.3, -z); ctx.lineTo(z, z * 0.4); ctx.lineTo(-z * 0.4, z); ctx.fill(); ctx.restore(); } }   // 后拉时脚边的碎石被电得浮起来，一脱手全被带走
  { const e = t - GT.throw; if (e >= 0) { const x = -64; glCracks(ctx, x, GROUND + 12, 210, 193, uOut((e + 1) / 6), Math.max(0.35, 1.2 - e / 46)); if (e < 26) uRing(ctx, x, GROUND + 6, 30 + uOut(e / 22) * 620, 13 * (1 - e / 26), '120,180,255', 1 - e / 26); uRocks(ctx, x, GROUND, 26, 77, e, { sp: 0.95, sz: 1.3, lit: [170, 208, 255], dark: [12, 15, 28] }); gbCrown(ctx, x - 20, e, 0.9); for (let i = 0; i < 10; i++) { const q = uOut(e / 34); glPuff(ctx, i, x - 30 - (40 + 170 * uHash(i)) * q, GROUND - 2 - 40 * uHash(i * 3) * q, 24 + 46 * q, 0.4 * (1 - uSpan(e, 10, 40)), i + q); } } }
}
// 两只手这一格握在枪的哪里：[{ q: 离枪尖多远, x, y: 枪杆上的那一点, op: 0 握紧～1 松开, el, sh: 手肘和肩膀 }]
function glGrips(t) {
  const o = []; if (t < GT.grip - 1 || t >= GT.throw + 0.5) return o; const v = glThrower(t), up = t < GT.p[2], S = up ? { x: GL_GX, y: glPullY(t) - GL_LEN, th: Math.PI / 2 } : glSp(t), c = Math.cos(S.th), s = Math.sin(S.th);
  for (const [n, a, b] of [['F', GT.grip - 1, 136], ['F', 160, 182.4], ['B', 77, GT.throw - 0.6]]) { const h = v['h' + n], q = (S.x - h[0]) * c - (S.y - h[1]) * s, op = Math.max(1 - uSpan(t, a, a + 4), uSpan(t, b, b + 1.8)); if (op >= 1) continue; o.push({ n, q, x: S.x - c * q, y: S.y + s * q, th: S.th, S, op, hd: h, el: v['e' + n], sh: [lerp(v.shW[0], v['e' + n][0], 0.4), lerp(v.shW[1], v['e' + n][1], 0.4)] }); }
  return o;
}
const glPin = G => G.map(h => [h.q, 1 - h.op]);
const GL_G = () => GL_LEN - glPath().sp[GT.throw].gs;   // 脱手那一格，手离枪尖多远：箍从这里往两头排
function glHeld(ctx, F, t, C) {   // 枪还在手里
  if (t < GT.grip - 22) return; const Pt = (x, y) => glPj(C, x, y, 0), z = -GL_F / C.z;
  if (t < GT.p[2]) {   // 从云眼里往下拔：先是一道细雷往下探，碰到手，越来越粗，慢慢显出枪身
    const g = uSpan(t, GT.grip - 22, GT.grip), q = glThrower(t), vy = glVortY(t), Y = glPullY(t), y1 = t < GT.grip ? lerp(vy, q.hF[1], uEase(g)) : Y, form = glS(t, [[GT.grip, 0], [89, 0.75], [107, 1]]), u = glS(t, [[GT.grip, 40], [89, 86], [110, 112], [GT.p[2], 124]]), a = Pt(GL_GX, vy), f = t >> 1;
    ctx.save(); ctx.beginPath(); ctx.rect(a[0] - 700 * z, a[1] - 4, 1400 * z, 3000); ctx.clip();
    if (form < 1) for (let i = 0; i < 3 + 4 * g; i++) { const A = Pt(GL_GX + (uHash(i + f) - 0.5) * 46, vy - 10), B = Pt(t < GT.grip ? lerp(GL_GX, q.hF[0], g) : GL_GX + (uHash(i * 3 + f) - 0.5) * 30, y1); uBolt(ctx, A[0], A[1], B[0], B[1], i * 9 + f * 1.7, { w: (i ? 4 : 11) * (0.3 + 0.7 * g) * (1 - 0.6 * form) * z, a: (0.4 + 0.6 * g) * (1 - form * 0.8), amp: 0.1, br: 4 }); }
    if (t >= GT.grip) glLance(ctx, C, GL_GX, Y - GL_LEN, Math.PI / 2, GL_LEN, u, t, { a: form, noHead: 1, pin: glPin(glGrips(t)), t0: Math.max(0, GL_LEN - (Y - vy) - 200), fl: Math.max(0.16 * uHash(f * 1.7), ...GT.p.map(p => t >= p ? 0.7 - (t - p) / 12 : 0)) });
    ctx.restore(); uGlow(ctx, a[0], a[1], 110 * z, '220,236,255', 0.7 * g, 0.4); const h = Pt(...q.hF); uGlow(ctx, h[0], h[1], 60 * z, '210,230,255', 0.8 * uSpan(t, GT.grip - 3, GT.grip + 1)); return;
  }
  const S = glSp(t), G = glGrips(t), g = GL_LEN - S.gs, sw = 1 - uSpan(t, 160, 170); if (t < 170) for (let j = lite() ? 1 : 2; j > 0; j--) { const B = glSp(t - j); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glLance(ctx, C, B.x, B.y, B.th, GL_LEN, GL_U, t, { a: 0.16 * (3 - j) * uSpan(t, 124, 130) * sw, glow: 0, g: GL_LEN - B.gs }); ctx.restore(); }   // 抡过头顶拖出来的影
  const ch = uEase(uSpan(t, 150, 182)); glLance(ctx, C, S.x, S.y, S.th, GL_LEN, GL_U, t, { g, pin: glPin(G), fl: Math.max(t < 134 ? 0.6 - (t - GT.p[2]) / 24 : 0, 0.17 * ch * (0.6 + 0.4 * uHash(t >> 1))) });
  const p = Pt(S.x, S.y); uGlow(ctx, p[0], p[1], 330 * z, '130,190,255', 0.8 * uSpan(t, 122, 136));
  { const e = Pt(S.hx - Math.cos(S.th) * S.gs, S.hy + Math.sin(S.th) * S.gs), v = uSpan(t, 124, 132); uGlow(ctx, e[0], e[1], 120 * z, '150,200,255', 0.7 * v, 0.5); uSparks(ctx, e[0], e[1], 22, (t >> 2) * 5, (t % 4) * 2 + 1, { blue: 1, sp: 1.1 * z, dir: -2.3, spread: 0.7, life: 14 }); }   // 枪尾擦着地，一路冒火星
  { const h = Pt(...glThrower(t).hB); for (let i = 0; i < 4; i++) { const b = (t >> 1) * 2.3 + i * 5; if (uHash(b) > 0.4) uBolt(ctx, h[0], h[1], h[0] + (uHash(b + 1) - 0.5) * 340 * z, h[1] - (20 + 120 * uHash(b + 2)) * z, b, { w: 2.2 * z, br: 2, lv: 5, a: ch }); } }   // 手上往外窜的电，画在人后面
}
// 惊雷安自己：姿势是时间表上算出来的；画的是另存的一份，不碰对战状态
const glOff = (F, t) => (F.ux - F.uc) * F.uf * (1 - uEase(t / 40));   // 靠墙抓到人时，几步挪回站位
const glLift = (F, t) => ultLift(F.uh, t, 13);   // 半空抓到人：抱着他落回地面（t 是片子的格数，顿帧时也在落）
function glSelf(ctx, F, t, C) {
  const one = (T, al) => { const v = glThrower(T), q = Object.create(F), p = new Array(14).fill(0); p[11] = v.tw; p[13] = v.bd; q.update = null; q.pose = T < 12 ? Object.assign(glMix(F.pose, v.pose, uEase(T / 12)), {}) : v.pose; q.hk = [0, 0]; for (const h of glGrips(T)) q.hk[h.n === 'F' ? 0 : 1] = 'none'; q.sk = {}; q.face = 1; q.x = 0; q.y = GROUND; q.state = 'action'; q.mo = Object.assign({}, F.mo, { p, wF: 0, wB: 0 }); computeSkel(q); const a = glPj(C, v.x + glOff(F, T), GROUND, 0); ctx.save(); ctx.globalAlpha *= al; ctx.translate(a[0], a[1]); ctx.scale(a[2], a[2]); if (al === 1) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 4, 66, 11, 0, 0, TAU); ctx.fill(); } ctx.translate(0, -GROUND - glLift(F, T)); if (al === 1 && t > 40) uRim(ctx, q, '#a9ccff', 2, -2, 0.7 * uSpan(t, 40, 70)); drawFighter(ctx, q); ctx.restore(); };
  if (t > 183 && t < 204) for (const [b, al] of [[2.4, 0.16], [1.2, 0.26]]) one(t - b, al); one(t, 1); glHands(ctx, F, t, C);
}
// 手扣在枪上：手掌后面那只拳头已经画了，这里把枪杆压回手掌上，再盖上手指；电从握住的地方顺着手臂往上爬
function glHands(ctx, F, t, C) {
  const G = glGrips(t), pin = glPin(G), off = glOff(F, t), f = t >> 1, ch = uEase(uSpan(t, 150, 182));
  for (const h of G.slice().reverse()) {
    const S = h.S, p = glPj(C, h.x + off, h.y, 0), an = -h.th, nx = -Math.sin(an), ny = Math.cos(an), sd = (h.el[0] - h.x) * nx + (h.el[1] - h.y) * ny >= 0 ? 1 : -1, u = t < GT.p[2] ? glS(t, [[GT.grip, 40], [89, 86], [110, 112], [GT.p[2], 124]]) : GL_U, form = t < GT.p[2] ? glS(t, [[GT.grip, 0], [89, 0.75], [107, 1]]) : 1;
    glPalm(ctx, p[0], p[1], an, sd, p[2] * 1.12, GL_SK[h.n === 'F' ? 0 : 1], h.op);
    glLance(ctx, C, S.x, S.y, S.th, GL_LEN, u, t, { bare: 1, noHead: 1, glow: 0, fl: Math.max(0.001, t < 134 ? 0.6 - (t - GT.p[2]) / 24 : 0, 0.17 * ch * (0.6 + 0.4 * uHash(t >> 1))), a: form, g: t < GT.p[2] ? undefined : GL_LEN - S.gs, pin, t0: h.q - 24, t1: h.q + 24 });
    glGrip(ctx, p[0], p[1], an, sd, p[2] * 1.12, GL_SK[h.n === 'F' ? 0 : 1], h.op);
    const E = glPj(C, h.el[0] + off, h.el[1], 0), H = glPj(C, h.sh[0] + off, h.sh[1], 0), a = (0.35 + 0.65 * Math.max(ch, t < 134 ? 1 - uSpan(t, 100, 134) : 0)) * (1 - h.op);
    uGlow(ctx, p[0], p[1], 62 * p[2], '255,190,96', 0.42 * a); for (const [A, B, w, s] of [[p, E, 2.6, 0], ...(h.n === 'F' && t < 150 ? [[E, H, 1.6, 5]] : []), [p, E, 1.5, 9]]) { const b = f * 1.9 + s + (h.n === 'F' ? 0 : 31); if (uHash(b) > 0.28) uBolt(ctx, A[0] + (uHash(b + 1) - 0.5) * 12 * p[2], A[1] + (uHash(b + 2) - 0.5) * 12 * p[2], B[0] + (uHash(b + 3) - 0.5) * 16 * p[2], B[1] + (uHash(b + 4) - 0.5) * 16 * p[2], b, { w: w * p[2] * 0.8, br: 2, lv: 5, amp: 0.5, ...(s === 5 ? {} : GL_AU), a }); }
  }
  { const e = t - GT.throw + 1; if (e >= 0 && e < 10) { const v = glThrower(t), a = glPj(C, v.hB[0] + off, v.hB[1], 0), T = t < GT.throw ? glSp(t) : null, q = t < GT.throw ? glPj(C, T.hx, T.hy, 0) : glPj(C, glTip(t)[0] - Math.cos(glTip(t)[2]) * GL_G(), glTip(t)[1] + Math.sin(glTip(t)[2]) * GL_G(), 0); if (e < 5) for (let i = 0; i < 4; i++) { const b = t * 2.3 + i * 7; uBolt(ctx, a[0], a[1], lerp(a[0], q[0], 0.9), q[1] + (uHash(b) - 0.5) * 60 * a[2], b, { w: (4 - 0.6 * e) * a[2], br: 3, ...GL_AU, a: 1 - e / 5 }); } uSparks(ctx, a[0], a[1], 26, 91, e, { sp: 1.5 * a[2], sz: a[2], dir: -0.3, spread: 1.3, life: 12 }); } }   // 松手那一下：电被扯断，火花往前甩
}
// 枪一路撞开的空气：枪尖前面一个压紧的气锥，枪杆上几圈被冲开的水汽往后退；雨和水汽从气锥边上被掀走
function glAir(ctx, C, t, half) {
  const T = glTip(t), c = Math.cos(T[2]), s = Math.sin(T[2]), at = v => glPj(C, T[0] + c * v, T[1] - s * v, 0), cs = Math.max(0, C.s), wd = lerp(1, 1.9, cs), A = at(-300), B = at(60), an = Math.atan2(B[1] - A[1], B[0] - A[0]), low = lite();
  { const e = t - GT.throw; if (e < 26) for (let i = 0; i < 2; i++) { const q = e - i * 5; if (q < 0) continue; const p = glPj(C, 60 + q * 46, 462 - q * 5, 0); glRing(ctx, p[0], p[1], (70 + uOut(q / 20) * 170) * p[2], an, (1 - q / 21) * 1.1, half); } }   // 脱手：从手里炸开、套着枪往前冲
  { const e = t - GT.tip; if (e >= 0 && e < 34) for (let i = 0; i < 2; i++) { const q = e - i * 4; if (q < 0) continue; const h = glPj(C, glTip(GT.tip)[0] + 30, glTip(GT.tip)[1] - 14, 0); glRing(ctx, h[0], h[1], (90 + uOut(q / 24) * (560 - 190 * i)) * h[2], an, 1.15 - q / 26, half, 1.1); } }   // 枪尖顶上人
  const pw = uSpan(t, 214, 230) * (1 - uSpan(t, GT.near + 8, GT.mt - 2)); if (pw <= 0 || t >= GT.mt) return;
  for (let i = 0; i < 3; i++) { const u = (t * 0.052 + i / 3) % 1, p = at(-90 - 1150 * u); if (p[3] < 220) continue; glRing(ctx, p[0], p[1], (105 + 250 * Math.sqrt(u)) * p[2], an, pw * 1.15 * Math.min(1, u * 7) * Math.pow(1 - u, 0.8), half, wd); }
  if (half) return; const N = at(lerp(150, 120, cs)), z = N[2], fk = 0.9 + 0.1 * uHash(t >> 1); uGlow(ctx, N[0] - Math.cos(an) * 60 * z, N[1] - Math.sin(an) * 60 * z, 190 * z, '120,176,255', 0.5 * pw);
  glCone(ctx, N[0], N[1], 300 * z * fk, an, pw * (1 - 0.55 * cs), lerp(1, 0.5, cs)); if (!low) glCone(ctx, N[0] - Math.cos(an) * 26 * z, N[1] - Math.sin(an) * 26 * z, 225 * z, an, 0.6 * pw * (1 - 0.7 * cs), 1.25);
  if (cs < 0.6) { ctx.save(); ctx.translate(N[0], N[1]); ctx.rotate(an); ctx.scale(z, z); ctx.lineCap = 'round'; ctx.strokeStyle = '#e4efff'; for (let i = 0; i < (low ? 14 : 30); i++) { const h = j => uHash(i * 5.3 + j), u = (t * (0.06 + 0.05 * h(1)) + h(2)) % 1, m = i & 1 ? 1 : -1, X = q => -440 * q, Y = q => m * (276 * Math.sqrt(q) * (1.0 + 0.22 * h(3)) + 30 * q * q * h(4)), q1 = Math.max(0, u - 0.05 - 0.05 * h(5)); ctx.globalAlpha = pw * (0.25 + 0.6 * h(6)) * Math.sin(u * Math.PI) * (1 - cs); ctx.lineWidth = 0.8 + 1.9 * h(7); ctx.beginPath(); ctx.moveTo(X(q1), Y(q1)); ctx.lineTo(X(u), Y(u)); ctx.stroke(); } ctx.restore(); }
}
// 飞着的枪。part 0：洞外这一段（撞山以后，进了山的那段看不见）
function glSpearFly(ctx, F, k, C) {
  const t = C.t, T = glTip(t), H0 = glPath().H, cut = Math.max(0, (T[0] - H0[0]) / Math.cos(T[2]));   // 已经钻进山里的那一段不画
  if (cut >= GL_LEN) return;
  for (let j = lite() ? 1 : 2; j > 0 && t < GT.tip + 4 && t - j >= GT.throw; j--) { const B = glTip(t - j); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glLance(ctx, C, B[0], B[1], B[2], GL_LEN, GL_U, t, { a: 0.1 * (3 - j), glow: 0, noHead: 1, g: GL_G() }); ctx.restore(); }
  glLance(ctx, C, T[0], T[1], T[2], GL_LEN, GL_U, t, { g: GL_G(), t0: cut, fl: Math.max(0, 0.7 - (t - GT.throw) / 26, t >= GT.mt ? 0.7 - (t - GT.mt) / 12 : 0) });
}
// ---------- 云上面：雪山从天边一点点变大（撞上以后的都在 03h_ult_gold_peak.js）----------
const GL_MS0 = 1.9;   // 山有多大（图里 1 个点 = 空间里多少）
function glSkyHigh(ctx, F, k, C) {
  const t = C.t, H0 = glPath().H, p = glPj(C, H0[0], H0[1], 0), vis = p[3] > 300 && C.y < glPath().deck + 420;
  if (!vis) { glDeck(ctx, C, C.y < glPath().deck ? 1 : 0, 1e9, 0); return; }
  const s = p[2] * GL_MS0, x = p[0], y = p[1];
  uGlow(ctx, x + 40 * s, y - 20 * s, 420 + 260 * s, '150,195,255', 0.6 * (1 - uSpan(s, 0.9, 2)), 0.7);
  gpkBehind(ctx, F, C, x, y, s, t, k); glDeck(ctx, C, 1, 1e9, p[3] + 700); gpkMount(ctx, x, y, s, t);
  if (t >= GT.mt) { const e = t - GT.out, at = (u, v) => [x + (u - GPK_X) * s, y + (v - GPK_Y) * s]; gpkCracks(ctx, at, s, 0.08 + 1.05 * Math.pow(uSpan(t, GT.mt + 3, GT.out), 1.35), 1 + 0.5 * uSpan(t, GT.out - 6, GT.out + 3), 1 - uSpan(e, 3, 26), t); gpkHole(ctx, x, y, s, t); gpkHush(ctx, at, s, t); }
  gpkFall(ctx, x, y, s, t); if (t >= GT.out && t < GT.out + 26) gpkCracks(ctx, (u, v) => [x + (u - GPK_X) * s, y + (v - GPK_Y) * s], s, 1.1, 1.3, 1 - uSpan(t - GT.out, 3, 26), t, 1); glDeck(ctx, C, 1, p[3] + 700, 0); glTrench(ctx, C, t);
}
// ---------- 人物前面那层 ----------
function glFront(ctx, F, k, U, C) {
  const t = C.t, d = F.uf;
  if (t < 250) glScr(ctx, F, k, U, C, () => glSelf(ctx, F, t, C));
  if (t < GT.mt + 12) glScr(ctx, F, k, U, C, () => glRide(ctx, F, k, C));
  if (t > 254 && t < 300) { const hg = glPath().deck - C.y, m = hg < 0 ? 1 - Math.min(1, -hg / 760) : 1 - Math.min(1, Math.max(0, hg - 40) / 240); if (m > 0) glScr(ctx, F, k, U, C, () => glTunnel(ctx, C, t, Math.min(1, m * 1.6), 1)); }
  if (t >= GT.mt && t < GT.mt + 62) glScr(ctx, F, k, U, C, () => { const H0 = glPath().H, p = glPj(C, H0[0], H0[1], 0); gpkEnter(ctx, p[0], p[1], p[2] * GL_MS0, t); });
  if (t < 250) glFlat(ctx, F, k, U, C, () => glPullFront(ctx, F, t));
  if (t >= GPK_BACK) glHomeFront(ctx, F, k, U, C);
  glScr(ctx, F, k, U, C, () => glWind(ctx, C, 150, t > GT.throw - 4 && t < GT.mt + 30 ? 1 : 0));
  if (t > GPK_BACK - 54 && t < GT.drop + 28) glScr(ctx, F, k, U, C, () => { const H0 = glPath().H, p = t < GPK_BACK ? glPj(C, H0[0], H0[1], 0) : [540, 560, 0.59], s = p[2] * GL_MS0; gpkVeil(ctx, t, p[0], p[1] + 150 * s, s); });
  if (t >= GT.drop - 15 && t < GT.drop) glScr(ctx, F, k, U, C, () => gpkMeteor(ctx, F, C, t));   // 穿破还没散完的尘
  if (t >= GT.out && t < GT.out + GPK_FZ) glScr(ctx, F, k, U, C, () => gpkFreeze(ctx, F, C, t));
  U.screen(() => { uRain(ctx, t, 150, 0.7 * uSpan(t, 50, 90) * (1 - uSpan(C.y, -200, -900)) * (t < 300 ? 1 : 0), 0.2); glVig(ctx, 0.45 * uEase(uSpan(t, 10, 60)) * (1 - uEase(uSpan(t, GT.drop, GT.end - 6)))); });
}
function glPullFront(ctx, F, t) {
  const x0 = GL_GX, q = glThrower(t), f = t >> 1;
  { const e = t - GT.toss; if (e >= 0 && e < 40) { uRocks(ctx, x0, GROUND, 16, 15, e, { sp: 0.8, lit: [150, 190, 255], dark: [14, 17, 30] }); uSparks(ctx, x0 + 30, GROUND - 200, 34, 8, e, { blue: 1, life: 26 }); } }
  for (let i = 0; i < 3; i++) { const e = t - GT.p[i]; if (e < 0 || e > 50) continue; uSparks(ctx, x0 + 40, i ? GROUND - 10 : 420, 18 + 16 * i, 31 + i, e, { blue: 1, life: 34, sp: 1 + 0.4 * i, dir: -Math.PI / 2 + 0.9, spread: 0.7, sz: 1 + 0.4 * i }); if (i) uGroundArcs(ctx, x0, 4 + 3 * i, 300 + 160 * i, t, 1 - uSpan(e, 6, 34)); }
  if (t > GT.grip && t < 140) for (let i = 0; i < 3; i++) { const s = f * 2.3 + i * 5, h = q.hF; if (uHash(s) > 0.45) uBolt(ctx, h[0] + 14, h[1], h[0] + (60 + 110 * uHash(s + 1)) , h[1] + (uHash(s + 2) - 0.5) * 150, s, { w: 2.2, br: 2, lv: 5 }); }
  { const a = uSpan(t, 160, 180) * (1 - uSpan(t, GT.throw, GT.throw + 6)); if (a > 0) uGroundArcs(ctx, q.x - 40, 4, 190, t, 0.8 * a); }
  { const e = t - GT.throw; if (e >= 0 && e < 22) { const h = glThrower(GT.throw).hB; uGlow(ctx, h[0] + 20, h[1], 110, '170,205,255', Math.max(0, 0.7 - e / 12)); uSparks(ctx, h[0] + 46, h[1] - 6, 44, 19, e, { blue: 1, sp: 2, sz: 1.3, dir: -0.1, spread: 0.32, life: 18 }); } }   // 脱手那一格：手上炸开一圈气浪，顺着枪的方向冲出去
}
// 被打的人：从抛上去到摔下来，一路都是这一个函数画，位置、大小、转动、姿势都是接着的
const GL_FELL = { held: 1, launched: 1, down: 1, ko: 1 };   // 对手还倒着：由演出画他；用替身术跑掉了就交还给平常的画面
const glLimp = { lean: -0.3, bob: 0, hd: -0.45, aF: [2.3, 0.35], aB: [-1.0, -0.2], lF: [0.55, -0.8], lB: [-0.35, -0.5] };
function glRide(ctx, F, k, C) {
  const t = C.t, o = F.opp, cs = Math.max(0, C.s); let X, Y, sz, r, ps;
  if (t < GT.tip) { const p = glFoeA(t), off = glOff(F, t), e = uEase(t / 14), c0 = [(F.ugx - F.uc) * F.uf, F.ugy - 90]; X = lerp(c0[0], p[0] + off, e); Y = lerp(c0[1], p[1], e); r = p[2] - ultTurn(F, t, 14); sz = lerp(1, 1.35, uEase(uSpan(t, 150, 205))); ps = e < 1 ? glMix(o.pose, glLimp, e) : glLimp; }
  else { const T = glTip(t), g = lerp(40, 52, uSpan(t, GT.tip, GT.tip + 20)) * 1.2; X = T[0] + Math.cos(T[2]) * g; Y = T[1] - Math.sin(T[2]) * g; sz = lerp(1.35, 1.2, uSpan(t, GT.tip, 260)); const a = lerp(-T[2], -0.3, uSpan(cs, 0, 0.88)), w = uOut((t - GT.tip) / 7); r = lerp(glFoeA(t)[2], a, w); ps = glMix(glLimp, glFold(t), w); if (t >= GT.mt) ps = glMix(ps, { ...glFold(t), hd: -0.35, lean: 0.7 }, uSpan(t, GT.mt, GT.mt + 6)); }
  const q = glPj(C, X, Y, 0), s = q[2], T = t >= GT.throw ? glTip(t) : null, inn = X - glPath().H[0]; if (inn > 130) return; if (q[3] < 60 || (t < GT.tip && q[0] > W + VX + 900)) return;
  if (t < GT.tip) {   // 几道雷从云里拖着他
    const a = uEase(uSpan(t, 56, 78)); uGlow(ctx, q[0], q[1], 190 * sz * s, '100,165,255', 0.6 * a); if (a > 0) for (let i = 0; i < 4; i++) { const h = (t >> 1) * 1.7 + i * 11; glTrunk(ctx, q[0] + (i - 1.5) * 170 * sz * s, q[1] - 620 * s, q[0] + (uHash(h) - 0.5) * 70 * sz * s, q[1] + (uHash(h + 1) - 0.6) * 120 * sz * s, i * 13 + (t >> 2), 6 * sz * s, a * (0.55 + 0.45 * uHash(h + 2)), { amp: 0.22, end: 0.35, br: 1 }); }
  } else if (T) {   // 枪尖顶着肚子：前面的空气被挤成一圈圈
    const at = v => glPj(C, X + Math.cos(T[2]) * v, Y - Math.sin(T[2]) * v, 0), A = at(-400), an = Math.atan2(q[1] - A[1], q[0] - A[0]) + Math.PI / 2, sq = lerp(0.24, 0.72, cs), pw = uSpan(t, 216, 232) * (1 - uSpan(t, GT.near - 2, GT.near + 6)), e = t - GT.tip;
    if (t < GT.mt) { uGlow(ctx, q[0], q[1], 330 * s, '80,140,255', 0.5); }
    if (e < 40) { const h = glPj(C, glTip(GT.tip)[0] + 40, glTip(GT.tip)[1] - 18, 0); uSparks(ctx, h[0], h[1], 90, 7, e, { blue: 1, sp: 2.6 * h[2], sz: 2 * h[2] }); }
    if (t >= GT.mt) { const m = t - GT.mt; uGlow(ctx, q[0], q[1], 230 * s, '170,205,255', Math.max(0.2, 0.75 - m / 20)); for (let i = 0; i < 7; i++) { const b = i * 7 + (t >> 1) * 1.7, a = Math.PI + (uHash(b) - 0.5) * 4, l = (130 + 260 * uHash(b + 1)) * s; if (uHash(b + 3) > 0.3) uBolt(ctx, q[0], q[1], q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l, b, { w: 3.2 * s, br: 4 }); } }
  }
  if (T && t >= GT.tip && t < GT.out) { const p = glPj(C, T[0], T[1], 0); uGlow(ctx, p[0], p[1], 80 * s, '225,238,255', 0.6); if (t < GT.near) uSparks(ctx, p[0], p[1], 12, (t >> 2) * 7, (t % 4) * 2 + 2, { blue: 1, sp: 2.2 * s, sz: 0.8, dir: Math.PI - T[2], spread: 0.9 }); }
  ctx.save(); if (inn > 0) ctx.globalAlpha = 1 - uSpan(inn, 40, 130); glMan(ctx, o, ps, q[0], q[1], sz * s * (1 - 0.25 * uSpan(inn, 0, 130)), r, -1, t < GT.tip ? 0.6 : 0.9); ctx.restore();   // 整个人钻进山里，不见了
}
// ---------- 回到场上 ----------
function glHomeBack(ctx, F, k, U, C) {
  const t = C.t, a = 1 - uSpan(t, GT.end - 24, GT.end - 3), e = t - GT.drop, d = F.uf; uRim(ctx, F, '#dcebff', d * 3, -2, 0.6 * a); if (t > GT.drop - 12) { const g = uSpan(t, GT.drop - 12, GT.drop) * (1 - uSpan(e, 10, 44)); uRim(ctx, F, '#ffc76a', d * 3.6, -1.2, 0.95 * g * a); uRim(ctx, F, '#fff1cf', d * 2, -1, 0.7 * g * a); }
  if (e >= 0) {
    const x0 = F.uc + d * gpkLandX(F, GT.drop), x1 = F.uc + d * gpkLandX(F, t); ctx.save(); ctx.globalAlpha = a; glCracks(ctx, x0 + d * 20, GROUND + 12, 380, 15, uOut((e + 1) / 5), Math.max(0, 1.15 - e / 44), a);
    { const sk = uSpan(t, GT.end - 26, GT.end - 6); for (const [dl, RR, sd] of [[0, 120, 7], [3, 210, 23], [6, 300, 41]]) if (e >= dl) uSlabs(ctx, x0 + d * 20, GROUND + 10, 13, RR, sd, (e - dl) * 0.8, [196, 206, 240], [30, 24, 46], -1, Math.max(0, 0.9 - e / 30), sk); }   // 石板从里往外一圈圈翘起来
    for (let i = 0; i < 5; i++) { const b = (t >> 1) * 1.7 + i * 7, m = Math.max(0, 1 - e / (24 + 9 * i)); if (m > 0 && uHash(b) < 0.35 + 0.6 * m) glTrunk(ctx, x0 + (uHash(b + 1) - 0.5) * 160, GROUND + 8 + 10 * uHash(b + 4), x0 + (uHash(b + 2) > 0.5 ? 1 : -1) * (120 + 260 * uHash(b + 3)), GROUND + 6 + 26 * uHash(b + 5), b, 2 + 3.4 * m, a * (0.35 + 0.65 * m), i % 3 === 1 ? { ...GL_AU, br: 1 } : { br: 1 }); }   // 裂缝里剩下的电，慢慢弱下去
    ctx.fillStyle = 'rgba(6,5,12,0.85)'; ctx.beginPath(); ctx.moveTo(x0 + d * 60, GROUND + 8); for (let i = 0; i <= 10; i++) ctx.lineTo(lerp(x0 + d * 40, x1 - d * 50, i / 10), GROUND - 3 - 7 * uHash(i * 3) * Math.sin(i / 10 * Math.PI)); for (let i = 10; i >= 0; i--) ctx.lineTo(lerp(x0 + d * 40, x1 - d * 50, i / 10), GROUND + 17 + 11 * uHash(i * 5)); ctx.closePath(); ctx.fill(); ctx.restore();   // 地上犁出来的一道沟
    uRing(ctx, x0, GROUND + 6, 40 + uOut(e / 20) * 640, 15 * Math.max(0, 1 - e / 22), '150,195,255', Math.max(0, 1 - e / 22));
    uRocks(ctx, x0 + d * 20, GROUND, 40, 51, e * 1.6, { sp: 0.85, sz: 1.5, lit: [214, 206, 230], dark: [24, 18, 34] }); 
    const pf = gpkPuffT(GPK_TINT[6]); if (pf) for (let i = 0; i < 18; i++) { const m = i % 4 ? 1 : -1, q = uOut(e / 34); gpkPuff(ctx, pf, i, x0 + d * m * (30 + (90 + 260 * uHash(i)) * q), GROUND - 6 - (30 + 60 * uHash(i * 3)) * q, 30 + 60 * q, 0.62 * Math.min(1, (e + 1) / 3) * (1 - uSpan(e, 12, 46)) * a, i + q); }
  }
}
function glHomeFront(ctx, F, k, U, C) {
  const t = C.t, d = F.uf, e = t - GT.drop, x = F.uc + d * gpkLandX(F, GT.drop);
  if (e >= 0) {
    if (GL_FELL[F.opp.state]) glScr(ctx, F, k, U, C, () => gpkLying(ctx, F, C, t));
    uGlow(ctx, x + d * 30, GROUND - 6, 340, '255,176,90', Math.max(0, 0.6 - e / 16), 0.4); uGlow(ctx, x + d * 30, GROUND - 6, 190, '255,240,210', Math.max(0, 0.5 - e / 9), 0.4); uSparks(ctx, x, GROUND - 20, 60, 67, e, { blue: 1, sp: 1.5, life: 40, dir: d > 0 ? Math.PI + 0.7 : -0.7, spread: 0.8 });
  }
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
// 月亮：球面高度场算出来的真实月面；外面三层月晕（选人画面也用）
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
// 骨头：半透明、发蓝光，外面一层柔光；头骨按真的比例画（颧骨、眼窝、鼻孔、牙），不是贴一个骷髅头图案
function uBones(ctx, F, a) {
  const b = BODY.skel(F), V = b.V, s = b, W0 = p => toWorld(V, p[0], p[1]), hh = (F.ch.headH || 100), th = F.pose.lean, up = [Math.sin(th), -Math.cos(th)], bulk = F.bulkT > 0 ? 1.35 : 1;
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
