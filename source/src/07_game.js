// ================= 游戏主体 =================
const game = {
  mode: 'boot', phase: 'none', p1: null, p2: null, ai1: null, ai2: null, ents: [], parts: [],
  hitstop: 0, shake: 0, slow: 0, flash: 0, cutin: null, react: null, reactKey: null, fin: null, vs: null, round: 1, timer: 99 * 60, phaseT: 0,
  stage: 'roof', paused: false, demo: false, online: false, me: null, comboPop: null, comboRate: null, koWinner: null, winSet: false, last: null,
  zoom: 0, zx: 0, zy: 0,
  onKO(def, att) {
    if (this.phase !== 'fight') return;
    this.phase = 'ko'; this.phaseT = 0; this.koWinner = att.hp > 0 ? att : null; this.winSet = false;
    this.slow = 60; this.hitstop = 18; this.flash = 0.7; sfx('ko');
  }
};
const SETTINGS = { pc: 'red', diff: 'normal', stage: 'roof', names: { red: CHARS.red.defName, gold: CHARS.gold.defName }, touch: null, res: 'high' };
try { const s = JSON.parse(localStorage.getItem('ninja_duel') || '{}'); Object.assign(SETTINGS, s, { names: Object.assign(SETTINGS.names, s.names || {}) }); } catch (e) { /* ignore */ }
// 旧版默认名（赤龙 / 金雷）存在本地设置里的，换成现在的默认名；玩家自己改过的名字不动
{ const OLD = { red: '赤龙', gold: '金雷' }; for (const id in OLD) if (SETTINGS.names[id] === OLD[id]) SETTINGS.names[id] = CHARS[id].defName; }
const saveSettings = () => { try { localStorage.setItem('ninja_duel', JSON.stringify(SETTINGS)); } catch (e) { /* ignore */ } };
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || ('ontouchstart' in window);
const touchOn = () => (SETTINGS.touch === null ? IS_TOUCH : SETTINGS.touch);

function startMatch(o) {
  const g = game;
  g.demo = !!o.demo; g.online = !!o.online;
  if (o.online) {
    // 联机：房主固定在左边（1P），加入者在右边（2P）；双方用同样的种子和帧号开局
    const mt = o.mt;
    g.stage = mt.st;
    g.p1 = new Fighter(mt.hc, 0, mt.hn); g.p2 = new Fighter(mt.gc, 1, mt.gn);
    g.ai1 = g.ai2 = null; g.me = NET.side === 0 ? g.p1 : g.p2;
    FRAME = 0; UID = 1; SRND.seed(mt.seed); swingReset();
  } else {
    g.stage = o.stage === 'random' ? (Math.random() < 0.5 ? 'roof' : 'mall') : o.stage;
    const other = o.pc === 'red' ? 'gold' : 'red';
    g.p1 = new Fighter(o.pc, 0, SETTINGS.names[o.pc] || CHARS[o.pc].defName);
    g.p2 = new Fighter(other, 1, SETTINGS.names[other] || CHARS[other].defName);
    g.ai2 = new AI(g.p2, o.diff); g.ai1 = o.demo ? new AI(g.p1, 'normal') : null;
    g.me = g.p1; SRND.seed((Math.random() * 2147483647) | 0);
  }
  g.p1.opp = g.p2; g.p2.opp = g.p1;
  g.round = 1; g.parts = []; g.fin = null; g.reactKey = null; g.mode = o.demo ? 'demo' : 'fight';
  g.paused = false; g.last = o;
  g.vs = o.demo ? null : { t: 0 };   // 开场 VS 画面
  startRound(); updateTouch();
}
function startDemo() {
  startMatch({ demo: true, pc: Math.random() < 0.5 ? 'red' : 'gold', diff: 'normal', stage: 'random' });
}
function startRound() {
  const g = game;
  g.p1.reset(); g.p2.reset(); g.ents = []; g.phase = 'intro'; g.phaseT = 0; g.timer = 99 * 60;
  g.cutin = null; g.react = null; g.hitstop = 0; g.slow = 0; g.flash = 0; g.koWinner = null; g.winSet = false; g.comboPop = null; g.comboRate = null; g.zoom = 0;
  P1IN.clear(); NIN[0].clear(); NIN[1].clear();
}
function endRound() {
  const w = game.koWinner; if (w) w.wins++;
  if (game.p1.wins >= 2 || game.p2.wins >= 2 || game.round >= 5) return endMatch();
  game.round++; startRound();
}
function endMatch() {
  if (game.demo) { startDemo(); return; }
  if (game.online) NET.phase = 'result';
  // 有胜负：先播胜利画面、再播失败画面，然后才出结算界面
  const a = game.p1, b = game.p2;
  if (a.wins !== b.wins && startFinale(a.wins > b.wins ? a : b)) { updateTouch(); return; }
  game.mode = 'result'; showResult(); updateTouch();
}
function separate() {
  const a = game.p1, b = game.p2;
  if (a.state === 'down' || a.state === 'ko' || b.state === 'down' || b.state === 'ko' || a.state === 'held' || b.state === 'held') return;
  if (Math.abs(a.y - b.y) > 150) return;
  const minD = 64, d = b.x - a.x;
  if (Math.abs(d) < minD) {
    const s = d === 0 ? a.face : sgn(d), push = (minD - Math.abs(d)) / 2;
    a.x -= s * push; b.x += s * push;
    if (a.x < ARENA_L) { b.x += ARENA_L - a.x; a.x = ARENA_L; }
    if (a.x > ARENA_R) { b.x -= a.x - ARENA_R; a.x = ARENA_R; }
    if (b.x < ARENA_L) { a.x += ARENA_L - b.x; b.x = ARENA_L; }
    if (b.x > ARENA_R) { a.x -= b.x - ARENA_R; b.x = ARENA_R; }
  }
}
function phaseLogic() {
  const g = game;
  g.phaseT++;
  if (g.phase === 'intro') {
    if (g.phaseT === 2) sfx('round');
    if (g.phaseT === 60) sfx('fight');
    if (g.phaseT >= 78) { g.phase = 'fight'; g.phaseT = 0; for (const f of [g.p1, g.p2]) if (f.state === 'intro') f.setState('idle'); }
  } else if (g.phase === 'fight') {
    if (g.timer > 0) g.timer--;
    if (g.timer <= 0) { g.phase = 'timeup'; g.phaseT = 0; sfx('round'); g.koWinner = g.p1.hp === g.p2.hp ? null : (g.p1.hp > g.p2.hp ? g.p1 : g.p2); g.winSet = false; }
  } else if (g.phase === 'ko' || g.phase === 'timeup') {
    if (g.phaseT >= 100 && !g.winSet) {
      const w = g.koWinner;
      if (!w || g.phaseT > 200) g.winSet = true;
      else if (NEUTRAL.has(w.state)) { w.setState('win'); g.winSet = true; if (!g.demo) sfx(w === g.me ? 'win' : 'lose'); }
    }
    if (g.phaseT >= 230 && !g.react) endRound();
  }
}
function tick() {
  const g = game;
  const after = g.mode === 'result' || g.mode === 'finale';
  if (!g.p1 || g.paused || after) { if (after) { FRAME++; for (const f of [g.p1, g.p2]) f.update(NOIN); updateParts(); if (g.mode === 'finale') finaleTick(); } return; }
  if (vsTick()) return;
  if (g.cutin) {
    g.cutin.t++;
    if (g.cutin.t === CUT_PHOTO) sfx('dash');
    if (g.cutin.t === CUT_PHOTO + 12) sfx('heavy');
    if (g.cutin.t >= g.cutin.dur) { const f = g.cutin.f; g.cutin = null; if (f.state === 'ultwait') f.beginAct(f.id + '_ult'); }
    return;
  }
  if (reactTick()) return;
  if (g.hitstop > 0) { g.hitstop--; return; }
  if (g.slow > 0) { g.slow--; if (g.slow % 3 !== 0) return; }
  FRAME++;
  phaseLogic();
  if (g.mode !== 'fight' && g.mode !== 'demo') return;
  let i1, i2;
  if (g.online) { i1 = NIN[0]; i2 = NIN[1]; }
  else {
    P1IN.left = KB.left || TOUCH.left; P1IN.right = KB.right || TOUCH.right; P1IN.down = KB.down || TOUCH.down;
    if (g.ai1) g.ai1.tick();
    g.ai2.tick();
    i1 = g.ai1 ? g.ai1.inp : P1IN; i2 = g.ai2.inp;
  }
  const live = g.phase === 'fight';
  g.p1.update(live ? i1 : NOIN);
  g.p2.update(live ? i2 : NOIN);
  separate();
  for (const e of g.ents) e.update();
  g.ents = g.ents.filter(e => !e.dead);
  stageTick(g.stage);
  updateParts();
  if (g.flash > 0) g.flash = Math.max(0, g.flash - 0.04);
  if (g.shake > 0) { g.shake *= 0.86; if (g.shake < 0.3) g.shake = 0; }
  if (g.comboPop && --g.comboPop.t <= 0) g.comboPop = null;
  if (g.comboRate && --g.comboRate.t <= 0) g.comboRate = null;
  if (g.zoom > 0) { g.zoom *= 0.86; if (g.zoom < 0.02) g.zoom = 0; }
  P1IN.prune(); i1.prune(); i2.prune();
}

