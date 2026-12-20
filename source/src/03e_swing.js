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
    const o = A.arcs[i];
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
  if (age > s.len + life) { swDetailStep(R, null); swDetailDraw(ctx, R); return R.ps && R.ps.length > 0; }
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
  // 拳压圈（隆帝的直拳、勾拳）：拳头打到头的地方炸开一圈竖着的气浪，往外扩、变淡；几圈的话沿路一圈接一圈
  if (s.rings) {
    for (let i = 0; i < s.rings.length; i++) {
      const t = age - (s.len - 1) - i;          // 第 i 圈晚一帧
      if (t < 0 || t > 11) continue;
      const a = s.a0 + s.sw * s.rings[i], q = swPt(s, a), q2 = swPt(s, a + Math.sign(s.sw) * 0.05);
      const ang = Math.atan2(q2[1] - q[1], q2[0] - q[0]), u = t / 11, r = (s.big ? 26 : 16) + u * (s.big ? 90 : 52);
      ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(ang);
      ctx.globalAlpha = (1 - u) * 0.55; ctx.strokeStyle = `rgba(${C.glow},1)`; ctx.lineWidth = (s.big ? 14 : 9) * (1 - u) + 2;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.3, r, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = (1 - u) * 0.9; ctx.strokeStyle = C.core; ctx.lineWidth = (s.big ? 4 : 2.5) * (1 - u) + 1;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.3, r, 0, -1.2, 1.2); ctx.stroke();   // 前半圈更亮
      if (t < 4) { ctx.globalAlpha = 1 - t / 4; drawGlow(ctx, flashSprite('255,255,255'), 0, 0, r * 0.9); drawGlow(ctx, flashSprite(C.glow), 0, 0, r * 1.6); }
      ctx.restore();
    }
  }
  // 拳影：出拳时沿路留下几个渐淡的拳头光团（快拳的残像）
  if (s.ghost && k === 0) {
    for (let i = 1; i <= 3; i++) {
      const a = s.a0 + s.sw * Math.max(0, e - i * 0.18), q = swPt(s, a);
      ctx.globalAlpha = 0.5 / i; drawGlow(ctx, flashSprite(C.glow), q[0], q[1], s.w * 1.4);
      ctx.globalAlpha = 0.6 / i; drawGlow(ctx, flashSprite('255,240,210'), q[0], q[1], s.w * 0.6);
    }
  }
  ctx.restore();
  swDetail(ctx, R, head, tail, span, k, fade, C, lite);
  return true;
}

