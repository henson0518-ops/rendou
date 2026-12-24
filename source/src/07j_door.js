// ================= 开场：铁门（用户 12-24 从三张示例图里选定，「3 铁门」） =================
// 为什么要有这一幕：浏览器不让网页一打开就出声，一定要等人碰一下。所以进来先看到两扇关着的铁门和「点一下进入」，
// 手指一碰，雷劈在门缝上，音乐从第一拍响起，门往里推开，人走进去就是黑日主页。每次打开网页只出现一次，打完回主页不会再来。
// 开门是一个镜头走到底（用户 12-24：「铁门进去主页的时候要顺，连贯性」），不是拉开幕布露出一张图：
//   人一直往前走，慢慢起步、慢慢停下；门从两边擦过去，门后面的主页同一个镜头跟着变近（HM.cam，天不动、黑日近一点、人最近），停下时正好是平时的主页；
//   「逆天决」从头到尾只有一个：雷劈下来字离开门面，跟着镜头飞进黑日，停在主页标题的位置（#doorLogo，样式和主页标题同一份，最后原地换手）；
//   镜头停稳了，按键和名字才从下面升上来。门缝里的光左暖右冷，散开就是主页的火和电。
// 纯画面：画在自己的一块画布上（#door，盖在所有界面上面），不碰对战状态；用本机时间走，联机不受影响。
// 趁门还关着，后面先把主页的图画好、声音和音乐解码好（AU.hold），所以碰下去不会卡，一碰就有声。
// 朋友从邀请链接进来：一样先看到门，字换成「点一下进房间」；碰了门才去连房间（doorThen），免得门还没开，选角色的时间就在走。
// 门的两张图（关着 / 被雷照亮）是算出来的，见 assets/fx/make/make_door.py；声音 door.mp3 见 assets/sfx_ui/make_door.py。
const DR = { on: false, shut: false, t: 0, last: 0, logo: null, s: 1, vw: 0, L: null, then: null, drawn: -9, txt: '点一下进入', keys: null, n: 0, au: false, pre: '' };
// 时间（60 格 = 1 秒，从手指碰到算起）：雷劈多久、镜头几时起步几时停、门转多久、按键几时升上来（升到一半就能按）、几时收工。改了要跟 make_door.py（声音）对
const DR_T = { bolt: 20, move: 12, stop: 146, turn: 114, ui: 128, free: 138, end: 162 };
const DR_LOGO = { y: 10.07, k: 1.247 };   // 门上的字比主页标题低多少（单位 u）、大多少倍
const DR_IMG = { w: 1728, post: 60 };   // 图的宽度（对战坐标）；最外面这么宽的一条是门框，单独贴在屏幕边上
const drInvite = () => { try { const m = /^#r-([a-z0-9]{4,8})$/i.exec(location.hash || '') || /[?&]r=([a-z0-9]{4,8})(?:&|$)/i.exec(location.search || ''); return !!m && m[1].toLowerCase() !== sessionStorage.getItem('ndHost'); } catch (e) { return false; } };

function doorShow() {
  if (window.__NODOOR || !IMG.fx_doord || !IMG.fx_doorl) return;   // __NODOOR：测试用，直接进主页
  const el = $('door'); DR.on = DR.shut = true; DR.t = 0; DR.last = LOOPN.steps; AU.hold = [];
  if (drInvite()) DR.txt = '点一下进房间'; el.setAttribute('aria-label', DR.txt);
  el.classList.add('show'); doorFit(); if (!HM_CALM) { const g = document.querySelector('#scrTitle .logo'); g.style.animation = 'none'; g.style.visibility = 'hidden'; doorUi(0); }
  // 手机要等手指抬起来，浏览器才让出声；电脑按下鼠标就行；读屏软件只会发 click
  el.addEventListener('touchend', e => { e.preventDefault(); doorHit(); }, { passive: false });
  el.addEventListener('mousedown', e => { e.preventDefault(); doorHit(); });
  el.addEventListener('click', doorHit);
  // 键盘：随便哪个键都行（Esc、组合键、F1～F12 不算，浏览器不认它们能出声），这一下只开门，不会顺便按到主页的按钮
  DR.keys = e => { if (e.ctrlKey || e.metaKey || e.altKey || /^(Escape|Tab|Shift|Control|Alt|Meta|CapsLock|F\d+)$/.test(e.key || '')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) doorHit(); };
  window.addEventListener('keydown', DR.keys, true);
}
// 门开了以后再做的事；没有门就马上做
function doorThen(f) { if (DR.shut) DR.then = f; else f(); }
// 声音先在后台备好（不出声）。主页的图一帧做一样，做完先画一遍，开门那一下就不用现画
function doorPrep() {
  DR.n++; if (DR.n < 20) return;   // 先让门画出来，再做这些
  if (!DR.au) { DR.au = true; AU.init(); return; }   // 只试一次：有的浏览器没碰之前不给开声音，碰下去时会再开
  if (HM.jobs || HM.key !== `${VX}|${Math.min(1.6, K).toFixed(3)}`) hmPrep(); else if (DR.pre !== HM.key) { DR.pre = HM.key; drawHome(true); }
}
function doorHit() {
  if (!DR.shut) return; DR.shut = false; DR.t = 0; DR.drawn = -9;
  window.removeEventListener('keydown', DR.keys, true);
  AU.init(); AU.musGo(); if (AU.ctx && AU.sfxOn) AU.ui('door', { v: 0.85 });   // 不走 sfx()：主页上 game.demo 是 true，sfx() 会当成演示不出声
  HM.t = HM.BAR * 40 - 7; HM.up = 99;   // 音乐第一拍在碰下去 0.11 秒后，主页的大闪电从一开始就对着拍子；走进来的路上不劈（免得忽然亮一下），停稳以后劈第一道
  if (!HM_CALM) $('doorLogo').classList.add('show');
  const f = DR.then; DR.then = null; if (f) f();
}
function doorEnd() {
  const el = $('door'); DR.on = false; DR.L = HM.cam = HM.M = null; el.classList.remove('show'); el.width = el.height = 1; delete IMG.fx_doord; delete IMG.fx_doorl;   // 只用一次，图放掉省内存
  $('doorLogo').classList.remove('show'); document.querySelector('#scrTitle .logo').style.visibility = ''; doorUi(null); if (!homeOpen()) needDraw = true;
}
// 按键和名字：0 还没出来，1 到位；null = 走完了，还给原来的样式。从邀请链接进来的是整张联机页慢慢浮出来
function doorUi(v) {
  const bar = document.querySelector('.home-bar'), e = v === null ? 1 : 1 - Math.pow(1 - v, 3), o = v === null ? '' : String(e);
  bar.style.transform = v === null ? '' : `translateY(calc(var(--u)*${(9 * (1 - e)).toFixed(3)}))`; bar.style.opacity = o; $('scrOnline').style.opacity = o;
  for (const n of document.querySelectorAll('#scrTitle .hero em')) n.style.opacity = o;
}

// ---------- 按屏幕宽窄拼好整扇门 ----------
function doorFit() {
  if (!DR.on) return; const el = $('door'), s = DR.s = Math.min(1.5, K); DR.vw = VW; el.width = Math.round(VW * s); el.height = Math.round(H * s); DR.L = {}; DR.drawn = -9; DR.full = true;
  const half = VW / 2, P0 = DR_IMG.post, W0 = DR_IMG.w;
  for (const k of ['d', 'l']) {
    const im = IMG['fx_door' + k], q = im.width / W0, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = el.width; c.height = el.height; x.setTransform(c.width / VW, 0, 0, c.height / H, 0, 0); x.imageSmoothingQuality = 'high';
    x.drawImage(im, (W0 / 2 - half) * q, 0, VW * q, im.height, 0, 0, VW, H);
    if (half < W0 / 2) { x.drawImage(im, 0, 0, P0 * q, im.height, 0, 0, P0, H); x.drawImage(im, (W0 - P0) * q, 0, P0 * q, im.height, VW - P0, 0, P0, H); }
    if (k === 'd') { const g = x.createRadialGradient(half, 330, 300, half, 330, half * 1.25); g.addColorStop(0, 'rgba(3,2,6,0)'); g.addColorStop(1, 'rgba(3,2,6,.74)'); x.fillStyle = g; x.fillRect(0, 0, VW, H); }
    DR.L[k] = c;
  }
  // 「点一下进入」：两边各一条细线，和菜单同一个味道
  const c = document.createElement('canvas'), x = c.getContext('2d'), w = 460, h = 84, S = [...DR.txt], fs = 25, ls = 11; c.width = w * s; c.height = h * s; x.setTransform(s, 0, 0, s, 0, 0);
  x.save(); x.translate(w / 2, h / 2); x.scale(1, 0.17); const g = x.createRadialGradient(0, 0, 60, 0, 0, w / 2); g.addColorStop(0, 'rgba(4,3,8,.95)'); g.addColorStop(0.45, 'rgba(4,3,8,.8)'); g.addColorStop(1, 'rgba(4,3,8,0)'); x.fillStyle = g; x.fillRect(-w / 2, -w / 2, w, w); x.restore();
  x.font = `900 ${fs}px ${FD}`; x.textBaseline = 'middle'; x.textAlign = 'left'; const W1 = S.map(q => x.measureText(q).width), tw = W1.reduce((a, b) => a + b + ls, -ls); let X = (w - tw) / 2;
  x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 8 * s; x.fillStyle = '#f3ecdf'; S.forEach((q, i) => { x.fillText(q, X, h / 2); X += W1[i] + ls; }); x.shadowBlur = 0;
  for (const d of [-1, 1]) { const x0 = w / 2 + d * (tw / 2 + 26), x1 = w / 2 + d * Math.min(w / 2, tw / 2 + 130), l = x.createLinearGradient(x0, 0, x1, 0); l.addColorStop(0, 'rgba(201,165,102,.75)'); l.addColorStop(1, 'rgba(201,165,102,0)'); x.fillStyle = l; x.fillRect(Math.min(x0, x1), h / 2, Math.abs(x1 - x0), 1); x.save(); x.translate(w / 2 + d * (tw / 2 + 19), h / 2 + 0.5); x.rotate(Math.PI / 4); x.fillStyle = '#c9a566'; x.fillRect(-2.6, -2.6, 5.2, 5.2); x.restore(); }
  c.b = [640 - w / 2, 620 - h / 2, w, h]; DR.L.tap = c;
}

// ---------- 每帧（loop() 里每走一格叫一次，跟主页同一帧画，两层不会错开） ----------
function doorLoop() {
  if (!DR.on) return; const n = LOOPN.steps - DR.last; DR.last = LOOPN.steps; DR.t += Math.min(n, 5);
  if (!DR.shut && DR.t >= (HM_CALM ? 40 : DR_T.end)) { doorEnd(); return; }
  if (DR.shut && !DR.full && DR.t - DR.drawn < 2) return;   // 关着的时候一秒画 30 次就够
  DR.drawn = DR.t; const c = $('door').getContext('2d'); c.setTransform(DR.s, 0, 0, DR.s, (DR.vw - W) / 2 * DR.s, 0); c.save();
  try { if (DR.shut) doorShut(c, DR.t); else doorOpen(c, DR.t); } finally { c.restore(); }
}
const drSeam = (c, w, a) => { for (const [d, rgb] of [[-1, '255,140,60'], [1, '100,160,255']]) { const g = c.createLinearGradient(640, 0, 640 + d * w, 0); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.25, `rgba(${rgb},${a * 0.3})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(d < 0 ? 640 - w : 640, 0, w, H); } };
// 关着：只有门缝在动（光一明一暗，左边漏火星，右边窜小电），所以只重画中间那一条
function doorShut(c, t) {
  const L = DR.L, h = uHash, vx = (DR.vw - W) / 2, x0 = DR.full || t < 30 ? -vx : 400, x1 = DR.full || t < 30 ? W + vx : 880; DR.full = false;
  c.beginPath(); c.rect(x0, 0, x1 - x0, H); c.clip(); c.drawImage(L.d, -vx, 0, DR.vw, H);
  const calm = HM_CALM, f = calm ? 0.8 : 0.72 + 0.16 * Math.sin(t * 0.07) + 0.1 * Math.sin(t * 0.19 + 1) + 0.08 * h(Math.floor(t / 5));
  c.save(); c.globalCompositeOperation = 'lighter'; drSeam(c, 90, 0.55 * f); c.fillStyle = `rgba(255,244,226,${0.75 + 0.25 * f})`; c.fillRect(639.2, 0, 1.6, H); c.restore();
  if (!calm) {
    for (let i = 0; i < 5; i++) { const s = Math.floor(t / 7 + i * 0.37), a = h(s * 3.1 + i * 17); if (a < 0.55) continue; const y = 30 + (h(s + i * 9) + i) / 5 * 640, q = 1 - (t / 7 + i * 0.37 - s), l = 26 + 60 * h(s * 7 + i); uBolt(c, 641, y, 641 + l, y + 46 * (h(s * 5 + i) - 0.4), s * 3 + i, { w: 1.5, a: 0.95 * q, br: 2, lv: 5 }); }
    for (let i = 0; i < 2; i++) uSparks(c, 638, 180 + 380 * h(i * 3 + Math.floor((t + i * 34) / 68)), 8, 5 + i * 31 + Math.floor((t + i * 34) / 68) * 13, (t + i * 34) % 68, { dir: Math.PI - 0.5, spread: 0.7, sp: 0.42, sz: 0.8, r0: 0 });
  }
  const T0 = L.tap; c.globalAlpha = clamp((t - 18) / 24, 0, 1) * (calm ? 1 : 0.8 + 0.2 * Math.sin(t * 0.055)); c.drawImage(T0, ...T0.b); c.globalAlpha = 1;
  if (t < 26) { c.fillStyle = `rgba(7,6,10,${1 - t / 26})`; c.fillRect(-vx, 0, DR.vw, H); }   // 从黑里亮起来
}
// 门轴在屏幕两边，门往里转，人同时往前走（cz）。d：离门轴多远 → [屏幕上离正中多远, 放大多少]
const DR_D = 1300;   // 一开始人离门多远
function doorAt(d, w, th, cz) { const k = DR_D / Math.max(120, DR_D + d * Math.sin(th) - cz); return [(w - d * Math.cos(th)) * k, k]; }
// 走路的快慢：起步、停下都是慢慢来，停下比起步更缓（速度、加速度到头都是 0，所以接到主页那一格看不出）
const drWalk = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (6 - 8 * u + 3 * u * u);
const drMix = (a, b, k) => a + (b - a) * k;
function doorOpen(c, t) {
  const L = DR.L, vx = (DR.vw - W) / 2, w = DR.vw / 2, h = uHash, cy = 330;
  if (HM_CALM) { c.clearRect(-vx, 0, DR.vw, H); c.globalAlpha = 1 - t / 40; c.drawImage(L.d, -vx, 0, DR.vw, H); return; }   // 减弱动态效果：不闪不晃，慢慢淡开
  const p = drWalk((t - DR_T.move) / (DR_T.stop - DR_T.move)), far = w * 1.11, cz = far * p, v = clamp((t - DR_T.move) / (DR_T.turn - DR_T.move), 0, 1), e = v * v * (3 - 2 * v), th = 1.6 * e, hit = Math.exp(-t / 9);
  // 后面的主页跟着同一个镜头：m 人离多远、s 黑日离多远，按一开始看上去是几成大小定（0.68 / 0.87）
  const zm = far / (1 - 0.68), zs = far / (1 - 0.87), ui = clamp((t - DR_T.ui) / (DR_T.end - DR_T.ui), 0, 1); HM.cam = p < 1 || !homeOpen() ? { men: p < 1 ? (zm - far) / (zm - cz) : 1, sun: p < 1 ? (zs - far) / (zs - cz) : 1, ui, hide: t < DR_T.move - 2 ? 2 : th < 0.004 ? 1 : 0 } : null; doorUi(ui);
  const jx = 6 * hit * Math.sin(t * 2.1), jy = 9 * hit * Math.cos(t * 1.7);   // 雷劈中时整扇门震一下
  { const g = $('doorLogo'), up = 0.05 * Math.pow(Math.sin(Math.PI * clamp(t / 34, 0, 1)), 2), k = drMix(DR_LOGO.k, 1, p) + up, y = DR_LOGO.y * (1 - p); g.style.transform = `translateX(-50%) translate(calc(var(--u)*${(jx / 12.8).toFixed(4)}),calc(var(--u)*${(y + jy / 12.8).toFixed(4)})) scale(${k.toFixed(5)})`; g.style.opacity = homeOpen() ? '1' : String(1 - ui); DR.logo = [640 + jx, y * 12.8 + jy, k]; }
  c.clearRect(-vx, 0, DR.vw, H); const E = doorAt(w, w, th, cz);
  if (E[0] < w + 60 || doorAt(0, w, th, cz)[0] < w) {
    // 门缝里的光：左边是火、右边是电，中间最亮；门越开越散，散完就是主页自己的亮度
    const b = Math.pow(1 - v, 4.5), gap = Math.max(8, E[0]) + 90; if (b > 0.004) { const g = c.createLinearGradient(640 - gap, 0, 640 + gap, 0); g.addColorStop(0, 'rgba(255,150,70,0)'); g.addColorStop(0.28, `rgba(255,196,130,${0.75 * b})`); g.addColorStop(0.5, `rgba(255,248,240,${b})`); g.addColorStop(0.72, `rgba(170,205,255,${0.75 * b})`); g.addColorStop(1, 'rgba(100,160,255,0)'); c.fillStyle = g; c.fillRect(640 - gap, 0, gap * 2, H); }
    c.save(); c.translate(jx, jy);
    const sx = L.l.width / DR.vw, ih = L.l.height, n = th < 0.004 ? 1 : lite() ? 70 : 120, y0 = k => cy - cy * k, y1 = k => cy + (H - cy) * k, A = doorAt(0, w, th, cz);
    for (const sg of [-1, 1]) {
      // 从门轴（d=0）到门缝（d=w）一条一条贴，近大远小；走出屏幕的不画
      const X = q => 640 + sg * q, xo = X(Math.min(w + 4, A[0])), xe = X(E[0]);
      if (E[0] < w + 4) {
        c.save(); c.beginPath(); c.moveTo(X(A[0]), y0(A[1])); c.lineTo(xe, y0(E[1])); c.lineTo(xe, y1(E[1])); c.lineTo(X(A[0]), y1(A[1])); c.closePath(); c.clip();
        for (let i = 0; i < n; i++) { const d0 = w * i / n, d1 = w * (i + 1) / n, a = doorAt(d0, w, th, cz), f = doorAt(d1, w, th, cz); if (Math.min(a[0], f[0]) > w + 6) continue; const k = Math.max(a[1], f[1]), xa = X(a[0]), xb = X(f[0]), l = Math.min(xa, xb) - 0.35, ww = Math.abs(xb - xa) + 0.7, s0 = sg < 0 ? d0 : 2 * w - d1; c.drawImage(L.l, s0 * sx, 0, (d1 - d0) * sx, ih, l, y0(k), ww, y1(k) - y0(k)); }
        // 光从门后面来：越靠门缝越亮，左边是火、右边是电；转过去的门板越来越暗
        let g = c.createLinearGradient(xo, 0, xe, 0); const m = Math.min(1, e * 1.6); g.addColorStop(0, `rgba(3,2,8,${0.72 * m})`); g.addColorStop(0.6, `rgba(3,2,8,${0.3 * m})`); g.addColorStop(1, 'rgba(3,2,8,0)'); c.fillStyle = g; c.fillRect(-vx - 20, -400, DR.vw + 40, H + 800);
        c.globalCompositeOperation = 'lighter'; const rgb = sg < 0 ? '255,140,60' : '110,165,255', gw = 60 + 200 * Math.max(hit, Math.min(1, v * 3) * (1 - 0.4 * v)); g = c.createLinearGradient(xe, 0, xe + sg * gw, 0); g.addColorStop(0, `rgba(${rgb},.85)`); g.addColorStop(0.3, `rgba(${rgb},.3)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(Math.min(xe, xe + sg * gw), -400, gw, H + 800); c.restore();
        if (v > 0) {   // 门的厚度：靠缝那一边被照亮的一条
          const tk = -sg * 24 * E[1] * Math.min(1, v * 6); g = c.createLinearGradient(xe, 0, xe + tk, 0); g.addColorStop(0, sg < 0 ? '#ffe0b0' : '#e2ecff'); g.addColorStop(0.14, sg < 0 ? '#b8602c' : '#5f86d8'); g.addColorStop(1, sg < 0 ? '#3a180c' : '#152448'); c.fillStyle = g; c.beginPath(); c.moveTo(xe, y0(E[1])); c.lineTo(xe + tk, y0(E[1] * 0.985)); c.lineTo(xe + tk, y1(E[1] * 0.985)); c.lineTo(xe, y1(E[1])); c.fill();
          const ky = E[1], s4 = Math.floor(t / 4), fa = Math.min(1, v * 6) * (1 - v);
          if (sg < 0) { for (let i = 0; i < 3; i++) uSparks(c, xe, y0(ky) + (y1(ky) - y0(ky)) * (0.25 + 0.3 * i), 12, 70 + i * 9 + Math.floor((t + i * 11) / 34) * 5, (t + i * 11) % 34, { dir: -0.7, spread: 0.8, sp: 0.8, r0: 0 }); }
          else uBolt(c, xe + 30 * h(s4), y0(ky) - 10, xe + 4, y1(ky), s4 * 3.7 + 2, { w: 4.2, a: fa * (1 - (t % 4) / 7), br: 5, amp: 0.13 });
        }
      }
    }
    c.restore();
  }
  // 雷：从天上劈到门缝底，头几格最亮，换三次样子；火星和电花从门缝往两边迸
  if (t < DR_T.bolt) { const q = 1 - t / DR_T.bolt, s = Math.floor(t / 4); uGlow(c, 640, 20, 420, '190,214,255', 0.9 * q); uGlow(c, 640, 690, 300, '190,214,255', 0.8 * q, 0.5); uBolt(c, 640 + 70 * (h(s) - 0.5), -40, 640, 640, s * 5 + 41, { w: 11 * (0.4 + 0.6 * q), a: Math.min(1, q * 1.5), br: 7, amp: 0.16 }); uBolt(c, 590 + 100 * h(s + 3), -40, 640, 300, s * 7 + 13, { w: 4, a: q, br: 4, amp: 0.26 }); }
  if (t < 60) { uSparks(c, 640, 560, 40, 29, t, { dir: Math.PI + 0.6, spread: 0.9, sp: 1.25, sz: 1.2 }); uSparks(c, 640, 560, 40, 9, t, { dir: -0.6, spread: 0.9, sp: 1.25, blue: 1, sz: 1.2 }); }
  { const q = Math.exp(-t / 22); if (q > 0.02) uGlow(c, 640, 126.7 + 12.8 * DR_LOGO.y * (1 - p), 420, '255,214,150', 0.55 * q, 0.42); }   // 字被雷点亮
  if (t < 7) { c.fillStyle = `rgba(238,243,255,${0.62 * Math.pow(1 - t / 7, 1.5)})`; c.fillRect(-vx, 0, DR.vw, H); }   // 只闪一下，门上刻的字也在这一下换成飞起来的字
  if (t > DR_T.free) $('door').style.pointerEvents = 'none';   // 按键升到一半：可以按了
}
