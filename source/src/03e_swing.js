// ================= 平A 的拳风 / 腿风弧光（纯画面，不碰对战状态） =================
// 借鉴刀光的做法用在拳脚上：亮白的芯 + 半透明带流纹的边，划完留一小会儿，再从尾巴往头收、散成碎点
// （隆帝是火星，安皇是电火花）。弧线的形状写在招式的 arcs 里，这里按出招帧读出来画。
// 计时用 FRAME（打击停顿时不走，弧光会“挂”在空中）；记录放在 SWING 里，只是画面层状态。
const SWING = { list: [], seen: new WeakMap() };   // seen：每个角色已经画过的弧（按出招序号），换了新角色对象自然清空
const SWING_COL = {
  red: { glow: '255,90,30', mid: '255,170,90', silk: '255,215,170', core: '#fff7ec', spray: ['#ffd25a', '#ff7a2a', '#fff0c0'] },
  gold: { glow: '110,190,255', mid: '255,220,110', silk: '220,240,255', core: '#fbfdff', spray: ['#e8f8ff', '#9fe0ff', '#ffe680'] },
};
// 每条弧的伪随机（只用来摆流纹和碎点，固定种子，画面不抖）
function swRand(seed) { let s = seed | 0; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }

function swingSpawn(F) {
  const A = F.act;
  if (F.state !== 'action' || !A || !A.arcs || F.hidden || F.hp <= 0) return;
  for (let i = 0; i < A.arcs.length; i++) {
    const a0 = A.arcs[i], o = F.id === 'gold' && a0.gold ? Object.assign({}, a0, a0.gold) : a0;
    if (F.actF < o.f) continue;
    let S = SWING.seen.get(F); if (!S) SWING.seen.set(F, S = new Set());
    const key = F.actSerial * 8 + i;
    if (S.has(key)) continue;
    S.add(key); if (S.size > 64) S.delete(S.values().next().value);
    SWING.list.push({ F, ser: F.actSerial, s: o, born: FRAME - (F.actF - o.f), x: F.x, y: F.y, face: F.face, id: F.id, seed: (F.actSerial * 31 + i * 7 + F.side * 101) });
  }
}

// 椭圆上参数角 a 的点（局部坐标，朝右）
function swPt(s, a, dr = 0) {
  const rx = s.rx + dr, ry = s.ry + dr * (s.ry / s.rx), c = Math.cos(s.tilt), n = Math.sin(s.tilt);
  const ex = rx * Math.cos(a), ey = ry * Math.sin(a);
  return [s.cx + ex * c - ey * n, s.cy + ex * n + ey * c];
}
function swStroke(ctx, s, from, to, dr, lw) {
  if (Math.abs(to - from) < 0.01) return;
  ctx.lineWidth = lw; ctx.beginPath();
  ctx.ellipse(s.cx, s.cy, Math.max(1, s.rx + dr), Math.max(1, s.ry + dr * (s.ry / s.rx)), s.tilt, from, to, to < from);
  ctx.stroke();
}

