// ================= 背景音乐：「黑日之影」（用户从三段试听里选的，配主页「黑日」） =================
// 只出声，不碰任何对战状态：下面只读 game，联机两边各放各的，不影响同步。
// 音乐离线做好（管风琴、低音弦乐、合唱、钢琴、大鼓，做法见 assets/music/make_music.py），144 拍/分钟、C 小调，每段 4 小节，前后带 50 毫秒互补的淡入淡出。
// 开声音时把它们首尾叠好（叠起来正好等于原来的声音），拼成三条完整的循环：
//   menu 主页 / 选人 / 胜负 / 结算：旋律慢一倍，大提琴 → 影子段 → 全员（40 秒）
//   fight 对战：同一条旋律，三连音往前追（53 秒）
//   last 决胜局或有人残血：双踩、合唱、钟全上，和弦走法跟 fight 一样（27 秒）
// 三条循环对着同一个节拍一直同时在放，换场面只是一条慢慢轻下去、一条慢慢响起来。循环由浏览器的声音线程自己转，
// 画面卡多久音乐都不会断（以前是一段一段临时排，手机一卡就接不上）。
// 旧的「太鼓决斗」留在 assets/music_taiko/，不打包进页面。
const MUS = {
  bar: 60 / 144 * 4, segBars: 4, pre: 0.06, last: 0.3, swap: 2.6,   // pre：每段从正拍前 60 毫秒切起，第一拍在循环开头之后这么久
  lists: { menu: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], fight: ['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'], last: ['l0', 'l1', 'l2', 'l3'] }
};

