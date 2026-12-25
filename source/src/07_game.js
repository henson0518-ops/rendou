// ================= 游戏主体 =================
const game = {
  mode: 'boot', phase: 'none', p1: null, p2: null, ai1: null, ai2: null, ents: [], parts: [],
  hitstop: 0, shake: 0, slow: 0, flash: 0, cutin: null, react: null, reactKey: null, fin: null, vs: null, round: 1, timer: 99 * 60, phaseT: 0,
  stage: 'roof', paused: false, demo: false, train: null, online: false, me: null, comboPop: null, comboRate: null, koWinner: null, koPend: false, koUlt: false, koBy: 'red', winSet: false, last: null, log: [], koMv: null,   // log：每回合怎么赢的（胜负画面上列出来），koMv：最后打死人的那一招
  zoom: 0, zx: 0, zy: 0,
  onKO(def, att, ult) {
    if (this.phase === 'ko' && this.phaseT === 0 && def === this.koWinner) this.koWinner = null;   // 同一刻互相打倒：平手
    if (this.phase !== 'fight') return;
    this.phase = 'ko'; this.phaseT = 0; this.koMv = att.actName; this.koWinner = att.hp > 0 ? att : null; this.winSet = false;
    this.slow = 60; this.hitstop = 18; this.flash = 0.7;
    // K.O. 声「连环炸」分三段，跟着画面走：致命一拳炸开（kohit_）→ 画面停顿结束、开始慢镜头时连着三声（kogo_）→ 人摔到地上最重的一下（koland_，Fighter.onLand）
    // 声音按谁赢分两套；奥义打死的：致命一击和落地都是奥义自己的收尾声，K.O. 的等奥义放完再响
    this.koUlt = !!ult; this.koBy = att.id; if (!ult) sfx('kohit_' + att.id); this.koPend = true;
  }
};
const SETTINGS = { pc: 'red', foe: 'random', foeT: 'random', diff: 'normal', stage: 'roof', names: Object.fromEntries(Object.keys(CHARS).map(id => [id, CHARS[id].defName])), touch: null, res: 'high', mus: true, sfx: true, volM: 100, volS: 100, layout: {}, train: { dummy: 'stand', meter: 'inf', cd: 'off', hp: 'auto' } };
try { const s = JSON.parse(localStorage.getItem('ninja_duel') || '{}'); Object.assign(SETTINGS, s, { names: Object.assign(SETTINGS.names, s.names || {}), train: Object.assign(SETTINGS.train, s.train || {}) }); } catch (e) { /* ignore */ }
// 旧版默认名（赤龙、隆帝 / 金雷、安皇 / 暗刃）存在本地设置里的，换成现在的默认名；玩家自己改过的名字不动
{ const OLD = { red: ['赤龙', '隆帝'], gold: ['金雷', '安皇'], dark: ['暗刃'] }; for (const id in OLD) if (OLD[id].includes(SETTINGS.names[id])) SETTINGS.names[id] = CHARS[id].defName; }
if (!CHARS[SETTINGS.pc]) SETTINGS.pc = 'red';
// 对手用谁：人机对战记在 foe，训练场的假人记在 foeT，各记各的；'random' = 开打时才随机挑
for (const k of ['foe', 'foeT']) if (!CHARS[SETTINGS[k]]) SETTINGS[k] = 'random';
// 对手选「随机」时电脑用谁：除了自己选的，其余角色里随便一个（只有两个角色时就是另一个）
const otherChar = pc => { const L = Object.keys(CHARS).filter(id => id !== pc); return L[Math.random() * L.length | 0]; };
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
    FRAME = 0; UID = 1; SRND.seed(mt.seed); fxReset();
  } else {
    g.stage = o.stage === 'random' ? (Math.random() < 0.5 ? 'roof' : 'mall') : o.stage;
    const other = CHARS[o.vsc] ? o.vsc : otherChar(o.pc);   // o.vsc：指定对手，可以跟自己同一个人；没给就随机
    g.p1 = new Fighter(o.pc, 0, SETTINGS.names[o.pc] || CHARS[o.pc].defName);
    g.p2 = new Fighter(other, 1, SETTINGS.names[other] || CHARS[other].defName);
    g.ai2 = o.train ? new Dummy(g.p2, SETTINGS.train.dummy) : new AI(g.p2, o.diff); g.ai1 = o.demo ? new AI(g.p1, 'normal') : null;
    g.me = g.p1; SRND.seed((Math.random() * 2147483647) | 0);
  }
  g.p1.opp = g.p2; g.p2.opp = g.p1;
  // 训练场：不计时、不分回合、打不死，选项（假人动作 / 气 / 冷却 / 回血）从 SETTINGS.train 拷一份到对局上
  g.train = o.train && !o.online ? Object.assign({ last: 0, hits: 0, dmg: 0, best: 0, calm: 0 }, SETTINGS.train) : null;
  hmFree();   // 开打了：主页的大图丢掉，把显存让出来
  g.round = 1; g.log = []; g.koMv = null; g.parts = []; g.fin = null; g.reactKey = null; g.mode = o.demo ? 'demo' : 'fight';
  g.paused = false; g.last = o.online ? o : Object.assign({}, o, { vsc: g.p2.id });   // 再来一局还是同一个对手
  g.vs = o.demo || g.train ? null : { t: 0 };   // 开场 VS 画面（训练场不播）
  startRound(); updateTouch();
}
// 没在打的时候（主页和各个菜单）：没有对局，只有主页那张画面（07h_home.js）
function startDemo() {
  const g = game; g.mode = 'home'; g.demo = true; g.online = false; g.p1 = g.p2 = g.me = g.ai1 = g.ai2 = null; g.ents = []; g.parts = []; g.train = g.vs = g.cutin = g.react = g.fin = null;
  g.phase = 'none'; g.paused = false; g.hitstop = g.slow = g.flash = g.shake = g.zoom = 0; fxReset(); updateTouch();
}
function startRound() {
  const g = game;
  g.p1.reset(); g.p2.reset(); g.ents = []; g.phase = 'intro'; g.phaseT = 0; g.timer = 99 * 60; g.koMv = null;
  g.cutin = null; g.react = null; g.koPend = false; g.hitstop = 0; g.slow = 0; g.flash = 0; g.koWinner = null; g.winSet = false; g.comboPop = null; g.comboRate = null; g.zoom = 0;
  P1IN.clear(); NIN[0].clear(); NIN[1].clear();
  if (g.train) { g.phase = 'fight'; for (const f of [g.p1, g.p2]) { f.setState('idle'); f.en = 100; } }   // 训练场直接开打
}
// 训练场每帧：记连击伤害、按选项补气 / 清冷却 / 停手后回满血（只在单机里，状态都放在 game.train 和角色身上）
function trainTick() {
  const g = game, t = g.train, me = g.p1, d = g.p2;
  if (d.combo > 0) { t.hits = d.combo; t.dmg = d.comboDmg; if (t.dmg > t.best) t.best = t.dmg; }
  if (t.meter === 'inf') me.en = 100;
  if (t.meter === 'inf' || t.cd === 'off') me.ucd = 0;   // 训练场选了无限气或无冷却：奥义随时能练
  if (t.cd === 'off') for (const k in me.cd) me.cd[k] = 0;
  const calm = d.combo === 0 && me.combo === 0 && (NEUTRAL.has(d.state) || d.state === 'air') && (NEUTRAL.has(me.state) || me.state === 'air' || me.state === 'action');
  t.calm = calm ? t.calm + 1 : 0;
  if (t.hp === 'auto' && t.calm >= 60) for (const f of [me, d]) f.hp = f.maxHp;
}
// 训练场选项改了：存起来，正在练的话马上生效
function setTrain(k, v) {
  SETTINGS.train[k] = v; saveSettings();
  if (game.train) { game.train[k] = v; if (k === 'dummy' && game.ai2 && game.ai2.setMode) game.ai2.setMode(v); }
  refreshTrain();
}
function refreshTrain() {
  for (const b of document.querySelectorAll('.segTrain button')) b.classList.toggle('on', SETTINGS.train[b.parentNode.dataset.k] === b.dataset.v);
}
function endRound() {
  const w = game.koWinner; if (w) w.wins++;
  game.log.push({ w: w ? w.side : -1, mv: game.phase === 'timeup' ? 'time' : game.koMv, hp: w ? Math.max(0, w.hp / w.maxHp) : 0, s: 99 - Math.ceil(game.timer / 60) });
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
  if (a.state === 'down' || a.state === 'ko' || b.state === 'down' || b.state === 'ko' || a.state === 'held' || b.state === 'held' || (a.act && a.act.pass && a.hugF >= 0) || (b.act && b.act.pass && b.hugF >= 0)) return;   // pass：穿身斩、千刃自己摆位置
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
    if (g.phaseT === 35) sfx('fight');   // 前面有 0.4 秒的“吸”，「开战」两个字出来时正好砸下来
    if (g.phaseT >= 78) { g.phase = 'fight'; g.phaseT = 0; for (const f of [g.p1, g.p2]) if (f.state === 'intro') f.setState('idle'); }
  } else if (g.phase === 'fight') {
    if (g.timer > 0 && !g.train) g.timer--;
    if (g.timer <= 0) { g.phase = 'timeup'; g.phaseT = 0; sfx('round'); g.koWinner = g.p1.hp === g.p2.hp ? null : (g.p1.hp > g.p2.hp ? g.p1 : g.p2); g.winSet = false; }
  } else if (g.phase === 'ko' || g.phase === 'timeup') {
    if (g.koPend && !g.react) { g.koPend = false; sfx((g.koUlt ? 'koland_' : 'kogo_') + g.koBy); }   // 奥义打死时有受击画面，等它出来再响
    if (g.phaseT >= 100 && !g.winSet) {
      const w = g.koWinner;
      if (!w || g.phaseT > 200) g.winSet = true;
      else if (NEUTRAL.has(w.state)) { w.setState('win'); g.winSet = true; if (!g.demo && w.wins < 1) sfx(w === g.me ? 'win' : 'lose'); }
    }
    if (g.phaseT >= 230 && !g.react) endRound();
  }
}
function tick() {
  const g = game;
  const after = g.mode === 'result' || g.mode === 'finale';
  if (g.mode === 'home') { homeStep(); return; }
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
  if (g.online) for (const i of NIN) i.lateDown(i.down); else P1IN.lateDown(KB.down || TOUCH.down);   // 打中的停顿里也看：先按技能、慢一点点才按到「防」，也算「防＋」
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
  emoteTick(g.p1, i1); emoteTick(g.p2, i2);   // 表情嘲讽（只是画面，回合结束、K.O. 时也能发）
  const live = g.phase === 'fight';
  stepTwo(g.p1, g.p2, live ? i1 : NOIN, live ? i2 : NOIN);   // 见 03_combat.js：同一刻互相打到，两边都中
  separate();
  for (const e of g.ents) e.update();
  g.ents = g.ents.filter(e => !e.dead);
  if (g.train) trainTick();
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
  const sh = ultView() ? 0 : g.shake + (FX.qk || 0), pu = !ultView() && g.shake + (FX.qk || 0) > 0 ? 1 : 0, ox = (sh ? rnd(-sh, sh) : 0) - pu * (FX.px || 0), oy = (sh ? rnd(-sh, sh) * 0.6 : 0) - pu * (FX.py || 0);
  ctx.save(); ctx.translate(ox, oy);
  if (g.zoom > 0) { const z = 1 + g.zoom * 0.05, cx = clamp(g.zx, W * 0.2, W * 0.8), cy = clamp(g.zy, H * 0.3, H * 0.8); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }
  const UV = ultView(), base = UV ? ctx.getTransform() : null;   // 奥义演出中：镜头、背景、前景都由演出接管（03f_ult.js）
  if (UV) ultCam(ctx, UV); else { vfxCamera(ctx); duSnapCam(ctx); }
  fxFrame();   // 特效推进一格
  drawStageBg(ctx, g.stage, K);
  if (!UV || UV.y > GROUND - 200) drawStageAnim(ctx, g.stage);   // 飞上天时不画地砖倒影
  if (!UV) drawStageDim(ctx);
  drawBloodFloor(ctx);
  drawLiveFloor(ctx);   // 雷、火雷留下的焦痕
  if (UV) ultLayer(ctx, UV, 'back', base);
  if (!UV) fxDraw(ctx, -1);   // 地裂、地上的光
  drawShadow(ctx, g.p1); drawShadow(ctx, g.p2);
  if (!UV) fxDraw(ctx, 0);   // 平A / 跳跃 / 技能特效：人后面那层（03e_fx.js）
  for (const e of g.ents) if (e.under) e.draw(ctx);
  BEH.cam = UV ? null : ctx.getTransform();   // 这一帧的镜头，按键后面的轮廓跟着它走
  const order = g.p2.state === 'held' ? [g.p1, g.p2] : g.p1.state === 'held' ? [g.p2, g.p1] : (g.p2.state === 'action' || g.p1.state === 'hit' || g.p1.state === 'launched') ? [g.p1, g.p2] : [g.p2, g.p1];   // 被抓着抡的人画在前面
  for (const f of order) {
    const jx = UV && f !== UV && f.state !== 'idle' ? ultJolt(UV) : 0; if (jx) { ctx.save(); ctx.translate(jx, 0); }
    const cy = UV && f !== UV && UV.act.view.clipFoe ? UV.act.view.clipFoe(UV, ultK(UV)) : 0;   // 被栽进地里的人：地面以下不画
    if (cy) { ctx.save(); ctx.beginPath(); ctx.rect(-VX - 900, -4000, VW + 1800, 4000 + cy); ctx.clip(); renderFighter(ctx, f); ctx.restore(); } else renderFighter(ctx, f);
    if (jx) ctx.restore();
  }
  if (!UV) drawLive(ctx);   // 灼烧、感电（身上的火苗和电流）
  for (const e of g.ents) if (!e.under) e.draw(ctx);
  if (!UV) { fxDraw(ctx, 1); drawParts(ctx); }   // 平A / 跳跃 / 技能特效：人前面那层
  if (UV) ultLayer(ctx, UV, 'front', base);
  if (g.mode === 'fight') { if (!UV) drawMine(ctx); drawEmote(ctx, g.p1); drawEmote(ctx, g.p2); }
  ctx.restore();
  vfxPerf(); postFx(ctx, cv);
  drawImpact(ctx);
  if (!UV) drawScreenBlood(ctx);
  if (g.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${g.flash})`; ctx.fillRect(-VX, 0, VW, H); }
  if (g.mode !== 'demo' && !(UV && ultHideHud(UV))) drawHUD(ctx);   // 演出中收起血条，画面留给两个人
  if (g.cutin) { ultWarm(g.cutin.f.id); drawCutin(ctx); }
  if (g.react && g.react.t >= 0) drawReact(ctx);
  if (g.mode === 'fight') drawMessages(ctx);
  if (g.online && g.mode === 'fight' && NET.stall > 400) {
    ctx.save(); ctx.fillStyle = 'rgba(6,4,12,0.55)'; ctx.fillRect(-VX, H / 2 - 60, VW, 120);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f6efe2'; ctx.font = `900 40px ${FD}`;
    ctx.fillText('等待对手…', W / 2, H / 2 - 12);
    ctx.font = '500 18px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(NET.stall > 3000 ? '对方网络较慢，或者切到了后台' : '网络有点卡', W / 2, H / 2 + 30);
    ctx.restore();
  }
  if (g.vs && g.mode === 'fight') drawVs(ctx);
  if (g.mode === 'finale') drawFinale(ctx);
  PERF.draw(ctx, cv);
}
// 血条颜色：满血象牙金 → 半血琥珀 → 残血朱红（上、中、下三段渐变）
function hpColor(fr) { return fr > 0.5 ? ['#fff7df', '#ecd08e', '#b98a3e'] : fr > 0.25 ? ['#ffe2b0', '#f0a24a', '#b4601c'] : ['#ffb39e', '#e0473a', '#8e1c16']; }
// 带阴影的字（代替粗黑描边，更干净）
// 画一次存成小图，之后直接贴：手机上每帧重新算模糊阴影很费，血条上的字又几乎不变
const TXT = new Map();
function softText(ctx, t, x, y, fill, blur = 4, a = 0.85) {
  const m = ctx.getTransform(), s = Math.hypot(m.a, m.b) || 1, key = [t, ctx.font, fill, blur, a, ctx.textAlign, ctx.textBaseline, s.toFixed(3)].join('|'); let c = TXT.get(key);
  if (!c) {
    const w = ctx.measureText(t).width, h = (parseFloat((/([\d.]+)px/.exec(ctx.font) || [0, 20])[1]) || 20) * 1.7, pad = blur + 4, al = ctx.textAlign, cx = al === 'center' ? w / 2 : al === 'right' || al === 'end' ? w : 0;
    c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * s); c.height = Math.ceil((h + pad * 2) * s); c.ox = Math.round((cx + pad) * s); c.oy = Math.round((h / 2 + pad) * s);
    const q = c.getContext('2d'); q.setTransform(s, 0, 0, s, c.ox, c.oy); q.font = ctx.font; q.textAlign = al; q.textBaseline = ctx.textBaseline; q.shadowColor = `rgba(0,0,0,${a})`; q.shadowBlur = blur; q.shadowOffsetY = 1; q.fillStyle = fill; q.fillText(t, 0, 0);
    if (TXT.size > 160) TXT.clear(); TXT.set(key, c);
  }
  ctx.save(); if (Math.abs(m.b) < 1e-4 && m.a > 0 && m.d > 0) { ctx.setTransform(1, 0, 0, 1, Math.round(m.a * x + m.e), Math.round(m.d * y + m.f)); ctx.drawImage(c, -c.ox, -c.oy); } else ctx.drawImage(c, x - c.ox / s, y - c.oy / s, c.width / s, c.height / s); ctx.restore();
}
function drawHUD(ctx) {
  const g = game;
  for (const F of [g.p1, g.p2]) hudSide(ctx, F, F.side === 1);
  // 计时器：深色梯形牌子 + 黄铜细边
  const sec = Math.ceil(g.timer / 60), cx = W / 2;
  ctx.save();
  const plate = (o) => { ctx.beginPath(); ctx.moveTo(cx - 46 + o, 10 + o); ctx.lineTo(cx + 46 - o, 10 + o); ctx.lineTo(cx + 34 - o * 0.7, 84 - o); ctx.lineTo(cx - 34 + o * 0.7, 84 - o); ctx.closePath(); };
  const pg = ctx.createLinearGradient(0, 10, 0, 84); pg.addColorStop(0, 'rgba(26,21,28,0.94)'); pg.addColorStop(1, 'rgba(8,6,10,0.94)');
  plate(0); ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = 'rgba(201,165,102,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
  plate(4); ctx.strokeStyle = 'rgba(201,165,102,0.22)'; ctx.lineWidth = 1; ctx.stroke();
  const hurry = sec <= 10 && g.phase === 'fight' && !g.train;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `600 46px ${FN}`;
  if (hurry) { ctx.shadowColor = 'rgba(230,60,40,0.8)'; ctx.shadowBlur = FRAME % 30 < 15 ? 14 : 4; }
  ctx.fillStyle = hurry ? '#ff7a62' : '#f6efe2'; ctx.fillText(g.train ? '∞' : String(sec), cx, 46);
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  ctx.font = `900 13px ${FD}`; softText(ctx, g.train ? '训 练 场' : `第 ${g.round} 回 合`, cx, 100, '#d8bd88', 4, 0.9);
  if (g.train) drawTrainPanel(ctx, cx);
  if (g.online) { ctx.font = '500 12px sans-serif'; softText(ctx, `联机 · 延迟 ${Math.round(NET.rtt)}ms`, cx, 172, 'rgba(243,236,223,0.6)'); }
  // 回合胜点：小菱形
  if (!g.train) for (const F of [g.p1, g.p2]) for (let i = 0; i < 2; i++) {
    const x = cx + (F.side ? 1 : -1) * (58 + i * 16), y = 28, r = 5.5, won = i < F.wins;
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    ctx.fillStyle = won ? '#ead2a0' : 'rgba(10,8,12,0.75)'; ctx.fill();
    ctx.strokeStyle = won ? '#fff6df' : 'rgba(201,165,102,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (won) { ctx.save(); ctx.shadowColor = 'rgba(234,210,160,0.9)'; ctx.shadowBlur = 8; ctx.fill(); ctx.restore(); }
  }
  ctx.restore();
  // 连击：大号窄体数字 + 宋体「连击」+ 一道斜线
  if (g.comboPop && g.comboPop.n >= 2) {
    const cp = g.comboPop, k = Math.min(1, (70 - cp.t) / 6), left = cp.side === 0, x = left ? 150 : W - 150;
    const hot = cp.n >= 10 ? '#ff6a5a' : cp.n >= 6 ? '#ff9a4a' : '#ecd08e';
    ctx.save(); ctx.translate(x, 210); ctx.scale(1.4 - 0.4 * k, 1.4 - 0.4 * k); ctx.transform(1, 0, -0.12, 1, 0, 0);
    ctx.globalAlpha = Math.min(1, cp.t / 15); ctx.textBaseline = 'alphabetic';
    ctx.font = `600 78px ${FN}`; const nw = ctx.measureText(String(cp.n)).width;
    // 背后一块斜底牌：出招方的角色色，从数字往外淡出
    const att = g.p1.side === cp.side ? g.p1 : g.p2, pw = nw + 130 * Math.min(1, (70 - cp.t) / 8);
    const pg = ctx.createLinearGradient(-nw - 20, 0, -nw - 20 + pw, 0); pg.addColorStop(0, `rgba(${att.ch.rgb},0.75)`); pg.addColorStop(0.55, `rgba(${att.ch.rgb},0.28)`); pg.addColorStop(1, `rgba(${att.ch.rgb},0)`);
    ctx.fillStyle = pg; ctx.fillRect(-nw - 20, -50, pw, 74);
    ctx.fillStyle = 'rgba(8,6,10,0.55)'; ctx.fillRect(-nw - 20, -50, 4, 74);
    ctx.textAlign = 'right';
    ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(12,8,10,0.7)'; ctx.strokeText(cp.n, 6, 10);
    const gr = ctx.createLinearGradient(0, -48, 0, 10); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.55, '#f4e7c8'); gr.addColorStop(1, hot);
    ctx.fillStyle = gr; ctx.fillText(cp.n, 6, 10);
    ctx.textAlign = 'left'; ctx.font = `900 24px ${FD}`;
    ctx.lineWidth = 4; ctx.strokeText('连击', 12, 6); ctx.fillStyle = '#f6efe2'; ctx.fillText('连击', 12, 6);
    // 斜线
    const lg = ctx.createLinearGradient(-nw, 0, 70, 0); lg.addColorStop(0, 'rgba(201,165,102,0)'); lg.addColorStop(0.3, hot); lg.addColorStop(1, 'rgba(201,165,102,0)');
    ctx.fillStyle = lg; ctx.fillRect(-nw - 6, 18, nw + 84, 2);
    if (cp.dmg) {
      ctx.textAlign = 'center'; ctx.font = `600 20px ${FN}`; const dt = String(cp.dmg), dw = ctx.measureText(dt).width;
      ctx.font = `900 13px ${FD}`; const lw = ctx.measureText('伤害').width, x0 = 3 - (dw + lw + 6) / 2;
      ctx.textAlign = 'left'; ctx.lineWidth = 3;
      ctx.strokeText('伤害', x0, 40); ctx.fillStyle = 'rgba(243,236,223,0.75)'; ctx.fillText('伤害', x0, 40);
      ctx.font = `600 20px ${FN}`; ctx.strokeText(dt, x0 + lw + 6, 41); ctx.fillStyle = '#ead2a0'; ctx.fillText(dt, x0 + lw + 6, 41);
    }
    ctx.restore();
  }
  if (g.comboRate) {
    const cr = g.comboRate, n = cr.n, k = Math.min(1, (90 - cr.t) / 8), x = cr.side === 0 ? 150 : W - 150;
    const [txt, c1, c2] = n >= 10 ? ['无敌连段', '#fff4ea', '#ff5a4a'] : n >= 7 ? ['精彩绝伦', '#fffaf0', '#f0a24a'] : ['漂亮', '#fffaf0', '#d8bd88'];
    ctx.save(); ctx.translate(x, 290); ctx.scale(0.7 + 0.3 * easeBack(k), 0.7 + 0.3 * easeBack(k));
    ctx.globalAlpha = Math.min(1, cr.t / 18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // 背后一条淡墨横带
    const bw = 120 + txt.length * 26, bg = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    bg.addColorStop(0, 'rgba(8,6,10,0)'); bg.addColorStop(0.25, 'rgba(8,6,10,0.6)'); bg.addColorStop(0.75, 'rgba(8,6,10,0.6)'); bg.addColorStop(1, 'rgba(8,6,10,0)');
    ctx.fillStyle = bg; ctx.fillRect(-bw / 2, -26, bw, 66);
    ctx.font = `900 32px ${FD}`; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,8,10,0.75)'; ctx.strokeText(txt, 0, 0);
    const gr = ctx.createLinearGradient(0, -16, 0, 16); gr.addColorStop(0, c1); gr.addColorStop(1, c2); ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
    ctx.font = `600 15px ${FN}`; softText(ctx, `${n} HITS`, 0, 28, 'rgba(243,236,223,0.8)');
    ctx.restore();
  }
  if (!touchOn() && g.mode === 'fight') drawSkillBar(ctx, g.me);
}
// 血条下的状态：灼烧 / 感电 / 变身
function statusChips(F) {
  const out = [];
  if (F.ucd > 0) out.push(['奥义 ' + F.ultSec + 's', '#c9a566']);   // 奥义冷却：两边都看得到
  if (F.burn > 0) out.push(['灼烧 ×' + F.burn, '#ff7a2a']);
  if (F.shock > 0) out.push(['感电 ×' + F.shock, '#ffd23a']);
  if (F.paraT > 0) out.push(['麻痹', '#9fe6ff']);
  if (F.mark > 0) out.push(['影痕 ×' + F.mark, '#b48cff']);
  if (F.maskT > 0) out.push(['口罩 ' + Math.ceil(F.maskT / 60) + 's', '#b48cff']);
  if (F.boxT > 0) out.push(['拳王 ' + Math.ceil(F.boxT / 60) + 's', '#ff6a4a']);
  if (F.bulkT > 0) out.push(['爆衣 ' + Math.ceil(F.bulkT / 60) + 's', '#ffb36b']);
  return out;
}
// 血条旁的头像：斜切的方框（格斗游戏常见的头像牌），画一次存成贴图
const AVATAR = {};
// 斜切头像框的形状：左上、右下切角，整体往右斜
function avatarPath(x, o = 0) {
  const L = -44 + o, R = 44 - o, T = -42 + o, B = 42 - o, c = 12 - o * 0.5, s = 8;
  x.beginPath(); x.moveTo(L + c + s, T); x.lineTo(R + s, T); x.lineTo(R - s * 0.2, B - c); x.lineTo(R - c - s, B); x.lineTo(L - s, B); x.lineTo(L + s * 0.2, T + c); x.closePath();
}
function hudAvatar(ch, right) {
  const key = ch.head + (right ? 'R' : 'L') + K;
  if (AVATAR[key]) return AVATAR[key];
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = Math.ceil(104 * K); x.setTransform(K, 0, 0, K, 52 * K, 52 * K);
  // 底：角色色从下往上淡出 + 深色
  avatarPath(x); x.fillStyle = '#0e0b11'; x.fill();
  const bg = x.createLinearGradient(0, 42, 0, -42); bg.addColorStop(0, `rgba(${ch.rgb},0.75)`); bg.addColorStop(0.6, `rgba(${ch.rgb},0.12)`); bg.addColorStop(1, 'rgba(0,0,0,0)');
  avatarPath(x); x.fillStyle = bg; x.fill();
  // 斜向细纹
  x.save(); avatarPath(x); x.clip(); x.strokeStyle = 'rgba(255,255,255,0.05)'; x.lineWidth = 1;
  for (let i = -100; i < 100; i += 7) { x.beginPath(); x.moveTo(i, 50); x.lineTo(i + 60, -50); x.stroke(); }
  const im = IMG[ch.head];
  if (!im) { x.restore(); return c; }   // 图还没加载好就先不缓存
  const h = 92, w = im.width / im.height * h; x.save(); if (right) x.scale(-1, 1); x.drawImage(im, -w / 2 + (right ? -2 : 2), -h / 2 + 8, w, h); x.restore();
  const vg = x.createLinearGradient(0, 20, 0, 44); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = vg; x.fillRect(-60, 20, 120, 30);
  x.restore();
  // 边框：外黄铜细线、内角色色
  avatarPath(x); x.strokeStyle = 'rgba(234,210,160,0.9)'; x.lineWidth = 1.5; x.stroke();
  avatarPath(x, 3.5); x.strokeStyle = ch.col; x.lineWidth = 1.5; x.stroke();
  // 左下角色色小三角
  x.fillStyle = ch.col; x.beginPath(); x.moveTo(-52, 42); x.lineTo(-30, 42); x.lineTo(-48, 26); x.closePath(); x.fill();
  return (AVATAR[key] = c);
}
// 训练场数据牌：这一套连击几下、打了多少、上一下多少、最高一套多少
function drawTrainPanel(ctx, cx) {
  const t = game.train, y = 166, w = 372, h = 46;   // 放在暂停键下面
  ctx.save();
  ctx.beginPath(); ctx.moveTo(cx - w / 2 + 10, y); ctx.lineTo(cx + w / 2, y); ctx.lineTo(cx + w / 2 - 10, y + h); ctx.lineTo(cx - w / 2, y + h); ctx.closePath();
  ctx.fillStyle = 'rgba(10,8,12,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(201,165,102,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  const cols = [['连击', t.hits], ['本套伤害', t.dmg], ['上一下', t.last], ['最高一套', t.best]], cw = w / cols.length;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  cols.forEach(([k, v], i) => {
    const x = cx - w / 2 + cw * (i + 0.5);
    if (i) { ctx.fillStyle = 'rgba(201,165,102,0.25)'; ctx.fillRect(cx - w / 2 + cw * i, y + 9, 1, h - 18); }
    ctx.font = `600 21px ${FN}`; ctx.fillStyle = i === 3 ? '#ecd08e' : '#f6efe2'; ctx.fillText(String(v), x, y + 17);
    ctx.font = `900 10px ${FD}`; ctx.fillStyle = 'rgba(216,189,136,0.8)'; ctx.fillText(k, x, y + 36);
  });
  ctx.font = '500 11px sans-serif'; ctx.fillStyle = 'rgba(243,236,223,0.55)';
  ctx.fillText(touchOn() ? '点暂停键改假人和训练设置' : 'R 重置位置 · P 训练设置', cx, y + h + 14);
  ctx.restore();
}
// 奥义就绪那块牌子外面的一圈光：模糊只算一次，之后只改浓淡
const UPG = {};
function ultPlateGlow(rgb, w, h) {
  const k = rgb + K; if (UPG[k]) return UPG[k]; const c = document.createElement('canvas'), x = c.getContext('2d'); c.w = w + 58; c.h = h + 52; c.width = Math.ceil(c.w * K); c.height = Math.ceil(c.h * K); x.setTransform(K, 0, 0, K, 26 * K, 26 * K);
  x.shadowColor = `rgba(${rgb},0.95)`; x.shadowBlur = 14 * K; x.fillStyle = `rgb(${rgb})`; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(6, 0); x.lineTo(w + 6, 0); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill(); } return (UPG[k] = c);
}
function hudSide(ctx, F, right) {
  ctx.save();
  if (right) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  const ch = F.ch;
  // 头像
  ctx.save(); ctx.translate(60, 56);
  ctx.drawImage(hudAvatar(ch, right), -52, -52, 104, 104);
  if (F.hp <= 0) { ctx.globalAlpha = 0.6; avatarPath(ctx); ctx.fillStyle = '#000'; ctx.fill(); }
  ctx.restore();
  // 血条：斜切的深色底槽 + 三段渐变 + 黄铜细边
  const x = 122, y = 22, w = 436, h = 26, sk = 12;
  const para = (x0, ww, yy = y, hh = h) => { ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + ww, yy); ctx.lineTo(x0 + ww - sk * hh / h, yy + hh); ctx.lineTo(x0 - sk * hh / h, yy + hh); ctx.closePath(); };
  // 底槽后面一条角色色的斜带，从头像那边伸出来
  const ag = ctx.createLinearGradient(x - 20, 0, x + w * 0.7, 0); ag.addColorStop(0, `rgba(${ch.rgb},0.85)`); ag.addColorStop(1, `rgba(${ch.rgb},0)`);
  ctx.fillStyle = ag; para(x - 14, w * 0.7, y + h + 4, 4); ctx.fill();
  para(x - 5, w + 10, y - 4, h + 8); ctx.fillStyle = 'rgba(8,6,10,0.84)'; ctx.fill();
  ctx.strokeStyle = 'rgba(201,165,102,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  const fr = F.hp / F.maxHp, gf = F.hpGhost / F.maxHp;
  // 从靠近中间的一侧开始减少
  ctx.save(); para(x, w); ctx.clip();
  const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, 'rgba(255,255,255,0.07)'); bg.addColorStop(1, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = bg; ctx.fillRect(x - sk, y, w + sk, h);
  const gg = ctx.createLinearGradient(0, y, 0, y + h); gg.addColorStop(0, '#d8473a'); gg.addColorStop(1, '#7a1612');
  ctx.fillStyle = gg; ctx.fillRect(x - sk, y, (w + sk) * gf, h);
  // 刚挨打：掉血那一截先闪白再变红
  const fl = F.hurtT > 37 ? (F.hurtT - 37) / 8 : 0;
  if (fl > 0 && gf > fr) { ctx.fillStyle = `rgba(255,250,240,${0.85 * fl})`; ctx.fillRect(x - sk + (w + sk) * fr, y, (w + sk) * (gf - fr), h); }
  const [c1, c2, c3] = hpColor(fr); const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c1); gr.addColorStop(0.45, c2); gr.addColorStop(1, c3);
  const fw = (w + sk) * fr;
  ctx.fillStyle = gr; ctx.fillRect(x - sk, y, fw, h);
  // 慢慢扫过的一道斜光
  const sx = x - sk + ((FRAME * 3) % (w + 300)) - 150;
  if (sx < x - sk + fw) { const sg = ctx.createLinearGradient(sx, 0, sx + 60, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.28)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.save(); ctx.beginPath(); ctx.rect(x - sk, y, fw, h); ctx.clip(); ctx.transform(1, 0, -0.5, 1, 0, 0); ctx.fillRect(sx + 18, y, 60, h); ctx.restore(); }
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x - sk, y + 2, fw, 1.5);   // 上沿高光
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x - sk, y + h - 5, fw, 5);        // 下沿压暗
  if (fw > 2) { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(x - sk + fw - 2, y, 2, h); }   // 血量端头一条亮线
  ctx.fillStyle = 'rgba(8,6,10,0.35)'; for (let i = 1; i < 10; i++) ctx.fillRect(x - sk + (w + sk) * i / 10, y + (i % 5 ? h * 0.55 : 0), 1, i % 5 ? h * 0.45 : h);   // 刻度
  ctx.restore();
  const danger = fr < 0.25 && F.hp > 0;
  para(x, w); ctx.strokeStyle = danger && FRAME % 40 < 20 ? '#ff6a52' : 'rgba(234,210,160,0.9)'; ctx.lineWidth = danger ? 2.5 : 1.5; ctx.stroke();
  // 名字铭牌：斜切深底 + 角色色竖条
  const ny = 60, nh = 24, nwid = 150;
  ctx.beginPath(); ctx.moveTo(x - 10, ny); ctx.lineTo(x + nwid, ny); ctx.lineTo(x + nwid - 8, ny + nh); ctx.lineTo(x - 18, ny + nh); ctx.closePath();
  const pg = ctx.createLinearGradient(x, 0, x + nwid, 0); pg.addColorStop(0, 'rgba(8,6,10,0.85)'); pg.addColorStop(1, 'rgba(8,6,10,0.35)'); ctx.fillStyle = pg; ctx.fill();
  ctx.fillStyle = ch.col; ctx.beginPath(); ctx.moveTo(x - 10, ny); ctx.lineTo(x - 5, ny); ctx.lineTo(x - 13, ny + nh); ctx.lineTo(x - 18, ny + nh); ctx.closePath(); ctx.fill();
  // 气条：细长槽，四格，放在铭牌右边
  const ey = 66, ew = 220, eh = 10, ex = x + nwid + 6;
  const ep = (x0, ww, yy, hh) => { ctx.beginPath(); ctx.moveTo(x0 + 4, yy); ctx.lineTo(x0 + ww + 4, yy); ctx.lineTo(x0 + ww, yy + hh); ctx.lineTo(x0, yy + hh); ctx.closePath(); };
  ep(ex - 3, ew + 6, ey - 3, eh + 6); ctx.fillStyle = 'rgba(8,6,10,0.84)'; ctx.fill(); ctx.strokeStyle = 'rgba(243,236,223,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  const full = F.ultOk;
  const eg = ctx.createLinearGradient(ex, 0, ex + ew, 0); eg.addColorStop(0, `rgba(${ch.rgb},0.7)`); eg.addColorStop(1, full ? '#fff1d0' : ch.col);
  ctx.save(); ep(ex, ew, ey, eh); ctx.clip();
  ctx.globalAlpha = full ? 0.85 + 0.15 * Math.sin(FRAME * 0.2) : 1;
  ctx.fillStyle = eg; ctx.fillRect(ex, ey, (ew + 4) * F.en / 100, eh);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(ex, ey + 1, (ew + 4) * F.en / 100, 1);
  if (full) { ctx.globalCompositeOperation = 'lighter'; const sx2 = ex + ((FRAME * 6) % ew), sg = ctx.createLinearGradient(sx2, 0, sx2 + 40, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(sx2, ey, 40, eh); ctx.globalCompositeOperation = 'source-over'; }
  if (F.enGT > 0 && F.enG > F.en) {   // 奥义打空：掉下去的那一截先亮一下，再暗下去往左收掉
    const q = F.enGT / 50, x0 = ex + (ew + 4) * F.en / 100, ww = (ew + 4) * (F.enG - F.en) / 100 * Math.min(1, q * 2); ctx.fillStyle = q > 0.84 ? 'rgba(255,246,223,0.95)' : `rgba(216,67,46,${0.25 + 0.65 * q})`; ctx.fillRect(x0, ey, ww, eh);
  }
  ctx.fillStyle = 'rgba(8,6,10,0.75)'; for (let i = 1; i < 4; i++) ctx.fillRect(ex + ew * i / 4 - 1, ey, 2, eh);
  ctx.restore();
  ctx.fillStyle = full ? '#fff6df' : '#c9a566'; ctx.fillRect(ex + ew * ULT_COST / 100 - 1, ey - 4, 2, eh + 8);   // 奥义线
  // 奥义就绪：气条尾巴上一块斜牌
  if (full) {
    const bx = ex + ew + 12, bw2 = 62;
    ctx.save(); { const gl = ultPlateGlow(ch.rgb, bw2, eh + 10), q = 0.72 + 0.28 * Math.sin(FRAME * 0.2); ctx.globalAlpha = q; ctx.drawImage(gl, bx - 26, ey - 5 - 26, gl.w, gl.h); ctx.globalAlpha = 1; }
    ctx.beginPath(); ctx.moveTo(bx + 6, ey - 5); ctx.lineTo(bx + bw2 + 6, ey - 5); ctx.lineTo(bx + bw2, ey + eh + 5); ctx.lineTo(bx, ey + eh + 5); ctx.closePath();
    const bg2 = ctx.createLinearGradient(0, ey - 5, 0, ey + eh + 5); bg2.addColorStop(0, '#fff1d0'); bg2.addColorStop(1, ch.col); ctx.fillStyle = bg2; ctx.fill(); ctx.restore();
  }
  ctx.restore();
  // 文字（不镜像）
  ctx.save(); ctx.textBaseline = 'middle';
  const tx = right ? W - x + 2 : x - 2;
  ctx.textAlign = right ? 'right' : 'left';
  const tag = game.online ? (F === game.me ? '你' : '对手') : (F.isAI ? (game.train ? '假人' : '电脑') : '玩家');
  const nm = `${F.name}`;
  ctx.font = `900 18px ${FD}`; softText(ctx, nm, tx, ny + nh / 2 + 1, '#f6efe2', 4, 0.9);
  const nw = ctx.measureText(nm).width;
  const mine = !(game.online ? F !== game.me : F.isAI);
  ctx.font = '600 11px sans-serif'; softText(ctx, tag, right ? tx - nw - 8 : tx + nw + 8, ny + nh / 2 + 2, mine ? '#ead2a0' : 'rgba(243,236,223,0.5)');
  if (full) { ctx.font = `900 13px ${FD}`; ctx.textAlign = 'center'; ctx.fillStyle = '#2a1208'; ctx.fillText('奥义', right ? W - (ex + ew + 12 + 34) : ex + ew + 12 + 34, ey + eh / 2 + 1); }
  else { ctx.font = `600 14px ${FN}`; ctx.textAlign = right ? 'right' : 'left'; softText(ctx, String(Math.floor(F.en)), right ? W - (ex + ew + 12) : ex + ew + 12, ey + eh / 2 + 1, F.enGT > 0 ? '#ff8a72' : 'rgba(243,236,223,0.7)'); }
  // 状态标签：深底 + 左边一道色条
  let cx = right ? W - x + 10 : x - 10;
  ctx.font = '600 12px sans-serif';
  for (const [t, c] of statusChips(F)) {
    const w = ctx.measureText(t).width + 16, x0 = right ? cx - w : cx;
    ctx.fillStyle = 'rgba(10,8,12,0.8)'; ctx.fillRect(x0, 92, w, 19);
    ctx.fillStyle = c; ctx.fillRect(right ? x0 + w - 2.5 : x0, 92, 2.5, 19);
    ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.fillText(t, x0 + w / 2 + (right ? -1 : 1), 102);
    cx += right ? -(w + 5) : w + 5;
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
  const bw = 132, bh = 40, gap = 10, sk = 8, total = keys.length * bw + (keys.length - 1) * gap, x0 = W / 2 - total / 2, y = H - 62;
  const plate = (x) => { ctx.beginPath(); ctx.moveTo(x + sk, y); ctx.lineTo(x + bw, y); ctx.lineTo(x + bw - sk, y + bh); ctx.lineTo(x, y + bh); ctx.closePath(); };
  ctx.save(); ctx.textBaseline = 'middle';
  keys.forEach(([k, key], i) => {
    const x = x0 + i * (bw + gap), sk2 = slotSkill(F, k);
    if (!sk2) { plate(x); ctx.fillStyle = 'rgba(8,6,10,0.4)'; ctx.fill(); ctx.fillStyle = 'rgba(243,236,223,0.25)'; ctx.font = '500 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('空中不可用', x + bw / 2, y + bh / 2); return; }
    const uc = k === 'ult' && F.ucd ? F.ultSec : 0, cd = k === 'ult' ? uc * 60 / ULT_RULE.cd || 0 : F.cd[sk2.cdKey || k] / sk2.cd, ok = F.en >= sk2.cost && cd <= 0;
    plate(x); ctx.fillStyle = k[0] === 'd' || k === 'a2' ? 'rgba(34,16,22,0.82)' : 'rgba(10,8,13,0.76)'; ctx.fill();
    ctx.strokeStyle = ok ? 'rgba(234,210,160,0.7)' : 'rgba(243,236,223,0.14)'; ctx.lineWidth = 1; ctx.stroke();
    if (ok) { ctx.fillStyle = F.ch.col; ctx.fillRect(x + sk * 0.5, y + bh - 2, bw - sk * 1.5, 2); }
    if (cd > 0) { ctx.save(); plate(x); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x, y, bw * cd, bh); ctx.restore(); }
    ctx.textAlign = 'left';
    ctx.font = key.length > 2 ? `600 12px ${FN}` : `600 15px ${FN}`; ctx.fillStyle = ok ? '#ead2a0' : 'rgba(234,210,160,0.35)';
    if (/[^\x00-\x7f]/.test(key)) ctx.font = `900 12px ${FD}`;
    ctx.fillText(key, x + 14, y + bh / 2 + 1);
    ctx.font = `900 15px ${FD}`; ctx.textAlign = 'right'; ctx.fillStyle = ok ? '#f6efe2' : 'rgba(243,236,223,0.4)'; ctx.fillText(sk2.short, x + bw - 14, y + 14);
    ctx.font = `600 11px ${FN}`; ctx.fillStyle = ok ? 'rgba(234,210,160,0.9)' : 'rgba(234,210,160,0.35)'; ctx.fillText(uc ? uc + ' 秒' : sk2.cost + ' 气', x + bw - 16, y + 30);
  });
  ctx.font = '500 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(243,236,223,0.45)';
  ctx.fillText('A/D 移动 · W/K 跳 · S 防御(刚好挡住=完美防御) · J 普攻 · L 冲刺/替身术 · 按住S+U/I/O 进阶技 · 空中 I 空中技 · P ' + (game.online ? '菜单' : '暂停'), W / 2, H - 10);
  ctx.restore();
}
function bigText(ctx, text, y, size, c1, c2, scale = 1, alpha = 1, t = 99, slash = '#c9a566') {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(W / 2, y);
  // 刀光：两道斜线从两边扫进来，横穿字幕（不随字缩放，铺满视野）
  const sk = Math.min(1, t / 10), sw = VW * 0.62;
  if (sk > 0) {
    ctx.save(); ctx.rotate(-0.06);
    for (const [dir, dy, th, col] of [[1, -size * 0.7, 3, slash], [-1, size * 0.72, 2, 'rgba(243,236,223,0.8)']]) {
      const x1 = dir * (sw * (1 - easeOut(sk)) * 1.6) - sw, lg = ctx.createLinearGradient(x1, 0, x1 + sw * 2, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, col); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(x1, dy - th / 2, sw * 2, th);
    }
    ctx.restore();
  }
  ctx.scale(scale, scale);
  const latin = !/[^\x00-\x7f]/.test(text);
  ctx.font = latin ? `italic 600 ${size * 1.1}px ${FN}` : `900 ${size}px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // 背后一条淡墨横带，字压在上面
  const bw = ctx.measureText(text).width + size * 3, bg = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  bg.addColorStop(0, 'rgba(6,4,8,0)'); bg.addColorStop(0.3, 'rgba(6,4,8,0.55)'); bg.addColorStop(0.7, 'rgba(6,4,8,0.55)'); bg.addColorStop(1, 'rgba(6,4,8,0)');
  ctx.fillStyle = bg; ctx.fillRect(-bw / 2, -size * 0.62, bw, size * 1.24);
  ctx.fillStyle = 'rgba(201,165,102,0.6)'; ctx.fillRect(-bw * 0.3, -size * 0.62, bw * 0.6, 1); ctx.fillRect(-bw * 0.3, size * 0.62 - 1, bw * 0.6, 1);
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.07; ctx.strokeStyle = 'rgba(14,8,8,0.85)';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = size * 0.25; ctx.shadowOffsetY = size * 0.04;
  ctx.strokeText(text, 0, 0); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, '#fffdf6'); g.addColorStop(0.48, c1); g.addColorStop(0.52, c2); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillText(text, 0, 0);
  // 一道光从左扫到右（只在字上）
  if (t < 40) {
    const lx = -bw / 2 + bw * (t / 40), lg = ctx.createLinearGradient(lx - 50, 0, lx + 50, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.65)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lg; ctx.fillText(text, 0, 0);
  }
  ctx.restore();
}
function drawMessages(ctx) {
  const g = game, t = g.phaseT;
  if (g.phase === 'intro') {
    if (t < 58) {
      const last = g.p1.wins === 1 && g.p2.wins === 1;
      bigText(ctx, last ? '决 胜 局' : `第 ${g.round} 回合`, H / 2 - 40, 84, '#f4e7c8', '#c99b55', Math.max(1, 1.8 - t * 0.08), Math.min(1, (58 - t) / 8), t);
    } else bigText(ctx, '开 战', H / 2 - 40, 120, '#ffe9d6', '#d8432e', Math.max(1, 2 - (t - 58) * 0.15), 1, t - 58, '#d8432e');
  } else if (g.phase === 'ko' || g.phase === 'timeup') {
    if (t < 120) bigText(ctx, g.phase === 'ko' ? 'K.O.' : '时间到', H / 2 - 50, 140, '#ffe9d6', '#d23a2a', Math.max(1, 2.2 - t * 0.12), 1, t, '#d23a2a');
    else {
      const w = g.koWinner;
      bigText(ctx, w ? `${whoName(w)} 胜!` : '平 局', H / 2 - 50, 96, '#f4e7c8', w ? w.ch.col : '#9aa3ad', Math.max(1, 1.6 - (t - 120) * 0.08), 1, t - 120, w ? w.ch.col : '#c9a566');
    }
  }
}
// ================= 主循环 =================
let lastT = performance.now(), acc = 0, needDraw = true;
const LOOPN = { steps: 0, draws: 0 };   // 测试用：主循环一共走了几步、画了几次
const STEP = 1000 / 60;
// 屏幕刷新间隔和 1/60 秒（或它的一半、两倍…）只差不到 1 毫秒时，就当正好是。
// 不这样的话，每帧时间 16.6 / 16.8 毫秒来回抖，会时不时一帧走 0 步、下一帧走 2 步，看起来就是“顿一下”。
// 只影响本机什么时候推进下一帧，每一帧算的东西不变，联机两边照样一致。
function snapDt(dt) {
  for (let m = 1; m <= 8; m++) { const t = STEP * m / 2; if (Math.abs(dt - t) < 1) return t; }
  return dt;
}
function loop(now) {
  requestAnimationFrame(loop);
  if (game.manual) { lastT = now; render(); return; }
  let dt = snapDt(now - lastT); lastT = now;
  let stepped;
  if (game.online && game.mode === 'fight') stepped = netFrames(dt, now);
  else {
    if (dt > 250) dt = 250;
    acc += dt; let n = 0;
    while (acc >= STEP && n < 5) { tick(); acc -= STEP; n++; }
    if (n >= 5) acc = 0;
    stepped = n > 0; LOOPN.steps += n;
  }
  netPump(now);
  if (RES.pending) { RES.pending = false; fit(); VFX2.lastT = performance.now(); }
  // 90 / 120 Hz 的手机一秒会叫 90 / 120 次，但对战一秒只走 60 帧：没走新的一帧就不重画（画出来也一模一样），
  // 省一半的活，手机不容易过热降频，也不会因为多画一遍挤掉下一帧
  if (!stepped && !needDraw) return;
  const force = needDraw; needDraw = false; LOOPN.draws++;
  doorLoop();   // 开场的铁门（只有刚打开网页那一次）：先定好镜头推到哪，后面的主页跟着画
  if (selOpen()) { drawSelect(); return; }   // 选人页把后面全盖住了，不用再画对战
  if (game.mode === 'home') { if (DR.shut) doorPrep(); else drawHome(force); return; }   // 铁门还关着：只在后面把主页的图备好
  updateTouchCd(); updateEmoCd(); updateCine();
  render(); updateBehind();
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
  doorFit();
  needDraw = true;   // 改了画布大小，画面被清空了，下一帧一定要画
  if (stickEl) placeTouch();   // 屏幕宽窄变了：拖出屏幕外的按键拉回来
}
function show(id) {
  for (const s of document.querySelectorAll('.scr')) s.classList.toggle('show', s.id === id);
  if (id === 'scrTitle') hmNames(); else document.querySelector('#scrTitle .logo').style.animation = '';   // 开场时标题是从门上飞过来的，不用再砸一次；离开过主页才恢复
  updateTouch();
}
function hideAll() { for (const s of document.querySelectorAll('.scr')) s.classList.remove('show'); updateTouch(); }

