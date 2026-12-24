// ================= 第三个角色戴上口罩后的六招（防+O 双手影抓还在 03l_dark.js） =================
// 和平时那套完全不同：U 瞬影连斩、I 背身斩、O 影牢、防+U 刀浪、防+I 影遁、空中 I 黑月坠
// 变身键在变身期间也有招（k3），冷却各算各的（变身自己的冷却记在 tf）

// ---------- U 瞬影连斩：一刀砍中，人就化成黑影，绕着对手闪五下砍五刀，最后停在他身后，刀口一起裂开 ----------
// 位置都按出手方向算：dx 对手前后多远、h 离地多高、f 朝哪边（1 = 出手的方向）、a 这一刀的角度
const SHUN = { f0: 8, reach: 232, cut: 12, n: 5, first: 4, gap: 3, each: 9, back: 19, free: 21, boom: 28 };   // free：人一回来就能动，刀口到点自己裂开
const SHUN_P = [
  { dx: 172, h: 0, f: -1, a: 0.42, pose: { lean: 0.5, bob: 14, aF: [1.55, 0.02], aB: [-0.8, 0.6], lF: [1.0, -1.0], lB: [-0.8, -0.1] } },
  { dx: -150, h: 176, f: 1, a: 0.86, pose: { lean: 0.5, rot: 0.4, aF: [1.2, 0.02], aB: [-0.9, 0.5], lF: [0.5, -1.6], lB: [-0.4, -1.3] } },
  { dx: 158, h: 186, f: -1, a: -0.8, pose: { lean: 0.5, rot: 0.5, aF: [1.5, 0.02], aB: [-0.9, 0.5], lF: [0.6, -1.6], lB: [-0.4, -1.3] } },
  { dx: -176, h: 0, f: 1, a: -0.3, pose: { lean: 0.66, bob: 26, aF: [1.75, 0], aB: [-1.2, 0.2], lF: [1.35, -1.6], lB: [-1.1, -0.1], hd: -0.4 } },
  { dx: 60, h: 236, f: -1, a: 1.45, pose: { lean: 0.6, rot: 0.9, aF: [1.0, 0], aB: [0.8, 0.1], lF: [0.8, -1.8], lB: [-0.3, -1.5] } }
];
const shunAt = i => SHUN.first + i * SHUN.gap;   // 第 i 刀是砍中后的第几帧
ACT.dark_k1 = {
  dur: 90, pass: true, keepFx: true, hitF: SHUN.f0, cancelF: F => F.hugF >= 0 ? F.hugF + SHUN.free : 99, freeF: F => F.hugF >= 0 ? F.hugF + SHUN.free : 99, threat: { range: SHUN.reach + 60, kind: 'melee' },
  start(F) { F.hugF = -1; F.psB = 0; F.psHit = 0; F.vx = 0; sfx('charge'); dkOpen(F, 'k1o'); }, end(F) { F.hidden = 0; },
  run(F, f) {
    const o = F.opp, A = SHUN;
    if (F.hugF < 0) {
      F.vx = f >= A.f0 - 3 && f <= A.f0 + 3 ? F.face * 13 : F.vx * 0.55; if (f === A.f0 - 2) { sfx('dash'); sfx('swing'); dkSnd(F, 'k1f1', { d: 0.035, y: DT_Y }); }
      if (f >= A.f0 && f <= A.f0 + 4) { const d = F.face, r = F.strike('sh', { x0: -20, x1: A.reach, y0: -200, y1: -40 }, { dmg: A.cut, stun: 40, kb: 0, kbY: -4, fx: 'dark', hitstop: 6, shake: 5, sfx: 'hitM' }); if (r === 'hit' && o.hp > 0) { F.hugF = f; F.psB = d; F.px = F.x; } else if (r) F.vx = -d * 3; }
      if (f >= 29) F.endAct(); return;
    }
    const k = f - F.hugF, d = F.psB, on = dkHeld(o); F.vx = 0; if (k <= A.back + 3) F.inv = Math.max(F.inv, 3);
    if (on && k <= A.back) { o.vx = 0; if (o.state === 'launched') { o.vy = 0; o.y += (GROUND - 40 - o.y) * 0.2; } else o.hitstun = Math.max(o.hitstun, 6); }
    if (k >= 1 && k < A.back) F.hidden = 2;   // 人不见了，只看得到黑影
    if (k === 2) F.x = clamp(o.x + d * 150, ARENA_L, ARENA_R);
    for (let i = 0; i < A.n; i++) if (k === shunAt(i)) { sfx(i % 2 ? 'swing' : 'dash'); if (i % 2 === 0 && i < 6) dkSnd(F, 'k1f' + (i / 2 + 2), { d: 0.035, y: DT_Y }); if (on) { F.psHit = i + 1; applyHit(F, o, { src: 'shun', nm: i % 2, dmg: A.each, stun: 24, kb: 0, kbY: -3, unblock: true, fx: 'dark', hitstop: 2, shake: 4, sfx: 'hitM', dirX: SHUN_P[i].f * d, hy: o.y - 122 }); } }
    if (k === A.back) { F.hidden = 0; F.x = clamp(o.x + d * 176, ARENA_L, ARENA_R); F.face = d; if (Math.abs(F.x - o.x) < 120) o.x = F.x - d * 120; dust(F.x, GROUND, 6, d); if (on) game.ents.push(new DkFuse(F, 'shun', A.boom - A.back, 1)); }
    if (k === A.boom + 5) F.face = sgn(o.x - F.x) || d;
    if (k >= A.boom + 12) F.endAct();
  },
  pose(F, f) {
    if (F.hugF < 0) return f < SHUN.f0 - 2 ? P({ lean: 0.5, bob: 28, hd: -0.3, aF: [-0.8, 0.4], aB: [1.0, 1.2], lF: [1.15, -1.75], lB: [-0.7, -1.0], kn: -2.4 }) : f < SHUN.f0 + 14 ? P({ lean: 0.72, bob: 20, hd: -0.35, aF: [1.5, 0], aB: [-1.1, 0.3], lF: [1.2, -1.1], lB: [-1.05, 0] }) : P({ bob: 8 });
    const k = f - F.hugF; return k < SHUN.boom ? P({ lean: 0.42, bob: 26, hd: -0.2, aF: [-0.9, 0.2], aB: [0.9, 1.3], lF: [1.1, -1.5], lB: [-0.9, -0.4], kn: -2.6 }) : P({ lean: 0.02, bob: 6, hd: 0.08, aF: [0.45, 1.1], aB: [-0.2, 0.5], lF: [0.5, -0.4], lB: [-0.45, -0.1], kn: -2.8 });   // 半蹲着背对他收刀
  }
};

