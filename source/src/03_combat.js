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
  // 命中的火、电、气浪都在 03e_fx.js 的 fxImpact 里画（由 vfxHit 触发）；这里只管飞行道具被打散、硬吃
  if (kind === 'ember') fxq(() => { fxBoom(x, y, 170, 24, { z: 1 }); fxSparks(x, y, 24, -Math.PI / 2, 3, { sp: 0.9 }); fxRingPop(x, y, 0, 10, 70, 10, '255,206,150', 5); });
  if (kind === 'bulk') fxq(() => { fxPuff(x, y, 5, { sp: 1.3, sz: 1.2, a: 0.5, rgb: '206,186,168' }); fxGlowPop(x, y, 90, RGB.gold, 0.6, 10, 0); fxSparks(x, y, 14, 0, 3, { sp: 0.8 }); });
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
// 被平A第 6 下击倒时喊的语音：角色 id + 'Oi'（变身 Box、奥义 Ult、胜利 Win 也是这样起名，见 assets/voice.json）
const ATK_HIT = { red: 'el_rx', gold: 'el_gx', dark: 'el_dx' };   // 打中时的属性音效
function knockCry(F) { if (!F.oiP) return; F.oiP = 0; if (F.vCd > 0) return; F.vCd = 480; AU.voice(F.id + 'Oi'); }   // oiP：该喊还没喊（站稳了就清掉，见 Fighter.setState）
// 两边公平：一帧里总有一个人先算。先算的人要打对方之前，先让对方把这一帧走完（该出的拳照出、该按下的防御照按、位置也是新的），再看打没打到
// 所以两个人同一刻互相打到，就是两边都中，不会谁站左边谁赢。TURN：先算的 a、还没走的 f 和他的按键；只在 stepTwo 里有值，不用存档
let TURN = null;
function stepTwo(a, b, ia, ib) {
  // 谁先算：没在出招的先走，出招的人看到的就都是对方这一帧的位置；两个人都在出招（或都没有）：看一共出过几招，单双数轮流（联机两边都一样），一招没完不会换来换去
  const p = a.state === 'action', q = b.state === 'action', sw = p !== q ? p : ((a.actSerial + b.actSerial) & 1) === 1;
  const [x, y, ix, iy] = sw ? [b, a, ib, ia] : [a, b, ia, ib];
  const T = TURN = { a: x, f: y, inp: iy, done: false, hit: false }; x.update(ix);
  if (!T.done) { T.done = true; y.update(iy); }
  TURN = null;
}
// att 要打人了：对方这一帧还没走的话先走。回 null = 没事，照打；'cut' = 被抢招、看破、弹开了，打不出来；其余 = 同一刻对方也打中了我，这一拳已经出去了，照样算数
function foeFirst(att) {
  const T = TURN; if (!T || T.done || att !== T.a) return null;
  const st = att.state, act = att.act, nm = att.actName, ser = att.actSerial; T.done = true; T.f.update(T.inp);
  return att.state === st && att.act === act && att.actSerial === ser ? null : T.hit ? { act, nm } : 'cut';
}
function tradeHit(att, def, p, w) {
  att.act = w.act; att.actName = w.nm;   // 伤害按原来那一招算
  const r = landHit(att, def, p);
  if (att.state !== 'action') { att.act = null; att.actName = null; }
  if (r === 'hit' && (att.state === 'held' || (att.state === 'stun' && att.paraT <= 0)) && att.hp > 0) { att.setState('hit'); att.hitstun = 20; att.pullX = null; }   // 他是来抓人的：被打断了，就放手
  if (r === 'hit' && att.state === 'hit' && def.state === 'hit') att.hitstun = def.hitstun = Math.min(att.hitstun, def.hitstun);   // 都只是挨了一下：两个人同时缓过来，谁也接不上谁
  return r;
}
function applyHit(att, def, p) { const w = foeFirst(att); return w === 'cut' ? 'block' : w ? tradeHit(att, def, p, w) : landHit(att, def, p); }
function landHit(att, def, p) {
  if (def.state === 'ko' || def.inv > 0 || def.hp <= 0) return false;
  if (p.grab && def.jq > 0 && def.jqN <= JUMP.squat) return false;   // 看准了起跳：蹲下去那几帧影抓抓不到（刚落地又跳的不算）
  const linked = !p.loose && att.link && att.state === 'action' && att.actSerial === att.link.ser;   // 平A接出来的技能：倒地也打得到
  if ((def.state === 'down' || def.state === 'getup') && !p.otg && !linked) return false;
  const dirX = p.dirX || sgn(def.x - att.x);
  const hy = p.hy !== undefined ? p.hy : def.y - 130;
  const hx = def.x - dirX * 18;
  att.landT = FRAME;   // 碰到人了（打中、被挡、被化解都算）：这一招不算打空
  // 抢招：技能刚出手的那几帧，对方平A正好打到 → 技能照出，对方被弹开（第六下、技能、奥义照样打得断）
  // 惊雷安的看破、硬气功不走抢招：本来就是等人打的，正好打到就直接反击（以前头 10 帧只弹开不反击，人还傻站着）
  if (def.state === 'action' && def.clT > 0 && def.clSer === def.actSerial && !p.src && att.state === 'action' && att.act && att.act.normal && !att.act.n6 && !(def.id === 'gold' && def.act && def.act.parry && def.actF >= 2)) { clashWin(def, att, p, dirX, hy); return 'block'; }
  // 安皇·皮带看破：架势中被打 → 化解并自动反击（奥义除外）
  if (def.state === 'action' && def.act && def.act.parry && def.actF >= 2 && def.actF <= def.act.parry && !ULT_SRC[p.src] && (!def.act.front || def.face === -dirX)) {   // front：只挡得住正面
    def.act.onParry(def, att, p); return 'parry';
  }
  // 两个人几乎同时按技能（隔 CLASH.tie 帧以内）：谁也打不到谁，都弹开
  if (def.state === 'action' && att.state === 'action' && !p.src && !p.loose && def.clSer === def.actSerial && att.clSer === att.actSerial && Math.abs(def.clF - att.clF) <= CLASH.tie && def.act.threat && !def.act.parry && def.landT < def.actT && def.grounded && att.grounded) { clashTie(att, def, dirX, hy); return 'block'; }
  // 安皇·蛮牛冲撞：冲刺中硬吃一下攻击，只掉一半血、不被打断（奥义除外）
  if (def.state === 'action' && def.act && def.act.armor && def.actF <= def.act.armor && !def.armorHit && !ULT_SRC[p.src]) {
    const d = Math.max(1, Math.round(p.dmg * 0.5));
    def.hp = Math.max(1, def.hp - d); noteDmg(att, def, d, 'armor'); def.armorHit = true; def.flash = 5; def.hurtT = 30;
    hitFx(hx, hy, 'bulk', false); sfx('block'); popText(def.x, def.y - 280, '硬吃!', '#ffb36b', 26, 40);
    game.hitstop = Math.max(game.hitstop, 6);
    return 'block';
  }
  // 影抓：一直按防御挡不住，看准了按（完美防御）能弹开
  if (p.grab && def.state === 'guard' && def.face === -dirX && def.grounded && def.jgWin > 0) { handBreak(att, def, dirX, hx, hy); return 'block'; }
  // 防御
  if (!p.unblock && def.state === 'guard' && def.face === -dirX && def.grounded) {
    if (def.jgWin > 0) { justGuard(att, def, p, dirX, hx, hy); return 'block'; }
    const chip = Math.max(1, Math.round(p.dmg * (dkSkillHit(att, p) ? GRD.chip : GRD.chipN)));   // 防得住，但技能照样掉三成多
    const c0 = def.hp; def.hp = Math.max(1, def.hp - chip); noteDmg(att, def, c0 - def.hp, 'chip');
    def.blockstun = Math.round(8 + (p.stun || 16) * 0.5);
    def.vx = dirX * Math.min(8, Math.abs(p.kb || 3) * 0.8 + 1);
    if (def.gImm <= 0) { def.gst -= Math.max(GRD.least, p.dmg * GRD.hit); if (def.gst <= 0) { guardBreak(def, dirX); return 'block'; } }   // 按住防御挡招不涨气，还扣体力
    hitFx(hx, hy, 'block', false); sfx(p.heavy || p.dmg >= 55 ? 'blockH' : 'block');
    game.hitstop = Math.max(game.hitstop, 3);
    return 'block';
  }
  // 反击：对手正在出招时被打中，伤害和硬直加成
  const counter = (def.state === 'whiff' || def.state === 'action' && def.act && !def.act.ult && def.actName !== 'dash') && !p.noScale;   // 打空站着收招时挨打也算
  const scale = p.noScale ? 1 : def.combo <= 8 ? 1 - def.combo * 0.075 : Math.max(0.2, 0.4 - (def.combo - 8) * 0.015);   // 连得越久越不痛
  const sk = att.ch.skMul && dkSkillHit(att, p) && !dkShun(att, p) ? att.ch.skMul : 1;   // 技能加伤：画面、声音照原来的轻重，见下面 vd
  let dmg = Math.max(1, Math.round(p.dmg * scale * sk * (ULT_SRC[p.src] && att.ch.ultMul || att.ch.dmgMul || 1) * (counter ? 1.2 : 1) * (att.bulkT > 0 ? BULK_DMG : 1) * (att.maskT > 0 ? MASK_DMG : 1) * (def.bulkT > 0 ? BULK_DEF : 1) * (ULT_SRC[p.src] ? ULT_DMG * (p.up || 1) : 1)));   // up：奥义里最重的那几下再乘多少（只加伤害，画面和停顿照旧，见下面的 vd）
  const burn = p.burn || 0;
  const boom = burn > 0 && def.burn >= 3 && (p.heavy || dmg >= 55);
  if (boom) dmg += 20;
  if (game.train && def.hp - dmg <= 0) def.hp += def.maxHp;   // 训练场：假人和玩家都不会被打死，血不够这一下就先补满
  def.comboDmg = (def.combo ? def.comboDmg : 0) + dmg;
  if (p.keep && def.hp - dmg < 1) dmg = Math.max(0, def.hp - 1);   // 奥义演出中间的那些下不打死人，留给最后一击
  if (!def.combo) def.cbF = FRAME;   // 这一套从哪一帧开始（COMBO_LONG 用）
  def.hp -= dmg; def.combo++; def.hurtT = 45;   // 换成受击脸（纯画面用）
  if (game.train && def === game.p2) game.train.last = dmg;
  if (game.dmgLog) { const kk = att.id + ':' + (p.src || att.actName || '?'); game.dmgLog[kk] = (game.dmgLog[kk] || 0) + dmg; }
  att.stats.dmg += dmg; att.stats.maxCombo = Math.max(att.stats.maxCombo, def.combo);
  if (!ULT_SRC[p.src]) att.en = Math.min(100, att.en + p.dmg * 0.1);   // 奥义自己打中的不涨气：放完要重新攒，不能马上再放一次
  def.en = Math.min(100, def.en + p.dmg * 0.06 * (ULT_SRC[p.src] ? ULT_EN_DEF : 1));   // 被奥义打中涨的气减半，防止对面接着放奥义
  def.flash = 5; def.squash = 8; def.paraT = 0;
  if (def.act && def.act.end) def.act.end(def);
  def.act = null; def.actName = null; def.noBelt = false; def.beltLen = 0;
  def.pullX = p.pull ? att.x + att.face * 74 : null;
  if (p.slow) def.slow = p.slow;
  const airborne = !def.grounded;
  const far = !ULT_SRC[p.src] && !p.keep && def.hp > 0 && FRAME - def.cbF > COMBO_LONG;   // 连太久了：这一下打飞出去，这一套到此为止
  if (def.hp <= 0) {
    def.hp = 0; def.setState('launched'); def.vy = -12; def.vx = dirX * 7; def.y = Math.min(def.y, GROUND - 1);
    game.onKO(def, att, !!ULT_SRC[p.src]);
  } else if (far) {
    def.setState('launched'); def.vy = -10; def.vx = dirX * 12; def.y = Math.min(def.y, GROUND - 1); def.inv = 80; def.pullX = null; att.link = null;
  } else if (p.type === 'stun') {
    def.setState('stun'); def.stunT = p.stunT || 80; def.vx = 0;
  } else if (def.state === 'down') {
    def.setState('launched'); def.vy = -5; def.vx = dirX * Math.abs(p.kb || 3) * 0.6; def.y = Math.min(def.y, GROUND - 1);
  } else if (airborne || p.type === 'launch' || p.type === 'knock') {
    def.setState('launched'); def.juggle++;
    def.vy = p.kbY !== undefined ? p.kbY : -8; if (def.juggle > 5) def.vy = Math.max(def.vy, p.pop ? -10 : -4);   // 连得多了越打越低；pop：专门把人顶起来的招（雷蝎尾、飞膝、风火轮最后一脚）还能再顶一下
    def.vx = dirX * Math.abs(p.kb || 4); def.y = Math.min(def.y, GROUND - 1);
  } else {
    def.setState('hit'); def.hitstun = (p.stun || 18) + (counter ? 8 : 0); def.vx = dirX * Math.abs(p.kb || 3);
  }
  if (ULT_SRC[p.src]) noteUltHit(att, def);   // 被奥义打中：奥义放完后播受击画面
  if (def.hp > 0) {
    if (boom) {
      def.burn = 0; def.burnT = 0;
      liveBoom(def.x, def.y - 120, 1.3, false);   // 火焰炸开
      popText(def.x, def.y - 300, '爆燃!!', '#ff7a2a', 36, 56); sfx('fire'); game.shake = Math.max(game.shake, 16);
    } else if (burn) {
      const was = def.burn; def.burn = Math.min(3, def.burn + burn); def.burnT = 300;
      if (def.burn === 3 && was < 3) popText(def.x, def.y - 300, '灼烧满层!', '#ff9a3a', 24, 44);
    }
    if (p.shock) addShock(def);
    if (att.id === 'dark') addMark(att, def, p);
  }
  if (counter) popText(def.x + dirX * 30, def.y - 290, '反击!', '#ff9a3a', 30, 46);
  const vd = dmg / (p.up || 1) / sk, big = p.heavy || vd >= 55;   // vd：画面、声音、停顿、震屏照这个分轻重（奥义加伤害不会连带改掉演出）
  if (!p.clean) hitFx(hx, hy, p.fx || att.id, big);   // clean：奥义演出自己画特效，不叠普通命中的火花和飘字
  // 喷血分级：轻 / 中 / 重 / 爆（奥义、KO、超重击）；拿刀的那位砍人不见血，飞出来的是影子碎片
  const blood = att.id === 'dark' ? 0 : def.hp <= 0 || vd >= 90 || (ULT_SRC[p.src] && big) ? 3 : vd >= 55 ? 2 : vd >= 30 ? 1 : 0;
  if (!p.clean) vfxHit(att, def, hx, hy, dmg, big, !!ULT_SRC[p.src], dirX, blood, p.late);   // 特效 2.0 + 喷血（纯画面）
  if (!p.clean && att.id === 'gold' && !ULT_SRC[p.src]) { const nm = p.src || att.actName, late = p.late; fxq(() => gPop(att, def, nm, hx, hy, dirX, late)); }   // 惊雷安：对手被打成什么样、镜头往哪推（03j_spirit.js）
  // 打击音效分级：轻 / 中 / 重 / 爆；招式自带音效时再垫一层肉感；连击越多越亮；反击加一声重音
  const six = p.type === 'knock' && (p.src === 'n6far' || att.actName === att.id + '_n6');   // 平A第六下（近身或飞出去的月牙）
  def.n6Snd = six && att.id === 'red' && def.hp > 0 ? 1 : 0;   // 被隆帝第六下打倒：落地或弹起的那一帧要响一声低沉的火爆（只用来挑声音）
  const tier = vd >= 90 || (ULT_SRC[p.src] && big) ? 'crush' : vd >= 55 ? 'heavy' : vd >= 30 ? 'hitM' : 'hit';
  if (!p.mute) {   // mute：奥义演出自己放一整套打击声，不叠普通的；late：只是命中的画面由那一招自己画（03o_dark_basic.js）
  sfx(p.sfx || tier); if (p.sfx && p.sfx !== tier) sfx(tier === 'hit' ? 'thump' : tier);
  // 加厚：按招式本来的伤害分（连到后面伤害打折，声音不打折）。平A前五下和空中踢不加；第六下、技能按中 / 重 / 爆加
  if (def.hp <= 0) { /* K.O. 有自己的一整套，不再加厚 */ }
  else if (six) { if (att.id === 'red') sfx('n6hit'); else if (p.src) sfx('thH'); }   // 惊雷安过肩摔的那一声在砸地那一帧（ACT.gold_n6）
  else if (!ULT_SRC[p.src] && !(att.act && att.act.normal && !p.src) && !/airk$|_ult$/.test(att.actName || '')) { const b = p.dmg || 0; if (b >= 90) sfx('thX'); else if (b >= 55) sfx('thH'); else if (b >= 25) sfx('thM'); }
  sfx('flesh');   // 拳拳到肉：每一下都垫一声闷肉响
  if (att && ATK_HIT[att.id]) sfx(ATK_HIT[att.id]);   // 打中时的属性音效：隆帝烫一下的「噗嗞」，安皇电一下的「啪滋滋」
  if (att.id === 'dark') dkHitSnd(att, def, p);   // 技能自己的声音：打中的这一下先让开，再接上打中以后的那一小段（03l_dark.js）
  if (blood >= 1) sfx(blood >= 3 ? 'bloodX' : blood >= 2 ? 'bloodL' : 'blood');
  if (blood >= 3) sfx('boneL'); else if (blood === 2) sfx('bone');   // 骨头碎裂声：重击一声“咔嚓”，奥义 / KO / 超重击一长串   // 喷血声：中击“噗”，重击“噗嗤”+ 血落地的啪嗒声
  if (def.combo >= 3) AU.play('combo', def.combo);
  }
  // 被平A第 6 下（收尾击倒那一下，含没够着时飞出去的远程月牙）打中的瞬间喊一声（隆帝「oi！」、安皇本人录音）：两次之间至少隔 8 秒；冷却按帧数算，联机两边一致
  // 「oi！」（两个人各一句）要喊完就倒地：近身挨第六下先记着（oiP），真的倒到地上那一刻才喊（ACT.gold_n6 砸地那帧、Fighter.onLand）；被弹起来接着连就继续记着，等这套连招最后把人打倒
  // 远处的月牙直接把人打飞，当场就喊；被 K.O. 或挨奥义时有自己的声音，不喊
  if (def.hp <= 0 || ULT_SRC[p.src]) def.oiP = 0;
  else if (six) { def.oiP = 1; if (p.src) knockCry(def); }
  if (counter) sfx('counter');
  // 打击感：停顿和震屏按伤害分级（重击停得更久、震得更狠，反击再多停一点）
  const hs0 = p.hitstop !== undefined ? p.hitstop : (vd >= 55 ? 10 : 6);
  game.hitstop = Math.max(game.hitstop, Math.min(22, Math.round(hs0 * (big ? 1.25 : 1.1)) + (counter ? 4 : 0)));
  game.shake = Math.max(game.shake, p.shake || 0, ULT_SRC[p.src] && big ? 22 : vd >= 90 ? 18 : vd >= 55 ? 13 : vd >= 30 ? 7 : 4);
  if (big && !p.clean && !p.loose) { game.zoom = 1; game.zx = hx; game.zy = hy; }
  if (!p.clean && (vd >= 70 || (ULT_SRC[p.src] && big))) impactFrame(hx, hy, { red: '255,120,60', gold: '255,220,120', dark: '150,90,255' }[att.id]);
  if (!p.clean) { const n = def.combo % 5;   // 连着打的伤害数字左右错开、上下错开，不叠成一团（纯画面）
    popText(def.x + [0, 46, -46, 78, -78][n] + rnd(-4, 4), def.y - 246 - [0, 16, 16, -8, -8][n], '-' + dmg, dmg >= 55 ? '#ffd23a' : '#fff', dmg >= 55 ? 30 : 24, 36); }
  if (def.combo >= 2) game.comboPop = { side: att.side, n: def.combo, dmg: def.comboDmg, t: 70 };
  if (att.state === 'action' && !p.loose) { att.hitSer = att.actSerial; att.hitAt = att.actF; }
  if (!p.loose) att.n6Hit = p.src === 'n6far' || !!(att.act && att.act.n6 && !p.src);   // 第六下打中：之后不能用平A捞（04_fighter.js 的 canLink）   // loose：影子自己打的，不算进他现在这一招
  if (TURN && att === TURN.f) TURN.hit = true;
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
// 出招的一方被弹开、愣住：站位收到技能够得着的地方，这期间对手按技能一定接得上（见 Fighter.trySkill 的 link）
const STAG_NEAR = 112;
function stagger(F, by, dirX, n) {
  F.setState('hit'); F.hitstun = n; F.stagT = n; F.vx = 0; F.vy = 0; F.flash = 4; F.combo = 0;
  F.pullX = by.x - dirX * Math.min(STAG_NEAR, Math.abs(by.x - F.x) + 14);
}
// 抢招成功：扣一点血，技能接着放，对方门户大开
function clashWin(def, att, p, dirX, hy) {
  const d = Math.min(def.hp - 1, Math.max(1, Math.round(p.dmg * CLASH.take * (att.ch.dmgMul || 1)))), x = (att.x + def.x) / 2;
  if (d > 0) { def.hp -= d; noteDmg(att, def, d, 'clash'); }
  def.clT = 0; def.clLock = CLASH.again; def.inv = Math.max(def.inv, 12); def.flash = 4; def.en = Math.min(100, def.en + 4);   // inv：对方影子补的那一刀、还在飞的东西，别又把这一招打断
  stagger(att, def, dirX, CLASH.stag); def.link = { ser: def.actSerial, t: LINK_T };
  game.hitstop = Math.max(game.hitstop, 11); game.shake = Math.max(game.shake, 7);
  sfx('counter'); sfx('ting'); popText(def.x, def.y - 318, '抢招!', '#ffe39a', 36, 50);
  if (def.stats) def.stats.clash = (def.stats.clash || 0) + 1;
  const col = def.ch.rgb || RGB[def.id]; fxq(() => clashFx(x, hy, -dirX, col));
}
function clashTie(a, b, dirX, hy) {
  const x = (a.x + b.x) / 2;
  for (const [F, s] of [[a, -dirX], [b, dirX]]) { F.setState('hit'); F.hitstun = CLASH.back; F.vx = s * 9; F.vy = 0; F.pullX = null; F.flash = 4; F.link = null; F.combo = 0; }
  game.hitstop = Math.max(game.hitstop, 11); game.shake = Math.max(game.shake, 8); sfx('ting'); sfx('counter'); popText(x, hy - 150, '弹开!', '#eadfff', 32, 44);
  fxq(() => { clashFx(x, hy, 1, '225,215,255'); clashFx(x, hy, -1, '225,215,255'); });
}
// 画面：碰在一起的那一点炸出一道斜着的细光，火花顺着赢的那一方往前飞
function clashFx(x, y, d, rgb) {
  fxGlowPop(x, y, 54, '255,255,255', 1, 8); fxGlowPop(x, y, 190, rgb, 0.75, 15, 0); fxRingPop(x, y, d > 0 ? 0 : Math.PI, 10, 128, 14, '255,246,224', 5, 1, 0.34, 0.9);
  fxSparks(x, y, 30, d > 0 ? 0 : Math.PI, 1.25, { sp: 1.15 });
  fxAdd({ z: 1, life: 13, draw(c, t) { const k = 1 - t / 13, L = 190 * uOut(t / 3); c.save(); c.translate(x, y); c.rotate(-0.62 * d); c.globalCompositeOperation = 'lighter'; for (const [w, a, s] of [[15, 0.28, rgb], [4.5, 1, '255,255,255']]) { const h = w * k * k; c.globalAlpha = a * k; c.fillStyle = `rgb(${s})`; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -h, L, 0); c.quadraticCurveTo(0, h, -L, 0); c.fill(); } c.restore(); } });
}
// 完美防御：刚按下防御就挡住 → 不掉血、立刻能动、回气；近身出招的一方露出破绽
function justGuard(att, def, p, dirX, hx, hy) {
  def.blockstun = 3; def.vx = dirX * 1.2; def.en = Math.min(100, def.en + 8); def.jgWin = 6; def.flash = 7;
  shieldFx(hx, hy); sfx('parry');
  game.hitstop = Math.max(game.hitstop, 9);
  popText(def.x, def.y - 268, '完美防御!', '#8fe9ff', 28, 46);
  if (!p.src && att.state === 'action' && att.act && !att.act.ult && att.grounded && Math.abs(att.x - def.x) < 270) {
    stagger(att, def, dirX, JUST.stag);
    popText(att.x, att.y - 305, '破绽!', '#ffb36b', 26, 42);
  }
}
// 破防：防守体力用完，架子被打散，愣在原地 1 秒，谁都能上来打一套；体力当场补满，接下来一小段不扣，不会破了又破
function guardBreak(def, dirX) {
  def.setState('stun'); def.stunT = GRD.stun; def.paraT = 0; def.blockstun = 0; def.jgWin = 0; def.vx = dirX * 3; def.pullX = null; def.combo = 0;
  def.gst = GRD.max; def.gWait = 0; def.gImm = GRD.stun + GRD.imm; def.flash = 3;
  game.hitstop = Math.max(game.hitstop, 12); game.shake = Math.max(game.shake, 11);
  sfx('gbreak'); popText(def.x, def.y - 290, '破防!', '#ffb08a', 36, 54);
  if (def.stats) def.stats.broke = (def.stats.broke || 0) + 1;
  const F = def; fxq(() => guardShatter(F));
}
// 影抓被完美防御弹开：和挡平A 一样不掉血、马上能动；出手的人被自己的影手带着往前一个踉跄，站在面前愣一会儿（比挡平A 多 6 帧，因为要先被拉过来）
function handBreak(att, def, dirX, hx, hy) {
  def.blockstun = 3; def.vx = 0; def.en = Math.min(100, def.en + 8); def.jgWin = 6; def.flash = 7;
  shieldFx(hx, hy); sfx('parry'); game.hitstop = Math.max(game.hitstop, 9); popText(def.x, def.y - 268, '完美防御!', '#8fe9ff', 28, 46);
  stagger(att, def, dirX, JUST.stag + 6); popText(att.x, att.y - 305, '破绽!', '#ffb36b', 26, 42);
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
  }
}