const TB = [
  { id: 'down', lab: '防御', held: 'down', side: 'L', x: 13.85, y: 22.2, d: 9 },   // 摇杆正上方，留一点空隙
  { id: 'atk', lab: '攻击', act: 'atk', side: 'R', x: 9, y: 9, d: 11.5 },
  { id: 'jump', lab: '跳跃', act: 'jump', side: 'R', x: 22.5, y: 5.8, d: 8.5 },
  { id: 'dash', lab: '替身', act: 'dash', side: 'R', x: 5.8, y: 22.5, d: 8.5 },   // 平时是冲刺，被连打时是替身术
  { id: 's1', lab: '', act: 's1', side: 'R', x: 21, y: 16.8, d: 8 },
  { id: 's2', lab: '', act: 's2', side: 'R', x: 15.8, y: 25.5, d: 8 },
  { id: 's3', lab: '', act: 's3', side: 'R', x: 31, y: 12, d: 8 },
  { id: 'ult', lab: '奥义', act: 'ult', side: 'R', x: 27, y: 25, d: 9 }
];
const TBEL = {};
function buildTouch() {
  buildStick();
  for (const b of TB) {
    const el = document.createElement('div');
    el.className = 'tb tb-' + b.id; el.dataset.id = b.id;   // 位置和大小在 placeTouch 里按玩家自己的布局摆
    // 图案在上、一行小字在下（技能键是招式名 + 气量）；左右键只有箭头。技能键 / 奥义键的图案按角色和当前招式在 updateTouchCd 里换
    const arrow = b.id === 'left' || b.id === 'right';
    el.innerHTML = `<span class="cdv"></span>${b.id === 'ult' ? '<span class="ring"></span>' : ''}<span class="ic">${icoSvg(b.id)}</span>`
      + (arrow ? '' : `<span class="lb"><b>${b.lab}</b><i></i></span>`);
    const down = e => {
      e.preventDefault(); if (LE.on) return; AU.init();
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
      const gl = document.createElement('div'); gl.className = 'tglow'; TBEL.glow = gl;
      touchEl.appendChild(gl);
    }
  }
  placeTouch();
}
// 按键摆放：默认位置 + 玩家在设置里拖过的偏移 / 调过的大小（SETTINGS.layout，单位都是 --u）
// 左边的键量到屏幕左边、右边的键量到屏幕右边，所以换了屏幕宽窄也还在同一角落；拖出屏幕外的会被拉回来
function layoutOf(id) {
  const L = SETTINGS.layout && SETTINGS.layout[id];
  return { dx: L && isFinite(L.dx) ? +L.dx : 0, dy: L && isFinite(L.dy) ? +L.dy : 0, s: L && isFinite(L.s) ? clamp(+L.s, 0.6, 1.6) : 1 };
}
function touchSlots() { return TB.concat([{ id: 'stick', side: 'L', x: STICK.x, y: STICK.y, d: STICK.d }]); }
function placeOne(b) {
  const el = b.id === 'stick' ? stickEl : TBEL[b.id]; if (!el) return;
  const L = layoutOf(b.id), d = b.d * L.s, SW = 100 * VW / W, SH = 100 * H / W;
  const cx = clamp(b.x + (b.side === 'L' ? L.dx : -L.dx), d / 2, SW - d / 2), cy = clamp(b.y - L.dy, d / 2, SH - d / 2);
  TBPOS[b.id] = { x: (b.side === 'L' ? cx : SW - cx) * W / 100, y: H - cy * W / 100, r: d * W / 200 };   // 给 07g_behind.js：按键在画面上的位置
  el.style.left = el.style.right = '';
  el.style[b.side === 'L' ? 'left' : 'right'] = `calc(var(--u) * ${(cx - d / 2).toFixed(2)})`;
  el.style.bottom = `calc(var(--u) * ${(cy - d / 2).toFixed(2)})`;
  el.style.setProperty('--d', d.toFixed(2)); el.style.setProperty('--s', L.s.toFixed(2));
  if (b.id === 'stick') el.style.width = el.style.height = `calc(var(--u) * ${d.toFixed(2)})`;
  if (b.id === 'ult' && TBEL.glow) { const g = TBEL.glow; g.style.width = g.style.height = `calc(var(--u) * ${d.toFixed(2)})`; g.style.right = el.style.right; g.style.bottom = el.style.bottom; }
}
function placeTouch() { for (const b of touchSlots()) placeOne(b); }
// 左手摇杆：按住往左 / 右推就走，松手回中。只看左右（防御还是旁边的「防御」键）
// 中间一小圈不算（防手指轻微晃动就走动）；推过这一圈才算按住方向。摇杆只改 TOUCH.left / right，和以前的左右键一样走按键
const STICK = { x: 13.85, y: 9.2, d: 15, dead: 0.28 };
let stickEl = null;
function buildStick() {
  const el = document.createElement('div'); el.className = 'tstick'; el.dataset.id = 'stick';
  el.innerHTML = `<span class="ar l">${icoSvg('left')}</span><span class="ar r">${icoSvg('right')}</span><span class="knob"></span>`;
  const knob = el.querySelector('.knob');
  let id = null;
  const move = e => {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    // 手机竖着拿时整个游戏转了 90°：屏幕往下 = 游戏里往右
    let dx = ROT ? e.clientY - cy : e.clientX - cx, dy = ROT ? cx - e.clientX : e.clientY - cy;
    const len = Math.hypot(dx, dy), lim = R * 0.5; if (len > lim) { dx *= lim / len; dy *= lim / len; }
    const k = dx / lim;
    TOUCH.left = k < -STICK.dead; TOUCH.right = k > STICK.dead;
    knob.style.transform = `translate(${(dx / (R * 0.88) * 100).toFixed(1)}%, ${(dy / (R * 0.88) * 100).toFixed(1)}%)`;   // 百分比按摇杆头自己的大小（底座的 44%）算
    el.classList.toggle('l', TOUCH.left); el.classList.toggle('r', TOUCH.right);
  };
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); if (LE.on) return; AU.init(); id = e.pointerId;
    try { el.setPointerCapture(id); } catch (er) { /* ignore */ }
    el.classList.add('on'); move(e);
  });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  const up = e => { if (e && e.pointerId !== undefined && e.pointerId !== id) return; id = null; stickReset(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  touchEl.appendChild(el); stickEl = el;
}
function stickReset() {
  TOUCH.left = TOUCH.right = false;
  if (!stickEl) return;
  stickEl.classList.remove('on', 'l', 'r'); stickEl.querySelector('.knob').style.transform = '';
}
function pressLocal(a) { if (game.online) netPress(a); else { P1IN.down = KB.down || TOUCH.down; P1IN.press(a); } }
function updateTouch() {
  const menu = $('scrPause').classList.contains('show') || $('scrSettings').classList.contains('show') || LE.on;
  const vis = touchOn() && game.mode === 'fight' && !game.paused && !menu && !game.vs;
  touchEl.classList.toggle('show', vis || LE.on); touchEl.classList.toggle('edit', LE.on);
  $('btnPause').classList.toggle('show', game.mode === 'fight' && !game.paused && !menu && !game.vs);
  $('btnFullF').classList.toggle('show', game.mode === 'fight' && !game.paused && !menu && !game.vs && canFull() && !isFull());
  const emoOk = game.mode === 'fight' && !game.paused && !menu && !game.vs;
  $('btnEmo').classList.toggle('show', emoOk);
  if (!emoOk) emoPanel(false);
  if (!vis) { TOUCH.down = false; stickReset(); }
  if (game.me && game.mode === 'fight') {
    TBEL.ult.querySelector('i').textContent = String(ULT_COST);
    touchEl.style.setProperty('--c', game.me.ch.col);
    for (const k in lastCd) delete lastCd[k];
  }
}
const lastCd = {};
// 奥义眼睛条 / 照片 / 整段奥义 / 受击画面 / K.O. 之后：触屏按键、暂停、表情全部淡出，别盖住演出；演出一完马上淡回来（纯界面，只读对战状态）
let cineOn = false;
function updateCine() {
  const g = game, UV = ultView(), on = g.mode === 'fight' && !LE.on && !!(g.cutin || (g.react && g.react.t >= 0) || (UV && ultHideHud(UV)) || ((g.phase === 'ko' || g.phase === 'timeup') && g.phaseT > 20));
  if (on === cineOn) return; cineOn = on; rootEl.classList.toggle('cine', on);
}
// 触屏技能键：按住「防」时显示进阶技，空中显示空中技
function updateTouchCd() {
  if (!touchEl.classList.contains('show') || !game.me) return;
  const F = game.me, slots = skillSlots(F, TOUCH.down || KB.down);
  ['s1', 's2', 's3', 'ult'].forEach((b, i) => {
    const k = b === 'ult' ? 'ult' : slots[i], sk = slotSkill(F, k);
    const uc = k === 'ult' && F.ucd ? F.ultSec : 0, cd = !sk ? 0 : k === 'ult' ? uc * 60 / ULT_RULE.cd || 0 : F.cd[sk.cdKey || k] / sk.cd, lo = !sk || F.en < sk.cost || uc > 0;
    const key = F.id + (sk ? sk.short : '-') + Math.round(cd * 100) + (lo ? 'l' : 'h') + uc;
    if (lastCd[b] === key) return; lastCd[b] = key;
    const el = TBEL[b];
    const ic = b === 'ult' ? 'ult' + F.id : sk ? F.id + '_' + F.skillOf(k)[0] : '';
    el.querySelector('.ic').innerHTML = icoSvg(ic);
    if (b !== 'ult') { el.querySelector('b').textContent = sk ? sk.short : '—'; el.querySelector('i').textContent = sk ? sk.cost : ''; el.classList.toggle('adv', !!k && k !== b); } else { el.querySelector('i').textContent = uc ? uc + 's' : String(ULT_COST); el.classList.toggle('cool', uc > 0); }
    el.style.setProperty('--p', (cd * 100).toFixed(0));
    el.classList.toggle('lo', lo);
    el.classList.toggle('ready', (b === 'ult' || k === 's1' && F.skillOf(k)[0] === 's1w') && !lo);   // 隔空斩打中后：U 键亮起来，可以再按一次走过去
  });
}

// 选人页的卡片和招式栏在 07f_select.js
// 选人页有两种用法：人机对战、训练场（训练场把「电脑难度」换成「假人」选项）
let SEL_TRAIN = false;
const foeKey = () => SEL_TRAIN ? 'foeT' : 'foe';
function openSelect(train) {
  SEL_TRAIN = !!train;
  document.querySelector('.sel').classList.toggle('train', SEL_TRAIN);
  $('btnGo').textContent = SEL_TRAIN ? '进入训练' : '开 战 !';
  selNet(false); refreshTrain(); soloSide('me'); show('scrSelect');
}
function go() {
  if (NET.pk) { pickToggle(); return; }   // 联机选人：这个按钮是「就选他」
  AU.init(); AU.startMusic(); sfx('ok');
  hideAll();
  startMatch({ pc: SETTINGS.pc, vsc: SETTINGS[foeKey()], diff: SETTINGS.diff, stage: SETTINGS.stage, train: SEL_TRAIN });
  updateTouch();
}
function togglePause(force) {
  if (game.mode !== 'fight') return;
  $('scrPause').classList.toggle('online', game.online);
  $('btnQuit').textContent = game.online ? '退出联机' : '返回选人';
  $('scrPause').classList.toggle('train', !!game.train); $('btnRestart').textContent = game.train ? '重置位置' : '重新开始'; refreshTrain();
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
  sfx('back');
  if (game.online || NET.role) { netLeave(); game.online = false; }
  game.paused = false; startDemo(); show('scrTitle'); syncToggles();
}
function syncToggles() { syncSettings(); }
function showResult() {
  const g = game, p = g.me, q = p.opp, win = p.wins > q.wins, draw = p.wins === q.wins;
  const w = win ? p : q;
  $('resTitle').textContent = draw ? '平 局' : win ? '胜 利 !' : '败 北 …';
  $('resTitle').className = 'res-title ' + (draw ? '' : win ? 'win' : 'lose');
  $('resHead').src = IMG[w.ch.head].src;
  $('resName').textContent = draw ? '不分胜负' : `${whoName(w)} 获得最终胜利`;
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
    } else { const ex = document.exitFullscreen || document.webkitExitFullscreen, pr = ex && ex.call(document); if (pr && pr.catch) pr.catch(() => {}); }   // 退出全屏失败时别在控制台报“未处理的错误”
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
  $('btnStart').onclick = () => { AU.init(); AU.startMusic(); sfx('select'); tryLandscape(); openSelect(false); };
  $('btnTrain').onclick = () => { AU.init(); AU.startMusic(); sfx('select'); tryLandscape(); openSelect(true); };
  for (const b of document.querySelectorAll('.segTrain button')) b.onclick = () => { sfx('select'); setTrain(b.parentNode.dataset.k, b.dataset.v); };
  $('btnOnline').onclick = () => { AU.init(); AU.startMusic(); sfx('select'); tryLandscape(); NET.note = ''; showOnline(); };
  $('btnOnBack').onclick = () => { sfx('back'); netLeave(); show('scrTitle'); };
  $('btnHost').onclick = () => { AU.init(); sfx('select'); NET.note = ''; netHost(); };
  $('btnCancel').onclick = () => { sfx('back'); netLeave(); netUI(); };
  $('btnCopy').onclick = () => { sfx('select'); copyInvite(); };
  $('btnWxShare').onclick = () => { sfx('select'); shareInvite(); };
  $('btnWxOk').onclick = () => { sfx('select'); wxGuide(false); };
  $('wxGuide').onclick = e => { if (e.target === $('wxGuide')) wxGuide(false); };
  $('btnJoinCode').onclick = () => { AU.init(); sfx('select'); $('onCode').blur(); p2pJoin($('onCode').value); };
  $('onCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('btnJoinCode').click(); });
  $('btnFull').onclick = () => {
    const d = document.documentElement;
    if (!(d.requestFullscreen || d.webkitRequestFullscreen)) {   // 苹果手机 Safari 没有网页全屏，给个办法
      const t = $('fullTip'); t.classList.add('show'); clearTimeout(t.tm); t.tm = setTimeout(() => t.classList.remove('show'), 5000); return;
    }
    sfx('select'); fullscreen();
  };
  // 选人页、暂停菜单、对战中也能切全屏
  for (const id of ['btnFull2', 'btnFullSel', 'btnFullF', 'setFull']) $(id).onclick = e => { e.stopPropagation(); fullscreen(); };
  if (!canFull()) $('btnFullSel').style.display = 'none';
  const fullSync = () => {
    const on = isFull(); $('btnFull').classList.toggle('on', on); $('btnFull').querySelector('span').textContent = on ? '退出全屏' : '全屏玩';
    for (const b of document.querySelectorAll('.fsbtn')) b.textContent = on ? '退出全屏' : '全屏';
    updateTouch();
  };
  document.addEventListener('fullscreenchange', fullSync); document.addEventListener('webkitfullscreenchange', fullSync);
  $('btnGo').onclick = go;
  $('btnSelBack').onclick = () => { sfx('back'); if (NET.pk) { netDrop(''); return; } $('help').classList.remove('show'); show('scrTitle'); };
  $('btnHelp').onclick = () => $('help').classList.toggle('show');
  for (const b of document.querySelectorAll('#segDiff button')) b.onclick = () => { SETTINGS.diff = b.dataset.v; saveSettings(); sfx('select'); refreshSelect(); };
  for (const b of document.querySelectorAll('#segStage button, #onStage button')) b.onclick = () => { if (NET.role) return; SETTINGS.stage = b.dataset.v; saveSettings(); sfx('select'); refreshSelect(); };
  $('btnPause').onclick = () => togglePause(true);
  $('btnEmo').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); emoPanel(); });
  $('btnResume').onclick = () => togglePause(false);
  $('btnRestart').onclick = () => { game.paused = false; hideAll(); startMatch(game.last); };
  $('btnQuit').onclick = () => {
    if (game.online) { netLeave(); game.online = false; startDemo(); showOnline(); return; }
    game.paused = false; startDemo(); soloSide('me'); show('scrSelect');
  };
  $('btnTSet').onclick = () => { AU.init(); sfx('select'); openSettings('scrTitle'); };
  $('btnPSet').onclick = () => { sfx('select'); openSettings('scrPause'); };
  bindSettings();
  $('btnHome').onclick = goHome; $('btnHome2').onclick = goHome;
  hmBind();   // 主页小彩蛋：戳人物会说一句话
  $('btnTHelp').onclick = () => { sfx('select'); $('help2').innerHTML = $('help').innerHTML; $('titleHelp').classList.add('show'); };
  $('btnTHelpOk').onclick = () => { sfx('back'); $('titleHelp').classList.remove('show'); };
  $('btnAgain').onclick = () => { sfx('ok'); if (game.online) { netAgain(); return; } hideAll(); startMatch(game.last); };
  $('btnBack').onclick = () => {
    if (game.online) { netLeave(); game.online = false; startDemo(); showOnline(); return; }
    startDemo(); soloSide('me'); show('scrSelect');
  };
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (game.mode === 'finale') { if (!e.repeat) skipFinale(); return; }
    if (game.vs && !e.repeat) skipVs();
    const a = KEYMAP[e.code];
    if (game.mode === 'fight' && a) e.preventDefault();
    if (!a && game.mode === 'fight' && !game.paused && !game.vs && !e.repeat) {   // 表情：T 开关面板，数字键 1～6 直接发
      if (e.code === 'KeyT') { emoPanel(); return; }
      const d = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (d) { sendEmote(+d[2]); return; }
    }
    if (!a && e.code === 'KeyR' && game.train && game.mode === 'fight' && !game.paused && !e.repeat) { startMatch(game.last); return; }   // 训练场：R 重置位置
    if (!a) { if (e.code === 'Enter') { if ($('scrTitle').classList.contains('show')) { if ($('titleHelp').classList.contains('show')) $('btnTHelpOk').click(); else $('btnStart').click(); } else if ($('scrSelect').classList.contains('show')) go(); } return; }
    AU.init();
    if (a === 'pause') { if (e.code === 'Escape' && $('scrSelect').classList.contains('show')) { $('btnSelBack').click(); return; } if (LE.on) { layoutEdit(false); return; } if ($('scrSettings').classList.contains('show')) { closeSettings(); return; } togglePause(); return; }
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

