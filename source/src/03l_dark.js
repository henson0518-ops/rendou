// ================= 第三个角色（暗属性，短刀 + 影子巨刀）：招式 + 画法 =================
// 手里一直是那把小刀，砍人的是它的影子：一把比人还长的黑刀，刃口一线紫白光。黑火（FX_RAMP.dark）和影子都用现成的流体贴图换材质，不另外加图。
// 判定跟着看得见的刀走：dkCut 里刀尖到哪，ACT 里的 x1 就写到哪，两边要一起改。
const MASK_DUR = 900, MASK_SPD = 1.08, MASK_DMG = 1.06, MASK_LEN = 1.16, MASK_NLEN = 1.08;   // 变身（戴口罩）：持续帧数、走速、技能的刀长倍率、平A 的刀长倍率（用户 12-24「平a距离比较长」：平A 1.16 → 1.08）
const MASK_CHG = 78;    // 变身语音 voiceDarkBox.mp3 最后一个重音在约 1.3 秒，那一帧口罩戴上
const MASK_SKILL = { s1: 'k1', s2: 'k2', s3: 'k3', d1: 'kd1', d2: 'kd2', d3: 'kd3', a2: 'ka2' };   // 变身后技能键换成的招式（写在 03n_dark_mask.js，kd3 在这个文件）
const DK_POP = 5, DK_LOOP = 13;   // 第六下打中后第几帧弹起 / 接第一下（同 RED_POP / RED_LOOP）
const dkL = F => F.maskT > 0 ? MASK_LEN : 1, dnL = F => F.maskT > 0 ? MASK_NLEN : 1;
// 平A 每一刀的判定盒（朝右，变身后往前的距离乘 MASK_NLEN）。12-24 六下都缩短一成多；看得见的刀在 03o_dark_basic.js 的 DN_ARC，两边一起改
const DK_BOX = {
  n1: { x0: 0, x1: 200, y0: -190, y1: -50 }, n2: { x0: -90, x1: 191, y0: -225, y1: -40 }, n3: { x0: 10, x1: 209, y0: -130, y1: 0 },
  n4: { x0: -80, x1: 196, y0: -290, y1: -10 }, n5: { x0: 0, x1: 216, y0: -240, y1: -20 }, n6: { x0: 0, x1: 223, y0: -260, y1: 0 }
};
const dkBox = (F, k) => { const b = DK_BOX[k], m = dnL(F); return m === 1 ? b : { x0: b.x0, x1: b.x1 * m, y0: b.y0, y1: b.y1 }; };
const dkStrike = (F, k, p) => { const r = F.strike(k, dkBox(F, k), Object.assign({ fx: 'dark' }, p)); return r; };
// 变身后，影子会照着你刚才那一刀再补一刀（晚 ECHO_T 帧）
const ECHO_T = 7;
class ShadeEcho extends Ent {
  constructor(F, k) { super(F); this.k = k; this.dir = F.face; this.x = F.x; this.y = F.y; this.b = dkBox(F, k); }
  update() {
    if (++this.t < ECHO_T) return; this.dead = true; const o = this.owner.opp, b = this.b, x0 = this.dir > 0 ? this.x + b.x0 : this.x - b.x1;
    if (o.state === 'down' || o.state === 'getup' || !overlap({ x: x0, y: this.y + b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 }, o.hurt())) return;
    applyHit(this.owner, o, { src: 'echo', late: 2, dmg: 9, stun: 17, kb: 1.4, kbY: -5, fx: 'dark', hitstop: 4, shake: 4, dirX: this.dir, hy: this.y - 150 });
  }
  draw() { }   // 画法在 FXM.dark_n*（dkGhost）
}
const dkEcho = (F, k) => { if (F.maskT > 0) game.ents.push(new ShadeEcho(F, k)); };

// ---------- 平A「拔刀斩」：六下六个样子，刀到就爆；第六下背对着收刀，静半拍，留下的伤口一起炸 ----------
// 命中的画面（伤口、碎片）各画各的，不用普通命中那一套（late: 2），画法在 03o_dark_basic.js，身体怎么动在 02c_motion.js
ACT.dark_n1 = {   // 压低拔刀：手按在腰上，一下拔出来，平平一刀
  dur: 18, chain: 9, next: 'dark_n2', normal: true, hitF: 5, threat: { range: 208, kind: 'melee' },
  run(F, f) { if (f === 3) sfx('el_dl'); if (f >= 5 && f <= 7) dkStrike(F, 'n1', { dmg: 17, stun: 20, kb: 2, hitstop: 7, shake: 2, late: 2 }); if (f === 5) dkEcho(F, 'n1'); },
  pose(F, f) { return f < 4 ? P({ lean: 0.4, bob: 10, aF: [0.2, 1.7], aB: [0.5, 1.2], lF: [1.1, -1.4], lB: [-0.7, -0.6] }) : f < 11 ? P({ lean: 0.62, bob: 6, aF: [1.62, 0], aB: [-0.35, 1.9], lF: [1.3, -1.45], lB: [-1.1, -0.15], hd: -0.3 }) : P({}); }
};
ACT.dark_n2 = {   // 仰身反手：从低处往上挑，人往后仰
  dur: 19, chain: 9, next: 'dark_n3', normal: true, hitF: 6, threat: { range: 203, kind: 'melee' },
  run(F, f) { if (f === 4) sfx('el_dl'); if (f >= 6 && f <= 8) dkStrike(F, 'n2', { dmg: 17, stun: 20, kb: 1.6, hitstop: 7, shake: 2, late: 2 }); if (f === 6) dkEcho(F, 'n2'); },
  pose(F, f) { return f < 4 ? P({ lean: 0.5, bob: 14, aF: [-0.2, 0.4], aB: [0.7, 1.3], lF: [1.0, -1.3], lB: [-0.55, -0.6] }) : f < 13 ? P({ lean: -0.28, bob: 2, aF: [2.5, 0], aB: [-0.8, 0.6], lF: [0.8, -0.15], lB: [-0.55, -0.7], hd: 0.02 }) : P({}); }
};
ACT.dark_n3 = {   // 贴地一刀：整个人压到地上（只是身体探出去，不自己往前冲，移动还是听玩家的）
  dur: 22, chain: 11, next: 'dark_n4', normal: true, hitF: 6, threat: { range: 242, kind: 'melee' },
  run(F, f) { if (f === 4) sfx('el_dl'); if (f >= 6 && f <= 8) dkStrike(F, 'n3', { dmg: 20, stun: 23, kb: 2, hitstop: 8, shake: 3, late: 2 }); if (f === 6) dkEcho(F, 'n3'); },
  pose(F, f) { return f < 4 ? P({ lean: 0.4, bob: 20, aF: [-1.0, 0.4], aB: [1.1, 0.9], lF: [1.0, -1.6], lB: [-0.4, -1.2] }) : f < 14 ? P({ lean: 0.95, bob: 14, aF: [1.42, 0], aB: [-1.4, 0.1], lF: [1.45, -1.75], lB: [-1.3, -0.02], hd: -0.6 }) : P({ bob: 8 }); }
};
ACT.dark_n4 = {   // 跳起竖切：人拔起来，从头顶一刀划到底
  dur: 24, chain: 13, next: 'dark_n5', normal: true, hitF: 7, threat: { range: 208, kind: 'melee' },
  run(F, f) { F.pose.rot = 0.2 * Math.sin(Math.PI * clamp((f - 2) / 10, 0, 1)); if (f === 5) sfx('el_dl'); if (f >= 7 && f <= 9) dkStrike(F, 'n4', { dmg: 21, stun: 25, kb: 1.4, hitstop: 8, shake: 3, late: 2 }); if (f === 7) dkEcho(F, 'n4'); },
  pose(F, f) { if (f < 10) return P({ rot: 0.2 * Math.sin(Math.PI * clamp((f - 2) / 10, 0, 1)), lean: f < 6 ? 0 : 0.35, bob: -112, aF: f < 6 ? [2.9, 0.2] : [1.05, 0], aB: [-1.0, 0.2], lF: [0.9, -1.9], lB: [-0.7, -1.2] }); return f < 17 ? P({ lean: 0.5, bob: 14, aF: [0.7, 0], aB: [-0.8, 0.4], lF: [1.1, -1.6], lB: [-0.6, -0.9], hd: 0.1 }) : P({ bob: 6 }); }
};
ACT.dark_n5 = {   // 转身背着砍：背对着他，刀从身后甩过去
  dur: 23, chain: 13, next: 'dark_n6', normal: true, hitF: 7, threat: { range: 226, kind: 'melee' },
  run(F, f) { if (f === 5) sfx('el_dl'); if (f >= 7 && f <= 9) dkStrike(F, 'n5', { dmg: 22, stun: 26, kb: 1.8, hitstop: 9, shake: 3, late: 2 }); if (f === 7) dkEcho(F, 'n5'); },
  pose(F, f) { return f < 15 ? P({ lean: 0.06, bob: 8, aF: [1.25, 0], aB: [-0.5, 0.9], lF: [0.8, -0.8], lB: [-0.8, -0.2] }) : P({}); }
};
ACT.dark_n6 = {   // 收刀：背对着他慢慢把刀推回去，「咔」一声，身后几道伤口一起炸开，撕出一小道虚空
  dur: 42, chain: 24, normal: true, n6: true, hitF: 12, threat: { range: 390, kind: 'melee' },
  cancelF: F => !F.hitIds.has('n6') && n6ProjAlive(F) ? 999 : 16,
  start(F) { F.n6Again = false; },
  run(F, f, inp) {
    if (f === 3) { sfx('el_db'); sfx('swing'); }   // 转身横扫
    if (f === 4) sfx('el_dk');   // 刀推进去，最后那声「咔」正好落在第 12 帧
    if (f >= 6 && !F.n6Again && !F.qSk && inp && inp.take('atk')) F.n6Again = true;   // 再按平A = 要接着连
    if (F.n6Again && F.hitIds.has('n6') && !F.qSk) {
      if (f === F.hitAt + DK_POP) n6PopOpp(F, F.x + F.face * 96);
      if (f === F.hitAt + DK_LOOP && F.opp.state === 'hit' && F.opp.n6Pop) { n6Loop(F, 'dark_n1'); return; }
    }
    if (f >= 12 && f <= 15) dkStrike(F, 'n6', { dmg: 48, kb: 8, kbY: -8, type: 'knock', heavy: true, hitstop: 12, shake: 14, sfx: 'heavy', late: 2 });
    if (f === 15 && !F.hitIds.has('n6')) { game.ents.push(new N6Shade(F)); sfx('el_dg'); }   // 没打到人：巨刀沉进影子里，贴着地往前割
  },
  pose(F, f) {
    if (f < 25) return P({ lean: 0.12, bob: 4, aF: [0.42, 1.2], aB: [0.5, 1.5], lF: [0.5, -0.35], lB: [-0.4, -0.05], hd: 0.2 });
    return P({ lean: 0.1, bob: 6, aF: [-0.35, 0.9], aB: [0.2, 0.9], lF: [0.5, -0.5], lB: [-0.4, -0.15], hd: 0.1 });
  }
};
// 影刀钻进地里往前割：地上一道黑影，露出一截刀尖。最远 445，和另外两个人的第六下一样
class N6Shade extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.m = F.maskT > 0; this.x = F.x + F.face * 177; this.y = GROUND; this.x0 = this.x; this.vx = F.face * 17; this.life = 12; this.threat = { range: 300, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx; const o = this.owner.opp;
    if (overlap({ x: this.x - 34, y: this.y - 118, w: 68, h: 118 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'n6far', dmg: 32, kb: 6, kbY: -8, type: 'knock', fx: 'dark', heavy: true, sfx: 'heavy', hitstop: 10, shake: 10, dirX: this.dir, hy: this.y - 70 });
      if (r) { this.dead = true; return; }
    }
    if (this.t >= this.life || this.x < -60 || this.x > W + 60) { this.dead = true; const { x, dir } = this; fxq(() => { fxPuff(x, GROUND - 4, 4, { rgb: '26,12,48', dir: dir > 0 ? 0 : Math.PI, spread: 0.5, a: 0.5 }); dkShards(x, GROUND - 20, 6, dir > 0 ? -0.6 : Math.PI + 0.6, 0.5, 0.7); }); }
  }
  draw(ctx) { dkFin(ctx, this); }
}
// ---------- 变身：影子从脚下缠上来，缠到脸上变成口罩 ----------
ACT.dark_s3 = {
  dur: MASK_CHG + 18, hitF: MASK_CHG, freeF: MASK_CHG + 8,
  start(F) { F.inv = Math.max(F.inv, MASK_CHG + 6); F.vx = 0; sfx('charge'); AU.voice('darkBox'); },   // 蓄力全程无敌，不会被打断
  run(F, f) {
    F.vx *= 0.6;
    if (f === MASK_CHG) {
      F.maskT = MASK_DUR; game.shake = Math.max(game.shake, 12); game.flash = Math.max(game.flash, 0.12); sfx('heavy'); sfx('ting');
      popText(F.x, F.y - 300, F.ch.skills.s3.name + '!!', '#c9a8ff', 36, 60);
      F.strike('burst', { x0: -120, x1: 140, y0: -230, y1: 0 }, { dmg: 25, kb: 9, kbY: -7, type: 'knock', fx: 'dark', hitstop: 6, dirX: sgn(F.opp.x - F.x) || F.face });   // 影子炸开，把贴身的人震开
    }
  },
  pose(F, f) {
    if (f < MASK_CHG - 26) return P({ lean: 0.16 + Math.sin(f * 0.5) * 0.02, bob: 8, hd: 0.3, aF: [0.3, 0.3], aB: [-0.1, 0.3], lF: [0.36, -0.3], lB: [-0.34, -0.2] });   // 低着头，刀垂着
    if (f < MASK_CHG) return P({ lean: 0.1, bob: 6, hd: 0.24, aF: [1.7, 1.5], aB: [2.0, 1.3], lF: [0.42, -0.4], lB: [-0.4, -0.2] });   // 手抬到脸前
    return f < MASK_CHG + 18 ? P({ lean: -0.06, bob: 2, hd: -0.12, aF: [0.95, -0.1], aB: [-0.7, -0.1], lF: [0.5, -0.3], lB: [-0.45, -0.1] }) : P({});   // 手往两边一甩
  }
};


