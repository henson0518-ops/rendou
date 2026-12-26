// 奥义通用：贴身命中（中间几下不打死人、不出普通火花），打完对手仍处在 held
function ultHit(F, o, p) {
  const vb = p.vib; if (vb) FXQ.on ? FXQ.fx.push(() => vibrateHit(vb)) : vibrateHit(vb);   // 手机震动
  const r = applyHit(F, o, Object.assign({ mute: 1, type: 'stun', stunT: 300, unblock: true, noScale: true, otg: true, keep: 1, clean: 1, kb: 0, dirX: F.face }, p));
  if (r === 'hit' && o.hp > 0 && p.type !== 'launch') { o.setState('held'); o.vx = o.vy = 0; }
  return r;
}
function ultGrab(F, o, pose) { F.vx = 0; F.vy = 0; o.setState('held'); o.heldRot = 0; o.heldPose = pose; o.vx = o.vy = 0; o.face = -F.face; }

// 焚天隆 · 拽下夕阳：上勾打上天 → 火链连人带夕阳一起捆住 → 扛上肩拽一下、过肩摔，太阳压到头顶 → 链子把他弹上去，把人钉在太阳上连打二十下
//   → 抓住链子抡一整圈，连人带裂开的太阳砸进地里 → 从高处俯冲一拳，太阳爆开，人被打穿地面，全城掀平 → 背对爆炸单膝落地。从头到尾一个镜头
// 焚天隆一直站在场上（F.y 不离开地面）；窜上去、连打、俯冲都是画面（view.solo），对手的位置只在场内动，联机两边一样
const RS_UP = 14, RS_WHIRL = 23, RS_CAST = 43, RS_TAUT = 52, RS_J2 = 75, RS_LOOSE = 89, RS_OVER = 120, RS_LEAP = 130, RS_GRIP = 256, RS_SWING = 270, RS_SLAM = 325, RS_APEX = 341, RS_PUNCH = 371, RS_LAND = 415, RS_END = 520;
// 连打：[片子第几格碰到, 停几格, 打法, 从哪边打（1 左 -1 右）, 伤害, 轻重, 打完把人打到太阳上哪里（离太阳中心多远）]。越打越密，最后一下双拳
const RC_HIT = [[190, 11, 'cross', 1, 14, 0.5, 78, 92], [213, 10, 'body', 1, 14, 0.55, 34, 150], [234, 12, 'upper', 1, 15, 0.7, 66, 34], [251, 6, 'hammer', 1, 9, 0.5, 14, 170], [265, 5, 'knee', 1, 8, 0.5, 92, 108], [277, 5, 'elbow', 1, 8, 0.55, 128, 80], [288, 4, 'cross', -1, 7, 0.45, 20, 116], [297, 4, 'body', -1, 8, 0.5, -48, 96], [305, 3, 'upper', -1, 7, 0.55, -20, 4], [312, 3, 'hook', 1, 7, 0.5, 58, 62], [319, 2, 'knee', 1, 6, 0.5, 96, 30], [325, 2, 'cross', 1, 6, 0.5, 118, 58], [331, 2, 'body', 1, 5, 0.5, 84, 96], [336, 1, 'hook', 1, 5, 0.5, 116, 70], [341, 1, 'cross', 1, 5, 0.5, 78, 48], [345, 1, 'body', 1, 5, 0.55, 104, 86], [349, 1, 'upper', 1, 5, 0.6, 92, 62], [353, 1, 'cross', 1, 5, 0.6, 122, 66], [357, 1, 'elbow', 1, 5, 0.65, 86, 84], [369, 14, 'double', 1, 32, 1, 96, 96]];
const RC_SND = { cross: 'ult_ha', body: 'ult_hb', upper: 'ult_hc', hammer: 'ult_hd', knee: 'ult_he', elbow: 'ult_hf', hook: 'ult_hg' };   // 每种打法自己的声音
const RC_ACC = { 3: 1, 5: 1, 7: 1, 10: 1, 13: 1, 16: 1, 18: 1 };
const RC_K = []; { let s = 38; for (const h of RC_HIT) { RC_K.push(h[0] - s); s += h[1]; } }   // 每一下是第几帧（扣掉前面停的格数）
const RS_STOP = [[0, 14], [RS_UP, 10], [RS_TAUT, 8], [RS_OVER, 6], ...RC_HIT.map((h, i) => [RC_K[i], h[1]]), [RS_SLAM, 16], [RS_PUNCH, 34]];   // 顿帧：第几帧、停多久
const rsOff = (F, t) => (F.ux - F.uc) * F.uf * (1 - uEase(t / 40));   // 靠墙抓到人时，几步挪回站位
// 片子走到第几格：把顿帧也算进去（顿帧时镜头和火还在慢慢走）
const rsGT = k => RS_STOP.reduce((t, [q, s]) => t + (k > q ? s : 0), k), rsT = k => { let t = rsGT(k); for (const [q, s] of RS_STOP) if (k === q) t += Math.max(0, s - game.hitstop); return t; };
const RS_REST = 330;   // 以前演这么多帧。多出来的帧两个人都不攒气、拳套的时间也不走（04_fighter.js），放完以后谁都不多占便宜
const rsRest5 = F => { for (const q of [F, F.opp]) if (q && q.actName === 'red_ult' && q.state === 'action' && q.ultLock >= 0 && q.actF - q.ultLock > RS_REST) return true; return false; };
ACT.red_ult = {
  dur: 680, ult: true, lastSpawn: RS_END - 14, noGrav: true,
  start(F) { F.inv = Math.max(F.inv, 40); F.ultLock = -1; F.ultMiss = false; F.vx = 0; },
  end(F) { holdRelease(F); if (F.y < GROUND) F.vy = 0; },
  run(F, f) {
    const o = F.opp;
    if (F.ultLock < 0 && F.y < GROUND) F.y = Math.min(GROUND, F.y + 9);   // 刚离地一点点就放奥义：先落回地面
    if (f < 14) ultAim(F);
    if (f === 6) { F.boxT = Math.max(F.boxT, 300); sfx('ting'); }
    if (f === 14) { sfx('dash'); sfx('fire'); }
    if (f >= 14 && f < 34 && F.ultLock < 0 && !F.ultMiss) {
      if (f % 2 === 0) F.addGhost();
      const r = ultRush(F, 'urush', { v: 26, near: 80, x1: 110 }, { src: 'fist', dmg: 30, stunT: 80, hitstop: 6 });
      if (r === 'hit') { F.ultLock = f; ultGrab(F, o, 'jolt'); o.heldRot = F.uor; F.uf = F.face; F.ux = F.x; F.uc = clamp(F.x, 330, W - 330); ultStop(RS_STOP[0][1]); AU.play('ult_rp', { v: 0.95 }); }
      else if (r) ultWhiff(F);
    }
    if (f === 34 && F.ultLock < 0) { ultWhiff(F); F.vx *= 0.3; }
    if (F.ultMiss) { F.vx *= 0.8; ultDrop(F); if (f >= 44) F.endAct(); return; }
    if (F.ultLock < 0) return;
    F.inv = Math.max(F.inv, 2);
    const k = f - F.ultLock, d = F.uf; F.vx = 0; F.vy = 0; F.face = d; F.y = GROUND - ultLift(F.uh, k); if (F.uh > 60 && k === ULT_GRAB.fall) { sfx('land'); dust(F.x, GROUND, 12); }   // 半空抓到的：揪着他一起落地，接着打
    F.x = F.uc + d * (rsOff(F, rsGT(k)));
    if (k < RS_UP) { o.heldPose = k < 6 ? 'jolt' : 'fold'; o.x = F.x + d * lerp(F.uox, 92, uEase(k / ULT_GRAB.fall)); o.y = GROUND - ultLift(F.uoh, k); o.heldRot = ultTurn(F, k); }
    if (k >= RS_UP && k < RS_PUNCH) { const q = uSpan(k, RS_UP, RS_UP + 20); o.x = clamp(F.uc + d * lerp(92, RS_LX, q), ARENA_L, ARENA_R); o.y = GROUND - 300 * uOut(q); o.face = -d; o.heldPose = 'limp'; }
    if (k === RS_UP) { ultHit(F, o, { src: 'fist', dmg: 37, up: 1, vib: [50, 30, 60] }); ultStop(RS_STOP[1][1]); AU.play('ult_s1', { duck: 0.8, solo: 1, cut: 0.22 }); }
    if (k === 1) AU.play('ult_sw', { bed: 1 });   // 火声从抓住一直响到余火熄下去，一条声音，中间每一下都叠在它上面
    if (k === RS_WHIRL) AU.play('ult_sa', { duck: 0.3 });
    if (k === RS_CAST) AU.play('ult_s2', { duck: 0.5 });
    if (k === RS_TAUT) { ultHit(F, o, { src: 'fist', dmg: 12, up: 1, vib: [40, 20, 40] }); ultStop(RS_STOP[2][1]); AU.play('ult_s3', { duck: 0.8, solo: 1, cut: 0.22 }); AU.play('ult_pa', { bed: 1 }); }   // pa：太阳越拽越近，心跳越来越快
    if (k === RS_J2) { AU.play('ult_sb', { duck: 0.8 }); vibrateHit([40, 20, 60]); }   // 拽一下，松了
    if (k === RS_LOOSE) { AU.play('ult_s5', { duck: 1.2, solo: 1, cut: 0.22 }); vibrateHit([60, 30, 120]); }   // 过肩摔，太阳越过头顶压下来
    if (k === RS_OVER) { ultStop(RS_STOP[3][1]); AU.play('ult_so', { duck: 1, solo: 1, cut: 0.03 }); vibrateHit([110, 30, 50]); }
    if (k === RS_LEAP) AU.play('ult_s6', { duck: 0.8, solo: 1, cut: 0.06 });
    const n = RC_K.indexOf(k); if (n >= 0) {   // 连打：每种打法有自己的声音，越打越密、越高、越厚；底下一排鼓点跟着加快
      const h = RC_HIT[n], q = n / (RC_HIT.length - 1), last = n === RC_HIT.length - 1; ultHit(F, o, { src: 'fist', dmg: h[4], up: 1, vib: last ? [60, 30, 160] : Math.round(16 + 34 * h[5]) }); ultStop(h[1]);
      if (!n) AU.play('ult_fd', { bed: 1, v: 0.5 });
      if (last) AU.play('ult_fu', { v: 1.08, duck: 1.2, solo: 1, cut: 0.05 });
      else if (n < 3) AU.play('ult_f' + (n + 1), { v: 0.7 + 0.04 * n, duck: 0.6, solo: 1, cut: 0.02 });
      else { AU.play(RC_SND[h[2]], { v: RC_ACC[n] ? 0.6 + 0.1 * q : 0.56 + 0.14 * q, r: 0.92 + 0.2 * q, duck: 0.3, solo: 1, cut: 0.02 }); if (RC_ACC[n]) AU.play('ult_f8', { v: 0.5 + 0.14 * q, r: 0.96 + 0.1 * q }); }   // 隔几下踩一个重音：全都一样重，听起来就都不重
    }
    if (k === RS_GRIP) AU.play('ult_fg', { duck: 0.8 });   // 抓住链子、抡一整圈
    if (k === RS_SLAM) { ultHit(F, o, { src: 'fist', dmg: 62, up: 1, heavy: true, vib: [120, 40, 200] }); ultStop(16); AU.play('ult_fs', { v: 1, duck: 1.4, solo: 1, cut: 0.05 }); }
    if (k === RS_APEX) { AU.play('ult_fq', { duck: 1, solo: 1, cut: 0.12 }); duHush(0.06, 0.2); }   // 别的声音全抽掉，只剩两下心跳；最后一拳前连心跳也停
    if (k === RS_LAND + 36) duHush(1, 1.8);   // 音乐等爆炸滚远了才回来，不跟它抢
    if (k === RS_PUNCH) {   // 俯冲一拳：最后一下，最重，K.O. 只在这里
      o.y = GROUND - 1; o.heldRot = 0; ultHit(F, o, { src: 'fist', dmg: 93, up: 1.87, keep: 0, type: 'launch', kb: 2, kbY: -1.5, dirX: -d, burn: 1, heavy: true, vib: [60, 60, 120, 80, 280] }); ultStop(34); AU.play('ult_fx', { v: 1.15, duck: 2.4, solo: 1, cut: 0.03 });
      if (o.state === 'held') holdRelease(F);
    }
    if (k === RS_LAND) AU.play('ult_sc', { v: 0.8 });
    if (k > RS_PUNCH && o.state === 'down') o.downT = Math.max(o.downT, RS_END - k - 2);   // 演出收完才爬起来（和以前同一格）
    if (k > RS_REST && F.boxT > 0) F.boxT++;
    if (game.phase === 'ko') game.phaseT = Math.min(game.phaseT, 76);   // 打死以后演出还有三秒：回合的钟等它演完再走，赢的人照样有时间摆姿势
    if (k === RS_PUNCH || k === RS_TAUT || k === RS_SLAM || n >= 0) game.flash = 0;
    if (k >= RS_END) F.endAct();
  },
  pose(F, f) {
    if (f < 14) return P({ lean: -0.1, bob: 6, aF: [0.5, 2.4], aB: [0.6, 2.3], lF: [0.6, -0.8], lB: [-0.5, -0.4] });
    if (F.ultLock < 0 || F.ultMiss) return P({ lean: 0.6, bob: 8, aF: [1.0, 2.0], aB: [0.4, 2.2], lF: [1.0, -1.0], lB: [-0.9, -0.6], hd: 0.2 });
    return P(rsGT(f - F.ultLock) < 40 ? { lean: 0.42, bob: 6, aF: [1.6, 0.02], aB: [0.55, 2.35], lF: [0.85, -0.6], lB: [-0.7, -0.05] } : { lean: 0.03, bob: 1, aF: [0.12, 0.22], aB: [-0.14, 0.24], lF: [0.26, -0.18], lB: [-0.26, -0.08] });   // 画面用的整套动作在 03h_ult_red_act.js；这里只留开头和收尾给平常的画面接手
  },
  view: {
    hudBack: RS_END - 12,
    // 谁不画：1 自己 2 对手 4 场地（都由演出画，看不见的时候才拿掉）
    solo: (k, F) => { const t = rsT(k); return (t < RC_T.back ? 1 : 0) | (t >= 28 && (t < RC_T.hit || GL_FELL[F.opp.state]) ? 2 : 0) | ((t < RC_T.go ? rsA(rsW(t)) : rcA(t)) >= 1 ? 4 : 0); },
    // 轻重：最后一拳 > 砸地 > 太阳压顶 > 双拳 > 上勾 > 连打（一下比一下重一点）
    hits: [[0, 14, 26, 1, -0.2, 0.05], [RS_UP, 10, 44, 0.25, -1, 0.06], [RS_TAUT, 8, 26, 1, -0.5, 0.03], [RS_J2, 0, 26, 1, -0.4, 0.02], [RS_LOOSE + 5, 0, 24, -0.8, 0.6, 0.02], [RS_OVER, 6, 70, 0, 1, 0.05], [RS_LEAP + 1, 0, 24, 0, -1, 0.02],
      ...RC_HIT.map((h, i) => { const u = { upper: [0.2, -1], hammer: [0.3, 1], knee: [0.7, -0.7] }[h[2]] || [1, i % 2 ? 0.3 : -0.25]; return [RC_K[i], h[1], i === 19 ? 80 : i < 3 ? 34 + 5 * i : 15 + 0.7 * i, u[0] * h[3], u[1], i === 19 ? 0.1 : i < 3 ? 0.055 : 0.022]; }),
      [RS_GRIP + 2, 0, 20, -1, 0.2, 0.01], [RS_SLAM, 16, 122, 0.3, 1, 0.06], [RS_SLAM, 16, 44, 0, 1, 0.01, 14], [RS_PUNCH, 34, 60, 0.4, 1, 0.02, 6], [RS_PUNCH, 34, 60, 0.4, 1, 0.04, 14], [RS_PUNCH, 34, 128, 0.3, 1, -0.06, 24], [379, 0, 70, -0.2, 1, -0.02], [RS_LAND, 0, 20, -0.4, 1, 0.01]],
    rumble: k => uKey(rsT(k), [[76, 0], [84, 2], [108, 5], [114, 1], [122, 5], [126, 2], [134, 9], [150, 11], [166, 6], [180, 3], [300, 4], [357, 7], [366, 1], [384, 3], [430, 7], [451, 13], [452, 0], [470, 3], [488, 0], [500, 0], [513, 8], [514, 0], [522, 4], [537, 12], [540, 14], [580, 5], [630, 1], [660, 0]]),
    cam(F, k) { const C = rsCam(F, k); return { sky: 1, cov: 1, x: F.uc + F.uf * C.x, y: C.y, z: C.Z, r: F.uf * C.r }; },
    back(ctx, F, k, U) { (rsT(k) < RC_T.go ? rsBack : rcBack)(ctx, F, k, U, rsCam(F, k)); },
    front(ctx, F, k, U) { (rsT(k) < RC_T.go ? rsFront : rcFront)(ctx, F, k, U, rsCam(F, k)); }
  }
};
