// ================= 电脑 AI =================
const LEVELS = {
  easy: { think: [30, 52], react: 26, block: 0.12, sub: 0.06, skill: 0.22, combo: 0.45, aggr: 0.45, ult: 0.3, dodge: 0.12, cancel: 0 },
  normal: { think: [16, 30], react: 15, block: 0.36, sub: 0.25, skill: 0.42, combo: 0.8, aggr: 0.62, ult: 0.6, dodge: 0.35, cancel: 0.3 },
  hard: { think: [7, 15], react: 8, block: 0.64, sub: 0.5, skill: 0.6, combo: 1, aggr: 0.78, ult: 0.9, dodge: 0.6, cancel: 0.75 }
};
class AI {
  constructor(me, lv) { this.me = me; this.L = LEVELS[lv] || LEVELS.normal; this.inp = new Input(); this.plan = null; this.wait = 30; this.threat = null; this.subDone = false; me.isAI = true; }
  tick() {
    const me = this.me, op = me.opp, L = this.L, inp = this.inp;
    inp.left = inp.right = inp.down = false;
    if (game.phase !== 'fight') { this.plan = null; return; }
    const dx = op.x - me.x, dist = Math.abs(dx), toward = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right';
    if (me.state === 'hit' || me.state === 'launched') {
      this.plan = null;
      if (!this.subDone && me.en >= 25 && me.combo >= 2 && me.hp > 0) { this.subDone = true; if (Math.random() < L.sub) inp.press('dash'); }
      return;
    }
    if (NEUTRAL.has(me.state) || me.state === 'air') this.subDone = false;
    const neutral = NEUTRAL.has(me.state);
    // 威胁反应
    const th = this.scanThreat(dist);
    if (th) { if (!this.threat || this.threat.id !== th.id) this.threat = { id: th.id, at: FRAME + L.react + (rnd(0, 6) | 0), resp: this.chooseResp(th) }; }
    else if (this.threat && FRAME > this.threat.at + 8) this.threat = null;
    if (this.threat && FRAME >= this.threat.at && neutral) {
      const r = this.threat.resp;
      if (r === 'guard') { inp.down = true; this.plan = null; return; }
      if (r === 'jump') { inp[away] = true; inp.press('jump'); this.threat.resp = 'done'; this.plan = null; return; }
      if (r === 'back') { inp[away] = true; inp.press('dash'); this.threat.resp = 'done'; this.plan = null; return; }
    }
    if (this.plan) { this.run(this.plan, dist, toward, away); return; }
    if (--this.wait > 0) return;
    this.think(dist, toward, away);
  }
  chooseResp(th) {
    const L = this.L, r = Math.random();
    if (th.kind === 'tele') return 'none';
    if (th.unblock) { if (th.kind === 'grab') return r < L.dodge ? 'jump' : 'none'; return r < L.dodge ? 'back' : 'none'; }
    if (th.kind === 'proj') return r < L.block ? 'guard' : (r < L.block + L.dodge * 0.4 ? 'jump' : 'none');
    return r < L.block ? 'guard' : 'none';
  }
  scanThreat(dist) {
    const op = this.me.opp;
    if (op.state === 'action' && op.act && op.act.threat) {
      const t = op.act.threat;
      if (dist <= t.range && op.actF < op.act.dur - 4) return { id: 'a' + op.actSerial + op.actName, kind: t.kind, unblock: t.unblock };
    }
    if (op.state === 'ultwait') return { id: 'u' + op.actSerial, kind: 'proj' };
    for (const e of game.ents) {
      if (e.owner === op && e.threat && !e.dead) {
        const ed = (this.me.x - e.x) * sgn(e.vx || 1);
        if (ed > -60 && ed < e.threat.range) return { id: 'e' + e.id, kind: e.threat.kind };
      }
    }
    return null;
  }
  think(dist, toward, away) {
    const me = this.me, op = me.opp, L = this.L, R = Math.random;
    this.wait = rnd(L.think[0], L.think[1]) | 0;
    const can = k => me.cd[k] <= 0 && me.en >= me.ch.skills[k].cost;
    if (op.state === 'down' || op.state === 'getup' || op.state === 'ko' || op.inv > 8) {
      if (dist > 300) this.plan = { k: 'walk', dir: toward, t: 20 };
      else if (dist < 120 && R() < 0.5) this.plan = { k: 'walk', dir: away, t: 14 };
      else this.plan = { k: 'idle', t: 12 };
      return;
    }
    if (op.state === 'stun' || (op.state === 'hit' && op.hitstun > 14)) {
      if (me.en >= 100 && R() < L.ult) { this.plan = { k: 'press', a: 'ult' }; return; }
      this.plan = { k: 'combo', n: R() < L.combo ? 3 : 2 }; return;
    }
    if (me.en >= 100 && R() < L.ult * 0.3) { this.plan = { k: 'press', a: 'ult' }; return; }
    const saving = me.en >= 70 && me.en < 100 && R() < 0.7;
    if (!saving && R() < L.skill) { const s = this.pickSkill(dist, can); if (s) { this.plan = { k: 'press', a: s }; return; } }
    const r = R();
    if (dist > 260) {
      if (r < L.aggr * 0.6) this.plan = { k: 'walk', dir: toward, t: (rnd(18, 40) | 0) };
      else if (r < L.aggr) this.plan = { k: 'dashin' };
      else if (r < L.aggr + 0.15) this.plan = { k: 'jumpin' };
      else this.plan = { k: 'idle', t: 18 };
    } else if (dist > 105) {
      if (r < L.aggr * 0.45) this.plan = { k: 'dashin' };
      else if (r < L.aggr) this.plan = { k: 'combo', n: R() < L.combo ? 3 : 2 };
      else if (r < L.aggr + 0.12) this.plan = { k: 'jumpin' };
      else if (r < 0.9) this.plan = { k: 'walk', dir: away, t: 14 };
      else this.plan = { k: 'guard', t: 20 };
    } else {
      if (r < L.aggr) this.plan = { k: 'combo', n: R() < L.combo ? 3 : 2 };
      else if (r < L.aggr + 0.12) this.plan = { k: 'guard', t: 18 };
      else if (r < L.aggr + 0.22) this.plan = { k: 'jumpback' };
      else this.plan = { k: 'backdash' };
    }
  }
  pickSkill(dist, can) {
    const me = this.me, opts = [];
    if (me.id === 'red') {
      if (can('s1') && dist > 230) opts.push('s1');
      if (can('s2') && dist < 380 && dist > 60) opts.push('s2');
      if (can('s3') && dist < 300 && me.opp.grounded) opts.push('s3');
    } else {
      if (can('s1') && dist > 180 && me.opp.grounded) opts.push('s1');
      if (can('s2') && dist > 110 && dist < 350 && me.opp.grounded) opts.push('s2');
      if (can('s3') && dist > 160) opts.push('s3');
    }
    return opts.length ? opts[(Math.random() * opts.length) | 0] : null;
  }
  run(p, dist, toward, away) {
    const me = this.me, inp = this.inp;
    p.f = (p.f || 0) + 1;
    switch (p.k) {
      case 'walk': inp[p.dir] = true; if (p.f >= p.t) this.plan = null; break;
      case 'idle': if (p.f >= p.t) this.plan = null; break;
      case 'guard': inp.down = true; if (p.f >= p.t) this.plan = null; break;
      case 'press': inp.press(p.a); this.plan = null; this.wait = 8; break;
      case 'dashin': inp[toward] = true; if (p.f === 1) inp.press('dash'); if (p.f > 14) this.plan = { k: 'combo', n: Math.random() < this.L.combo ? 3 : 2 }; break;
      case 'backdash': inp[away] = true; if (p.f === 1) inp.press('dash'); if (p.f > 16) this.plan = null; break;
      case 'jumpin':
        inp[toward] = true; if (p.f === 1) inp.press('jump');
        if (p.f >= 8 && dist < 160 && !p.att) { inp.press('atk'); p.att = true; }
        if (p.f > 45 || (p.f > 6 && me.grounded)) this.plan = dist < 120 ? { k: 'combo', n: 2 } : null;
        break;
      case 'jumpback': inp[away] = true; if (p.f === 1) inp.press('jump'); if (p.f > 30) this.plan = null; break;
      case 'combo': {
        if (!p.started) {
          if (dist > 92) { inp[toward] = true; if (p.f > 50) this.plan = null; return; }
          p.started = FRAME; p.i = 0;
        }
        const el = FRAME - p.started, times = [0, 9, 20];
        if (p.i < p.n && el >= times[p.i]) { inp.press('atk'); p.i++; }
        if (p.i >= p.n && !p.fin) {
          p.fin = true;
          if (Math.random() < this.L.cancel && (me.en < 70 || me.en >= 100)) { const s = me.id === 'red' ? 's2' : (Math.random() < 0.5 ? 's2' : 's1'); if (me.cd[s] <= 0 && me.en >= me.ch.skills[s].cost) p.ender = s; }
        }
        if (p.fin && p.ender && el >= times[p.n - 1] + 8) { inp.press(p.ender); p.ender = null; }
        if (el > 46) this.plan = null;
        break;
      }
    }
  }
}
