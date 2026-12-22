// ================= 背景音乐：「太鼓决斗」（用户从三种里选的） =================
// 只出声，不碰任何对战状态：下面只读 game，联机两边各放各的，不影响同步。
// 音乐离线做好（真乐器采样：大太鼓、三味线、低音弦乐、合唱、铜管、尺八，做法见 assets/music/make_music.py），
// 切成 11 段、每段 4 小节（132 拍/分钟，约 7.3 秒）加一截余音，浏览器里按小节线一段接一段放，接缝处余音自然叠过去。
//   menu 主页 / 选人 / 结算：t0～t2，鼓放慢成心跳，尺八慢慢吹
//   fight 对战：f0～f4，由稀到密，f3 是只有鼓的一段，打击声最清楚
//   last 决胜局或有人残血：l0～l2，底鼓翻倍、合唱和高八度的旋律；下一条小节线就切过去
// 音量会跟着场面慢慢走（musLevel）：放奥义时退到没有、打完再回来；K.O. 和胜负画面压低，让给胜负的声音。所有切换都是渐入渐出，不会突然没了、突然冒出来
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
    if (g.mode !== 'fight') return 'menu';   // 胜负画面也算：安静的那一组轻轻垫着，接到结算和主页
    if (g.train || !g.p1 || !g.p2) return 'fight';
    // 进了「决胜」就放到这一回合结束，不会因为血量变化来回切
    const hot = (g.p1.wins >= 1 && g.p2.wins >= 1) || Math.min(g.p1.hp / g.p1.maxHp, g.p2.hp / g.p2.maxHp) < MUS.last;
    if (hot) return 'last';
    return this.mList === 'last' && g.phase !== 'intro' ? 'last' : 'fight';
  },
  // 现在音乐该有多大声、用几秒走到：[音量, 秒]
  musLevel(now) {
    const g = game, f = g.fin;
    if (g.mode === 'finale' && f) return (f.part === 0 ? f.t > 170 : f.t > 150) ? [0.7, 2.5] : [0.12, 1.2];   // 胜 / 负的声音响完，音乐再慢慢浮上来
    if (g.mode !== 'fight') return [1, 2];
    const ult = g.cutin || g.react || [g.p1, g.p2].some(F => F && F.actName === F.id + '_ult'); if (ult) this.mUlt = now;
    if (ult || (this.mUlt !== undefined && now - this.mUlt < 0.4)) return [0, 0.9];   // 放奥义：音乐全退
    if (g.paused) return [0.4, 0.6];
    if (g.phase === 'ko' || g.phase === 'timeup') return [0.45, 1.2];
    return [1, 2.2];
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
    const c = this.ctx; this.mlv = c.createGain(); this.mlv.connect(this.mus); this.mg = c.createGain(); this.mg.connect(this.mlv);   // mlv：跟着场面渐入渐出；mg：重击时让一让。都不动玩家调的音量
    this.mLv = { a: 0, b: 0, t: 0, d: 1 }; this.mlv.gain.value = 0;
  },
  // 音量在 d 秒里平滑走到 v（两头慢、中间快）；中途改主意就从当时的音量接着走
  musLvAt(t) { const L = this.mLv, k = clamp((t - L.t) / L.d, 0, 1); return L.a + (L.b - L.a) * k * k * (3 - 2 * k); },
  musTo(v, d, t) {
    if (this.mLv.b === v) return; const a = this.musLvAt(t), g = this.mlv.gain; this.mLv = { a, b: v, t, d };
    g.cancelScheduledValues(t); g.setValueAtTime(a, t); for (let i = 1; i <= 12; i++) g.linearRampToValueAtTime(this.musLvAt(t + d * i / 12), t + d * i / 12);
  },
  musSeg(k, t, fade = 0) {   // fade：这一段用几秒浮上来
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.mbuf[k]; s.connect(g); g.connect(this.mg);
    if (fade) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + fade * 0.5); g.gain.linearRampToValueAtTime(1, t + fade); } s.start(t);
    this.mOn = this.mOn.filter(x => x.end > c.currentTime).concat([{ s, g, t, end: t + s.buffer.duration, in: fade }]);
  },
  // 正在放的从 t 时刻起用 fade 秒淡出
  musFade(t, fade) {
    for (const o of this.mOn) try {
      if (o.t >= t) { o.s.stop(0); o.g.gain.value = 0; continue; }   // 排好了还没响的那一段：不要了
      const k = o.in ? clamp((t - o.t) / o.in, 0, 1) : 1, v = k < 0.5 ? k * 1.4 : 0.4 + k * 0.6;   // 还没浮满就要退：从当时的音量退
      o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(v, t); o.g.gain.linearRampToValueAtTime(v * 0.35, t + fade * 0.5); o.g.gain.linearRampToValueAtTime(0, t + fade); o.s.stop(t + fade + 0.02);
    } catch (e) { /* ignore */ }
    this.mOn = [];
  },
  musPick() {   // 这一组里的下一段；还没解码好就跳过
    const L = MUS.lists[this.mList]; if (!L) return null;
    for (let i = 0; i < L.length; i++) { const k = L[(this.mIdx + i) % L.length]; if (this.mbuf[k]) { this.mIdx = (this.mIdx + i + 1) % L.length; return k; } }
    return null;
  },
  sched() {
    const c = this.ctx, now = c.currentTime; this.musInit();
    if (!this.musOn) {
      if (this.mList) { this.musFade(now, 0.6); this.mList = ''; this.mLv = { a: 0, b: 0, t: now, d: 1 }; this.mlv.gain.cancelScheduledValues(now); this.mlv.gain.setValueAtTime(0, now + 0.65); }
      return;
    }
    const want = this.musWant();
    if (want !== this.mList) {
      const swap = this.mList && this.mList !== 'menu' && want !== 'menu';
      if (swap && now < this.mNext) {   // 对战 ↔ 决胜：等到下一条小节线，新的浮上来、旧的退下去，叠着过半小节
        const n = Math.ceil((now + 0.06 - this.mBar0) / MUS.bar), t = this.mBar0 + n * MUS.bar;
        this.mList = want; this.mIdx = 0; const k = this.musPick();
        if (k) { this.musFade(t, MUS.bar); this.musSeg(k, t, MUS.bar * 0.5); this.mBar0 = t; this.mNext = t + MUS.bar * MUS.segBars; }
      } else {   // 主页 / 对战 / 胜负画面之间：旧的慢慢退，新的叠着慢慢浮上来
        const bt = MUS.bar / 4, on = this.mOn.length > 0;   // 新的从旧的下一拍进来，两边鼓点对得上
        this.mNext = on ? this.mBar0 + Math.ceil((now + 0.1 - this.mBar0) / bt) * bt : now + 0.1;
        this.musFade(now, 1.8); this.mList = want; this.mIdx = 0; this.mIn = on ? 1.8 : 0;
      }
    }
    if (this.mNext < now) this.mNext = now + 0.05;   // 切到后台回来，时间早过了：从现在接着放
    if (this.mNext < now + 0.3) {
      const k = this.musPick(); if (!k) { this.mNext = now + 0.2; return; }
      this.musSeg(k, this.mNext, this.mIn || 0); this.mIn = 0; this.mBar0 = this.mNext; this.mNext += MUS.bar * MUS.segBars;
    }
    const [v, d] = this.musLevel(now); this.musTo(v, d, now);   // 第一段排好了才开始往上走，刚打开时也是慢慢出来
  },
  musRamp(t, pts) { const g = this.mg.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); for (const [v, d] of pts) g.linearRampToValueAtTime(v, t + d); },
  // 重击时音乐轻轻让一下，这一下才听得清：不压到底，回来也慢，听不出断
  musDip(v, hold) {
    if (!this.mg) return; this.musRamp(this.ctx.currentTime, [[v, 0.05], [v, 0.05 + hold], [1, 0.8 + hold]]);
  }
});
