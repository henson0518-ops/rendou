// 不用浏览器（几秒钟）：火焰地雷碰到就炸的比例；雷蝎尾、皮带飞膝、风火轮打中 / 被防 / 打空、接得上什么。用法：node source/tests/newmoves.js
const { load } = require('./sim_lib.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
load().then(N => {
  const g = N.game, KB = N.KB, IN = N.P1IN, G0 = 615; let R = 7; const rnd = (a, b) => { R = (R * 16807) % 2147483647; return a + (b - a) * R / 2147483647; };
  const mine = () => g.ents.find(e => e.constructor.name === 'FireMine' && !e.dead);
  function start(me, foe) {
    N.startMatch({ pc: me, vsc: foe, diff: 'easy', stage: 'roof' }); g.vs = null; g.ai2.tick = () => {}; for (let i = 0; i < 400 && g.phase !== 'fight'; i++) N.tick();
    const a = g.p1, b = g.p2; for (const F of [a, b]) { F.setState('idle'); F.inv = 0; F.y = G0; F.vx = F.vy = 0; F.maxHp = F.hp = 9000; F.en = 100; } b.en = 0; KB.left = KB.right = KB.down = false; IN.clear(); const I = g.ai2.inp; I.clear(); I.left = I.right = I.down = false; return [a, b, I];
  }
  const run = (n, f) => { for (let i = 0; i < n; i++) { if (f && f(i) === false) return i; N.tick(); } return n; };
  // 埋一颗、烧好
  function plant(foe, wait = 45) { const [a, b, I] = start('red', foe); a.x = 200; b.x = 1000; a.face = 1; b.face = -1; a.trySkill('d1'); run(wait); a.x = 60 + 60; return [a, b, I, mine()]; }
  const foes = ['gold', 'dark', 'red'], T = 40, tot = {};
  const count = (k, hit) => { const q = tot[k] || (tot[k] = [0, 0]); q[1]++; if (hit) q[0]++; };
  for (let n = 0; n < T; n++) for (const foe of foes) {
    let [a, b, I, m] = plant(foe); const x0 = m.x;
    // 走过去：从随机的地方开始走，走到哪算碰到（身体边挨到铁壳边）
    b.x = x0 + rnd(130, 420); I.left = true; run(160, () => { I.left = true; return !m.dead; }); count('走过', m.dead);
    // 退着走过去
    [a, b, I, m] = plant(foe); a.x = 1000; b.x = m.x + rnd(130, 380); I.left = true; run(200, () => { a.x = 1100; I.left = true; return !m.dead; }); count('退着走过', m.dead);
    // 很快地冲过去（每帧 9 到 40 像素，一帧就能跨过半颗雷）
    [a, b, I, m] = plant(foe); b.x = m.x + rnd(150, 400); const v = rnd(9, 40); run(80, () => { if (!m.dead && b.state !== 'launched') { b.vx = 0; b.x -= v; if (b.x < 80) return false; } return !m.dead; }); count('冲过', m.dead);
    // 自己的突进技能冲过去
    [a, b, I, m] = plant(foe); b.x = m.x + rnd(110, 170); a.x = 100; b.trySkill(foe === 'gold' ? 's1' : foe === 'red' ? 's2' : 's1'); run(90, i => { if (i > 50) I.left = true; return !m.dead; }); count('出着招过去', m.dead);
    // 被打飞落在上面
    [a, b, I, m] = plant(foe); b.x = m.x + rnd(-70, 70); b.y = G0 - rnd(120, 260); b.setState('launched'); b.vy = rnd(-6, 4); b.vx = rnd(-2, 2); b.combo = 2; { const land = b.x; run(80, () => !m.dead && b.state === 'launched'); run(2); if (Math.abs(b.x - x0) < 74) count('被打飞落上去', m.dead); }
    // 倒地滑到上面
    [a, b, I, m] = plant(foe); b.x = m.x + 125; b.setState('down'); b.downT = 40; b.vx = -rnd(9, 14); run(40, () => !m.dead); if (m.dead || Math.abs(b.x - x0) < 74) count('倒地滑上去', m.dead);
    // 趁人倒地埋到他身下，他起身后站着不走
    [a, b, I] = start('red', foe); a.x = 300; b.x = 300 + rnd(100, 170); b.setState('down'); b.downT = 40; b.combo = 0; a.trySkill('d1'); run(13); m = mine(); { let inv = false; run(90, () => { if (b.inv > 0) inv = true; return !m.dead; }); count('在上面起身', m.dead && inv && b.hp < 9000); }
    // 跳过去：不能炸
    [a, b, I, m] = plant(foe); b.x = m.x + 100 + rnd(0, 12); I.left = true; I.press('jump'); run(42, i => { I.left = true; return b.state !== 'idle' || i < 5 ? !m.dead : false; }); count('跳过（不该炸）', m.dead);
    // 没烧好时踩着：烧好那一下炸
    [a, b, I] = start('red', foe); a.x = 300; b.x = 420; a.trySkill('d1'); run(13); m = mine(); { const t = run(60, () => !m.dead); count('踩着等它烧好', m.dead && m.t >= 30 && m.t <= 32); }
  }
  console.log('火雷：' + Object.entries(tot).map(([k, q]) => `${k} ${q[0]}/${q[1]}`).join('，'));
  for (const k in tot) ok(k.startsWith('跳过') ? tot[k][0] === 0 : tot[k][0] === tot[k][1], `火雷 ${k}：${tot[k][0]}/${tot[k][1]}`);
  { let [a, b, I, m] = plant('gold'); b.x = m.x; run(3); const hp = b.hp; ok(m.dead && hp < 9000 && b.state === 'launched' && b.vy < -8, '火雷炸到会掀上天'); run(100); ok(b.hp >= hp - 40, '一颗只炸一次'); }
  { let [a, b, I, m] = plant('gold', 20); ok(!m.armed && m.t < 30, '刚埋下还没烧好'); run(24); ok(m.armed, '约半秒烧好'); a.setState('ultwait'); b.x = m.x; g.cutin = null; m.update(); ok(!m.dead, '奥义演出里不炸'); }
  // ---------- 三个新招 ----------
  const W = (id, k, d, o = {}) => { const [a, b, I] = start(id, id === 'gold' ? 'red' : 'gold'); a.x = 440; b.x = 440 + d; a.face = 1; b.face = -1; if (o.tf) a[id === 'gold' ? 'bulkT' : 'boxT'] = 900; if (o.air) { b.y = G0 - o.air; b.vy = -2; b.setState('air'); } if (o.guard) { I.down = true; run(20, () => { I.down = true; }); } a.trySkill(k); let free = -1, bfree = -1, lunge = 0, st = null; const x0 = a.x; run(120, i => { I.down = !!o.guard; N.tick; if (o.guard && b.blockstun > 0) st = 'block'; if (free < 0 && i > 5 && a.state !== 'action' && a.state !== 'whiff') free = i; lunge = Math.max(lunge, a.x - x0); if (b.state === 'launched') st = 'launch'; }); return { dmg: 9000 - b.hp, free, lunge, st }; };
  for (const [id, k, nm, ds, tf] of [['gold', 'd1', '雷蝎尾', [90, 180, 250], 0], ['gold', 'd3', '皮带飞膝', [100, 220, 340], 1], ['red', 'd3', '风火轮', [100, 200, 300], 1]]) {
    for (const t of tf ? [0, 1] : [0]) { const r = ds.map(d => W(id, k, d, { tf: t })); ok(r.every(q => q.st === 'launch' && q.dmg > 40), `${nm}${t ? '（变身后）' : ''} 近中远都打得中、把人打浮 ` + r.map(q => q.dmg).join('/')); }
    const g0 = W(id, k, ds[1], { guard: true }), h = W(id, k, ds[1]), miss = W(id, k, 560); ok(g0.st === 'block' && g0.dmg > 0 && g0.dmg < h.dmg * 0.4 + 1, `${nm} 防得住，掉一点血 ${g0.dmg}（打中 ${h.dmg}）`);
    ok(miss.dmg === 0 && miss.free >= 45, `${nm} 打空要站着收招 ${miss.free} 帧`); if (nm === '皮带飞膝') ok(miss.lunge < 30 && g0.lunge < 30, '没勾到、被防住都不会飞过去 ' + [miss.lunge | 0, g0.lunge | 0]);
  }
  // ---------- 雷鲨（惊雷安 U，换掉雷电连掌） ----------
  { const nm = '雷鲨', ds = [80, 200, 400, 560], r = ds.map(d => W('gold', 's1', d)); ok(r.every(q => q.st === 'launch' && q.dmg > 60), `${nm} 贴身到远处都咬得到 ` + r.map(q => q.dmg).join('/'));
    const g0 = W('gold', 's1', 300, { guard: true }), miss = W('gold', 's1', 760); ok(g0.st === 'block' && g0.dmg > 8 && g0.dmg < r[2].dmg * 0.45, `${nm} 防得住，掉一点血 ${g0.dmg}（咬中 ${r[2].dmg}）`); ok(miss.dmg === 0 && miss.free >= 60, `${nm} 太远咬不到，站着收招 ${miss.free} 帧`);
    for (const foe of ['red', 'gold', 'dark']) for (const [d, late] of [[330, 10], [500, 22]]) { const [a, b, I] = start('gold', foe); a.x = 300; b.x = 300 + d; a.trySkill('s1'); let j = 0; run(80, i => { if (!j && a.actF >= late) { I.press('jump'); j = 1; } }); ok(b.hp === 9000, `${nm} ${foe} 离 ${d}，他出手后第 ${late} 帧跳，躲得开`); }
    for (const side of [1, -1]) { const [a, b] = start('gold', 'red'); a.x = side > 0 ? 300 : 980; b.x = a.x + side * 420; a.face = side; b.face = -side; a.trySkill('s1'); let top = 0, back = 1e9; run(110, () => { top = Math.max(top, G0 - b.y); if (a.shG === 3) back = Math.min(back, Math.abs(b.x - a.x)); }); ok(top > 100 && back < 150, `${nm} 叼起来 ${top | 0} 高，甩回面前 ${back | 0}`); }
    { const [a, b, I] = start('gold', 'red'); a.x = 200; b.x = 800; b.en = 100; b.trySkill('s1'); run(8); a.trySkill('s1'); const hp = a.hp; run(70); ok(a.hp === hp, `${nm} 路上碰到烈焰拳风，咬散`); }
    { const [a, b, I] = start('gold', 'red'); a.x = 400; b.x = 600; b.en = 100; a.trySkill('s1'); run(60, () => { if (a.shG === 1 && a.actF > a.shF + 3) { I.press('dash'); return false; } }); run(2); const hp = b.hp; run(40); ok(b.hp === hp && b.state !== 'launched', `${nm} 咬着时用替身脱得了身`); }
    { const [a, b, I] = start('gold', 'dark'); a.x = 400; b.x = 650; run(3); a.trySkill('s1'); run(70, () => { if (Math.abs(a.shX - b.x) < 100 && a.actF > 10) I.down = true; }); I.down = false; ok(b.hp === 9000, `${nm} 看准了按防御（完美防御）不掉血`); } }
  // 长连段：一路连到底，中间对手没有落地。lag：看到打中以后隔几帧才按下一个键；mash：一直连点
  const combo = (id, seq, lag) => {
    const [a, b] = start(id, id === 'gold' ? 'red' : 'gold'); a.x = 500; b.x = 595; let i = 0, wait = 0, seen = 0;
    for (let f = 0; f < 700 && i < seq.length; f++) { const q = seq[i], n = q[0] === 'n', is = a.actName === id + '_' + q; KB.down = IN.down = false;
      if (is && a.hitSer === a.actSerial && b.combo) { i++; wait = lag; seen = b.combo; continue; }
      if (seen && !b.combo) break; seen = b.combo; if (wait > 0) { wait--; N.tick(); continue; }
      if (!is && (f % 3 === 0)) { a.en = 100; for (const k in a.cd) a.cd[k] = 0; if (n) IN.press('atk'); else { KB.down = IN.down = q[0] === 'd'; IN.press('s' + q[1]); } } N.tick(); KB.down = false; }
    return i;
  };
  for (const [id, seq, nm] of [['gold', ['n3', 'd1', 'n3', 'd3', 'n3', 's1'], '平A → 雷蝎尾 → 平A → 皮带飞膝 → 平A → 雷鲨'], ['gold', ['n3', 'd3', 'n3', 'd1', 'n3'], '平A → 皮带飞膝 → 平A → 雷蝎尾 → 平A'], ['red', ['n3', 'd3', 'n4', 's2', 'n3', 'd2'], '平A → 风火轮 → 平A → 连拳 → 平A → 升龙']]) {
    const r = [0, 2, 4, 6, 8].map(l => combo(id, seq, l)); ok(r.slice(0, 4).every(x => x === seq.length), `${nm}，隔 0/2/4/6/8 帧按：接到 ${r.join('、')} / ${seq.length}`);
  }
  // 打中的停顿里很快点一下「防御＋技能」就松手：照样出防御＋的那招，不会变成别的招
  for (const [id, foe] of [['gold', 'red'], ['red', 'gold'], ['dark', 'red']]) for (const k of ['s1', 's2', 's3']) {
    let good = 0; const got = {}; for (let t = 0; t < 12; t++) { const [a, b] = start(id, foe); a.x = 500; b.x = 590; b.maxHp = b.hp = 9000; IN.press('atk'); let i = 0; for (; i < 30 && !(g.hitstop > 0); i++) N.tick(); run(t % 4); KB.down = true; IN.down = true; IN.press(k); run(1); KB.down = false; let act = ''; run(60, () => { if (a.actName && !/_n\d$/.test(a.actName) && a.actName !== 'dash') { act = a.actName; return false; } }); got[act] = 1; if (act.startsWith(id + '_d')) good++; }
    ok(good === 12, `${id} 打中时快速点一下防＋${{ s1: 'U', s2: 'I', s3: 'O' }[k]}：${good}/12 ` + Object.keys(got).join());
  }
  ok(W('gold', 'd1', 200, { air: 110 }).dmg > 40, '雷蝎尾打得到跳过来的人');
  // ---------- 惊雷安的平A 和两个摔 ----------
  { const hs = []; let last = 0; const [a, b] = start('gold', 'red'); a.x = 500; b.x = 595;
    for (let f = 0; f < 400 && hs.length < 7; f++) { if (g.hitstop <= 0 && f % 3 === 0 && a.actName !== 'gold_n6') IN.press('atk'); N.tick(); if (g.hitstop > last) hs.push(g.hitstop); last = g.hitstop; }
    ok(hs.length === 7 && hs[2] > hs[0] && hs[2] > hs[1] && hs[6] > Math.max(...hs.slice(0, 6)), '惊雷安平A 停顿：快、快、重，砸地那一下最重 ' + hs.join('/')); }
  for (const foe of ['red', 'dark', 'gold']) for (const [mv, nm] of [['gold_n6', '过肩摔'], ['gold_m2', '背摔']]) for (const [x, face] of [[600, 1], [600, -1], [70, 1], [1210, -1]]) {
    const [a, b] = start('gold', foe); a.x = x; b.x = x + face * 85; a.face = face; b.face = -face; if (mv === 'gold_n6') { b.setState('hit'); b.hitstun = 30; }
    a.beginAct(mv); let top = 0, land = null, held = 0, stop = 0; run(110, () => { if (b.state === 'held') { held++; top = Math.max(top, G0 - b.y); } else if (held && land === null) land = (b.x - a.x) * face; stop = Math.max(stop, g.hitstop); });
    ok(top > 60 && (x === 600 ? land < -60 : isFinite(land)) && b.state !== 'held' && b.x > 30 && b.x < 1250 && stop >= 12 && b.hp < 9000, `${nm} 摔 ${foe}${x === 600 ? '' : '（贴着场边）'}：扛过头顶、砸在身后 ${land | 0}，砸地停 ${stop}`);
  }
  { const [a, b, I] = start('gold', 'red'); a.x = 600; b.x = 685; b.setState('hit'); b.hitstun = 30; b.en = 100; a.beginAct('gold_n6'); run(60, () => { if (b.state === 'held' && g.hitstop <= 0) { I.press('dash'); } return b.state === 'held' || !(a.hugF >= 0); }); const hp = b.hp; run(60); ok(b.hp === hp && hp > 8900, '被扛着时用替身脱得了身，不再挨砸'); }
  { const [a, b] = start('gold', 'red'); a.x = 600; b.x = 685; b.setState('hit'); b.hitstun = 30; a.beginAct('gold_n6'); run(60, () => !(a.hugF >= 0 && a.actF - a.hugF > 4)); N.applyHit(b, a, { dmg: 10, type: 'hit', kb: 3, unblock: true, fx: 'red' }); run(3); ok(b.state !== 'held', '扛到一半自己挨打：放手，不会把人卡在半空'); }
  // ---------- 接招：普通手速也接得上（CHAIN），跳跃不能随便躲（JUMP） ----------
  const link2 = (id, x, y, lag, o = {}) => { const [a, b] = start(id, id === 'gold' ? 'red' : 'gold'); a.x = 500; b.x = 600; a.en = o.en === undefined ? 100 : o.en; let hit = -1, p = 0, c = 0, ok2 = false, used = '';
    const press = k => { if (k === 'atk') IN.press('atk'); else { KB.down = IN.down = k[0] === 'd' && !o.late; IN.press('s' + k[1]); } }; press(x);
    for (let i = 0; i < 260; i++) { if (o.late && p && i === p + o.late) KB.down = true; N.tick(); if (!(o.late && p && i < p + o.late + 6)) KB.down = false; if (hit < 0 && b.combo && a.hitSer === a.actSerial && (typeof a.act.cancelF === 'function' ? a.actF >= a.act.cancelF(a) : a.actF >= (a.act.cancelF || 0))) hit = i; if (hit >= 0 && !p && i >= hit + lag) { c = b.combo; p = i; press(y); } if (p && (a.actName || '') !== used) used = a.actName || used; if (p && b.combo > c && i > p + 1 && a.actName && a.actName.endsWith(y === 'atk' ? '_n1' : '_' + y)) { ok2 = true; break; } if (p && !b.combo) break; }
    KB.down = false; return { ok: ok2, used, en: a.en }; };
  for (const [id, L] of [['gold', ['s1', 's2', 'd1', 'd3']], ['red', ['s2', 'd3']], ['dark', ['s2', 'd3', 's1']]]) { let n = 0, g1 = 0; const miss = [];
    for (const x of L) for (const y of ['atk', ...L]) if (x !== y) for (const lag of [0, 6, 12, 18]) { n++; const r = link2(id, x, y, lag); if (r.ok) g1++; else miss.push(x + '→' + y + '@' + lag); }
    ok(g1 >= n * 0.92, `${id} 技能打中后隔 0 / 6 / 12 / 18 帧再按下一招：${g1}/${n} 接得上 ` + miss.slice(0, 6).join(' ')); }
  { const r = link2('gold', 's2', 'd3', 4, { late: 3 }); ok(r.ok && r.used === 'gold_d3', '先按 O、慢 3 帧才按到防：还是出防＋O ' + r.used); }
  { const [a] = start('gold', 'red'); a.x = 200; g.p2.x = 900; a.en = 50; a.trySkill('s2'); const e1 = a.en; const [c, d] = start('gold', 'red'); c.x = 500; d.x = 590; c.en = 50; d.setState('hit'); d.hitstun = 30; d.combo = 1; d.cbF = N.FRAME; c.trySkill('s2'); ok(e1 === 30 && c.en === 40, `连招里接的技能气减半，平时照旧：${50 - e1} / ${50 - c.en}`); }
  // ---------- 来回接：平A 点几下 → 技能 → 再点平A → 再技能……一套里技能后又接回平A 几次 ----------
  const TFK = { red: 'boxT', gold: 'bulkT', dark: 'maskT' }, rounds = (id, tf, ord) => { const [a, b] = start(id, id === 'gold' ? 'red' : 'gold'); a.x = 500; b.x = 595; a.en = 60; if (tf) a[TFK[id]] = 900; IN.buf.length = 0;
    let n = 4, nx = 1, dn = -1, q = 0, last = 'N', rd = 0; for (let i = 0; i < 1200; i++) { const dx = b.x - a.x; KB.right = dx > 95; KB.left = dx < -95;
      if (i >= nx) { if (n-- > 0) { IN.press('atk'); nx = i + 9; } else { const k = ord[q++ % ord.length]; if (k[0] === 'd') { KB.down = IN.down = true; dn = i + 8; } IN.press('s' + k[1]); n = 4; nx = i + 14; } }
      KB.down = i < dn; const c0 = b.combo, an = a.actName || ''; N.tick(); if (b.combo > c0) { const k = /_n\d$|airk/.test(a.actName || an) ? 'N' : 'S'; if (k === 'N' && last === 'S' && c0) rd++; last = k; } if ((c0 && !b.combo) || (b.state === 'launched' && b.inv > 40)) break; }
    KB.left = KB.right = KB.down = false; return rd; };
  { const av = (id, tf, L) => { let t = 0; for (let i = 0; i < L.length; i++) t += rounds(id, tf, [...L.slice(i), ...L.slice(0, i)]); return t / L.length; };
    const G = av('gold', 0, ['s1', 's2', 'd1', 'd3']), R = av('red', 0, ['s1', 's2', 'd2', 'd3']), D = av('dark', 0, ['s1', 's2', 'd1', 'd3']), G2 = av('gold', 1, ['s1', 's2', 's3', 'd1', 'd3']), R2 = av('red', 1, ['s1', 's2', 's3', 'd2', 'd3']), D2 = av('dark', 1, ['s1', 's2', 's3', 'd1', 'd3']);
    ok(G >= 2.5 && G >= Math.min(R, D) && G2 >= 2.5 && G2 >= Math.min(R2, D2), `来回接的轮数，惊雷安不比别人少：平时 惊雷安 ${G.toFixed(1)} / 焚天隆 ${R.toFixed(1)} / 暗黑汶帝 ${D.toFixed(1)}，变身 ${G2.toFixed(1)} / ${R2.toFixed(1)} / ${D2.toFixed(1)}`); }
  { const [a, b, I] = start('gold', 'red'); a.x = 500; b.x = 590; a.en = 60; a.bulkT = 900; a.beginAct('gold_md1'); let pk = 0, pn = 0, ok2 = false; run(160, i => { if (a.hitSer === a.actSerial && a.actName === 'gold_md1' && a.actF > 14 && !pk) { pk = 1; IN.press('atk'); } if (a.actName === 'airk' && a.hitSer === a.actSerial && !pn) { pn = 1; IN.press('atk'); } if (a.actName === 'gold_n1' && a.hitSer === a.actSerial && b.combo >= 3) ok2 = true; return !ok2; }); ok(ok2, '惊雷安变身：上勾 → 空中踢 → 落地平A，只按一次也接得上'); }
  for (const id of ['gold', 'red', 'dark']) { const [a, b, I] = start('red', id); a.x = 200; b.x = 900; I.press('jump'); let up = -1, land = -1; run(90, i => { if (up < 0 && b.y < G0) up = i; if (up >= 0 && land < 0 && b.grounded) land = i; }); ok(up >= 3 && up <= 6 && land - up >= 30 && land - up <= 40, `${id} 起跳先蹲 ${up} 帧，单跳在空中 ${land - up} 帧`); }
  { const [a, b, I] = start('red', 'gold'); a.x = 200; b.x = 900; I.press('jump'); run(44, () => true); let k = -1; for (let i = 0; i < 40; i++) { if (b.grounded && b.state !== 'land' && k < 0) { k = i; I.press('jump'); } N.tick(); if (k >= 0 && b.y < G0) { ok(i - k >= 8, `刚落地又跳要多蹲：${i - k} 帧`); break; } } }
  // ---------- 奥义：打空气降到 10、放完有冷却（ULT_RULE） ----------
  const UR = N.ULT_RULE;
  for (const id of ['red', 'gold', 'dark']) {
    const cast = (en, how) => { const [a, b, I] = start(id, id === 'gold' ? 'red' : 'gold'); a.x = 400; b.x = how === 'far' ? 1200 : 600; a.en = en; IN.press('ult'); let at = null, miss = null, t = 0, hit = 0;
      run(1400, () => { if (how === 'inv' && a.act && a.act.ult && a.ultLock < 0) b.inv = 5; if (a.ultLock >= 0 && a.act && a.act.ult) hit = 1; if (a.ultMiss && miss === null) miss = a.en; if (a.ucd > 0 && at === null) { at = [a.state, b.state, a.ucd]; return false; } t++; }); return { a, b, at, miss, hit }; };
    const far = cast(100, 'far'), inv = cast(95, 'inv'), low = cast(78, 'far'), hit = cast(100);
    ok(!far.hit && !inv.hit && Math.abs(far.miss - 10) < 0.2 && Math.abs(inv.miss - 10) < 0.2, `${id} 奥义打空（离太远 / 对手无敌），气降到 10：${far.miss} / ${inv.miss}`);
    ok(low.miss > 3 && low.miss < 8, `${id} 打空时本来就不到 10 的不补：${low.miss.toFixed(1)}`); ok(hit.hit && hit.miss === null && hit.a.en > 25, `${id} 打中了不降：演完还有 ${hit.a.en.toFixed(0)}`);
    for (const how of ['far', '']) { const { a, b, at } = cast(100, how), free = F => F.state !== 'held' && F.state !== 'down' && F.state !== 'getup' && F.state !== 'launched' && !(F.act && F.act.ult); ok(at && at[2] === UR.cd && free(a) && free(b), `${id} ${how ? '打空' : '打中'}以后，两个人都能动了才开始数：${at}`);
      a.en = 100; const n0 = a.ultN; IN.press('ult'); run(3); ok(a.ultN === n0 && !a.ultOk && a.en === 100, `${id} 冷却中按奥义放不出来，气不扣`); a.trySkill('s1'); ok(a.en < 100, `${id} 冷却中技能照放`); run(100); a.setState('idle'); let k = 0; run(UR.cd + 60, () => { a.en = 100; b.x = 1200; a.x = 300; if (a.ultOk) return false; k++; }); IN.press('ult'); run(3); ok(a.ultN === n0 + 1, `${id} 冷却完又能放`); }
  }
  { const [a, b] = start('red', 'gold'); a.ucd = 500; a.reset(); ok(a.ucd === 0, '每回合开始冷却归零'); a.ucd = 500; const s = N.rbSave(); a.ucd = 3; a.enGT = 9; N.rbLoad(s); ok(g.p1.ucd === 500 && g.p1.enGT === 0, '冷却进了回滚存档'); }
  { N.SETTINGS.train.meter = 'inf'; N.startMatch({ pc: 'red', vsc: 'gold', diff: 'easy', stage: 'roof', train: true }); g.p1.ucd = 900; N.tick(); ok(g.p1.ucd === 0, '训练场无限气：奥义没有冷却'); g.train.meter = 'norm'; g.train.cd = 'norm'; g.p1.ucd = 900; N.tick(); ok(g.p1.ucd === 899, '训练场气和冷却都选正常：和对战一样'); }
  console.log(bad ? `没通过 ${bad} 项` : '全部通过'); process.exit(bad ? 1 : 0);
}).catch(e => { console.log('测试中断 ' + e.stack); process.exit(3); });
