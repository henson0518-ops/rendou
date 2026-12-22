// ================= 照片演出：开场 VS 画面 / 奥义画面 / 受击画面 / 胜利画面 / 失败画面 =================
// 帧数都在 tick 里推进（联机时双方同一帧开始、同一帧结束），这里的函数只负责画，不改对战状态。
const VS_DUR = 170, VS_OUT = 18, VS_SKIP = 30;    // 开场 VS 画面总长 / 最后多少帧是两半分开的退场 / 多少帧后可以点击跳过（只限人机）
const CUT_DUR = 108, CUT_DUR_RED = 124, CUT_PHOTO = 40;        // 奥义演出总长；前 40 帧是原来的眼部特写，之后换成照片
const REACT_DUR = 110;                      // 被奥义打中后的受击画面
const FIN_WIN = 210, FIN_LOSE = 200, FIN_SKIP = 40;   // 胜利画面 / 失败画面 / 播放多少帧后可以点击跳过
const ULT_SRC = { fist: 1, bulk: 1 };       // 这些伤害来源算“被奥义打中”（普攻和小技能不算）
// 照片裁切时对准的位置（0~1，相对整张图）
const PIC_FOCUS = { vsA: [0.48, 0.38], vsB: [0.45, 0.45], ultA: [0.5, 0.45], ultB: [0.5, 0.5], hitA: [0.5, 0.5], hitB: [0.45, 0.55], winA: [0.5, 0.42], winB: [0.5, 0.3], loseA: [0.5, 0.4], loseB: [0.5, 0.32] };

