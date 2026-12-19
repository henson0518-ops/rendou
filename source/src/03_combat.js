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
  if (kind === 'bulk') { burst(x, y, heavy ? 14 : 8, { type: 'dot', col: '#cfeaff', grav: 0.35, smin: 3, smax: 9, lmin: 14, lmax: 26, zmin: 2, zmax: 4 }); part({ x, y, type: 'ring', col: '#ffcf8a', life: 12, size: 16, grow: 7, glow: true }); }
  if (kind === 'flash') { part({ x, y, type: 'flash', col: '255,255,255', life: 18, size: 220, glow: true }); }
  if (heavy && kind !== 'block') { for (let i = 0; i < 9; i++) part({ x, y, type: 'streak', rot: rnd(TAU), size: rnd(60, 130), life: rnd(8, 13) | 0, col: kind === 'gold' ? '#fff3a0' : kind === 'red' ? '#ffd2a0' : '#ffffff', glow: true, drag: 1 }); }
}
// 完美防御的护盾光
function shieldFx(x, y) {
  part({ x, y, type: 'hex', col: '#9ff0ff', life: 18, size: 46, grow: 3, glow: true, drag: 1 });
  part({ x, y, type: 'ring', col: '#e8fdff', life: 14, size: 20, grow: 9, glow: true });
  part({ x, y, type: 'flash', col: '140,230,255', life: 12, size: 150, glow: true });
  sparkAt(x, y, 16, '#cff6ff');
}
// 撞墙：裂纹 + 碎屑
function wallFx(x, y, side) {
  part({ x, y, type: 'crack', rot: side, size: 70, life: 70, col: '#2a2230', drag: 1 });
  burst(x, y, 14, { type: 'dot', col: '#bfb4a8', grav: 0.5, ang: side > 0 ? Math.PI : 0, spread: 1.2, smin: 3, smax: 9, lmin: 18, lmax: 34, zmin: 2, zmax: 5 });
  dust(x, y + 40, 8, -side); dust(x, y - 40, 6, -side);
  part({ x, y, type: 'flash', col: '255,240,220', life: 10, size: 120, glow: true });
}
// 小爱心（直播点赞）
function heartAt(x, y, n = 1) {
  for (let i = 0; i < n; i++) part({ x: x + rnd(-14, 14), y: y + rnd(-8, 8), vx: rnd(-1.4, 1.4), vy: rnd(-3.2, -1.6), type: 'heart', col: Math.random() < 0.7 ? '#ff4d7a' : '#ffd23a', size: rnd(7, 12), life: rnd(36, 56) | 0, drag: 0.97, vr: rnd(-0.05, 0.05) });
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
      case 'streak': { ctx.globalAlpha = k; const d0 = 26 + (1 - k) * 70, a = p.rot; ctx.strokeStyle = p.col; ctx.lineCap = 'round';
        ctx.lineWidth = 5 * k + 1; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * d0, p.y + Math.sin(a) * d0); ctx.lineTo(p.x + Math.cos(a) * (d0 + p.size * k), p.y + Math.sin(a) * (d0 + p.size * k)); ctx.stroke(); break; }
      case 'hex': { ctx.globalAlpha = k; const r = p.size + (p.max - p.life) * p.grow; ctx.strokeStyle = p.col; ctx.lineWidth = 5 * k + 1.5;
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 1.15); } ctx.closePath(); ctx.stroke();
        ctx.fillStyle = 'rgba(150,235,255,' + (0.18 * k).toFixed(3) + ')'; ctx.fill(); break; }
      case 'wave': { ctx.globalAlpha = k; const r = p.size + (p.max - p.life) * p.grow; ctx.strokeStyle = p.col; ctx.lineWidth = 7 * k + 1;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.22, 0, 0, TAU); ctx.stroke(); break; }
      case 'crack': { ctx.globalAlpha = Math.min(1, k * 3) * 0.85; ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.lineCap = 'round';
        if (!p.segs) { p.segs = []; for (let i = 0; i < 7; i++) { let x = 0, y = 0, a = (i / 7 - 0.5) * 2.6; const pts = [[0, 0]]; for (let j = 0; j < 4; j++) { a += rnd(-0.5, 0.5); const l = rnd(10, 22); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); } p.segs.push(pts); } }
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.rot, 1);
        for (const pts of p.segs) { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); }
        ctx.restore(); break; }
      case 'heart': { ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = p.col; const z = p.size * (0.7 + 0.3 * Math.min(1, (p.max - p.life) / 6));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.moveTo(0, z * 0.35);
        ctx.bezierCurveTo(-z * 1.1, -z * 0.4, -z * 0.5, -z * 1.15, 0, -z * 0.45); ctx.bezierCurveTo(z * 0.5, -z * 1.15, z * 1.1, -z * 0.4, 0, z * 0.35); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); break; }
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
// 返回 false（没打到）/ 'hit' / 'block'（被防住）/ 'parry'（被安皇看破）
function applyHit(att, def, p) {
  if (def.state === 'ko' || def.inv > 0 || def.hp <= 0) return false;
  if ((def.state === 'down' || def.state === 'getup') && !p.otg) return false;
  const dirX = p.dirX || sgn(def.x - att.x);
  const hy = p.hy !== undefined ? p.hy : def.y - 130;
  const hx = def.x - dirX * 18;
  // 安皇·皮带看破：架势中被打 → 化解并自动反击（奥义除外）
  if (def.state === 'action' && def.act && def.act.parry && def.actF >= 2 && def.actF <= def.act.parry && !ULT_SRC[p.src]) {
    def.act.onParry(def, att, p); return 'parry';
  }
  // 安皇·蛮牛冲撞：冲刺中硬吃一下攻击，只掉一半血、不被打断（奥义除外）
  if (def.state === 'action' && def.act && def.act.armor && def.actF <= def.act.armor && !def.armorHit && !ULT_SRC[p.src]) {
    const d = Math.max(1, Math.round(p.dmg * 0.5));
    def.hp = Math.max(1, def.hp - d); att.stats.dmg += d; def.armorHit = true; def.flash = 5;
    hitFx(hx, hy, 'bulk', false); sfx('block'); popText(def.x, def.y - 280, '硬吃!', '#ffb36b', 26, 40);
    game.hitstop = Math.max(game.hitstop, 6);
    return 'block';
  }
  // 防御
  if (!p.unblock && def.state === 'guard' && def.face === -dirX && def.grounded) {
    if (def.jgWin > 0) { justGuard(att, def, p, dirX, hx, hy); return 'block'; }
    const chip = Math.max(1, Math.round(p.dmg * 0.12));
    def.hp = Math.max(1, def.hp - chip);
    def.blockstun = Math.round(8 + (p.stun || 16) * 0.5);
    def.vx = dirX * Math.min(8, Math.abs(p.kb || 3) * 0.8 + 1);
    def.en = Math.min(100, def.en + 2.5);
    hitFx(hx, hy, 'block', false); sfx('block');
    game.hitstop = Math.max(game.hitstop, 3);
    return 'block';
  }
  // 反击：对手正在出招时被打中，伤害和硬直加成
  const counter = def.state === 'action' && def.act && !def.act.ult && def.actName !== 'dash' && !p.noScale;
  // 隆帝直播中：普攻加伤并附带灼烧
  const live = att.liveT > 0 && !p.src && att.act && att.act.normal;
  const scale = p.noScale ? 1 : Math.max(0.4, 1 - def.combo * 0.075);
  let dmg = Math.max(1, Math.round(p.dmg * scale * (att.ch.dmgMul || 1) * (counter ? 1.2 : 1) * (live ? 1.2 : 1) * (att.bulkT > 0 ? BULK_DMG : 1)));
  const burn = p.burn || (live ? 1 : 0);
  const boom = burn > 0 && def.burn >= 3 && (p.heavy || dmg >= 55);
  if (boom) dmg += 60;
  def.hp -= dmg; def.combo++;
  if (game.dmgLog) { const kk = att.id + ':' + (p.src || att.actName || '?'); game.dmgLog[kk] = (game.dmgLog[kk] || 0) + dmg; }
  att.stats.dmg += dmg; att.stats.maxCombo = Math.max(att.stats.maxCombo, def.combo);
  att.en = Math.min(100, att.en + p.dmg * 0.1 + (live ? 3 : 0));
  def.en = Math.min(100, def.en + p.dmg * 0.06);
  def.flash = 5; def.squash = 8; def.paraT = 0;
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
    def.setState('hit'); def.hitstun = (p.stun || 18) + (counter ? 8 : 0); def.vx = dirX * Math.abs(p.kb || 3);
  }
  if (ULT_SRC[p.src]) noteUltHit(att, def);   // 被奥义打中：奥义放完后播受击画面
  if (def.hp > 0) {
    if (boom) {
      def.burn = 0; def.burnT = 0;
      for (let i = 0; i < 26; i++) fireAt(def.x + rnd(-60, 60), def.y - rnd(0, 220), 1, 2);
      part({ x: def.x, y: def.y - 120, type: 'ring', col: '#ffb347', life: 18, size: 30, grow: 10, glow: true });
      part({ x: def.x, y: def.y - 120, type: 'flash', col: '255,150,60', life: 16, size: 260, glow: true });
      popText(def.x, def.y - 300, '爆燃!!', '#ff7a2a', 36, 56); sfx('fire'); game.shake = Math.max(game.shake, 16);
    } else if (burn) {
      const was = def.burn; def.burn = Math.min(3, def.burn + burn); def.burnT = 300;
      if (def.burn === 3 && was < 3) popText(def.x, def.y - 300, '灼烧满层!', '#ff9a3a', 24, 44);
    }
    if (p.shock) addShock(def);
    if (def.liveT > 0 && dmg >= 55) { def.liveT = 0; popText(def.x, def.y - 320, '直播断线…', '#b8b8c8', 22, 44); }
  }
  if (counter) popText(def.x + dirX * 30, def.y - 290, '反击!', '#ff9a3a', 30, 46);
  if (live) { att.liveHits++; heartAt(att.x, att.y - 270, 3); }
  const big = p.heavy || dmg >= 55;
  hitFx(hx, hy, p.fx || att.id, big);
  sfx(p.sfx || (dmg >= 55 ? 'heavy' : 'hit'));
  game.hitstop = Math.max(game.hitstop, (p.hitstop !== undefined ? p.hitstop : (dmg >= 55 ? 8 : 5)) + (counter ? 3 : 0));
  game.shake = Math.max(game.shake, dmg >= 55 ? 10 : 4);
  if (big) { game.zoom = 1; game.zx = hx; game.zy = hy; }
  popText(def.x + rnd(-14, 14), def.y - 250, '-' + dmg, dmg >= 55 ? '#ffd23a' : '#fff', dmg >= 55 ? 30 : 24, 36);
  if (def.combo >= 2) game.comboPop = { side: att.side, n: def.combo, t: 70 };
  return 'hit';
}
// 完美防御：刚按下防御就挡住 → 不掉血、立刻能动、回气；近身出招的一方露出破绽
function justGuard(att, def, p, dirX, hx, hy) {
  def.blockstun = 3; def.vx = dirX * 1.2; def.en = Math.min(100, def.en + 8); def.jgWin = 6; def.flash = 7;
  shieldFx(hx, hy); sfx('parry');
  game.hitstop = Math.max(game.hitstop, 9);
  popText(def.x, def.y - 268, '完美防御!', '#8fe9ff', 28, 46);
  if (!p.src && att.state === 'action' && att.act && !att.act.ult && att.grounded && Math.abs(att.x - def.x) < 240) {
    att.setState('hit'); att.hitstun = 22; att.vx = -dirX * 4.5; att.pullX = null; att.flash = 4;
    popText(att.x, att.y - 305, '破绽!', '#ffb36b', 26, 42);
  }
}
// 安皇的感电：叠满 3 层时在地面被打中 → 麻痹
function addShock(def) {
  if (def.shockImm > 0) return;
  def.shock = Math.min(3, def.shock + 1); def.shockT = 360;
  if (def.shock >= 3 && def.state === 'hit') {
    def.setState('stun'); def.stunT = 55; def.paraT = 55; def.vx = 0; def.shock = 0; def.shockImm = 420;
    popText(def.x, def.y - 300, '麻痹!', '#bfefff', 34, 52); sfx('para');
    for (let i = 0; i < 7; i++) { const a = rnd(TAU); boltFx(def.x, def.y - 120, def.x + Math.cos(a) * 110, def.y - 120 + Math.sin(a) * 140, '#cff6ff', 14, 3); }
    part({ x: def.x, y: def.y - 120, type: 'flash', col: '150,220,255', life: 14, size: 200, glow: true });
  }
}

