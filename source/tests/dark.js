// 第三个角色（影刀）的招式检查，不用浏览器，几秒钟：node source/tests/dark.js
// 每招打不打得到、伤害、节奏、变身版、被动、完美时机，和“打不到的时候不该打到”
const { load } = require('./sim_lib.js');
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
load().then(ND => {
  const g = ND.game, GR = 615;
  // 重新站好：两个人都不自己动，距离 d，对手在空中就给 h；mask = 戴着口罩
  const set = (d, o = {}) => {
    ND.startMatch({ pc: 'dark', vsc: o.vs || 'red', diff: 'easy', stage: 'roof' }); if (o.vs === 'dark') { const p = g.p1, q = new p.constructor('dark', 1, 'x'); q.opp = p; p.opp = q; g.p2 = q; g.ai2.me = q; }   // 单机开局不让两边同一个人，这里自己换
    g.vs = null; g.ai2.tick = () => {}; for (let i = 0; i < 400 && g.phase !== 'fight'; i++) ND.tick();
    const a = g.p1, b = g.p2; for (const F of [a, b]) { F.setState('idle'); F.y = GR; F.vx = F.vy = 0; F.inv = 0; F.en = 100; } a.x = o.ax || 480; b.x = a.x + d; a.face = 1; b.face = -1; if (o.h) { b.setState('air'); b.y = GR - o.h; b.vy = -2; } if (o.ah) { a.setState('air'); a.y = GR - o.ah; a.vy = 0; } if (o.mask) a.maskT = 900; g.ents = []; g.hitstop = 0; return [a, b];
  };
  const run = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(i); ND.tick(); } };
  const dmg = (act, d, o = {}, n = 160, f) => { const [a, b] = set(d, o); a.beginAct(act); run(n, f && (i => f(i, a, b))); return b.maxHp - b.hp; };

  // 平A 六连：按节奏按键，六下都打中
  for (const vs of ['red', 'gold', 'dark']) for (const d of [90, 190]) {
    const [a, b] = set(d, { vs }), T = ND.N_TIMES ? ND.N_TIMES.dark : [0, 9, 18, 29, 42, 55], acts = []; let f = 0;
    for (let i = 0; i < 400 && !(a.state === 'idle' && f > 70); i++) { if (g.hitstop <= 0) { if (T.includes(f)) ND.P1IN.press('atk'); f++; } ND.tick(); if (a.actName && acts[acts.length - 1] !== a.actName) acts.push(a.actName); }
    ok(acts.slice(0, 6).join() === 'dark_n1,dark_n2,dark_n3,dark_n4,dark_n5,dark_n6' && acts.length === 6, `平A六连接得上（对 ${vs}，距离 ${d}）：` + acts.map(x => x.slice(5)).join(' '));
    const n = b.maxHp - b.hp; ok(n > 90 && n < 200, '六连总伤害 ' + Math.round(n)); ok(b.state === 'down' || b.state === 'getup' || b.state === 'idle', '最后一下把人打倒');
  }
  { const [p] = set(420); const x = p.x; p.beginAct('dark_n3'); run(8); ok(Math.abs(p.x - x) < 1, '低身斩不自己往前冲'); }
  ok(dmg('dark_n1', 330) === 0, '平A第一下：站远了打不到'); ok(dmg('dark_n6', 420) > 0, '第六下：远处有贴地的刀影');

  // 六个技能
  // 隔空斩：全场都打得到；裂口跟着对手走，走开躲不掉；看准时机跳、防御、冲上去打断都行；打中后再按一次走到他面前接平A
  let a, b; { const G = (d, f, o = {}, n = 120) => { [a, b] = set(d, Object.assign({ ax: 120 }, o)); a.trySkill('s1'); let wh = 0; run(n, i => { if (f) f(i); if (a.state === 'whiff') wh++; }); g.ai2.inp.clear(); g.ai2.inp.right = g.ai2.inp.down = false; return [b.maxHp - b.hp, wh]; }, I = () => g.ai2.inp;
    ok([100, 300, 600, 1100].every(d => G(d)[0] > 35), '隔空斩：近到贴身、远到全场都打得到 ' + Math.round(G(1100)[0])); for (const vs of ['red', 'gold']) ok([0, 10, 20, 25].every(k => G(560, i => { I().right = i >= k; }, { vs })[0] > 35 && G(560, i => { I().left = i >= k; }, { vs })[0] > 35), '隔空斩：对手一直走，什么时候开始走都照样打中（' + vs + '）');
    { const J = k => G(560, i => { if (i === k) I().press('jump'); }), w = []; for (let k = 0; k < 32; k++) if (J(k)[0] === 0) w.push(k); ok(w.length >= 10 && w.length <= 18 && w[0] >= 4 && w[w.length - 1] >= 18, `隔空斩：看准时机跳才躲得掉（第 ${w[0]}～${w[w.length - 1]} 帧起跳），太早太晚都会中`); const r = J(18); ok(r[1] >= 8 && r[1] <= 16, '隔空斩：打空多站 ' + r[1] + ' 帧'); }
    ok(G(560, i => { I().down = i >= 16; })[0] < 25, '隔空斩：防得住'); ok(G(560, i => { if (i === 20) ND.applyHit(b, a, { dmg: 5, stun: 20 }); })[0] === 0, '隔空斩：巨刀出来之前打断他，口子就合上');
    for (const [ax, d] of [[120, 500], [1000, -945], [640, 585], [640, 120]]) for (const at of [6, 45, 64]) { [a, b] = set(d, { ax }); a.face = Math.sign(d); b.face = -a.face; a.trySkill('s1'); let w = 0, br = 0; const seq = []; run(230, i => { if (i === at) ND.P1IN.press('s1'); if (a.actName === 'dark_s1w') w = 1; if (w && i % 4 === 0) ND.P1IN.press('atk'); const k = a.actName || ''; if (/_n\d$/.test(k) && a.hitSer === a.actSerial && seq[seq.length - 1] !== k && seq.length < 6) seq.push(k); if (w && seq.length < 6 && b.combo === 0) br = 1; }); ok(w && seq.length === 6 && !br && a.x >= 48 && a.x <= 1232, `隔空斩：再按一次走出裂口接平A六下（${ax}→${ax + d}，第 ${at} 帧按）`); }
    [a, b] = set(600, { ax: 120 }); a.trySkill('s1'); run(120); ok(a.x < 200 && a.skillOf('s1')[0] === 's1', '隔空斩：不再按就留在远处，过后变回原来的招'); }
  { [a, b] = set(150); a.beginAct('dark_s2'); let snap = 0, hit = 0, h0 = b.hp, sc = -1; run(150, i => { const k = a.hugF >= 0 ? a.actF - a.hugF : -1; if (k === 26 && !snap) { snap = 1; h0 = b.hp; ok(b.y < GR - 40, '千刃：对手被定在半空'); ok(a.face < 0, '千刃：背过身去打响指'); } if (snap && b.hp < h0) hit = 1; }); ok(snap && hit, '千刃：打了响指影刀才射进去，一共 ' + Math.round(b.maxHp - b.hp)); }
  { [a, b] = set(150); a.beginAct('dark_s2'); let used = 0, h1 = 0; run(150, () => { if (!used && a.hugF >= 0 && a.actF - a.hugF === 18) { used = 1; h1 = b.hp; b.en = 100; g.ai2.inp.press('dash'); } }); ok(used && b.hp === h1, '千刃：响指之前用替身术能逃掉'); }
  ok(dmg('dark_d1', 420) > 30, '地刺：从远处的对手脚下刺上来'); ok(dmg('dark_d1', 420, { h: 330 }, 60, (i, a, b) => { b.y = GR - 330; b.vy = 0; }) === 0, '地刺：跳得高就躲开');
  { [a, b] = set(120); a.beginAct('dark_d2'); run(5); b.beginAct('red_n1'); run(70); ok(a.maxHp - a.hp === 0 && b.maxHp - b.hp > 30, '挡反：挡住再砍回去 ' + Math.round(b.maxHp - b.hp)); }
  { [a, b] = set(300); a.beginAct('dark_d3'); run(130, () => { g.ai2.inp.down = true; }); const n = b.maxHp - b.hp; ok(n > 25, '影抓：防御也抓得到 ' + Math.round(n)); ok(Math.abs(a.x - b.x) < 260, '影抓：拖到面前 ' + Math.round(Math.abs(a.x - b.x))); g.ai2.inp.down = false; }
  // 影抓的克制（用户 12-24「影抓要可以克制」）：平时单独出手看得见再抓到；跳起来能躲；看准时机按防御弹开，他被拉到面前愣住；一直按着照样被抓；连段里接的不变慢
  for (const [act, m, T] of [['dark_d3', 0, 18], ['dark_kd3', 1, 15]]) { const nm = m ? '双手影抓' : '影抓', go = (d, f, n = 60) => { [a, b] = set(d, { mask: m }); a.beginAct(act); let at = -1, st = 0, x = 0; run(n, i => { f(i, g.ai2.inp); if (at < 0 && b.state === 'held') at = i; if (a.stagT > st && !x) x = i; st = a.stagT; }); g.ai2.inp.down = false; g.ai2.inp.clear(); return { at, x, d: Math.abs(a.x - b.x), lost: b.maxHp - b.hp }; };
    for (const d of [100, 380]) { const r = go(d, () => {}); ok(r.at >= T - 1 && r.at <= T + 8, `${nm}：距离 ${d}，出手到抓住 ${r.at} 帧`);
      let w = 0; for (let k = 0; k < 40; k++) { const q = go(d, (i, I) => { I.down = i >= k; }); if (q.x) { w++; if (q.lost !== 0 || q.d > 200) ok(false, `${nm}弹开后掉了血或没拉近`); } } ok(w >= 10 && w <= 13, `${nm}：距离 ${d}，完美防御有 ${w} 帧按得中`);
      let j = 0; for (let k = 0; k < 24; k++) if (go(d, (i, I) => { if (i === k) I.press('jump'); }).at < 0) j++; ok(j >= (m ? 6 : 8), `${nm}：距离 ${d}，有 ${j} 帧起跳躲得掉`); }
    ok(go(300, (i, I) => { I.down = true; }).at > 0, `${nm}：一直按着防御照样被抓`);
    { [a, b] = set(300, { mask: m }); a.beginAct(act); let free = 0, busy = 0; run(120, i => { g.ai2.inp.down = i >= 12 && i < 40; if (a.stagT > 0 || a.state === 'hit') { busy++; if (['idle', 'walk', 'guard'].includes(b.state) && !b.blockstun) free++; } }); g.ai2.inp.down = false; ok(free >= 24 && free <= 45, `${nm}：弹开以后，对手有 ${free} 帧可以反打`); }
    { [a, b] = set(120, { mask: m }); b.setState('hit'); b.hitstun = 60; a.beginAct(act); let at = -1; run(40, i => { if (at < 0 && b.state === 'held') at = i; }); ok(at >= 0 && at <= T - 5, `${nm}：连段里接的还是快，${at} 帧`); } }
  ok(dmg('dark_a2', 80, { ah: 260 }) > 30, '空中坠斩打得到');

  // 变身
  { [a, b] = set(120); a.beginAct('dark_s3'); run(60); ok(a.maskT === 0, '变身：声音喊完之前还没戴上'); run(30); ok(a.maskT > 800 && b.hp < b.maxHp, '变身：口罩戴上，把贴身的人震开'); run(960); ok(a.maskT === 0, '15 秒后口罩散掉'); }
  const M = (d, o) => set(d, Object.assign({ mask: 1 }, o));
  ok(['s1', 's2', 's3', 'd1', 'd2', 'd3', 'a2'].every(k => { const [F] = M(200), r = F.skillOf(k); return r[0] !== k && r[1] && ND.ACT['dark_' + r[0]]; }), '戴口罩：七个键全都换了招');
  { [a, b] = M(200); a.cd.tf = 900; ok(a.trySkill('s3') && a.actName === 'dark_k3', '戴口罩：变身键是影牢，不受变身冷却影响'); }
  { [a, b] = M(170); a.beginAct('dark_k1'); let hid = 0, cuts = 0, past = 0; run(150, () => { if (a.hidden > 0) hid = 1; if (a.psHit > cuts && a.psHit <= 5) cuts = a.psHit; if (a.hugF >= 0 && a.x > b.x + 100) past = 1; }); const n = b.maxHp - b.hp; ok(hid && cuts === 5 && past && a.hidden === 0, '瞬影连斩：化成黑影砍五刀，停在他身后'); ok(n > 70 && n < 130, '瞬影连斩：' + Math.round(n)); ok(dmg('dark_k1', 420, { mask: 1 }) === 0, '瞬影连斩：太远打不到'); }
  { [a, b] = M(170); a.beginAct('dark_k1'); let used = 0, h1 = 0; run(150, () => { if (!used && a.hugF >= 0 && a.actF - a.hugF === 18) { used = 1; h1 = b.hp; b.en = 100; g.ai2.inp.press('dash'); } }); ok(used && b.hp === h1 && a.hidden === 0, '瞬影连斩：砍到一半用替身术能逃掉'); }
  { [a, b] = M(400); a.beginAct('dark_k2'); let bk = 0, up = 0; run(110, () => { if (a.actName === 'dark_k2' && a.face < 0) bk = 1; if (b.y < GR - 110) up = 1; }); const n = b.maxHp - b.hp; ok(bk && up && n > 60 && n < 110, '背身斩：背对着也打得到，挑上天 ' + Math.round(n)); ok(a.face === 1, '背身斩：打完转回来'); ok(dmg('dark_k2', 520, { mask: 1 }) === 0, '背身斩：再远就打不到'); }
  { const n = dmg('dark_k3', 420, { mask: 1 }); ok(n > 60 && n < 110, '影牢：关住再合拢 ' + Math.round(n)); ok(dmg('dark_k3', 420, { mask: 1 }, 160, (i, a, b) => { if (i < 27) b.x += 9; }) === 0, '影牢：看到影子走开就躲掉');
    [a, b] = M(300); a.beginAct('dark_k3'); run(22); ND.applyHit(b, a, { dmg: 5, stun: 20 }); run(80); ok(b.hp === b.maxHp && !g.ents.some(e => e.constructor.name === 'ShadeCage'), '影牢：放招时被打断，笼子散掉'); }
  { const n = dmg('dark_kd1', 640, { mask: 1 }); ok(n > 40 && n < 80, '刀浪：很远也打得到 ' + Math.round(n)); ok(dmg('dark_kd1', 640, { mask: 1, h: 330 }, 70, (i, a, b) => { b.y = GR - 330; b.vy = 0; }) === 0, '刀浪：跳得高就躲开'); }
  for (const back of [0, 1]) { [a, b] = M(110, { ax: 640 }); if (back) a.face = -1; a.beginAct('dark_kd2'); run(4); b.beginAct('red_n1'); const s0 = Math.sign(a.x - b.x); run(60); ok(a.hp === a.maxHp && b.maxHp - b.hp > 40, '影遁：' + (back ? '背后' : '正面') + '挨打也闪掉，砍回去 ' + Math.round(b.maxHp - b.hp)); if (!back) ok(Math.sign(a.x - b.x) !== s0, '影遁：人到了他背后'); }
  { [a, b] = M(110, { ax: 90 }); b.x = 60; a.x = 170; a.face = -1; b.face = 1; a.beginAct('dark_kd2'); run(4); b.beginAct('red_n1'); run(60); ok(a.x >= 0 && a.x <= 1280 && b.maxHp - b.hp > 40, '影遁：对手背后是墙也不出界'); }
  ok(dmg('dark_kd2', 110, { mask: 1 }) === 0, '影遁：没人打就什么都不做');
  ok(dmg('dark_kd3', 330, { mask: 1 }) > 40, '双手影抓'); { const n = dmg('dark_ka2', 150, { mask: 1, ah: 220 }); ok(n > 60 && n < 118, '黑月坠：劈中再震一下 ' + Math.round(n)); ok(dmg('dark_ka2', 330, { mask: 1, ah: 220 }) > 30, '黑月坠：落地两边都震得到'); }
  ok(dmg('dark_n1', 225) > 0 && dmg('dark_n1', 235) === 0 && dmg('dark_n1', 240, { mask: 1 }) > 0 && dmg('dark_n1', 252, { mask: 1 }) === 0, '平A 第一下：打到 229，戴上口罩 245'); ok(dmg('dark_n6', 440) > 0 && dmg('dark_n6', 452) === 0, '第六下飞出去的那道：最远 445，和另外两个人一样');

  // 接招要顺：打中后很快就能接，早按的不丢，他去接别的招时延迟的爆开照样发生
  const flow = (act, d, mask, key, at) => { const [a, b] = set(d, { mask }); a.beginAct(act); const ser = a.actSerial; let h = -1, got = -1, n = 0; for (let i = 0; i < 200 && got < 0; i++) { if (h >= 0 && i === h + at) ND.P1IN.press(key); ND.tick(); if (h < 0 && b.hp < b.maxHp) h = i; if (a.state === 'action' && a.actSerial !== ser) got = i - h; } return { got, a, b }; };
  for (const [act, m, max] of [['dark_s1', 0, 20], ['dark_s2', 0, 18], ['dark_k1', 1, 42], ['dark_k2', 1, 26], ['dark_k3', 1, 14], ['dark_kd1', 1, 22]]) { const key = /1$/.test(act) ? 's2' : 's1', r = flow(act, act === 'dark_kd1' || act === 'dark_k3' ? 300 : 150, m, key, 2); ok(r.got > 0 && r.got <= max, `${act.slice(5)}：打中后马上按下一招，${r.got} 帧接出来（不丢）`); }
  { const r = flow('dark_s2', 150, 0, 'atk', 10); let n = r.b.combo, boom = 0; run(40, () => { if (r.b.combo > n && !g.ents.some(e => e.constructor.name === 'DkFuse' && !e.done)) boom = 1; }); ok(r.got <= 24 && boom, '千刃：接了平A，影刀照样射进去'); }
  for (const vs of ['red', 'gold', 'dark']) for (const m of [0, 1]) for (const [ax, bx] of [[430, 700], [900, 1225], [200, 55]]) {   // 影抓摔完接平A六连：早按也接得上，靠墙也打得满
    [a, b] = set(100, { vs, mask: m }); a.x = ax; b.x = bx; a.face = Math.sign(bx - ax); b.face = -a.face; a.beginAct(m ? 'dark_kd3' : 'dark_d3'); const seq = []; let br = 0; run(230, i => { if (i > 14 && i % 5 === 0) ND.P1IN.press('atk'); const k = a.actName || ''; if (/_n\d$/.test(k) && a.hitSer === a.actSerial && seq[seq.length - 1] !== k && seq.length < 6) seq.push(k); if (seq.length && seq.length < 6 && b.combo === 0) br = 1; }); ok(seq.length === 6 && !br, `${m ? '双手' : ''}影抓接平A六连（对 ${vs}，${ax}→${bx}）：中 ${seq.length} 下`); }

  // 被动：叠满三道影痕，对手的影子砍他一刀
  { [a, b] = set(120); for (let i = 0; i < 3; i++) { ND.applyHit(a, b, { dmg: 5, stun: 30, kb: 0 }); run(12); } const h = b.hp; let left = 0; run(60, () => { if (g.ents.some(e => e.constructor.name === 'OwnShade')) left = 1; }); ok(left && b.hp < h, '影痕：三道满了，影子砍一刀 ' + Math.round(h - b.hp)); ok(b.mark === 0 && b.markCd > 0, '影痕：之后要歇一阵'); }

  // 平A 不叠影痕（用户 12-24）：六连、第六下贴地飞出去的那道、空中平A、口罩影子补刀都不算；技能砍中才算，戴不戴口罩一样
  for (const m of [0, 1]) { const w = m ? '戴着口罩' : '平时', mk = (act, d, o = {}, n = 60) => { [a, b] = set(d, Object.assign({ mask: m }, o)); let top = 0; a.beginAct(act); run(n, () => { top = Math.max(top, b.mark); }); return [top, b.maxHp - b.hp]; };
    { [a, b] = set(100, { mask: m }); let top = 0, own = 0, six = 0; run(160, i => { if (i % 5 === 0) ND.P1IN.press('atk'); top = Math.max(top, b.mark); six = Math.max(six, b.combo); if (g.ents.some(e => e.constructor.name === 'OwnShade')) own = 1; }); ok(six >= 6 && top === 0 && !own, `影痕：${w}平A连砍 ${six} 下，一道都不叠`); }
    { const r = mk('dark_n6', 420); ok(r[0] === 0 && r[1] > 0, `影痕：${w}第六下远处那道打中也不叠`); } { const r = mk('airk', 60, { ah: 120 }); ok(r[0] === 0 && r[1] > 0, `影痕：${w}空中平A打中也不叠`); }
    { const r = mk('dark_s1', 300); ok(r[0] === 1 && r[1] > 0, `影痕：${w}隔空斩打中叠一道`); } { const r = mk('dark_a2', 100, { ah: 220 }); ok(r[0] >= 1, `影痕：${w}空中技能打中照样叠`); } }

  // 技能加两成半（skMul，用户 12-24「太弱了，加点伤害」）：平A、瞬影连斩不加
  { const ch = set(100)[0].ch, m = ch.skMul, two = (act, d, o) => { ch.skMul = 1; const x = dmg(act, d, o); ch.skMul = m; return [x, dmg(act, d, o)]; };
    for (const [act, d, o] of [['dark_s1', 300], ['dark_s2', 100], ['dark_d1', 200], ['dark_d3', 200], ['dark_a2', 100, { ah: 220 }], ['dark_k2', 150, { mask: 1 }], ['dark_kd1', 300, { mask: 1 }]]) { const [x, y] = two(act, d, o); ok(y > x * 1.16 && y < x * 1.34, `技能加伤：${act.slice(5)} ${Math.round(x)} → ${Math.round(y)}`); }
    for (const [act, d, o] of [['dark_n1', 100], ['dark_n6', 420], ['dark_k1', 150, { mask: 1 }]]) { const [x, y] = two(act, d, o); ok(x === y && x > 0, `技能加伤：${act.slice(5)} 不加 ${Math.round(x)}`); } }

  // 奥义：撞上才演，防住就收
  { [a, b] = set(260); a.en = 100; ND.P1IN.press('ult'); let lk = 0, hp = b.hp, c = 0; run(900, () => { if (a.ultLock >= 0) lk = 1; if (b.hp < hp) c++; hp = b.hp; }); const n = b.maxHp - b.hp; ok(lk && n > 480 && n < 520, '奥义一刀：打满三分之一条血 ' + Math.round(n)); ok(c >= 16, '奥义一刀：一共砍中 ' + c + ' 下'); }
  { [a, b] = set(260); b.hp = 60; a.en = 100; ND.P1IN.press('ult'); let low = 0, at = -1; g.train = null; run(900, () => { if (a.actName === 'dark_ult' && a.ultLock >= 0) { const k = a.actF - 1 - a.ultLock; if (b.hp <= 0 && at < 0) at = k; } }); ok(at > 437 && at < 457, '奥义一刀：血不够也演到最后一下才打死 ' + at); }
  { [a, b] = set(260); a.en = 100; ND.P1IN.press('ult'); run(500, () => { g.ai2.inp.down = true; }); ok(b.maxHp - b.hp < 60, '奥义一刀：防住了就没有后面的演出 ' + Math.round(b.maxHp - b.hp)); g.ai2.inp.down = false; }
  { [a, b] = set(260, { h: 90 }); b.vy = -6; a.beginAct('dark_ult'); let y0 = 0, mv = 0, n = 0, hid = 0; run(760, () => { if (a.actName === 'dark_ult') n++; if (a.ultLock >= 0 && b.state === 'held' && a.actF - a.ultLock < 205) { if (!y0) y0 = b.y; mv = Math.max(mv, Math.abs(b.y - y0)); } if (a.hidden && a.actName !== 'dark_ult') hid = 1; });
    ok(y0 > 0 && y0 < GR - 5 && mv < 1, '奥义一刀：跳到一半被停住，就停在半空 ' + Math.round(GR - y0)); ok(n > 700 && n < 765, '奥义一刀：全长 12.5 秒左右 ' + (n / 60).toFixed(2)); ok(!hid && !a.hidden && b.state !== 'held', '奥义一刀：演完两个人都恢复正常'); }
  for (const p of ['red', 'gold', 'dark']) {   // 三个人的奥义一样重；自己打中的不涨气（只剩站着慢慢攒的），不能马上再放
    [a, b] = set(120, { vs: p === 'red' ? 'gold' : 'red' }); if (p !== 'dark') { const q = new a.constructor(p, 0, 'x'); q.opp = b; b.opp = q; q.x = a.x; g.p1 = g.me = a = q; }
    a.en = 100; b.en = 0; a.beginAct(p + '_ult'); a.en = 0; let up = 0, e = 0; run(900, () => { const d = a.en - e; e = a.en; if (d > 0.051) up += d; }); const n = b.maxHp - b.hp;
    ok(n > 480 && n < 520 && up === 0 && a.en < 50, `奥义：${p} 打掉 ${Math.round(n)}（${Math.round(n / 15)}%），打中不回气，演完只有 ${Math.round(a.en)} 气`); }
  ok(dmg('dark_ult', 700, { n: 200 }) === 0, '奥义一刀：太远碰不到');
  { [a, b] = set(260); a.beginAct('dark_ult'); let st = 0, lk = -1; run(60, () => { if (a.actF === 14 && g.hitstop > 0) st++; if (a.ultLock >= 0 && lk < 0) lk = a.ultLock; }); ok(st >= 12 && lk >= 14, '奥义一刀：先打响指（停 ' + st + ' 帧），时间再停住'); }
  { [a, b] = set(260); a.beginAct('dark_ult'); let mt = 0; run(790, () => { mt = Math.max(mt, a.maskT); }); ok(mt === 0 && b.hp < b.maxHp - 150, '奥义一刀：演出里戴口罩只是样子，不算变身'); }
  { [a, b] = set(300, { ax: 60 }); a.x = 1200; b.x = 1000; a.face = -1; b.face = 1; a.beginAct('dark_ult'); let out = 0; run(800, () => { if (a.x < 0 || a.x > 1280 || b.x < 0 || b.x > 1280) out = 1; }); ok(!out && b.hp < b.maxHp - 150, '奥义一刀：靠墙往左放也不出界'); }
  { // 奥义的细节和巨眼的声音：每一声都有录音、都放得到，而且对得上画面（k = 停住之后第几帧）
    const fs = require('fs'), at = {}, main = {}, p0 = ND.AU.play; [a, b] = set(260); a.beginAct('dark_ult'); ND.AU.play = (n, v) => { const k = a.ultLock >= 0 ? a.actF - a.ultLock : -1; if (/^du_/.test(n)) (at[n] = at[n] || []).push(k); else if (/^ult_d/.test(n)) (main[n] = main[n] || []).push(k); }; run(800); ND.AU.play = p0;
    const files = fs.readdirSync(__dirname + '/../assets/sfx_dark').filter(f => /^du_.*\d\.mp3$/.test(f)).map(f => f.slice(0, -5)).sort(), one = n => at[n] && at[n].length === 1 ? at[n][0] : NaN, K = one('du_wide');
    ok(files.length === 26 && files.join() === Object.keys(at).sort().join() && Object.values(at).every(q => q.length === 1), '奥义：26 个细节录音，演一次每个刚好响一次 ' + Object.keys(at).length);
    ok(one('du_open') < K && K - one('du_open') === 66 && one('du_hb3') - K === 24 && one('du_hb4') - K === 48 && one('du_shut') - K === 72, '奥义：巨眼瞪开、两次心跳、闭眼对得上画面 ' + [K, one('du_hb3'), one('du_hb4'), one('du_shut')]);
    ok([1, 2, 3, 4].every((n, i) => main.ult_dh.includes(one('du_hb' + n))) && [1, 2, 3, 4, 5, 6].every((n, i) => one('du_c' + n) === main.ult_dx[i]) && [1, 2, 3, 4, 5, 6, 7].every((n, i) => one('du_v' + n) === main.ult_dv[i]), '奥义：心跳、每一刀的裂声跟着主声音走'); }
  { // 十三招“自己的声音”：打中时每一段刚好响一次、没有漏掉的录音；没打中、被打断、接下一招时不乱响
    const fs = require('fs'), all = new Set(), files = fs.readdirSync(__dirname + '/../assets/sfx_dark').filter(f => /^dt_.*\d\.mp3$/.test(f)).map(f => f.slice(3, -5)).sort();
    // 录下一段时间里放过的 dt_*：[名字, 第几帧, 谁的, 是不是先收掉上一招]
    const rec = (n, f) => { const L = [], p0 = ND.AU.play; let i = 0; ND.AU.play = (k, v) => { if (/^dt_/.test(k)) L.push([k.slice(3), i, v && v.o, v && v.c]); }; for (; i < n; i++) { if (f) f(i); ND.tick(); } ND.AU.play = p0; return L; };
    const go = (act, d, o, f, n = 170) => { [a, b] = set(d, o); let once = 0; return rec(n, i => { if (!once) { once = 1; a.beginAct(act); } if (f) f(i); }); }, names = L => L.map(q => q[0]).filter(k => k !== 'hold' && k !== 'cut').join(' ');
    const foe = i => { if (i === 5) b.beginAct('red_n1'); }, K = 'k1f1 k1f2 k1f3 k1f4';
    const T = [['s1', 360, 's1o s1m s1t'], ['s2', 150, 's2o s2m s2t'], ['d1', 260, 'd1o d1m d1t'], ['d3', 180, 'd3o d3m d3t'], ['d2', 120, 'd2o d2m d2t', { f: foe }], ['a2', 60, 'a2o a2m a2t', { ah: 200 }],
      ['k1', 170, 'k1o ' + K + ' k1t', { mask: 1 }], ['k2', 300, 'k2o k2t', { mask: 1 }], ['k3', 260, 'k3o k3m k3n k3t', { mask: 1 }], ['kd1', 300, 'kd1o kd1m kd1t', { mask: 1 }], ['kd2', 110, 'kd2o kd2m kd2t', { mask: 1, f: foe }], ['ka2', 90, 'ka2o ka2m ka2t', { mask: 1, ah: 220 }], ['kd3', 200, 'kd3o kd3m kd3t', { mask: 1 }]];
    for (const [k, d, want, o = {}] of T) { const L = go('dark_' + k, d, o, o.f), got = names(L); for (const q of got.split(' ')) all.add(q); ok(got === want && L.every(q => q[2] === undefined || q[2] === 0) && L.find(q => q[0] === want.split(' ')[0])[3] === 1, `技能声音 ${k}：` + got); }
    ok(files.length === 42 && files.join() === [...all].sort().join(), '技能声音：42 段录音全都用得上');
    for (const [k, d, want, o = {}] of T) { if (k === 'd2' || k === 'kd2') continue; const L = go('dark_' + k, 200, o, i => { b.x = a.x < 640 ? 1240 : 40; b.y = 200; b.vy = 0; b.setState('air'); }), got = names(L); ok(!/t( |$)|d3m|a2m|k3n/.test(got) && L.every(q => q[0] !== 'hold'), `技能声音 ${k}：打空就没有“打中以后”那一段：` + got); }
    for (const [k, d, want, o = {}] of T) { const L = go('dark_' + k, 700, o, i => { if (i === 6) { a.inv = 0; b.x = a.x + 90; ND.applyHit(b, a, { dmg: 5, stun: 30, unblock: true, loose: true, src: 'x' }); b.x = a.x + 700; } }, 90), c = L.findIndex(q => q[0] === 'cut'), parry = /d2$/.test(k); if (!parry) ok(c >= 0 && names(L.slice(c)) === '', `技能声音 ${k}：被打断就收掉，后面不再响：` + L.map(q => q[0]).join(' ')); }
    for (const [k, d, o, nx] of [['s2', 150, {}, 'dark_d1'], ['k1', 170, { mask: 1 }, 'dark_kd1'], ['k3', 260, { mask: 1 }, 'dark_k2']]) { let at = -1; const L = go('dark_' + k, d, o, i => { if (at < 0 && a.hugF >= 0 && a.actF >= a.act.freeF(a) + 1) { at = i; a.beginAct(nx); } }), t = L.findIndex(q => q[3] === 1 && q[0] === nx.slice(5) + 'o'); ok(at > 0 && t > 0 && !L.some(q => q[0] === k + 't'), `技能声音 ${k} 接 ${nx.slice(5)}：上一招先收掉，延迟爆开时不抢下一招：` + names(L)); }
    { [a, b] = set(260, { vs: 'dark' }); const L = rec(120, i => { if (i === 0) b.beginAct('dark_d1'); }); ok(names(L) === 'd1o d1m d1t' && L.filter(q => q[2] !== undefined && q[0] !== 'cut').every(q => q[2] === 1) && L.some(q => q[0] === 'cut' && q[2] === 0), '技能声音：两边都是他也分得清是谁的'); }
    ok(!go('dark_ult', 260, {}, null, 700).some(q => q[0] !== 'cut' && q[0] !== 'hold') , '技能声音：奥义里不出现'); }
  console.log(process.exitCode ? '有没通过的' : '全部通过');
});
