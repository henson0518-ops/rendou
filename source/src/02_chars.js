// ================= 角色数据 =================
const CHARS = {
  red: {
    id: 'red', defName: '焚天隆', tag: '红衣 · 近身爆发型',
    desc: '红衣少年，拳击迷，手机从不离手。拳脚带火，贴身连段凶猛。',
    head: 'headA', hitHead: 'hitHeadA', hitChinX: 0.445, cut: 'cutA', pics: { vs: 'vsA', ult: 'ultA', hit: 'hitA', win: 'winA', lose: 'loseA' }, chinX: 0.445, eyeY: 0.5, headH: 118,
    col: '#ff4b3e', col2: '#ffb03a', rgb: '255,80,50', dmgMul: 1.12, ultMul: 1.05, skMul: 0.72, cutDur: 124,   // cutDur：奥义特写演多久（等语音说完）
    skills: {
      s1: { name: '烈焰拳风', short: '拳风', cost: 15, cd: 150, desc: '蓄火一记直拳，打出月牙形的火焰拳风，打中叠灼烧' },
      s2: { name: '焚天连拳', short: '连拳', cost: 25, cd: 300, desc: '火焰拳突进连打，最后一记升龙上勾可破防' },
      s3: { name: '拳王附身', short: '附身', cost: 45, cd: 1500, cdKey: 'tf', desc: '拳王上身戴上红拳套、踩起拳击步，15 秒内攻速 +20%、速度 +10%、跳跃 +10%，技能换成拳击招式' },
      ult: { name: '奥义·陨日', short: '奥义', cost: ULT_COST, desc: '一顿火拳把人打上夜空，举起一颗太阳砸回地面' },
      d1: { name: '火焰地雷', short: '火雷', cost: 10, cd: 300, desc: '在身前埋一颗铁壳火雷，烧红了就能用，碰到就被火柱掀上天（无法防御，可跳过）' },
      d2: { name: '升龙炎拳', short: '升龙', cost: 20, cd: 300, desc: '起手无敌的火焰上勾拳，专打跳过来的人；打空了落地有破绽' },
      d3: { name: '风火轮', short: '风火轮', cost: 25, cd: 360, desc: '人卷成一个火轮滚过去，连打几下，最后一脚把人踢起来接着打；被防住或滚空了会露出破绽' },
      a2: { name: '流星火踵', short: '火踵', cost: 15, cd: 200, desc: '空中斜向俯冲火焰踢，踢中会弹起可以继续追打' },
      // 拳王附身期间，技能键换成下面这些拳击招式（↓I 升龙炎拳、↓O 风火轮不变）
      b1: { name: '刺拳风压', short: '刺拳', cost: 10, cd: 120, desc: '快速刺拳，拳风化成火焰拳影飞出去' },
      b2: { name: '疾风连打', short: '连打', cost: 20, cd: 300, desc: '踩步贴身一顿快拳，最后一记直拳把人打飞' },
      b3: { name: '致命勾拳', short: '勾拳', cost: 20, cd: 360, desc: '抡圆了的火焰摆拳，起手慢但无法防御' },
      bd1: { name: '摇闪反击', short: '摇闪', cost: 15, cd: 240, desc: '低头摇闪往前钻（无敌），钻到身前就是一记腹部重拳' },
      ba2: { name: '天降重拳', short: '重拳', cost: 15, cd: 200, desc: '空中斜向俯冲一拳砸下去，打中会弹起可以继续追打' }
    },
    trait: { name: '灼烧', desc: '火焰招式会叠灼烧（最多3层，持续掉血）；叠满后用重击打中会「爆燃」追加大伤害' }
  },
  gold: {
    id: 'gold', defName: '惊雷安', tag: '金发眼镜 · 灵活控制型',
    desc: '金发眼镜青年，掌心带电，背后甩得出雷蝎尾，皮带能当鞭子也能当钩子，奶牛纹衬衫暗藏玄机。',
    head: 'headB', hitHead: 'hitHeadB', hitChinX: 0.4, hitSide: true, cut: 'cutB', pics: { vs: 'vsB', ult: 'ultB', hit: 'hitB', win: 'winB', lose: 'loseB' }, chinX: 0.509, eyeY: 0.56, eyesX: [0.31, 0.7], headH: 112,
    col: '#ffd23a', col2: '#7fd8ff', rgb: '255,210,60', dmgMul: 1.0, ultMul: 1.26, skMul: 0.9, airLink: true,   // airLink：连招里在空中踢中以后，接着按的平A、技能先记着，一落地就出（04_fighter.js）
    buckle: '#d5d9de',
    skills: {
      s1: { name: '雷鲨', short: '雷鲨', cost: 20, cd: 300, desc: '背鳍贴着地冲过去，大鲨鱼从对手脚下跳出来咬住，甩回面前接着打；看到背鳍跳起来就躲得掉，咬空了有破绽' },
      s2: { name: '皮带锁链鞭', short: '皮带鞭', cost: 20, cd: 360, desc: '抽皮带远距离鞭打并把对手拽到身前（无法防御），拽过来能接着打' },
      s3: { name: '爆衣变身', short: '变身', cost: 45, cd: 1500, cdKey: 'tf', desc: '肌肉充血撑爆衣服，15 秒内力量 +20%、速度 +10%，技能全部换成肌肉招式' },
      ult: { name: '奥义·雷枪贯山', short: '奥义', cost: ULT_COST, desc: '从云里拔出一杆雷枪掷出去，顶着人飞出城，打穿雪山' },
      d1: { name: '雷蝎尾', short: '蝎尾', cost: 15, cd: 260, desc: '一条雷电蝎尾从背后翻过头顶扎下来，跳过来的、站在面前的都扎得到，把人挑高接着打；扎空了有破绽' },
      d2: { name: '皮带看破', short: '看破', cost: 15, cd: 300, desc: '拉紧皮带摆架势，这时被打会化解并自动甩鞭反击；看错了就有破绽' },
      d3: { name: '皮带飞膝', short: '飞膝', cost: 20, cd: 360, desc: '皮带勾住对手，把自己拉过去一记飞膝，人被顶起来接着打；没勾到就飞不过去，有破绽' },
      a2: { name: '雷霆落', short: '雷落', cost: 15, cd: 220, desc: '空中化作雷霆垂直砸地，落地冲击波把周围的人震上天' },
      // 爆衣变身期间，技能键换成下面这些肌肉招式（↓O 的皮带飞膝不变）
      m1: { name: '蛮牛冲撞', short: '冲撞', cost: 15, cd: 200, desc: '低头肩膀冲撞，冲刺中硬吃一下攻击不被打断' },
      m2: { name: '熊抱背摔', short: '背摔', cost: 20, cd: 360, desc: '扑上去抱住对手往身后砸（无法防御）' },
      m3: { name: '震地踏', short: '震地', cost: 20, cd: 300, desc: '一脚跺地，地裂冲击波沿地面冲出去，把站着的人震上天' },
      md1: { name: '擎天上勾', short: '上勾', cost: 15, cd: 200, desc: '起手无敌的肌肉上勾拳，专打跳过来的人' },
      md2: { name: '金刚硬气功', short: '硬气功', cost: 15, cd: 300, desc: '绷紧全身肌肉，这时被打只掉三成血，并立刻回敬一记重拳' },
      ma2: { name: '泰山压顶', short: '压顶', cost: 15, cd: 220, desc: '空中用整个身体斜着压下去，落地震飞周围的人' }
    },
    trait: { name: '感电', desc: '雷电招式会叠感电（最多3层）；叠满时在地面被打中会「麻痹」站着不能动' }
  },
  // 三个名字都是用户 12-23 定的：焚天隆（注释里的「隆帝」）、惊雷安（注释里的「安皇」）、暗黑汶帝。用户不要「帝」「皇」，汶帝是用户自己取的，不动
  // 第三个角色。名字是用户 12-23 定的「暗黑汶帝」（汶是三点水）。要改名只改 defName 这一处（之后跑 assets/fonts/make_fonts.py --check 看字够不够）
  dark: {
    id: 'dark', defName: '暗黑汶帝', tag: '短刀暗影 · 重刀压制型',
    desc: '手里只有一把小刀，砍人的是它的影子。',
    head: 'headD', headM: 'headD2', hitHead: 'hitHeadD', hitChinX: 0.52, hitHeadH: 104, noWound: true, cut: 'cutD', pics: { vs: 'vsD', ult: 'ultD', hit: 'hitD', win: 'winD', lose: 'loseD' }, chinX: 0.6, chinXM: 0.46, eyeY: 0.53, headH: 104, headHM: 112,
    col: '#9a6bff', col2: '#d9c8ff', rgb: '150,100,255', dmgMul: 0.80, ultMul: 0.83, skMul: 1.27, cutDur: 126,   // skMul：只加在技能上（用户 12-24「太弱了，加点伤害」；平A 缩短、影抓能被弹开以后 1.2 → 1.25），平A、影痕、奥义、瞬影连斩不吃
    skills: {
      s1: { name: '隔空斩', short: '隔空斩', cost: 20, cd: 330, desc: '多远都打得到：对手身边裂开一小道虚空，跟着他走，停住后影子巨刀冲出来（看准时机跳起来或防御能躲）；打中后再按一次，从裂口走到他面前接平A' },
      s1w: { name: '踏出裂口', short: '走过去', cost: 0, cd: 1, desc: '隔空斩打中以后再按一次：从裂口走出来，站到对手面前' },
      s2: { name: '千刃', short: '千刃', cost: 25, cd: 420, desc: '贴身一刀把人挑起来，一圈影刀在他四周定住；背过身打个响指，全部一起射进去' },
      s3: { name: '影子口罩', short: '变身', cost: 45, cd: 1500, cdKey: 'tf', desc: '影子缠上来变成口罩，15 秒内刀更长、走得更快，平A 影子会跟着再补一刀，技能全部换成新的' },
      ult: { name: '奥义·一刀', short: '奥义', cost: ULT_COST, desc: '打一个响指，时间停住；收刀，天空裂开，把一切都吸进去' },
      d1: { name: '地刺', short: '地刺', cost: 20, cd: 330, desc: '小刀插地，影子窜到对手脚下，影刀刺出来把人挑上天' },
      d2: { name: '挡反', short: '挡反', cost: 15, cd: 300, desc: '巨刀插在身前当盾，正面挡到就马上砍回去；没挡到，刀会往前倒下去砸人' },
      d3: { name: '影抓', short: '影抓', cost: 20, cd: 360, desc: '影子变成大手，攥住对手拖到面前往地上一摔（按住防御挡不住；跳起来能躲，看准时机按防御能弹开）' },
      a2: { name: '空中坠斩', short: '坠斩', cost: 15, cd: 220, desc: '巨刀朝下，从空中直直劈到地上' },
      // 变身（戴口罩）期间，七个键换成下面这些（动作在 03n_dark_mask.js；影抓·双手在 03l_dark.js）
      k1: { name: '瞬影连斩', short: '瞬影', cost: 20, cd: 300, desc: '整个人化成黑影，绕着对手闪五下、连砍五刀，停在他身后时刀口一起裂开' },
      k2: { name: '背身斩', short: '背身斩', cost: 25, cd: 420, desc: '转过身不看他，小刀往后一刺，巨刀从影子里冲出来，把人挑上天' },
      k3: { name: '影牢', short: '影牢', cost: 25, cd: 420, desc: '对手脚下长出一圈影刀把他关住，手一握，全部合拢（先看得到影子，走开就能躲）' },
      kd1: { name: '刀浪', short: '刀浪', cost: 20, cd: 330, desc: '小刀往地上一划，一排影刀贴着地冲过去，越冲越高，很远也打得到' },
      kd2: { name: '影遁', short: '影遁', cost: 15, cd: 300, desc: '快被打中的那一下化成影子散开，从他背后砍回来；前后都躲得掉，没人打就只是站着' },
      kd3: { name: '影抓·双手', short: '影抓', cost: 20, cd: 360, desc: '两只大手一起抓，更快更远，摔得更重（看准时机按防御也能弹开）' },
      ka2: { name: '黑月坠', short: '黑月坠', cost: 15, cd: 240, desc: '背后升起一轮黑月，连月亮一起劈开，斜着砸到地下，两边都震得到' }
    },
    trait: { name: '影痕', desc: '技能砍中才留下影痕，平A不算；叠满三道，对手自己的影子就站起来砍他一刀' }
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
  const p = { lean: STANCE.lean, bob: 0, ly: 0, rot: 0, hd: 0, aF: STANCE.aF, aB: STANCE.aB, lF: STANCE.lF, lB: STANCE.lB, prop: null, kn: 0, pk: 0, pv: 0 };
  return Object.assign(p, o);
}
function clonePose(p) { return { lean: p.lean, bob: p.bob, ly: p.ly, rot: p.rot, hd: p.hd, aF: [...p.aF], aB: [...p.aB], lF: [...p.lF], lB: [...p.lB], prop: p.prop, kn: p.kn || 0, pk: p.pk || 0, pv: p.pv || 0 }; }
function lerpPose(c, t, k) {
  c.lean += (t.lean - c.lean) * k; c.bob += (t.bob - c.bob) * k; c.ly += (t.ly - c.ly) * k;
  c.rot += (t.rot - c.rot) * k; c.hd += (t.hd - c.hd) * k; c.kn += ((t.kn || 0) - c.kn) * k; c.pk += ((t.pk || 0) - c.pk) * k; c.pv = (c.pv || 0) + ((t.pv || 0) - (c.pv || 0)) * k;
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
  ly += F.pose.pv || 0; const x = lx * c - ly * s, y = lx * s + ly * c;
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
// 身体在 02b_body.js；这里是头、伤口和手里的道具
const BULK_SIZE = 1.2;
function drawHead(ctx, F, tint) {
  const ch = F.ch, p = F.pose, s = F.sk;
  // 挨打时（硬直、被打飞、倒地、晕眩、刚被打中）换成受击脸
  const alt = maskOn(F) && ch.headM;   // 变身后换一张脸（第三个角色：戴上口罩；挨打时口罩也不掉，不换受击脸）
  const hurt = !alt && ch.hitHead && IMG[ch.hitHead] && (F.hurtT > 0 || HURT_STATES[F.state]);
  const key = hurt ? ch.hitHead : alt ? ch.headM : ch.head, cx = hurt ? ch.hitChinX : alt ? ch.chinXM : ch.chinX;
  const im = tint ? tinted(key, tint) : IMG[key];
  if (!im) return;
  const dh = alt ? ch.headHM : hurt && ch.hitHeadH || ch.headH, dw = im.width / im.height * dh;
  ctx.save();
  ctx.translate(s.neck[0], s.neck[1]);
  // 挨打的一瞬间头往后一甩，再慢慢回来（只是画法，读 hurtT）
  const snap = F.hurtT > 33 ? Math.min(1, (F.hurtT - 33) / 6) : 0;
  ctx.rotate(p.lean * 0.4 + p.hd - snap * 0.32);
  if (F.squash > 0) ctx.scale(1 + F.squash * 0.02, 1 - F.squash * 0.02);
  ctx.drawImage(im, -cx * dw, -dh + 8, dw, dh);
  if (!tint && !ch.noWound && !(hurt && ch.hitSide)) drawWounds(ctx, F, dw, dh);   // 侧脸受击图位置对不上，不画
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
const HURT_STATES = { hit: 1, launched: 1, down: 1, stun: 1, ko: 1, held: 1 };
function drawProp(ctx, F) {
  const s = F.sk, prop = F.pose.prop;
  if (!prop) return;
  const hd = s.hdF;
  if (prop === 'phone') {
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
    ctx.fillStyle = CHARS.gold.buckle; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
    ctx.save(); ctx.translate(p1[0], p1[1]); ctx.rotate(Math.atan2(uy, ux)); roundRect(ctx, -2, -7, 15, 14, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#111'; ctx.fillRect(3, -3, 5, 6); ctx.restore();
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,225,90,${0.35 + 0.3 * Math.sin(FRAME * 0.5)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    ctx.restore();
  } else if (prop === 'belt' || prop === 'coil') {
    const len = F.beltLen || 0;
    ctx.save(); ctx.translate(hd[0], hd[1]);
    if (prop === 'coil' || len < 8) {
      ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(6, 8, 9, 13, 0.4, 0, TAU); ctx.stroke();
      ctx.fillStyle = CHARS.gold.buckle; ctx.fillRect(10, 16, 8, 8);
    } else {
      const N = 16, amp = F.beltAmp || 0, ph = FRAME * 0.6;
      const pts = [];
      for (let i = 0; i <= N; i++) { const t = i / N; pts.push([t * len, Math.sin(t * 7 + ph) * amp * t + t * 6]); }
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
      ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();
      const tip = pts[N];
      ctx.fillStyle = CHARS.gold.buckle; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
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