// ================= 动作表 =================
const ACT = {};
// 平A 六段（借鉴刀光连段：一下接一下不停，角度不断变，最后交叉 X 再一记大月牙收尾）。两人风格分开：
//   隆帝：快拳连打的拳击风格（火）——刺拳、刺拳、直拳、勾拳、上勾、交叉双拳 + 炎·重拳，出手快、单下轻
//   惊雷安：灵活、控制、带点搞笑（电）——正反手两巴掌、回旋鞭腿、跳劈、电绳捆人、过肩摔，快快重，最后一摔最重
// 每一招的火 / 电 / 气浪在 03i_moves.js 的 FXM 里编排（纯画面），这里只有对战。
// 平A 自己不往前冲：按住前进就边打边往前走（NORM_WALK），不按就站在原地打，按住后退边打边退（见 04_fighter.js）。
const N6_POP_STUN = 30, RED_POP = 5, RED_LOOP = 9;
// 第六下打中时再按过平A：对手弹起来站着踉跄（N6_POP_STUN 帧硬直，每段连招只弹一次），然后自动转身从第一下接着打。
// 惊雷安的写在 GTH；RED_POP / RED_LOOP：隆帝炎·重拳打中后第几帧弹起 / 接第一下
function n6PopOpp(F, pullX) {
  const o = F.opp;
  if (!(o.hp > 0 && !o.n6Pop && (o.state === 'launched' || o.state === 'down'))) return false;
  if (F.id === 'red') sfx('n6down'); o.n6Snd = 0;   // 隆帝：弹起来的这一帧一声低沉的火爆；安皇的那一声是砸地的雷
  o.n6Pop = true; o.setState('hit'); o.hitstun = N6_POP_STUN; o.y = GROUND; o.vy = 0; o.vx = 0; o.pullX = pullX;
  popText(o.x, o.y - 260, '弹起!', { red: '#ffb36b', gold: '#ffe680', dark: '#c9a8ff' }[F.id], 24, 36);
  return true;
}
function n6Loop(F, next) { if (Math.abs(F.opp.x - F.x) > 20) F.face = sgn(F.opp.x - F.x); F.beginAct(next); }
// 第六下远程月牙（N6Flame / N6Bolt）还在飞：平A途中按的技能先等它打中（或飞完）再出，打中了就带 link 接得上
function n6ProjAlive(F) { for (const e of game.ents) if ((e instanceof N6Flame || e instanceof N6Bolt || e instanceof N6Shade) && e.owner === F && !e.dead) return true; return false; }
const N_TIMES = { red: [0, 7, 14, 22, 31, 41], gold: [0, 7, 15, 28, 40, 50], dark: [0, 9, 18, 29, 42, 55] };   // 连按节奏（电脑和测试用）
window.__N_TIMES = N_TIMES;   // 测试用