// ---------- I 背身斩：转过身不看他，小刀往后一刺，巨刀从影子里冲出来 ----------
const BEI = { hit: 17, reach: 452, dmg: 98, turn: 4, end: 38, back: 28 };
ACT.dark_k2 = {
  dur: BEI.end, hitF: BEI.hit, cancelF: BEI.hit + 4, freeF: F => F.hitSer === F.actSerial ? BEI.hit + 8 : BEI.back, threat: { range: BEI.reach, kind: 'melee' },
  start(F) { F.vx = 0; F.psB = F.face; F.psHit = 0; sfx('charge'); dkOpen(F, 'k2o'); },
  run(F, f) {
    const d = F.psB; F.vx *= 0.5; if (f === BEI.turn) F.face = -d; if (f === BEI.hit - 3) { sfx('swing'); sfx('dash'); }
    if (f >= BEI.hit && f <= BEI.hit + 5) { const r = F.strike('bei', { x0: -BEI.reach, x1: -20, y0: -270, y1: 0 }, { dmg: BEI.dmg, type: 'launch', kb: 6, kbY: -16, fx: 'dark', heavy: true, hitstop: 15, shake: 17, sfx: 'heavy', dt: 'k2t', dirX: d, late: 2 }); if (r === 'hit') F.psHit = 1; }
    if (f === BEI.hit) { sfx('crack'); game.shake = Math.max(game.shake, 12); }
    if (f === BEI.back) F.face = Math.abs(F.opp.x - F.x) > 20 ? sgn(F.opp.x - F.x) : d;
  },
  pose(F, f) {
    if (f < BEI.turn) return P({ lean: 0.1, bob: 8, aF: [0.5, 1.2], aB: [0.6, 1.2], lF: [0.5, -0.6], lB: [-0.4, -0.4], kn: -1.4 });
    if (f < BEI.hit - 4) return P({ lean: 0.03, bob: 1, hd: 0.14, aF: [0.9, 1.5], aB: [0.12, 0.35], lF: [0.26, -0.1], lB: [-0.28, -0.03], kn: -1.6 });   // 背对着站直，刀在身前掉个头
    if (f < BEI.back) return P({ lean: 0.08, bob: 3, hd: 0.18, aF: [-0.95, 0.06], aB: [0.3, 0.5], lF: [0.42, -0.25], lB: [-0.5, -0.04], kn: 2.3 });   // 看都不看，往后一刺
    return P({ lean: 0.2, bob: 10, aF: [0.45, 1.1], aB: [0.9, 1.3], lF: [0.7, -0.8], lB: [-0.6, -0.25], kn: -2.6 });
  }
};