// ---------- 被动「影痕」：技能砍中叠一道，叠满三道，对手自己的影子站起来砍他一刀 ----------
const MARK_KEEP = 420, MARK_CD = 360, MARK_DMG = 24;   // 影痕留多久、砍完多久才能再叠、那一刀多痛（用户 12-23「机制可以削弱一点」：32 → 24，奥义不动）
// 平A 不叠（用户 12-24「平A不叠影痕」）：六下、第六下贴地飞出去的那道、空中平A、口罩影子补的那一刀都算平A，戴不戴口罩一样
const dkSkillHit = (att, p) => !(p.src === 'n6far' || p.src === 'echo' || p.src === 'mark' || ULT_SRC[p.src] || !p.src && att.act && att.act.normal);   // 这一下算不算技能
const dkShun = (att, p) => p.src === 'shun' || !p.src && att.actName === 'dark_k1';   // 瞬影连斩：一招就叠满三道，不再加伤害
function addMark(att, def, p) {
  if (p.nm || !dkSkillHit(att, p) || def.markCd > 0) return;
  def.mark++; def.markT = MARK_KEEP; if (def.mark < 3) return;
  def.mark = 0; def.markCd = MARK_CD; game.ents.push(new OwnShade(att, def)); popText(def.x, def.y - 300, '影痕满!', '#c9a8ff', 26, 44);
}
const OWN_T = 26;   // 影子从站起来到砍下去几帧：看得见，来得及防
class OwnShade extends Ent {
  constructor(att, def) { super(att); this.x = def.x; this.dir = -def.face; this.under = true; this.vf = null; }
  update() {
    const o = this.owner.opp; if (++this.t <= OWN_T) { this.x += (o.x - this.x) * 0.3; }
    if (this.t === 4) sfx('charge'); if (this.t === OWN_T - 3) sfx('swing');
    if (this.t === OWN_T && o.y > GROUND - 260 && o.state !== 'down' && o.state !== 'getup') { const x = o.x, y = Math.min(o.y, GROUND), d = this.dir; if (applyHit(this.owner, o, { src: 'mark', late: 2, dmg: MARK_DMG, stun: 22, kb: 2, kbY: -7, fx: 'dark', hitstop: 9, shake: 9, sfx: 'hitM', dirX: this.dir, hy: o.y - 130, loose: true }) === 'hit') fxq(() => { fxAdd({ z: 1, life: 10, draw(c, t) { dnNoHead(c); dkSlit(c, x, y - 96, d > 0 ? 2.45 : 0.7, 110, 3.4 * (1 - t / 10), 1 - t / 10); } }); dkShards(x, y - 110, 6, -Math.PI / 2, 1.6, 0.8, 0); fxSparks(x, y - 110, 6, -Math.PI / 2, 1.4, { blue: true, sp: 0.8, life: 14, z: 0 }); }); }
    if (this.t > OWN_T + 14) this.dead = true;
  }
  draw(ctx) { dkOwn(ctx, this); }
}

// ---------- 十三招“自己的声音”（dt_*）：o 起手，m / n 中间，t 打中以后。主声音照旧，这些只在空隙里 ----------
// 在 tick 里按固定的帧放，和别的音效一样走 AU.play（联机回滚按名字对账，不会放两遍）；只有声音，不碰任何状态
const DT_Y = [0.05, 0.04], DT_T = [0.06, 0.05];   // 打中那一下细节让到没有多久、多久回来（秒）
const dkSnd = (F, k, v) => AU.play('dt_' + k, Object.assign({ o: F.side }, v));
const dkOpen = (F, k, v) => dkSnd(F, k, Object.assign({ c: 1 }, v));   // 起手：上一招还没响完的先收掉
const DT_D = { d3m: 0.06, a2m: 0.05, k3n: 0.07, ka2m: 0.05, kd3m: 0.05 };   // 抓住 / 砍中以后晚几秒接上；打中以后的都是 0.065
// 打中了（applyHit 里叫）：p.dt 写着接哪一段。把人打死、或者他已经接了别的招：不接，别盖住后面的
function dkHitSnd(F, o, p) {
  if (o.hp <= 0) AU.play('dt_cut', { o: F.side });   // K.O. 前面要干净
  else if (p.dt && !(p.loose && F.state === 'action')) dkSnd(F, p.dt, { d: DT_D[p.dt] || 0.065, y: DT_D[p.dt] ? DT_Y : DT_T }); else AU.play('dt_hold');
}

// ---------- 平时的六个技能（戴口罩后换的招在 03n_dark_mask.js） ----------
// ---- 延迟爆开的那一下（千刃、瞬影连斩）：砍中时交给它，到点自己炸。他可以马上去做别的，爆开照样发生 ----
// 他还在摆那一招的架子（attached）：重的一下，把人炸飞；他已经接了别的招：轻的一下，不把人推走，接得下去
// 只存数字和字，联机回滚存得下来；画面用 dkFuseOf 找它（回滚后是另一个副本，不能把它记在画面里）
class DkFuse extends Ent {
  constructor(F, kind, T, hold) { super(F); this.ser = F.actSerial; this.kind = kind; this.T = T; this.hold = hold; this.c = F.opp.combo; this.d = F.face; this.wait = 0; this.gone = false; this.done = false; }
  get attached() { const F = this.owner; return F.state === 'action' && F.actSerial === this.ser; }
  update() {
    const F = this.owner, o = F.opp, k = this.t++; if (this.done) { if (k > this.T + 5) this.dead = true; return; }
    if (o.combo !== this.c) this.hold = 0;   // 已经被别的招打到：不再把人定住，让那一招带着走
    if (o.hp <= 0 || !(COMBO_ST.has(o.state) || o.state === 'held' || o.state === 'down')) this.gone = true;   // 用替身术逃掉了：刀射空
    if (o.state === 'held' && ++this.wait < 45) { this.T++; return; }   // 正被影子的手抓着：等摔完再爆
    if (this.hold && !this.gone && k < this.T) { o.vx = 0; if (this.hold === 2) { o.vy = 0; o.y += (GROUND - QN_Y - o.y) * 0.2; } else if (o.state === 'launched') o.vy = Math.min(o.vy, 0.6); }
    if (this.kind === 'qian' && k === this.T - QIAN.s.fly) sfx('qnsnap');
    if (k < this.T) return; this.done = true; if (this.gone || o.state === 'held') return;
    const big = this.attached, B = FUSE[this.kind], dx = this.kind === 'shun' ? -this.d : this.d, x = o.x, y = Math.min(o.y, GROUND), kind = this.kind;
    const r = big ? applyHit(F, o, Object.assign({ type: 'knock', unblock: true, fx: 'dark', heavy: true, sfx: 'heavy', dirX: dx }, B)) : applyHit(F, o, { src: B.src, dmg: B.dmg, stun: 26, kb: 1, kbY: -7, unblock: true, fx: 'dark', hitstop: 4, shake: 8, sfx: 'hitM', dirX: dx, loose: true, otg: true });
    if (r === 'hit') { sfx('crack'); fxq(() => dkFuseFx(kind, x, y, dx, big)); }
  }
  draw() { /* 画面在各招自己的特效里 */ }
}
const FUSE = { qian: { src: 'qian', dt: 's2t', dmg: 58, kb: 7, kbY: -11, hitstop: 12, shake: 16 }, shun: { src: 'shun', dt: 'k1t', dmg: 50, kb: 10, kbY: -10, hitstop: 12, shake: 16 } };
const dkFuseOf = (F, ser) => { for (const e of game.ents) if (e instanceof DkFuse && e.owner === F && e.ser === ser) return e; return null; };
const dkLoose = (F, ser) => !(F.state === 'action' && F.actSerial === ser);   // 影子还在打，他已经在做别的了：这一下不算进他现在这一招的“打中”
const dkOk = F => F.state === 'action' || F.state === 'ultwait' || F.state === 'air' || NEUTRAL.has(F.state);   // 他自己没有挨打