// 出招时垫的属性音效（真实录音，见 01_core.js 的 loadAtk）：招式放某个音效的那一下，再加一层火 / 电的声音。键是「角色_招式」，值是 { 招式里原来的音效名: 属性音效 }
// 不要用打击类的音效名（hit / hitM / heavy / crush / flesh …）当触发，那些打中时也会响，会重复
const ELEM_SFX = {
  red_n1: { swing: 'rj' }, red_n2: { swing: 'rj' }, red_n3: { swing: 'rj' }, red_n4: { swing: 'rh' }, red_n5: { swing: 'ru' }, red_n6: { swing: 'rj', fire: 'rb' }, red_airk: { swing: 'rj' },
  red_s1: { swing: 'rb' }, red_s2: { fire: 'rr', swing: 'rj' }, red_d1: { throw: 'rm' }, red_d2: { swing: 'ru' }, red_d3: { fire: 'rr', dash: 'rd', swing: 'ru' }, red_a2: { dash: 'rd' },
  red_b1: { swing: 'rj' }, red_b2: { swing: 'rj' }, red_b3: { swing: 'rh', fire: 'rb' }, red_bd1: { swing: 'rh' }, red_ba2: { dash: 'rd' },
  gold_n1: { swing: 'gj' }, gold_n2: { swing: 'gj' }, gold_n3: { swing: 'gk' }, gold_n4: { swing: 'gk' }, gold_n5: { swing: 'gj', zap: 'gg' }, gold_n6: { swing: 'gg' }, gold_airk: { swing: 'gj' },
  gold_s2: { whip: 'wd' }, gold_d2: { charge: 'wu' }, gold_d2c: { whip: 'wd' }, gold_d1: { charge: 'wq', swing: 'gk', zap: 'ws' }, gold_d3: { whip: 'gw', dash: 'wt' }, gold_a2: { thunder: 'wl' }, gold_s3: { charge: 'wo', crack: 'wo' },
  gold_m1: { swing: 'wb' }, gold_m2: { swing: 'wr' }, gold_m3: { thunder: 'wk' }, gold_md1: { swing: 'wf' }, gold_md2: { charge: 'wc' }, gold_md2c: { swing: 'gb' }, gold_ma2: { charge: 'wm', land: 'wy' }
};

