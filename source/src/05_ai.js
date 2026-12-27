// ================= 电脑 AI =================
// anti：对空概率  parry：安皇看破概率  jg：完美防御概率  cl：抢招概率（两样都会按早按晚，不是每次都成）  adv：用进阶技的积极程度
const LEVELS = {
  easy: { think: [30, 52], react: 26, block: 0.12, sub: 0.06, skill: 0.22, combo: 0.45, aggr: 0.45, ult: 0.3, dodge: 0.12, cancel: 0, anti: 0.06, parry: 0, jg: 0, cl: 0.01, adv: 0.15 },
  normal: { think: [16, 30], react: 15, block: 0.36, sub: 0.25, skill: 0.42, combo: 0.8, aggr: 0.62, ult: 0.6, dodge: 0.35, cancel: 0.3, dk: -5, anti: 0.28, parry: 0.1, jg: 0.03, cl: 0.05, adv: 0.35 },
  hard: { think: [7, 15], react: 8, block: 0.64, sub: 0.5, skill: 0.6, combo: 1, aggr: 0.78, ult: 0.9, dodge: 0.6, cancel: 0.75, dk: 1, anti: 0.6, parry: 0.25, jg: 0.1, cl: 0.12, adv: 0.55 },
  // 极限（12-27 起）＝以前的「噩梦」：反应更快，而且会动脑子（smart）：看打中没有再决定连不连、第六下打中再接一轮、对手出招落空或被防住就马上反打、奥义只在打中后接
  hell: { think: [2, 6], react: 3, block: 0.94, sub: 0.9, skill: 0.75, combo: 1, aggr: 0.86, ult: 1, dodge: 0.92, cancel: 1, dk: -2, anti: 1, parry: 0.55, jg: 0.3, cl: 0.26, adv: 0.8, smart: true },
  // 旧极限：玩家选不到，只给量强弱的测试用（以后调角色平衡还是看 hard 和 hell_old，跟以前的数字才比得起来）
  hell_old: { think: [4, 9], react: 5, block: 0.78, sub: 0.7, skill: 0.7, combo: 1, aggr: 0.84, ult: 1, dodge: 0.75, cancel: 0.95, dk: -1, anti: 0.85, parry: 0.4, jg: 0.2, cl: 0.18, adv: 0.7 },
  // 噩梦：换成 05b_night.js 的脑子，下面这些旧参数用不到。see 看到对手出招最快第几帧反应；jg 卡得准完美防御的机会；sub 挨打时按得出替身的机会；crack 被防住时接防不住的招的机会；poke 每帧隔着距离出手的机会
  nightmare: { think: [2, 6], react: 3, combo: 1, dodge: 1, anti: 1, adv: 1, smart: true, brain: true, see: 1, jg: 0.95, sub: 1, crack: 0.9, poke: 0.06 }
};
class AI {
  constructor(me, lv) {
    this.me = me; this.L = LEVELS[lv] || LEVELS.normal; this.inp = new Input(); this.plan = null; this.wait = 30; this.threat = null; this.subDone = false; this.brain = this.L.brain ? new Night(this) : null;
    this.aaRoll = null; this.trapSeen = {}; this.stanceSeen = -1; this.ur = -1; this.us = -1; this.tur = 0; me.isAI = true;
    this.near = me.id === 'dark' ? 152 : 92; this.keep = me.id === 'dark' ? 133 : 80;   // 多近开始平A、离多远要跟上去：拿巨刀的人不用贴那么近
  }
  can(k) { const me = this.me, [, sk] = me.skillOf(k); if (me.cd[sk.cdKey || k] > 0) return false; return me.en >= me.costOf(sk, me.id + '_' + me.skillOf(k)[0]); }
  tick() {
    if (this.brain) { this.brain.tick(); return; }
    const me = this.me, op = me.opp, L = this.L, inp = this.inp;
    inp.left = inp.right = inp.down = false;
    if (game.phase !== 'fight') { this.plan = null; return; }
    const dx = op.x - me.x, dist = Math.abs(dx), toward = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right';
    const ulting = op.state === 'action' && op.act && op.act.ult && op.ultLock < 0 && !op.ultMiss;   // 对手的奥义已经出手、还没抓到人
    if (me.state === 'hit' || me.state === 'launched') {
      this.plan = null;
      if (ulting && this.us !== op.ultN) { this.us = op.ultN; if (me.en >= 25 && me.hp > 0 && Math.random() < L.sub * 0.5) inp.press('dash'); return; }   // 正挨着打，对手接奥义：用替身逃
      if (!this.subDone && me.en >= 25 && me.combo >= 2 && me.hp > 0) { this.subDone = true; if (Math.random() < L.sub) inp.press('dash'); }
      return;
    }
    if (NEUTRAL.has(me.state) || me.state === 'air') this.subDone = false;
    const neutral = NEUTRAL.has(me.state);
    this.tur = op.state === 'guard' ? this.tur + 1 : Math.max(0, this.tur - 3);   // 对手已经按住防御多久了
    if (this.ur === op.ultN && ulting && (neutral || me.state === 'air')) { inp[away] = true; this.plan = null; return; }   // 躲奥义：跳起来也会被抓，只能往外走，走出去就抓不到
    if (this.skillCancel(dist)) return;
    // 对空：对手每跳一次只掷一次骰子
    if (op.grounded) this.aaRoll = null;
    else if (neutral) {
      if (this.aaRoll === null) this.aaRoll = Math.random() < L.anti;
      if (this.aaRoll && this.antiAir(dist)) { this.aaRoll = false; this.plan = null; this.wait = 10; return; }
    }
    // 对手摆出看破架势：别往上撞，等它收招
    if (op.state === 'action' && op.act && op.act.parry && op.actF < op.act.parry && this.stanceSeen !== op.actSerial) {
      this.stanceSeen = op.actSerial;
      if (Math.random() < L.dodge) { this.plan = { k: 'idle', t: op.act.parry - op.actF + 2 }; this.threat = null; }
    }
    // 威胁反应
    const th = this.scanThreat(dist);
    if (th) { if (!this.threat || this.threat.id !== th.id) this.threat = { id: th.id, act: th.act, at: FRAME + (th.kind === 'ult' ? rnd(0, 1 + L.react * 0.5) | 0 : L.react + (rnd(0, 6) | 0)), resp: this.chooseResp(th, dist), off: (rnd(-2, 8) | 0) }; }   // off：打算提前几帧按（有时早、有时晚）
    else if (this.threat && FRAME > this.threat.at + 8) this.threat = null;
    if (this.threat && FRAME >= this.threat.at && neutral) {
      const r = this.threat.resp;
      if (r === 'guard') { inp.down = true; this.plan = null; return; }
      if (r === 'jguard') {   // 卡着出手的瞬间才按防御 → 完美防御（AI 只通过按键操作角色，联机测试机器人也用它）
        const A = op.act;
        if (op.state === 'action' && A && op.actName === this.threat.act) { if (op.actF >= (A.eta ? A.eta(op, dist) - 4 : A.hitF || 4) - this.threat.off) inp.down = true; this.plan = null; return; }
      }
      if (r === 'clash') {   // 抢招：看着对方平A快到了才按技能
        const A = op.act; if (op.state === 'action' && A && op.actName === this.threat.act && op.actF >= (A.hitF || 4) - this.threat.off) { const k = this.clashKey(dist); if (k) { if (k[0] === 'd') inp.down = true; inp.press('s' + k[1]); } this.threat.resp = 'done'; this.plan = null; return; }
      }
      if (r === 'parry') {
        // 来不及摆出看破架势（对手这一下马上就打到了）：改成普通防御，别白白露破绽
        const A = op.act;
        if (op.state === 'action' && A && op.actName === this.threat.act && op.actF > (A.hitF || 4) - 3) { this.threat.resp = 'guard'; inp.down = true; this.plan = null; return; }
        inp.down = true; inp.press('s2'); this.threat.resp = 'done'; this.plan = null; return; }
      if (r === 'ultrun') { this.ur = op.ultN; inp[away] = true; if (dist > 440 && dist < 520) inp.press('jump'); this.threat.resp = 'done'; this.plan = null; return; }   // 差一点点就在外面：往后跳比走快
      if (r === 'jump') { inp[away] = true; inp.press('jump'); this.threat.resp = 'done'; this.plan = null; return; }
      if (r === 'back') { inp[away] = true; inp.press('dash'); this.threat.resp = 'done'; this.plan = null; return; }
    }
    if (L.smart && neutral && this.punish(dist, toward)) return;
    if (this.plan) { this.run(this.plan, dist, toward, away); this.avoidTrap(neutral); return; }
    if (--this.wait > 0) return;
    this.think(dist, toward, away);
  }
  // 技能打中后接技能 / 奥义（只按键；每招只掷一次骰子，普通及以上才会）
  skillCancel(dist) {
    const me = this.me, A = me.act, inp = this.inp;
    if (me.state !== 'action' || !A || A.normal || A.ult || me.hitSer !== me.actSerial || !COMBO_ST.has(me.opp.state)) return false;
    if (me.actName === 'dark_s1' && me.gkT > 0) {   // 隔空斩打中了：多半从裂口走过去接平A
      if (this.cxSer !== me.actSerial) { this.cxSer = me.actSerial; this.cx = Math.random() < Math.min(0.95, 0.4 + this.L.cancel * 0.6) ? 's1' : null; }
      if (this.cx !== 's1') return false; this.cx = null; inp.press('s1'); this.plan = { k: 'combo', n: 6 }; return true;
    }
    if (this.cxSer !== me.actSerial) {
      this.cxSer = me.actSerial; this.cx = null;
      if (Math.random() < this.L.cancel * 0.6) {
        const low = GROUND - me.y < 60;
        if (low && me.en >= ULT_COST && dist < 330 && Math.random() < this.L.ult * 0.5) this.cx = 'ult';
        else {
          const list = (low ? (me.id === 'red' ? ['s2', 'd2', 'd3', 's1'] : me.id === 'dark' ? ['s2', 'd1', 's1', 'd3'] : ['s2', 's1', 'd1', 'd3']) : ['a2']).filter(k => this.can(k) && !me.skUsed.has(me.id + '_' + me.skillOf(k)[0]));
          if (list.length) this.cx = list[(Math.random() * list.length) | 0];
        }
      }
    }
    if (!this.cx || me.actF < Math.max(me.hitAt + CANCEL_GAP, cancelAt(A, me))) return false;
    if (this.cx === 'ult') inp.press('ult');
    else { if (this.cx[0] === 'd') inp.down = true; inp.press(this.cx === 'a2' ? 's2' : 's' + this.cx[1]); }
    this.cx = null; return true;
  }
  // 隆帝用升龙炎拳、安皇用雷蝎尾打跳过来的人
  antiAir(dist) {
    const me = this.me, op = me.opp, inp = this.inp, h = GROUND - op.y, front = (op.x - me.x) * me.face > -10;
    if (me.id === 'red') {
      if (this.can('d2') && dist < 150 && h > 40 && op.vy > -7 && front) { inp.down = true; inp.press('s2'); return true; }
    } else if (me.id === 'dark') {   // 地刺从对手脚下往上刺，正好打跳起来的人
      if (this.can('d1') && dist > 90 && dist < 420 && h > 40 && h < 190 && op.vy > 0 && front) { inp.down = true; inp.press('s1'); return true; }
    } else if (me.bulkT > 0) {   // 变身后：擎天上勾
      if (this.can('d1') && dist < 160 && h > 40 && op.vy > -7 && front) { inp.down = true; inp.press('s1'); return true; }
    } else if (this.can('d1') && dist > 50 && dist < 250 && h > 50 && op.vy > -9 && front) { inp.down = true; inp.press('s1'); return true; }
    return false;
  }
  // 走路时前面有火焰地雷：大概率跳过去
  avoidTrap(neutral) {
    const me = this.me, inp = this.inp;
    if (!neutral || !me.grounded || !(inp.left || inp.right)) return;
    const dir = inp.right ? 1 : -1;
    for (const e of game.ents) {
      if (!(e instanceof FireMine) || e.owner !== me.opp || e.dead || e.t < 8) continue;
      const d = (e.x - me.x) * dir, R = MINE.half + MINE.body;   // 碰到边就炸：离边还有几步就得跳；离得太近跳不过去就停下
      if (d > R && d < R + 46) {
        if (this.trapSeen[e.id] === undefined) this.trapSeen[e.id] = Math.random() < this.L.dodge + 0.3;
        if (this.trapSeen[e.id]) { if (d > R + 6) inp.press('jump'); else inp.left = inp.right = false; this.plan = null; }
        return;
      }
    }
  }
  chooseResp(th, dist) {
    const L = this.L, r = Math.random(), me = this.me, op = me.opp;
    if (th.kind === 'ult') return r < L.dodge ? 'ultrun' : 'none';   // 奥义防不住、跳也躲不掉：特写一放完就往外走
    const g = this.resp0(th, dist, r); return g === 'guard' && me.gst < GRD.low && Math.random() < L.dodge ? 'jump' : g;   // 防守体力快没了：改成跳开，不硬撑到破防
  }
  resp0(th, dist, r) {
    const L = this.L, me = this.me, op = me.opp;
    if (th.kind === 'tele') return 'none';
    if (th.unblock) { if (th.kind === 'grab') return Math.random() < L.jg ? 'jguard' : r < L.dodge ? 'jump' : 'none'; return r < L.dodge ? 'back' : 'none'; }
    if (th.kind === 'melee' && !th.far) {
      if (me.id !== 'red' && dist < 200 && this.can('d2') && r < L.parry) return 'parry';
      if (Math.random() < L.jg) return 'jguard';
      if (op.act && op.act.normal && !op.act.n6 && dist < 230 && Math.random() < L.cl && this.clashKey(dist)) return 'clash';
    }
    if (th.far) return r < L.block ? 'guard' : r < L.block + L.dodge * 0.6 ? 'jump' : 'none';   // 隔空斩：裂口会跟着人走，走开没用；防住，或看准时机跳起来
    if (th.kind === 'proj') return r < L.block ? 'guard' : (r < L.block + L.dodge * 0.4 ? 'jump' : 'none');
    return r < L.block ? 'guard' : 'none';
  }
  clashKey(dist) { const L = (this.me.id === 'gold' ? ['s1', 's2'] : ['s2', 's1']).filter(k => this.can(k)); return dist < 230 && L[0] || null; }
  scanThreat(dist) {
    const op = this.me.opp;
    if (op.state === 'ultwait' || (op.state === 'action' && op.act && op.act.ult && op.ultLock < 0 && !op.ultMiss)) return { id: 'u' + op.ultN, kind: 'ult', unblock: true };
    if (op.state === 'action' && op.act && op.act.threat) {
      const t = op.act.threat;
      if (dist <= t.range && op.actF < op.act.dur - 4) return { id: 'a' + op.actSerial + op.actName, act: op.actName, kind: t.kind, unblock: t.unblock, far: t.far && dist > 230 };
    }
    for (const e of game.ents) {
      if (e.owner === op && e.threat && !e.dead && e.threat.range > 0) {
        const ed = (this.me.x - e.x) * sgn(e.vx || 1);
        if (ed > -60 && ed < e.threat.range) return { id: 'e' + e.id, kind: e.threat.kind };
      }
    }
    return null;
  }
  think(dist, toward, away) {
    const me = this.me, op = me.opp, L = this.L, R = Math.random;
    this.wait = (rnd(L.think[0], L.think[1]) | 0) + (me.id === 'dark' ? L.dk || 0 : 0);   // dk：电脑玩第三个人时多想（少想）几帧，每个难度才和另外两个差不多强；平A 不叠影痕以后重新量过
    if (op.state === 'down' || op.state === 'getup' || op.state === 'ko' || op.inv > 8) {
      // 对手倒地：隆帝趁机在他起身的位置放蛋地雷
      if (me.id === 'red' && me.boxT <= 0 && op.state === 'down' && dist > 150 && dist < 300 && this.can('d1') && R() < L.adv && !this.myTrap()) { this.plan = { k: 'press', a: 's1', down: true }; return; }
      if (dist > 300) this.plan = { k: 'walk', dir: toward, t: 20 };
      else if (dist < 120 && R() < 0.5) this.plan = { k: 'walk', dir: away, t: 14 };
      else this.plan = { k: 'idle', t: 12 };
      return;
    }
    if (op.stagT > 6 && op.state === 'hit' && R() < L.combo) { const k = this.clashKey(dist); if (k) { this.plan = { k: 'press', a: 's' + k[1] }; return; } }   // 对手被弹开愣着：放技能一定接得上
    if (op.state === 'whiff' && dist < 210 && R() < L.combo) { this.plan = { k: 'combo', n: 6 }; return; }   // 对手打空了站着收招：上去打
    if (op.state === 'stun' || (op.state === 'hit' && op.hitstun > 14)) {
      if (me.en >= ULT_COST && R() < L.ult) { this.plan = { k: 'press', a: 'ult' }; return; }
      this.plan = { k: 'combo', n: R() < L.combo ? (R() < 0.6 ? 6 : 3) : 2 }; return;
    }
    if (me.en >= ULT_COST && !L.smart && R() < L.ult * 0.3) { this.plan = { k: 'press', a: 'ult' }; return; }
    if (this.tur > 45 && R() < L.aggr) { this.plan = this.crack(dist, toward); return; }   // 对手一直按着防御：专门去破他
    const saving = me.en >= ULT_COST - 30 && me.en < ULT_COST && R() < 0.7;
    if (!saving && R() < L.skill) { const s = this.pickSkill(dist); if (s) { this.plan = { k: 'press', a: 's' + s[1], down: s[0] === 'd' }; return; } }
    const r = R();
    if (dist > 260) {
      if (r < L.aggr * 0.6) this.plan = { k: 'walk', dir: toward, t: (rnd(18, 40) | 0) };
      else if (r < L.aggr) this.plan = { k: 'dashin' };
      else if (r < L.aggr + 0.15) this.plan = { k: 'jumpin' };
      else this.plan = { k: 'idle', t: 18 };
    } else if (dist > 105) {
      if (r < L.aggr * 0.45) this.plan = { k: 'dashin' };
      else if (r < L.aggr) this.plan = { k: 'combo', n: R() < L.combo ? (R() < 0.6 ? 6 : 3) : 2 };
      else if (r < L.aggr + 0.12) this.plan = { k: 'jumpin' };
      else if (r < 0.9) this.plan = { k: 'walk', dir: away, t: 14 };
      else this.plan = { k: 'guard', t: 20 };
    } else {
      if (r < L.aggr) this.plan = { k: 'combo', n: R() < L.combo ? (R() < 0.6 ? 6 : 3) : 2 };
      else if (r < L.aggr + 0.12) this.plan = { k: 'guard', t: 18 };
      else if (r < L.aggr + 0.22) this.plan = { k: 'jumpback' };
      else this.plan = { k: 'backdash' };
    }
  }
  // 对付一直按着防御的人：有气就放奥义，不然用防不住的招，再不然贴上去打满六下，把他的体力打光
  crack(dist, toward) {
    const me = this.me, L = this.L, R = Math.random, K = { red: me.boxT > 0 ? [['s3', 0, 150]] : [], gold: me.bulkT > 0 ? [['s2', 0, 95]] : [['s2', 60, 350]], dark: [['d3', 100, me.maskT > 0 ? 480 : 380]] }[me.id];
    if (me.en >= ULT_COST && dist < 420 && R() < L.ult) return { k: 'press', a: 'ult' };
    for (const [k, a, b] of K) if (dist > a && dist < b && this.can(k) && R() < 0.6) return { k: 'press', a: 's' + k[1], down: k[0] === 'd' };
    return dist > 260 ? { k: 'walk', dir: toward, t: 16 } : { k: 'combo', n: 6 };
  }
  // ---------- 噩梦专用（只按键） ----------
  // 对手出招落空、被防住还在收招，或者刚落地 / 起身后站着发呆：马上冲上去打
  punish(dist, toward) {
    const me = this.me, op = me.opp, A = op.act;
    if (this.plan && this.plan.k === 'combo') return false;
    let open = false;
    if (op.state === 'action' && A && !A.ult && op.actName !== 'dash' && !A.parry) {
      const left = A.dur - op.actF, active = op.actF > (A.hitF || 4) + 3;
      if (active && left >= 10 && op.hitSer !== op.actSerial && dist < 150) open = true;
    }
    if (op.state === 'stun' || (op.state === 'whiff' && dist < 210) || (op.state === 'hit' && op.hitstun > 10)) open = true;
    if (!open) return false;
    if (this.punSer === op.actSerial + op.state) return false;
    this.punSer = op.actSerial + op.state;
    if (me.en >= ULT_COST && dist < 260 && (op.state === 'stun' || op.state === 'action')) { this.plan = null; this.inp.press('ult'); this.wait = 6; return true; }
    this.plan = { k: 'combo', n: 6 }; this.threat = null;
    return false;
  }
  // 连段：看打中没有再按下一下；被防住就停手防御；第六下打中再按一下接第二轮，最后接奥义或技能
  smartCombo(p, dist, toward) {
    const me = this.me, op = me.opp, inp = this.inp, A = me.act;
    if (!p.started) {
      if (dist > this.near) { inp[toward] = true; if (p.f > 40) this.plan = null; return; }
      p.started = FRAME; inp.press('atk'); p.lastSer = -1; return;
    }
    if (dist > this.keep && me.grounded) inp[toward] = true;
    if (me.actName === 'dark_s1w' || me.actName === 'dark_s1') { p.started = FRAME; p.i = 0; if (me.actName === 'dark_s1w') inp.press('atk'); return; }   // 正从裂口走出来：先按好平A
    if (me.state !== 'action' || !A) { if (FRAME - p.started > 12) this.plan = null; return; }
    if (!A.normal) { this.plan = null; return; }
    const hit = me.hitSer === me.actSerial, blocked = op.state === 'guard' && op.blockstun > 0;
    if (blocked && !hit && this.tur < 25 && op.gst > GRD.low) { this.plan = { k: 'guard', t: 10 }; return; }   // 被防住：别硬按，收手防反击
    if (p.lastSer === me.actSerial) return;
    if (A.n6) {
      // 第六下：打中了先接一轮（每段连招只能弹一次），弹过了就接奥义 / 技能收尾
      if (!hit) { if (me.actF > 16) this.plan = null; return; }
      if (!op.n6Pop) { if (me.id !== 'red' || me.actF >= 6) { p.lastSer = me.actSerial; inp.press('atk'); } return; }
      p.lastSer = me.actSerial;
      const k = this.finisher(); if (k) { if (k[0] === 'd') inp.down = true; inp.press(k === 'ult' ? 'ult' : 's' + k[1]); }
      return;
    }
    if (A.next && me.actF >= A.chain - 2) {
      if (!hit && me.actF > A.chain + 2) { this.plan = null; return; }   // 前几下都打空了：别把整套白送出去
      p.lastSer = me.actSerial; inp.press('atk');
    }
  }
  finisher() {
    const me = this.me;
    if (me.en >= ULT_COST) return 'ult';
    const list = (me.id === 'red' ? (me.boxT > 0 ? ['s2', 's3', 's1', 'd3'] : ['s2', 'd2', 's1', 'd3']) : me.id === 'dark' ? ['s2', 's1', 'd1'] : (me.bulkT > 0 ? ['s2', 's1', 's3', 'd3'] : ['s1', 's2', 'd3', 'd1'])).filter(k => this.can(k));
    return list[0] || null;
  }
  myTrap() { for (const e of game.ents) if (e instanceof FireMine && e.owner === this.me && !e.dead) return e; return null; }
  pickSkill(dist) {
    const me = this.me, op = me.opp, opts = [], L = this.L, adv = () => Math.random() < L.adv;
    const can = k => this.can(k);
    if (me.id === 'red' && me.boxT > 0) {   // 拳王附身中：刺拳 / 连打 / 勾拳 / 摇闪
      if (can('s1') && dist > 120 && dist < 430) opts.push('s1');
      if (can('s2') && dist < 320 && dist > 60) opts.push('s2', 's2');
      if (can('s3') && dist < 150) opts.push('s3');
      if (can('d1') && dist > 100 && dist < 240 && adv()) opts.push('d1');
      if (can('d3') && dist > 90 && dist < 290 && adv()) opts.push('d3');   // 风火轮
    } else if (me.id === 'red') {
      if (can('s1') && dist > 230) opts.push('s1');
      if (can('s2') && dist < 380 && dist > 60) opts.push('s2');
      if (can('s3') && (dist > 220 || me.hp < op.hp)) opts.push('s3', 's3');   // 拳王附身
      if (can('d1') && dist > 200 && dist < 520 && !this.myTrap() && adv()) opts.push('d1');
      if (can('d3') && dist > 90 && dist < 290 && adv()) opts.push('d3');   // 风火轮
    } else if (me.id === 'dark') {   // 近身两招、影抓拉过来、地刺打远处
      const m = me.maskT > 0;
      if (can('s1') && (m ? dist < 260 : dist > 260)) opts.push('s1', 's1');   // 没戴口罩：隔空斩，站远了才用（近了太慢）
      if (can('s2') && dist < (m ? 420 : 180)) opts.push('s2', 's2');   // 戴口罩：背身斩够得远
      if (can('s3') && (m ? dist > 140 && dist < 560 && op.grounded : dist > 180 || me.hp < op.hp)) opts.push('s3', 's3', 's3', 's3');   // 戴口罩：影牢
      if (can('d1') && dist > (m ? 240 : 180) && dist < (m ? 700 : 520) && op.grounded) opts.push('d1');
      if (can('d3') && dist > 150 && dist < (m ? 480 : 380) && op.grounded && adv()) opts.push('d3', 'd3');
    } else if (me.bulkT > 0) {   // 爆衣变身中：冲撞 / 背摔 / 震地
      if (can('s1') && dist > 140 && dist < 420) opts.push('s1');
      if (can('s2') && dist < 150 && op.grounded) opts.push('s2', 's2');
      if (can('s3') && dist > 200 && op.grounded) opts.push('s3');
      if (can('d3') && dist > 130 && dist < 350 && adv()) opts.push('d3');   // 皮带飞膝
    } else {
      if (can('s1') && dist < 520 && dist > 60 && op.grounded) opts.push('s1');   // 雷鲨：远近都行，对手在天上就咬不到
      if (can('s2') && dist > 110 && dist < 350 && op.grounded) opts.push('s2');
      if (can('s3') && (dist > 220 || me.hp < op.hp)) opts.push('s3', 's3');   // 爆衣变身
      if (can('d1') && dist > 60 && dist < 240 && adv()) opts.push('d1');   // 雷蝎尾
      if (can('d3') && dist > 130 && dist < 350 && adv()) opts.push('d3');   // 皮带飞膝
    }
    return opts.length ? opts[(Math.random() * opts.length) | 0] : null;
  }
  run(p, dist, toward, away) {
    const me = this.me, inp = this.inp;
    p.f = (p.f || 0) + 1;
    switch (p.k) {
      case 'walk': inp[p.dir] = true; if (p.f >= p.t) this.plan = null; break;
      case 'idle': if (p.f >= p.t) this.plan = null; break;
      case 'guard': inp.down = true; if (p.f >= p.t || me.gst < GRD.low) this.plan = null; break;
      case 'press': if (p.down) inp.down = true; inp.press(p.a); this.plan = null; this.wait = 8; break;
      case 'dashin': inp[toward] = true; if (p.f === 1) inp.press('dash'); if (p.f > 14) this.plan = { k: 'combo', n: Math.random() < this.L.combo ? (Math.random() < 0.6 ? 6 : 3) : 2 }; break;
      case 'backdash': inp[away] = true; if (p.f === 1) inp.press('dash'); if (p.f > 16) this.plan = null; break;
      case 'jumpin':
        inp[toward] = true; if (p.f === 1) inp.press('jump');
        if (p.f >= 8 && !p.att && me.state === 'air') {
          // 空中技：隆帝远一点斜踢下去，安皇在头顶时砸下去
          const a2 = this.can('a2') && (me.id === 'red' ? dist > 110 && dist < 320 : me.id === 'dark' ? (me.maskT > 0 ? dist > 40 && dist < 280 : dist > 30 && dist < 170) : me.bulkT > 0 ? dist > 60 && dist < 240 : dist < 90);
          if (a2 && p.a2 === undefined) p.a2 = Math.random() < this.L.adv;
          if (a2 && p.a2) { inp.press('s2'); p.att = true; }
          else if (dist < 160) { inp.press('atk'); p.att = true; }
        }
        if (p.f > 45 || (p.f > 6 && me.grounded)) this.plan = dist < 120 ? { k: 'combo', n: 2 } : null;
        break;
      case 'jumpback': inp[away] = true; if (p.f === 1) inp.press('jump'); if (p.f > 30) this.plan = null; break;
      case 'combo': {
        if (this.L.smart) { this.smartCombo(p, dist, toward); break; }
        if (!p.started) {
          if (dist > this.near) { inp[toward] = true; if (p.f > 50) this.plan = null; return; }
          p.started = FRAME; p.i = 0;
        }
        const el = FRAME - p.started, times = N_TIMES[me.id];   // 平A 六段：按各自的节奏一下一下按
        if (dist > this.keep && me.grounded) inp[toward] = true;   // 平A 不会自己往前冲：对手被打退了就按住前进跟上去
        if (p.i < p.n && el >= times[p.i]) { inp.press('atk'); p.i++; }
        if (p.i >= p.n && !p.fin) {
          p.fin = true;
          if (Math.random() < this.L.cancel && (me.en < ULT_COST - 30 || me.en >= ULT_COST)) {
            // 连段收尾：隆帝连拳 / 升龙炎拳，安皇雷鲨 / 皮带鞭
            const list = me.id === 'red' ? ['s2', 'd2'] : ['s2', 's1'];   // 暗：千刃 / 隔空斩
            const s = list[(Math.random() * list.length) | 0];
            if (this.can(s)) p.ender = s;
          }
        }
        if (p.fin && p.ender && el >= times[p.n - 1] + 8) { if (p.ender[0] === 'd') inp.down = true; inp.press('s' + p.ender[1]); p.ender = null; }
        if (el > Math.max(46, times[p.n - 1] + 26)) this.plan = null;
        break;
      }
    }
  }
}

