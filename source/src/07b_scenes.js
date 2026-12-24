// ================= 照片演出：开场 VS 画面 / 奥义画面 / 受击画面 / 胜利画面 / 失败画面 =================
// 帧数都在 tick 里推进（联机时双方同一帧开始、同一帧结束），这里的函数只负责画，不改对战状态。
const VS_DUR = 170, VS_OUT = 18, VS_SKIP = 30;    // 开场 VS 画面总长 / 最后多少帧是两半分开的退场 / 多少帧后可以点击跳过（只限人机）
const CUT_DUR = 108, CUT_PHOTO = 40;        // 奥义演出总长；前 40 帧是原来的眼部特写，之后换成照片
const REACT_DUR = 110;                      // 被奥义打中后的受击画面
const FIN_WIN = 300, FIN_LOSE = 270, FIN_SKIP = 40;   // 胜利画面 / 失败画面 / 播放多少帧后可以点击跳过
const ULT_SRC = { fist: 1, bulk: 1, shade: 1 };       // 这些伤害来源算“被奥义打中”（普攻和小技能不算）
// 照片裁切时对准的位置（0~1，相对整张图）
const PIC_FOCUS = { vsA: [0.48, 0.38], vsB: [0.45, 0.45], ultA: [0.5, 0.45], ultB: [0.5, 0.5], hitA: [0.5, 0.5], hitB: [0.45, 0.55], winA: [0.5, 0.42], winB: [0.5, 0.3], loseA: [0.5, 0.4], loseB: [0.5, 0.32], vsD: [0.5, 0.52], ultD: [0.5, 0.45], hitD: [0.5, 0.45], winD: [0.5, 0.8], loseD: [0.5, 0.8] };