// ---------- 隆帝：拳击连打 ----------
ACT.red_n1 = {   // 刺拳：起手一闪。火是实体：打得到的距离跟着看得见的火走（改了 03i_moves.js 里火的长度，这里的 x1 要一起改）
  dur: 13, chain: 6, next: 'red_n2', normal: true, hitF: 3, threat: { range: 215, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3 && f <= 5) F.strike('n1', { x0: 18, x1: 185, y0: -175, y1: -100 }, { dmg: 20, stun: 16, kb: 2, fx: 'red', hitstop: 7, shake: 6 }); },
  pose(F, f) { return f < 2 ? P({ lean: 0.15, aF: [0.6, 1.9], aB: [0.5, 1.85] }) : f < 8 ? P({ lean: 0.28, bob: 3, aF: [1.57, 0.05], aB: [0.4, 1.95], lF: [0.6, -0.45], lB: [-0.45, 0] }) : P({}); }
};
ACT.red_n2 = {   // 第二记刺拳，更快
  dur: 13, chain: 6, next: 'red_n3', normal: true, hitF: 3, threat: { range: 215, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3 && f <= 5) F.strike('n2', { x0: 18, x1: 188, y0: -175, y1: -100 }, { dmg: 20, stun: 16, kb: 2, fx: 'red', hitstop: 7, shake: 6 }); },
  pose(F, f) { return f < 2 ? P({ lean: 0.2, aF: [0.9, 1.6], aB: [0.5, 1.85] }) : f < 8 ? P({ lean: 0.32, bob: 4, aF: [1.6, 0.02], aB: [0.45, 1.9], lF: [0.65, -0.45], lB: [-0.5, 0] }) : P({}); }
};
ACT.red_n3 = {   // 后手直拳：拧腰送肩
  dur: 15, chain: 7, next: 'red_n4', normal: true, hitF: 4, threat: { range: 255, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 4 && f <= 6) F.strike('n3', { x0: 18, x1: 225, y0: -172, y1: -95 }, { dmg: 24, stun: 18, kb: 2.6, fx: 'red', hitstop: 8, shake: 8, sfx: 'hitM' }); },
  pose(F, f) { return f < 3 ? P({ lean: 0.05, aB: [0.2, 1.2], aF: [0.9, 1.7] }) : f < 10 ? P({ lean: 0.4, bob: 4, aB: [1.6, 0.04], aF: [0.4, 1.9], lF: [0.72, -0.5], lB: [-0.6, 0] }) : P({}); }
};
ACT.red_n4 = {   // 左勾拳：横着兜一大圈
  dur: 16, chain: 8, next: 'red_n5', normal: true, hitF: 5, threat: { range: 180, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 5 && f <= 7) F.strike('n4', { x0: 10, x1: 150, y0: -180, y1: -95 }, { dmg: 24, stun: 20, kb: 2.8, fx: 'red', hitstop: 8, shake: 8, sfx: 'hitM' }); },
  pose(F, f) { return f < 3 ? P({ lean: -0.1, bob: 4, aF: [0.3, 2.2], aB: [0.6, 1.8] }) : f < 11 ? P({ lean: 0.38, bob: 6, aF: [1.35, 1.35], aB: [0.6, 1.9], lF: [0.6, -0.6], lB: [-0.55, -0.1], hd: 0.05 }) : P({}); }
};
ACT.red_n5 = {   // 上勾拳：从下往上竖着掀
  dur: 18, chain: 9, next: 'red_n6', normal: true, hitF: 5, threat: { range: 140, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 5 && f <= 7) F.strike('n5', { x0: 10, x1: 110, y0: -215, y1: -70 }, { dmg: 26, stun: 22, kb: 2.4, fx: 'red', hitstop: 9, shake: 10, sfx: 'hitM' }); },
  pose(F, f) { return f < 3 ? P({ lean: 0.25, bob: 16, aF: [0.2, 2.3], aB: [0.6, 1.9], lF: [0.8, -1.1], lB: [-0.5, -0.9] }) : f < 12 ? P({ lean: -0.12, bob: -4, aF: [2.6, 0.5], aB: [0.6, 1.9], lF: [0.45, -0.2], lB: [-0.35, -0.1], hd: -0.15 }) : P({}); }
};
ACT.red_n6 = {   // 收尾：双拳交叉打出 X，再一记炎·重拳，火焰月牙横着推出去
  dur: 34, chain: 17, normal: true, n6: true, hitF: 4, threat: { range: 420, kind: 'melee' },
  cancelF: F => !F.hitIds.has('n6') && n6ProjAlive(F) ? 999 : 14,   // 重拳打中后才能接技能（交叉双拳那下不行）；火焰月牙脱手飞出去了就等它打中
  start(F) { F.n6Again = false; },
  run(F, f, inp) {
    if (f === 1) sfx('swing');
    if (f === 4) sfx('swing');
    if (f >= 6 && !F.n6Again && !F.qSk && inp && inp.take('atk')) F.n6Again = true;   // 再按平A = 要接着连
    if (F.n6Again && F.hitIds.has('n6') && !F.qSk) {   // 炎·重拳近身打中：对手弹起、拉回身前，再从第一下接着打
      if (f === F.hitAt + RED_POP) n6PopOpp(F, F.x + F.face * 85);
      if (f === F.hitAt + RED_LOOP && F.opp.state === 'hit' && F.opp.n6Pop) { n6Loop(F, 'red_n1'); return; }
    }
    if (f >= 5 && f <= 6) F.strike('n6x', { x0: 15, x1: 150, y0: -205, y1: -80 }, { dmg: 18, stun: 20, kb: 1.2, fx: 'red', hitstop: 7, shake: 8 });
    if (f === 9) { sfx('fire'); }
    if (f >= 11 && f <= 14) {
      const r = F.strike('n6', { x0: 10, x1: 160, y0: -185, y1: -80 }, { dmg: 44, kb: 9, kbY: -8, type: 'knock', fx: 'red', heavy: true, burn: 1, hitstop: 10, sfx: 'heavy' });
      if (r === 'hit') game.shake = Math.max(game.shake, 12);   // 收尾这一下要沉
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

// ---------- 惊雷安（注释里的「安皇」）：左右开弓两巴掌 → 回旋腿 → 劈腿 → 电绳捆住 → 过肩摔。节奏是「快、快、重 / 重、快、摔」 ----------
// 手感（12-25 用户「安没有另外两个角色打的爽」）：前两下 3 帧就到，重的两下停得久、震得大；掌和腿带出来的雷舔到哪就打到哪（画法和长度在 03j_spirit.js 的 FXM.gold_n*，这里的 x1 要一起改）
// 打中的画面（对手被打成什么样、雷怎么炸、镜头往哪推）各下各画：late: 4 → 03j_spirit.js 的 gPop；这里只管停顿、震屏、声音
const gnHit = (F, k, box, p, snd) => { const r = F.strike(k, box, Object.assign({ fx: 'gold', late: 4, hy: F.opp.y - p.at }, p));   // at：打在离脚多高的地方（巴掌在脸上、鞭腿在腰上）
  if (r === 'hit' && F.opp.hp > 0) for (const n of snd) sfx(n); return r; };
ACT.gold_n1 = {   // 正手一巴掌：抡过来扇
  dur: 14, chain: 6, next: 'gold_n2', normal: true, hitF: 3, threat: { range: 185, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3 && f <= 5) gnHit(F, 'n1', { x0: 10, x1: 150, y0: -185, y1: -85 }, { at: 168, dmg: 15, stun: 18, kb: 1.8, hitstop: 6, shake: 5, sfx: 'crack' }, ['thM']); },
  pose(F, f) { return f < 2 ? P({ lean: -0.1, bob: 4, aF: [2.6, 0.6], aB: [0.6, 1.5] }) : f < 9 ? P({ lean: 0.38, bob: 9, aF: [1.7, 0.02], aB: [-0.4, 1.2], lF: [0.9, -0.7], lB: [-0.75, -0.05] }) : P({}); }
};
ACT.gold_n2 = {   // 反手再扇回来，从下往上撩
  dur: 14, chain: 7, next: 'gold_n3', normal: true, hitF: 3, threat: { range: 190, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3 && f <= 5) gnHit(F, 'n2', { x0: 10, x1: 155, y0: -200, y1: -85 }, { at: 160, dmg: 16, stun: 20, kb: 1.8, hitstop: 7, shake: 6, sfx: 'crack' }, ['thM', 'hitM']); },
  pose(F, f) { return f < 2 ? P({ lean: 0.2, bob: 14, aF: [0.3, 1.0], aB: [0.3, 1.3], lF: [0.7, -0.8], lB: [-0.5, -0.4] }) : f < 9 ? P({ lean: 0.1, bob: 2, aF: [2.2, 0], aB: [-0.7, 0.8], lF: [0.95, -0.6], lB: [-0.8, 0], hd: -0.1 }) : P({}); }
};
ACT.gold_n3 = {   // 回旋鞭腿（重）：转一整圈，腿风拉出一个圈，拦腰抽进去
  dur: 23, chain: 12, next: 'gold_n4', normal: true, hitF: 7, threat: { range: 205, kind: 'melee' },
  run(F, f) {
    if (f === 1) sfx('swing');
    if (f === 5) sfx('swing');
    if (f >= 7 && f <= 9) gnHit(F, 'n3', { x0: 0, x1: 172, y0: -185, y1: -70 }, { at: 118, dmg: 29, stun: 27, kb: 3.2, hitstop: 10, shake: 10, sfx: 'hitM' }, ['thH', 'thump']);
  },
  pose(F, f) {
    if (f < 3) return P({ lean: -0.1, bob: 6, lF: [0.3, -0.3], lB: [-0.6, -0.4], aF: [-0.3, 1.2], aB: [1.2, 1.2] });
    if (f < 7) return P({ lean: -0.25, bob: 2, lF: [1.1, -1.2], lB: [-0.2, -0.1], aF: [-0.9, 0.6], aB: [0.9, 0.8] });
    if (f < 15) return P({ lean: -0.4, lF: [1.72, -0.08], lB: [-0.15, -0.05], aF: [-0.8, 0.5], aB: [1.4, 0.6], hd: -0.08 });
    return P({});
  }
};
ACT.gold_n4 = {   // 跳起来竖着下劈腿（重）：一道雷跟着脚后跟砸到底
  dur: 24, chain: 11, next: 'gold_n5', normal: true, hitF: 7, threat: { range: 185, kind: 'melee' },
  run(F, f) {
    if (f === 1) { F.vy = -6; sfx('swing'); }   // 原地小跳，往前不往前由玩家按方向决定
    if (f >= 7 && f <= 9) gnHit(F, 'n4', { x0: 6, x1: 150, y0: -230, y1: -20 }, { at: 150, dmg: 28, stun: 28, kb: 1.4, hitstop: 9, shake: 11, sfx: 'hitM' }, ['thH', 'zap', 'thump']);
  },
  pose(F, f) {
    return f < 5 ? P({ lean: -0.2, lF: [2.7, -0.15], lB: [-0.3, -0.7], aF: [-1.4, 0.4], aB: [-1.0, 0.5] })
      : f < 15 ? P({ lean: 0.3, bob: 8, lF: [1.0, -0.05], lB: [-0.4, -0.5], aF: [0.4, 0.6], aB: [0.1, 0.9] }) : P({});
  }
};
ACT.gold_n5 = {   // 电绳捆人：两手甩出两股电，捆住就一把揪过来（下一下过肩摔）
  dur: 22, chain: 9, next: 'gold_n6', normal: true, hitF: 4, threat: { range: 200, kind: 'melee' },
  run(F, f) {
    if (f === 1) sfx('swing');
    if (f >= 4 && f <= 6 && gnHit(F, 'n5', { x0: 10, x1: 165, y0: -205, y1: -60 }, { at: 130, dmg: 14, stun: 32, kb: 0, hitstop: 6, shake: 5 }, ['zap', 'thM']) === 'hit') { F.opp.pullX = F.x + F.face * 62; popText(F.x, F.y - 300, '抓!', '#ffe680', 26, 36); }
  },
  pose(F, f) {
    if (f < 2) return P({ lean: 0.05, bob: 4, aF: [-0.6, 1.9], aB: [-0.4, 1.9] });
    if (f < 7) return P({ lean: 0.3, bob: 6, aF: [1.6, 0.1], aB: [1.25, 0.15], lF: [0.6, -0.5], lB: [-0.5, 0] });
    return P({ lean: 0.2, bob: 8, aF: [1.3, 0.9], aB: [1.1, 1.0], lF: [0.6, -0.7], lB: [-0.6, -0.3] });   // 揪住
  }
};
// 过肩摔：抓住（轻轻一顿）→ 抡过头顶 → 砸在身后（重重一顿，伤害大半在这一下）。被抡的人由 gnThrow 每帧摆：越过头顶时慢一点，往下砸越来越快
const GTH = { slam: 12, pop: 15, loop: 18, end: 38 };   // 从抓住算：第几帧砸到地、弹起、接第二轮的第一下
function gnThrow(F, k) {
  const o = F.opp, h = o.sk ? o.sk.hipH : 100; let x, up, r;
  if (k <= 5) { const u = k / 5, e = 1 - (1 - u) * (1 - u); x = lerp(60, 16, e); up = lerp(h, 236, e); r = 1.45 * u * u; }   // 提起来，人往前倒
  else { const u = (k - 5) / (GTH.slam - 5), e = Math.pow(u, 1.9); x = lerp(16, -104, Math.sin(u * Math.PI / 2)); up = lerp(236, 30, e); r = -1.45 - 0.55 * Math.sin(Math.PI * u) - 0.12 * u; if (k === 6) o.face = F.face; }   // 到了头顶一拧身，仰面朝天砸下去，背先着地，头朝外
  o.x = clamp(F.x + F.face * x, ARENA_L, ARENA_R); o.y = F.y - up + h; o.heldRot = r; o.vx = o.vy = 0;
}
// 抓住：人被提起来，之后每帧由 gnThrow 摆；gnDrop 是砸到地的那一帧；摔到一半自己被打断就放手
function gnGrab(F, f) { const o = F.opp; F.hugF = f; F.vx = 0; o.setState('held'); o.heldPose = ''; o.face = -F.face; gnThrow(F, 0); sfx('dash'); }
function gnDrop(F, p) { const o = F.opp; o.setState('launched'); o.y = GROUND - 1; o.pose.rot = -Math.PI / 2; o.pose.ly = 1; o.heldRot = 0; if (applyHit(F, o, Object.assign({ type: 'knock', otg: true, unblock: true, heavy: true, dirX: -F.face, hy: GROUND - 40 }, p)) === 'hit') { sfx('slam'); if (o.hp > 0) sfx('thX'); } }
function gnLetGo(F) { const o = F.opp; if (F.hugF >= 0 && o && o.state === 'held') { o.setState('launched'); o.vy = -3; o.vx = 0; o.heldRot = 0; o.y = Math.min(o.y, GROUND - 1); } }
ACT.gold_n6 = {
  dur: 46, chain: 24, normal: true, n6: true, hitF: 4, threat: { range: 130, kind: 'grab' },
  cancelF: F => F.hugF >= 0 ? F.hugF + GTH.slam + 2 : n6ProjAlive(F) ? 999 : 0,   // 摔中了要等砸到地上才能接技能；跺出去的电光月牙还在飞就等它打中
  start(F) { F.hugF = -1; F.n6Again = false; },
  end: gnLetGo,
  lockMove: F => F.hugF >= 0,   // 摔中了站稳不动，方向键不管用
  run(F, f, inp) {
    const o = F.opp;
    if (f === 1) sfx('swing');
    if (f >= 4 && f <= 7 && F.hugF < 0) {   // 对手被电绳捆住（还在硬直里）就防不住
      const held = o.state === 'hit', r = F.strike('n6', { x0: 0, x1: 112, y0: -210, y1: -20 }, { dmg: 10, keep: 1, kb: 0, kbY: -1, type: 'knock', unblock: held, fx: 'gold', late: 4, hitstop: 5, shake: 4, sfx: 'hitM' });
      if (r === 'hit') { gnGrab(F, f); popText(F.x, F.y - 300, '过肩摔!', '#ffe680', 30, 46); }
    }
    if (f === 8 && F.hugF < 0 && !F.hitIds.has('n6')) {   // 没抓到人（离得远）：一脚跺地，电光月牙贴着地面冲出去，远处也能打中
      sfx('thunder'); game.shake = Math.max(game.shake, 8);
      game.ents.push(new N6Bolt(F));
    }
    if (F.hugF < 0) return;
    const k = f - F.hugF;
    // 摔中后再按平A = 要接着连：砸地以后对手弹起来，自动转身从第一下接着打（不按就照旧把人摔倒）
    if (!F.n6Again && !F.qSk && inp && k <= GTH.pop && inp.take('atk')) F.n6Again = true;
    if (k > 0 && k <= GTH.slam && o.state === 'held') {
      gnThrow(F, k);
      if (k === 6) sfx('swing');
      if (k === GTH.slam) gnDrop(F, { dmg: 40, kb: 2.2, kbY: -6, fx: 'gold', late: 4, shock: 1, sfx: 'thunder', hitstop: 13, shake: 17 });   // 砸地
    }
    if (k === GTH.pop) {   // 继续连招：被砸的人弹起来踉跄一下（站着的硬直），可以转身接回平A第一下或技能；每段连招只弹一次，防止无限连
      const pop = F.n6Again && n6PopOpp(F, null);
      if (!pop && !F.qSk && (o.state === 'launched' || o.state === 'down')) knockCry(o);   // 没弹起来 = 这一下就倒地：喊一声；弹起来或已经按了技能的先不喊
    }
    if (F.n6Again && k === GTH.loop && o.state === 'hit' && !F.qSk) { n6Loop(F, 'gold_n1'); return; }
    if (k >= GTH.end) F.endAct();
  },
  pose(F, f) {
    if (f < 4) return P({ lean: 0.35, bob: 12, aF: [1.3, 0.6], aB: [1.1, 0.7], lF: [0.8, -1.0], lB: [-0.6, -0.5] });
    if (F.hugF >= 0 && f < F.hugF + 26) return f < F.hugF + 9
      ? P({ lean: -0.95, bob: 10, aF: [3.05, 0.15], aB: [2.95, 0.2], lF: [0.6, -0.9], lB: [-0.3, -0.6], hd: -0.45 })   // 抡过头顶
      : P({ lean: -0.5, bob: 24, aF: [3.6, 0.3], aB: [3.5, 0.3], lF: [0.9, -1.5], lB: [-0.6, -1.2], hd: -0.2 });     // 往身后砸
    if (f < 20) return P({ lean: 0.5, bob: 6, aF: [1.65, 0.35], aB: [1.5, 0.45], lF: [0.9, -0.7], lB: [-0.8, -0.2] });
    return P({ lean: 0.05, bob: 6, aF: [0.9, 1.6], aB: [0.6, 1.8] });
  }
};
const AIRK_X = { red: 118, gold: 82, dark: 122 };   // 空中踢打得到的距离：跟着看得见的火 / 电 / 刀走
ACT.airk = {
  dur: 30, air: true, normal: true, chain: 9, landEnd: true, hitF: 3, threat: { range: 150, kind: 'melee' },
  run(F, f) { if (f === 1) sfx('swing'); if (f >= 3) F.strike('ak', { x0: 0, x1: AIRK_X[F.id], y0: -85, y1: 12 }, { dmg: 42, stun: 20, kb: 4, kbY: -5, fx: F.id }); },
  pose(F, f) { return f < 3 ? P({ lean: 0, lF: [0.8, -1.5], lB: [-0.3, -1.2] }) : P({ lean: -0.25, lF: [1.05, -0.05], lB: [-0.1, -1.7], aF: [1.9, 0.6], aB: [-1.2, 0.5] }); }
};
ACT.dash = {
  dur: 14, air: true, noGrav: true,
  start(F, o) { F.dashBack = !!(o && o.back); F.vx = (F.dashBack ? -11 : 13.5) * F.face * F.spd; F.vy = 0; F.inv = Math.max(F.inv, F.dashBack ? 9 : 6); F.dashCd = 22; sfx('dash'); },
  run(F, f) { F.vx *= 0.93; if (f % 2 === 0) F.addGhost(); if (F.grounded && f % 4 === 0) dust(F.x, F.y, 2, -F.face * (F.dashBack ? -1 : 1)); },
  pose(F) { return F.dashBack ? P({ lean: -0.25, bob: 4, lF: [0.6, -0.6], lB: [-0.5, -0.9], aF: [0.3, 1.4], aB: [-0.3, 1.0] }) : P({ lean: 0.55, bob: 6, lF: [1.0, -1.1], lB: [-0.9, -0.7], aF: [-1.3, 0.3], aB: [-1.05, 0.25], kn: F.id === 'dark' ? 1.5 : 0 }); }
};

// ---------- 隆帝（red） ----------
ACT.red_s1 = {   // 烈焰拳风：拉拳蓄火，一记直拳打出月牙形的火焰拳风
  dur: 26,
  run(F, f) {
    if (f === 2) sfx('fire');
    if (f === 10) { sfx('swing'); sfx('fire'); game.ents.push(new FlameWave(F)); }
  },
  pose(F, f) { return f < 10 ? P({ lean: -0.15, aF: [-0.6, 2.4], aB: [1.2, 1.6], lF: [0.6, -0.3], lB: [-0.6, 0] }) : f < 18 ? P({ lean: 0.4, aF: [1.6, 0.0], aB: [-0.5, 0.9], lF: [0.8, -0.55], lB: [-0.65, 0] }) : P({}); }
};
ACT.red_s2 = {
  dur: 58, hitF: 10, cancelF: 46, threat: { range: 430, kind: 'melee' },
  run(F, f) {
    const o = F.opp, rel = (o.x - F.x) * F.face;
    if (f === 0) sfx('fire');
    if (f < 6) F.vx = 0;
    else if (f < 40) {
      F.vx = (rel > 72 || rel < 0) ? F.face * 9 : F.face * 0.5;
      if ((f - 10) % 6 === 0 && f >= 10) sfx('swing');
      if (f >= 10 && (f - 10) % 6 < 2) F.strike('r' + Math.floor((f - 10) / 6), { x0: 15, x1: 102, y0: -185, y1: -70 }, { dmg: 22, stun: 18, kb: 1.5, fx: 'red', hitstop: 3 });
    } else {
      F.vx *= 0.7;
      if (f === 41) { F.vy = -5; sfx('fire'); }
      if (f >= 41 && f <= 45) F.strike('up', { x0: 5, x1: 125, y0: -235, y1: -60 }, { dmg: 50, kb: 3.5, kbY: -15, type: 'launch', fx: 'red', heavy: true, unblock: true, burn: 1 });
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
    if (f === BOX_CHG) {
      F.boxT = BOX_DUR; F.atkAcc = 0;
      game.shake = Math.max(game.shake, 10); game.flash = Math.max(game.flash, 0.2);
      sfx('fire'); sfx('heavy'); sfx('ting');
      popText(F.x, F.y - 300, '拳王附身!!', '#ff6a4a', 36, 60);
    }
  },
  pose(F, f) {
    if (f < BOX_CHG) return P({ lean: -0.1, bob: 8, aF: [0.5, 2.4], aB: [0.6, 2.3], lF: [0.5, -0.7], lB: [-0.45, -0.35], hd: -0.1 });
    return f < BOX_CHG + 18 ? P({ lean: -0.05, aF: [2.9, 0.15], aB: [0.7, 2.3], lF: [0.35, -0.15], lB: [-0.3, -0.1], hd: -0.15 }) : P({});
  }
};
// ---------- 安皇（gold） ----------
// 雷鲨：手按到地上，背鳍贴着地冲出去；碰到人，大鲨鱼从他脚下跳出来咬住，再甩回自己面前
//   out 第几帧放出去；run / v 游多少帧、一帧多远；box 背鳍前后多宽；h 离地多高以内碰得到（跳起来就躲开）；hold 咬住几帧以后甩；lift 叼到多高；to 甩到离自己多远；bite / toss 两下的伤害
//   冲出去的路上碰到迎面飞来的火焰拳风，会跳起来咬散
const SHARK = { out: 10, run: 34, v: 16, box: [56, 40], h: 72, hold: 9, lift: 112, to: 100, bite: 38, toss: 68 };
ACT.gold_s1 = {   // shX 背鳍在哪；shF 第几帧碰到人；shG：1 咬住了、2 被防住（照样撞第二下）、0 没有
  dur: 64, hitF: 11, gap: 200, cancelF: F => F.hitIds.has('fin') ? F.shF + SHARK.hold + CANCEL_GAP : 99, threat: { range: 560, kind: 'melee', far: true },
  start(F) { F.vx = 0; F.shX = F.x + F.face * 40; F.shF = -1; F.shG = 0; sfx('charge'); },
  run(F, f) {
    const o = F.opp, d = F.face, S = SHARK; F.vx *= 0.6;
    if (f === S.out - 1) sfx('sdive');
    if (F.shF < 0) {
      if (f < S.out || f >= S.out + S.run) return;
      if (f === S.out + 1) sfx('sfin');
      const x0 = F.shX; F.shX = clamp(F.shX + d * S.v, ARENA_L, ARENA_R);
      for (const en of game.ents) if (en instanceof FlameWave && en.owner !== F && !en.dead && (en.x - x0) * d > -40 && (en.x - F.shX) * d < 60) { en.dead = true; hitFx(en.x, en.y, 'ember', false); sfx('zap'); }
      const rel = (F.shX - F.x) * d, r = F.strike('bite', { x0: rel - S.box[0], x1: rel + S.box[1], y0: -S.h, y1: 0 }, { dmg: S.bite, stun: 20, kb: 0, kbY: -6, type: 'launch', fx: 'gold', late: 4, shock: 1, hitstop: 11, shake: 14, sfx: 'sbite' });
      if (!r) return;
      F.shF = f; F.shG = r === 'hit' ? (o.hp > 0 && o.inv <= 0 ? 1 : 0) : r === 'block' && o.state === 'guard' && o.jgWin <= 0 ? 2 : 0; F.shX = o.x;   // 完美防御：鲨鱼直接被弹回地里，没有第二下
      return;
    }
    const u = f - F.shF;
    if (F.shG === 1 && u <= S.hold) {   // 叼着往上跳
      if (o.state !== 'launched') { F.shG = 0; return; }   // 替身跑掉了
      o.x = F.shX; o.y = GROUND - 1 - (S.lift - 1) * Math.sin(Math.min(1, u / 7) * Math.PI / 2); o.vx = 0; o.vy = -GRAV;
    }
    if (F.shG && u === S.hold) {
      const rel = (o.x - F.x) * d;
      if (F.strike('fin', { x0: rel - 60, x1: rel + 60, y0: -300, y1: 0 }, { dmg: S.toss, stun: 20, kb: 2, kbY: -8.5, pop: 1, type: 'launch', fx: 'gold', late: 4, shock: 1, heavy: true, hitstop: 13, shake: 16, sfx: 'stoss' }) === 'hit' && o.inv <= 0) { F.shG = 3; if (o.hp > 0) addShock(o); }   // 咬着人放电，一口就把感电叠满
      else F.shG = 0;
    }
    if (F.shG === 3 && o.state === 'launched' && o.hp > 0) o.vx = clamp((F.x + d * S.to - o.x) / 13, -26, 26);   // 甩回来，落在自己面前
    if (u >= 26) F.endAct();
  },
  pose(F, f) {
    if (F.shF >= 0 && f >= F.shF + SHARK.hold - 1) return f < F.shF + SHARK.hold + 11 ? P({ lean: -0.26, bob: 5, aF: [-0.5, 1.5], aB: [1.0, 1.1], lF: [0.6, -0.45], lB: [-0.6, -0.2], hd: -0.12 }) : P({});
    return f < 8 ? P({ lean: -0.2, bob: 10, aF: [2.6, 0.4], aB: [0.6, 1.6], lF: [0.7, -0.7], lB: [-0.6, -0.4], hd: -0.1 }) : f < 50 ? P({ lean: 0.6, bob: 20, aF: [0.95, 0.05], aB: [-1.0, 0.5], lF: [1.0, -1.05], lB: [-0.9, -0.3], hd: -0.3 }) : P({ lean: 0.2, bob: 9 });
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
      F.strike('wh', { x0: 20, x1: 55 + F.beltLen, y0: -145, y1: -60 }, { dmg: 40, stun: 46, kb: 0, unblock: true, pull: true, fx: 'gold', late: 4, sfx: 'crack', hitstop: 9, shake: 9, shock: 1 });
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
    if (f === BULK_CHG) {
      F.bulkT = BULK_DUR;
      const cols = ['#efe2c4', '#f4f1e8', '#6b3519', '#1e1714', '#efe2c4', '#f4f1e8'];
      for (let i = 0; i < 26; i++) part({ x: F.x + rnd(-24, 24), y: F.y - rnd(80, 190), vx: rnd(-10, 10), vy: rnd(-13, -3), grav: 0.45, drag: 0.98, vr: rnd(-0.35, 0.35), rot: rnd(TAU), life: rnd(50, 80) | 0, size: rnd(7, 13), type: 'leaf', col: cols[i % cols.length] });
      game.shake = Math.max(game.shake, 14); game.flash = Math.max(game.flash, 0.25);
      sfx('crack'); sfx('heavy');
      popText(F.x, F.y - 300, '爆衣变身!!', '#ffb36b', 36, 60);
      // 衣服炸开的冲击把贴身的对手震开
      F.strike('burst', { x0: -110, x1: 130, y0: -230, y1: 0 }, { dmg: 30, kb: 9, kbY: -7, type: 'knock', fx: 'bulk', hitstop: 6, dirX: sgn(F.opp.x - F.x) || F.face });
    }
  },
  pose(F, f) {
    if (f < BULK_CHG) { const sh = Math.sin(f * 2.1) * 0.04; return P({ lean: 0.28 + sh, bob: 12, aF: [0.55, 1.25], aB: [0.35, 1.45], lF: [0.7, -0.9], lB: [-0.55, -0.4], hd: 0.15 }); }
    return f < BULK_CHG + 18 ? P({ lean: -0.08, bob: 4, aF: [2.05, 1.45], aB: [2.35, 1.3], lF: [0.45, -0.2], lB: [-0.4, -0.1], hd: -0.12 }) : P({});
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
function holdPile(F, k, land, dx = 48) {
  const o = F.opp; if (o.state !== 'held') return;
  F.holdTh = -Math.PI / 2;
  const e = k * k * (3 - 2 * k);
  o.x = clamp(F.x + F.face * dx * e, ARENA_L, ARENA_R);
  o.y = F.y - (land ? 70 : 315 - 190 * e) + (o.sk ? o.sk.hipH : 100);   // 倒过来后胯在安皇胸口下面，头在他膝盖那儿
  o.heldRot = Math.PI * e;
}
function holdRelease(F) {
  const o = F.opp;
  if (o && o.state === 'held') { o.setState('launched'); o.vy = -6; o.vx = -F.face * 2; o.heldRot = 0; o.y = Math.min(o.y, GROUND - 1); }
}
// ================= 进阶招式（按住↓/防 + 技能键、空中技） =================
// ---------- 隆帝 ----------
const wheelStop = F => { F.pose.rot -= Math.round(F.pose.rot / TAU) * TAU; };   // 转了好几圈，停下时从最近的那一边站直，不会倒着转回去
const WHEEL = { roll: 12, dmg: 14, kick: 40 };   // 风火轮：滚多快、每一下、最后一脚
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
    if (f > 4 && F.grounded && F.landF < 0) { F.landF = f; F.vx = 0; dust(F.x, GROUND, 8); sfx('land'); }
    if (F.landF >= 0 && f >= F.landF + 14) F.endAct();
  },
  pose(F, f) {
    if (f < 2) return P({ lean: 0.3, bob: 16, aF: [0.4, 1.9], aB: [0.3, 1.8], lF: [0.9, -1.3], lB: [-0.6, -0.7] });
    if (F.landF < 0) return P({ lean: -0.18, aF: [3.05, 0.05], aB: [0.2, 0.9], lF: [1.35, -1.7], lB: [-0.15, -0.3], hd: -0.25 });
    return P({ bob: 14, lean: 0.3, lF: [0.85, -1.25], lB: [-0.45, -0.7], aF: [0.5, 1.3], aB: [0.2, 1.5], hd: 0.2 });
  }
};
ACT.red_d3 = {   // 风火轮：人卷成一个火轮滚过去，连打几下，最后一脚把人踢起来。被防住就弹开、站着收招；滚过头也要站着收招
  dur: 58, hitF: 9, cancelF: 36, threat: { range: 340, kind: 'melee' },
  start(F) { F.wlH = -1; F.wlB = -1; F.vx = 0; sfx('fire'); },
  end(F) { wheelStop(F); },
  run(F, f) {
    const d = F.face, o = F.opp;
    if (F.wlB >= 0) { F.vx *= 0.86; if (f >= F.wlB + 30) F.endAct(); return; }
    if (f < 8) F.vx = 0;
    else if (f < 32) {
      if (f === 8) sfx('dash');
      F.vx = F.wlH < 0 ? d * WHEEL.roll : (o.x - F.x) * d > 74 ? d * 4.5 : d * 0.8;   // 滚到人身上就贴着他转
      if (f >= 9 && (f - 9) % 5 < 2) {
        const r = F.strike('w' + ((f - 9) / 5 | 0), { x0: -34, x1: 104, y0: -165, y1: -6 }, { dmg: WHEEL.dmg, stun: 20, kb: 1.2, kbY: -5.5, fx: 'red', hitstop: 4, burn: F.wlH < 0 ? 1 : 0 });
        if (r === 'hit' && F.wlH < 0) F.wlH = f;
        if (r === 'block') { F.wlB = f; F.vx = -d * 5; wheelStop(F); }
      }
    } else {
      F.vx *= 0.7;
      if (f === 32) { sfx('swing'); wheelStop(F); }
      if (f >= 33 && f <= 36 && F.strike('wf', { x0: -10, x1: 134, y0: -250, y1: -20 }, { dmg: WHEEL.kick, pop: 1, kb: 1.4, kbY: -14, type: 'launch', fx: 'red', heavy: true, burn: 1, hitstop: 10, sfx: 'fire' }) === 'block') F.wlB = f;
    }
  },
  pose(F, f) {
    if (F.wlB >= 0) { const u = clamp((f - F.wlB) / 8, 0, 1); return P({ lean: -0.3 + 0.5 * u, bob: 8 + 6 * u, aF: [1.7 - 0.7 * u, 0.7], aB: [1.2 - 0.6 * u, 0.9], lF: [0.8, -0.8], lB: [-0.6, -0.4], hd: -0.1 + 0.2 * u }); }
    if (f < 8) return P({ lean: 0.5, bob: 22, aF: [0.9, 1.6], aB: [0.6, 1.7], lF: [1.1, -1.6], lB: [-0.5, -1.2], hd: 0.3 });
    if (f < 32) return P({ lean: 0.85, bob: -88, pv: 44, rot: (f - 8) * 0.55, aF: [1.0, 1.5], aB: [0.7, 1.6], lF: [1.75, -2.2], lB: [1.35, -2.3], hd: 0.45 });   // pv：绕着身子中间转，不是绕着胯
    return f < 46 ? P({ lean: -0.3, bob: 4, aF: [-0.7, 0.6], aB: [1.4, 0.6], lF: [1.95, -0.05], lB: [-0.2, -0.15] }) : P({});
  }
};
ACT.red_a2 = {   // 流星火踵：空中斜向俯冲，踢中弹起
  dur: 90, air: true, noGrav: true, hitF: 7, threat: { range: 320, kind: 'melee' },
  start(F) { F.vx *= 0.2; F.vy = Math.min(F.vy, 0) * 0.3 - 2; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('fire'); },
  run(F, f) {
    if (f < 6) { F.vy *= 0.6; F.vx *= 0.7; }
    if (f === 6) { F.vx = F.face * 12.5; F.vy = 12.5; sfx('dash'); }
    if (f >= 6 && F.landF < 0) {
      const r = F.strike('fk', { x0: -10, x1: 104, y0: -75, y1: 18 }, { dmg: 58, kb: 1.8, kbY: -15, type: 'knock', fx: 'red', burn: 1, hitstop: 8 });
      if (r === 'hit' || r === 'block') {   // 踢中（或被挡）就弹起来，可以接着打
        F.endAct(); F.vy = -10; F.vx = -F.face * 0.8; F.airAtk = 1; F.flipT = 0;
        return;
      }
    }
    if (f > 6 && F.grounded && F.landF < 0) {
      F.landF = f; F.vx *= 0.3; sfx('land');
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
const STING = { dmg: 48 }, KNEE = { hook: 12, dmg: 44 };   // 雷蝎尾；皮带飞膝：勾到那一下、飞膝那一下
ACT.gold_d1 = {   // 雷蝎尾：蝎尾从背后翻过头顶扎下来，跳过来的、站在面前的都扎得到，把人挑高。贴着地太近、太远都打不到，扎空了要站着收招
  dur: 52, hitF: 13, threat: { range: 265, kind: 'melee' },
  start(F) { F.vx = 0; sfx('charge'); },
  run(F, f) {
    F.vx *= 0.7;
    if (f === 9) sfx('swing');
    if (f === 12) sfx('zap');
    if (f >= 13 && f <= 17 && F.strike('sc', { x0: 24, x1: 270, y0: -345, y1: -30 }, { dmg: STING.dmg, pop: 1, kb: 0.6, kbY: -12.5, type: 'launch', fx: 'gold', late: 4, shock: 1, heavy: true, hitstop: 12, shake: 14, sfx: 'thunder' }) === 'hit' && F.opp.hp > 0) F.opp.vx = clamp((F.x + F.face * 92 - F.opp.x) / 26, -7, 7);   // 尾巴往回一带：人落在面前，平A够得着
  },
  pose(F, f) { return f < 12 ? P({ lean: -0.1, bob: 16, aF: [0.9, 1.7], aB: [-0.7, 1.0], lF: [0.9, -1.2], lB: [-0.8, -0.6], hd: 0.1 }) : f < 36 ? P({ lean: 0.62, bob: 20, aF: [1.35, 0.1], aB: [-1.2, 0.3], lF: [1.05, -1.0], lB: [-0.95, -0.2], hd: -0.12 }) : P({}); }
};
ACT.gold_d2 = {   // 皮带看破：架势中被打会化解并反击
  dur: 44, parry: 28,
  start(F) { F.noBelt = true; sfx('charge'); },
  end(F) { F.noBelt = false; },
  onParry(F, att, p) {
    game.hitstop = Math.max(game.hitstop, 14); game.flash = Math.max(game.flash, 0.22);
    F.inv = Math.max(F.inv, 24); F.en = Math.min(100, F.en + 10);
    popText(F.x, F.y - 290, '看破!', '#ffe14d', 36, 52); sfx('parry'); sfx('drumB');
    F.beginAct('gold_d2c');
  },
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
      F.strike('ctr', { x0: 20, x1: 55 + F.beltLen, y0: -180, y1: -40 }, { dmg: 70, kb: 2.6, kbY: -12.5, type: 'knock', unblock: true, fx: 'gold', late: 4, shock: 1, heavy: true, hitstop: 13, shake: 16, sfx: 'thunder' });
    } else if (f > 8 && f <= 22) { F.beltLen = Math.max(0, F.beltLen - 30); F.beltAmp = 20; } else F.beltLen = 0;
  },
  pose(F, f) { return f < 23 ? P({ lean: 0.3, aF: [1.55, 0.05], aB: [-0.3, 0.9], lF: [0.75, -0.5], lB: [-0.6, 0], prop: 'belt' }) : P({ prop: 'coil' }); }
};
ACT.gold_d3 = {   // 皮带飞膝：皮带笔直甩出去勾住人，把自己拉过去一记飞膝，人被顶起来。没勾到（躲开、防住）自己就不会飞，站着收招
  dur: 72, hitF: 10, noGrav: true, threat: { range: 390, kind: 'melee' },
  cancelF: F => F.knF < 0 ? 99 : F.knF + CANCEL_GAP,
  start(F) { F.noBelt = true; F.beltLen = 0; F.hkF = -1; F.knF = -1; F.vx = 0; },
  end(F) { F.noBelt = false; F.beltLen = 0; },
  run(F, f) {
    const o = F.opp, d = F.face, rel = (o.x - F.x) * d;
    if (F.hkF < 0) {
      F.vx *= 0.6;
      if (f === 2) sfx('swing');
      if (f >= 9 && f <= 14) {
        F.beltLen = Math.min(330, (f - 8) * 62); F.beltAmp = 2; if (f === 9) sfx('whip');
        if (F.strike('hk', { x0: 16, x1: 50 + F.beltLen, y0: -205, y1: -30 }, { dmg: KNEE.hook, stun: 34, kb: 0, kbY: -5, fx: 'gold', late: 4, sfx: 'crack', hitstop: 6, shake: 6 }) === 'hit') F.hkF = f;
      } else if (f > 14) F.beltLen = Math.max(0, F.beltLen - 34);
      if (f >= 42) F.endAct();
      return;
    }
    const u = f - F.hkF;
    if (F.knF < 0 && u < 18) {   // 勾住了：顺着皮带飞过去
      if (u === 2) sfx('dash');
      F.vy = 0; F.beltLen = Math.max(0, rel - 30); F.beltAmp = 1;
      if (u >= 2) {
        F.vx = rel > 84 ? d * Math.min(24, rel - 70) : 0; F.y = GROUND - 58 * Math.sin(Math.min(1, (u - 1) / 7) * Math.PI / 2);
        if (u >= 4 && F.strike('kn', { x0: -12, x1: 104, y0: -215, y1: -6 }, { dmg: KNEE.dmg, pop: 1, kb: 1.6, kbY: -13.5, type: 'launch', fx: 'gold', late: 4, shock: 1, heavy: true, hitstop: 13, shake: 15, sfx: 'heavy' }) === 'hit') { F.knF = f; F.vx = d * 2; }
      } else F.vx = 0;
      return;
    }
    F.beltLen = 0; F.vx *= 0.8; if (F.y < GROUND) F.vy += GRAV;
    if (u >= 46) F.endAct();
  },
  pose(F, f) {
    const h = F.hkF;
    if (h < 0) return f < 8 ? P({ lean: -0.1, aF: [0.15, -0.4], aB: [0.6, 1.6], prop: 'coil' }) : f < 26 ? P({ lean: 0.3, aF: [1.55, 0.03], aB: [-0.3, 0.9], lF: [0.8, -0.6], lB: [-0.6, 0], prop: 'belt' }) : P({ lean: 0.2, bob: 8, aF: [0.8, 0.9], aB: [0.2, 1.4], prop: 'coil' });
    if (f < h + 2) return P({ lean: 0.1, bob: 16, aF: [1.5, 0.3], aB: [0.9, 0.9], lF: [0.8, -1.1], lB: [-0.7, -0.6], prop: 'belt' });
    if (F.knF < 0 || f < F.knF + 9) return P({ lean: 0.22, bob: -4, aF: [1.5, 0.3], aB: [-1.0, 0.6], lF: [1.75, -2.1], lB: [-0.75, -0.5], hd: -0.05, prop: F.beltLen > 20 ? 'belt' : null });
    return P({ lean: 0.12, bob: 8, aF: [0.9, 1.2], aB: [0.2, 1.4], lF: [0.6, -0.7], lB: [-0.4, -0.3], prop: 'coil' });
  }
};
ACT.gold_a2 = {   // 雷霆落：垂直砸地 + 冲击波
  dur: 90, air: true, noGrav: true, hitF: 8, threat: { range: 230, kind: 'melee' },
  start(F) { F.vx = 0; F.vy = 0; F.landF = -1; F.flipT = -1; F.pose.rot = 0; sfx('charge'); },
  run(F, f) {
    if (f < 7) F.vy = -1.2;
    if (f === 7) { F.vy = 23; F.vx = F.face * 1.5; sfx('zap'); }
    if (f >= 7 && F.landF < 0) {
      F.strike('td', { x0: -44, x1: 48, y0: -150, y1: 20 }, { dmg: 42, kb: 3, kbY: -6, fx: 'gold', shock: 1, hitstop: 6 });
    }
    if (f > 7 && F.grounded && F.landF < 0) {
      F.landF = f; F.vx = 0; sfx('thunder'); game.shake = Math.max(game.shake, 12); game.flash = Math.max(game.flash, 0.16);
      F.strike('sw', { x0: -175, x1: 175, y0: -90, y1: 10 }, { dmg: 48, kb: 2.4, kbY: -12, type: 'launch', fx: 'gold', late: 4, shock: 1, heavy: true, hitstop: 12, shake: 15, sfx: 'heavy', hy: GROUND - 50 });
      for (const e of game.ents) if (e instanceof FireMine && !e.dead && Math.abs(e.x - F.x) < 200) { e.dead = true; hitFx(e.x, GROUND - 10, 'ember', false); }
    }
    if (F.landF >= 0 && f >= F.landF + 16) F.endAct();
  },
  pose(F, f) {
    if (f < 7) return P({ lean: 0.1, lF: [1.2, -2.0], lB: [0.3, -1.8], aF: [2.9, 0.2], aB: [2.7, 0.3], hd: -0.2 });
    if (F.landF < 0) return P({ lean: 0.05, lF: [0.25, -0.2], lB: [-0.2, -0.3], aF: [2.95, 0.05], aB: [2.85, 0.05], hd: 0.1 });
    return P({ bob: 22, lean: 0.4, lF: [1.1, -1.6], lB: [-0.6, -0.9], aF: [0.4, 0.3], aB: [-0.3, 0.6], hd: 0.25 });
  }
};

// ---------- 隆帝·拳王附身后的拳击招式（↓I 升龙炎拳、↓O 风火轮不变） ----------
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
      if (f >= 8 && (f - 8) % 4 === 0) { sfx('swing'); }
      if (f >= 8 && (f - 8) % 4 < 2) F.strike('p' + Math.floor((f - 8) / 4), { x0: 15, x1: 104, y0: -190, y1: -95 }, { dmg: 13, stun: 16, kb: 1.2, fx: 'red', hitstop: 2 });
    } else {
      F.vx *= 0.7;
      if (f === 39) sfx('heavy');
      if (f >= 39 && f <= 43) F.strike('fin', { x0: 15, x1: 112, y0: -195, y1: -95 }, { dmg: 50, kb: 3.4, kbY: -11.5, type: 'knock', fx: 'red', heavy: true, burn: 1, hitstop: 9 });
    }
  },
  pose(F, f) {
    if (f < 6) return P({ lean: 0.3, bob: 10, aF: [0.75, 2.3], aB: [0.55, 2.4], lF: [0.7, -0.8], lB: [-0.5, -0.3] });
    if (f < 38) return Math.floor((f - 8) / 4) % 2 ? JAB2 : JAB;
    return f < 50 ? P({ lean: 0.48, aF: [1.6, 0.0], aB: [0.4, 2.3], lF: [0.9, -0.6], lB: [-0.8, 0] }) : P({});
  }
};
ACT.red_b3 = {   // 致命勾拳：起手慢，无法防御
  dur: 46, hitF: 13, threat: { range: 215, kind: 'melee', unblock: true },
  start(F) { sfx('charge'); },
  run(F, f) {
    if (f === 13) { F.vx = F.face * 7; sfx('swing'); sfx('fire'); }
    if (f >= 13 && f <= 17) {
      const r = F.strike('hook', { x0: 10, x1: 165, y0: -205, y1: -90 }, { dmg: 78, kb: 13, kbY: -9, type: 'knock', unblock: true, fx: 'red', heavy: true, burn: 1, hitstop: 13, sfx: 'heavy' });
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
  dur: 42, hitF: 18, threat: { range: 290, kind: 'melee' },
  start(F) { F.inv = Math.max(F.inv, 17); F.vx = F.face * 10; sfx('dash'); },
  run(F, f) {
    if (f < 16) F.vx *= 0.94; else F.vx *= 0.6;
    if (f === 17) sfx('swing');
    if (f >= 17 && f <= 21) F.strike('body', { x0: 10, x1: 185, y0: -150, y1: -60 }, { dmg: 55, kb: 3.4, kbY: -11, type: 'knock', fx: 'red', heavy: true, burn: 1, hitstop: 10, sfx: 'heavy' });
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
    if (f < 6) { F.vy *= 0.6; F.vx *= 0.7; }
    if (f === 6) { F.vx = F.face * 11; F.vy = 13; sfx('dash'); }
    if (f >= 6 && F.landF < 0) {
      const r = F.strike('dpunch', { x0: -5, x1: 118, y0: -110, y1: 15 }, { dmg: 56, kb: 1.8, kbY: -15, type: 'knock', fx: 'red', burn: 1, hitstop: 8 });
      if (r === 'hit' || r === 'block') { F.endAct(); F.vy = -10; F.vx = -F.face * 0.8; F.airAtk = 1; F.flipT = 0; return; }
    }
    if (f > 6 && F.grounded && F.landF < 0) { F.landF = f; F.vx *= 0.3; sfx('land'); }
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
      const r = F.strike('rush', { x0: 0, x1: 82, y0: -205, y1: -40 }, { dmg: 72, kb: 4.2, kbY: -12, type: 'knock', fx: 'bulk', heavy: true, sfx: 'heavy', hitstop: 13, shake: 17 });
      if (r === 'hit' || r === 'block') F.rushHit = true;
    } else F.vx *= 0.72;
  },
  pose(F, f) {
    if (f < 6) return P({ lean: 0.4, bob: 12, aF: [0.7, 1.9], aB: [0.3, 1.7], lF: [0.8, -1.1], lB: [-0.6, -0.5], hd: 0.2 });
    if (f < 28) { const run = Math.floor(f / 3) % 2; return P({ lean: 0.62, bob: 8, aF: [1.0, 2.0], aB: [-0.3, 1.5], lF: run ? [0.9, -1.0] : [0.2, -0.3], lB: run ? [-0.7, -0.4] : [-0.2, -1.2], hd: 0.25 }); }
    return P({ lean: 0.3, bob: 6, aF: [0.8, 1.6], aB: [0.3, 1.6] });
  }
};
ACT.gold_m2 = {   // 熊抱背摔：扑上去抱住往身后砸，无法防御。和过肩摔同一套抡法（以前人被两个人的碰撞挤在身前，没真的摔到身后）
  dur: 58, hitF: 9, cancelF: F => F.hugF >= 0 ? F.hugF + GTH.slam + 2 : 99, end: gnLetGo, lockMove: F => F.hugF >= 0, threat: { range: 210, kind: 'grab', unblock: true },
  start(F) { F.hugF = -1; F.vx = 0; },
  run(F, f) {
    if (f === 7) { F.vx = F.face * 9; sfx('swing'); }
    if (f >= 7 && f <= 14 && F.hugF < 0) {
      const r = F.strike('hug', { x0: 0, x1: 96, y0: -205, y1: -30 }, { dmg: 15, keep: 1, kb: 0, kbY: -1, type: 'knock', unblock: true, fx: 'bulk', late: 4, sfx: 'hitM', hitstop: 7, shake: 6, hy: F.y - 150 });
      if (r === 'hit') { gnGrab(F, f); popText(F.x, F.y - 300, '背摔!', '#ffb36b', 32, 48); }
    }
    if (f > 14 || F.hugF >= 0) F.vx *= 0.7;
    if (F.hugF >= 0 && f > F.hugF && f <= F.hugF + GTH.slam && F.opp.state === 'held') { const k = f - F.hugF; gnThrow(F, k); if (k === 6) sfx('swing'); if (k === GTH.slam) gnDrop(F, { dmg: 86, kb: 2, kbY: -15, fx: 'bulk', sfx: 'heavy', hitstop: 14, shake: 19, clean: false, late: 4 }); }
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
      game.ents.push(new Quake(F));
      F.strike('stomp', { x0: -50, x1: 100, y0: -70, y1: 10 }, { dmg: 35, kb: 1.6, kbY: -12.5, type: 'launch', fx: 'bulk', hitstop: 9, shake: 14, hy: GROUND - 40 });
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
      const r = F.strike('up', { x0: -5, x1: 105, y0: -265, y1: -40 }, { dmg: 76, kb: 3, kbY: -15.5, type: 'launch', fx: 'bulk', heavy: true, hitstop: 13, shake: 16, sfx: 'heavy' });
      if (r === 'hit' && air) popText(F.opp.x, F.opp.y - 330, '对空!', '#ffcf5a', 30, 46);
    }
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
    popText(F.x, F.y - 290, '硬气功!', '#ffb36b', 34, 50); popText(F.x + 30, F.y - 250, '-' + d, '#fff', 22, 34); sfx('block'); sfx('heavy'); sfx('bellB');
    F.beginAct('gold_md2c');
  },
  pose(F, f) { return f < 30 ? P({ lean: -0.05, bob: 6, aF: [2.0, 1.5], aB: [2.3, 1.35], lF: [0.5, -0.5], lB: [-0.45, -0.25], hd: -0.05 }) : P({}); }
};
ACT.gold_md2c = { // 硬气功后的回敬重拳
  dur: 32, hitF: 4,
  start(F) { if (Math.abs(F.opp.x - F.x) > 4) F.face = sgn(F.opp.x - F.x); F.vx = F.face * 8; sfx('swing'); },
  run(F, f) {
    F.vx *= 0.8;
    if (f >= 3 && f <= 8) F.strike('kp', { x0: 10, x1: 115, y0: -195, y1: -80 }, { dmg: 80, kb: 3.6, kbY: -12, type: 'knock', unblock: true, fx: 'bulk', heavy: true, hitstop: 14, shake: 17, sfx: 'heavy' });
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
      F.strike('bf', { x0: -40, x1: 80, y0: -150, y1: 20 }, { dmg: 45, kb: 4, kbY: -6, fx: 'bulk', hitstop: 6 });
    }
    if (f > 8 && F.grounded && F.landF < 0) {
      F.landF = f; F.vx = 0; sfx('heavy'); sfx('land'); game.shake = Math.max(game.shake, 15);
      F.strike('quake', { x0: -180, x1: 200, y0: -90, y1: 10 }, { dmg: 52, kb: 3, kbY: -13, type: 'launch', fx: 'bulk', heavy: true, hitstop: 13, shake: 18, sfx: 'heavy', hy: GROUND - 50 });
      for (const e of game.ents) if (e instanceof FireMine && !e.dead && Math.abs(e.x - F.x) < 200) { e.dead = true; hitFx(e.x, GROUND - 10, 'ember', false); }
    }
    if (F.landF >= 0 && f >= F.landF + 18) F.endAct();
  },
  pose(F, f) {
    if (f < 8) return P({ lean: -0.2, lF: [1.0, -0.4], lB: [-0.6, -0.3], aF: [2.4, 0.3], aB: [2.6, 0.3], hd: -0.15 });
    if (F.landF < 0) return P({ rot: 1.0, lean: 0.1, lF: [0.2, -0.3], lB: [-0.4, -0.4], aF: [2.2, 0.4], aB: [2.5, 0.3], hd: -0.6 });
    return P({ bob: 24, lean: 0.55, lF: [1.2, -1.7], lB: [-0.6, -0.9], aF: [0.5, 0.4], aB: [-0.2, 0.6], hd: 0.25 });
  }
};

