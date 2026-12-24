// ================= 设置界面 =================
// 主页「设置」和暂停菜单「设置」打开同一个界面；所有选项都在这里改，改完马上生效并存进本机（SETTINGS → localStorage）
// 声音：音乐 / 音效开关和音量；画面：特效、画质、全屏；操作：触屏按键开关、按键布局（拖动位置、调大小）
// 这些都是本机设置，不进对战模拟，联机两边各用各的
let setFrom = 'scrTitle';
function openSettings(from) {
  setFrom = from || 'scrTitle';
  show('scrSettings'); syncSettings();
}
function closeSettings() {
  sfx('back');
  if (setFrom === 'scrPause' && game.mode === 'fight') show('scrPause');
  else show(setFrom === 'scrPause' ? 'scrTitle' : setFrom);
}
// 音量：总开关之外再乘一个 0～100%
function applyVolume() {
  AU.musOn = SETTINGS.mus !== false; AU.sfxOn = SETTINGS.sfx !== false;
  AU.volM = 0.8 * clamp(SETTINGS.volM, 0, 100) / 100; AU.volS = 0.9 * clamp(SETTINGS.volS, 0, 100) / 100;
  for (const [n, v] of [[AU.mus, AU.volM], [AU.sfx, AU.volS], [AU.hitBus, AU.volS], [AU.koBus, AU.volS], [AU.uiBus, AU.volS / 0.9 / 0.7], [AU.ultBus, 1.3 * AU.volS / 0.9], [AU.detBus, AU.volS / 0.9]]) if (n) { n.gain.cancelScheduledValues(0); n.gain.value = v; }
}
{ const init0 = AU.init; AU.init = function () { const had = !!this.ctx; init0.call(this); if (!had && this.ctx) applyVolume(); }; }
applyVolume();
function syncSettings() {
  const v = { mus: SETTINGS.mus !== false ? '1' : '0', sfx: SETTINGS.sfx !== false ? '1' : '0', fx: SETTINGS.fx === 'low' ? 'low' : 'high', res: resMode(), touch: SETTINGS.touch === null ? 'auto' : SETTINGS.touch ? 'on' : 'off' };
  for (const sg of document.querySelectorAll('#scrSettings .seg[data-set]')) for (const b of sg.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === v[sg.dataset.set]);
  for (const t of document.querySelectorAll('#scrSettings .tgl')) { const on = v[t.dataset.set] === '1'; t.classList.toggle('on', on); t.setAttribute('aria-checked', on); t.querySelector('b').textContent = on ? '开' : '关'; }
  for (const [id, k] of [['setVolM', 'volM'], ['setVolS', 'volS']]) {
    const el = $(id), n = clamp(+SETTINGS[k], 0, 100); el.value = n; el.style.setProperty('--p', n + '%'); $(id + 'v').textContent = n + '%';
  }
  const ol = game.online && game.mode === 'fight';
  $('btnLayout').disabled = ol; $('setLayTip').textContent = ol ? '联机对战中不能调整，回到主页后再调' : '拖动按键换位置，选中后可以调大小';
  drawLayMini();
}
// 「按键布局」那一格里的小示意图：按当前布局缩小画出每个键的位置和大小
function drawLayMini() {
  const box = $('layMini'); if (!box) return;
  const SW = 100 * VW / W, SH = 100 * H / W;
  box.style.aspectRatio = `${SW} / ${SH}`;
  box.innerHTML = touchSlots().map(b => {
    const L = layoutOf(b.id), d = b.d * L.s, cx = clamp(b.x + (b.side === 'L' ? L.dx : -L.dx), d / 2, SW - d / 2), cy = clamp(b.y - L.dy, d / 2, SH - d / 2);
    const left = b.side === 'L' ? cx : SW - cx;
    return `<i class="${b.id === 'atk' ? 'a' : b.id === 'stick' ? 'st' : ''}" style="left:${(left / SW * 100).toFixed(2)}%;bottom:${((cy - d / 2) / SH * 100).toFixed(2)}%;width:${(d / SW * 100).toFixed(2)}%;aspect-ratio:1"></i>`;
  }).join('');
}
function setOpt(k, v) {
  if (k === 'mus') { SETTINGS.mus = v === '1'; AU.init(); applyVolume(); if (AU.musOn) AU.startMusic(); }
  else if (k === 'sfx') { SETTINGS.sfx = v === '1'; applyVolume(); }
  else if (k === 'fx') { SETTINGS.fx = v; VFX2.autoLite = false; VFX2.slowN = 0; }
  else if (k === 'res') { SETTINGS.res = v; RES.lv = 0; RES.pending = true; VFX2.autoLite = false; VFX2.slowN = 0; }
  else if (k === 'touch') { SETTINGS.touch = v === 'auto' ? null : v === 'on'; buildSelect(); }
  saveSettings(); syncSettings(); updateTouch();
}
function bindSettings() {
  for (const sg of document.querySelectorAll('#scrSettings .seg[data-set]')) for (const b of sg.querySelectorAll('button')) b.onclick = () => { sfx('select'); setOpt(sg.dataset.set, b.dataset.v); };
  for (const t of document.querySelectorAll('#scrSettings .tgl')) t.onclick = () => { sfx('select'); setOpt(t.dataset.set, t.classList.contains('on') ? '0' : '1'); };
  for (const [id, k] of [['setVolM', 'volM'], ['setVolS', 'volS']]) {
    const el = $(id);
    el.oninput = () => { SETTINGS[k] = +el.value; AU.init(); applyVolume(); syncSettings(); };
    el.onchange = () => { saveSettings(); if (k === 'volS') sfx('hit'); };   // 松手时用一下打击声试听
    el.addEventListener('keydown', e => e.stopPropagation());
  }
  $('btnSetBack').onclick = closeSettings;
  dragScroll($('setList'));
  $('btnLayout').onclick = () => { sfx('select'); layoutEdit(true); };
  $('btnLayReset').onclick = () => { sfx('select'); SETTINGS.layout = {}; saveSettings(); placeTouch(); syncSettings(); };
  $('leDone').onclick = () => { sfx('select'); layoutEdit(false); };
  $('leReset').onclick = () => { sfx('select'); SETTINGS.layout = {}; saveSettings(); placeTouch(); leSync(); };
  $('leSize').oninput = () => {
    if (!LE.sel) return;
    const L = Object.assign(layoutOf(LE.sel), { s: +$('leSize').value / 100 });
    SETTINGS.layout = Object.assign({}, SETTINGS.layout, { [LE.sel]: L }); placeOne(touchSlots().find(b => b.id === LE.sel)); leSync();
  };
  $('leSize').onchange = () => saveSettings();
  $('leSize').addEventListener('keydown', e => e.stopPropagation());
  // 编辑时按键不出招：在外层先接住按下，改成拖动
  touchEl.addEventListener('pointerdown', leDown, true);
  window.addEventListener('pointermove', leMove);
  window.addEventListener('pointerup', leUp); window.addEventListener('pointercancel', leUp);
}