const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const easeBack = k => { k = clamp(k, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const hash01 = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const CJK = '"RDSerif","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';

// ---------- 对战逻辑里的钩子 ----------
// 开场 VS 画面：每场比赛第一回合之前播一次；播放期间对战停住（联机双方都从第 0 帧开始，所以同步）
function vsTick() {
  const v = game.vs; if (!v) return false;
  v.t++;
  if (v.t === 1) sfx('vs');   // 吸 0.4 秒，第 24 帧两人撞上时正好砸下来
  if (v.t === VS_DUR - VS_OUT) sfx('swing');
  if (v.t >= VS_DUR) { game.vs = null; updateTouch(); }
  return true;
}
function skipVs() {
  const v = game.vs; if (!v || game.online || v.t < VS_SKIP) return;   // 联机不能跳（两边要同一帧开打）
  if (v.t < VS_DUR - VS_OUT) v.t = VS_DUR - VS_OUT;
}
function noteUltHit(att, def) {
  if (game.demo) return;
  const key = att.side + ':' + (att.ultN || 0);          // 每次奥义只播一次受击画面
  if (game.reactKey === key) return;
  game.reactKey = key; game.react = { a: att, v: def, t: -1, wait: 0 };
}
// 奥义还能不能再打中人（火龙 / 奶牛 / 落雷还没出完或者还没打完）
function ultBusy(F) {
  if (F.state === 'ultwait') return true;
  if (F.actName === F.id + '_ult' && F.actF <= (F.act.lastSpawn || 0)) return true;
  return false;
}
// 返回 true 表示正在播受击画面（这一帧对战暂停）
function reactTick() {
  const r = game.react; if (!r) return false;
  if (r.t < 0) {                                          // 等奥义整段放完再播
    r.wait++; r.calm = ultBusy(r.a) ? 0 : (r.calm || 0) + 1;
    if (r.wait < 820 && r.calm < 30) return false;       // 最后一下打完再停半秒，让击飞看得见
    r.t = 0; if (!game.koPend) sfx('heavy'); sfx('splat');
    if (game.koPend) { game.koPend = false; sfx('koland_' + game.koBy); }   // 奥义打死：K.O. 声和受击画面一起出来
  }
  r.t++;
  if (r.t === 8) sfx('hit');
  if (r.t >= REACT_DUR) game.react = null;
  return true;
}
function startFinale(w) {
  const l = w.opp;
  if (!IMG[w.ch.pics.win] || !IMG[l.ch.pics.lose]) return false;
  game.mode = 'finale'; game.fin = { w, l, part: 0, t: 0 };
  return true;
}
function finaleTick() {
  const f = game.fin; if (!f) return;
  f.t++;
  if (f.part === 0) {
    if (f.t === 26) { sfx('heavy'); sfx('win'); }
    if (f.t === 34) AU.voice(f.w.id + 'Win');   // 赢家的胜利语音：安皇「哈哈哈哈哈操」，隆帝用玩家录的那句
    if (f.t >= FIN_WIN) { f.part = 1; f.t = 0; }
  } else {
    if (f.t === 4) sfx('lose');
    if (f.t === 58) sfx('crack');
    if (f.t >= FIN_LOSE) endFinale();
  }
}
function skipFinale() {
  const f = game.fin; if (!f || game.mode !== 'finale' || f.t < FIN_SKIP) return;
  sfx('select');
  if (f.part === 0) { f.part = 1; f.t = 0; } else endFinale();
}
function endFinale() {
  game.fin = null; game.mode = 'result'; showResult(); updateTouch();
}

// ---------- 画图小工具 ----------
function picFit(im, maxW, maxH, minA = 0.62, maxA = 1.35) {
  const a = clamp(im.width / im.height, minA, maxA);
  let w = maxW, h = w / a; if (h > maxH) { h = maxH; w = h * a; }
  return [w, h];
}
// 按“铺满”方式把照片画进矩形（多出来的部分按对准位置裁掉）
function picDraw(ctx, key, im, x, y, w, h, zoom = 1) {
  const f = PIC_FOCUS[key] || [0.5, 0.5];
  const s = Math.max(w / im.width, h / im.height) * zoom, sw = w / s, sh = h / s;
  const sx = clamp(f[0] * im.width - sw / 2, 0, im.width - sw), sy = clamp(f[1] * im.height - sh / 2, 0, im.height - sh);
  ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
}
const GRAYS = {};
function grayPic(key) {
  if (key in GRAYS) return GRAYS[key];
  const im = IMG[key]; let c = null;
  if (im) {
    try {
      c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; p[i] = l * 0.9; p[i + 1] = l * 0.96; p[i + 2] = Math.min(255, l * 1.1 + 8); }
      x.putImageData(d, 0, 0);
    } catch (e) { c = null; }
  }
  return (GRAYS[key] = c);
}
function rays(ctx, cx, cy, n, rot, col, alpha, r = 1700) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.fillStyle = col; ctx.globalAlpha *= alpha;
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = a0 + TAU / n / 2; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r); ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r); ctx.closePath(); }
  ctx.fill(); ctx.restore();
}
// 漫画里的集中线
function focusLines(ctx, cx, cy, seed, inner, col, alpha) {
  ctx.save(); ctx.fillStyle = col; ctx.globalAlpha *= alpha; ctx.beginPath();
  for (let i = 0; i < 80; i++) {
    const a = (i + hash01(seed * 7 + i) * 0.8) / 80 * TAU, wd = 0.004 + hash01(seed * 13 + i) * 0.013;
    const r0 = inner + hash01(seed * 3 + i) * 160, r1 = 1500;
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a - wd) * r1, cy + Math.sin(a - wd) * r1);
    ctx.lineTo(cx + Math.cos(a + wd) * r1, cy + Math.sin(a + wd) * r1);
    ctx.closePath();
  }
  ctx.fill(); ctx.restore();
}
// 照片外框（以原点为中心）
function picFrame(ctx, w, h, b, fill, edge) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 12;
  ctx.fillStyle = fill; ctx.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2);
  ctx.restore();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 5; ctx.strokeRect(-w / 2 - b - 2.5, -h / 2 - b - 2.5, w + b * 2 + 5, h + b * 2 + 5); }
}
// 斜着扫过照片的高光，k 从 0 到 1
function shine(ctx, w, h, k) {
  if (k <= 0 || k >= 1) return;
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  ctx.rotate(0.35);
  const x = -w - 160 + (w * 2 + 320) * k, g = ctx.createLinearGradient(x - 80, 0, x + 80, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - 80, -h * 1.5, 160, h * 3);
  ctx.restore();
}
// 照片上的裂纹（像玻璃被砸裂），k 控制裂到多长
function cracks(ctx, x0, y0, seed, k, len, lw = 1) {
  if (k <= 0) return;
  k = Math.min(1, k);
  const H1 = i => hash01(seed * 31 + i);
  const segs = [], mains = [];
  const line = (x, y, a, L, n, id, jit) => {
    const pts = [[x, y]];
    for (let s = 1; s <= n; s++) { a += (H1(id * 17 + s) - 0.5) * jit; const d = L / n * (0.6 + H1(id * 23 + s) * 0.8); x += Math.cos(a) * d; y += Math.sin(a) * d; pts.push([x, y]); }
    return pts;
  };
  const N = 7;
  for (let j = 0; j < N; j++) {
    const a = j / N * TAU + (H1(j) - 0.5) * 0.8, L = len * (0.45 + H1(j + 20) * 0.65) * k;
    const pts = line(x0, y0, a, L, 6, j, 0.9); mains.push(pts); segs.push(pts);
    if (H1(j + 40) < 0.6) { const q = pts[2 + (H1(j + 41) * 2 | 0)]; segs.push(line(q[0], q[1], a + (H1(j + 42) < 0.5 ? -1 : 1) * (0.5 + H1(j + 43) * 0.5), L * 0.35, 3, j + 60, 0.7)); }
  }
  // 横向连接的碎纹（只连一部分，避免像蜘蛛网）
  if (k > 0.5) for (let j = 0; j < N; j++) {
    if (H1(j + 80) < 0.4) continue;
    const i = 1 + (H1(j + 81) * 2 | 0), p = mains[j][i], q = mains[(j + 1) % N][Math.min(6, i + (H1(j + 82) < 0.5 ? 0 : 1))];
    const mx = (p[0] + q[0]) / 2 + (H1(j + 83) - 0.5) * 30, my = (p[1] + q[1]) / 2 + (H1(j + 84) - 0.5) * 30;
    segs.push([p, [mx, my], q]);
  }
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [w0, col] of [[4, 'rgba(0,0,0,0.45)'], [1.5, 'rgba(255,255,255,0.85)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = w0 * lw; ctx.beginPath();
    for (const p of segs) { ctx.moveTo(p[0][0], p[0][1]); for (const q of p) ctx.lineTo(q[0], q[1]); }
    ctx.stroke();
  }
  // 砸中的那一点发白
  const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, 40); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x0, y0, 40, 0, TAU); ctx.fill();
  ctx.restore();
}
// 逐字“盖章”出现的大字。fx(i, k) 可以给每个字加位移 / 旋转
function stampText(ctx, s, cx, cy, size, t, step, cols, stroke, fx) {
  ctx.save();
  ctx.font = `900 ${size}px ${CJK}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const chars = [...s], ws = chars.map(c => ctx.measureText(c).width), gap = size * 0.06;
  let x = cx - (ws.reduce((a, b) => a + b, 0) + gap * (chars.length - 1)) / 2;
  chars.forEach((c, i) => {
    const k = (t - i * step) / 7;
    if (k > 0) {
      const sc = k < 1 ? 2.4 - 1.4 * easeOut(k) : 1, o = fx ? fx(i, k) : null;
      ctx.save(); ctx.translate(x + ws[i] / 2, cy + (o ? o.dy || 0 : 0)); ctx.rotate(o ? o.rot || 0 : 0); ctx.scale(sc, sc);
      ctx.globalAlpha *= clamp(k * 1.6, 0, 1);
      ctx.lineWidth = size * 0.16; ctx.strokeStyle = stroke; ctx.strokeText(c, 0, 0);
      const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
      ctx.fillStyle = g; ctx.fillText(c, 0, 0);
      ctx.restore();
    }
    x += ws[i] + gap;
  });
  ctx.restore();
}
function outlined(ctx, s, x, y, size, fill, stroke, lw, weight = 800) {
  ctx.font = `${weight} ${size}px ${CJK}`; ctx.lineJoin = 'round';
  ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
// ---------- 新的照片演出：同一套「墨底 + 细金线 + 光」，照片铺满、真火真电，不用彩带彩纸粗描边 ----------
const PBLUR = {};
PIC_FOCUS.winA = [0.5, 0.2]; PIC_FOCUS.winB = [0.5, 0.22];
const slabW = im => im ? clamp(620 * im.width / im.height, 400, 560) : 500;   // 照片板跟着照片的长宽走，头不会被裁掉
function picBlur(key) {   // 照片糊成一团光当底：先缩到很小再一级级放大，不用 filter（苹果手机不支持）
  if (PBLUR[key]) return PBLUR[key]; const im = IMG[key]; if (!im) return null;
  let src = im, c = null; for (const w of [160, 48, 20, 40, 96, 220]) { c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * im.height / im.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); src = c; }
  return (PBLUR[key] = c);
}
const PGOLD = ['#fffdf6', '#f4e7c8', '#c99b55', '#e2c38a', '#a77c3e'];
function goldText(ctx, s, x, y, size, o = {}) {   // 主页标题那种金字：细暗边 + 柔影，不描粗边
  ctx.save(); ctx.font = `900 ${size}px ${FD}`; ctx.textBaseline = 'middle'; if (o.sp) ctx.letterSpacing = o.sp + 'px'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = size * 0.22; ctx.shadowOffsetY = size * 0.05; ctx.lineWidth = size * 0.045; ctx.strokeStyle = 'rgba(26,12,6,0.9)'; ctx.strokeText(s, x, y);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  const c = o.cols || PGOLD, g = ctx.createLinearGradient(0, y - size * 0.46, 0, y + size * 0.46); [0, 0.42, 0.5, 0.74, 1].forEach((p, i) => g.addColorStop(p, c[i])); ctx.fillStyle = g; ctx.fillText(s, x, y);
  if (o.shine > 0 && o.shine < 1) { const w = ctx.measureText(s).width, l = ctx.textAlign === 'right' ? x - w : ctx.textAlign === 'center' ? x - w / 2 : x, q = l + (w + 200) * o.shine - 100, h = ctx.createLinearGradient(q - 60, 0, q + 60, 30); h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(0.5, 'rgba(255,255,255,0.9)'); h.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = h; ctx.fillText(s, x, y); }
  ctx.restore();
}
function thinText(ctx, s, x, y, size, col = '#f3ecdf', sp = 0, f = FD, w = 900) { ctx.save(); ctx.font = `${w} ${size}px ${f}`; ctx.textBaseline = 'middle'; ctx.letterSpacing = sp + 'px'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 1; ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore(); }
function hair(ctx, x0, x1, y, a = 1, col = '201,165,102') { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), y - 0.75, Math.abs(x1 - x0), 1.5); }
// 一排黑火：根部连成一片，高矮不一（暗属性的底）
function darkFire(ctx, x0, x1, y, h, t, a = 1) {
  const step = lite() ? 84 : 56, n = Math.ceil((x1 - x0) / step); ctx.save(); ctx.globalAlpha *= a; const A = ctx.globalAlpha;
  for (let L = 0; L < 2; L++) for (let i = 0; i <= n; i++) { if (L && lite()) break; const s = i * 5.3 + L * 77, hh = h * (0.5 + 0.7 * uHash(s + 1) * (0.8 + 0.2 * Math.sin(t * 0.2 + s))) * (L ? 0.72 : 1); uFlame(ctx, x0 + (i + (uHash(s) - 0.5) * 0.9 + L * 0.5) * step, y + hh * 0.14, hh, t * (0.85 + 0.3 * uHash(s + 2)) + s * 3.1, { tint: 'dark', a: A * (L ? 0.95 : 0.8), flip: uHash(s + 3) > 0.5, wide: 1.5 + 0.8 * uHash(s + 4), rot: (uHash(s + 5) - 0.5) * 0.24 }); }
  ctx.restore();
}
// 影子碎片：慢慢往上飘的小黑片，紫边
function darkMotes(ctx, n, t, a) {
  if (lite()) n >>= 1; ctx.save(); const A = ctx.globalAlpha * a;
  for (let i = 0; i < n; i++) { const sp = 1 + 2.6 * uHash(i + 50), y = H + 30 - ((t * sp + uHash(i + 99) * (H + 60)) % (H + 60)), x = -VX + uHash(i) * VW + 24 * Math.sin(t * 0.03 + i * 1.7), r = 3 + 9 * uHash(i + 3) * uHash(i + 8); ctx.globalAlpha = A * (0.35 + 0.65 * uHash(i + 21)) * clamp(y / 160, 0, 1); ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.02 * (uHash(i + 5) - 0.5) * 4 + i); ctx.beginPath(); ctx.moveTo(r * 1.5, 0); ctx.lineTo(0, r * 0.5); ctx.lineTo(-r * 1.2, 0); ctx.lineTo(0, -r * 0.45); ctx.closePath(); ctx.fillStyle = i % 3 ? '#0c0619' : '#a884ff'; ctx.fill(); ctx.strokeStyle = 'rgba(190,160,255,0.9)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
// 角色的元素：隆帝脚下一排真火 + 余烬，安皇是劈下来的电 + 蓝光点，暗的是黑火 + 影子碎片
function elemBack(ctx, id, x, y, t, a) {
  if (id === 'red') { ctx.save(); ctx.globalAlpha *= a; uFireWall(ctx, x - 420, x + 420, y, 330, t * 0.42, { a: 0.9 }); ctx.restore(); uGlow(ctx, x, y - 30, 620, '255,110,40', 0.42 * a, 0.5); }
  else if (id === 'dark') { ctx.save(); ctx.globalAlpha *= a; darkFire(ctx, x - 420, x + 420, y, 330, t * 0.42); ctx.restore(); uGlow(ctx, x, y - 60, 620, RGB.dark, 0.4 * a, 0.6); }
  else { uGlow(ctx, x, y - 260, 620, '80,150,255', 0.32 * a, 0.9); const s = Math.floor(t / 5), q = 1 - (t % 5) / 7; for (let i = 0; i < 3; i++) uBolt(ctx, x - 330 + i * 330 + uHash(s + i * 9) * 120, -40, x - 300 + i * 300 + uHash(s * 3 + i) * 160, y + 10, s * 5 + i, { w: 4.5, a: a * q * (i === s % 3 ? 1 : 0.45), rgb: '90,170,255', br: 5 }); }
}
function photoBg(ctx, key, ch, dark = 0.62) {
  const b = picBlur(key); ctx.fillStyle = '#0a070c'; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
  if (b) { const s = Math.max((VW + 60) / b.width, (H + 60) / b.height) * 1.1, w = b.width * s, h = b.height * s; ctx.drawImage(b, W / 2 - w / 2, H / 2 - h / 2, w, h); }
  ctx.fillStyle = `rgba(8,6,10,${dark})`; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
}
// 斜切照片板：整张脸都在，四周压暗、泛一点角色色的边光，外面一圈细金线
function slabPath(ctx, w, h, k = 0.09, o = 0) { const s = h * k; ctx.beginPath(); ctx.moveTo(-w / 2 + s - o, -h / 2 - o); ctx.lineTo(w / 2 + s + o, -h / 2 - o); ctx.lineTo(w / 2 - s + o, h / 2 + o); ctx.lineTo(-w / 2 - s - o, h / 2 + o); ctx.closePath(); }
function slab(ctx, key, ch, w, h, t, o = {}) {
  const im = o.im || IMG[key];
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18; slabPath(ctx, w, h); ctx.fillStyle = '#0a070c'; ctx.fill(); ctx.restore();
  ctx.save(); slabPath(ctx, w, h); ctx.clip(); const s = h * 0.09;
  if (im) { picDraw(ctx, key, im, -w / 2 - s, -h / 2, w + 2 * s, h, 1.02 + t * 0.0005); if (o.gray && o.gim) { ctx.save(); ctx.globalAlpha *= o.gray; picDraw(ctx, key, o.gim, -w / 2 - s, -h / 2, w + 2 * s, h, 1.02 + t * 0.0005); ctx.restore(); } }
  let g = ctx.createLinearGradient(0, h * 0.12, 0, h / 2); g.addColorStop(0, 'rgba(6,4,8,0)'); g.addColorStop(1, 'rgba(6,4,8,0.82)'); ctx.fillStyle = g; ctx.fillRect(-w, -h, w * 2, h * 2);
  g = ctx.createLinearGradient(-w / 2 - s, 0, w / 2 + s, 0); g.addColorStop(0, `rgba(${ch.rgb},${o.edge === undefined ? 0.5 : o.edge})`); g.addColorStop(0.28, `rgba(${ch.rgb},0)`); g.addColorStop(0.75, 'rgba(6,4,8,0)'); g.addColorStop(1, 'rgba(6,4,8,0.55)'); ctx.fillStyle = g; ctx.fillRect(-w, -h, w * 2, h * 2);
  if (o.shine > 0 && o.shine < 1) { const x = -w + w * 2.2 * o.shine; g = ctx.createLinearGradient(x - 90, 0, x + 90, 40); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,250,235,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-w, -h, w * 2, h * 2); }
  ctx.restore();
  g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); if (o.cold) { g.addColorStop(0, '#dfe6ee'); g.addColorStop(1, '#59626e'); } else { g.addColorStop(0, '#fff6df'); g.addColorStop(0.45, '#c9a566'); g.addColorStop(0.7, '#f4e2b8'); g.addColorStop(1, '#8a6330'); }
  ctx.strokeStyle = g; slabPath(ctx, w, h); ctx.lineWidth = 2.5; ctx.stroke(); ctx.save(); ctx.globalAlpha *= 0.45; slabPath(ctx, w, h, 0.09, 9); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
}
function sealStamp(ctx, s, x, y, size, k, col = '#b8321f') {   // 朱红印章：竖排两个字，砸上去
  if (k <= 0) return; const sc = k < 1 ? 2.2 - 1.2 * easeOut(k) : 1, h = size * (s.length * 1.12 + 0.5), w = size * 1.5;
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.07); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(k * 1.5, 0, 0.96); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16; ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(246,238,224,0.8)'; ctx.lineWidth = size * 0.045; ctx.strokeRect(-w / 2 + size * 0.11, -h / 2 + size * 0.11, w - size * 0.22, h - size * 0.22);
  ctx.fillStyle = '#f6eee0'; ctx.font = `900 ${size}px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; [...s].forEach((c, i) => ctx.fillText(c, 0, (i - (s.length - 1) / 2) * size * 1.1 + size * 0.02)); ctx.restore();
}