// 画布上的字要等字体真的加载好才会用上，最多等 1.5 秒
function loadFonts() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const all = Promise.all([document.fonts.load(`900 20px ${FD}`, '逆天决连击'), document.fonts.load(`600 20px ${FN}`, '0123456789')]).catch(() => {});
  return Promise.race([all, new Promise(r => setTimeout(r, 1500))]);
}
Promise.all([loadImages(ASSETS), loadFonts()]).then(() => {
  const ld = $('loading'); if (ld) ld.remove();
  buildTouch(); buildSelect(); bindUI(); fit(); syncToggles(); refreshSelect();
  $('hUcd').textContent = ULT_RULE.cd / 60;   // 操作说明里的冷却秒数跟着规则走
  for (const e of document.querySelectorAll('[data-nm]')) e.textContent = CHARS[e.dataset.nm].defName;
  startDemo();
  show('scrTitle'); doorShow();
  requestAnimationFrame(loop);
  netInit();
  window.__ND = { game, tick, render, startMatch, startDemo, openSelect, setTrain, P1IN, KB, AU, SETTINGS, go, show, CHARS, ACT, applyHit, DR, doorHit, NET, netHost, netJoin, netLeave, netAgain, pickToggle, pickChoose, pickSend, pickView, seatShow, p2pJoin, SRND, fit, IMG, ULT_COST, ULT_RULE, ULT_DMG, ULT_EN_DEF, VFX2, RES, resScale, get FRAME() { return FRAME; }, set FRAME(v) { FRAME = v; }, get UID() { return UID; }, set UID(v) { UID = v; }, get ROT() { return ROT; }, AI, ELEM_SFX, ATK_KINDS, rbSave, rbLoad, NIN, FXQ, LIVE, LOOPN, HM, drawHome };
});
