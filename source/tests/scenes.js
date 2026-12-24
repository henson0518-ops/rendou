// 照片演出测试：开场 VS 画面 → 奥义画面 → 受击画面（等奥义放完才出）→ 最后一回合 KO → 胜利画面 → 失败画面 → 结算界面。
// 两边各放一次奥义，检查没有报错、顺序和时机对。用法：node source/tests/scenes.js
const path = require('path'), os = require('os'), fsx = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const S = path.join(os.tmpdir(), 'rendou-shots') + '/'; fsx.mkdirSync(S, { recursive: true });
const { chromium } = require('playwright');
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.addInitScript(() => { window.__NODOOR = 1; });   // 跳过开场的铁门（门自己的检查在 door.js）
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForTimeout(1500);
  const shot = n => p.screenshot({ path: S + n + '.png' });
  // 逐帧推进（关掉自动循环，手动 tick + render）
  const step = (n = 1) => p.evaluate(n => { for (let i = 0; i < n; i++) __ND.tick(); __ND.render(); }, n);
  const until = async (fn, max = 2000) => { for (let i = 0; i < max; i++) { if (await p.evaluate(fn)) return i; await step(); } return -1; };

  await p.evaluate(() => { const A = __ND.AU; A.init(); window.__vlog = []; const v = A.voice.bind(A); A.voice = (n, vol) => { window.__vlog.push(n); v(n, vol); }; });
  for (const pc of ['red', 'gold']) {
    await p.evaluate(pc => { __ND.SETTINGS.pc = pc; __ND.SETTINGS.foe = pc === 'red' ? 'gold' : 'red'; __ND.SETTINGS.stage = 'roof'; }, pc);
    await p.evaluate(() => __ND.show('scrSelect')); await p.click('#btnGo'); await p.waitForTimeout(200);
    await p.evaluate(() => { __ND.game.manual = true; });
    // 开场 VS 画面：对战停住，暂停键隐藏，播完才开始“第 1 回合”
    ok(await p.evaluate(() => !!__ND.game.vs && __ND.game.phase === 'intro'), pc + ': 开场先播 VS 画面');
    await step(12); await shot(pc + '_vs1');
    await step(28); await shot(pc + '_vs2');
    const vf = await p.evaluate(() => [__ND.FRAME, __ND.game.phaseT]); await step(60); await shot(pc + '_vs3');
    ok(await p.evaluate(vf => __ND.FRAME === vf[0] && __ND.game.phaseT === vf[1], vf), pc + ': VS 画面期间对战不动');
    ok(await p.evaluate(() => !document.getElementById('btnPause').classList.contains('show')), pc + ': VS 画面时不显示暂停键');
    await step(68); await shot(pc + '_vs4_exit');
    ok(await until(() => !__ND.game.vs, 40) >= 0, pc + ': VS 画面播完');
    ok(await p.evaluate(() => document.getElementById('btnPause').classList.contains('show')), pc + ': 开打后暂停键回来');
    await until(() => __ND.game.phase === 'fight');
    // 对手站在面前、不动；我方满气放奥义
    await p.evaluate(() => { const g = __ND.game; g.ai2.tick = () => {}; g.ai2.inp.clear(); g.p2.x = g.p1.x + 260; g.p1.face = 1; g.p1.en = 100; __ND.P1IN.press('ult'); });
    await step();
    ok(await p.evaluate(() => !!__ND.game.cutin), pc + ': 奥义开始播放');
    ok(await p.evaluate(pc => __ND.game.cutin.dur === (pc === 'red' ? 124 : 108), pc), pc + ': 隆帝的奥义演出拉长到喊完台词，安皇不变');
    await step(20); await shot(pc + '_cut1_band');
    await step(32); await shot(pc + '_cut2_photo_land');
    await step(30); await shot(pc + '_cut3_name');
    const waited = await until(() => !__ND.game.cutin);
    ok(waited >= 0, pc + ': 奥义画面播完');
    // 受击画面要等奥义整段放完
    const r1 = await until(() => __ND.game.react && __ND.game.react.t >= 0, 900);
    // 还能打中人的奥义（还在摔的人 / 还在打的百裂拳）
    const busyLeft = await p.evaluate(() => { const g = __ND.game; return g.p2.state === 'held' ? ['held'] : []; });
    ok(r1 >= 0, pc + `: 受击画面出现（奥义结束后第 ${r1} 帧）`);
    ok(!busyLeft.length && await p.evaluate(() => { const a = __ND.game.p1; return !(a.actName === a.id + '_ult' && a.actF <= a.act.lastSpawn); }), pc + ': 出受击画面时奥义已经打完 ' + JSON.stringify(busyLeft));
    await step(6); await shot(pc + '_react1');
    await step(24); await shot(pc + '_react2');
    const fr = await p.evaluate(() => __ND.FRAME); await step(10);
    ok(await p.evaluate(fr => __ND.FRAME === fr, fr), pc + ': 受击画面期间对战暂停');
    await until(() => !__ND.game.react, 300);
    // 小技能打中不会出受击画面
    await p.evaluate(() => { const g = __ND.game; g.p1.en = 100; g.p1.cd = {}; g.p2.x = g.p1.x + 120; __ND.P1IN.press('s1'); });
    await step(80);
    ok(await p.evaluate(() => !__ND.game.react), pc + ': 小技能不出受击画面');
    // 决胜：我方已赢一局，再把对手打倒
    await p.evaluate(() => { window.__vlog = []; const g = __ND.game; g.p1.wins = 1; g.p2.hp = 1; g.p2.inv = 0; g.p2.setState('idle'); __ND.applyHit(g.p1, g.p2, { dmg: 30 }); });
    const f0 = await until(() => __ND.game.mode === 'finale', 600);
    ok(f0 >= 0, pc + ': 比赛结束进入胜利画面');
    ok(await p.evaluate(() => !document.querySelector('#scrResult').classList.contains('show')), pc + ': 胜负画面播完前不出结算界面');
    await step(12); await shot(pc + '_win1');
    await step(30); await shot(pc + '_win2');
    await step(80); await shot(pc + '_win3');
    await until(() => __ND.game.fin && __ND.game.fin.part === 1, 400);
    ok(true, pc + ': 胜利画面之后接失败画面');
    const vl = await p.evaluate(() => { const l = window.__vlog; const r = [l.filter(n => n === 'goldWin').length, l.filter(n => n === 'redWin').length]; window.__vlog = []; return r; });
    ok(vl[0] === (pc === 'gold' ? 1 : 0) && vl[1] === (pc === 'gold' ? 0 : 1), pc + ': 赢家放自己的胜利语音（安皇 goldWin / 隆帝 redWin） ' + vl);
    await step(20); await shot(pc + '_lose1');
    await step(50); await shot(pc + '_lose2');
    await step(50); await shot(pc + '_lose3');
    await until(() => __ND.game.mode === 'result', 300);
    ok(await p.evaluate(() => document.querySelector('#scrResult').classList.contains('show')), pc + ': 最后出结算界面');
    // 跳过：再来一局，打完后点击屏幕两次直接到结算
    await p.evaluate(() => { __ND.game.manual = false; });
    await p.click('#btnAgain'); await p.waitForTimeout(300);
    await p.evaluate(() => { __ND.game.manual = true; });
    const vt = await p.evaluate(() => __ND.game.vs && __ND.game.vs.t);
    if (vt < 25) { await p.mouse.click(640, 360); await step(1); ok(await p.evaluate(vt => __ND.game.vs && __ND.game.vs.t === vt + 1, vt), pc + `: VS 画面刚开始（第 ${vt} 帧）点不会跳过`); }
    await step(Math.max(0, 32 - vt)); await p.mouse.click(640, 360);
    ok(await until(() => !__ND.game.vs, 22) >= 0, pc + ': 点击跳过 VS 画面');
    await until(() => __ND.game.phase === 'fight');
    await p.evaluate(() => { const g = __ND.game; g.ai2.tick = () => {}; g.p1.wins = 1; g.p2.hp = 1; __ND.applyHit(g.p1, g.p2, { dmg: 30 }); });
    await until(() => __ND.game.mode === 'finale', 600);
    await step(5); await p.mouse.click(640, 360); await step(1);
    ok(await p.evaluate(() => __ND.game.fin.part === 0), pc + ': 刚开始点不会跳过');
    await step(45); await p.mouse.click(640, 360); await step(1);
    ok(await p.evaluate(() => __ND.game.fin.part === 1), pc + ': 点击跳到失败画面');
    await step(45); await p.keyboard.press('Space'); await step(1);
    ok(await p.evaluate(() => __ND.game.mode === 'result'), pc + ': 再按一下直接到结算');
    await p.evaluate(() => { __ND.game.manual = false; });
  }
  // 玩家用隆帝、被电脑的安皇打赢：结算前也要放安皇的笑声
  await p.evaluate(() => { __ND.SETTINGS.pc = 'red'; __ND.SETTINGS.foe = 'gold'; __ND.show('scrSelect'); }); await p.click('#btnGo'); await p.waitForTimeout(200);
  await p.evaluate(() => { const g = __ND.game; g.manual = true; g.vs = null; g.ai2.tick = () => {}; });
  await until(() => __ND.game.phase === 'fight');
  await p.evaluate(() => { window.__vlog = []; const g = __ND.game; g.p2.wins = 1; g.p1.hp = 1; g.p1.inv = 0; g.p1.setState('idle'); __ND.applyHit(g.p2, g.p1, { dmg: 30 }); });
  await until(() => __ND.game.fin && __ND.game.fin.part === 1, 900);
  ok(await p.evaluate(() => window.__vlog.includes('goldWin')), '玩家用隆帝输给安皇时也放笑声 ' + await p.evaluate(() => window.__vlog.join()));
  console.log(errs.join('\n') || 'no errors');
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