// ================= 动作表 =================
const ACT = {};
ACT.atk1 = {
  dur: 16, chain: 7, next: 'atk2', normal: true, hitF: 4, threat: { range: 135, kind: 'melee' },
  run(F, f) { if (f === 1) { F.vx = F.face * 2.5; sfx('swing'); } if (f >= 4 && f <= 6) F.strike('a1', { x0: 18, x1: 96, y0: -170, y1: -95 }, { dmg: 32, stun: 18, kb: 3.2 }); },
  pose(F, f) { return f < 3 ? P({ lean: 0.18, aF: [0.55, 1.9], aB: [0.5, 1.8] }) : f < 10 ? P({ lean: 0.3, aF: [1.57, 0.05], aB: [0.25, 1.9], lF: [0.62, -0.45], lB: [-0.5, 0] }) : P({}); }
};
ACT.atk2 = {
  dur: 18, chain: 8, next: 'atk3', normal: true, hitF: 5, threat: { range: 135, kind: 'melee' },
  run(F, f) { if (f === 1) { F.vx = F.face * 3; sfx('swing'); } if (f >= 5 && f <= 7) F.strike('a2', { x0: 18, x1: 100, y0: -170, y1: -95 }, { dmg: 38, stun: 20, kb: 3.6 }); },
  pose(F, f) { return f < 4 ? P({ lean: 0.05, aB: [0.2, 1.2], aF: [0.9, 1.7] }) : f < 12 ? P({ lean: 0.36, aB: [1.6, 0.05], aF: [0.35, 1.9], lF: [0.7, -0.5], lB: [-0.55, 0] }) : P({}); }
};
ACT.atk3 = {
  dur: 28, normal: true, hitF: 6, threat: { range: 160, kind: 'melee' },
  run(F, f) {
    if (F.id === 'red') {
      if (f === 5) sfx('fire');
      if (f >= 6 && f <= 13) { const q = toWorld(F, F.sk.ftF[0], F.sk.ftF[1]); fireAt(q[0], q[1], 2, 0.9); }
      if (f >= 7 && f <= 10) F.strike('a3', { x0: 20, x1: 130, y0: -165, y1: -55 }, { dmg: 58, kb: 9, kbY: -8, type: 'knock', fx: 'red', heavy: true, burn: 1 });
    } else {
      if (f === 3) { F.vy = -7; F.vx = F.face * 5; sfx('swing'); sfx('zap'); }
      if (f >= 6 && f <= 12) { F.strike('a3', { x0: 5, x1: 88, y0: -180, y1: -80 }, { dmg: 53, kb: 8, kbY: -9, type: 'knock', fx: 'gold', heavy: true, shock: 1 }); if (f % 2 === 0) { const q = toWorld(F, F.sk.knF[0], F.sk.knF[1]); sparkAt(q[0], q[1], 3); } }
    }
  },
  pose(F, f) {
    if (F.id === 'red') return f < 6 ? P({ lean: -0.05, lF: [1.0, -1.7], lB: [-0.2, -0.1], aF: [0.9, 1.5] }) : f < 17 ? P({ lean: -0.42, lF: [1.8, -0.05], lB: [-0.12, -0.05], aF: [-0.5, 0.8], aB: [0.9, 1.4], hd: -0.1 }) : P({});
    return f < 3 ? P({ lean: 0.1, bob: 6, lF: [0.7, -1.2], lB: [-0.4, -0.6] }) : f < 17 ? P({ lean: 0.2, lF: [1.65, -2.5], lB: [-0.3, -0.4], aF: [-0.6, 0.5], aB: [-0.9, 0.4] }) : P({});
  }
};
ACT.airk = {
  dur: 30, air: true, normal: true, chain: 9, landEnd: true, hitF: 3, threat: { range: 150, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3) F.strike('ak', { x0: 0, x1: 82, y0: -85, y1: 12 }, { dmg: 42, stun: 20, kb: 4, kbY: -5, fx: F.id }); },
  pose(F, f) { return f < 3 ? P({ lean: 0, lF: [0.8, -1.5], lB: [-0.3, -1.2] }) : P({ lean: -0.25, lF: [1.05, -0.05], lB: [-0.1, -1.7], aF: [1.9, 0.6], aB: [-1.2, 0.5] }); }
};
ACT.dash = {
  dur: 14, air: true, noGrav: true,
  start(F, o) { F.dashBack = !!(o && o.back); F.vx = (F.dashBack ? -11 : 13.5) * F.face * F.spd; F.vy = 0; F.inv = Math.max(F.inv, F.dashBack ? 9 : 6); F.dashCd = 22; sfx('dash'); },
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
  dur: 58, hitF: 10, threat: { range: 430, kind: 'melee' },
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
      if (f >= 41 && f <= 45) F.strike('up', { x0: 5, x1: 92, y0: -235, y1: -60 }, { dmg: 70, kb: 3.5, kbY: -15, type: 'launch', fx: 'red', heavy: true, unblock: true, burn: 1 });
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
ACT.red_s3 = {   // 拳王附身：拳王上身，戴上红拳套
  dur: 44, hitF: 22,
  start(F) { F.inv = Math.max(F.inv, 28); F.vx = 0; sfx('charge'); },
  run(F, f) {
    F.vx *= 0.6;
    if (f < 22) { const a = f * 0.6; fireAt(F.x + Math.cos(a) * 55, F.y - 120 + Math.sin(a) * 70, 2, 1); }
    if (f === 22) {
      F.boxT = BOX_DUR; F.atkAcc = 0;
      for (const hd of [F.sk.hdF, F.sk.hdB]) { const q = toWorld(F, hd[0], hd[1]); part({ x: q[0], y: q[1], type: 'ring', col: '#ff5a4a', life: 14, size: 8, grow: 6, glow: true }); fireAt(q[0], q[1], 6, 1.2); }
      part({ x: F.x, y: F.y - 130, type: 'flash', col: '255,110,70', life: 16, size: 260, glow: true });
      part({ x: F.x, y: F.y - 130, type: 'ring', col: '#ffd2a0', life: 16, size: 30, grow: 10, glow: true });
      game.shake = Math.max(game.shake, 10); game.flash = Math.max(game.flash, 0.2);
      sfx('fire'); sfx('heavy'); sfx('ting');
      popText(F.x, F.y - 300, '拳王附身!!', '#ff6a4a', 36, 60);
    }
  },
  pose(F, f) {
    if (f < 22) return P({ lean: -0.1, bob: 8, aF: [0.5, 2.4], aB: [0.6, 2.3], lF: [0.5, -0.7], lB: [-0.45, -0.35], hd: -0.1 });
    return f < 40 ? P({ lean: -0.05, aF: [2.9, 0.15], aB: [0.7, 2.3], lF: [0.35, -0.15], lB: [-0.3, -0.1], hd: -0.15 }) : P({});
  }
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
      F.strike('wh', { x0: 20, x1: 30 + F.beltLen, y0: -145, y1: -60 }, { dmg: 40, stun: 42, kb: 0, unblock: true, pull: true, fx: 'gold', sfx: 'crack', hitstop: 7, shock: 1 });
    } else if (f > 16 && f <= 30) { F.beltLen = Math.max(0, F.beltLen - 26); F.beltAmp = 22; }
    else if (f > 30) F.beltLen = 0;
  },
  pose(F, f) { return f < 10 ? P({ lean: -0.1, aF: [0.15, -0.4], aB: [0.6, 1.6], prop: 'coil' }) : f < 31 ? P({ lean: 0.25, aF: [1.5, 0.05], aB: [-0.3, 0.9], lF: [0.7, -0.5], lB: [-0.55, 0], prop: 'belt' }) : P({ prop: 'coil' }); }
};
ACT.gold_s3 = {   // 爆衣变身：蓄力 → 衣服炸开，进入 15 秒肌肉形态
  dur: 46, hitF: 24,
  start(F) { F.inv = Math.max(F.inv, 30); F.vx = 0; sfx('charge'); },
  run(F, f) {
    F.vx *= 0.6;
    if (f < 24) {
      if (f % 3 === 0) part({ x: F.x + rnd(-40, 40), y: F.y - rnd(20, 200), vy: -rnd(2, 4), type: 'spark', col: '#ffd9a0', size: 2.5, life: 14, glow: true, drag: 0.95 });
      if (f % 6 === 0) part({ x: F.x, y: F.y - 120, type: 'ring', col: '#ffcf8a', life: 10, size: 90 - f * 2.5, grow: -3, glow: true });
    }
    if (f === 24) {
      F.bulkT = BULK_DUR;
      const cols = ['#efe2c4', '#f4f1e8', '#6b3519', '#1e1714', '#efe2c4', '#f4f1e8'];
      for (let i = 0; i < 26; i++) part({ x: F.x + rnd(-24, 24), y: F.y - rnd(80, 190), vx: rnd(-10, 10), vy: rnd(-13, -3), grav: 0.45, drag: 0.98, vr: rnd(-0.35, 0.35), rot: rnd(TAU), life: rnd(50, 80) | 0, size: rnd(7, 13), type: 'leaf', col: cols[i % cols.length] });
      part({ x: F.x, y: F.y - 130, type: 'ring', col: '#fff', life: 16, size: 30, grow: 11, glow: true });
      part({ x: F.x, y: F.y - 130, type: 'flash', col: '255,200,140', life: 16, size: 260, glow: true });
      for (let i = 0; i < 10; i++) part({ x: F.x, y: F.y - 130, type: 'streak', rot: rnd(TAU), size: rnd(70, 140), life: rnd(9, 14) | 0, col: '#ffe0b0', glow: true, drag: 1 });
      game.shake = Math.max(game.shake, 14); game.flash = Math.max(game.flash, 0.25);
      sfx('crack'); sfx('heavy');
      popText(F.x, F.y - 300, '爆衣变身!!', '#ffb36b', 36, 60);
      // 衣服炸开的冲击把贴身的对手震开
      F.strike('burst', { x0: -110, x1: 130, y0: -230, y1: 0 }, { dmg: 30, kb: 9, kbY: -7, type: 'knock', fx: 'bulk', hitstop: 6, dirX: sgn(F.opp.x - F.x) || F.face });
    }
  },
  pose(F, f) {
    if (f < 24) { const sh = Math.sin(f * 2.1) * 0.04; return P({ lean: 0.28 + sh, bob: 12, aF: [0.55, 1.25], aB: [0.35, 1.45], lF: [0.7, -0.9], lB: [-0.55, -0.4], hd: 0.15 }); }
    return f < 42 ? P({ lean: -0.08, bob: 4, aF: [2.05, 1.45], aB: [2.35, 1.3], lF: [0.45, -0.2], lB: [-0.4, -0.1], hd: -0.12 }) : P({});
  }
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


// ================= 进阶招式（按住↓/防 + 技能键、空中技） =================
// ---------- 隆帝 ----------
ACT.red_d1 = {   // 荷包蛋地雷
  dur: 30,
  run(F, f) {
    if (f === 4) sfx('throw');
    if (f === 12) {
      for (const e of game.ents) if (e instanceof EggTrap && e.owner === F) e.dead = true;
      game.ents.push(new EggTrap(F)); sfx('splat');
    }
  },
  pose(F, f) {
    if (f < 12) return P({ lean: 0.45, bob: 14, aF: [0.85, 0.5], aB: [0.3, 1.4], lF: [0.95, -1.25], lB: [-0.5, -0.65], prop: 'egg', hd: 0.15 });
    return f < 22 ? P({ lean: 0.5, bob: 18, aF: [0.5, 0.15], aB: [0.2, 1.2], lF: [1.0, -1.4], lB: [-0.6, -0.7], hd: 0.2 }) : P({});
  }
};
ACT.red_d2 = {   // 升龙炎拳：起手无敌的对空技，打空了落地有破绽
  dur: 90, hitF: 2, threat: { range: 160, kind: 'melee' },
  start(F) { F.inv = Math.max(F.inv, 11); F.landF = -1; F.vx = 0; sfx('fire'); },
  run(F, f) {
    if (f === 2) { F.vy = -15.5; F.vx = F.face * 2.6; F.y = Math.min(F.y, GROUND - 1); sfx('swing'); }
    if (f >= 2 && f <= 13) {
      const air = !F.opp.grounded;
      const r = F.strike('dp', { x0: -5, x1: 84, y0: -260, y1: -40 }, { dmg: 78, kb: 3.2, kbY: -15.5, type: 'launch', fx: 'red', heavy: true, burn: 1, hitstop: 11, sfx: 'heavy' });
      if (r === 'hit' && air) popText(F.opp.x, F.opp.y - 330, '对空!', '#ffcf5a', 30, 46);
    }
    if (f >= 2 && f <= 24 && F.landF < 0) {
      const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 3, 1.35);
      if (f % 2 === 0) { F.addGhost(); fireAt(F.x, F.y - 40, 1, 1); }
    }
    if (f > 4 && F.grounded && F.landF < 0) { F.landF = f; F.vx = 0; dust(F.x, GROUND, 8); sfx('land'); }
    if (F.landF >= 0 && f >= F.landF + 14) F.endAct();
  },
  pose(F, f) {
    if (f < 2) return P({ lean: 0.3, bob: 16, aF: [0.4, 1.9], aB: [0.3, 1.8], lF: [0.9, -1.3], lB: [-0.6, -0.7] });
    if (F.landF < 0) return P({ lean: -0.18, aF: [3.05, 0.05], aB: [0.2, 0.9], lF: [1.35, -1.7], lB: [-0.15, -0.3], hd: -0.25 });
    return P({ bob: 14, lean: 0.3, lF: [0.85, -1.25], lB: [-0.45, -0.7], aF: [0.5, 1.3], aB: [0.2, 1.5], hd: 0.2 });
  }
};
ACT.red_d3 = {   // 直播开麦
  dur: 36,
  run(F, f) {
    if (f === 4) sfx('beep');
    if (f === 16) {
      F.liveT = 480; F.liveHits = 0; sfx('live');
      const ph = toWorld(F, F.sk.hdF[0] + 2, F.sk.hdF[1] - 12);
      part({ x: ph[0], y: ph[1], type: 'ring', col: '#ff4d7a', life: 18, size: 12, grow: 8, glow: true });
      part({ x: ph[0], y: ph[1], type: 'flash', col: '255,90,130', life: 14, size: 160, glow: true });
      heartAt(ph[0], ph[1], 10);
      popText(F.x, F.y - 300, '直播开麦!', '#ff5a8a', 30, 52);
    }
    if (f > 16 && f % 3 === 0) { const ph = toWorld(F, F.sk.hdF[0], F.sk.hdF[1] - 14); heartAt(ph[0], ph[1], 1); }
  },
  pose(F, f) { return f < 30 ? P({ lean: -0.1, aF: [2.55, 0.45], aB: [0.7, 1.7], prop: 'phone', hd: -0.15 + Math.sin(f * 0.35) * 0.05, bob: Math.sin(f * 0.4) * 2, lF: [0.3, -0.15], lB: [-0.3, -0.1] }) : P({}); }
};
ACT.red_a2 = {   // 流星火踵：空中斜向俯冲，踢中弹起
  dur: 90, air: true, noGrav: true, hitF: 7, threat: { range: 320, kind: 'melee' },
  start(F) { F.vx *= 0.2; F.vy = Math.min(F.vy, 0) * 0.3 - 2; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('fire'); },
  run(F, f) {
    if (f < 6) { F.vy *= 0.6; F.vx *= 0.7; fireAt(F.x, F.y - 70, 2, 1); }
    if (f === 6) { F.vx = F.face * 12.5; F.vy = 12.5; sfx('dash'); }
    if (f >= 6 && F.landF < 0) {
      const q = toWorld(F, F.sk.ftF[0], F.sk.ftF[1]); fireAt(q[0], q[1], 3, 1.25); if (f % 2 === 0) F.addGhost();
      const r = F.strike('fk', { x0: -10, x1: 80, y0: -75, y1: 18 }, { dmg: 58, kb: 6.5, kbY: -7, type: 'knock', fx: 'red', burn: 1, hitstop: 8 });
      if (r === 'hit' || r === 'block') {   // 踢中（或被挡）就弹起来，可以接着打
        F.endAct(); F.vy = -11; F.vx = -F.face * 2.5; F.airAtk = 1; F.flipT = 0;
        return;
      }
    }
    if (f > 6 && F.grounded && F.landF < 0) {
      F.landF = f; F.vx *= 0.3; dust(F.x, GROUND, 10); sfx('land');
      for (let i = 0; i < 10; i++) fireAt(F.x + F.face * rnd(0, 70), GROUND - rnd(0, 16), 1, 1.2);
    }
    if (F.landF >= 0) { F.vx *= 0.7; if (f >= F.landF + 16) F.endAct(); }
  },
  pose(F, f) {
    if (f < 6) return P({ lean: 0.1, lF: [1.3, -2.2], lB: [0.4, -2.0], aF: [1.4, 1.4], aB: [0.8, 1.6], hd: 0.1 });
    if (F.landF < 0) return P({ lean: -0.55, lF: [1.25, -0.05], lB: [-0.25, -1.5], aF: [2.3, 0.4], aB: [-1.1, 0.4], hd: 0.25 });
    return P({ bob: 16, lean: 0.35, lF: [0.9, -1.3], lB: [-0.5, -0.8], aF: [0.6, 1.2], aB: [0.2, 1.5] });
  }
};
// ---------- 安皇 ----------
ACT.gold_d1 = {   // 对空激光
  dur: 42, threat: { range: 520, kind: 'beam' },
  run(F, f) {
    if (f === 5) { sfx('ting'); const e = eyeWorld(F); part({ x: e[0] + F.face * 10, y: e[1] - 6, type: 'star', col: '#fff', size: 16, life: 14, vr: 0.2, glow: true }); }
    if (f === 13) { sfx('laser'); game.ents.push(new BeamUp(F)); }
    if (f >= 13 && f < 30) F.vx = -F.face * 0.4;
  },
  pose(F, f) { return f < 13 ? P({ lean: -0.12, aF: [2.6, 1.05], aB: [0.4, 1.7], hd: -0.3 }) : f < 32 ? P({ lean: -0.25, aF: [2.35, 0.95], aB: [-0.2, 1.2], lF: [0.6, -0.4], lB: [-0.5, -0.1], hd: -0.45 }) : P({}); }
};
ACT.gold_d2 = {   // 皮带看破：架势中被打会化解并反击
  dur: 44, parry: 28,
  start(F) { F.noBelt = true; sfx('charge'); },
  end(F) { F.noBelt = false; },
  onParry(F, att, p) {
    game.hitstop = Math.max(game.hitstop, 14); game.flash = Math.max(game.flash, 0.22);
    F.inv = Math.max(F.inv, 24); F.en = Math.min(100, F.en + 10);
    const y = F.y - 130;
    part({ x: F.x, y, type: 'ring', col: '#ffe680', life: 18, size: 24, grow: 10, glow: true });
    part({ x: F.x, y, type: 'flash', col: '255,230,120', life: 14, size: 220, glow: true });
    for (let i = 0; i < 6; i++) { const a = rnd(TAU); boltFx(F.x, y, F.x + Math.cos(a) * 130, y + Math.sin(a) * 130, '#fff3a0', 12, 3); }
    popText(F.x, F.y - 290, '看破!', '#ffe14d', 36, 52); sfx('parry');
    F.beginAct('gold_d2c');
  },
  run(F, f) { if (f <= 28 && f % 5 === 0) { const q = toWorld(F, (F.sk.hdF[0] + F.sk.hdB[0]) / 2, (F.sk.hdF[1] + F.sk.hdB[1]) / 2); sparkAt(q[0] + rnd(-20, 20), q[1], 1, '#fff3a0'); } },
  pose(F, f) { return f < 30 ? P({ lean: -0.05, bob: 8, aF: [1.5, 0.3], aB: [1.15, 0.85], lF: [0.6, -0.8], lB: [-0.5, -0.35], prop: 'taut', hd: 0.05 }) : P({ prop: 'coil' }); }
};
ACT.gold_d2c = {   // 看破后的反击鞭
  dur: 34, hitF: 2,
  start(F) { F.noBelt = true; F.beltLen = 0; if (Math.abs(F.opp.x - F.x) > 4) F.face = sgn(F.opp.x - F.x); },
  end(F) { F.noBelt = false; F.beltLen = 0; },
  run(F, f) {
    if (f === 1) sfx('whip');
    if (f >= 2 && f <= 8) {
      F.beltLen = Math.min(380, (f - 1) * 70); F.beltAmp = 8;
      if (f === 4) sfx('crack');
      F.strike('ctr', { x0: 20, x1: 30 + F.beltLen, y0: -180, y1: -40 }, { dmg: 70, kb: 9, kbY: -9, type: 'knock', unblock: true, fx: 'gold', shock: 1, heavy: true, hitstop: 10, sfx: 'thunder' });
    } else if (f > 8 && f <= 22) { F.beltLen = Math.max(0, F.beltLen - 30); F.beltAmp = 20; } else F.beltLen = 0;
  },
  pose(F, f) { return f < 23 ? P({ lean: 0.3, aF: [1.55, 0.05], aB: [-0.3, 0.9], lF: [0.75, -0.5], lB: [-0.6, 0], prop: 'belt' }) : P({ prop: 'coil' }); }
};
ACT.gold_d3 = {   // 奶牛铃铛：插铃
  dur: 26,
  run(F, f) {
    if (f === 3) sfx('swing');
    if (f === 10) { const b = F.bell(); if (b) b.dead = true; game.ents.push(new Bell(F)); sfx('bell'); dust(F.x, GROUND, 5); }
  },
  pose(F, f) { return f < 18 ? P({ lean: 0.4, bob: 16, aF: [0.5, 0.2], aB: [0.6, 1.4], lF: [0.95, -1.3], lB: [-0.5, -0.7], hd: 0.2 }) : P({}); }
};
ACT.gold_d3w = {  // 铃铛瞬雷：瞬移回铃铛，路上留雷
  dur: 30, threat: { range: 2000, kind: 'tele', unblock: true },
  start(F) { F.inv = Math.max(F.inv, 14); sfx('charge'); },
  run(F, f) {
    const b = F.bell();
    if (f < 6 && b) { boltFx(b.x + rnd(-20, 20), GROUND - rnd(40, 160), b.x, GROUND - 60, '#fff3a0', 5, 2); const a = rnd(TAU); boltFx(F.x + Math.cos(a) * 60, F.y - 110 + Math.sin(a) * 60, F.x, F.y - 110, '#fff3a0', 5, 2); }
    if (f === 6 && b) {
      const ox = F.x, nx = b.x; b.dead = true;
      F.x = nx; F.y = GROUND; F.vx = 0; F.vy = 0; F.hidden = 3;
      if (Math.abs(F.opp.x - F.x) > 4) F.face = sgn(F.opp.x - F.x);
      for (let i = 0; i < 3; i++) boltFx(ox, GROUND - 60 - i * 50, nx, GROUND - 60 - (2 - i) * 50, i === 1 ? '#9fe6ff' : '#fff3a0', 18, 4 - i * 0.5);
      poofAt(ox, GROUND - 100, 8); sfx('teleport'); game.flash = Math.max(game.flash, 0.18);
      const o = F.opp, lo = Math.min(ox, nx) - 30, hi = Math.max(ox, nx) + 30;
      if (Math.abs(nx - ox) > 60 && o.x > lo && o.x < hi)
        applyHit(F, o, { src: 'warp', dmg: 55, kb: 6, kbY: -10, type: 'knock', unblock: true, fx: 'gold', shock: 1, heavy: true, dirX: sgn(nx - ox) || F.face, sfx: 'thunder', hitstop: 10, hy: o.y - 120 });
    }
  },
  pose(F, f) { return f < 6 ? P({ lean: 0.35, bob: 14, aF: [0.3, 1.9], aB: [-0.4, 1.2], lF: [0.9, -1.4], lB: [-0.6, -0.9] }) : f < 18 ? P({ lean: -0.1, aF: [2.9, 0.1], aB: [0.4, 1.0], hd: -0.1 }) : P({}); }
};
ACT.gold_a2 = {   // 雷霆落：垂直砸地 + 冲击波
  dur: 90, air: true, noGrav: true, hitF: 8, threat: { range: 230, kind: 'melee' },
  start(F) { F.vx = 0; F.vy = 0; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('charge'); },
  run(F, f) {
    if (f < 7) { F.vy = -1.2; if (f % 2 === 0) boltFx(F.x + rnd(-60, 60), 0, F.x, F.y - 110, '#fff3a0', 6, 3); }
    if (f === 7) { F.vy = 23; F.vx = F.face * 1.5; sfx('zap'); }
    if (f >= 7 && F.landF < 0) {
      if (f % 2 === 0) { F.addGhost(); boltFx(F.x + rnd(-14, 14), F.y - 260, F.x, F.y - 40, '#fff3a0', 5, 2.5); }
      F.strike('td', { x0: -44, x1: 48, y0: -150, y1: 20 }, { dmg: 42, kb: 3, kbY: -6, fx: 'gold', shock: 1, hitstop: 6 });
    }
    if (f > 7 && F.grounded && F.landF < 0) {
      F.landF = f; F.vx = 0; sfx('thunder'); game.shake = Math.max(game.shake, 12); game.flash = Math.max(game.flash, 0.16);
      F.strike('sw', { x0: -175, x1: 175, y0: -90, y1: 10 }, { dmg: 48, kb: 4, kbY: -11, type: 'launch', fx: 'gold', shock: 1, heavy: true, hitstop: 9, sfx: 'heavy', hy: GROUND - 50 });
      for (const e of game.ents) if (e instanceof EggTrap && !e.dead && Math.abs(e.x - F.x) < 200) { e.dead = true; hitFx(e.x, GROUND - 10, 'egg', false); }
      part({ x: F.x, y: GROUND, type: 'wave', col: '#fff3a0', life: 20, size: 20, grow: 9, glow: true, drag: 1 });
      part({ x: F.x, y: GROUND, type: 'wave', col: '#9fe6ff', life: 16, size: 10, grow: 7, glow: true, drag: 1 });
      for (let i = 0; i < 4; i++) boltFx(F.x + rnd(-170, 170), GROUND - rnd(90, 200), F.x + rnd(-40, 40), GROUND, '#fff6b0', 14, 4);
      dust(F.x - 60, GROUND, 8, -1); dust(F.x + 60, GROUND, 8, 1);
    }
    if (F.landF >= 0 && f >= F.landF + 16) F.endAct();
  },
  pose(F, f) {
    if (f < 7) return P({ lean: 0.1, lF: [1.2, -2.0], lB: [0.3, -1.8], aF: [2.9, 0.2], aB: [2.7, 0.3], hd: -0.2 });
    if (F.landF < 0) return P({ lean: 0.05, lF: [0.25, -0.2], lB: [-0.2, -0.3], aF: [2.95, 0.05], aB: [2.85, 0.05], hd: 0.1 });
    return P({ bob: 22, lean: 0.4, lF: [1.1, -1.6], lB: [-0.6, -0.9], aF: [0.4, 0.3], aB: [-0.3, 0.6], hd: 0.25 });
  }
};