// ================= 训练场假人 =================
// 和 AI 一样只通过按键操作角色。stand 站着挨打，guard 一直按住防御，jump 原地跳来跳去，poke 走到跟前、每 1.5 秒出一下平A（练抢招和完美防御的时机），cpu 交给普通难度电脑还手
const DUMMY_MODES = ['stand', 'guard', 'jump', 'poke', 'cpu'];
class Dummy {
  constructor(me, mode) {
    this.me = me; this.own = new Input(); this.ai = new AI(me, 'normal'); this.setMode(mode); me.isAI = true;
  }
  setMode(m) { this.mode = DUMMY_MODES.includes(m) ? m : 'stand'; this.own.clear(); this.ai.inp.clear(); this.ai.plan = null; this.ai.threat = null; }
  get inp() { return this.mode === 'cpu' ? this.ai.inp : this.own; }
  tick() {
    if (this.mode === 'cpu') { this.ai.tick(); return; }
    const inp = this.own; inp.left = inp.right = false;
    if (this.mode === 'guard') { const me = this.me; if (me.blockstun > 0 || me.state === 'stun') this.rest = 90; else if (this.rest > 0) this.rest--; if (me.gst < 20 && !this.rest) this.lax = 1; else if (me.gst >= GRD.max || me.opp.state === 'action') this.lax = 0; }   // 没人打他时自己歇一歇，不会傻站着把自己按到破防；有人打就一直防到破
    inp.down = this.mode === 'guard' && !this.lax && game.phase === 'fight';
    if (this.mode === 'jump' && game.phase === 'fight' && this.me.grounded && NEUTRAL.has(this.me.state) && FRAME % 50 === 0) inp.press('jump');
    if (this.mode === 'poke' && game.phase === 'fight' && NEUTRAL.has(this.me.state)) { const me = this.me, dx = me.opp.x - me.x, d = Math.abs(dx), near = me.id === 'dark' ? 133 : me.id === 'red' ? 130 : 105; if (d > near + 6) inp[dx > 0 ? 'right' : 'left'] = true; else if (FRAME % 90 === 0) inp.press('atk'); }
  }
}
