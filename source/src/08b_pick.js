// ================= 联机：进房后一起选角色 =================
// 两个人都进了房间才选，有 15 秒；两边都按了「就选他」就提早开打，时间到就用当下亮着的那个。
// 谁跟谁打由房主一个人说了算：房主的倒数是准的，每秒把剩下的时间告诉对手；对手那边只负责显示和报上自己选了谁。
// 房主等到两边都选定（或时间到）才发开局信息 mt，之后照旧：对手回 rdy，两边从第 0 帧一起开打。
// 两边都实时看得到对方亮着谁、定了没（pk 一变就发）。开打前两边都停在最后结果上 PICK_HOLD 毫秒，
// 照 mt 显示，所以最后看到的一定就是真正开打的，网再慢也一样。
//
// 联机两个人不能用同一个角色（用户 12-24）。谁拿到，也由房主一个人判：
//   · 先按「就选」的拿到；另一边那张卡变暗、写「已被选」、点不下去，正亮着它的人马上被换到别的，并告诉他。
//   · 两边差不多同时按：各自报上按下时倒数还剩多少（t），剩得多的就是先按的。所以房主自己按了也要等一小会儿（PICK_WAIT），
//     等对手可能更早按的那一下传过来，才算定；对手那边要等房主点头（gl）才显示「已定」。
//   · 时间到两个人还亮着同一个：先亮着它的那个人留着（a 大的），另一个换到别的；一样早就算房主的。
// 状态里的两样东西：
//   sel（房主发）{ id 这一次选人的编号, g 对手的代号, st 场地, left 还剩多少毫秒，-1 = 还没开始倒数,
//                 hl 房主定了谁, gl 判给朋友谁, gq 判到朋友第几次按 }
//   pk （两边都发）{ s 对应的 sel.id, c 亮着谁, p 之前亮着谁, k 按了「就选」没, q 第几次按（选定、反悔都加一）,
//                 t 按下时还剩多少毫秒（时间到自动定的是 0）, a 亮起它时还剩多少毫秒, v 人在不在（切到别的 App 就是 0）, n 名字 }
const PICK_MS = 15000;      // 选人时间
const PICK_GRACE = 5000;    // 房主这边到 0 之后，最多再等这么久让对手最后一下传过来（对手那边到 0 会自己选定，平时零点几秒就到；切出去了就不等）
const PICK_WAIT = 100;      // 房主按了「就选」，至少等这么久再算定（网慢会等久一点，最多 0.6 秒）
const PICK_PRE = 99999;     // 还没开始倒数时，「还剩多少」记成这个
const PICK_HOLD2 = 2400;    // 有人刚被换掉角色：开打前多停一会儿
const PICK_HOLD = 800;      // 都定下来之后停一下再开打，让两边都看清楚谁对谁
const PICK_QUIET = 30000;   // 对手一直没回应，等这么久就散
const pageAway = () => document.hidden === true;   // 切到微信 / 别的 App 了

