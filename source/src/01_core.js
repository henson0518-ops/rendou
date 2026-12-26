'use strict';
// ================= 基础常量与工具 =================
const W = 1280, H = 720, GROUND = 615, ARENA_L = 48, ARENA_R = 1232, GRAV = 0.85;
// 画面视野（只给画面用，模拟里不许读）：屏幕比 16:9 宽时（手机横屏多半 19.5:9～21:9），左右多看一截场景，把屏幕铺满不留黑边。
// VW 是视野宽（逻辑像素），VX 是 1280 宽的对战区在视野里往右挪了多少；画面代码都在『对战区坐标』里画，铺满整屏的东西从 -VX 画到 W + VX。
const VIEW_MAX = 2.4;   // 最宽到 2.4:1，再宽就左右留边
let VW = W, VX = 0;
const TAU = Math.PI * 2;
// 界面字体（打包时从 assets/fonts.json 嵌进页面，只含游戏里用到的字）：FD 标题宋体，FN 数字。还没加载好或缺字时退回系统字体
const FD = '"RDSerif","Songti SC","STSong","Noto Serif CJK SC",serif';
const FN = '"RDNum","Oswald","DIN Condensed","Arial Narrow",sans-serif';
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sgn = v => (v < 0 ? -1 : 1);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
let FRAME = 0;
let UID = 1;
// 影响胜负的随机数用可设种子的版本，联机时双方结果完全一致；纯视觉效果仍用 rnd
const SRND = {
  s: 1,
  seed(n) { this.s = (n >>> 0) || 1; },
  next() { let t = (this.s = (this.s + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
  range(a, b) { return a + this.next() * (b - a); }
};

// 联机回滚重算时，粒子、声音、画面特效先攒在这里（见 08_net.js 的 rbRedo）：
// 同一帧原来已经放过的就丢掉，重算后才出现的才补放。纯画面和声音，不影响对战
const FXQ = { on: false, sig: null, parts: [], sfx: [], fx: [] };

// ================= 跳跃 / 落地音效：逐采样合成（纯函数，只出声，不碰对战状态） =================
// id：red 隆帝（火）/ gold 安皇（电）；mode：jump 起跳 / air 二段跳 / land 落地。返回立体声 [左, 右]。
// 分五层，每层占自己的频段和时间段，先各自归一再按比例混，谁也盖不住谁：
//   ① 低频：脚下的闷响 / 落地的震地声（20～150Hz，只在开头）
//   ② 中频主体：火——“呼”地燃起的气流声；电——放电“啪嚓”后时断时续的电弧滋滋声（300～3000Hz）
//   ③ 低中频持续层：火——翻滚的火焰低吼；电——电弧底下的嗡嗡声（100～500Hz，起得慢、持续得久）
//   ④ 高频细节：火——烧柴般的噼啪；电——电火花噼啪（2～10kHz，每一下左右位置不同，在中段最密）
//   ⑤ 尾巴和空间：很轻的余烬 / 电嘶声，再整体过一个短混响，左右声道不一样，听起来有空间
// 起跳：完整五层；二段跳：没有脚下闷响，主体更短更急（火往下喷 / 电弧音高往下扫）；落地：闷响最重、整体最短
function synthJump(id, mode, sr, R = Math.random) {
  const red = id === 'red', air = mode === 'air', land = mode === 'land';
  const L = red ? (land ? 0.7 : air ? 0.85 : 1.1) : (land ? 0.65 : air ? 0.8 : 1.0);
  const n = Math.floor(sr * L), TW = Math.PI * 2;
  const biq = (x, type, fAt, q) => {   // 二阶滤波（RBJ），截止频率可以随时间变
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < x.length; i++) {
      if ((i & 31) === 0) {
        const f = Math.min(sr * 0.45, Math.max(20, fAt(i / sr))), w = TW * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
        if (type === 'lp') { b0 = (1 - cs) / 2 / a0; b1 = (1 - cs) / a0; b2 = b0; } else if (type === 'hp') { b0 = (1 + cs) / 2 / a0; b1 = -(1 + cs) / a0; b2 = b0; } else { b0 = al / a0; b1 = 0; b2 = -al / a0; }
        a1 = -2 * cs / a0; a2 = (1 - al) / a0;
      }
      const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
    }
    return x;
  };
  const arr = () => new Float32Array(n);
  const noise = () => { const a = arr(); for (let i = 0; i < n; i++) a[i] = R() * 2 - 1; return a; };
  const brown = () => { const a = arr(); let v = 0; for (let i = 0; i < n; i++) { v = (v + 0.05 * (R() * 2 - 1)) * 0.985; a[i] = v; } return a; };
  const flick = (rate, depth, sm) => { const a = arr(); let cur = 1, tgt = 1, cnt = 0; for (let i = 0; i < n; i++) { if (--cnt <= 0) { tgt = 1 - depth * R(); cnt = Math.floor(sr / rate * (0.4 + R() * 1.2)); } cur += (tgt - cur) * sm; a[i] = cur; } return a; };
  // 包络：att 起音、hold 保持、dec 衰减（指数）
  const env = (t, t0, att, hold, dec) => { const u = t - t0; if (u < 0) return 0; if (u < att) return u / att; if (u < att + hold) return 1; return Math.exp(-(u - att - hold) / dec); };
  const shape = (x, e) => { for (let i = 0; i < n; i++) x[i] *= e(i / sr); return x; };
  const norm = (x, to = 1) => { let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(x[i])); const g = to / (p || 1); for (let i = 0; i < n; i++) x[i] *= g; return x; };
  // 噼啪：一下一下很短的响声，各自随机左右位置；dens(t) 决定什么时候密
  const clicks = (Lc, Rc, count, t0, t1, fLo, fHi, peakT) => {
    for (let k = 0; k < count; k++) {
      let t; do { t = t0 + (t1 - t0) * R(); } while (R() > Math.exp(-Math.pow((t - peakT) / ((t1 - t0) * 0.45), 2)));   // 在 peakT 附近最密
      const s = Math.floor(t * sr), m = Math.floor(sr * (0.0006 + R() * 0.0024)), f = fLo + (fHi - fLo) * R(), a = 0.25 + 0.75 * R() * R(), pan = R() * 2 - 1;
      const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4); let ph = R() * TW;
      for (let j = 0; j < m && s + j < n; j++) { ph += TW * f / sr; const v = a * (Math.sin(ph) * 0.5 + (R() * 2 - 1) * 0.5) * Math.exp(-j / (m * 0.3)); Lc[s + j] += v * gl; Rc[s + j] += v * gr; }
    }
  };
  const sub = arr(), midL = arr(), midR = arr(), bodyL = arr(), bodyR = arr(), detL = arr(), detR = arr(), tailL = arr(), tailR = arr();
  // ① 低频闷响：落地最重最长，二段跳没有（脚下没东西可蹬）
  if (!air) {
    // 不用正弦（会有音高的“嗡”），只用下面的低通噪声“噗”
    const thud = biq(noise(), 'lp', () => land ? 220 : 280, 0.8); shape(thud, t => env(t, 0, 0.002, 0.004, land ? 0.11 : 0.07)); norm(thud, 1);
    for (let i = 0; i < n; i++) sub[i] += thud[i];
    norm(sub);
  }
  if (red) {
    // 火的做法照着真火声的三个成分来（全部是噪声，没有任何有音高的声音）：
    //   拍打声（lapping）：噪声先过一个很低的带通（约 30Hz）变成忽大忽小的气团，再过饱和、再带通到中频——就是火苗一扑一扑的“呼呼”声
    //   嘶声（hiss）：高通噪声，音量被一个很慢的随机量的四次方控制，所以是一阵一阵地涌
    //   噼啪（crackle）：随机的极短脉冲敲响一个随机频率的带通，大多很轻、偶尔一下很响
    const lap = () => { const x = biq(noise(), 'bp', () => 32, 1.2); norm(x, 1); for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * 3.2); return x; };
    const sw = air ? (t => 1900 * Math.exp(-t / 0.12) + 500) : land ? (t => 700 + 900 * Math.exp(-t / 0.08)) : (t => 450 + 2200 * Math.min(1, t / 0.07) * Math.exp(-t / 0.32));
    // ② 点燃的“呼——”：拍打声 + 宽频噪声，一起穿过一个移动的带通（先往上扫再落下来），起音带一阵涌
    const igL = lap(), igR = lap(), wnL = noise(), wnR = noise();
    for (let i = 0; i < n; i++) { igL[i] = igL[i] * 0.7 + wnL[i] * 0.45; igR[i] = igR[i] * 0.7 + wnR[i] * 0.45; }
    biq(igL, 'bp', sw, 0.9); biq(igR, 'bp', t => sw(t) * 1.06, 0.9);
    const e2 = t => env(t, air ? 0 : 0.008, air ? 0.012 : 0.035, air ? 0.03 : 0.07, land ? 0.12 : air ? 0.17 : 0.3);
    for (let i = 0; i < n; i++) { const e = e2(i / sr); midL[i] = igL[i] * e; midR[i] = igR[i] * e; }
    // ③ 持续燃烧：拍打声（中低频，带通慢慢游移）+ 一阵一阵的嘶声，起得慢、拖得长
    const bL = biq(lap(), 'bp', t => 520 + 180 * Math.sin(t * 5.3), 0.7), bR = biq(lap(), 'bp', t => 560 + 170 * Math.sin(t * 6.1 + 1.3), 0.7);
    const gust = biq(noise(), 'lp', () => 6, 0.7); norm(gust, 1);
    const hL = biq(noise(), 'hp', () => 1800, 0.7), hR = biq(noise(), 'hp', () => 1800, 0.7);
    const e3 = t => env(t, 0.04, land ? 0.05 : 0.1, land ? 0.06 : air ? 0.12 : 0.24, land ? 0.14 : 0.3);
    for (let i = 0; i < n; i++) { const e = e3(i / sr), g = Math.pow(0.35 + 0.65 * Math.abs(gust[i]), 4) * 3; bodyL[i] = (bL[i] + hL[i] * 0.16 * g) * e; bodyR[i] = (bR[i] + hR[i] * 0.16 * g) * e; }
    // ④ 噼啪：一下一下敲响随机频率的带通，响度大多很轻、偶尔一下很响；中段最密
    const cnt = land ? 26 : air ? 30 : 48;
    for (let k = 0; k < cnt; k++) {
      let t; do { t = 0.02 + (L * 0.9 - 0.02) * R(); } while (R() > Math.exp(-Math.pow((t - L * 0.35) / (L * 0.4), 2)));
      const s0 = Math.floor(t * sr), m = Math.floor(sr * (0.004 + R() * 0.01)), f = 1200 + R() * 4800, a = Math.pow(R(), 3) * 0.9 + 0.08, pan = R() * 2 - 1;
      const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4), tmp = new Float32Array(m), dk = sr * (0.0002 + R() * 0.0006);
      for (let j = 0; j < m; j++) tmp[j] = (R() * 2 - 1) * Math.exp(-j / dk);
      const w = TW * f / sr, q = 2 + R() * 4, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let j = 0; j < m && s0 + j < n; j++) { const y = b0 * tmp[j] + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = tmp[j]; y2 = y1; y1 = y; const v = (y * 3 + tmp[j] * 0.35) * a; detL[s0 + j] += v * gl; detR[s0 + j] += v * gr; }
    }
    // ⑤ 余烬：很轻的高频嘶声，被同一阵风带着起伏
    const zL = biq(noise(), 'hp', () => 5000, 0.7), zR = biq(noise(), 'hp', () => 5000, 0.7);
    for (let i = 0; i < n; i++) { const t = i / sr, e = env(t, 0.12, 0.2, 0.1, 0.25) * (0.3 + 0.7 * Math.abs(gust[i])); tailL[i] = zL[i] * e; tailR[i] = zR[i] * e; }
  } else {
    // 电也照真实放电的声音结构来（全部是脉冲和噪声，没有稳定的音调）：
    //   放电“啪嚓”：一簇几毫秒内连续的 N 形冲击波（先正后负的极短脉冲），宽频、很尖
    //   电弧“滋滋”：不是振荡器，而是一串间隔随机抖动的小 N 脉冲（每秒一两百下到几百下），时断时续地打火
    //   嘶声：高通噪声，被很快的随机起伏调着，“嘶嘶”地抖
    //   偶尔一下很响的“啪”，左右位置随机；最后一点很短的低沉余隆（像远处的雷，压得很短）
    const nPulse = (Lc, Rc, at, a, wid, pan) => {   // 一个 N 形脉冲：wid 毫秒宽
      const s0 = Math.floor(at * sr), w = Math.max(2, Math.floor(sr * wid / 1000)), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
      for (let j = 0; j < w * 2 && s0 + j < n; j++) { const u = j / w, v = (u < 1 ? Math.sin(u * Math.PI) : -0.8 * Math.sin((u - 1) * Math.PI)) * a; Lc[s0 + j] += v * gl; Rc[s0 + j] += v * gr; }
    };
    // ② 放电“啪嚓”：起跳 / 落地两三簇，二段跳一簇；每簇 4～9 个间隔 0.4～3 毫秒的冲击
    const bursts = land ? [[0, 1]] : air ? [[0, 0.9]] : [[0, 1], [0.035 + R() * 0.03, 0.7]];
    if (land) bursts.push([0.02 + R() * 0.02, 0.55]);
    for (const [t0, A] of bursts) { let t = t0; const pan = R() * 1.2 - 0.6, k = 4 + ((R() * 6) | 0); for (let q = 0; q < k; q++) { nPulse(midL, midR, t, A * (0.4 + 0.6 * R()) * (1 - q / k * 0.5), 0.08 + R() * 0.25, pan + R() * 0.3 - 0.15); t += 0.0004 + R() * 0.0026; } }
    // 电弧“滋滋”：随机间隔的小脉冲串，左右各一串（不同步），时断时续；二段跳脉冲越来越稀（听起来音高往下扫）
    const arcEnv = t => env(t, 0.012, 0.01, land ? 0.07 : air ? 0.13 : 0.24, land ? 0.08 : 0.15);
    for (const side of [-0.55, 0.55]) {
      const aL = arr(), aR = arr(); let t = 0.01 + R() * 0.01, on = true, flip = t + 0.01 + R() * 0.03;
      while (t < L * 0.85) {
        const rate = air ? 520 * Math.exp(-t / 0.09) + 150 : 170 + 90 * R(), e = arcEnv(t);
        if (t > flip) { on = R() < 0.72; flip = t + 0.004 + R() * (on ? 0.04 : 0.015); }
        if (on && e > 0.01) nPulse(aL, aR, t, e * (0.45 + 0.55 * R()), 0.15 + R() * 0.45, side + R() * 0.4 - 0.2);
        t += (1 / rate) * (0.55 + R() * 0.9);
      }
      biq(aL, 'hp', () => 350, 0.7); biq(aR, 'hp', () => 350, 0.7); norm(aL, 0.7); norm(aR, 0.7);
      for (let i = 0; i < n; i++) { midL[i] += aL[i]; midR[i] += aR[i]; }
    }
    // ③ 嘶声：高通噪声 × 很快的随机抖动，跟着电弧一起起落
    const jit = flick(70, 0.9, 0.15), sL = biq(noise(), 'hp', () => 3500, 0.7), sR = biq(noise(), 'hp', () => 3800, 0.7);
    for (let i = 0; i < n; i++) { const e = arcEnv(i / sr) * jit[i]; bodyL[i] = sL[i] * e; bodyR[i] = sR[i] * e; }
    // ④ 偶尔几下很响的“啪”，左右随机，越往后越少
    const snaps = land ? 3 : air ? 4 : 6;
    for (let q = 0; q < snaps; q++) { const t = 0.04 + Math.pow(R(), 1.6) * L * 0.7, pan = R() * 2 - 1; let tt = t; for (let z = 0; z < 2 + ((R() * 3) | 0); z++) { nPulse(detL, detR, tt, 0.5 + 0.5 * R(), 0.06 + R() * 0.15, pan); tt += 0.0005 + R() * 0.002; } }
    clicks(detL, detR, land ? 14 : air ? 18 : 26, 0.02, L * 0.9, 3500, 10000, L * 0.25);   // 细小的电火花
    // ⑤ 很短的低沉余隆（像远处的雷），只在起跳 / 落地
    if (!air) {
      const rb = biq(noise(), 'lp', () => 140, 0.7), rf = flick(9, 0.8, 0.004);
      for (let i = 0; i < n; i++) { const t = i / sr, e = env(t, 0.03, 0.05, 0.03, land ? 0.12 : 0.18) * rf[i]; tailL[i] = rb[i] * e; tailR[i] = rb[i] * e; }
    }
    const zL = biq(noise(), 'hp', () => 7000, 0.7), zR = biq(noise(), 'hp', () => 7000, 0.7), zf = flick(40, 0.95, 0.05);   // 最后一点电嘶
    let zp = 0; for (let i = 0; i < n; i++) zp = Math.max(zp, Math.abs(tailL[i]));
    for (let i = 0; i < n; i++) { const t = i / sr, e = env(t, 0.06, 0.02, 0.08, 0.2) * zf[i] * 0.35 * (zp || 1); tailL[i] += zL[i] * e; tailR[i] += zR[i] * e; }
  }
  // 各层先各自归一，再按比例混：低频 / 中频主体 / 持续层 / 噼啪 / 尾巴
  const G = red ? [land ? 0.75 : 0.5, 0.7, 0.55, 0.45, 0.1] : [land ? 0.7 : 0.5, 0.7, 0.3, 0.5, 0.35];
  const m2 = (a, b) => { let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(a[i]), Math.abs(b[i])); return p || 1; };
  const gM = G[1] / m2(midL, midR), gB = G[2] / m2(bodyL, bodyR), gD = G[3] / m2(detL, detR), gT = G[4] / m2(tailL, tailR);
  const dryL = arr(), dryR = arr();
  for (let i = 0; i < n; i++) {
    dryL[i] = sub[i] * G[0] + midL[i] * gM + bodyL[i] * gB + detL[i] * gD + tailL[i] * gT;
    dryR[i] = sub[i] * G[0] + midR[i] * gM + bodyR[i] * gB + detR[i] * gD + tailR[i] * gT;
  }
  // 短混响（Schroeder：4 个梳状 + 2 个全通，左右延时不同），低频闷响不进混响，免得发糊
  const rev = (x, offs, wet) => {
    const y = arr(), pre = Math.floor(sr * 0.012), combs = [1557, 1617, 1491, 1422].map(d => ({ b: new Float32Array(Math.floor((d + offs) * sr / 44100)), i: 0, lp: 0 }));
    for (let i = 0; i < n; i++) {
      const inp = i >= pre ? x[i - pre] : 0; let acc = 0;
      for (const c of combs) { const o = c.b[c.i]; c.lp = o * 0.7 + c.lp * 0.3; c.b[c.i] = inp + c.lp * 0.72; c.i = (c.i + 1) % c.b.length; acc += o; }
      y[i] = acc * 0.25;
    }
    for (const d of [225, 556]) { const b = new Float32Array(Math.floor((d + offs * 0.3) * sr / 44100)); let k = 0; for (let i = 0; i < n; i++) { const o = b[k], v = y[i] + o * 0.5; b[k] = v; y[i] = o - v * 0.5; k = (k + 1) % b.length; } }
    return y.map(v => v * wet);
  };
  const srcL = arr(), srcR = arr(); for (let i = 0; i < n; i++) { srcL[i] = dryL[i] - sub[i] * G[0]; srcR[i] = dryR[i] - sub[i] * G[0]; }
  const wet = red ? 0.32 : 0.38, rL = rev(srcL, 0, wet), rR = rev(srcR, 23, wet);
  const outL = arr(), outR = arr(); let pk = 0;
  for (let i = 0; i < n; i++) { outL[i] = Math.tanh((dryL[i] + rL[i]) * 1.1); outR[i] = Math.tanh((dryR[i] + rR[i]) * 1.1); pk = Math.max(pk, Math.abs(outL[i]), Math.abs(outR[i])); }
  const fade = Math.floor(sr * 0.06);
  for (let i = 0; i < n; i++) { const g = (0.92 / (pk || 1)) * (i > n - fade ? (n - i) / fade : 1); outL[i] *= g; outR[i] *= g; }
  return [outL, outR];
}

