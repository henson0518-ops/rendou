// ================= 粒子特效 =================
function part(o) {
  const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 30, size: 4, col: '#fff', type: 'dot', grav: 0, drag: 0.96, glow: false, rot: 0, vr: 0, grow: 0 }, o);
  p.max = p.life; (FXQ.on ? FXQ.parts : game.parts).push(p); return p;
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
  // 被防住：只留几点白火星，其余（光弧、冲击波、回弹火花）由防守特效 drawGuard 画，避免卡通爆星显得廉价
  if (kind === 'block') { sparkAt(x, y, heavy ? 8 : 5, '#eaf6ff'); part({ x, y, type: 'flash', col: '200,225,255', life: 6, size: heavy ? 70 : 45, glow: true }); return; }
  part({ x, y, type: 'ring', col: kind === 'block' ? '#8fd8ff' : '#fff', life: heavy ? 16 : 11, size: heavy ? 18 : 12, grow: heavy ? 6 : 4.5, glow: true });
  part({ x, y, type: 'flash', col: kind === 'red' ? '255,140,60' : kind === 'gold' ? '255,230,120' : kind === 'block' ? '120,200,255' : '255,255,255', life: 8, size: heavy ? 110 : 70, glow: true });
  sparkAt(x, y, heavy ? 14 : 8, kind === 'block' ? '#bfeaff' : '#fff2a8');
  if (kind === 'red') fireAt(x, y, heavy ? 12 : 6, heavy ? 1.4 : 1);
  if (kind === 'gold') { for (let i = 0; i < (heavy ? 5 : 3); i++) { const a = rnd(TAU), r = rnd(30, 70); boltFx(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, '#fff3a0', 8, 2.5); } sparkAt(x, y, 5, '#8fe3ff'); }
  if (kind === 'ember') { fireAt(x, y, 8, 1.2); burst(x, y, 14, { type: 'dot', col: '#ffb347', grav: 0.3, smin: 3, smax: 10, lmin: 16, lmax: 30, zmin: 2, zmax: 4 }); }
  if (kind === 'bulk') { burst(x, y, heavy ? 14 : 8, { type: 'dot', col: '#cfeaff', grav: 0.35, smin: 3, smax: 9, lmin: 14, lmax: 26, zmin: 2, zmax: 4 }); part({ x, y, type: 'ring', col: '#ffcf8a', life: 12, size: 16, grow: 7, glow: true }); }
  if (kind === 'flash') { part({ x, y, type: 'flash', col: '255,255,255', life: 18, size: 220, glow: true }); }
  // 漫画式打击火花 + 重击集中线
  const bc = { red: '#ff7a3a', gold: '#ffd84a', bulk: '#ffc070', ember: '#ff8a3a', flash: '#ffffff', block: '#7fd0ff' }[kind] || '#ffffff';
  hitBurst(x, y, bc, heavy ? 84 : 40, heavy ? 12 : 7);
  if (heavy && kind !== 'block') { focusFx(x, y, '#ffffff', 9, 30); embers(x, y, 6, kind === 'gold' ? '#fff3a0' : '#ffb347', 30); }
  if (heavy && kind !== 'block') { for (let i = 0; i < 9; i++) part({ x, y, type: 'streak', rot: rnd(TAU), size: rnd(60, 130), life: rnd(8, 13) | 0, col: kind === 'gold' ? '#fff3a0' : kind === 'red' ? '#ffd2a0' : '#ffffff', glow: true, drag: 1 }); }
}
// 完美防御的护盾光
function shieldFx(x, y) {
  part({ x, y, type: 'flash', col: '255,240,210', life: 8, size: 60, glow: true });
  sparkAt(x, y, 12, '#fff6e0');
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
    if (p.type === 'blood' && p.vy > 0 && p.y >= GROUND - 2) bloodLand(p);   // 血滴落地变成地上的血（纯画面）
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
      case 'flash': ctx.globalAlpha = k; drawGlow(ctx, flashSprite(p.col), p.x, p.y, p.size); break;   // 光晕用缓存贴图，手机上省很多
      case 'fire': ctx.globalAlpha = k; drawGlow(ctx, k > 0.6 ? FIRE_HOT() : FIRE_WARM(), p.x, p.y, p.size * (0.5 + 0.5 * k)); break;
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
      case 'fist': { ctx.globalAlpha = k; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.rot, 1);   // 百裂拳的拳影
        ctx.strokeStyle = 'rgba(255,190,120,0.8)'; ctx.lineWidth = 3; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-p.size * 1.2, i * p.size * 0.5); ctx.lineTo(-p.size * 3, i * p.size * 0.5); ctx.stroke(); }
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.85, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-p.size * 1.15, -p.size * 0.55, p.size * 0.4, p.size * 1.1);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(p.size * 0.3, -p.size * 0.35, p.size * 0.4, p.size * 0.2, 0, 0, TAU); ctx.fill();
        ctx.restore(); break; }
      default: if (!drawPartV2(ctx, p, k)) drawPartX(ctx, p, k); break;
      case 'text': if (game.mode === 'demo') break;   // 主页背景里电脑对打的飘字不画，免得盖住标题
        ctx.globalAlpha = Math.min(1, k * 2.5); ctx.font = /[^\x00-\x7f]/.test(p.text) ? `900 ${p.size}px ${FD}` : `italic 600 ${p.size * 1.15 | 0}px ${FN}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,8,0.85)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y); break;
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
const KNOCK_VOICE = { red: 'redOi', gold: 'goldOi' };   // 被平A第 6 下击倒时喊的语音
function applyHit(att, def, p) {
  if (def.state === 'ko' || def.inv > 0 || def.hp <= 0) return false;
  const linked = att.link && att.state === 'action' && att.actSerial === att.link.ser;   // 平A接出来的技能：倒地也打得到
  if ((def.state === 'down' || def.state === 'getup') && !p.otg && !linked) return false;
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
    def.hp = Math.max(1, def.hp - d); noteDmg(att, def, d, 'armor'); def.armorHit = true; def.flash = 5; def.hurtT = 30;
    hitFx(hx, hy, 'bulk', false); sfx('block'); popText(def.x, def.y - 280, '硬吃!', '#ffb36b', 26, 40);
    game.hitstop = Math.max(game.hitstop, 6);
    return 'block';
  }
  // 防御
  if (!p.unblock && def.state === 'guard' && def.face === -dirX && def.grounded) {
    if (def.jgWin > 0) { justGuard(att, def, p, dirX, hx, hy); return 'block'; }
    const chip = Math.max(1, Math.round(p.dmg * 0.12));
    const c0 = def.hp; def.hp = Math.max(1, def.hp - chip); noteDmg(att, def, c0 - def.hp, 'chip');
    def.blockstun = Math.round(8 + (p.stun || 16) * 0.5);
    def.vx = dirX * Math.min(8, Math.abs(p.kb || 3) * 0.8 + 1);
    def.en = Math.min(100, def.en + 2.5);
    hitFx(hx, hy, 'block', false); sfx(p.heavy || p.dmg >= 55 ? 'blockH' : 'block');
    game.hitstop = Math.max(game.hitstop, 3);
    return 'block';
  }
  // 反击：对手正在出招时被打中，伤害和硬直加成
  const counter = def.state === 'action' && def.act && !def.act.ult && def.actName !== 'dash' && !p.noScale;
  // 隆帝直播中：普攻加伤并附带灼烧
  const live = att.liveT > 0 && !p.src && att.act && att.act.normal;
  const scale = p.noScale ? 1 : Math.max(0.4, 1 - def.combo * 0.075);
  let dmg = Math.max(1, Math.round(p.dmg * scale * (att.ch.dmgMul || 1) * (counter ? 1.2 : 1) * (live ? 1.1 : 1) * (att.bulkT > 0 ? BULK_DMG : 1) * (def.bulkT > 0 ? BULK_DEF : 1) * (ULT_SRC[p.src] ? ULT_DMG : 1)));
  const burn = p.burn || 0;
  const boom = burn > 0 && def.burn >= 3 && (p.heavy || dmg >= 55);
  if (boom) dmg += 20;
  if (game.train && def.hp - dmg <= 0) def.hp += def.maxHp;   // 训练场：假人和玩家都不会被打死，血不够这一下就先补满
  def.comboDmg = (def.combo ? def.comboDmg : 0) + dmg;
  def.hp -= dmg; def.combo++; def.hurtT = 45;   // 换成受击脸（纯画面用）
  if (game.train && def === game.p2) game.train.last = dmg;
  if (game.dmgLog) { const kk = att.id + ':' + (p.src || att.actName || '?'); game.dmgLog[kk] = (game.dmgLog[kk] || 0) + dmg; }
  att.stats.dmg += dmg; att.stats.maxCombo = Math.max(att.stats.maxCombo, def.combo);
  att.en = Math.min(100, att.en + p.dmg * 0.1 + (live ? 3 : 0));
  def.en = Math.min(100, def.en + p.dmg * 0.06 * (ULT_SRC[p.src] ? ULT_EN_DEF : 1));   // 被奥义打中涨的气减半，防止对面接着放奥义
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
      liveBoom(def.x, def.y - 120, 1.3, false);   // 火焰炸开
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
  // 喷血分级：轻 / 中 / 重 / 爆（奥义、KO、超重击）
  const blood = def.hp <= 0 || dmg >= 90 || (ULT_SRC[p.src] && big) ? 3 : dmg >= 55 ? 2 : dmg >= 30 ? 1 : 0;
  vfxHit(att, def, hx, hy, dmg, big, !!ULT_SRC[p.src], dirX, blood);   // 特效 2.0 + 喷血（纯画面）
  if (ULT_SRC[p.src] && p.type === 'launch') vfxUltFinish(att, hx, hy);
  // 打击音效分级：轻 / 中 / 重 / 爆；招式自带音效时再垫一层肉感；连击越多越亮；反击加一声重音
  const tier = dmg >= 90 || (ULT_SRC[p.src] && big) ? 'crush' : dmg >= 55 ? 'heavy' : dmg >= 30 ? 'hitM' : 'hit';
  sfx(p.sfx || tier); if (p.sfx && p.sfx !== tier) sfx(tier === 'hit' ? 'thump' : tier);
  sfx('flesh');   // 拳拳到肉：每一下都垫一声闷肉响
  if (att && (att.id === 'red' || att.id === 'gold')) sfx(att.id === 'red' ? 'el_rx' : 'el_gx');   // 打中时的属性音效：隆帝烫一下的「噗嗞」，安皇电一下的「啪滋滋」
  if (blood >= 1) sfx(blood >= 3 ? 'bloodX' : blood >= 2 ? 'bloodL' : 'blood');
  if (blood >= 3) sfx('boneL'); else if (blood === 2) sfx('bone');   // 骨头碎裂声：重击一声“咔嚓”，奥义 / KO / 超重击一长串   // 喷血声：中击“噗”，重击“噗嗤”+ 血落地的啪嗒声
  if (def.combo >= 3) AU.play('combo', def.combo);
  // 被平A第 6 下（收尾击倒那一下，含没够着时飞出去的远程月牙）打中的瞬间喊一声（隆帝「oi！」、安皇本人录音）：两次之间至少隔 8 秒；冷却按帧数算，联机两边一致
  if (p.type === 'knock' && (p.src === 'n6far' || att.actName === att.id + '_n6') && def.vCd <= 0 && KNOCK_VOICE[def.id]) { def.vCd = 480; AU.voice(KNOCK_VOICE[def.id]); }
  if (counter) sfx('counter');
  // 打击感：停顿和震屏按伤害分级（重击停得更久、震得更狠，反击再多停一点）
  const hs0 = p.hitstop !== undefined ? p.hitstop : (dmg >= 55 ? 10 : 6);
  game.hitstop = Math.max(game.hitstop, Math.min(22, Math.round(hs0 * (big ? 1.25 : 1.1)) + (counter ? 4 : 0)));
  game.shake = Math.max(game.shake, p.shake || 0, ULT_SRC[p.src] && big ? 22 : dmg >= 90 ? 18 : dmg >= 55 ? 13 : dmg >= 30 ? 7 : 4);
  if (big) { game.zoom = 1; game.zx = hx; game.zy = hy; }
  if (dmg >= 70 || (ULT_SRC[p.src] && big)) impactFrame(hx, hy, { red: '255,120,60', gold: '255,220,120' }[att.id]);
  popText(def.x + rnd(-14, 14), def.y - 250, '-' + dmg, dmg >= 55 ? '#ffd23a' : '#fff', dmg >= 55 ? 30 : 24, 36);
  if (def.combo >= 2) game.comboPop = { side: att.side, n: def.combo, dmg: def.comboDmg, t: 70 };
  if (att.state === 'action') { att.hitSer = att.actSerial; att.hitAt = att.actF; }
  if (linked) att.link = null;   // 接上了   // 记下这一招打中了（技能取消用）
  return 'hit';
}
// 记伤害：不走 applyHit 的掉血（防御削血、硬吃、感电麻痹、灼烧、撞墙）也要记进战绩、连击伤害和训练场的“上一下”
function noteDmg(att, def, d, tag) {
  att.stats.dmg += d;
  if (def.combo > 0) def.comboDmg += d;
  if (game.train && def === game.p2) game.train.last = d;
  if (game.dmgLog) { const kk = att.id + ':' + tag; game.dmgLog[kk] = (game.dmgLog[kk] || 0) + d; }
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
  if (def.shockImm > 0 || def.n6Pop) return;   // 被过肩摔弹起后的这段连招不叠感电，不会接着被麻痹
  def.shock = Math.min(3, def.shock + 1); def.shockT = 360;
  if (def.shock >= 3 && def.state === 'hit') {
    def.setState('stun'); def.stunT = 55; def.paraT = 55; def.vx = 0; def.shock = 0; def.shockImm = 420; const h0 = def.hp; def.hp = Math.max(1, def.hp - 75); noteDmg(def.opp, def, h0 - def.hp, 'para');
    popText(def.x, def.y - 300, '麻痹!!', '#bfefff', 40, 60); popText(def.x + 30, def.y - 250, '-' + (h0 - def.hp), '#bfefff', 26, 36); sfx('para'); sfx('thunder');
    game.hitstop = Math.max(game.hitstop, 12); game.shake = Math.max(game.shake, 12); game.flash = Math.max(game.flash, 0.18);
    liveSky(def);   // 天雷劈下来（实时生成的电弧）
    lightPillar(def.x, '150,220,255', 22, 50); impactFrame(def.x, def.y - 120, '160,225,255');
    for (let i = 0; i < 7; i++) { const a = rnd(TAU); boltFx(def.x, def.y - 120, def.x + Math.cos(a) * 110, def.y - 120 + Math.sin(a) * 140, '#cff6ff', 14, 3); }
    part({ x: def.x, y: def.y - 120, type: 'flash', col: '150,220,255', life: 14, size: 200, glow: true });
  }
}

// ================= 动作表 =================
const ACT = {};
// 平A 六段（借鉴刀光连段：一下接一下不停，角度不断变，最后交叉 X 再一记大月牙收尾）。两人风格分开：
//   隆帝：快拳连打的拳击风格（火）——刺拳、刺拳、直拳、勾拳、上勾、交叉双拳 + 炎·重拳，出手快、单下轻
//   安皇：慢而重、带抓摔的蛮力风格（电）——重掌、反手掌、回旋鞭腿、跳劈、交叉锁抱、过肩摔，出手慢、单下重
// arcs：纯画面用的拳风 / 腿风弧光（03e_swing.js 按出招帧画），只是数据，不影响对战。
// 平A 自己不往前冲：按住前进就边打边往前走（NORM_WALK），不按就站在原地打，按住后退边打边退（见 04_fighter.js）。
//   f 第几帧开始划，len 划几帧；cx/cy 椭圆中心（相对脚下，朝右为正），rx/ry 半径，tilt 倾斜，a0 起始角，sw 划过的角度，w 粗细，big 大月牙
const N6_LOOP = 18, N6_POP_STUN = 30, RED_POP = 5, RED_LOOP = 9;
// 第六下打中时再按过平A：对手弹起来站着踉跄（N6_POP_STUN 帧硬直，每段连招只弹一次），然后自动转身从第一下接着打。
// N6_LOOP：安皇从抓住算第几帧接第一下；RED_POP / RED_LOOP：隆帝炎·重拳打中后第几帧弹起 / 接第一下
function n6PopOpp(F, pullX) {
  const o = F.opp;
  if (!(o.hp > 0 && !o.n6Pop && (o.state === 'launched' || o.state === 'down'))) return;
  o.n6Pop = true; o.setState('hit'); o.hitstun = N6_POP_STUN; o.y = GROUND; o.vy = 0; o.vx = 0; o.pullX = pullX;
  popText(o.x, o.y - 260, '弹起!', F.id === 'red' ? '#ffb36b' : '#ffe680', 24, 36);
}
function n6Loop(F, next) { if (Math.abs(F.opp.x - F.x) > 20) F.face = sgn(F.opp.x - F.x); F.beginAct(next); }
// 第六下远程月牙（N6Flame / N6Bolt）还在飞：平A途中按的技能先等它打中（或飞完）再出，打中了就带 link 接得上
function n6ProjAlive(F) { for (const e of game.ents) if ((e instanceof N6Flame || e instanceof N6Bolt) && e.owner === F && !e.dead) return true; return false; }
const N_TIMES = { red: [0, 7, 14, 22, 31, 41], gold: [0, 10, 21, 34, 48, 62] };   // 连按节奏（电脑和测试用）
window.__N_TIMES = N_TIMES;   // 测试用

// 出招时垫的属性音效（真实录音，见 01_core.js 的 loadAtk）：招式放某个音效的那一下，再加一层火 / 电的声音。键是「角色_招式」，值是 { 招式里原来的音效名: 属性音效 }
// 不要用打击类的音效名（hit / hitM / heavy / crush / flesh …）当触发，那些打中时也会响，会重复
const ELEM_SFX = {
  red_n1: { swing: 'rj' }, red_n2: { swing: 'rj' }, red_n3: { swing: 'rj' }, red_n4: { swing: 'rh' }, red_n5: { swing: 'ru' }, red_n6: { swing: 'rj', fire: 'rb' }, red_airk: { swing: 'rj' },
  red_s1: { swing: 'rb' }, red_s2: { fire: 'rr', swing: 'rj' }, red_d1: { throw: 'rm' }, red_d2: { swing: 'ru' }, red_a2: { dash: 'rd' },
  red_b1: { swing: 'rj' }, red_b2: { swing: 'rj' }, red_b3: { swing: 'rh', fire: 'rb' }, red_bd1: { swing: 'rh' }, red_ba2: { dash: 'rd' },
  gold_n1: { swing: 'gj' }, gold_n2: { swing: 'gj' }, gold_n3: { swing: 'gk' }, gold_n4: { swing: 'gk' }, gold_n5: { swing: 'gj', zap: 'gg' }, gold_n6: { swing: 'gg' }, gold_airk: { swing: 'gj' },
  gold_s1: { charge: 'gs', zap: 'gj' }, gold_s2: { whip: 'gw' }, gold_d2c: { whip: 'gw' }, gold_d3w: { teleport: 'gl' }, gold_a2: { thunder: 'gl' },
  gold_m1: { swing: 'gb' }, gold_m2: { swing: 'gg' }, gold_m3: { thunder: 'gb' }, gold_md1: { swing: 'gb' }, gold_md2c: { swing: 'gb' }, gold_ma2: { land: 'gg' }
};

// ---------- 隆帝：拳击连打 ----------
ACT.red_n1 = {   // 刺拳：起手一闪
  dur: 13, chain: 6, next: 'red_n2', normal: true, hitF: 3, threat: { range: 130, kind: 'melee' },
  arcs: [{ f: 1, len: 3, cx: 75, cy: -150, rx: 95, ry: 50, tilt: -0.08, a0: -2.3, sw: 2.6, w: 24 }],   // 刺拳：从后上方甩到前面的一道扁火月牙
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3 && f <= 5) F.strike('n1', { x0: 18, x1: 96, y0: -175, y1: -100 }, { dmg: 20, stun: 16, kb: 2, fx: 'red', hitstop: 7, shake: 6 }); },
  pose(F, f) { return f < 2 ? P({ lean: 0.15, aF: [0.6, 1.9], aB: [0.5, 1.85] }) : f < 8 ? P({ lean: 0.28, bob: 3, aF: [1.57, 0.05], aB: [0.4, 1.95], lF: [0.6, -0.45], lB: [-0.45, 0] }) : P({}); }
};
ACT.red_n2 = {   // 第二记刺拳，更快
  dur: 13, chain: 6, next: 'red_n3', normal: true, hitF: 3, threat: { range: 130, kind: 'melee' },
  arcs: [{ f: 1, len: 3, cx: 75, cy: -142, rx: 95, ry: 50, tilt: 0.08, a0: 2.3, sw: -2.6, w: 24 }],   // 第二下刺拳：从后下方翻上来，和第一下上下对着
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3 && f <= 5) F.strike('n2', { x0: 18, x1: 98, y0: -175, y1: -100 }, { dmg: 20, stun: 16, kb: 2, fx: 'red', hitstop: 7, shake: 6 }); },
  pose(F, f) { return f < 2 ? P({ lean: 0.2, aF: [0.9, 1.6], aB: [0.5, 1.85] }) : f < 8 ? P({ lean: 0.32, bob: 4, aF: [1.6, 0.02], aB: [0.45, 1.9], lF: [0.65, -0.45], lB: [-0.5, 0] }) : P({}); }
};
ACT.red_n3 = {   // 后手直拳：拧腰送肩
  dur: 15, chain: 7, next: 'red_n4', normal: true, hitF: 4, threat: { range: 140, kind: 'melee' },
  arcs: [{ f: 2, len: 3, cx: 85, cy: -140, rx: 115, ry: 60, tilt: 0, a0: -2.4, sw: 2.7, w: 28 }],   // 后手直拳：更长更宽的火月牙
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 4 && f <= 6) F.strike('n3', { x0: 18, x1: 106, y0: -172, y1: -95 }, { dmg: 24, stun: 18, kb: 2.6, fx: 'red', hitstop: 8, shake: 8, sfx: 'hitM' }); },
  pose(F, f) { return f < 3 ? P({ lean: 0.05, aB: [0.2, 1.2], aF: [0.9, 1.7] }) : f < 10 ? P({ lean: 0.4, bob: 4, aB: [1.6, 0.04], aF: [0.4, 1.9], lF: [0.72, -0.5], lB: [-0.6, 0] }) : P({}); }
};
ACT.red_n4 = {   // 左勾拳：横着兜一大圈
  dur: 16, chain: 8, next: 'red_n5', normal: true, hitF: 5, threat: { range: 135, kind: 'melee' },
  arcs: [{ f: 2, len: 3, cx: 65, cy: -150, rx: 95, ry: 62, tilt: -0.05, a0: -2.5, sw: 3.0, w: 28 }],   // 勾拳：横着兜一大圈
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 5 && f <= 7) F.strike('n4', { x0: 10, x1: 104, y0: -180, y1: -95 }, { dmg: 24, stun: 20, kb: 2.8, fx: 'red', hitstop: 8, shake: 8, sfx: 'hitM' }); },
  pose(F, f) { return f < 3 ? P({ lean: -0.1, bob: 4, aF: [0.3, 2.2], aB: [0.6, 1.8] }) : f < 11 ? P({ lean: 0.38, bob: 6, aF: [1.35, 1.35], aB: [0.6, 1.9], lF: [0.6, -0.6], lB: [-0.55, -0.1], hd: 0.05 }) : P({}); }
};
ACT.red_n5 = {   // 上勾拳：从下往上竖着掀
  dur: 18, chain: 9, next: 'red_n6', normal: true, hitF: 5, threat: { range: 125, kind: 'melee' },
  arcs: [{ f: 2, len: 4, cx: 75, cy: -130, rx: 60, ry: 125, tilt: 0.1, a0: 1.8, sw: -3.3, w: 28 }],   // 上勾：从下往上掀的竖月牙
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 5 && f <= 7) F.strike('n5', { x0: 10, x1: 96, y0: -215, y1: -70 }, { dmg: 26, stun: 22, kb: 2.4, fx: 'red', hitstop: 9, shake: 10, sfx: 'hitM' }); },
  pose(F, f) { return f < 3 ? P({ lean: 0.25, bob: 16, aF: [0.2, 2.3], aB: [0.6, 1.9], lF: [0.8, -1.1], lB: [-0.5, -0.9] }) : f < 12 ? P({ lean: -0.12, bob: -4, aF: [2.6, 0.5], aB: [0.6, 1.9], lF: [0.45, -0.2], lB: [-0.35, -0.1], hd: -0.15 }) : P({}); }
};
ACT.red_n6 = {   // 收尾：双拳交叉打出 X，再一记炎·重拳，火焰月牙横着推出去
  dur: 34, chain: 17, normal: true, n6: true, hitF: 4, threat: { range: 420, kind: 'melee' },
  cancelF: F => !F.hitIds.has('n6') && n6ProjAlive(F) ? 999 : 14,   // 重拳打中后才能接技能（交叉双拳那下不行）；火焰月牙脱手飞出去了就等它打中
  start(F) { F.n6Again = false; },
  arcs: [
    { f: 2, len: 2, cx: 85, cy: -145, rx: 40, ry: 105, tilt: 0.7, a0: -1.5, sw: 3.0, w: 22 },    // 交叉双拳：两道短而直的斜线
    { f: 4, len: 2, cx: 85, cy: -145, rx: 40, ry: 105, tilt: -0.7, a0: -1.5, sw: 3.0, w: 22 },
    { f: 10, len: 4, cx: 120, cy: -142, rx: 220, ry: 60, tilt: 0, a0: -2.9, sw: 3.0, w: 34, big: true },   // 炎·重拳：一道又长又宽的火焰月牙推出去
  ],
  run(F, f, inp) {
    if (f === 1) sfx('swing');
    if (f === 4) sfx('swing');
    if (f >= 6 && !F.n6Again && !F.qSk && inp && inp.take('atk')) F.n6Again = true;   // 再按平A = 要接着连
    if (F.n6Again && F.hitIds.has('n6') && !F.qSk) {   // 炎·重拳近身打中：对手弹起、拉回身前，再从第一下接着打
      if (f === F.hitAt + RED_POP) n6PopOpp(F, F.x + F.face * 85);
      if (f === F.hitAt + RED_LOOP && F.opp.state === 'hit' && F.opp.n6Pop) { n6Loop(F, 'red_n1'); return; }
    }
    if (f >= 5 && f <= 6) F.strike('n6x', { x0: 15, x1: 112, y0: -205, y1: -80 }, { dmg: 18, stun: 20, kb: 1.2, fx: 'red', hitstop: 7, shake: 8 });
    if (f === 9) { sfx('fire'); dust(F.x, F.y, 4, F.face); }
    if (f >= 11 && f <= 14) {
      const r = F.strike('n6', { x0: 10, x1: 160, y0: -185, y1: -80 }, { dmg: 44, kb: 9, kbY: -8, type: 'knock', fx: 'red', heavy: true, burn: 1, hitstop: 10 });
      if (r === 'hit') game.shake = Math.max(game.shake, 12);   // 收尾这一下要沉
      const q = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(q[0], q[1], 2, 1);
    }
    if (f === 14 && !F.hitIds.has('n6')) game.ents.push(new N6Flame(F));   // 拳头没够着：火焰月牙脱手飞出去，远处也能打中
  },
  pose(F, f) {
    if (f < 2) return P({ lean: 0.05, aF: [-0.6, 1.9], aB: [-0.4, 1.9] });                                     // 双拳举起
    if (f < 8) return P({ lean: 0.3, aF: [1.6, 0.1], aB: [1.25, 0.15], lF: [0.6, -0.5], lB: [-0.5, 0] });      // 交叉砸下
    if (f < 10) return P({ lean: -0.15, bob: 6, aF: [0.2, 2.2], aB: [0.5, 1.9], lF: [0.5, -0.6], lB: [-0.5, -0.2] });   // 拉拳蓄火
    if (f < 24) return P({ lean: 0.5, bob: 10, aF: [1.57, 0.02], aB: [0.2, 1.9], lF: [0.85, -0.5], lB: [-0.8, 0], hd: 0.05 });   // 炎·重拳
    return P({ lean: 0.05, bob: 4, aF: [0.9, 1.6], aB: [0.6, 1.8] });   // 收势
  }
};

// ---------- 安皇：慢而重的蛮力 + 抓摔 ----------
ACT.gold_n1 = {   // 重掌：推出去的一巴掌，起手一闪
  dur: 19, chain: 9, next: 'gold_n2', normal: true, hitF: 5, threat: { range: 135, kind: 'melee' },
  arcs: [{ f: 1, len: 5, cx: 30, cy: -118, rx: 100, ry: 118, tilt: 0.15, a0: -2.5, sw: 3.0, w: 24 }],   // 从头顶劈下来的大弧
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 5 && f <= 7) F.strike('n1', { x0: 18, x1: 100, y0: -175, y1: -95 }, { dmg: 19, stun: 22, kb: 1.6 }); },
  pose(F, f) { return f < 4 ? P({ lean: -0.15, bob: 2, aF: [2.9, 0.25], aB: [0.6, 1.6] }) : f < 12 ? P({ lean: 0.38, bob: 10, aF: [1.15, 0.1], aB: [0.3, 1.8], lF: [0.7, -0.6], lB: [-0.6, -0.1] }) : P({}); }   // 举掌过头 → 劈下
};
ACT.gold_n2 = {   // 反手掌：抡回来
  dur: 22, chain: 10, next: 'gold_n3', normal: true, hitF: 7, threat: { range: 135, kind: 'melee' },
  arcs: [{ f: 2, len: 6, cx: 30, cy: -115, rx: 145, ry: 70, tilt: 0.75, a0: -2.8, sw: 3.0, w: 26 }],   // 从斜上方抡下来砸
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 7 && f <= 9) F.strike('n2', { x0: 15, x1: 104, y0: -175, y1: -90 }, { dmg: 20, stun: 24, kb: 1.8, fx: 'gold' }); },
  pose(F, f) { return f < 5 ? P({ lean: -0.3, bob: 2, aF: [3.3, 0.5], aB: [3.0, 0.6] }) : f < 14 ? P({ lean: 0.5, bob: 14, aF: [0.85, 0.1], aB: [0.7, 0.2], lF: [0.8, -0.8], lB: [-0.65, -0.2], hd: 0.08 }) : P({}); }   // 双手抡到脑后 → 往斜下砸
};
ACT.gold_n3 = {   // 回旋鞭腿：转一整圈，腿风拉出一个圈
  dur: 26, chain: 12, next: 'gold_n4', normal: true, hitF: 8, threat: { range: 145, kind: 'melee' },
  arcs: [{ f: 3, len: 8, cx: 12, cy: -135, rx: 140, ry: 62, tilt: -0.42, a0: -3.0, sw: 6.5, w: 27 }],
  run(F, f) {
    if (f === 2) sfx('swing');
    if (f === 6) sfx('swing');
    if (f >= 8 && f <= 10) F.strike('n3', { x0: 8, x1: 124, y0: -185, y1: -78 }, { dmg: 26, stun: 26, kb: 2.2, fx: 'gold' });
  },
  pose(F, f) {
    if (f < 4) return P({ lean: -0.1, bob: 6, lF: [0.3, -0.3], lB: [-0.6, -0.4], aF: [-0.3, 1.2], aB: [1.2, 1.2] });
    if (f < 8) return P({ lean: -0.25, bob: 2, lF: [1.1, -1.2], lB: [-0.2, -0.1], aF: [-0.9, 0.6], aB: [0.9, 0.8] });
    if (f < 17) return P({ lean: -0.4, lF: [1.72, -0.08], lB: [-0.15, -0.05], aF: [-0.8, 0.5], aB: [1.4, 0.6], hd: -0.08 });
    return P({});
  }
};
ACT.gold_n4 = {   // 跳起来竖着下劈腿
  dur: 28, chain: 13, next: 'gold_n5', normal: true, hitF: 9, threat: { range: 140, kind: 'melee' },
  arcs: [{ f: 5, len: 6, cx: 48, cy: -128, rx: 70, ry: 135, tilt: 0.1, a0: -2.9, sw: 4.2, w: 27 }],
  run(F, f) {
    if (f === 2) { F.vy = -6.5; sfx('swing'); }   // 原地小跳，往前不往前由玩家按方向决定
    if (f >= 9 && f <= 11) F.strike('n4', { x0: 12, x1: 112, y0: -210, y1: -45 }, { dmg: 28, stun: 30, kb: 1.8, fx: 'gold' });
    if (f === 11 && F.grounded) { sparkAt(F.x + F.face * 70, F.y - 6, 5, '#cff6ff'); dust(F.x + F.face * 60, F.y, 4); }
  },
  pose(F, f) {
    return f < 6 ? P({ lean: -0.2, lF: [2.7, -0.15], lB: [-0.3, -0.7], aF: [-1.4, 0.4], aB: [-1.0, 0.5] })
      : f < 18 ? P({ lean: 0.3, bob: 8, lF: [1.0, -0.05], lB: [-0.4, -0.5], aF: [0.4, 0.6], aB: [0.1, 0.9] }) : P({});
  }
};
ACT.gold_n5 = {   // 交叉锁抱：双手交叉打出 X，打中就一把揪过来（下一下过肩摔）
  dur: 26, chain: 13, next: 'gold_n6', normal: true, hitF: 6, threat: { range: 130, kind: 'melee' },
  arcs: [
    { f: 2, len: 5, cx: 50, cy: -165, rx: 100, ry: 34, tilt: 0.15, a0: -3.0, sw: 2.8, w: 20 },   // 双臂一上一下合抱：两道大弧往中间收
    { f: 4, len: 5, cx: 50, cy: -100, rx: 100, ry: 34, tilt: -0.15, a0: 3.0, sw: -2.8, w: 20 },
  ],
  run(F, f) {
    if (f === 1) sfx('swing');
    if (f >= 6 && f <= 8) {
      const r = F.strike('n5', { x0: 10, x1: 100, y0: -205, y1: -70 }, { dmg: 18, stun: 32, kb: 0, fx: 'gold' });
      if (r === 'hit') { F.opp.pullX = F.x + F.face * 62; sfx('zap'); popText(F.x, F.y - 300, '抓!', '#ffe680', 26, 36); }
    }
  },
  pose(F, f) {
    if (f < 3) return P({ lean: 0.05, bob: 4, aF: [-0.6, 1.9], aB: [-0.4, 1.9] });
    if (f < 9) return P({ lean: 0.3, bob: 6, aF: [1.6, 0.1], aB: [1.25, 0.15], lF: [0.6, -0.5], lB: [-0.5, 0] });
    return P({ lean: 0.2, bob: 8, aF: [1.3, 0.9], aB: [1.1, 1.0], lF: [0.6, -0.7], lB: [-0.6, -0.3] });   // 揪住
  }
};
ACT.gold_n6 = {   // 收尾：过肩摔！把人从头顶抡到身后砸在地上，落点炸开一道贴地的电光月牙
  dur: 46, chain: 24, normal: true, n6: true, hitF: 6, threat: { range: 120, kind: 'grab' },
  cancelF: F => F.hugF >= 0 ? F.hugF + 16 : n6ProjAlive(F) ? 999 : 0,   // 摔中了要等砸到地上才能接技能；跺出去的电光月牙还在飞就等它打中
  arcs: [
    { f: 5, len: 12, cx: -5, cy: -120, rx: 100, ry: 140, tilt: 0, a0: -0.2, sw: -2.9, w: 22 },
    { f: 18, len: 6, cx: -70, cy: -22, rx: 235, ry: 44, tilt: 0, a0: 0.2, sw: 3.3, w: 30, big: true },
  ],
  start(F) { F.hugF = -1; F.n6Again = false; },
  lockMove: F => F.hugF >= 0,   // 摔中了站稳不动，方向键不管用
  run(F, f, inp) {
    if (f === 1) sfx('swing');
    // 摔中后再按平A = 要接着连：砸地时对手弹起来，到 N6_LOOP 帧自动转身从第一下接着打（不按就照旧把人摔倒）
    if (F.hugF >= 0 && !F.n6Again && !F.qSk && inp && f < F.hugF + N6_LOOP && inp.take('atk')) F.n6Again = true;
    if (F.n6Again && f === F.hugF + N6_LOOP && F.opp.state === 'hit' && !F.qSk) { n6Loop(F, 'gold_n1'); return; }
    // 对手被锁抱住（还在硬直里）才摔得起来，防不住；没抓住就只是往前扑一下
    if (f >= 4 && f <= 7 && F.hugF < 0) {
      const held = F.opp.state === 'hit';
      const r = F.strike('n6', { x0: 0, x1: 100, y0: -210, y1: -20 }, { dmg: 42, kb: 7, kbY: 3, type: 'knock', unblock: held, fx: 'gold', heavy: true, shock: 1, sfx: 'heavy', hitstop: 12, dirX: held ? -F.face : undefined, hy: F.y - 160 });
      if (r === 'hit') { F.hugF = f; F.vx = 0; n6GrabFx(F); popText(F.x, F.y - 300, '过肩摔!', '#ffe680', 30, 46); if (held) { F.opp.y = Math.min(F.opp.y, F.y - 165); F.opp.x = F.x + F.face * 20; } }   // 举过头顶（高过 150 才不会被挤回前面）
    }
    if (f === 8 && F.hugF < 0 && !F.hitIds.has('n6')) {   // 没抓到人（离得远）：一脚跺地，电光月牙贴着地面冲出去，远处也能打中
      sfx('thunder'); game.shake = Math.max(game.shake, 8); dust(F.x + F.face * 60, GROUND, 5, F.face);
      n6StompFx(F.x + F.face * 60, F.face);
      game.ents.push(new N6Bolt(F));
    }
    if (F.hugF >= 0 && f > F.hugF && f < F.hugF + 14 && f % 2 === 0) n6LiftFx(F);   // 抡起来：手上拖着电火花
    if (F.hugF >= 0 && f === F.hugF + 14) {   // 砸地（对手大约这时落地）
      sfx('thunder'); game.shake = Math.max(game.shake, 15);
      const bx = F.x - F.face * 90;
      shards(bx, GROUND, 12); dust(bx, GROUND, 12); sparkAt(bx, GROUND - 10, 12, '#cff6ff');
      for (let i = 0; i < 4; i++) boltFx(bx, GROUND - 4, bx + rnd(-140, 140), GROUND - rnd(10, 60), '#e8f8ff', 10, 2.5);
      n6SlamFx(bx, -F.face);
      // 继续连招：被砸的人弹起来踉跄一下（站着的硬直），可以转身接回平A第一下或技能；每段连招只弹一次，防止无限连
      if (F.n6Again) n6PopOpp(F, null);
    }
    if (F.hugF >= 0 && f > F.hugF + 16 && f <= F.hugF + 32 && f % 3 === 0) n6ResidueFx(F.x - F.face * 90);   // 地上残留的电
  },
  pose(F, f) {
    if (f < 4) return P({ lean: 0.35, bob: 12, aF: [1.3, 0.6], aB: [1.1, 0.7], lF: [0.8, -1.0], lB: [-0.6, -0.5] });
    if (F.hugF >= 0 && f < F.hugF + 26) return f < F.hugF + 11
      ? P({ lean: -0.95, bob: 10, aF: [3.05, 0.15], aB: [2.95, 0.2], lF: [0.6, -0.9], lB: [-0.3, -0.6], hd: -0.45 })   // 抡过头顶
      : P({ lean: -0.5, bob: 24, aF: [3.6, 0.3], aB: [3.5, 0.3], lF: [0.9, -1.5], lB: [-0.6, -1.2], hd: -0.2 });     // 往身后砸
    if (f < 20) return P({ lean: 0.5, bob: 6, aF: [1.65, 0.35], aB: [1.5, 0.45], lF: [0.9, -0.7], lB: [-0.8, -0.2] });
    return P({ lean: 0.05, bob: 6, aF: [0.9, 1.6], aB: [0.6, 1.8] });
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
ACT.red_s1 = {   // 烈焰拳风：拉拳蓄火，一记直拳打出月牙形的火焰拳风
  dur: 26,
  run(F, f) {
    if (f === 2) sfx('fire');
    if (f < 10 && f % 2 === 0) { const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 1, 0.9); }
    if (f === 10) { sfx('swing'); sfx('fire'); game.ents.push(new FlameWave(F)); }
  },
  pose(F, f) { return f < 10 ? P({ lean: -0.15, aF: [-0.6, 2.4], aB: [1.2, 1.6], lF: [0.6, -0.3], lB: [-0.6, 0] }) : f < 18 ? P({ lean: 0.4, aF: [1.6, 0.0], aB: [-0.5, 0.9], lF: [0.8, -0.55], lB: [-0.65, 0] }) : P({}); }
};
ACT.red_s2 = {
  dur: 58, hitF: 10, cancelF: 46, threat: { range: 430, kind: 'melee' },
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
      if (f >= 41 && f <= 45) F.strike('up', { x0: 5, x1: 92, y0: -235, y1: -60 }, { dmg: 50, kb: 3.5, kbY: -15, type: 'launch', fx: 'red', heavy: true, unblock: true, burn: 1 });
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
// 变身蓄力的帧数（60 帧 = 1 秒）：按下就开始喊变身语音，喊到最后一个字最响的那一下马上变身，尾音盖在爆开的声音里。
// 必须写死帧数，不能读本机解码出来的音频长度，不然两边联机会不同步。换语音时要跟着改这两个数。
const BOX_CHG = 62;     // 隆帝「真是的」：voiceRedBox.mp3（只留「真」字前 0.17 秒的铺垫，淡入接上）「的」字在约 1.04 秒最响
const BULK_CHG = 47;    // 安皇变身语音：voiceGoldBox.mp3 第二个字在约 0.80 秒最响
ACT.red_s3 = {   // 拳王附身：先喊「真是的」，喊到「的」字拳王上身，戴上红拳套
  dur: BOX_CHG + 22, hitF: BOX_CHG,
  start(F) { F.inv = Math.max(F.inv, BOX_CHG + 6); F.vx = 0; sfx('charge'); AU.voice('redBox'); },   // 蓄力全程无敌，不会被打断
  run(F, f) {
    F.vx *= 0.6;
    if (f < BOX_CHG) { const a = f * 0.6, k = 0.6 + 0.6 * f / BOX_CHG; fireAt(F.x + Math.cos(a) * 55, F.y - 120 + Math.sin(a) * 70, f > BOX_CHG - 30 ? 3 : 2, k); }
    if (f === BOX_CHG) {
      F.boxT = BOX_DUR; F.atkAcc = 0;
      for (const hd of [F.sk.hdF, F.sk.hdB]) { const q = toWorld(F, hd[0], hd[1]); part({ x: q[0], y: q[1], type: 'ring', col: '#ff5a4a', life: 14, size: 8, grow: 6, glow: true }); fireAt(q[0], q[1], 6, 1.2); }
      part({ x: F.x, y: F.y - 130, type: 'flash', col: '255,110,70', life: 16, size: 260, glow: true });
      part({ x: F.x, y: F.y - 130, type: 'ring', col: '#ffd2a0', life: 16, size: 30, grow: 10, glow: true });
      game.shake = Math.max(game.shake, 10); game.flash = Math.max(game.flash, 0.2);
      sfx('fire'); sfx('heavy'); sfx('ting');
      popText(F.x, F.y - 300, '拳王附身!!', '#ff6a4a', 36, 60);
      lightRays(F.x, F.y - 130, '255,110,60', 34, 360); lightPillar(F.x, '255,90,40', 24, 60);
      embers(F.x, F.y - 120, 20, '#ffb347', 60); impactFrame(F.x, F.y - 130, '255,120,60');
    }
  },
  pose(F, f) {
    if (f < BOX_CHG) return P({ lean: -0.1, bob: 8, aF: [0.5, 2.4], aB: [0.6, 2.3], lF: [0.5, -0.7], lB: [-0.45, -0.35], hd: -0.1 });
    return f < BOX_CHG + 18 ? P({ lean: -0.05, aF: [2.9, 0.15], aB: [0.7, 2.3], lF: [0.35, -0.15], lB: [-0.3, -0.1], hd: -0.15 }) : P({});
  }
};
ACT.red_ult = {   // 奥义·炎拳王百裂拳：冲到面前百裂拳，最后冠军上勾
  dur: 124, ult: true, lastSpawn: 100,
  start(F) { F.inv = Math.max(F.inv, 40); F.ultLock = false; F.ultMiss = false; F.vx = 0; },
  run(F, f) {
    const o = F.opp;
    if (f < 14) { const a = f * 0.7; fireAt(F.x + Math.cos(a) * 60, F.y - 110 + Math.sin(a) * 60, 3, 1.2); }
    if (f === 6) {   // 拳王附身：戴上拳套
      F.boxT = Math.max(F.boxT, 300);
      for (const hd of [F.sk.hdF, F.sk.hdB]) { const q = toWorld(F, hd[0], hd[1]); part({ x: q[0], y: q[1], type: 'ring', col: '#ff5a4a', life: 14, size: 8, grow: 6, glow: true }); }
      sfx('ting');
    }
    if (f === 14) { sfx('dash'); sfx('fire'); game.shake = 10; }
    if (f >= 14 && f < 34 && !F.ultLock && !F.ultMiss) {
      const rel = (o.x - F.x) * F.face;
      F.vx = rel > 80 ? F.face * 26 : 0;
      if (f % 2 === 0) F.addGhost();
      fireAt(F.x - F.face * 20, F.y - 60, 2, 1.2);
      const r = F.strike('urush', { x0: 0, x1: 110, y0: -210, y1: -30 }, { src: 'fist', dmg: 30, type: 'stun', stunT: 80, noScale: true, otg: true, fx: 'red', hitstop: 6, sfx: 'heavy' });
      if (r === 'hit') { F.ultLock = true; F.vx = 0; popText(o.x, o.y - 300, '百裂拳!!', '#ff6a4a', 34, 50); impactFrame(o.x, o.y - 140, '255,120,60'); }
      else if (r) F.ultMiss = true;   // 被挡住
    }
    if (f === 34 && !F.ultLock) { F.ultMiss = true; F.vx *= 0.3; }
    if (F.ultMiss) { F.vx *= 0.8; if (f >= 44) F.endAct(); return; }
    if (!F.ultLock) return;
    // 百裂拳：对手被钉在面前
    if (f >= 34 && f < 88) {
      F.vx = 0; o.x = F.x + F.face * 82; o.vx = 0;
      if ((f - 34) % 3 === 0) {
        applyHit(F, o, { src: 'fist', dmg: 9, type: 'stun', stunT: 40, unblock: true, noScale: true, otg: true, fx: 'red', hitstop: 1, kb: 0, dirX: F.face, sfx: 'hit', hy: o.y - 100 - (f * 37) % 90 });
        sfx('swing');
        for (let i = 0; i < 2; i++) part({ x: F.x + F.face * rnd(50, 110), y: F.y - rnd(100, 200), vx: F.face * rnd(3, 7), type: 'fist', col: '#d8202a', size: rnd(14, 20), life: 8, rot: F.face, drag: 0.9 });
      }
      if (f % 2 === 0) fireAt(F.x + F.face * 70, F.y - rnd(100, 190), 1, 1);
      if ((f - 34) % 9 === 0) { focusFx(o.x, o.y - 140, '#ffe0c0', 8, 28); hitBurst(o.x - F.face * 10, o.y - rnd(110, 180), '#ff7a3a', 48, 6); }
    }
    if (f === 88) { F.vy = -9; F.y = Math.min(F.y, GROUND - 1); sfx('fire'); }
    if (f >= 90 && f <= 96) {
      const r = F.strike('uup', { x0: -10, x1: 110, y0: -280, y1: -20 }, { src: 'fist', dmg: 135, kb: 3, kbY: -20, type: 'launch', unblock: true, noScale: true, otg: true, fx: 'red', heavy: true, burn: 1, hitstop: 16, sfx: 'heavy' });
      if (r === 'hit') { popText(o.x, o.y - 340, '冠军上勾!!', '#ffd23a', 38, 60); game.shake = 20; lightPillar(o.x, '255,100,40', 30, 110); lightRays(o.x, o.y - 160, '255,140,70', 30, 420); embers(o.x, o.y - 160, 26, '#ffb347', 70); game.flash = Math.max(game.flash, 0.4); for (let i = 0; i < 18; i++) fireAt(F.x + F.face * 60, F.y - i * 18, 1, 1.6); }
    }
    if (f > 90 && f < 104) { const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 3, 1.4); }
  },
  pose(F, f) {
    if (f < 14) return P({ lean: -0.1, bob: 6, aF: [0.5, 2.4], aB: [0.6, 2.3], lF: [0.6, -0.8], lB: [-0.5, -0.4] });
    if (f < 34 || F.ultMiss) return P({ lean: 0.6, bob: 8, aF: [1.0, 2.0], aB: [0.4, 2.2], lF: [1.0, -1.0], lB: [-0.9, -0.6], hd: 0.2 });
    if (f < 88) return Math.floor(f / 2) % 2 ? JAB2 : JAB;
    if (f < 106) return P({ lean: -0.18, aF: [3.05, 0.05], aB: [0.6, 2.3], lF: [1.3, -1.6], lB: [-0.15, -0.3], hd: -0.25 });
    return P({});
  }
};

// ---------- 安皇（gold） ----------
ACT.gold_s1 = {   // 雷电连掌：带电冲到面前（冲刺距离和隆帝连拳差不多），贴身连拍五掌（第 1、3 掌叠感电），最后一记雷掌把人震飞（也叠感电）
  dur: 72, hitF: 12, cancelF: F => F.palmS < 0 ? 99 : F.palmS + 32, threat: { range: 420, kind: 'melee' },
  start(F) { F.palmS = -1; },
  run(F, f) {
    const o = F.opp, rel = (o.x - F.x) * F.face;
    const hand = () => toWorld(F, F.sk.hdF[0], F.sk.hdF[1]);
    if (f === 0) { sfx('charge'); sfx('zap'); }
    if (f < 6) { F.vx = 0; if (f % 2 === 0) { const h = hand(); sparkAt(h[0], h[1], 2, '#cff6ff'); } return; }
    if (F.palmS < 0) {   // 冲刺：贴上去或冲满 18 帧就开拍
      F.vx = F.face * 12; if (f % 2 === 0) F.addGhost();
      if (f % 3 === 0) { const h = hand(); sparkAt(h[0], h[1], 1, '#cff6ff'); }
      if ((rel > 0 && rel <= 90) || f >= 24) F.palmS = f; else return;
    }
    // 带电的手掌能拍散迎面飞来的火焰拳风
    if (f < (F.palmS < 0 ? 99 : F.palmS + 24)) { const bx = F.boxW({ x0: 0, x1: 120, y0: -200, y1: -60 }); for (const en of game.ents) if (en instanceof FlameWave && en.owner !== F && !en.dead && overlap(bx, { x: en.x - 22, y: en.y - 22, w: 44, h: 44 })) { en.dead = true; hitFx(en.x, en.y, 'ember', false); sfx('zap'); } }
    const k = f - F.palmS;
    if (k < 24) {
      F.vx = (rel > 76 || rel < 0) ? F.face * 4 : F.face * 0.5;
      if (k % 5 === 0) sfx('zap');
      if (k % 5 < 2) { const i = Math.floor(k / 5); F.strike('p' + i, { x0: 15, x1: 105, y0: -180, y1: -70 }, { dmg: 8, stun: 18, kb: 1.2, fx: 'gold', hitstop: 3, shock: i === 0 || i === 2 ? 1 : 0 }); }
      if (k % 3 === 0) { const h = hand(); boltFx(h[0], h[1], h[0] + F.face * rnd(30, 70), h[1] + rnd(-30, 30), '#cff6ff', 6, 2); }
      if (k % 2 === 0) F.addGhost();
    } else {
      F.vx *= 0.7;
      if (k === 26) { sfx('thunder'); const h = hand(); for (let i = 0; i < 5; i++) boltFx(h[0] + rnd(-20, 20), h[1] - 200, h[0], h[1], '#e8fbff', 10, 3); }
      if (k >= 26 && k <= 29) F.strike('fin', { x0: 10, x1: 110, y0: -200, y1: -60 }, { dmg: 44, stun: 40, kb: 9, kbY: -8, type: 'knock', fx: 'gold', heavy: true, shock: 1, hitstop: 9, sfx: 'thunder' });
      if (k >= 42) F.endAct();
    }
  },
  pose(F, f) {
    const k = F.palmS < 0 ? -1 : f - F.palmS;
    if (f < 6) return P({ lean: -0.12, aF: [0.4, 1.8], aB: [0.2, 1.6], lF: [0.6, -0.3], lB: [-0.5, 0], hd: 0.05 });
    if (k < 0) return P({ lean: 0.55, bob: 6, lF: [1.0, -1.1], lB: [-0.9, -0.7], aF: [0.6, 1.6], aB: [-1.1, 0.3] });
    if (k < 24) return Math.floor(k / 3) % 2 ? JAB2 : JAB;
    if (k < 36) return P({ lean: 0.45, aF: [1.5, 0.0], aB: [-0.6, 0.9], lF: [0.85, -0.6], lB: [-0.7, 0] });
    return P({});
  }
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
      F.strike('wh', { x0: 20, x1: 30 + F.beltLen, y0: -145, y1: -60 }, { dmg: 40, stun: 46, kb: 0, unblock: true, pull: true, fx: 'gold', sfx: 'crack', hitstop: 7, shock: 1 });
    } else if (f > 16 && f <= 30) { F.beltLen = Math.max(0, F.beltLen - 26); F.beltAmp = 22; }
    else if (f > 30) F.beltLen = 0;
  },
  pose(F, f) { return f < 10 ? P({ lean: -0.1, aF: [0.15, -0.4], aB: [0.6, 1.6], prop: 'coil' }) : f < 31 ? P({ lean: 0.25, aF: [1.5, 0.05], aB: [-0.3, 0.9], lF: [0.7, -0.5], lB: [-0.55, 0], prop: 'belt' }) : P({ prop: 'coil' }); }
};
ACT.gold_s3 = {   // 爆衣变身：先喊变身语音（蓄力），喊到最后一个字衣服炸开，进入 15 秒肌肉形态
  dur: BULK_CHG + 22, hitF: BULK_CHG,
  start(F) { F.inv = Math.max(F.inv, BULK_CHG + 6); F.vx = 0; sfx('charge'); AU.voice('goldBox'); },   // 安皇本人的变身语音；蓄力全程无敌
  run(F, f) {
    F.vx *= 0.6;
    if (f < BULK_CHG) {
      if (f % 3 === 0) part({ x: F.x + rnd(-40, 40), y: F.y - rnd(20, 200), vy: -rnd(2, 4), type: 'spark', col: '#ffd9a0', size: 2.5, life: 14, glow: true, drag: 0.95 });
      if (f % 6 === 0) part({ x: F.x, y: F.y - 120, type: 'ring', col: '#ffcf8a', life: 10, size: 90 - 60 * f / BULK_CHG, grow: -3, glow: true });
    }
    if (f === BULK_CHG) {
      F.bulkT = BULK_DUR;
      const cols = ['#efe2c4', '#f4f1e8', '#6b3519', '#1e1714', '#efe2c4', '#f4f1e8'];
      for (let i = 0; i < 26; i++) part({ x: F.x + rnd(-24, 24), y: F.y - rnd(80, 190), vx: rnd(-10, 10), vy: rnd(-13, -3), grav: 0.45, drag: 0.98, vr: rnd(-0.35, 0.35), rot: rnd(TAU), life: rnd(50, 80) | 0, size: rnd(7, 13), type: 'leaf', col: cols[i % cols.length] });
      part({ x: F.x, y: F.y - 130, type: 'ring', col: '#fff', life: 16, size: 30, grow: 11, glow: true });
      part({ x: F.x, y: F.y - 130, type: 'flash', col: '255,200,140', life: 16, size: 260, glow: true });
      for (let i = 0; i < 10; i++) part({ x: F.x, y: F.y - 130, type: 'streak', rot: rnd(TAU), size: rnd(70, 140), life: rnd(9, 14) | 0, col: '#ffe0b0', glow: true, drag: 1 });
      game.shake = Math.max(game.shake, 14); game.flash = Math.max(game.flash, 0.25);
      sfx('crack'); sfx('heavy');
      popText(F.x, F.y - 300, '爆衣变身!!', '#ffb36b', 36, 60);
      lightRays(F.x, F.y - 130, '255,210,140', 36, 380); lightPillar(F.x, '255,205,130', 26, 60);
      embers(F.x, F.y - 130, 16, '#ffe6a8', 60); impactFrame(F.x, F.y - 130, '255,215,150');
      // 衣服炸开的冲击把贴身的对手震开
      F.strike('burst', { x0: -110, x1: 130, y0: -230, y1: 0 }, { dmg: 30, kb: 9, kbY: -7, type: 'knock', fx: 'bulk', hitstop: 6, dirX: sgn(F.opp.x - F.x) || F.face });
    }
  },
  pose(F, f) {
    if (f < BULK_CHG) { const sh = Math.sin(f * 2.1) * 0.04; return P({ lean: 0.28 + sh, bob: 12, aF: [0.55, 1.25], aB: [0.35, 1.45], lF: [0.7, -0.9], lB: [-0.55, -0.4], hd: 0.15 }); }
    return f < BULK_CHG + 18 ? P({ lean: -0.08, bob: 4, aF: [2.05, 1.45], aB: [2.35, 1.3], lF: [0.45, -0.2], lB: [-0.4, -0.1], hd: -0.12 }) : P({});
  }
};
ACT.gold_ult = {   // 奥义·霸王断骨摔：爆衣冲上去擒住对手 → 抡起来往前砸 → 抡过头顶往身后砸 → 跳起倒栽葱打桩
  dur: 200, ult: true, lastSpawn: 200,
  start(F) { F.inv = Math.max(F.inv, 40); F.vx = 0; F.ultLock = -1; F.ultMiss = false; F.ultLand = -1; },
  end(F) { holdRelease(F); },
  run(F, f) {
    const o = F.opp;
    if (f < 10 && f % 2 === 0) part({ x: F.x + rnd(-40, 40), y: F.y - rnd(60, 220), vy: -rnd(1, 3), type: 'spark', col: '#ffd9a0', size: 2.5, life: 14, glow: true, drag: 0.95 });
    if (f === 6) {   // 先爆衣（已经是肌肉形态就只是一声怒吼的气浪）
      if (F.bulkT <= 0) {
        const cols = ['#efe2c4', '#f4f1e8', '#6b3519', '#1e1714'];
        for (let i = 0; i < 20; i++) part({ x: F.x + rnd(-24, 24), y: F.y - rnd(80, 190), vx: rnd(-10, 10), vy: rnd(-13, -3), grav: 0.45, drag: 0.98, vr: rnd(-0.35, 0.35), rot: rnd(TAU), life: rnd(50, 80) | 0, size: rnd(7, 13), type: 'leaf', col: cols[i % 4] });
        sfx('crack');   // 「妈的你」已经在奥义演出开头喊过了
      }
      F.bulkT = Math.max(F.bulkT, 600);
      part({ x: F.x, y: F.y - 130, type: 'ring', col: '#ffe2b0', life: 14, size: 30, grow: 10, glow: true });
      dust(F.x - 50, GROUND, 6, -1); dust(F.x + 50, GROUND, 6, 1);
      sfx('heavy'); game.shake = Math.max(game.shake, 8);
    }
    // 冲过去抓人：抓住了才有后面的连摔；冲空 / 对手跳开 / 无敌就收招（有破绽）
    if (f === 12) { sfx('dash'); sfx('swing'); }
    if (f >= 12 && f < 36 && F.ultLock < 0 && !F.ultMiss) {
      const rel = (o.x - F.x) * F.face;
      F.vx = rel > 70 ? F.face * 21 : F.face * 2;
      if (f % 2 === 0) { F.addGhost(); dust(F.x - F.face * 30, GROUND, 1, -F.face); }
      const r = F.strike('ugrab', { x0: 0, x1: 100, y0: -215, y1: -25 }, { src: 'bulk', dmg: 15, type: 'stun', stunT: 200, unblock: true, noScale: true, otg: true, fx: 'bulk', hitstop: 8, sfx: 'heavy', hy: o.y - 150 });
      if (r === 'hit' && o.hp > 0) {
        F.ultLock = f; F.vx = 0; o.setState('held'); o.heldRot = 0; o.vx = 0; o.vy = 0; o.face = -F.face;
        popText(F.x, F.y - 320, '霸王擒抱!', '#ffcf8a', 32, 50); focusFx(o.x, o.y - 140, '#fff', 10, 30);
      }
    }
    if (f === 36 && F.ultLock < 0) F.ultMiss = true;
    if (F.ultMiss || (F.ultLock >= 0 && o.state !== 'held' && F.ultLand < 0)) {
      F.ultMiss = true; F.vx *= 0.8; if (f >= 50 || (F.ultLock >= 0 && f >= F.ultLock + 20)) F.endAct(); return;
    }
    if (F.ultLock < 0) return;
    F.inv = Math.max(F.inv, 2);   // 摔人的时候别被地雷之类打断
    const k = f - F.ultLock;
    const ez = (a, b, t) => a + (b - a) * (t * t);   // 越抡越快
    const lin = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
    const S1 = 22, S2 = 46, JMP = 64;
    if (k < S1) F.vx = 0;
    if (k <= S1) {   // 举过头顶 → 往前抡砸
      const th = k < 12 ? lin(-0.25, -Math.PI / 2, k / 12) : ez(-Math.PI / 2, 0.62, (k - 12) / (S1 - 12));
      holdSwing(F, th, 150);
      if (k === 4 || k === 14) sfx('swing');
      if (k === S1) bodySlam(F, o, F.x + F.face * 215, 0);
    } else if (k <= S2) {   // 从前面抡过头顶砸到身后
      const th = k < 28 ? 0.62 : ez(0.62, -Math.PI - 0.62, (k - 28) / (S2 - 28));
      holdSwing(F, th, 150);
      if (k === 34) sfx('swing');
      if (k === S2) bodySlam(F, o, F.x - F.face * 215, 1);
    } else if (F.ultLand < 0) {   // 倒提起来，跳起打桩
      if (k < 54) holdSwing(F, k < 50 ? -Math.PI - 0.62 : lin(-Math.PI - 0.62, -Math.PI / 2, (k - 50) / 4), 150);
      else holdPile(F, k < JMP ? (k - 54) / (JMP - 54) : 1);
      if (k === 54) { sfx('charge'); popText(F.x, F.y - 360, '倒栽葱!', '#ffcf8a', 30, 44); }
      if (k === JMP) { F.vy = -14; F.y = Math.min(F.y, GROUND - 1); sfx('dash'); dust(F.x, GROUND, 10); shards(F.x, GROUND, 6); }
      if (k > JMP && k % 2 === 0) F.addGhost();
      if (k > JMP + 2 && F.grounded) { F.ultLand = f; F.vx = 0; holdPile(F, 1, true); pileDriver(F, o); }
      if (k > JMP + 80) F.endAct();
    } else {
      if (f >= F.ultLand + 34) F.endAct();
    }
  },
  pose(F, f) {
    if (f < 12) return P({ lean: -0.08, bob: 8, aF: [2.05, 1.45], aB: [2.35, 1.3], lF: [0.5, -0.4], lB: [-0.45, -0.25], hd: -0.15 });   // 怒吼秀肌肉
    if (F.ultLock < 0 || F.ultMiss) return F.ultMiss && f > 30 ? P({ lean: 0.2, bob: 10, aF: [1.2, 0.6], aB: [1.0, 0.7], lF: [0.7, -0.8], lB: [-0.5, -0.4] })
      : P({ lean: 0.5, bob: 10, aF: [1.5, 0.5], aB: [1.3, 0.6], lF: [1.0, -1.0], lB: [-0.9, -0.6], hd: 0.2 });   // 张开双臂冲
    const k = f - F.ultLock;
    if (F.ultLand >= 0) return f < F.ultLand + 22 ? P({ lean: 0.15, bob: 34, aF: [2.0, 0.6], aB: [1.8, 0.7], lF: [1.4, -2.0], lB: [-0.9, -1.4], hd: 0.25 }) : P({ lean: -0.1, bob: 6, aF: [2.05, 1.45], aB: [2.35, 1.3], hd: -0.2 });
    if (k >= 54) return P({ lean: 0.05, bob: F.grounded ? 14 : 0, aF: [2.0, 0.7], aB: [1.85, 0.8], lF: F.grounded ? [0.9, -1.2] : [1.3, -1.9], lB: F.grounded ? [-0.6, -0.7] : [-0.3, -1.4], hd: 0.1 });
    // 抡人：双臂跟着被抡的方向走（th 是手臂指向）
    const th = F.holdTh === undefined ? -Math.PI / 2 : F.holdTh;
    const a = Math.PI / 2 + th;   // 手臂角：0 朝下，正值往前
    const down = Math.sin(th) > 0.3;
    return P({ lean: down ? 0.35 * Math.sign(Math.cos(th)) : -0.12, bob: down ? 22 : 6, aF: [a, 0.15], aB: [a - 0.12, 0.2], lF: [0.8, -1.0], lB: [-0.55, -0.5], hd: down ? 0.25 : -0.25 });
  }
};
// 安皇奥义：被抓住的对手跟着手臂走。th = 手臂方向（-π/2 正上方，0 正前方，正值往下），R = 胯离肩的距离
function holdSwing(F, th, R) {
  const o = F.opp; if (o.state !== 'held') return;
  F.holdTh = th;
  const px = F.x, py = F.y - 165;
  const cx = Math.cos(th), cy = Math.sin(th);
  o.x = clamp(px + F.face * cx * R, ARENA_L, ARENA_R); o.y = py + cy * R + (o.sk ? o.sk.hipH : 100);
  // 头朝外：身体“向上”方向对准手臂方向
  o.heldRot = Math.atan2(cx * F.face * o.face, -cy);
}
// 倒栽葱：对手从头顶翻成头朝下，夹在胸前；k 0→1；land = 落地那一下压得更低（头杵进地里）
function holdPile(F, k, land) {
  const o = F.opp; if (o.state !== 'held') return;
  F.holdTh = -Math.PI / 2;
  const e = k * k * (3 - 2 * k);
  o.x = clamp(F.x + F.face * 48 * e, ARENA_L, ARENA_R);
  o.y = F.y - (land ? 70 : 315 - 190 * e) + (o.sk ? o.sk.hipH : 100);   // 倒过来后胯在安皇胸口下面，头在他膝盖那儿
  o.heldRot = Math.PI * e;
}
function holdRelease(F) {
  const o = F.opp;
  if (o && o.state === 'held') { o.setState('launched'); o.vy = -6; o.vx = -F.face * 2; o.heldRot = 0; o.y = Math.min(o.y, GROUND - 1); }
}
// 抡砸落地：对手砸在地上，地面炸裂 + 电弧顺着地缝窜出去
function bodySlam(F, o, x, i) {
  x = clamp(x, ARENA_L, ARENA_R);
  holdSwing(F, i ? -Math.PI - 0.62 : 0.62, 150);
  applyHit(F, o, { src: 'bulk', dmg: 35, type: 'stun', stunT: 200, unblock: true, noScale: true, otg: true, fx: 'bulk', heavy: true, dirX: i ? -F.face : F.face, hitstop: 11, sfx: 'heavy', hy: GROUND - 40 });
  if (o.hp > 0 && o.state === 'stun') { o.setState('held'); holdSwing(F, i ? -Math.PI - 0.62 : 0.62, 150); }
  game.shake = Math.max(game.shake, 18); sfx('slam'); sfx('bone');
  part({ x, y: GROUND, type: 'wave', col: '#ffe2a0', life: 20, size: 30, grow: 11, glow: true, drag: 1 });
  part({ x, y: GROUND, type: 'crack', rot: 1, size: 90, life: 80, col: '#2a2230', drag: 1 });
  dust(x - 70, GROUND, 12, -1); dust(x + 70, GROUND, 12, 1); shards(x, GROUND, 16);
  for (let j = 0; j < 4; j++) boltFx(x, GROUND - 4, x + rnd(-170, 170), GROUND - rnd(4, 40), '#e8f8ff', 10, 2.5);
  onoText(x, GROUND - 150, i ? '轰!!' : '咚!!', moveStyle(F), 0.9);
  liveCrater(x, 0.8);
}
// 打桩落地：头先着地，砸出大坑，最后把人震飞
function pileDriver(F, o) {
  const x = clamp(F.x + F.face * 48, ARENA_L, ARENA_R);
  applyHit(F, o, { src: 'bulk', dmg: 80, type: 'launch', kb: 5, kbY: -17, unblock: true, noScale: true, otg: true, fx: 'bulk', heavy: true, dirX: F.face, hitstop: 18, sfx: 'heavy', hy: GROUND - 30 });
  if (o.state === 'held') holdRelease(F);
  if (o.state === 'launched') { o.heldRot = 0; o.y = Math.min(o.y, GROUND - 1); }
  game.shake = Math.max(game.shake, 26); game.flash = Math.max(game.flash, 0.2); sfx('thunder'); sfx('slam');
  popText(x, GROUND - 360, '霸王断骨摔!!', '#ffcf8a', 42, 64);
  part({ x, y: GROUND, type: 'wave', col: '#fff0c0', life: 26, size: 40, grow: 16, glow: true, drag: 1 });
  part({ x, y: GROUND, type: 'crack', rot: 1, size: 140, life: 110, col: '#221a26', drag: 1 });
  dust(x - 90, GROUND, 18, -1); dust(x + 90, GROUND, 18, 1); shards(x, GROUND, 30);
  burst(x, GROUND - 20, 22, { type: 'dot', col: '#8a7462', grav: 0.5, ang: -Math.PI / 2, spread: 1.1, smin: 6, smax: 15, lmin: 24, lmax: 40, zmin: 3, zmax: 7 });   // 碎石飞起来
  for (let j = 0; j < 7; j++) boltFx(x, GROUND - 4, x + rnd(-260, 260), GROUND - rnd(4, 60), '#e8f8ff', 12, 3);
  lightPillar(x, '255,215,140', 24, 100); lightRays(x, GROUND - 120, '255,220,160', 22, 340);
  embers(x, GROUND - 60, 22, '#fff0c0', 90); impactFrame(x, GROUND - 100, '255,225,160');
  liveCrater(x, 1.5);
}


// ================= 进阶招式（按住↓/防 + 技能键、空中技） =================
// ---------- 隆帝 ----------
ACT.red_d1 = {   // 火焰地雷
  dur: 30,
  run(F, f) {
    if (f === 4) sfx('throw');
    if (f === 12) {
      for (const e of game.ents) if (e instanceof FireMine && e.owner === F) e.dead = true;
      game.ents.push(new FireMine(F)); sfx('fire'); sfx('land');
    }
  },
  pose(F, f) {
    if (f < 12) return P({ lean: 0.45, bob: 14, aF: [0.85, 0.5], aB: [0.3, 1.4], lF: [0.95, -1.25], lB: [-0.5, -0.65], hd: 0.15 });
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
      const r = F.strike('dp', { x0: -5, x1: 84, y0: -260, y1: -40 }, { dmg: 36, kb: 3.2, kbY: -15.5, type: 'launch', fx: 'red', heavy: true, burn: 1, hitstop: 11, sfx: 'heavy' });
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
    if (f === 5) sfx('ting');
    if (f >= 5 && f < 13) eyeGlow(F, (f - 5) / 8);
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
      for (const e of game.ents) if (e instanceof FireMine && !e.dead && Math.abs(e.x - F.x) < 200) { e.dead = true; hitFx(e.x, GROUND - 10, 'ember', false); }
      part({ x: F.x, y: GROUND, type: 'wave', col: '#fff3a0', life: 20, size: 20, grow: 9, glow: true, drag: 1 });
      part({ x: F.x, y: GROUND, type: 'wave', col: '#9fe6ff', life: 16, size: 10, grow: 7, glow: true, drag: 1 });
      for (let i = 0; i < 4; i++) boltFx(F.x + rnd(-170, 170), GROUND - rnd(90, 200), F.x + rnd(-40, 40), GROUND, '#fff6b0', 14, 4);
      dust(F.x - 60, GROUND, 8, -1); dust(F.x + 60, GROUND, 8, 1); shards(F.x, GROUND, 10, '#6b6070');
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
  dur: 58, hitF: 8, cancelF: 44, threat: { range: 320, kind: 'melee' },
  run(F, f) {
    const o = F.opp, rel = (o.x - F.x) * F.face;
    if (f < 6) F.vx = 0;
    else if (f < 38) {
      F.vx = (rel > 74 || rel < 0) ? F.face * 8 : F.face * 0.4;
      if (f >= 8 && (f - 8) % 4 === 0) { sfx('swing'); const h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); fireAt(h[0], h[1], 1, 0.7); }
      if (f >= 8 && (f - 8) % 4 < 2) F.strike('p' + Math.floor((f - 8) / 4), { x0: 15, x1: 104, y0: -190, y1: -95 }, { dmg: 13, stun: 16, kb: 1.2, fx: 'red', hitstop: 2 });
      if (f % 3 === 0) F.addGhost();
    } else {
      F.vx *= 0.7;
      if (f === 39) sfx('heavy');
      if (f >= 39 && f <= 43) F.strike('fin', { x0: 15, x1: 112, y0: -195, y1: -95 }, { dmg: 50, kb: 10, kbY: -7, type: 'knock', fx: 'red', heavy: true, burn: 1, hitstop: 9 });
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
      const r = F.strike('hook', { x0: 10, x1: 115, y0: -205, y1: -90 }, { dmg: 78, kb: 13, kbY: -9, type: 'knock', unblock: true, fx: 'red', heavy: true, burn: 1, hitstop: 13, sfx: 'heavy' });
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
      const r = F.strike('rush', { x0: 0, x1: 82, y0: -205, y1: -40 }, { dmg: 72, kb: 11, kbY: -7, type: 'knock', fx: 'bulk', heavy: true, sfx: 'heavy', hitstop: 9 });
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
      if (r === 'hit') { F.hugF = f; F.vx = 0; game.shake = Math.max(game.shake, 16); shards(F.x - F.face * 60, GROUND, 12); focusFx(F.x, F.y - 120, '#fff', 10, 34); popText(F.x, F.y - 300, '背摔!', '#ffb36b', 32, 48); dust(F.x - F.face * 60, GROUND, 12); }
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
      game.ents.push(new Quake(F)); shards(fx, GROUND, 10); focusFx(fx, GROUND - 60, '#fff', 8, 26);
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
    F.hp = Math.max(1, F.hp - d); noteDmg(att, F, d, 'parry');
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
      for (const e of game.ents) if (e instanceof FireMine && !e.dead && Math.abs(e.x - F.x) < 200) { e.dead = true; hitFx(e.x, GROUND - 10, 'ember', false); }
      part({ x: F.x + F.face * 20, y: GROUND, type: 'wave', col: '#ffd9a0', life: 22, size: 24, grow: 9, glow: true, drag: 1 }); shards(F.x, GROUND, 14);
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
// 隆帝技1：烈焰拳风，月牙形火焰往前飞，打中叠一层灼烧
class FlameWave extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 60; this.y = F.y - 140; this.vx = F.face * 14; this.threat = { range: 400, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    if (this.t % 2 === 0) fireAt(this.x - this.dir * 18, this.y + rnd(-26, 26), 1, 0.9);
    const o = this.owner.opp;
    if (overlap({ x: this.x - 22, y: this.y - 22, w: 44, h: 44 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'flame', dmg: 60, stun: 28, kb: 5, kbY: -6, burn: 1, fx: 'red', sfx: 'fire', dirX: this.dir, hy: this.y });
      if (r) this.dead = true;
    }
    if (this.x < -60 || this.x > W + 60) this.dead = true;
  }
  draw(ctx) {
    const t = this.t, fl = 1 + Math.sin(t * 1.3) * 0.08;
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.dir * 1.3, 1.3); ctx.globalCompositeOperation = 'lighter';
    // 拖尾火舌
    for (let i = 1; i <= 4; i++) { ctx.globalAlpha = 0.28 - i * 0.05; ctx.fillStyle = '#ff5a1e'; ctx.beginPath(); ctx.ellipse(-i * 22, 0, 16, 34 - i * 5, 0, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    // 月牙：外层橙红、内层亮黄、芯白
    for (const [w, c] of [[1.0, 'rgba(255,70,20,0.75)'], [0.72, 'rgba(255,170,60,0.9)'], [0.42, 'rgba(255,245,210,1)']]) {
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(-6, -46 * w * fl); ctx.quadraticCurveTo(34 * w + 8, 0, -6, 46 * w * fl); ctx.quadraticCurveTo(12 * w, 0, -6, -46 * w * fl); ctx.fill();
    }
    ctx.restore();
  }
}
// 平A第六下的远程余波：近身那一下没打中才放出来，飞一小段就散（射程约 420），伤害比近身低
// 隆帝：炎·重拳的火焰月牙脱手飞出
class N6Flame extends FlameWave {
  constructor(F) { super(F); this.x = F.x + F.face * 150; this.y = F.y - 140; this.vx = F.face * 17; this.life = 16; this.threat = { range: 300, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    if (this.t % 2 === 0) fireAt(this.x - this.dir * 18, this.y + rnd(-30, 30), 1, 0.8);
    const o = this.owner.opp;
    if (overlap({ x: this.x - 28, y: this.y - 55, w: 56, h: 110 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'n6far', dmg: 30, kb: 7, kbY: -6, type: 'knock', burn: 1, fx: 'red', heavy: true, sfx: 'fire', hitstop: 9, shake: 10, dirX: this.dir, hy: this.y });
      if (r) { this.dead = true; return; }
    }
    if (this.t >= this.life || this.x < -60 || this.x > W + 60) this.dead = true;
  }
  draw(ctx) {
    const k = Math.min(1, (this.life - this.t + 2) / 6);   // 快到头时淡掉
    ctx.save(); ctx.globalAlpha = k; super.draw(ctx); ctx.restore();
  }
}
// 安皇：贴地的电光月牙
class N6Bolt extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 90; this.y = GROUND; this.vx = F.face * 15; this.life = 20; this.threat = { range: 300, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    if (this.t % 3 === 0) boltFx(this.x, this.y - 6, this.x - this.dir * rnd(40, 90), this.y - rnd(20, 80), '#cff6ff', 8, 2);
    n6TrailFx(this.x, this.y, this.t, this.dir);   // 一路甩出电火花、照亮地面
    const o = this.owner.opp;
    if (overlap({ x: this.x - 30, y: this.y - 120, w: 60, h: 120 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'n6far', dmg: 30, kb: 6, kbY: -7, type: 'knock', shock: 1, fx: 'gold', heavy: true, sfx: 'heavy', hitstop: 10, shake: 10, dirX: this.dir, hy: this.y - 80 });
      if (r) { this.dead = true; return; }
    }
    if (this.t >= this.life || this.x < -60 || this.x > W + 60) this.dead = true;
  }
  draw(ctx) {   // 华丽版：外圈光晕 + 两道残影 + 三层月牙（蓝 → 白芯）+ 金色描边 + 沿边窜的细电弧 + 尖端星光 + 贴地电光
    const k = Math.min(1, (this.life - this.t + 2) / 6), pulse = 1 + 0.08 * Math.sin(this.t * 1.7), lite = VFX2.lite;
    const moon = (w) => { ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(26 * w + 10, -60 * w, -4, -112 * w); ctx.quadraticCurveTo(6 * w, -50 * w, -30, 0); };
    ctx.save(); ctx.translate(this.x, this.y); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45 * k; drawGlow(ctx, flashSprite('110,180,255'), -10 * this.dir, -70, 120 * pulse);   // 外圈光晕
    ctx.globalAlpha = 0.5 * k; ctx.fillStyle = 'rgba(140,210,255,1)'; ctx.beginPath(); ctx.ellipse(-30 * this.dir, -2, 120, 8, 0, 0, TAU); ctx.fill();   // 地面一道电光
    ctx.scale(this.dir * 1.5 * pulse, 1.5);
    if (!lite) for (const [dx, a] of [[-46, 0.18], [-24, 0.32]]) { ctx.save(); ctx.translate(dx, 0); ctx.globalAlpha = a * k; ctx.fillStyle = 'rgba(160,215,255,1)'; moon(0.8); ctx.fill(); ctx.globalAlpha = a * 1.6 * k; ctx.strokeStyle = 'rgba(235,248,255,1)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }   // 残影
    for (const [w, c] of [[1.0, 'rgba(90,170,255,0.5)'], [0.72, 'rgba(180,230,255,0.85)'], [0.42, 'rgba(250,253,255,1)']]) { ctx.globalAlpha = k; ctx.fillStyle = c; moon(w); ctx.fill(); }
    ctx.globalAlpha = 0.8 * k; ctx.strokeStyle = 'rgba(255,215,110,1)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(36, -60, -4, -112); ctx.stroke();   // 金色描边（安皇的金）
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(220,245,255,1)';   // 沿外缘乱窜的细电弧
    for (let b = 0; b < (lite ? 2 : 5); b++) {
      let t0 = Math.random() * 0.8, x = 0, y = 0; ctx.beginPath();
      for (let j = 0; j < 5; j++) { const t = t0 + j * 0.05, u = 1 - t; x = u * u * -30 + 2 * u * t * 40 + t * t * -4 + rnd(-6, 10); y = 2 * u * t * -60 + t * t * -112 + rnd(-6, 6); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.globalAlpha = rnd(0.5, 1) * k; ctx.stroke();
    }
    ctx.globalAlpha = (0.6 + 0.4 * Math.sin(this.t * 2.3)) * k; drawGlow(ctx, flashSprite('255,255,255'), -4, -112, 16); drawGlow(ctx, flashSprite('255,225,140'), 8, -30, 12);   // 尖端星光
    ctx.restore();
  }
}
// 安皇蓄力时双眼发红光
function eyeGlow(F, k) {
  for (const e of eyesWorld(F)) part({ x: e[0], y: e[1], type: 'flash', col: '255,40,30', life: 3, size: 14 + 22 * k, glow: true });
}
// 双眼红色热视线：画两条从眼睛出发的光束
function drawHeatBeams(ctx, eyes, dx, dy, len, k, t) {
  const wob = 1 + Math.sin(t * 1.7) * 0.15;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const [w, c] of [[30, 'rgba(255,20,10,0.22)'], [16, 'rgba(255,40,30,0.7)'], [7, 'rgba(255,150,130,0.95)'], [2.5, '#fff']]) {
    ctx.strokeStyle = c; ctx.lineWidth = w * k * wob;
    for (const e of eyes) { ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + dx * len, e[1] + dy * len); ctx.stroke(); }
  }
  // 热浪：沿光束抖动的细线
  ctx.strokeStyle = 'rgba(255,120,90,0.35)'; ctx.lineWidth = 2 * k;
  for (const e of eyes) {
    const nx = -dy, ny = dx; ctx.beginPath();
    for (let s = 0; s <= len; s += 40) { const w = Math.sin(s * 0.05 + t * 1.3) * 9; const px = e[0] + dx * s + nx * w, py = e[1] + dy * s + ny * w; s ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  // 眼部镜头光晕：横向一道亮光
  for (const e of eyes) {
    const fl = (0.75 + 0.25 * Math.sin(t * 2.1)) * k;
    ctx.fillStyle = `rgba(255,90,70,${(0.55 * fl).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(e[0], e[1], 90 * fl, 4 * fl, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${(0.8 * fl).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(e[0], e[1], 40 * fl, 1.8 * fl, 0, 0, TAU); ctx.fill();
  }
  for (const e of eyes) {
    const g = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], 34 * k); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.35, 'rgba(255,60,40,0.85)'); g.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e[0], e[1], 34 * k, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// 火焰地雷：埋在地上的一块烧红铁片，对手踩到会被火柱掀上天
class FireMine extends Ent {
  constructor(F) { super(F); this.x = clamp(F.x + F.face * 130, ARENA_L + 20, ARENA_R - 20); this.y = GROUND; this.life = 480; this.under = true; this.threat = { range: 0, kind: 'trap' }; }
  get armed() { return this.t >= 70; }
  update() {
    if (this.dead) return;
    this.t++;
    const o = this.owner.opp;
    if (this.armed && o.grounded && Math.abs(o.x - this.x) < 42 && !['down', 'getup', 'ko', 'launched'].includes(o.state)) {
      const r = applyHit(this.owner, o, { src: 'trap', dmg: 30, type: 'launch', kb: 2.5, kbY: -13, unblock: true, fx: 'red', sfx: 'fire', hitstop: 9, dirX: sgn(o.x - this.owner.x) || 1, hy: GROUND - 40 });
      if (r) {
        this.dead = true;
        for (let i = 0; i < 12; i++) fireAt(this.x + rnd(-20, 20), GROUND - i * 16, 1, 1.5);
        lightPillar(this.x, '255,120,40', 18, 60); liveBoom(this.x, GROUND - 10, 1.1, true);
        if (r === 'hit') popText(o.x, o.y - 300, '踩到火雷了!', '#ff8a3a', 28, 50);
      }
    }
    if (this.armed && this.t % 7 === 0) fireAt(this.x + rnd(-24, 24), GROUND - 6, 1, 0.5);
    if (this.t > this.life) { this.dead = true; poofAt(this.x, GROUND - 10, 6); }
  }
  draw(ctx) {
    const k = Math.min(1, this.t / 8), fade = this.t > this.life - 40 ? (this.life - this.t) / 40 : 1, hot = this.armed ? 0.75 + 0.25 * Math.sin(this.t * 0.25) : 0.3;
    ctx.save(); ctx.translate(this.x, GROUND + 2); ctx.globalAlpha = fade; ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(2, 2, 40, 9, 0, 0, TAU); ctx.fill();
    // 铁片：黑边 + 烧红的芯
    ctx.fillStyle = '#2a1a16'; ctx.beginPath(); ctx.ellipse(0, -3, 34, 9, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(0, -4, 2, 0, -4, 30); g.addColorStop(0, `rgba(255,230,150,${hot})`); g.addColorStop(0.45, `rgba(255,90,20,${hot})`); g.addColorStop(1, 'rgba(120,20,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -4, 28, 7, 0, 0, TAU); ctx.fill();
    // 裂纹
    ctx.strokeStyle = `rgba(255,200,90,${hot})`; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(-20, -3); ctx.lineTo(-8, -6); ctx.lineTo(2, -2); ctx.lineTo(14, -6); ctx.lineTo(24, -3); ctx.stroke();
    if (this.armed) {
      ctx.globalCompositeOperation = 'lighter';
      const a = 0.2 + 0.12 * Math.sin(this.t * 0.25), h = ctx.createRadialGradient(0, -6, 6, 0, -6, 60);
      h.addColorStop(0, `rgba(255,110,30,${a})`); h.addColorStop(1, 'rgba(255,50,10,0)');
      ctx.fillStyle = h; ctx.beginPath(); ctx.ellipse(0, -6, 60, 24, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}
// 斜向上的激光
class BeamUp extends Ent {
  constructor(F) { super(F); this.life = 18; this.ang = 0.66; this.calc(); }
  calc() { const F = this.owner; this.eyes = eyesWorld(F); this.x = (this.eyes[0][0] + this.eyes[1][0]) / 2; this.y = (this.eyes[0][1] + this.eyes[1][1]) / 2; this.dx = F.face * Math.cos(this.ang); this.dy = -Math.sin(this.ang); this.len = 1100; }
  hitPt(b, r) { for (let s = 0; s < this.len; s += 22) { const px = this.x + this.dx * s, py = this.y + this.dy * s; if (px + r > b.x && px - r < b.x + b.w && py + r > b.y && py - r < b.y + b.h) return [px, py]; } return null; }
  update() {
    const F = this.owner; this.t++;
    if (F.state !== 'action' || F.actName !== 'gold_d1' || this.t > this.life) { this.dead = true; return; }
    this.calc();
    for (const en of game.ents) if (en instanceof FlameWave && en.owner !== F && !en.dead && this.hitPt({ x: en.x - 20, y: en.y - 30, w: 40, h: 60 }, 20)) { en.dead = true; hitFx(en.x, en.y, 'ember', false); }
    if (this.t === 1 || this.t === 7 || this.t === 13) {
      const o = F.opp, q = this.hitPt(o.hurt(), 26);
      if (q && applyHit(F, o, { dmg: 24, stun: 18, kb: 2.2, kbY: -9, fx: 'red', dirX: F.face, hy: q[1], shock: this.shocked ? 0 : 1 }) === 'hit') this.shocked = true;
    }
    if (this.t % 2 === 0) { const s = rnd(40, 700); sparkAt(this.x + this.dx * s, this.y + this.dy * s, 1, '#ff6a5a'); }
  }
  draw(ctx) {
    const k = this.t < 3 ? this.t / 3 : this.t > this.life - 3 ? Math.max(0, (this.life - this.t) / 3) : 1;
    drawHeatBeams(ctx, this.eyes, this.dx, this.dy, this.len, k, this.t);
  }
}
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
    if (this.t % 4 === 0) { dust(this.x, GROUND, 2, this.dir); shards(this.x, GROUND, 1); }
    const o = this.owner.opp;
    if (o.grounded && overlap({ x: this.x - 40, y: GROUND - 70, w: 80, h: 70 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'quake', dmg: 75, kb: 3, kbY: -14, type: 'launch', fx: 'bulk', heavy: true, dirX: this.dir, hitstop: 8, sfx: 'heavy', hy: GROUND - 60 });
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
// 奶牛铃铛：安皇的瞬移标记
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
