// ================= 联机大厅：别人开的房间直接看得到（只有 p2p 模式用） =================
// 没有自己的服务器，也不用账号，靠的是本来就在用的 PeerJS 配对服务器：它会把一条小消息从一个编号转给另一个编号。
//   · 约好 LB_N 个公开的「格子」编号 ninjaduel-lobby-1、2、3……。公开的房间开好后，房主占住最小的空格子（被人占了服务器会说，就试下一个）。
//   · 打开联机页的人挨个问格子「有人吗」，房主的页面自己回答：房间号、名字、场地、版本、是不是在打。
//   · 只有当场回答得出来的房间才会出现，所以关了网页、锁了屏、断了网的房间会自己消失，不会留下空壳。
//   · 问一声空格子，服务器会留 5 秒：这时刚好有人占了它，马上就收得到、马上回答，所以新房间不用等下一轮。
// 只有问答走服务器；点进房间以后和用房间号进来完全一样（p2pJoin），对战不经过这里，也不影响模拟。
// 消息：问 OFFER { lb: 1 }；答 ANSWER { lb: 1, c 房间号, v 版本, nm 名字（没改过就没有）, st 场地, s 0 等人 / 1 有人了, a 1 = 房主切出去了 }；
//       房间关了 ANSWER { lb: 1, x: 1 }。借用这两个类型名是因为服务器只转发它认识的几种。以后改格式把 lb 加一。
const LB_N = 20, LB_ASK = 4000, LB_TTL = 9500, LB_ID = 'ninjaduel-lobby-';
const LB = { kind: null, ws: null, open: false, n: 0, tried: new Set(), tok: '', rooms: new Map(), seers: new Map(), askT: -1e9, askN: 0, first: 0, heard: 0, beat: 0, fails: 0, retry: 0, full: false, said: '' };
const lbCan = () => NET.mode === 'p2p' && NET.status === 'ready' && typeof WebSocket === 'function';
const lbPublic = () => SETTINGS.pub !== false;

