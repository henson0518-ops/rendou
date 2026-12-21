// ================= 实时招式特效：火焰、电弧（纯画面，不碰对战状态） =================
// 不用预先画好的贴图：每一帧按人物骨骼、手的速度、飞行道具的位置现场生成火苗和电弧，所以会跟着拳脚走、跟着受击方向喷。
// 这些粒子放在 LIVE 里（不是 game.parts），只在渲染时按 FRAME 推进；随机数用 rnd，两边画得不一样也没关系。
// tick 里触发的（爆燃、火雷、麻痹）走 FXQ，联机回滚重算时不会重复放。
const LIVE = { ps: [], bolts: [], scorch: [], em: [], f: -1, mem: new WeakMap() };   // em：跳跃 / 落地后慢慢变弱的余波（纯画面）
const LIVE_MAX = 520, BOLT_MAX = 40;
const FIRE_DEEP = glowOnce('fireDeep', [[0, 'rgba(255,96,30,0.85)'], [0.5, 'rgba(170,30,8,0.45)'], [1, 'rgba(70,0,0,0)']]);
const VOLT_GLOW = glowOnce('voltGlow', [[0, 'rgba(230,250,255,0.95)'], [0.35, 'rgba(120,200,255,0.45)'], [1, 'rgba(40,90,255,0)']]);
// 火舌贴图：底部圆、顶上尖、两边有起伏的水滴形，三种温度 × 三种形状，第一次用时画好
const TONGUE = { hot: [], warm: [], deep: [] };
const TONGUE_COL = {
  hot: [[0, 'rgba(255,120,30,0)'], [0.35, 'rgba(255,160,60,0.8)'], [0.7, 'rgba(255,215,130,0.95)'], [1, 'rgba(255,245,215,1)']],
  warm: [[0, 'rgba(230,60,20,0)'], [0.35, 'rgba(255,110,30,0.8)'], [0.75, 'rgba(255,180,70,0.95)'], [1, 'rgba(255,215,130,1)']],
  deep: [[0, 'rgba(120,15,5,0)'], [0.4, 'rgba(190,40,12,0.55)'], [0.8, 'rgba(240,80,25,0.7)'], [1, 'rgba(255,120,40,0.75)']]
};
function tongue(kind, v) {
  const T = TONGUE[kind]; if (T[v]) return T[v];
  const c = document.createElement('canvas'); c.width = 48; c.height = 96;
  const x = c.getContext('2d'), sway = [0, -7, 6][v], wav = [2.5, 4, 3][v];
  if ('filter' in x) x.filter = 'blur(1.6px)';
  const g = x.createLinearGradient(0, 4, 0, 92); for (const [o, col] of TONGUE_COL[kind]) g.addColorStop(o, col);
  x.fillStyle = g; x.beginPath(); x.moveTo(24 + sway, 5);
  for (let i = 1; i <= 10; i++) { const t = i / 10, y = 5 + t * 65, w = Math.sin(t * Math.PI * 0.62) * 17 + Math.sin(t * 9 + v) * wav * (1 - t); x.lineTo(24 + sway * (1 - t) + w, y); }
  x.arc(24, 70, 17, 0, Math.PI);
  for (let i = 10; i >= 1; i--) { const t = i / 10, y = 5 + t * 65, w = Math.sin(t * Math.PI * 0.62) * 17 + Math.sin(t * 7 + v * 2) * wav * (1 - t); x.lineTo(24 + sway * (1 - t) - w, y); }
  x.closePath(); x.fill();
  return (T[v] = c);
}
function lp(o) { if (LIVE.ps.length < LIVE_MAX) LIVE.ps.push(o); }
// 一团火苗：heat 越高越白热；r 半径；会往上飘、慢慢变暗变红再散成烟
function flame(x, y, vx, vy, r, life, heat = 1, fk = 0) { lp({ k: 'fl', x, y, vx, vy, r, life, t: 0, heat, w: rnd(TAU), fk }); }   // fk：跳跃火舌，亮度会跳动
function ember(x, y, vx, vy, cool = 0) { lp({ k: 'em', x, y, vx, vy, r: rnd(1.2, 2.4), life: rnd(14, 26) | 0, t: 0, cool, hx: x, hy: y }); }   // cool：跳跃火星，从黄白慢慢冷成暗红，拖一条尾巴
// 飘浮的余烬：慢慢往上飘、左右摆、一闪一闪
function floatEmber(x, y) { lp({ k: 'ek', x, y, vx: rnd(-0.8, 0.8), vy: -rnd(0.6, 1.8), r: rnd(1.2, 2.6), life: rnd(40, 75) | 0, t: 0, w: rnd(TAU) }); }
// 电火花：蓝白色、带重力的细线
function vspark(x, y, a, sp) { lp({ k: 'sp', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(0.9, 1.8), life: rnd(8, 16) | 0, t: 0 }); }
// 地面打光（火光 / 电光照亮脚下）
function groundLight(x, rgb, w, life) { lp({ k: 'gl', x, y: GROUND, rgb, r: w, life, t: 0, vx: 0, vy: 0 }); }
// 地面焦痕：一圈黑印 + 先发亮后冷却的裂纹
function scorch(x, w, rgb) {
  if (LIVE.scorch.length > 6) LIVE.scorch.shift();
  const cr = []; for (let i = 0; i < 7; i++) { let a = rnd(TAU), px = 0, py = 0; const pts = [[0, 0]]; for (let j = 0; j < 4; j++) { a += rnd(-0.6, 0.6); const l = rnd(6, 14) * w / 60; px += Math.cos(a) * l * 1.8; py += Math.sin(a) * l * 0.35; pts.push([px, py]); } cr.push(pts); }
  LIVE.scorch.push({ x, w, rgb, t: 0, life: 300, cr });
}
function smoke(x, y, vx, vy, r, curl = 0) { lp({ k: 'sm', x, y, vx, vy, r, life: rnd(30, 46) | 0, t: 0, curl, w: rnd(TAU) }); }   // curl：烟一边上升一边打卷
// 一道电弧：get() 每帧给出起点终点（可以跟着人走），路径每 2 帧重新抖一次
function bolt(get, life, w, col = '150,215,255', disp = 0.22, br = 1) {
  if (LIVE.bolts.length >= BOLT_MAX) LIVE.bolts.shift();
  LIVE.bolts.push({ get, life, t: 0, w, col, disp, br, pts: null });
}
const lite = () => VFX2.lite;