// ================= 平A / 技能的属性音效：真实录音拼出来的（只出声，不碰对战状态） =================
// 垫在原来的挥拳 / 打击声上面一层，让每招听得出是「火」还是「电」，而且打起来更实。
// 素材全部来自 BigSoundBank 的 CC0 真实录音（汽油起火、大火噼啪、喷灯、淬火、电焊电弧、电网放电、电击、变压器、拳击、挥动风声、鞭子），
// 拼法见 assets/sfx_atk/make_sfx_atk.py；每种两份 mp3（data URI 在 SFX_ATK 里，build.py 打包进来），开声音时解码，播放时随机挑一份。
//   隆帝（火）rj 火刺拳 / rh 火勾拳 / ru 火上勾·升龙 / rb 炎·重拳 / rr 火拳突进 / rd 流星俯冲 / rm 火焰地雷 / rx 火焰命中
//   安皇（电）gj 电掌 / gk 电旋腿 / gg 电摔 / gs 雷电突进 / gw 电鞭 / gl 落雷 / gb 肌肉电流 / gx 电击命中
//   雷鲨四声（make_sfx_shark.py）：ga 按进地里 / gf 背鳍冲过去 / gq 咬住 / gt 甩回来
//   重的招和命中都垫了真拳头的低频（280Hz 以下），打击感更实
const ATK_KINDS = ['rj', 'rh', 'ru', 'rb', 'rr', 'rd', 'rm', 'rx', 'gj', 'gk', 'gg', 'gs', 'gw', 'gl', 'gb', 'gx', 'ga', 'gf', 'gq', 'gt', 'wd', 'wq', 'ws', 'wu', 'wo', 'wt', 'wl', 'wb', 'wr', 'wk', 'wf', 'wc', 'wn', 'wm', 'wy', 'dj', 'dh', 'db', 'ds', 'dg', 'dv', 'dx', 'dn', 'dw', 'dl', 'dk', 'dp', 'dr', 'dJ', 'dA', 'dL'];   // d 开头是影刀（dl 细线 / dk 收刀 / dp 伤口爆开 / dr 撕开一小道虚空）；dJ / dA / dL 是跳、二段跳、落地
const ULT_KINDS = ['ult_rp', 'ult_s1', 'ult_s2', 'ult_s3', 'ult_s5', 'ult_s6', 'ult_sa', 'ult_sb', 'ult_sc', 'ult_sw', 'ult_f1', 'ult_f2', 'ult_f3', 'ult_f8', 'ult_ha', 'ult_hb', 'ult_hc', 'ult_hd', 'ult_he', 'ult_hf', 'ult_hg', 'ult_pa', 'ult_so', 'ult_fd', 'ult_fu', 'ult_fg', 'ult_fs', 'ult_fq', 'ult_fx', 'ult_gp', 'ult_l1', 'ult_l2', 'ult_l3', 'ult_l4', 'ult_l5', 'ult_l6', 'ult_l7', 'ult_l8', 'ult_l9', 'ult_l0', 'ult_lw', 'ult_dg', 'ult_de', 'ult_dc', 'ult_dq', 'ult_dx', 'ult_dv', 'ult_dk', 'ult_dh', 'ult_dn', 'ult_d1'];   // 奥义的大音效（同一批真实录音拼的，见 make_sfx_ult.py）。焚天隆：抓住那一拳（rp）/ s1～s9、sw 拽下夕阳（见 make_sfx_sun.py）；安皇：抓住 / 蓄电 / 起跳 / 天雷 / 下坠 / 砸地雷
// 暗黑汶帝奥义里的细节和巨眼（assets/sfx_dark/du_*，拼法见 make_sfx_dark_ult.py）：stop 世界倒转着停住 / open 巨眼撑开 / wide 猛地瞪开 / hb1～4 心跳 / press 瞪着时往上逼的低音 / shut 闭上 / c1～6 收刀后每一刀的小裂声 / wind 碎石被吸进去 / v1～7 影刀后的碎响 / spin 绕着转的风 / rub 碎石落地 / echo 远处回声
const DET_KINDS = ['stop', 'open', 'wide', 'hb1', 'hb2', 'hb3', 'hb4', 'press', 'shut', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'wind', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'spin', 'rub', 'echo'].map(k => 'du_' + k);
// 暗黑汶帝十三招技能“自己的声音”（assets/sfx_dark/dt_*，拼法见 make_sfx_dark_skill.py）：招式 + o 起手 / m、n 中间 / t 打中以后；k1f1～4 是瞬影连斩每闪一次
const SKD_KINDS = ['s1o', 's1m', 's1t', 's2o', 's2m', 's2t', 'd1o', 'd1m', 'd1t', 'd3o', 'd3m', 'd3t', 'd2o', 'd2m', 'd2t', 'a2o', 'a2m', 'a2t', 'k1o', 'k1f1', 'k1f2', 'k1f3', 'k1f4', 'k1t', 'k2o', 'k2t', 'k3o', 'k3m', 'k3n', 'k3t', 'kd1o', 'kd1m', 'kd1t', 'kd2o', 'kd2m', 'kd2t', 'ka2o', 'ka2m', 'ka2t', 'kd3o', 'kd3m', 'kd3t'].map(k => 'dt_' + k);
// 系统音效「电影重击」（用户从三套里选的）：select 点菜单 / back 返回 / ok 开战按钮 / vs 双方登场 / round 第几回合 / fight 开战 / block 防御 / blockH 防住重击 / parry 完美防御 / counter 反击 / win / lose
const UI_KINDS = ['select', 'back', 'ok', 'vs', 'round', 'fight', 'block', 'blockH', 'parry', 'counter', 'win', 'lose', 'door'].map(k => 'ui_' + k);
// 打击加厚：重击、第六下、技能在原来的打击声上再加一层「咚」+ 一声脆裂，手机喇叭也听得出轻重（轻拳不加）。m 中 / h 重 / x 爆；r 隆帝第六下打中（重拳 + 火爆开）/ d 被隆帝第六下打倒的人落地（低沉的火爆）
const HIT_KINDS = ['m', 'h', 'x', 'r', 'd'].map(k => 'hit_' + k);
// K.O. 声「连环炸」（用户从三版里选的），按谁赢分两套：hit 致命一拳炸开、停顿时往里吸 / go 停顿放开，连着三声 / land 人砸到地上（隆帝：连击大鼓 + 锣 + 火；安皇：三声大钟 + 雷）
const KO_KINDS = ['red', 'gold', 'dark'].flatMap(c => ['hit', 'go', 'land'].map(k => `ko_${c}_${k}`));
const ATK_VOL = { rj: 0.4, rh: 0.45, ru: 0.48, rb: 0.55, rr: 0.42, rd: 0.48, rm: 0.42, rx: 0.45, gj: 0.4, gk: 0.45, gg: 0.52, gs: 0.45, gw: 0.48, gl: 0.55, gb: 0.5, gx: 0.45, ga: 0.6, gf: 0.55, gq: 0.75, gt: 0.75, wd: 0.62, wq: 0.5, ws: 0.62, wu: 0.5, wo: 0.72, wt: 0.68, wl: 0.72, wb: 0.6, wr: 0.68, wk: 0.68, wf: 0.65, wc: 0.55, wn: 0.7, wm: 0.55, wy: 0.75, dj: 0.42, dh: 0.46, db: 0.55, ds: 0.42, dg: 0.5, dv: 0.55, dx: 0.45, dn: 0.9, dw: 0.4, dl: 0.4, dk: 0.6, dp: 0.55, dr: 0.6 };   // 素材都调到差不多的响度（约 -15 LUFS），重招和命中再大一点