// 焚天隆、惊雷安的技能打中以后，最早第几帧就能动（freeF，用法见 04_fighter.js 的 dkFlow；暗黑汶帝的写在自己的招式里）。没打中不给，照旧站满
{
  const hit = n => F => F.hitSer === F.actSerial ? F.hitAt + n : 99, land = n => F => F.hitSer === F.actSerial && F.landF >= 0 ? F.landF + n : 99, fin = (id, n) => F => F.hitIds.has(id) && F.hitSer === F.actSerial ? F.hitAt + n : 99;
  const T = {
    gold_s1: fin('fin', 4), gold_s2: hit(13), gold_d2c: hit(9), gold_a2: land(7), gold_d1: hit(11), gold_d3: F => F.knF >= 0 ? F.knF + 10 : 99,
    gold_m1: hit(9), gold_m2: F => F.hugF >= 0 ? F.hugF + 22 : 99, gold_m3: hit(9), gold_md1: land(3), gold_md2c: hit(9), gold_ma2: land(8),
    red_s1: hit(9), red_s2: fin('up', 7), red_d2: land(4), red_d3: fin('wf', 9), red_b1: hit(9), red_b2: fin('fin', 7), red_b3: hit(10), red_bd1: hit(9)
  };
  for (const k in T) ACT[k].freeF = T[k];
}