// 隔空斩：站在原地对着空气划一刀，对手身边先裂开一小道虚空，慢半拍，影子巨刀才从里面冲出来。全场都打得到。裂口会跟着对手走，巨刀出来前 lock 帧才停住（口子一下子撑大，一声响），走开躲不掉；看准时机跳、防御、完美防御、冲上去打断他都行
// 对手正在挨打（平A接出来、抢招、完美防御之后）：裂口跟着他，巨刀马上出来，一定接得上。打空了多站一小会儿
// 打中以后再按一次 U（gkT 还没走完）：从裂口走出来，站到对手面前接平A；不按就留在远处
const GEKO = { open: 8, wait: 24, lock: 8, run: 18, quick: 9, off: 112, reach: 230, dmg: 56, free: 5, end: 26, win: 70, out: 5, near: 104, dur: 17, miss: 12 };   // open 第几帧裂开；wait / quick 隔几帧巨刀出来（quick：对手正在挨打）；lock 刀出来前几帧裂口停住；run 裂口一帧最多跟多远；off 裂口离对手多远；reach 刀从裂口伸出多长；out 第几帧走出来
const dkHeld = o => o.hp > 0 && (o.state === 'hit' || o.state === 'launched');   // 还在挨打、没用替身术跑掉
const gkSpot = (F, o) => { const d = sgn(o.x - F.x) || F.face; return o.x - d * Math.min(GEKO.off, Math.max(40, Math.abs(o.x - F.x) * 0.55)); };   // 裂口永远开在两个人中间：不会出界，也不会把对手往自己这边打
ACT.dark_s1 = {
  dur: 90, hitF: GEKO.open + GEKO.wait, miss: GEKO.miss, cancelF: F => F.gkH >= 0 ? F.gkH + GEKO.free : 99, freeF: F => F.gkH >= 0 ? F.gkH + GEKO.free : 99, threat: { range: 1300, kind: 'melee', far: true },
  start(F) { F.gkS = -1; F.gkH = -1; F.gkQ = 0; F.gkT = 0; F.gkX = F.x; F.gkD = F.face; F.vx = 0; sfx('charge'); dkOpen(F, 's1o'); },
  run(F, f, inp) {
    const o = F.opp; F.vx *= 0.6;
    if (inp && !inp.down && f > 3 && inp.take('s1')) F.gkQ = 1;   // 早按也算
    if (f === GEKO.open - 2) sfx('swing');
    if (f === GEKO.open) { F.gkD = sgn(o.x - F.x) || F.face; F.gkX = gkSpot(F, o); F.gkS = f + (COMBO_ST.has(o.state) || F.link ? GEKO.quick : GEKO.wait); F.gkF = F.gkS - f === GEKO.quick ? 1 : 0; sfx('el_dr'); dkSnd(F, 's1m', { d: 0.03 }); }   // gkF：对手正在挨打，裂口一直跟到刀出来
    if (F.gkS < 0) return;
    if (F.gkF && f < F.gkS) F.gkX = gkSpot(F, o);
    else if (f <= F.gkS - GEKO.lock) { F.gkD = sgn(o.x - F.x) || F.face; F.gkX += clamp(gkSpot(F, o) - F.gkX, -GEKO.run, GEKO.run); if (f === F.gkS - GEKO.lock) sfx('el_dk'); }
    if (f === F.gkS - 2) sfx('dash');
    if (f >= F.gkS && f < F.gkS + 3 && !F.hitIds.has('gk')) {
      const d = F.gkD, x0 = F.gkX - d * 14, x1 = F.gkX + d * GEKO.reach, up = F.gkF ? 300 : 130;   // 平时刀是横着出来的一条，跳起来能躲；接连招时高低都打得到
      if (overlap({ x: Math.min(x0, x1), y: GROUND - up, w: Math.abs(x1 - x0), h: F.gkF ? up : 96 }, o.hurt())) {
        F.hitIds.add('gk'); const r = applyHit(F, o, { dmg: GEKO.dmg, type: 'knock', stun: 26, kb: 6, kbY: -14, heavy: true, fx: 'dark', hitstop: 10, shake: 13, sfx: 'heavy', dt: 's1t', dirX: d });
        if (r && r !== 'parry') F.hitConfirm = true; if (r === 'hit') { F.gkH = f; F.gkT = GEKO.win; sfx('crack'); }
      }
    }
    if (F.gkQ && F.gkH >= 0 && f >= F.gkH + GEKO.free && gkCan(F)) { F.gkQ = 0; F.beginAct('dark_s1w'); return; }
    if (f >= F.gkS + (F.gkH >= 0 ? GEKO.end : 8)) F.endAct();
  },
  pose(F, f) {
    if (f < GEKO.open - 2) return P({ lean: 0.1, bob: 16, aF: [-0.5, 1.5], aB: [0.7, 1.6], lF: [0.8, -1.2], lB: [-0.6, -0.6], hd: -0.1 });
    return P({ lean: 0.42, bob: 8, aF: [f < GEKO.open + 4 ? 1.95 : 1.68, 0], aB: [-0.5, 1.4], lF: [1.05, -1.1], lB: [-0.95, -0.12], hd: -0.18 });
  }
};
// 走出裂口：在自己这边化成影子踏进去，从对手面前的裂口出来
const gkCan = F => F.gkT > 0 && F.maskT <= 0 && COMBO_ST.has(F.opp.state) && F.opp.hp > 0;
ACT.dark_s1w = {
  dur: GEKO.dur, keepFx: true, hitF: 0, freeF: GEKO.out + 3, cancelF: 99,
  start(F) { F.gkT = 0; F.vx = 0; F.gkX = F.x; F.inv = Math.max(F.inv, GEKO.out + 2); F.hidden = GEKO.out; sfx('teleport'); },
  run(F, f) {
    const o = F.opp; F.vx = 0;
    if (f === GEKO.out) { const d = sgn(o.x - F.x) || F.face; F.x = clamp(o.x - d * GEKO.near, ARENA_L, ARENA_R); if (Math.abs(o.x - F.x) < 80) o.x = F.x + d * 80; F.y = GROUND; F.face = d; F.hidden = 0; if (COMBO_ST.has(o.state)) { o.vx *= 0.15; if (o.state === 'launched') o.vy = Math.min(o.vy, -6.5); } sfx('swing'); }   // 对手还在半空：轻轻托一下，第一下平A接得上
  },
  pose(F, f) { return f < GEKO.out + 4 ? P({ lean: 0.6, bob: 14, aF: [1.5, 0.1], aB: [-0.8, 1.1], lF: [1.25, -1.4], lB: [-1.0, -0.2], hd: -0.25 }) : P({ lean: 0.24, bob: 8, aF: [0.9, 1.0], aB: [-0.2, 0.9], lF: [0.6, -0.7], lB: [-0.5, -0.3] }); }
};
// 千刃：一刀把人挑离地，他退开、背过身去；影刀一把一把在对手四周定住，指着他不动。要等他打响指，才全部一起射进去。
// 他退开以后（free 帧）就能动：不等响指直接接别的招也行，影刀到点自己射。对手来得及用替身术逃；逃掉了，刀就射空
const QIAN = { s: { f0: 8, reach: 190, cut: 16, n: 14, snap: 25, fly: 5, free: 9 } };
const QN_Y = 62, QN_D = 230;   // 对手浮多高、他退到多远
const qnEnd = A => A.snap + A.fly;   // 最后一下是砍中后的第几帧
const dkQian = A => ({
  dur: 100, pass: true, hitF: A.f0, cancelF: F => F.hugF >= 0 ? F.hugF + A.free : 99, freeF: F => F.hugF >= 0 ? F.hugF + A.free : 99, threat: { range: A.reach + 20, kind: 'melee' },
  start(F) { F.hugF = -1; F.vx = 0; sfx('charge'); dkOpen(F, 's2o'); },
  run(F, f) {
    const o = F.opp;
    if (F.hugF < 0) {
      F.vx = f >= A.f0 - 3 && f <= A.f0 + 2 ? F.face * 10 : F.vx * 0.6; if (f === A.f0 - 2) sfx('swing');
      if (f >= A.f0 && f <= A.f0 + 3) { const d = F.face, r = F.strike('qn', { x0: 0, x1: A.reach, y0: -200, y1: -40 }, { dmg: A.cut, type: 'launch', kb: 0, kbY: -8, fx: 'dark', hitstop: 6, shake: 5, sfx: 'hitM' }); if (r === 'hit' && o.hp > 0) { F.hugF = f; F.psB = d; F.px = F.x; F.hx = clamp(o.x - d * QN_D, ARENA_L, ARENA_R); game.ents.push(new DkFuse(F, 'qian', qnEnd(A), 2)); } else if (r) F.vx = -d * 3; }
      if (f >= 28) F.endAct(); return;
    }
    const k = f - F.hugF; F.vx = 0; if (k <= 10) { F.x = lerp(F.px, F.hx, 1 - Math.pow(1 - k / 10, 3)); F.inv = Math.max(F.inv, 2); } if (k === 7) F.face = -F.psB;
    if (k === 4) { sfx('qnset'); dkSnd(F, 's2m', { d: 0.01 }); } if (k >= qnEnd(A) + 10) F.endAct();
  },
  pose(F, f) {
    if (F.hugF < 0) return f < A.f0 - 2 ? P({ lean: 0.34, bob: 20, aF: [0.0, 0.4], aB: [0.8, 1.2], lF: [0.9, -1.2], lB: [-0.5, -0.8] }) : f < 22 ? P({ lean: 0.12, bob: 4, aF: [2.3, 0.05], aB: [-0.6, 0.9], lF: [0.8, -0.5], lB: [-0.7, 0] }) : P({});
    const k = f - F.hugF; if (k < 3) return P({ lean: 0.05, bob: 0, aF: [2.5, 0.05], aB: [-0.6, 0.8], lF: [0.7, -0.4], lB: [-0.6, 0] });
    if (k < 10) return P({ lean: k < 7 ? -0.3 : 0.2, bob: 14, aF: [0.5, 0.5], aB: [0.2, 0.7], lF: [0.8, -1.0], lB: [-0.4, -0.9] });
    if (k < A.snap - 9) return P({ lean: 0.03, bob: 0, aF: [0.12, 0.2], aB: [-0.12, 0.3], lF: [0.2, -0.05], lB: [-0.24, -0.02], hd: 0.12 });   // 背对着站直
    if (k < A.snap) return P({ lean: -0.02, bob: 0, aF: [1.5, 0.95], aB: [-0.14, 0.32], lF: [0.2, -0.05], lB: [-0.24, -0.02], hd: 0.06 });   // 手抬起来
    return k < qnEnd(A) + 12 ? P({ lean: -0.04, bob: 1, aF: [1.72, 0.5], aB: [-0.16, 0.32], lF: [0.22, -0.06], lB: [-0.26, -0.02], hd: 0 }) : P({});
  }
});
ACT.dark_s2 = dkQian(QIAN.s);
const qnBare = F => (F.actName === 'dark_s2' || F.actName === 'dark_k2') && F.hugF >= 0 && F.actF - F.hugF > 5 && F.actF - F.hugF < 40;   // 小刀化成了一圈影刀：手里空着，好打响指
// 地刺：插刀那一帧记下对手在哪（最远 SP_FAR），脚下先出现影子，过 SP_T 帧才刺出来，看见了走开就躲得掉
const SP_FAR = 520, SP_T = 17;
class ShadeSpike extends Ent {
  constructor(F, x, delay, k) { super(F); this.x = clamp(x, ARENA_L + 10, ARENA_R - 10); this.x0 = F.x + F.face * 52; this.dir = F.face; this.t = -delay; this.k = k; this.ser = F.actSerial; this.under = true; this.threat = { range: 0, kind: 'trap' }; }
  update() {
    this.t++; const o = this.owner.opp; if (this.t === SP_T) { sfx('swing'); game.shake = Math.max(game.shake, 6); }
    if (this.t >= SP_T && this.t <= SP_T + 5 && !this.done && overlap({ x: this.x - 60 * this.k, y: GROUND - 205 * this.k, w: 120 * this.k, h: 205 * this.k }, o.hurt())) {
      this.done = true; applyHit(this.owner, o, { src: 'spike', dt: 'd1t', dmg: this.k < 1 ? 30 : 58, kb: 2, kbY: this.k < 1 ? -11 : -16, type: 'launch', fx: 'dark', late: 2, heavy: this.k >= 1, hitstop: this.k < 1 ? 6 : 10, sfx: 'hitM', dirX: this.dir, hy: GROUND - 90, loose: dkLoose(this.owner, this.ser) });
    }
    if (this.t > SP_T + 24) this.dead = true;
  }
  draw(ctx) { dkSpikes(ctx, this); }
}
ACT.dark_d1 = {
  dur: 34, hitF: 10 + SP_T, freeF: 20,   // 刀插下去就能动，影刀自己刺出来
  run(F, f) {
    if (f === 4) { sfx('charge'); dkOpen(F, 'd1o'); } if (f !== 10) return; sfx('crack'); dkSnd(F, 'd1m'); const o = F.opp, d = clamp((o.x - F.x) * F.face, 90, SP_FAR);
    game.ents.push(new ShadeSpike(F, F.x + F.face * d, 0, 1));
  },
  pose(F, f) { return f < 8 ? P({ lean: -0.1, bob: 4, aF: [2.6, 0.5], aB: [2.3, 0.6], lF: [0.6, -0.6], lB: [-0.5, -0.3] }) : f < 30 ? P({ lean: 0.62, bob: 30, aF: [0.42, 0.02], aB: [-0.6, 0.6], lF: [1.1, -1.65], lB: [-0.5, -1.05], hd: -0.3 }) : P({ bob: 6 }); }
};
// 挡反：只挡正面。挡到就砍回去；没挡到，刀往前倒下去（慢，打得到就算）
ACT.dark_d2 = {
  dur: 38, parry: 24, front: true, cancelF: 30, freeF: F => F.hitSer === F.actSerial ? 35 : 99,
  start(F) { F.vx = 0; sfx('heavy'); dkOpen(F, 'd2o', { d: 0.07, y: DT_Y }); },
  onParry(F, att) {
    game.hitstop = Math.max(game.hitstop, 14); game.flash = Math.max(game.flash, 0.14); F.inv = Math.max(F.inv, 22); F.en = Math.min(100, F.en + 8);
    popText(F.x, F.y - 290, '挡住!', '#d9c8ff', 34, 48); sfx('parry'); dkSnd(F, 'd2m', { d: 0.05, y: DT_Y }); const x = F.x + F.face * 96, y = F.y - 140, d = F.face; fxq(() => dkClash(x, y, d)); F.beginAct('dark_d2c');
  },
  run(F, f) {
    F.vx *= 0.6; if (f === 24) sfx('swing');
    if (f >= 27 && f <= 30) F.strike('fall', { x0: 40, x1: 290, y0: -120, y1: 0 }, { dmg: 34, stun: 24, kb: 4, fx: 'dark', late: 3, hitstop: 7, sfx: 'hitM' });
    if (f === 28) { sfx('crack'); game.shake = Math.max(game.shake, 7); }
  },
  pose(F, f) { return f < 23 ? P({ lean: -0.02, bob: 12, aF: [1.25, 0.8], aB: [1.35, 0.6], lF: [0.62, -0.8], lB: [-0.62, -0.35] }) : f < 34 ? P({ lean: 0.4, bob: 10, aF: [1.3, 0.1], aB: [1.2, 0.2], lF: [0.85, -0.7], lB: [-0.7, -0.05] }) : P({}); }
};
ACT.dark_d2c = {
  dur: 28, hitF: 5, cancelF: 9, freeF: 17,
  start(F) { if (Math.abs(F.opp.x - F.x) > 4) F.face = sgn(F.opp.x - F.x); },
  run(F, f) { if (f === 2) sfx('swing'); if (f >= 5 && f <= 9) F.strike('ctr', { x0: 0, x1: 300, y0: -230, y1: -20 }, { dmg: 72, kb: 9, kbY: -8, type: 'knock', unblock: true, fx: 'dark', late: 2, heavy: true, hitstop: 12, sfx: 'heavy', dt: 'd2t' }); },
  pose(F, f) { return f < 4 ? P({ lean: 0.2, bob: 12, aF: [-0.4, 0.6], aB: [1.2, 1.1], lF: [0.7, -0.8], lB: [-0.6, -0.4] }) : f < 20 ? P({ lean: 0.1, bob: 2, aF: [2.3, 0.05], aB: [-0.6, 0.8], lF: [0.7, -0.4], lB: [-0.6, 0] }) : P({}); }
};
// 影抓：手从他脚下的影子里长出来，贴着地伸过去攥住人（跳得高就抓不到），拖到面前往地上一摔
// 克制（用户 12-24「影抓要可以克制」）：平时单独出手先蓄 HAND_SLOW 帧，影子先往前爬，看得见；对手跳起来能躲，看准时机按防御（完美防御）能弹开，一直按着防御照样被抓。
// 对手正在挨打（连段里接的）不蓄，还是接得上。F.hw：这一次多蓄了几帧
const HAND = { s: { f0: 12, v: 52, far: 400, dmg: 26, end: 38 }, b: { f0: 9, v: 66, far: 500, dmg: 38, end: 35 } }, HAND_PULL = 12, HAND_SLOW = 6;
const dkHandX = (H, f) => 70 + Math.max(0, f - H.f0 + 1) * H.v;   // 手伸到多远（离他）
const dkGrab = (H, S) => ({
  dur: H.end + 20 + HAND_SLOW, hitF: H.f0 + 3, eta: (F, d) => H.f0 + F.hw + Math.ceil(Math.max(0, d - 100) / H.v), cancelF: F => F.hugF >= 0 ? F.hugF + HAND_PULL + 2 : 99, freeF: F => F.hugF >= 0 ? F.hugF + HAND_PULL + 2 : 99, threat: { range: H.far, kind: 'grab', unblock: true },
  start(F) { F.hugF = -1; F.vx = 0; F.hw = COMBO_ST.has(F.opp.state) || F.opp.state === 'down' ? 0 : HAND_SLOW; sfx('charge'); dkOpen(F, S + 'o'); }, end(F) { holdRelease(F); },
  run(F, f) {
    const o = F.opp, h = f - F.hw; F.vx = 0; if (h === H.f0) sfx('dash');
    if (F.hugF < 0) {
      if (h >= H.f0 && dkHandX(H, h) <= H.far + H.v) { const x = Math.min(H.far, dkHandX(H, h)), r = F.strike('hand', { x0: 40, x1: x, y0: -120, y1: 0 }, { dmg: 14, type: 'stun', stunT: 60, unblock: true, grab: 1, kb: 0, fx: 'dark', late: 2, hitstop: 9, sfx: 'hitM', dt: S + 'm' }); if (r === 'hit' && o.hp > 0) { F.hugF = f; F.hx = (o.x - F.x) * F.face; o.setState('held'); o.heldRot = 0; o.heldPose = 'jolt'; o.vx = o.vy = 0; } }
      if (F.hugF < 0 && F.state === 'action' && h >= H.end) F.endAct(); return;
    }
    const k = f - F.hugF; if (k >= HAND_PULL + 14) { F.endAct(); return; } if (o.state !== 'held') return;
    if (k < HAND_PULL) { const u = k / HAND_PULL, e = u * u * (3 - 2 * u); o.x = clamp(F.x + F.face * lerp(F.hx, 108, e), ARENA_L, ARENA_R); o.y = GROUND - 62 * Math.sin(Math.PI * Math.min(1, u * 0.62)); o.heldRot = F.face * 0.18 * e; }
    else { o.heldRot = 0; o.y = GROUND - 1; o.setState('hit'); applyHit(F, o, { dmg: H.dmg, type: 'launch', kb: 1.2, kbY: H === HAND.b ? -13 : -11, unblock: true, fx: 'dark', late: 2, heavy: true, hitstop: 9, shake: 11, sfx: 'heavy', dt: S + 't', hy: GROUND - 60 }); sfx('crack'); const x = o.x, two = H === HAND.b; fxq(() => dkDrop(x, two)); }
  },
  pose(F, f) { const k = F.hugF < 0 ? -1 : f - F.hugF; return k < 0 ? (f < H.f0 + F.hw ? P({ lean: 0.24, bob: 16, aF: [0.5, 1.8], aB: [0.6, 0.6], lF: [0.8, -1.0], lB: [-0.6, -0.5] }) : P({ lean: 0.3, bob: 10, aF: [0.4, 1.8], aB: [1.62, 0], lF: [0.8, -0.7], lB: [-0.7, -0.1] })) : k < HAND_PULL ? P({ lean: -0.26, bob: 10, aF: [0.4, 1.8], aB: [1.5, 0.9], lF: [0.6, -0.7], lB: [-0.7, -0.2], hd: -0.06 }) : P({ lean: 0.42, bob: 18, aF: [0.3, 1.6], aB: [0.7, 0.1], lF: [0.9, -1.0], lB: [-0.6, -0.4], hd: 0.12 }); }
});
ACT.dark_d3 = dkGrab(HAND.s, 'd3'); ACT.dark_kd3 = dkGrab(HAND.b, 'kd3');
// 空中坠斩：空中停一下，刀尖朝下，连人带刀劈到地上
ACT.dark_a2 = {
  dur: 90, air: true, noGrav: true, hitF: 9, freeF: F => F.landF >= 0 ? F.landF + 8 : 999, threat: { range: 240, kind: 'melee' },
  start(F) { F.vx *= 0.3; F.vy = -2; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('charge'); dkOpen(F, 'a2o'); },
  run(F, f) {
    if (f < 8) { F.vy = -1.4; F.vx *= 0.85; } if (f === 8) { F.vy = 23; F.vx = F.face * 5; sfx('swing'); sfx('dash'); }
    if (f >= 8 && F.landF < 0) F.strike('dv', { x0: 0, x1: 108, y0: -110, y1: 90 }, { dmg: 46, stun: 24, kb: 2, kbY: 8, fx: 'dark', late: 3, hitstop: 7, sfx: 'hitM', dt: 'a2m' });
    if (f > 8 && F.grounded && F.landF < 0) {
      F.landF = f; F.vx = 0; sfx('throw'); game.shake = Math.max(game.shake, 13);
      F.strike('gd', { x0: -70, x1: 180, y0: -120, y1: 10 }, { dmg: 46, kb: 4, kbY: -12, type: 'launch', fx: 'dark', late: 2, heavy: true, hitstop: 10, sfx: 'heavy', dt: 'a2t', hy: GROUND - 60 });
    }
    if (F.landF >= 0 && f >= F.landF + 14) F.endAct();
  },
  pose(F, f) {
    if (f < 8) return P({ lean: -0.1, lF: [1.2, -2.0], lB: [0.2, -1.7], aF: [2.9, 0.2], aB: [2.75, 0.3], hd: -0.1 });
    if (F.landF < 0) return P({ lean: 0.4, lF: [0.35, -1.4], lB: [-0.5, -1.3], aF: [0.62, 0], aB: [0.5, 0.1], hd: 0.12 });
    return P({ bob: 26, lean: 0.56, lF: [1.1, -1.6], lB: [-0.55, -1.0], aF: [0.6, 0], aB: [0.5, 0.1], hd: 0.1 });
  }
};
Object.assign(ELEM_SFX, { dark_airk: { swing: 'dj' },
  dark_s1: { charge: 'ds', swing: 'dl', dash: 'db', crack: 'dv' }, dark_s1w: { teleport: 'dg', swing: 'dh' }, dark_s2: { charge: 'ds', swing: 'dh', crack: 'dv', qnset: 'dw', qnsnap: 'dn' }, dark_d1: { charge: 'ds', crack: 'dg' }, dark_d2: { heavy: 'dh' }, dark_d2c: { swing: 'db' },
  dark_d3: { charge: 'ds', dash: 'dg' }, dark_kd3: { charge: 'ds', dash: 'dg' }, dark_a2: { charge: 'ds', swing: 'db' } });