// 设置列表用手指上下拖动来滑（页面整体禁止了浏览器自带的滑动，免得对战时页面乱跑）。
// 手机竖拿时画面转了 90°：屏幕上往左拖 = 列表里往上。拖过一小段就不算点击，免得滑的时候误按到开关
function dragScroll(el) {
  let st = null;
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('input')) return;
    st = { id: e.pointerId, x: e.clientX, y: e.clientY, top: el.scrollTop, moved: false };
  });
  el.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    const dy = ROT ? st.x - e.clientX : e.clientY - st.y;
    if (!st.moved && Math.abs(dy) > 8) { st.moved = true; try { el.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } }
    if (st.moved) el.scrollTop = st.top - dy;
  });
  const end = e => { if (st && e.pointerId === st.id) { if (st.moved) el.dataset.drag = '1'; st = null; } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', e => { if (el.dataset.drag) { e.stopPropagation(); e.preventDefault(); delete el.dataset.drag; } }, true);
}

// ---- 按键布局编辑 ----
// 打开后，触屏按键全部显示出来（电脑上也能摆），盖一层带网格的暗幕；按住一个键拖动换位置，点一下选中，用上面的滑条调大小
const LE = { on: false, sel: null, drag: null };
function layoutEdit(on) {
  LE.on = on; LE.sel = null; LE.drag = null;
  $('layEdit').classList.toggle('show', on); $('leBar').classList.toggle('show', on);
  if (on) { hideAll(); fillEditLabels(); } else { saveSettings(); show('scrSettings'); syncSettings(); }
  for (const el of touchEl.querySelectorAll('.pick')) el.classList.remove('pick');
  updateTouch(); leSync();
}
// 在主页打开时还没有对战：技能键上先写「技能」，让人知道是哪个键
function fillEditLabels() {
  const F = game.me;
  ['s1', 's2', 's3'].forEach((k, i) => {
    const el = TBEL[k], sk = F && F.ch.skills[k];
    el.querySelector('b').textContent = sk ? sk.short : '技能' + (i + 1); el.querySelector('i').textContent = sk ? sk.cost : '';
    if (F && sk) el.querySelector('.ic').innerHTML = icoSvg(F.id + '_' + k);
    el.classList.remove('lo', 'adv');
  });
  if (F) TBEL.ult.querySelector('.ic').innerHTML = icoSvg('ult' + F.id);
  TBEL.ult.classList.remove('lo');
  for (const k in lastCd) delete lastCd[k];
}
function leSync() {
  for (const el of touchEl.querySelectorAll('.tb,.tstick')) el.classList.toggle('pick', el.dataset.id === LE.sel);
  const sz = $('leSize');
  if (LE.sel) { const n = Math.round(layoutOf(LE.sel).s * 100); sz.disabled = false; sz.value = n; sz.style.setProperty('--p', ((n - 60) / 100 * 100) + '%'); $('leSizeV').textContent = n + '%'; }
  else { sz.disabled = true; sz.style.setProperty('--p', '40%'); $('leSizeV').textContent = '—'; }
  $('leHint').textContent = LE.sel ? '拖动换位置，用滑条调大小' : '拖动按键换位置，点一下选中后调大小';
}
const unitPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 12.8;
function leDown(e) {
  if (!LE.on) return;
  const t = e.target.closest && e.target.closest('.tb,.tstick'); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const id = t.dataset.id, L = layoutOf(id);
  LE.sel = id; LE.drag = { id, pid: e.pointerId, x: e.clientX, y: e.clientY, dx: L.dx, dy: L.dy, moved: false };
  try { t.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
  leSync();
}
function leMove(e) {
  const D = LE.drag; if (!LE.on || !D || e.pointerId !== D.pid) return;
  const u = unitPx(), sx = e.clientX - D.x, sy = e.clientY - D.y;
  // 手机竖拿时整个游戏转了 90°：屏幕往下 = 游戏里往右
  const gx = ROT ? sy : sx, gy = ROT ? -sx : sy;
  if (Math.hypot(gx, gy) > 3) D.moved = true;
  const b = touchSlots().find(q => q.id === D.id), L = layoutOf(D.id), d = b.d * L.s, SW = 100 * VW / W, SH = 100 * H / W;
  let dx = D.dx + gx / u, dy = D.dy + gy / u;
  // 拉回屏幕里：按中心点算
  const cx = clamp(b.x + (b.side === 'L' ? dx : -dx), d / 2, SW - d / 2), cy = clamp(b.y - dy, d / 2, SH - d / 2);
  dx = b.side === 'L' ? cx - b.x : b.x - cx; dy = b.y - cy;
  SETTINGS.layout = Object.assign({}, SETTINGS.layout, { [D.id]: { dx: +dx.toFixed(2), dy: +dy.toFixed(2), s: L.s } });
  placeOne(b);
}
function leUp(e) {
  const D = LE.drag; if (!D || (e && e.pointerId !== D.pid)) return;
  LE.drag = null; if (D.moved) saveSettings();
}
