// ================= 触屏按键后面的人：发光轮廓 =================
// 人走到按键后面时，按键照旧，只在按键那一圈里画出他的发光轮廓（里面淡淡一层他的颜色），图标和字永远在最上面。
// 每个按键里垫一张小画布（在底色和图标之间，不收触摸）；没人在后面就藏起来、什么都不画。
// 纯画面：只读对战状态；位置用按键摆放时算好的 TBPOS 和这一帧的镜头换算，手机竖着拿、宽屏、拖过按键、改过大小都对得上。
const TBPOS = {};   // 按键在画面上的圆心和半径（对战区单位，左上角是视野左上角），placeOne 里算
const BEH = { cam: null, cv: {}, on: {}, sil: [], n: 0, last: -9 };
const BW = 400, BH = 370, BX = 200, BY = 312;   // 剪影那张小图盖住人周围多大一块、脚在哪里
function behindReset() { for (const id in BEH.on) { if (BEH.on[id]) { BEH.cv[id].style.display = 'none'; BEH.on[id] = false; } } }
// 做一张轮廓图：先画实心剪影，再往六个方向各挪一点叠成一圈，掏掉中间，剩下的就是轮廓；外面的光晕用缩到很小再放大的剪影。
// 省电：图只有画面的一半多一点大（轮廓本来就是柔的，看不出来），只做按键盖住的那一块 R
function behindSil(F, i, col, q, R) {
  const S = BEH.sil[i] || (BEH.sil[i] = [0, 1, 2].map(() => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; })), [a, o, t] = S;
  const x0 = Math.max(0, Math.floor(R[0] - 8)), y0 = Math.max(0, Math.floor(R[1] - 8)), w = Math.ceil((Math.min(BW, R[2] + 8) - x0) * q), h = Math.ceil((Math.min(BH, R[3] + 8) - y0) * q); if (w < 2 || h < 2) { S.box = null; return; }
  const cw = Math.ceil(BW * q), chh = Math.ceil(BH * q), tw = Math.ceil(cw / 5), th = Math.ceil(chh / 5), sw = Math.max(1, Math.round(w / 5)), sh = Math.max(1, Math.round(h / 5));
  for (const [s, W0, H0, w1, h1] of [[a, cw, chh, w, h], [o, cw, chh, w, h], [t, tw + 1, th + 1, sw, sh]]) { const x = s.x; if (s.c.width !== W0 || s.c.height !== H0) { s.c.width = W0; s.c.height = H0; } x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w1 + 2, h1 + 2); }
  a.x.save(); a.x.beginPath(); a.x.rect(0, 0, w, h); a.x.clip(); a.x.setTransform(q, 0, 0, q, (BX - x0 - F.x) * q, (BY - y0 - F.y) * q); drawFighter(a.x, F, col); a.x.restore();
  const put = (dx, dy) => o.x.drawImage(a.c, 0, 0, w, h, dx, dy, w, h);
  t.x.drawImage(a.c, 0, 0, w, h, 0, 0, sw, sh); o.x.globalAlpha = 0.6; o.x.drawImage(t.c, 0, 0, sw, sh, 0, 0, w, h);
  o.x.globalAlpha = 1; for (let k = 0; k < 6; k++) put(Math.cos(k * TAU / 6) * 3 * q, Math.sin(k * TAU / 6) * 3 * q);
  o.x.globalCompositeOperation = 'destination-out'; put(0, 0);
  o.x.globalCompositeOperation = 'source-over'; o.x.globalAlpha = 0.2; put(0, 0); o.x.globalAlpha = 1;
  S.box = [x0, y0, w, h, q]; S.R = R.slice(); S.ser = F.actSerial + F.state;
}
function updateBehind() {
  const g = game, M = BEH.cam;
  if (!M || g.mode !== 'fight' || !g.p1 || LE.on || cineOn || g.vs || ultView() || !touchEl.classList.contains('show')) { behindReset(); return; }
  const z = Math.hypot(M.a, M.b) / K, P = []; BEH.n++;   // z：镜头推近了多少
  for (const F of [g.p1, g.p2]) {
    if (F.hidden > 0 || F.state === 'held') { P.push(null); continue; }
    const low = F.state === 'down' || F.state === 'ko' || (F.state === 'launched' && F.pose.ly > 0.5), hw = (low ? 125 : F.state === 'action' ? 105 : F.bulkT > 0 ? 76 : 62) * z, hh = (low ? 80 : F.bulkT > 0 ? 265 : 248) * z;
    P.push({ F, x: (M.a * F.x + M.c * F.y + M.e) / K, y: (M.b * F.x + M.d * F.y + M.f) / K, hw, hh, R: null });
  }
  const q = clamp(K * z * 0.55, 0.35, lite() ? 0.42 : 0.55), same = g.p1.ch === g.p2.ch, L = [];
  for (const id in TBPOS) {
    const b = TBPOS[id], hit = P.filter(p => p && Math.hypot(Math.max(0, Math.abs(b.x - p.x) - p.hw), Math.max(0, p.y - p.hh - b.y, b.y - p.y - 8)) < b.r);
    if (!hit.length) { if (BEH.on[id]) { BEH.cv[id].style.display = 'none'; BEH.on[id] = false; } continue; }
    L.push([id, b, hit]); for (const p of hit) { const x = (b.x - p.x) / z + BX, y = (b.y - p.y) / z + BY, r = b.r / z, R = p.R || (p.R = [1e4, 1e4, -1e4, -1e4]); R[0] = Math.min(R[0], x - r); R[1] = Math.min(R[1], y - r); R[2] = Math.max(R[2], x + r); R[3] = Math.max(R[3], y + r); }
  }
  // 两个人的轮廓图轮流重做（各隔一帧一次），贴到按键上的位置每帧都是准的；刚走到按键后面、一下子换了位置或换了招，当帧就做
  P.forEach((p, i) => {
    if (!p || !p.R) { if (BEH.sil[i]) BEH.sil[i].box = null; return; }
    const S = BEH.sil[i], R = p.R, o = S && S.box && S.R, far = !o || S.box[4] !== q || Math.abs(R[0] - o[0]) > 7 || Math.abs(R[1] - o[1]) > 7 || Math.abs(R[2] - o[2]) > 7 || Math.abs(R[3] - o[3]) > 7;
    if (far || (BEH.n + i) % 2 === 0) behindSil(p.F, i, same && i ? '#fff3d8' : BEH_COL[p.F.id] || p.F.ch.col, q, R);   // 两边同一个人：右边那位用米白
  });
  for (const [id, b, hit] of L) {
    let c = BEH.cv[id]; if (!c) { const el = id === 'stick' ? stickEl : TBEL[id]; if (!el) continue; c = BEH.cv[id] = document.createElement('canvas'); c.className = 'beh'; el.insertBefore(c, el.querySelector('.ring,.ic,.ar')); }
    if (!BEH.on[id]) { c.style.display = 'block'; BEH.on[id] = true; }
    const s = q / z, n = Math.max(8, Math.ceil(b.r * 2 * s)), x = c.getContext('2d'); if (c.width !== n) c.width = c.height = n; else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, n, n); }
    for (const p of hit) {
      const S = BEH.sil[p.F === g.p1 ? 0 : 1], B = S && S.box; if (!B) continue; const X = (p.x - b.x + b.r) * s + (B[0] - BX) * q, Y = (p.y - b.y + b.r) * s + (B[1] - BY) * q;
      const sx = Math.max(0, -X), sy = Math.max(0, -Y), w = Math.min(B[2] - sx, n - Math.max(0, X)), h = Math.min(B[3] - sy, n - Math.max(0, Y)); if (w > 0 && h > 0) x.drawImage(S[1].c, sx, sy, w, h, X + sx, Y + sy, w, h);
    }
  }
}
const BEH_COL = { red: '#ff8a6a', gold: '#ffdc4a', dark: '#b79cff' };   // 比角色本来的颜色亮一点，压在深色按键上才看得清
