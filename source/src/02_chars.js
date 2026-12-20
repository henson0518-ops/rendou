// ================= 角色数据 =================
const CHARS = {
  red: {
    id: 'red', defName: '隆帝', tag: '红衣 · 近身爆发型',
    desc: '红衣少年，荷包蛋饭爱好者，手机从不离手。拳脚带火，贴身连段凶猛。',
    head: 'headA', hitHead: 'hitHeadA', hitChinX: 0.445, cut: 'cutA', pics: { vs: 'vsA', ult: 'ultA', hit: 'hitA', win: 'winA', lose: 'loseA' }, chinX: 0.445, eyeY: 0.5, headH: 118,
    col: '#ff4b3e', col2: '#ffb03a', rgb: '255,80,50', dmgMul: 1.0,
    pal: { skin: '#efc19f', skinD: '#d6a383', shirt: '#7d1c2b', shirtD: '#5c1220', pants: '#26262e', pantsD: '#18181e', shoe: '#151515', sole: '#e9e9e9', strap: '#0c0c0e', out: '#1b1013' },
    skills: {
      s1: { name: '荷包蛋手里剑', short: '荷包蛋', cost: 15, cd: 150, desc: '甩出旋转荷包蛋，命中后蛋黄黏身减速' },
      s2: { name: '隆帝连拳', short: '连拳', cost: 25, cd: 300, desc: '火焰拳突进连打，最后一记升龙上勾可破防' },
      s3: { name: '拳王附身', short: '附身', cost: 30, cd: 1500, cdKey: 'tf', desc: '拳王上身戴上红拳套、踩起拳击步，15 秒内攻速 +20%、速度 +10%、跳跃 +10%，技能换成拳击招式' },
      ult: { name: '奥义·炎拳王百裂拳', short: '奥义', cost: ULT_COST, desc: '戴上拳套冲到面前打出百裂火拳，最后一记冠军上勾' },
      d1: { name: '荷包蛋地雷', short: '蛋地雷', cost: 10, cd: 300, desc: '在身前放一个荷包蛋，对手踩到会滑倒浮空（无法防御，可跳过）' },
      d2: { name: '升龙炎拳', short: '升龙', cost: 20, cd: 300, desc: '起手无敌的火焰上勾拳，专打跳过来的人；打空了落地有破绽' },
      d3: { name: '直播开麦', short: '开播', cost: 30, cd: 900, desc: '开直播 8 秒：普攻伤害提升，打中涨粉回气；被重击会断播' },
      a2: { name: '流星火踵', short: '火踵', cost: 15, cd: 200, desc: '空中斜向俯冲火焰踢，踢中会弹起可以继续追打' },
      // 拳王附身期间，技能键换成下面这些拳击招式（↓I 升龙炎拳、↓O 直播开麦不变）
      b1: { name: '刺拳风压', short: '刺拳', cost: 10, cd: 120, desc: '快速刺拳，拳风化成火焰拳影飞出去' },
      b2: { name: '疾风连打', short: '连打', cost: 20, cd: 300, desc: '踩步贴身一顿快拳，最后一记直拳把人打飞' },
      b3: { name: '致命勾拳', short: '勾拳', cost: 20, cd: 360, desc: '抡圆了的火焰摆拳，起手慢但无法防御' },
      bd1: { name: '摇闪反击', short: '摇闪', cost: 15, cd: 240, desc: '低头摇闪往前钻（无敌），钻到身前就是一记腹部重拳' },
      ba2: { name: '天降重拳', short: '重拳', cost: 15, cd: 200, desc: '空中斜向俯冲一拳砸下去，打中会弹起可以继续追打' }
    },
    trait: { name: '灼烧', desc: '火焰招式会叠灼烧（最多3层，持续掉血）；叠满后用重击打中会「爆燃」追加大伤害' }
  },
  gold: {
    id: 'gold', defName: '安皇', tag: '金发眼镜 · 灵活控制型',
    desc: '金发眼镜青年，眼镜会发激光，掌心带电，皮带能当鞭子，奶牛纹衬衫暗藏玄机。',
    head: 'headB', hitHead: 'hitHeadB', hitChinX: 0.4, hitSide: true, cut: 'cutB', pics: { vs: 'vsB', ult: 'ultB', hit: 'hitB', win: 'winB', lose: 'loseB' }, chinX: 0.509, eyeY: 0.56, eyesX: [0.31, 0.7], headH: 112,
    col: '#ffd23a', col2: '#7fd8ff', rgb: '255,210,60', dmgMul: 1.18,
    pal: { skin: '#f2cdb0', skinD: '#d9b093', shirt: '#f4f1e8', shirtD: '#d8d4c9', over: '#efe2c4', overD: '#d3c3a1', spot: '#6b3519', spot2: '#1e1714', pants: '#22325e', pantsD: '#17234a', shoe: '#f1f1f1', sole: '#b9b9b9', belt: '#111', buckle: '#d5d9de', out: '#151318' },
    // 爆衣后：光膀子 + 深蓝短裤 + 拖鞋
    bulkPal: { skin: '#f3c39a', skinD: '#d49c76', shine: '#fff0dc', nip: '#c98a6c', shade: 'rgba(150,80,50,0.34)', hl: 'rgba(255,245,230,0.5)', pants: '#1d2436', pantsD: '#141a29', shoe: '#2b2522', sole: '#1a1614', out: '#151318' },
    skills: {
      s1: { name: '雷电连掌', short: '连掌', cost: 20, cd: 300, desc: '带电冲上去连拍五掌，最后一记雷掌把人震飞；一路叠感电，追上去再打就麻痹' },
      s2: { name: '皮带锁链鞭', short: '皮带鞭', cost: 20, cd: 360, desc: '抽皮带远距离鞭打并把对手拽到身前（无法防御），拽过来能接着打' },
      s3: { name: '爆衣变身', short: '变身', cost: 30, cd: 1500, cdKey: 'tf', desc: '肌肉充血撑爆衣服，15 秒内力量 +20%、速度 +10%，技能全部换成肌肉招式' },
      ult: { name: '奥义·油光肉山崩', short: '奥义', cost: ULT_COST, desc: '爆衣召唤巨型油光肉身从天而降，连压四下' },
      d1: { name: '对空激光', short: '对空', cost: 15, cd: 200, desc: '抬头双眼朝斜上方射红色热视线，专打空中的对手，还能烧掉荷包蛋' },
      d2: { name: '皮带看破', short: '看破', cost: 15, cd: 300, desc: '拉紧皮带摆架势，这时被打会化解并自动甩鞭反击；看错了就有破绽' },
      d3: { name: '奶牛铃铛', short: '插铃', cost: 10, cd: 45, desc: '在脚下插一个奶牛铃铛；再按一次瞬移回铃铛，路上留下雷电伤人' },
      d3w: { name: '铃铛瞬雷', short: '瞬雷', cost: 15, cd: 480, desc: '瞬移回铃铛位置，途经的对手被雷击' },
      a2: { name: '雷霆落', short: '雷落', cost: 15, cd: 220, desc: '空中化作雷霆垂直砸地，落地冲击波把周围的人震上天' },
      // 爆衣变身期间，技能键换成下面这些肌肉招式（↓O 的奶牛铃铛不变）
      m1: { name: '蛮牛冲撞', short: '冲撞', cost: 15, cd: 200, desc: '低头肩膀冲撞，冲刺中硬吃一下攻击不被打断' },
      m2: { name: '熊抱背摔', short: '背摔', cost: 20, cd: 360, desc: '扑上去抱住对手往身后砸（无法防御）' },
      m3: { name: '震地踏', short: '震地', cost: 20, cd: 300, desc: '一脚跺地，地裂冲击波沿地面冲出去，把站着的人震上天' },
      md1: { name: '擎天上勾', short: '上勾', cost: 15, cd: 200, desc: '起手无敌的肌肉上勾拳，专打跳过来的人' },
      md2: { name: '金刚硬气功', short: '硬气功', cost: 15, cd: 300, desc: '绷紧全身肌肉，这时被打只掉三成血，并立刻回敬一记重拳' },
      ma2: { name: '泰山压顶', short: '压顶', cost: 15, cd: 220, desc: '空中用整个身体斜着压下去，落地震飞周围的人' }
    },
    trait: { name: '感电', desc: '雷电招式会叠感电（最多3层）；叠满时在地面被打中会「麻痹」站着不能动' }
  }
};

