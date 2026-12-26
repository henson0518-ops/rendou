// ================= 局内表情嘲讽 =================
// 表情用的是项目里现成的真人照片（受击脸、奥义 / 胜负画面），画的时候按 crop 现场裁成方块，不另外加图片、页面不变大。
// 同步方式：表情编号（1～31，见 EMO_MAX）放进每帧按键码的第 10～14 位，跟着按键一起走帧同步 + 回滚；
// 收到后记在角色身上（emo / emoT / emoCd），存档自动带上，两边同一帧冒出来。表情只是画面，不影响胜负。
// crop：[x, y, 边长]，原图像素；不写就是整张（已经抠好的头）。who：照片是谁的（面板按人分组；谁都可以发任何一个）
// 编号 = 在表里的位置，联机两边靠它对上：新表情只能加在最后，不能插队、不能换顺序；加了要把 PROTO 加一
const EMOTES = [
  { who: 'red', img: 'hitHeadA', txt: '就这？' },
  { who: 'gold', img: 'hitHeadB', txt: '略略略' },
  { who: 'red', img: 'ultA', crop: [10, 47, 720], txt: '菜' },
  { who: 'gold', img: 'hitB', crop: [110, 137, 655], txt: '困了' },
  { who: 'gold', img: 'winB', crop: [300, 0, 300], txt: '哈哈哈' },
  { who: 'red', img: 'hitA', crop: [14, 110, 600], txt: '啊？' },
  // 暗黑汶帝：他的每张照片一个（cutD 和 headD2 是同一张照片，只用 headD2）
  { who: 'dark', img: 'hitHeadD', txt: '再来啊' },
  { who: 'dark', img: 'ultD', crop: [0, 112, 463], txt: '送你的' },
  { who: 'dark', img: 'vsD', crop: [0, 122, 400], txt: '闭眼打你' },
  { who: 'dark', img: 'hitD', crop: [30, 60, 680], txt: '你认真？' },
  { who: 'dark', img: 'winD', crop: [0, 100, 695], txt: '往上看' },
  { who: 'dark', img: 'loseD', crop: [60, 230, 590], txt: '你慢慢打' },
  { who: 'dark', img: 'headD', txt: '真好玩' },
  { who: 'dark', img: 'headD2', txt: '跑不掉' }
];
const EMO_ROWS = [['red', 'gold'], ['dark']];   // 面板分两行：上面两个人各三个，下面暗黑汶帝八个
// 电脑键盘：前九个是数字键 1～9，后面接着往右排：0 - = [ ]
const EMO_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '[', ']'];
const EMO_CODE = { Minus: 11, Equal: 12, BracketLeft: 13, BracketRight: 14 };
function emoteKey(code) { const d = /^(Digit|Numpad)([0-9])$/.exec(code); return d ? +d[2] || 10 : EMO_CODE[code] || 0; }
const EMO_LEN = 150;   // 头上挂多久（帧，约 2.5 秒）
const EMO_CD = 120;    // 两次表情至少隔多久，防刷屏

// 模拟里每帧调用：读这一方按键里的表情编号（按键码带过来的，两边一致）
function emoteTick(F, inp) {
  if (F.emoCd > 0) F.emoCd--;
  if (F.emoT > 0) F.emoT--;
  const e = inp.emo | 0;
  if (!e) return;
  inp.emo = 0;
  if (F.emoCd > 0 || e > EMOTES.length) return;
  F.emo = e; F.emoT = EMO_LEN; F.emoCd = EMO_CD;
  sfx('emote');
}
// 本机发表情：单机直接塞进 P1IN，联机放进下一帧要发出去的按键码
function sendEmote(i) {
  if (game.mode !== 'fight' || !game.me || i < 1 || i > EMOTES.length) return;
  if (game.me.emoCd > 0) return;
  if (game.online) NET.pendEmo = i; else P1IN.emo = i;
  emoPanel(false);
}

// 裁好的方形表情图（第一次用时生成，缓存起来）
const EMO_PIC = {};
function emotePic(i) {
  if (EMO_PIC[i]) return EMO_PIC[i];
  const E = EMOTES[i - 1], im = E && IMG[E.img];
  if (!im) return null;
  const S = 160, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#1a1519'; x.fillRect(0, 0, S, S);
  if (E.crop) { const [sx, sy, s] = E.crop; x.drawImage(im, sx, sy, s, s, 0, 0, S, S); }
  else { const k = Math.min(S / im.width, S / im.height) * 0.98; x.drawImage(im, (S - im.width * k) / 2, S - im.height * k, im.width * k, im.height * k); }
  // 四周压一点暗角，照片边缘不那么生硬
  const g = x.createRadialGradient(S / 2, S / 2, S * 0.36, S / 2, S / 2, S * 0.74);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  return (EMO_PIC[i] = c);
}

