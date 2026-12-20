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

// ================= 音效（WebAudio 合成，无需外部文件） =================
const AU = {
  ctx: null, master: null, sfx: null, mus: null, nb: null,
  sfxOn: true, musOn: true, playing: false, timer: null, step: 0, nextT: 0,
  init() {
    if (this.ctx) { this.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.7; this.master.connect(c.destination);
    // 音效先过一个压缩器再进总音量：打击音效叠了好几层，压一下免得爆音（语音压低音效用的是 this.sfx 的音量，不受影响）
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9;
    try { const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 10; k.ratio.value = 5; k.attack.value = 0.002; k.release.value = 0.12; this.sfx.connect(k); k.connect(this.master); } catch (e) { this.sfx.connect(this.master); }
    this.mus = c.createGain(); this.mus.gain.value = 0.2; this.mus.connect(this.master);
    const len = c.sampleRate * 1.5;
    this.nb = c.createBuffer(1, len, c.sampleRate);
    const d = this.nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.impS = {}; for (const k in this.IMPACT) this.impS[k] = [0, 1, 2, 3].map(() => this.makeImpact(k));
    this.bloodS = {}; for (const k in this.BLOOD) this.bloodS[k] = [0, 1, 2].map(() => this.makeBlood(k));
    this.boneS = [0, 1, 2].map(() => this.makeBone(false)); this.boneL = [0, 1, 2].map(() => this.makeBone(true));
    this.resume(); this.loadVoice();
  },
  // 喷血声：三层合成，开声音时生成几种，每次随机挑一个（只是声音，不碰对战状态）。比打击声晚 25 毫秒出来、也更响，一听就知道见血了
  //   第一层 湿爆“噗”：共振很强的滤波器从低往上扫，像一包液体被打爆，带一点低音
  //   第二层 喷射“嗤——”：2～5 kHz 的嘶声，响度不停乱抖（血是一股一股喷出去的），慢慢变暗变小，是听出“喷血”的关键
  //   第三层 血滴“啪嗒”：喷出去的血点落下，几声湿的小拍击，越重的档落得越多、越晚
  BLOOD: {
    //      长度  噗(衰减,扫到Hz)  喷射(长度,中心Hz) 抖动  滴数  落地起始
    blood:  [0.45, 0.05, 1600, 0.2, 3800, 0.55, 3, 0.16],
    bloodL: [0.75, 0.07, 1900, 0.38, 3400, 0.7, 6, 0.22],
    bloodX: [1.1, 0.09, 2100, 0.6, 3000, 0.8, 11, 0.26]
  },
  makeBlood(lv) {
    const [L, popT, popF, sprL, sprF, flut, nDrop, dropT] = this.BLOOD[lv];
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * L), R = Math.random, TWO = Math.PI * 2;
    const pop = new Float32Array(len), spr = new Float32Array(len), drp = new Float32Array(len);
    // 状态变量滤波器的一步（返回 [低通, 带通]）
    const svf = (st, x, fc, q) => { const F = 2 * Math.sin(Math.PI * Math.min(fc, sr * 0.2) / sr); st[0] += F * st[1]; const hi = x - st[0] - q * st[1]; st[1] += F * hi; return st; };
    // —— 第一层：湿爆“噗” ——
    let st = [0, 0], ph = 0; const p0 = 220 * (0.85 + R() * 0.3), p1 = popF * (0.85 + R() * 0.3);
    for (let i = 0; i < len; i++) {
      const t = i / sr, fc = p0 * Math.pow(p1 / p0, Math.min(1, t / (popT * 1.4))), env = Math.min(1, t / 0.002) * Math.exp(-t / popT);
      svf(st, R() * 2 - 1, fc, 0.12);   // q 很小 = 共振很强，听起来“湿”
      ph += TWO * (90 + 60 * Math.exp(-t / 0.015)) / sr;
      pop[i] = (st[1] * 0.8 + Math.sin(ph) * 0.5 * Math.exp(-t / 0.04)) * env;
    }
    // —— 第二层：喷射“嗤——” ——
    st = [0, 0]; let am = 1, amT = 0, lp = 0, sm = 0; const sl = sprL * (0.85 + R() * 0.3), d0 = 0.012;
    for (let i = 0; i < len; i++) {
      const t = i / sr; if (t < d0) continue; const u = t - d0;
      if (--amT <= 0) { am = 1 - flut + flut * R(); amT = Math.floor(sr * (0.008 + R() * 0.02)); }   // 一股一股的
      lp += (am - lp) * 0.004;
      const fc = sprF * (1 - 0.45 * Math.min(1, u / sl)) * (0.9 + 0.2 * lp);
      svf(st, R() * 2 - 1, fc, 0.7);
      const env = Math.min(1, u / 0.01) * (u < sl ? 1 - 0.55 * u / sl : 0.45 * Math.exp(-(u - sl) / 0.05));
      sm += (st[1] - sm) * 0.45;   // 去掉最尖的嘶嘶声
      spr[i] = sm * env * lp;
    }
    // —— 第三层：血滴“啪嗒” ——
    for (let k = 0; k < nDrop; k++) {
      const t0 = dropT * (0.7 + R() * 0.3) + R() * (L - dropT - 0.08), s0 = Math.floor(t0 * sr), a = 0.4 + R() * 0.6, f0 = 500 + R() * 700, n = Math.min(len - s0, Math.floor(sr * 0.05));
      let q1 = 0, b = [0, 0], fph = 0;
      for (let j = 0; j < n; j++) {
        const tt = j / sr; q1 += ((R() * 2 - 1) - q1) * 0.3;
        svf(b, q1, f0 * (1 + tt * 18), 0.25); fph += TWO * f0 * 1.6 * (1 + tt * 25) / sr;   // 水滴的音高往上翘
        drp[s0 + j] += a * (b[1] * Math.exp(-tt / 0.006) + 0.35 * Math.sin(fph) * Math.exp(-tt / 0.012));
      }
    }
    const norm = x => { let p = 0; for (let i = 0; i < len; i++) p = Math.max(p, Math.abs(x[i])); return p || 1; };
    const gP = 0.85 / norm(pop), gS = 0.75 / norm(spr), gD = 0.45 / norm(drp);
    const buf = c.createBuffer(1, len, sr), o = buf.getChannelData(0), fade = Math.floor(sr * 0.02);
    for (let i = 0; i < len; i++) o[i] = Math.tanh((pop[i] * gP + spr[i] * gS + drp[i] * gD) * 1.2);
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
    if (this.vNow) { try { this.vNow.stop(); } catch (e) { /* ignore */ } this.vNow = null; }
    if (!b) {   // 还没解码好或解码失败：退回用 <audio> 播
      try { const a = new Audio(VOICE[name]); a.volume = 1; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); this.vNow = { stop: () => a.pause() }; } catch (e) { /* ignore */ }
      return;
    }
    try {
      const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol;
      s.connect(g); g.connect(this.master); s.start(); this.vNow = s;
      // 说话时把音乐和其他音效压低，免得盖住人声
      for (const [node, lo, hi] of [[this.mus, 0.05, 0.2], [this.sfx, 0.45, 0.9]]) {
        node.gain.cancelScheduledValues(t); node.gain.setValueAtTime(lo, t);
        node.gain.setValueAtTime(lo, t + b.duration); node.gain.linearRampToValueAtTime(hi, t + b.duration + 0.3);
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
  // 喷血：湿爆“噗” + 喷射“嗤——” + 血滴“啪嗒”三层（见 AU.makeBlood），中击 / 重击 / 爆击三档；比打击声晚 25 毫秒、更响，打击声盖不住
  blood: a => a.buf(a.bloodS.blood, 0.85, 0.025, 0.92, 1.08),
  bloodL: a => a.buf(a.bloodS.bloodL, 0.95, 0.025, 0.93, 1.07),
  bloodX: a => a.buf(a.bloodS.bloodX, 1.1, 0.025, 0.94, 1.06),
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
  select: a => { a.o('square', 660, 660, 0.06, 0.08); a.o('square', 990, 990, 0.09, 0.08, 0.06); },
  deny: a => { a.o('square', 220, 220, 0.07, 0.08); a.o('square', 160, 160, 0.09, 0.08, 0.08); },
  round: a => { a.o('sawtooth', 220, 220, 0.35, 0.12); a.o('sawtooth', 330, 330, 0.35, 0.1); a.o('sine', 110, 110, 0.5, 0.3); },
  fight: a => { a.n(0.4, 0.5, 'bandpass', 500, 3000, 0, 1); a.o('sawtooth', 440, 440, 0.5, 0.12); a.o('sawtooth', 660, 660, 0.5, 0.1); a.o('sine', 110, 55, 0.6, 0.4); },
  charge: a => { a.o('sawtooth', 120, 600, 0.5, 0.08); a.n(0.5, 0.2, 'bandpass', 400, 3000, 0, 3); },
  dragon: a => { a.n(1.2, 0.6, 'lowpass', 400, 1800, 0, 0.8); a.o('sawtooth', 80, 40, 1.2, 0.25); a.o('sawtooth', 120, 60, 1.0, 0.15, 0.1); },
  parry: a => { a.o('triangle', 2400, 1800, 0.25, 0.14); a.o('sine', 3600, 3000, 0.3, 0.08, 0.02); a.n(0.08, 0.5, 'highpass', 4000, 4000); a.o('square', 600, 300, 0.06, 0.08); },
  bell: a => { a.o('square', 540, 540, 0.5, 0.06); a.o('triangle', 810, 790, 0.6, 0.1); a.o('sine', 1350, 1300, 0.4, 0.05, 0.01); a.n(0.04, 0.4, 'bandpass', 2500, 2500); },
  live: a => { [880, 1175, 1568].forEach((f, i) => a.o('sine', f, f, 0.18, 0.12, i * 0.07)); },
  para: a => { a.o('sawtooth', 70, 60, 0.5, 0.16); for (let i = 0; i < 6; i++) a.o('square', rnd(800, 2400), rnd(300, 900), 0.03, 0.06, i * 0.06); },
  win: a => { [523, 659, 784, 1046].forEach((f, i) => a.o('square', f, f, 0.16, 0.08, i * 0.12)); },
  lose: a => { [392, 330, 262, 196].forEach((f, i) => a.o('triangle', f, f, 0.25, 0.1, i * 0.18)); }
};
const sfx = n => AU.play(n);

// ================= 输入 =================
class Input {
  constructor() { this.left = false; this.right = false; this.down = false; this.buf = []; }
  press(a) { this.buf.push({ a, t: FRAME }); if (this.buf.length > 12) this.buf.shift(); }
  take(a) { const i = this.buf.findIndex(b => b.a === a); if (i < 0) return false; this.buf.splice(i, 1); return true; }
  prune() { if (this.buf.length) this.buf = this.buf.filter(b => FRAME - b.t <= 8); }
  clear() { this.left = this.right = this.down = false; this.buf.length = 0; }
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
const PRESS_KEYS = ['jump', 'atk', 'dash', 's1', 's2', 's3', 'ult'];
function applyCode(inp, c) {
  inp.left = !!(c & 1); inp.right = !!(c & 2); inp.down = !!(c & 4);
  for (const k of PRESS_KEYS) if (c & IBITS[k]) inp.press(k);
}
const KEYMAP = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down',
  KeyW: 'jump', ArrowUp: 'jump', KeyK: 'jump', KeyJ: 'atk', KeyL: 'dash', KeyU: 's1', KeyI: 's2', KeyO: 's3',
  Space: 'ult', KeyP: 'pause', Escape: 'pause'
};
