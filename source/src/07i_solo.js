// ================= 人机对战 / 训练场：自己和对手都能选 =================
// 画面借用 07h_seats.js 的双方并排（和联机同一个样子），这里只管“现在在选哪一边”和多出来的「随机」。
//   你   → SETTINGS.pc（联机、人机、训练场共用）
//   对手 → SETTINGS.foe（人机）/ SETTINGS.foeT（训练场的假人），'random' = 开打时才从另外两个人里挑
// 点顶上的位置换一边（SOLO.side），点人物就是选给那一边；大卡永远是正在选的那一边。
const SOLO = { side: 'me', sil: null };
const selKeyOf = () => (NET.pk || SOLO.side === 'me' ? 'pc' : foeKey());
const selId = () => SETTINGS[selKeyOf()];   // 大卡亮着谁；对手选了随机就是 'random'
function soloSide(s) { SOLO.side = s; refreshSelect(); }
function soloTap(s) { const k = s === 'op' ? 'foe' : 'me'; if (NET.pk || SOLO.side === k) return; sfx('select'); soloSide(k); }
function soloSeats() {
  if (NET.pk) return;   // 联机时两边的位置归 08b_pick.js 管
  const box = document.querySelector('.sel'), foe = SOLO.side === 'foe', f = SETTINGS[foeKey()], rnd = f === 'random';
  box.classList.add('solo'); box.classList.toggle('foe', foe);
  seatShow({ me: { id: SETTINGS.pc, name: SETTINGS.names[SETTINGS.pc], note: foe ? '点这里换' : '正在选', active: !foe }, op: { id: rnd ? null : f, name: rnd ? '随机' : SETTINGS.names[f], note: foe ? '正在选' : '点这里换', tag: SEL_TRAIN ? '假人' : '电脑', active: foe }, click: soloTap });
  $('seatOp').classList.toggle('rnd', rnd);
  $('dNum').textContent = SEL_TRAIN ? '训练' : 'VS'; $('seatMid').style.setProperty('--p', 1);
  if (SOLO.el) SOLO.el.classList.toggle('on', foe && rnd);
}
// 联机要用选人页了：把单机的东西收走
function soloOff() { document.querySelector('.sel').classList.remove('solo', 'foe'); $('seatOp').classList.remove('rnd'); }
// 「随机」那一条：只在选对手时出现在最右边
function soloBuild(wrap) {
  const el = SOLO.el = document.createElement('div'); el.className = 'fr'; el.innerHTML = '<canvas></canvas><b>随机</b>';
  el.addEventListener('click', () => { if (NET.pk || SOLO.side !== 'foe') return; SETTINGS[foeKey()] = 'random'; saveSettings(); sfx('select'); refreshSelect(); });
  wrap.appendChild(el);
}
function soloRndText(box) {
  box.style.setProperty('--c', '#9db7e8');
  box.innerHTML = `<div class="md rndt"><p><b>随机对手</b></p><span>开打时才知道是谁，不会跟你同一个；再来一局还是同一个对手</span></div>`;
}
// 三个人的黑影轮流浮上来
function soloRndDraw(t) {
  if (SOLO.side !== 'foe' || NET.pk || !SOLO.el) return;
  const c = SOLO.el.firstChild; if (!c.clientWidth) return;
  if (!SOLO.sil) SOLO.sil = SEL_ORDER.map(id => {   // 影子只画一次，之后直接贴
    const F = SELF.fig[id], s = document.createElement('canvas'), x = s.getContext('2d'); s.width = 300; s.height = 420;
    x.setTransform(1.5, 0, 0, 1.5, 150, 408 - GROUND * 1.5); drawFighter(x, F, null);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#05040a'; x.fillRect(0, 0, 300, 420); return s;
  });
  const dpr = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'), on = SETTINGS[foeKey()] === 'random', L = SOLO.sil, N = 84, i = Math.floor(t / N) % L.length, q = (t % N) / N, cx = w * 0.46;
  x.globalAlpha = 1; let g = x.createRadialGradient(cx, h * 0.52, 0, cx, h * 0.52, h * 0.62); g.addColorStop(0, on ? '#6f86b4' : '#3a4358'); g.addColorStop(0.55, on ? '#2b3350' : '#1b1e2c'); g.addColorStop(1, '#0a0910'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const put = (s, a) => { if (a <= 0) return; const H1 = h * 0.94, W1 = H1 * s.width / s.height; x.globalAlpha = a; x.drawImage(s, cx - W1 / 2, h * 0.98 - H1, W1, H1); };
  put(L[i], clamp(q * 5, 0, 1)); put(L[(i + L.length - 1) % L.length], 1 - clamp(q * 5, 0, 1)); x.globalAlpha = 1;
}
