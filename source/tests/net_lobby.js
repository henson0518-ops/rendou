// 无浏览器测试：联机大厅（08c_lobby.js）。真的配对服务器（本机 peer）+ 好几份大厅代码各跑在自己的 vm 里，真实时间，约半分钟。
// 看的是：同时开房各占一格、房主走了 / 断电了多久消失、版本不同、只给朋友、乱消息。点进房间以后的事在 net_p2p.js 和 net_pick.js。
// 用法：先在 source/tests 里 npm install，再 node source/tests/net_lobby.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { PeerServer } = require('peer');
const SRC = path.resolve(__dirname, '../src'), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const NETSRC = rd('08_net.js'), V = +/const PROTO = (\d+)/.exec(NETSRC)[1], PORT = 9000;
const LINES = ['cleanName', 'rid'].map(n => new RegExp(`^const ${n} = .*$`, 'm').exec(NETSRC)[0]).join('\n');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return Date.now() - t; await sleep(20); } throw new Error('等不到：' + what); };
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
function page(o = {}) {
  const P = { shown: true, hidden: false, ls: {}, dead: false, timers: [] };
  const C = { console, JSON, Math, Object, Number, String, Map, Set, setTimeout, WebSocket, performance, location: { protocol: 'http:' },
    setInterval: (f, ms) => P.timers.push(setInterval(f, ms)), PROTO: o.v || V, STAGES: { roof: '黄昏屋顶', mall: '美食广场' }, SETTINGS: { pub: o.pub !== false, stage: o.st || 'roof' },
    NET: { mode: 'p2p', status: 'ready', role: null, phase: 'idle', code: null, opp: null, peer: null }, roomName: () => o.nm || null, netUI() {},
    peerOpts: () => ({ host: '127.0.0.1', port: PORT, path: '/', secure: false }), $: () => ({ classList: { contains: () => P.shown } }),
    document: { get hidden() { return P.hidden; }, addEventListener: (k, f) => { P.ls[k] = f; } }, window: { addEventListener: (k, f) => { P.ls[k] = f; } } };
  vm.createContext(C); vm.runInContext(LINES + '\n' + rd('08c_lobby.js') + '\nthis.X = { LB, lbRooms, lbName, lbWaitText, lbClose };', C);
  P.C = C; P.LB = C.X.LB; P.rooms = () => C.X.lbRooms();
  P.host = () => { Object.assign(C.NET, { role: 'host', phase: 'wait', code: C.rid ? C.rid(5) : vm.runInContext('rid(5)', C), peer: {} }); return P; };
  P.leave = () => Object.assign(C.NET, { role: null, phase: 'idle', code: null, peer: null });
  P.kill = () => { P.timers.forEach(clearInterval); if (P.LB.ws) { P.LB.ws.onmessage = P.LB.ws.onclose = null; } };   // 断电：什么都没说，服务器还以为他在
  return P;
}
(async () => {
  await new Promise(r => PeerServer({ port: PORT, path: '/', host: '127.0.0.1' }, r));
  const see = page(); await until(() => see.LB.open, 5000, '连上'); await sleep(1500); ok(see.rooms().length === 0, '空大厅');
  const hs = [1, 2, 3, 4, 5].map(i => page({ nm: '玩家' + i }).host());
  let t = await until(() => see.rooms().length === 5, 9000, '五个房间'); ok(new Set(hs.map(h => h.LB.n)).size === 5, `五个人同一刻开房，各占一格（${hs.map(h => h.LB.n)}），${t} ms 内都看得到`);
  hs[0].C.NET.opp = 'x'; await until(() => see.rooms().some(r => r.no === 's'), 3000, '对战中'); ok(see.rooms()[4].no === 's', '有人进去的房间变成对战中，排到最后');
  hs[1].leave(); t = await until(() => see.rooms().length === 4, 3000, '取消'); ok(true, `房主取消，${t} ms 消失`);
  hs[2].ls.pagehide(); hs[2].kill(); t = await until(() => see.rooms().length === 3, 3000, '关网页'); ok(true, `房主关网页，${t} ms 消失`);
  const n = hs[3].LB.n; hs[3].kill(); t = await until(() => see.rooms().length === 2, 14000, '断电'); ok(true, `房主断电，${t} ms 消失`);
  const more = [page().host(), page().host(), page().host()]; await until(() => see.rooms().length === 5, 9000, '跳过死格子'); ok(more.every(h => h.LB.n !== n), '断电留下的格子不挡路');
  const old = page({ v: V - 1 }).host(), nw = page({ v: V + 1 }).host(); await until(() => see.rooms().length === 7, 9000, '版本'); ok(see.rooms().filter(r => r.no === 'v').length === 2, '版本不同的看得到、点不了');
  const sec = page({ pub: false }).host(); await sleep(5000); ok(see.rooms().length === 7 && sec.LB.kind === 'see', '只给朋友的房间别人看不到');
  const w = hs[4].LB.ws, k = hs[4].LB.n; w.close(); await until(() => hs[4].LB.open && hs[4].LB.ws !== w, 6000, '重连'); ok(hs[4].LB.n === k, '房主断线重连，还是原来那格');
  const evil = new WebSocket(`ws://127.0.0.1:${PORT}/peerjs?key=peerjs&id=ninjaduel-lobby-20&token=z`);
  evil.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'OFFER') for (const p of [null, 7, { lb: 1 }, { lb: 1, c: '<img>', v: V }, { lb: 1, c: 'aaaaa', v: V, nm: '\u202e坏人名字特别特别长', st: '__proto__', s: 0 }]) evil.send(JSON.stringify({ type: 'ANSWER', dst: m.src, payload: p })); };
  await until(() => see.rooms().some(r => r.c === 'aaaaa'), 15000, '乱消息'); const e = see.rooms().find(r => r.c === 'aaaaa'); ok(see.rooms().length === 8 && e.nm.length <= 8 && !/\u202e/.test(e.nm) && e.st === '', '乱消息只留认识的几样，名字清理过');
  void old; void nw;
  console.log(bad ? `有 ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