// ---------- 骨骼上的点（世界坐标） ----------
const BODY_PTS = ['neck', 'sh', 'elF', 'elB', 'hdF', 'hdB', 'knF', 'knB', 'hip'];
function bodyPt(F, name) { const s = F.sk; if (!s) return [F.x, F.y - 120]; const p = name === 'hip' ? [0, 0] : s[name]; return p ? toWorld(F, p[0], p[1]) : [F.x, F.y - 120]; }
function randBodyPt(F) { const p = bodyPt(F, BODY_PTS[(Math.random() * BODY_PTS.length) | 0]); return [p[0] + rnd(-10, 10), p[1] + rnd(-10, 10)]; }

// ---------- 命中：顺着受击方向喷火 / 炸出电弧（vfxHit 里调用，已在 FXQ 之后） ----------
function liveHit(S, x, y, dmg, big, dirX, soft) {   // soft：隆帝平A，火苗少、小
  const d = dirX || 1, n = (big ? 22 : dmg >= 25 ? 10 : 5) * (lite() ? 0.5 : 1) * (soft ? 0.35 : 1);
  if (S.kind === 'fire' || S.kind === 'box') {
    const hot = S.kind === 'fire' ? 1 : 0.7;
    for (let i = 0; i < n; i++) {
      const a = (d > 0 ? 0 : Math.PI) + rnd(-0.55, 0.55) - 0.15 * d, sp = rnd(3, big ? 13 : 8);
      flame(x + rnd(-8, 8), y + rnd(-8, 8), Math.cos(a) * sp, Math.sin(a) * sp - 1, rnd(10, big ? 26 : 18) * (soft ? 0.6 : 1), rnd(14, 26) | 0, hot);
    }
    for (let i = 0; i < n * 0.8; i++) { const a = (d > 0 ? 0 : Math.PI) + rnd(-0.8, 0.8), sp = rnd(6, 16); ember(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 2); }
    for (let i = 0; i < n * 0.25; i++) floatEmber(x + rnd(-30, 30), y + rnd(-30, 20));
    if (big && !soft) for (let i = 0; i < 14 * (lite() ? 0.5 : 1); i++) { const a = i / 14 * TAU; flame(x + Math.cos(a) * 12, y + Math.sin(a) * 12, Math.cos(a) * 9 + d * 2, Math.sin(a) * 6, rnd(9, 14), rnd(8, 12) | 0, 1); }   // 一圈往外推的火环
    if (big && y > GROUND - 240) groundLight(x, '255,120,40', 220, 22);
  } else if (S.kind === 'volt') {
    const m = big ? 6 : dmg >= 25 ? 4 : 2;
    for (let i = 0; i < m; i++) {
      const a = (d > 0 ? 0 : Math.PI) + rnd(-1.3, 1.3), L = rnd(60, big ? 190 : 110);
      bolt(() => [x, y, x + Math.cos(a) * L, y + Math.sin(a) * L], rnd(6, big ? 12 : 8) | 0, big ? 2.6 : 1.8);
    }
    for (let i = 0; i < (big ? 16 : 6) * (lite() ? 0.5 : 1); i++) vspark(x, y, (d > 0 ? 0 : Math.PI) + rnd(-1.4, 1.4), rnd(5, 15));
    if (big && y > GROUND - 240) groundLight(x, '120,190,255', 200, 18);
  }
}
// 火焰炸开（爆燃 / 火雷）：ground = 从地面往上喷的火柱
function liveBoom(x, y, sc, ground) {
  if (FXQ.on) { FXQ.fx.push(() => liveBoom(x, y, sc, ground)); return; }
  const k = lite() ? 0.5 : 1;
  for (let i = 0; i < 34 * sc * k; i++) { const a = rnd(TAU), sp = rnd(2, 10) * sc; flame(x + Math.cos(a) * 10, y + Math.sin(a) * 10, Math.cos(a) * sp, Math.sin(a) * sp * (ground ? 0.5 : 1) - (ground ? 3 : 1), rnd(16, 32) * sc, rnd(18, 32) | 0, 1); }
  if (ground) for (let i = 0; i < 30 * sc * k; i++) flame(x + rnd(-26, 26), y - rnd(0, 20), rnd(-1.2, 1.2), -rnd(6, 17) * sc, rnd(12, 26) * sc, rnd(20, 34) | 0, 1);
  for (let i = 0; i < 20 * sc * k; i++) { const a = rnd(TAU), sp = rnd(6, 18); ember(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 4); }
  for (let i = 0; i < 8 * sc * k; i++) smoke(x + rnd(-40, 40), y - rnd(0, 60), rnd(-1, 1), -rnd(1, 2.5), rnd(26, 44) * sc);
  for (let i = 0; i < 12 * sc * k; i++) floatEmber(x + rnd(-50, 50), y - rnd(0, 80));
  groundLight(x, '255,120,40', 300 * sc, 40);
  if (ground) scorch(x, 70 * sc, '255,120,40');
}
// 安皇奥义砸地：一圈焦黑的坑 + 冲起来的尘土 + 地缝里窜出的电光
function liveCrater(x, sc) {
  if (FXQ.on) { FXQ.fx.push(() => liveCrater(x, sc)); return; }
  const k = lite() ? 0.5 : 1;
  for (let i = 0; i < 12 * sc * k; i++) smoke(x + rnd(-60, 60) * sc, GROUND - rnd(0, 30), rnd(-3, 3) * sc, -rnd(0.5, 2.5), rnd(26, 48) * sc);
  for (let i = 0; i < 14 * sc * k; i++) vspark(x + rnd(-40, 40), GROUND - 4, Math.PI + rnd(0.1, Math.PI - 0.1), rnd(4, 12));
  for (let i = 0; i < 3 * sc; i++) { const L = rnd(90, 200) * sc, d = i % 2 ? 1 : -1; bolt(() => [x, GROUND - 3, x + d * L, GROUND - 3 + rnd(-6, 6)], rnd(10, 18) | 0, 2); }
  groundLight(x, '255,210,150', 260 * sc, 30);
  scorch(x, 80 * sc, '255,200,120');
}
// 安皇平A第六下·过肩摔：抓住那一下（电光缠上对手）、抡起来时手上拖电弧、砸地炸开一圈贴地的电光。
// 都压在腰以下 / 对手身上，亮度不高，不挡视野。纯画面，用 rnd。
function n6GrabFx(F) {
  if (FXQ.on) { FXQ.fx.push(() => n6GrabFx(F)); return; }
  const o = F.opp, k = lite() ? 0.5 : 1;
  for (let i = 0; i < 3; i++) bolt(() => { const a = bodyPt(F, i ? 'hdB' : 'hdF'), b = randBodyPt(o); return [a[0], a[1], b[0], b[1]]; }, 10 + i * 3, 1.8);
  for (let i = 0; i < 14 * k; i++) { const q = randBodyPt(o); vspark(q[0], q[1], rnd(TAU), rnd(3, 8)); }
}
function n6LiftFx(F) {   // 抡起来的路上：双手拖着电火花，对手身上偶尔窜一道小电弧
  if (FXQ.on) { FXQ.fx.push(() => n6LiftFx(F)); return; }
  for (const nm of ['hdF', 'hdB']) { const q = bodyPt(F, nm); vspark(q[0] + rnd(-6, 6), q[1] + rnd(-6, 6), rnd(TAU), rnd(1.5, 5)); }
  if (!lite() && Math.random() < 0.5) { const o = F.opp; bolt(() => { const a = bodyPt(o, 'neck'), b = bodyPt(o, Math.random() < 0.5 ? 'knF' : 'hdF'); return [a[0], a[1], b[0], b[1]]; }, 6, 1.4); }
}
function n6SlamFx(x, dir) {   // 砸地：地缝里窜出的电光往两边爬、扇形电火花、两道贴地冲击环、低低的电光点慢慢飘起来
  if (FXQ.on) { FXQ.fx.push(() => n6SlamFx(x, dir)); return; }
  const k = lite() ? 0.5 : 1;
  for (let i = 0; i < 8 * k; i++) { const d = i % 2 ? 1 : -1, L = rnd(110, 260); bolt(() => [x + d * rnd(0, 20), GROUND - 3, x + d * L, GROUND - rnd(0, 10)], rnd(12, 22) | 0, i < 2 ? 2.6 : 1.8); }
  for (let i = 0; i < 3 * k; i++) { const ox = rnd(-70, 70); bolt(() => [x + ox, GROUND - 2, x + ox + rnd(-20, 20), GROUND - rnd(60, 100)], rnd(8, 12) | 0, 1.6, '190,235,255'); }
  for (let i = 0; i < 34 * k; i++) vspark(x + rnd(-50, 50), GROUND - 4, Math.PI + rnd(0.12, Math.PI - 0.12), rnd(5, 15));
  for (let i = 0; i < 18 * k; i++) part({ x: x + rnd(-120, 120), y: GROUND - rnd(2, 40), vx: rnd(-0.6, 0.6), vy: -rnd(0.4, 1.4), type: 'ember', col: Math.random() < 0.3 ? '#ffe680' : '#bfeaff', size: rnd(1.4, 2.6), life: rnd(30, 55) | 0, glow: true, drag: 0.98, rot: rnd(TAU) });
  for (let i = 0; i < 10 * k; i++) { const a = -Math.PI / 2 + rnd(-1.3, 1.3), sp = rnd(6, 13); part({ x, y: GROUND - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, type: 'spk', col: '#e8f8ff', size: rnd(1.2, 2.2), life: rnd(8, 14) | 0, grav: 0.4, drag: 0.94 }); }
  part({ x, y: GROUND, type: 'gring', col: '#9fdcff', size: 30, grow: 15, life: 20, drag: 1 });
  part({ x, y: GROUND, type: 'gring', col: '#ffffff', size: 16, grow: 10, life: 13, drag: 1 });
  part({ x, y: GROUND - 20, type: 'flash', col: '140,210,255', life: 8, size: 150, glow: true });
  groundLight(x, '120,195,255', 420, 40);
  scorch(x, 90, '140,210,255');
}
function n6TrailFx(x, y, t, dir) {   // 远程贴地电光月牙：一路甩出电火花、身后拖一道贴地爬的电弧、照亮地面
  if (FXQ.on) { FXQ.fx.push(() => n6TrailFx(x, y, t, dir)); return; }
  const k = lite() ? 1 : 3;
  for (let i = 0; i < k; i++) vspark(x + rnd(-20, 20), y - rnd(2, 40), Math.PI + rnd(0.2, Math.PI - 0.2), rnd(3, 9));
  if (t % 2 === 0) bolt(() => [x, GROUND - 3, x - dir * rnd(80, 150), GROUND - rnd(0, 12)], 7, 1.8);
  if (!lite() && t % 3 === 0) part({ x: x + rnd(-20, 20), y: GROUND - rnd(2, 30), vx: -dir * rnd(0.3, 1), vy: -rnd(0.4, 1.2), type: 'ember', col: '#bfeaff', size: rnd(1.4, 2.4), life: rnd(26, 44) | 0, glow: true, drag: 0.98, rot: rnd(TAU) });
  if (t % 3 === 0) groundLight(x, '120,195,255', 200, 14);
}
function n6StompFx(x, dir) {   // 没抓到人：一脚跺地，脚下炸开电光，电弧顺着地面往前窜
  if (FXQ.on) { FXQ.fx.push(() => n6StompFx(x, dir)); return; }
  const k = lite() ? 0.5 : 1;
  for (let i = 0; i < 5 * k; i++) { const L = rnd(90, 220); bolt(() => [x, GROUND - 3, x + dir * L, GROUND - rnd(0, 12)], rnd(10, 16) | 0, i ? 1.8 : 2.6); }
  for (let i = 0; i < 2 * k; i++) { const L = rnd(50, 100); bolt(() => [x, GROUND - 3, x - dir * L, GROUND - rnd(0, 10)], rnd(8, 12) | 0, 1.5); }
  for (let i = 0; i < 22 * k; i++) vspark(x + rnd(-30, 30), GROUND - 4, Math.PI + rnd(0.15, Math.PI - 0.15), rnd(4, 12));
  for (let i = 0; i < 10 * k; i++) part({ x: x + rnd(-70, 70), y: GROUND - rnd(2, 30), vx: rnd(-0.5, 0.5), vy: -rnd(0.4, 1.2), type: 'ember', col: Math.random() < 0.3 ? '#ffe680' : '#bfeaff', size: rnd(1.4, 2.4), life: rnd(28, 48) | 0, glow: true, drag: 0.98, rot: rnd(TAU) });
  part({ x, y: GROUND, type: 'gring', col: '#9fdcff', size: 24, grow: 12, life: 16, drag: 1 });
  part({ x, y: GROUND - 14, type: 'flash', col: '140,210,255', life: 7, size: 110, glow: true });
  groundLight(x, '120,195,255', 300, 30);
  scorch(x, 60, '140,210,255');
}
function n6ResidueFx(x) {   // 砸完地上还残留一会儿的电：零星的小电弧和火花
  if (FXQ.on) { FXQ.fx.push(() => n6ResidueFx(x)); return; }
  const ox = rnd(-90, 90), d = Math.random() < 0.5 ? 1 : -1;
  bolt(() => [x + ox, GROUND - 2, x + ox + d * rnd(30, 70), GROUND - rnd(0, 14)], 6, 1.3);
  vspark(x + ox, GROUND - 3, Math.PI + rnd(0.3, Math.PI - 0.3), rnd(2, 6));
}
// ---------- 跳跃 / 落地（纯画面，在 tick 里触发，走 FXQ） ----------
// 隆帝：脚下炸开一圈火苗、甩出火星；安皇：脚下噼啪冒电火花、贴地窜几道短电弧。air：空中二段跳，火 / 电往脚下喷
function jumpFx(F, air) { jumpFxAt(F.id, F.x, air ? F.y : GROUND, air, F); }   // 位置在起跳这一帧就记下，回滚时晚放也不会错位
function jumpFxAt(id, x, y, air, F) {
  if (FXQ.on) { FXQ.fx.push(() => jumpFxAt(id, x, y, air, F)); return; }
  burstFx(id, x, y, air ? 'air' : 'jump', F);
}
function landFx(F) { landFxAt(F.id, F.x); }
function landFxAt(id, x) {
  if (FXQ.on) { FXQ.fx.push(() => landFxAt(id, x)); return; }
  burstFx(id, x, GROUND, 'land');
}
// 跳跃特效本体。mode：jump 起跳、air 二段跳（往脚下喷）、land 落地（小一号）。
// 层次：脚下闪光 + 冲击环 → 主体（火舌 / 电弧）→ 带重力的高速火星 / 电火花 → 慢慢飘的余烬 → 碎石、暗烟 → 地面热光、焦痕。
// 手机「流畅」特效（lite）数量减半；实时粒子有总上限 LIVE_MAX，不会越堆越多。
function burstFx(id, x, y, mode, F) {
  // 余波：之后几十帧里火 / 电一点点变弱，不会一下子全没；起跳时还有一条跟着脚往上的拖尾
  if (LIVE.em.length > 6) LIVE.em.shift();
  LIVE.em.push({ id, x, y, mode, F: mode === 'land' ? null : F, t: 0, life: mode === 'land' ? 34 : 50 });
  const JUMP_FX_N = 0.9;   // 跳跃特效粒子总量（用户要求比上一版少 10%）
  const k = (lite() ? 0.5 : 1) * JUMP_FX_N, air = mode === 'air', land = mode === 'land', sc = land ? 0.7 : 1, n = v => Math.round(v * k * sc);
  const R = (a, b) => rnd(a, b);
  // 暗烟、碎石（地面才有）
  if (!air) {
    for (let i = 0; i < n(5); i++) smoke(x + R(-34, 34), GROUND - R(2, 8), R(-1.6, 1.6), -R(0.2, 0.8), R(10, 18), 1);
    if (land) shards(x, GROUND, n(3), id === 'red' ? '#6a4a3a' : '#5a5a66', 0.6);   // 落地踩起几块小碎石
  } else for (let i = 0; i < n(3); i++) smoke(x + R(-14, 14), y + R(0, 10), R(-1, 1), R(0.4, 1.2), R(9, 14), 1);
  if (id === 'red') {
    // 闪光 + 两道冲击环
    // 火的范围比电大一圈：铺开约 ±90、火舌更高、火星飞得更远
    part({ x, y: y - 8, type: 'flash', col: '255,120,40', life: 8, size: land ? 140 : 200, glow: true });
    if (!air) { part({ x, y: GROUND, type: 'gring', col: '#ff7a2a', size: 24, grow: land ? 11 : 16, life: 18, drag: 1 }); part({ x, y: GROUND, type: 'gring', col: '#ffd890', size: 14, grow: land ? 7 : 10, life: 12, drag: 1 }); }
    else { part({ x, y: y + 6, type: 'ring', col: '#ff8a3a', life: 14, size: 14, grow: 7.5, glow: true }); part({ x, y: y + 6, type: 'ring', col: '#ffd890', life: 9, size: 8, grow: 5, glow: true }); }
    // 火舌：外圈大、暗红，往上（二段跳往下）窜；里圈小、白热
    for (let i = 0; i < n(26); i++) {
      const ox = R(-90, 90), fall = 1 - Math.abs(ox) / 140;
      if (air) flame(x + ox * 0.45, y + R(0, 18), R(-2.4, 2.4), R(2, 5.5), R(13, 21), R(18, 38) | 0, 0.85, 1);
      else flame(x + ox, GROUND - R(0, 8), ox * 0.03 + R(-0.5, 0.5), -R(3, 6.4) * fall, R(15, 27) * fall, R(20, 44) | 0, 0.9, 1);
    }
    for (let i = 0; i < n(12); i++) flame(x + R(-28, 28), y + (air ? R(0, 8) : -R(0, 4)), R(-0.5, 0.5), air ? R(1.2, 3) : -R(3.4, 6), R(6, 11), R(12, 26) | 0, 1.4, 1);
    // 高速火星：带重力、拉成线
    for (let i = 0; i < n(28); i++) { const a = air ? Math.PI / 2 + R(-1.1, 1.1) : -Math.PI / 2 + R(-1.35, 1.35), sp = R(6, 18); part({ x: x + R(-10, 10), y: y - (air ? 0 : 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 0.38, type: 'spk', col: Math.random() < 0.45 ? '#ffe2a0' : '#ff8a3a', size: R(1.4, 2.8), life: R(12, 34) | 0, drag: 0.93, glow: true }); }
    // 余烬：慢慢飘、一闪一闪
    for (let i = 0; i < n(14); i++) floatEmber(x + R(-80, 80), y - R(2, 50));
    for (let i = 0; i < n(12); i++) part({ x: x + R(-90, 90), y: y - R(2, 40), vx: R(-0.8, 0.8), vy: -R(0.6, 2.2), type: 'ember', col: Math.random() < 0.35 ? '#ffd890' : '#ff6a2a', size: R(1.4, 2.8), life: R(30, 80) | 0, glow: true, drag: 0.98, rot: R(0, TAU) });
    for (let i = 0; i < n(6); i++) ember(x + R(-12, 12), y - R(0, 8), R(-3, 3), air ? R(1, 3.5) : -R(2, 5), 1);
    if (!air) { groundLight(x, '255,110,40', land ? 320 : 440, land ? 36 : 54); if (!land) scorch(x, 84, '255,120,50'); }
  } else {
    part({ x, y: y - 8, type: 'flash', col: '150,215,255', life: 6, size: land ? 90 : 130, glow: true });
    if (!air) { part({ x, y: GROUND, type: 'gring', col: '#9fdcff', size: 18, grow: land ? 8 : 11, life: 14, drag: 1 }); part({ x, y: GROUND, type: 'gring', col: '#ffffff', size: 10, grow: land ? 5 : 7, life: 9, drag: 1 }); }
    else part({ x, y: y + 6, type: 'ring', col: '#9fdcff', life: 11, size: 10, grow: 5, glow: true });
    // 电弧：贴地往两边爬（带分叉）、绕脚往上窜几道短的；二段跳是往下劈的一束
    if (air) for (let i = 0; i < n(6); i++) { const a = Math.PI / 2 + R(-0.85, 0.85), L = R(55, 110); bolt(() => [x + R(-4, 4), y, x + Math.cos(a) * L, y + Math.sin(a) * L], R(8, 22) | 0, i < 2 ? 2.4 : 1.6, i % 3 ? '150,215,255' : '200,240,255', 0.26, i < 2 ? 3 : 2); LIVE.bolts[LIVE.bolts.length - 1].fade = 1; }
    else {
      for (let i = 0; i < n(7); i++) { const d = i % 2 ? 1 : -1, L = R(60, land ? 110 : 150); bolt(() => [x + d * R(0, 10), GROUND - 2, x + d * L, GROUND - R(0, 12)], R(9, 24) | 0, i < 2 ? 2.4 : 1.6, '150,215,255', 0.24, i < 3 ? 3 : 2); LIVE.bolts[LIVE.bolts.length - 1].fade = 1; }
      for (let i = 0; i < n(3); i++) { const ox = R(-20, 20); bolt(() => [x + ox, GROUND - 2, x + ox + R(-14, 14), GROUND - R(40, land ? 60 : 90)], R(6, 16) | 0, 1.5, '190,235,255', 0.3, 2); LIVE.bolts[LIVE.bolts.length - 1].fade = 1; }
    }
    // 电火花：贴地四溅（带重力弹跳）+ 高速蓝白火星
    for (let i = 0; i < n(30); i++) vspark(x + R(-18, 18), y - R(0, 6), air ? R(0.2, Math.PI - 0.2) : Math.PI + R(0.12, Math.PI - 0.12), R(3, 12));
    for (let i = 0; i < n(14); i++) { const a = air ? Math.PI / 2 + R(-1.1, 1.1) : -Math.PI / 2 + R(-1.3, 1.3), sp = R(6, 14); part({ x: x + R(-8, 8), y: y - (air ? 0 : 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, grav: 0.4, type: 'spk', col: Math.random() < 0.5 ? '#e8f8ff' : '#8fd8ff', size: R(1.2, 2.4), life: R(8, 26) | 0, drag: 0.92, glow: true }); }
    for (let i = 0; i < n(10); i++) part({ x: x + R(-60, 60), y: y - R(2, 30), vx: R(-0.6, 0.6), vy: -R(0.4, 1.4), type: 'ember', col: Math.random() < 0.25 ? '#ffe680' : '#bfeaff', size: R(1.3, 2.4), life: R(28, 80) | 0, glow: true, drag: 0.98, rot: R(0, TAU) });
    if (!air) { groundLight(x, '120,195,255', land ? 220 : 300, land ? 34 : 50); if (!land) scorch(x, 50, '140,210,255'); }
  }
}
// 麻痹：天上劈下一道雷，打在头顶，再顺着身体往脚下的地面散开
function liveSky(def) {
  if (FXQ.on) { FXQ.fx.push(() => liveSky(def)); return; }
  const ox = rnd(-90, 90);
  const head = () => bodyPt(def, 'neck');
  bolt(() => { const h = head(); return [h[0] + ox, -40, h[0], h[1] - 30]; }, 26, 6, '170,225,255', 0.16, 3);
  bolt(() => { const h = head(); return [h[0] + ox * 0.4 + 40, -40, h[0], h[1] - 30]; }, 14, 3, '150,210,255', 0.2, 2);
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5, L = rnd(70, 150); bolt(() => [def.x, GROUND - 4, def.x + Math.cos(a) * L * 1.6, GROUND - 4 + Math.sin(a) * L * 0.25], rnd(14, 22) | 0, 2); }
  for (let i = 0; i < 5; i++) bolt(() => { const a = bodyPt(def, 'neck'), b = bodyPt(def, i % 2 ? 'knF' : 'knB'); return [a[0], a[1], b[0], b[1]]; }, 18 + i * 3, 2.2);
  for (let i = 0; i < 22; i++) vspark(def.x + rnd(-20, 20), GROUND - 4, Math.PI + rnd(0.15, Math.PI - 0.15), rnd(4, 13));
  groundLight(def.x, '130,200,255', 360, 34);
  scorch(def.x, 80, '140,210,255');
}

// ---------- 每帧：按状态现场生成 ----------
function liveEmit(F) {
  if (!F || F.hidden || !F.sk) return;
  let M = LIVE.mem.get(F); if (!M) { M = { h: [null, null] }; LIVE.mem.set(F, M); }
  const S = moveStyle(F), acting = F.state === 'action' && F.hp > 0 && F.actName !== 'dash';
  const hands = [bodyPt(F, 'hdF'), bodyPt(F, 'hdB')];
  const k = lite() ? 0.5 : 1;
  for (let i = 0; i < 2; i++) {
    const h = hands[i], L = M.h[i]; M.h[i] = h; if (!L) continue;
    const vx = h[0] - L[0], vy = h[1] - L[1], sp = Math.hypot(vx, vy);
    if (!acting) continue;
    // 火拳：手动得越快火越旺，火苗沿着拳头划过的路径留下来，往后飘
    if (S.kind === 'fire' || S.kind === 'box') {
      const n = Math.min(4, sp / 7) * k;
      for (let j = 0; j < n; j++) { const t = Math.random(); flame(L[0] + vx * t + rnd(-5, 5), L[1] + vy * t + rnd(-5, 5), -vx * 0.12 + rnd(-0.6, 0.6), -vy * 0.12 - rnd(0.5, 1.8), rnd(8, 15) * (S.kind === 'box' ? 0.8 : 1), rnd(10, 18) | 0, S.kind === 'fire' ? 1 : 0.65); }
      if (sp > 12 && Math.random() < 0.5 * k) ember(h[0], h[1], vx * 0.3 + rnd(-2, 2), vy * 0.3 - rnd(1, 3));
    }
    // 雷掌：手上噼啪冒短电弧，贴近对手时直接连到对手身上
    if (S.kind === 'volt' && Math.random() < (sp > 6 ? 0.7 : 0.3) * k) {
      const a = rnd(TAU), Ln = rnd(24, 60), fi = i ? 'hdB' : 'hdF';
      bolt(() => { const p = bodyPt(F, fi); return [p[0], p[1], p[0] + Math.cos(a) * Ln, p[1] + Math.sin(a) * Ln]; }, rnd(3, 6) | 0, 1.4, '170,230,255', 0.3, 0);
      const o = F.opp;
      if (Math.random() < 0.5) vspark(h[0], h[1], rnd(TAU), rnd(2, 6));
      if (o && Math.abs(o.x - h[0]) < 150 && Math.random() < 0.35) { const tg = randBodyPt(o); bolt(() => { const p = bodyPt(F, fi); return [p[0], p[1], tg[0], tg[1]]; }, 4, 2, '190,235,255', 0.25, 1); }
    }
  }
  // 身上着火（灼烧层数越多火越大）：火苗从身体各处冒出来往上舔
  if (F.burn > 0 && F.hp > 0) {
    for (let j = 0; j < F.burn * 0.9 * k; j++) { const p = randBodyPt(F); flame(p[0], p[1], rnd(-0.6, 0.6) + F.vx * 0.3, -rnd(1.5, 3.5), rnd(7, 12) + F.burn * 2, rnd(14, 22) | 0, 0.85); }
    if (Math.random() < 0.08 * F.burn * k) { const p = randBodyPt(F); floatEmber(p[0], p[1]); }
    if (Math.random() < 0.12 * F.burn * k) { const p = bodyPt(F, 'neck'); smoke(p[0] + rnd(-20, 20), p[1] - 10, rnd(-0.4, 0.4), -rnd(1, 2), rnd(14, 22)); }
  }
  // 感电：身上关节之间窜电流；麻痹时更密
  const sh = F.paraT > 0 ? 3 : F.shock;
  if (sh > 0 && F.hp > 0 && Math.random() < (0.12 + 0.16 * sh) * k) {
    const a = BODY_PTS[(Math.random() * BODY_PTS.length) | 0], b = BODY_PTS[(Math.random() * BODY_PTS.length) | 0];
    if (a !== b) bolt(() => { const p = bodyPt(F, a), q = bodyPt(F, b); return [p[0], p[1], q[0], q[1]]; }, rnd(3, 7) | 0, F.paraT > 0 ? 2 : 1.3, '160,220,255', 0.3, 0);
  }
}
// 烈焰拳风：月牙后面拖着一长条火舌，火苗从月牙边缘被风往后吹
function liveEnts() {
  const k = lite() ? 0.5 : 1;
  for (const e of game.ents) {
    if (!(e instanceof FlameWave) || e.dead) continue;
    for (let j = 0; j < 9 * k; j++) { const u = rnd(-1, 1), uu = u * Math.abs(u); flame(e.x - e.dir * (Math.abs(uu) * 20 - 6 + rnd(0, 10)), e.y + uu * 50, -e.dir * rnd(4, 9), uu * 1.2 - rnd(0.2, 1), rnd(13, 22) * (1 - Math.abs(uu) * 0.45), rnd(8, 14) | 0, Math.abs(uu) < 0.15 ? 1 : 0.7); }
    if (Math.random() < 0.5 * k) ember(e.x, e.y + rnd(-40, 40), -e.dir * rnd(4, 9), rnd(-2, 1));
  }
}

// ---------- 电弧路径：中点位移 + 分叉 ----------
function boltPath(x1, y1, x2, y2, disp, depth, out) {
  if (depth <= 0) { out.push([x2, y2]); return; }
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, L = Math.hypot(x2 - x1, y2 - y1), o = rnd(-1, 1) * L * disp;
  const nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1);
  boltPath(x1, y1, mx + nx * o, my + ny * o, disp, depth - 1, out); boltPath(mx + nx * o, my + ny * o, x2, y2, disp, depth - 1, out);
}
function makeBolt(B, c) {
  const [x1, y1, x2, y2] = c, L = Math.hypot(x2 - x1, y2 - y1), dep = L > 300 ? 6 : L > 90 ? 5 : 4;
  const main = [[x1, y1]]; boltPath(x1, y1, x2, y2, B.disp, dep, main);
  const paths = [main];
  for (let i = 0; i < B.br; i++) {   // 分叉：从主干中段长出去的细枝
    const s = main[(main.length * rnd(0.2, 0.8)) | 0], a = Math.atan2(y2 - y1, x2 - x1) + rnd(-0.9, 0.9), bl = L * rnd(0.2, 0.45);
    const p = [[s[0], s[1]]]; boltPath(s[0], s[1], s[0] + Math.cos(a) * bl, s[1] + Math.sin(a) * bl, B.disp * 1.2, dep - 2, p); paths.push(p);
  }
  return paths;
}
function strokePath(ctx, P) { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); }