// ---------- O 影牢：对手脚下先出现一圈影子（看得见，走开就躲掉），一圈影刀长出来把他关住，手一握，全部合拢 ----------
const LAO = { cast: 10, rise: 17, hold: 21, r: 96, far: 560, dmg: 74 };
class ShadeCage extends Ent {
  constructor(F) { super(F); this.x = clamp(F.x + F.face * clamp((F.opp.x - F.x) * F.face, 120, LAO.far), ARENA_L + 40, ARENA_R - 40); this.ser = F.actSerial; this.x0 = F.x; this.dir = F.face; this.got = false; this.cl = -1; this.under = true; this.threat = { range: 0, kind: 'trap' }; }
  update() {
    const F = this.owner, o = F.opp; if (this.cl < 0 || this.t < this.cl) { if (!dkOk(F) && this.t < LAO.rise + LAO.hold - 2 && this.cl < 0) { this.cl = this.t + 1; this.cut = true; } }   // 放招的人自己挨打了：笼子散掉。他去接别的招不要紧，笼子照样合拢
    this.t++; const T = LAO.rise;
    if (this.t === T && !this.cut) { const x = this.x; fxq(() => dkCageUp(x)); sfx('swing'); sfx('crack'); game.shake = Math.max(game.shake, 8); }
    if (this.t >= T && this.t <= T + 4 && !this.got && !this.cut && Math.abs(o.x - this.x) < LAO.r && o.y > GROUND - 190) {
      if (applyHit(F, o, { src: 'cage', dmg: 16, type: 'stun', stunT: LAO.hold + 16, kb: 0, fx: 'dark', late: 2, hitstop: 6, shake: 5, sfx: 'hitM', dt: 'k3n', dirX: this.dir, hy: GROUND - 90, loose: dkLoose(F, this.ser) }) === 'hit') { this.got = true; if (!dkLoose(F, this.ser)) F.hugF = F.actF; }
    }
    if (this.got && this.cl < 0 && o.state === 'stun') { o.x += clamp(this.x - o.x, -6, 6); o.vx = 0; }
    if (this.cl < 0 && this.t === T + (this.got ? LAO.hold : 12)) {   // 合拢
      this.cl = this.t; if (this.got && Math.abs(o.x - this.x) < LAO.r + 20 && (o.state === 'stun' || o.state === 'hit' || o.state === 'launched')) { this.boom = true; const x = this.x; fxq(() => dkCageShut(x)); const fr = dkLoose(F, this.ser); applyHit(F, o, { src: 'cage', dmg: LAO.dmg, type: 'launch', kb: fr ? 0.6 : 1.5, kbY: fr ? -9 : -16, unblock: true, fx: 'dark', late: 2, heavy: !fr, hitstop: fr ? 6 : 13, shake: fr ? 10 : 17, sfx: 'heavy', dt: 'k3t', dirX: this.dir, hy: GROUND - 120, loose: fr }); sfx('crack'); }
    }
    if (this.cl >= 0 && this.t > this.cl + 14) this.dead = true;
  }
  draw(ctx) { dkCage(ctx, this, 0); }
}
ACT.dark_k3 = {
  dur: 82, hitF: LAO.cast + LAO.rise, cancelF: F => F.hugF >= 0 ? F.hugF + 3 : 99, freeF: F => F.hugF >= 0 ? F.hugF + 5 : LAO.cast + 10, threat: { range: 0, kind: 'trap' },
  start(F) { F.hugF = -1; F.vx = 0; sfx('charge'); dkOpen(F, 'k3o'); },
  run(F, f) { F.vx *= 0.5; if (f === LAO.cast) { sfx('qnset'); dkSnd(F, 'k3m'); game.ents.push(new ShadeCage(F)); } if (F.hugF < 0 && f >= LAO.cast + LAO.rise + 6) F.endAct(); else if (F.hugF >= 0 && f >= F.hugF + LAO.hold + 12) F.endAct(); },
  pose(F, f) {
    const c = F.hugF >= 0 ? f - F.hugF - LAO.hold + 3 : f - LAO.cast - LAO.rise - 9;
    if (f < LAO.cast) return P({ lean: 0.26, bob: 18, hd: -0.05, aF: [-0.5, 0.3], aB: [0.7, 1.5], lF: [0.9, -1.1], lB: [-0.6, -0.6], kn: -2.4 });
    if (c < 0) return P({ lean: -0.04, bob: 6, hd: -0.06, aF: [-0.7, 0.3], aB: [1.9, 0.02], lF: [0.6, -0.6], lB: [-0.6, -0.1], kn: -2.4 });   // 手往前张开，往上抬
    return P({ lean: 0.2, bob: 12, hd: 0.02, aF: [-0.8, 0.3], aB: [1.5, 0.75], lF: [0.75, -0.8], lB: [-0.7, -0.15], kn: -2.4 });   // 一握
  }
};

