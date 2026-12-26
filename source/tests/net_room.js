// 用法：node source/tests/net_room.js   （可选环境变量 LAT/JIT 毫秒延迟，DUR 秒）
const path = require('path'), os = require('os'), fsx = require('fs');
const ROOT = path.resolve(__dirname, '../..');            // 仓库根目录（打包好的 index.html 在这里）
const S = path.join(os.tmpdir(), 'rendou-shots') + '/'; fsx.mkdirSync(S, { recursive: true });
// 两个页面 + 模拟 room（presence 约 30 次/秒合并发送、带延迟抖动），AI 双方对打，检查帧同步
const { chromium } = require('playwright');

const BASE = +(process.env.LAT || 60), JIT = +(process.env.JIT || 80), DUR = +(process.env.DUR || 150);
const MOCK = ME => `(() => {
  const ME = ${JSON.stringify(ME)};
  const peers = new Map(); let myPres = {}; const hs = [];
  const mk = (peer, pres, me) => Object.freeze({ peer, by: null, isMe: me, sameTab: me, kind: 'viewer', guest: false, presence: Object.freeze(pres), updatedAt: Date.now() });
  peers.set(ME, mk(ME, {}, true));
  const snap = () => Object.freeze(Array.from(peers.values()));
  const deliver = (j, l, u) => { const ps = snap(); for (const h of hs) h({ peers: ps, joined: j, left: l, updated: u }); };
  window.__mockRoomUpdate = (peer, pres) => {
    if (pres === null) { const p = peers.get(peer); if (p) { peers.delete(peer); deliver([], [p], []); } return; }
    const isNew = !peers.has(peer), p = mk(peer, pres, false); peers.set(peer, p);
    deliver(isNew ? [p] : [], [], isNew ? [] : [p]);
  };
  const room = {
    presence(patch) {
      for (const k in patch) { if (patch[k] === null) delete myPres[k]; else myPres[k] = JSON.parse(JSON.stringify(patch[k])); }
      const s = JSON.stringify(myPres); if (s.length > 4096) return Promise.reject({ code: 'invalid_argument', message: 'too big ' + s.length });
      peers.set(ME, mk(ME, JSON.parse(s), true)); window.__relayPresence(s); return Promise.resolve();
    },
    peers: snap,
    onPeers(fn) { hs.push(fn); setTimeout(() => fn({ peers: snap(), joined: snap(), left: [], updated: [] }), 0); return () => {}; },
    connected: () => true, onConnection(fn) { setTimeout(() => fn(true), 0); return () => {}; },
    emit: () => Promise.resolve(), on: () => () => {}, join: () => Promise.reject({ code: 'not_permitted' })
  };
  window.claude = { use: async n => (n === 'room' ? room : null) };
})();`;