// ================= 渲染 =================
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d', { alpha: false });   // 画面每帧都铺满，不要透明通道，手机合成更省
let K = 1;
function render() {
  ctx.setTransform(K, 0, 0, K, VX * K, 0);   // 对战区放在视野正中，两边多出来的部分 x 是负数 / 大于 W
  const g = game;
  if (!g.p1) { ctx.fillStyle = '#0a0810'; ctx.fillRect(-VX, 0, VW, H); return; }
  const sh = g.shake, ox = sh ? rnd(-sh, sh) : 0, oy = sh ? rnd(-sh, sh) * 0.6 : 0;
  ctx.save(); ctx.translate(ox, oy);
  if (g.zoom > 0) { const z = 1 + g.zoom * 0.05, cx = clamp(g.zx, W * 0.2, W * 0.8), cy = clamp(g.zy, H * 0.3, H * 0.8); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }
  vfxCamera(ctx);
  drawStageBg(ctx, g.stage, K);
  drawStageAnim(ctx, g.stage);
  drawStageDim(ctx);
  drawBloodFloor(ctx);
  drawLiveFloor(ctx);   // 雷、火雷留下的焦痕
  drawShadow(ctx, g.p1); drawShadow(ctx, g.p2);
  for (const e of g.ents) if (e.under) e.draw(ctx);
  const order = g.p2.state === 'held' ? [g.p1, g.p2] : g.p1.state === 'held' ? [g.p2, g.p1] : (g.p2.state === 'action' || g.p1.state === 'hit' || g.p1.state === 'launched') ? [g.p1, g.p2] : [g.p2, g.p1];   // 被抓着抡的人画在前面
  for (const f of order) renderFighter(ctx, f);
  for (const f of order) drawTrails(ctx, f);
  drawSwings(ctx, order);   // 平A 拳风 / 腿风弧光
  drawLive(ctx);   // 实时火焰、电弧（跟着手、身体和飞行道具走）
  for (const e of g.ents) if (!e.under) e.draw(ctx);
  drawParts(ctx);
  ctx.restore();
  vfxPerf(); postFx(ctx, cv);
  drawImpact(ctx);
  drawScreenBlood(ctx);
  if (g.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${g.flash})`; ctx.fillRect(-VX, 0, VW, H); }
  drawManga(ctx);
  if (g.mode !== 'demo') drawHUD(ctx);
  if (g.cutin) drawCutin(ctx);
  if (g.react && g.react.t >= 0) drawReact(ctx);
  if (g.mode === 'fight') drawMessages(ctx);
  if (g.online && g.mode === 'fight' && NET.stall > 400) {
    ctx.save(); ctx.fillStyle = 'rgba(6,4,12,0.55)'; ctx.fillRect(-VX, H / 2 - 60, VW, 120);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = '800 40px sans-serif';
    ctx.fillText('等待对手…', W / 2, H / 2 - 12);
    ctx.font = '600 18px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(NET.stall > 3000 ? '对方网络较慢，或者切到了后台' : '网络有点卡', W / 2, H / 2 + 30);
    ctx.restore();
  }
  if (g.vs && g.mode === 'fight') drawVs(ctx);
  if (g.mode === 'finale') drawFinale(ctx);
  PERF.draw(ctx, cv);
}
function hpColor(fr) { return fr > 0.5 ? ['#f9f871', '#7be05a'] : fr > 0.25 ? ['#ffd34d', '#ff9a2e'] : ['#ff7b6b', '#e0242a']; }
function drawHUD(ctx) {
  const g = game;
  for (const F of [g.p1, g.p2]) hudSide(ctx, F, F.side === 1);
  // 计时器
  const sec = Math.ceil(g.timer / 60);
  ctx.save();
  ctx.fillStyle = 'rgba(10,8,20,0.85)'; ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(W / 2, 50, 38, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = sec <= 10 && g.phase === 'fight' && FRAME % 30 < 15 ? '#ff5a4a' : '#fff';
  ctx.font = '900 38px "Arial Black",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(sec), W / 2, 52);
  ctx.font = '700 15px sans-serif'; ctx.fillStyle = '#f2c14e'; ctx.fillText(`第${g.round}回合`, W / 2, 104);
  if (g.online) { ctx.font = '600 12px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText(`联机 · 延迟 ${Math.round(NET.rtt)}ms`, W / 2, 172); }
  // 回合胜点
  for (const F of [g.p1, g.p2]) for (let i = 0; i < 2; i++) {
    const x = W / 2 + (F.side ? 1 : -1) * (52 + i * 18), y = 52;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fillStyle = i < F.wins ? '#ffd23a' : 'rgba(255,255,255,0.15)'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  // 连击
  if (g.comboPop && g.comboPop.n >= 2) {
    const cp = g.comboPop, k = Math.min(1, (70 - cp.t) / 6), x = cp.side === 0 ? 150 : W - 150;
    ctx.save(); ctx.translate(x, 210); ctx.scale(1.6 - 0.6 * k, 1.6 - 0.6 * k); ctx.rotate(cp.side === 0 ? -0.08 : 0.08);
    ctx.globalAlpha = Math.min(1, cp.t / 15); ctx.textAlign = 'center';
    ctx.font = '900 64px "Arial Black",sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.strokeText(cp.n, 0, 0);
    // 连得越多颜色越热：橙 → 红 → 粉紫
    const c2 = cp.n >= 10 ? '#ff4fa0' : cp.n >= 6 ? '#ff5a3a' : '#ffb02e';
    const gr = ctx.createLinearGradient(0, -50, 0, 10); gr.addColorStop(0, '#fff'); gr.addColorStop(1, c2); ctx.fillStyle = gr; ctx.fillText(cp.n, 0, 0);
    ctx.font = '900 26px sans-serif'; ctx.lineWidth = 6; ctx.strokeText('连击!', 0, 34); ctx.fillStyle = '#fff'; ctx.fillText('连击!', 0, 34);
    if (cp.dmg) { ctx.font = '800 18px sans-serif'; ctx.lineWidth = 5; const t = `伤害 ${cp.dmg}`; ctx.strokeText(t, 0, 60); ctx.fillStyle = '#ffe9a8'; ctx.fillText(t, 0, 60); }
    ctx.restore();
  }
  if (g.comboRate) {
    const cr = g.comboRate, n = cr.n, k = Math.min(1, (90 - cr.t) / 8), x = cr.side === 0 ? 150 : W - 150;
    const [txt, c1, c2] = n >= 10 ? ['无敌连段!!', '#fff', '#ff3b6b'] : n >= 7 ? ['精彩绝伦!', '#fff6c2', '#ff8a2a'] : ['漂亮!', '#ffffff', '#7fd8ff'];
    ctx.save(); ctx.translate(x, 284); ctx.scale(0.6 + 0.4 * easeBack(k), 0.6 + 0.4 * easeBack(k)); ctx.rotate(cr.side === 0 ? -0.06 : 0.06);
    ctx.globalAlpha = Math.min(1, cr.t / 18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 34px sans-serif'; ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#120a12'; ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -18, 0, 18); gr.addColorStop(0, c1); gr.addColorStop(1, c2); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.font = '800 15px sans-serif'; ctx.lineWidth = 4; ctx.strokeText(`${n} 连击`, 0, 28); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(`${n} 连击`, 0, 28);
    ctx.restore();
  }
  if (!touchOn() && g.mode === 'fight') drawSkillBar(ctx, g.me);
}
// 血条下的状态：灼烧 / 感电 / 直播 / 铃铛
function statusChips(F) {
  const out = [];
  if (F.burn > 0) out.push(['灼烧 ×' + F.burn, '#ff7a2a']);
  if (F.shock > 0) out.push(['感电 ×' + F.shock, '#ffd23a']);
  if (F.paraT > 0) out.push(['麻痹', '#9fe6ff']);
  if (F.liveT > 0) out.push(['直播中 ' + Math.ceil(F.liveT / 60) + 's', '#ff5a8a']);
  if (F.id === 'gold' && F.bell()) out.push(['铃铛', '#e8c25a']);
  if (F.boxT > 0) out.push(['拳王 ' + Math.ceil(F.boxT / 60) + 's', '#ff6a4a']);
  if (F.bulkT > 0) out.push(['爆衣 ' + Math.ceil(F.bulkT / 60) + 's', '#ffb36b']);
  return out;
}
// 血条旁的圆形头像：圆形裁剪每帧做很费，画一次存成贴图
const AVATAR = {};
function hudAvatar(ch, right) {
  const key = ch.head + (right ? 'R' : 'L') + K;
  if (AVATAR[key]) return AVATAR[key];
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = Math.ceil(94 * K); x.setTransform(K, 0, 0, K, 47 * K, 47 * K);
  x.fillStyle = ch.col; x.beginPath(); x.arc(0, 0, 46, 0, TAU); x.fill();
  x.fillStyle = '#16121f'; x.beginPath(); x.arc(0, 0, 41, 0, TAU); x.fill();
  x.beginPath(); x.arc(0, 0, 41, 0, TAU); x.clip();
  const im = IMG[ch.head];
  if (!im) return c;   // 图还没加载好就先不缓存
  const h = 92, w = im.width / im.height * h; if (right) x.scale(-1, 1); x.drawImage(im, -w / 2, -h / 2 + 6, w, h);
  return (AVATAR[key] = c);
}
function hudSide(ctx, F, right) {
  ctx.save();
  if (right) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  const ch = F.ch;
  // 头像
  ctx.save(); ctx.translate(62, 58);
  ctx.drawImage(hudAvatar(ch, right), -47, -47, 94, 94);
  if (F.hp <= 0) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 41, 0, TAU); ctx.fill(); }
  ctx.restore();
  // 血条
  const x = 118, y = 24, w = 440, h = 28, sk = 12;
  const para = (x0, ww) => { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + ww, y); ctx.lineTo(x0 + ww - sk, y + h); ctx.lineTo(x0 - sk, y + h); ctx.closePath(); };
  para(x - 4, w + 8); ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fill();
  const fr = F.hp / F.maxHp, gf = F.hpGhost / F.maxHp;
  // 从靠近中间的一侧开始减少
  ctx.save(); para(x, w); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x - sk, y, w + sk, h);
  ctx.fillStyle = '#c4203a'; ctx.fillRect(x - sk, y, (w + sk) * gf, h);
  const [c1, c2] = hpColor(fr); const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  ctx.fillStyle = gr; ctx.fillRect(x - sk, y, (w + sk) * fr, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - sk, y + 3, (w + sk) * fr, 4);
  ctx.restore();
  para(x, w); ctx.strokeStyle = fr < 0.25 && F.hp > 0 && FRAME % 40 < 20 ? '#ff5a4a' : '#f2e6c8'; ctx.lineWidth = fr < 0.25 && F.hp > 0 ? 3.5 : 2.5; ctx.stroke();
  // 气条
  const ey = 60, ew = 300, eh = 13;
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x - 6, ey - 2, ew + 4, eh + 4);
  const full = F.en >= ULT_COST;
  ctx.fillStyle = full ? `rgba(${ch.rgb},${0.75 + 0.25 * Math.sin(FRAME * 0.2)})` : ch.col;
  ctx.fillRect(x - 4, ey, ew * F.en / 100, eh);
  if (full) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x - 4 + ((FRAME * 6) % ew), ey, 30, eh); ctx.restore(); }
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; for (let i = 1; i < 4; i++) ctx.fillRect(x - 4 + ew * i / 4 - 1, ey, 2, eh);
  ctx.fillStyle = full ? '#fff' : '#ffe27a'; ctx.fillRect(x - 4 + ew * ULT_COST / 100 - 1.5, ey - 3, 3, eh + 6);   // 奥义线
  ctx.restore();
  // 文字（不镜像）
  ctx.save(); ctx.textBaseline = 'middle';
  const tx = right ? W - 118 : 118;
  ctx.textAlign = right ? 'right' : 'left';
  ctx.font = '800 20px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  const tag = game.online ? (F === game.me ? '你' : '对手') : (F.isAI ? '电脑' : '玩家');
  const nm = `${F.name}`;
  ctx.strokeText(nm, tx + (right ? 0 : 0), 95); ctx.fillStyle = '#fff'; ctx.fillText(nm, tx, 95);
  const nw = ctx.measureText(nm).width;
  ctx.font = '700 13px sans-serif'; ctx.fillStyle = (game.online ? F !== game.me : F.isAI) ? '#9ab' : '#ffd23a';
  ctx.fillText(tag, right ? tx - nw - 10 : tx + nw + 10, 96);
  ctx.font = '800 13px sans-serif'; ctx.fillStyle = full ? '#fff' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = right ? 'right' : 'left';
  const etxt = full ? '奥义就绪!' : `气 ${Math.floor(F.en)}`;
  ctx.strokeText(etxt, right ? W - 118 - 310 : 118 + 310, 67); ctx.fillText(etxt, right ? W - 118 - 310 : 118 + 310, 67);
  // 状态标签
  let cx = right ? W - 22 : 22;
  ctx.font = '800 13px sans-serif';
  for (const [t, c] of statusChips(F)) {
    const w = ctx.measureText(t).width + 14, x0 = right ? cx - w : cx;
    ctx.fillStyle = 'rgba(10,8,16,0.78)'; roundRect(ctx, x0, 112, w, 20, 5); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.fillText(t, x0 + w / 2, 123);
    cx += right ? -(w + 6) : w + 6;
  }
  ctx.restore();
}
// 现在按技能键会出哪一招：地面 / 按住↓ / 空中
function skillSlots(F, down) {
  const air = !F.grounded && (F.state === 'air' || (F.state === 'action' && F.act && F.act.air));
  if (air) return [null, 'a2', null];
  return down ? ['d1', 'd2', 'd3'] : ['s1', 's2', 's3'];
}
function slotSkill(F, k) { if (!k) return null; const [, sk] = F.skillOf(k); return sk; }
function drawSkillBar(ctx, F) {
  const down = KB.down || TOUCH.down, slots = skillSlots(F, down), air = slots[0] === null;
  const keys = [[slots[0], down ? 'S+U' : 'U'], [slots[1], air ? '空中I' : down ? 'S+I' : 'I'], [slots[2], down ? 'S+O' : 'O'], ['ult', '空格']];
  const bw = 132, gap = 10, total = keys.length * bw + (keys.length - 1) * gap, x0 = W / 2 - total / 2, y = H - 66;
  ctx.save(); ctx.textBaseline = 'middle';
  keys.forEach(([k, key], i) => {
    const x = x0 + i * (bw + gap), sk = slotSkill(F, k);
    if (!sk) { ctx.fillStyle = 'rgba(10,8,20,0.4)'; roundRect(ctx, x, y, bw, 44, 8); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('空中不可用', x + bw / 2, y + 22); return; }
    const cd = k === 'ult' ? 0 : F.cd[sk.cdKey || k] / sk.cd, ok = F.en >= sk.cost && cd <= 0;
    ctx.fillStyle = k[0] === 'd' || k === 'a2' ? 'rgba(40,16,30,0.8)' : 'rgba(10,8,20,0.72)'; roundRect(ctx, x, y, bw, 44, 8); ctx.fill();
    ctx.strokeStyle = ok ? F.ch.col : 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2; ctx.stroke();
    if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x + 2, y + 2, (bw - 4) * cd, 40); }
    ctx.fillStyle = ok ? '#fff' : 'rgba(255,255,255,0.4)';
    ctx.font = key.length > 2 ? '900 12px sans-serif' : '900 15px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(key, x + 9, y + 22);
    ctx.font = '700 15px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(sk.short, x + bw - 9, y + 15);
    ctx.font = '600 11px sans-serif'; ctx.fillStyle = ok ? '#ffd23a' : 'rgba(255,210,60,0.4)'; ctx.fillText(sk.cost + '气', x + bw - 9, y + 32);
  });
  ctx.font = '600 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('A/D 移动 · W/K 跳 · S 防御(刚好挡住=完美防御) · J 普攻 · L 冲刺/替身术 · 按住S+U/I/O 进阶技 · 空中 I 空中技 · P ' + (game.online ? '菜单' : '暂停'), W / 2, H - 12);
  ctx.restore();
}
function bigText(ctx, text, y, size, c1, c2, scale = 1, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(W / 2, y); ctx.scale(scale, scale);
  ctx.font = `900 ${size}px "Arial Black","PingFang SC","Microsoft YaHei",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#120a12'; ctx.strokeText(text, 0, 0);
  const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillText(text, 0, 0);
  ctx.restore();
}
function drawMessages(ctx) {
  const g = game, t = g.phaseT;
  if (g.phase === 'intro') {
    if (t < 58) {
      const last = g.p1.wins === 1 && g.p2.wins === 1;
      bigText(ctx, last ? '决 胜 局' : `第 ${g.round} 回合`, H / 2 - 40, 84, '#ffffff', '#ffc65a', Math.max(1, 1.8 - t * 0.08), Math.min(1, (58 - t) / 8));
    } else bigText(ctx, '开 战 !', H / 2 - 40, 120, '#fff6c2', '#ff5a2a', Math.max(1, 2 - (t - 58) * 0.15));
  } else if (g.phase === 'ko' || g.phase === 'timeup') {
    if (t < 120) bigText(ctx, g.phase === 'ko' ? 'K.O.' : '时间到!', H / 2 - 50, 140, '#ffffff', '#ff3b30', Math.max(1, 2.2 - t * 0.12));
    else {
      const w = g.koWinner;
      bigText(ctx, w ? `${w.name} 胜!` : '平 局', H / 2 - 50, 96, '#ffffff', w ? w.ch.col : '#aaa', Math.max(1, 1.6 - (t - 120) * 0.08));
    }
  }
}
// ================= 主循环 =================
let lastT = performance.now(), acc = 0;
const STEP = 1000 / 60;
function loop(now) {
  requestAnimationFrame(loop);
  if (game.manual) { lastT = now; render(); return; }
  let dt = now - lastT; lastT = now;
  if (game.online && game.mode === 'fight') netFrames(dt, now);
  else {
    if (dt > 250) dt = 250;
    acc += dt; let n = 0;
    while (acc >= STEP && n < 5) { tick(); acc -= STEP; n++; }
    if (n >= 5) acc = 0;
  }
  netPump(now);
  updateTouchCd();
  if (RES.pending) { RES.pending = false; fit(); VFX2.lastT = performance.now(); }
  render();
}

