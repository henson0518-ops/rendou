// 开场铁门：先看到门、碰一下打开、门后面就是主页、只出现一次；按键盘也行；邀请链接写「点一下进房间」；声音开着的时候一碰就有音乐。
// 用法：node source/tests/door.js（要浏览器）
const path = require('path'), os = require('os'), fs = require('fs'); const { chromium } = require('playwright');
const URL = 'file://' + path.resolve(__dirname, '../../index.html'), S = path.join(os.tmpdir(), 'rendou-shots') + '/'; fs.mkdirSync(S, { recursive: true });
let bad = 0; const ok = (c, n) => { console.log((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const open = async (o, q = '') => { const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('PAGEERR ' + e.stack); }); await p.goto(URL + q); await p.waitForFunction(() => window.__ND); await p.waitForTimeout(2500); return p; };
  const st = p => p.evaluate(() => ({ on: __ND.DR.on, shut: __ND.DR.shut, txt: __ND.DR.txt, home: document.getElementById('scrTitle').classList.contains('show'), mus: __ND.AU.musPos(), hold: (__ND.AU.hold || []).length }));
  for (const [n, o] of [['手机横屏', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['手机竖屏', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
    const p = await open(o); let s = await st(p); ok(s.on && s.shut, n + '：先看到门'); ok(s.mus === null || s.mus <= 0, n + '：没碰之前没有音乐在走'); await p.screenshot({ path: S + 'door_' + n + '_1.png' });
    await p.touchscreen.tap(o.viewport.width / 2, o.viewport.height / 2); await p.waitForTimeout(1000); await p.screenshot({ path: S + 'door_' + n + '_2.png' }); await p.waitForTimeout(2600); s = await st(p); ok(!s.on && s.home, n + '：碰一下，镜头走完就是主页'); ok(await p.evaluate(() => { const l = document.querySelector('#scrTitle .logo'), b = document.querySelector('.home-bar'); return getComputedStyle(l).visibility === 'visible' && !document.getElementById('doorLogo').classList.contains('show') && !b.style.transform && !b.style.opacity; }), n + '：标题只剩主页自己的，按键到位'); ok(s.mus > 0.5, n + '：音乐在放'); await p.context().close();
  }
  { const p = await open({ viewport: { width: 1280, height: 720 } }); await p.keyboard.press('Enter'); await p.waitForTimeout(3600); const s = await st(p); ok(!s.on && s.home, '电脑：按回车只开门，不会顺便开始人机对战'); await p.click('#btnStart'); ok(await p.evaluate(() => document.getElementById('scrSelect').classList.contains('show')), '门开了以后按键能按'); await p.context().close(); }
  { const p = await open({ viewport: { width: 1280, height: 720 } }, '?r=abc12'); const s = await st(p); ok(s.shut && s.txt === '点一下进房间', '邀请链接：字换成「点一下进房间」'); ok(await p.evaluate(() => __ND.NET.phase !== 'joining'), '没碰之前不去连房间'); await p.mouse.click(640, 360); await p.waitForTimeout(1500); ok(await p.evaluate(() => document.getElementById('scrOnline').classList.contains('show')), '碰了以后到联机页'); await p.context().close(); }
  await b.close(); console.log(bad ? `没通过：${bad} 项` : '全部通过'); process.exit(bad ? 1 : 0);
})();