// ---------- 推进 + 画 ----------
function liveStep() {
  const ps = LIVE.ps;
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i]; p.t++;
    if (p.t >= p.life) {
      if (p.k === 'fl' && p.r > 11 && Math.random() < 0.12) smoke(p.x, p.y - p.r, p.vx * 0.5, -rnd(0.8, 1.6), p.r * 1.2);   // 烧完的火苗散成烟
      ps[i] = ps[ps.length - 1]; ps.pop(); continue;
    }
    if (p.k === 'ek') { p.x += p.vx + Math.sin(p.w + p.t * 0.15) * 0.7; p.y += p.vy; p.vy *= 0.995; continue; }
    if (p.k === 'sp') { p.vy += 0.35; p.vx *= 0.95; p.x += p.vx; p.y += p.vy; if (p.y > GROUND) { p.y = GROUND; p.vy *= -0.35; } continue; }
    if (p.k === 'gl') continue;
    if (p.k === 'fl') {
      if (p.t === (p.life * 0.6 | 0) && Math.random() < 0.05) floatEmber(p.x, p.y); p.vy -= 0.22; p.vx *= 0.92; p.vy *= 0.93; p.x += p.vx + Math.sin(p.w + p.t * 0.5) * 0.6; p.y += p.vy; }
    else if (p.k === 'em') { if (p.cool) { p.hx += (p.x - p.hx) * 0.35; p.hy += (p.y - p.hy) * 0.35; } p.vy += 0.25; p.vx *= 0.96; p.x += p.vx; p.y += p.vy; }
    else { p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx + (p.curl ? Math.sin(p.w + p.t * 0.17) * 0.7 : 0); p.y += p.vy - (p.curl ? 0.25 : 0); p.r += p.curl ? 0.45 : 0.6; }
  }
  for (let i = LIVE.bolts.length - 1; i >= 0; i--) { const B = LIVE.bolts[i]; B.t++; if (B.t >= B.life) LIVE.bolts.splice(i, 1); else if (B.t % 2 === 0) { B.prev = B.pts; B.pts = null; } }
  for (let i = LIVE.scorch.length - 1; i >= 0; i--) if (++LIVE.scorch[i].t >= LIVE.scorch[i].life) LIVE.scorch.splice(i, 1);
  for (let i = LIVE.em.length - 1; i >= 0; i--) { const e = LIVE.em[i]; if (++e.t >= e.life) LIVE.em.splice(i, 1); else emitAfter(e); }
}
// 跳跃 / 落地的余波：强度 k 从 1 慢慢降到 0（平方衰减），每帧按 k 的概率冒小火苗 / 小电弧，越来越少、越来越小；
// 起跳后前 16 帧脚下拖一条火 / 电的尾巴，把地上的特效和跳起来的人连起来
function emitAfter(e) {
  const k = Math.pow(1 - e.t / e.life, 2), q = (lite() ? 0.5 : 1) * 0.9, R = rnd, red = e.id === 'red', gy = e.mode === 'air' ? e.y : GROUND;
  const F = e.F;
  if (F && e.t < 16 && F.state === 'air' && !F.hidden) {
    const tk = 1 - e.t / 16;
    if (red) { if (Math.random() < 0.9 * q) flame(F.x + R(-7, 7), F.y - R(0, 8), R(-0.5, 0.5), R(0.2, 1.2), R(5, 9) * (0.4 + 0.6 * tk), R(10, 18) | 0, 1.1); if (Math.random() < 0.4 * q) ember(F.x + R(-6, 6), F.y, R(-1.5, 1.5), R(0.5, 2.5), 1); }
    else { if (Math.random() < 0.8 * q) vspark(F.x + R(-8, 8), F.y - R(0, 6), R(0.3, Math.PI - 0.3), R(1.5, 5)); if (e.t % 3 === 0) { const f = F; bolt(() => [f.x + R(-6, 6), f.y - 4, f.x + R(-16, 16), f.y + R(16, 34) * tk], 5, 1.2, '170,225,255', 0.3, 0); LIVE.bolts[LIVE.bolts.length - 1].fade = 1; } }
  }
  if (Math.random() > k * q) return;
  const sp = red ? (e.mode === 'land' ? 60 : 84) : (e.mode === 'land' ? 34 : 46);
  if (red) {
    const ox = R(-sp, sp) * (0.5 + 0.5 * k);
    flame(e.x + ox, gy - R(0, 4), ox * 0.02, (e.mode === 'air' ? R(0.5, 1.8) : -R(1.4, 3.4)), R(7, 15) * (0.45 + 0.55 * k), R(14, 26) | 0, 0.8, 1);
    if (Math.random() < 0.5) flame(e.x + R(-sp, sp) * 0.7 * (0.5 + 0.5 * k), gy - R(0, 4), 0, (e.mode === 'air' ? R(0.5, 1.5) : -R(1, 2.4)), R(5, 10) * (0.45 + 0.55 * k), R(12, 22) | 0, 0.8, 1);
    if (Math.random() < 0.35) floatEmber(e.x + R(-sp, sp), gy - R(2, 14));
  } else {
    if (e.mode !== 'air' && Math.random() < 0.6) { const d = Math.random() < 0.5 ? 1 : -1, ox = R(-20, 20), L = R(20, 70) * (0.4 + 0.6 * k); bolt(() => [e.x + ox, GROUND - 2, e.x + ox + d * L, GROUND - R(0, 8)], R(4, 9) | 0, 1.2, '150,215,255', 0.3, 1); LIVE.bolts[LIVE.bolts.length - 1].fade = 1; }
    vspark(e.x + R(-sp, sp) * 0.6, gy - R(0, 4), e.mode === 'air' ? R(0.3, Math.PI - 0.3) : Math.PI + R(0.2, Math.PI - 0.2), R(1.5, 6) * (0.5 + 0.5 * k));
    if (Math.random() < 0.25) part({ x: e.x + R(-sp, sp), y: gy - R(2, 18), vx: R(-0.4, 0.4), vy: -R(0.3, 1), type: 'ember', col: '#bfeaff', size: R(1.2, 2), life: R(24, 50) | 0, glow: true, drag: 0.98, rot: R(0, TAU) });
  }
}
function drawLive(ctx) {
  const g = game;
  if (LIVE.f !== FRAME) {   // 每个对战帧只推进 / 生成一次（暂停、停顿时画面也跟着停）
    const d = FRAME - LIVE.f; LIVE.f = FRAME;
    if (d > 0 && d < 10) { for (let i = 0; i < d; i++) liveStep(); if (g.mode !== 'demo' || !lite()) { liveEmit(g.p1); liveEmit(g.p2); liveEnts(); } }
    else { LIVE.ps.length = 0; LIVE.bolts.length = 0; LIVE.scorch.length = 0; LIVE.em.length = 0; for (const F of [g.p1, g.p2]) if (F) LIVE.mem.delete(F); }   // 开新局 / 回滚跳太远：清空
  }
  ctx.save();
  // 烟：普通叠加，暗色
  for (const p of LIVE.ps) if (p.k === 'sm') { const a = p.t / p.life; ctx.globalAlpha = 0.28 * (1 - a) * Math.min(1, p.t / 4); drawGlow(ctx, smokeSprite('40,30,32'), p.x, p.y, p.r); }
  ctx.globalCompositeOperation = 'lighter';
  for (const p of LIVE.ps) if (p.k === 'gl') { const a = p.t / p.life; ctx.globalAlpha = 0.45 * (1 - a) * (1 - a); ctx.drawImage(flashSprite(p.rgb), p.x - p.r, p.y - p.r * 0.16, p.r * 2, p.r * 0.32); }
  for (const e of LIVE.em) {   // 跳跃余波：火 / 电从下往上照亮人物的脚和腿；安皇脚下的地面还有一层一闪一闪的电离光
    const k = 1 - e.t / e.life, red = e.id === 'red', rgb = red ? '255,120,50' : '130,200,255';
    const F = e.F, fx = F && e.t < 22 ? F.x : e.x, fy = F && e.t < 22 ? F.y : (e.mode === 'air' ? e.y : GROUND);
    ctx.globalAlpha = 0.22 * k * k; ctx.drawImage(flashSprite(rgb), fx - 70, fy - 150, 140, 170);
    if (!red && e.mode !== 'air') { ctx.globalAlpha = 0.18 * k * (0.6 + 0.4 * Math.sin(e.t * 1.7)); ctx.drawImage(flashSprite('150,215,255'), e.x - 110, GROUND - 10, 220, 20); }
  }
  for (const F of [g.p1, g.p2]) if (F && F.burn > 0 && !F.hidden && F.y > GROUND - 120) { ctx.globalAlpha = (0.12 + 0.05 * Math.sin(FRAME * 0.5)) * F.burn; ctx.drawImage(flashSprite('255,110,40'), F.x - 110, GROUND - 16, 220, 34); }   // 身上着火照亮脚下
  for (const p of LIVE.ps) {
    const a = p.t / p.life;
    if (p.k === 'ek') { ctx.globalAlpha = (1 - a) * (0.55 + 0.45 * Math.sin(p.t * 0.6 + p.w)); drawGlow(ctx, flashSprite('255,150,60'), p.x, p.y, p.r * 4); ctx.fillStyle = '#fff0c8'; ctx.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r); continue; }
    if (p.k === 'sp') { ctx.globalAlpha = 1 - a; ctx.strokeStyle = a < 0.5 ? '#f4fbff' : '#8fd0ff'; ctx.lineWidth = p.r; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.4, p.y - p.vy * 1.4); ctx.stroke(); continue; }
    if (p.k === 'fl') {
      // 白热 → 橙黄 → 暗红：越老越暗越大，往上拉长成火舌
      // 火舌形状（外焰）+ 年轻火苗底部一颗白热内焰 + 每隔几颗垫一圈柔光
      const v3 = p.v === undefined ? (p.v = (Math.random() * 3) | 0) : p.v;
      const sp = tongue(a < 0.22 * p.heat ? 'hot' : a < 0.55 ? 'warm' : 'deep', v3), r = p.r * (0.55 + Math.sin(Math.min(1, a * 1.6) * Math.PI * 0.5) * 0.65) * (1 - a * 0.35);
      ctx.globalAlpha = Math.pow(1 - a, 1.3) * (0.55 + 0.45 * p.heat) * (p.fk ? 0.8 + 0.2 * Math.sin(p.w * 3 + p.t * 1.4) : 1);
      // 顺着飞行方向拉长成火舌（静止时朝上）
      const v = Math.hypot(p.vx, p.vy), ang = v > 0.5 ? Math.atan2(p.vy, p.vx) + Math.PI / 2 : 0, len = 1.25 + Math.min(1.6, v * 0.14);
      ctx.translate(p.x, p.y); ctx.rotate(ang);
      ctx.drawImage(sp, -r, -r * len * 1.45, r * 2, r * 2 * len);
      if (a < 0.35 && p.heat > 0.8) { ctx.globalAlpha *= 0.9; ctx.drawImage(tongue('hot', v3), -r * 0.45, -r * len * 0.55, r * 0.9, r * len * 0.9); }
      ctx.rotate(-ang); ctx.translate(-p.x, -p.y);
      if (v3 === 0 && !lite()) { ctx.globalAlpha = 0.18 * (1 - a); drawGlow(ctx, FIRE_WARM(), p.x, p.y, r * 2.6); }
    } else if (p.k === 'em') {
      if (p.cool) {   // 黄白 → 橙 → 暗红，后面拖一条更淡的尾巴
        const col = a < 0.3 ? '255,240,190' : a < 0.65 ? '255,140,50' : '190,45,20';
        ctx.globalAlpha = (1 - a) * 0.45; ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = p.r * 0.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.hx - p.vx * 2, p.hy - p.vy * 2); ctx.stroke();
        ctx.globalAlpha = 1 - a * 0.8; ctx.lineWidth = p.r; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.2, p.y - p.vy * 1.2); ctx.stroke(); continue;
      }
      ctx.globalAlpha = 1 - a; ctx.strokeStyle = a < 0.4 ? '#fff2c0' : '#ff9a40'; ctx.lineWidth = p.r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6); ctx.stroke();
    }
  }
  // 电弧：外层宽而淡的蓝光 → 中层亮蓝 → 白芯；末尾几帧闪烁
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const B of LIVE.bolts) {
    if (!B.pts) { B.pts = makeBolt(B, B.get()); if (B.w >= 1.8 && !lite()) { const e = B.pts[0][B.pts[0].length - 1]; for (let i = 0; i < 2; i++) vspark(e[0], e[1], rnd(TAU), rnd(3, 9)); } }
    if (B.prev) { ctx.globalAlpha = B.fade ? 0.35 * Math.pow((B.life - B.t) / B.life, 0.7) : 0.25; ctx.strokeStyle = `rgb(${B.col})`; ctx.lineWidth = B.w * 1.2; strokePath(ctx, B.prev[0]); }   // 上一次的路径留一道残影
    if (B.fade) { ctx.globalAlpha = 0.07 * Math.pow((B.life - B.t) / B.life, 0.7); ctx.strokeStyle = 'rgb(120,190,255)'; ctx.lineWidth = B.w * 10; strokePath(ctx, B.pts[0]); }   // 跳跃电弧：周围一圈很淡的电离蓝光
    const left = B.life - B.t, fl = B.fade ? Math.pow(left / B.life, 0.7) * (left < 6 && left % 2 ? 0.55 : 1) : left < 4 ? (left % 2 ? 0.35 : 1) : 1, w = B.w;   // fade：跳跃的电弧慢慢变暗、闪着熄灭
    for (let i = 0; i < B.pts.length; i++) {
      const P = B.pts[i], ww = i ? w * 0.55 : w;
      if (i && Math.random() < 0.3) continue;   // 分叉一闪一闪
      ctx.globalAlpha = 0.22 * fl; ctx.strokeStyle = `rgb(${B.col})`; ctx.lineWidth = ww * 5; strokePath(ctx, P);
      ctx.globalAlpha = 0.75 * fl; ctx.lineWidth = ww * 1.8; strokePath(ctx, P);
      ctx.globalAlpha = fl; ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = Math.max(1, ww * 0.6); strokePath(ctx, P);
    }
    const e = B.pts[0][B.pts[0].length - 1]; ctx.globalAlpha = 0.5 * fl; drawGlow(ctx, VOLT_GLOW(), e[0], e[1], w * 9);
  }
  ctx.restore();
}

// ---------- 地上的焦痕（画在人物脚下，render 里紧跟着血迹画） ----------
function drawLiveFloor(ctx) {
  if (!LIVE.scorch.length) return;
  ctx.save();
  for (const S of LIVE.scorch) {
    const a = S.t / S.life, fade = a > 0.7 ? (1 - a) / 0.3 : 1;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.5 * fade;
    ctx.drawImage(smokeSprite('20,14,12'), S.x - S.w, GROUND - S.w * 0.16, S.w * 2, S.w * 0.36);
    const hot = Math.max(0, 1 - S.t / 70);   // 裂纹先烧得发亮，再慢慢冷却
    ctx.globalCompositeOperation = hot > 0 ? 'lighter' : 'source-over';
    ctx.strokeStyle = hot > 0 ? `rgba(${S.rgb},${(0.9 * hot).toFixed(3)})` : `rgba(15,10,8,${(0.55 * fade).toFixed(3)})`; ctx.globalAlpha = 1;
    ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const P of S.cr) { ctx.beginPath(); ctx.moveTo(S.x + P[0][0], GROUND + P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(S.x + P[i][0], GROUND + P[i][1]); ctx.stroke(); }
  }
  ctx.restore();
}
