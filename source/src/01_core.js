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

// ================= 平A / 技能的属性音效：逐采样合成（纯函数，只出声，不碰对战状态） =================
// 垫在原来的挥拳 / 打击声上面一层，让每招听得出是「火」还是「电」，而且每一类招式各有自己的样子（不是跳跃音效的翻版）。
// 隆帝（火，全是噪声做的，没有音调）：
//   rj 火刺拳  ：拳头带出的一小簇火“唰”——短促的带通扫频，往下落，夹几颗火星
//   rh 火勾拳  ：一道火弧从左兜到右——扫频先升后降，声音在左右之间移动
//   ru 火上勾  ：火柱往上窜——带通从低一路扫到高，火苗抖动，火星越往后越尖
//   rb 炎·重拳 ：煤气点着的“轰”——低通一下张开再慢慢合上，后面拖着翻滚的火焰低吼
//   rr 火拳突进：连续的喷火——一股持续的火流，被一下一下的出拳切成一段一段
//   rd 火踵俯冲：流星往下坠——尖细的气流声从高扫到低，带多普勒那样的移动感
//   rm 火焰地雷：烧红的铁“滋——”——高频嘶声 + 密集的细小冒泡声
//   rx 火焰命中：打中时一下“噗”地燃起 + 皮肤被烫的嘶声
// 安皇（电，全是脉冲做的，没有稳定音调）：
//   gj 电掌    ：掌心一下“啪”的放电，跟着一小段滋滋声
//   gk 电旋腿  ：电弧转一圈——脉冲越打越密再变稀，声音在左右之间绕
//   gg 电摔    ：大电流“轰啪”——两下粗的放电 + 低沉的电流嗡嗡
//   gs 雷电突进：电压往上冲——脉冲越来越密（音高往上爬），最后“啪”一下
//   gw 电鞭    ：鞭子甩出去的风声 + 鞭梢“啪”地炸开 + 沿着鞭子的电弧
//   gl 落雷    ：先滋滋蓄电，再一记响雷，后面拖着闪烁的雷鸣
//   gb 肌肉电流：变身后的大块头——低沉粗重的高压电嗡嗡声，夹着电火花
//   gx 电击命中：打中时“啪滋滋”——一下放电接一小段电流声
// 每种都分起手、主体、收尾三段：火有出手前的吸气 / 拳风、爆星“啵”、往下落的余烬和一缕烟；电有放电前的攒电滋滋、远处弹回来的回声、
// 高频碎火花和一抽一抽的余电。各招在这上面再加自己的特写（勾拳弧上的三团火、升龙顶端炸开、地雷铁片落地“叮”、电摔两股电流的拍音、落雷分叉）。
const ATK_KINDS = ['rj', 'rh', 'ru', 'rb', 'rr', 'rd', 'rm', 'rx', 'gj', 'gk', 'gg', 'gs', 'gw', 'gl', 'gb', 'gx'];
const ATK_VOL = { rj: 0.3, rh: 0.34, ru: 0.36, rb: 0.4, rr: 0.32, rd: 0.36, rm: 0.3, rx: 0.26, gj: 0.28, gk: 0.32, gg: 0.38, gs: 0.32, gw: 0.34, gl: 0.42, gb: 0.36, gx: 0.26 };   // 垫在原音效上面，比挥拳 / 打击声小一点
function synthAtk(kind, sr, R = Math.random) {
  const LEN = { rj: 0.3, rh: 0.48, ru: 0.66, rb: 0.78, rr: 0.6, rd: 0.58, rm: 0.62, rx: 0.4, gj: 0.3, gk: 0.5, gg: 0.62, gs: 0.56, gw: 0.56, gl: 0.95, gb: 0.5, gx: 0.38 };
  const L = LEN[kind] || 0.3, n = Math.floor(sr * L), TW = Math.PI * 2, red = kind[0] === 'r';
  const arr = () => new Float32Array(n);
  const noise = () => { const a = arr(); for (let i = 0; i < n; i++) a[i] = R() * 2 - 1; return a; };
  const biq = (x, type, fAt, q) => {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < x.length; i++) {
      if ((i & 15) === 0) {
        const f = Math.min(sr * 0.45, Math.max(20, fAt(i / sr))), w = TW * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
        if (type === 'lp') { b0 = (1 - cs) / 2 / a0; b1 = (1 - cs) / a0; b2 = b0; } else if (type === 'hp') { b0 = (1 + cs) / 2 / a0; b1 = -(1 + cs) / a0; b2 = b0; } else { b0 = al / a0; b1 = 0; b2 = -al / a0; }
        a1 = -2 * cs / a0; a2 = (1 - al) / a0;
      }
      const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
    }
    return x;
  };
  const env = (t, t0, att, hold, dec) => { const u = t - t0; if (u < 0) return 0; if (u < att) return u / att; if (u < att + hold) return 1; return Math.exp(-(u - att - hold) / dec); };
  const norm = (x, to = 1) => { let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(x[i])); const g = to / (p || 1); for (let i = 0; i < n; i++) x[i] *= g; return x; };
  const pg = p => [Math.cos((p + 1) * Math.PI / 4), Math.sin((p + 1) * Math.PI / 4)];
  const lap = () => { const x = biq(noise(), 'bp', () => 30, 1.2); norm(x, 1); for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * 3); return x; };   // 火苗一扑一扑的起伏
  const flick = (rate, depth, sm) => { const a = arr(); let cur = 1, tgt = 1, cnt = 0; for (let i = 0; i < n; i++) { if (--cnt <= 0) { tgt = 1 - depth * R(); cnt = Math.floor(sr / rate * (0.4 + R() * 1.2)); } cur += (tgt - cur) * sm; a[i] = cur; } return a; };
  const OL = arr(), OR = arr();
  // 把单声道层按随时间变化的左右位置加进输出
  const put = (x, g, panAt) => { for (let i = 0; i < n; i++) { const [a, b] = pg(panAt(i / sr)); OL[i] += x[i] * g * a; OR[i] += x[i] * g * b; } };
  // 火星：随机频率带通敲出来的极短噼啪；fAt(t) 决定频率范围随时间的变化
  const crackle = (count, t0, t1, g, fLo, fHi, rise) => {
    for (let k = 0; k < count; k++) {
      const t = t0 + (t1 - t0) * Math.pow(R(), 1.3), s0 = Math.floor(t * sr), m = Math.floor(sr * (0.004 + R() * 0.008));
      const u = (t - t0) / Math.max(0.001, t1 - t0), f = (fLo + (fHi - fLo) * R()) * (rise ? 0.6 + u * 1.2 : 1), a = (Math.pow(R(), 2.5) * 0.85 + 0.15) * g, [gl, gr] = pg(R() * 1.6 - 0.8);
      const w = TW * Math.min(f, sr * 0.45) / sr, q = 2 + R() * 4, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, dk = sr * (0.0002 + R() * 0.0005);
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let j = 0; j < m && s0 + j < n; j++) { const v0 = (R() * 2 - 1) * Math.exp(-j / dk), y = b0 * v0 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v0; y2 = y1; y1 = y; const v = (y * 3 + v0 * 0.3) * a; OL[s0 + j] += v * gl; OR[s0 + j] += v * gr; }
    }
  };
  // 电：N 形冲击脉冲（先正后负），wid 毫秒宽
  const nP = (at, a, wid, pan) => { const s0 = Math.floor(at * sr), w = Math.max(2, Math.floor(sr * wid / 1000)), [gl, gr] = pg(pan); for (let j = 0; j < w * 2 && s0 + j < n; j++) { const u = j / w, v = (u < 1 ? Math.sin(u * Math.PI) : -0.8 * Math.sin((u - 1) * Math.PI)) * a; OL[s0 + j] += v * gl; OR[s0 + j] += v * gr; } };
  const burst = (t0, A, k, wid, pan) => { let t = t0; for (let q = 0; q < k; q++) { nP(t, A * (0.45 + 0.55 * R()) * (1 - q / k * 0.5), wid * (0.6 + R() * 0.8), pan + R() * 0.3 - 0.15); t += 0.0004 + R() * 0.0022; } };
  // 电弧：间隔随机抖动的脉冲串；rateAt(t) 每秒多少下，ampAt(t) 音量，panAt(t) 位置；时断时续
  const arc = (t0, t1, rateAt, ampAt, wid, panAt, gaps = 0.25) => {
    let t = t0, on = true, flip = t0 + 0.008 + R() * 0.02;
    while (t < t1) { if (t > flip) { on = R() > gaps; flip = t + 0.003 + R() * (on ? 0.03 : 0.012); } const a = ampAt(t); if (on && a > 0.01) nP(t, a * (0.45 + 0.55 * R()), wid * (0.6 + R() * 0.8), panAt(t) + R() * 0.3 - 0.15); t += (1 / Math.max(20, rateAt(t))) * (0.55 + R() * 0.9); }
  };
  const sparks = (count, t0, t1, g) => { for (let k = 0; k < count; k++) { const t = t0 + (t1 - t0) * Math.pow(R(), 1.5), s = Math.floor(t * sr), m = Math.floor(sr * (0.0005 + R() * 0.0018)), f = 3500 + R() * 6500, a = (0.25 + 0.75 * R() * R()) * g, [gl, gr] = pg(R() * 2 - 1); let ph = R() * TW; for (let j = 0; j < m && s + j < n; j++) { ph += TW * f / sr; const v = a * (Math.sin(ph) * 0.5 + (R() * 2 - 1) * 0.5) * Math.exp(-j / (m * 0.3)); OL[s + j] += v * gl; OR[s + j] += v * gr; } } };
  const hiss = (fc, g, eAt, jit) => { const x = biq(noise(), 'hp', () => fc, 0.7), y = biq(noise(), 'hp', () => fc * 1.08, 0.7), fl = jit ? flick(jit, 0.85, 0.12) : null; for (let i = 0; i < n; i++) { const e = eAt(i / sr) * g * (fl ? fl[i] : 1); OL[i] += x[i] * e; OR[i] += y[i] * e; } };
  const lowThud = (g, dec, fc = 200) => { const x = biq(noise(), 'lp', () => fc, 0.8); norm(x, 1); for (let i = 0; i < n; i++) { const e = env(i / sr, 0, 0.002, 0.004, dec) * g; OL[i] += x[i] * e; OR[i] += x[i] * e; } };
  const P0 = R() * 0.4 - 0.2;   // 这一份的整体偏左还是偏右（每份不一样）
  // —— 细节层（第二版加的）——
  // 吸气：重招出手前一小下“嘶”地把空气吸进去（音量越来越大，到 t0 戛然而止，接上主体）
  const intake = (t0, dur, g, fc) => { const x = biq(noise(), 'bp', t => fc * (0.7 + 0.6 * Math.min(1, Math.max(0, (t - (t0 - dur)) / dur))), 1.4); norm(x); for (let i = 0; i < n; i++) { const t = i / sr, u = (t - (t0 - dur)) / dur; x[i] *= u > 0 && u < 1 ? u * u * u : 0; } put(x, g, () => P0); };
  // 余烬：主体过去以后零星的小噼啪，越往后越稀、越轻、音高越往下掉（火星落下）
  const embers = (count, t0, t1, g) => { for (let k = 0; k < count; k++) { const u = Math.pow(R(), 1.6), t = t0 + (t1 - t0) * u, s0 = Math.floor(t * sr), m = Math.floor(sr * (0.002 + R() * 0.004)), f = (2600 + R() * 3400) * (1 - u * 0.5), a = g * (1 - u * 0.7) * (0.3 + 0.7 * R() * R()), [gl, gr] = pg(R() * 1.8 - 0.9); let ph = R() * TW; for (let j = 0; j < m && s0 + j < n; j++) { ph += TW * f / sr; const v = (Math.sin(ph) * 0.4 + (R() * 2 - 1) * 0.6) * a * Math.exp(-j / (m * 0.25)); OL[s0 + j] += v * gl; OR[s0 + j] += v * gr; } } };
  // 爆星：比噼啪响、音更低的“啵”（像柴里的气泡炸开），一招里只有一两下
  const pops = (count, t0, t1, g) => { for (let k = 0; k < count; k++) { const t = t0 + (t1 - t0) * R(), s0 = Math.floor(t * sr), m = Math.floor(sr * (0.008 + R() * 0.01)), f = 500 + R() * 900, [gl, gr] = pg(R() * 1.4 - 0.7); const w = TW * f / sr, q = 3 + R() * 3, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let j = 0; j < m && s0 + j < n; j++) { const v0 = j < sr * 0.0015 ? (R() * 2 - 1) : 0, y = b0 * v0 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v0; y2 = y1; y1 = y; OL[s0 + j] += y * g * 4 * gl; OR[s0 + j] += y * g * 4 * gr; } } };
  // 烟：很轻、很闷的一缕气流声，慢慢散掉
  const smoke = (t0, g, dec) => { const x = biq(noise(), 'lp', () => 900, 0.7), y = biq(noise(), 'lp', () => 950, 0.7); norm(x); norm(y); for (let i = 0; i < n; i++) { const e = env(i / sr, t0, 0.06, 0.02, dec) * g; OL[i] += x[i] * e; OR[i] += y[i] * e; } };
  // 拳风：出拳那一下空气被劈开的极短“咻”（高通噪声，几毫秒）
  const snap = (t0, g, pan) => { const s0 = Math.floor(t0 * sr), m = Math.floor(sr * 0.006), [gl, gr] = pg(pan); let lp = 0; for (let j = 0; j < m && s0 + j < n; j++) { const v0 = R() * 2 - 1, hp = v0 - lp; lp = lp * 0.6 + v0 * 0.4; const v = hp * g * Math.exp(-j / (m * 0.3)); OL[s0 + j] += v * gl; OR[s0 + j] += v * gr; } };
  // 回声：同一记放电在远处墙上弹回来，晚几十毫秒、更轻、更钝
  const echoCrack = (t0, A, pan) => { burst(t0 + 0.035 + R() * 0.02, A * 0.32, 4, 0.5, -pan * 0.7); burst(t0 + 0.08 + R() * 0.03, A * 0.14, 3, 0.8, pan * 0.5); };
  // 碎火花：最高频的细碎“叮叮”，电弧熄了以后还在空气里闪几下
  const tinkle = (count, t0, t1, g) => { for (let k = 0; k < count; k++) { const t = t0 + (t1 - t0) * Math.pow(R(), 1.3), s = Math.floor(t * sr), m = Math.floor(sr * (0.0004 + R() * 0.0008)), f = 7000 + R() * 5000, a = g * (0.3 + 0.7 * R()), [gl, gr] = pg(R() * 2 - 1); let ph = 0; for (let j = 0; j < m && s + j < n; j++) { ph += TW * Math.min(f, sr * 0.45) / sr; const v = Math.sin(ph) * a * (1 - j / m); OL[s + j] += v * gl; OR[s + j] += v * gr; } } };
  // 抽搐：电流过去以后，零星几小段很短的滋滋（像肌肉还在一抽一抽）
  const twitch = (count, t0, t1, g, rate) => { for (let k = 0; k < count; k++) { const a = t0 + (t1 - t0) * (k + R() * 0.6) / count, d = 0.012 + R() * 0.025, pan = R() * 1.4 - 0.7; arc(a, a + d, () => rate * (0.8 + R() * 0.4), () => g * (1 - k / count * 0.5), 0.2, () => pan, 0); } };
  // 预充电：放电前 10～40 毫秒越来越密的细微滋滋，像电压在攒
  const precharge = (t1, dur, g, pan) => arc(Math.max(0, t1 - dur), t1, t => 200 + 2200 * Math.max(0, (t - (t1 - dur)) / dur), t => g * Math.max(0, (t - (t1 - dur)) / dur), 0.08, () => pan, 0.1);
  let wet = 0.22;
  if (kind === 'rj') {   // 火刺拳：拳风“咻” → 一小簇火“唰”往下落 → 几颗火星落下
    snap(0, 0.5, P0);
    const f0 = 2400 + R() * 900, x = noise(), lp = lap(); for (let i = 0; i < n; i++) x[i] = x[i] * 0.6 + lp[i] * 0.5;
    biq(x, 'bp', t => 700 + f0 * Math.exp(-t / 0.045), 1.1); norm(x);
    for (let i = 0; i < n; i++) x[i] *= env(i / sr, 0.003, 0.004, 0.012, 0.055);
    put(x, 0.9, t => P0 + t * 1.5 * (P0 >= 0 ? -1 : 1));   // 火簇顺着拳往前一甩，位置跟着动一点
    crackle(5 + ((R() * 4) | 0), 0.01, 0.14, 0.5, 1500, 5000);
    embers(5, 0.09, L * 0.95, 0.28); hiss(3500, 0.12, t => env(t, 0.01, 0.01, 0.02, 0.05)); hiss(7500, 0.05, t => env(t, 0.004, 0.003, 0.01, 0.04)); wet = 0.17;
  } else if (kind === 'rh') {   // 火勾拳：火弧从一边兜到另一边，弧上一路点着三小团火，余烬飘散
    const x = noise(), lp = lap(), dir = R() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) x[i] = x[i] * 0.5 + lp[i] * 0.6;
    biq(x, 'bp', t => 650 + 1700 * Math.sin(Math.min(1, t / 0.24) * Math.PI), 0.9); norm(x);
    for (let i = 0; i < n; i++) x[i] *= env(i / sr, 0, 0.02, 0.07, 0.09);
    const pan = t => dir * (-0.7 + 1.4 * Math.min(1, t / 0.22)); put(x, 0.9, pan);
    for (let q = 0; q < 3; q++) { const t0 = 0.03 + q * 0.065 + R() * 0.015, y = biq(noise(), 'bp', () => 900 + q * 400, 1.3); norm(y); for (let i = 0; i < n; i++) y[i] *= env(i / sr, t0, 0.004, 0.01, 0.035); put(y, 0.45, () => pan(t0)); }   // 弧上的三团火
    const b = biq(lap(), 'bp', () => 420, 0.8); norm(b); for (let i = 0; i < n; i++) b[i] *= env(i / sr, 0.02, 0.05, 0.08, 0.12);
    put(b, 0.45, () => 0); crackle(9, 0.04, 0.3, 0.45, 1400, 4800); pops(1, 0.12, 0.22, 0.5);
    embers(8, 0.18, L * 0.95, 0.25); smoke(0.15, 0.06, 0.12); wet = 0.25;
  } else if (kind === 'ru') {   // 火上勾 / 升龙：吸气 → 火柱往上窜 → 顶端炸开一团 → 火星往下落
    intake(0.04, 0.04, 0.35, 1400);
    const x = noise(), lp = lap(); for (let i = 0; i < n; i++) x[i] = x[i] * 0.55 + lp[i] * 0.55;
    biq(x, 'bp', t => 320 * Math.pow(10, Math.min(1, Math.max(0, t - 0.04) / 0.3)), 1.2); norm(x);
    const fl = flick(14, 0.55, 0.02);
    for (let i = 0; i < n; i++) x[i] *= env(i / sr, 0.04, 0.03, 0.16, 0.14) * fl[i];
    put(x, 0.9, () => P0);
    const top = noise(); biq(top, 'lp', t => 600 + 3000 * Math.exp(-Math.max(0, t - 0.32) / 0.05), 0.8); norm(top); for (let i = 0; i < n; i++) top[i] *= env(i / sr, 0.32, 0.005, 0.02, 0.07);
    put(top, 0.5, () => P0);   // 火柱顶端“呼”地炸开
    const rumb = biq(noise(), 'lp', () => 160, 0.8); norm(rumb); for (let i = 0; i < n; i++) rumb[i] *= env(i / sr, 0.04, 0.01, 0.05, 0.1);
    put(rumb, 0.4, () => 0); crackle(16, 0.06, 0.45, 0.5, 1200, 4200, true); pops(2, 0.3, 0.42, 0.5);
    embers(12, 0.36, L * 0.97, 0.3); hiss(2600, 0.18, t => env(t, 0.14, 0.12, 0.06, 0.12)); wet = 0.3;
  } else if (kind === 'rb') {   // 炎·重拳 / 拳风：吸气 → 煤气点着的“轰” → 翻滚的火焰低吼 → 一阵火星雨和烟
    intake(0.05, 0.05, 0.4, 900);
    const x = noise(), lp = lap(); for (let i = 0; i < n; i++) x[i] = x[i] * 0.7 + lp[i] * 0.4;
    biq(x, 'lp', t => t < 0.08 ? 200 + 2600 * Math.max(0, (t - 0.05) / 0.03) : 380 + 2400 * Math.exp(-(t - 0.08) / 0.12), 0.9); norm(x);
    for (let i = 0; i < n; i++) x[i] *= env(i / sr, 0.05, 0.006, 0.05, 0.16);
    put(x, 1, () => P0 * 0.5);
    const roar = biq(lap(), 'bp', t => 300 + 120 * Math.sin(t * 9), 0.7); norm(roar); for (let i = 0; i < n; i++) roar[i] *= env(i / sr, 0.1, 0.06, 0.12, 0.18);
    put(roar, 0.55, t => Math.sin(t * 7) * 0.3);
    { const t0 = 0.05, y = biq(noise(), 'lp', () => 150, 0.8); norm(y); for (let i = 0; i < n; i++) y[i] *= env(i / sr, t0, 0.002, 0.004, 0.08); put(y, 0.55, () => 0); }   // 冲击的低频
    crackle(14, 0.12, 0.6, 0.45, 1200, 5200); pops(2, 0.15, 0.4, 0.55);
    embers(18, 0.25, L * 0.97, 0.3); smoke(0.3, 0.08, 0.2); wet = 0.36;
  } else if (kind === 'rr') {   // 火拳突进：一股火流被一下下的出拳切开，每一段都带一颗火星，最后一段最大
    const x = noise(), lp = lap(); for (let i = 0; i < n; i++) x[i] = x[i] * 0.6 + lp[i] * 0.5;
    biq(x, 'bp', t => 1100 + 300 * Math.sin(t * 13), 0.6); norm(x);
    const gate = arr(); let t = 0, idx = 0; while (t < L * 0.8) { const d = 0.045 + R() * 0.025, s0 = Math.floor(t * sr), big = t + d >= L * 0.8 ? 1.3 : 1; for (let j = 0; j < d * sr && s0 + j < n; j++) gate[s0 + j] = (0.35 + 0.65 * Math.exp(-j / (sr * 0.018))) * big; snap(t, 0.25, R() * 0.6 - 0.3); crackle(1, t + 0.005, t + 0.03, 0.4, 1500, 4500); t += d; idx++; }
    for (let i = 0; i < n; i++) x[i] *= gate[i] * env(i / sr, 0, 0.02, 0.3, 0.1);
    put(x, 0.85, t => Math.sin(t * 22) * 0.25 + P0);
    const r = biq(noise(), 'lp', () => 220, 0.7); norm(r); for (let i = 0; i < n; i++) r[i] *= env(i / sr, 0, 0.04, 0.25, 0.1);
    put(r, 0.35, () => 0); crackle(12, 0.02, 0.45, 0.35, 1500, 5000); embers(8, 0.4, L * 0.97, 0.25); wet = 0.23;
  } else if (kind === 'rd') {   // 火踵俯冲：尖细的气流边缘“咻——”从高到低，火尾拖着火星，越来越近
    const x = noise(), lp = lap(); for (let i = 0; i < n; i++) x[i] = x[i] * 0.7 + lp[i] * 0.4;
    biq(x, 'bp', t => 500 + 3300 * Math.exp(-t / 0.16), 2.2); norm(x);
    for (let i = 0; i < n; i++) x[i] *= env(i / sr, 0, 0.05, 0.2, 0.12);
    put(x, 0.9, t => 0.6 - 1.2 * Math.min(1, t / 0.35));
    const ed = noise(); biq(ed, 'bp', t => 1800 + 5200 * Math.exp(-t / 0.2), 8); norm(ed); for (let i = 0; i < n; i++) ed[i] *= env(i / sr, 0, 0.08, 0.15, 0.08);
    put(ed, 0.3, t => 0.6 - 1.2 * Math.min(1, t / 0.35));   // 很窄的一条高音边，像流星划破空气
    const b = biq(lap(), 'bp', () => 380, 0.7); norm(b); for (let i = 0; i < n; i++) b[i] *= env(i / sr, 0.08, 0.12, 0.12, 0.1) * Math.min(1, i / sr / 0.3);
    put(b, 0.55, () => 0); crackle(12, 0.05, 0.42, 0.4, 1800, 5500); embers(10, 0.1, L * 0.97, 0.25); wet = 0.27;
  } else if (kind === 'rm') {   // 火焰地雷：铁片落地“叮” → 烧红的铁“滋——” → 冒泡 → 一缕烟
    { const s0 = Math.floor(sr * 0.002), fs = [1830, 2710, 4120, 5390].map(f => f * (0.95 + R() * 0.1)); for (let j = 0; s0 + j < n && j < sr * 0.18; j++) { const t = j / sr; let v = 0; fs.forEach((f, q) => { v += Math.sin(TW * f * t) * Math.exp(-t / (0.05 / (q + 1))) / (q + 1); }); OL[s0 + j] += v * 0.25; OR[s0 + j] += v * 0.25; } }   // 铁片落地的一声金属轻响
    hiss(3200, 0.55, t => env(t, 0.02, 0.01, 0.1, 0.18), 30);
    for (let k = 0; k < 140; k++) { const t = 0.03 + R() * (L * 0.8), s = Math.floor(t * sr), m = Math.floor(sr * (0.001 + R() * 0.003)), f = 2000 + R() * 5000, a = 0.25 * Math.exp(-t / 0.25) * (0.3 + R()), [gl, gr] = pg(R() * 1.4 - 0.7); let ph = 0; for (let j = 0; j < m && s + j < n; j++) { ph += TW * f * (1 + j / m * 0.6) / sr; const v = Math.sin(ph) * a * Math.sin(Math.PI * j / m); OL[s + j] += v * gl; OR[s + j] += v * gr; } }   // 冒泡
    const p = biq(noise(), 'bp', () => 600, 1); norm(p); for (let i = 0; i < n; i++) p[i] *= env(i / sr, 0.02, 0.005, 0.02, 0.05);
    put(p, 0.4, () => P0); pops(2, 0.08, 0.35, 0.35); smoke(0.15, 0.08, 0.22); wet = 0.22;
  } else if (kind === 'rx') {   // 火焰命中：一下“噗”地燃起 → 皮肤被烫的嘶嘶 + 密密的细小爆油声 → 一缕烟
    const x = noise(); biq(x, 'lp', t => t < 0.02 ? 300 + 2200 * t / 0.02 : 500 + 2000 * Math.exp(-(t - 0.02) / 0.06), 0.8); norm(x);
    for (let i = 0; i < n; i++) x[i] *= env(i / sr, 0, 0.004, 0.02, 0.07);
    put(x, 0.9, () => P0); hiss(4200, 0.35, t => env(t, 0.01, 0.01, 0.05, 0.1), 45);
    for (let k = 0; k < 45; k++) { const t = 0.015 + Math.pow(R(), 1.5) * 0.25, s = Math.floor(t * sr), m = Math.floor(sr * (0.0004 + R() * 0.001)), a = 0.35 * Math.exp(-t / 0.12) * (0.3 + R()), [gl, gr] = pg(R() * 1.2 - 0.6); for (let j = 0; j < m && s + j < n; j++) { const v = (R() * 2 - 1) * a * (1 - j / m); OL[s + j] += v * gl; OR[s + j] += v * gr; } }   // 爆油声
    crackle(7, 0.01, 0.25, 0.45, 1500, 5500); pops(1, 0.04, 0.12, 0.4); smoke(0.08, 0.06, 0.14); wet = 0.2;
  } else if (kind === 'gj') {   // 电掌：攒电 → “啪” → 一小段滋滋往下沉 → 回声和碎火花
    precharge(0.012, 0.012, 0.3, P0);
    burst(0.012, 1, 5 + ((R() * 4) | 0), 0.12, P0); echoCrack(0.012, 0.8, P0);
    arc(0.018, 0.12, t => 160 - 300 * (t - 0.018) + 50 * R(), t => 0.55 * env(t, 0.018, 0.005, 0.03, 0.04), 0.3, () => P0);
    sparks(6, 0.014, 0.14, 0.45); tinkle(6, 0.06, L * 0.95, 0.3); hiss(4000, 0.12, t => env(t, 0.01, 0.003, 0.02, 0.04), 80); wet = 0.19;
  } else if (kind === 'gk') {   // 电旋腿：电弧绕一圈，每转过半圈“啪”一下，后面拖一串火花
    const dir = R() < 0.5 ? 1 : -1, panAt = t => dir * Math.cos(t / 0.3 * Math.PI) * 0.75;
    arc(0.005, 0.34, t => 120 + 380 * Math.sin(Math.min(1, t / 0.3) * Math.PI), t => 0.6 * env(t, 0, 0.03, 0.18, 0.08), 0.22, panAt, 0.15);
    for (const tq of [0.07, 0.15, 0.23]) burst(tq + R() * 0.015, tq === 0.15 ? 0.95 : 0.55, 4 + ((R() * 3) | 0), 0.1, panAt(tq));
    echoCrack(0.15, 0.7, dir * 0.2);
    hiss(3600, 0.16, t => env(t, 0, 0.03, 0.16, 0.08), 60); sparks(10, 0.02, 0.32, 0.4); tinkle(8, 0.2, L * 0.96, 0.28); wet = 0.25;
  } else if (kind === 'gg') {   // 电摔：电流嗡地起来 → 两下粗放电 → 低沉的电流嗡嗡 + 电火花往下掉 → 余抖
    arc(0.0, 0.04, t => 40 + 600 * t, t => 0.35 * t / 0.04, 0.8, () => P0, 0.05);
    burst(0.04, 1, 7, 0.35, P0); burst(0.09 + R() * 0.03, 0.8, 6, 0.3, -P0); echoCrack(0.04, 1, P0);
    arc(0.05, 0.4, () => 52 + 10 * R(), t => 0.7 * env(t, 0.05, 0.02, 0.14, 0.1), 0.9, () => 0, 0.1);
    arc(0.06, 0.38, () => 57 + 10 * R(), t => 0.35 * env(t, 0.06, 0.02, 0.12, 0.1), 0.9, () => P0 * 2, 0.15);   // 两股频率差一点的电流，叠出“嗡嗡”的拍音
    const h = biq(noise(), 'lp', () => 130, 0.8); norm(h); const rf = flick(10, 0.7, 0.01); for (let i = 0; i < n; i++) h[i] *= env(i / sr, 0.05, 0.03, 0.06, 0.12) * rf[i];
    put(h, 0.5, () => 0); sparks(14, 0.05, 0.42, 0.45); tinkle(10, 0.2, L * 0.96, 0.3); twitch(2, 0.38, 0.5, 0.35, 180);
    hiss(3000, 0.15, t => env(t, 0.04, 0.01, 0.12, 0.1), 50); wet = 0.32;
  } else if (kind === 'gs') {   // 雷电突进：电压往上冲（越来越密）→ 中间一阵乱跳的电花 → “啪”炸开 → 回声和余电
    arc(0.005, 0.38, t => 70 * Math.pow(10, Math.min(1, t / 0.36)), t => 0.55 * Math.min(1, 0.25 + t / 0.3), 0.25, t => P0 + Math.sin(t * 30) * 0.2, 0.12);
    for (let q = 0; q < 4; q++) burst(0.08 + q * 0.07 + R() * 0.02, 0.35, 3, 0.08, R() * 1.2 - 0.6);   // 中间乱跳的小电花
    burst(0.38, 1, 8, 0.15, P0); echoCrack(0.38, 0.9, P0);
    hiss(3200, 0.2, t => Math.min(1, t / 0.35) * env(t, 0, 0.01, 0.37, 0.05), 70);
    sparks(10, 0.15, 0.44, 0.45); tinkle(8, 0.39, L * 0.97, 0.3); twitch(2, 0.43, 0.5, 0.3, 220); wet = 0.25;
  } else if (kind === 'gw') {   // 电鞭：甩出去的风声 → 鞭梢“啪”地炸开 + 回声 → 电弧沿着鞭子跑回来 → 碎火花
    const w = noise(); biq(w, 'bp', t => 1400 + 3800 * Math.min(1, t / 0.15), 1.6); norm(w); for (let i = 0; i < n; i++) w[i] *= env(i / sr, 0, 0.1, 0.03, 0.03);
    put(w, 0.5, t => -0.6 + 1.2 * Math.min(1, t / 0.16));
    precharge(0.155, 0.02, 0.25, 0.55);
    burst(0.155, 1, 9, 0.06, 0.55); echoCrack(0.155, 0.9, 0.55);
    arc(0.16, 0.42, t => 300 - (t - 0.16) * 400 + 80 * R(), t => 0.5 * env(t, 0.16, 0.005, 0.08, 0.08), 0.15, t => 0.55 - (t - 0.16) * 4, 0.3);
    sparks(12, 0.15, 0.42, 0.45); tinkle(8, 0.25, L * 0.97, 0.3); wet = 0.24;
  } else if (kind === 'gl') {   // 落雷：滋滋蓄电 → 主雷“咔啦”分好几股 → 闪烁的雷鸣 + 远处回声 → 火花雨
    arc(0.0, 0.09, t => 150 + 2500 * t, t => 0.35 * (t / 0.09), 0.15, () => P0, 0.2);
    burst(0.09, 1, 9, 0.5, P0); burst(0.105, 0.85, 7, 0.35, -P0 * 0.5); burst(0.13 + R() * 0.02, 0.7, 6, 0.25, P0 * 0.3);
    for (let q = 0; q < 4; q++) burst(0.11 + R() * 0.08, 0.3 + R() * 0.25, 3, 0.15, R() * 1.8 - 0.9);   // 雷电的分叉
    echoCrack(0.09, 1, P0); burst(0.3 + R() * 0.06, 0.18, 4, 1.2, -P0);   // 远处的回声
    const rb = biq(noise(), 'lp', () => 110, 0.7); norm(rb); const rf = flick(8, 0.75, 0.004); for (let i = 0; i < n; i++) rb[i] *= env(i / sr, 0.1, 0.04, 0.1, 0.25) * rf[i];
    put(rb, 0.75, t => Math.sin(t * 3) * 0.3);
    arc(0.12, 0.5, () => 200 + 100 * R(), t => 0.35 * env(t, 0.12, 0.01, 0.1, 0.12), 0.2, () => R() * 1.4 - 0.7, 0.4);
    sparks(22, 0.09, 0.7, 0.45); tinkle(14, 0.3, L * 0.97, 0.3); hiss(4500, 0.2, t => env(t, 0.09, 0.01, 0.15, 0.2), 40); wet = 0.44;
  } else if (kind === 'gb') {   // 肌肉电流：一声闷响 → 粗重的高压电嗡嗡（两股拍着）→ 零星爆开的电火花 → 余抖
    lowThud(0.6, 0.07, 180);
    arc(0.01, 0.36, () => 95 + 15 * R(), t => 0.75 * env(t, 0.005, 0.02, 0.16, 0.09), 1.2, () => P0, 0.08);
    arc(0.02, 0.34, () => 102 + 15 * R(), t => 0.35 * env(t, 0.01, 0.02, 0.14, 0.09), 1.2, () => -P0, 0.1);
    for (let q = 0; q < 3; q++) burst(0.05 + R() * 0.25, 0.4 + R() * 0.3, 4, 0.2, R() * 1.4 - 0.7);
    sparks(9, 0.02, 0.34, 0.4); tinkle(6, 0.25, L * 0.97, 0.25); twitch(2, 0.36, 0.46, 0.3, 160);
    hiss(2500, 0.12, t => env(t, 0.01, 0.02, 0.15, 0.08), 35); wet = 0.27;
  } else if (kind === 'gx') {   // 电击命中：“啪” → 皮肤上的滋滋 → 一抽一抽的余电 + 碎火花
    burst(0.001, 1, 6, 0.1, P0); echoCrack(0.001, 0.7, P0);
    arc(0.01, 0.2, () => 170 + 60 * R(), t => 0.6 * env(t, 0.01, 0.004, 0.05, 0.06), 0.22, () => P0, 0.2);
    twitch(3, 0.17, 0.33, 0.35, 200);
    sparks(9, 0.003, 0.24, 0.5); tinkle(6, 0.1, L * 0.96, 0.28); hiss(4500, 0.15, t => env(t, 0, 0.003, 0.05, 0.06), 90); wet = 0.19;
  }
  // 电的脉冲先过一个高通（去掉直流和闷声，只留“啪”和“滋”），火不用
  if (!red) { biq(OL, 'hp', () => 140, 0.7); biq(OR, 'hp', () => 140, 0.7); }
  // 短混响：左右延时不同，听起来有空间
  const rev = (x, offs) => {
    const y = arr(), pre = Math.floor(sr * 0.01), combs = [1557, 1617, 1491, 1422].map(d => ({ b: new Float32Array(Math.floor((d + offs) * sr / 44100 * 0.7)), i: 0, lp: 0 }));
    for (let i = 0; i < n; i++) { const inp = i >= pre ? x[i - pre] : 0; let acc = 0; for (const c of combs) { const o = c.b[c.i]; c.lp = o * 0.7 + c.lp * 0.3; c.b[c.i] = inp + c.lp * 0.68; c.i = (c.i + 1) % c.b.length; acc += o; } y[i] = acc * 0.25; }
    for (const d of [225, 556]) { const b = new Float32Array(Math.floor((d + offs * 0.3) * sr / 44100)); let k = 0; for (let i = 0; i < n; i++) { const o = b[k], v = y[i] + o * 0.5; b[k] = v; y[i] = o - v * 0.5; k = (k + 1) % b.length; } }
    return y;
  };
  const rL = rev(OL, 0), rR = rev(OR, 23);
  let pk = 0; const outL = arr(), outR = arr();
  for (let i = 0; i < n; i++) { outL[i] = Math.tanh((OL[i] + rL[i] * wet) * 1.2); outR[i] = Math.tanh((OR[i] + rR[i] * wet) * 1.2); pk = Math.max(pk, Math.abs(outL[i]), Math.abs(outR[i])); }
  const fade = Math.floor(sr * 0.04);
  for (let i = 0; i < n; i++) { const g = (0.92 / (pk || 1)) * (i > n - fade ? (n - i) / fade : 1); outL[i] *= g; outR[i] *= g; }
  return [outL, outR];
}