// ================= 音效（WebAudio 合成，无需外部文件） =================
const AU = {
  ctx: null, master: null, sfx: null, mus: null, nb: null,
  volM: 0.8, volS: 0.9,   // 平时的音量（= 上限 × 玩家在设置里调的百分比，applyVolume 里改）；语音 / 奥义压低别的声音后回到这里，不会把玩家调小的音量弹回最大
  sfxOn: true, musOn: true, playing: false, timer: null,
  init() {
    if (this.ctx) { this.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx, t0 = performance.now();
    this.master = c.createGain(); this.master.gain.value = 0.7;
    // 最后一道：好几样声音叠到顶时（奥义砸地 + 音乐）圆滑地收住，不会削成“咔啦”的爆音；平时（0.85 以下）原样通过，也不增加延迟
    try {
      const pre = c.createGain(), sh = c.createWaveShaper(), cv = new Float32Array(4097); pre.gain.value = 0.5;
      for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.85 ? a : 0.85 + 0.14 * Math.tanh((a - 0.85) / 0.14)); }
      sh.curve = cv; this.master.connect(pre); pre.connect(sh); sh.connect(c.destination);
    } catch (e) { this.master.connect(c.destination); }
    // 音效先过一个压缩器再进总音量：打击音效叠了好几层，压一下免得爆音（语音压低音效用的是 this.sfx 的音量，不受影响）
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9;
    try { const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 10; k.ratio.value = 5; k.attack.value = 0.002; k.release.value = 0.12; this.sfx.connect(k); k.connect(this.master); } catch (e) { this.sfx.connect(this.master); }
    this.mus = c.createGain(); this.mus.gain.value = 0.8; this.mus.connect(this.master);
    const len = c.sampleRate * 1.5;
    this.nb = c.createBuffer(1, len, c.sampleRate);
    const d = this.nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // 打击 / 喷血 / 骨裂 / 跳跃音效都是逐个采样算出来的，一共要算两三秒（手机上更久）。
    // 放在后台线程（Worker）里算，主线程不卡：画面照常走，联机时也不会因为这一下让对手等。先算每种的第一份，马上就能用；
    // 其余的随后陆续补上。还没算好的那种这次就先不响。浏览器不让开后台线程时，退回主线程一份一份慢慢算。
    this.impS = {}; this.bloodS = {}; this.boneS = []; this.boneL = []; this.jmpS = {}; this.atkS = {}; for (const k of [...UI_KINDS, ...ATK_KINDS, ...ULT_KINDS, ...DET_KINDS, ...SKD_KINDS, ...HIT_KINDS, ...KO_KINDS]) this.atkS[k] = [];
    const jsr = Math.min(c.sampleRate, 32000), first = [], rest = [];   // 跳跃音效用 32kHz，省一半时间
    for (const k in this.IMPACT) { this.impS[k] = []; first.push(['imp', k]); for (let i = 1; i < 4; i++) rest.push(['imp', k]); }
    for (const k in this.BLOOD) { this.bloodS[k] = []; first.push(['blood', k]); for (let i = 1; i < 3; i++) rest.push(['blood', k]); }
    for (const big of [false, true]) { first.push(['bone', big]); for (let i = 1; i < 3; i++) rest.push(['bone', big]); }
    for (const id of ['red', 'gold']) for (const m of ['jump', 'land', 'air']) { this.jmpS[id + m] = []; first.push(['jmp', [id, m]]); }
    this.genSfx(first.concat(rest), jsr);
    this.initMs = performance.now() - t0;   // 测试用：开声音这一下主线程花了多久
    this.resume(); this.loadVoice(); this.loadAtk(); this.loadMusic();
  },
  // 收到一份算好的音效：做成 AudioBuffer，放进对应的那一组（播放时从组里随机挑一份）
  putSfx(job, ch, sr) {
    const c = this.ctx, b = c.createBuffer(ch.length, ch[0].length, sr);
    for (let i = 0; i < ch.length; i++) b.getChannelData(i).set(ch[i]);
    const [k, a] = job;
    if (k === 'imp') this.impS[a].push(b); else if (k === 'blood') this.bloodS[a].push(b);
    else if (k === 'bone') (a ? this.boneL : this.boneS).push(b); else this.jmpS[a[0] + a[1]].push(b);
  },
  // 在主线程算一份（退回方案用）：和后台线程里跑的是同一套函数
  runSfx(W, job, sr, jsr) {
    const [k, a] = job;
    if (k === 'jmp') return synthJump(a[0], a[1], jsr);
    const b = k === 'imp' ? W.makeImpact(a) : k === 'blood' ? W.makeBlood(a) : W.makeBone(a);
    return [b.getChannelData(0)];
  },
  genSfx(jobs, jsr) {
    const c = this.ctx, sr = c.sampleRate, srOf = j => (j[0] === 'jmp' ? jsr : sr);
    let left = jobs.slice();
    // 主线程退回方案：每 40 毫秒算一份，不会一下子卡两三秒
    const slow = () => {
      const W = this, step = () => {
        const j = left.shift(); if (!j) return;
        try { const ch = this.runSfx(W, j, sr, jsr); this.putSfx(j, ch, srOf(j)); } catch (e) { /* ignore */ }
        if (left.length) setTimeout(step, 40);
      };
      setTimeout(step, 60);
    };
    let wk = null;
    try {
      // 后台线程的代码：把合成函数原样带过去（它们只用 Math 和数组，不碰页面）；createBuffer 换成只装数据的假对象
      const src = 'const synthJump = ' + synthJump.toString() + ';\n'
        + 'const W = { ctx: null, IMPACT: ' + JSON.stringify(this.IMPACT) + ', BLOOD: ' + JSON.stringify(this.BLOOD) + ',\n'
        + this.makeImpact.toString() + ',\n' + this.makeBlood.toString() + ',\n' + this.makeBone.toString() + ',\n' + this.runSfx.toString() + ' };\n'
        + 'onmessage = e => { const [job, sr, jsr] = e.data;\n'
        + '  W.ctx = { sampleRate: sr, createBuffer: (n, len) => { const ch = []; for (let i = 0; i < n; i++) ch.push(new Float32Array(len)); return { getChannelData: i => ch[i] }; } };\n'
        + '  let ch = null; try { ch = W.runSfx(W, job, sr, jsr); } catch (err) { ch = null; }\n'
        + '  if (ch) postMessage([job, ch], ch.map(x => x.buffer)); else postMessage([job, null]); };';
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      wk = new Worker(url);
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } }, 10000);
    } catch (e) { wk = null; }
    if (!wk) { slow(); return; }
    let dead = false;
    wk.onmessage = e => {
      const [job, ch] = e.data, i = left.findIndex(j => JSON.stringify(j) === JSON.stringify(job));
      if (i >= 0) left.splice(i, 1);
      if (ch) { try { this.putSfx(job, ch, srOf(job)); } catch (err) { /* ignore */ } }
      if (!left.length) wk.terminate();
    };
    // 后台线程开不起来（有的网页环境不允许）：剩下的改在主线程慢慢算
    wk.onerror = ev => { if (ev && ev.preventDefault) ev.preventDefault(); if (dead) return; dead = true; try { wk.terminate(); } catch (e) { /* ignore */ } slow(); };
    for (const j of jobs) wk.postMessage([j, srOf(j), jsr]);
  },
  // 喷血声：三层合成，全部用噪声做，不带任何有音高的“啵”“滴”声（那样会很卡通）。开声音时生成几种，每次随机挑一个（只是声音，不碰对战状态）
  // 比打击声晚 25 毫秒出来，音量比打击声略小：听得出见血，爽感还是靠打击声
  //   第一层 湿击“噗嗤”：皮肉破开时一团闷而湿的噪声，里面夹着很密的细小水声颗粒
  //   第二层 喷射“嘶——”：有压力的液体喷出去的嘶声，一阵一阵地涌（像跟着脉搏），表面带细碎的气泡破裂声
  //   第三层 溅落“啪嗒”：血洒到地上的一片湿拍声，一簇一簇的，越重的档越多、越散
  BLOOD: {
    //      长度  湿击衰减 喷射长度 喷射涌动次数 溅落簇数 溅落起始
    blood:  [0.5, 0.045, 0.22, 1, 2, 0.2],
    bloodL: [0.8, 0.06, 0.4, 2, 4, 0.26],
    bloodX: [1.15, 0.08, 0.62, 3, 7, 0.3]
  },
  makeBlood(lv) {
    const [L, wetT, sprL, nPulse, nSplat, splT] = this.BLOOD[lv];
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * L), R = Math.random;
    const wet = new Float32Array(len), spr = new Float32Array(len), spl = new Float32Array(len);
    // 二阶带通（RBJ），系数一次算好
    const bp = (f, q) => { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al; return [al / a0, -al / a0, -2 * Math.cos(w) / a0, (1 - al) / a0]; };
    const run = (x, co, s, e) => { const [b0, b2, a1, a2] = co; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = s; i < e; i++) { const y = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y; } };
    // 细小水声颗粒：很多极短的噪声点，密度随 dens(t) 变化
    const grains = (out, s0, s1, dens, amp) => {
      for (let i = s0; i < s1; i++) if (R() < dens(i / sr) / sr) {
        const n = Math.floor(sr * (0.0003 + R() * 0.0012)), a = amp(i / sr) * (0.3 + R() * 0.7);
        for (let j = 0; j < n && i + j < len; j++) out[i + j] += a * (R() * 2 - 1) * (1 - j / n);
      }
    };
    // —— 第一层：湿击“噗嗤” ——
    for (let i = 0; i < len; i++) { const t = i / sr; wet[i] = (R() * 2 - 1) * Math.min(1, t / 0.003) * Math.exp(-t / wetT); }
    run(wet, bp(700 + R() * 300, 0.6), 0, len);
    grains(wet, 0, Math.floor(sr * wetT * 4), t => 2500 * Math.exp(-t / wetT), t => 0.35 * Math.exp(-t / (wetT * 1.5)));
    let lp = 0; for (let i = 0; i < len; i++) { lp += (wet[i] - lp) * 0.25; wet[i] = lp * 1.6; }
    // —— 第二层：喷射“嘶——” ——
    const s0 = Math.floor(sr * 0.015), pulses = [];
    for (let k = 0; k < nPulse; k++) pulses.push([k === 0 ? 0 : k * sprL / nPulse * (0.85 + R() * 0.3), k === 0 ? 1 : 0.55 + R() * 0.3]);
    const pulseEnv = u => { let v = 0; for (const [p0, a] of pulses) { const d = u - p0; if (d >= 0) v = Math.max(v, a * Math.min(1, d / 0.012) * Math.exp(-d / (sprL / nPulse * 0.9))); } return v; };
    let flut = 1, fT = 0, fs = 1;
    for (let i = s0; i < len; i++) {
      const u = (i - s0) / sr; if (--fT <= 0) { flut = 0.45 + R() * 0.55; fT = Math.floor(sr * (0.004 + R() * 0.012)); }
      fs += (flut - fs) * 0.01; spr[i] = (R() * 2 - 1) * pulseEnv(u) * fs;
    }
    grains(spr, s0, len, t => 900 * pulseEnv(t - 0.015), t => 1.2 * pulseEnv(t - 0.015));   // 气泡破裂的细碎声
    run(spr, bp(3200 + R() * 800, 0.55), 0, len); run(spr, bp(2600 + R() * 600, 0.7), 0, len);
    // —— 第三层：溅落“啪嗒” ——
    for (let k = 0; k < nSplat; k++) {
      const t0 = splT * (0.8 + R() * 0.4) + R() * (L - splT - 0.12), a = 0.45 + R() * 0.55, st = Math.floor(t0 * sr), n = Math.min(len - st, Math.floor(sr * (0.03 + R() * 0.04)));
      const tmp = new Float32Array(n); for (let j = 0; j < n; j++) tmp[j] = (R() * 2 - 1) * Math.exp(-j / (sr * 0.008));
      grains(tmp, 0, n, t => 6000 * Math.exp(-t / 0.01), () => 0.7);   // 一簇里有好几下细小的湿拍
      run(tmp, bp(900 + R() * 900, 0.8), 0, n);
      for (let j = 0; j < n; j++) spl[st + j] += a * tmp[j];
    }
    const norm = x => { let p = 0; for (let i = 0; i < len; i++) p = Math.max(p, Math.abs(x[i])); return p || 1; };
    const gW = 0.9 / norm(wet), gS = 0.8 / norm(spr), gP = 0.4 / norm(spl);
    const buf = c.createBuffer(1, len, sr), o = buf.getChannelData(0), fade = Math.floor(sr * 0.02);
    for (let i = 0; i < len; i++) o[i] = Math.tanh((wet[i] * gW + spr[i] * gS + spl[i] * gP) * 1.15);
    const pk = norm(o); for (let i = 0; i < len; i++) o[i] *= (0.95 / pk) * (i > len - fade ? (len - i) / fade : 1);
    return buf;
  },
  // 打击音效：三层合成，开声音时逐个采样生成几种，每次随机挑一个（只是声音，不碰对战状态）
  //   第一层 低频重击：音高快速往下掉的低音“咚”，加一点失真让手机小喇叭也听得出分量，前面带一下短促的“啪”做起音
  //   第二层 中频碎裂：一串由密到疏的碎响颗粒，敲响几个中频共鸣，像骨肉被砸实、东西被压碎的“咔啦”
  //   第三层 高频风声：拳风 / 气流被打散的“唰”，滤波器从高往低扫，尾巴比前两层略长
  // 四档（轻 / 中 / 重 / 爆）用同一套做法，越重越低、越长、碎响越多，风声越宽
  IMPACT: {
    //        长度  低音起→落(Hz)  低音衰减 失真 低层  碎响数 碎裂衰减 中层  风声衰减 风声起→落(Hz) 高层
    hit:   [0.26, 180, 65, 0.05, 1.6, 0.9, 4, 0.028, 0.6, 0.055, 8000, 3400, 0.6],
    hitM:  [0.34, 160, 56, 0.08, 2.0, 1.0, 7, 0.04, 0.7, 0.075, 7500, 2800, 0.7],
    heavy: [0.55, 140, 48, 0.13, 2.6, 1.0, 12, 0.065, 0.8, 0.11, 7000, 2400, 0.8],
    crush: [0.9, 120, 40, 0.22, 3.2, 1.0, 22, 0.11, 0.9, 0.17, 6500, 1800, 0.85]
  },
  makeImpact(tier) {
    const [L, f0, f1, lowT, drive, lowA, nG, midT, midA, airT, a0, a1, airA] = this.IMPACT[tier];
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * L), R = Math.random, TWO = Math.PI * 2;
    const low = new Float32Array(len), mid = new Float32Array(len), air = new Float32Array(len), d = new Float32Array(len);
    // —— 第一层：低频重击 ——
    let ph = 0; const fa = f0 * (0.94 + R() * 0.12), fb = f1 * (0.94 + R() * 0.12);
    for (let i = 0; i < len; i++) {
      const t = i / sr, f = fb + (fa - fb) * Math.exp(-t / 0.03); ph += TWO * f / sr;
      const env = Math.min(1, t / 0.0015) * Math.exp(-t / lowT);
      const body = Math.sin(ph) + 0.35 * Math.sin(ph * 2.02) * Math.exp(-t / 0.02);   // 二次谐波只在开头，像皮肉被砸的“嘭”
      low[i] = Math.tanh(drive * body * env) / Math.tanh(drive);
    }
    // 起音：2 毫秒的低通噪声“啪”
    let lp = 0; const cl = Math.floor(sr * 0.006);
    for (let i = 0; i < cl; i++) { lp += ((R() * 2 - 1) - lp) * 0.35; low[i] += lp * 1.6 * Math.exp(-i / (sr * 0.0018)); }
    // —— 第二层：中频碎裂 ——
    const ex = new Float32Array(len); let t = 0;
    for (let k = 0; k < nG; k++) {
      const a = (k === 0 ? 1 : (0.85 - k / nG * 0.6) * (0.4 + R() * 0.6)), tau = (k === 0 ? 0.004 : 0.0006 + R() * 0.0018) * sr;
      const s0 = Math.floor(t * sr), n = Math.min(len - s0, Math.floor(tau * 6));
      for (let j = 0; j < n; j++) ex[s0 + j] += a * (R() * 2 - 1) * Math.exp(-j / tau);
      t += 0.002 + R() * R() * midT * 0.9;   // 越往后越稀
    }
    // 底下一层持续的碎渣声（带通噪声），跟着碎裂衰减
    for (let i = 0; i < len; i++) ex[i] += (R() * 2 - 1) * 0.22 * Math.min(1, i / (sr * 0.002)) * Math.exp(-i / (sr * midT));
    // 几个中频共鸣（二阶谐振器）：骨肉 / 硬物被压碎的“咔啦”
    const modes = [[520, 0.018, 0.9], [880, 0.014, 1], [1350, 0.011, 0.8], [2100, 0.008, 0.55], [3000, 0.006, 0.35]];
    for (const [m, mt, mg] of modes) {
      const f = m * (0.85 + R() * 0.3), tau = mt * (0.8 + R() * 0.5), r = Math.exp(-1 / (tau * sr)), w = TWO * f / sr, b1 = 2 * r * Math.cos(w), b2 = -r * r, g = (1 - r) * 4 * mg;
      let y1 = 0, y2 = 0; for (let i = 0; i < len; i++) { const y = b1 * y1 + b2 * y2 + g * ex[i]; y2 = y1; y1 = y; mid[i] += y; }
    }
    let hp = 0; for (let i = 0; i < len; i++) { const x = ex[i] - hp; hp += x * 0.06; mid[i] += x * 0.35; }   // 留一点直达的噼啪，碎得更清楚
    for (let i = 0; i < len; i++) mid[i] = Math.tanh(mid[i] * 1.8);
    // —— 第三层：高频风声 ——
    // 白噪声过一个状态变量带通，中心频率从高往低扫；起音 4 毫秒，尾巴最长
    let lo = 0, bp = 0, sm = 0; const q = 0.45;
    for (let i = 0; i < len; i++) {
      const tt = i / sr, fc = a1 + (a0 - a1) * Math.exp(-tt / (airT * 0.6)), F = 2 * Math.sin(Math.PI * Math.min(fc, sr * 0.22) / sr);
      const x = R() * 2 - 1; lo += F * bp; const hi = x - lo - q * bp; bp += F * hi;
      const env = Math.min(1, tt / 0.004) * Math.exp(-tt / airT) * (1 + 0.25 * Math.sin(TWO * 23 * tt + R() * 0.3));   // 一点起伏，像气流
      sm += (bp * 0.85 + hi * 0.15 - sm) * 0.55;   // 去掉最刺耳的嘶嘶声，只留“唰”
      air[i] = sm * env;
    }
    // —— 三层合一：各自定好响度再相加，最后整体归一 ——
    const norm = x => { let p = 0; for (let i = 0; i < len; i++) p = Math.max(p, Math.abs(x[i])); return p || 1; };
    const gL = lowA / norm(low), gM = midA / norm(mid), gA = airA / norm(air);
    for (let i = 0; i < len; i++) d[i] = Math.tanh((low[i] * gL + mid[i] * gM + air[i] * gA) * 1.1);
    const buf = c.createBuffer(1, len, sr), o = buf.getChannelData(0), pk = norm(d), fade = Math.floor(sr * 0.015);
    for (let i = 0; i < len; i++) o[i] = d[i] * (0.95 / pk) * (i > len - fade ? (len - i) / fade : 1);
    return buf;
  },
  // 骨头碎裂声：逐个采样合成，开声音时生成几种，每次随机挑一个（只是声音，不碰对战状态）
  // 组成：一下尖锐的主断裂（大的是“咔-嚓”两响）→ 骨头像干木头一样的“咔”共鸣 → 一串越来越小的碎裂噼啪 → 底下的闷响和骨渣摩擦声
  makeBone(big) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * (big ? 0.45 : 0.32)), buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0), R = Math.random, TWO = Math.PI * 2;
    const ev = [[0, 1, 0.0035]];
    if (big) ev.push([0.014 + R() * 0.012, 0.85, 0.003]);
    const n = big ? 11 + ((R() * 6) | 0) : 5 + ((R() * 4) | 0); let t = big ? 0.03 : 0.012;
    for (let i = 0; i < n; i++) { t += 0.003 + R() * R() * (big ? 0.017 : 0.012); ev.push([t, (0.62 - i / n * 0.45) * (0.45 + R() * 0.55), 0.0005 + R() * 0.0012]); }   // 碎裂集中在断裂后 0.1 秒内，越来越小
    // 激励：每个事件一小段迅速衰减的噪声
    const e = new Float32Array(len);
    for (const [t0, a, tau] of ev) { const s0 = Math.floor(t0 * sr), T = tau * sr, L = Math.min(len - s0, Math.floor(T * 6)); for (let k = 0; k < L; k++) e[s0 + k] += a * (R() * 2 - 1) * Math.exp(-k / T); }
    // 直接的“噼啪”：激励的高频部分
    let prev = 0; for (let i = 0; i < len; i++) { d[i] = (e[i] - prev) * 0.8; prev = e[i]; }
    // 骨头的硬质共鸣：几个短促的谐振（二阶谐振器），被每一下噼啪敲响
    const modes = [[850, 0.013], [1450, 0.01], [2300, 0.007], [3500, 0.005]];
    for (const [f0, tau0] of modes) {
      const f = f0 * (0.85 + R() * 0.3), tau = tau0 * (0.8 + R() * 0.5), r = Math.exp(-1 / (tau * sr)), w = TWO * f / sr, a1 = 2 * r * Math.cos(w), a2 = -r * r, g = (1 - r) * 5;
      let y1 = 0, y2 = 0; for (let i = 0; i < len; i++) { const y = a1 * y1 + a2 * y2 + g * e[i]; y2 = y1; y1 = y; d[i] += y; }
    }
    // 闷响（骨头连着肉）+ 骨渣摩擦（低通噪声，跟着碎裂那段走）
    let ph = 0, lp = 0; const endT = t + 0.04;
    for (let i = 0; i < len; i++) {
      const tt = i / sr; ph += TWO * (65 + 120 * Math.exp(-tt / 0.02)) / sr; d[i] += (big ? 0.55 : 0.4) * Math.sin(ph) * Math.exp(-tt / (big ? 0.05 : 0.035));
      lp += ((R() * 2 - 1) - lp) * 0.12; const env = tt < endT ? Math.min(1, tt / 0.006) * (1 - tt / endT) : 0; d[i] += lp * env * (big ? 0.55 : 0.35);
    }
    let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i]));
    const fade = Math.floor(sr * 0.012); for (let i = 0; i < len; i++) d[i] *= (0.95 / (pk || 1)) * (i > len - fade ? (len - i) / fade : 1);
    return buf;
  },
  buf(name, vol, delay = 0, r0 = 0.88, r1 = 1.12) {
    const L = typeof name === 'string' ? this[name] : name; if (!L || !L.length) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = L[(Math.random() * L.length) | 0];
    s.playbackRate.value = rnd(r0, r1); g.gain.value = vol; s.connect(g); g.connect(this.sfx); s.start(c.currentTime + delay);
  },
  // 奥义音效单独走一条线：不跟着语音压低，也不和别的音效挤在同一个压缩器里；一响就把别的声音往下按一把（音乐不按，它在奥义时本来就轻一点），这一下才显得重
  ult(L, v) {
    if (!L || !L.length) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), o = Object.assign({ v: 1, r: 1, duck: 0 }, v);
    if (!this.ultBus) { this.ultBus = c.createGain(); this.ultBus.gain.value = 1.3 * this.volS / 0.9; try { const k = c.createDynamicsCompressor(); k.threshold.value = -2; k.knee.value = 3; k.ratio.value = 12; k.attack.value = 0.003; k.release.value = 0.09; this.ultBus.connect(k); k.connect(this.master); } catch (e) { this.ultBus.connect(this.master); } }
    s.buffer = L[(Math.random() * L.length) | 0]; s.playbackRate.value = o.r; g.gain.value = o.v; s.connect(g); g.connect(this.ultBus); s.start(t);
    // 重击一响，前面还没放完的尾巴全部让开：这一下前面是干净的
    if (o.solo) for (const [q, w] of this.ultOn || []) { try { q.gain.cancelScheduledValues(t); q.gain.setValueAtTime(q.gain.value, t); q.gain.linearRampToValueAtTime(0, t + (o.cut || 0.012)); w.stop(t + (o.cut || 0.012) + 0.02); } catch (e) { /* ignore */ } }
    if (!o.bed) this.ultOn = (o.solo ? [] : (this.ultOn || []).slice(-6)).concat([[g, s]]);   // bed：从头垫到尾的风雷声，谁都不切它
    if (o.duck) for (let [n, lo, hi] of [[this.sfx, 0.45, this.volS], [this.hitBus, 0.45, this.volS]]) { if (!n) continue; n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); lo *= hi; n.gain.linearRampToValueAtTime(lo, t + (o.dr || 0.02)); n.gain.setValueAtTime(lo, t + o.duck); this.duckEnd(n.gain, hi, t + o.duck, 0.7); }
  },
  // 奥义里的细节：走自己的一条线，主声音（ult）那条一点不碰。d 晚几秒出声；y = 主声音正好在这一刻响：这条线马上让到 0，停 y[0] 秒，再用 y[1] 秒回来
  det(L, v) {
    if (!L || !L.length) return; const c = this.ctx, t = c.currentTime, b = L[0], o = v || {}, V = this.volS / 0.9;
    if (!this.detBus) { this.detBus = c.createGain(); this.detBus.gain.value = V; this.detBus.connect(this.master); }
    if (o.c) this.detCut(o.o); if (o.y) this.detHold(o.y);
    // mp3 开头有一小段编码留下的空白（约 0.025 秒），从真正出声的地方放起，心跳才和画面同一格
    if (b.lag === undefined) { const x = b.getChannelData(0); let p = 0, i = 0; for (const q of x) p = Math.max(p, Math.abs(q)); while (i < x.length && Math.abs(x[i]) < p * 0.01) i++; b.lag = clamp(i / b.sampleRate - 0.001, 0, 0.04); }
    const s = c.createBufferSource(); s.buffer = b;
    if (o.o === undefined) s.connect(this.detBus);
    else { const g = c.createGain(), Q = this.detOn[o.o] = (this.detOn[o.o] || []).filter(q => q.e > t); s.connect(g); g.connect(this.detBus); Q.push({ s, g, e: t + (o.d || 0) + b.duration }); }   // 记着是谁的：招式被打断时好收掉
    s.start(t + (o.d || 0), b.lag);
  },
  // 细节让路：一下子让到没有，y[0] 秒后用 y[1] 秒回来
  detHold(y) { if (!this.detBus) return; const g = this.detBus.gain, t = this.ctx.currentTime, V = this.volS / 0.9; g.cancelScheduledValues(t); g.setValueAtTime(V, t); g.linearRampToValueAtTime(0, t + 0.002); g.setValueAtTime(0, t + y[0]); g.linearRampToValueAtTime(V, t + y[0] + y[1]); },
  // 收掉这个人还在响、还没响的技能细节（被打断、接了下一招）：0.05 秒淡掉，不会“啪”地断
  detOn: {},
  detCut(o) { const t = this.ctx.currentTime; for (const { s, g, e } of this.detOn[o] || []) if (e > t) { g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + 0.05); s.stop(t + 0.06); } this.detOn[o] = []; },
  // 打击加厚的那一层：走自己的一条线，不进打击声的压缩器（进去的话轻重又被压成一样响）；原来的打击声照旧
  hit(k, v = 1) { this.punch(this.atkS['hit_' + k], v, rnd(0.96, 1.04)); },
  // K.O. 声：同一条线，另外把别的打击声压低 d 秒，这一下前面是干净的（音乐不动，不会突然断）
  ko(k, v, d) {
    this.punch(this.atkS['ko_' + k], v, 1, true); if (!d) return; const t = this.ctx.currentTime;
    for (const n of [this.sfx, this.hitBus]) if (n) { const g = n.gain, lo = 0.5 * this.volS; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(lo, t + 0.03); g.setValueAtTime(lo, t + d); this.duckEnd(g, this.volS, t + d, 0.5); }
  },
  // 压低的声音慢慢回来；第三个人还没说完，就先回到“给他让着”的音量，等他说完再回满（不然他说到一半，别的声音忽然又冲上来）
  duckEnd(q, hi, t, up) { const H = this.vHold; if (H && H.end > t + up) { q.linearRampToValueAtTime(H.lo, t + up); q.setValueAtTime(H.lo, H.end); t = H.end; up = 0.9; } q.linearRampToValueAtTime(hi, t + up); },
  // 胜 / 负的音乐声进来：K.O. 没放完的尾巴 0.6 秒内让到三成，不和它叠成一团
  koTail() { const n = this.koBus, t = this.ctx.currentTime; if (!n) return; const g = n.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.3 * this.volS, t + 0.6); g.setValueAtTime(0.3 * this.volS, t + 2.5); g.linearRampToValueAtTime(this.volS, t + 3); },
  punch(L, v, r, ko) { if (!L || !L.length) return;
    const c = this.ctx, b = L[(Math.random() * L.length) | 0], s = c.createBufferSource(), g = c.createGain();
    if (!this.koBus) { this.koBus = c.createGain(); this.koBus.gain.value = this.volS; this.koBus.connect(this.master); }
    if (!this.hitBus) { this.hitBus = c.createGain(); this.hitBus.gain.value = this.volS; this.hitBus.connect(this.master); }
    if (b.lag === undefined) { const x = b.getChannelData(0); let p = 0, i = 0; for (const q of x) p = Math.max(p, Math.abs(q)); while (i < x.length && Math.abs(x[i]) < p * 0.06) i++; b.lag = Math.min(0.06, Math.max(0, i / b.sampleRate - 0.001)); }   // mp3 开头的空白跳过，这一下才和画面、和原来的打击声对齐
    s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g); g.connect(ko ? this.koBus : this.hitBus); s.start(c.currentTime, b.lag);
  },
  // 系统音效：录好就是最终的响度，走自己的一条线，不和打击声挤在同一个压缩器里。off：从第几秒开始放（按下去要马上有声的，跳过前面吸气的那一段）
  ui(k, o = {}) {
    const L = this.atkS['ui_' + k], w = o.w || 0;
    if (!L || !L.length) { if (w < 6) setTimeout(() => this.ui(k, Object.assign({}, o, { w: w + 1 })), 60); return; }   // 第一次点屏幕时声音还没解码好：稍等一下再响
    // mp3 开头有的浏览器会留二三十毫秒空白：用「点菜单」那一声量出来，每个都跳过，按下去马上有声
    if (this.uiLag === undefined) { const S = this.atkS.ui_select[0]; if (S) { const x = S.getChannelData(0); let p = 0, i = 0; for (const v of x) p = Math.max(p, Math.abs(v)); while (i < x.length && Math.abs(x[i]) < p * 0.08) i++; this.uiLag = Math.min(0.06, Math.max(0, i / S.sampleRate - 0.001)); } }
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
    if (!this.uiBus) { this.uiBus = c.createGain(); this.uiBus.gain.value = this.volS / 0.9 / 0.7; this.uiBus.connect(this.master); }
    s.buffer = L[0]; s.playbackRate.value = o.r || 1; g.gain.value = o.v || 1; s.connect(g); g.connect(this.uiBus); s.start(c.currentTime, (o.off || 0) + (this.uiLag || 0));
  },
  resume() { try { if (this.ctx && this.ctx.state === 'suspended') { const r = this.ctx.resume(); if (r && r.catch) r.catch(() => {}); } } catch (e) { /* ignore */ } },
  o(type, f0, f1, dur, vol, delay = 0, dest) {
    const c = this.ctx, t = c.currentTime + Math.max(0, delay);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.03);
  },
  n(dur, vol, ft, f0, f1, delay = 0, q = 0.8, dest) {
    const c = this.ctx, t = c.currentTime + Math.max(0, delay);
    const s = c.createBufferSource(); s.buffer = this.nb;
    const f = c.createBiquadFilter(); f.type = ft; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  },
  // 角色语音：真人录音（VOICE 里的 mp3），第一次开声音时解码好。只出声，不碰对战状态
  vbuf: {},
  loadVoice() {
    if (this.vLoaded || !this.ctx || typeof VOICE !== 'object' || !VOICE) return; this.vLoaded = true;
    for (const k in VOICE) {
      try {
        const bin = atob(VOICE[k].split(',')[1]), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const ok = b => { this.vbuf[k] = b; }, pr = this.ctx.decodeAudioData(u8.buffer, ok, () => {});
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) { /* ignore */ }
    }
  },
  // 平A / 技能的属性音效：真实录音的 mp3，开声音时解码进 atkS（解码失败的那份就不响）
  loadAtk() {
    if (this.aLoaded || !this.ctx || typeof SFX_ATK !== 'object' || !SFX_ATK) return; this.aLoaded = true;
    for (const k of [...UI_KINDS, ...ATK_KINDS, ...ULT_KINDS, ...DET_KINDS, ...SKD_KINDS, ...HIT_KINDS, ...KO_KINDS]) for (const uri of (SFX_ATK[k] || [])) {
      try {
        const bin = atob(uri.split(',')[1]), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const ok = b => { this.atkS[k].push(b); }, pr = this.ctx.decodeAudioData(u8.buffer, ok, () => {});
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) { /* ignore */ }
    }
  },
  voice(name, vol = 1.25) {
    if (FXQ.sig) FXQ.sig.push('v:' + name);
    if (FXQ.on) { FXQ.sfx.push(['v:' + name, vol]); return; }   // 和音效一起按名字对账：回滚前已经喊过的那句不会再喊一遍
    if (!this.ctx || !this.sfxOn || game.demo) return;
    this.resume(); vol *= this.volS / 0.9; if (name === 'darkUlt') vol *= 1.8;   // 这句录得轻，补到比隆帝、安皇的奥义喊声略响
    const b = this.vbuf[name], own = /^dark/.test(name), now = this.vNow;   // own：第三个人的四句，录音自己已经带了自然的头尾
    // 一次只有一个人在说话：有人正说着一整句，「oi！」不去打断他（只管牵涉到第三个人的时候，另外两个人之间照旧）
    if (now && now.end - this.ctx.currentTime > 0.12 && /Oi$/.test(name) && !/Oi$/.test(now.name) && (own || /^dark/.test(now.name))) return;
    const cross = now && now.end > this.ctx.currentTime && (own || /^dark/.test(now.name)) ? 0.11 : 0;   // 换人说话：前一句 0.13 秒圆滑收掉，后一句等它收完再开口，两个人不叠着讲
    if (this.vNow) { try { this.vNow.stop(cross ? 0.13 : 0.08); } catch (e) { /* ignore */ } this.vNow = null; }   // 上一句还没说完：fadeStop 让它 0.08 秒内淡出
    if (!b) {   // 还没解码好或解码失败：退回用 <audio> 播
      try { const a = new Audio(VOICE[name]); a.volume = Math.min(1, this.volS / 0.9); const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); this.vNow = { stop: () => a.pause() }; } catch (e) { /* ignore */ }
      return;
    }
    try {
      const c = this.ctx, t = c.currentTime + cross, s = c.createBufferSource(), g = c.createGain(), oi = /Oi$/.test(name); let d = b.duration, off = 0; s.buffer = b;
      // 「oi！」要和画面同一帧出声：录音开头有 0.13 秒空白，从真正出声的地方放起，淡入也缩短
      if (oi) { if (b.lag === undefined) { const x = b.getChannelData(0); let p = 0, i = 0; for (const q of x) p = Math.max(p, Math.abs(q)); while (i < x.length && Math.abs(x[i]) < p * 0.05) i++; b.lag = Math.max(0, i / b.sampleRate - 0.008); } off = b.lag; d -= off; if (name === 'goldOi') vol *= 1.45; }   // 安皇那句录得轻，补到和隆帝一样响
      // 音量包络：开头 0.06 秒淡入、结尾 0.25 秒淡出，不会“啪”地出现、“咔”地断掉
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (own ? 0.01 : oi ? 0.006 : 0.06));
      g.gain.setValueAtTime(vol, t + Math.max(0.07, d - (own ? 0.05 : 0.25))); g.gain.linearRampToValueAtTime(0.0001, t + d);
      s.connect(g); g.connect(this.master); s.start(t, off);
      this.vNow = { name, end: t + d - (own ? 0.2 : 0), stop: (f = 0.08) => { const n = c.currentTime, v = g.gain.value; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(v, n); if (f > 0.1) for (let i = 1; i <= 6; i++) g.gain.linearRampToValueAtTime(Math.max(0.0001, v * Math.cos(i / 6 * Math.PI / 2) ** 2), n + f * i / 6); else g.gain.linearRampToValueAtTime(0.0001, n + f); s.stop(n + f + 0.02); } };
      // 说话时把其他音效压低、音乐只轻轻让一点，免得盖住人声：0.15 秒慢慢压下去，说完 0.8 秒慢慢回来（不再一下子掉没）
      // 第三个人的：慢一点压；赢了那句和胜利的音乐声一起出来，音乐声也让一让。声音收尾时别的声音就开始回来，人声像在场里喊的，不会前后各断一下
      if (own) {
        const big = name === 'darkUlt', dk = big ? 0.32 : 0.55;   // 放奥义喊的那句：整个场子让给他，别的声音压得更低，照样慢慢让开、慢慢回来
        this.vHold = { end: t + d - 0.25, lo: dk * this.volS };
        for (const [node, lo, hi, up] of [[this.mus, big ? 0.4 : 0.8, this.volM, 1.2], [this.sfx, dk, this.volS, 0.9], [this.hitBus, big ? 0.32 : oi ? 0.52 : 0.6, this.volS, 0.9], [this.koBus, /Win$/.test(name) ? 0.3 : big ? 0.32 : 0.5, this.volS, 0.9], [/Win$/.test(name) ? this.uiBus : null, 0.42, this.volS / 0.9 / 0.7, 1.2]]) { if (!node) continue; const q = node.gain, e = t + Math.max(0.3, d - 0.3), n = c.currentTime, v = q.value; q.cancelScheduledValues(n); q.setValueAtTime(v, n); q.linearRampToValueAtTime(lo * hi, t + (oi ? 0.12 : 0.22)); q.setValueAtTime(lo * hi, e); q.linearRampToValueAtTime(hi, e + up); }
      } else for (let [node, lo, hi] of [[this.mus, 0.8, this.volM], [this.sfx, oi ? 0.5 : 0.6, this.volS], [this.hitBus, oi ? 0.4 : 0.7, this.volS], [this.koBus, 0.4, this.volS]]) { if (!node) continue;
        lo *= hi;
        { const n = c.currentTime, v = node.gain.value; node.gain.cancelScheduledValues(n); node.gain.setValueAtTime(v, n); } node.gain.linearRampToValueAtTime(lo, t + (node === this.mus ? 0.4 : oi ? 0.07 : 0.15));
        node.gain.setValueAtTime(lo, t + Math.max(0.42, d - 0.2)); node.gain.linearRampToValueAtTime(hi, t + Math.max(0.5, d) + (node === this.mus ? 1.2 : 0.6));
      }
    } catch (e) { /* ignore */ }
  },
  play(name, v) {
    if (FXQ.sig) FXQ.sig.push(name);
    if (FXQ.on) { FXQ.sfx.push([name, v]); return; }
    if (!this.ctx || !this.sfxOn || game.demo) return;
    const S = SOUNDS[name];
    if (S) try { S(this, v); } catch (e) { /* ignore */ }
  },
  startMusic() {
    if (!this.ctx || this.playing) return;
    this.playing = true;
    this.timer = setInterval(() => this.sched(), 50);
  },
  stopMusic() { this.playing = false; clearInterval(this.timer); },
  // sched（背景音乐）在 01b_music.js
};
const SOUNDS = {
  swing: a => a.n(0.11, 0.22, 'bandpass', 900, 3200, 0, 1.2),
  // 打击音效：三层合一（低频重击 + 中频碎裂 + 高频风声，见 AU.makeImpact），轻 / 中 / 重 / 爆四档；每次随机挑一种、音高偏一点，连着打不会像复读机
  hit: a => a.buf(a.impS.hit, 0.6, 0, 0.94, 1.08),
  hitM: a => a.buf(a.impS.hitM, 0.7, 0, 0.94, 1.06),
  heavy: a => a.buf(a.impS.heavy, 0.8, 0, 0.95, 1.05),
  crush: a => { a.buf(a.impS.crush, 0.9, 0, 0.96, 1.04); a.o('sine', 52, 30, 0.6, 0.35, 0.01); },   // 爆击再垫一层很低的余震
  // 加厚的那一层（见 AU.hit）：中 / 重 / 爆；隆帝第六下打中、打倒后落地
  thM: a => a.hit('m', 0.9), thH: a => a.hit('h'), thX: a => a.hit('x'), n6hit: a => a.hit('r'), n6down: a => a.hit('d'),
  // 肉响：低频闷击 + 皮肉拍击的“啪”
  flesh: a => { const p = rnd(0.85, 1.15); a.o('sine', 115 * p, 42, 0.11, 0.5); a.n(0.08, 0.55, 'lowpass', 900 * p, 150, 0, 1); a.n(0.03, 0.4, 'bandpass', 1500 * p, 900, 0, 1.4); },
  // 喷血：湿击“噗嗤” + 喷射“嘶——” + 溅落“啪嗒”三层（见 AU.makeBlood），中击 / 重击 / 爆击三档；比打击声晚 25 毫秒，音量比打击声小一点点，听得出见血但不抢打击声
  blood: a => a.buf(a.bloodS.blood, 0.22, 0.025, 0.92, 1.08),
  bloodL: a => a.buf(a.bloodS.bloodL, 0.28, 0.025, 0.93, 1.07),
  bloodX: a => a.buf(a.bloodS.bloodX, 0.3, 0.025, 0.94, 1.06),
  // 骨头碎裂：重击“咔嚓”，奥义 / KO / 超重击是更长的一串碎裂
  // 晚 15～20 毫秒再响，和打击的闷响错开，“咔嚓”才听得清
  bone: a => a.buf('boneS', 1.3, 0.015),
  boneL: a => a.buf('boneL', 1.5, 0.02),
  thump: a => { a.o('sine', 130 * rnd(0.9, 1.1), 50, 0.1, 0.35); a.n(0.07, 0.35, 'lowpass', 1200, 300); },
  // 连击递进：连得越多这一声越高越亮（3 连起，到 12 连封顶）
  combo: (a, n) => { const k = Math.min(12, n || 3) - 3, f = 660 * Math.pow(2, k / 12 * 1.5); a.o('triangle', f, f * 1.02, 0.09, 0.07 + k * 0.006); a.o('sine', f * 2, f * 2, 0.06, 0.035, 0.015); },
  counter: a => a.ui('counter', { v: 0.92, off: 0.09, r: rnd(0.97, 1.03) }),
  cancel: (a, n) => { const f = n >= 3 ? 1.5 : n === 2 ? 1.25 : 1; a.n(0.12, 0.45, 'bandpass', 1500 * f, 6000, 0, 1.6); a.o('triangle', 1250 * f, 2400 * f, 0.1, 0.1); a.o('sine', 2500 * f, 2500 * f, 0.18, 0.05, 0.04); },
  block: a => a.ui('block', { r: rnd(0.93, 1.08) }),
  blockH: a => a.ui('blockH', { r: rnd(0.96, 1.04) }),
  gbreak: a => { a.ui('blockH', { r: 0.78, v: 1.05 }); a.ui('counter', { v: 0.6, off: 0.09, r: 0.72 }); a.buf('boneS', 0.8, 0.02); },   // 破防：重防那一声压低，再碎开
  slam: a => { a.n(0.22, 0.7, 'lowpass', 900, 120); a.o('sine', 95, 35, 0.28, 0.6); a.n(0.3, 0.2, 'bandpass', 600, 200, 0.05, 0.8); },
  wall: a => { a.n(0.2, 0.6, 'bandpass', 500, 180, 0, 1.2); a.o('square', 75, 40, 0.2, 0.15); a.n(0.05, 0.5, 'highpass', 2500, 2500, 0.01); },
  jump: a => a.o('square', 260, 620, 0.1, 0.06),
  // 跳跃 / 落地（见 synthJump）：隆帝是火焰“呼——”地燃起 + 噼啪，安皇是放电“啪嚓” + 电弧滋滋声
  jumpred: a => a.buf(a.jmpS.redjump, 0.42, 0, 0.95, 1.05), airred: a => a.buf(a.jmpS.redair, 0.4, 0, 0.95, 1.05), landred: a => a.buf(a.jmpS.redland, 0.34, 0, 0.95, 1.05),
  jumpgold: a => a.buf(a.jmpS.goldjump, 0.38, 0, 0.95, 1.05), airgold: a => a.buf(a.jmpS.goldair, 0.36, 0, 0.95, 1.05), landgold: a => a.buf(a.jmpS.goldland, 0.3, 0, 0.95, 1.05),
  jumpdark: a => a.buf(a.atkS.dJ, 0.42, 0, 0.95, 1.05), airdark: a => a.buf(a.atkS.dA, 0.4, 0, 0.95, 1.05), landdark: a => a.buf(a.atkS.dL, 0.36, 0, 0.95, 1.05),
  // 平A / 技能的属性音效（真实录音，见 loadAtk）：垫在原来的挥拳 / 打击声上面一层，火是隆帝、电是安皇；出招时由 ELEM_SFX 触发，打中时 el_rx / el_gx
  ...Object.fromEntries(ULT_KINDS.map(k => [k, (a, v) => a.ult(a.atkS[k], v)])),
  ...Object.fromEntries([...DET_KINDS, ...SKD_KINDS].map(k => [k, (a, v) => a.det(a.atkS[k], v)])),
  dt_hold: a => a.detHold([0.05, 0.04]), dt_cut: (a, v) => a.detCut(v.o),
  ...Object.fromEntries(ATK_KINDS.map(k => [`el_${k}`, a => a.buf(a.atkS[k], ATK_VOL[k] || 0.32, 0, 0.94, 1.06)])),
  drumB: a => SOUNDS.el_wo(a), bellB: a => SOUNDS.el_wn(a),   // 看破成功的大鼓、金钟被打响
  sdive: a => SOUNDS.el_ga(a), sfin: a => SOUNDS.el_gf(a), sbite: a => SOUNDS.el_gq(a), stoss: a => SOUNDS.el_gt(a),   // 雷鲨
  qnset: () => {}, qnsnap: () => {},   // 千刃：影刀一把把定住、响指（声音都在属性音效 dw / dn 里）
  dash: a => a.n(0.18, 0.3, 'bandpass', 700, 2600, 0, 1.5),
  land: a => a.n(0.08, 0.22, 'lowpass', 600, 200),
  fire: a => { a.n(0.5, 0.45, 'lowpass', 700, 2600, 0, 0.7); a.o('sawtooth', 90, 45, 0.45, 0.12); },
  throw: a => { a.n(0.12, 0.25, 'bandpass', 1200, 3000, 0, 1); a.o('sine', 500, 900, 0.1, 0.08); },
  splat: a => { a.n(0.22, 0.6, 'lowpass', 900, 250); a.o('sine', 300, 80, 0.15, 0.25); },
  flick: a => { a.o('sine', 3300, 3150, 0.16, 0.035); a.o('sine', 4950, 4900, 0.1, 0.016, 0.01); },   // 耍刀收住：很轻的一声金属
  minearm: a => { a.o('sine', 1900, 1500, 0.07, 0.07); a.n(0.32, 0.2, 'lowpass', 500, 2200, 0, 0.8); },   // 火雷烧热了：轻轻一声
  ting: a => { a.o('sine', 2600, 2600, 0.35, 0.16); a.o('sine', 3900, 3900, 0.25, 0.08, 0.03); },
  shutter: a => { a.n(0.035, 0.6, 'highpass', 3500, 3500); a.n(0.05, 0.45, 'highpass', 2500, 2500, 0.07); a.o('sine', 1760, 1760, 0.12, 0.07, 0.12); },
  thunder: a => { a.n(0.9, 0.85, 'lowpass', 3500, 180); a.o('sawtooth', 70, 30, 0.7, 0.25); a.n(0.15, 0.5, 'highpass', 2000, 2000); },
  zap: a => { for (let i = 0; i < 4; i++) a.o('square', rnd(400, 1400), rnd(200, 900), 0.04, 0.07, i * 0.035); },
  whip: a => { a.n(0.13, 0.45, 'bandpass', 1800, 6500, 0, 2); a.o('sawtooth', 300, 2200, 0.08, 0.07); },
  crack: a => { a.n(0.06, 0.7, 'highpass', 2500, 2500); a.o('square', 1600, 300, 0.05, 0.15); },
  moo: a => {
    const c = a.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(170, t); o.frequency.linearRampToValueAtTime(205, t + 0.25); o.frequency.linearRampToValueAtTime(128, t + 0.95);
    const lfo = c.createOscillator(); lfo.frequency.value = 6; const lg = c.createGain(); lg.gain.value = 6; lfo.connect(lg); lg.connect(o.frequency);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 3;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.08);
    g.gain.setValueAtTime(0.35, t + 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    o.connect(f); f.connect(g); g.connect(a.sfx); o.start(t); lfo.start(t); o.stop(t + 1.1); lfo.stop(t + 1.1);
  },
  poof: a => { a.n(0.3, 0.45, 'lowpass', 1600, 250); a.o('sine', 600, 200, 0.15, 0.1); },
  teleport: a => { a.o('sine', 300, 2600, 0.14, 0.14); SOUNDS.zap(a); },
  cutin: a => { a.n(0.6, 0.35, 'bandpass', 300, 4200, 0, 1.2); a.o('sawtooth', 110, 110, 0.7, 0.12); a.o('sawtooth', 165, 165, 0.7, 0.09); a.o('sine', 55, 55, 0.8, 0.4); },
  // K.O. 三段，跟着画面走（见 game.onKO）：kohit_ 致命一击 → kogo_ 停顿放开 → koland_ 人砸到地上；后面是赢的人。奥义打死的只在受击画面出来时放 koland_
  ...Object.fromEntries(['red', 'gold', 'dark'].flatMap(c => [[`kohit_${c}`, a => a.ko(c + '_hit', 1.1, 0.3)], [`kogo_${c}`, a => a.ko(c + '_go', 1.35, 0.5)], [`koland_${c}`, a => a.ko(c + '_land', 1.2, 0.9)]])),
  select: a => a.ui('select', { r: rnd(0.98, 1.03) }),
  back: a => a.ui('back'), ok: a => a.ui('ok', { off: 0.12 }), vs: a => a.ui('vs', { off: 0.1, v: 0.92 }),   // vs / fight 前面有一段“吸”，提前放，砸下来那一下正好对上画面
  deny: a => { a.ui('back', { r: 1.25, v: 0.9 }); setTimeout(() => a.ui('back', { r: 1.05, v: 0.9 }), 85); },
  round: a => a.ui('round'),
  fight: a => a.ui('fight', { v: 0.88 }),
  charge: a => { a.o('sawtooth', 120, 600, 0.5, 0.08); a.n(0.5, 0.2, 'bandpass', 400, 3000, 0, 3); },
  dragon: a => { a.n(1.2, 0.6, 'lowpass', 400, 1800, 0, 0.8); a.o('sawtooth', 80, 40, 1.2, 0.25); a.o('sawtooth', 120, 60, 1.0, 0.15, 0.1); },
  parry: a => a.ui('parry', { r: rnd(0.98, 1.02) }),
  emote: a => { a.o('triangle', 660, 990, 0.1, 0.09); a.o('sine', 990, 1320, 0.14, 0.07, 0.07); },   // 发表情：轻轻两声上扬
  para: a => { a.o('sawtooth', 70, 60, 0.5, 0.16); for (let i = 0; i < 6; i++) a.o('square', rnd(800, 2400), rnd(300, 900), 0.03, 0.06, i * 0.06); },
  win: a => { a.koTail(); a.ui('win'); },
  lose: a => { a.koTail(); a.ui('lose'); }
};
// 出招过程中（招式的 start / run 里）谁在放音效：用来按招式垫一层属性音效（ELEM_SFX 在 03_combat.js）。只读对战状态，只出声
let SFX_F = null;
function sfx(n) {
  AU.play(n);
  const F = SFX_F; if (!F || !F.actName || typeof ELEM_SFX !== 'object') return;
  const key = F.actName.startsWith(F.id + '_') ? F.actName : F.id + '_' + F.actName, E = ELEM_SFX[key];
  if (E && E[n]) AU.play('el_' + E[n]);
}