function lbUrl(id, tok) {
  const o = peerOpts(), host = o.host || '0.peerjs.com', sec = o.secure !== undefined ? o.secure : !o.host || location.protocol === 'https:';
  let p = o.path || '/'; if (p[0] !== '/') p = '/' + p; if (!p.endsWith('/')) p += '/';
  return `${sec ? 'wss' : 'ws'}://${host}:${o.port || 443}${p}peerjs?key=${o.key || 'peerjs'}&id=${id}&token=${tok}&version=1`;
}
function lbTx(type, dst, payload) {
  if (!LB.ws || LB.ws.readyState !== 1) return;
  try { LB.ws.send(JSON.stringify(dst ? { type, dst, payload } : { type })); } catch (e) { /* ignore */ }
}
// 自己房间现在的样子
function lbMine() {
  const busy = !!NET.opp || NET.phase !== 'wait';
  return { lb: 1, c: NET.code, v: PROTO, nm: roomName(), st: SETTINGS.stage, s: busy ? 1 : 0, a: document.hidden === true ? 1 : 0 };
}
function lbTell(msg) {   // 告诉刚刚问过的人
  const now = performance.now(); let n = 0;
  for (const [id, t] of LB.seers) { if (now - t > 10000) LB.seers.delete(id); else if (n++ < 60) lbTx('ANSWER', id, msg); }
}
function lbClose() {
  const w = LB.ws; if (w && LB.kind === 'slot' && LB.open) lbTell({ lb: 1, x: 1 });
  LB.ws = null; LB.open = false; LB.n = 0; LB.seers.clear(); LB.said = '';
  if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) { /* ignore */ } }
}
// 占哪一格：最小的、没看到有人用、也没试过的
function lbFree() {
  for (let n = 1; n <= LB_N; n++) if (!LB.tried.has(n) && !LB.rooms.has(n)) return n;
  for (let n = 1; n <= LB_N; n++) if (!LB.tried.has(n)) return n;
  return 0;
}
function lbOpen() {
  const slot = LB.kind === 'slot', now = performance.now(), keep = LB.n;
  LB.retry = 0;
  if (slot) {
    if (!keep) { LB.n = lbFree(); LB.tok = rid(12); }   // 断线重连用同一格、同一个暗号，服务器认得是同一个人
    if (!LB.n) { LB.full = true; LB.tried.clear(); LB.retry = now + 15000; netUI(); return; }   // 全满：过一会儿再看，链接和房间号照常能用
  }
  let w;
  try { w = new WebSocket(lbUrl(slot ? LB_ID + LB.n : 'ninjaduel-see-' + rid(12), slot ? LB.tok : rid(12))); } catch (e) { LB.fails++; LB.retry = now + 8000; netUI(); return; }
  LB.ws = w; LB.heard = now; LB.beat = now;
  const up = () => {
    if (LB.ws !== w || LB.open) return;
    LB.open = true; LB.fails = 0; LB.full = false; LB.tried.clear(); if (!LB.first) LB.first = performance.now();
    if (slot) LB.rooms.delete(LB.n);
    lbAsk(true); netUI();
  };
  const down = () => {
    if (LB.ws !== w) return;
    const n = LB.n, was = LB.open; LB.ws = null; LB.open = false; if (was) LB.n = n;
    LB.fails++; LB.retry = performance.now() + Math.min(12000, 1000 * LB.fails + Math.random() * 1000); netUI();
  };
  w.onopen = () => setTimeout(up, 1500);   // 同一个暗号重连时服务器不会说 OPEN，等一会儿没说不行就算行
  w.onclose = down; w.onerror = down;
  w.onmessage = ev => {
    if (LB.ws !== w) return;
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    LB.heard = performance.now();
    if (m.type === 'OPEN') { up(); return; }
    if (m.type === 'ID-TAKEN') {   // 这一格有人了，换下一格
      w.onclose = w.onerror = null; LB.ws = null; LB.open = false; if (slot) LB.tried.add(LB.n); LB.n = 0; LB.retry = performance.now() + 30; setTimeout(lbTick, 40); return;
    }
    if (m.type === 'ERROR') { try { w.close(); } catch (e) { /* ignore */ } down(); return; }
    lbGot(m);
  };
}
function lbGot(m) {
  const src = String(m.src || ''), p = m.payload, now = performance.now();
  if (m.type === 'OFFER') {   // 有人问
    if (LB.kind !== 'slot' || !p || p.lb !== 1 || src.length > 60) return;
    if (LB.seers.size < 200 || LB.seers.has(src)) LB.seers.set(src, now);
    if (NET.role === 'host') lbTx('ANSWER', src, lbMine());
    return;
  }
  const at = src.startsWith(LB_ID) ? +src.slice(LB_ID.length) : 0;
  if (!(at >= 1 && at <= LB_N) || !Number.isInteger(at)) return;
  const old = LB.rooms.get(at);
  if (m.type === 'EXPIRE' || m.type === 'LEAVE') { if (old && now - old.t > 5000) { LB.rooms.delete(at); netUI(); } return; }
  if (m.type !== 'ANSWER' || !p || typeof p !== 'object' || p.lb !== 1) return;
  if (p.x) { if (old) { LB.rooms.delete(at); netUI(); } return; }
  if (typeof p.c !== 'string' || !/^[a-z0-9]{4,8}$/.test(p.c) || !Number.isInteger(p.v)) return;
  // 别人发来的都当成不可信：只留认识的几样，名字照样清理
  LB.rooms.set(at, { n: at, c: p.c, v: p.v, nm: cleanName(typeof p.nm === 'string' ? p.nm : ''), st: typeof p.st === 'string' && Object.prototype.hasOwnProperty.call(STAGES, p.st) ? p.st : '', s: p.s ? 1 : 0, a: p.a ? 1 : 0, t: now, born: old && old.c === p.c ? old.born : now });
  netUI();
}
// 问一轮：平时只问前面有人的格子再多几格（房主总是占最小的空格），每三轮把全部问一遍
function lbAsk(all) {
  LB.askT = performance.now();
  const top = all || LB.askN % 3 === 0 ? LB_N : Math.min(LB_N, Math.max(0, ...LB.rooms.keys(), LB.n) + 4); LB.askN++;
  for (let n = 1; n <= top; n++) if (n !== LB.n) lbTx('OFFER', LB_ID + n, { lb: 1 });
}
function lbLooking() { return $('scrOnline').classList.contains('show') && (!NET.role || (NET.role === 'host' && NET.phase === 'wait')) && document.hidden !== true; }
function lbTick() {
  const now = performance.now(), look = lbCan() && lbLooking();
  const host = lbCan() && NET.role === 'host' && NET.phase !== 'opening' && lbPublic() && NET.peer && !(NET.peer.disconnected && NET.phase === 'wait');
  const kind = host ? 'slot' : look ? 'see' : null;
  if (kind !== LB.kind) {
    lbClose(); LB.kind = kind; LB.fails = 0; LB.full = false; LB.tried.clear(); LB.retry = 0; LB.askN = 0;
    if (!look) LB.first = 0;
    if (kind) lbOpen();
  }
  if (!kind) return;
  if (!LB.ws) { if (LB.retry && now >= LB.retry) lbOpen(); if (!LB.ws) { lbPrune(now); return; } }
  if (!LB.open) { if (now - LB.beat > 10000) { const w = LB.ws, f = w.onclose; w.onopen = w.onmessage = w.onclose = w.onerror = null; if (f) f(); try { w.close(); } catch (e) { /* ignore */ } } lbPrune(now); return; }   // 一直连不上：当作断了，重来
  if (now - LB.beat > 5000) { LB.beat = now; lbTx('HEARTBEAT'); }
  if (look && now - LB.askT > LB_ASK) {
    // 问了就算没人也会收到回音；很久没有任何回音 = 线路其实断了（锁屏回来常见），重连
    if (now - LB.heard > 13000 && LB.askT - LB.heard > 0) { const n = LB.n, w = LB.ws; w.onclose = w.onerror = w.onmessage = null; try { w.close(); } catch (e) { /* ignore */ } LB.ws = null; LB.open = false; LB.n = n; lbOpen(); return; }
    lbAsk();
  }
  if (LB.kind === 'slot') { const k = JSON.stringify(lbMine()); if (k !== LB.said) { LB.said = k; lbTell(lbMine()); } }
  lbPrune(now);
}
function lbPrune(now) {
  let ch = false;
  if (lbLooking()) for (const [n, r] of LB.rooms) if (now - r.t > LB_TTL) { LB.rooms.delete(n); ch = true; }
  const m = lbMood(); if (m !== LB.mood) { LB.mood = m; ch = true; }
  if (ch) netUI();
}
const lbMood = () => (LB.fails >= 2 && !LB.open ? 'err' : LB.first && performance.now() - LB.first > 1200 ? 'ok' : 'find');
setInterval(lbTick, 400);
document.addEventListener('visibilitychange', () => {
  if (document.hidden === true) { if (LB.kind === 'slot' && LB.open) lbTell(lbMine()); return; }
  LB.askT = -1e9; if (LB.retry) LB.retry = 1; lbTick();
});
window.addEventListener('pagehide', () => { lbClose(); LB.kind = null; });