// ================= 界面（菜单 / 触屏） =================
const $ = id => document.getElementById(id);
const stage = $('stage'), touchEl = $('touch'), rootEl = $('root');
let ROT = false;
function fit() {
  const iw = window.innerWidth, ih = window.innerHeight;
  // 手机竖着拿时把整个游戏转 90° 铺满屏幕（直接横屏玩）；正在输入名字时不切换，避免键盘弹出时画面乱转
  const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
  if (!typing) ROT = IS_TOUCH && ih > iw;
  const vw = ROT ? ih : iw, vh = ROT ? iw : ih;
  rootEl.style.width = vw + 'px'; rootEl.style.height = vh + 'px';
  rootEl.style.transform = ROT ? `translate(${iw}px,0) rotate(90deg)` : 'none';
  // 屏幕比 16:9 宽就把视野放宽（左右多看一截场景）铺满，不再两边留黑边；人物大小不变（还是按高度缩放）
  VW = Math.round(clamp(H * vw / vh, W, H * VIEW_MAX)); VX = (VW - W) / 2;
  const s = Math.min(vw / VW, vh / H);
  const cw = W * s, chh = H * s, u = cw / 100;   // 菜单、按键的尺寸单位还按 16:9 那一块算，不会因为屏幕宽就变大
  stage.style.width = VW * s + 'px'; stage.style.height = chh + 'px';
  document.documentElement.style.setProperty('--u', u + 'px');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const K0 = Math.min(cw * dpr, 2560) / W;
  K = Math.max(Math.min(K0, 0.5), K0 * resScale());   // 卡的时候 resScale 会降一档（见 vfxPerf），最低不小于 640 像素宽
  cv.width = Math.round(VW * K); cv.height = Math.round(H * K);
}
function show(id) {
  for (const s of document.querySelectorAll('.scr')) s.classList.toggle('show', s.id === id);
  if (id === 'scrTitle') { $('tNameA').textContent = SETTINGS.names.red; $('tNameB').textContent = SETTINGS.names.gold; }
  updateTouch();
}
function hideAll() { for (const s of document.querySelectorAll('.scr')) s.classList.remove('show'); updateTouch(); }

