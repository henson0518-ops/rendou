// 本机配对服务器：照着真的 0.peerjs.com 的脾气写（2026-12-26 在真服务器上逐条试出来的），不用装东西。
// npm 上的 peer 太好说话，什么消息都转；真的那个不是。大厅第一版就是在好说话的服务器上全过、上线以后一间房都看不到。
//   · OFFER / ANSWER 里没有真的连线描述（sdp），或者拿 LEAVE、EXPIRE 去转给别人：不转，约 2 秒后把发的人断线（1000）。
//   · 要找的人不在：马上回 EXPIRE，不会先替你留着。
//   · 编号有人用了：ID-TAKEN。心跳照收。
const http = require('http'), crypto = require('crypto');
const realSdp = p => !!(p && p.sdp && typeof p.sdp.sdp === 'string' && /^v=0/.test(p.sdp.sdp) && /\nm=application /.test(p.sdp.sdp) && /\na=fingerprint:/.test(p.sdp.sdp) && p.connectionId);
function frame(o) {
  const b = Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)), n = b.length; let h;
  if (n < 126) h = Buffer.from([0x81, n]); else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(n, 2); } else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, b]);
}
function PeerServer({ port, host }, cb) {
  const C = new Map(), log = { kicked: 0, offers: 0, missed: 0 };
  const srv = http.createServer((q, r) => { r.setHeader('Access-Control-Allow-Origin', '*'); r.end(/\/id(\?|$)/.test(q.url) ? crypto.randomUUID() : '{}'); });
  srv.on('upgrade', (q, s) => {
    const u = new URL(q.url, 'http://x'), id = u.searchParams.get('id'), tok = u.searchParams.get('token');
    const say = o => { if (!s.destroyed) s.write(frame(o)); }, kick = () => { if (s.destroyed) return; s.write(Buffer.from([0x88, 2, 0x03, 0xe8])); s.end(); };
    s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    s.on('error', () => {});
    const old = C.get(id);
    if (old && old.tok !== tok) { say({ type: 'ID-TAKEN', payload: { msg: 'ID is taken' } }); kick(); return; }
    const me = { say, tok, s }; C.set(id, me); say({ type: 'OPEN' });
    s.on('close', () => { if (C.get(id) === me) C.delete(id); });
    let buf = Buffer.alloc(0), bad = false;
    s.on('data', d => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (buf.length < 2) return;
        const op = buf[0] & 15; let n = buf[1] & 127, o = 2;
        if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; }
        if (buf.length < o + 4 + n) return;
        const k = buf.subarray(o, o + 4), p = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= k[i & 3];
        buf = buf.subarray(o + 4 + n);
        if (op === 8) { if (C.get(id) === me) C.delete(id); s.end(); return; }
        if (op !== 1 || bad) continue;
        let m; try { m = JSON.parse(p); } catch (e) { continue; }
        if (!m || !m.dst) continue;
        if (!((m.type === 'OFFER' || m.type === 'ANSWER') && realSdp(m.payload)) && !(m.type === 'CANDIDATE' && m.payload && m.payload.connectionId)) { bad = true; log.kicked++; setTimeout(kick, 2100); continue; }
        if (m.type === 'OFFER') log.offers++;
        const t = C.get(m.dst);
        if (t) t.say({ type: m.type, src: id, dst: m.dst, payload: m.payload }); else { if (m.type === 'OFFER') log.missed++; say({ type: 'EXPIRE', src: m.dst, dst: id }); }
      }
    });
  });
  srv.listen(port, host, () => cb && cb());
  srv.log = log; srv.clients = C; return srv;
}
module.exports = { PeerServer };