const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const easeBack = k => { k = clamp(k, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const easeBounce = k => {
  k = clamp(k, 0, 1); const n = 7.5625, d = 2.75;
  if (k < 1 / d) return n * k * k;
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
  return n * (k -= 2.625 / d) * k + 0.984375;
};
const hash01 = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const CJK = '"RDSerif","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';

// ---------- 对战逻辑里的钩子 ----------
// 开场 VS 画面：每场比赛第一回合之前播一次；播放期间对战停住（联机双方都从第 0 帧开始，所以同步）
function vsTick() {
  const v = game.vs; if (!v) return false;
  v.t++;
  if (v.t === 3) sfx('dash');
  if (v.t === 24) { sfx('heavy'); sfx('thunder'); }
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
    if (r.wait < 500 && r.calm < 30) return false;       // 最后一下打完再停半秒，让击飞看得见
    r.t = 0; sfx('heavy'); sfx('splat');
    if (game.koPend) { game.koPend = false; sfx('ko'); }   // 奥义打死：完整的 K.O. 声和受击画面一起出来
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
    if (f.t === 34) AU.voice(f.w.id === 'gold' ? 'goldWin' : 'redWin');   // 赢家的胜利语音：安皇「哈哈哈哈哈操」，隆帝用玩家录的那句
    if (f.t >= FIN_WIN) { f.part = 1; f.t = 0; }
  } else {
    if (f.t === 4) sfx('lose');
    if (f.t === 52) sfx('crack');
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
// 四角星闪光
function sparkle(ctx, x, y, r, col) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.quadraticCurveTo(0, 0, 0, r); ctx.quadraticCurveTo(0, 0, -r, 0); ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill(); ctx.restore();
}

// ---------- 开场 VS 画面 ----------
function drawVs(ctx) {
  const g = game, t = g.vs.t, ex = t - (VS_DUR - VS_OUT), exK = ex > 0 ? ex / VS_OUT : 0;
  const seamT = W / 2 + 70, seamB = W / 2 - 70;
  const slam = t >= 24 ? Math.max(0, 1 - (t - 24) / 16) : 0;
  ctx.save();
  ctx.translate((hash01(t * 2.7) - 0.5) * 24 * slam, (hash01(t * 4.3) - 0.5) * 16 * slam);
  const label = F => g.online ? (F === g.me ? '你' : '对手') : (F === g.p1 ? '玩家' : '电脑');
  // 左右两半：照片 + 角色色 + 速度线，开场从两边冲进来，结束时往两边分开
  for (const side of [0, 1]) {
    const F = side ? g.p2 : g.p1, ch = F.ch, key = ch.pics.vs, im = IMG[key], s = side ? 1 : -1;
    const off = s * ((1 - easeOut(t / 16)) * VW * 0.8 + easeOut(exK) * exK * VW * 0.75);
    ctx.save(); ctx.translate(off, 0);
    ctx.beginPath();
    if (side) { ctx.moveTo(seamT, 0); ctx.lineTo(W + VX + 40, 0); ctx.lineTo(W + VX + 40, H); ctx.lineTo(seamB, H); }   // 两半伸到视野边上
    else { ctx.moveTo(-VX - 40, 0); ctx.lineTo(seamT, 0); ctx.lineTo(seamB, H); ctx.lineTo(-VX - 40, H); }
    ctx.closePath(); ctx.save(); ctx.clip();
    const bg = ctx.createLinearGradient(side ? W + VX : -VX, 0, W / 2, 0); bg.addColorStop(0, '#0b0710'); bg.addColorStop(1, ch.col);
    ctx.fillStyle = bg; ctx.fillRect(-VX - 40, 0, VW + 80, H);
    const rx = side ? W / 2 - 90 : -20, rw = 750;
    if (im) {
      ctx.save(); ctx.translate(-s * t * 0.18, 0);
      picDraw(ctx, key, im, rx, 0, rw, H, 1.06 + t * 0.0007);
      ctx.restore();
    }
    // 外侧压暗、底部压暗（让名字看得清）、靠中缝一侧泛角色色
    let gg = ctx.createLinearGradient(side ? W + VX : -VX, 0, side ? W - 260 : 260, 0); gg.addColorStop(0, 'rgba(8,5,14,0.65)'); gg.addColorStop(1, 'rgba(8,5,14,0)');
    ctx.fillStyle = gg; ctx.fillRect(-VX - 40, 0, VW + 80, H);
    gg = ctx.createLinearGradient(0, H * 0.55, 0, H); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = gg; ctx.fillRect(-VX - 40, 0, VW + 80, H);
    gg = ctx.createLinearGradient(W / 2 + s * 300, 0, W / 2, 0); gg.addColorStop(0, `rgba(${ch.rgb},0)`); gg.addColorStop(1, `rgba(${ch.rgb},0.55)`);
    ctx.fillStyle = gg; ctx.fillRect(-VX - 40, 0, VW + 80, H);
    // 速度线（往中缝冲）
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const y = hash01(i + side * 50) * H, sp = 18 + hash01(i + 7 + side * 50) * 22, x = (t * sp + hash01(i + 3 + side * 50) * 900) % 900;
      const xx = side ? W - x + 60 : x - 60; ctx.moveTo(xx, y); ctx.lineTo(xx + s * 180, y);
    }
    ctx.stroke();
    ctx.restore();
    // 名字、类型、1P/2P 标签
    const nx = side ? W - 56 : 56, al = side ? 'right' : 'left';
    const lk = easeOut((t - 10) / 10);
    if (lk > 0) {
      ctx.save(); ctx.globalAlpha *= lk; ctx.translate(nx + s * (1 - lk) * 160, 58);
      const tag = `${side ? '2P' : '1P'} · ${label(F)}`;
      ctx.font = `900 26px ${CJK}`; const tw = ctx.measureText(tag).width + 40;
      ctx.fillStyle = ch.col; ctx.beginPath();
      if (side) { ctx.moveTo(-tw, -22); ctx.lineTo(12, -22); ctx.lineTo(0, 22); ctx.lineTo(-tw - 12, 22); }
      else { ctx.moveTo(-12, -22); ctx.lineTo(tw + 12, -22); ctx.lineTo(tw, 22); ctx.lineTo(0, 22); }
      ctx.closePath(); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      outlined(ctx, tag, -s * tw / 2, 1, 26, '#fff', 'rgba(0,0,0,0.55)', 5, 900);
      ctx.restore();
    }
    const nk = easeBack((t - 16) / 14);
    if (nk > 0) {
      ctx.save(); ctx.textAlign = al; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha *= clamp((t - 16) / 6, 0, 1);
      ctx.translate(nx, 618 + (1 - nk) * 90);
      outlined(ctx, F.name, 0, 0, 96, '#fff', '#000', 18, 900);
      outlined(ctx, F.name, 0, 0, 96, '#fff', ch.col, 7, 900);
      ctx.globalAlpha *= clamp((t - 26) / 10, 0, 1);
      outlined(ctx, ch.tag, 0, 52, 28, 'rgba(255,255,255,0.92)', 'rgba(0,0,0,0.75)', 6, 800);
      ctx.restore();
    }
    ctx.restore();
  }
  // 中缝闪电
  if (t >= 14 && exK < 0.6) {
    ctx.save(); ctx.globalAlpha *= 1 - exK / 0.6; ctx.lineJoin = 'round';
    const seg = 14, pts = [];
    for (let i = 0; i <= seg; i++) { const k = i / seg; pts.push([lerp(seamT, seamB, k) + (i && i < seg ? rnd(-14, 14) : 0), lerp(-10, H + 10, k)]); }
    for (const [lw, col] of [[16, 'rgba(255,240,170,0.35)'], [7, '#fff6c8'], [2.5, '#ffffff']]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    }
    ctx.restore();
  }
  // 中间的 VS
  const vk = (t - 22) / 8;
  if (vk > 0 && exK < 1) {
    const cx = W / 2, cy = 330;
    ctx.save(); ctx.globalAlpha *= 1 - exK;
    if (t >= 24 && t < 42) {           // 冲击波
      const k = (t - 24) / 18; ctx.save(); ctx.globalAlpha *= 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 16 * (1 - k) + 2;
      ctx.beginPath(); ctx.ellipse(cx, cy, 80 + k * 640, (80 + k * 640) * 0.75, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,236,150,0.9)'; ctx.lineWidth = 3;
    for (let i = 0; i < (t >= 24 ? 6 : 0); i++) {     // 电弧
      const a = rnd(TAU); let x = cx + Math.cos(a) * 120, y = cy + Math.sin(a) * 85; ctx.beginPath(); ctx.moveTo(x, y);
      for (let s2 = 0; s2 < 5; s2++) { x += Math.cos(a) * 24 + rnd(-16, 16); y += Math.sin(a) * 20 + rnd(-16, 16); ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    const sc = vk < 1 ? 4 - 3 * easeOut(vk) : 1 + Math.sin(t * 0.25) * 0.03;
    ctx.translate(cx, cy); ctx.rotate(-0.08); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(vk * 2, 0, 1);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = `italic 600 230px ${FN}`;
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 8;
    ctx.lineWidth = 10; ctx.strokeStyle = '#120c08'; ctx.strokeText('VS', 0, 0);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.shadowColor = 'transparent';
    const vg = ctx.createLinearGradient(0, -95, 0, 95); vg.addColorStop(0, '#fffdf6'); vg.addColorStop(0.46, '#f1e1bd'); vg.addColorStop(0.5, '#c4934c'); vg.addColorStop(0.75, '#e6c98f'); vg.addColorStop(1, '#9c7034');
    ctx.fillStyle = vg; ctx.fillText('VS', 0, 0);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,250,235,0.5)'; ctx.strokeText('VS', 0, 0);
    ctx.restore();
  }
  // 顶部：场地 + 赛制
  const sk = clamp((t - 30) / 10, 0, 1) * (1 - exK);
  if (sk > 0) {
    ctx.save(); ctx.globalAlpha *= sk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.moveTo(W / 2 - 170, 14); ctx.lineTo(W / 2 + 180, 14); ctx.lineTo(W / 2 + 170, 52); ctx.lineTo(W / 2 - 180, 52); ctx.closePath(); ctx.fill();
    outlined(ctx, `${STAGES[g.stage] || ''} · 三局两胜`, W / 2, 34, 24, '#fff', 'rgba(0,0,0,0.6)', 4, 800);
    ctx.restore();
  }
  ctx.restore();
  // 砸下 VS 的白闪 / 退场时中缝的白闪
  const fl = t >= 24 && t < 32 ? (32 - t) / 8 * 0.7 : 0, fe = ex > 0 && ex < 6 ? (6 - ex) / 6 * 0.5 : 0;
  if (fl + fe > 0) { ctx.fillStyle = `rgba(255,255,255,${fl + fe})`; ctx.fillRect(-VX, 0, VW, H); }
  if (!g.online && t > VS_SKIP && exK === 0) {
    ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(t * 0.12) * 0.25; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, '点击跳过 ›', W / 2, H - 26, 20, '#fff', 'rgba(0,0,0,0.6)', 4, 700);
    ctx.restore();
  }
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
    outlined(ctx, '点击屏幕继续 ›', W - 28, H - 26, 20, '#fff', 'rgba(0,0,0,0.6)', 4, 700);
    ctx.restore();
  }
}
function drawWinCard(ctx, w, l, t) {
  const ch = w.ch, key = ch.pics.win, im = IMG[key];
  const px = 420, inA = clamp(t / 12, 0, 1);
  const imp = t >= 26 ? Math.max(0, 1 - (t - 26) / 14) : 0;
  ctx.save();
  ctx.translate((hash01(t * 2.3) - 0.5) * 22 * imp, (hash01(t * 4.1) - 0.5) * 16 * imp);
  ctx.globalAlpha = inA;
  const bg = ctx.createRadialGradient(px, 360, 40, px, 360, 1000);
  bg.addColorStop(0, ch.col2); bg.addColorStop(0.35, ch.col); bg.addColorStop(1, '#120814');
  ctx.fillStyle = bg; ctx.fillRect(-VX - 30, -30, VW + 60, H + 60);
  rays(ctx, px, 360, 24, t * 0.006, '#fff', 0.13);
  // 彩纸
  const cols = ['#ffd23a', '#ff5a4a', '#7fd8ff', '#ffffff', '#9cff7a'];
  for (let i = 0; i < 70; i++) {
    const sp = 1.4 + hash01(i) * 2.4, y = (t * sp * 2.2 + hash01(i + 200) * (H + 80)) % (H + 80) - 40, x = hash01(i + 100) * W + Math.sin(t * 0.05 + i) * 30;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.08 * (hash01(i + 300) - 0.5) * 2 + i); ctx.scale(1, Math.cos(t * 0.15 + i));
    ctx.fillStyle = cols[i % 5]; ctx.fillRect(-7, -4, 14, 8); ctx.restore();
  }
  // 照片：从上面掉下来弹两下，再轻轻晃
  if (im) {
    const [cw, chh] = picFit(im, 460, 540);
    const py = lerp(-chh, 372, easeBounce((t - 2) / 28));
    const rot = -0.045 + Math.sin(t * 0.2) * 0.1 * Math.exp(-Math.max(0, t - 24) / 26) * (t > 24 ? 1 : 0);
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
    const gb = ctx.createLinearGradient(-cw / 2, -chh / 2, cw / 2, chh / 2);
    gb.addColorStop(0, '#fff6c0'); gb.addColorStop(0.35, '#e2a624'); gb.addColorStop(0.6, '#fff1a6'); gb.addColorStop(1, '#a8720e');
    picFrame(ctx, cw, chh, 16, gb, '#5a3a06');
    ctx.save(); ctx.beginPath(); ctx.rect(-cw / 2, -chh / 2, cw, chh); ctx.clip();
    picDraw(ctx, key, im, -cw / 2, -chh / 2, cw, chh, 1.02 + t * 0.0009);
    shine(ctx, cw, chh, ((t - 34) % 100) / 42);
    ctx.restore();
    // 彩带
    ctx.save(); ctx.translate(0, chh / 2 - 6); ctx.rotate(-0.04);
    ctx.fillStyle = '#9c1020'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (cw / 2 - 10), -24); ctx.lineTo(s * (cw / 2 + 50), -24); ctx.lineTo(s * (cw / 2 + 30), 0); ctx.lineTo(s * (cw / 2 + 50), 24); ctx.lineTo(s * (cw / 2 - 10), 24); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#d81e30'; ctx.fillRect(-cw / 2 - 14, -30, cw + 28, 60);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, 'WINNER', 0, 2, 40, '#ffe27a', '#5a0a10', 6, 900);
    ctx.restore();
    ctx.restore();
    // 闪光
    for (let i = 0; i < 9; i++) {
      const a = hash01(i + 40) * TAU, rr = 0.5 + hash01(i + 60) * 0.25, s = Math.max(0, Math.sin(t * 0.09 + i * 1.7));
      sparkle(ctx, px + Math.cos(a) * cw * rr * 1.1, 372 + Math.sin(a) * chh * rr * 1.05, 6 + 18 * s, `rgba(255,255,230,${0.9 * s})`);
    }
  }
  // 文字
  const tx = 935;
  stampText(ctx, '胜利', tx, 250, 150, t - 22, 5, ['#fffbe0', '#ffb81e'], '#3a1c00', (i, k) => ({ rot: (i ? 0.06 : -0.06) * Math.min(1, k) }));
  const nk = easeOut((t - 34) / 12);
  if (nk > 0) {
    ctx.save(); ctx.globalAlpha *= nk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, w.name, tx + (1 - nk) * 200, 400, 66, '#fff', '#000', 10, 900);
    ctx.globalAlpha *= clamp((t - 44) / 10, 0, 1);
    outlined(ctx, `最终比分  ${w.wins} : ${l.wins}`, tx, 478, 30, '#fff2b0', 'rgba(0,0,0,0.75)', 6, 800);
    ctx.restore();
  }
  ctx.restore();
  // 过场：斜着擦黑，接失败画面
  const wk = (t - (FIN_WIN - 16)) / 16;
  if (wk > 0) {
    const x = lerp(-300, W + 300, easeOut(wk));
    ctx.save(); ctx.fillStyle = '#0b0e16'; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(x + 200, 0); ctx.lineTo(x - 200, H); ctx.lineTo(-10, H); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
function drawLoseCard(ctx, l, t) {
  const ch = l.ch, key = ch.pics.lose, im = IMG[key], gim = grayPic(key);
  const px = 420, nailY = 70;
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1e2636'); bg.addColorStop(1, '#06080d');
  ctx.fillStyle = bg; ctx.fillRect(-VX, 0, VW, H);
  // 雨
  ctx.strokeStyle = 'rgba(170,192,225,0.28)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const sp = 14 + hash01(i) * 10, y = (t * sp + hash01(i + 9) * (H + 120)) % (H + 120) - 60, x = (hash01(i + 30) * (W + 200) - y * 0.22 + 100) % (W + 200) - 100;
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 30);
  }
  ctx.stroke();
  // 照片：掉下来挂在钉子上来回晃，最后歪着停住；颜色慢慢褪成灰的，再裂开
  if (im) {
    const [cw, chh] = picFit(im, 400, 480);
    const drop = (1 - easeOut(t / 16)) * -640;
    const rot = 0.36 * Math.cos(t * 0.15) * Math.exp(-t / 46) + 0.075;
    ctx.save(); ctx.translate(px, nailY + drop); ctx.rotate(rot);
    const top = 48, b = 12;
    ctx.strokeStyle = '#c9b48a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-cw * 0.38, top - b); ctx.lineTo(0, 0); ctx.lineTo(cw * 0.38, top - b); ctx.stroke();
    ctx.translate(0, top + chh / 2);
    picFrame(ctx, cw, chh, b, '#5d5348', '#2b251f');
    ctx.save(); ctx.beginPath(); ctx.rect(-cw / 2, -chh / 2, cw, chh); ctx.clip();
    picDraw(ctx, key, im, -cw / 2, -chh / 2, cw, chh, 1.03);
    const gk = clamp((t - 14) / 40, 0, 0.92);
    if (gim) { ctx.globalAlpha = gk; picDraw(ctx, key, gim, -cw / 2, -chh / 2, cw, chh, 1.03); ctx.globalAlpha = 1; }
    else { ctx.fillStyle = `rgba(40,50,70,${gk * 0.6})`; ctx.fillRect(-cw / 2, -chh / 2, cw, chh); }
    const vg = ctx.createRadialGradient(0, 0, Math.min(cw, chh) * 0.3, 0, 0, Math.max(cw, chh) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,10,${0.55 * gk})`); ctx.fillStyle = vg; ctx.fillRect(-cw / 2, -chh / 2, cw, chh);
    // 裂纹放在照片右下角、只裂一小片，不挡脸
    cracks(ctx, cw * 0.36, chh * 0.34, 23, (t - 52) / 10, Math.max(cw, chh) * 0.3);
    ctx.restore();
    ctx.restore();
    // 钉子
    ctx.save(); ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.arc(px, nailY + drop, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8edf2'; ctx.beginPath(); ctx.arc(px - 2, nailY + drop - 2, 3, 0, TAU); ctx.fill(); ctx.restore();
  }
  // 文字：一个字一个字掉下来，最后耷拉着
  const tx = 935;
  stampText(ctx, '败北', tx, 250, 140, t - 18, 7, ['#e4ecf8', '#6f7e96'], '#0a0d14', (i, k) => ({
    dy: k < 1 ? -(1 - easeBounce(k)) * 220 : Math.sin((t - 18 - i * 7) * 0.04) * 4 + 6, rot: (i ? 0.12 : -0.08) * Math.min(1, k)
  }));
  const nk = clamp((t - 36) / 14, 0, 1);
  if (nk > 0) {
    ctx.save(); ctx.globalAlpha *= nk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, l.name, tx, 400 + (1 - nk) * 20, 60, '#c9d3e2', '#000', 9, 900);
    const sub = '胜败乃兵家常事', n = clamp(Math.floor((t - 56) / 4), 0, sub.length);
    if (n > 0) outlined(ctx, sub.slice(0, n), tx, 474, 28, 'rgba(210,222,240,0.8)', 'rgba(0,0,0,0.7)', 5, 700);
    ctx.restore();
  }
  // 开头从黑场淡入；结尾淡出
  const a = Math.max(clamp(1 - t / 10, 0, 1), clamp((t - (FIN_LOSE - 12)) / 12, 0, 1));
  if (a > 0) { ctx.fillStyle = `rgba(11,14,22,${a})`; ctx.fillRect(-VX, 0, VW, H); }
  ctx.restore();
}