// ---------- 隆帝·拳王附身后的拳击招式（↓I 升龙炎拳、↓O 直播开麦不变） ----------
const JAB = P({ lean: 0.32, aF: [1.57, 0.05], aB: [0.6, 2.35], lF: [0.65, -0.45], lB: [-0.5, 0] });
const JAB2 = P({ lean: 0.38, aB: [1.6, 0.05], aF: [0.8, 2.2], lF: [0.6, -0.5], lB: [-0.55, 0] });
ACT.red_b1 = {   // 刺拳风压
  dur: 24, hitF: 4, threat: { range: 420, kind: 'melee' },
  run(F, f) {
    if (f === 1) { F.vx = F.face * 3; sfx('swing'); }
    if (f >= 3 && f <= 5) F.strike('jab', { x0: 18, x1: 108, y0: -185, y1: -110 }, { dmg: 30, stun: 16, kb: 3, fx: 'red' });
    if (f === 4) { game.ents.push(new FistWave(F)); sfx('fire'); }
  },
  pose(F, f) { return f < 3 ? P({ lean: 0.15, aF: [0.8, 2.2], aB: [0.6, 2.35] }) : f < 14 ? JAB : P({}); }
};
ACT.red_b2 = {   // 疾风连打
  dur: 58, hitF: 8, threat: { range: 320, kind: 'melee' },
  run(F, f) {
    const o = F.opp, rel = (o.x - F.x) * F.face;
    if (f < 6) F.vx = 0;
    else if (f < 38) {
      F.vx = (rel > 74 || rel < 0) ? F.face * 8 : F.face * 0.4;
      if (f >= 8 && (f - 8) % 4 === 0) { sfx('swing'); const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 1, 0.7); }
      if (f >= 8 && (f - 8) % 4 < 2) F.strike('p' + Math.floor((f - 8) / 4), { x0: 15, x1: 104, y0: -190, y1: -95 }, { dmg: 15, stun: 16, kb: 1.2, fx: 'red', hitstop: 2 });
      if (f % 3 === 0) F.addGhost();
    } else {
      F.vx *= 0.7;
      if (f === 39) sfx('heavy');
      if (f >= 39 && f <= 43) F.strike('fin', { x0: 15, x1: 112, y0: -195, y1: -95 }, { dmg: 55, kb: 10, kbY: -7, type: 'knock', fx: 'red', heavy: true, burn: 1, hitstop: 9 });
    }
  },
  pose(F, f) {
    if (f < 6) return P({ lean: 0.3, bob: 10, aF: [0.75, 2.3], aB: [0.55, 2.4], lF: [0.7, -0.8], lB: [-0.5, -0.3] });
    if (f < 38) return Math.floor((f - 8) / 4) % 2 ? JAB2 : JAB;
    return f < 50 ? P({ lean: 0.48, aF: [1.6, 0.0], aB: [0.4, 2.3], lF: [0.9, -0.6], lB: [-0.8, 0] }) : P({});
  }
};
ACT.red_b3 = {   // 致命勾拳：起手慢，无法防御
  dur: 46, hitF: 13, threat: { range: 170, kind: 'melee', unblock: true },
  start(F) { sfx('charge'); },
  run(F, f) {
    if (f < 13) { const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 2, 1.1); }
    if (f === 13) { F.vx = F.face * 7; sfx('swing'); sfx('fire'); }
    if (f >= 13 && f <= 17) {
      const r = F.strike('hook', { x0: 10, x1: 115, y0: -205, y1: -90 }, { dmg: 85, kb: 13, kbY: -9, type: 'knock', unblock: true, fx: 'red', heavy: true, burn: 1, hitstop: 13, sfx: 'heavy' });
      if (r === 'hit') popText(F.opp.x, F.opp.y - 320, '致命一击!', '#ff6a4a', 30, 48);
    }
    if (f > 17) F.vx *= 0.75;
  },
  pose(F, f) {
    if (f < 13) return P({ lean: -0.15, bob: 6, aF: [0.2, 1.6], aB: [0.7, 2.3], lF: [0.5, -0.5], lB: [-0.6, -0.4], hd: 0.05 });
    return f < 30 ? P({ lean: 0.5, aF: [1.9, 1.1], aB: [0.4, 2.3], lF: [0.9, -0.6], lB: [-0.7, 0], hd: 0.1 }) : P({});
  }
};
ACT.red_bd1 = {  // 摇闪反击：低头往前钻（无敌），钻到身前打腹部
  dur: 42, hitF: 18, threat: { range: 220, kind: 'melee' },
  start(F) { F.inv = Math.max(F.inv, 17); F.vx = F.face * 10; sfx('dash'); },
  run(F, f) {
    if (f < 16) { F.vx *= 0.94; if (f % 2 === 0) F.addGhost(); } else F.vx *= 0.6;
    if (f === 17) sfx('swing');
    if (f >= 17 && f <= 21) F.strike('body', { x0: 10, x1: 112, y0: -150, y1: -60 }, { dmg: 55, kb: 7, kbY: -7, type: 'knock', fx: 'red', heavy: true, burn: 1, hitstop: 10, sfx: 'heavy' });
  },
  pose(F, f) {
    if (f < 16) { const w = Math.sin(f * 0.5) * 0.25; return P({ lean: 0.75 + w, bob: 34, aF: [0.9, 2.2], aB: [0.7, 2.3], lF: [1.1, -1.4], lB: [-0.6, -0.9], hd: 0.3 }); }
    return f < 30 ? P({ lean: 0.4, bob: 16, aF: [1.35, 0.25], aB: [0.6, 2.3], lF: [0.9, -1.0], lB: [-0.6, -0.4] }) : P({});
  }
};
ACT.red_ba2 = {  // 天降重拳：空中斜向俯冲一拳，打中弹起
  dur: 90, air: true, noGrav: true, hitF: 7, threat: { range: 320, kind: 'melee' },
  start(F) { F.vx *= 0.2; F.vy = Math.min(F.vy, 0) * 0.3 - 2; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('fire'); },
  run(F, f) {
    if (f < 6) { F.vy *= 0.6; F.vx *= 0.7; const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 2, 1); }
    if (f === 6) { F.vx = F.face * 11; F.vy = 13; sfx('dash'); }
    if (f >= 6 && F.landF < 0) {
      const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 2, 1.2); if (f % 2 === 0) F.addGhost();
      const r = F.strike('dpunch', { x0: -5, x1: 90, y0: -110, y1: 15 }, { dmg: 56, kb: 6, kbY: -8, type: 'knock', fx: 'red', burn: 1, hitstop: 8 });
      if (r === 'hit' || r === 'block') { F.endAct(); F.vy = -11; F.vx = -F.face * 2.5; F.airAtk = 1; F.flipT = 0; return; }
    }
    if (f > 6 && F.grounded && F.landF < 0) { F.landF = f; F.vx *= 0.3; dust(F.x, GROUND, 10); sfx('land'); }
    if (F.landF >= 0) { F.vx *= 0.7; if (f >= F.landF + 14) F.endAct(); }
  },
  pose(F, f) {
    if (f < 6) return P({ lean: -0.1, lF: [1.0, -1.8], lB: [0.3, -1.6], aF: [-0.4, 2.4], aB: [0.6, 2.3], hd: -0.1 });
    if (F.landF < 0) return P({ lean: 0.55, lF: [0.2, -0.8], lB: [-0.5, -0.9], aF: [1.05, 0.05], aB: [0.6, 2.3], hd: 0.3 });
    return P({ bob: 16, lean: 0.35, lF: [0.9, -1.3], lB: [-0.5, -0.8], aF: [0.8, 2.2], aB: [0.6, 2.3] });
  }
};