// ---------- 防+U 刀浪：小刀往地上一划，一排影刀贴着地冲过去，一把比一把高 ----------
const LANG = { cast: 11, v: 27, life: 24, x0: 92, dmg: 62 };
const langH = t => 84 + 176 * Math.pow(clamp(t / LANG.life, 0, 1), 1.15);   // 浪走到第 t 帧时多高
class ShadeWave extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x0 = F.x + F.face * LANG.x0; this.x = this.x0; this.vx = F.face * LANG.v; this.stop = -1; this.ser = F.actSerial; this.threat = { range: 640, kind: 'proj' }; }
  update() {
    this.t++; if (this.stop >= 0) { this.vx = 0; if (this.t > this.stop + 24) this.dead = true; return; }
    this.x += this.vx; const o = this.owner.opp, h = langH(this.t); if (this.t % 7 === 1) sfx('dash');
    if (overlap({ x: this.x - 46, y: GROUND - h * 0.9, w: 92, h: h * 0.9 }, o.hurt()) && applyHit(this.owner, o, { src: 'wave', dmg: LANG.dmg, type: 'launch', kb: 6, kbY: -13, fx: 'dark', late: 2, heavy: true, hitstop: 12, shake: 13, sfx: 'heavy', dt: 'kd1t', dirX: this.dir, hy: GROUND - Math.min(150, h * 0.7), loose: dkLoose(this.owner, this.ser) })) this.stop = this.t;
    else if (this.t >= LANG.life || this.x < ARENA_L - 40 || this.x > ARENA_R + 40) this.stop = this.t;
  }
  draw(ctx) { dkWave(ctx, this); }
}
ACT.dark_kd1 = {
  dur: 32, hitF: LANG.cast + 6, cancelF: LANG.cast + 4, freeF: LANG.cast + 9,
  run(F, f) { F.vx *= 0.6; if (f === 3) { sfx('charge'); dkOpen(F, 'kd1o'); } if (f === LANG.cast - 1) sfx('swing'); if (f === LANG.cast) { sfx('crack'); dkSnd(F, 'kd1m'); game.shake = Math.max(game.shake, 7); game.ents.push(new ShadeWave(F)); } },
  pose(F, f) { return f < LANG.cast - 3 ? P({ lean: 0.1, bob: 16, hd: -0.05, aF: [-1.5, 0.3], aB: [1.1, 0.9], lF: [0.8, -1.0], lB: [-0.6, -0.6] }) : f < 26 ? P({ lean: 0.74, bob: 34, hd: -0.45, aF: [1.05, 0], aB: [-1.3, 0.3], lF: [1.3, -1.75], lB: [-1.0, -0.4] }) : P({ bob: 12, lean: 0.2, kn: -2 }); }
};

