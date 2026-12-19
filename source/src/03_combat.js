// ================= 粒子特效 =================
function part(o) {
  const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 30, size: 4, col: '#fff', type: 'dot', grav: 0, drag: 0.96, glow: false, rot: 0, vr: 0, grow: 0 }, o);
  p.max = p.life; game.parts.push(p); return p;
}
function burst(x, y, n, o) {
  for (let i = 0; i < n; i++) {
    const a = o.ang !== undefined ? o.ang + rnd(-o.spread, o.spread) : rnd(TAU), sp = rnd(o.smin || 2, o.smax || 8);
    part(Object.assign({}, o, { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(o.lmin || 12, o.lmax || 26) | 0, size: rnd(o.zmin || 2, o.zmax || 5) }));
  }
}
function fireAt(x, y, n = 3, s = 1) {
  for (let i = 0; i < n; i++) part({ x: x + rnd(-8, 8) * s, y: y + rnd(-8, 8) * s, vx: rnd(-1.5, 1.5) * s, vy: rnd(-3.5, -0.5) * s, life: rnd(14, 28) | 0, size: rnd(6, 13) * s, type: 'fire', glow: true, drag: 0.94 });
}
function sparkAt(x, y, n = 3, col = '#ffe680') {
  burst(x, y, n, { type: 'spark', col, glow: true, smin: 4, smax: 11, lmin: 6, lmax: 14, zmin: 1.5, zmax: 3 });
}
function boltFx(x1, y1, x2, y2, col = '#fff6b0', life = 10, w = 3) {
  part({ type: 'bolt', x: x1, y: y1, x2, y2, col, life, size: w, glow: true, drag: 1 });
}
function dust(x, y, n = 5, dir = 0) {
  for (let i = 0; i < n; i++) part({ x: x + rnd(-10, 10), y: y - rnd(0, 6), vx: rnd(-2, 2) + dir * rnd(1, 3), vy: rnd(-2, -0.3), life: rnd(16, 28) | 0, size: rnd(5, 10), type: 'smoke', col: 'rgba(210,200,190,', grow: 0.5, drag: 0.92 });
}
function poofAt(x, y, n = 18) {
  for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(1, 5); part({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: rnd(22, 40) | 0, size: rnd(12, 24), type: 'smoke', col: 'rgba(240,240,245,', grow: 0.8, drag: 0.9 }); }
}
function hitFx(x, y, kind, heavy) {
  part({ x, y, type: 'ring', col: kind === 'block' ? '#8fd8ff' : '#fff', life: heavy ? 16 : 11, size: heavy ? 18 : 12, grow: heavy ? 6 : 4.5, glow: true });
  part({ x, y, type: 'flash', col: kind === 'red' ? '255,140,60' : kind === 'gold' ? '255,230,120' : kind === 'block' ? '120,200,255' : '255,255,255', life: 8, size: heavy ? 110 : 70, glow: true });
  sparkAt(x, y, heavy ? 14 : 8, kind === 'block' ? '#bfeaff' : '#fff2a8');
  if (kind === 'red') fireAt(x, y, heavy ? 12 : 6, heavy ? 1.4 : 1);
  if (kind === 'gold') { for (let i = 0; i < (heavy ? 5 : 3); i++) { const a = rnd(TAU), r = rnd(30, 70); boltFx(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, '#fff3a0', 8, 2.5); } sparkAt(x, y, 5, '#8fe3ff'); }
  if (kind === 'egg') { burst(x, y, 16, { type: 'dot', col: '#ffc21a', grav: 0.4, smin: 2, smax: 8, lmin: 20, lmax: 36, zmin: 3, zmax: 7 }); burst(x, y, 10, { type: 'dot', col: '#fffdf0', grav: 0.4, smin: 2, smax: 7, lmin: 18, lmax: 30, zmin: 4, zmax: 8 }); }
  if (kind === 'flash') { part({ x, y, type: 'flash', col: '255,255,255', life: 18, size: 220, glow: true }); }
}
function popText(x, y, text, col = '#fff', size = 26, life = 40) {
  part({ x, y, vy: -1.6, type: 'text', text, col, size, life, drag: 0.97 });
}
function updateParts() {
  const ps = game.parts;
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i];
    p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= p.drag; p.vy *= p.drag; p.rot += p.vr; p.life--;
    if (p.life <= 0) ps.splice(i, 1);
  }
  if (ps.length > 700) ps.splice(0, ps.length - 700);
}
function drawParts(ctx) {
  for (const p of game.parts) {
    const k = p.life / p.max;
    ctx.globalCompositeOperation = p.glow ? 'lighter' : 'source-over';
    switch (p.type) {
      case 'dot': ctx.globalAlpha = Math.min(1, k * 1.5); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * k), 0, TAU); ctx.fill(); break;
      case 'spark': ctx.globalAlpha = k; ctx.strokeStyle = p.col; ctx.lineWidth = p.size; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); ctx.stroke(); break;
      case 'ring': ctx.globalAlpha = k; ctx.strokeStyle = p.col; ctx.lineWidth = 4 * k + 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.size + (p.max - p.life) * p.grow, 0, TAU); ctx.stroke(); break;
      case 'flash': { ctx.globalAlpha = k; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size); g.addColorStop(0, `rgba(${p.col},0.9)`); g.addColorStop(1, `rgba(${p.col},0)`); ctx.fillStyle = g; ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); break; }
      case 'fire': { ctx.globalAlpha = k; const r = p.size * (0.5 + 0.5 * k); const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, k > 0.6 ? 'rgba(255,250,200,1)' : 'rgba(255,200,80,1)'); g.addColorStop(0.45, 'rgba(255,110,30,0.8)'); g.addColorStop(1, 'rgba(200,20,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); break; }
      case 'smoke': ctx.globalAlpha = 1; ctx.fillStyle = p.col + (0.5 * k).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.size + (p.max - p.life) * p.grow, 0, TAU); ctx.fill(); break;
      case 'bolt': ctx.globalAlpha = k; drawBolt(ctx, p.x, p.y, p.x2, p.y2, p.col, p.size, 8); break;
      case 'star': ctx.globalAlpha = k; ctx.fillStyle = p.col; star(ctx, p.x, p.y, p.size, p.rot); break;
      case 'leaf': ctx.globalAlpha = Math.min(1, k * 2) * 0.8; ctx.fillStyle = p.col; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, TAU); ctx.fill(); ctx.restore(); break;
      case 'text': ctx.globalAlpha = Math.min(1, k * 2.5); ctx.font = `900 ${p.size}px sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y); break;
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawBolt(ctx, x1, y1, x2, y2, col, w, n) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const pts = [[x1, y1]];
  for (let i = 1; i < n; i++) { const t = i / n, o = rnd(-1, 1) * Math.min(26, len * 0.12); pts.push([x1 + dx * t + nx * o, y1 + dy * t + ny * o]); }
  pts.push([x2, y2]);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, c] of [[w * 4, 'rgba(255,220,80,0.25)'], [w * 2, col], [Math.max(1, w * 0.6), '#fff']]) {
    ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
  }
}
function star(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

// ================= 命中判定 =================
function applyHit(att, def, p) {
  if (def.state === 'ko' || def.inv > 0 || def.hp <= 0) return false;
  if ((def.state === 'down' || def.state === 'getup') && !p.otg) return false;
  const dirX = p.dirX || sgn(def.x - att.x);
  const hy = p.hy !== undefined ? p.hy : def.y - 130;
  const hx = def.x - dirX * 18;
  // 防御
  if (!p.unblock && def.state === 'guard' && def.face === -dirX && def.grounded) {
    const chip = Math.max(1, Math.round(p.dmg * 0.12));
    def.hp = Math.max(1, def.hp - chip);
    def.blockstun = Math.round(8 + (p.stun || 16) * 0.5);
    def.vx = dirX * Math.min(8, Math.abs(p.kb || 3) * 0.8 + 1);
    def.en = Math.min(100, def.en + 2.5);
    hitFx(hx, hy, 'block', false); sfx('block');
    game.hitstop = Math.max(game.hitstop, 3);
    return 'block';
  }
  const scale = p.noScale ? 1 : Math.max(0.4, 1 - def.combo * 0.075);
  const dmg = Math.max(1, Math.round(p.dmg * scale * (att.ch.dmgMul || 1)));
  def.hp -= dmg; def.combo++;
  if (game.dmgLog) { const kk = att.id + ':' + (p.src || att.actName || '?'); game.dmgLog[kk] = (game.dmgLog[kk] || 0) + dmg; }
  att.stats.dmg += dmg; att.stats.maxCombo = Math.max(att.stats.maxCombo, def.combo);
  att.en = Math.min(100, att.en + p.dmg * 0.1);
  def.en = Math.min(100, def.en + p.dmg * 0.06);
  def.flash = 5; def.squash = 8;
  if (def.act && def.act.end) def.act.end(def);
  def.act = null; def.actName = null; def.noBelt = false; def.beltLen = 0;
  def.pullX = p.pull ? att.x + att.face * 74 : null;
  if (p.slow) def.slow = p.slow;
  const airborne = !def.grounded;
  if (def.hp <= 0) {
    def.hp = 0; def.setState('launched'); def.vy = -12; def.vx = dirX * 7; def.y = Math.min(def.y, GROUND - 1);
    game.onKO(def, att);
  } else if (p.type === 'stun') {
    def.setState('stun'); def.stunT = p.stunT || 80; def.vx = 0;
  } else if (def.state === 'down') {
    def.setState('launched'); def.vy = -5; def.vx = dirX * Math.abs(p.kb || 3) * 0.6; def.y = Math.min(def.y, GROUND - 1);
  } else if (airborne || p.type === 'launch' || p.type === 'knock') {
    def.setState('launched'); def.juggle++;
    def.vy = p.kbY !== undefined ? p.kbY : -8; if (def.juggle > 5) def.vy = Math.max(def.vy, -4);
    def.vx = dirX * Math.abs(p.kb || 4); def.y = Math.min(def.y, GROUND - 1);
  } else {
    def.setState('hit'); def.hitstun = p.stun || 18; def.vx = dirX * Math.abs(p.kb || 3);
  }
  if (ULT_SRC[p.src]) noteUltHit(att, def);   // 被奥义打中：奥义放完后播受击画面
  hitFx(hx, hy, p.fx || att.id, p.heavy || dmg >= 55);
  sfx(p.sfx || (dmg >= 55 ? 'heavy' : 'hit'));
  game.hitstop = Math.max(game.hitstop, p.hitstop !== undefined ? p.hitstop : (dmg >= 55 ? 8 : 5));
  game.shake = Math.max(game.shake, dmg >= 55 ? 10 : 4);
  popText(def.x + rnd(-14, 14), def.y - 250, '-' + dmg, dmg >= 55 ? '#ffd23a' : '#fff', dmg >= 55 ? 30 : 24, 36);
  if (def.combo >= 2) game.comboPop = { side: att.side, n: def.combo, t: 70 };
  return 'hit';
}

// ================= 动作表 =================
const ACT = {};
ACT.atk1 = {
  dur: 16, chain: 7, next: 'atk2', normal: true, threat: { range: 135, kind: 'melee' },
  run(F, f) { if (f === 1) { F.vx = F.face * 2.5; sfx('swing'); } if (f >= 4 && f <= 6) F.strike('a1', { x0: 18, x1: 96, y0: -170, y1: -95 }, { dmg: 32, stun: 18, kb: 3.2 }); },
  pose(F, f) { return f < 3 ? P({ lean: 0.18, aF: [0.55, 1.9], aB: [0.5, 1.8] }) : f < 10 ? P({ lean: 0.3, aF: [1.57, 0.05], aB: [0.25, 1.9], lF: [0.62, -0.45], lB: [-0.5, 0] }) : P({}); }
};
ACT.atk2 = {
  dur: 18, chain: 8, next: 'atk3', normal: true, threat: { range: 135, kind: 'melee' },
  run(F, f) { if (f === 1) { F.vx = F.face * 3; sfx('swing'); } if (f >= 5 && f <= 7) F.strike('a2', { x0: 18, x1: 100, y0: -170, y1: -95 }, { dmg: 38, stun: 20, kb: 3.6 }); },
  pose(F, f) { return f < 4 ? P({ lean: 0.05, aB: [0.2, 1.2], aF: [0.9, 1.7] }) : f < 12 ? P({ lean: 0.36, aB: [1.6, 0.05], aF: [0.35, 1.9], lF: [0.7, -0.5], lB: [-0.55, 0] }) : P({}); }
};
ACT.atk3 = {
  dur: 28, normal: true, threat: { range: 160, kind: 'melee' },
  run(F, f) {
    if (F.id === 'red') {
      if (f === 5) sfx('fire');
      if (f >= 6 && f <= 13) { const q = toWorld(F, F.sk.ftF[0], F.sk.ftF[1]); fireAt(q[0], q[1], 2, 0.9); }
      if (f >= 7 && f <= 10) F.strike('a3', { x0: 20, x1: 130, y0: -165, y1: -55 }, { dmg: 58, kb: 9, kbY: -8, type: 'knock', fx: 'red', heavy: true });
    } else {
      if (f === 3) { F.vy = -7; F.vx = F.face * 5; sfx('swing'); sfx('zap'); }
      if (f >= 6 && f <= 12) { F.strike('a3', { x0: 5, x1: 88, y0: -180, y1: -80 }, { dmg: 53, kb: 8, kbY: -9, type: 'knock', fx: 'gold', heavy: true }); if (f % 2 === 0) { const q = toWorld(F, F.sk.knF[0], F.sk.knF[1]); sparkAt(q[0], q[1], 3); } }
    }
  },
  pose(F, f) {
    if (F.id === 'red') return f < 6 ? P({ lean: -0.05, lF: [1.0, -1.7], lB: [-0.2, -0.1], aF: [0.9, 1.5] }) : f < 17 ? P({ lean: -0.42, lF: [1.8, -0.05], lB: [-0.12, -0.05], aF: [-0.5, 0.8], aB: [0.9, 1.4], hd: -0.1 }) : P({});
    return f < 3 ? P({ lean: 0.1, bob: 6, lF: [0.7, -1.2], lB: [-0.4, -0.6] }) : f < 17 ? P({ lean: 0.2, lF: [1.65, -2.5], lB: [-0.3, -0.4], aF: [-0.6, 0.5], aB: [-0.9, 0.4] }) : P({});
  }
};
ACT.airk = {
  dur: 30, air: true, landEnd: true, threat: { range: 150, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3) F.strike('ak', { x0: 0, x1: 82, y0: -85, y1: 12 }, { dmg: 42, stun: 20, kb: 4, kbY: -5, fx: F.id }); },
  pose(F, f) { return f < 3 ? P({ lean: 0, lF: [0.8, -1.5], lB: [-0.3, -1.2] }) : P({ lean: -0.25, lF: [1.05, -0.05], lB: [-0.1, -1.7], aF: [1.9, 0.6], aB: [-1.2, 0.5] }); }
};
ACT.dash = {
  dur: 14, air: true, noGrav: true,
  start(F, o) { F.dashBack = !!(o && o.back); F.vx = (F.dashBack ? -11 : 13.5) * F.face; F.vy = 0; F.inv = Math.max(F.inv, F.dashBack ? 9 : 6); F.dashCd = 22; sfx('dash'); },
  run(F, f) { F.vx *= 0.93; if (f % 2 === 0) F.addGhost(); if (F.grounded && f % 4 === 0) dust(F.x, F.y, 2, -F.face * (F.dashBack ? -1 : 1)); },
  pose(F) { return F.dashBack ? P({ lean: -0.25, bob: 4, lF: [0.6, -0.6], lB: [-0.5, -0.9], aF: [0.3, 1.4], aB: [-0.3, 1.0] }) : P({ lean: 0.55, bob: 6, lF: [1.0, -1.1], lB: [-0.9, -0.7], aF: [-1.3, 0.3], aB: [-1.05, 0.25] }); }
};

// ---------- 隆帝（red） ----------
ACT.red_s1 = {
  dur: 26,
  run(F, f) { if (f === 2) sfx('throw'); if (f === 10) game.ents.push(new Egg(F)); },
  pose(F, f) { return f < 10 ? P({ lean: -0.05, aF: [-1.0, -1.2], aB: [0.9, 1.3], prop: 'egg' }) : f < 18 ? P({ lean: 0.35, aF: [1.65, 0.1], aB: [-0.3, 0.8], lF: [0.7, -0.5], lB: [-0.55, 0] }) : P({}); }
};
ACT.red_s2 = {
  dur: 58, threat: { range: 430, kind: 'melee' },
  run(F, f) {
    const o = F.opp, rel = (o.x - F.x) * F.face;
    if (f === 0) sfx('fire');
    if (f < 6) { F.vx = 0; fireAt(F.x, F.y - 60, 2, 1.2); }
    else if (f < 40) {
      F.vx = (rel > 72 || rel < 0) ? F.face * 9 : F.face * 0.5;
      if ((f - 10) % 6 === 0 && f >= 10) sfx('swing');
      if (f >= 10 && (f - 10) % 6 < 2) F.strike('r' + Math.floor((f - 10) / 6), { x0: 15, x1: 102, y0: -185, y1: -70 }, { dmg: 22, stun: 18, kb: 1.5, fx: 'red', hitstop: 3 });
      const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]), h2 = toWorld(F, F.sk.hdB[0], F.sk.hdB[1]);
      fireAt(h[0], h[1], 1, 0.8); fireAt(h2[0], h2[1], 1, 0.7);
      if (f % 2 === 0) F.addGhost();
    } else {
      F.vx *= 0.7;
      if (f === 41) { F.vy = -5; sfx('fire'); for (let i = 0; i < 14; i++) fireAt(F.x + F.face * 30, F.y - i * 14, 1, 1.4); }
      if (f >= 41 && f <= 45) F.strike('up', { x0: 5, x1: 92, y0: -235, y1: -60 }, { dmg: 70, kb: 3.5, kbY: -15, type: 'launch', fx: 'red', heavy: true, unblock: true });
      if (f > 41 && f < 50) { const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 2, 1.2); }
    }
  },
  pose(F, f) {
    if (f < 6) return P({ lean: 0.3, bob: 8, aF: [0.5, 1.8], aB: [0.3, 1.9], lF: [0.8, -1.0], lB: [-0.6, -0.4] });
    if (f < 40) return Math.floor(f / 3) % 2 ? P({ lean: 0.45, aF: [1.6, 0.0], aB: [0.2, 1.9], lF: [0.9, -0.9], lB: [-0.8, -0.5] }) : P({ lean: 0.45, aB: [1.6, 0.0], aF: [0.4, 1.8], lF: [0.6, -0.5], lB: [-0.9, -0.8] });
    if (f < 52) return P({ lean: -0.1, aF: [2.95, 0.05], aB: [0.3, 0.9], lF: [0.5, -0.3], lB: [-0.2, -0.6], hd: -0.15 });
    return P({});
  }
};
ACT.red_s3 = {
  dur: 42, threat: { range: 360, kind: 'flash', unblock: true },
  run(F, f) {
    if (f === 4) sfx('beep');
    if (f === 16) {
      sfx('shutter');
      const ph = toWorld(F, F.sk.hdF[0] + 2, F.sk.hdF[1] - 12);
      part({ x: ph[0], y: ph[1], type: 'flash', col: '255,255,255', life: 22, size: 340, glow: true });
      part({ x: ph[0], y: ph[1], type: 'ring', col: '#fff', life: 14, size: 10, grow: 14, glow: true });
      game.flash = Math.max(game.flash, 0.38);
      const o = F.opp, rel = (o.x - F.x) * F.face;
      if (rel > -15 && rel < 360 && o.y > GROUND - 70) {
        if (applyHit(F, o, { dmg: 30, type: 'stun', stunT: 95, unblock: true, fx: 'flash', sfx: 'hit', hitstop: 6 })) popText(o.x, o.y - 270, '眩晕!', '#fff38a', 30, 50);
      }
    }
  },
  pose(F, f) { return f < 28 ? P({ lean: 0.05, aF: [1.25, 0.75], aB: [0.5, 1.6], prop: 'phone', hd: -0.05 }) : P({}); }
};
ACT.red_ult = {
  dur: 90, ult: true, lastSpawn: 14,
  start(F) { F.inv = Math.max(F.inv, 40); },
  run(F, f) {
    if (f < 14) { const a = f * 0.7; fireAt(F.x + Math.cos(a) * 60, F.y - 110 + Math.sin(a) * 60, 3, 1.2); }
    if (f === 14) { game.ents.push(new Dragon(F)); sfx('dragon'); game.shake = 14; }
  },
  pose(F, f) { return f < 14 ? P({ lean: -0.1, bob: 6, aF: [0.4, 2.3], aB: [0.5, 2.2], lF: [0.6, -0.8], lB: [-0.5, -0.4] }) : f < 70 ? P({ lean: 0.35, aF: [1.6, 0], aB: [1.5, 0.05], lF: [0.8, -0.6], lB: [-0.7, 0] }) : P({}); }
};

// ---------- 安皇（gold） ----------
ACT.gold_s1 = {
  dur: 44, threat: { range: 1400, kind: 'beam' },
  run(F, f) {
    if (f === 6) { sfx('ting'); const e = eyeWorld(F); part({ x: e[0] + F.face * 10, y: e[1], type: 'star', col: '#fff', size: 16, life: 14, vr: 0.2, glow: true }); }
    if (f === 15) { sfx('laser'); game.ents.push(new Beam(F)); }
    if (f >= 15 && f < 32) F.vx = -F.face * 0.6;
  },
  pose(F, f) { return f < 15 ? P({ lean: 0.0, aF: [2.3, 1.35], aB: [0.4, 1.7], hd: -0.05 }) : f < 34 ? P({ lean: -0.12, aF: [2.0, 1.2], aB: [-0.2, 1.2], lF: [0.6, -0.4], lB: [-0.5, -0.1] }) : P({}); }
};
ACT.gold_s2 = {
  dur: 44, threat: { range: 390, kind: 'grab', unblock: true },
  start(F) { F.noBelt = true; F.beltLen = 0; },
  end(F) { F.noBelt = false; F.beltLen = 0; },
  run(F, f) {
    if (f === 2) sfx('swing');
    if (f >= 10 && f <= 16) {
      F.beltLen = Math.min(360, (f - 9) * 58); F.beltAmp = 10;
      if (f === 10) sfx('whip'); if (f === 15) sfx('crack');
      F.strike('wh', { x0: 20, x1: 30 + F.beltLen, y0: -145, y1: -60 }, { dmg: 40, stun: 42, kb: 0, unblock: true, pull: true, fx: 'gold', sfx: 'crack', hitstop: 7 });
    } else if (f > 16 && f <= 30) { F.beltLen = Math.max(0, F.beltLen - 26); F.beltAmp = 22; }
    else if (f > 30) F.beltLen = 0;
  },
  pose(F, f) { return f < 10 ? P({ lean: -0.1, aF: [0.15, -0.4], aB: [0.6, 1.6], prop: 'coil' }) : f < 31 ? P({ lean: 0.25, aF: [1.5, 0.05], aB: [-0.3, 0.9], lF: [0.7, -0.5], lB: [-0.55, 0], prop: 'belt' }) : P({ prop: 'coil' }); }
};
ACT.gold_s3 = {
  dur: 38, threat: { range: 2000, kind: 'tele', unblock: true },
  start(F) { F.inv = Math.max(F.inv, 16); sfx('charge'); },
  run(F, f) {
    if (f < 8) { const a = rnd(TAU); boltFx(F.x + Math.cos(a) * 70, F.y - 110 + Math.sin(a) * 70, F.x, F.y - 110, '#fff3a0', 5, 2); }
    if (f === 8) {
      const o = F.opp, side = sgn(o.x - F.x);
      let nx = o.x + side * 76;
      if (nx < ARENA_L + 10 || nx > ARENA_R - 10) nx = o.x - side * 76;
      nx = clamp(nx, ARENA_L, ARENA_R);
      const ox = F.x;
      F.x = nx; F.y = GROUND; F.vy = 0; F.vx = 0; F.face = sgn(o.x - F.x);
      boltFx(ox, GROUND - 110, nx, GROUND - 110, '#fff3a0', 14, 5);
      boltFx(ox, GROUND - 60, nx, GROUND - 160, '#9fe6ff', 12, 3);
      poofAt(ox, GROUND - 100, 8);
      sfx('teleport'); F.hidden = 3;
    }
    if (f >= 11 && f <= 15) F.strike('tp', { x0: 5, x1: 90, y0: -190, y1: -80 }, { dmg: 75, kb: 8, kbY: -9, type: 'knock', fx: 'gold', heavy: true, sfx: 'thunder' });
  },
  pose(F, f) { return f < 8 ? P({ lean: 0.35, bob: 14, aF: [0.3, 1.9], aB: [-0.4, 1.2], lF: [0.9, -1.4], lB: [-0.6, -0.9] }) : f < 22 ? P({ lean: 0.5, aF: [1.75, -1.9], aB: [-0.5, 0.6], lF: [0.75, -0.4], lB: [-0.7, 0] }) : P({}); }
};
ACT.gold_ult = {
  dur: 112, ult: true, lastSpawn: 92,
  start(F) { F.inv = Math.max(F.inv, 40); },
  run(F, f) {
    if (f < 22 && f % 3 === 0) { const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); boltFx(h[0] + rnd(-40, 40), 0, h[0], h[1], '#fff3a0', 8, 4); }
    if (f === 8) { sfx('thunder'); game.flash = 0.35; }
    if (f === 18) sfx('moo');
    const spawn = { 20: 24, 29: 25, 38: 24, 47: 26, 56: 25 };
    if (spawn[f]) game.ents.push(new Cow(F, spawn[f], f === 56));
    if (f === 34 || f === 52) sfx('moo');
    if (f === 92) game.ents.push(new SkyBolt(F));
  },
  pose(F, f) { return f < 92 ? P({ lean: -0.1, aF: [3.0, 0.05], aB: [0.4, 1.0], lF: [0.6, -0.4], lB: [-0.5, -0.1], hd: -0.1 }) : P({}); }
};

// ================= 飞行道具 / 召唤物 =================
class Ent { constructor(owner) { this.id = UID++; this.owner = owner; this.dead = false; this.t = 0; this.threat = null; this.vx = 0; } }
class Egg extends Ent {
  constructor(F) { super(F); this.x = F.x + F.face * 50; this.y = F.y - 135; this.vx = F.face * 14; this.rot = 0; this.threat = { range: 400, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx; this.y += Math.sin(this.t * 0.25) * 0.8; this.rot += 0.4 * sgn(this.vx);
    const o = this.owner.opp;
    if (overlap({ x: this.x - 22, y: this.y - 16, w: 44, h: 32 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'egg', dmg: 80, stun: 30, kb: 5, kbY: -6, slow: 200, fx: 'egg', sfx: 'splat', dirX: sgn(this.vx), hy: this.y });
      if (r) { this.dead = true; if (r === 'hit') popText(o.x, o.y - 270, '蛋黄黏住!', '#ffd23a', 26, 50); }
    }
    if (this.x < -60 || this.x > W + 60) this.dead = true;
  }
  draw(ctx) {
    ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(this.x - this.vx * 2 * i, this.y - 8 + i * 5); ctx.lineTo(this.x - this.vx * (2 * i + 2.5), this.y - 8 + i * 5); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.translate(this.x, this.y); drawEggShape(ctx, 1, this.rot); ctx.restore();
  }
}
class Beam extends Ent {
  constructor(F) { super(F); this.life = 18; this.x = F.x; this.y = F.y - 180; this.x2 = this.x; this.dir = F.face; }
  update() {
    const F = this.owner; this.t++;
    if (F.state !== 'action' || F.actName !== 'gold_s1' || this.t > this.life) { this.dead = true; return; }
    const e = eyeWorld(F); this.dir = F.face; this.x = e[0] + F.face * 16; this.y = e[1]; this.x2 = this.dir > 0 ? W + 30 : -30;
    const box = { x: Math.min(this.x, this.x2), y: this.y - 22, w: Math.abs(this.x2 - this.x), h: 44 };
    for (const en of game.ents) if (en instanceof Egg && en.owner !== F && !en.dead && overlap(box, { x: en.x - 20, y: en.y - 15, w: 40, h: 30 })) { en.dead = true; hitFx(en.x, en.y, 'egg', false); }
    if (this.t === 1 || this.t === 7 || this.t === 13) { const o = F.opp; if (overlap(box, o.hurt())) applyHit(F, o, { dmg: 24, stun: 18, kb: 2.8, fx: 'gold', dirX: this.dir, hy: this.y }); }
    if (this.t % 2 === 0) sparkAt(this.x + this.dir * rnd(40, 900), this.y + rnd(-10, 10), 1, '#fff3a0');
  }
  draw(ctx) {
    const k = this.t < 3 ? this.t / 3 : this.t > this.life - 3 ? Math.max(0, (this.life - this.t) / 3) : 1;
    const wob = 1 + Math.sin(this.t * 1.7) * 0.15;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const [w, c] of [[44, 'rgba(255,170,40,0.25)'], [26, 'rgba(255,215,90,0.65)'], [12, 'rgba(255,250,220,0.95)'], [5, '#fff']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w * k * wob; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x2, this.y); ctx.stroke();
    }
    const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 60 * k); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(this.x, this.y, 60 * k, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
class Dragon extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + this.dir * 60; this.y = GROUND - 120; this.vx = this.dir * 12.5; this.trail = []; this.hits = 0; this.cd = 0; this.fin = false; this.threat = { range: 1500, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    this.y = GROUND - 128 + Math.sin(this.t * 0.11) * 42 - Math.max(0, 20 - this.t) * 3;
    this.trail.unshift([this.x, this.y]); if (this.trail.length > 90) this.trail.pop();
    fireAt(this.x - this.dir * 20, this.y, 2, 1.6);
    if (this.t % 2 === 0 && this.trail.length > 20) { const q = this.trail[(rnd(10, this.trail.length - 1)) | 0]; fireAt(q[0], q[1], 1, 1.3); }
    if (this.cd > 0) this.cd--;
    const o = this.owner.opp;
    if (!this.fin && this.cd === 0) {
      const hb = { x: this.x - 95, y: this.y - 100, w: 190, h: 200 };
      const off = this.dir > 0 ? this.x > ARENA_R + 40 : this.x < ARENA_L - 40;
      if (overlap(hb, o.hurt()) || (off && this.hits > 0)) {
        this.hits++; const fin = this.hits >= 6 || off;
        const r = applyHit(this.owner, o, { src: 'dragon', dmg: fin ? 110 : 40, stun: 30, kb: fin ? 12 : 11, kbY: fin ? -14 : -4, type: fin ? 'knock' : 'hit', otg: true, noScale: true, fx: 'red', dirX: this.dir, heavy: fin, hitstop: fin ? 14 : 3, sfx: fin ? 'heavy' : 'hit', hy: o.y - 110 });
        this.cd = 6;
        if (!r) this.hits--;
        else if (fin) { this.fin = true; for (let i = 0; i < 30; i++) fireAt(o.x + rnd(-70, 70), o.y - rnd(0, 200), 1, 2.2); sfx('fire'); game.shake = 18; }
      }
    }
    const tail = this.trail[this.trail.length - 1];
    if ((this.t > 40 && (this.dir > 0 ? tail[0] > W + 160 : tail[0] < -160)) || this.t > 400) this.dead = true;
  }
  draw(ctx) {
    const tr = this.trail, n = tr.length;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = n - 1; i >= 0; i -= 2) {
      const [x, y] = tr[i], k = 1 - i / 90, r = 12 + 46 * k;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6); g.addColorStop(0, 'rgba(255,190,80,0.55)'); g.addColorStop(1, 'rgba(255,40,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // 鳞片身体
    for (let i = n - 1; i >= 4; i -= 3) {
      const [x, y] = tr[i], k = 1 - i / 90, r = 10 + 40 * k;
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, '#ffd27a'); g.addColorStop(0.5, '#ff5a1f'); g.addColorStop(1, '#9b1208');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      if (i % 6 === 1) { ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.moveTo(x - 8, y - r + 2); ctx.lineTo(x, y - r - 16 * k - 4); ctx.lineTo(x + 8, y - r + 2); ctx.fill(); }
    }
    drawDragonHead(ctx, this.x, this.y, this.dir, this.t);
  }
}
function drawDragonHead(ctx, x, y, dir, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * 1.15, 1.15);
  const jaw = 0.25 + Math.sin(t * 0.3) * 0.15;
  // 角
  ctx.fillStyle = '#ffe6a0'; ctx.strokeStyle = '#7a2a06'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-30, -30); ctx.quadraticCurveTo(-60, -80, -95, -70); ctx.quadraticCurveTo(-60, -60, -15, -22); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -36); ctx.quadraticCurveTo(-30, -95, -70, -100); ctx.quadraticCurveTo(-35, -75, 5, -30); ctx.fill(); ctx.stroke();
  // 下颚
  ctx.save(); ctx.rotate(jaw);
  const gj = ctx.createLinearGradient(0, 0, 0, 40); gj.addColorStop(0, '#ff6a2a'); gj.addColorStop(1, '#a3180a');
  ctx.fillStyle = gj; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(70, 6); ctx.quadraticCurveTo(60, 30, -20, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(i * 15 - 5, 5); ctx.lineTo(i * 15 + 1, -6); ctx.lineTo(i * 15 + 7, 5); ctx.fill(); }
  ctx.restore();
  // 上颚 + 头
  const gh = ctx.createLinearGradient(0, -45, 0, 10); gh.addColorStop(0, '#ffb347'); gh.addColorStop(0.5, '#ff4d1a'); gh.addColorStop(1, '#c21d0b');
  ctx.fillStyle = gh;
  ctx.beginPath(); ctx.moveTo(-45, -10); ctx.quadraticCurveTo(-40, -48, 0, -44); ctx.quadraticCurveTo(50, -38, 85, -10); ctx.quadraticCurveTo(80, 4, 60, 4); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(i * 15 - 2, 3); ctx.lineTo(i * 15 + 4, 15); ctx.lineTo(i * 15 + 10, 3); ctx.fill(); }
  // 鼻孔与眼
  ctx.fillStyle = '#5a0c04'; ctx.beginPath(); ctx.ellipse(74, -14, 4, 3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.ellipse(18, -28, 11, 7, -0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1a0500'; ctx.beginPath(); ctx.ellipse(21, -28, 3, 6, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6b1a04'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(5, -38); ctx.lineTo(34, -33); ctx.stroke();
  // 须
  ctx.strokeStyle = 'rgba(255,230,150,0.9)'; ctx.lineWidth = 3;
  for (const s of [1, -1]) { ctx.beginPath(); ctx.moveTo(62, -4); ctx.bezierCurveTo(40, 30 * s + Math.sin(t * 0.2) * 10, 0, 20 * s, -40 + Math.sin(t * 0.25 + s) * 15, 45 * s); ctx.stroke(); }
  // 鬃毛火焰
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const a = -2.2 + i * 0.35 + Math.sin(t * 0.3 + i) * 0.15; const r = 50 + Math.sin(t * 0.5 + i * 2) * 8; const g = ctx.createRadialGradient(-30 + Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0, -30 + Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 24); g.addColorStop(0, 'rgba(255,220,120,0.8)'); g.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-30 + Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 24, 0, TAU); ctx.fill(); }
  ctx.restore();
}
class Cow extends Ent {
  constructor(F, speed, last) {
    super(F); this.dir = F.face; this.x = this.dir > 0 ? -150 : W + 150; this.y = GROUND; this.vx = this.dir * speed; this.last = last; this.hitDone = false;
    this.threat = { range: 1500, kind: 'proj' };
    this.spots = []; for (let i = 0; i < 6; i++) this.spots.push([rnd(-45, 40), rnd(-28, 22), rnd(9, 18), rnd(7, 13), Math.random() < 0.5]);
    this.scale = last ? 1.18 : SRND.range(0.92, 1.05);
  }
  update() {
    this.t++; this.x += this.vx;
    if (this.t % 3 === 0) dust(this.x - this.dir * 40, GROUND, 2, -this.dir);
    if (this.t % 3 === 0) { const a = rnd(TAU); boltFx(this.x + Math.cos(a) * 70, this.y - 70 + Math.sin(a) * 50, this.x + rnd(-30, 30), this.y - 70 + rnd(-20, 20), '#fff3a0', 6, 2); }
    if (!this.hitDone) {
      const o = this.owner.opp, hb = { x: this.x - 75 * this.scale, y: this.y - 130 * this.scale, w: 150 * this.scale, h: 130 * this.scale };
      if (overlap(hb, o.hurt())) {
        this.hitDone = true;
        applyHit(this.owner, o, { src: 'cow', dmg: this.last ? 72 : 50, stun: 28, kb: this.last ? 13 : 7, kbY: this.last ? -15 : -6, type: this.last ? 'knock' : 'hit', otg: true, noScale: true, fx: 'gold', dirX: this.dir, sfx: 'heavy', hitstop: this.last ? 12 : 5, hy: o.y - 90 });
        sfx('zap');
      }
    }
    if (this.dir > 0 ? this.x > W + 220 : this.x < -220) this.dead = true;
  }
  draw(ctx) { drawCow(ctx, this); }
}
function drawCow(ctx, c) {
  const t = c.t, run = t * 0.55;
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.dir * c.scale, c.scale);
  // 电光光晕
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, -70, 10, 0, -70, 120); g.addColorStop(0, 'rgba(255,230,90,0.35)'); g.addColorStop(1, 'rgba(255,200,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -70, 120, 0, TAU); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#2a201a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  // 腿
  const legs = [[-38, 0], [-24, Math.PI], [26, Math.PI * 0.5], [40, Math.PI * 1.5]];
  for (const [lx, ph] of legs) {
    const a = Math.sin(run + ph) * 0.6;
    ctx.save(); ctx.translate(lx, -42); ctx.rotate(a);
    ctx.fillStyle = '#f7f3ea'; roundRect(ctx, -7, 0, 14, 38, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a2a22'; ctx.fillRect(-7, 32, 14, 8);
    ctx.restore();
  }
  // 尾巴
  ctx.beginPath(); ctx.moveTo(-58, -78); ctx.quadraticCurveTo(-80, -70 + Math.sin(run) * 10, -78, -40); ctx.stroke();
  ctx.fillStyle = '#2a201a'; ctx.beginPath(); ctx.arc(-78, -38, 5, 0, TAU); ctx.fill();
  // 身体
  const bob = Math.sin(run * 2) * 3;
  ctx.save(); ctx.translate(0, bob);
  ctx.fillStyle = '#fbf8f0'; ctx.beginPath(); ctx.ellipse(0, -72, 62, 36, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -72, 62, 36, 0, 0, TAU); ctx.clip();
  for (const [x, y, rx, ry, dark] of c.spots) { ctx.fillStyle = dark ? '#1f1712' : '#7a3d18'; ctx.beginPath(); ctx.ellipse(x, y - 72, rx, ry, 0.6, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#f6b5c0'; ctx.beginPath(); ctx.ellipse(-8, -40, 14, 8, 0, 0, TAU); ctx.fill();
  // 头
  ctx.save(); ctx.translate(62, -88); ctx.rotate(0.25 + Math.sin(run * 2) * 0.05);
  ctx.fillStyle = '#e9e2cf'; ctx.beginPath(); ctx.moveTo(-6, -22); ctx.quadraticCurveTo(-12, -38, -2, -42); ctx.quadraticCurveTo(0, -30, 6, -22); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fbf8f0'; ctx.beginPath(); ctx.ellipse(10, 0, 26, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1f1712'; ctx.beginPath(); ctx.ellipse(0, -8, 10, 9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f4a6b4'; ctx.beginPath(); ctx.ellipse(28, 8, 14, 12, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a3242'; ctx.beginPath(); ctx.arc(26, 6, 2.5, 0, TAU); ctx.arc(33, 8, 2.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(12, -6, 6, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(14, -6, 3, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#d9a63a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(20, -12); ctx.stroke(); // 怒眉
  ctx.fillStyle = '#e9d9b2'; ctx.strokeStyle = '#2a201a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-14, -14, 12, 5, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.restore();
}
class SkyBolt extends Ent {
  constructor(F) { super(F); this.x = F.opp.x; }
  update() {
    this.t++; const o = this.owner.opp;
    if (this.t < 18) this.x += (o.x - this.x) * 0.15;
    if (this.t === 18) {
      sfx('thunder'); game.flash = Math.max(game.flash, 0.6); game.shake = 20;
      if (Math.abs(o.x - this.x) < 85) applyHit(this.owner, o, { src: 'bolt', dmg: 65, kb: 6, kbY: -12, type: 'knock', otg: true, noScale: true, fx: 'gold', heavy: true, dirX: sgn(o.x - this.owner.x), hitstop: 14, hy: o.y - 100 });
      for (let i = 0; i < 4; i++) boltFx(this.x + rnd(-20, 20), 0, this.x + rnd(-30, 30), GROUND, '#fff6b0', 16, 6);
      dust(this.x, GROUND, 14);
    }
    if (this.t > 40) this.dead = true;
  }
  draw(ctx) {
    if (this.t < 18) {
      const a = 0.3 + 0.3 * Math.sin(this.t * 0.8);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(this.x, GROUND, 0, this.x, GROUND, 90); g.addColorStop(0, `rgba(255,230,90,${a})`); g.addColorStop(1, 'rgba(255,230,90,0)');
      ctx.fillStyle = g; ctx.fillRect(this.x - 90, GROUND - 90, 180, 120);
      ctx.restore();
    } else if (this.t < 30) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(this.x - 60, 0, this.x + 60, 0); g.addColorStop(0, 'rgba(255,240,150,0)'); g.addColorStop(0.5, `rgba(255,250,210,${(30 - this.t) / 12})`); g.addColorStop(1, 'rgba(255,240,150,0)');
      ctx.fillStyle = g; ctx.fillRect(this.x - 60, 0, 120, GROUND);
      drawBolt(ctx, this.x, 0, this.x, GROUND, '#fff3a0', 9, 12);
      ctx.restore();
    }
  }
}
class Log extends Ent {
  constructor(x, y) { super(null); this.x = x; this.y = y; this.vy = -3; this.rot = 0; }
  update() { this.t++; this.vy += 0.6; this.y = Math.min(GROUND - 14, this.y + this.vy); if (this.y < GROUND - 14) this.rot += 0.06; if (this.t > 70) this.dead = true; }
  draw(ctx) {
    ctx.save(); ctx.globalAlpha = this.t > 50 ? (70 - this.t) / 20 : 1; ctx.translate(this.x, this.y); ctx.rotate(this.rot + Math.PI / 2 * Math.min(1, this.t / 20));
    ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 3; roundRect(ctx, -16, -70, 32, 120, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,30,10,0.5)'; ctx.lineWidth = 2; for (let i = -55; i < 45; i += 18) { ctx.beginPath(); ctx.moveTo(-12, i); ctx.lineTo(10, i + 6); ctx.stroke(); }
    ctx.fillStyle = '#d9a86a'; ctx.beginPath(); ctx.ellipse(0, -70, 16, 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