// ---------- 安皇·爆衣变身后的肌肉招式（变身期间技能键换成这些） ----------
ACT.gold_m1 = {   // 蛮牛冲撞：冲刺中能硬吃一下攻击
  dur: 46, hitF: 7, armor: 26, threat: { range: 430, kind: 'melee' },
  start(F) { F.rushHit = false; F.vx = 0; },
  run(F, f) {
    if (f === 6) { sfx('dash'); sfx('swing'); }
    if (f >= 6 && f < 26 && !F.rushHit) {
      F.vx = F.face * 13;
      if (f % 2 === 0) F.addGhost(); if (f % 3 === 0) dust(F.x, GROUND, 2, -F.face);
      const r = F.strike('rush', { x0: 0, x1: 82, y0: -205, y1: -40 }, { dmg: 62, kb: 11, kbY: -7, type: 'knock', fx: 'bulk', heavy: true, sfx: 'heavy', hitstop: 9 });
      if (r === 'hit' || r === 'block') F.rushHit = true;
    } else F.vx *= 0.72;
  },
  pose(F, f) {
    if (f < 6) return P({ lean: 0.4, bob: 12, aF: [0.7, 1.9], aB: [0.3, 1.7], lF: [0.8, -1.1], lB: [-0.6, -0.5], hd: 0.2 });
    if (f < 28) { const run = Math.floor(f / 3) % 2; return P({ lean: 0.62, bob: 8, aF: [1.0, 2.0], aB: [-0.3, 1.5], lF: run ? [0.9, -1.0] : [0.2, -0.3], lB: run ? [-0.7, -0.4] : [-0.2, -1.2], hd: 0.25 }); }
    return P({ lean: 0.3, bob: 6, aF: [0.8, 1.6], aB: [0.3, 1.6] });
  }
};
ACT.gold_m2 = {   // 熊抱背摔：扑上去抱住往身后砸，无法防御
  dur: 58, hitF: 9, threat: { range: 210, kind: 'grab', unblock: true },
  start(F) { F.hugF = -1; F.vx = 0; },
  run(F, f) {
    if (f === 7) { F.vx = F.face * 9; sfx('swing'); }
    if (f >= 7 && f <= 14 && F.hugF < 0) {
      const r = F.strike('hug', { x0: 0, x1: 96, y0: -205, y1: -30 }, { dmg: 95, kb: 7, kbY: -15, type: 'knock', unblock: true, fx: 'bulk', heavy: true, sfx: 'heavy', hitstop: 14, dirX: -F.face, hy: F.y - 150 });
      if (r === 'hit') { F.hugF = f; F.vx = 0; game.shake = Math.max(game.shake, 16); popText(F.x, F.y - 300, '背摔!', '#ffb36b', 32, 48); dust(F.x - F.face * 60, GROUND, 12); }
    }
    if (f > 14 || F.hugF >= 0) F.vx *= 0.7;
  },
  pose(F, f) {
    if (f < 7) return P({ lean: 0.3, bob: 12, aF: [1.3, 0.6], aB: [1.1, 0.7], lF: [0.8, -1.0], lB: [-0.6, -0.5] });
    if (F.hugF >= 0 && f < F.hugF + 26) return P({ lean: -0.95, bob: 10, aF: [3.05, 0.15], aB: [2.95, 0.2], lF: [0.6, -0.9], lB: [-0.3, -0.6], hd: -0.45 });
    if (f < 22) return P({ lean: 0.5, bob: 6, aF: [1.65, 0.35], aB: [1.5, 0.45], lF: [0.9, -0.7], lB: [-0.8, -0.2] });
    return P({});
  }
};
ACT.gold_m3 = {   // 震地踏：跺地放出沿地面冲出去的地裂冲击波
  dur: 42, hitF: 14,
  run(F, f) {
    if (f === 2) sfx('charge');
    if (f === 14) {
      sfx('heavy'); sfx('thunder'); game.shake = Math.max(game.shake, 13);
      const fx = F.x + F.face * 30;
      part({ x: fx, y: GROUND, type: 'wave', col: '#ffd9a0', life: 20, size: 20, grow: 8, glow: true, drag: 1 });
      part({ x: fx, y: GROUND, type: 'crack', rot: 1, size: 60, life: 60, col: '#2a2230', drag: 1 });
      dust(fx - 30, GROUND, 8, -1); dust(fx + 30, GROUND, 8, 1);
      game.ents.push(new Quake(F));
      F.strike('stomp', { x0: -50, x1: 100, y0: -70, y1: 10 }, { dmg: 35, kb: 4, kbY: -10, type: 'launch', fx: 'bulk', hitstop: 6, hy: GROUND - 40 });
    }
  },
  pose(F, f) {
    if (f < 14) return P({ lean: -0.12, bob: -2, lF: [1.75, -1.75], lB: [-0.1, -0.1], aF: [1.3, 1.6], aB: [1.0, 1.7], hd: -0.05 });
    return f < 30 ? P({ lean: 0.32, bob: 16, lF: [0.85, -0.5], lB: [-0.6, -0.7], aF: [0.6, 1.1], aB: [0.4, 1.3], hd: 0.15 }) : P({});
  }
};
ACT.gold_md1 = {  // 擎天上勾：起手无敌的对空上勾拳
  dur: 88, hitF: 3, threat: { range: 170, kind: 'melee' },
  start(F) { F.inv = Math.max(F.inv, 11); F.landF = -1; F.vx = 0; sfx('charge'); },
  run(F, f) {
    if (f === 3) { F.vy = -14.5; F.vx = F.face * 2.4; F.y = Math.min(F.y, GROUND - 1); sfx('swing'); }
    if (f >= 3 && f <= 13) {
      const air = !F.opp.grounded;
      const r = F.strike('up', { x0: -5, x1: 88, y0: -265, y1: -40 }, { dmg: 76, kb: 3, kbY: -15.5, type: 'launch', fx: 'bulk', heavy: true, hitstop: 11, sfx: 'heavy' });
      if (r === 'hit' && air) popText(F.opp.x, F.opp.y - 330, '对空!', '#ffcf5a', 30, 46);
    }
    if (f >= 3 && f <= 20 && F.landF < 0 && f % 2 === 0) F.addGhost();
    if (f > 5 && F.grounded && F.landF < 0) { F.landF = f; F.vx = 0; dust(F.x, GROUND, 8); sfx('land'); }
    if (F.landF >= 0 && f >= F.landF + 14) F.endAct();
  },
  pose(F, f) {
    if (f < 3) return P({ lean: 0.35, bob: 16, aF: [0.4, 1.9], aB: [0.3, 1.8], lF: [0.9, -1.3], lB: [-0.6, -0.7] });
    if (F.landF < 0) return P({ lean: -0.15, aF: [3.0, 0.1], aB: [0.5, 1.6], lF: [1.3, -1.6], lB: [-0.15, -0.3], hd: -0.25 });
    return P({ bob: 14, lean: 0.3, lF: [0.85, -1.25], lB: [-0.45, -0.7], aF: [0.5, 1.3], aB: [0.2, 1.5], hd: 0.2 });
  }
};
ACT.gold_md2 = {  // 金刚硬气功：绷紧肌肉硬吃一下（只掉三成血），立刻回敬重拳
  dur: 44, parry: 28,
  start(F) { sfx('charge'); },
  onParry(F, att, p) {
    const d = Math.max(1, Math.round(p.dmg * 0.3));
    F.hp = Math.max(1, F.hp - d); att.stats.dmg += d;
    game.hitstop = Math.max(game.hitstop, 12); F.inv = Math.max(F.inv, 22); F.flash = 5;
    const y = F.y - 130;
    part({ x: F.x, y, type: 'ring', col: '#ffd9a0', life: 16, size: 26, grow: 9, glow: true });
    part({ x: F.x, y, type: 'flash', col: '255,210,150', life: 12, size: 200, glow: true });
    popText(F.x, F.y - 290, '硬气功!', '#ffb36b', 34, 50); popText(F.x + 30, F.y - 250, '-' + d, '#fff', 22, 34); sfx('block'); sfx('heavy');
    F.beginAct('gold_md2c');
  },
  run(F, f) { if (f <= 28 && f % 4 === 0) part({ x: F.x + rnd(-30, 30), y: F.y - rnd(60, 200), vy: -1.5, type: 'spark', col: '#ffd9a0', size: 2, life: 12, glow: true }); },
  pose(F, f) { return f < 30 ? P({ lean: -0.05, bob: 6, aF: [2.0, 1.5], aB: [2.3, 1.35], lF: [0.5, -0.5], lB: [-0.45, -0.25], hd: -0.05 }) : P({}); }
};
ACT.gold_md2c = { // 硬气功后的回敬重拳
  dur: 32, hitF: 4,
  start(F) { if (Math.abs(F.opp.x - F.x) > 4) F.face = sgn(F.opp.x - F.x); F.vx = F.face * 8; sfx('swing'); },
  run(F, f) {
    F.vx *= 0.8;
    if (f >= 3 && f <= 8) F.strike('kp', { x0: 10, x1: 115, y0: -195, y1: -80 }, { dmg: 80, kb: 12, kbY: -8, type: 'knock', unblock: true, fx: 'bulk', heavy: true, hitstop: 12, sfx: 'heavy' });
  },
  pose(F, f) { return f < 3 ? P({ lean: 0.1, aF: [0.6, 1.9], aB: [0.6, 1.6] }) : f < 22 ? P({ lean: 0.45, aF: [1.6, 0.05], aB: [0.2, 1.9], lF: [0.8, -0.5], lB: [-0.7, 0] }) : P({}); }
};
ACT.gold_ma2 = {  // 泰山压顶：空中斜着用身体压下去，落地震飞周围
  dur: 90, air: true, noGrav: true, hitF: 8, threat: { range: 280, kind: 'melee' },
  start(F) { F.vx *= 0.2; F.vy = 0; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('charge'); },
  run(F, f) {
    if (f < 8) F.vy = -1.4;
    if (f === 8) { F.vx = F.face * 8.5; F.vy = 17; sfx('dash'); }
    if (f >= 8 && F.landF < 0) {
      if (f % 2 === 0) F.addGhost();
      F.strike('bf', { x0: -40, x1: 80, y0: -150, y1: 20 }, { dmg: 45, kb: 4, kbY: -6, fx: 'bulk', hitstop: 6 });
    }
    if (f > 8 && F.grounded && F.landF < 0) {
      F.landF = f; F.vx = 0; sfx('heavy'); sfx('land'); game.shake = Math.max(game.shake, 15);
      F.strike('quake', { x0: -180, x1: 200, y0: -90, y1: 10 }, { dmg: 52, kb: 5, kbY: -12, type: 'launch', fx: 'bulk', heavy: true, hitstop: 9, sfx: 'heavy', hy: GROUND - 50 });
      for (const e of game.ents) if (e instanceof EggTrap && !e.dead && Math.abs(e.x - F.x) < 200) { e.dead = true; hitFx(e.x, GROUND - 10, 'egg', false); }
      part({ x: F.x + F.face * 20, y: GROUND, type: 'wave', col: '#ffd9a0', life: 22, size: 24, grow: 9, glow: true, drag: 1 });
      part({ x: F.x + F.face * 20, y: GROUND, type: 'crack', rot: 1, size: 70, life: 60, col: '#2a2230', drag: 1 });
      dust(F.x - 70, GROUND, 10, -1); dust(F.x + 70, GROUND, 10, 1);
    }
    if (F.landF >= 0 && f >= F.landF + 18) F.endAct();
  },
  pose(F, f) {
    if (f < 8) return P({ lean: -0.2, lF: [1.0, -0.4], lB: [-0.6, -0.3], aF: [2.4, 0.3], aB: [2.6, 0.3], hd: -0.15 });
    if (F.landF < 0) return P({ rot: 1.0, lean: 0.1, lF: [0.2, -0.3], lB: [-0.4, -0.4], aF: [2.2, 0.4], aB: [2.5, 0.3], hd: -0.6 });
    return P({ bob: 24, lean: 0.55, lF: [1.2, -1.7], lB: [-0.6, -0.9], aF: [0.5, 0.4], aB: [-0.2, 0.6], hd: 0.25 });
  }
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
    if (this.t === 1 || this.t === 7 || this.t === 13) { const o = F.opp; if (overlap(box, o.hurt()) && applyHit(F, o, { dmg: 24, stun: 18, kb: 2.8, fx: 'gold', dirX: this.dir, hy: this.y, shock: this.shocked ? 0 : 1 }) === 'hit') this.shocked = true; }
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
  constructor(F) { super(F); this.x = F.opp.x; this.under = true; }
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

// 荷包蛋地雷：放在地上，对手踩到会滑倒浮空
class EggTrap extends Ent {
  constructor(F) { super(F); this.x = clamp(F.x + F.face * 130, ARENA_L + 20, ARENA_R - 20); this.y = GROUND; this.life = 480; this.under = true; this.threat = { range: 0, kind: 'trap' }; }
  get armed() { return this.t >= 20; }
  update() {
    if (this.dead) return;
    this.t++;
    const o = this.owner.opp;
    if (this.armed && o.grounded && Math.abs(o.x - this.x) < 42 && !['down', 'getup', 'ko', 'launched'].includes(o.state)) {
      const r = applyHit(this.owner, o, { src: 'trap', dmg: 40, type: 'launch', kb: 2.5, kbY: -13, unblock: true, fx: 'egg', sfx: 'splat', hitstop: 9, dirX: sgn(o.x - this.owner.x) || 1, hy: GROUND - 40 });
      if (r) { this.dead = true; if (r === 'hit') popText(o.x, o.y - 300, '踩到蛋了!', '#ffd23a', 28, 50); }
    }
    if (this.armed && this.t % 9 === 0) part({ x: this.x + rnd(-30, 30), y: GROUND - 6, vy: -0.8, type: 'smoke', col: 'rgba(255,255,255,', size: 4, grow: 0.3, life: 22, drag: 0.98 });
    if (this.t > this.life) { this.dead = true; poofAt(this.x, GROUND - 10, 6); }
  }
  draw(ctx) {
    const k = Math.min(1, this.t / 8), fade = this.t > this.life - 40 ? (this.life - this.t) / 40 : 1;
    ctx.save(); ctx.translate(this.x, GROUND + 2); ctx.globalAlpha = fade; ctx.scale(k, k);
    if (this.armed) {   // 烫：边缘泛红光
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = 0.22 + 0.12 * Math.sin(this.t * 0.25), g = ctx.createRadialGradient(0, -4, 6, 0, -4, 58);
      g.addColorStop(0, `rgba(255,120,40,${a})`); g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -4, 58, 22, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(2, 2, 42, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#e2d6bd'; ctx.lineWidth = 2;
    ctx.beginPath();
    const R = [40, 34, 42, 36, 39, 33, 41, 37];
    for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = R[i % 8]; ctx.lineTo(Math.cos(a) * r, -3 + Math.sin(a) * r * 0.24); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2b52a'; ctx.beginPath(); ctx.ellipse(-3, -7, 15, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd457'; ctx.beginPath(); ctx.ellipse(-5, -9, 11, 5.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-9, -11, 4, 2, -0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
// 斜向上的激光
class BeamUp extends Ent {
  constructor(F) { super(F); this.life = 18; this.ang = 0.66; this.calc(); }
  calc() { const F = this.owner, e = eyeWorld(F); this.x = e[0] + F.face * 12; this.y = e[1] - 6; this.dx = F.face * Math.cos(this.ang); this.dy = -Math.sin(this.ang); this.len = 1100; }
  hitPt(b, r) { for (let s = 0; s < this.len; s += 22) { const px = this.x + this.dx * s, py = this.y + this.dy * s; if (px + r > b.x && px - r < b.x + b.w && py + r > b.y && py - r < b.y + b.h) return [px, py]; } return null; }
  update() {
    const F = this.owner; this.t++;
    if (F.state !== 'action' || F.actName !== 'gold_d1' || this.t > this.life) { this.dead = true; return; }
    this.calc();
    for (const en of game.ents) if (en instanceof Egg && en.owner !== F && !en.dead && this.hitPt({ x: en.x - 20, y: en.y - 15, w: 40, h: 30 }, 20)) { en.dead = true; hitFx(en.x, en.y, 'egg', false); }
    if (this.t === 1 || this.t === 7 || this.t === 13) {
      const o = F.opp, q = this.hitPt(o.hurt(), 26);
      if (q && applyHit(F, o, { dmg: 24, stun: 18, kb: 2.2, kbY: -9, fx: 'gold', dirX: F.face, hy: q[1], shock: this.shocked ? 0 : 1 }) === 'hit') this.shocked = true;
    }
    if (this.t % 2 === 0) { const s = rnd(40, 700); sparkAt(this.x + this.dx * s, this.y + this.dy * s, 1, '#fff3a0'); }
  }
  draw(ctx) {
    const k = this.t < 3 ? this.t / 3 : this.t > this.life - 3 ? Math.max(0, (this.life - this.t) / 3) : 1;
    const wob = 1 + Math.sin(this.t * 1.7) * 0.15, x2 = this.x + this.dx * this.len, y2 = this.y + this.dy * this.len;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const [w, c] of [[40, 'rgba(255,170,40,0.25)'], [24, 'rgba(255,215,90,0.65)'], [11, 'rgba(255,250,220,0.95)'], [4, '#fff']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w * k * wob; ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(x2, y2); ctx.stroke();
    }
    const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 55 * k); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(this.x, this.y, 55 * k, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
// 奶牛铃铛：安皇的瞬移标记
// 刺拳风压：飞出去的火焰拳影
class FistWave extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 110; this.y = F.y - 150; this.vx = F.face * 16; this.threat = { range: 380, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    if (this.t % 2 === 0) fireAt(this.x - this.dir * 20, this.y, 1, 0.8);
    const o = this.owner.opp;
    if (overlap({ x: this.x - 26, y: this.y - 22, w: 52, h: 44 }, o.hurt())) {
      if (applyHit(this.owner, o, { src: 'fistwave', dmg: 34, stun: 18, kb: 4, fx: 'red', dirX: this.dir, hy: this.y })) { this.dead = true; return; }
    }
    if (this.t > 22) this.dead = true;
  }
  draw(ctx) {
    const k = this.t > 16 ? (22 - this.t) / 6 : 1;
    ctx.save(); ctx.globalAlpha = 0.75 * k; ctx.globalCompositeOperation = 'lighter';
    ctx.translate(this.x, this.y); ctx.scale(this.dir, 1);
    for (let i = 1; i <= 3; i++) { ctx.strokeStyle = 'rgba(255,170,90,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20 - i * 14, -14 + i * 7); ctx.lineTo(-48 - i * 14, -14 + i * 7); ctx.stroke(); }
    const g = ctx.createRadialGradient(4, 0, 2, 4, 0, 26); g.addColorStop(0, 'rgba(255,245,200,1)'); g.addColorStop(0.5, 'rgba(255,90,50,0.9)'); g.addColorStop(1, 'rgba(200,20,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(4, 0, 26, 22, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
// 震地踏的地裂冲击波：沿地面往前冲，打站在地上的人
class Quake extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 70; this.vx = F.face * 11; this.under = true; this.threat = { range: 700, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    if (this.t % 2 === 0) burst(this.x, GROUND - 4, 2, { type: 'dot', col: '#a8988a', grav: 0.6, ang: -Math.PI / 2, spread: 0.7, smin: 4, smax: 9, lmin: 16, lmax: 26, zmin: 3, zmax: 6 });
    if (this.t % 4 === 0) dust(this.x, GROUND, 2, this.dir);
    const o = this.owner.opp;
    if (o.grounded && overlap({ x: this.x - 40, y: GROUND - 70, w: 80, h: 70 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'quake', dmg: 60, kb: 3, kbY: -14, type: 'launch', fx: 'bulk', heavy: true, dirX: this.dir, hitstop: 8, sfx: 'heavy', hy: GROUND - 60 });
      if (r) { this.dead = true; return; }
    }
    if (this.x < ARENA_L - 40 || this.x > ARENA_R + 40 || this.t > 120) this.dead = true;
  }
  draw(ctx) {
    const x = this.x, h = 46 + Math.sin(this.t * 0.9) * 8;
    ctx.save();
    ctx.fillStyle = '#6b5a4c'; ctx.strokeStyle = '#2a2230'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {   // 翘起来的地砖
      const bx = x - this.dir * i * 22, bh = h * (1 - i * 0.22);
      ctx.beginPath(); ctx.moveTo(bx - 12, GROUND + 2); ctx.lineTo(bx - 4 * this.dir, GROUND - bh); ctx.lineTo(bx + 12, GROUND + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, GROUND - 20, 0, x, GROUND - 20, 70); g.addColorStop(0, 'rgba(255,210,150,0.45)'); g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 70, GROUND - 90, 140, 100);
    ctx.restore();
  }
}
class Bell extends Ent {
  constructor(F) { super(F); this.x = clamp(F.x - F.face * 55, ARENA_L + 10, ARENA_R - 10); this.y = GROUND; this.life = 900; this.under = true; }
  update() {
    if (this.dead) return; this.t++;
    if (this.t % 14 === 0) sparkAt(this.x + 12 + rnd(-12, 12), GROUND - 60 + rnd(-6, 20), 1, '#fff3a0');
    if (this.t > this.life) { this.dead = true; poofAt(this.x, GROUND - 40, 6); }
  }
  draw(ctx) {
    const t = this.t, fade = t > this.life - 120 ? 0.4 + 0.6 * (Math.floor(t / 6) % 2) : 1, drop = Math.max(0, 1 - t / 10);
    ctx.save(); ctx.globalAlpha = fade;
    // 地上的雷纹
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const pr = 46 + Math.sin(t * 0.12) * 5;
    ctx.strokeStyle = `rgba(255,225,90,${0.35 + 0.2 * Math.sin(t * 0.2)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(this.x, GROUND + 3, pr, pr * 0.22, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,225,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(this.x, GROUND + 3, pr * 0.62, pr * 0.14, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    // 小木桩 + 奶牛纹挂带 + 铃铛（以底部为中心放大一点）
    ctx.translate(this.x, GROUND); ctx.scale(1.35, 1.35); ctx.translate(-this.x, -GROUND);
    const bx = this.x, by = GROUND - 62 - drop * 120, sw = Math.sin(t * 0.09) * 0.22 + (t < 30 ? Math.sin(t * 0.6) * (30 - t) / 60 : 0);
    ctx.fillStyle = '#7a5230'; ctx.strokeStyle = '#3d2814'; ctx.lineWidth = 2;
    roundRect(ctx, bx - 4, GROUND - 78, 8, 78, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f7f3ea'; roundRect(ctx, bx - 14, GROUND - 82, 28, 8, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1f1712'; ctx.beginPath(); ctx.ellipse(bx - 6, GROUND - 78, 4, 2.6, 0, 0, TAU); ctx.ellipse(bx + 7, GROUND - 78, 3, 2.2, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(bx + 12, by - 12 + 14); ctx.rotate(sw);
    const g = ctx.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#a87a1a'); g.addColorStop(0.45, '#ffe17a'); g.addColorStop(1, '#b8861e');
    ctx.fillStyle = g; ctx.strokeStyle = '#5a3d08'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(9, 2); ctx.lineTo(14, 30); ctx.quadraticCurveTo(0, 35, -14, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a3d08'; ctx.beginPath(); ctx.arc(0, 31, 4, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }
}
class Log extends Ent {
  constructor(x, y) { super(null); this.x = x; this.y = y; this.vy = -3; this.rot = 0; this.under = true; }
  update() { this.t++; this.vy += 0.6; this.y = Math.min(GROUND - 14, this.y + this.vy); if (this.y < GROUND - 14) this.rot += 0.06; if (this.t > 70) this.dead = true; }
  draw(ctx) {
    ctx.save(); ctx.globalAlpha = this.t > 50 ? (70 - this.t) / 20 : 1; ctx.translate(this.x, this.y); ctx.rotate(this.rot + Math.PI / 2 * Math.min(1, this.t / 20));
    ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 3; roundRect(ctx, -16, -70, 32, 120, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,30,10,0.5)'; ctx.lineWidth = 2; for (let i = -55; i < 45; i += 18) { ctx.beginPath(); ctx.moveTo(-12, i); ctx.lineTo(10, i + 6); ctx.stroke(); }
    ctx.fillStyle = '#d9a86a'; ctx.beginPath(); ctx.ellipse(0, -70, 16, 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