(async () => {
  const b = await chromium.launch();
  const pages = {}, latest = {}, timers = {}, lastAt = {}, maxSize = { A: 0, B: 0 };
  const errs = [];
  for (const id of ['A', 'B']) {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await c.newPage(); pages[id] = p;
    p.on('pageerror', e => errs.push(id + ' PAGEERR ' + e.message + '\n' + e.stack));
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(id + ' ' + m.type() + ' ' + m.text()); });
    await p.exposeBinding('__relayPresence', (src, s) => {
      latest[id] = s; maxSize[id] = Math.max(maxSize[id], s.length);
      if (timers[id]) return;
      timers[id] = setTimeout(() => {
        timers[id] = null; const snap = latest[id];
        for (const o of ['A', 'B']) if (o !== id) {
          const key = id + o; let at = Date.now() + BASE + Math.random() * JIT;
          if (at < (lastAt[key] || 0)) at = lastAt[key]; lastAt[key] = at;
          setTimeout(() => { if (pages[o] && !pages[o].isClosed()) pages[o].evaluate(([peer, s]) => window.__mockRoomUpdate(peer, s === null ? null : JSON.parse(s)), ['peer' + id, snap]).catch(() => {}); }, at - Date.now());
        }
      }, 33);
    });
    await p.addInitScript(MOCK('peer' + id) + ';window.__NODOOR = 1;');
    await p.goto('file://' + path.join(ROOT, 'index.html'));
  }
  const A = pages.A, B = pages.B;
  await A.waitForTimeout(2000);
  for (const p of [A, B]) await p.evaluate(() => { __ND.NET.botLv = 'hell'; });
  await A.click('#btnOnline'); await B.click('#btnOnline');
  await A.waitForTimeout(300);
  await A.evaluate(() => { document.querySelector('#onStage button[data-v=mall]').click(); });
  await A.click('#btnHost');
  await B.waitForSelector('#onList .room button', { timeout: 5000 });
  await B.screenshot({ path: S + 'n1_lobby.png' });
  await B.click('#onList .room button');
  // 进房后两边一起选角色：各选一个，按「就选他」
  for (const [p, id] of [[A, 'gold'], [B, 'red']]) { await p.waitForFunction(() => __ND.NET.pk, null, { timeout: 8000 }); await p.evaluate(id => document.querySelector('.card.' + id).click(), id); }
  await A.waitForTimeout(600); await A.screenshot({ path: S + 'n1_pick.png' });
  for (const p of [A, B]) await p.evaluate(() => document.getElementById('btnGo').click());
  await A.waitForFunction(() => __ND.game.online && __ND.game.mode === 'fight', null, { timeout: 8000 });
  await B.waitForFunction(() => __ND.game.online && __ND.game.mode === 'fight', null, { timeout: 8000 });
  const info = await A.evaluate(() => ({ D: __ND.NET.D, rtt: __ND.NET.rtt, st: __ND.game.stage, p1: __ND.game.p1.id, p2: __ND.game.p2.id, n1: __ND.game.p1.name, n2: __ND.game.p2.name }));
  console.log('match start', JSON.stringify(info));
  // 记录两边各在第几帧开始播奥义画面 / 受击画面（演出期间帧号停住，所以两边看到的帧号应该完全一样）
  for (const p of [A, B]) await p.evaluate(() => {
    const L = window.__scn = { vs: 0, cut: [], react: [], emo: [], fin: false, acts: {} }; let pc = null, pr = null;
    // 回滚联机：屏幕上先显示的可能是猜出来的画面，所以奥义 / 受击画面只按“已确认”的帧记录
    window.__NETCONF = (F, g, fr) => { const c = !!g.cutin, r = !!(g.react && g.react.t >= 0); if (c && !pc) L.cut.push(fr); for (const F of [g.p1, g.p2]) if (F.emoT === 150) L.emo.push(fr + ':' + F.side + ':' + F.emo); if (r && !pr) L.react.push(fr); pc = c; pr = r; };
    const w = () => { const g = __ND.game; if (g.vs) L.vs = Math.max(L.vs, g.vs.t); if (g.mode === 'finale') L.fin = true; for (const F of [g.p1, g.p2]) if (F && F.actName) L.acts[F.actName] = 1; requestAnimationFrame(w); };
    w();
  });
  const H = { A: new Map(), B: new Map() };
  let shot = 0, t0 = Date.now(), stalls = { A: 0, B: 0 }, maxStall = { A: 0, B: 0 };
  while (Date.now() - t0 < DUR * 1000) {
    await A.waitForTimeout(1000);
    // 两边的机器人隔一阵发个表情（和按键一起走帧同步），最后比两边看到的表情是不是同一帧、同一个
    for (const id of ['A', 'B']) await pages[id].evaluate(() => { const b = __ND.NET.bot; if (b && Math.random() < 0.5) b.inp.emo = 1 + (Math.random() * __ND.EMOTES.length | 0); }).catch(() => {});
    for (const id of ['A', 'B']) {
      const r = await pages[id].evaluate(() => ({ h: Array.from(__ND.NET.hashes), mode: __ND.game.mode, nf: __ND.NET.nf, stall: __ND.NET.stall, round: __ND.game.round, w: [__ND.game.p1.wins, __ND.game.p2.wins], hp: [__ND.game.p1.hp, __ND.game.p2.hp], ds: __ND.NET.desync }));
      for (const [f, h] of r.h) H[id].set(f, h);
      if (r.stall > 400) stalls[id]++;
      maxStall[id] = Math.max(maxStall[id], r.stall);
      if (id === 'A' && (Date.now() - t0) % 15000 < 1000) console.log(`t=${((Date.now() - t0) / 1000) | 0}s A nf=${r.nf} round=${r.round} wins=${r.w} hp=${r.hp} mode=${r.mode}`);
      pages[id].__last = r;
    }
    if (shot < 2 && Date.now() - t0 > 6000 + shot * 9000) { await A.screenshot({ path: S + `n2_A${shot}.png` }); await B.screenshot({ path: S + `n2_B${shot}.png` }); shot++; }
    if (A.__last.mode === 'result' && B.__last.mode === 'result') break;
  }
  let same = 0, diff = 0;
  for (const [f, h] of H.A) if (H.B.has(f)) { if (H.B.get(f) === h) same++; else { diff++; if (diff < 4) console.log('DIFF at frame', f); } }
  console.log(`hash checkpoints compared: ${same + diff}, mismatches: ${diff}`);
  for (const id of ['A', 'B']) console.log(`rollback ${id}:`, JSON.stringify(await pages[id].evaluate(() => { const N = __ND.NET; return { D: N.D, rtt: Math.round(N.rtt), rollbacks: N.rbN, maxRollbackFrames: N.rbMax, waits: N.waitN, slowdowns: N.slowN, lead: +N.lead.toFixed(1) }; })));
  console.log('stall samples', JSON.stringify(stalls), 'max stall ms', JSON.stringify(maxStall), 'max presence bytes', JSON.stringify(maxSize));
  console.log('final', JSON.stringify(A.__last.w), JSON.stringify(B.__last.w), A.__last.mode, B.__last.mode);
  const scA = await A.evaluate(() => window.__scn), scB = await B.evaluate(() => window.__scn);
  console.log('advanced moves seen online:', Object.keys(scA.acts).filter(k => /_(d1|d2|d3|d3w|a2|d2c)$/.test(k)).sort().join(' '));
  console.log('ult cut-ins at frame A', JSON.stringify(scA.cut), 'B', JSON.stringify(scB.cut), '| hit pictures A', JSON.stringify(scA.react), 'B', JSON.stringify(scB.react), '| win/lose screens', scA.fin, scB.fin, '| VS screen seen up to frame', scA.vs, scB.vs);
  console.log('emotes (frame:side:id) A', scA.emo.length, JSON.stringify(scA.emo.slice(0, 6)), 'B', scB.emo.length);
  if (JSON.stringify(scA.cut) !== JSON.stringify(scB.cut) || JSON.stringify(scA.react) !== JSON.stringify(scB.react)) console.log('SCENE MISMATCH');
  if (!scA.emo.length || JSON.stringify(scA.emo) !== JSON.stringify(scB.emo)) { console.log('EMOTE MISMATCH'); process.exitCode = 1; }
  if (A.__last.mode === 'result') {
    await A.screenshot({ path: S + 'n3_resultA.png' }); await B.screenshot({ path: S + 'n3_resultB.png' });
    // 再来一局
    await A.click('#btnAgain'); await A.waitForTimeout(600);
    const note = await B.evaluate(() => document.getElementById('resNote').textContent);
    console.log('B sees note:', note);
    await B.click('#btnAgain');
    // 再来一局先回到选人页，亮着上一把的
    for (const p of [A, B]) { await p.waitForFunction(() => __ND.NET.pk, null, { timeout: 15000 }); await p.evaluate(() => document.getElementById('btnGo').click()); }
    await A.waitForFunction(() => __ND.game.mode === 'fight' && __ND.NET.nf > 30, null, { timeout: 8000 });
    await B.waitForFunction(() => __ND.game.mode === 'fight' && __ND.NET.nf > 30, null, { timeout: 8000 });
    console.log('rematch started', await A.evaluate(() => __ND.NET.mid), await B.evaluate(() => __ND.NET.mid));
    await A.waitForTimeout(4000);
    const ha = await A.evaluate(() => Array.from(__ND.NET.hashes)), hb = new Map(await B.evaluate(() => Array.from(__ND.NET.hashes)));
    let d2 = 0, s2 = 0; for (const [f, h] of ha) if (hb.has(f)) { if (hb.get(f) === h) s2++; else d2++; }
    console.log(`rematch checkpoints ${s2 + d2}, mismatches ${d2}`);
  }
  // 一方在对战中按暂停 →「返回主页」：A 回到主页，B 收到「对手已离开」回到联机大厅
  const aHome = await A.evaluate(() => {
    const wasFight = __ND.game.mode === 'fight';
    document.getElementById('btnPause').click(); document.getElementById('btnHome').click();
    return { wasFight, scr: document.querySelector('.scr.show') && document.querySelector('.scr.show').id, online: __ND.game.online, role: __ND.NET.role, mode: __ND.game.mode };
  });
  console.log('A presses 返回主页:', JSON.stringify(aHome));
  if (aHome.scr !== 'scrTitle' || aHome.online || aHome.role) console.log('FAIL 返回主页后 A 不在主页或还在房间');
  await B.waitForTimeout(1500);
  const bs = await B.evaluate(() => ({ online: __ND.game.online, scr: document.querySelector('.scr.show') && document.querySelector('.scr.show').id, note: document.getElementById('onNote').textContent, mode: __ND.game.mode }));
  console.log('after A leaves, B:', JSON.stringify(bs));
  if (bs.online || bs.scr !== 'scrOnline') console.log('FAIL A 返回主页后 B 没有回到联机大厅');
  await B.screenshot({ path: S + 'n4_left.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