// ================= 画法 =================
const DKV = '132,74,255', DKL = '206,176,255';
// 影刀贴图：只画一次。原点在 (30, 100)，刀尖朝右，刃朝下；刀根往里化掉，接在手上不会露出方头
const DK_BL = {}; const DK_BW = 640, DK_BH = 210, DK_BX = 26, DK_BY = 96, DK_LEN = 590;
function dkKnife(c, len, w) { c.beginPath(); c.moveTo(0, -w * 0.3); c.lineTo(len * 0.62, -w * 0.32); c.quadraticCurveTo(len * 0.86, -w * 0.3, len, -w * 0.12); c.quadraticCurveTo(len * 0.9, w * 0.26, len * 0.66, w * 0.5); c.quadraticCurveTo(len * 0.42, w * 0.66, len * 0.16, w * 0.62); c.lineTo(0, w * 0.5); c.closePath(); }
function dkBladeImg(hot, fine) {   // fine：刀面多画钢纹、刃纹（技能用；平A 还是原来那把）
  const id = hot + (fine ? 2 : 0); if (DK_BL[id]) return DK_BL[id]; const cv = document.createElement('canvas'); cv.width = DK_BW; cv.height = DK_BH; const c = cv.getContext('2d'), L = DK_LEN, w = 118; c.translate(DK_BX, DK_BY); c.lineJoin = 'round'; c.lineCap = 'round';
  for (const [lw, a] of [[34, 0.06], [20, 0.1], [9, 0.22]]) { dkKnife(c, L, w); c.strokeStyle = `rgba(${DKV},${a * (hot ? 1.5 : 1)})`; c.lineWidth = lw; c.stroke(); }
  dkKnife(c, L, w); let g = c.createLinearGradient(0, -w * 0.32, 0, w * 0.64); g.addColorStop(0, '#1b1036'); g.addColorStop(0.4, '#07040f'); g.addColorStop(0.72, '#120a28'); g.addColorStop(0.86, hot ? '#5a2cc0' : '#3a1c86'); g.addColorStop(1, hot ? '#a274ff' : '#7a4ae0'); c.fillStyle = g; c.fill();
  c.save(); dkKnife(c, L, w); c.clip(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) { const y = -w * 0.28 + uHash(i * 1.7) * w * 0.8, x0 = uHash(i * 3.1) * L * 0.8, l = L * (0.1 + 0.3 * uHash(i * 5.3)), a = 0.08 + 0.26 * uHash(i * 7.7); c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(x0 + l * 0.5, y + (uHash(i) - 0.5) * 14, x0 + l, y - 2); c.quadraticCurveTo(x0 + l * 0.5, y + (uHash(i) - 0.5) * 14 + 1.5 + 4 * uHash(i + 40), x0, y); c.fillStyle = `rgba(${uHash(i + 70) < 0.3 ? DKL : '98,50,214'},${a})`; c.fill(); }
  // 开刃的那条斜面：和刀身有一道清楚的分界，刀才显得利
  c.beginPath(); c.moveTo(0, w * 0.3); c.lineTo(L * 0.16, w * 0.4); c.quadraticCurveTo(L * 0.44, w * 0.44, L * 0.66, w * 0.28); c.quadraticCurveTo(L * 0.86, w * 0.1, L, -w * 0.12); c.quadraticCurveTo(L * 0.9, w * 0.3, L * 0.66, w * 0.54); c.lineTo(0, w * 0.7); c.closePath(); g = c.createLinearGradient(0, w * 0.1, 0, w * 0.62); g.addColorStop(0, 'rgba(90,46,200,0.1)'); g.addColorStop(1, `rgba(170,126,255,${hot ? 0.75 : 0.5})`); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(196,168,255,0.42)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, w * 0.3); c.lineTo(L * 0.16, w * 0.4); c.quadraticCurveTo(L * 0.44, w * 0.44, L * 0.66, w * 0.28); c.quadraticCurveTo(L * 0.86, w * 0.1, L, -w * 0.12); c.stroke(); c.restore();
  const edge = () => { c.beginPath(); c.moveTo(L * 0.02, w * 0.52); c.lineTo(L * 0.16, w * 0.62); c.quadraticCurveTo(L * 0.42, w * 0.66, L * 0.66, w * 0.5); c.quadraticCurveTo(L * 0.9, w * 0.26, L, -w * 0.12); };
  c.globalCompositeOperation = 'lighter'; for (const [lw, col] of [[15, `rgba(${DKV},0.4)`], [7, 'rgba(172,124,255,0.7)'], [hot ? 3.6 : 2.6, '#fbf8ff']]) { edge(); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
  c.beginPath(); c.moveTo(0, -w * 0.3); c.lineTo(L * 0.62, -w * 0.32); c.quadraticCurveTo(L * 0.86, -w * 0.3, L, -w * 0.12); c.strokeStyle = 'rgba(176,140,255,0.75)'; c.lineWidth = 1.8; c.stroke();
  if (fine) dsEngrave(c, L, w);
  c.globalCompositeOperation = 'destination-in'; g = c.createLinearGradient(-6, 0, L * 0.26, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(-DK_BX, -DK_BY, DK_BW, DK_BH);
  return (DK_BL[id] = cv);
}
// 贴一把影刀：握点 (x, y)，朝 a，长 len；flip = 刃朝另一边；th 胖瘦
function dkBlade(c, x, y, a, len, o = {}) { const al = o.a === undefined ? 1 : o.a; if (al <= 0.01 || len < 4) return; const k = len / DK_LEN; c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k * (o.th || 1) * (o.flip ? -1 : 1)); c.globalAlpha *= al; c.globalCompositeOperation = 'source-over'; c.drawImage(dkBladeImg(o.hot ? 1 : 0, o.fine), -DK_BX, -DK_BY); c.restore(); }
// 刀扫过去的那片：里面是黑的，外沿一线白紫；从 a0 到 a1，a1 那头最实
function dkFan(c, S, r0, r1, a0, a1, al) {
  const n = lite() ? 8 : 14, d = a1 - a0; if (Math.abs(d) < 0.02 || al <= 0.01) return; const ccw = d < 0;
  if (!S.g || S.gr !== r1) { S.gr = r1; const g = S.g = c.createRadialGradient(0, 0, r0, 0, 0, r1); g.addColorStop(0, 'rgba(10,4,24,0)'); g.addColorStop(0.3, 'rgba(12,5,28,0.55)'); g.addColorStop(0.78, 'rgba(16,7,38,0.86)'); g.addColorStop(0.93, 'rgba(78,38,176,0.9)'); g.addColorStop(1, 'rgba(150,96,255,0.95)'); }
  const A = c.globalAlpha; c.globalCompositeOperation = 'source-over'; c.fillStyle = S.g;
  for (let i = 0; i < n; i++) { const u = (i + 1) / n, k = u * u, A0 = a0 + d * i / n, A1 = a0 + d * (i + 1.04) / n, ri = r1 - (r1 - r0) * (0.12 + 0.88 * u); c.globalAlpha = A * al * k; c.beginPath(); c.arc(0, 0, r1, A0, A1, ccw); c.arc(0, 0, ri, A1, A0, !ccw); c.closePath(); c.fill(); }
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt';
  if (!lite()) for (let i = 0; i < 9; i++) { const h = j => uHash(S.sd + i * 7.3 + j), r = r0 + (r1 - r0) * (0.35 + 0.62 * Math.sqrt(h(1))), e = a0 + d * (0.72 + 0.28 * h(2)), s = a0 + d * (0.1 + 0.5 * h(3)); c.globalAlpha = A * al * (0.18 + 0.4 * h(4)); c.strokeStyle = h(5) < 0.35 ? `rgb(${DKL})` : 'rgb(108,58,232)'; c.lineWidth = 1 + 2.4 * h(6); c.beginPath(); c.arc(0, 0, r, s, e, ccw); c.stroke(); }
  for (const [w, col, b] of [[13, DKV, 0.32], [5, '178,132,255', 0.6], [2, '250,246,255', 1]]) for (let i = 2; i < n; i++) { const u = (i + 1) / n; c.globalAlpha = A * al * b * u * u; c.strokeStyle = `rgb(${col})`; c.lineWidth = w * (0.3 + 0.7 * u); c.beginPath(); c.arc(0, 0, r1 - 1, a0 + d * i / n, a0 + d * (i + 1.05) / n, ccw); c.stroke(); }
  c.globalAlpha = A;
}
const dkEase = u => { u = clamp(u, 0, 1); return u < 0.55 ? 0.5 * Math.pow(u / 0.55, 2.2) : 1 - 0.5 * Math.pow((1 - u) / 0.45, 1.8); };
// 弧光贴图（只画一次）：一弯大月牙，外沿一线又细又亮的刃光，里面是墨一样的黑，撕成一缕一缕，尾巴碎成渣。刀尖在 0 度，尾巴往负角度拖
// kind 0 = 半圈，1 = 绕身一整圈
const MN_R = 250, MN_C = 300, MN_SPAN = [3.7, 6.1], DK_MN = [];
function dkMoonImg(kind) {
  if (DK_MN[kind]) return DK_MN[kind]; const cv = document.createElement('canvas'); cv.width = cv.height = MN_C * 2; const c = cv.getContext('2d'), SP = MN_SPAN[kind], R = MN_R, W = R * (kind ? 0.36 : 0.5), h = i => uHash(i * 1.37 + kind * 91 + 5); c.translate(MN_C, MN_C);
  const wd = u => W * Math.pow(u, 0.85) * Math.pow(1 - u, 0.42) * 1.5;   // 哪里最厚：靠近刀尖那一段
  // 两头尖的弧线：半径 r（可以沿途往里收 dr），从 a0 到 a1，最粗 w
  const thread = (r, a0, a1, w, col, dr = 0, pk = 0.5) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 0.08)), A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u, q = w * 0.5 * (u < pk ? Math.sin(u / pk * Math.PI / 2) : Math.cos((u - pk) / (1 - pk) * Math.PI / 2)), R0 = r + dr * u; A.push([Math.cos(a) * (R0 + q), Math.sin(a) * (R0 + q)]); B.unshift([Math.cos(a) * (R0 - q), Math.sin(a) * (R0 - q)]); } c.beginPath(); A.concat(B).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fillStyle = col; c.fill(); };
  // 墨身
  const n = 70; c.beginPath(); for (let i = 0; i <= n; i++) { const a = -SP + SP * i / n; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } for (let i = n; i >= 0; i--) { const u = i / n, a = -SP + SP * u, q = R - wd(u) * (0.9 + 0.2 * h(i)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath();
  let g = c.createRadialGradient(0, 0, R * 0.45, 0, 0, R); g.addColorStop(0, 'rgba(12,5,28,0.35)'); g.addColorStop(0.35, 'rgba(10,4,24,0.9)'); g.addColorStop(0.8, 'rgba(12,5,30,0.96)'); g.addColorStop(0.93, 'rgba(52,24,130,0.96)'); g.addColorStop(1, 'rgba(142,92,255,1)'); c.fillStyle = g; c.fill();
  // 往里甩出去的墨丝
  for (let i = 0; i < 34; i++) { const u = 0.18 + 0.74 * h(i + 10), a = -SP + SP * u, l = 0.22 + 0.6 * h(i + 60); thread(R - wd(u) * (0.75 + 0.45 * h(i + 110)), a - l, a + 0.12, 3 + 8 * h(i + 160), h(i + 210) < 0.7 ? 'rgba(9,4,22,0.92)' : 'rgba(74,36,176,0.75)', -4 - 10 * h(i + 260), 0.8); }
  // 撕开：越靠里、越靠尾巴撕得越多
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 96; i++) { const u = Math.pow(h(i + 300), 0.8) * 0.96, a = -SP + SP * u, d = Math.pow(h(i + 400), 0.7), l = (0.16 + 0.7 * h(i + 500)) * (1.15 - 0.5 * u); if (d < 0.12) continue; thread(R - 6 - wd(u) * d, a - l, a + 0.05, 1.2 + (2 + 7 * h(i + 600)) * d * (1.25 - 0.75 * u), `rgba(0,0,0,${0.55 + 0.45 * h(i + 700)})`, -3 - 9 * h(i + 800), 0.7); }
  g = null; for (let i = 0; i < 26; i++) { const a = -SP + 0.75 * h(i + 900), l = 0.1 + 0.34 * h(i + 930); thread(R - 26 * h(i + 960), a, a + l, 3 + 9 * h(i + 990), 'rgba(0,0,0,0.9)', 0, 0.3); }   // 尾巴断断续续
  // 墨里透出来的几缕光
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 24; i++) { const u = 0.3 + 0.66 * h(i + 1100), a = -SP + SP * u, l = 0.2 + 0.8 * h(i + 1150); thread(R - 5 - wd(u) * 0.75 * h(i + 1200), Math.max(-SP + 0.2, a - l), a, 0.8 + 2.2 * h(i + 1250), h(i + 1300) < 0.4 ? 'rgba(222,204,255,0.8)' : 'rgba(126,72,255,0.75)', 0, 0.85); }
  // 刃光：外沿一线，越靠刀尖越粗
  for (const [w, col] of [[26, 'rgba(110,56,255,0.2)'], [13, `rgba(${DKV},0.42)`], [6.5, 'rgba(178,130,255,0.75)'], [3, '#fdfbff']]) thread(R - 1, -SP * 0.94, 0.015, w, col, 0, 0.84);
  // 尾巴碎成渣
  for (let i = 0; i < 40; i++) { const u = Math.pow(h(i + 1400), 1.6) * 0.5, a = -SP + SP * u, q = R + (h(i + 1450) - 0.6) * 74, z = 1.5 + 6 * h(i + 1500) * (1 - u); c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(a + 1.57 + h(i + 1550) - 0.5); c.globalCompositeOperation = i % 3 ? 'source-over' : 'lighter'; c.fillStyle = i % 3 ? '#0d0620' : '#b896ff'; c.beginPath(); c.moveTo(z * 1.7, 0); c.lineTo(0, z * 0.42); c.lineTo(-z, 0); c.lineTo(0, -z * 0.36); c.closePath(); c.fill(); c.restore(); }
  return (DK_MN[kind] = cv);
}
// 把月牙贴出来：刀尖在 h，只露 ta → h 这一段；half：-1 只画远的那半圈（人后面），1 只画近的，0 全画
function dkMoon(c, kind, R, h, ta, dir, al, half = 0) {
  if (al <= 0.01 || Math.abs(h - ta) < 0.03) return; const im = dkMoonImg(kind), k = R / MN_R; c.save();
  if (half) { c.beginPath(); c.rect(-R * 1.3, half < 0 ? -R * 1.3 : 0, R * 2.6, R * 1.3); c.clip(); } if (dir < 0) { c.scale(1, -1); h = -h; ta = -ta; }
  if (h - ta < MN_SPAN[kind]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 1.22, ta, h + 0.05); c.closePath(); c.clip(); }
  c.rotate(h); c.globalAlpha *= al; c.globalCompositeOperation = 'source-over'; c.drawImage(im, -MN_C * k, -MN_C * k, MN_C * 2 * k, MN_C * 2 * k); c.restore();
}
// 一刀：f0 起刀帧，n 几帧扫完，a0 → a1（0 正前，负往上），中心 (cx, cy) 离脚下，r 刀尖半径，sq 压扁（横着扫），tilt 整片歪多少
// ring = 绕着人转一圈：远的半圈画在人后面，近的画在前面；bl = false 不画刀，只有弧光（跟着的第二道）
function dkCut(F, o) {
  if (o.ring && !o.half) { dkCut(F, Object.assign({}, o, { half: -1, z: 0 })); return dkCut(F, Object.assign({}, o, { half: 1 })); }
  const ser = F.actSerial, d = F.face, hot = F.maskT > 0, m = o.r * (o.ghost ? 1 : dkL(F)), out = o.out || 11, dir = o.a1 > o.a0 ? 1 : -1, kind = Math.abs(o.a1 - o.a0) > 4.2 ? 1 : 0;
  return fxAdd({ z: o.z === undefined ? 1 : o.z, life: 90, delay: o.delay, p: o.ghost ? 0 : F.actF - o.f0, x: F.x, y: F.y, step(q, dt) {
    if (!o.ghost && F.actSerial === ser && F.state === 'action') { q.p = Math.max(q.p, F.actF - o.f0); if (q.p <= o.n + 1) q.x = F.x; q.y = o.pin ? GROUND : F.y; } else q.p += dt * (o.ghost ? 1.25 : 1);
    if (q.p > o.n + out) q.dead = true;
  }, draw(c, t, q) {
    const u = q.p / o.n, h = o.a0 + (o.a1 - o.a0) * dkEase(u), late = clamp((q.p - o.n) / out, 0, 1), eat = clamp((q.p - o.n * 0.8) / (o.n * 0.2 + out), 0, 1), ta = lerp(o.a0, h, 0.92 * eat * eat), R = m * (1 + 0.05 * uOut(late));
    c.translate(q.x + o.cx * d, q.y + o.cy); c.scale(d, 1); if (o.tilt) c.rotate(o.tilt); c.scale(1, o.sq || 1); c.globalAlpha = o.a || 1;
    dkMoon(c, kind, R, h, ta, dir, 1 - Math.pow(late, 2.2), o.half); if (hot && !lite() && late < 0.5) { c.globalCompositeOperation = 'lighter'; dkMoon(c, kind, R * 1.03, h, lerp(ta, h, 0.3), dir, 0.35, o.half); }
    if (o.bl !== false && late < 0.5 && (!o.half || Math.sin(h) * o.half >= 0)) { const r0 = m * 0.2; dkFine(c, Math.cos(h) * r0 * 0.5, Math.sin(h) * r0 * 0.5, h, m - r0 * 0.5, { flip: dir < 0, hot, a: (1 - late / 0.5) * Math.min(1, q.p * 0.8 + 0.3), th: (o.th || 1) / (o.sq ? 0.4 + 0.6 * o.sq : 1) }); }
  } });
}
// 直刺：刀从手里弹出去，两边带几道细线
function dkStab(F, o) {
  const ser = F.actSerial, d = F.face, hot = F.maskT > 0, len = o.r * (o.ghost ? 1 : dkL(F)) - o.cx, sd = Math.random() * 900;
  return fxAdd({ z: o.z === undefined ? 1 : o.z, life: 90, delay: o.delay, p: 0, x: F.x, y: F.y, step(q, dt) { if (!o.ghost && F.actSerial === ser && F.state === 'action') { q.p = Math.max(q.p, F.actF - o.f0); q.x = F.x; q.y = F.y; } else q.p += dt; if (q.p > 14) q.dead = true; },
    draw(c, t, q) {
      const g = uOut(q.p / 2.6), k = 1 - clamp((q.p - 5) / 8, 0, 1); c.translate(q.x + o.cx * d, q.y + o.cy); c.scale(d, 1); const A = (o.a || 1) * k; c.globalAlpha = A;
      const back = -30 + 30 * g; dkFine(c, back, 0, 0, len * (0.35 + 0.65 * g), { hot, th: 0.86 * (0.5 + 0.5 * k), a: k });
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (lite() ? 3 : 7); i++) { const h = j => uHash(sd + i * 5.1 + j), y = (h(1) - 0.5) * 74, l = len * (0.3 + 0.5 * h(2)), x = len * (0.1 + 0.55 * h(3)) * g + q.p * 7; c.globalAlpha = A * (0.3 + 0.5 * h(4)); c.fillStyle = h(5) < 0.5 ? `rgb(${DKL})` : `rgb(${DKV})`; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.6, y - 1.6, x + l, y); c.quadraticCurveTo(x + l * 0.6, y + 1.6, x, y); c.fill(); }
      fxGlow(c, len * g, 0, 60, DKV, 0.7 * k * (q.p < 6 ? 1 : 0.4)); } });
}
// 黑色碎片：影子被打碎的样子（小，锐，紫边）
const dkShards = (x, y, n, dir, spread, k = 1, z = 1) => { if (lite() || fxBusy()) n = Math.ceil(n * 0.5); return fxAdd({ z, life: 30, draw(c, t, q) { const u = t / 30; for (let i = 0; i < n; i++) { const h = j => uHash(q.seed + i * 9.1 + j), a = dir + (h(1) - 0.5) * 2 * spread, v = (5 + 17 * h(2)) * k, f = (1 - Math.pow(0.9, t)) / 0.1, X = x + Math.cos(a) * v * f, Y = y + Math.sin(a) * v * f + 0.16 * t * t, s = (4 + 15 * h(3) * h(3)) * k * (1 - u * 0.6); c.globalAlpha = Math.min(1, (1 - u) * 2); c.save(); c.translate(X, Y); c.rotate(a + t * 0.12 * (h(4) - 0.5) * 6); c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.2, s * 0.26); c.lineTo(-s * 0.8, 0); c.lineTo(-s * 0.1, -s * 0.22); c.closePath(); c.fillStyle = h(5) < 0.68 ? '#0c0619' : '#b796ff'; c.fill(); c.strokeStyle = 'rgba(178,132,255,0.9)'; c.lineWidth = 0.9; c.stroke(); c.restore(); } } }); };
// 一道细长的刀口光：两头尖，中间白（打中时、奥义里都用）
function dkSlit(c, x, y, a, L, w, al, rgb = DKV) {
  if (al <= 0.01) return; c.save(); c.translate(x, y); c.rotate(a); c.globalCompositeOperation = 'lighter';
  for (const [k, q, col] of [[7, 0.14, rgb], [3.4, 0.36, rgb], [1.7, 0.6, '188,146,255'], [0.8, 1, '252,248,255']]) { const ww = w * k; c.globalAlpha = al * q; c.fillStyle = `rgb(${col})`; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -ww, L, 0); c.quadraticCurveTo(0, ww, -L, 0); c.fill(); }
  c.restore();
}
// 影带：沿一串点 [x, y, 半宽] 的黑带子，两头尖，边上一线紫
function dkBand(c, P, k = 1) { const n = P.length; if (n < 3) return; const A = [], B = []; for (let i = 0; i < n; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = P[i][2]; A.push([P[i][0] - (q[1] - p[1]) / l * w, P[i][1] + (q[0] - p[0]) / l * w]); B.unshift([P[i][0] + (q[1] - p[1]) / l * w, P[i][1] - (q[0] - p[0]) / l * w]); } c.beginPath(); A.concat(B).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); const A0 = c.globalAlpha; c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter'; c.globalAlpha = A0 * k; c.strokeStyle = `rgba(${DKV},0.35)`; c.lineWidth = 7; c.stroke(); c.strokeStyle = `rgba(${DKL},0.85)`; c.lineWidth = 2; c.stroke(); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#08040f'; c.fill(); c.globalAlpha = A0; }
// 从对手背后穿出去的几根影刺
function dkLances(x, y, ang, spread, n, len, w) { if (lite() || fxBusy()) n = Math.ceil(n * 0.6); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0, a = ang + u * spread * 2 + fxRnd(-0.08, 0.08), l = len * (1 - Math.abs(u) * 0.75) * fxRnd(0.8, 1.15), w0 = w * (1 - Math.abs(u) * 0.5) * fxRnd(0.8, 1.2), bend = fxRnd(-0.16, 0.16), lf = fxRnd(11, 16); fxAdd({ z: 0, life: lf, delay: Math.abs(u) * 1.6, draw(c, t) { const g = uOut(t / 3.5), b = uIn(t / lf), P = [], m = 9; for (let j = 0; j <= m; j++) { const v = lerp(b, 1, j / m) * g, r = v * l, aa = a + bend * v; P.push([x + Math.cos(aa) * r, y + Math.sin(aa) * r, Math.max(0.2, w0 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.86 * j / m)) * (1 - b * 0.7))]); } dkBand(c, P, Math.min(1, (lf - t) / 5)); } }); } }
// 打中：顺着这一刀的方向裂开一道光，黑火从对手身后喷出去，影子碎片
const DK_ANG = { dark_n1: -0.1, dark_n2: -0.8, dark_n3: 0.04, dark_n4: 1.0, dark_n5: -0.7, dark_n6: 1.1, dark_kd2c: 1.1, dark_a2: 1.3, dark_ka2: 1.3, dark_d2c: -0.8 };
function dkImpact(att, def, x, y, d, lv, ang0) {
  const nm = att.actName, b = DK_ANG[nm] === undefined ? -0.4 : DK_ANG[nm], a = d > 0 ? b : Math.PI - b, u0 = b > 0.9 ? -0.7 : b * 0.5 - 0.1, ang = d > 0 ? u0 : Math.PI - u0, big = lv >= 2, ex = x + d * 26, gy = y > GROUND - 260;
  fxAdd({ z: 1, life: 11 + lv * 2, draw(c, t) { const k = t / (11 + lv * 2), g = uOut(t / 3); dkSlit(c, x + d * 6, y, a, (86 + lv * 46) * (0.5 + 0.5 * g), (7 + lv * 2.6) * (1 - k) * dsThin(t) + 0.6, 1 - k * k); } });
  if (big) fxAdd({ z: 1, life: 15, delay: 2, draw(c, t) { const k = t / 15; dkSlit(c, x + d * 14, y + 8, a + 1.25, (60 + lv * 34) * (0.5 + 0.5 * uOut(t / 3)), 5 * (1 - k) + 0.4, (1 - k) * 0.8); } });
  fxGlowPop(ex, y, 84 + lv * 40, RGB.dark, 0.7, 13, 0);
  dkLances(ex, y, ang, 0.42 + lv * 0.09, 3 + lv, 92 + lv * 44, 8 + lv * 3); dkShards(x + d * 8, y, 6 + lv * 5, ang, 0.75, 0.75 + lv * 0.14);
  fxSparks(x, y, 8 + lv * 6, ang, 0.7, { blue: true, sp: 0.6 + lv * 0.2, life: 18 });
  if (big) {
    fxBlast(ex + d * 6, y, ang, 250 + lv * 60, 30, { tint: 'dark', tall: 1.15 }); dnBits(ex + d * 20, y, 3 + lv, 150 + lv * 20, ang, 0.7, { life: 26, delay: 3, k: 0.85 }); fxPuff(ex + d * 40, y, 6, { rgb: '30,16,52', dir: ang, spread: 0.7, sp: 1.6, sz: 1.3, a: 0.5, life: 36, up: 0.5, delay: 4 });
    if (gy) { fxFloorLight(x + d * 40, 260, RGB.dark, 0.7, 28); fxGroundRing(x, 210 + lv * 40, 18, '176,130,255', 0.7); }
  }
  if (lv) dsHitBits(ex, y, ang, 0.35 + 0.3 * lv); if (big) { dsHair(x + d * 6, y, a, 170 + lv * 30); dsRays(x + d * 6, y, [a, a + 1.25], 130 + lv * 30); }
}
// 脚下的影子池：边上有丝往外爬
const dkPool = (get, r, life, o = {}) => fxAdd({ z: -1, life, delay: o.delay, draw(c, t, q) {
  const p = typeof get === 'function' ? get() : [get, 0], g = uOut(t / (o.grow || 10)), k = Math.min(1, (life - t) / 14), R = r * g * (0.7 + 0.3 * k), n = 44; if (R < 3) return;
  fxGlow(c, p[0], GROUND + 6, R * 1.25, RGB.dark, 0.55 * k, 0.2); c.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, w = 1 + 0.1 * Math.sin(a * 5 + t * 0.12 + q.seed) + 0.09 * Math.sin(a * 9 - t * 0.17) + 0.05 * Math.sin(a * 17 + q.seed); c[i ? 'lineTo' : 'moveTo'](p[0] + Math.cos(a) * R * w, GROUND + 6 + Math.sin(a) * R * 0.15 * w); } c.closePath();
  c.globalAlpha = 0.93 * k; c.fillStyle = '#07030f'; c.fill(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * k; c.strokeStyle = `rgb(${DKV})`; c.lineWidth = 4; c.stroke(); c.globalAlpha = 0.85 * k; c.strokeStyle = `rgb(${DKL})`; c.lineWidth = 1.2; c.stroke(); } });
