// 量「噩梦」（或别的难度）对几种真人打法的胜率。不用浏览器。真人打法写在 humans.js，三个角色两两轮流、左右轮流
// 用法：node source/tests/night.js [电脑难度] [每种打法局数] [电脑用谁，逗号隔开] [真人打法，逗号隔开]   例：node source/tests/night.js nightmare 90
const { loadAll } = require('./sim_lib.js'), [lv, N, CS, ST] = [process.argv[2] || 'nightmare', +(process.argv[3] || 90), (process.argv[4] || 'red,gold,dark').split(','), process.argv[5]];
loadAll().then(({ ND, ev }) => {
  const { HUMANS, Human } = require('./humans.js')(ND, ev), g = ND.game, sum = { w: 0, n: 0, r: 0, rl: 0 }, by = {}; let err = 0;
  for (const s of ST ? ST.split(',') : Object.keys(HUMANS)) {
    const o = { w: 0, r: 0, rl: 0, t: 0, hp: 0, d: {} };
    for (let m = 0; m < N; m++) {
      const c = CS[m % CS.length], all = ['red', 'gold', 'dark'], h = all[((m / CS.length) | 0) % 3], first = ((m / CS.length / 3) | 0) % 2 === 0;
      ND.startMatch({ pc: first ? h : c, vsc: first ? c : h, diff: lv, stage: 'roof' }); g.vs = null; g.dmgLog = {};
      const cpu = first ? g.p2 : g.p1, man = cpu.opp, a = new Human(man, s), b = new ND.AI(cpu, lv); g.ai1 = first ? a : b; g.ai2 = first ? b : a;
      let i = 0; try { for (; i < 80000 && g.mode === 'fight'; i++) ND.tick(); } catch (e) { if (err++ < 2) console.log('Error: ' + e.stack); }
      const win = cpu.wins > man.wins; o.w += win; o.r += cpu.wins; o.rl += man.wins; o.t += i; const k = c + '/' + h; (by[k] = by[k] || [0, 0]); by[k][0] += win; by[k][1]++; g.mode = 'boot';
      for (const q in g.dmgLog) if (q.startsWith(h + ':') && h !== c) o.d[q] = (o.d[q] || 0) + g.dmgLog[q];
    }
    sum.w += o.w; sum.n += N; sum.r += o.r; sum.rl += o.rl;
    console.log(`${HUMANS[s]}：电脑赢 ${(o.w / N * 100).toFixed(0)}%（回合 ${o.r} : ${o.rl}，平均一局 ${(o.t / N / 60).toFixed(0)} 秒）` + (process.env.D ? ' 真人靠什么打掉血：' + Object.entries(o.d).sort((x, y) => y[1] - x[1]).slice(0, 7).map(([k, v]) => k + ' ' + (v / N | 0)).join('，') : ''));
  }
  console.log(`合计 ${(sum.w / sum.n * 100).toFixed(1)}%（回合 ${sum.r} : ${sum.rl}）`, Object.entries(by).map(([k, v]) => k + ' ' + (v[0] / v[1] * 100).toFixed(0) + '%').join('  ')); if (err) process.exitCode = 1;
});