// ================= 音效（WebAudio 合成，无需外部文件） =================
const AU = {
  ctx: null, master: null, sfx: null, mus: null, nb: null,
  sfxOn: true, musOn: true, playing: false, timer: null, step: 0, nextT: 0,
  init() {
    if (this.ctx) { this.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx, t0 = performance.now();
    this.master = c.createGain(); this.master.gain.value = 0.7; this.master.connect(c.destination);
    // 音效先过一个压缩器再进总音量：打击音效叠了好几层，压一下免得爆音（语音压低音效用的是 this.sfx 的音量，不受影响）
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9;
    try { const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 10; k.ratio.value = 5; k.attack.value = 0.002; k.release.value = 0.12; this.sfx.connect(k); k.connect(this.master); } catch (e) { this.sfx.connect(this.master); }
    this.mus = c.createGain(); this.mus.gain.value = 0.2; this.mus.connect(this.master);
    const len = c.sampleRate * 1.5;
    this.nb = c.createBuffer(1, len, c.sampleRate);
    const d = this.nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // 打击 / 喷血 / 骨裂 / 跳跃音效都是逐个采样算出来的，一共要算两三秒（手机上更久）。
    // 放在后台线程（Worker）里算，主线程不卡：画面照常走，联机时也不会因为这一下让对手等。先算每种的第一份，马上就能用；
    // 其余的随后陆续补上。还没算好的那种这次就先不响。浏览器不让开后台线程时，退回主线程一份一份慢慢算。
    this.impS = {}; this.bloodS = {}; this.boneS = []; this.boneL = []; this.jmpS = {}; this.atkS = {};
    const jsr = Math.min(c.sampleRate, 32000), first = [], rest = [];   // 跳跃音效用 32kHz，省一半时间
    for (const k in this.IMPACT) { this.impS[k] = []; first.push(['imp', k]); for (let i = 1; i < 4; i++) rest.push(['imp', k]); }
    for (const k in this.BLOOD) { this.bloodS[k] = []; first.push(['blood', k]); for (let i = 1; i < 3; i++) rest.push(['blood', k]); }
    for (const big of [false, true]) { first.push(['bone', big]); for (let i = 1; i < 3; i++) rest.push(['bone', big]); }
    for (const id of ['red', 'gold']) for (const m of ['jump', 'land', 'air']) { this.jmpS[id + m] = []; first.push(['jmp', [id, m]]); }
    for (const k of ATK_KINDS) { this.atkS[k] = []; first.push(['atk', k]); rest.push(['atk', k]); }   // 平A / 技能的属性音效：每种两份，播放时随机挑
    this.genSfx(first.concat(rest), jsr);
    this.initMs = performance.now() - t0;   // 测试用：开声音这一下主线程花了多久
    this.resume(); this.loadVoice();
  },
  // 收到一份算好的音效：做成 AudioBuffer，放进对应的那一组（播放时从组里随机挑一份）
  putSfx(job, ch, sr) {
    const c = this.ctx, b = c.createBuffer(ch.length, ch[0].length, sr);
    for (let i = 0; i < ch.length; i++) b.getChannelData(i).set(ch[i]);
    const [k, a] = job;
    if (k === 'imp') this.impS[a].push(b); else if (k === 'blood') this.bloodS[a].push(b);
    else if (k === 'bone') (a ? this.boneL : this.boneS).push(b); else if (k === 'atk') this.atkS[a].push(b); else this.jmpS[a[0] + a[1]].push(b);
  },
  // 在主线程算一份（退回方案用）：和后台线程里跑的是同一套函数
  runSfx(W, job, sr, jsr) {
    const [k, a] = job;
    if (k === 'jmp') return synthJump(a[0], a[1], jsr);
    if (k === 'atk') return synthAtk(a, jsr);
    const b = k === 'imp' ? W.makeImpact(a) : k === 'blood' ? W.makeBlood(a) : W.makeBone(a);
    return [b.getChannelData(0)];
  },
  genSfx(jobs, jsr) {
    const c = this.ctx, sr = c.sampleRate, srOf = j => (j[0] === 'jmp' || j[0] === 'atk' ? jsr : sr);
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
      const src = 'const synthJump = ' + synthJump.toString() + ';\n' + 'const synthAtk = ' + synthAtk.toString() + ';\n'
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
  voice(name, vol = 1.25) {
    if (FXQ.sig) FXQ.sig.push('v:' + name);
    if (FXQ.on) { FXQ.fx.push(() => this.voice(name, vol)); return; }
    if (!this.ctx || !this.sfxOn || game.demo) return;
    this.resume();
    const b = this.vbuf[name];
    if (this.vNow) { try { this.vNow.stop(); } catch (e) { /* ignore */ } this.vNow = null; }   // 上一句还没说完：fadeStop 让它 0.08 秒内淡出
    if (!b) {   // 还没解码好或解码失败：退回用 <audio> 播
      try { const a = new Audio(VOICE[name]); a.volume = 1; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); this.vNow = { stop: () => a.pause() }; } catch (e) { /* ignore */ }
      return;
    }
    try {
      const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), d = b.duration; s.buffer = b;
      // 音量包络：开头 0.06 秒淡入、结尾 0.25 秒淡出，不会“啪”地出现、“咔”地断掉
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.06);
      g.gain.setValueAtTime(vol, t + Math.max(0.07, d - 0.25)); g.gain.linearRampToValueAtTime(0.0001, t + d);
      s.connect(g); g.connect(this.master); s.start();
      this.vNow = { stop: () => { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0.0001, n + 0.08); s.stop(n + 0.1); } };
      // 说话时把音乐和其他音效压低，免得盖住人声：0.15 秒慢慢压下去，说完 0.8 秒慢慢回来（不再一下子掉没）
      for (const [node, lo, hi] of [[this.mus, 0.08, 0.2], [this.sfx, 0.55, 0.9]]) {
        node.gain.cancelScheduledValues(t); node.gain.setValueAtTime(node.gain.value, t); node.gain.linearRampToValueAtTime(lo, t + 0.15);
        node.gain.setValueAtTime(lo, t + Math.max(0.16, d - 0.2)); node.gain.linearRampToValueAtTime(hi, t + d + 0.6);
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
    this.playing = true; this.step = 0; this.nextT = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.sched(), 25);
  },
  stopMusic() { this.playing = false; clearInterval(this.timer); },
  // sched / musStep（背景音乐）在 01b_music.js
};
const SOUNDS = {
  swing: a => a.n(0.11, 0.22, 'bandpass', 900, 3200, 0, 1.2),
  // 打击音效：三层合一（低频重击 + 中频碎裂 + 高频风声，见 AU.makeImpact），轻 / 中 / 重 / 爆四档；每次随机挑一种、音高偏一点，连着打不会像复读机
  hit: a => a.buf(a.impS.hit, 0.6, 0, 0.94, 1.08),
  hitM: a => a.buf(a.impS.hitM, 0.7, 0, 0.94, 1.06),
  heavy: a => a.buf(a.impS.heavy, 0.8, 0, 0.95, 1.05),
  crush: a => { a.buf(a.impS.crush, 0.9, 0, 0.96, 1.04); a.o('sine', 52, 30, 0.6, 0.35, 0.01); },   // 爆击再垫一层很低的余震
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
  counter: a => { a.o('sawtooth', 220, 110, 0.18, 0.12); a.o('square', 440, 440, 0.07, 0.08); a.n(0.1, 0.45, 'bandpass', 1500, 600, 0, 2); },
  cancel: (a, n) => { const f = n >= 3 ? 1.5 : n === 2 ? 1.25 : 1; a.n(0.12, 0.45, 'bandpass', 1500 * f, 6000, 0, 1.6); a.o('triangle', 1250 * f, 2400 * f, 0.1, 0.1); a.o('sine', 2500 * f, 2500 * f, 0.18, 0.05, 0.04); },
  block: a => { const p = rnd(0.92, 1.08); a.o('triangle', 1100 * p, 700, 0.08, 0.25); a.o('sine', 2300 * p, 2100, 0.12, 0.06); a.n(0.05, 0.3, 'highpass', 3000, 3000); a.o('sine', 170, 90, 0.06, 0.2); },
  blockH: a => { SOUNDS.block(a); a.o('square', 520, 380, 0.14, 0.08); a.n(0.16, 0.5, 'lowpass', 1400, 250); a.o('sine', 110, 50, 0.18, 0.4); },
  slam: a => { a.n(0.22, 0.7, 'lowpass', 900, 120); a.o('sine', 95, 35, 0.28, 0.6); a.n(0.3, 0.2, 'bandpass', 600, 200, 0.05, 0.8); },
  wall: a => { a.n(0.2, 0.6, 'bandpass', 500, 180, 0, 1.2); a.o('square', 75, 40, 0.2, 0.15); a.n(0.05, 0.5, 'highpass', 2500, 2500, 0.01); },
  jump: a => a.o('square', 260, 620, 0.1, 0.06),
  // 跳跃 / 落地（见 synthJump）：隆帝是火焰“呼——”地燃起 + 噼啪，安皇是放电“啪嚓” + 电弧滋滋声
  jumpred: a => a.buf(a.jmpS.redjump, 0.42, 0, 0.95, 1.05), airred: a => a.buf(a.jmpS.redair, 0.4, 0, 0.95, 1.05), landred: a => a.buf(a.jmpS.redland, 0.34, 0, 0.95, 1.05),
  jumpgold: a => a.buf(a.jmpS.goldjump, 0.38, 0, 0.95, 1.05), airgold: a => a.buf(a.jmpS.goldair, 0.36, 0, 0.95, 1.05), landgold: a => a.buf(a.jmpS.goldland, 0.3, 0, 0.95, 1.05),
  // 平A / 技能的属性音效（见 synthAtk）：垫在原来的挥拳 / 打击声上面一层，火是隆帝、电是安皇；出招时由 ELEM_SFX 触发，打中时 el_rx / el_gx
  ...Object.fromEntries(ATK_KINDS.map(k => [`el_${k}`, a => a.buf(a.atkS[k], ATK_VOL[k] || 0.32, 0, 0.94, 1.06)])),
  dash: a => a.n(0.18, 0.3, 'bandpass', 700, 2600, 0, 1.5),
  land: a => a.n(0.08, 0.22, 'lowpass', 600, 200),
  fire: a => { a.n(0.5, 0.45, 'lowpass', 700, 2600, 0, 0.7); a.o('sawtooth', 90, 45, 0.45, 0.12); },
  throw: a => { a.n(0.12, 0.25, 'bandpass', 1200, 3000, 0, 1); a.o('sine', 500, 900, 0.1, 0.08); },
  splat: a => { a.n(0.22, 0.6, 'lowpass', 900, 250); a.o('sine', 300, 80, 0.15, 0.25); },
  ting: a => { a.o('sine', 2600, 2600, 0.35, 0.16); a.o('sine', 3900, 3900, 0.25, 0.08, 0.03); },
  laser: a => { a.o('sawtooth', 1600, 260, 0.5, 0.13); a.o('square', 820, 180, 0.5, 0.06); a.n(0.5, 0.15, 'bandpass', 3000, 800, 0, 2); },
  shutter: a => { a.n(0.035, 0.6, 'highpass', 3500, 3500); a.n(0.05, 0.45, 'highpass', 2500, 2500, 0.07); a.o('sine', 1760, 1760, 0.12, 0.07, 0.12); },
  beep: a => { a.o('square', 1320, 1320, 0.06, 0.06); a.o('square', 1320, 1320, 0.06, 0.06, 0.1); },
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
  ko: a => { SOUNDS.heavy(a); a.o('sawtooth', 500, 50, 1.1, 0.25); a.n(1.0, 0.4, 'lowpass', 2000, 100, 0.05); },
  // K.O. 的致命一击：小声一点的重击（这一下本来的打击声照样响），完整的 K.O. 声随后跟着画面来
  koHit: a => { a.buf(a.impS.heavy, 0.45, 0, 0.95, 1.05); a.o('sine', 80, 40, 0.18, 0.2); },
  // 被 K.O. 的人摔到地上：一声低沉的轰响 + 骨头碎裂声 + 尘土的沙沙声
  koLand: a => { a.n(0.5, 0.85, 'lowpass', 520, 60); a.o('sine', 72, 28, 0.6, 0.6); a.buf('boneL', 1.1, 0.02, 0.9, 1); a.n(0.4, 0.25, 'bandpass', 700, 220, 0.05, 0.8); },
  select: a => { a.o('square', 660, 660, 0.06, 0.08); a.o('square', 990, 990, 0.09, 0.08, 0.06); },
  deny: a => { a.o('square', 220, 220, 0.07, 0.08); a.o('square', 160, 160, 0.09, 0.08, 0.08); },
  round: a => { a.o('sawtooth', 220, 220, 0.35, 0.12); a.o('sawtooth', 330, 330, 0.35, 0.1); a.o('sine', 110, 110, 0.5, 0.3); },
  fight: a => { a.n(0.4, 0.5, 'bandpass', 500, 3000, 0, 1); a.o('sawtooth', 440, 440, 0.5, 0.12); a.o('sawtooth', 660, 660, 0.5, 0.1); a.o('sine', 110, 55, 0.6, 0.4); },
  charge: a => { a.o('sawtooth', 120, 600, 0.5, 0.08); a.n(0.5, 0.2, 'bandpass', 400, 3000, 0, 3); },
  dragon: a => { a.n(1.2, 0.6, 'lowpass', 400, 1800, 0, 0.8); a.o('sawtooth', 80, 40, 1.2, 0.25); a.o('sawtooth', 120, 60, 1.0, 0.15, 0.1); },
  parry: a => { a.o('triangle', 2400, 1800, 0.25, 0.14); a.o('sine', 3600, 3000, 0.3, 0.08, 0.02); a.n(0.08, 0.5, 'highpass', 4000, 4000); a.o('square', 600, 300, 0.06, 0.08); },
  bell: a => { a.o('square', 540, 540, 0.5, 0.06); a.o('triangle', 810, 790, 0.6, 0.1); a.o('sine', 1350, 1300, 0.4, 0.05, 0.01); a.n(0.04, 0.4, 'bandpass', 2500, 2500); },
  emote: a => { a.o('triangle', 660, 990, 0.1, 0.09); a.o('sine', 990, 1320, 0.14, 0.07, 0.07); },   // 发表情：轻轻两声上扬
  live: a => { [880, 1175, 1568].forEach((f, i) => a.o('sine', f, f, 0.18, 0.12, i * 0.07)); },
  para: a => { a.o('sawtooth', 70, 60, 0.5, 0.16); for (let i = 0; i < 6; i++) a.o('square', rnd(800, 2400), rnd(300, 900), 0.03, 0.06, i * 0.06); },
  win: a => { [523, 659, 784, 1046].forEach((f, i) => a.o('square', f, f, 0.16, 0.08, i * 0.12)); },
  lose: a => { [392, 330, 262, 196].forEach((f, i) => a.o('triangle', f, f, 0.25, 0.1, i * 0.18)); }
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
  constructor() { this.left = false; this.right = false; this.down = false; this.buf = []; this.emo = 0; }   // emo：这一方刚发的表情编号（0 = 没发）
  press(a) { this.buf.push({ a, t: FRAME }); if (this.buf.length > 12) this.buf.shift(); }
  take(a) { const i = this.buf.findIndex(b => b.a === a); if (i < 0) return false; this.buf.splice(i, 1); return true; }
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
const ULT_DMG = 0.92;   // 奥义伤害倍率（原来八折，用户要求再提高 15%：0.8 × 1.15）
const ULT_EN_DEF = 0.5;   // 被奥义打中时，挨打方涨的气 ×0.5（防止对面接着放奥义）
const IBITS = { left: 1, right: 2, down: 4, jump: 8, atk: 16, dash: 32, s1: 64, s2: 128, s3: 256, ult: 512 };
const EMO_SHIFT = 10;   // 按键码第 10～12 位是表情编号（见 07c_emote.js）
const PRESS_KEYS = ['jump', 'atk', 'dash', 's1', 's2', 's3', 'ult'];
function applyCode(inp, c) {
  inp.left = !!(c & 1); inp.right = !!(c & 2); inp.down = !!(c & 4);
  for (const k of PRESS_KEYS) if (c & IBITS[k]) inp.press(k);
  const e = (c >> EMO_SHIFT) & 7; if (e) inp.emo = e;   // 表情编号：攒着，等 tick 真正往前走时再用掉（打击停顿时不丢）
}
const KEYMAP = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down',
  KeyW: 'jump', ArrowUp: 'jump', KeyK: 'jump', KeyJ: 'atk', KeyL: 'dash', KeyU: 's1', KeyI: 's2', KeyO: 's3',
  Space: 'ult', KeyP: 'pause', Escape: 'pause'
};