// 站起来的影子：自己的剪影放大，边上一圈紫光（身后那一层）
function dkShadow(c, F, x, y, k, a, rim = 1) {
  if (a <= 0.01) return; c.save(); c.translate(x, y); c.scale(k, k); c.translate(-F.x, -F.y); const A = c.globalAlpha;
  if (rim > 0) { c.globalAlpha = A * a * 0.5 * rim; uRimAt(c, F, '#6a38dc', -3.2, -2); uRimAt(c, F, '#6a38dc', 3.2, -1); c.globalAlpha = A * a * 0.75 * rim; uRimAt(c, F, '#b08cff', F.face > 0 ? 1.7 : -1.7, -1.6); }
  c.globalAlpha = A * a; drawFighter(c, F, '#08040f');
  if (rim > 0 && k > 1) { const e = eyeWorld(F); c.globalAlpha = A * a; for (const i of [-1, 1]) dkSlit(c, e[0] + i * 11 + F.face * 3, e[1] + 3, i * 0.16, 9, 2, 1); }   // 影子也有眼睛
  c.restore();
}
const uRimAt = (c, F, col, dx, dy) => { c.save(); c.translate(dx, dy); drawFighter(c, F, col); c.restore(); };
// 变身后补的那一刀：身后的大影子跟着比划（用当时的姿势定格）
function dkSnap(F) { const V = MOTION.view(F); return { x: F.x, y: F.y, face: F.face, pose: clonePose(V.pose), sk: Object.assign({}, V.sk), ch: F.ch, id: F.id, maskT: maskOn(F) ? 1 : 0, bulkT: 0, boxT: 0, squash: 0, hurtT: 0, state: 'x', hp: 1, maxHp: 1 }; }
function dkGhost(F, delay) { const S = dkSnap(F); fxAdd({ z: 0, life: 17, delay: delay - 3, draw(c, t) { const k = Math.min(1, t / 3) * Math.min(1, (17 - t) / 7); dkShadow(c, S, S.x - S.face * 78, S.y, 1.2, 0.6 * k); } }); }
// 地里的刀尖：一道黑影贴着地跑，露出来的半截刀往前割
function dkFin(c, e) {
  const d = e.dir, k = clamp((e.life - e.t + 2) / 5, 0, 1), x = e.x + d * 30, t = e.t, up = uOut(t / 3) * k; c.save();
  fxGlow(c, x - d * 30, GROUND + 5, 190, RGB.dark, 0.75 * k, 0.17); fxGlow(c, x, GROUND - 40, 90, RGB.dark, 0.5 * k);
  const L = Math.min(300, Math.abs(e.x - e.x0) + 90); c.globalAlpha = 0.92 * k; c.fillStyle = '#07030f'; c.beginPath(); c.moveTo(x + d * 34, GROUND + 5); c.quadraticCurveTo(x - d * 30, GROUND - 10, x - d * L, GROUND + 4); c.quadraticCurveTo(x - d * 40, GROUND + 19, x + d * 34, GROUND + 5); c.fill(); c.strokeStyle = 'rgba(168,120,255,0.9)'; c.lineWidth = 1.5; c.stroke();
  c.save(); c.beginPath(); c.rect(x - 400, GROUND - 400, 800, 405); c.clip(); c.translate(x - d * 40, GROUND + 26); c.scale(d, 1); dkBlade(c, 0, 0, -1.02 - 0.05 * Math.sin(t * 0.9), 176 * up, { flip: false, hot: e.m, th: 1.35 });
  for (let i = 1; i < 4; i++) dkBlade(c, -i * 22, 6 + i * 6, -0.95 + i * 0.08, 176 * up * (1 - i * 0.16), { a: 0.32 - i * 0.08, th: 1.35 }); c.restore();
  for (let i = 0; i < (lite() ? 2 : 5); i++) uFlame(c, x - d * (24 + i * 34), GROUND + 10, (78 - i * 11) * k * (0.8 + 0.3 * uHash(i + (t >> 1))), t * 1.1 + i * 7, { tint: 'dark', rot: -d * (0.55 + i * 0.05), wide: 1.3, flip: i % 2, a: 0.9 * k });
  c.restore();
}