// ---------- 防+I 影遁：站着不挡，快被打中的那一下化成影子散开（前后都行），再从他背后砍回来 ----------
const DUN = { parry: 21, dur: 31, out: 7, hit: 11, dmg: 88 };
ACT.dark_kd2 = {
  dur: DUN.dur, parry: DUN.parry, cancelF: 99,
  start(F) { F.vx = 0; sfx('charge'); dkOpen(F, 'kd2o'); },
  onParry(F, att) {
    game.hitstop = Math.max(game.hitstop, 9); F.inv = Math.max(F.inv, 26); F.en = Math.min(100, F.en + 8);
    popText(F.x, F.y - 290, '影遁!', '#d9c8ff', 34, 48); sfx('poof'); dkSnd(F, 'kd2m', { d: 0.03 }); const S = dkSnap(F), d = F.face; fxq(() => ikScatter(S, d)); F.beginAct('dark_kd2c');
  },
  run(F) { F.vx *= 0.6; },
  pose(F, f) { return f < DUN.parry + 3 ? P({ lean: -0.1, bob: 4, hd: 0.06, aF: [0.1, 0.25], aB: [-0.1, 0.3], lF: [0.3, -0.15], lB: [-0.3, -0.05], kn: 1.2 }) : P({ lean: 0.1, bob: 8, kn: -1 }); }
};
ACT.dark_kd2c = {
  dur: 34, keepFx: true, hitF: DUN.hit, cancelF: DUN.hit + 4, freeF: DUN.hit + 10, threat: { range: 260, kind: 'melee' },
  start(F) { F.vx = 0; F.vy = 0; F.hidden = 2; }, end(F) { F.hidden = 0; },
  run(F, f) {
    const o = F.opp; F.vx = 0; if (f < DUN.out) { F.hidden = 2; F.inv = Math.max(F.inv, 4); }
    if (f === DUN.out) { let x = o.x - o.face * 156; if (x < ARENA_L + 10 || x > ARENA_R - 10) x = o.x + o.face * 156; F.x = clamp(x, ARENA_L, ARENA_R); F.y = GROUND; F.hidden = 0; F.face = sgn(o.x - F.x) || F.face; sfx('dash'); sfx('swing'); }   // 从他背后出来；背后是墙就从前面出来
    if (f >= DUN.hit && f <= DUN.hit + 4) F.strike('dun', { x0: -20, x1: 300, y0: -230, y1: -10 }, { dmg: DUN.dmg, kb: 9, kbY: -10, type: 'knock', unblock: true, fx: 'dark', late: 2, heavy: true, hitstop: 14, shake: 15, sfx: 'heavy', dt: 'kd2t' });
  },
  pose(F, f) { return f < DUN.hit - 1 ? P({ lean: 0.4, bob: 24, hd: -0.2, aF: [-1.0, 0.3], aB: [1.0, 1.0], lF: [1.0, -1.4], lB: [-0.7, -0.7] }) : f < 26 ? P({ lean: 0.46, bob: 16, hd: -0.12, aF: [1.7, 0.02], aB: [-1.0, 0.4], lF: [1.1, -1.1], lB: [-0.9, -0.1] }) : P({ bob: 10, lean: 0.2, kn: -2 }); }
};

