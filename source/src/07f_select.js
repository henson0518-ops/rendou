// ================= 选人页（人机对战 / 训练场共用） =================
// 左右两块斜切的大画面：站着的就是游戏里的真人物（真骨骼、真火、真电），选中的亮起来、没选的压暗；
// 下面一排招式图标（和触屏按键同一套图案），点哪个就只说哪一招，不再一整页字。
// 纯界面：用两个自己的假 Fighter 摆姿势，不碰 game 里的对战状态。
const SELF = { fig: {}, cv: {}, t: 0, skill: 'ult', pop: { red: 0, gold: 0 } };
// 招式一栏：[技能编号, 键盘按法, 手机按法]。平A 不是技能，单独写
const SEL_MOVES = [['n', 'J', '攻击'], ['s1', 'U', '拳键1'], ['s2', 'I', '拳键2'], ['s3', 'O', '拳键3'], ['ult', '空格', '奥义'], ['d1', 'S+U', ''], ['d2', 'S+I', ''], ['d3', 'S+O', ''], ['a2', '空中 I', '']];
const SEL_NORMAL = { red: { name: '六连击', desc: '刺拳、直拳、勾拳越打越快，第六下双拳交叉接一记炎·重拳' }, gold: { name: '六连击', desc: '重掌、鞭腿、竖劈，第五下锁住对手，第六下过肩摔' } };
function selMove(id, k) {
  const ch = CHARS[id], s = ch.skills;
  if (k === 'n') return Object.assign({ cost: 0 }, SEL_NORMAL[id]);
  return s[k];
}
// 这一招怎么按出来：手机按现在按键上的字说（按住「防御」时技能键会变，所以写成「防御 + 拳风」）
function selKey(id, k) {
  const s = CHARS[id].skills, T = touchOn();
  if (!T) return SEL_MOVES.find(m => m[0] === k)[1];
  if (k === 'n') return '攻击'; if (k === 'ult') return '奥义';
  if (k[0] === 's') return s[k].short;
  if (k === 'a2') return '跳起来 + ' + s.s2.short;
  return '防御 + ' + s['s' + k[1]].short;
}
function buildSelect() {
  const wrap = $('cards'); wrap.innerHTML = '';
  for (const id of ['red', 'gold']) {
    const ch = CHARS[id], card = document.createElement('div');
    card.className = 'card fc ' + id; card.dataset.id = id; card.style.setProperty('--c', ch.col);
    card.innerHTML = `<canvas></canvas><div class="fi"><input class="nm" maxlength="6" value="${SETTINGS.names[id]}" aria-label="角色名"><div class="tag">${ch.tag}</div><div class="trait"><b>${ch.trait.name}</b>${ch.trait.desc}</div></div><i class="pick">出战</i>`;
    card.addEventListener('click', e => { if (e.target.tagName === 'INPUT') return; if (SETTINGS.pc !== id) SELF.pop[id] = 50; SETTINGS.pc = id; saveSettings(); sfx('select'); refreshSelect(); });
    const inp = card.querySelector('input');
    inp.addEventListener('input', () => { SETTINGS.names[id] = inp.value.trim() || ch.defName; saveSettings(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); });
    wrap.appendChild(card); SELF.cv[id] = card.querySelector('canvas');
    const F = new Fighter(id, id === 'red' ? 0 : 1, ''); F.state = 'idle'; F.x = 0; F.face = id === 'red' ? 1 : -1; F.en = 0; SELF.fig[id] = F;
  }
  SELF.fig.red.opp = SELF.fig.gold; SELF.fig.gold.opp = SELF.fig.red;
  refreshSelect();
}
function refreshSelect() {
  for (const c of document.querySelectorAll('.card')) c.classList.toggle('on', c.dataset.id === SETTINGS.pc);
  for (const b of document.querySelectorAll('#segDiff button')) b.classList.toggle('on', b.dataset.v === SETTINGS.diff);
  for (const b of document.querySelectorAll('#segStage button, #onStage button')) b.classList.toggle('on', b.dataset.v === SETTINGS.stage);
  drawSelMoves();
}
function drawSelMoves() {
  const id = SETTINGS.pc, ch = CHARS[id], box = $('selMoves'); if (!box) return;
  box.style.setProperty('--c', ch.col);
  const m = selMove(id, SELF.skill);
  box.innerHTML = `<div class="ms">${SEL_MOVES.map(([k]) => `<button data-k="${k}" class="${k === SELF.skill ? 'on' : ''}${k === 'ult' ? ' u' : ''}${k[0] === 'd' || k === 'a2' ? ' ad' : ''}" aria-label="${selMove(id, k).name}">${icoSvg(k === 'n' ? 'atk' : k === 'ult' ? 'ult' + id : id + '_' + k)}</button>`).join('')}</div>`
    + `<div class="md"><p><b>${m.name}</b><kbd>${selKey(id, SELF.skill)}</kbd>${m.cost ? `<em>${m.cost} 气</em>` : ''}</p><span>${m.desc}</span></div>`;
  for (const b of box.querySelectorAll('button')) b.onclick = () => { SELF.skill = b.dataset.k; sfx('select'); drawSelMoves(); };
}
// 隆帝身后的太阳、安皇身后的月亮：就是两人奥义里的那一颗，选人时先亮个相
function selSun(x, cx, cy, r, t, full) {
  const im = IMG.fx_sun; if (!im) return;
  uGlow(x, cx, cy, r * 3.1, '255,80,20', 0.7); uGlow(x, cx, cy, r * 1.9, '255,150,60', 0.6);
  const n = full ? 18 : 0; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.004, L = r * (0.4 + 0.5 * uHash(i)); uFlame(x, cx + Math.sin(a) * r * 0.86, cy - Math.cos(a) * r * 0.86, L, t * (0.4 + 0.2 * uHash(i + 7)) + i * 5.7, { rot: a + (uHash(i + 3) - 0.5) * 0.5, flip: i % 2, wide: 2.3, a: 0.75 }); }
  x.save(); x.translate(cx, cy); x.save(); x.rotate(t * 0.004); x.drawImage(im, -r, -r, r * 2, r * 2); x.restore(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35; x.rotate(2 - t * 0.006); x.drawImage(im, -r * 0.99, -r * 0.99, r * 1.98, r * 1.98);
  x.globalAlpha = 1; const g = x.createRadialGradient(0, 0, r * 0.78, 0, 0, r * 1.2); g.addColorStop(0, 'rgba(255,150,50,0)'); g.addColorStop(0.45, 'rgba(255,185,90,0.6)'); g.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * 1.2, 0, TAU); x.fill(); x.restore();
}
// 画两个人物（只在选人页开着时；一秒 30 次就够，没选中的那个更少）
function drawSelect() {
  SELF.t++; const t = SELF.t; if (t & 1 && t > 4) return;
  for (const id of ['red', 'gold']) {
    const c = SELF.cv[id], F = SELF.fig[id], on = SETTINGS.pc === id, red = id === 'red'; if (!c || !c.clientWidth) continue;
    if (!on && t > 40 && t % 8 && SELF.pop[id] <= 0) continue;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    if (SELF.pop[id] > 0) SELF.pop[id]--;
    F.state = SELF.pop[id] > 0 ? 'win' : 'idle'; F.st += 2; if (F.updatePose) { F.updatePose(); F.updatePose(); }
    const x = c.getContext('2d'), k = h / 272, cx = w * (red ? 0.33 : 0.67), d = red ? 1 : -1;   // 人物站满高度，靠外侧，字放在内侧
    const X0 = -cx / k, X1 = (w - cx) / k, T = GROUND - 262;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, red ? '#1a0608' : '#050914'); g.addColorStop(1, red ? '#3a120c' : '#101d3c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.setTransform(k, 0, 0, k, cx, h - (GROUND + 12) * k);
    if (red) { selSun(x, -d * 34, GROUND - 168, 104, t, on); uFireWall(x, X0 - 20, X1 + 20, GROUND + 20, on ? 128 : 70, t * 0.42, { a: on ? 0.8 : 0.4 }); }
    else {
      x.save(); x.translate(-W / 2, 0); gbMoon(x, W / 2 - d * 34, GROUND - 172, 104, 1, t * 0.6); x.restore();   // 月亮的薄云按整个视野铺，挪到视野正中再画，免得露出边
      if (on) { const s = Math.floor(t / 6), q = 1 - (t % 6) / 8; for (let i = 0; i < 2; i++) uBolt(x, X0 + (X1 - X0) * (0.1 + 0.8 * uHash(s + i * 9)), T - 40, X0 + (X1 - X0) * (0.1 + 0.8 * uHash(s * 3 + i)), GROUND + 6, s * 5 + i, { w: 3, a: q * (i ? 0.5 : 0.85), br: 4 }); }
      uGlow(x, 0, GROUND + 4, 420, '80,150,255', on ? 0.5 : 0.25, 0.22);
    }
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.ellipse(F.x, GROUND + 2, 62, 9, 0, 0, TAU); x.fill();
    uRim(x, F, red ? '#ffb060' : '#bcd8ff', -d * 2.6, -1.6, on ? 0.95 : 0.5);   // 逆光的亮边
    drawFighter(x, F, null);
    if (on && red) uFireWall(x, X0 - 20, X1 + 20, GROUND + 34, 62, t * 0.5 + 40, { a: 0.8, seed: 31 });
    if (on && !red) { const s = Math.floor(t / 4); uBolt(x, -90, GROUND + 2, 96, GROUND - 6, s, { w: 2.2, a: 0.8 * (1 - (t % 4) / 6), br: 5, amp: 0.4 }); }
    if (!on) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = 'rgba(6,4,8,0.58)'; x.fillRect(0, 0, w, h); }
  }
}
const selOpen = () => $('scrSelect').classList.contains('show');
