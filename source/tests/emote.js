// 表情嘲讽（07c_emote.js）的检查，不用浏览器，几秒钟：表里的东西对不对、键盘对得上、发表情不改变对战。
// 联机里每个表情都到、两边同一帧，由 net_sim.js 看；点面板由 moves.js 看。用法：node source/tests/emote.js
const fs = require('fs'), path = require('path');
const { load } = require('./sim_lib');
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
// 从 data URI 里读 JPEG 宽高
const jpg = b => { let i = 2; for (;;) { const m = b[i + 1], n = b.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + n; } };
(async () => {
  const N = await load(), E = N.EMOTES, A = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/assets.json'), 'utf8'));
  ok(E.length === 14 && E.slice(0, 6).map(e => e.txt).join() === '就这？,略略略,菜,困了,哈哈哈,啊？', '前六个还是原来的六个、编号没变，一共 ' + E.length);
  ok(new Set(E.map(e => e.txt)).size === E.length && new Set(E.map(e => e.img)).size === E.length, '字和照片都不重复');
  const bad = E.filter(e => { if (!A[e.img] || !N.CHARS[e.who]) return true; if (!e.crop) return false; const [w, h] = jpg(Buffer.from(A[e.img].split(',')[1], 'base64')), [x, y, s] = e.crop; return x < 0 || y < 0 || x + s > w || y + s > h; });
  ok(!bad.length, '每张照片都在、裁的框没有超出照片 ' + bad.map(e => e.img));
  const codes = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight'];
  ok(codes.every((c, i) => N.emoteKey(c) === i + 1 && !N.KEYMAP[c]) && !N.emoteKey('KeyJ') && !N.emoteKey('Digit'), '键盘上 14 个键各对一个表情，不和出招的键撞');
  let rs = 1; Math.random = () => { rs = (rs * 48271) % 2147483647; return rs / 2147483647; };   // 电脑怎么按键用的是本机随机，这里也定死
  // 同一颗种子打两遍，一遍不停发表情、一遍不发：每一帧的血、位置、气、状态都要一样
  const run = async (a, b, emo) => {
    const N = await load(); rs = 777;   // 每遍都重新载入，不带上一遍留下的东西
    N.startMatch({ pc: a, vsc: b, stage: 'roof', diff: 'hell' }); N.FRAME = 0; N.UID = 1; N.SRND.seed(20261226);
    const g = N.game, L = [], seen = new Set(); g.vs = null; g.ai1 = new N.AI(g.p1, 'hell'); let sent = 0;
    for (let i = 0; i < 5400 && g.mode === 'fight'; i++) {
      if (emo && i % 61 === 0) { g.ai2.inp.emo = sent++ % E.length + 1; g.ai1.inp.emo = sent % E.length + 1; }
      N.tick(); g.parts.length = 0; for (const p of [g.p1, g.p2]) if (p.emoT === 150) seen.add(p.emo);
      L.push([g.p1, g.p2].map(p => [p.hp, p.x, p.y, p.vx, p.en, p.state, p.actName, p.wins]).join('|') + g.hitstop + g.phase + N.SRND.s);
    }
    g.mode = 'boot'; return { L, seen: seen.size };
  };
  for (const [a, b] of [['dark', 'red'], ['gold', 'dark'], ['red', 'gold']]) {
    const x = await run(a, b, false), y = await run(a, b, true); let d = -1; for (let i = 0; i < Math.max(x.L.length, y.L.length); i++) if (x.L[i] !== y.L[i]) { d = i; break; }
    ok(d < 0 && y.seen > 5 && x.seen === 0, `${a} 对 ${b}：发不发表情，${x.L.length} 帧对战一模一样（发出来 ${y.seen} 种）` + (d < 0 ? '' : '，第 ' + d + ' 帧开始不同'));
  }
  process.exit();
})();