// ---------- 空中 I 黑月坠：停在空中，背后升起一轮黑月；连月亮一起劈开，斜着砸到地下 ----------
const YUE = { hang: 13, vy: 30, vx: 10, dmg: 44, boom: 62 };
ACT.dark_ka2 = {
  dur: 96, air: true, noGrav: true, hitF: YUE.hang + 1, freeF: F => F.landF >= 0 ? F.landF + 9 : 999, threat: { range: 280, kind: 'melee' },
  start(F) { F.vx *= 0.2; F.vy = -4; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('charge'); dkOpen(F, 'ka2o'); },
  run(F, f) {
    if (f < YUE.hang) { F.vy = f < 6 ? -4.5 : -0.4; F.vx *= 0.8; }
    if (f === YUE.hang) { F.vy = YUE.vy; F.vx = F.face * YUE.vx; sfx('swing'); sfx('dash'); }
    if (f >= YUE.hang && F.landF < 0) F.strike('yv', { x0: -10, x1: 170, y0: -170, y1: 110 }, { dmg: YUE.dmg, stun: 26, kb: 2, kbY: 9, fx: 'dark', late: 3, hitstop: 8, sfx: 'hitM', dt: 'ka2m' });
    if (f > YUE.hang && F.grounded && F.landF < 0) {
      F.landF = f; F.vx = 0; sfx('throw'); sfx('crack'); game.shake = Math.max(game.shake, 18);
      F.strike('yg', { x0: -150, x1: 270, y0: -150, y1: 10 }, { dmg: YUE.boom, kb: 4, kbY: -14, type: 'launch', fx: 'dark', late: 2, heavy: true, hitstop: 14, shake: 16, sfx: 'heavy', dt: 'ka2t', hy: GROUND - 70 });
    }
    if (F.landF >= 0 && f >= F.landF + 16) F.endAct();
  },
  pose(F, f) {
    if (f < YUE.hang) return P({ lean: -0.16, hd: -0.1, lF: [1.25, -2.0], lB: [0.1, -1.7], aF: [3.0, 0.15], aB: [2.85, 0.25] });
    if (F.landF < 0) return P({ lean: 0.5, rot: 0.24, hd: -0.05, lF: [0.4, -1.8], lB: [-0.8, -1.5], aF: [0.95, 0], aB: [0.8, 0.1] });
    return P({ bob: 30, lean: 0.6, hd: -0.1, lF: [1.25, -1.7], lB: [-0.75, -0.9], aF: [0.62, 0], aB: [0.5, 0.1] });
  }
};
Object.assign(ELEM_SFX, {
  dark_k1: { charge: 'ds', swing: 'dh', dash: 'dj', crack: 'dv' }, dark_k2: { charge: 'ds', swing: 'db', crack: 'dg' }, dark_k3: { charge: 'ds', qnset: 'dw' }, dark_kd1: { charge: 'ds', swing: 'dh', crack: 'dg' }, dark_kd2: { charge: 'ds' }, dark_kd2c: { swing: 'db' }, dark_ka2: { charge: 'ds', swing: 'db', crack: 'dg' }
});
Object.assign(DK_ANG, { dark_k1: -0.4, dark_k2: -0.6, dark_k3: -1.4, dark_kd1: -0.9, dark_kd2c: -0.15 });