// ================= 飞行道具 / 召唤物 =================
class Ent { constructor(owner) { this.id = UID++; this.owner = owner; this.dead = false; this.t = 0; this.threat = null; this.vx = 0; } }
// 隆帝技1：烈焰拳风，月牙形火焰往前飞，打中叠一层灼烧
class FlameWave extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 60; this.y = F.y - 140; this.vx = F.face * 14; this.threat = { range: 400, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    const o = this.owner.opp;
    if (overlap({ x: this.x - 22, y: this.y - 22, w: 44, h: 44 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'flame', dmg: 60, stun: 28, kb: 5, kbY: -6, burn: 1, fx: 'red', sfx: 'fire', dirX: this.dir, hy: this.y });
      if (r) { this.dead = true; const { x, y, dir, t } = this; fxq(() => fxPhxOut(x, y, dir, t)); }   // 打中：火凤凰穿过对手，拐上天散掉
    }
    if (this.x < -60 || this.x > W + 60) this.dead = true;
  }
  // 画法在 03i_moves.js
}
// 平A第六下的远程余波：近身那一下没打中才放出来，飞一小段就散，伤害比近身低；两个人差不多远：站在 440 左右以内打得中
// 隆帝：炎·重拳的火焰月牙脱手飞出，看得见的时候一直打得中人（最后几帧边散边打），打中一次就没了
class N6Flame extends FlameWave {
  constructor(F) { super(F); this.x = F.x + F.face * 150; this.y = F.y - 140; this.vx = F.face * 17; this.life = 14; this.threat = { range: 300, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    const o = this.owner.opp;
    if (overlap({ x: this.x - 28, y: this.y - 55, w: 56, h: 110 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'n6far', dmg: 30, kb: 7, kbY: -6, type: 'knock', burn: 1, fx: 'red', heavy: true, sfx: 'fire', hitstop: 9, shake: 10, dirX: this.dir, hy: this.y });
      if (r) { this.dead = true; return; }
    }
    if (this.t >= this.life || this.x < -60 || this.x > W + 60) { this.dead = true; const { x, y, dir } = this; fxq(() => fxBowOut(x, y, dir)); }   // 飞到头：只剩几点火星，不留打不到人的火
  }
  // 画法在 03i_moves.js
}
// 安皇：贴地的电光月牙
class N6Bolt extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 90; this.y = GROUND; this.vx = F.face * 15; this.life = 20; this.threat = { range: 300, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    const o = this.owner.opp;
    if (overlap({ x: this.x - 30, y: this.y - 120, w: 60, h: 120 }, o.hurt())) {
      const r = applyHit(this.owner, o, { src: 'n6far', dmg: 30, kb: 6, kbY: -7, type: 'knock', shock: 1, fx: 'gold', heavy: true, sfx: 'heavy', hitstop: 10, shake: 10, dirX: this.dir, hy: this.y - 80 });
      if (r) { this.dead = true; return; }
    }
    if (this.t >= this.life || this.x < -60 || this.x > W + 60) this.dead = true;
  }
  // 画法在 03i_moves.js
}
// 火焰地雷：埋在地上的一块烧红铁片，对手踩到会被火柱掀上天
// 看得见碰到就炸：雷画出来多宽、人站着多宽，都算进去（MINE.half + MINE.body）；连这一帧走过的路一起看，跑得再快也不会跨过去。
// 脚离地 MINE.lift 以上算跳过去，不炸。被打飞落在上面、倒地滚到上面也炸；趁人倒地才埋到他身下的，等他站起来再说（无敌一结束还踩着就炸）。一颗只炸一次，奥义演出里不炸
const MINE = { arm: 30, half: 52, body: 26, lift: 16 };
class FireMine extends Ent {
  constructor(F) { super(F); this.x = clamp(F.x + F.face * 130, ARENA_L + 20, ARENA_R - 20); this.y = GROUND; this.life = 480; this.under = true; this.px = F.opp.x; this.py = F.opp.y; this.low = 0; this.threat = { range: 0, kind: 'trap' }; }
  get armed() { return this.t >= MINE.arm; }
  touch(o) {
    const R = MINE.half + MINE.body, a = Math.min(this.px, o.x) - this.x, b = Math.max(this.px, o.x) - this.x;
    return a < R && b > -R && Math.max(this.py, o.y) > GROUND - MINE.lift;
  }
  update() {
    if (this.dead) return;
    const F = this.owner, o = F.opp, lie = o.state === 'down' || o.state === 'getup';
    if (++this.t === MINE.arm) sfx('minearm');
    this.low = lie ? this.low + 1 : 0;   // 他躺了多少帧
    const show = F.act && F.act.ult || o.act && o.act.ult || F.state === 'ultwait' || o.state === 'ultwait' || o.state === 'held' || o.state === 'ko';
    if (this.armed && !show && this.touch(o) && !(lie && this.low >= this.t - MINE.arm)) {
      const r = applyHit(F, o, { src: 'trap', dmg: 30, type: 'launch', kb: 2.5, kbY: -13, unblock: true, otg: true, fx: 'red', sfx: 'fire', hitstop: 9, dirX: sgn(o.x - F.x) || 1, hy: GROUND - 40 });
      if (r) {
        this.dead = true;
        liveBoom(this.x, GROUND - 10, 1.1, true); const x = this.x; fxq(() => mineBurst(x));
        if (r === 'hit') { if (o.hp > 0) o.vy = Math.min(o.vy, o.juggle > 5 ? -6 : -13); popText(o.x, o.y - 300, '踩到火雷了!', '#ff8a3a', 28, 50); }
      }
    }
    this.px = o.x; this.py = o.y;
    if (this.t > this.life) { this.dead = true; poofAt(this.x, GROUND - 10, 6); }
  }
  // 画法在 03k_blaze.js
}
// 刺拳风压：飞出去的火焰拳影
class FistWave extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 110; this.y = F.y - 150; this.vx = F.face * 16; this.threat = { range: 380, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    const o = this.owner.opp;
    if (overlap({ x: this.x - 26, y: this.y - 22, w: 52, h: 44 }, o.hurt())) {
      if (applyHit(this.owner, o, { src: 'fistwave', dmg: 34, stun: 18, kb: 4, fx: 'red', dirX: this.dir, hy: this.y })) { this.dead = true; return; }
    }
    if (this.t > 22) this.dead = true;
  }
  // 画法在 03i_moves.js
}
// 震地踏的地裂冲击波：沿地面往前冲，打站在地上的人
class Quake extends Ent {
  constructor(F) { super(F); this.dir = F.face; this.x = F.x + F.face * 70; this.vx = F.face * 11; this.under = true; this.threat = { range: 700, kind: 'proj' }; }
  update() {
    this.t++; this.x += this.vx;
    if (this.t % 7 === 2) { const x = this.x, k = this.t; fxq(() => spPeak(x, 280 + Math.min(k, 28) * 5, 36)); }
    if (this.t % 5 === 0) { const x = this.x, d = this.dir; fxq(() => { fxPuff(x, GROUND - 2, 3, { dir: d > 0 ? Math.PI : 0, spread: 0.6, sp: 1.6 }); fxRocks(x, GROUND, 4, { sp: 0.4, lit: [255, 214, 140] }); }); }
    const o = this.owner.opp;
    if ((o.grounded || (o.combo > 0 && o.state === 'launched' && o.y > GROUND - 110)) && overlap({ x: this.x - 40, y: GROUND - 70, w: 80, h: 70 }, o.grounded ? o.hurt() : { x: o.x - 40, y: GROUND - 70, w: 80, h: 70 })) {   // 连招里低低飘着的人也打得到
      const r = applyHit(this.owner, o, { src: 'quake', dmg: 75, kb: 3, kbY: -14, type: 'launch', fx: 'bulk', heavy: true, dirX: this.dir, hitstop: 8, sfx: 'heavy', hy: GROUND - 60 });
      if (r) { this.dead = true; const x = o.x, d = this.dir; fxq(() => { spPeak(x + d * 10, 560, 50); spPeak(x - d * 120, 330, 42, { delay: 2 }); spPeak(x + d * 140, 300, 42, { delay: 4 }); }); return; }
    }
    if (this.x < ARENA_L - 40 || this.x > ARENA_R + 40 || this.t > 120) this.dead = true;
  }
  // 画法在 03i_moves.js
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