// 斜切角方框路径（和 HUD 头像框一个路子）
function chamfer(ctx, x, y, w, h, c) {
  ctx.beginPath();
  ctx.moveTo(x + c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x, y + h); ctx.lineTo(x, y + c); ctx.closePath();
}
// 画在角色头顶：弹出 → 轻轻浮动 → 淡出。只读 F.emo / F.emoT
function drawEmote(ctx, F) {
  if (!F || F.emoT <= 0 || !F.emo || F.hidden > 0) return;
  const pic = emotePic(F.emo); if (!pic) return;
  const E = EMOTES[F.emo - 1], age = EMO_LEN - F.emoT;
  const pop = age < 10 ? (() => { const t = age / 10; return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); })() : 1;   // 回弹一下
  const a = F.emoT < 18 ? F.emoT / 18 : 1;
  const hw = headWorld(F), S = 92;
  const cx = clamp(hw[0], -VX + S * 0.6 + 6, W + VX - S * 0.6 - 6);
  const cy = Math.max(S / 2 + 46, hw[1] - 120 - Math.sin(age * 0.08) * 3 - (F.emoT < 18 ? (18 - F.emoT) * 0.8 : 0));
  const col = F.ch.col || '#c9a566';
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(cx, cy); ctx.scale(pop, pop); ctx.rotate(F.side ? 0.04 : -0.04);
  // 指向头的小尖角
  ctx.fillStyle = '#c9a566';
  ctx.beginPath(); ctx.moveTo(-9, S / 2 + 25); ctx.lineTo(9, S / 2 + 25); ctx.lineTo(0, S / 2 + 37); ctx.closePath(); ctx.fill();
  // 底板 + 照片
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#100c10'; chamfer(ctx, -S / 2 - 4, -S / 2 - 4, S + 8, S + 30, 14); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); chamfer(ctx, -S / 2, -S / 2, S, S, 11); ctx.clip(); ctx.drawImage(pic, -S / 2, -S / 2, S, S); ctx.restore();
  // 黄铜细边 + 出招方颜色的一道斜角
  ctx.strokeStyle = 'rgba(201,165,102,0.9)'; ctx.lineWidth = 1.6; chamfer(ctx, -S / 2 - 4, -S / 2 - 4, S + 8, S + 30, 14); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-S / 2 - 4, -S / 2 + 10); ctx.lineTo(-S / 2 + 10, -S / 2 - 4); ctx.lineTo(-S / 2 + 22, -S / 2 - 4); ctx.lineTo(-S / 2 - 4, -S / 2 + 22); ctx.closePath(); ctx.fill();
  // 字
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 19px ${FD}`;
  ctx.fillStyle = '#f3ecdf'; ctx.fillText(E.txt, 0, S / 2 + 12);
  ctx.restore();
}

// ---------- 按钮和选择面板 ----------
function emoPanel(on) {
  const p = $('emoPanel'); if (!p) return;
  if (on === undefined) on = !p.classList.contains('show');
  if (on) buildEmoPanel();
  p.classList.toggle('show', !!on);
  $('btnEmo').classList.toggle('on', !!on);
}
let emoBuilt = false;
function buildEmoPanel() {
  if (emoBuilt) return;
  const p = $('emoPanel'); p.innerHTML = '';
  for (const row of EMO_ROWS) {
    const R = document.createElement('div'); R.className = 'erow'; p.appendChild(R);
    for (const who of row) {
      const G = document.createElement('div'); G.className = 'egrp'; G.style.setProperty('--c', CHARS[who].col); R.appendChild(G);
      const n = document.createElement('b'); n.textContent = CHARS[who].defName; G.appendChild(n);   // 组名竖着写在最左边
      EMOTES.forEach((E, k) => {
        if (E.who !== who) return;
        const pic = emotePic(k + 1); if (!pic) return;
        const b = document.createElement('button'); b.className = 'emo'; b.dataset.n = k + 1;
        b.innerHTML = `<img src="${pic.toDataURL('image/jpeg', 0.85)}" alt=""><span>${E.txt}</span>${IS_TOUCH ? '' : `<i>${EMO_KEYS[k]}</i>`}`;
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); sendEmote(k + 1); });
        G.appendChild(b);
      });
    }
  }
  emoBuilt = true;
}
// 冷却中把面板压暗（每帧在主循环里调，很便宜）
function updateEmoCd() {
  const p = $('emoPanel'); if (!p || !p.classList.contains('show') || !game.me) return;
  p.classList.toggle('cd', game.me.emoCd > 0);
}