// ================= 画法 =================
const dkFollow = (F, ser, q, dt, over = 10) => { if (F.actSerial === ser && F.state === 'action') { q.p = Math.max(q.p, F.actF - 1); return true; } q.off = (q.off || 0) + dt; q.p += dt; if (q.off > over) q.dead = true; return false; };
// ---- 瞬影连斩 ----
function dkShunFx(F) {
  const ser = F.actSerial, o = F.opp, d = F.psB, h0 = F.hugF, C = { x: o.x, y: o.y - 122 }, S = SHUN_P.map(p => { const s = dkSnap(F); s.pose = clonePose(P(p.pose)); s.face = p.f * d; s.maskT = 1; computeSkel(s); return s; });
  const at = i => i < 0 ? [F.px, GROUND] : [C.x + SHUN_P[i].dx * d, GROUND - SHUN_P[i].h];
  dkPool(() => [C.x], 210, SHUN.boom + 6, { grow: 8 }); fxShade(o.x, GROUND - 170, 620, 0.62, SHUN.boom + 10);
  for (const z of [0, 1]) fxAdd({ z, life: 200, p: 0, step(q, dt) { const e = dkFuseOf(F, ser), on = dkFollow(F, ser, q, dt, 99); if (on) q.n = Math.min(5, F.psHit); if (e) q.p = Math.max(q.p, h0 + SHUN.back + e.t - 1); if ((on || e) && dkHeld(o) && q.p - h0 < SHUN.boom) { C.x = o.x; C.y = o.y - 122; } if (q.p - h0 > SHUN.boom + 2 || (!on && !e)) q.dead = true; }, draw(c, t, q) {
    const k = q.p - h0;
    for (let i = 0; i < SHUN.n; i++) {
      const u = k - shunAt(i) + 3, back = i === 1 || i === 2; if (u < 0 || u > 14 || (z === 0) !== back && u > 3) continue; const a = at(i - 1), b = at(i), p = SHUN_P[i];
      if (u < 7 && z === 0) {   // 一条墨从上一个位置甩到这一个
        const n = 12, g = uOut(u / 2.4), e = uIn(clamp((u - 1.5) / 5.5, 0, 1)), Q = [], mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 110 - 40 * (i % 2) - 90; for (let j = 0; j <= n; j++) { const v = lerp(e, g, j / n), w = 1 - v; Q.push([w * w * a[0] + 2 * w * v * mx + v * v * b[0], w * w * (a[1] - 110) + 2 * w * v * my + v * v * (b[1] - 110), 15 * Math.sin(Math.PI * j / n) * (1 - 0.6 * e)]); } dkBand(c, Q, 1 - e * 0.8);
      }
      if ((z === 0) !== back) continue;
      const al = Math.min(1, u / 1.5) * clamp((13 - u) / 7, 0, 1), X = b[0] - p.dx * d * 0.05 * Math.min(u, 6) / 6; dkShadow(c, S[i], X, b[1], 1.04, al, 1);
      const s = S[i], hx = X + s.sk.hdF[0] * s.face, hy = b[1] - s.sk.hipH + s.pose.bob + s.sk.hdF[1], dir = Math.atan2(C.y - hy, C.x - hx), g = uOut(u / 2.5), L = Math.min(168, Math.hypot(C.x - hx, C.y - hy) + 24); c.globalAlpha = 1; dkFine(c, hx, hy, dir, L * g, { hot: 1, a: al, th: 1.25, flip: Math.cos(dir) < 0 });
    }
    // 砍过的刀口一条一条留在他身上，很细，等最后一起裂开
    if (z === 1 && k < SHUN.boom) for (let i = 0; i < (q.n || 0); i++) { const v = k - shunAt(i); if (v < 0) continue; const f = clamp(1 - v / 7, 0, 1), p = SHUN_P[i], pul = 0.5 + 0.2 * Math.sin(k * 0.8 + i * 2); dkSlit(c, C.x + (uHash(i + 2) - 0.5) * 26, C.y + (uHash(i + 6) - 0.5) * 60, p.a, (96 + 130 * f) * (0.4 + 0.6 * uOut(v / 2)), 1.5 + 6 * f * f, Math.max(f, pul)); }
  } });
}
function dkShunCut(o, i, d) {   // 每一刀：一弯月牙从他身上刮过去，碎片往刀走的方向飞
  const p = SHUN_P[i], x = o.x, y = o.y - 122, a = p.a, dir = i % 2 ? -1 : 1;
  fxAdd({ z: 1, life: 13, draw(c, t) { const g = dkEase(t / 5), w = clamp((t - 4) / 9, 0, 1); c.translate(x, y); c.scale(d, 1); c.rotate(a * 0.8); c.scale(1, 0.46); dkMoon(c, 0, 196, lerp(-2.7, 0.7, g), lerp(-2.7, 0.7, g * 0.95 * w), dir, 1 - w * w); } });
  fxGlowPop(x, y, 130, RGB.dark, 0.7, 9, 0); dkShards(x, y, 7, a + (dir * d > 0 ? 0 : Math.PI), 0.7, 0.8); dsChips(x, y, 6, a + (dir * d > 0 ? 0 : Math.PI), 0.6, 0.9); dsHair(x, y, d > 0 ? a * 0.8 : Math.PI - a * 0.8, 225, { delay: 3, life: 46 }); if (i % 2) dsGrit(x, 120, 8, 0.6);
}
FXM.dark_k1 = { cues: [[1, F => { dkPool(() => [F.x], 100, SHUN.f0 + 8, { grow: 5 }); fxGather(() => fxPt(F, 'neck'), 130, 18, SHUN.f0 - 1, DKL); }], [SHUN.f0 - 2, F => { dkGhost(F, 3); dkStab(F, { f0: SHUN.f0, cx: 30, cy: -126, r: 205 }); }]],
  run(F, M) {
    if (F.hugF < 0) return; const k = F.actF - 1 - F.hugF, d = F.psB, o = F.opp;
    if (!M.m.a) { M.m.a = 1; dkShunFx(F); const S = dkSnap(F); S.x = F.px; dkScatter(S, d, 0.7); }
    if (F.psHit > (M.m.h | 0)) { dkShunCut(o, F.psHit - 1, d); M.m.h = F.psHit; }
    if (k >= SHUN.back && !M.m.b) { M.m.b = 1; const x = F.x; dkPool(x, 104, 26, { grow: 3 }); dkShards(x, GROUND - 110, 14, -Math.PI / 2, 2.6, 0.9); fxGroundRing(x, 170, 12, '170,122,255', 0.7); for (const s of [0, Math.PI]) fxPuff(x, GROUND - 4, 4, { dir: s, spread: 0.3, sp: 2, rgb: '40,22,66', a: 0.5 }); dkSheath(F); }
  } };
function dkRingBurst(x, y) { fxRingPop(x, y, 0, 40, 250, 16, DKL, 7, 0, 1); fxRingPop(x, y, 0, 20, 160, 12, '252,248,255', 4, 0, 1); }