// ---------- 每一刀的编排 ----------
const dkFoot = (F, n) => fxPuff(F.x - F.face * 14, F.y - 2, n, { dir: A0(F) + Math.PI, spread: 0.35, sp: 1.2, sz: 0.8, a: 0.4, rgb: '70,52,96' });
// 收刀：刀口四角一闪
const dkSheath = F => { const p = fxPt(F, 'hdF'), x = p[0], y = p[1] + 4; for (const [a, l] of [[0, 46], [Math.PI / 2, 34]]) fxAdd({ z: 1, life: 14, draw(c, t) { const k = Math.sin(Math.PI * Math.min(1, t / 14)); dkSlit(c, x, y, a, l * k, 3.2 * k + 0.2, k); } }); fxGlowPop(x, y, 46, '214,186,255', 0.7, 12, 0); };
// 变身：三条影带贴着身体往上缠，最后一口气收到脸上；口罩戴上的那一帧，身后影子炸开
FXM.dark_s3 = {
  cues: [[1, F => { dkPool(() => [F.x], 150, MASK_CHG + 26, { grow: 26 }); fxGather(() => fxPt(F, 'neck'), 210, 26, MASK_CHG, DKL);
    for (let j = 0; j < 4; j++) { const ph = j / 4 * TAU; for (const z of [0, 1]) fxAdd({ z, life: MASK_CHG + 3, draw(c, t) {
      const g = clamp((t - j * 6) / (MASK_CHG * 0.62), 0, 1), pull = uIn((t - MASK_CHG * 0.72) / (MASK_CHG * 0.27)), m = 34; if (g <= 0) return; let on = []; const put = () => { if (on.length > 3) { const n = on.length - 1; dkBand(c, on.map((p, i) => [p[0], p[1], p[2] * Math.sqrt(Math.sin(Math.PI * (0.04 + 0.92 * i / n)))])); } on = []; };
      for (let i = 0; i <= m; i++) { const u = i / m, a = ph + t * 0.13 + u * 4.2, near = Math.sin(a) > 0; if ((z === 1) !== near) { put(); continue; } const v = lerp(u, 1, pull), r = (72 - 28 * v + 4 * Math.sin(t * 0.21 + i * 0.5)) * (1 - 0.5 * pull), h = 4 + v * (40 + 176 * g); on.push([F.x + Math.cos(a) * r, F.y - h + Math.sin(a) * 14, (5 + 8 * g) * (0.5 + 0.8 * u) * (1 - 0.3 * pull)]); } put(); } }); }
    fxAdd({ z: 0, life: MASK_CHG + 2, draw(c, t) { const k = uEase(t / MASK_CHG); fxGlow(c, F.x, F.y - 110, 150 * k + 40, RGB.dark, 0.45 * k); if (t > MASK_CHG - 34) dkShadow(c, dkSnap(F), F.x - F.face * 64, GROUND + 4, 0.6 + 0.9 * uEase((t - MASK_CHG + 34) / 32), 0.9 * clamp((t - MASK_CHG + 34) / 16, 0, 1)); } }); }],
  [MASK_CHG, F => { const x = F.x, y = F.y - 120, S = dkSnap(F); fxShade(x, y, 340, 0.7, 28); for (let i = 0; i < 9; i++) { const q = i - 4; fxAdd({ z: i % 3 ? 0 : 1, life: 30, delay: Math.abs(q) * 0.8, draw(c, t) { const k = 1 - t / 30; uFlame(c, x + q * 34, GROUND + 12, (330 - Math.abs(q) * 52) * Math.sin(Math.PI * Math.min(1, 0.32 + t / 34)), t * 1.1 + i * 5, { tint: 'dark', a: Math.min(1, k * 1.6), wide: 1.3, flip: i % 2, rot: q * 0.13 }); } }); } dkLances(x, y, -Math.PI / 2, 3.1, 13, 230, 13); fxGlowPop(x, y, 300, RGB.dark, 0.9, 16, 0); fxGroundRing(x, 390, 24, '170,122,255', 0.95); fxGroundRing(x, 250, 30, DKL, 0.7); fxCrack(x, 150, RGB.dark, { n: 12, hot: 60, life: 140 }); dkShards(x, y, 34, -Math.PI / 2, 3.1, 1.35); fxSparks(x, y, 26, -Math.PI / 2, 2.4, { blue: true, sp: 1.2, r0: 40 });
    fxAdd({ z: 0, life: 24, draw(c, t) { const k = 1 - t / 24; dkShadow(c, S, S.x - S.face * 64, GROUND + 4, 1.5 + 0.5 * uOut(t / 14), 0.9 * k * k); } });
    fxAdd({ z: 1, life: 22, delay: 3, draw(c, t) { const e = eyeWorld(F), k = Math.sin(Math.PI * Math.min(1, t / 22)); dkSlit(c, e[0], e[1] + 2, -0.08, 92 * k, 4 * k + 0.3, k); } });   // 眼神一亮
    for (const s of [0, Math.PI]) fxPuff(x, GROUND - 4, 9, { dir: s, spread: 0.3, sp: 3, rgb: '34,18,58' }); }]]
};
// 变身中：背后一直有黑火往上舔，脚下一小滩影子
// ---------- 拿刀的站法 ----------
// 照用户发的照片：人往后仰、胸口敞着、重心在一条腿上，一只手插兜（pk），小刀竖在脸旁边。戴口罩后身后的影子举着巨刀摆同一个姿势（dkHold）
// kn 是小刀在手里转的角度（见 bKnife）；n 平时、m 戴口罩。站着不动时每隔几秒耍一次刀（FLO）
const KNIFE = {
  n: { lean: -0.13, hd: 0.03, tw: -0.72, hx: 7, aF: [1.08, 1.02], lF: [-0.2, 0], lB: [0.46, -0.08], kn: 0.1 },
  m: { lean: -0.16, hd: 0.04, tw: -0.6, hx: 8, aF: [1.1, 1.05], lF: [-0.22, 0], lB: [0.47, -0.08], kn: 0.05 }
};
function dkStand(F, dir) {
  const o = F.maskT > 0 ? KNIFE.m : KNIFE.n, b = Math.sin(FRAME * 0.075 + F.side * 2), w = Math.sin(FRAME * 0.021 + F.side * 3);   // b 呼吸，w 慢慢把重心从一条腿换到另一条
  if (!dir) return P({ lean: o.lean + b * 0.014 - w * 0.02, bob: 0.8 + b * 1.5, hd: o.hd - b * 0.012 + w * 0.02, tw: o.tw + 0.07 * w, hx: o.hx + 2.4 * w, aF: [o.aF[0] + b * 0.03, o.aF[1] - b * 0.02], aB: [0.1, 0.3], pk: 1, lF: o.lF, lB: o.lB, kn: o.kn });
  // 走路：手还插在兜里，肩膀跟着步子慢慢晃，大摇大摆地走
  const ph = FRAME * (F.maskT > 0 ? 0.25 : 0.23) * dir, s = Math.sin(ph), c = Math.cos(ph), back = dir < 0;
  return P({ lean: o.lean * (back ? 1.1 : 0.35) + 0.02 * c, bob: 3 - Math.abs(c) * 3.4, hd: o.hd, tw: o.tw * 0.7 + 0.16 * s, hx: o.hx * 0.6, aF: [o.aF[0] - 0.07 * s, o.aF[1]], aB: [0.1, 0.3], pk: 1, lF: [0.08 + 0.5 * s, -0.1 - 0.62 * Math.max(0, -c)], lB: [0.08 - 0.5 * s, -0.1 - 0.62 * Math.max(0, c)], kn: o.kn });
}
const dkGuardPose = () => P({ lean: -0.04, bob: 8, hd: 0.02, aF: [1.05, 1.3], aB: [0.9, 1.55], lF: [0.55, -0.7], lB: [-0.45, -0.35], kn: 0.1 });   // 防御：手从兜里抽出来，刀竖在身前；戴口罩后影刀立起来挡
const dkAirPose = F => F.vy < 0 ? P({ lean: 0.1, lF: [1.0, -1.6], lB: [-0.3, -1.0], aF: [1.5, 0.9], aB: [-0.7, 0.5], kn: 0.2 }) : P({ lean: 0.14, lF: [0.55, -0.7], lB: [-0.4, -0.5], aF: [1.7, 0.35], aB: [-1.2, 0.4], kn: 0.1 });
// ---- 耍刀：只管画。身体的动作在 02c_motion.js 里换掉（对战里的姿势 F.pose 一直是站着的样子），一按键 state 就不是 idle，马上断掉 ----
// 小刀在手指上飞转，墨黑的月牙一层套一层往外甩开，收住时全部收回刀上（用户选的“影子转刀”，去掉了身后的影子）
// n 总帧数，snap 收住那一帧；body [第几帧, 改哪里]（没写的沿用上一格）；ang [第几帧, 小刀朝哪]、sang 外圈大弧扫到哪：绝对角度，-1.57 朝上、0 朝前、1.57 朝下、3.14 朝后，越大越往前往下转；rad [第几帧, 外圈弧多大]
const FL_A = -1.26, FL_STOP = { bob: 0, lean: -0.27, hd: -0.07, tw: -0.95, hx: 11, aF: [1.2, 0.88] };
const FLO = {
  n: 78, snap: 46, sl: 46, open: [8, 41],
  body: [[0, {}], [7, { bob: 10, lean: 0.08, hd: 0.06, tw: 0.15, hx: -1, aF: [0.7, 1.0] }], [14, { bob: 0, lean: -0.1, hd: 0.02, tw: -0.35, hx: 8, aF: [1.42, 0.25] }], [38, { lean: -0.18, hd: 0.05, tw: -0.25, hx: 10, aF: [1.46, 0.22] }], [46, FL_STOP], [57, {}], [78, null]],
  ang: [[0, FL_A], [6, FL_A - 0.35], [46, TAU * 4 + FL_A - 0.14], [53, TAU * 4 + FL_A]], sang: [[0, FL_A - 0.6], [9, FL_A - 0.75], [46, TAU * 1.5 + FL_A - 0.1], [53, TAU * 1.5 + FL_A]],
  rad: [[0, 57], [8, 60], [18, 158], [36, 150], [47, 56], [78, 56]]
};
const FL_T = 300, FL_0 = 40;   // 几帧耍一次、站定后第几帧开始
const flMemo = new WeakMap(), FL_TW = ['lean', 'bob', 'hd', 'tw', 'hx'];
function flLerp(K, t) { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; if (i === K.length - 1) return K[i][1]; const [f0, a] = K[i], [f1, b] = K[i + 1], u = (t - f0) / (f1 - f0), d = f1 - f0; return a + (b - a) * (d > 25 ? 1 - Math.pow(1 - u, 1.35) : i >= K.length - 3 ? uOut(u) : u * u * (3 - 2 * u)); }   // 转大圈的那段：一甩出去就最快，越来越慢；收住那几帧是硬停
// 现在耍到哪了：null = 没在耍
function dkSpin(F) {
  if (F.id === 'dark' && F.actName === 'dark_ult') return duSpin(F);   // 奥义里走路也转着刀（03m_ult_dark.js）
  if (F.id !== 'dark' || F.state !== 'idle' || !(F.hp > 0) || F.st < FL_0) return null; const t = (F.st - FL_0) % FL_T, A = FLO; if (t >= A.n) return null;
  let m = flMemo.get(F); if (m && m.t === t && m.A === A) return m; m = { A, t, a: flLerp(A.ang, t), w: clamp(Math.min(t / 6, (A.n - t) / 14), 0, 1), open: t >= A.open[0] && t < A.open[1], sa: flLerp(A.sang, t), r: flLerp(A.rad, t), sl: t < A.sl ? 1 : 0 }; flMemo.set(F, m); return m;
}
// 耍刀时身体摆成什么样（02c_motion.js 拿它代替站姿）
function dkSpinPose(F, base) {
  const sp = dkSpin(F); if (!sp) return base; const K = sp.A.body; if (!sp.A.full) { let c = null; sp.A.full = K.map(([f, o]) => { if (o === null || (o && f === 0)) { c = o === null ? null : {}; return [f, null]; } c = { ...c, ...o }; return [f, c]; }); }
  const L = sp.A.full, t = sp.t; let i = 0; while (i < L.length - 1 && L[i + 1][0] <= t) i++; if (i === L.length - 1) return base; const a = L[i][1] || base, b = L[i + 1][1] || base, d = L[i + 1][0] - L[i][0]; let u = (t - L[i][0]) / d; u = d > 12 ? u * u * (3 - 2 * u) : uOut(u);
  const o = P({ aB: base.aB, pk: 1, lF: base.lF, lB: base.lB, kn: base.kn }), g = (q, k) => q[k] === undefined ? base[k] : q[k]; for (const k of FL_TW) o[k] = lerp(g(a, k), g(b, k), u); const x = a.aF || base.aF, y = b.aF || base.aF; o.aF = [lerp(x[0], y[0], u), lerp(x[1], y[1], u)]; return o;
}
const spinLen = a => 1 - 0.64 * Math.pow(Math.max(0, -Math.cos(a)), 0.7);   // 在胸前转到朝自己那一侧时，刀是斜着的，看起来短，碰不到脸和手臂
// 小刀现在在哪、朝哪、看起来多长（身体的局部坐标，朝右）。k 是骨架
function dkInHand(F, k, p) {
  const h = k.hdF, e = k.elF, fa = Math.atan2(h[1] - e[1], h[0] - e[0]), rest = fa + (k.wF || 0) - (0.16 + 0.68 * clamp(p.aF[1], 0, 1.75)) + 0.05 + (p.kn || 0), sp = dkSpin(F); if (!sp) return { x: h[0], y: h[1], a: rest, len: 1, sp };
  const r = FL_A + Math.round((sp.a - FL_A) / TAU) * TAU, a = lerp(rest + (sp.t > 20 ? r - FL_A : 0), sp.a, sp.w), pv = sp.open ? 8 : 0; return { x: h[0] + Math.cos(fa) * pv, y: h[1] + Math.sin(fa) * pv, a, len: sp.sl ? lerp(1, spinLen(a), sp.w) : 1, sp };
}
// 刀往回收时前面那段弧光不要，免得折一个角。
// 刀划过的地方：一弯墨黑的月牙，外沿一线又细又亮（和平A 的弧光一个样子，小一号）。H 是最近几帧刀的位置，map 换到屏幕上
function dkTrail(c, H, L0, w, tip) {   // tip：前头也收成尖（外圈那几道没有刀顶着）
  const Q = []; for (let i = 0; i < H.length - 1; i++) { const A = H[i], B = H[i + 1]; const da = B.a - A.a; if (Math.abs(da) > 2.4 || (i && da * (A.a - H[i - 1].a) < -1e-4)) { Q.length = 0; if (Math.abs(da) > 2.4) continue; } const n = Math.max(1, Math.ceil(Math.abs(B.a - A.a) / 0.13 + Math.hypot(A.x - B.x, A.y - B.y) / 14)); for (let j = 0; j < n; j++) { const u = j / n; Q.push([lerp(A.x, B.x, u), lerp(A.y, B.y, u), lerp(A.a, B.a, u), lerp(A.l, B.l, u)]); } } const z = H[H.length - 1]; Q.push([z.x, z.y, z.a, z.l]);
  const n = Q.length; if (n < 4) return; let len = 0; for (let i = 1; i < n; i++) len += Math.abs(Q[i][2] - Q[i - 1][2]) * L0 + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); const sw = clamp(Math.abs(Q[n - 1][2] - Q[0][2]) / 1.5, 0, 1), al = clamp((len / L0 - 0.3) / 0.8, 0, 1); if (al <= 0.02) return;
  const O = [], I = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), [x, y, a, l] = Q[i], R = L0 * l * 1.03, r = R * (1 - (tip ? 1.15 * sw * Math.pow(u, 0.9) * Math.pow(1 - u, 0.6) : 0.62 * sw * Math.pow(u, 0.8) * Math.pow(1.02 - u, 0.22))); O.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); I.unshift([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  const A0 = c.globalAlpha; c.save(); c.lineJoin = 'round'; c.beginPath(); O.concat(I).forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.globalAlpha = A0 * al * 0.88; c.fillStyle = '#0d0620'; c.fill(); c.globalCompositeOperation = 'lighter';
  for (const [q, col, a] of [[7, DKV, 0.34], [3.2, '172,124,255', 0.7], [1.3, '252,248,255', 1]]) for (let i = 1; i < n; i++) { const u = i / (n - 1); c.globalAlpha = A0 * al * a * Math.pow(u, 1.2); c.strokeStyle = `rgb(${col})`; c.lineWidth = q * w * (0.25 + 0.75 * u) * (tip ? Math.min(1, (1.03 - u) / 0.28) : 1); c.beginPath(); c.moveTo(O[i - 1][0], O[i - 1][1]); c.lineTo(O[i][0], O[i][1]); c.stroke(); }
  c.globalAlpha = A0 * al * (tip ? 0.3 : 0.5); c.strokeStyle = `rgb(${DKV})`; c.lineWidth = 1.2 * w; for (const m of [0.72, 0.5]) { c.beginPath(); for (let i = Math.floor(n * (tip ? 0.3 : 0.35)); i < n * (tip ? 0.72 : 1); i++) { const [x, y, a, l] = Q[i], R = L0 * l * (tip ? 1 - (1 - m) * 0.62 * sw * Math.sin(Math.PI * i / n) : 1 - (1 - m) * sw * i / (n - 1)); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } c.stroke(); } c.restore();
}
const FL_TR = 6, FL_TS = 11;   // 小刀的弧光、外圈大弧各留几帧
// 每一帧记下刀在哪（纯画面的记忆），顺便在收住那一下：刀口闪、地上的影子鼓一下、很轻的一声
function dkFlick(F) {
  const M = fxMem(F), sp = dkSpin(F); if (M.kf === FRAME) return M; M.kf = FRAME; if (!sp) { M.kt = null; M.st = null; if (M.kn > 0) M.kn--; if (F.state !== 'idle') M.kn = 0; return M; }
  const q = dkGrip(F), d = F.face; (M.kt = M.kt || []).push({ x: (q.x - F.x) * d, y: q.y - F.y, a: q.a, l: q.len }); if (M.kt.length > FL_TR + 1) M.kt.shift();
  (M.st = M.st || []).push({ x: (q.x - F.x) * d, y: q.y - F.y, a: sp.sa, l: sp.r / 57 }); if (M.st.length > FL_TS + 1) M.st.shift();
  if (M.kn > 0) M.kn--; if (sp.t === sp.A.snap + 1) { M.kn = 20; if (F.y >= GROUND - 1 && !game.paused) sfx('flick'); } return M;
}
// 外圈的大弧：从刀上甩出去，画在人后面，脸永远露着；第二层慢半拍、小一圈、方向错开
function dkSweep(c, F) {
  const M = dkFlick(F), sp = dkSpin(F), H = M.st; if (!sp || !H || H.length < 3 || sp.t > sp.A.snap + 3) return; const k = clamp((sp.t - 11) / 6, 0, 1) * clamp((sp.A.snap + 4 - sp.t) / 5, 0, 1), m = F.maskT > 0 ? 1.18 : 1; if (k <= 0.02) return;
  c.save(); c.translate(F.x, F.y); c.scale(F.face, 1); if (!lite()) { const q = H[H.length - 1]; fxGlow(c, q.x, q.y, 150 * m, RGB.dark, 0.26 * k); }
  c.globalAlpha = 0.72 * k; dkTrail(c, H.slice(0, -2).map(q => ({ x: q.x, y: q.y, a: q.a + Math.PI, l: 1 + (q.l - 1) * 0.62 })), 57 * m, 1.3, 1); c.globalAlpha = k; dkTrail(c, H, 57 * m, 1.9, 1); c.restore();
}
function dkGlint(c, F) {
  const M = dkFlick(F), sp = dkSpin(F); if (sp && M.kt && M.kt.length > 1) { c.save(); c.translate(F.x, F.y); c.scale(F.face, 1); dkTrail(c, M.kt, 57, 1); c.restore(); } if (!(M.kn > 0)) return;
  const t = 20 - M.kn, q = dkGrip(F), k = Math.sin(Math.PI * clamp(t / 17, 0, 1)), x = q.x + F.face * Math.cos(q.a) * 53, y = q.y + Math.sin(q.a) * 53; dkSlit(c, x, y, 0, 26 * k, 2.6 * k, k); dkSlit(c, x, y, Math.PI / 2, 36 * k, 2.9 * k, k);
}
function dkPulse(c, F) { const M = FX.mem.get(F); if (!M || !(M.kn > 0)) return; const t = 20 - M.kn, k = 1 - t / 20, R = 34 + 92 * uOut(t / 12); c.save(); fxGlow(c, F.x, GROUND + 5, R * 1.3, RGB.dark, 0.7 * k, 0.2); c.globalAlpha = 0.85 * k; c.fillStyle = '#07030f'; c.beginPath(); c.ellipse(F.x, GROUND + 5, R, R * 0.15, 0, 0, TAU); c.fill(); c.strokeStyle = `rgb(${DKL})`; c.lineWidth = 2.2 * k + 0.2; c.stroke(); c.restore(); }
// 戴口罩防御：巨刀从影子里竖起来，插在身前挡着
function dkWall(ctx, F) {
  const M = fxMem(F); M.grd = clamp((M.grd || 0) + (F.state === 'guard' && F.maskT > 0 && F.hp > 0 ? 0.16 : -0.22), 0, 1); if (M.grd <= 0.02) return; const v = uOut(M.grd);
  ctx.save(); ctx.beginPath(); ctx.rect(F.x - 400, -300, 800, GROUND + 310); ctx.clip(); ctx.translate(F.x + F.face * 62, GROUND + 14); ctx.scale(F.face, 1); dkBlade(ctx, 0, 0, -1.52, 246 * v, { hot: 1, a: v, th: 1.3 }); ctx.restore();
}
// 手里小刀的位置和朝向（世界坐标）：弧光、刀口的闪光都从这里拿
function dkGrip(F) {
  const k = BODY.skel(F), V = k.V, p = V.pose, d = F.face, n = dkInHand(F, k, p), cr = Math.cos(p.rot), sr = Math.sin(p.rot), W = (x, y) => [F.x + d * (x * cr - y * sr), F.y - V.sk.hipH + p.bob + x * sr + y * cr], a = W(n.x, n.y);
  return { x: a[0], y: a[1], a: n.a + p.rot, len: n.len };   // a 是朝右时的角度，朝左由画的人镜像
}
function dkAura(ctx, F) {
  const t = FX.T, n = lite() || fxBusy() || F.actName === 'dark_ult' ? 2 : 3; fxGlow(ctx, F.x, F.y - 100, 130, RGB.dark, 0.3); for (let i = 0; i < n; i++) { const x = F.x + (i - (n - 1) / 2) * 34 - F.vx * 3; uFlame(ctx, x, F.y - 20, 150 + 46 * Math.sin(t * 0.08 + i * 2.1) + (i % 2) * 50, t * 0.62 + i * 7, { a: 0.82, wide: 1.3, tint: 'dark', flip: i % 2, rot: clamp(-F.vx * 0.05, -0.6, 0.6) + (i - 1) * 0.09 }); }
}
// ---------- 影痕 ----------
// 头顶三道小刀印：亮几道就是几层；满了、正在冷却时淡淡一道
function dkMarks(c, F) { if (F.state === 'ko' || F.hp <= 0) return; const y = F.y - 262 - (F.bulkT > 0 ? 44 : 0) + 3 * Math.sin(FX.T * 0.08), n = F.mark; if (!n) return; for (let i = 0; i < 3; i++) dkBlade(c, F.x + (i - 1) * 21 - 7, y + 15, -1.12, 38, { th: 1.3, hot: i < n, a: i < n ? 1 : 0.24 }); }
// 对手自己的影子：从地上站起来，绕到他背后，一刀砍下去
function dkOwn(c, e) {
  const o = e.owner.opp, t = e.t, d = e.x + e.dir * 104 > ARENA_L && e.x + e.dir * 104 < ARENA_R ? -e.dir : e.dir, up = uOut(t / 11), k = 1 - clamp((t - OWN_T - 3) / 11, 0, 1); if (!e.vf) Object.defineProperty(e, 'vf', { value: dkSnapOf(o, -e.dir), enumerable: false, writable: true });
  const S = e.vf, x = e.x - d * 104, u = clamp((t - OWN_T + 7) / 7, 0, 1), h = lerp(-2.3 + 0.2 * Math.sin(t * 0.3), 0.72, u * u), al = clamp((t - 6) / 6, 0, 1) * k;
  S.pose = clonePose(P(u > 0 ? { lean: 0.1 + 0.35 * u, aF: [lerp(2.9, 1.1, u), 0.1], aB: [-0.4, 0.8], lF: [0.7, -0.5], lB: [-0.55, 0] } : { lean: -0.12, aF: [2.9, 0.3], aB: [-0.3, 0.7], lF: [0.4, -0.3], lB: [-0.4, -0.1] })); S.face = d; S.x = x; S.y = GROUND; computeSkel(S);
  c.save(); fxGlow(c, x, GROUND + 6, 120, RGB.dark, 0.6 * k, 0.2); c.globalAlpha = 0.9 * k; c.fillStyle = '#07030f'; c.beginPath(); c.ellipse((x + o.x) / 2, GROUND + 6, 96 * up, 12, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.save(); c.beginPath(); c.rect(x - 400, -400, 800, GROUND + 408); c.clip(); c.translate(0, (1 - up) * 210); dkShadow(c, S, x, GROUND + 4, 1.0, 0.32 * k); c.restore();
  c.translate(x + d * 14, GROUND - 150); c.scale(d, 1); c.globalAlpha = al; if (u > 0) { const G = e.sg || (Object.defineProperty(e, 'sg', { value: { sd: 3 }, enumerable: false }), e.sg); dkFan(c, G, 132, 176, lerp(-2.3, 0.72, Math.pow(clamp((t - OWN_T + 3) / 9, 0, 1), 1.3)), h, 0.5 * k); } c.globalAlpha = al; dkBlade(c, Math.cos(h) * 20, Math.sin(h) * 20, h, 150, { a: 0.45, th: 0.7 }); c.restore();
}
function dkSnapOf(F, face) { return { x: F.x, y: GROUND, face, pose: clonePose(F.pose), sk: {}, ch: F.ch, id: F.id, maskT: 0, bulkT: F.bulkT, boxT: F.boxT, squash: 0, hurtT: 0, state: 'x', hp: 1, maxHp: 1, noBelt: true }; }

// ---------- 技能的画法 ----------
function dkFake(x, y, face, hot) { return { x, y, face, actSerial: -1, state: 'x', actF: 0, maskT: hot ? 1 : 0 }; }
// 一起爆开：几道刀光从不同方向同时划过他，碎片和黑火往外喷
const PASS_A = [-0.5, 0.72, -1.2, 0.08, 1.7, -0.9, 0.36];
function dkBurst(x, y, d, big) {
  const n = big ? 7 : 5, s = big ? 1.22 : 1;
  for (let i = 0; i < n; i++) { const a = PASS_A[i], L = (230 + 90 * uHash(i * 3 + 1)) * s, dy = (uHash(i + 5) - 0.5) * 60, dx = (uHash(i + 9) - 0.5) * 40, lf = 21 + i; fxAdd({ z: 1, life: lf, delay: i * 0.7, draw(c, t) { const g = uOut(t / 2.4), k = clamp(1 - (t - 3) / (lf - 4), 0, 1); dkSlit(c, x + dx, y + dy, a, L * (0.25 + 0.75 * g), (7.5 - i * 0.4) * k * k * dsThin(t) + 0.3, k); } }); }
  fxGlowPop(x, y, 230 * s, RGB.dark, 0.95, 16, 0); dkShards(x, y, big ? 34 : 24, -Math.PI / 2, 3.1, 1.25 * s); dkLances(x, y, d > 0 ? -0.3 : Math.PI + 0.3, 1.5, big ? 9 : 7, 210 * s, 12); fxGroundRing(x, 320 * s, 20, '176,130,255', 0.9); fxSparks(x, y, 26, -Math.PI / 2, 3, { blue: true, sp: 1.1 });
  fxBlast(x + d * 20, y, d > 0 ? -0.25 : Math.PI + 0.25, 300 * s, 30, { tint: 'dark', tall: 1.2 }); fxFloorLight(x, 300, RGB.dark, 0.85, 26);
  dsChips(x, y, big ? 20 : 12, -Math.PI / 2, 3, 1); dsEmbers(x, y, big ? 26 : 14, 190 * s); dsWisps(x + d * 165 * s, y - 85, d > 0 ? -0.6 : Math.PI + 0.6, 150 * s, 13, { delay: 5 }); dsRays(x, y, PASS_A.slice(0, n), 250 * s); dsGrit(x, 210 * s, 18, 1.1);  if (big && game.phase === 'fight') sfx('el_dk');
}
// 千刃：一圈影刀一把一把定住（z 0 在人后面，z 1 在前面），响指一亮，全部往里收成一点再炸开。刀到身前就散成光，不插在人身上
function dkQianFx(F, A) {
  const ser = F.actSerial, o = F.opp, T = A.snap + A.fly, hot = F.maskT > 0, N = lite() ? Math.ceil(A.n * 0.7) : A.n, C = { x: o.x, y: o.y - 118, g: 1 };
  dkPool(() => [C.x], 150, T + 12, { grow: 14 }); fxShade(o.x, GROUND - 180, 560, 0.62, T + 16);
  for (const z of [0, 1]) fxAdd({ z, life: 200, p: 0, step(q, dt) {
    const e = dkFuseOf(F, ser); if (e) { q.p = Math.max(q.p, e.t - 1 - (e.T - T)); if (!e.gone && q.p < T) { C.x = o.x; C.y = o.y - 118; } } else q.p += dt; if (q.p > T + 4) q.dead = true; },
    draw(c, t, q) {
      const p = q.p; if (z === 0) fxGlow(c, C.x, C.y, 230, RGB.dark, 0.34 * clamp(p / 14, 0, 1) * (p < T ? 1 : 0.4));
      for (let i = 0; i < N; i++) {
        const end = T, born = 3 + (i * 7 % N) / N * (A.snap - 11), v = clamp((p - born) / 6, 0, 1); if (v <= 0 || p >= end) continue;
        const an = (i + 0.5) / N * TAU + Math.min(p, A.snap - 6) * 0.006, up = Math.sin(an) < 0.12; if ((z === 0) !== up) continue;
        const go = clamp((p - (end - A.fly)) / A.fly, 0, 1), dep = (Math.sin(an) + 1) / 2, e = uOut(v), back = go > 0 ? 0 : 10 * clamp((p - A.snap + 7) / 7, 0, 1), rr = lerp(1.5, 1, e) * lerp(1, 0.2, go * go) + back / 200;
        const px = C.x + Math.cos(an) * 206 * rr, py = C.y + Math.sin(an) * 150 * rr, dir = Math.atan2(C.y - py, C.x - px), ln = (92 + 40 * dep) * (hot ? 1.12 : 1) * (1 - 0.35 * go), al = e * (go > 0.8 ? 1 - (go - 0.8) * 3 : 1), lit = p >= A.snap;
        if (!lite()) fxGlow(c, px, py, lit ? 66 : 44, RGB.dark, (lit ? 0.6 : 0.34) * al);
        if (go > 0) { c.globalAlpha = 1; dkSlit(c, px - Math.cos(dir) * ln * 0.9, py - Math.sin(dir) * ln * 0.9, dir, 110 * go + 20, 3.4, 0.8 * al); }
        dkFine(c, px - Math.cos(dir) * ln * 0.5, py - Math.sin(dir) * ln * 0.5, dir, ln, { a: al, hot: hot || lit, th: 1.12, flip: Math.cos(dir) < 0, gz: p < A.snap - 9 ? 1.3 : 0.75, gl: go > 0 ? 0 : p < A.snap - 9 ? (p - born - 4) / 7 : (p - A.snap + 9 - i / N * 7) / 5 });
        if (v < 1) dkSlit(c, px, py, dir, ln * 0.7 * (1 - v), 3 * (1 - v), 1 - v);   // 定住那一下，刀身闪一道光
      }
    } });
}
// 引信到点：big = 他还在摆架子，重的一下；不然是他已经接着打了，轻一点
function dkFuseFx(kind, x, y, d, big) { if (kind === 'qian') dkQianHit(x, y - 118, false, big); else { dkBurst(x, y - 128, d, big && kind === 'shun'); if (big && kind === 'shun') dkRingBurst(x, y - 128); if (kind === 'shun') dnCrack(x, y - 128, d > 0 ? -1.05 : -2.09, big ? 250 : 190, 8); } }
function dkSnapFx(F) { const p = fxPt(F, 'hdF'), x = p[0] + F.face * 3, y = p[1] - 8; for (const [a, l] of [[0, 84], [Math.PI / 2, 60], [0.78, 34], [-0.78, 34]]) fxAdd({ z: 1, life: 13, draw(c, t) { const k = 1 - t / 13; dkSlit(c, x, y, a, l * (0.4 + 0.6 * uOut(t / 2)) * (0.4 + 0.6 * k), 4.4 * k + 0.3, k); } }); fxGlowPop(x, y, 96, '214,186,255', 0.95, 11, 0); fxRingPop(x, y, 0, 6, 62, 11, DKL, 3.4, 0, 1); }
function dkQianHit(x, y, big, last) {
  const n = lite() ? 6 : 9, s = (big ? 1.16 : 1) * (last ? 1 : 0.72); for (let i = 0; i < n; i++) { const a = i / n * Math.PI + 0.2, L = (190 + 130 * uHash(i * 3 + 2)) * s; fxAdd({ z: 1, life: 17, delay: (i % 3) * 0.5, draw(c, t) { const g = uOut(t / 2.5), k = clamp(1 - (t - 2) / 14, 0, 1); dkSlit(c, x, y, a, L * (0.3 + 0.7 * g), 7 * k * k * dsThin(t) + 0.3, k); } }); }
  fxGlowPop(x, y, 250 * s, RGB.dark, 1, 15, 0); fxGlowPop(x, y, 110 * s, '226,206,255', 0.9, 8, 0); fxRingPop(x, y, 0, 30, 230 * s, 15, DKL, 6, 0, 1); dkShards(x, y, last ? 34 : 16, -Math.PI / 2, 3.14, 1.3 * s);
  if (last) { dnBits(x, y, 8, 210 * s, 0, Math.PI, { life: 28, delay: 1.5 }); dkLances(x, y, -Math.PI / 2, 3.1, 11, 210 * s, 12); fxGroundRing(x, 330 * s, 20, '176,130,255', 0.9); fxFloorLight(x, 320, RGB.dark, 0.9, 26); fxSparks(x, y, 26, -Math.PI / 2, 3, { blue: true, sp: 1.2 }); }
  dsChips(x, y, last ? 26 : 12, -Math.PI / 2, 3.1, 1.1 * s); dsEmbers(x, y, last ? 28 : 14, 200 * s); dsGrit(x, 220 * s, 18, 1.1); dsRays(x, y, Array.from({ length: n }, (_, i) => i / n * Math.PI + 0.2), 270 * s); if (last) { for (let i = 0; i < 3; i++) dsHair(x, y, i * 1.05 + 0.2, 200, { delay: 7 + i * 2 }); if (big && game.phase === 'fight') sfx('el_dl'); }
}
const dkQianM = A => ({ cues: [[1, F => { fxGather(() => fxPt(F, 'hdF'), 90, 12, A.f0 - 2, DKL); dkRise(F, A.f0 + 12, 1.2); }], [A.f0 - 2, F => dkCut(F, { f0: A.f0 - 2, n: 5, a0: 1.0, a1: -1.5, cx: 8, cy: -130, r: (A.reach + 6) / dkL(F), th: 1.05 })]],
  run(F, M) {
    if (F.hugF < 0) return; const k = F.actF - 1 - F.hugF, o = F.opp; if (!M.m.a) { M.m.a = 1; dkQianFx(F, A); const S = dkSnap(F); for (let i = 0; i < 3; i++) fxAdd({ z: 0, life: 18, delay: i * 2, draw(c, t) { dkShadow(c, S, lerp(F.px, F.hx, (i + 0.5) / 3), GROUND, 1, 0.5 * (1 - t / 18), 0.8); } }); }
    if (k >= A.snap && !M.m.s) { M.m.s = 1; dkSnapFx(F); }
  } });
const hotL = F => F.maskT > 0;
// 地刺：地上先是一条窜过去的影子和一滩影池（躲得掉），时间到刀一把把刺出来
// 地刺的画法在 03r_dark_ink.js
// 影抓、挡反、坠斩的画法在 03s_dark_ink2.js
Object.assign(FXM, {
  dark_s2: dkQianM(QIAN.s),
  dark_d1: { cues: [[2, F => fxGather(() => fxPt(F, 'hdF'), 90, 14, 8, DKL)], [10, F => { const x = F.x + F.face * 52; dkPool(x, 60, 24, { grow: 4 }); fxFloorLight(x, 140, RGB.dark, 0.8, 20); dkShards(x, GROUND - 6, 8, -Math.PI / 2, 1, 0.6); fxGroundRing(x, 120, 13, '170,122,255', 0.8); }]] }
});
// 影子站起来陪着挥刀（横扫、反砍）
function dkRise(F, life, K) { const ser = F.actSerial; let S = null; fxAdd({ z: 0, life, step(q) { if (F.actSerial === ser && F.state === 'action') S = dkSnap(F); }, draw(c, t) { const s = S || (S = dkSnap(F)), up = uOut(t / 7), k = 1 - clamp((t - life + 13) / 13, 0, 1); c.beginPath(); c.rect(s.x - 700, -400, 1400, GROUND + 412); c.clip(); dkShadow(c, s, s.x - s.face * 24, GROUND + 5, (0.5 + (K - 0.5) * up), 0.92 * k); } }); }
// 影子双手举刀当头劈（平A第六下、变身后的反砍）：fall 第几帧开始落，n 落几帧
const DKS_R = 336, DKS_PV = 216;
function dkSlam(F, T) {
  dkPool(() => [F.x - F.face * 10], 128, T.end + 6, { grow: 9 }); const ser = F.actSerial, d = F.face, hot = F.maskT > 0, R = DKS_R * dkL(F), a0 = -2.2, a1 = Math.asin((DKS_PV - 8) / R); let sn = null;
  fxAdd({ z: 0, life: 70, p: 0, S: { sd: 7 }, step(q, dt) { if (F.actSerial === ser && F.state === 'action') { q.p = Math.max(q.p, F.actF); sn = dkSnap(F); } else q.p += dt; if (q.p > T.end) q.dead = true; }, draw(c, t, q) {
    const S = sn || (sn = dkSnap(F)), up = uOut((q.p - T.up) / Math.max(4, T.fall - 2)), k = 1 - clamp((q.p - T.fall - T.n - 8) / 11, 0, 1); c.save(); c.beginPath(); c.rect(S.x - 700, -400, 1400, GROUND + 412); c.clip(); dkShadow(c, S, S.x - d * 30, GROUND + 6, (0.5 + 1.15 * up) * (0.82 + 0.18 * k), 0.94 * k); c.restore();
    const u = clamp((q.p - T.fall) / T.n, 0, 1), h = lerp(a0 - 0.25 * uOut((q.p - 3) / 6), a1, u * u), al = clamp((q.p - 3) / 4, 0, 1) * k, r0 = R * 0.3;
    c.translate(S.x + d * 2, GROUND - DKS_PV); c.scale(d, 1); c.globalAlpha = al; if (q.p > T.fall) { const w = clamp((q.p - T.fall - T.n) / 11, 0, 1); dkMoon(c, 0, R * 1.02, h, lerp(a0, h, 0.9 * w * w), 1, 1 - w * w); } c.globalAlpha = al; dkBlade(c, Math.cos(h) * 26, Math.sin(h) * 26, h, R - 26, { hot, th: 1.18 }); } });
}
// 口罩散掉：影子从脸上掉下来，化进地里
function dkUnmask(F) { const h = headWorld(F), x = F.x; dkPool(x, 110, 34, { grow: 6 }); dkShards(h[0], h[1] + 20, 14, Math.PI / 2, 1.4, 0.7); fxPuff(h[0], h[1] + 16, 7, { rgb: '34,18,58', sp: 1.1, a: 0.55, dir: Math.PI / 2, spread: 0.9 }); fxGlowPop(h[0], h[1], 110, RGB.dark, 0.6, 14, 0); }
// 开场先把要用的贴图换好色，免得第一刀才算
const WARM_DARK = [['strip', 'dark'], ['flame', 'dark'], ['hit', 'dark'], ['ground', 'dark']];
function dkWarm() { if (FX.dkW) return; FX.dkW = true; WARM.q.push(() => { const c = document.createElement('canvas'); c.width = c.height = 1; if (IMG.fx_jump) c.getContext('2d').drawImage(IMG.fx_jump, 0, 0, 1, 1); }, () => dnNebula(), () => dkBladeImg(0), () => dkBladeImg(1), () => dkBladeImg(0, 1), () => dkBladeImg(1, 1), () => dsBladeImg(), () => dkMoonImg(0), () => dkMoonImg(1)); warmAdd(WARM_DARK); }