// ================= 输入 =================
class Input {
  constructor() { this.left = false; this.right = false; this.down = false; this.dn = false; this.buf = []; this.emo = 0; }   // emo：这一方刚发的表情编号（0 = 没发）
  // d：按下技能键那一刻防御键是不是按着。打中的停顿里按键要等停顿完才读，那时防御键可能已经松开了，照按下那一刻算，不会出错招
  press(a) { this.buf.push({ a, t: FRAME, d: this.down }); if (this.buf.length > 12) this.buf.shift(); }
  take(a) { const i = this.buf.findIndex(b => b.a === a); if (i < 0) return false; this.dn = this.buf[i].d || this.down; this.buf.splice(i, 1); return true; }   // dn：刚取出的这个键算不算“防御＋”
  isD(a) { const b = this.buf.find(b => b.a === a); return !!(b && b.d) || this.down; }   // 还没取出来，先看这个键算不算“防御＋”
  lateDown(dn) { for (const b of this.buf) if (b.a[0] === 's') { b.n = (b.n || 0) + 1; if (dn && b.n <= CHAIN.slip) b.d = true; } }
  prune() { if (this.buf.length) this.buf = this.buf.filter(b => FRAME - b.t <= 8); }
  clear() { this.left = this.right = this.down = false; this.buf.length = 0; this.emo = 0; }
}
const KB = { left: false, right: false, down: false };
const TOUCH = { left: false, right: false, down: false };
const P1IN = new Input();
const NOIN = new Input();
// 联机：每帧输入压成一个数字（按住的方向 + 这一帧新按下的键）
const NIN = [new Input(), new Input()];
const ULT_COST = 75;   // 放奥义要多少气（气条上限还是 100，多出来的气放完奥义后保留）
// 奥义打空（整招没碰到人：被跳开、对手无敌、用替身逃掉都算），剩下的气最多留 keep 点，本来就更少的不补。三个人一样
const ULT_RULE = { keep: 10 };
const ULT_DMG = 0.92;   // 奥义伤害倍率（原来八折，用户要求再提高 15%：0.8 × 1.15）
const ULT_EN_DEF = 0.5;   // 被奥义打中时，挨打方涨的气 ×0.5（防止对面接着放奥义）
const IBITS = { left: 1, right: 2, down: 4, jump: 8, atk: 16, dash: 32, s1: 64, s2: 128, s3: 256, ult: 512 };
const EMO_SHIFT = 10, EMO_MAX = 31;   // 按键码第 10～14 位是表情编号（见 07c_emote.js）。最大的码 32767，三位 36 进制（46655）装得下
const PRESS_KEYS = ['jump', 'atk', 'dash', 's1', 's2', 's3', 'ult'];
function applyCode(inp, c) {
  inp.left = !!(c & 1); inp.right = !!(c & 2); inp.down = !!(c & 4);
  for (const k of PRESS_KEYS) if (c & IBITS[k]) inp.press(k);
  const e = (c >> EMO_SHIFT) & EMO_MAX; if (e) inp.emo = e;   // 表情编号：攒着，等 tick 真正往前走时再用掉（打击停顿时不丢）
}
const KEYMAP = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down',
  KeyW: 'jump', ArrowUp: 'jump', KeyK: 'jump', KeyJ: 'atk', KeyL: 'dash', KeyU: 's1', KeyI: 's2', KeyO: 's3',
  Space: 'ult', KeyP: 'pause', Escape: 'pause'
};