function hostPick() {
  const id = rid(6);
  NET.mt = null;
  netSet({ sel: { id, g: NET.opp, st: SETTINGS.stage, left: -1 }, mt: null, again: null });
  pickOpen(id, SETTINGS.stage);
}
// 朋友这边收到开局信息：先照它把两边的人定住给人看一眼，到时间才回 rdy、开打。有人刚被换掉就多停一会儿，让他看清楚
function pickSet(mt) {
  const P = NET.pk, now = performance.now(), was = SETTINGS.pc, moved = was !== mt.gc;
  NET.phase = 'start'; P.mt = mt; P.lock = true;
  if (moved) {   // 时间到被换掉，或者网太慢房主没等到最后那一下：以真正开打的为准
    SETTINGS.pc = mt.gc; refreshSelect();
    pickNote(mt.hc === was ? `时间到，${pkName(was)}是对手先选的，你用${pkName(mt.gc)}` : `来不及换了，你用${pkName(mt.gc)}`);
  }
  P.goAt = now + (moved || mt.mv || now - P.movedAt < 2000 ? PICK_HOLD2 : PICK_HOLD);
  pickUI();
}
function pickOpen(id, st) {
  NET.phase = 'pick'; NET.note = '';
  NET.pk = { id, st, on: false, end: 0, at: 0, lock: false, quiet: 0, sec: -1, key: '', mt: null, goAt: 0,
    q: 0, t: 0, a: PICK_PRE, prev: null, at0: 0, S: null, sure: false,   // 自己这边：第几次按、按下时 / 亮起时还剩多少、之前亮着谁
    hl: null, gl: null, gq: 0, mv: null, movedAt: -1e9, note: null };    // 房主判的结果；note：正在给人看的提醒
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { /* ignore */ }
  wxGuide(false); $('help').classList.remove('show');
  selNet(true); show('scrSelect'); refreshSelect(); pickSend();
  if (AU.ctx) sfx('ok');
  pickUI();
}
function pickSend() {
  const P = NET.pk; if (!P) return;
  netSet({ pk: { s: P.id, c: SETTINGS.pc, p: P.prev, k: P.lock ? 1 : 0, q: P.q, t: P.t, a: P.a, v: pageAway() ? 0 : 1, n: myName() } });
}
// 对手这一次选人的状态（上一次的不算）
function oppPick() { const o = oppP(), k = o && o.pk; return k && typeof k === 'object' && NET.pk && k.s === NET.pk.id ? k : null; }
const pkName = id => (CHARS[id] ? CHARS[id].defName : '');
const pickLocked = () => !!(NET.pk && (NET.pk.lock || NET.phase !== 'pick'));
const pickLeft = () => { const P = NET.pk; return P.on ? Math.round(clamp(P.end - performance.now(), 0, PICK_MS)) : PICK_PRE; };   // 还剩多少毫秒
const pickOppHas = () => { const P = NET.pk; return NET.role === 'host' ? P.gl : P.S && CHARS[P.S.hl] ? P.S.hl : null; };   // 对手已经拿到谁
// 被换掉时换成谁：之前亮着的那个（没被拿走的话），不然从左到右第一个空的。两边算出来一样
const pickFree = (bad, prev) => (CHARS[prev] && prev !== bad ? prev : SEL_ORDER.find(id => id !== bad));
function pickNote(text) { const P = NET.pk; P.note = { text, end: performance.now() + 4000 }; }
// 点了一张人物卡。对手已经拿到的点不下去
function pickChoose(id) {
  const P = NET.pk; if (pickLocked()) return false;
  if (pickOppHas() === id) { pickNote(`${pkName(id)}已经被对手选了，换一个`); if (AU.ctx) sfx('back'); pickUI(); return false; }
  if (SETTINGS.pc !== id) { P.prev = SETTINGS.pc; SETTINGS.pc = id; P.a = pickLeft(); P.note = null; }
  pickSend(); return true;
}
function pickLock(auto) {
  const P = NET.pk; if (!P || P.lock || NET.phase !== 'pick') return;
  P.lock = true; P.q++; P.t = auto ? 0 : pickLeft(); P.at0 = performance.now(); pickSend();
}
// 自己亮着的被对手拿走了：换到空着的那个，说清楚；时间已经到了就直接替他定
function pickLost() {
  const P = NET.pk, bad = SETTINGS.pc, id = pickFree(bad, P.prev), over = P.on && P.end <= performance.now();
  P.q++; P.lock = P.sure = false; P.hl = null; P.prev = null; P.a = pickLeft(); P.movedAt = performance.now();
  SETTINGS.pc = id; refreshSelect(); if (AU.ctx) sfx('back');
  pickNote(over ? `时间到，${pkName(bad)}是对手先选的，你用${pkName(id)}` : `${pkName(bad)}被对手先选了，先帮你换成${pkName(id)}`);
  if (over) { P.mv = 1; pickLock(true); } else pickSend();
}
// 「就选他」/「再改改」：对手还没选定之前可以反悔
function pickToggle() {
  const P = NET.pk; if (!P || NET.phase !== 'pick') return;
  AU.init(); AU.startMusic();
  if (!P.lock) { pickLock(); sfx('ok'); } else if (!P.on || P.end - performance.now() > 300) { P.lock = P.sure = false; P.hl = null; P.q++; pickSend(); sfx('back'); }
  netProcess(); pickUI();
}
// 房主判：朋友要 c 这个角色（t 按下时剩多少，a 亮起时剩多少，p 他之前亮着谁）
function pickClaim(c, t, a, p) {
  const P = NET.pk, over = P.on && P.end <= performance.now(), same = SETTINGS.pc === c;
  let win = P.hl !== c;
  if (win && same && P.lock) win = t > P.t || (t === P.t && a > P.a);   // 两边都按了，房主还没算定：比谁先
  if (win) { P.gl = c; if (same) pickLost(); return; }
  P.hl = c; P.gl = null;
  if (over) { P.gl = pickFree(c, p); P.mv = 1; }   // 没时间让他重选了，直接换
}
function pickHost(now, k) {
  const P = NET.pk, left = P.on ? P.end - now : PICK_PRE;
  if (P.on && left <= 0) pickLock(true);
  if (k && k.q !== P.gq) {
    P.gq = k.q;
    if (k.k && CHARS[k.c]) pickClaim(k.c, +k.t || 0, +k.a || 0, k.p); else P.gl = null;
  }
  // 时间到了，对手不在或一直没回应：照他最后亮着的来判
  const mute = P.on && left <= 0 && !!k && (!k.v || left < -PICK_GRACE);
  if (mute && !P.gl) pickClaim(CHARS[k.c] ? k.c : pickFree(SETTINGS.pc), 0, +k.a || 0, k.p);
  // 自己按的：等一小会儿，确定对手没有更早按同一个，才算定
  if (P.lock && !P.hl && (left > 0 ? now - P.at0 >= clamp(NET.rtt / 2 + 80, PICK_WAIT, 600) : !!P.gl)) { if (P.gl === SETTINGS.pc) pickLost(); else P.hl = SETTINGS.pc; }
  const s = P.on ? Math.max(0, Math.ceil(left / 1000)) : -1, key = [s, P.hl, P.gl, P.gq].join();
  if (key !== P.sent) { P.sent = key; netSet({ sel: { id: P.id, g: NET.opp, st: P.st, left: P.on ? Math.max(0, Math.round(left)) : -1, hl: P.hl, gl: P.gl, gq: P.gq } }); }
}
// 选人这段的进度；画面每刷新一次叫一次，收到对手消息时也叫一次
function pickTick(now) {
  const P = NET.pk; if (!P || NET.phase !== 'pick') return;
  const k = oppPick();
  if (NET.role === 'host') {
    // 两边的人都在才开始倒数：网页还没打开完、还在微信里发链接，都不会白白扣时间
    if (!P.on && k && k.v && !pageAway()) { P.on = true; P.at = now; P.end = now + PICK_MS; NET.rtts = []; }   // 延迟从这里重新量，切出去那段不算
    if (P.on && pageAway() && P.end <= now) return;   // 房主自己切出去了：回来再判
    pickHost(now, k); if (P.lock && !P.hl && P.gl) pickHost(now, k);
    if (!P.on || !P.hl || !P.gl || pageAway()) return;
    if (NET.rtts.length < 3 && now - P.at < 1500) return;   // 刚连上就都选好了：先把延迟量出来
    hostStart(k, P.gl, P.mv || now - P.movedAt < 2000 ? 1 : 0);
  } else {
    const o = oppP(), S = o && o.sel;
    if (S && S.id === P.id) {
      P.S = S;
      if (typeof S.left === 'number' && S.left >= 0) {
        // 消息在路上会晚到，不会早到：取算出来最早的那个，再扣掉单程延迟，就和房主的倒数对上了
        const e = now + S.left; if (!P.on || e < P.raw) P.raw = e;
        P.on = true; P.end = P.raw - Math.min(1000, NET.rtt / 2);
      }
      if (S.hl === SETTINGS.pc) pickLost();   // 房主先拿到了我亮着的
      else if (P.lock && S.gq === P.q) { if (S.gl === SETTINGS.pc) P.sure = true; else { P.q++; pickSend(); } }   // 刚被判输、房主又放手了：再要一次
    }
    if (P.on && P.end <= now) pickLock(true);
  }
}
// 等太久：只数页面开着的时间，自己切出去的不算
function pickWait(now) {
  const P = NET.pk, dt = Math.min(250, now - (NET.pumpAt || now)); NET.pumpAt = now;
  if (!P || (NET.phase !== 'pick' && NET.phase !== 'start')) return;
  const wait = NET.phase === 'start' || (P.on && P.end - now < -2000);
  P.quiet = wait ? P.quiet + dt : 0;
  if (NET.phase === 'start' && P.mt && now >= P.goAt && !pageAway()) {
    const mt = P.mt; NET.mt = mt; NET.phase = 'play'; netSet({ rdy: mt.id, again: null }); netBegin(mt); return;
  }
  if (P.quiet > PICK_QUIET) { netDrop('对手太久没有回应，已经离开房间'); return; }
  pickUI(now);
}
// 从别的 App 切回来：马上告诉对手，并把刚才没处理的补上
document.addEventListener('visibilitychange', () => { if (NET.pk && (NET.phase === 'pick' || NET.phase === 'start')) { pickSend(); if (!pageAway()) netProcess(); } });

