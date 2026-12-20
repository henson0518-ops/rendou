// ================= 背景音乐：热血摇滚（WebAudio 现场合成，无需外部文件） =================
// 只出声，不碰任何对战状态；联机两边各放各的，不影响同步。
// 168 拍/分钟，E 小调，16 小节一轮（约 23 秒）：
//   第 1–4 小节 主歌：失真吉他“哒-哒哒”飞驰节奏 + 底鼓军鼓
//   第 5–8 小节 主歌加主旋律（铜管味的锯齿波）
//   第 9–16 小节 副歌：长和弦 + 四踩底鼓 + 高昂旋律，最后一小节军鼓滚奏和通鼓过门
const MUS = {
  bpm: 168, steps: 256,
  // 每小节的和弦（根音 MIDI）：吉他根音 / 贝斯根音
  chords: ['E', 'C', 'D', 'B', 'E', 'C', 'D', 'B', 'C', 'D', 'E', 'E', 'C', 'D', 'B', 'E'],
  gtr: { E: 52, C: 48, D: 50, B: 47 },
  bass: { E: 40, C: 36, D: 38, B: 35 },
  // 主旋律：每小节一串 [第几个 16 分音符, 音高, 长度(16 分音符数)]
  lead: {
    4: [[0, 76, 2], [4, 76, 2], [6, 79, 2], [10, 76, 2], [12, 81, 2], [14, 79, 2]],
    5: [[0, 79, 4], [4, 76, 4], [8, 74, 2], [10, 76, 6]],
    6: [[0, 78, 2], [4, 78, 2], [6, 81, 2], [10, 78, 2], [12, 83, 2], [14, 81, 2]],
    7: [[0, 78, 2], [2, 75, 2], [4, 71, 2], [6, 75, 2], [8, 78, 2], [10, 81, 2], [12, 78, 2], [14, 75, 2]],
    8: [[0, 67, 4], [4, 72, 2], [6, 74, 2], [8, 76, 6], [14, 74, 2]],
    9: [[0, 74, 4], [4, 76, 2], [6, 78, 2], [8, 81, 6], [14, 78, 2]],
    10: [[0, 83, 6], [6, 81, 2], [8, 79, 4], [12, 78, 4]],
    11: [[0, 76, 12], [12, 71, 2], [14, 74, 2]],
    12: [[0, 76, 4], [4, 79, 4], [8, 84, 6], [14, 83, 2]],
    13: [[0, 81, 4], [4, 78, 4], [8, 86, 6], [14, 84, 2]],
    14: [[0, 83, 4], [4, 81, 2], [6, 79, 2], [8, 78, 4], [12, 75, 4]],
    15: [[0, 76, 16]]
  },
  // 主歌吉他：飞驰节奏（8 分 + 两个 16 分），重音拍放开一点
  gallop: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1]
};

