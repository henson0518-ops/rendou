// 人机对战 / 训练场选双方（07i_solo.js）：真浏览器里点页面，两种模式各九种组合，加上随机、再来一局、重新选人、返回、假人设置、重开网页还记得。
// 用法：node source/tests/solo_pick.js
const path = require('path'), { chromium } = require('playwright');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) { bad++; process.exitCode = 1; } };
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  // 自己走帧：不让主循环一直画，测起来快
  await c.addInitScript(() => { window.__NODOOR = 1; const Q = []; window.requestAnimationFrame = f => { Q.push(f); return 1; }; let T = 0; window.__go = n => { for (let i = 0; i < n; i++) { T += 16.7; const L = Q.splice(0); for (const f of L) f(performance.now()); } }; });
  const p = await c.newPage(); p.on('pageerror', e => ok(false, 'PAGEERR ' + e.stack)); p.on('console', m => { if (m.type() === 'error') ok(false, 'CONSOLE ' + m.text()); });
  const open = async () => { await p.goto(URL); await p.waitForFunction(() => window.__ND); };
  const tap = s => p.evaluate(s => document.querySelector(s).click(), s), go = n => p.evaluate(n => window.__go(n), n);
  const st = () => p.evaluate(() => { const g = __ND.game, t = s => document.querySelector(s).textContent; const P = g.p1 || {}, Q = g.p2 || {}; return { pair: P.id + '-' + Q.id, mode: g.mode, train: !!g.train, dummy: g.train && g.train.dummy, sel: document.querySelector('#scrSelect').classList.contains('show'), me: t('#seatMe b'), op: t('#seatOp b'), tag: t('#seatOp i'), n1: P.name, n2: Q.name, big: (document.querySelector('.card.on') || { dataset: {} }).dataset.id || 'random', foe: document.querySelector('.sel').classList.contains('foe') }; });
  await open(); await tap('#btnStart'); await go(3);
  // 角上的两个按钮没被别的东西盖住，手指真的点得到（tap 是直接 click，查不出来）
  ok(await p.evaluate(() => !document.elementFromPoint || ['#btnSelBack', '#btnFullSel', '#btnGo', '#btnHelp', '#seatMe', '#seatOp'].every(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); if (!r.width) return true; const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (e === h || e.contains(h)); })), '选人页：返回主页、全屏、开战、两个位置都没被盖住');
  let s = await st(); ok(s.op === '随机' && s.tag === '电脑' && !s.foe, '第一次打开：对手是随机，先选自己'); await tap('#btnSelBack');
  const ids = ['red', 'dark', 'gold'];
  for (const tr of [false, true]) {
    await tap(tr ? '#btnTrain' : '#btnStart');
    for (const me of ids) for (const op of ids) {
      await tap('#seatMe'); await tap('.card.' + me); await tap('#seatOp'); await tap('.card.' + op); await go(2);
      const v = await st(); await tap('#btnGo'); await go(8); s = await st();
      ok(v.big === op && s.pair === me + '-' + op && s.mode === 'fight' && s.train === tr && v.me === s.n1 && v.op === s.n2, `${tr ? '训练场' : '人机'} ${me} 打 ${op}`);
      if (op === 'gold') { await p.evaluate(() => { const g = __ND.game; g.vs = null; }); await tap('#btnPause'); await tap('#btnRestart'); await go(3); s = await st(); ok(s.pair === me + '-' + op, '　重新开始还是同一对'); }
      await tap('#btnPause'); await tap('#btnQuit'); await go(2); s = await st(); ok(s.sel && !s.foe && s.me === v.me && s.op === v.op, '　返回选人：两边都还记得，从自己选起');
    }
    // 随机：不会跟自己同一个，两个都会出现；再来一局还是同一个
    await tap('#seatMe'); await tap('.card.dark'); await tap('#seatOp'); await tap('.fr'); await go(2); s = await st(); ok(s.op === '随机' && s.big === 'random', '对手选随机');
    const seen = new Set(); let same = true;
    for (let i = 0; i < 24; i++) { await p.evaluate(tr => __ND.openSelect(tr), tr); await tap('#btnGo'); const a = (await st()).pair; seen.add(a); if (i < 6) { if (!tr) await p.evaluate(() => { const g = __ND.game; g.p1.wins = 2; g.mode = 'result'; }); await tap(tr ? '#btnRestart' : '#btnAgain'); if ((await st()).pair !== a) same = false; } }
    ok([...seen].sort().join() === 'dark-gold,dark-red', '随机出现过：' + [...seen]); ok(same, (tr ? '重置位置' : '再来一局') + '还是刚才那一对');
    await p.evaluate(tr => __ND.openSelect(tr), tr); s = await st(); ok(s.op === '随机', '回到选人还是随机'); await tap('#btnSelBack');
  }
  // 人机和训练场的对手各记各的；假人动作两边都能改；关掉网页再开还记得
  await tap('#btnTrain'); await tap('#seatOp'); await tap('.card.dark'); await tap('#segDummy button[data-v="guard"]'); await tap('#btnGo'); await go(2); s = await st(); ok(s.tag === '假人' && s.dummy === 'guard' && s.pair === 'dark-dark', '假人：选人页改动作，进去就是');
  await tap('#btnPause'); await tap('.trainset button[data-v="jump"]'); ok((await st()).dummy === 'jump', '假人：暂停里还能改'); await tap('#btnQuit'); ok(await p.evaluate(() => document.querySelector('#segDummy .on').dataset.v === 'jump'), '假人：回到选人页跟着变');
  await open(); await tap('#btnStart'); s = await st(); ok(s.op === '随机', '重开网页：人机的对手还是随机'); await tap('#btnSelBack'); await tap('#btnTrain'); s = await st(); ok(s.pair && s.op === s.me, '重开网页：训练场还是暗打暗'); await tap('#btnSelBack');
  await p.evaluate(() => localStorage.setItem('ninja_duel', JSON.stringify({ pc: 'gold', foe: 'xx' }))); await open(); await tap('#btnStart'); s = await st(); ok(s.op === '随机' && s.big === 'gold', '旧的或坏的存档：对手当随机');
  await tap('#seatOp'); ok(await p.evaluate(() => { const k = document.querySelector('.sel').classList; return k.contains('solo') && k.contains('foe'); }), '选对手时有「随机」那一条');
  ok(!bad, '全部通过'); await b.close();
})();
