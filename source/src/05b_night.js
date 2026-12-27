// ================= 最强电脑「噩梦」的脑子（只按键，和真人一样的规矩：不加血、不加伤害、不加气、不改冷却） =================
// 05_ai.js 的 AI 看到难度带 brain 就把每一帧交给这里。每帧从上到下问一遍，前面的先算：
//   正在挨打 → 替身；对手放奥义 → 变身无敌 / 走出去 / 对着放一起打空；自己正打着人 → 按最疼的顺序接下去；
//   对手的招快打到了 → 卡着完美防御 / 抢招 / 看破 / 防；对手有破绽 → 挑够得着、来得及的最疼一招；都没有 → 压上去，进到刚好够得着就出手
// 加新角色：在 NIGHT 里加一行（下面写了每一格是什么），在 MOVES 里写他每一招第几帧打到、打多远。没写也能打，只是只会平A、防守和奥义

// 每一招：[第几帧打到人, 这个帧数最远打到多远, 再远每帧往前多少, 最远多远, 到第几帧为止还打得到, 特点]
//   特点：u 防不住（要躲、要抢先）；e 打人的是飞出去的东西（碰撞看 game.ents）；i 起手无敌；a 会硬吃一下；j 完美防御也弹得开的抓
const MOVES = {
  red_s1: [11, 90, 14, 1000, 11, 'e'], red_s2: [10, 150, 8.2, 440, 45], red_d2: [2, 100, 99, 100, 13, 'i'], red_d3: [9, 145, 10, 430, 36], red_a2: [7, 120, 12, 340, 30],
  red_b1: [3, 120, 17, 520, 4, 'e'], red_b2: [8, 150, 8, 350, 43], red_b3: [13, 215, 99, 215, 17, 'u'], red_bd1: [17, 300, 99, 300, 21, 'i'], red_ba2: [7, 130, 12, 340, 30],
  gold_s1: [11, 125, 16, 600, 44], gold_s2: [10, 140, 58, 400, 16, 'u'], gold_d1: [13, 290, 99, 290, 17], gold_d2c: [2, 140, 60, 420, 8, 'u'], gold_d3: [9, 130, 60, 400, 14], gold_a2: [8, 90, 99, 160, 40],
  gold_m1: [6, 105, 13, 360, 26, 'a'], gold_m2: [7, 110, 9, 165, 14, 'u'], gold_m3: [14, 130, 11, 900, 14, 'e'], gold_md1: [3, 130, 99, 130, 13, 'i'], gold_md2c: [3, 145, 99, 180, 8, 'u'], gold_ma2: [8, 130, 10, 280, 40],
  dark_s1: [32, 1300, 99, 1300, 36], dark_s2: [8, 240, 99, 240, 11], dark_d1: [27, 520, 99, 520, 10, 'e'], dark_d2: [27, 320, 99, 320, 30], dark_d2c: [5, 330, 99, 330, 9, 'u'], dark_d3: [18, 150, 52, 420, 30, 'uj'], dark_a2: [9, 130, 6, 220, 40],
  dark_k1: [8, 290, 13, 330, 12], dark_k2: [17, 470, 99, 470, 22], dark_k3: [27, 600, 99, 600, 10, 'e'], dark_kd1: [11, 130, 27, 760, 11, 'e'], dark_kd2c: [11, 330, 99, 330, 15, 'u'], dark_kd3: [15, 150, 66, 520, 27, 'uj'], dark_ka2: [14, 180, 10, 320, 50]
};
// 每个角色：[平时, 变身后]。reach 平A 第一下够得着多远；chain 连招开头按这个顺序接技能（越往后伤害打折越多，疼的放前面）；late 第二轮平A里再插的；
//   poke 隔着一段距离也能出手的 [键, 最近, 最远]；crack 对手防住平A时接的防不住的招；anti 打跳起来的；stand 防+I 是架势（被打就反击）
const NIGHT = {
  red: [{ reach: 205, chain: ['s1', 's2', 'd3'], late: [], crack: ['s2'], poke: [['s2', 200, 330], ['d3', 200, 330]], anti: 'd2', far: 's1' },
    { reach: 205, chain: ['s1', 's3', 'd3', 's2', 'd1'], late: ['s1'], crack: ['s3', 's2'], poke: [['d1', 205, 290], ['s1', 205, 480], ['d3', 205, 330]], anti: 'd2', far: 's1' }],
  gold: [{ reach: 172, chain: ['d1', 's1', 'd3'], late: ['s2'], crack: ['s2'], poke: [['s2', 150, 390], ['d3', 170, 390], ['d1', 170, 275]], anti: 'd1', far: 's1', stand: 1 },
    { reach: 172, chain: ['s1', 's3', 's2', 'd1'], late: ['d3'], crack: ['s2'], poke: [['s1', 170, 340], ['d3', 170, 390]], anti: 'd1', far: 's3', stand: 1 }],
  dark: [{ reach: 222, chain: ['d1', 's2', 's1'], late: ['d3'], first: 'n', crack: ['d3'], poke: [['s2', 200, 240], ['d3', 220, 400]], anti: 'd1', far: 's1', stand: 1 },
    { reach: 235, chain: ['s2', 's3', 'd1', 's1'], late: ['d3'], crack: ['d3'], poke: [['s1', 220, 300], ['s2', 220, 460], ['d3', 220, 500]], anti: 'd1', far: 'd1', stand: 1 }]
};
const NIGHT_ANY = [{ reach: 160, chain: ['s1', 's2', 'd1', 'd3'], late: [], crack: [], poke: [], anti: null, far: 's1' }];
const NIGHT_UP = ['boxT', 'bulkT', 'maskT'], isUp = F => NIGHT_UP.some(k => F[k] > 0);   // 变身中（哪个计时在走）
const L_BAIT = 5;   // 对手还有气用替身时，连招前几下只用收招快的平A
const ULT_SURE = 400;   // 这个距离以内放奥义，往外跳也来不及

