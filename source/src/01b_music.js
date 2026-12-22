// ================= 背景音乐：「太鼓决斗」（用户从三种里选的） =================
// 只出声，不碰任何对战状态：下面只读 game，联机两边各放各的，不影响同步。
// 音乐离线做好（真乐器采样：大太鼓、三味线、低音弦乐、合唱、铜管、尺八，做法见 assets/music/make_music.py），
// 切成 11 段、每段 4 小节（132 拍/分钟，约 7.3 秒）加一截余音，浏览器里按小节线一段接一段放，接缝处余音自然叠过去。
//   menu 主页 / 选人 / 结算：t0～t2，鼓放慢成心跳，尺八慢慢吹
//   fight 对战：f0～f4，由稀到密，f3 是只有鼓的一段，打击声最清楚
//   last 决胜局或有人残血：l0～l2，底鼓翻倍、合唱和高八度的旋律；下一条小节线就切过去
//   '' 不放：胜负画面，留给胜利 / 失败的音乐
const MUS = {
  bar: 60 / 132 * 4, segBars: 4, last: 0.3,
  lists: { menu: ['t0', 't1', 't2', 't1'], fight: ['f0', 'f1', 'f2', 'f3', 'f1', 'f4', 'f2', 'f3'], last: ['l0', 'l1', 'l2', 'l1'] }
};
const MUS_KEYS = ['t0', 'f0', 'l0', 't1', 't2', 'f1', 'f2', 'f3', 'f4', 'l1', 'l2'];   // 解码顺序：每种情况的第一段先好

Object.assign(AU, {
  mbuf: {}, mList: '', mIdx: 0, mNext: 0, mBar0: 0, mOn: [],
  // 现在该放哪一组
  musWant() {
    const g = game;
    if (g.mode === 'finale') return '';
    if (g.mode !== 'fight') return 'menu';
    if (g.train || !g.p1 || !g.p2) return 'fight';
    // 进了「决胜」就放到这一回合结束，不会因为血量变化来回切
    const hot = (g.p1.wins >= 1 && g.p2.wins >= 1) || Math.min(g.p1.hp / g.p1.maxHp, g.p2.hp / g.p2.maxHp) < MUS.last;
    if (hot) return 'last';
    return this.mList === 'last' && g.phase !== 'intro' ? 'last' : 'fight';
  },
  loadMusic() {
    if (this.mLoaded || !this.ctx || typeof MUSIC !== 'object' || !MUSIC) return; this.mLoaded = true;
    const c = this.ctx, ks = MUS_KEYS.slice();
    // 一段一段解码，不和音效抢；哪段还没好就先放同组里已经好的
    const next = () => {
      const k = ks.shift(); if (!k) return;
      try {
        const bin = atob(MUSIC[k].split(',')[1]), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        MUSIC[k] = '';   // 用完就放掉，省内存
        let done = false; const go = b => { if (done) return; done = true; if (b) this.mbuf[k] = b; next(); };
        const pr = c.decodeAudioData(u8.buffer, go, () => go(null)); if (pr && pr.catch) pr.catch(() => go(null));
      } catch (e) { next(); }
    };
    next();
  },
  musInit() {
    if (this.mg || !this.ctx) return;
    this.mg = this.ctx.createGain(); this.mg.connect(this.mus);   // 暂停时压低、重击时让一让，都走这一格，不动玩家调的音量
  },
  musSeg(k, t) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.mbuf[k]; s.connect(g); g.connect(this.mg); s.start(t);
    this.mOn = this.mOn.filter(x => x.end > c.currentTime).concat([{ s, g, end: t + s.buffer.duration }]);
  },
  // 正在放的在 t 时刻淡出（fade 秒）
  musFade(t, fade) {
    for (const { s, g } of this.mOn) try { g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + fade); s.stop(t + fade + 0.02); } catch (e) { /* ignore */ }
    this.mOn = [];
  },
  musPick() {   // 这一组里的下一段；还没解码好就跳过
    const L = MUS.lists[this.mList]; if (!L) return null;
    for (let i = 0; i < L.length; i++) { const k = L[(this.mIdx + i) % L.length]; if (this.mbuf[k]) { this.mIdx = (this.mIdx + i + 1) % L.length; return k; } }
    return null;
  },
  sched() {
    const c = this.ctx, now = c.currentTime; this.musInit();
    if (!this.musOn) { if (this.mOn.length) this.musFade(now, 0.1); this.mList = ''; this.mNext = 0; return; }
    const want = this.musWant(), pz = game.paused && game.mode === 'fight';
    if (pz !== this.mPz) { const a = this.mPz === undefined; this.mPz = pz; if (!a) this.musRamp(now, [[pz ? 0.35 : 1, 0.3]]); }
    if (want !== this.mList) {
      const swap = this.mList && want && this.mList !== 'menu' && want !== 'menu';
      if (swap && now < this.mNext) {   // 对战 ↔ 决胜：等到下一条小节线，那一刻直接接上
        const n = Math.ceil((now + 0.06 - this.mBar0) / MUS.bar), t = this.mBar0 + n * MUS.bar;
        this.mList = want; this.mIdx = 0; const k = this.musPick();
        if (k) { this.musFade(t, 0.12); this.musSeg(k, t); this.mBar0 = t; this.mNext = t + MUS.bar * MUS.segBars; }
      } else {   // 主页 / 对战 / 胜负画面之间：旧的淡出，新的马上起
        this.musFade(now, 0.6); this.mList = want; this.mIdx = 0; this.mNext = want ? now + 0.25 : 0;
      }
    }
    if (!this.mList) return;
    if (this.mNext < now) this.mNext = now + 0.05;   // 切到后台回来，时间早过了：从现在接着放
    if (this.mNext < now + 0.3) {
      const k = this.musPick(); if (!k) { this.mNext = now + 0.2; return; }
      this.musSeg(k, this.mNext); this.mBar0 = this.mNext; this.mNext += MUS.bar * MUS.segBars;
    }
  },
  musRamp(t, pts) { const g = this.mg.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); for (const [v, d] of pts) g.linearRampToValueAtTime(v, t + d); },
  // 重击时音乐让一下，这一下才听得清：很快压下去，半秒内回来
  musDip(v, hold) {
    if (!this.mg || this.mPz) return; this.musRamp(this.ctx.currentTime, [[v, 0.02], [v, 0.02 + hold], [1, 0.4 + hold]]);
  }
});