function drawSwing(ctx, R) {
  const s = R.s, age = FRAME - R.born;
  const big = !!s.big, life = big ? 20 : 13;
  if (age < 0) return true;
  if (age > s.len + life) return false;
  // 划的时候跟着人走，划完就留在原地
  if (R.F.state === 'action' && R.F.actSerial === R.ser) { R.x = R.F.x; R.y = R.F.y; R.face = R.F.face; }
  const C = SWING_COL[R.id] || SWING_COL.red, lite = VFX2.lite, rr = swRand(R.seed);
  const p = Math.min(1, (age + 1) / s.len), e = 1 - Math.pow(1 - p, 2.2);   // 甩出去先快后慢
  const dir = Math.sign(s.sw), head = s.a0 + s.sw * e;
  const vis = Math.abs(s.sw) * 0.85;
  let tail = head - dir * Math.min(Math.abs(head - s.a0), vis);
  const k = age > s.len ? (age - s.len) / life : 0;                 // 收尾：尾巴往头追，整体变淡
  tail += (head - tail) * Math.pow(k, 0.8);
  const fade = 1 - Math.pow(k, 1.6);
  const span = head - tail;

  ctx.save();
  ctx.translate(R.x, R.y); ctx.scale(R.face, 1);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  // 0) 半透明的“绸面”：外沿一道亮边，往里是一片渐淡的薄光，弧光有厚度
  if (Math.abs(span) > 0.05) {
    const sheet = s.w * (big ? 2.4 : 1.9), from = head - span * 0.9;
    const rx0 = s.rx + s.w * 0.3, ry0 = s.ry + s.w * 0.3 * (s.ry / s.rx), sc = Math.max(0.05, 1 - sheet / s.rx);
    ctx.beginPath();
    ctx.ellipse(s.cx, s.cy, rx0, ry0, s.tilt, from, head, head < from);
    ctx.ellipse(s.cx, s.cy, rx0 * sc, Math.max(1, ry0 - sheet * (s.ry / s.rx)), s.tilt, head, from, head > from);
    ctx.closePath();
    ctx.globalAlpha = 0.2 * fade; ctx.fillStyle = `rgba(${C.mid},1)`; ctx.fill();
    ctx.globalAlpha = 0.5 * fade; ctx.strokeStyle = C.core; swStroke(ctx, s, head - span * 0.75, head, s.w * 0.3, 1.6);
  }
  // 1) 外层光晕：越靠近头越粗（几层不同长度叠出“头粗尾细”）
  const steps = lite ? [1, 0.55, 0.25] : [1, 0.7, 0.45, 0.25, 0.12];
  ctx.strokeStyle = `rgba(${C.glow},1)`;
  for (const f of steps) { ctx.globalAlpha = 0.16 * fade; swStroke(ctx, s, head - span * f, head, 0, s.w * (2.2 - f * 1.4)); }
  // 2) 中层：带颜色的主体
  ctx.strokeStyle = `rgba(${C.mid},1)`;
  for (const f of steps) { ctx.globalAlpha = 0.3 * fade; swStroke(ctx, s, head - span * f, head, 0, s.w * (1.15 - f * 0.8)); }
  // 3) 流纹：几条细丝在主体两侧，长短不一，像水 / 绸子
  if (!lite) {
    ctx.strokeStyle = `rgba(${C.silk},1)`;
    const n = big ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const off = (rr() - 0.5) * s.w * 1.5, len = 0.35 + rr() * 0.65, lw = 1 + rr() * 2.2, sh = rr() * 0.12;
      ctx.globalAlpha = (0.25 + rr() * 0.35) * fade;
      swStroke(ctx, s, head - span * len, head - span * sh, off + Math.sin(age * 0.6 + i) * 2, lw);
    }
  }
  // 4) 白芯：头最亮
  ctx.strokeStyle = C.core;
  for (const f of [0.6, 0.3]) { ctx.globalAlpha = (f < 0.5 ? 0.95 : 0.6) * fade; swStroke(ctx, s, head - span * f, head, 0, s.w * (f < 0.5 ? 0.42 : 0.24)); }
  // 5) 头上的一团光
  if (k === 0) {
    const q = swPt(s, head);
    ctx.globalAlpha = 0.75; drawGlow(ctx, flashSprite(C.glow), q[0], q[1], s.w * (big ? 3.4 : 2.4));
    ctx.globalAlpha = 0.9; drawGlow(ctx, flashSprite('255,255,255'), q[0], q[1], s.w * 1.1);
  }
  // 6) 安皇：沿弧线跳几道细电弧
  if (R.id === 'gold' && !lite && fade > 0.3) {
    ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.7 * fade;
    for (let j = 0; j < (big ? 4 : 2); j++) {
      const a = head - span * (0.1 + rr() * 0.6), q = swPt(s, a, (rr() - 0.5) * s.w);
      ctx.beginPath(); ctx.moveTo(q[0], q[1]);
      let x = q[0], y = q[1];
      for (let m = 0; m < 4; m++) { x += (rr() - 0.5) * 26 + Math.sin(age + m) * 4; y += (rr() - 0.5) * 26; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }
  // 7) 散开的碎点：划完以后沿弧线往外飘（隆帝火星、安皇电火花），大月牙再带一层贴地的碎屑
  if (k > 0 && !lite) {
    const n = big ? 26 : 12;
    for (let i = 0; i < n; i++) {
      const a = s.a0 + s.sw * (0.15 + rr() * 0.85), r0 = (rr() - 0.4) * s.w, sp = 1.5 + rr() * 3.5;
      const q = swPt(s, a, r0 + (age - s.len) * sp), up = big ? -(age - s.len) * rr() * 1.2 : -(age - s.len) * 0.4;
      ctx.globalAlpha = Math.max(0, fade * (0.5 + rr() * 0.5));
      ctx.fillStyle = C.spray[i % C.spray.length];
      const z = (1 + rr() * 2.4) * (big ? 1.3 : 1);
      ctx.fillRect(q[0] - z / 2, q[1] + up - z / 2, z, z);
    }
  }
  ctx.restore();
  return true;
}

// 起手一闪：第一下出拳前，拳头上亮一下
function drawSwingFlash(ctx, F) {
  if (F.state !== 'action' || F.actName !== 'atk1' || F.actF > 3 || F.hidden) return;
  const C = SWING_COL[F.id] || SWING_COL.red, q = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]), k = 1 - F.actF / 4;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.8 * k; drawGlow(ctx, flashSprite(C.glow), q[0], q[1], 46);
  ctx.globalAlpha = k; drawGlow(ctx, flashSprite('255,255,255'), q[0], q[1], 20);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.8 * k;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3, r = 34 * (1.2 - k * 0.4); ctx.beginPath(); ctx.moveTo(q[0] + Math.cos(a) * 6, q[1] + Math.sin(a) * 6); ctx.lineTo(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r); ctx.stroke(); }
  ctx.restore();
}

function drawSwings(ctx, fighters) {
  for (const F of fighters) swingSpawn(F);
  SWING.list = SWING.list.filter(R => drawSwing(ctx, R));
  for (const F of fighters) drawSwingFlash(ctx, F);
}
// 新一局开始时清掉
function swingReset() { SWING.list = []; SWING.seen = new WeakMap(); }
window.__SWING = SWING;   // 测试用：看弧光有没有画出来