Object.assign(AU, {
  // 第一次放音乐时搭好音乐自己的效果链：失真吉他、主旋律回声、整体压缩
  musInit() {
    if (this.mb || !this.ctx) return;
    const c = this.ctx;
    const bus = c.createDynamicsCompressor();
    try { bus.threshold.value = -16; bus.knee.value = 8; bus.ratio.value = 4; bus.attack.value = 0.004; bus.release.value = 0.15; } catch (e) { /* ignore */ }
    // 整体比打击音效低一截，打起来音效还能听清
    const out = c.createGain(); out.gain.value = 0.55; bus.connect(out); out.connect(this.mus); this.mb = bus;
    // 失真：tanh 曲线
    const sh = c.createWaveShaper(), cur = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cur[i] = Math.tanh(x * 9) / Math.tanh(9); }
    sh.curve = cur; sh.oversample = '2x';
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.Q.value = 0.9;
    const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1500; pk.gain.value = 4; pk.Q.value = 1;
    const gg = c.createGain(); gg.gain.value = 0.16;
    sh.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(gg); gg.connect(bus);
    this.gIn = sh;
    // 主旋律回声（附点 8 分音符）
    const dl = c.createDelay(1), fb = c.createGain(), wet = c.createGain(), dlp = c.createBiquadFilter();
    dl.delayTime.value = 60 / MUS.bpm * 0.75; fb.gain.value = 0.3; wet.gain.value = 0.28;
    dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(bus);
    this.lIn = c.createGain(); this.lIn.connect(bus); this.lIn.connect(dl);
  },
  // 一个音：振荡器 → (可选)滤波 → 包络
  mt(type, f, t, dur, vol, dest, o = {}) {
    const c = this.ctx, os = c.createOscillator(), g = c.createGain();
    os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.f1) os.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || dur));
    if (o.det) os.detune.value = o.det;
    const a = o.a || 0.004, r = o.r || 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    if (o.sus) { g.gain.setValueAtTime(vol, t + Math.max(a, dur - r)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src = os;
    if (o.vib) {   // 颤音：长音过一会儿再抖
      const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.8;
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.35, dur));
      l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    if (o.lp) {
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.q || 1;
      fl.frequency.setValueAtTime(o.lp, t);
      if (o.lp1) fl.frequency.exponentialRampToValueAtTime(o.lp1, t + Math.min(dur, o.lpT || dur));
      os.connect(fl); src = fl;
    }
    src.connect(g); g.connect(dest); os.start(t); os.stop(t + dur + 0.05);
  },
  // 鼓
  kick(t, v = 1) { this.mt('sine', 170, t, 0.24, 0.95 * v, this.mb, { f1: 42, glide: 0.09 }); this.n(0.012, 0.5 * v, 'highpass', 3000, 3000, t - this.ctx.currentTime, 0.7, this.mb); },
  snare(t, v = 1) {
    const d = t - this.ctx.currentTime;
    this.n(0.16, 0.55 * v, 'highpass', 1800, 1200, d, 0.6, this.mb);
    this.n(0.09, 0.45 * v, 'bandpass', 3500, 2500, d, 0.8, this.mb);
    this.mt('triangle', 210, t, 0.09, 0.5 * v, this.mb, { f1: 150 });
  },
  hat(t, v = 1, open) { this.n(open ? 0.18 : 0.035, 0.16 * v, 'highpass', 8500, 8500, t - this.ctx.currentTime, 0.6, this.mb); },
  crash(t, v = 1) { this.n(1.3, 0.3 * v, 'highpass', 5000, 3500, t - this.ctx.currentTime, 0.5, this.mb); this.n(0.4, 0.2 * v, 'bandpass', 3000, 2000, t - this.ctx.currentTime, 0.6, this.mb); },
  tom(t, f, v = 1) { this.mt('sine', f, t, 0.28, 0.7 * v, this.mb, { f1: f * 0.55, glide: 0.25 }); this.n(0.04, 0.25 * v, 'bandpass', 1200, 800, t - this.ctx.currentTime, 0.8, this.mb); },
  // 失真吉他强力和弦：根音 + 五度 + 八度，左右略微走调更厚
  power(root, t, dur, vol) {
    for (const [iv, dt] of [[0, -7], [0, 7], [7, -5], [12, 4]]) this.mt('sawtooth', midi(root + iv), t, dur, vol, this.gIn, { det: dt, a: 0.003, r: 0.04, sus: true });
  },
  sched() {
    const c = this.ctx, spb = 60 / MUS.bpm / 4;
    this.musInit();
    while (this.nextT < c.currentTime + 0.12) {
      if (this.musOn && !game.paused) this.musStep(this.step, this.nextT);
      this.nextT += spb; this.step = (this.step + 1) % MUS.steps;
    }
  },
  musStep(s, t) {
    this.musInit();
    const spb = 60 / MUS.bpm / 4, bar = s >> 4, k = s & 15, ch = MUS.chords[bar];
    const chorus = bar >= 8, fill = bar === 15 && k >= 8, gr = MUS.gtr[ch], br = MUS.bass[ch];
    // ---- 鼓 ----
    if (k === 0 && (bar % 4 === 0)) this.crash(t, bar === 8 ? 1.3 : 1);
    if (fill) {   // 过门：军鼓 16 分滚奏 + 通鼓往下走
      if (k < 12) this.snare(t, 0.5 + (k - 8) * 0.12);
      else this.tom(t, [220, 175, 140, 105][k - 12], 1);
      if (k === 8 || k === 12) this.kick(t);
    } else if (chorus) {
      if (k % 4 === 0) this.kick(t);
      if (k === 4 || k === 12) this.snare(t);
      if (k % 2 === 0) this.hat(t, k % 4 === 2 ? 1.2 : 0.7, k % 4 === 2);
      else this.hat(t, 0.4);
    } else {
      if (k === 0 || k === 3 || k === 8 || k === 10 || (bar % 2 === 1 && k === 14)) this.kick(t);
      if (k === 4 || k === 12) this.snare(t);
      if (bar % 4 === 3 && k === 15) this.snare(t, 0.6);
      this.hat(t, k % 4 === 0 ? 1 : 0.6);
    }
    // ---- 吉他 ----
    if (chorus) {
      if (fill) { if (k === 8) this.power(gr, t, spb * 8, 0.5); }
      else if (k === 0 || k === 8) this.power(gr, t, spb * (k === 0 ? 7.6 : 5.6), 0.45);
      else if (k === 14) this.power(gr, t, spb * 0.8, 0.4);
    } else if (MUS.gallop[k]) {
      const acc = k === 0 || k === 8;
      this.power(gr, t, spb * (acc ? 1.8 : 0.7), acc ? 0.5 : 0.34);
    }
    // ---- 贝斯：一直 8 分音符往前推，副歌每拍末尾加八度跳 ----
    if (k % 2 === 0 || (chorus && k % 4 === 3)) {
      const n = br + (chorus && k % 4 === 3 ? 12 : 0);
      this.mt('sawtooth', midi(n), t, spb * 1.7, 0.32, this.mb, { lp: 1100, lp1: 260, lpT: 0.12, q: 2, sus: true, r: 0.03 });
      this.mt('sine', midi(n - 12), t, spb * 1.7, 0.28, this.mb, { sus: true, r: 0.03 });
    }
    // ---- 主旋律（铜管味：双锯齿 + 下八度方波，滤波一下张开）----
    const L = MUS.lead[bar];
    if (L) for (const [st, note, len] of L) {
      if (st !== k) continue;
      const dur = spb * len * 0.95, f = midi(note), vib = len >= 4;
      this.mt('sawtooth', f, t, dur, 0.11, this.lIn, { det: -9, lp: 1200, lp1: 4200, lpT: 0.06, a: 0.012, r: 0.08, sus: true, vib });
      this.mt('sawtooth', f, t, dur, 0.11, this.lIn, { det: 9, lp: 1200, lp1: 4200, lpT: 0.06, a: 0.012, r: 0.08, sus: true, vib });
      this.mt('square', f / 2, t, dur, 0.05, this.lIn, { lp: 1800, a: 0.012, r: 0.08, sus: true });
    }
  }
});
