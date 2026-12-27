// 平衡性统计：两个电脑对打 N 局，统计回合胜率、每秒伤害（普通 / 变身）、每招伤害和使用次数。
// 用法：node source/tests/balance.js [index.html] [hell_old|hard|normal|easy|hell|nightmare] [局数]
const path = require('path'); const { chromium } = require('playwright');
const [file, diff, N] = [process.argv[2] || path.resolve(__dirname, '../../index.html'), process.argv[3] || 'hell_old', +(process.argv[4] || 20)];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__NODOOR = 1; });   // 跳过开场的铁门（门自己的检查在 door.js）
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(1200);
  const res = await p.evaluate(([diff, N]) => {
    const g = __ND.game, out = { rounds: { red: 0, gold: 0, draw: 0 }, matches: { red: 0, gold: 0, draw: 0 }, dmg: {}, uses: {}, tfFrames: { red: 0, gold: 0 }, dps: { red: [0, 0, 0, 0], gold: [0, 0, 0, 0] }, frames: 0, hpLeft: { red: [], gold: [] }, timeouts: 0 };
    for (let m = 0; m < N; m++) {
      const pc = m % 2 ? 'gold' : 'red';
      __ND.startMatch({ pc, diff, stage: 'roof' });
      g.vs = null; g.ai1 = new g.ai2.constructor(g.p1, diff); g.dmgLog = {};
      let round = g.round, lastSerial = {};
      for (let i = 0; i < 40000 && g.mode === 'fight'; i++) {
        const hp0 = [g.p1.hp, g.p2.hp], tf0 = [g.p1.bulkT > 0 || g.p1.boxT > 0, g.p2.bulkT > 0 || g.p2.boxT > 0], live = g.phase === 'fight';
        __ND.tick(); out.frames++;
        if (live) [[g.p1, g.p2, 0], [g.p2, g.p1, 1]].forEach(([A, D, i]) => { const d = out.dps[A.id], t = tf0[i] ? 1 : 0; d[t] += Math.max(0, hp0[1 - i] - D.hp); d[2 + t]++; });
        for (const F of [g.p1, g.p2]) {
          if (F.state === 'action' && lastSerial[F.id] !== F.actSerial) { lastSerial[F.id] = F.actSerial; const k = F.id + ':' + F.actName; out.uses[k] = (out.uses[k] || 0) + 1; }
          if (F.bulkT > 0 || F.boxT > 0) out.tfFrames[F.id]++;
        }
        if (g.round !== round) { round = g.round; }
      }
      const a = g.p1, c = g.p2;
      out.rounds[a.id] += a.wins; out.rounds[c.id] += c.wins;
      out.matches[a.wins > c.wins ? a.id : c.wins > a.wins ? c.id : 'draw']++;
      for (const k in g.dmgLog) out.dmg[k] = (out.dmg[k] || 0) + g.dmgLog[k];
      g.mode = 'boot';
    }
    return out;
  }, [diff, N]);
  res.errs = errs; console.log(JSON.stringify(res));
  await b.close();
})();