// ================= 图片资源 =================
const IMG = {};
const TINTS = {};
function loadImages(src) {
  return Promise.all(Object.entries(src).map(([k, s]) => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => res(); im.src = s;
  })));
}
function tinted(key, color) {
  const id = key + color;
  if (TINTS[id]) return TINTS[id];
  const im = IMG[key]; if (!im) return null;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  TINTS[id] = c; return c;
}

// ================= 姿势系统 =================
// 角度约定：0 = 竖直向下，PI/2 = 朝前水平，PI = 向上（以面朝右为准）
const LIMB = { thigh: 33, shin: 33, torso: 52, up: 27, fore: 26 };
const STANCE = { lean: 0.1, bob: 0, ly: 0, rot: 0, hd: 0, aF: [0.75, 1.55], aB: [0.45, 1.85], lF: [0.42, -0.4], lB: [-0.32, -0.08] };
function P(o) {
  const p = { lean: STANCE.lean, bob: 0, ly: 0, rot: 0, hd: 0, aF: STANCE.aF, aB: STANCE.aB, lF: STANCE.lF, lB: STANCE.lB, prop: null };
  return Object.assign(p, o);
}
function clonePose(p) { return { lean: p.lean, bob: p.bob, ly: p.ly, rot: p.rot, hd: p.hd, aF: [...p.aF], aB: [...p.aB], lF: [...p.lF], lB: [...p.lB], prop: p.prop }; }
function lerpPose(c, t, k) {
  c.lean += (t.lean - c.lean) * k; c.bob += (t.bob - c.bob) * k; c.ly += (t.ly - c.ly) * k;
  c.rot += (t.rot - c.rot) * k; c.hd += (t.hd - c.hd) * k;
  for (const key of ['aF', 'aB', 'lF', 'lB']) { c[key][0] += (t[key][0] - c[key][0]) * k; c[key][1] += (t[key][1] - c[key][1]) * k; }
  c.prop = t.prop;
}
const dirv = a => [Math.sin(a), Math.cos(a)];
function computeSkel(F) {
  const p = F.pose, s = F.sk || (F.sk = {});
  const tv = [Math.sin(p.lean), -Math.cos(p.lean)];
  s.sh = [tv[0] * LIMB.torso, tv[1] * LIMB.torso];
  s.neck = [s.sh[0] + tv[0] * 6, s.sh[1] + tv[1] * 6];
  const leg = (l) => { const d1 = dirv(l[0]), k = [d1[0] * LIMB.thigh, d1[1] * LIMB.thigh]; const d2 = dirv(l[0] + l[1]); return [k, [k[0] + d2[0] * LIMB.shin, k[1] + d2[1] * LIMB.shin], l[0] + l[1]]; };
  const arm = (a) => { const d1 = dirv(a[0]), e = [s.sh[0] + d1[0] * LIMB.up, s.sh[1] + d1[1] * LIMB.up]; const d2 = dirv(a[0] + a[1]); return [e, [e[0] + d2[0] * LIMB.fore, e[1] + d2[1] * LIMB.fore]]; };
  [s.knF, s.ftF, s.shinF] = leg(p.lF); [s.knB, s.ftB, s.shinB] = leg(p.lB);
  [s.elF, s.hdF] = arm(p.aF); [s.elB, s.hdB] = arm(p.aB);
  const drop = Math.max(s.ftF[1], s.ftB[1]) + 4;
  s.hipH = drop * (1 - p.ly) + 20 * p.ly;
}
// 局部坐标 -> 世界坐标
function toWorld(F, lx, ly) {
  const r = F.pose.rot, c = Math.cos(r), s = Math.sin(r);
  const x = lx * c - ly * s, y = lx * s + ly * c;
  return [F.x + x * F.face, F.y - F.sk.hipH + F.pose.bob + y];
}
function headLocal(F, fx, fy) { // 头像图片内的相对点 -> 局部坐标
  const ch = F.ch, im = IMG[ch.head], dh = ch.headH, dw = im ? im.width / im.height * dh : dh * 0.8;
  const px = (fx - ch.chinX) * dw, py = -dh + 8 + fy * dh;
  const a = F.pose.lean * 0.4 + F.pose.hd, c = Math.cos(a), s = Math.sin(a);
  return [F.sk.neck[0] + px * c - py * s, F.sk.neck[1] + px * s + py * c];
}
function eyeWorld(F) { const l = headLocal(F, 0.5, F.ch.eyeY); return toWorld(F, l[0], l[1]); }
// 两只眼睛的位置（安皇的热视线从这里射出）
function eyesWorld(F) { return (F.ch.eyesX || [0.38, 0.62]).map(fx => { const l = headLocal(F, fx, F.ch.eyeY); return toWorld(F, l[0], l[1]); }); }
function headWorld(F) { const l = headLocal(F, 0.5, 0.45); return toWorld(F, l[0], l[1]); }

