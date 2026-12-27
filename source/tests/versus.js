// 不同难度电脑对打：A 难度 vs B 难度打 N 局，统计 A 的局胜率、回合胜率。
// 不用浏览器：把 src/0*.js 拼起来放进 Node 的沙盒，页面、画布、声音都用空壳代替，只跑模拟（tick）。
// 四种情况轮流：A 当隆帝 / 安皇 × A 在 1P / 2P；场地在屋顶和美食广场之间换。
// 用法：node source/tests/versus.js [A难度] [B难度] [局数] [角色1 角色2]   例：node source/tests/versus.js nightmare hell 600（量角色强弱用 hard 和 hell_old：旧极限，玩家选不到）
// 角色不写是隆帝和安皇；看新角色强不强：node source/tests/versus.js hard hard 200 dark red（A 轮流用这两个人）
const [A, B, N] = [process.argv[2] || 'nightmare', process.argv[3] || 'hell', +(process.argv[4] || 200)], [C1, C2] = [process.argv[5] || 'red', process.argv[6] || 'gold'];

const { load } = require('./sim_lib.js');
load().then(ND => {
  if (!ND) { console.log('FAIL 游戏没有加载起来'); process.exit(1); }
  const g = ND.game, out = { A, B, N, winA: 0, winB: 0, draw: 0, roundA: 0, roundB: 0, byChar: {}, errors: 0 };
  for (let m = 0; m < N; m++) {
    const aChar = m % 2 ? C2 : C1, bChar = m % 2 ? C1 : C2, aFirst = (m >> 1) % 2 === 0;
    try {
      ND.startMatch({ pc: aFirst ? aChar : bChar, vsc: aFirst ? bChar : aChar, diff: aFirst ? B : A, stage: m % 3 ? 'roof' : 'food' });
      g.vs = null; g.ai1 = new ND.AI(g.p1, aFirst ? A : B);
      for (let i = 0; i < 80000 && g.mode === 'fight'; i++) ND.tick();
    } catch (e) { out.errors++; if (out.errors < 3) console.log('Error: ' + e.stack); g.mode = 'boot'; continue; }
    const fa = aFirst ? g.p1 : g.p2, fb = aFirst ? g.p2 : g.p1;
    out.roundA += fa.wins; out.roundB += fb.wins;
    const k = 'A当' + ND.CHARS[aChar].defName, bc = out.byChar[k] || (out.byChar[k] = { 赢: 0, 输: 0 });
    if (fa.wins > fb.wins) { out.winA++; bc.赢++; } else if (fb.wins > fa.wins) { out.winB++; bc.输++; } else out.draw++;
    g.mode = 'boot';
  }
  out.局胜率 = (out.winA / N * 100).toFixed(1) + '%';
  out.回合胜率 = (out.roundA / Math.max(1, out.roundA + out.roundB) * 100).toFixed(1) + '%';
  console.log(JSON.stringify(out));
  if (out.errors) process.exitCode = 1;
});