const TB = [
  { id: 'left', lab: '◀', held: 'left', side: 'L', x: 7, y: 9, d: 11 },
  { id: 'right', lab: '▶', held: 'right', side: 'L', x: 20.5, y: 9, d: 11 },
  { id: 'down', lab: '防', held: 'down', side: 'L', x: 13.75, y: 20.5, d: 9 },
  { id: 'atk', lab: '攻', act: 'atk', side: 'R', x: 9, y: 9, d: 11.5 },
  { id: 'jump', lab: '跳', act: 'jump', side: 'R', x: 22.5, y: 5.8, d: 8.5 },
  { id: 'dash', lab: '冲', act: 'dash', side: 'R', x: 5.8, y: 22.5, d: 8.5 },
  { id: 's1', lab: '', act: 's1', side: 'R', x: 21, y: 16.8, d: 8 },
  { id: 's2', lab: '', act: 's2', side: 'R', x: 15.8, y: 25.5, d: 8 },
  { id: 's3', lab: '', act: 's3', side: 'R', x: 31, y: 12, d: 8 },
  { id: 'ult', lab: '奥义', act: 'ult', side: 'R', x: 27, y: 25, d: 9 }
];
const TBEL = {};
const TB_ICON = {
  left: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M15.5 4.5 7 12l8.5 7.5z"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M8.5 4.5 17 12l-8.5 7.5z"/></svg>'
};
function buildTouch() {
  // 左手 ◀ ▶ 下面垫一条胶囊底座，像手柄的方向键
  const pad = document.createElement('div'); pad.className = 'tpad';
  pad.style.left = 'calc(var(--u) * .6)'; pad.style.bottom = 'calc(var(--u) * 2.6)';
  pad.style.width = 'calc(var(--u) * 26.5)'; pad.style.height = 'calc(var(--u) * 12.8)';
  touchEl.appendChild(pad);
  for (const b of TB) {
    const el = document.createElement('div');
    el.className = 'tb tb-' + b.id; el.style.setProperty('--d', b.d);
    el.style[b.side === 'L' ? 'left' : 'right'] = `calc(var(--u) * ${b.x - b.d / 2})`;
    el.style.bottom = `calc(var(--u) * ${b.y - b.d / 2})`;
    el.innerHTML = `<span class="cdv"></span>${b.id === 'ult' ? '<span class="ring"></span>' : ''}${TB_ICON[b.id] || `<b>${b.lab}</b>`}<i></i>`;
    const down = e => {
      e.preventDefault(); AU.init();
      try { el.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      el.classList.add('on');
      if (b.held) TOUCH[b.held] = true;
      if (b.act) pressLocal(b.act);
    };
    const up = () => { el.classList.remove('on'); if (b.held) TOUCH[b.held] = false; };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    touchEl.appendChild(el); TBEL[b.id] = el;
    if (b.id === 'ult') {   // 奥义键后面垫一层呼吸光（见 .tglow）
      const gl = document.createElement('div'); gl.className = 'tglow';
      gl.style.width = gl.style.height = `calc(var(--u) * ${b.d})`; gl.style.right = el.style.right; gl.style.bottom = el.style.bottom;
      touchEl.appendChild(gl);
    }
  }
}
function pressLocal(a) { if (game.online) netPress(a); else P1IN.press(a); }
function updateTouch() {
  const menu = $('scrPause').classList.contains('show');
  const vis = touchOn() && game.mode === 'fight' && !game.paused && !menu && !game.vs;
  touchEl.classList.toggle('show', vis);
  $('btnPause').classList.toggle('show', game.mode === 'fight' && !game.paused && !menu && !game.vs);
  $('btnFullF').classList.toggle('show', game.mode === 'fight' && !game.paused && !menu && !game.vs && canFull() && !isFull());
  if (!vis) { TOUCH.left = TOUCH.right = TOUCH.down = false; }
  if (game.me && game.mode === 'fight') {
    TBEL.ult.querySelector('i').textContent = String(ULT_COST);
    touchEl.style.setProperty('--c', game.me.ch.col);
    for (const k in lastCd) delete lastCd[k];
  }
}
const lastCd = {};
// 触屏技能键：按住「防」时显示进阶技，空中显示空中技
function updateTouchCd() {
  if (!touchEl.classList.contains('show') || !game.me) return;
  const F = game.me, slots = skillSlots(F, TOUCH.down || KB.down);
  ['s1', 's2', 's3', 'ult'].forEach((b, i) => {
    const k = b === 'ult' ? 'ult' : slots[i], sk = slotSkill(F, k);
    const cd = !sk || k === 'ult' ? 0 : F.cd[sk.cdKey || k] / sk.cd, lo = !sk || F.en < sk.cost;
    const key = (sk ? sk.short : '-') + Math.round(cd * 100) + (lo ? 'l' : 'h');
    if (lastCd[b] === key) return; lastCd[b] = key;
    const el = TBEL[b];
    if (b !== 'ult') { el.querySelector('b').textContent = sk ? sk.short : '—'; el.querySelector('i').textContent = sk ? sk.cost : ''; el.classList.toggle('adv', !!k && k !== b); }
    el.style.setProperty('--p', (cd * 100).toFixed(0));
    el.classList.toggle('lo', lo);
    el.classList.toggle('ready', b === 'ult' && !lo);
  });
}

function buildSelect() {
  const wrap = $('cards'); wrap.innerHTML = '';
  const KL = touchOn() ? ['攻', '技1', '技2', '技3', '奥义'] : ['J', 'U', 'I', 'O', '空格'];
  const KA = touchOn() ? ['防+技1', '防+技2', '防+技3', '空中技2'] : ['S+U', 'S+I', 'S+O', '空中I'];
  for (const id of ['red', 'gold']) {
    const ch = CHARS[id], s = ch.skills;
    const card = document.createElement('div');
    card.className = 'card'; card.dataset.id = id; card.style.setProperty('--c', ch.col);
    card.innerHTML = `
      <div class="pic"><img src="${IMG[ch.head] ? IMG[ch.head].src : ''}" alt=""><span class="badge">已选择</span></div>
      <div class="info">
        <input class="nm" maxlength="6" value="${SETTINGS.names[id]}" aria-label="角色名">
        <div class="tag">${ch.tag}</div>
        <div class="desc">${ch.desc}</div>
        <ul class="sk">
          <li><kbd>${KL[0]}</kbd><b>普攻三连</b><span>${id === 'red' ? '拳·拳·火焰回旋踢' : '拳·拳·雷鸣飞膝'}</span></li>
          <li><kbd>${KL[1]}</kbd><b>${s.s1.name}</b><span>${s.s1.desc}</span></li>
          <li><kbd>${KL[2]}</kbd><b>${s.s2.name}</b><span>${s.s2.desc}</span></li>
          <li><kbd>${KL[3]}</kbd><b>${s.s3.name}</b><span>${s.s3.desc}</span></li>
          <li class="u"><kbd>${KL[4]}</kbd><b>${s.ult.name}</b><span>${s.ult.desc}</span></li>
        </ul>
        <div class="adv">
          <div><kbd>${KA[0]}</kbd>${s.d1.name}</div><div><kbd>${KA[1]}</kbd>${s.d2.name}</div>
          <div><kbd>${KA[2]}</kbd>${s.d3.name}</div><div><kbd>${KA[3]}</kbd>${s.a2.name}</div>
        </div>
        <div class="trait"><b>特性·${ch.trait.name}</b> ${ch.trait.desc}</div>
      </div>`;
    card.addEventListener('click', e => { if (e.target.tagName === 'INPUT') return; SETTINGS.pc = id; saveSettings(); sfx('select'); refreshSelect(); });
    const inp = card.querySelector('input');
    inp.addEventListener('input', () => { SETTINGS.names[id] = inp.value.trim() || ch.defName; saveSettings(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); });
    wrap.appendChild(card);
  }
  refreshSelect();
}
function refreshSelect() {
  for (const c of document.querySelectorAll('.card')) c.classList.toggle('on', c.dataset.id === SETTINGS.pc);
  for (const b of document.querySelectorAll('#segDiff button')) b.classList.toggle('on', b.dataset.v === SETTINGS.diff);
  for (const b of document.querySelectorAll('#segStage button, #onStage button')) b.classList.toggle('on', b.dataset.v === SETTINGS.stage);
}
function go() {
  AU.init(); AU.startMusic(); sfx('select');
  hideAll();
  startMatch({ pc: SETTINGS.pc, diff: SETTINGS.diff, stage: SETTINGS.stage });
  updateTouch();
}
function togglePause(force) {
  if (game.mode !== 'fight') return;
  $('scrPause').classList.toggle('online', game.online);
  $('btnQuit').textContent = game.online ? '退出联机' : '返回选人';
  if (game.online) {
    // 联机时不能真的暂停（对手那边还在打），只弹出菜单
    const open = force !== undefined ? force : !$('scrPause').classList.contains('show');
    if (open) show('scrPause'); else hideAll();
    syncToggles(); return;
  }
  game.paused = force !== undefined ? force : !game.paused;
  if (game.paused) show('scrPause'); else hideAll();
  syncToggles();
}
// 返回主页：单机直接回标题；联机先离开房间（对手那边会看到「对手已离开」，回到联机大厅）
function goHome() {
  sfx('select');
  if (game.online || NET.role) { netLeave(); game.online = false; }
  game.paused = false; startDemo(); show('scrTitle'); syncToggles();
}
function syncToggles() {
  $('tgMusic').textContent = '音乐：' + (AU.musOn ? '开' : '关');
  $('tgMusic2').textContent = '音乐：' + (AU.musOn ? '开' : '关');
  $('tgSfx').textContent = '音效：' + (AU.sfxOn ? '开' : '关');
  $('tgTouch').textContent = '触屏按键：' + (touchOn() ? '开' : '关');
  $('tgFx').textContent = '特效：' + (SETTINGS.fx === 'low' ? '流畅' : '华丽');
  $('tgRes').textContent = '画质：' + RES_NAME[resMode()];
}
function showResult() {
  const g = game, p = g.me, q = p.opp, win = p.wins > q.wins, draw = p.wins === q.wins;
  const w = win ? p : q;
  $('resTitle').textContent = draw ? '平 局' : win ? '胜 利 !' : '败 北 …';
  $('resTitle').className = 'res-title ' + (draw ? '' : win ? 'win' : 'lose');
  $('resHead').src = IMG[w.ch.head].src;
  $('resName').textContent = draw ? '不分胜负' : `${w.name} 获得最终胜利`;
  $('resStats').innerHTML = `<div><b>${p.wins} : ${q.wins}</b><span>回合比分</span></div><div><b>${p.stats.maxCombo}</b><span>最高连击</span></div><div><b>${p.stats.dmg}</b><span>总伤害</span></div>`;
  $('resNote').textContent = ''; $('btnAgain').disabled = false;
  $('btnBack').textContent = g.online ? '离开房间' : '重新选人';
  show('scrResult'); netUI();
}
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const canFull = () => { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); };
function fullscreen() {
  const d = document.documentElement;
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const r = (d.requestFullscreen || d.webkitRequestFullscreen); if (r) { const pr = r.call(d); if (pr && pr.catch) pr.catch(() => {}); }
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    } else { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
  } catch (e) { /* ignore */ }
}