// ---- 背身斩：画法在 03q_dark_skills.js ----

// ---- 影牢 ----
const dkCageOf = F => { for (const e of game.ents) if (e instanceof ShadeCage && e.owner === F) return e; return null; };
FXM.dark_k3 = { cues: [[1, F => { fxAdd({ z: -1, life: 44, draw(c, t) { ikPool(c, F.x, 112 * uOut(t / 9), 87, t, clamp((44 - t) / 14, 0, 1), { lit: 0.35 }); } }); fxGather(() => fxPt(F, 'hdB'), 120, 16, LAO.cast, DKL); }]],
  run(F, M) {
    const e = dkCageOf(F); if (!e) return;
    if (!M.m.e) { M.m.e = 1; const x0 = F.x + F.face * 20, x1 = e.x; fxAdd({ z: -1, life: 34, draw(c, t) { const g = uOut(t / 7), e2 = uIn(clamp((t - 9) / 22, 0, 1)); ikStroke(c, ikLine(v => { const u = lerp(e2, g, v); return [lerp(x0, x1, u), GROUND + 7 + 4 * Math.sin(u * 13 - t * 0.4), 10 * Math.sin(Math.PI * (0.06 + v * 0.86))]; }, 14), 890, { n: 9, tw: 1, t, flat: 1 }); } });   // 影子贴着地游过去
      fxAdd({ z: 1, life: 120, draw(c, t, q) { const e = dkCageOf(F); if (!e) { q.dead = true; return; } dkCage(c, e, 1); } }); }
    if (e.boom && !M.m.b) { M.m.b = 1; const p = fxPt(F, 'hdB'); fxGlowPop(p[0], p[1], 70, '206,176,255', 0.9, 10); fxRingPop(p[0], p[1], 0, 6, 54, 10, DKL, 3, 1, 1); }   // 手一握的那一下亮光（他还在摆这一招时才有）
  } };

// ---- 刀浪、影遁、黑月坠：画法在 03s_dark_ink2.js ----
// ---- 身影散开（瞬影连斩用） ----
// 原来站的地方剩一个影子，被打穿，一条一条往后飘散（剪影只画一次，之后剪成条贴出来）
function dkScatter(S, d, s = 1) {
  const cv = document.createElement('canvas'), Z = 1.25; cv.width = 300 * Z; cv.height = 330 * Z; const g = cv.getContext('2d'); g.setTransform(Z, 0, 0, Z, (150 - S.x) * Z, (310 - S.y) * Z); for (const [dx, dy] of [[-2, -1.4], [2, -1.2]]) uRimAt(g, S, '#8a5cff', dx, dy); uRimAt(g, S, '#c4a4ff', S.face > 0 ? 1.4 : -1.4, -1.4); drawFighter(g, S, '#08040f');
  const N = lite() ? 14 : 24, H = 320 / N, sd = Math.random() * 90, x = S.x, y = S.y - 310, lf = 26;
  fxAdd({ z: 1, life: lf, draw(c, t) { for (let i = 0; i < N; i++) { const h = j => uHash(sd + i * 3.7 + j), st = 1 + 5 * h(1) * s, v = Math.max(0, t - st), k = 1 - clamp(v / (lf - 8), 0, 1); if (k <= 0) continue; const X = x - 150 - d * (v * (3 + 11 * h(2)) + v * v * 0.12) * s, Y = y + i * H - v * (0.4 + 2.2 * h(3)), sq = 1 - 0.75 * (1 - k); c.globalAlpha = k; c.drawImage(cv, 0, i * H * Z, 300 * Z, (H + 0.6) * Z, X - d * v * 2, Y + H * (1 - sq) / 2, 300 + v * 4, (H + 0.6) * sq); } } });
  dkShards(x, S.y - 120, Math.round(20 * s), d > 0 ? Math.PI + 0.3 : -0.3, 0.9, 1); fxPuff(x, S.y - 110, Math.round(9 * s), { rgb: '26,12,48', dir: d > 0 ? Math.PI : 0, spread: 0.8, sp: 2.2, sz: 1.4, a: 0.6, life: 34, up: 0.4 });
  dkPool(x, 128, 34, { grow: 3 }); if (s > 0.8) { dsEmbers(x, S.y - 110, 24, 130, { delay: 4 }); dsSlivers(x, S.y - 130, d > 0 ? -1 : 1); }
}
