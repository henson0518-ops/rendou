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
  await p.screenshot({ path: S + '05_egg.png' });
  await p.waitForTimeout(800);
  await p.keyboard.press('Space'); await p.waitForTimeout(600);
  await p.screenshot({ path: S + '06_cutin.png' });
  await p.waitForTimeout(1100);
  await p.screenshot({ path: S + '07_ult.png' });
  await p.waitForTimeout(1500);
  const st = await p.evaluate(() => { const g = __ND.game; return { phase: g.phase, p1: [g.p1.state, g.p1.hp, g.p1.en|0], p2: [g.p2.state, g.p2.hp, g.p2.en|0], ents: g.ents.length, parts: g.parts.length }; });
  console.log(JSON.stringify(st));
  // 卡顿时先降清晰度、特效不关：假装连续卡了一阵，看画布变小、全屏后期还开着
  const perf = await p.evaluate(async () => {
    const R = __ND.RES, cv = document.getElementById('cv'); R.lv = 0; localStorage.removeItem('rendou_res'); __ND.fit();
    const full = cv.width; __ND.VFX2.slowN = 999;
    await new Promise(r => setTimeout(r, 300));
    const out = { full, lowered: cv.width, lv: R.lv, lite: __ND.VFX2.lite, saved: localStorage.getItem('rendou_res') };
    R.lv = 0; localStorage.removeItem('rendou_res'); __ND.VFX2.slowN = 0; __ND.fit();
    return out;
  });
  console.log('perf', JSON.stringify(perf));
  if (!(perf.lowered < perf.full && perf.lv >= 1 && !perf.lite && perf.saved === String(perf.lv))) errs.push('PERF 卡顿时没有先降清晰度：' + JSON.stringify(perf));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