// ---------- 开场 VS 画面 ----------
function drawVs(ctx) {
  const G = game, t = G.vs.t, ex = t - (VS_DUR - VS_OUT), eK = ex > 0 ? ex / VS_OUT : 0, sT = W / 2 + 90, sB = W / 2 - 90, slam = t >= 24 ? Math.max(0, 1 - (t - 24) / 16) : 0, A = -VX - 40, B = W + VX + 40;
  ctx.save(); ctx.translate((hash01(t * 2.7) - 0.5) * 20 * slam, (hash01(t * 4.3) - 0.5) * 14 * slam);
  if (!eK) { ctx.fillStyle = '#070509'; ctx.fillRect(A, -30, B - A, H + 60); }
  for (const side of [0, 1]) {
    const F = side ? G.p2 : G.p1, ch = F.ch, key = ch.pics.vs, im = IMG[key], s = side ? 1 : -1, off = s * ((1 - easeOut(t / 16)) * VW * 0.8 + easeOut(eK) * eK * VW * 0.75);
    ctx.save(); ctx.translate(off, 0); ctx.save(); ctx.beginPath(); if (side) { ctx.moveTo(sT, -30); ctx.lineTo(B, -30); ctx.lineTo(B, H + 30); ctx.lineTo(sB, H + 30); } else { ctx.moveTo(A, -30); ctx.lineTo(sT, -30); ctx.lineTo(sB, H + 30); ctx.lineTo(A, H + 30); } ctx.closePath(); ctx.clip();
    const rx = side ? sB - 10 : A, rw = side ? B - sB + 10 : sT - A + 10; ctx.fillStyle = '#0b0710'; ctx.fillRect(A, -30, B - A, H + 60);
    if (im) picDraw(ctx, key, im, rx - s * 0, -10, rw, H + 20, 1.03 + t * 0.0006);   // 照片铺满半边，宽屏手机也不留黑带
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; let g = ctx.createLinearGradient(side ? B : A, 0, W / 2, 0); g.addColorStop(0, side ? '#6c6876' : '#6a4c50'); g.addColorStop(0.55, side ? '#f2eef4' : '#f8e4dc'); g.addColorStop(1, side ? '#fbeec8' : '#fbc8b0'); ctx.fillStyle = g; ctx.fillRect(A, -30, B - A, H + 60); ctx.restore();
    g = ctx.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(5,3,7,0)'); g.addColorStop(0.75, 'rgba(5,3,7,0.78)'); g.addColorStop(1, 'rgba(5,3,7,0.95)'); ctx.fillStyle = g; ctx.fillRect(A, -30, B - A, H + 60); g = ctx.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, 'rgba(5,3,7,0.7)'); g.addColorStop(1, 'rgba(5,3,7,0)'); ctx.fillStyle = g; ctx.fillRect(A, -30, B - A, 190);
    if (F.id === 'red') { ctx.save(); ctx.globalAlpha *= 0.8; uFireWall(ctx, rx - 40, rx + rw + 40, H + 92, 210, t * 0.42 + side * 5, { a: 0.85 }); ctx.restore(); uEmbers(ctx, 40, t, 0.9); }
    else if (F.id === 'dark') { darkFire(ctx, rx - 40, rx + rw + 40, H + 88, 220, t * 0.42 + side * 5); uGlow(ctx, rx + rw / 2, H, 560, RGB.dark, 0.36, 0.34); darkMotes(ctx, 30, t, 0.9); }
    else { const q = Math.floor(t / 4), d = 1 - (t % 4) / 6; for (let i = 0; i < 2; i++) uBolt(ctx, rx + rw * (0.15 + 0.7 * uHash(q + i * 7)), H + 20, rx + rw * (0.1 + 0.8 * uHash(q * 3 + i)), H - 210, q * 3 + i, { w: 3.4, a: d * 0.8, br: 5 }); uGlow(ctx, rx + rw / 2, H, 560, '70,140,255', 0.34, 0.34); uEmbers(ctx, 26, t, 0.7, true); }
    ctx.restore();
    const nx = side ? W + VX * 0.55 - 60 : 60 - VX * 0.55, nk = easeOut((t - 14) / 14); if (nk > 0) { ctx.save(); ctx.globalAlpha *= nk; ctx.textAlign = side ? 'right' : 'left'; ctx.translate(s * (1 - nk) * 140, 0); const lab = G.online ? (F === G.me ? '你' : '对手') : (F === G.p1 ? '玩家' : '电脑'); thinText(ctx, `${side ? '2P' : '1P'}  ${lab}`, nx, 452, 20, { red: '#ff8a72', gold: '#ffe08a', dark: '#cdb4ff' }[F.id], 4); goldText(ctx, F.name, nx, 532, Math.min(116, 430 / Math.max(2, [...F.name].length)), { sp: 8, shine: (t - 40) / 40 }); hair(ctx, side ? nx - 380 : nx + 380, side ? nx + 380 : nx - 380, 598, 0.8); thinText(ctx, ch.tag, nx, 620, 19, 'rgba(234,210,160,0.95)', 3); ctx.restore(); }
    ctx.restore();
  }
  if (t >= 14 && eK < 0.6) {   // 中缝：一道亮刃，火往左、电往右
    ctx.save(); ctx.globalAlpha *= 1 - eK / 0.6; ctx.globalCompositeOperation = 'lighter'; for (const [w, c] of [[70, 'rgba(255,150,70,0.10)'], [26, 'rgba(255,210,150,0.22)'], [8, 'rgba(255,240,214,0.75)'], [3, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(sT, -30); ctx.lineTo(sB, H + 30); ctx.stroke(); } ctx.restore();
    const q = Math.floor(t / 3); uBolt(ctx, sT + 4, -20, sB + 4, H + 20, q, { w: 3, a: 0.85 * (1 - eK), amp: 0.14, br: 6 });
  }
  const vk = (t - 22) / 8; if (vk > 0 && eK < 1) {
    ctx.save(); ctx.globalAlpha *= (1 - eK) * clamp(vk * 2, 0, 1); if (t >= 24) { uGlow(ctx, W / 2, 318, 330 + slam * 260, '255,190,110', 0.55 + slam * 0.45); if (t < 44) uRing(ctx, W / 2, 318, 90 + (t - 24) * 40, 26, '255,236,200', 1 - (t - 24) / 20, 0.8); }
    const sc = vk < 1 ? 3.4 - 2.4 * easeOut(vk) : 1; ctx.translate(W / 2, 318); ctx.rotate(-0.07); ctx.scale(sc, sc); ctx.font = `italic 600 210px ${FN}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 8; const g = ctx.createLinearGradient(0, -88, 0, 88); g.addColorStop(0, '#fffdf6'); g.addColorStop(0.46, '#f1e1bd'); g.addColorStop(0.5, '#b9853f'); g.addColorStop(0.78, '#e6c98f'); g.addColorStop(1, '#8a5f28'); ctx.fillStyle = g; ctx.fillText('VS', 0, 0); ctx.shadowColor = 'transparent'; ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,250,235,0.55)'; ctx.strokeText('VS', 0, 0); ctx.restore();
  }
  const sk = clamp((t - 30) / 10, 0, 1) * (1 - eK); if (sk > 0) { ctx.save(); ctx.globalAlpha *= sk; const pg = ctx.createLinearGradient(W / 2 - 220, 0, W / 2 + 220, 0); pg.addColorStop(0, 'rgba(8,6,10,0)'); pg.addColorStop(0.3, 'rgba(8,6,10,0.85)'); pg.addColorStop(0.7, 'rgba(8,6,10,0.85)'); pg.addColorStop(1, 'rgba(8,6,10,0)'); ctx.fillStyle = pg; ctx.fillRect(W / 2 - 220, 14, 440, 50); ctx.textAlign = 'center'; thinText(ctx, `${STAGES[G.stage] || ''} · 三局两胜`, W / 2, 40, 20, '#ead2a0', 5); hair(ctx, W / 2 - 200, W / 2 + 200, 64, 0.8); ctx.restore(); }
  ctx.restore();
  const fl = t >= 24 && t < 32 ? (32 - t) / 8 * 0.6 : 0, fe = ex > 0 && ex < 6 ? (6 - ex) / 6 * 0.4 : 0; if (fl + fe > 0) { ctx.fillStyle = `rgba(255,248,232,${fl + fe})`; ctx.fillRect(-VX, 0, VW, H); }
  if (!G.online && t > VS_SKIP && !eK) { ctx.save(); ctx.textAlign = 'center'; thinText(ctx, '点击跳过', W / 2, H - 24, 16, `rgba(243,236,223,${0.45 + Math.sin(t * 0.12) * 0.2})`, 4); ctx.restore(); }
}

// ---------- 奥义画面 ----------
function drawCutin(ctx) {
  const c = game.cutin, t = c.t;
  if (t < CUT_PHOTO + 6) drawCutBand(ctx, c, t);
  if (t >= CUT_PHOTO - 2) drawCutPhoto(ctx, c, t - CUT_PHOTO);
}
// 第一段：原来的斜条眼部特写
function drawCutBand(ctx, c, t) {
  const F = c.f, ch = F.ch;
  const inK = Math.min(1, t / 8), outK = t > CUT_PHOTO - 6 ? clamp((CUT_PHOTO + 6 - t) / 12, 0, 1) : 1;
  const dir = F.side === 0 ? 1 : -1;
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.62 * outK})`; ctx.fillRect(-VX, 0, VW, H);
  ctx.globalAlpha = 0.5 * outK; ctx.strokeStyle = ch.col; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const y = (i * 53 + t * 37) % H; ctx.beginPath(); ctx.moveTo(dir > 0 ? (t * 60 + i * 97) % VW - VX : W + VX - (t * 60 + i * 97) % VW, y); ctx.lineTo(dir > 0 ? (t * 60 + i * 97) % VW - VX - 300 : W + VX - (t * 60 + i * 97) % VW + 300, y); ctx.stroke(); }
  ctx.globalAlpha = outK;
  ctx.translate((1 - inK) * VW * -dir + (t > CUT_PHOTO - 6 ? (t - CUT_PHOTO + 6) * 40 * dir : 0), 0);
  // 斜条带从视野左边铺到右边（屏幕比 16:9 宽时也不断），sy(y, x) 是左端高 y 的那条斜线在 x 处的高度
  const XL = -VX, XR = W + VX, sy = (y, x) => y - 40 * x / W;
  const band = () => { ctx.beginPath(); ctx.moveTo(XL, sy(215, XL)); ctx.lineTo(XR, sy(215, XR)); ctx.lineTo(XR, sy(495, XR)); ctx.lineTo(XL, sy(495, XL)); ctx.closePath(); };
  ctx.save(); band(); ctx.clip();
  ctx.fillStyle = ch.col; ctx.fillRect(XL, 100, XR - XL, 480);
  const im = IMG[ch.cut];
  if (im) {
    const z = 1 + t * 0.0025, hh = 330 * z, ww = im.width / im.height * hh, ix = W / 2 - ww / 2;
    ctx.drawImage(im, ix, 335 - hh / 2, ww, hh);
    let gg = ctx.createLinearGradient(ix, 0, ix + 200, 0); gg.addColorStop(0, `rgba(${ch.rgb},1)`); gg.addColorStop(1, `rgba(${ch.rgb},0)`);
    ctx.fillStyle = gg; ctx.fillRect(ix - 1, 150, 201, 380);
    gg = ctx.createLinearGradient(ix + ww, 0, ix + ww - 200, 0); gg.addColorStop(0, `rgba(${ch.rgb},1)`); gg.addColorStop(1, `rgba(${ch.rgb},0)`);
    ctx.fillStyle = gg; ctx.fillRect(ix + ww - 200, 150, 201, 380);
  }
  const vg = ctx.createLinearGradient(0, 165, 0, 505); vg.addColorStop(0, 'rgba(0,0,0,0.55)'); vg.addColorStop(0.22, 'rgba(0,0,0,0)'); vg.addColorStop(0.78, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(XL, 100, XR - XL, 480);
  ctx.globalAlpha = 0.22 * outK; ctx.fillStyle = ctx.createPattern(halftone(), 'repeat'); ctx.fillRect(XL, 100, XR - XL, 480);   // 漫画网点
  ctx.restore();
  const edge = ys => { ctx.beginPath(); for (const y of ys) { ctx.moveTo(XL, sy(y, XL)); ctx.lineTo(XR, sy(y, XR)); } ctx.stroke(); };
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; edge([215, 495]);
  ctx.strokeStyle = ch.col; ctx.lineWidth = 3; edge([205, 505]);
  ctx.restore();
  // 角色名
  const nk = clamp((t - 8) / 8, 0, 1);
  if (nk > 0) {
    ctx.save(); ctx.globalAlpha = nk * outK; ctx.translate(dir > 0 ? W - 60 : 60, 560); ctx.rotate(-0.04);
    ctx.textAlign = dir > 0 ? 'right' : 'left'; ctx.textBaseline = 'middle';
    outlined(ctx, F.name, 0, 0, 44, '#fff', '#000', 8, 900);
    ctx.restore();
  }
}
// 第二段：角色照片砸进画面 + 奥义名逐字盖章
function drawCutPhoto(ctx, c, u) {
  const F = c.f, ch = F.ch, key = ch.pics.ult, im = IMG[key];
  const dir = F.side === 0 ? 1 : -1, end = c.dur - CUT_PHOTO;
  const inA = clamp((u + 2) / 6, 0, 1), outA = u > end - 10 ? clamp((end - u) / 10, 0, 1) : 1;
  const imp = u >= 12 ? Math.max(0, 1 - (u - 12) / 16) : 0;          // 落地冲击，屏幕跟着抖
  const cx = W / 2 - dir * 270, cy = 352;
  ctx.save();
  ctx.translate((hash01(u * 3.1) - 0.5) * 26 * imp, (hash01(u * 5.7) - 0.5) * 18 * imp);
  ctx.globalAlpha = inA * outA;
  ctx.fillStyle = 'rgba(8,6,14,0.84)'; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
  rays(ctx, cx, cy, 18, u * 0.012 * dir, ch.col, 0.18);
  // 速度线
  ctx.save(); ctx.strokeStyle = ch.col; ctx.globalAlpha *= 0.35; ctx.lineWidth = 3;
  for (let i = 0; i < 22; i++) {
    const y = hash01(i + 7) * H, sp = 50 + hash01(i + 9) * 40, x = ((u + 2) * sp + hash01(i) * W * 2) % (W + 600) - 300;
    const xx = dir > 0 ? x : W - x; ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx - dir * 260, y); ctx.stroke();
  }
  ctx.restore();
  // 火星（隆帝）/ 油光（安皇）
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (ch.id === 'red') {
    for (let i = 0; i < 46; i++) {
      const sp = 3 + hash01(i + 50) * 6, x = hash01(i) * W + Math.sin(u * 0.1 + i) * 20, y = H + 30 - ((u + 2) * sp + hash01(i + 99) * H) % (H + 60);
      const r = 2 + hash01(i + 3) * 5, g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      g.addColorStop(0, 'rgba(255,230,140,0.9)'); g.addColorStop(1, 'rgba(255,70,0,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r * 3, 0, TAU); ctx.fill();
    }
  } else if (ch.id === 'dark') {   // 暗：黑火从底下烧上来，影子碎片往上飘
    ctx.globalCompositeOperation = 'source-over'; darkFire(ctx, -VX - 40, W + VX + 40, H + 80, 300, u * 0.5 + 20, 0.9); darkMotes(ctx, 44, u * 1.6 + 60, 0.95);
  } else {   // 安皇：油光闪闪 —— 往上飘的油珠和闪光
    for (let i = 0; i < 40; i++) {
      const sp = 2 + hash01(i + 50) * 5, x = hash01(i) * W + Math.sin(u * 0.08 + i) * 16, y = H + 30 - ((u + 2) * sp + hash01(i + 99) * H) % (H + 60);
      const r = 3 + hash01(i + 3) * 6, g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r * 2);
      g.addColorStop(0, 'rgba(255,255,240,0.95)'); g.addColorStop(0.4, 'rgba(255,215,120,0.6)'); g.addColorStop(1, 'rgba(255,180,60,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r * 2, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#fffbe8';
    for (let i = 0; i < 8; i++) { const k = ((u + i * 7) % 20) / 20, a = hash01(i + 20) * TAU, r0 = 200 + hash01(i + 30) * 160; star(ctx, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.8, 14 * Math.sin(k * Math.PI), k * 2); }
  }
  ctx.restore();
  // 冲击波
  if (u >= 12 && u < 28) {
    const k = (u - 12) / 16; ctx.save(); ctx.globalAlpha *= 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 14 * (1 - k) + 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 120 + k * 620, (120 + k * 620) * 0.8, 0, 0, TAU); ctx.stroke(); ctx.restore();
  }
  // 照片卡片
  if (im) {
    const [w, h] = picFit(im, 480, 520);
    const card = (k, alpha) => {
      const x = cx - dir * (1 - k) * 950, rot = -dir * (0.06 + (1 - k) * 0.45), sc = 1 + (1 - clamp(u / 12, 0, 1)) * 0.25 + Math.sin(u * 0.18) * 0.012;
      ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, cy); ctx.rotate(rot); ctx.scale(sc, sc);
      picFrame(ctx, w, h, 10, '#fff', ch.col);
      ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
      picDraw(ctx, key, im, -w / 2, -h / 2, w, h, 1.04 + Math.max(0, u) * 0.0025);
      if (u >= 12 && u < 22) { ctx.fillStyle = `rgba(255,255,255,${(22 - u) / 10 * 0.85})`; ctx.fillRect(-w / 2, -h / 2, w, h); }
      shine(ctx, w, h, (u - 18) / 24);
      ctx.restore();
      // 角标
      ctx.save(); ctx.translate(-w / 2 - 10, -h / 2 - 10);
      ctx.fillStyle = ch.col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.lineTo(0, 150); ctx.closePath(); ctx.fill();
      ctx.rotate(-Math.PI / 4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      outlined(ctx, '奥义', 0, 52, 30, '#fff', 'rgba(0,0,0,0.5)', 5, 900);
      ctx.restore();
      ctx.restore();
    };
    if (u < 12) for (let g = 3; g >= 1; g--) card(easeBack((u - g * 1.5) / 12), 0.18);   // 飞入残影
    card(easeBack(u / 12), 1);
  }
  // 文字：角色名 + 奥义名逐字盖章 + 说明
  const tx = W / 2 + dir * 300;
  const nk = clamp((u - 6) / 8, 0, 1);
  if (nk > 0) {
    ctx.save(); ctx.globalAlpha *= nk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, F.name, tx + dir * (1 - easeOut(nk)) * 120, 262, 40, '#fff', ch.col, 8, 900);
    ctx.restore();
  }
  stampText(ctx, ch.skills.ult.name, tx, 350, 64, u - 10, 2, ['#ffffff', ch.col], '#000');
  const bk = clamp((u - 16) / 10, 0, 1);
  if (bk > 0) {
    const bw = 520 * easeOut(bk);
    ctx.save(); ctx.fillStyle = ch.col; ctx.beginPath();
    ctx.moveTo(tx - bw / 2 + 12, 400); ctx.lineTo(tx + bw / 2 + 12, 400); ctx.lineTo(tx + bw / 2 - 12, 410); ctx.lineTo(tx - bw / 2 - 12, 410); ctx.closePath(); ctx.fill();
    ctx.globalAlpha *= bk * 0.85; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, ch.skills.ult.desc, tx, 446, 24, '#fff', 'rgba(0,0,0,0.7)', 5, 700);
    ctx.restore();
  }
  ctx.restore();
}

// ---------- 受击画面 ----------
function drawReact(ctx) {
  const r = game.react, t = r.t, V = r.v, A = r.a, ch = V.ch, key = ch.pics.hit, im = IMG[key];
  const inA = clamp(t / 5, 0, 1), outK = t > REACT_DUR - 14 ? clamp((REACT_DUR - t) / 14, 0, 1) : 1, exitK = 1 - outK;
  const cx = W / 2, cy = 338;
  ctx.save();
  ctx.globalAlpha = outK;
  ctx.fillStyle = `rgba(10,4,8,${0.3 * inA})`; ctx.fillRect(-VX, 0, VW, H);
  if (t < 14) { ctx.fillStyle = `rgba(255,40,25,${(14 - t) / 14 * 0.35})`; ctx.fillRect(-VX, 0, VW, H); }
  focusLines(ctx, cx, cy, Math.floor(t / 3), 230, '#fff', 0.22 * inA);
  // 冲击力：四周红色暗角一闪、两圈冲击波往外扩（都在照片外面，不挡脸）
  const vk = t < 30 ? 1 - t / 30 : 0.25;
  const vgn = ctx.createRadialGradient(cx, cy, 340, cx, cy, 800);
  vgn.addColorStop(0, 'rgba(200,0,10,0)'); vgn.addColorStop(1, `rgba(200,0,10,${0.55 * vk * inA})`);
  ctx.fillStyle = vgn; ctx.fillRect(-VX, 0, VW, H);
  for (const [d, col] of [[0, '#fff'], [6, A.ch.col]]) {
    const wk = (t - d) / 22;
    if (wk > 0 && wk < 1) {
      ctx.save(); ctx.globalAlpha *= 1 - wk; ctx.strokeStyle = col; ctx.lineWidth = 26 * (1 - wk) + 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, 260 + easeOut(wk) * 480, (260 + easeOut(wk) * 480) * 0.8, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
  // 爆炸框里的照片
  const k = t < 14 ? easeBack(t / 14) : 1;
  const shake = t < 36 ? (1 - t / 36) * 20 : 0;
  ctx.save();
  ctx.translate(cx + (hash01(t * 5.1) - 0.5) * 2 * shake, cy + (hash01(t * 3.3) - 0.5) * 2 * shake);
  const SZ = 0.8;   // 爆炸框整体缩小，不挡住大半个画面
  ctx.rotate((1 - k) * 0.5 - 0.05 + exitK * 0.9); ctx.scale(SZ * k * (1 - exitK * 0.85), SZ * k * (1 - exitK * 0.85));
  const burst = (R, rr) => {
    ctx.beginPath();
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU - Math.PI / 2, d = i % 2 ? rr : R * (0.93 + hash01(i) * 0.14); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.86); }
    ctx.closePath();
  };
  burst(322, 270); ctx.fillStyle = '#000'; ctx.fill();
  burst(310, 258); ctx.fillStyle = A.ch.col; ctx.fill();
  burst(292, 242); ctx.fillStyle = '#fff'; ctx.fill();
  // 照片整张放进框里（不裁），整张脸都露出来
  if (im) {
    const [pw, ph] = picFit(im, 420, 470, 0.5, 2);
    // 背后的“玻璃”从相框后面往外裂开
    cracks(ctx, 0, 0, 5, (t - 4) / 8, 620, 1.6);
    picFrame(ctx, pw, ph, 10, t < 16 && t % 4 < 2 ? A.ch.col : '#fff', '#000');
    picDraw(ctx, key, im, -pw / 2, -ph / 2, pw, ph);
    if (t < 9) { ctx.fillStyle = `rgba(255,255,255,${(9 - t) / 9})`; ctx.fillRect(-pw / 2, -ph / 2, pw, ph); }
    // 照片四个角也裂开，但中间脸的椭圆区域挖掉，裂纹不会压到脸
    ctx.save(); ctx.beginPath(); ctx.rect(-pw / 2 - 14, -ph / 2 - 14, pw + 28, ph + 28);
    ctx.ellipse(0, ph * 0.02, pw * 0.4, ph * 0.44, 0, 0, TAU); ctx.clip('evenodd');
    [[-1, -1, 31], [1, -1, 47], [-1, 1, 59], [1, 1, 73]].forEach(([sx, sy, sd], i) => cracks(ctx, sx * pw / 2, sy * ph / 2, sd, (t - 8 - i * 3) / 7, 160, 1.4));
    ctx.restore();
  }
  ctx.restore();
  // 碎片和火花从相框边上往外飞（起点在照片外面）
  if (t < 34) {
    ctx.save(); ctx.globalAlpha *= 1 - t / 34;
    for (let i = 0; i < 26; i++) {
      const a = hash01(i + 300) * TAU, sp = 9 + hash01(i + 330) * 13, r = 260 + t * sp, sz = 6 + hash01(i + 360) * 12;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8 + t * t * 0.08;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + t * 0.3 * (i % 2 ? 1 : -1));
      ctx.fillStyle = i % 3 ? '#fff' : A.ch.col; ctx.beginPath(); ctx.moveTo(-sz, -sz * 0.35); ctx.lineTo(sz, 0); ctx.lineTo(-sz, sz * 0.35); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  // 拟声字
  const ok = (t - 8) / 8;
  if (ok > 0) {
    const sc = ok < 1 ? 3 - 2 * easeOut(ok) : 1 + Math.sin(t * 0.5) * 0.03;
    ctx.save(); ctx.translate(cx - 250, cy - 200); ctx.rotate(-0.22); ctx.scale(sc * 0.6, sc * 0.6); ctx.globalAlpha *= clamp(ok * 2, 0, 1);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, '嗷——!!', 0, 0, 92, '#fff', '#c0141e', 22, 900);
    outlined(ctx, '嗷——!!', 0, 0, 92, '#fff6c8', '#000', 9, 900);
    ctx.restore();
  }
  // 底部字幕
  const bk = easeOut((t - 10) / 10);
  if (bk > 0) {
    ctx.save(); ctx.translate((1 - bk) * W, 0);
    ctx.translate(W / 2, H); ctx.scale(0.7, 0.7); ctx.translate(-W / 2, -H);   // 字幕条缩小
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.beginPath(); ctx.moveTo(0, 628); ctx.lineTo(W, 612); ctx.lineTo(W, 684); ctx.lineTo(0, 700); ctx.closePath(); ctx.fill();
    ctx.fillStyle = A.ch.col; ctx.fillRect(0, 696, W, 5);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 38px ${CJK}`;
    const s1 = V.name, s2 = ' 被奥义击中！', w1 = ctx.measureText(s1).width, w2 = ctx.measureText(s2).width, x0 = W / 2 - (w1 + w2) / 2;
    ctx.textAlign = 'left';
    outlined(ctx, s1, x0, 656, 38, ch.col, '#000', 6, 900);
    outlined(ctx, s2, x0 + w1, 656, 38, '#fff', '#000', 6, 900);
    ctx.restore();
  }
  ctx.restore();
}

// ---------- 胜利 / 失败画面 ----------
function drawFinale(ctx) {
  const f = game.fin; if (!f) return;
  if (f.part === 0) drawWinCard(ctx, f.w, f.l, f.t); else drawLoseCard(ctx, f.l, f.t);
  if (f.t > FIN_SKIP) {
    ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(f.t * 0.12) * 0.25; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    thinText(ctx, '点击屏幕继续', W + VX * 0.5 - 40, H - 26, 16, 'rgba(243,236,223,0.9)', 4);
    ctx.restore();
  }
}
// 赢家说的话、输家的收尾：开打前后各一句，按这一场的情况挑
const WIN_SAY = { red: ['火还没烧完，你就倒了', '下一个，谁来'], gold: ['雷一响，就该认输了', '眼镜都没掉，你就倒了'], dark: ['砍你的不是我，是我的影子', '你自己的影子，都站在我这边'] };
// 这一招叫什么（game.log / koMv 里存的是动作代号）；没有代号的（飞出去的火球打中）就只写「一击」
function moveName(mv) {
  if (!mv) return '一击'; if (mv === 'time') return '时间到'; const [id, k] = mv.split('_'), ch = CHARS[id]; if (!ch || !k) return '一击';
  if (k[0] === 'n') return '六连击'; const m = ch.skills[k] || ch.skills[k.replace(/[a-z]$/, '')]; return m ? m.name.replace('奥义·', '') : '一击';
}
// 胜利印章上的字跟着战况走：一局没丢是完胜，最后只剩一口气是险胜
const winWord = (w, l) => { const L = game.log[game.log.length - 1]; return l.wins === 0 ? '完胜' : L && L.hp < 0.15 ? '险胜' : '胜利'; };
// 背景里一个极淡的大字，慢慢往上飘
function ghostWord(ctx, s, x, y, size, rgb, a) { ctx.save(); ctx.font = `900 ${size}px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const g = ctx.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},${a * 0.15})`); ctx.fillStyle = g; ctx.fillText(s, x, y); ctx.restore(); }
// 照片板两边的细长切片：同一张照片错开的位置，跟着主板一前一后滑进来
function sliver(ctx, key, ch, x, y, w, h, off, a, im) {
  im = im || IMG[key]; if (!im || a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); slabPath(ctx, w, h, 0.09); ctx.save(); ctx.clip(); picDraw(ctx, key, im, -260 - off, -h * 0.62, 520, h * 1.24, 1.25);
  ctx.fillStyle = `rgba(${ch.rgb},0.22)`; ctx.fillRect(-w * 2, -h, w * 4, h * 2); ctx.fillStyle = 'rgba(6,4,8,0.38)'; ctx.fillRect(-w * 2, -h, w * 4, h * 2); ctx.restore(); ctx.strokeStyle = 'rgba(228,205,158,0.55)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
}
// 照片板四角的包角和板底的一行字
function slabTrim(ctx, w, h, k, text, cold) {
  if (k <= 0) return; const s = h * 0.09, L = 44 * easeOut(k), o = 18; ctx.save(); ctx.globalAlpha *= clamp(k, 0, 1); ctx.strokeStyle = cold ? '#c3cede' : '#f4deb0'; ctx.lineWidth = 3; ctx.lineJoin = 'miter';
  for (const [sx, sy] of [[-1, -1], [1, 1]]) { const x = sx * (w / 2 + o) - sy * s, y = sy * (h / 2 + o); ctx.beginPath(); ctx.moveTo(x - sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x + sy * L * 0.18, y - sy * L); ctx.stroke(); }
  ctx.textAlign = 'center'; const y = h / 2 - 34; hair(ctx, -w / 2, w / 2 - s, y - 24, 0.55, cold ? '150,165,190' : '201,165,102'); thinText(ctx, text, -s * 0.7, y, 17, cold ? 'rgba(206,216,232,0.85)' : 'rgba(240,222,184,0.95)', 5); ctx.restore();
}
// 每回合一行：第几回合、谁拿下、用哪一招收的、赢的人还剩多少血
function roundRows(ctx, x, y, w, t, cold) {
  const L = game.log.slice(-3), n0 = game.log.length - L.length, N = '一二三四五';
  L.forEach((r, i) => {
    const k = easeOut((t - i * 9) / 12); if (k <= 0) return; const W0 = r.w === 0 ? game.p1 : r.w === 1 ? game.p2 : null, yy = y + i * 46, rgb = W0 ? W0.ch.rgb : '150,150,150';
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(x + (1 - k) * 60, yy); const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, `rgba(${rgb},${cold ? 0.16 : 0.34})`); g.addColorStop(0.55, 'rgba(12,9,14,0.62)'); g.addColorStop(1, 'rgba(12,9,14,0.2)');
    ctx.beginPath(); ctx.moveTo(-w / 2 + 4, -19); ctx.lineTo(w / 2 + 4, -19); ctx.lineTo(w / 2 - 4, 19); ctx.lineTo(-w / 2 - 4, 19); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.fillStyle = `rgba(${rgb},0.95)`; ctx.fillRect(-w / 2 - 1, -19, 3, 38);
    ctx.textAlign = 'left'; thinText(ctx, `第${N[n0 + i]}回合`, -w / 2 + 18, 1, 16, 'rgba(216,189,136,0.95)', 2);
    const im = W0 && IMG[W0.ch.head]; if (im) { ctx.save(); ctx.beginPath(); ctx.arc(-w / 2 + 128, 0, 16, 0, TAU); ctx.fillStyle = '#17121a'; ctx.fill(); ctx.clip(); const s = 40 / im.width; ctx.drawImage(im, -w / 2 + 108, -im.height * s * 0.52, 40, im.height * s); ctx.restore(); ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(-w / 2 + 128, 0, 16, 0, TAU); ctx.stroke(); }
    thinText(ctx, W0 ? moveName(r.mv) : '平手', -w / 2 + 158, 1, 19, '#f6efe2', 2);
    if (W0) { const bx = w / 2 - 150, bw = 126, q = clamp((t - i * 9 - 8) / 22, 0, 1); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(bx, 5, bw, 5); const h = ctx.createLinearGradient(bx, 0, bx + bw, 0); h.addColorStop(0, `rgba(${rgb},0.9)`); h.addColorStop(1, '#fff0cc'); ctx.fillStyle = h; ctx.fillRect(bx, 5, bw * Math.max(0.015, r.hp) * easeOut(q), 5); ctx.textAlign = 'right'; thinText(ctx, `剩余体力 ${Math.max(1, Math.round(r.hp * 100 * easeOut(q)))}%`, bx + bw, -8, 13, 'rgba(230,216,190,0.85)', 1); }
    ctx.restore();
  });
}
function statRow(ctx, A, x, y, t, cold) {   // 三个数字从零滚上来
  const k = clamp(t / 14, 0, 1); if (k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.textAlign = 'center'; const q = easeOut(t / 34), secs = game.log.reduce((a, r) => a + r.s, 0);
  [[Math.round(A.stats.maxCombo * q), '最高连击'], [Math.round(A.stats.dmg * q), '总伤害'], [Math.round(secs * q), cold ? '撑过秒数' : '用时秒数']].forEach(([v, n], i) => { const X = x + (i - 1) * 158; thinText(ctx, String(v), X, y, 42, cold ? '#d3dcea' : '#f6efe2', 1, FN, 600); thinText(ctx, n, X, y + 36, 15, cold ? 'rgba(160,174,198,0.9)' : 'rgba(216,189,136,0.95)', 4); if (i) { ctx.fillStyle = cold ? 'rgba(150,165,190,0.3)' : 'rgba(201,165,102,0.35)'; ctx.fillRect(X - 79, y - 16, 1, 52); } });
  ctx.restore();
}
// 逐字打出来的一句话
function typeLine(ctx, s, x, y, size, t, col) { const n = clamp(Math.floor(t / 3.2), 0, s.length); if (n <= 0) return; ctx.save(); ctx.textAlign = 'center'; thinText(ctx, s.slice(0, n), x, y, size, col, size * 0.22); ctx.restore(); }

// 胜利画面：隆帝在左，身后一轮烈日、脚下前后两层火；安皇在右，身后是月亮和云海、一道道雷；暗的在右，身后是被一刀劈开的黑幕
function drawWinCard(ctx, w, l, t) {
  const ch = w.ch, red = w.id === 'red', dk = w.id === 'dark', key = ch.pics.win, imp = t >= 26 ? Math.max(0, 1 - (t - 26) / 14) : 0, D = red ? 1 : -1, px = red ? 366 : 934, tx = red ? 930 : 296, a = clamp(t / 10, 0, 1), sw = slabW(IMG[key]), rise = easeOut((t - 4) / 70);
  ctx.save(); ctx.translate((hash01(t * 2.3) - 0.5) * 16 * imp, (hash01(t * 4.1) - 0.5) * 12 * imp);
  photoBg(ctx, key, ch, red ? 0.72 : 0.8); ctx.globalAlpha = a; let g;
  if (red) {
    g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(40,6,8,0.75)'); g.addColorStop(0.55, 'rgba(96,22,12,0.42)'); g.addColorStop(1, 'rgba(150,50,14,0.4)'); ctx.fillStyle = g; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
    ghostWord(ctx, '炎', tx + 40, 380 - t * 0.12, 660, '255,120,50', 0.085);
    selSun(ctx, px + 250, 236 + (1 - rise) * 170, 168, t, false); uRays(ctx, px + 250, 236, 180, 1500, t * 0.003, '255,196,120', 0.1, 16);
    ctx.save(); ctx.globalAlpha *= 0.62; uFireWall(ctx, -VX - 40, W + VX + 40, H + 60, 300, t * 0.3 + 9, { a: 0.7 }); ctx.restore();
  } else if (dk) {   // 身后是一块黑幕，被一道刀光斜着劈开，缝里透出紫光；底下是黑火
    g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(6,3,14,0.92)'); g.addColorStop(0.6, 'rgba(22,10,48,0.8)'); g.addColorStop(1, 'rgba(48,22,104,0.62)'); ctx.fillStyle = g; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
    ghostWord(ctx, '影', tx - 20, 380 - t * 0.12, 660, '150,100,255', 0.1);
    { const q = easeOut((t - 6) / 12), op = 26 + 34 * rise, A = -0.62, L = 1300; ctx.save(); ctx.translate(px - 70, 330); ctx.rotate(A); uGlow(ctx, 0, 0, 760, RGB.dark, 0.5 * q, 0.5); const h = ctx.createLinearGradient(0, -op, 0, op); h.addColorStop(0, 'rgba(120,64,255,0)'); h.addColorStop(0.42, 'rgba(150,96,255,0.55)'); h.addColorStop(0.5, 'rgba(236,224,255,0.9)'); h.addColorStop(0.58, 'rgba(150,96,255,0.55)'); h.addColorStop(1, 'rgba(120,64,255,0)'); ctx.beginPath(); ctx.moveTo(-L * q, 0); ctx.quadraticCurveTo(0, -op * 1.6, L * q, 0); ctx.quadraticCurveTo(0, op * 1.6, -L * q, 0); ctx.fillStyle = h; ctx.fill(); ctx.restore(); dkSlit(ctx, px - 70, 330, A, L * q, 5 + 1.5 * Math.sin(t * 0.1), q); }
    darkFire(ctx, -VX - 40, W + VX + 40, H + 60, 300, t * 0.3 + 9, 0.75);
  } else {
    g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(5,9,24,0.88)'); g.addColorStop(0.6, 'rgba(14,30,66,0.72)'); g.addColorStop(1, 'rgba(24,52,104,0.6)'); ctx.fillStyle = g; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
    ghostWord(ctx, '雷', tx - 20, 380 - t * 0.12, 660, '110,170,255', 0.085);
    { const mx = px - 300, my = 176 + (1 - rise) * 120, r = 124, im = IMG.fx_moon; uGlow(ctx, mx, my, r * 4.2, '90,135,225', 0.4); uGlow(ctx, mx, my, r * 1.9, '175,205,255', 0.45); if (im) { ctx.save(); ctx.translate(mx, my); ctx.rotate(-0.18); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore(); } }
    const s = Math.floor(t / 7), q = 1 - (t % 7) / 9, fl = uHash(s * 1.7) > 0.62 ? q : 0; uClouds(ctx, 470, 320, t * 0.7, '#0c1730', fl > 0 ? '#c9deff' : '#5f7fb8', 0.75);
    for (let i = 0; i < 3; i++) { const x = px - 420 + i * 390; uBolt(ctx, x + uHash(s + i * 9) * 130, -40, x + 20 + uHash(s * 3 + i) * 160, H + 10, s * 5 + i, { w: 4.5, a: a * q * (i === s % 3 ? 1 : 0.35), rgb: '90,170,255', br: 6 }); }
    if (fl > 0) uGlow(ctx, px - 200, 120, 900, '150,190,255', 0.16 * fl, 0.6);
  }
  // 照片板：主板砸进来，两边的切片晚一点跟上
  const k = easeOut((t - 2) / 16), y0 = 344, k2 = easeOut((t - 10) / 20), k3 = easeOut((t - 15) / 22);
  sliver(ctx, key, ch, px + D * (sw / 2 + 58) - D * (1 - k2) * 1100, y0 + 34, 58, 500, D * 52 + t * 0.1, k2); sliver(ctx, key, ch, px - D * (sw / 2 + 52) - D * (1 - k3) * 900, y0 - 30, 44, 450, -D * 46 - t * 0.1, k3 * 0.85);
  ctx.save(); ctx.translate(px - D * (1 - k) * 900, y0); slab(ctx, key, ch, sw, 590, t, { shine: ((t - 40) % 130) / 46 });
  if (t < 20 && t > 12) { ctx.save(); slabPath(ctx, sw, 590); ctx.fillStyle = `rgba(255,250,238,${(20 - t) / 8 * 0.8})`; ctx.fill(); ctx.restore(); } slabTrim(ctx, sw, 590, (t - 22) / 14, ch.tag); ctx.restore();
  // 前景：火苗 / 地面电弧压在照片板下沿前面，人就站在里面
  if (red) { uFireWall(ctx, -VX - 40, px + 330, H + 34, 210, t * 0.44, { a: 0.95 * clamp((t - 8) / 20, 0, 1) }); ctx.save(); ctx.globalAlpha *= 0.5; uFireWall(ctx, px + 300, W + VX + 40, H + 46, 120, t * 0.44 + 4, { a: 0.8 }); ctx.restore(); uEmbers(ctx, 60, t, 0.95); }
  else if (dk) { darkFire(ctx, px - 330, W + VX + 40, H + 40, 220, t * 0.44, clamp((t - 8) / 20, 0, 1)); darkFire(ctx, -VX - 40, px - 300, H + 50, 120, t * 0.44 + 4, 0.55); darkMotes(ctx, 50, t, 0.95); }
  else { uClouds(ctx, 610, 190, t * 1.5 + 300, '#0b142a', '#7fa0d8', 0.9); ctx.save(); ctx.globalAlpha *= clamp((t - 8) / 20, 0, 1); for (let i = 0; i < 4; i++) { const s = i * 7.7 + (t >> 2) * 2.3, x = px - 260 + i * 150; uBolt(ctx, x, 650 + 30 * uHash(s), x + 120 + 90 * uHash(s + 2), 640 + 50 * uHash(s + 3), s, { w: 3, a: 0.75 * uHash(s + 5), rgb: '110,180,255', br: 4 }); } ctx.restore(); uEmbers(ctx, 46, t, 0.85, true); }
  // 文字那一侧垫一层暗，字才清楚
  g = ctx.createRadialGradient(tx, 350, 60, tx, 350, 520); g.addColorStop(0, 'rgba(8,5,9,0.66)'); g.addColorStop(0.6, 'rgba(8,5,9,0.42)'); g.addColorStop(1, 'rgba(8,5,9,0)'); ctx.fillStyle = g; ctx.fillRect(tx - 520, -60, 1040, H + 120);
  const nk = easeOut((t - 14) / 14); ctx.textAlign = 'center';
  if (nk > 0) {
    const size = Math.min(132, 440 / Math.max(2, [...w.name].length) * 0.82), n = [...w.name].length;
    ctx.save(); ctx.globalAlpha *= nk; ctx.translate(D * (1 - nk) * 120, 0); thinText(ctx, '最终胜者', tx, 96, 21, '#ead2a0', 14); hair(ctx, tx - 250, tx + 250, 122, 0.9);
    goldText(ctx, w.name, tx, 204, size, { sp: size * 0.08, shine: (t - 34) / 40 }); hair(ctx, tx - 250, tx + 250, 286, 0.9); ctx.restore();
    sealStamp(ctx, winWord(w, l), tx + size * n * 0.54 + 58, 160, 40, (t - 26) / 7);
    const q = clamp((t - 34) / 12, 0, 1); if (q > 0) { ctx.save(); ctx.globalAlpha *= q; thinText(ctx, `${w.wins} : ${l.wins}  击败 ${l.name}`, tx, 316, 22, '#f3e4c4', 4); ctx.restore(); }
    statRow(ctx, w, tx, 372, t - 42); roundRows(ctx, tx, 462, 480, t - 60); typeLine(ctx, `「${WIN_SAY[w.id][l.wins === 0 ? 1 : 0]}」`, tx, 606, 23, t - 96, '#f6e7c6');
  }
  ctx.restore();
  if (t >= 26 && t < 34) { ctx.fillStyle = `rgba(255,246,228,${(34 - t) / 8 * 0.35})`; ctx.fillRect(-VX, 0, VW, H); }
  const wk = (t - (FIN_WIN - 16)) / 16; if (wk > 0) { ctx.fillStyle = `rgba(8,8,12,${wk})`; ctx.fillRect(-VX, 0, VW, H); }
}
// 失败画面：雨夜。照片先褪色，再从裂纹处断成几块慢慢错开，碎玻璃往下掉；地上积水映着倒影；隆帝剩几缕将熄的火星，安皇剩断断续续的电
const SHARDS = [[[-1, -1], [0.35, -1], [0.12, -0.1], [-1, 0.22]], [[0.35, -1], [1, -1], [1, 0.12], [0.12, -0.1]], [[-1, 0.22], [0.12, -0.1], [0.3, 1], [-1, 1]], [[0.12, -0.1], [1, 0.12], [1, 1], [0.3, 1]]], SHARD_MV = [[-7, -3, -0.008], [9, -6, 0.014], [-5, 9, -0.012], [13, 16, 0.03]];
function drawLoseCard(ctx, l, t) {
  const ch = l.ch, red = l.id === 'red', dk = l.id === 'dark', key = ch.pics.lose, gim = grayPic(key), D = red ? 1 : -1, px = red ? 366 : 914, tx = red ? 930 : 350, a = clamp(t / 12, 0, 1), bk = 58, FLOOR = 648;
  const fl = t >= 72 && t < 90 ? (1 - (t - 72) / 18) * (t % 5 < 3 ? 1 : 0.4) : t >= 176 && t < 190 ? (1 - (t - 176) / 14) * 0.6 : 0, brk = clamp((t - bk) / 60, 0, 1);
  ctx.save(); photoBg(ctx, key, ch, 0.8); let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(26,36,54,0.75)'); g.addColorStop(0.85, 'rgba(8,12,20,0.9)'); g.addColorStop(1, 'rgba(5,7,11,0.95)'); ctx.fillStyle = g; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
  ctx.globalAlpha = a; ghostWord(ctx, '败', tx, 372 + t * 0.1, 620, '150,172,210', 0.05); uClouds(ctx, -60, 300, t * 0.5, '#0b1120', fl > 0 ? '#cfe0ff' : '#34425e', 0.6, true);
  if (fl > 0) { uGlow(ctx, tx + D * 120, 40, 800, '170,195,240', 0.3 * fl, 0.6); uBolt(ctx, tx + D * 150, -30, tx + D * 40, 300, 7 + (t > 170 ? 5 : 0), { w: 3, a: fl * 0.8, rgb: '150,185,240', br: 5 }); }
  uGlow(ctx, px, 120, 700, '120,150,200', 0.16, 0.8); uRain(ctx, t, 90, 0.6, fl);
  // 湿地：一条亮边、倒影、雨点溅起的圈
  g = ctx.createLinearGradient(0, FLOOR - 14, 0, H); g.addColorStop(0, 'rgba(60,78,108,0)'); g.addColorStop(0.2, 'rgba(52,68,96,0.55)'); g.addColorStop(1, 'rgba(10,14,22,0.95)'); ctx.fillStyle = g; ctx.fillRect(-VX - 30, FLOOR - 14, VW + 60, H);
  if (gim) { ctx.save(); ctx.beginPath(); ctx.rect(-VX, FLOOR, VW, H - FLOOR); ctx.clip(); for (let i = 0; i < 9; i++) { const y = FLOOR + i * 8, o = Math.sin(t * 0.09 + i * 0.9) * (2 + i * 1.1); ctx.save(); ctx.beginPath(); ctx.rect(-VX, y, VW, 8.5); ctx.clip(); ctx.globalAlpha = a * 0.34 * (1 - i / 11); ctx.translate(px + o - 20 * D, FLOOR * 2 - 344); ctx.scale(1, -1); picDraw(ctx, key, gim, -250, -290, 500, 600, 1.02); ctx.restore(); } ctx.restore(); }
  ctx.save(); ctx.translate(0, FLOOR - GROUND + 2); uSplash(ctx, t, 26, 0.7); ctx.restore();
  // 照片板：碎开以前是整块，碎开以后按四块分别错位
  const k = easeOut((t - 2) / 20), w = 500, h = 580, gray = clamp((t - 14) / 40, 0, 0.94), hitS = t >= bk && t < bk + 10 ? (1 - (t - bk) / 10) * 7 : 0, S = o => slab(ctx, key, ch, w, h, t, Object.assign({ gim, gray, cold: true, edge: 0.12 }, o));
  ctx.save(); ctx.translate(px + (hash01(t * 3.1) - 0.5) * hitS, 336 + (1 - k) * 60 + (hash01(t * 5.7) - 0.5) * hitS);
  if (t < bk) S(); else SHARDS.forEach((p, i) => { const [mx, my, mr] = SHARD_MV[i], e = 0.35 + 0.65 * easeOut(brk), W2 = w / 2 + 80, H2 = h / 2 + 40, bx = 0.12 * W2, by = -0.1 * H2; ctx.save(); ctx.translate(bx + mx * e, by + my * e + (i === 3 ? brk * brk * 10 : 0)); ctx.rotate(mr * e); ctx.translate(-bx, -by); ctx.beginPath(); p.forEach(([x, y], j) => { ctx[j ? 'lineTo' : 'moveTo'](x * W2, y * H2); }); ctx.closePath(); ctx.save(); ctx.clip(); S(); ctx.restore(); ctx.restore(); });
  if (t >= bk) {   // 裂口的亮边和飞出去的碎玻璃
    ctx.save(); ctx.globalAlpha *= 0.6; slabPath(ctx, w, h); ctx.clip(); cracks(ctx, 0.12 * (w / 2 + 80), -0.1 * (h / 2 + 40), 23, (t - bk) / 8, 150, 0.8); ctx.restore();
    const u = t - bk; for (let i = 0; i < 22; i++) { const A = uHash(i * 3.3) * TAU, v = 3 + 7 * uHash(i + 9), x = 40 + Math.cos(A) * v * u * 0.9, y = -30 + Math.sin(A) * v * u * 0.55 - 2 * u + 0.16 * u * u; if (y > FLOOR - 336) continue; const r = 5 + 11 * uHash(i + 4), q = u * 0.09 * (uHash(i + 2) - 0.5) * 4 + i; ctx.save(); ctx.translate(x, y); ctx.rotate(q); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(q * 1.7))); ctx.beginPath(); ctx.moveTo(-r, r * 0.5); ctx.lineTo(r * 0.2, -r); ctx.lineTo(r, r * 0.6); ctx.closePath(); ctx.fillStyle = `rgba(200,218,244,${0.22 + 0.5 * Math.abs(Math.sin(q * 2))})`; ctx.fill(); ctx.strokeStyle = 'rgba(240,247,255,0.8)'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore(); }
  }
  slabTrim(ctx, w, h, t < bk ? (t - 24) / 12 : 1 - (t - bk) / 6, ch.tag, true); ctx.restore();
  // 余下的一点火 / 电
  if (red) { ctx.save(); ctx.globalAlpha *= 0.55 * clamp(1 - t / 200, 0.15, 1); uEmbers(ctx, 16, t * 0.6, 0.8); ctx.restore(); } else if (dk) { darkMotes(ctx, 14, t * 0.6, 0.6 * clamp(1 - t / 200, 0.15, 1)); } else if (uHash(Math.floor(t / 9) * 2.1) > 0.55) { const s = Math.floor(t / 3); uBolt(ctx, px - 180, 610, px + 60 + 120 * uHash(s), 630, s, { w: 2, a: 0.55 * (1 - (t % 9) / 9), rgb: '110,170,240', br: 3 }); }
  uRain(ctx, t + 40, 40, 0.5, fl);
  const nk = easeOut((t - 18) / 16); ctx.textAlign = 'center';
  if (nk > 0) {
    const size = Math.min(116, 430 / Math.max(2, [...l.name].length) * 0.7), L = game.log[game.log.length - 1];
    ctx.save(); ctx.globalAlpha *= nk; hair(ctx, tx - 230, tx + 230, 122, 0.6, '150,165,190'); goldText(ctx, l.name, tx, 202, size, { sp: size * 0.08, cols: ['#f2f6fb', '#d5dde8', '#8492a6', '#aebaca', '#5c6879'] }); hair(ctx, tx - 230, tx + 230, 280, 0.6, '150,165,190'); ctx.restore();
    sealStamp(ctx, '败北', tx + size * [...l.name].length * 0.54 + 54, 164, 36, (t - 34) / 8, '#3d4654');
    const q = clamp((t - 44) / 14, 0, 1); if (q > 0) { ctx.save(); ctx.globalAlpha *= q; thinText(ctx, L && L.mv === 'time' ? '时间耗尽' : `倒在「${moveName(L && L.mv)}」之下`, tx, 312, 21, 'rgba(214,224,240,0.95)', 4); ctx.restore(); }
    statRow(ctx, l, tx, 370, t - 60, true); roundRows(ctx, tx, 460, 460, t - 76, true); typeLine(ctx, '胜败乃兵家常事', tx, 604, 23, t - 116, 'rgba(206,216,232,0.9)');
  }
  ctx.restore();
  const q = Math.max(clamp(1 - t / 10, 0, 1), clamp((t - (FIN_LOSE - 12)) / 12, 0, 1)); if (q > 0) { ctx.fillStyle = `rgba(8,8,12,${q})`; ctx.fillRect(-VX, 0, VW, H); }
}