// 现在该给人看的：两边各亮着谁、定了没。开局信息一出来就只照它显示
function pickView() {
  const P = NET.pk, k = oppPick(), mt = NET.phase === 'start' ? P.mt || NET.mt : null, host = NET.role === 'host';
  if (mt) return { me: { id: host ? mt.hc : mt.gc, name: host ? mt.hn : mt.gn, lock: true }, op: { id: host ? mt.gc : mt.hc, name: host ? mt.gn : mt.hn, lock: true } };
  const has = pickOppHas(), c = has || (k && CHARS[k.c] ? k.c : null), mine = host ? !!P.hl : P.sure;
  return { me: { id: SETTINGS.pc, name: myName(), lock: mine, note: P.lock && !mine && performance.now() - P.at0 > 400 ? '正在定…' : '' },
    op: { id: c, name: c ? cleanName(k && k.n) || pkName(c) : '…', lock: !!has, taken: !!has && has !== SETTINGS.pc, note: !k ? '正在进来' : !k.v ? (has ? '已定，切出去了' : '切出去了') : '' } };
}

// ---- 界面：借用选人页，顶上换成两个人的状态和倒数 ----
function selNet(on) {
  $('pkNote').classList.remove('show');
  if (on) soloOff();
  document.querySelector('.sel').classList.toggle('net', !!on);
  $('btnSelBack').textContent = on ? '‹ 离开房间' : '‹ 返回主页';
  for (const i of document.querySelectorAll('#cards .nm')) i.readOnly = !!on;   // 倒数时点到名字不要弹键盘
  if (!on) { seatShow(null); $('btnGo').disabled = false; $('btnGo').classList.remove('ghost'); document.querySelector('.sel').classList.remove('hurry'); $('pkNote').classList.remove('show'); }
}
function pickUI(now = performance.now()) {
  const P = NET.pk; if (!P || !selOpen()) return;
  const k = oppPick(), go = NET.phase === 'start', left = P.on ? clamp(P.end - now, 0, PICK_MS) : PICK_MS, s = Math.ceil(left / 1000);
  const V = pickView(), both = go || (V.me.lock && V.op.lock), same = V.me.id === V.op.id;
  seatShow(V);
  $('dNum').parentNode.style.setProperty('--p', (both ? 0 : left / PICK_MS).toFixed(3));
  if (P.on && !both && s !== P.sec) {   // 最后五秒每秒一声
    if (P.sec > 0 && s <= 5 && s > 0 && AU.ctx && !P.lock) sfx('select');
    P.sec = s;
  }
  const gone = !!k && !k.v;
  const ch = CHARS[SETTINGS.pc];
  const msg = P.quiet > 2500 || (gone && (P.lock || !P.on)) ? '等对手回到游戏…' : both ? `${V.me.name} 对 ${V.op.name}` : !P.on ? '等对手进来，再开始倒数' : P.lock ? '等对手选…' : same ? '你们看中同一个，先按「就选」的拿到' : '时间到就用亮着的这个';
  if (P.note && now > P.note.end && !go) P.note = null;
  const key = [s, msg, P.lock, both, ch.id, P.note && P.note.text].join('|');
  if (key === P.key) return; P.key = key;
  const box = document.querySelector('.sel');
  box.classList.toggle('hurry', P.on && s <= 5 && !both);
  $('dNum').textContent = both ? '·' : s;
  $('pkMsg').textContent = msg;
  const N = $('pkNote'); N.classList.toggle('show', !!P.note); if (P.note) N.textContent = P.note.text;
  $('pkStage').textContent = STAGES[P.st] || '随机场地';
  const b = $('btnGo'); b.textContent = P.lock ? '再改改' : '就选' + ch.defName; b.disabled = both; b.classList.toggle('ghost', P.lock);
}