// ================= 细节层：火舌、余烬、烟、分叉电弧和残影、命中溅射、地面受光、弧头拖影 =================
// 都是世界坐标的小粒子，存在每条弧自己的 R.ps 里，按 FRAME 推进（打击停顿时一起停住）。
const swW = (R, q) => [R.x + q[0] * R.face, R.y + q[1]];                      // 局部 → 世界
function swTan(R, s, a) {                                                       // 弧在 a 处的前进方向（世界坐标，单位向量）
  const d = Math.sign(s.sw) * 0.02, p0 = swW(R, swPt(s, a)), p1 = swW(R, swPt(s, a + d));
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L];
}
function swPush(R, o) { if (!R.ps) R.ps = []; if (R.ps.length < 160) R.ps.push(o); }
// 按 FRAME 推进粒子；emit 是这一帧要新放的东西（划完以后传 null）
function swDetailStep(R, emit) {
  if (!R.ps) R.ps = [];
  const steps = R.pf === undefined ? 1 : Math.min(3, FRAME - R.pf);
  R.pf = FRAME;
  for (let n = 0; n < steps; n++) {
    if (emit) emit();
    for (const q of R.ps) {
      q.t++; q.x += q.vx; q.y += q.vy;
      if (q.k === 'em') { q.vx = q.vx * 0.96 + Math.sin(q.t * 0.35 + q.w) * 0.12; q.vy = q.vy * 0.97 - 0.05; }      // 余烬：往上飘、左右摆
      else if (q.k === 'sm') { q.vx *= 0.94; q.vy = q.vy * 0.94 - 0.04; q.r += 0.7; }                             // 烟：慢慢胀开往上走
      else if (q.k === 'sp') { q.vx *= 0.9; q.vy = q.vy * 0.9 + 0.45; }                                            // 电火花：有重力
      else if (q.k === 'fl') { q.vx *= 0.94; q.vy = q.vy * 0.95 - 0.14; q.r *= 0.965; }                            // 火苗：往上窜、慢慢变小
      else if (q.k === 'dr') { q.vx *= 0.9; q.vy = q.vy * 0.9 + 0.25; }                                            // 命中溅出的火滴
    }
    R.ps = R.ps.filter(q => q.t < q.life);
  }
}
function swDetailDraw(ctx, R) {
  if (!R.ps || !R.ps.length) return;
  ctx.save();
  for (const q of R.ps) {
    const k = q.t / q.life;
    if (q.k === 'sm') {   // 烟用正常叠加，压暗一点，才有体积
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.26 * Math.sin(Math.PI * Math.min(1, k * 1.3 + 0.05));
      drawGlow(ctx, smokeSprite(q.rgb), q.x, q.y, q.r);
      continue;
    }
    ctx.globalCompositeOperation = 'lighter';
    if (q.k === 'fl') {   // 火苗：先白热后橙红
      ctx.globalAlpha = (1 - k) * 0.75; drawGlow(ctx, k < 0.3 ? FIRE_HOT() : FIRE_WARM(), q.x, q.y, q.r);
    } else if (q.k === 'em') {   // 余烬：一闪一闪，从亮黄冷却成暗红
      const tw = 0.6 + 0.4 * Math.sin(q.t * 0.9 + q.w);
      ctx.globalAlpha = (1 - k) * tw; ctx.fillStyle = k < 0.35 ? '#fff0b0' : k < 0.7 ? '#ffae4a' : '#ff5a20';
      ctx.fillRect(q.x - q.r / 2, q.y - q.r / 2, q.r, q.r);
      ctx.globalAlpha = 0.45 * (1 - k) * tw; drawGlow(ctx, flashSprite('255,140,50'), q.x, q.y, q.r * 3.5);
    } else if (q.k === 'sp' || q.k === 'dr') {   // 细线火花：按速度拉长
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = q.col; ctx.lineWidth = q.r;
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx * 2.2, q.y - q.vy * 2.2); ctx.stroke();
    }
  }
  ctx.restore();
}
function swDetail(ctx, R, head, tail, span, k, fade, C, lite) {
  const s = R.s, big = !!s.big, F = R.F, red = R.id !== 'gold';
  const hq = swW(R, swPt(s, head)), tg = swTan(R, s, head), nx = -tg[1], ny = tg[0];
  const out = (a, d) => swW(R, swPt(s, a, d));
  // ---- 1. 命中溅射：这条弧划到的时候打中了人，就顺着弧的方向从对手身上甩出一串（火滴 / 电火花）
  if (!R.hit && F.hitSer === R.ser && F.hitAt >= s.f - 1 && F.hitAt <= s.f + s.len + 3) {
    R.hit = true;
    const o = F.opp, hx = o.x - R.face * 10, hy = o.y - 135, n = (big ? 22 : 12) * (lite ? 0.5 : 1);
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(tg[1], tg[0]) + rnd(-0.5, 0.5), sp = rnd(5, 14) * (big ? 1.3 : 1);
      swPush(R, { k: red ? 'dr' : 'sp', x: hx, y: hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, r: rnd(1.4, 3), life: rnd(10, 20) | 0, t: 0, col: red ? (i % 3 ? '#ffb04a' : '#fff0c0') : (i % 3 ? '#bfeaff' : '#ffffff') });
    }
    if (!red) R.zap = { x: hx, y: hy, t: 0 };   // 安皇：命中点再炸几道短电弧
    if (red) {   // 隆帝：拳头砸进肉里——命中点一团白热火爆开，四周甩出火苗
      R.imp = { x: hx, y: hy, t: 0, a: Math.atan2(tg[1], tg[0]), big, ln: [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * TAU / 8 + rnd(-0.25, 0.25)) };
      for (let i = 0; i < (lite ? 3 : big ? 10 : 6); i++) { const a = rnd(TAU), sp = rnd(3, 7); swPush(R, { k: 'fl', x: hx, y: hy, vx: Math.cos(a) * sp + tg[0] * 3, vy: Math.sin(a) * sp - 1.5, r: rnd(8, 15) * (big ? 1.4 : 1), life: rnd(10, 16) | 0, t: 0 }); }
    }
  }
  // ---- 2. 这一帧要放的粒子
  swDetailStep(R, () => {
    if (k === 0) {
      if (red) {   // 火：弧头甩出余烬
        for (let i = 0; i < (lite ? 2 : big ? 6 : 4); i++) { const q = out(head - span * rnd(0, 0.6), rnd(-0.4, 0.4) * s.w); swPush(R, { k: 'fl', x: q[0], y: q[1], vx: tg[0] * rnd(0.5, 2) + rnd(-0.6, 0.6), vy: tg[1] * rnd(0.5, 2) - rnd(0.5, 1.5), r: s.w * rnd(0.6, 1.1), life: rnd(12, 22) | 0, t: 0 }); }
        for (let i = 0; i < (lite ? 1 : big ? 8 : 5); i++) { const q = out(head - span * rnd(0, 0.5), rnd(-0.6, 0.9) * s.w); swPush(R, { k: 'em', x: q[0], y: q[1], vx: tg[0] * rnd(1, 5) + nx * rnd(-2, 2), vy: tg[1] * rnd(1, 5) - rnd(0.5, 2.5), r: rnd(2, 4.2), life: rnd(24, 44) | 0, t: 0, w: rnd(TAU) }); }
      } else {     // 电：弧头崩出带重力的电火花
        for (let i = 0; i < (lite ? 1 : 2); i++) { const a = Math.atan2(tg[1], tg[0]) + rnd(-1.2, 1.2), sp = rnd(4, 9); swPush(R, { k: 'sp', x: hq[0], y: hq[1], vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(1, 2), life: rnd(8, 14) | 0, t: 0, col: Math.random() < 0.3 ? '#ffe680' : '#dff6ff' }); }
      }
    } else if (!lite && Math.abs(span) > 0.05) {
      // 收尾：火的弧沿线冒烟、零星余烬；电的弧零星火花
      const q = out(tail + span * rnd(), rnd(-0.5, 0.5) * s.w);
      if (red) { for (let i = 0; i < (big ? 4 : 2); i++) { const z = out(tail + span * rnd(), rnd(-0.4, 0.4) * s.w); swPush(R, { k: 'fl', x: z[0], y: z[1], vx: rnd(-0.5, 0.5), vy: -rnd(0.5, 1.8), r: s.w * rnd(0.5, 0.9) * fade + 4, life: rnd(12, 20) | 0, t: 0 }); }   // 拳风散的时候整条还在烧
        if (Math.random() < 0.9) swPush(R, { k: 'sm', x: q[0], y: q[1], vx: rnd(-0.6, 0.6), vy: -rnd(0.3, 1), r: rnd(8, 14) * (big ? 1.4 : 1), life: rnd(26, 40) | 0, t: 0, rgb: '70,48,40' }); if (Math.random() < 0.5) swPush(R, { k: 'em', x: q[0], y: q[1], vx: rnd(-0.5, 0.5), vy: -rnd(0.5, 1.5), r: rnd(1.2, 2.2), life: rnd(26, 46) | 0, t: 0, w: rnd(TAU) }); }
      else if (Math.random() < 0.6) swPush(R, { k: 'sp', x: q[0], y: q[1], vx: rnd(-3, 3), vy: rnd(-4, 0), r: rnd(0.8, 1.6), life: rnd(8, 14) | 0, t: 0, col: '#dff6ff' });
    }
  });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // ---- 3. 地面受光：弧头离地近、或者是贴地大月牙时，脚下亮一片
  {
    const hgt = R.y - hq[1], gk = big ? 1 : Math.max(0, 1 - hgt / 150);
    if (gk > 0.02 && fade > 0.05) {
      ctx.save(); ctx.translate(hq[0], GROUND + 4); ctx.scale(1, 0.16);
      ctx.globalAlpha = 0.55 * gk * fade; drawGlow(ctx, flashSprite(C.glow), 0, 0, (big ? 230 : 120) * (0.7 + 0.3 * gk));
      ctx.globalAlpha = 0.35 * gk * fade; drawGlow(ctx, flashSprite('255,255,255'), 0, 0, big ? 90 : 50);
      ctx.restore();
    }
  }
  // ---- 4. 弧头拖影：沿前进方向拉长的一团光，速度感
  if (k === 0) {
    ctx.save(); ctx.translate(hq[0], hq[1]); ctx.rotate(Math.atan2(tg[1], tg[0])); ctx.scale(2.6, 0.55);
    ctx.globalAlpha = 0.55; drawGlow(ctx, flashSprite(C.glow), -s.w * 0.6, 0, s.w * 1.6);
    ctx.globalAlpha = 0.8; drawGlow(ctx, flashSprite('255,255,255'), -s.w * 0.3, 0, s.w * 0.7);
    ctx.restore();
  }
  if (!lite && fade > 0.05 && Math.abs(span) > 0.05) {
    if (red) {
      // ---- 5. 火舌：沿弧的外沿往外、往上舔的火苗，大小一直在跳
      const n = big ? 22 : Math.max(7, Math.round(Math.abs(span) * 5));
      // 整条拳风在烧：贴着拳风一串跳动的火团（底火）
      for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, a = head - span * t, q = out(a, 0), fl = 0.7 + 0.3 * Math.sin(FRAME * 1.3 + j * 1.7);
        ctx.globalAlpha = 0.55 * fade * (1 - t * 0.5); drawGlow(ctx, j % 3 ? FIRE_WARM() : FIRE_HOT(), q[0], q[1] - s.w * 0.25, s.w * (1.1 + 0.5 * fl) * (big ? 1.2 : 1)); }
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n, a = head - span * t * 0.9, q = out(a, s.w * 0.45), g = swTan(R, s, a);
        const flick = 0.6 + 0.4 * Math.sin(FRAME * 0.9 + j * 2.3), len = s.w * (2.8 - t * 1.2) * flick * (big ? 1.5 : 1) + 10;
        let ox = -g[1], oy = g[0]; if (oy > 0.3) { ox = -ox; oy = -oy; }                 // 火舌朝外、偏上
        ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(Math.atan2(oy - 0.6, ox) + Math.PI / 2); ctx.scale(0.45, 1);
        ctx.globalAlpha = 0.85 * fade * (1 - t * 0.5); drawGlow(ctx, t < 0.4 ? FIRE_HOT() : FIRE_WARM(), 0, -len * 0.5, len);
        ctx.restore();
      }
    } else {
      // ---- 6. 分叉电弧：沿弧线跳一道主电弧 + 往外的分叉，上一帧的路径留一层暗的残影
      const pts = [], m = big ? 16 : 10;
      if (!R.bp || FRAME - R.bpf >= 2) {
        R.bp0 = R.bp; R.bpf = FRAME;
        for (let i = 0; i <= m; i++) { const a = head - span * (i / m) * 0.85; pts.push(out(a, (Math.random() - 0.5) * s.w * 1.4)); }
        const br = [];
        for (let b = 0; b < (big ? 5 : 3); b++) { const i = 1 + ((Math.random() * (m - 2)) | 0), p0 = pts[i], g = swTan(R, s, head - span * (i / m) * 0.85); let x = p0[0], y = p0[1]; const seg = [[x, y]]; const sgn2 = Math.random() < 0.5 ? 1 : -1; for (let j = 0; j < 5; j++) { x += -g[1] * sgn2 * rnd(7, 16) + rnd(-8, 8); y += g[0] * sgn2 * rnd(6, 14) + rnd(-8, 8); seg.push([x, y]); } br.push(seg); }
        R.bp = { pts, br };
      }
      const line = (P) => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); };
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (R.bp0) { ctx.globalAlpha = 0.3 * fade; ctx.strokeStyle = 'rgb(110,190,255)'; ctx.lineWidth = 3; line(R.bp0.pts); for (const b of R.bp0.br) line(b); }   // 上一道的残影
      ctx.globalAlpha = 0.45 * fade; ctx.strokeStyle = 'rgb(110,190,255)'; ctx.lineWidth = 8; line(R.bp.pts);
      ctx.globalAlpha = 1 * fade; ctx.strokeStyle = '#f2fbff'; ctx.lineWidth = 2.2; line(R.bp.pts);
      for (const b of R.bp.br) { ctx.globalAlpha = 0.4 * fade; ctx.strokeStyle = 'rgb(110,190,255)'; ctx.lineWidth = 5; line(b); ctx.globalAlpha = 0.85 * fade; ctx.strokeStyle = '#f2fbff'; ctx.lineWidth = 1.4; line(b); }
    }
  }
  // 隆帝命中点：停顿那几帧定格在最亮的一下（白热核 + 一圈压扁的冲击波 + 放射状的重击线），停顿结束再散开
  if (R.imp && R.imp.t < 10) {
    const z = R.imp; if (R.ifr !== FRAME) { R.ifr = FRAME; z.t++; }
    const k = z.t / 10, e = 1 - k, B = z.big ? 1.5 : 1;
    ctx.globalAlpha = 0.6 * e; drawGlow(ctx, FIRE_WARM(), z.x, z.y, 55 * B * (0.8 + k * 0.6));
    ctx.globalAlpha = e * e; drawGlow(ctx, flashSprite('255,255,255'), z.x, z.y, 24 * B * (1 - k * 0.5));
    ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.a);
    ctx.save(); ctx.scale(0.45, 1); ctx.globalAlpha = 0.8 * e; ctx.strokeStyle = '#ffb060'; ctx.lineWidth = 4 * e + 1;
    ctx.beginPath(); ctx.arc(0, 0, (30 + 90 * Math.sqrt(k)) * B, 0, TAU); ctx.stroke(); ctx.restore();   // 打进去那一下的冲击波，顺着出拳方向压扁
    ctx.strokeStyle = '#fff4e0'; ctx.lineCap = 'round';
    for (const a of z.ln) { const r0 = (18 + 50 * k) * B, r1 = r0 + (46 - 30 * k) * B * (Math.cos(a) > 0 ? 1.4 : 0.8);   // 重击线：往拳头前进方向更长
      ctx.globalAlpha = 0.85 * e; ctx.lineWidth = 3 * e + 0.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
    ctx.restore();
  }
  // 安皇命中点的短电弧
  if (R.zap && R.zap.t < 8) {
    const z = R.zap; if (R.zf !== FRAME) { R.zf = FRAME; z.t++; }
    ctx.strokeStyle = '#eaf8ff'; ctx.lineWidth = 1.6; ctx.globalAlpha = 1 - z.t / 8;
    for (let i = 0; i < 4; i++) { let a = rnd(TAU), x = z.x, y = z.y; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 4; j++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * rnd(10, 20); y += Math.sin(a) * rnd(10, 20); ctx.lineTo(x, y); } ctx.stroke(); }
  }
  ctx.restore();
  swDetailDraw(ctx, R);
}

// 起手一闪：第一下出拳前，拳头上亮一下
function drawSwingFlash(ctx, F) {
  if (F.state !== 'action' || F.actName !== F.id + '_n1' || F.actF > 3 || F.hidden) return;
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