Object.assign(AU, {
  mLoop: {}, mCh: {}, mList: '',
  // 现在该放哪一条
  musWant() {
    const g = game;
    if (g.mode !== 'fight') return 'menu';
    if (g.train || !g.p1 || !g.p2) return 'fight';
    // 进了「决胜」就放到这一回合结束，不会因为血量变化来回切
    const hot = (g.p1.wins >= 1 && g.p2.wins >= 1) || Math.min(g.p1.hp / g.p1.maxHp, g.p2.hp / g.p2.maxHp) < MUS.last;
    if (hot) return 'last';
    return this.mList === 'last' && g.phase !== 'intro' ? 'last' : 'fight';
  },
  // 现在音乐该有多大声、用几秒走到：[音量, 秒]。一直听得见，放奥义时只轻一点，让打击声在前面（用户试过没有音乐的，说还是有比较好）
  musLevel(now) {
    const g = game;
    if (!this.musOn) return [0, 0.6];
    if (g.mode === 'finale') return [0.75, 2.5];
    if (g.mode !== 'fight') return [1, this.mFast ? 0.3 : 2];
    const ult = g.cutin || g.react || [g.p1, g.p2].some(F => F && F.actName === F.id + '_ult'); if (ult) this.mUlt = now;
    if (ult || (this.mUlt !== undefined && now - this.mUlt < 0.4)) return [0.8, 1.2];
    if (g.paused) return [0.6, 0.8];
    if (g.phase === 'ko' || g.phase === 'timeup') return [0.8, 1.5];
    return [1, 2.2];
  },
  loadMusic() {
    if (this.mLoaded || !this.ctx || typeof MUSIC !== 'object' || !MUSIC) return; this.mLoaded = true;
    const c = this.ctx, keys = [...new Set([].concat(...Object.values(MUS.lists)))], left = {};
    for (const n in MUS.lists) left[n] = new Set(MUS.lists[n]);
    let dc = c; try { dc = new OfflineAudioContext(2, 1, 32000); } catch (e) { /* 老浏览器不让用这个采样率，就按声卡的来 */ }   // 素材就是 32kHz，按原样解码省内存
    const next = () => {
      const k = keys.shift(); if (!k) return; let done = false;
      const go = b => { if (done) return; done = true; if (b) try { this.musAdd(k, b, left); } catch (e) { /* ignore */ } setTimeout(next, 0); };
      try {
        const bin = atob(MUSIC[k].split(',')[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        MUSIC[k] = '';   // 用完就放掉，省内存
        const pr = dc.decodeAudioData(u8.buffer, go, () => go(null)); if (pr && pr.catch) pr.catch(() => go(null));
      } catch (e) { go(null); }
    };
    next();
  },
  // 解码好一段就叠进用到它的循环里：余音叠到下一段开头，最后一段的余音绕回最前面，所以整圈没有接缝
  musAdd(k, b, left) {
    const sr = b.sampleRate;
    for (const n in MUS.lists) {
      const L = MUS.lists[n]; if (!L.includes(k)) continue; const len = Math.round(L.length * MUS.segBars * MUS.bar * sr), B = this.mLoop[n] || (this.mLoop[n] = this.ctx.createBuffer(2, len, sr));
      for (let ch = 0; ch < 2; ch++) {
        const o = B.getChannelData(ch), x = b.getChannelData(Math.min(ch, b.numberOfChannels - 1));
        L.forEach((q, i) => { if (q !== k) return; let j = Math.round(i * MUS.segBars * MUS.bar * sr); for (let s = 0; s < x.length; s++) { o[j] += x[s]; if (++j === len) j = 0; } });
      }
      left[n].delete(k); if (!left[n].size) { if (this.hold) this.hold.push(n); else this.musStart(n); }
    }
  },
  // 开场的铁门还关着时（07j_door.js）：先在后台把音乐解码、拼好，记在 hold 里不出声；手指一碰，从第一拍放起，0.3 秒就到正常音量
  musGo() { const L = this.hold; this.hold = null; this.mFast = true; if (this.ctx) for (const n of L || []) this.musStart(n); this.startMusic(); if (this.ctx && this.playing) this.sched(); },
  // 一条循环拼好了：对着同一个节拍开始转，先不出声
  musStart(n) {
    this.musInit(); const c = this.ctx, B = this.mLoop[n], s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.05; if (this.mT0 === undefined) this.mT0 = t;
    s.buffer = B; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.mlv); s.start(t, (t - this.mT0) % B.duration); this.mCh[n] = { s, g, a: 0, b: 0, t: 0, d: 1, eq: 1 };
  },
  // 现在放到第几秒（从某一小节的正拍算起）；没在放就是 null。只给主页对闪电用
  musPos() { return this.musOn && this.mList && this.ctx.state === 'running' ? this.ctx.currentTime - this.mT0 - MUS.pre : null; },
  musInit() { if (this.mlv || !this.ctx) return; this.mlv = this.ctx.createGain(); this.mlv.gain.value = 0; this.mlv.connect(this.mus); this.mLv = { g: this.mlv, a: 0, b: 0, t: 0, d: 1 }; },
  // 音量平滑走到 v（两头慢、中间快），一次排好整段；中途改主意就从当时的音量接着走
  musAt(L, t) { const k = clamp((t - L.t) / L.d, 0, 1); return L.a + (L.b - L.a) * k * k * (3 - 2 * k); },
  musOut(L, t) { const v = this.musAt(L, t); return L.eq ? Math.sin(v * Math.PI / 2) : v; },   // 两条循环互相换时用等功率曲线，换到一半也不会变小声
  musTo(L, v, d, t) {
    if (L.b === v) return; const a = this.musAt(L, t), g = L.g.gain; L.a = a; L.b = v; L.t = t; L.d = d;
    g.cancelScheduledValues(t); g.setValueAtTime(this.musOut(L, t), t); for (let i = 1; i <= 16; i++) g.linearRampToValueAtTime(this.musOut(L, t + d * i / 16), t + d * i / 16);
  },
  sched() {
    const now = this.ctx.currentTime, want = this.musWant();
    if (want !== this.mList && this.mCh[want]) {   // 要换的那条还没拼好就先接着放现在这条
      const first = !this.mList; this.mList = want;
      for (const n in this.mCh) this.musTo(this.mCh[n], n === want ? 1 : 0, first ? 0.05 : MUS.swap, now);
    }
    if (this.mList) { const [v, d] = this.musLevel(now); this.musTo(this.mLv, v, d, now); }
  }
});