// 安卓浏览器：第一次点按钮时试着全屏并锁定横屏（不支持就算了，竖屏时上面的旋转方案照样能玩）
let triedLand = false;
function tryLandscape() {
  if (triedLand || !IS_TOUCH || !ROT) return; triedLand = true;
  try {
    const d = document.documentElement, r = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!r || !(screen.orientation && screen.orientation.lock)) return;
    const pr = r.call(d);
    if (pr && pr.then) pr.then(() => screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
  } catch (e) { /* ignore */ }
}

function bindUI() {
  $('btnStart').onclick = () => { AU.init(); AU.startMusic(); sfx('select'); tryLandscape(); show('scrSelect'); };
  $('btnOnline').onclick = () => { AU.init(); AU.startMusic(); sfx('select'); tryLandscape(); NET.note = ''; showOnline(); };
  $('btnOnBack').onclick = () => { sfx('select'); netLeave(); show('scrTitle'); };
  $('btnHost').onclick = () => { AU.init(); sfx('select'); NET.note = ''; netHost(); };
  $('btnCancel').onclick = () => { sfx('select'); netLeave(); netUI(); };
  $('btnCopy').onclick = () => { sfx('select'); copyInvite(); };
  $('btnWxShare').onclick = () => { sfx('select'); shareInvite(); };
  $('btnWxOk').onclick = () => { sfx('select'); wxGuide(false); };
  $('wxGuide').onclick = e => { if (e.target === $('wxGuide')) wxGuide(false); };
  $('btnJoinCode').onclick = () => { AU.init(); sfx('select'); $('onCode').blur(); p2pJoin($('onCode').value); };
  $('onCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('btnJoinCode').click(); });
  for (const b of document.querySelectorAll('#onPick button')) b.onclick = () => { if (NET.role) return; SETTINGS.pc = b.dataset.v; saveSettings(); sfx('select'); refreshSelect(); netUI(); };
  $('btnFull').onclick = () => {
    const d = document.documentElement;
    if (!(d.requestFullscreen || d.webkitRequestFullscreen)) {   // 苹果手机 Safari 没有网页全屏，给个办法
      const t = $('fullTip'); t.classList.add('show'); clearTimeout(t.tm); t.tm = setTimeout(() => t.classList.remove('show'), 5000); return;
    }
    sfx('select'); fullscreen();
  };
  // 选人页、暂停菜单、对战中也能切全屏
  for (const id of ['btnFull2', 'btnFullSel', 'btnFullF']) $(id).onclick = e => { e.stopPropagation(); fullscreen(); };
  if (!canFull()) $('btnFullSel').style.display = 'none';
  const fullSync = () => {
    const on = isFull(); $('btnFull').classList.toggle('on', on); $('btnFull').querySelector('span').textContent = on ? '退出全屏' : '全屏玩';
    for (const b of document.querySelectorAll('.fsbtn')) b.textContent = on ? '退出全屏' : '全屏';
    updateTouch();
  };
  document.addEventListener('fullscreenchange', fullSync); document.addEventListener('webkitfullscreenchange', fullSync);
  $('btnGo').onclick = go;
  $('btnSelBack').onclick = () => { sfx('select'); $('help').classList.remove('show'); show('scrTitle'); };
  $('btnHelp').onclick = () => $('help').classList.toggle('show');
  for (const b of document.querySelectorAll('#segDiff button')) b.onclick = () => { SETTINGS.diff = b.dataset.v; saveSettings(); sfx('select'); refreshSelect(); };
  for (const b of document.querySelectorAll('#segStage button, #onStage button')) b.onclick = () => { if (NET.role) return; SETTINGS.stage = b.dataset.v; saveSettings(); sfx('select'); refreshSelect(); };
  $('btnPause').onclick = () => togglePause(true);
  $('btnResume').onclick = () => togglePause(false);
  $('btnRestart').onclick = () => { game.paused = false; hideAll(); startMatch(game.last); };
  $('btnQuit').onclick = () => {
    if (game.online) { netLeave(); game.online = false; startDemo(); showOnline(); return; }
    game.paused = false; startDemo(); show('scrSelect');
  };
  $('tgMusic').onclick = () => { AU.musOn = !AU.musOn; syncToggles(); };
  $('tgMusic2').onclick = () => { AU.init(); AU.musOn = !AU.musOn; if (AU.musOn) AU.startMusic(); syncToggles(); };
  $('btnHome').onclick = goHome; $('btnHome2').onclick = goHome;
  // 主页小彩蛋：戳头像会说一句话（纯界面，和对战无关）
  const SAY = { heroA: ['看我百裂拳！', '直播开麦了啊', '别跑！', '再戳我收费了'], heroB: ['衣服要炸了…', '眼镜别打！', '皮带看破！', '再戳就爆衣'] };
  for (const id of ['heroA', 'heroB']) {
    const el = $(id), bub = el.querySelector('.say'); let n = 0, tm = null;
    el.onclick = () => { AU.init(); sfx('select'); bub.textContent = SAY[id][n++ % SAY[id].length]; bub.classList.add('show'); clearTimeout(tm); tm = setTimeout(() => bub.classList.remove('show'), 1500); };
  }
  $('btnTHelp').onclick = () => { sfx('select'); $('help2').innerHTML = $('help').innerHTML; $('titleHelp').classList.add('show'); };
  $('btnTHelpOk').onclick = () => { sfx('select'); $('titleHelp').classList.remove('show'); };
  $('tgSfx').onclick = () => { AU.sfxOn = !AU.sfxOn; syncToggles(); };
  $('tgRes').onclick = () => {   // 高清 → 均衡 → 省电 → 自动 → 高清
    const order = ['high', 'mid', 'low', 'auto'];
    SETTINGS.res = order[(order.indexOf(resMode()) + 1) % order.length];
    RES.lv = 0; RES.pending = true; VFX2.autoLite = false; VFX2.slowN = 0; saveSettings(); syncToggles();
  };
  $('tgFx').onclick = () => { SETTINGS.fx = SETTINGS.fx === 'low' ? 'high' : 'low'; VFX2.autoLite = false; VFX2.slowN = 0; saveSettings(); syncToggles(); };
  $('tgTouch').onclick = () => { SETTINGS.touch = !touchOn(); saveSettings(); syncToggles(); buildSelect(); };
  $('btnAgain').onclick = () => { if (game.online) { sfx('select'); netAgain(); return; } hideAll(); startMatch(game.last); };
  $('btnBack').onclick = () => {
    if (game.online) { netLeave(); game.online = false; startDemo(); showOnline(); return; }
    startDemo(); show('scrSelect');
  };
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (game.mode === 'finale') { if (!e.repeat) skipFinale(); return; }
    if (game.vs && !e.repeat) skipVs();
    const a = KEYMAP[e.code];
    if (game.mode === 'fight' && a) e.preventDefault();
    if (!a) { if (e.code === 'Enter') { if ($('scrTitle').classList.contains('show')) { if ($('titleHelp').classList.contains('show')) $('btnTHelpOk').click(); else $('btnStart').click(); } else if ($('scrSelect').classList.contains('show')) go(); } return; }
    AU.init();
    if (a === 'pause') { if (e.code === 'Escape' && $('scrSelect').classList.contains('show')) { $('btnSelBack').click(); return; } togglePause(); return; }
    if (a in KB) KB[a] = true; else if (!e.repeat && game.mode === 'fight' && !game.paused) pressLocal(a);
  });
  window.addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a in KB) KB[a] = false; });
  window.addEventListener('blur', () => { KB.left = KB.right = KB.down = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.mode === 'fight' && !game.paused && !game.online) togglePause(true); });
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', () => setTimeout(fit, 200));
  document.addEventListener('focusout', () => setTimeout(fit, 300));
  stage.addEventListener('pointerdown', () => { if (game.mode === 'finale') skipFinale(); else if (game.vs) skipVs(); });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
}

