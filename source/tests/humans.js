// 模拟真人的几种打法（只按键，跟电脑一样的规矩），用来量电脑难度。真人看到东西要过一会儿才反应得过来：对手的样子都是 LAG 帧以前的（约 0.23 秒；LAG=8 node … 可以量反应特别快的人），看见了也不一定按得出来
// 用法：const { HUMANS, Human } = require('./humans.js')(ND, ev);  game.ai1 = new Human(game.p1, 'mash')
module.exports = function (ND, ev) {
  const LAG = +(process.env.LAG || 14), Input = ev('Input'), GROUND = ev('GROUND'), ULT = ev('ULT_COST'), g = ND.game, R = Math.random, pick = a => a[(R() * a.length) | 0];
  const FREE = new Set(['idle', 'walk', 'guard', 'land']), HURT = new Set(['hit', 'launched', 'stun']);
  const HUMANS = {
    mash: '一直平A', link: '平A接技能', skill: '乱放技能', camp: '远处攒奥义', jump: '跳着打', wait: '等空招再打', guard: '一直防守', ult: '奥义确认', pro: '高手（全都会）'
  };
  class Human {
    constructor(me, style) { this.me = me; this.style = style; this.inp = new Input(); this.see = []; this.f = 0; this.t = 0; this.do = null; this.ser = -1; this.hold = 0; this.sub = 0; me.isAI = true; }
    can(k) { const me = this.me, [n, sk] = me.skillOf(k); return !(me.cd[sk.cdKey || k] > 0) && me.en >= me.costOf(sk, me.id + '_' + n); }
    sk(k) { this.inp.down = k[0] === 'd'; this.inp.press('s' + k[1]); }
    list(d) {   // 这个距离放得出、打得到的技能（真人也知道自己的招大概多远）
      const id = this.me.id, m = this.me.boxT > 0 || this.me.bulkT > 0 || this.me.maskT > 0, T = {
        red: m ? { s1: 420, s2: 300, s3: 150, d1: 230, d3: 280 } : { s1: 900, s2: 380, d1: 400, d3: 290, d2: 90 },
        gold: m ? { s1: 400, s2: 140, s3: 600, d1: 110, d3: 340 } : { s1: 520, s2: 340, d1: 250, d3: 340 },
        dark: m ? { s1: 240, s2: 420, s3: 560, d1: 640, d3: 460 } : { s1: 1200, s2: 180, d1: 500, d3: 370 } }[id] || { s1: 300, s2: 300, d3: 300 };
      return Object.keys(T).filter(k => d < T[k] && this.can(k));
    }
    tick() {
      const me = this.me, op = me.opp, inp = this.inp, S = this.style; inp.left = inp.right = inp.down = false; this.f++;
      this.see.push({ st: op.state, n: op.actName, f: op.actF, s: op.actSerial, y: op.y, u: !!(op.act && op.act.ult && op.ultLock < 0 && !op.ultMiss), par: !!(op.act && op.act.parry) }); if (this.see.length > LAG) this.see.shift();
      if (g.phase !== 'fight') { this.do = null; this.see.length = 0; return; }
      const o = this.see[0], dx = op.x - me.x, d = Math.abs(dx), to = dx > 0 ? 'right' : 'left', off = dx > 0 ? 'left' : 'right', near = me.id === 'dark' ? 170 : me.id === 'gold' ? 130 : 150, pro = S === 'pro' || S === 'ult';
      // 挨打：高手会用替身（反应过来以后）
      if (me.state === 'hit' || me.state === 'launched') { this.do = null; this.sub++; if (this.sub === LAG && me.en >= 25 && R() < (pro ? 0.75 : S === 'mash' || S === 'skill' ? 0.25 : 0.45)) inp.press('dash'); return; }
      this.sub = 0;
      const hit = me.state === 'action' && me.hitSer === me.actSerial && HURT.has(op.state), sinceHit = hit ? this.f - (this.hitF = this.hs === me.actSerial ? this.hitF : (this.hs = me.actSerial, this.f)) : 0;
      // 正在出招：各种打法的连招习惯
      if (me.state === 'action' && me.act && !me.act.ult) {
        if (S === 'skill') { if (this.f % 9 === 0) { const l = this.list(d); if (l.length && R() < 0.7) this.sk(pick(l)); else inp.press('atk'); } return; }
        if (S === 'mash') { if (this.f % 6 === 0) inp.press('atk'); return; }
        if (hit && this.ser !== me.actSerial && sinceHit >= 5) {
          this.ser = me.actSerial;
          if (me.en >= ULT && (pro ? (me.act.n6 || op.combo >= 5) : S === 'link' && me.act.n6 && R() < 0.6)) { inp.press('ult'); return; }
          if (!me.act.normal || me.act.n6 || R() < (pro ? 0.3 : 0.2)) { const l = this.list(Math.min(d, 90)); if (l.length && R() < (pro ? 0.8 : 0.6)) { this.sk(pick(l)); return; } }
          inp.press('atk'); return;
        }
        if (me.act.normal && !hit && this.f % 8 === 0 && R() < (pro ? 0.25 : 0.55)) inp.press('atk');
        return;
      }
      if (me.state === 'air') {
        inp[to] = d > 60; if (o.u) { inp[to] = false; inp[off] = true; return; }
        if (!this.air && me.vy > -4 && d < 260) { this.air = 1; if (this.can('a2') && R() < 0.55) inp.press('s2'); else if (d < 150) inp.press('atk'); else this.air = 0; } return;
      }
      this.air = 0; if (!FREE.has(me.state)) return;
      // 看见奥义放出来：往外跑（高手有变身的话用变身躲）
      if (o.u) { if (pro && this.can('s3') && !(me.boxT > 0 || me.bulkT > 0 || me.maskT > 0) && R() < 0.1) this.sk('s3'); inp[off] = true; return; }
      if (--this.hold > 0) { if (this.do) this.do(); return; } this.do = null;
      const open = o.st === 'whiff' || o.st === 'stun' || (o.st === 'action' && o.n && !o.par && o.f > ((ND.ACT[o.n] || {}).hitF || 6) + 4 && op.state === 'action' && op.landT < op.actT), atk = o.st === 'action' && !!o.n && !open && !o.par;
      const close = () => { if (d > near) { inp[to] = true; return false; } return true; }, act = (n, f) => { this.hold = n; this.do = f; f(); };
      if (R() < 0.02 && this.can('s3') && !(me.boxT > 0 || me.bulkT > 0 || me.maskT > 0) && d > 230 && S !== 'mash' && S !== 'guard') { this.sk('s3'); return; }
      switch (S) {
        case 'mash': if (close() && this.f % 5 === 0) inp.press('atk'); return;
        case 'skill': { const l = this.list(d); if (l.length && R() < 0.12) this.sk(pick(l)); else if (me.en >= ULT && d < 420 && R() < 0.05) inp.press('ult'); else if (close() && this.f % 8 === 0) inp.press('atk'); return; }
        case 'link': if (atk && R() < 0.5) return act(14, () => { inp.down = true; }); if (d > near && d < 400 && R() < 0.012) { const l = this.list(d); if (l.length) { this.sk(pick(l)); return; } } if (close() && R() < 0.3) inp.press('atk'); return;
        case 'camp':
          if (me.en >= ULT) { if (d < 400) { if (R() < 0.12) inp.press('ult'); } else inp[to] = true; return; }
          if (atk && d < 330) return act(16, () => { inp.down = true; });
          if (d < 330) { if (R() < 0.04) inp.press('jump'); inp[off] = true; if (d < near && R() < 0.1) inp.press('atk'); return; }
          if (R() < 0.02) { const l = this.list(d); if (l.length) this.sk(pick(l)); } return;
        case 'jump': if (d < 420 && R() < 0.1) { inp[to] = true; inp.press('jump'); return; } if (close() && R() < 0.2) inp.press('atk'); return;
        case 'guard': if (open && d < near + 20 && R() < 0.4) { inp.press('atk'); return; } if (me.gst < 30) return act(50, () => { inp[off] = true; }); if (d < 420 || atk) { inp.down = true; return; } inp[to] = true; return;
        case 'wait': case 'ult': case 'pro':
          if (me.en >= ULT && (S === 'ult' ? d < 380 && (open ? R() < 0.5 : R() < 0.03) : S === 'pro' && open && d < 380 && R() < 0.4)) { inp.press('ult'); return; }
          if (open && d < 330) { if (d > near + 10) { const l = this.list(d); if (l.length && R() < 0.3) { this.sk(pick(l)); return; } } if (close()) inp.press('atk'); return; }
          if (atk && d < 420 && R() < (S === 'ult' ? 0.4 : 0.6)) return act(12, () => { inp.down = true; });
          if (S === 'wait') { if (d < 210) inp[off] = true; else if (d > 270) inp[to] = true; if (d < near && R() < 0.05) inp.press('atk'); return; }
          if (d > near && d < 420 && R() < 0.02) { const l = this.list(d); if (l.length) { this.sk(pick(l)); return; } } if (R() < 0.006) return act(1, () => { inp[to] = true; inp.press('jump'); });
          if (S === 'pro' && R() < 0.015) return act(22, () => { inp[off] = true; }); if (close() && R() < 0.2) inp.press('atk'); return;
      }
    }
  }
  return { HUMANS, Human };
};
