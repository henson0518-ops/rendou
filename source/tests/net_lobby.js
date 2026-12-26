// 无浏览器测试：联机大厅（08c_lobby.js）。真的 PeerJS + 真的 WebRTC 直连 + 跟线上一样严的配对服务器（peer_strict.js），
// 好几份大厅代码各跑在自己的 vm 里，真实时间，约一分半。
// 看的是：同时开房各占一格、房主走了 / 断电了多久消失、有人进去了、版本不同、只给朋友、乱消息、看的人太多、服务器断线，还有问得勤不勤、有没有被服务器踢。
// 点进房间以后的事在 net_p2p.js 和 net_pick.js。
// 用法：先在 source/tests 里 npm install，再 node source/tests/net_lobby.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const wrtc = require('@roamhq/wrtc');
const { PeerServer } = require('./peer_strict.js');
const ROOT = path.resolve(__dirname, '../..'), SRC = path.join(ROOT, 'source/src'), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const LIB = new vm.Script(fs.readFileSync(path.join(ROOT, 'peerjs.min.js'), 'utf8'));
const NETSRC = rd('08_net.js'), V = +/const PROTO = (\d+)/.exec(NETSRC)[1], PORT = 9000;
const LINES = ['cleanName', 'rid'].map(n => new RegExp(`^const ${n} = .*$`, 'm').exec(NETSRC)[0]).join('\n');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return Date.now() - t; await sleep(20); } throw new Error('等不到：' + what); };
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
class ICEC extends wrtc.RTCIceCandidate { get foundation() { return ''; } }   // 有这个属性，PeerJS 自带的旧浏览器补丁就不会插手
function page(o = {}) {
  const P = { shown: true, hidden: false, ls: {}, timers: [], pcs: [] };
  class PC extends wrtc.RTCPeerConnection { constructor(c) { super(c); P.pcs.push(this); } }
  const C = { console, setTimeout, clearTimeout, clearInterval, WebSocket, performance, fetch, URL, crypto, TextEncoder, TextDecoder, Blob, Event, EventTarget, ArrayBuffer, Uint8Array,
    RTCPeerConnection: PC, RTCSessionDescription: wrtc.RTCSessionDescription, RTCIceCandidate: ICEC,
    navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36', webkitGetUserMedia() {} }, location: { protocol: 'http:', hostname: 'x' },
    setInterval: (f, ms) => { const t = setInterval(f, ms); P.timers.push(t); return t; }, PROTO: o.v || V, STAGES: { roof: '黄昏屋顶', mall: '美食广场' }, SETTINGS: { pub: o.pub !== false, stage: o.st || 'roof' },
    NET: { mode: 'p2p', status: 'ready', role: null, phase: 'idle', code: null, opp: null, peer: null }, roomName: () => o.nm || null, netUI() {},
    peerOpts: () => ({ host: '127.0.0.1', port: PORT, path: '/', secure: false, debug: 0, config: { iceServers: [] } }), $: () => ({ classList: { contains: () => P.shown } }),
    document: { get hidden() { return P.hidden; }, addEventListener: (k, f) => { P.ls[k] = f; } } };
  C.window = C; C.self = C; C.globalThis = C; C.addEventListener = (k, f) => { P.ls[k] = f; };
  vm.createContext(C); LIB.runInContext(C); C.loadPeerJS = async () => C.Peer;
  vm.runInContext(LINES + '\n' + rd('08c_lobby.js') + '\nthis.X = { LB, LB_TTL, LB_N, LB_SEERS, lbRooms, lbName, lbWaitText, lbClose };', C);
  P.C = C; P.X = C.X; P.LB = C.X.LB; P.rooms = () => C.X.lbRooms();
  P.host = () => { Object.assign(C.NET, { role: 'host', phase: 'wait', code: vm.runInContext('rid(5)', C), peer: {} }); return P; };
  P.leave = () => Object.assign(C.NET, { role: null, phase: 'idle', code: null, opp: null, peer: null });
  P.kill = () => { P.timers.forEach(clearInterval); if (P.LB.pe) P.LB.pe.removeAllListeners(); };   // 锁屏 / 断电：什么都没说，线还挂着
  P.live = () => P.pcs.filter(p => p.connectionState !== 'closed').length;
  return P;
}
(async () => {
  let S; await new Promise(r => { S = PeerServer({ port: PORT, host: '127.0.0.1' }, r); });
  const see = page(); await until(() => see.LB.open, 5000, '连上'); await sleep(8000);
  ok(see.rooms().length === 0 && see.LB.open && !see.LB.fails, `空大厅，8 秒没有掉线，问了 ${S.log.offers} 次`);
  ok(see.live() === 0, '问过的空格子不留线');
  const hs = [1, 2, 3, 4, 5].map(i => page({ nm: '玩家' + i }).host());
  let t = await until(() => see.rooms().length === 5, 15000, '五个房间'); ok(new Set(hs.map(h => h.LB.n)).size === 5, `五个人同一刻开房，各占一格（${hs.map(h => h.LB.n)}），${t} ms 内都看得到`);
  ok(hs.every(h => /看得到/.test(h.X.lbWaitText())), '房主那边写着别人看得到');
  hs[0].C.NET.opp = 'x'; await until(() => see.rooms().some(r => r.no === 's'), 3000, '对战中'); ok(see.rooms()[4].no === 's', '有人进去的房间变成对战中，排到最后');
  await until(() => !hs[0].LB.pe && hs[0].live() === 0, 5000, '收线'); ok(true, '开打以后房主把大厅的线全收了');
  t = await until(() => see.rooms().length === 4, 20000, '对战中的消失'); ok(true, `对战中的房间再过 ${t} ms 离开列表`);
  hs[1].leave(); t = await until(() => see.rooms().length === 3, 4000, '取消'); ok(true, `房主取消，${t} ms 消失`);
  hs[2].ls.pagehide(); hs[2].kill(); t = await until(() => see.rooms().length === 2, 4000, '关网页'); ok(true, `房主关网页，${t} ms 消失`);
  const n = hs[3].LB.n; hs[3].kill(); t = await until(() => see.rooms().length === 1, 20000, '断电'); ok(true, `房主断电，${t} ms 消失`);
  const more = [page().host(), page().host(), page().host()]; await until(() => see.rooms().length === 4, 15000, '跳过死格子'); ok(more.every(h => h.LB.n !== n), '断电留下的格子不挡路');
  const old = page({ v: V - 1 }).host(), nw = page({ v: V + 1 }).host(); await until(() => see.rooms().length === 6, 15000, '版本'); ok(see.rooms().filter(r => r.no === 'v').length === 2, '版本不同的看得到、点不了');
  const sec = page({ pub: false }).host(); await sleep(7000); ok(see.rooms().length === 6 && sec.LB.kind === 'see', '只给朋友的房间别人看不到');
  sec.C.SETTINGS.pub = true; await until(() => see.rooms().length === 7, 12000, '改成公开'); sec.C.SETTINGS.pub = false; await until(() => see.rooms().length === 6, 4000, '改回只给朋友'); ok(true, '等人时改来改去，列表跟着变');
  const h4 = hs[4], code = h4.C.NET.code; [...S.clients].find(([, c]) => c.tok && c === S.clients.get('ninjaduel-hall-' + h4.LB.n))[1].s.destroy();
  await sleep(300); await until(() => h4.LB.open && see.rooms().some(r => r.c === code), 20000, '房主重连'); ok(true, '房主跟服务器断了一下，自己接回来，还看得到');
  // 坏人占格子，乱发消息
  const ev = page(), EP = ev.C.Peer; ev.kill(); const evil = new EP('ninjaduel-hall-12', ev.C.peerOpts());
  evil.on('connection', c => c.on('open', () => { for (const p of [7, 'x', { lb: 2 }, { lb: 2, c: '<img>', v: V }, { lb: 2, c: 'aaaaa', v: V, nm: '\u202e坏人名字特别特别长', st: '__proto__', s: 0 }]) c.send(p); }));
  await until(() => see.rooms().some(r => r.c === 'aaaaa'), 45000, '乱消息'); const e = see.rooms().find(r => r.c === 'aaaaa'); ok(e.nm.length <= 8 && !/\u202e/.test(e.nm) && e.st === '', '乱消息只留认识的几样，名字清理过');
  // 很多人一起看同一间
  const crowd = Array.from({ length: 16 }, () => page()); await until(() => crowd.every(p => p.rooms().some(r => r.c === code)), 40000, '十六个人看'); ok(h4.LB.seers.size <= h4.X.LB_SEERS, `十六个人一起看，都看得到，房主只留 ${h4.LB.seers.size} 条线`);
  await sleep(16000); const all = crowd.filter(p => p.rooms().some(r => r.c === code)).length; ok(all >= 15, `再过 16 秒，还有 ${all} 个人看得到`);
  ok(S.log.kicked === 0, `服务器没有踢过人（${S.log.kicked}）`);
  void old; void nw;
  console.log(bad ? `有 ${bad} 项没过` : '全部通过'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
