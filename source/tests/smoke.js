// 单机冒烟测试：打开游戏 → 选人 → 开打 → 放技能和奥义，检查没有报错。用法：node source/tests/smoke.js
const path = require('path'), os = require('os'), fsx = require('fs');
const ROOT = path.resolve(__dirname, '../..');            // 仓库根目录（打包好的 index.html 在这里）
const S = path.join(os.tmpdir(), 'rendou-shots') + '/'; fsx.mkdirSync(S, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForTimeout(2500);
  
  await p.screenshot({ path: S + '01_title.png' });
  // 界面字体（嵌在页面里的宋体和数字字体）要真的加载上，画布上的血条、连击字才会用它
  const fonts = await p.evaluate(() => [...document.fonts].filter(f => /RD(Serif|Num)/.test(f.family) && f.status === 'loaded').map(f => f.family));
  console.log('fonts', JSON.stringify(fonts));
  if (fonts.length < 2) errs.push('FONT 界面字体没加载上：' + JSON.stringify(fonts));
  await p.click('#btnStart'); await p.waitForTimeout(400);
  await p.screenshot({ path: S + '02_select.png' });
  await p.click('#btnGo'); await p.waitForTimeout(900);
  await p.screenshot({ path: S + '02b_vs.png' });
  await p.mouse.click(640, 360); await p.waitForTimeout(1900);   // 跳过开场 VS 画面，等“开战”
  await p.screenshot({ path: S + '03_fight_start.png' });
  // walk toward and attack
  await p.keyboard.down('KeyD'); await p.waitForTimeout(900); await p.keyboard.up('KeyD');
  for (let i = 0; i < 3; i++) { await p.keyboard.press('KeyJ'); await p.waitForTimeout(110); }
  await p.waitForTimeout(150);
  await p.screenshot({ path: S + '04_combo.png' });
  await p.evaluate(() => { __ND.game.p1.en = 100; });
  await p.keyboard.press('KeyU'); await p.waitForTimeout(350);
  await p.screenshot({ path: S + '05_flame.png' });
  await p.waitForTimeout(800);
  await p.keyboard.press('Space'); await p.waitForTimeout(600);
  await p.screenshot({ path: S + '06_cutin.png' });
  await p.waitForTimeout(1100);
  await p.screenshot({ path: S + '07_ult.png' });
  await p.waitForTimeout(1500);
  const st = await p.evaluate(() => { const g = __ND.game; return { phase: g.phase, p1: [g.p1.state, g.p1.hp, g.p1.en|0], p2: [g.p2.state, g.p2.hp, g.p2.en|0], ents: g.ents.length, parts: g.parts.length }; });
  console.log(JSON.stringify(st));
  // 画质：默认高清，卡了也不降清晰度；选「自动」才会卡了先降一档（特效不关）
  const perf = await p.evaluate(async () => {
    const S = __ND.SETTINGS, R = __ND.RES, V = __ND.VFX2, cv = document.getElementById('cv'), wait = () => new Promise(r => setTimeout(r, 300));
    const def = S.res; R.lv = 0; __ND.fit(); const full = cv.width;
    V.slowN = 50; await wait(); const highW = cv.width;
    S.res = 'auto'; R.lv = 0; V.slowN = 50; await wait(); const autoW = cv.width, autoLite = V.lite;
    S.res = 'low'; R.lv = 0; V.slowN = 0; V.autoLite = false; __ND.fit(); const lowW = cv.width;
    S.res = 'high'; R.lv = 0; __ND.fit();
    return { def, full, highW, autoW, autoLite, lowW, oldKey: localStorage.getItem('rendou_res') };
  });
  console.log('perf', JSON.stringify(perf));
  if (!(perf.def === 'high' && perf.highW === perf.full && perf.autoW < perf.full && !perf.autoLite && perf.lowW < perf.autoW && perf.oldKey === null)) errs.push('PERF 画质选项不对：' + JSON.stringify(perf));
  // 宽屏手机（约 2.2:1）：画面铺满整个窗口，左右不留黑边；16:9 时和原来一样
  for (const [w, h] of [[1408, 640], [1280, 720], [800, 600]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const b = document.getElementById('stage').getBoundingClientRect(), cv = document.getElementById('cv'); return { sw: Math.round(b.width), sh: Math.round(b.height), cw: cv.width, ch: cv.height }; });
    const fill = w / h >= 16 / 9 - 0.01 ? Math.abs(r.sw - w) <= 1 && Math.abs(r.sh - h) <= 1 : Math.abs(r.sw - w) <= 1;
    const ratio = Math.abs(r.cw / r.ch - r.sw / r.sh) < 0.02;
    console.log('view', w, h, JSON.stringify(r));
    if (!fill || !ratio) errs.push('VIEW 画面没铺满：' + w + 'x' + h + ' ' + JSON.stringify(r));
    await p.screenshot({ path: S + `08_view_${w}x${h}.png` });
  }
  await p.setViewportSize({ width: 1280, height: 720 });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