// ---- 画列表 ----
// 能进的在前，正在打的、版本不同的在后面（看得到，但点不了，写明原因）
function lbRooms() {
  const now = performance.now(), seen = new Set([NET.role === 'host' ? NET.code : '']), out = [];
  for (const r of [...LB.rooms.values()].sort((a, b) => a.born - b.born)) {
    if (seen.has(r.c) || (now - r.t > LB_TTL && lbLooking())) continue; seen.add(r.c);
    out.push(Object.assign({ no: r.v !== PROTO ? 'v' : r.s ? 's' : '' }, r));
  }
  return out.sort((a, b) => !!a.no - !!b.no);
}
const lbName = r => (r.nm ? `${r.nm}的房间` : `房间 ${r.c}`);
function lbDraw(list) {
  const rs = lbRooms(), mood = lbMood(), host = NET.role === 'host', stuck = !!NET.role && !(host && NET.phase === 'wait');
  const key = 'lb|' + rs.map(r => [r.c, r.nm, r.st, r.no, r.v, r.a].join()).join('|') + '|' + mood + stuck + host;
  if (key === NET.listKey) return; NET.listKey = key;
  const top = list.scrollTop; list.textContent = '';
  if (!rs.length) {
    const e = document.createElement('div'); e.className = 'empty';
    e.textContent = mood === 'err' ? '暂时看不到别人的房间，正在重试。用房间号照常能进。' : mood === 'find' ? '正在找房间…' : host ? '现在没有别人开的房间。有人开了，会自己出现在这里。' : '现在没有人开房间。你先开一个，别人打开联机就看得到。';
    list.appendChild(e); return;
  }
  for (const r of rs) {
    const row = document.createElement('button'); row.className = 'room lb' + (r.no ? ' no' : ''); row.disabled = !!r.no || stuck; row.dataset.c = r.c;
    const tx = document.createElement('span'); tx.className = 'tx';
    const b = document.createElement('b'), s = document.createElement('span'), go = document.createElement('i');
    b.textContent = lbName(r);
    s.textContent = r.no === 'v' ? (r.v < PROTO ? '他的页面是旧版本，要他刷新才能一起打' : '你的页面是旧版本，刷新一下就能进') : (STAGES[r.st] || '随机场地') + (r.no ? '' : r.a ? ' · 房主切出去了，可能要等一下' : '');
    go.textContent = r.no === 'v' ? '版本不同' : r.no ? '对战中' : '进入';
    tx.append(b, s); row.append(tx, go);
    row.onclick = () => { AU.init(); sfx('select'); p2pJoin(r.c, lbName(r)); };
    list.appendChild(row);
  }
  list.scrollTop = top;
}
// 左边：公开 / 只给朋友，等人时也能改
function lbSide() {
  const pub = lbPublic(); $('scrOnline').classList.toggle('hosting', NET.role === 'host');   // 开了房间就收起说明，手机上放得下
  for (const b of document.querySelectorAll('#onPub button')) { b.classList.toggle('on', (b.dataset.v === '1') === pub); b.disabled = !!NET.role && !(NET.role === 'host' && NET.phase === 'wait'); }
}
function lbWaitText() {
  if (!lbPublic()) return '等朋友进来，别人看不到这个房间';
  return LB.full ? '现在房间太多了，先用链接邀请朋友' : LB.kind === 'slot' && LB.open ? '别人看得到你的房间了，等人进来' : '正在让别人看到你的房间';
}
function lbBind() {
  for (const b of document.querySelectorAll('#onPub button')) b.onclick = () => { SETTINGS.pub = b.dataset.v === '1'; saveSettings(); sfx('select'); lbTick(); netUI(); };
}
