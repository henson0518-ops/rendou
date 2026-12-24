// 用法：先在 source/tests 里 npm install（装本机配对服务器 peer），再 node source/tests/net_p2p.js
const path = require('path'), os = require('os'), fsx = require('fs');
const ROOT = path.resolve(__dirname, '../..');            // 仓库根目录（打包好的 index.html 在这里）
const S = path.join(os.tmpdir(), 'rendou-shots') + '/'; fsx.mkdirSync(S, { recursive: true });
// 浏览器直连联机测试：本机 PeerServer + 静态网站服务器 + 两个（三个）Chromium 页面
const { chromium } = require('playwright');
const { PeerServer } = require('peer');
const http = require('http'), fs = require('fs');
const SITE = ROOT;
const DUR = +(process.env.DUR || 60);

const ps = PeerServer({ port: 9000, path: '/', host: '127.0.0.1' });
const web = http.createServer((q, r) => {
  const f = path.join(SITE, decodeURIComponent(q.url.split('?')[0].split('#')[0]) === '/' ? 'index.html' : q.url.split('?')[0].slice(1));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); r.end(d); });
}).listen(8080, '127.0.0.1');
const CFG = `window.__PEERCFG = { host: '127.0.0.1', port: 9000, path: '/', secure: false, config: { iceServers: [] } };`;

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (id, bot) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await c.newPage();
    p.on('pageerror', e => errs.push(id + ' PAGEERR ' + e.message + '\n' + e.stack));
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(id + ' ' + m.type() + ' ' + m.text()); });
    await p.addInitScript('window.__NODOOR = 1;' + CFG + (bot ? `window.__NETBOT = ${JSON.stringify(bot)};` : ''));
    return p;
  };
  const A = await mk('A', 'hard'), B = await mk('B', 'hard');
  await A.goto('http://127.0.0.1:8080/'); await A.waitForTimeout(1500);
  await A.click('#btnOnline'); await A.waitForTimeout(300);
  console.log('A status:', await A.evaluate(() => document.getElementById('onStatus').textContent));
  await A.click('#btnHost');
  await A.waitForSelector('#onInvite', { state: 'visible', timeout: 8000 });
  const link = await A.inputValue('#onLink'), code = await A.textContent('#onCodeShow');
  console.log('invite link:', link, 'code:', code);
  await A.screenshot({ path: S + 'p1_host.png' });
  // B 直接打开邀请链接
  await B.goto(link);
  await B.waitForFunction(() => __ND.NET.pk, null, { timeout: 15000 }); await B.evaluate(() => document.querySelector('.card.gold').click());   // 联机不能选同一个，朋友换一个
  for (const p of [A, B]) { await p.waitForFunction(() => __ND.NET.pk, null, { timeout: 15000 }); await p.evaluate(() => document.getElementById('btnGo').click()); }
  await A.waitForFunction(() => __ND.game.online && __ND.game.mode === 'fight', null, { timeout: 15000 });
  await B.waitForFunction(() => __ND.game.online && __ND.game.mode === 'fight', null, { timeout: 15000 });
  const info = await A.evaluate(() => ({ D: __ND.NET.D, rtt: __ND.NET.rtt, me: __ND.NET.me, opp: __ND.NET.opp }));
  const infoB = await B.evaluate(() => ({ hash: location.hash, me: __ND.NET.me, opp: __ND.NET.opp, side: __ND.NET.side }));
  console.log('match started via link', JSON.stringify(info), JSON.stringify(infoB));
  // 按键走第二条“不排队”的通道（丢包不用等重传）
  await A.waitForTimeout(1500);
  const fast = [];
  for (const P of [A, B]) fast.push(await P.evaluate(() => { const R = __ND.NET.p2p, f = R && R.fast; return !!(f && f.open && f.dataChannel && f.dataChannel.ordered === false); }));
  console.log('fast input channel open (unordered):', JSON.stringify(fast));
  if (!fast[0] || !fast[1]) console.log('FAIL 按键通道没有打开');
  // 第三个人用房间号加入 -> 应该提示房间已在对战
  const C = await mk('C');
  await C.goto('http://127.0.0.1:8080/'); await C.waitForTimeout(1500);
  await C.click('#btnOnline'); await C.fill('#onCode', code); await C.click('#btnJoinCode');
  await C.waitForTimeout(4000);
  console.log('C (room busy):', await C.evaluate(() => ({ note: document.getElementById('onNote').textContent, role: __ND.NET.role })));
  // C 输错房间号
  await C.fill('#onCode', 'zzzzz'); await C.click('#btnJoinCode'); await C.waitForFunction(() => !__ND.NET.role, null, { timeout: 25000 }).catch(() => {});
  console.log('C (wrong code):', await C.evaluate(() => ({ note: document.getElementById('onNote').textContent, role: __ND.NET.role })));
  await C.screenshot({ path: S + 'p2_wrong.png' });
  // 跑比赛，对比状态
  const H = { A: new Map(), B: new Map() }; let maxStall = 0; const t0 = Date.now(); let last;
  while (Date.now() - t0 < DUR * 1000) {
    await A.waitForTimeout(1000);
    for (const [id, p] of [['A', A], ['B', B]]) {
      const r = await p.evaluate(() => ({ h: Array.from(__ND.NET.hashes), mode: __ND.game.mode, nf: __ND.NET.nf, stall: __ND.NET.stall, w: [__ND.game.p1.wins, __ND.game.p2.wins], rtt: __ND.NET.rtt }));
      for (const [f, h] of r.h) H[id].set(f, h);
      maxStall = Math.max(maxStall, r.stall); if (id === 'A') last = r;
    }
    if (last.mode === 'result') break;
  }
  let same = 0, diff = 0; for (const [f, h] of H.A) if (H.B.has(f)) { if (H.B.get(f) === h) same++; else diff++; }
  console.log(`checkpoints ${same + diff}, mismatches ${diff}, max stall ${Math.round(maxStall)}ms, rtt ${Math.round(last.rtt)}ms, mode ${last.mode}, wins ${last.w}`);
  await A.screenshot({ path: S + 'p3_fightA.png' });
  if (last.mode === 'result') {
    await B.waitForFunction(() => __ND.game.mode === 'result', null, { timeout: 10000 });
    await A.click('#btnAgain'); await B.click('#btnAgain');
    await A.waitForFunction(() => __ND.game.mode === 'fight' && __ND.NET.nf > 30, null, { timeout: 10000 });
    console.log('rematch ok:', await A.evaluate(() => __ND.NET.mid) === await B.evaluate(() => __ND.NET.mid));
  }
  // B 关掉页面 -> A 应该看到对手离开
  const tc = Date.now();
  await B.close({ runBeforeUnload: true });
  await A.waitForFunction(() => !__ND.game.online, null, { timeout: 30000 }).catch(() => {});
  console.log('A noticed after', Date.now() - tc, 'ms');
  console.log('after B closes, A:', JSON.stringify(await A.evaluate(() => ({ scr: document.querySelector('.scr.show') && document.querySelector('.scr.show').id, note: document.getElementById('onNote').textContent, online: __ND.game.online }))));
  console.log(errs.filter(e => !/favicon|AudioContext/.test(e)).join('\n') || 'no errors');
  await b.close(); web.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