// ================= 角色绘制 =================
function seg(ctx, a, b, w, col, out) {
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  if (out) { ctx.strokeStyle = out; ctx.lineWidth = w + 4; ctx.stroke(); }
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
}
function dot(ctx, p, r, col, out) {
  ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU);
  if (out) { ctx.fillStyle = out; ctx.beginPath(); ctx.arc(p[0], p[1], r + 2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); }
  ctx.fillStyle = col; ctx.fill();
}
const TINT_KEYS = ['skin', 'skinD', 'shirt', 'shirtD', 'pants', 'pantsD', 'shoe', 'sole', 'strap', 'over', 'overD', 'spot', 'spot2', 'belt', 'buckle', 'out'];
function tintPal(col) { const p = {}; for (const k of TINT_KEYS) p[k] = col; return p; }

function drawFighter(ctx, F, tint) {
  if (F.bulkT > 0 && F.ch.bulkPal) { drawBulkFighter(ctx, F, tint); return; }
  const p = F.pose, s = F.sk, ch = F.ch;
  const pal = tint ? tintPal(tint) : ch.pal;
  const out = tint ? null : pal.out;
  ctx.save();
  ctx.translate(F.x, F.y - s.hipH + p.bob);
  ctx.scale(F.face, 1); ctx.rotate(p.rot);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 后臂
  drawArm(ctx, F, s.elB, s.hdB, pal, out, true);
  // 后腿、前腿
  drawLeg(ctx, s.knB, s.ftB, s.shinB, pal, out, true);
  drawLeg(ctx, s.knF, s.ftF, s.shinF, pal, out, false);
  // 躯干
  drawTorso(ctx, F, pal, out, tint);
  // 头
  drawHead(ctx, F, tint);
  // 前臂
  drawArm(ctx, F, s.elF, s.hdF, pal, out, false);
  if (!tint) drawProp(ctx, F);
  ctx.restore();
}
// ---------- 安皇·爆衣变身后：光膀子的脂包肌 ----------
function drawBulkFighter(ctx, F, tint) {
  const p = F.pose, s = F.sk, ch = F.ch;
  const pal = tint ? tintPal(tint) : ch.bulkPal;
  const out = tint ? null : pal.out;
  ctx.save();
  ctx.translate(F.x, F.y); ctx.scale(BULK_SIZE, BULK_SIZE); ctx.translate(-F.x, -F.y);   // 体型放大 20%（以脚底为中心）
  ctx.translate(F.x, F.y - s.hipH + p.bob);
  ctx.scale(F.face, 1); ctx.rotate(p.rot);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  drawBulkArm(ctx, s, s.elB, s.hdB, pal, out, true, tint);
  drawBulkLeg(ctx, s.knB, s.ftB, s.shinB, pal, out, true);
  drawBulkLeg(ctx, s.knF, s.ftF, s.shinF, pal, out, false);
  drawBulkTorso(ctx, F, pal, out, tint);
  drawHead(ctx, F, tint);
  drawBulkArm(ctx, s, s.elF, s.hdF, pal, out, false, tint);
  ctx.restore();
}
const BULK_SIZE = 1.2;
// 油亮反光：白色小高光，带一点随时间闪动
function gloss(ctx, x, y, rx, ry, rot, k = 1) {
  const a = Math.min(1, (0.7 + 0.25 * Math.sin(FRAME * 0.13 + x * 0.3)) * k);
  ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill();
}
function drawBulkLeg(ctx, kn, ft, shinA, pal, out, back) {
  const skin = back ? pal.skinD : pal.skin, pc = back ? pal.pantsD : pal.pants;
  const mid = [kn[0] * 0.82, 4 + (kn[1] - 4) * 0.82];
  seg(ctx, [0, 4], kn, 20, skin, out);
  seg(ctx, kn, ft, 16, skin, out);
  seg(ctx, [0, 4], mid, 25, pc, out);          // 宽松短裤，盖到膝盖上面
  ctx.save(); ctx.translate(ft[0], ft[1]); ctx.rotate(-shinA * 0.85);   // 拖鞋
  if (out) { ctx.fillStyle = out; roundRect(ctx, -11, -2, 32, 11, 5); ctx.fill(); }
  ctx.fillStyle = pal.shoe; roundRect(ctx, -9, 0, 28, 7, 4); ctx.fill();
  ctx.fillRect(-2, -6, 14, 6);
  ctx.fillStyle = pal.sole; ctx.fillRect(-9, 5, 28, 2);
  ctx.restore();
}
function drawBulkArm(ctx, s, el, hd, pal, out, back, tint) {
  const skin = back ? pal.skinD : pal.skin;
  seg(ctx, s.sh, el, 21, skin, out);
  seg(ctx, el, hd, 15, skin, out);
  // 肱二头肌 + 三角肌鼓包
  const bi = [lerp(s.sh[0], el[0], 0.5), lerp(s.sh[1], el[1], 0.5)];
  dot(ctx, bi, 12.5, skin, null);
  dot(ctx, s.sh, 13, skin, null);
  if (!tint) {
    ctx.fillStyle = pal.hl; ctx.beginPath(); ctx.arc(bi[0] + 2, bi[1] - 3, 7, 0, TAU); ctx.fill();
    const ang = Math.atan2(el[1] - s.sh[1], el[0] - s.sh[0]);
    gloss(ctx, bi[0] + 3, bi[1] - 4, 6, 2.2, ang, back ? 0.6 : 1);
    gloss(ctx, s.sh[0] + 3, s.sh[1] - 5, 4.5, 2, -0.5, back ? 0.6 : 1);
    gloss(ctx, lerp(el[0], hd[0], 0.45) + 2, lerp(el[1], hd[1], 0.45) - 2, 4, 1.6, Math.atan2(hd[1] - el[1], hd[0] - el[0]), back ? 0.5 : 0.8);
    ctx.strokeStyle = pal.shade; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lerp(s.sh[0], el[0], 0.25), lerp(s.sh[1], el[1], 0.25)); ctx.lineTo(lerp(s.sh[0], el[0], 0.8), lerp(s.sh[1], el[1], 0.8)); ctx.stroke();
  }
  dot(ctx, hd, 9.5, skin, out);
}
function drawBulkTorso(ctx, F, pal, out, tint) {
  const p = F.pose;
  ctx.save(); ctx.rotate(p.lean);
  ctx.fillStyle = tint || pal.skinD; ctx.fillRect(-9, -LIMB.torso - 10, 19, 16);   // 粗脖子
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-19, 9); ctx.lineTo(20, 9);
    ctx.bezierCurveTo(33, 4, 35, -16, 26, -27);      // 圆滚滚的肚腩
    ctx.bezierCurveTo(34, -32, 33, -50, 22, -56);    // 厚胸
    ctx.quadraticCurveTo(0, -66, -24, -57);           // 斜方肌
    ctx.bezierCurveTo(-33, -40, -29, -12, -19, 9);    // 背
    ctx.closePath();
  };
  body();
  if (out) { ctx.strokeStyle = out; ctx.lineWidth = 4; ctx.stroke(); }
  if (tint) ctx.fillStyle = pal.skin;
  else {   // 油亮皮肤：亮面在胸口
    const g = ctx.createRadialGradient(14, -40, 3, 4, -26, 46);
    g.addColorStop(0, pal.shine); g.addColorStop(0.45, pal.skin); g.addColorStop(1, pal.skinD);
    ctx.fillStyle = g;
  }
  ctx.fill();
  if (!tint) {
    ctx.save(); body(); ctx.clip();
    // 背部阴影、胸肌高光
    ctx.fillStyle = pal.shade; ctx.fillRect(-32, -64, 12, 76);
    ctx.fillStyle = pal.hl; ctx.beginPath(); ctx.ellipse(12, -46, 10, 6, -0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = pal.shade; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-4, -38); ctx.quadraticCurveTo(14, -26, 30, -34); ctx.stroke();      // 胸下沿（肉往下坠）
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(12, -30); ctx.quadraticCurveTo(10, -18, 11, -6); ctx.stroke();       // 腹中线
    ctx.beginPath(); ctx.moveTo(2, -4); ctx.quadraticCurveTo(16, 2, 30, -4); ctx.stroke();           // 肚腩下的褶
    ctx.beginPath(); ctx.moveTo(-10, -48); ctx.quadraticCurveTo(-14, -30, -8, -14); ctx.stroke();    // 背阔肌
    ctx.fillStyle = pal.nip; ctx.beginPath(); ctx.ellipse(21, -35, 3.2, 2.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.shade; ctx.beginPath(); ctx.ellipse(17, -10, 2.2, 3, 0, 0, TAU); ctx.fill();  // 肚脐
    // 一层油光：胸口、肚皮、肩膀上的反光条，外加一点闪烁
    gloss(ctx, 16, -47, 8, 3, -0.35);
    gloss(ctx, 23, -21, 3.2, 8, 0.25);
    gloss(ctx, 6, -18, 6, 2.2, -0.2, 0.7);
    gloss(ctx, -6, -54, 7, 2.2, 0.1, 0.8);
    gloss(ctx, 27, -42, 2.2, 5, 0.3, 0.9);
    const tw = (FRAME * 3) % 140;
    if (tw < 12) { ctx.fillStyle = `rgba(255,255,255,${(1 - tw / 12).toFixed(3)})`; star(ctx, 20, -46, 6 + tw * 0.4, tw * 0.1); }
    ctx.restore();
  }
  // 短裤腰
  ctx.fillStyle = pal.pants; ctx.fillRect(-19, 3, 38, 8);
  if (!tint) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-19, 3, 38, 2); }
  ctx.restore();
}
function drawLeg(ctx, kn, ft, shinA, pal, out, back) {
  const pc = back ? pal.pantsD : pal.pants;
  seg(ctx, [0, 4], kn, 19, pc, out);
  seg(ctx, kn, ft, 16, pc, out);
  ctx.save(); ctx.translate(ft[0], ft[1]); ctx.rotate(-shinA * 0.85);
  if (out) { ctx.fillStyle = out; roundRect(ctx, -10, -7, 31, 15, 6); ctx.fill(); }
  ctx.fillStyle = pal.shoe; roundRect(ctx, -8, -5, 27, 11, 5); ctx.fill();
  ctx.fillStyle = pal.sole; ctx.fillRect(-8, 3, 27, 3);
  ctx.restore();
}
function drawArm(ctx, F, el, hd, pal, out, back) {
  const s = F.sk, ch = F.ch;
  const skin = back ? pal.skinD : pal.skin;
  if (ch.id === 'red') {
    seg(ctx, s.sh, el, 17, back ? pal.shirtD : pal.shirt, out);
    seg(ctx, el, hd, 11, skin, out);
    seg(ctx, s.sh, [lerp(s.sh[0], el[0], 0.55), lerp(s.sh[1], el[1], 0.55)], 17, back ? pal.shirtD : pal.shirt, null);
    if (F.boxT > 0) { drawGlove(ctx, el, hd, back, out, pal); return; }
  } else {
    const mid = [lerp(s.sh[0], el[0], 0.62), lerp(s.sh[1], el[1], 0.62)];
    seg(ctx, s.sh, el, 12, skin, out);
    seg(ctx, el, hd, 11, skin, out);
    seg(ctx, s.sh, mid, 18, back ? pal.overD : pal.over, out);
    if (!out || pal.spot) { ctx.fillStyle = pal.spot; ctx.beginPath(); ctx.arc(lerp(s.sh[0], mid[0], 0.5), lerp(s.sh[1], mid[1], 0.5), 4, 0, TAU); ctx.fill(); }
  }
  dot(ctx, hd, 7.5, skin, out);
}
// 拳王附身：红色拳击手套（白色护腕）
function drawGlove(ctx, el, hd, back, out, pal) {
  const a = Math.atan2(hd[1] - el[1], hd[0] - el[0]);
  ctx.save(); ctx.translate(hd[0], hd[1]); ctx.rotate(a); ctx.scale(1.3, 1.3);
  const tint = !out && pal.skin === pal.out;
  if (out) { ctx.fillStyle = out; ctx.beginPath(); ctx.ellipse(5, 0, 16, 14, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = tint ? pal.skin : back ? '#a3121b' : '#d8202a';
  ctx.beginPath(); ctx.ellipse(5, 0, 14, 12, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -7, 6, 5, 0.3, 0, TAU); ctx.fill();   // 大拇指
  if (!tint) {
    ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-12, -8, 6, 16);              // 护腕
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(9, -4, 6, 3, -0.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-2, 5); ctx.quadraticCurveTo(8, 9, 16, 4); ctx.stroke();
  }
  ctx.restore();
}
function drawTorso(ctx, F, pal, out, tint) {
  const p = F.pose, ch = F.ch;
  ctx.save(); ctx.rotate(p.lean);
  // 脖子
  ctx.fillStyle = tint || pal.skinD; ctx.fillRect(-6, -LIMB.torso - 10, 13, 16);
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-16, 9); ctx.lineTo(16, 9);
    ctx.quadraticCurveTo(22, -22, 17, -50);
    ctx.quadraticCurveTo(0, -57, -18, -52);
    ctx.quadraticCurveTo(-24, -22, -16, 9);
    ctx.closePath();
  };
  body();
  if (out) { ctx.strokeStyle = out; ctx.lineWidth = 4; ctx.stroke(); }
  if (ch.id === 'red') {
    ctx.fillStyle = pal.shirt; ctx.fill();
    if (!tint) {
      ctx.save(); body(); ctx.clip();
      ctx.fillStyle = pal.shirtD; ctx.fillRect(-26, 2, 52, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(4, -50, 14, 58);
      ctx.restore();
      // 斜挎包带 + 小包
      ctx.strokeStyle = pal.strap; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-12, -51); ctx.lineTo(15, 0); ctx.stroke();
      ctx.fillStyle = pal.strap; roundRect(ctx, -31, -18, 15, 22, 4); ctx.fill();
      ctx.fillStyle = '#3a3a40'; ctx.fillRect(-29, -12, 11, 2);
    }
  } else {
    ctx.fillStyle = pal.shirt; ctx.fill();
    if (!tint) {
      // 奶牛纹外衬衫（敞开，前面露出白T）
      ctx.save(); body(); ctx.clip();
      ctx.beginPath(); ctx.moveTo(-30, 12); ctx.lineTo(5, 12); ctx.lineTo(9, -30); ctx.lineTo(13, -52); ctx.lineTo(-30, -60); ctx.closePath();
      ctx.fillStyle = pal.over; ctx.fill();
      ctx.save(); ctx.clip();
      const spots = [[-12, -38, 7, 5, 0], [-3, -18, 6, 8, 1], [-17, -8, 8, 6, 0], [2, -44, 4, 3, 1], [-8, 2, 5, 4, 0], [-20, -28, 4, 6, 1]];
      for (const [x, y, rx, ry, k] of spots) { ctx.fillStyle = k ? pal.spot2 : pal.spot; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.5, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(5, 12); ctx.lineTo(9, -30); ctx.lineTo(13, -52); ctx.stroke();
      ctx.restore();
      // 皮带
      if (!F.noBelt) {
        ctx.fillStyle = pal.belt; ctx.fillRect(-17, 2, 34, 7);
        ctx.fillStyle = pal.buckle; ctx.fillRect(10, 1, 8, 9); ctx.fillStyle = pal.belt; ctx.fillRect(12, 3, 4, 5);
      }
    }
  }
  ctx.restore();
}
function drawHead(ctx, F, tint) {
  const ch = F.ch, p = F.pose, s = F.sk;
  // 挨打时（硬直、被打飞、倒地、晕眩、刚被打中）换成受击脸
  const hurt = ch.hitHead && IMG[ch.hitHead] && (F.hurtT > 0 || HURT_STATES[F.state]);
  const key = hurt ? ch.hitHead : ch.head, cx = hurt ? ch.hitChinX : ch.chinX;
  const im = tint ? tinted(key, tint) : IMG[key];
  if (!im) return;
  const dh = ch.headH, dw = im.width / im.height * dh;
  ctx.save();
  ctx.translate(s.neck[0], s.neck[1]);
  // 挨打的一瞬间头往后一甩，再慢慢回来（只是画法，读 hurtT）
  const snap = F.hurtT > 33 ? Math.min(1, (F.hurtT - 33) / 6) : 0;
  ctx.rotate(p.lean * 0.4 + p.hd - snap * 0.32);
  if (F.squash > 0) ctx.scale(1 + F.squash * 0.02, 1 - F.squash * 0.02);
  ctx.drawImage(im, -cx * dw, -dh + 8, dw, dh);
  if (!tint && !(hurt && ch.hitSide)) drawWounds(ctx, F, dw, dh);   // 侧脸受击图位置对不上，不画
  ctx.restore();
}
// 挂彩：血掉得越多脸上伤越重（鼻血 → 嘴角血 + 颧骨淤青 → 额头破口）。只读 hp，纯画面。
// 写实做法：血先用“正片叠底”画上去（皮肤纹理能透出来），再描一条细高光让它看起来是湿的
function drawWounds(ctx, F, dw, dh) {
  const w = 1 - F.hp / F.maxHp; if (w < 0.25) return;
  const X = f => f * dw, Y = f => -dh + 8 + f * dh;   // 相对下巴锚点（头像宽高的比例）
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 一道往下流的血：路径带一点弯，上粗下细，末端挂一颗
  const rivulet = (x, y, len, lw, seed) => {
    const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([x + Math.sin(seed + t * 4.2) * lw * 0.5 + t * lw * 0.3, y + len * t]); }
    for (let i = 0; i < 5; i++) {
      ctx.lineWidth = lw * (1 - i * 0.12); ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
    }
    const e = pts[5]; ctx.beginPath(); ctx.ellipse(e[0], e[1] + lw * 0.2, lw * 0.5, lw * 0.62, 0, 0, TAU); ctx.fill();
    return pts;
  };
  const gloss = (pts, lw) => {
    ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = 'rgba(255,215,215,0.45)'; ctx.lineWidth = Math.max(0.8, lw * 0.22);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const q = pts[i]; i ? ctx.lineTo(q[0] - lw * 0.18, q[1]) : ctx.moveTo(q[0] - lw * 0.18, q[1]); } ctx.stroke();
  };
  const blood = (a) => { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a; ctx.strokeStyle = '#8a000c'; ctx.fillStyle = '#8a000c'; };
  // 颧骨淤青（嘴角血一起出现）
  if (w >= 0.5) {
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = Math.min(0.5, (w - 0.5) * 2.5);
    const bx = X(0.2), by = Y(0.52), g = ctx.createRadialGradient(bx, by, 1, bx, by, dw * 0.13);
    g.addColorStop(0, 'rgba(120,60,110,1)'); g.addColorStop(1, 'rgba(120,60,110,0)'); ctx.fillStyle = g; ctx.fillRect(bx - dw * 0.14, by - dw * 0.14, dw * 0.28, dw * 0.28);
  }
  let a = Math.min(0.95, (w - 0.25) * 4), lw = 3.4;
  blood(a); let pts = rivulet(X(0.035), Y(0.665), dh * (0.07 + w * 0.09), lw, 1); ctx.globalAlpha = a; gloss(pts, lw);   // 鼻血
  if (w >= 0.5) { a = Math.min(0.95, (w - 0.5) * 4); lw = 2.6; blood(a); pts = rivulet(X(0.1), Y(0.8), dh * (0.07 + w * 0.08), lw, 2.5); ctx.globalAlpha = a; gloss(pts, lw); }   // 嘴角
  if (w >= 0.7) {   // 额头破口：暗红的口子，旁边糊开一点，血往下流
    a = Math.min(0.9, (w - 0.7) * 4); const fx = X(-0.07), fy = Y(0.24);
    blood(a * 0.35); ctx.beginPath(); ctx.ellipse(fx + 1, fy + 2, 11, 6, -0.3, 0, TAU); ctx.fill();
    blood(a); ctx.fillStyle = '#4a0006'; ctx.beginPath(); ctx.ellipse(fx, fy, 6.5, 1.8, -0.35, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a000c';
    lw = 2.8; pts = rivulet(fx + 3, fy + 1, dh * 0.18, lw, 4); ctx.globalAlpha = a; gloss(pts, lw);
  }
  ctx.restore();
}
const HURT_STATES = { hit: 1, launched: 1, down: 1, stun: 1, ko: 1 };
function drawProp(ctx, F) {
  const s = F.sk, prop = F.pose.prop;
  if (!prop) return;
  const hd = s.hdF;
  if (prop === 'egg') {
    ctx.save(); ctx.translate(hd[0], hd[1] - 4); drawEggShape(ctx, 0.55, FRAME * 0.2); ctx.restore();
  } else if (prop === 'phone') {
    ctx.save(); ctx.translate(hd[0] + 2, hd[1] - 10); ctx.rotate(-0.15);
    ctx.fillStyle = '#0b0b0d'; roundRect(ctx, -8, -15, 16, 28, 3); ctx.fill();
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#c9b58a'; ctx.beginPath(); ctx.arc(0, -4, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(0, -4, 2.2, 0, TAU); ctx.fill();
    ctx.restore();
  } else if (prop === 'taut') {   // 两手拉紧皮带（看破架势）
    const a = s.hdB, b = s.hdF, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const p0 = [a[0] - ux * 10, a[1] - uy * 10], p1 = [b[0] + ux * 16, b[1] + uy * 16];
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = CHARS.gold.pal.buckle; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
    ctx.save(); ctx.translate(p1[0], p1[1]); ctx.rotate(Math.atan2(uy, ux)); roundRect(ctx, -2, -7, 15, 14, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#111'; ctx.fillRect(3, -3, 5, 6); ctx.restore();
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,225,90,${0.35 + 0.3 * Math.sin(FRAME * 0.5)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    ctx.restore();
  } else if (prop === 'belt' || prop === 'coil') {
    const len = F.beltLen || 0;
    ctx.save(); ctx.translate(hd[0], hd[1]);
    if (prop === 'coil' || len < 8) {
      ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(6, 8, 9, 13, 0.4, 0, TAU); ctx.stroke();
      ctx.fillStyle = CHARS.gold.pal.buckle; ctx.fillRect(10, 16, 8, 8);
    } else {
      const N = 16, amp = F.beltAmp || 0, ph = FRAME * 0.6;
      const pts = [];
      for (let i = 0; i <= N; i++) { const t = i / N; pts.push([t * len, Math.sin(t * 7 + ph) * amp * t + t * 6]); }
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
      ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();
      const tip = pts[N];
      ctx.fillStyle = CHARS.gold.pal.buckle; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
      roundRect(ctx, tip[0] - 2, tip[1] - 7, 15, 14, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111'; ctx.fillRect(tip[0] + 3, tip[1] - 3, 5, 6);
      // 电光
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,220,90,0.7)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= N; i += 2) { const q = pts[i]; ctx.lineTo(q[0] + rnd(-4, 4), q[1] + rnd(-6, 6)); } ctx.stroke();
    }
    ctx.restore();
  }
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function drawEggShape(ctx, sc, rot) {
  ctx.save(); ctx.scale(sc, sc); ctx.rotate(rot);
  ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#d9cfb8'; ctx.lineWidth = 2;
  ctx.beginPath();
  const R = [26, 30, 24, 29, 23, 28, 25, 30];
  for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, r = R[i % 8]; const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.8; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 焦边
  ctx.strokeStyle = 'rgba(190,130,60,0.6)'; ctx.lineWidth = 3; ctx.stroke();
  const g = ctx.createRadialGradient(-3, -3, 2, 0, 0, 13); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ffb81c'); g.addColorStop(1, '#f08a00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(2, 0, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(-2, -4, 3, 0, TAU); ctx.fill();
  ctx.restore();
}