loadImages(ASSETS).then(() => {
  const ld = $('loading'); if (ld) ld.remove();
  $('tHeadA').src = IMG.headA.src; $('tHeadB').src = IMG.headB.src;
  $('tNameA').textContent = SETTINGS.names.red; $('tNameB').textContent = SETTINGS.names.gold;
  buildTouch(); buildSelect(); bindUI(); fit(); syncToggles(); refreshSelect();
  for (const b of document.querySelectorAll('#onPick button')) { const im = b.querySelector('img'); if (im) im.src = IMG[CHARS[b.dataset.v].head].src; }
  startDemo();
  show('scrTitle');
  requestAnimationFrame(loop);
  netInit();
  window.__ND = { game, tick, render, startMatch, startDemo, P1IN, KB, AU, SETTINGS, go, show, CHARS, ACT, applyHit, NET, netHost, netJoin, netLeave, netAgain, p2pJoin, SRND, fit, IMG, ULT_COST, ULT_DMG, ULT_EN_DEF, VFX2, RES, resScale, get FRAME() { return FRAME; }, set FRAME(v) { FRAME = v; }, get UID() { return UID; }, set UID(v) { UID = v; }, get ROT() { return ROT; }, AI, rbSave, rbLoad, NIN, FXQ, LIVE };
});