class Night {
  constructor(ai) { this.ai = ai; this.me = ai.me; this.inp = ai.inp; this.L = ai.L; this.pressed = -1; this.jgAt = -99; this.hs = null; this.th = null; this.rest = 0; this.mix = 0; this.hold = 0; this.ph = 0; }
  get up() { return isUp(this.me); }
  get kit() { const K = NIGHT[this.me.id] || NIGHT_ANY; return K[this.up && K[1] ? 1 : 0]; }
  can(k) { return !!this.me.ch.skills[k] && this.ai.can(k); }
  cost(k) { const me = this.me, [n, sk] = me.skillOf(k); return me.costOf(sk, me.id + '_' + n); }
  sk(k) { if (k[0] === 'd') this.inp.down = true; this.inp.press(k === 'a2' ? 's2' : 's' + k[1]); }
  go(k) { if (k === 'n') this.inp.press('atk'); else if (k === 'ult') this.inp.press('ult'); else this.sk(k); }
  mv(k) { return MOVES[this.me.id + '_' + this.me.skillOf(k)[0]]; }
  // 自己这一招现在按下去，第几帧打到这么远的人（够不着是 999）
  hitAt(k, d) { if (k === 'n') return d <= this.kit.reach ? (ACT[this.me.id + '_n1'] || { hitF: 4 }).hitF + 1 : 999; const m = this.mv(k); return !m || d > m[3] - 15 ? 999 : m[0] + 1 + Math.max(0, d - m[1]) / m[2]; }
  // 对手还有几帧才能动（0 = 随时能动）
  left() {
    const o = this.me.opp, A = o.act;
    if (o.state === 'whiff') return o.whN - o.st;
    if (o.state === 'stun') return o.stunT;
    if (o.state === 'hit') return o.hitstun;
    if (o.state === 'land') return JUMP.land - o.st;
    if (o.state === 'guard') return 0;
    if (o.state !== 'action' || !A) return 0;
    if (A.ult) return o.ultMiss ? (o.id === 'dark' ? 52 : 44) - o.actF : 0;
    const pen = o.landT < o.actT && o.hitSer !== o.actSerial ? A.normal ? Math.max(MISS.least, MISS.norm - A.dur) : A.threat ? MISS.skill : 0 : 0;
    if (A.landEnd || A.air) return o.landF >= 0 ? 12 - (o.actF - o.landF) : 0;
    if (o.landF >= 0 && (o.actName === 'red_d2' || o.actName === 'gold_md1')) return Math.max(0, 14 - (o.actF - o.landF));
    if (A.normal && A.next && !pen) return Math.max(0, A.chain - o.actF);
    return Math.max(0, A.dur - o.actF + pen);
  }
  // 对手的招还有几帧打到我：{ t 几帧, u 防不住, j 能弹开的抓, n 平A }；没有威胁是 null
  danger(d) {
    const me = this.me, o = me.opp, A = o.act; let r = null;
    const put = (t, x) => { if (!r || t < r.t) r = Object.assign({ t: Math.max(0, t) }, x); };
    if (o.state === 'action' && A && !A.ult && A !== ACT.dash && o.actF >= this.L.see && (o.x - me.x) * o.face < 40) {
      const id = 'a' + o.actSerial;
      if (A.normal) { const far = (A.threat ? A.threat.range : 150) + 22; if (o.actF <= (A.hitF || 4) + 2 && !(o.hitSer === o.actSerial) && d < (A.n6 && o.id !== 'dark' ? 190 : far)) put((A.hitF || 4) - o.actF, { id, n: !A.n6 && !A.air }); else if (A.air && d < far + 40 && !o.hitIds.size) put(0, { id });
        else if (A.next && o.actF <= A.chain + 1 && d < 230 && !(o.hitSer === o.actSerial)) put(Math.max(1, A.chain - o.actF) + (ACT[A.next].hitF || 4), { id, soft: 1 }); }   // 这一下过去了，他多半接着按下一下：先别伸手
      else {
        const m = MOVES[o.actName], S = m && m[5] || '';
        if (m) { if (!S.includes('e') && o.actF <= m[4] && d <= m[3] + 30 && !(o.landF >= 0)) put(o.actName === 'gold_s1' ? (o.shF >= 0 ? 99 : Math.max(m[0] - o.actF, (Math.abs(o.shX - me.x) - 85) / 16)) : o.actName === 'dark_d3' || o.actName === 'dark_kd3' ? A.eta(o, d) - o.actF : Math.max(m[0] - o.actF, (d - m[1]) / m[2]), { id, u: S.includes('u'), j: S.includes('j') }); }
        else if (A.threat && A.threat.range > 0 && d < A.threat.range && o.actF < A.dur - 6 && o.hitSer !== o.actSerial) put((A.hitF || 8) - o.actF, { id, u: A.threat.unblock });
      }
    }
    for (const e of game.ents) {
      if (e.owner !== o || e.dead || !e.threat) continue;
      const dx = (me.x - e.x) * sgn(e.vx || 1), id = 'e' + e.id;
      if (e.threat.range > 0 && e.vx) { if (dx > -50 && dx < 620) put((dx - 62) / Math.abs(e.vx), { id, far: 1 }); }
      else if (e instanceof ShadeSpike && !e.done && Math.abs(e.x - me.x) < 100 && e.t <= SP_T + 5) put(SP_T - e.t, { id, far: 1 });
      else if (e instanceof ShadeCage && !e.got && !e.cut && Math.abs(e.x - me.x) < LAO.r + 10 && e.t <= LAO.rise + 4) put(LAO.rise - e.t, { id, far: 1 });
      else if (e instanceof DkFuse || e instanceof OwnShade) { /* 已经打中以后的那一下，躲不了 */ }
      else if (typeof ShadeEcho !== 'undefined' && e instanceof ShadeEcho) put(4, { id });
    }
    return r;
  }
  tick() {
    const me = this.me, o = me.opp, inp = this.inp, L = this.L; inp.left = inp.right = inp.down = false; this.ph++;
    if (game.phase !== 'fight') return;
    const dx = o.x - me.x, d = Math.abs(dx), to = dx > 0 ? 'right' : 'left', off = dx > 0 ? 'left' : 'right';
    const free = NEUTRAL.has(me.state), ulting = o.state === 'action' && o.act && o.act.ult && o.ultLock < 0 && !o.ultMiss;
    // 1. 正在挨打：对手连得下去就用替身跑掉（看清楚一下再按）
    if (me.state === 'hit' || me.state === 'launched') {
      if (this.hs !== me.combo && (this.hs = me.combo, true)) this.esc = Math.random() < L.sub;
      const more = o.state === 'action' && o.act && !(o.act.n6 && o.hitSer === o.actSerial && me.n6Pop);
      if (me.en >= 25 && me.stagT <= 0 && (ulting || me.combo >= 2 && more && this.esc)) inp.press('dash'); return;
    }
    this.hs = null;
    // 2. 对手放奥义（特写放完、还没抓到人）
    if (ulting && (free || me.state === 'air')) { this.dodge(d, off); return; }
    // 3. 自己正打着人
    if (me.state === 'action') { this.follow(d, to); return; }
    if (me.state === 'air') { this.air(d, to, off); return; }
    if (!free) return;
    if (comboOn(me) && this.pick(d, true)) return;
    // 4. 对手的招快到了
    const T = this.danger(d);
    if (T && !T.soft && this.defend(T, d, off)) return;
    // 5. 破绽
    const lf = this.left();
    if (this.punish(lf, T ? T.t : 999, d, to)) return;
    // 6. 压上去
    this.press(d, to, off, T ? T.t : 999); this.ai.avoidTrap(true);
  }
  // 躲奥义：变身蓄力全程无敌 → 直接变；离得远 → 往外跳；有 75 气 → 对着放，两边都抓不到人
  dodge(d, off) {
    const me = this.me, inp = this.inp, f = me.opp.actF;
    inp[off] = true; if (f < 1 + this.L.see) return;
    if (d < 560 && me.grounded) {
      if (!this.up && this.can('s3')) { this.sk('s3'); return; }
      const room = (off === 'left' ? me.x - ARENA_L : ARENA_R - me.x) - 90;
      if ((d < 470 || room < 60) && me.en >= ULT_COST && f < 8) { inp.press('ult'); return; }
    }
  }
  // 接下一下：一招只接一次。平时从最疼的技能接起，再平A 六下、弹起来再一轮，最后奥义
  follow(d, to) {
    const me = this.me, o = me.opp, A = me.act, inp = this.inp;
    if (!A || A.ult) return;
    if (me.actName === 'dark_s1w' && this.pressed !== me.actSerial) { this.pressed = me.actSerial; inp.press('atk'); return; }
    if (A.normal && d > this.kit.reach - 60 && o.state !== 'guard') inp[to] = true;
    const hit = me.hitSer === me.actSerial, done = this.pressed === me.actSerial;
    if (done) return;
    if (hit && COMBO_ST.has(o.state) || hit && o.state === 'held') {
      if (A.n6 && !o.n6Pop) { if (me.actF >= 6) { this.pressed = me.actSerial; inp.press('atk'); } return; }
      this.pressed = me.actSerial; const k = this.next(d); if (k) this.go(k); return;
    }
    // 被防住：防不住的招马上接上去；他体力快没了就一直打到破防；不然收手，等他还手
    if (A.normal && me.hitConfirm && o.state === 'guard' && o.blockstun > 0) {
      this.pressed = me.actSerial;
      for (const k of this.kit.crack) if (this.can(k) && this.hitAt(k, d) < 60 && Math.random() < this.L.crack) { this.sk(k); return; }
      if (me.en >= ULT_COST && this.ultOk(d) && Math.random() < 0.6) { inp.press('ult'); return; }
      if (A.next && (o.gst < 55 || Math.random() < 0.35)) inp.press('atk'); else inp.down = true;
    }
  }
  next(d) {
    const me = this.me, o = me.opp, K = this.kit, long = FRAME - o.cbF, low = GROUND - me.y < 60;
    if (me.actName === 'dark_s1' && me.gkT > 0 && d > 190) return 's1';
    if (me.en >= ULT_COST && low && (long > COMBO_LONG - 26 || o.n6Pop && me.act && (me.act.n6 || !me.act.normal && !K.late.some(k => this.can(k))) || o.hp < 470) && this.ultIn()) return 'ult';
    if (K.first === 'n' && o.combo <= 0) return 'n';
    if (o.en >= 25 && L_BAIT > o.combo && me.act && me.act.normal && !me.act.n6) return 'n';   // 他还有气用替身：头几下只用收招快的平A，他一跑掉我马上能防、能追，不会卡在大招里
    const ready = k => this.can(k) && !me.skUsed.has(me.id + '_' + me.skillOf(k)[0]) && (me.en < 58 || me.en - this.cost(k) >= ULT_COST - 12 || me.en < ULT_COST && me.en - this.cost(k) < 40 || o.hp < 260);
    if (low && long < COMBO_LONG) { for (const k of K.chain) if (ready(k)) return k; if (o.n6Pop) for (const k of K.late) if (ready(k)) return k; }
    if (me.act && me.act.n6) { for (const k of [...K.late, ...K.chain, ...K.poke.map(p => p[0])]) if (this.can(k) && !me.skUsed.has(me.id + '_' + me.skillOf(k)[0])) return k; return null; }
    return 'n';
  }
  // 连招里放奥义：对手还有气用替身的话会跑掉，留着等他站着的时候放
  ultIn() { const o = this.me.opp; return o.en < 25 || o.hp < 300 && Math.random() < 0.5; }
  // 站着放奥义：够近、他正好没有无敌、也没有变身可以躲
  ultOk(d) {
    const me = this.me, o = me.opp; if (me.en < ULT_COST || game.cutin || d > ULT_SURE || o.inv > 0 || o.state === 'down' || o.state === 'getup' || o.hp <= 0) return false;
    if (o.state === 'action' && o.act && (o.act.ult && !o.ultMiss || o.actName === o.id + '_s3' && !isUp(o))) return false;
    const tf = o.ch.skills.s3 && !(o.cd.tf > 0) && o.en >= o.ch.skills.s3.cost && !isUp(o);
    if (o.en >= ULT_COST && NEUTRAL.has(o.state) && this.mix % 3) return false;
    return !tf || this.left() > 22 || o.state === 'air';
  }
  air(d, to, off) {
    const me = this.me, o = me.opp, inp = this.inp;
    if (this.airSer === me.landAt + me.actSerial) { inp[to] = d > 90; return; }
    const lf = this.left(), m = MOVES[me.id + '_' + me.skillOf('a2')[0]]; inp[to] = d > 100;
    if (this.can('a2') && m && d < m[3] - 40 && (lf > 8 || comboOn(me)) && me.y < GROUND - 60) { this.airSer = me.landAt + me.actSerial; inp.press('s2'); return; }
    if (d < 110 && me.vy > 2 && GROUND - me.y < 120 && (lf > 2 || o.state === 'idle')) { this.airSer = me.landAt + me.actSerial; inp.press('atk'); }
  }
  // 防守：T.t 帧以后打到
  defend(T, d, off) {
    const me = this.me, o = me.opp, inp = this.inp, L = this.L;
    if (!this.th || this.th.id !== T.id) this.th = { id: T.id, ok: Math.random() < L.jg, lead: 1 + (Math.random() * 6 | 0), r: Math.random() };
    const H = this.th, K = this.kit;
    // 我这边更快：在他打到之前先打中他
    if (!T.far && o.state === 'action' && o.grounded && !(o.inv > 0) && T.t > 4 && !(MOVES[o.actName] && /[ai]/.test(MOVES[o.actName][5] || '')) && this.hitAt('n', d) + 1 < T.t) { inp.press('atk'); return true; }
    if (T.t > 9) return false;
    const jg = me.jgLock <= 0 || me.state === 'guard' && me.jgWin > 0;
    if (H.ok && jg && (!T.u || T.j)) { if (T.t <= H.lead || me.state === 'guard') inp.down = true; else if (T.t > H.lead + 3) return false; return true; }
    if (K.stand && this.can('d2') && T.t >= 2 && T.t < 9 && (T.u || !jg)) { this.sk('d2'); return true; }
    if (T.n && me.clLock <= 0 && T.t < 7) { const k = K.chain.concat(['s1', 's2']).find(k => this.can(k) && isAtk(ACT[me.id + '_' + me.skillOf(k)[0]])); if (k) { this.sk(k); return true; } }
    if (T.u) { if (T.j) { inp.press('jump'); return true; } if (this.hitAt('n', d) <= T.t + 1) { inp.press('atk'); return true; } inp[off] = true; if (d > 330 || H.r < 0.5) inp.press('jump'); return true; }
    if (me.gst > GRD.low || T.t < 3) { inp.down = true; return true; }
    if (this.hitAt('n', d) < 99 && T.t > 2) { inp.press('atk'); return true; }
    inp.down = true; return true;
  }
  // 破绽：lf 帧以内打得到的，挑最疼的开头；差一点点就先走近
  punish(lf, lim, d, to) {
    const me = this.me, o = me.opp, K = this.kit;
    if (lf <= 1 || o.inv > lf || o.state === 'action' && o.act && o.act.parry && o.actF <= o.act.parry + 1) return false;
    if (o.state === 'action' && o.act && !o.act.ult) { const m = MOVES[o.actName]; if (m && o.actF <= m[4] && !(m[5] || '').includes('e') || o.act.normal && o.actF <= o.act.hitF + 2) return false; }
    if (this.ultOk(d) && lf > 8 && (o.en >= 25 || o.state !== 'hit' && o.state !== 'stun')) { this.inp.press('ult'); return true; }
    if ((K.first === 'n' || o.en >= 25 && L_BAIT > 0) && this.hitAt('n', d) <= Math.min(lf, lim)) { this.inp.press('atk'); return true; }
    const max = Math.min(lf + (o.state === 'hit' && o.stagT > 0 ? 30 : 0), lim), opts = [...K.chain, ...K.poke.map(p => p[0])];
    if (o.y > GROUND - 40) for (const k of opts) if (this.can(k) && this.hitAt(k, d) <= max) { this.sk(k); return true; }
    if (this.hitAt('n', d) <= max) { this.inp.press('atk'); return true; }
    if (lf > 6 && (d - K.reach) / (4.8 * me.spd) + 5 < max) { this.inp[to] = true; return true; }
    return false;
  }
  // 对手刚被打飞还没落地、自己已经能动：接着打
  pick(d) { const me = this.me, o = me.opp; if (o.state === 'down') { const k = this.kit.chain.concat(this.kit.late).find(k => this.can(k) && !me.skUsed.has(me.id + '_' + me.skillOf(k)[0]) && this.hitAt(k, d) < 26); if (!k) return false; this.sk(k); return true; }
    const k = this.next(d); if (!k) return false; if (k === 'n' && (d > this.kit.reach + 60 || me.n6Hit)) return false; this.go(k); return true; }
  press(d, to, off, lim) {
    const me = this.me, o = me.opp, inp = this.inp, K = this.kit, L = this.L, R = Math.random;
    if (this.ph % 20 === 0) this.mix = (R() * 60) | 0;
    const down = o.state === 'down' || o.state === 'getup', tfOk = !this.up && me.ch.skills.s3 && this.can('s3');
    // 变身：趁他倒地或离得远。他快攒满奥义时先留着，用来躲
    if (tfOk && (down && o.st < 12 || d > 420) && lim > 60 && (o.en < 50 || me.en >= 90) && me.en < ULT_COST) { this.sk('s3'); return; }
    if (down) {
      if (me.id === 'red' && !this.up && o.state === 'down' && d > 60 && d < 260 && this.can('d1') && !this.ai.myTrap() && me.en < 60) { if (Math.abs(d - 130) < 40) { this.sk('d1'); return; } inp[d > 130 ? to : off] = true; return; }
      if (d > K.reach + 10) inp[to] = true; else if (d < K.reach - 30) inp[off] = true; return;
    }
    if (this.ultOk(d) && (o.state !== 'idle' || R() < 0.12)) { inp.press('ult'); return; }
    // 跳起来的：先打下来
    if (!o.grounded) {
      const h = GROUND - o.y, k = K.anti;
      if (k && this.can(k) && h > 40 && o.inv <= 0) { const t = this.hitAt(k, d); if (t < 999 && (me.id !== 'dark' || o.vy > 0)) { this.sk(k); return; } }
      if (d < 150 && o.vy > 0) { if (d < 90) inp[off] = true; return; }
    }
    if (o.act && o.act.parry && o.actF <= o.act.parry) { if (d < K.reach + 20) inp[off] = true; return; }
    // 他一直按着防御：用防不住的
    if (o.state === 'guard' && o.st > 10) { for (const k of K.crack) if (this.can(k) && this.hitAt(k, d) < 60) { this.sk(k); return; } }
    if (this.rest > 0) { this.rest--; if (d < K.reach + 30) inp[off] = true; return; }
    const pk = K.poke.filter(p => d > p[1] && d < p[2] - 10 && this.can(p[0]) && this.hitAt(p[0], d) < lim && (me.en - this.cost(p[0]) > 0));
    if (pk.length && o.grounded && R() < L.poke) { this.sk(pk[(R() * pk.length) | 0][0]); return; }
    if (d > 430 && K.far && this.can(K.far) && this.hitAt(K.far, d) < 999 && R() < 0.02 && me.en < 60) { this.sk(K.far); return; }
    // 他的第一下比我快、又够得着我：不跟他抢平A，站到他够不着的边上再出手，或者用技能的抢招硬吃他那一下
    const his = (NIGHT[o.id] || NIGHT_ANY)[0].reach, slow = (ACT[me.id + '_n1'] || {}).hitF > (ACT[o.id + '_n1'] || {}).hitF && o.state !== 'guard';
    if (o.state === 'air' || o.state === 'land' && o.inv > 0) { if (d < 150) inp[off] = true; return; }
    if (o.state === 'action' && o.act && !o.act.parry && (this.left() < 6 || o.actF <= 1) && d < 260) { if (slow && d < his + 8) inp[off] = true; return; }   // 他刚出手、还没看清是什么：先别伸手
    if (slow && d < his + 8) {
      if (me.clLock <= 0 && lim > 12) { const k = K.chain.find(k => this.can(k) && this.hitAt(k, d) <= 12); if (k && R() < 0.25) { this.sk(k); return; } }
      this.hold = 14; inp[off] = true; return;
    }
    if (slow && this.hold > 0) { this.hold--; if (d < K.reach - 4 && this.hitAt('n', d) < lim && o.inv <= 3 && R() < 0.3) inp.press('atk'); return; }   // 刚退到边上：站一下再决定，不来回抖
    if (d > K.reach - 12) { inp[to] = true; return; }
    if (this.hitAt('n', d) < lim && o.inv <= 3) { if (!NEUTRAL.has(o.state) || R() < 0.5) inp.press('atk'); return; }   // 不每次都踩着同一帧出手
    inp[to] = d > 100;
  }
}
