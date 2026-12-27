// 进阶招式 / 技巧测试：逐帧推进，检查完美防御、反击、撞墙、灼烧爆燃、感电麻痹，以及两人各自的 4 个进阶技。
// 最后让两个「极限」电脑对打一阵，确认不报错、确实会用新招。用法：node source/tests/moves.js
const path = require('path'), os = require('os'), fsx = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const S = path.join(os.tmpdir(), 'rendou-shots') + '/'; fsx.mkdirSync(S, { recursive: true });
const { chromium } = require('playwright');
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.addInitScript(() => { window.__NODOOR = 1; });   // 跳过开场的铁门（门自己的检查在 door.js）
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForTimeout(1500);
  const shot = n => p.screenshot({ path: S + 'mv_' + n + '.png' });
  const step = (n = 1) => p.evaluate(n => { for (let i = 0; i < n; i++) __ND.tick(); __ND.render(); }, n);
  const ev = (fn, a) => p.evaluate(fn, a);
  // 开一局：我方 pc，对手不动（AI 关掉，由测试替它按键）
  const setup = async (pc) => {
    await ev(pc => { __ND.SETTINGS.pc = pc; __ND.SETTINGS.foe = pc === 'red' ? 'gold' : 'red'; __ND.SETTINGS.stage = 'roof'; __ND.SETTINGS.diff = 'normal'; }, pc);   // 对手定死：下面的检查有些要对手是隆帝 / 安皇
    await ev(() => __ND.show('scrSelect')); await p.click('#btnGo'); await p.waitForTimeout(150);
    await ev(() => { const g = __ND.game; g.manual = true; g.vs = null; g.ai2.tick = () => {}; });
    for (let i = 0; i < 200; i++) { if (await ev(() => __ND.game.phase === 'fight')) break; await step(); }
  };
  // 每个小测试前重置站位
  const place = (o) => ev(o => {
    const g = __ND.game, a = g.p1, b = g.p2, K = __ND.KB;
    K.left = K.right = K.down = false; __ND.P1IN.clear(); g.ai2.inp.clear();
    for (const F of [a, b]) { F.setState('idle'); F.y = 615; F.vx = F.vy = 0; F.hp = 1000; F.en = 100; F.inv = 0; F.combo = 0; F.burn = 0; F.shock = 0; F.shockImm = 0; F.bulkT = 0; F.boxT = 0; F.jgWin = 0; F.jgLock = 0; F.blockstun = 0; F.slow = 0; F.hitstun = 0; for (const k in F.cd) F.cd[k] = 0; F.pullX = null; F.qSk = null; F.link = null; }
    g.ents = []; g.parts = []; g.hitstop = 0; g.slow = 0; g.cutin = null; g.react = null; g.timer = 99 * 60;
    a.x = o.ax; b.x = o.bx; a.face = Math.sign(b.x - a.x); b.face = -a.face;
  }, o);
  // 按平A 六段的节奏按键（按模拟帧算，打中停顿不算）；n 按几下
  const chain = async (n = 6, until) => { const T = await ev(() => window.__N_TIMES[__ND.game.p1.id]); for (let f = 0; f < 80; f++) { if (T.slice(0, n).includes(f)) await ev(() => __ND.P1IN.press('atk')); await ev(() => { const f0 = __ND.FRAME; for (let i = 0; i < 40 && __ND.FRAME === f0; i++) __ND.tick(); __ND.render(); }); if (until && await until()) break; } };   // until：满足就提前停
  const st = () => ev(() => { const g = __ND.game, f = F => ({ s: F.state, a: F.actName, hp: F.hp, x: Math.round(F.x), burn: F.burn, shock: F.shock, para: F.paraT, bulk: F.bulkT, box: F.boxT, combo: F.combo, wall: F.wallUsed, en: Math.round(F.en) }); return { a: f(g.p1), b: f(g.p2), ents: g.ents.map(e => e.constructor.name), texts: g.parts.filter(q => q.type === 'text').map(q => q.text), fl: __ND.LIVE.ps.filter(q => q.k === 'fl').length, bolts: __ND.LIVE.bolts.length }; });

  // ================= 通用技巧（隆帝视角） =================
  await setup('red');
  // 完美防御：对手出拳后才按防御
  await place({ ax: 500, bx: 590 });
  await ev(() => __ND.game.ai2.inp.press('atk')); await step(2);
  await ev(() => { __ND.KB.down = true; }); await step(8);
  let s = await st();
  ok(s.a.hp === 1000 && s.texts.includes('完美防御!'), '完美防御：不掉血 ' + JSON.stringify(s.a));
  ok(s.b.s === 'hit' && s.texts.includes('破绽!'), '完美防御：出拳的人露出破绽 ' + s.b.s);
  await shot('jg');
  // 普通防御：提前很久按住防御
  await place({ ax: 500, bx: 590 });
  await ev(() => { __ND.KB.down = true; }); await step(30);
  await ev(() => __ND.game.ai2.inp.press('atk')); await step(10);
  s = await st();
  ok(s.a.hp < 1000 && s.a.hp > 990 && !s.texts.includes('完美防御!'), '普通防御：只掉一点血 ' + s.a.hp);
  // 防守特效只是画面：举着防的时候连画几帧，对战状态（存档）一点不变
  const gfx = await ev(() => { const g = __ND.game; const k = () => { const seen = new WeakSet(); return JSON.stringify(__ND.rbSave(), (kk, v) => { if (v && typeof v === 'object') { if (seen.has(v)) return '~'; seen.add(v); } return v; }); }; const before = k(); for (let i = 0; i < 5; i++) __ND.render(); return { same: before === k(), st: g.p1.state }; });
  ok(gfx.st === 'guard' && gfx.same, '防守特效只画画面，不改对战状态 ' + JSON.stringify(gfx));
  // 平A 六段：隆帝拳击快打（刺拳×2 → 直拳 → 勾拳 → 上勾 → 交叉 X + 炎·重拳），安皇快、快、重（正手 → 反手 → 回旋鞭腿 → 下劈腿 → 电绳捆人 → 过肩摔）；
  // 全中最后一下把人打倒（安皇摔到身后）；弧光只画画面
  for (const pc of ['red', 'gold']) {
    if (pc === 'gold') await setup('gold');
    await place({ ax: 500, bx: 590 });
    const seen = [], T = await ev(() => window.__N_TIMES[__ND.game.p1.id]);
    for (let f = 0; f < 150; f++) {
      if (T.includes(f)) await ev(() => __ND.P1IN.press('atk'));
      const r = await ev(() => { const g = __ND.game, f0 = __ND.FRAME; for (let i = 0; i < 40 && __ND.FRAME === f0; i++) __ND.tick(); __ND.render(); return { a: g.p1.actName, b: g.p2.state, arcs: window.__FX.L.length, bow: window.__FX.L.some(o => o.bow) }; });
      if (r.a && seen[seen.length - 1] !== r.a) seen.push(r.a);
      if (r.b === 'launched' || r.b === 'down') seen.down = true;
      if (r.bow) seen.bow = true;
      if (r.a === pc + '_n6' && r.arcs) seen.arcs = Math.max(seen.arcs || 0, r.arcs);
      if (f === T[5] + 4) await shot('combo6_' + pc);
    }
    if (pc === 'red') ok(seen.bow, '隆帝第六下拳头打中人，火焰月牙照样飞出去（只画画面）');
    s = await st();
    ok(seen.join() === [1, 2, 3, 4, 5, 6].map(i => pc + '_n' + i).join() && seen.down && s.b.hp < 900, `平A 六段连上并把人打倒（${pc}）` + JSON.stringify({ seen, b: s.b }));
    if (pc === 'gold') ok(s.b.x < s.a.x, '安皇过肩摔把人摔到身后 ' + JSON.stringify([s.a.x, s.b.x]));
    ok(seen.arcs >= 2, `平A 有火 / 电特效（${pc}）` + seen.arcs);
    // 平A 不自己往前冲：不按方向原地打，按住前进边打边走，按住后退也能打、边打边退、能接下一下
    { const tryN1 = async (dir) => { await place({ ax: 500, bx: 900 }); await ev(d => { __ND.KB.right = d === 1; __ND.KB.left = d === -1; __ND.P1IN.press('atk'); }, dir); await step(10); const r = await st(); await ev(() => { __ND.KB.left = __ND.KB.right = false; }); return r; };
      const s0 = await tryN1(0), s1 = await tryN1(1), s2 = await tryN1(-1);
      ok(s0.a.a === pc + '_n1' && s0.a.x === 500, `平A 不按方向就原地打（${pc}）` + JSON.stringify(s0.a));
      ok(s1.a.a === pc + '_n1' && s1.a.x > 515, `平A 按住前进边打边往前走（${pc}）` + JSON.stringify(s1.a));
      ok(s2.a.a === pc + '_n1' && s2.a.x < 490, `按住后退也能平A，边打边往后退（${pc}）` + JSON.stringify(s2.a));
      { await place({ ax: 500, bx: 600 }); await ev(() => __ND.P1IN.press('atk')); let hitX = null;
        let r; for (let i = 0; i < 40; i++) { await step(); const q = await st(); if (q.a.a !== pc + '_n1') break; r = q; if (hitX === null && q.b.s === 'hit') hitX = q.a.x; } ok(hitX !== null && r.a.x > hitX + 4 && r.b.x - r.a.x < 160, `平A 打中后不按方向也会自己往前跟（${pc}）` + JSON.stringify({ hitX, a: r.a.x, b: r.b.x })); }
      await place({ ax: 500, bx: 900 }); await ev(() => __ND.P1IN.press('atk')); await step(4);
      await ev(() => { __ND.KB.left = true; }); const xb = (await st()).a.x; await step(2);
      ok((await st()).a.x < xb, `平A 途中按后退会慢慢往后挪（${pc}）`);
      const ch = await ev(() => { __ND.game.p1.landT = __ND.FRAME; return __ND.ACT[__ND.game.p1.actName].chain; }); await step(ch - 5); await ev(() => __ND.P1IN.press('atk')); await step(3);
      s = await st(); await ev(() => { __ND.KB.left = false; });
      ok(s.a.a === pc + '_n2', `按住后退也能接下一下平A（${pc}）` + JSON.stringify(s.a)); }
    { await place({ ax: 500, bx: 590 }); await ev(() => { __ND.KB.left = true; }); let mc = 0; await chain(3, async () => { mc = Math.max(mc, await ev(() => __ND.game.p2.combo)); return false; }); await ev(() => { __ND.KB.left = false; });
      ok(mc >= 3, `按住后退平A，打中后先站住不退，三下都连上（${pc}）` + mc); }
    {   // 第六下的远程月牙打中远处的人：途中按的技能等它打中再出，瞬步追过去，技能打得中
      await place({ ax: 400, bx: 720 });
      const r = await ev(() => { const g = __ND.game, a = g.p1, o = g.p2, I = __ND.P1IN; a.beginAct(a.id + '_n6'); let fired = null, hp0 = 0, d0 = 0;
        for (let f = 0; f < 200; f++) { if (f === 6) I.press('s2'); __ND.tick(); if (!fired && a.actName && !a.actName.endsWith('_n6')) { fired = a.actName; hp0 = o.hp; d0 = Math.round(Math.abs(o.x - a.x)); } }
        return { fired, skillDmg: hp0 - o.hp, d0 }; });
      ok(r.fired === pc + '_s2' && r.skillDmg > 20 && r.d0 < 120, `第六下远程月牙打中后接技能，瞬步追上去打得中（${pc}）` + JSON.stringify(r));
    }
    {   // 第六下打中时再按平A：对手弹起来，从第一下接着连；每段连招只弹一次（安皇过肩摔 / 隆帝炎·重拳）
      await place({ ax: 600, bx: 690 });
      const r = await ev(() => { const g = __ND.game, a = g.p1, o = g.p2, I = __ND.P1IN, T = window.__N_TIMES[a.id], P = a.id + '_'; let f = 0, t6 = -1, r0 = -1, mc = 0, pops = 0; const acts = [];
        for (let s = 0; s < 900 && f < 260; s++) {
          if (g.hitstop <= 0) { if (T.includes(f)) I.press('atk'); if (t6 < 0 && a.actName === P + 'n6' && (a.id === 'red' || a.hugF >= 0)) t6 = f; if (t6 >= 0 && f === t6 + 7) I.press('atk'); if (r0 < 0 && t6 >= 0 && a.actName === P + 'n1') r0 = f; if (r0 >= 0 && T.slice(1).map(x => x + r0).includes(f)) I.press('atk'); f++; }
          __ND.tick(); if (a.actName && acts[acts.length - 1] !== a.actName) acts.push(a.actName); mc = Math.max(mc, o.combo);
          for (const q of g.parts) if (q.text === '弹起!' && !q.__c) { q.__c = 1; pops++; } }
        return { acts: acts.join(), mc, pops }; });
      await place({ ax: 600, bx: 690 });
      const r2 = await ev(() => { const g = __ND.game, a = g.p1, o = g.p2, I = __ND.P1IN, T = window.__N_TIMES[a.id]; let f = 0, pop = false;
        for (let s = 0; s < 400 && f < 120; s++) { if (g.hitstop <= 0) { if (T.includes(f)) I.press('atk'); f++; } __ND.tick(); if (o.n6Pop) pop = true; }
        return { pop, b: o.state }; });
      ok(!r2.pop, `第六下时不再按平A：照旧把人打倒，不弹起（${pc}）` + JSON.stringify(r2));
      ok(r.acts.startsWith([1, 2, 3, 4, 5, 6, 1, 2].map(i => pc + '_n' + i).join()) && r.mc >= 10 && r.pops === 1, `第六下打中时再按平A：对手弹起，从第一下接着连（只弹一次）（${pc}）` + JSON.stringify(r));
    }
    const sw = await ev(() => { const k = () => { const seen = new WeakSet(); return JSON.stringify(__ND.rbSave(), (kk, v) => { if (v && typeof v === 'object') { if (seen.has(v)) return '~'; seen.add(v); } return v; }); }; __ND.game.p1.beginAct(__ND.game.p1.id + '_n3'); for (let i = 0; i < 5; i++) __ND.tick(); const before = k(); for (let i = 0; i < 4; i++) __ND.render(); return before === k(); });
    ok(sw, `弧光只画画面，不改对战状态（${pc}）`);
    // 第六下：对手站在远处也能打中（隆帝火焰月牙脱手飞出、安皇没抓到就跺出贴地电光月牙）；近身打中时不再多放一发
    const far = { red: 'N6Flame', gold: 'N6Bolt' }[pc];
    for (const [gap, want] of [[320, true], [400, true], [435, true], [470, false], [560, false]]) {
      await place({ ax: 150, bx: 150 + gap });
      await ev(pc => __ND.game.p1.beginAct(pc + '_n6'), pc);
      let saw = false; for (let i = 0; i < 60; i++) { await step(); s = await st(); if (s.ents.includes(far)) saw = true; }
      ok(saw && (s.b.hp < 1000) === want, `平A 第六下隔 ${gap} 远${want ? '也能打中' : '打不到（射程有限）'}（${pc}）` + JSON.stringify({ saw, b: s.b }));
    }
    // 看得到的火 / 雷碰到人就要打中：每一下在火头够得到的距离都有伤害，再远一截就没有；一下只算一次
    for (const [mv, near, off] of pc === 'red' ? [['n1', 190, 240], ['n2', 190, 240], ['n3', 235, 290], ['n4', 155, 210], ['n5', 120, 170]] : [['n1', 165, 230], ['n2', 170, 235], ['n3', 190, 255], ['n4', 165, 230], ['n5', 180, 245]]) for (const [gap, want] of [[near, true], [off, false]]) {
      await place({ ax: 400, bx: 400 + gap }); await ev(([p, m]) => __ND.game.p1.beginAct(p + '_' + m), [pc, mv]);
      let hits = 0, hp = 1000; for (let i = 0; i < 24; i++) { await step(); s = await st(); if (s.b.hp < hp - 5) hits++; hp = s.b.hp; }
      ok(hits === (want ? 1 : 0), `平A ${mv} 隔 ${gap}${want ? '：火头碰到人，打中一下' : '：够不到，没伤害'}（${pc}）` + JSON.stringify({ hits, hp }));
    }
    await place({ ax: 500, bx: 590 });
    if (pc === 'gold') await ev(() => { __ND.game.p2.setState('hit'); __ND.game.p2.hitstun = 30; });
    await ev(pc => __ND.game.p1.beginAct(pc + '_n6'), pc);
    { let saw = false; for (let i = 0; i < 50; i++) { await step(); s = await st(); if (s.ents.includes(far)) saw = true; }
      ok(!saw && s.b.hp < 1000, `平A 第六下近身打中就不再放远程月牙（${pc}）` + JSON.stringify(s.b)); }
  }
  await setup('red');
  // 乱按防御不算完美防御
  await place({ ax: 500, bx: 590 });
  for (let i = 0; i < 3; i++) { await ev(() => { __ND.KB.down = true; }); await step(4); await ev(() => { __ND.KB.down = false; }); await step(4); }
  await ev(() => __ND.game.ai2.inp.press('atk')); await step(2); await ev(() => { __ND.KB.down = true; }); await step(8);
  s = await st();
  ok(!s.texts.includes('完美防御!'), '连续乱按防御不触发完美防御');
  // 反击：对手出招（雷鲨起手）时打中他
  await place({ ax: 500, bx: 590 });
  await ev(() => __ND.game.ai2.inp.press('s1')); await step(2); await ev(() => { __ND.game.p2.clT = 0; });   // 对手是安皇：雷鲨起手时打中他（关掉抢招，不然是他抢赢；抢招在 timing.js 里测）
  await ev(() => __ND.P1IN.press('atk')); await step(8);
  s = await st();
  ok(s.b.hp === 1000 - Math.round(20 * 1.12 * 1.2) && s.texts.includes('反击!'), '反击：伤害 ×1.2 ' + s.b.hp);
  // 撞墙：在场边打出平A 六段
  await place({ ax: 1080, bx: 1170 });
  await chain(6);
  for (let i = 0; i < 40; i++) { await step(); if ((await st()).b.wall) break; }
  s = await st();
  ok(s.b.wall && s.texts.includes('撞墙!'), '撞墙：重击打到场边会弹回 ' + JSON.stringify(s.b));
  // 喷血：打中会喷血珠（落地变血迹）并有肉响和喷血声；被防住不出血
  await place({ ax: 500, bx: 600 });
  let bl = await ev(() => { const g = __ND.game; __ND.FXQ.sig = []; __ND.applyHit(g.p1, g.p2, { dmg: 70, kb: 9, kbY: -8, type: 'knock', fx: 'red', heavy: true });
    const r = { snd: __ND.FXQ.sig.slice(), drops: g.parts.filter(q => q.type === 'blood').length }; __ND.FXQ.sig = null;
    for (let i = 0; i < 70; i++) __ND.tick(); r.splat = g.parts.filter(q => q.type === 'bsplat').length; return r; });
  ok(bl.drops >= 15 && bl.splat > 0 && bl.snd.includes('flesh') && bl.snd.includes('bloodL') && bl.snd.includes('bone'), '喷血：重击喷血、落地成血迹、有肉响、喷血声和骨裂声 ' + JSON.stringify(bl));
  await place({ ax: 500, bx: 600 });
  bl = await ev(() => { const g = __ND.game; g.p2.setState('guard'); __ND.FXQ.sig = []; __ND.applyHit(g.p1, g.p2, { dmg: 40, type: 'hit', fx: 'red' });
    const r = { snd: __ND.FXQ.sig.slice(), drops: g.parts.filter(q => q.type === 'blood').length }; __ND.FXQ.sig = null; return r; });
  ok(bl.drops === 0 && !bl.snd.includes('blood'), '喷血：被防住不出血 ' + JSON.stringify(bl));
  await step(2); await shot('wall');
  // K.O. 声跟着画面走：致命一拳炸开（kohit_）→ 停顿结束连着三声（kogo_）→ 人摔到地上（koland_），用赢的人那一套
  await place({ ax: 500, bx: 600 });
  let q = await ev(() => { const g = __ND.game, at = {}, id = g.p1.id; g.p2.hp = 10; __ND.FXQ.sig = [];
    __ND.applyHit(g.p1, g.p2, { dmg: 70, kb: 9, kbY: -8, type: 'knock', fx: 'red', heavy: true });
    for (const n of __ND.FXQ.sig) at[n] = at[n] ?? 0;
    for (let i = 1; i <= 200; i++) { __ND.FXQ.sig = []; __ND.tick(); for (const n of __ND.FXQ.sig) if (at[n] === undefined) at[n] = i; }
    __ND.FXQ.sig = null; return { koHit: at['kohit_' + id], ko: at['kogo_' + id], koLand: at['koland_' + id], slam: at.slam, thick: at.thH, hs: 18 }; });
  ok(q.koHit === 0 && q.ko > q.hs && q.koLand > q.ko && q.slam === undefined && q.thick === undefined, 'K.O. 声分三段：致命一击 → 停顿结束 → 摔到地上 ' + JSON.stringify(q));
  // 回到对战中（还没到回合结算），后面的检查接着用这一局
  await ev(() => { const g = __ND.game; g.phase = 'fight'; g.phaseT = 0; g.koPend = false; g.koWinner = null; g.winSet = false; g.slow = 0; g.hitstop = 0; g.flash = 0; });

  // 技能取消：技能打中后马上接另一个技能 / 奥义；被防住、打空、多段招还没打完都不能取消
  const cancelTry = async (o) => {
    await place({ ax: 500, bx: o.bx || 590 });
    if (o.guard) await ev(() => { __ND.game.p2.state = 'guard'; __ND.game.ai2.inp.down = true; });
    await ev(k => { if (k[0] === 'd') __ND.KB.down = true; __ND.P1IN.press('s' + k[1]); }, o.from); await step(1); await ev(() => { __ND.KB.down = false; });
    for (let i = 0; i < 80; i++) { if (await ev(f => { const a = __ND.game.p1; return a.state !== 'action' || a.actF >= f; }, o.at)) break; await step(); }
    await ev(k => k === 'ult' ? __ND.P1IN.press('ult') : __ND.P1IN.press(k), o.to); await step(2);
    const r = await ev(() => { const g = __ND.game; return { a: g.p1.actName, s: g.p1.state, n: g.p1.cancelN, cut: !!g.cutin, b: g.p2.state }; });
    await ev(() => { __ND.game.ai2.inp.down = false; });
    return Object.assign(r, { texts: (await st()).texts });
  };
  let cx = await cancelTry({ from: 'd2', at: 8, to: 's2' });
  ok(cx.a === 'red_a2' && cx.n === 1 && cx.texts.includes('取消!'), '技能取消：升龙打中后在空中接流星火踵 ' + JSON.stringify(cx));
  cx = await cancelTry({ from: 's2', at: 47, to: 'ult' });
  ok(cx.s === 'ultwait' && cx.cut, '技能取消：连拳上勾打中后接奥义 ' + JSON.stringify(cx));
  cx = await cancelTry({ from: 'd2', at: 8, to: 's2', bx: 900 });
  ok(cx.a === 'red_d2', '技能打空不能取消 ' + JSON.stringify(cx));
  cx = await cancelTry({ from: 'd2', at: 8, to: 's2', guard: true });
  ok(cx.a === 'red_d2' && cx.b === 'guard', '技能被防住不能取消 ' + JSON.stringify(cx));
  cx = await cancelTry({ from: 's2', at: 20, to: 's1' });
  ok(cx.a === 'red_s2', '连拳没打完（最后一下上勾之前）不能取消 ' + JSON.stringify(cx));
  cx = await cancelTry({ from: 's2', at: 47, to: 's1' });
  ok(cx.a === 'red_s1', '连拳上勾打中后可以取消 ' + JSON.stringify(cx));
  // 同一招在一套里只能取消出来一次（skUsed）；别的招照样接得上
  await place({ ax: 500, bx: 590 });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s2'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  await step(3); await ev(() => { const a = __ND.game.p1; a.skUsed.add('red_s1'); a.cd.s1 = 0; __ND.P1IN.press('s1'); }); await step(4);
  s = await st(); ok(s.a.a === 'red_d2', '这一套里用过的招不能再取消出来 ' + s.a.a);
  // 按节奏打出平A第 n 下，最后一下后 d 帧按技能，看技能是不是在对手没缓过来时打中（接上了）
  const linkTry = (o) => ev(o => {
    const g = __ND.game, A = g.p1, B = g.p2, I = __ND.P1IN, T = window.__N_TIMES[A.id]; let c = 0, broke = false, ok = false, act = '';
    const sim = () => { const f0 = __ND.FRAME; for (let i = 0; i < 3000 && __ND.FRAME === f0; i++) { if (g.cutin) g.cutin.t = g.cutin.dur; if (g.react) g.react.t = Math.max(g.react.t, g.react.dur || 0); __ND.tick(); } };
    for (let f = 0; f < T[o.n - 1] + 90 && !ok; f++) {
      if (T.slice(0, o.n).includes(f)) I.press('atk');
      if (f === T[o.n - 1] + o.d) { if (o.down) __ND.KB.down = true; I.press(o.k); }
      sim(); __ND.KB.down = false;
      if (c > 0 && B.combo === 0) broke = true;
      if (A.actName && !A.actName.includes('_n') && B.combo > c && c > 0 && !broke) { ok = true; act = A.actName; }
      c = B.combo;
    }
    return { ok, act, broke };
  }, o);
  // 连击数旁边显示这段连击的总伤害
  const cp = await ev(() => __ND.game.comboPop);
  ok(cp && cp.dmg > 0, '连击显示总伤害 ' + JSON.stringify(cp));
  // 平A接技能：平A途中按技能会先记下来，打中后马上取消成技能；连按平A时按的技能不会被下一下平A吃掉
  const normCancel = (o) => ev(o => {
    const g = __ND.game, A = g.p1, B = g.p2, I = __ND.P1IN; let fired = -1, broke = false, hitOk = false, n2 = false, c = 0;
    const sim = () => { const f0 = __ND.FRAME; for (let i = 0; i < 40 && __ND.FRAME === f0; i++) __ND.tick(); };
    I.press('atk');
    for (let f = 0; f < 70; f++) {
      if (o.mash && f % 3 === 0) I.press('atk');
      if (f === o.at) I.press(o.k);
      sim();
      if (A.actName === 'red_n2') n2 = true;
      if (fired < 0 && A.actName === 'red_' + o.k) fired = f;
      if (c > 0 && B.combo === 0) broke = true;
      if (fired >= 0 && B.combo > c && c > 0 && !broke) hitOk = true;
      c = B.combo;
    }
    return { fired, hitOk, n2, broke };
  }, o);
  await place({ ax: 500, bx: 590 });
  let nc = await normCancel({ k: 's1', at: 1 });
  ok(nc.fired > 0 && !nc.n2 && nc.hitOk, '平A接技能：刺拳还没打中就按的技能，打中后马上接上，而且连上了 ' + JSON.stringify(nc));
  await place({ ax: 500, bx: 590 });
  nc = await normCancel({ k: 's2', at: 10, mash: true });
  ok(nc.fired > 0 && nc.hitOk, '平A接技能：一直狂按平A时按的技能也能出来并连上 ' + JSON.stringify(nc));
  await place({ ax: 500, bx: 900 });
  nc = await normCancel({ k: 's1', at: 1 });
  ok(nc.fired >= 5 && !nc.n2, '平A打空：按的技能等到原来接下一下的时机才出 ' + JSON.stringify(nc));
  await place({ ax: 500, bx: 590 });
  let lk = await linkTry({ n: 1, k: 'ult', d: 4 });
  ok(lk.ok && lk.act === 'red_ult', '平A接奥义：刺拳一下就接奥义也能连上 ' + JSON.stringify(lk));
  await place({ ax: 500, bx: 590 });
  lk = await linkTry({ n: 6, k: 's2', d: 6 });
  ok(lk.ok && lk.act === 'red_s2', '平A接技能：第六下炎·重拳把人打飞后接连拳也能连上 ' + JSON.stringify(lk));

  // ================= 隆帝 =================
  // U 烈焰拳风：打出火焰拳风，打中叠灼烧
  await place({ ax: 400, bx: 800 });
  await ev(() => __ND.P1IN.press('s1'));
  let seenWave = false;
  for (let i = 0; i < 60; i++) { await step(); s = await st(); if (s.ents.includes('FlameWave')) seenWave = true; if (s.b.hp < 1000) break; }
  ok(seenWave && s.b.hp < 1000 && s.b.burn >= 1, '隆帝 U 烈焰拳风飞出去打中、叠灼烧 ' + JSON.stringify(s.b));
  // ↓U 火焰地雷
  await place({ ax: 400, bx: 800 });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s1'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  s = await st(); ok(s.a.a === 'red_d1', '隆帝 ↓U 出火焰地雷 ' + s.a.a);
  await step(50); s = await st();
  ok(s.ents.includes('FireMine'), '地上有火焰地雷');
  const tx = await ev(() => __ND.game.ents.find(e => e.constructor.name === 'FireMine').x);
  await ev(tx => { __ND.game.p2.x = tx + 3; }, tx); await step(2); s = await st();
  ok(s.b.s === 'launched' && !s.ents.includes('FireMine') && s.texts.includes('踩到火雷了!'), '踩到火焰地雷会被掀上天 ' + s.b.s);
  ok(s.fl >= 30, '火雷炸开喷出火柱（实时火焰） ' + s.fl);
  await step(4); await shot('trap');
  // ↓I 升龙炎拳 对空
  await place({ ax: 500, bx: 640 });
  await ev(() => { const b = __ND.game.p2; b.setState('air'); b.y = 470; b.vy = 2; b.vx = -2; });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s2'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  ok((await st()).a.a === 'red_d2', '隆帝 ↓I 出升龙炎拳');
  for (let i = 0; i < 14; i++) { await step(); if ((await st()).b.s === 'launched') break; }
  s = await st();
  ok(s.b.s === 'launched' && s.b.burn === 1 && s.texts.includes('对空!'), '升龙打中空中的人：浮空 + 灼烧1层 ' + JSON.stringify(s.b));
  await step(3); await shot('dp');
  for (let i = 0; i < 90; i++) { await step(); if ((await st()).a.a !== 'red_d2') break; }
  ok((await st()).a.a !== 'red_d2', '升龙落地后收招');
  // 升龙起手无敌
  await place({ ax: 500, bx: 590 });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s2'); __ND.game.ai2.inp.press('atk'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  await step(8); s = await st();
  ok(s.a.hp === 1000 && s.b.s === 'launched', '升龙起手无敌：和普攻对拼必赢');
  // ↓O 风火轮：滚过去连打，最后一脚踢浮
  await place({ ax: 500, bx: 720 });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s3'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  ok((await st()).a.a === 'red_d3', '隆帝 ↓O 出风火轮'); await step(16); await shot('wheel');
  for (let i = 0; i < 70; i++) { await step(); if ((await st()).b.s === 'launched') break; }
  s = await st(); ok(s.b.s === 'launched' && s.b.combo >= 3 && s.b.burn >= 1, '风火轮连打几下、最后踢浮 ' + JSON.stringify(s.b)); await shot('wheelkick');
  // 灼烧持续掉血、叠满后重击爆燃
  await ev(() => { __ND.game.p2.burn = 3; __ND.game.p2.burnT = 300; }); await step(60);
  const hpAfterDot = (await st()).b.hp;
  ok(hpAfterDot < 1000 - Math.round(20 * 1.1), '灼烧持续掉血 ' + hpAfterDot);
  await place({ ax: 500, bx: 590 });
  await ev(() => { __ND.game.p2.burn = 3; __ND.game.p2.burnT = 300; __ND.game.p2.combo = 0; });
  await chain(6, async () => (await st()).texts.includes('爆燃!!'));
  s = await st();
  ok(s.texts.includes('爆燃!!') && s.b.burn === 0, '灼烧满层被重击 → 爆燃 ' + JSON.stringify(s.b));
  ok(s.fl >= 30, '爆燃炸出一团火（实时火焰） ' + s.fl);
  await step(2); await shot('boom');
  // 空中 I 流星火踵
  await place({ ax: 420, bx: 600 });
  await ev(() => __ND.P1IN.press('jump')); await step(12);
  await ev(() => __ND.P1IN.press('s2')); await step(1);
  ok((await st()).a.a === 'red_a2', '隆帝 空中I 出流星火踵');
  for (let i = 0; i < 40; i++) { await step(); const q = await st(); if (q.b.hp < 1000) break; }
  s = await st();
  ok(s.b.hp < 1000 && s.a.s === 'air', '火踵踢中后自己弹起来 ' + JSON.stringify(s.a));
  await shot('dive');

  // ================= 安皇 =================
  await setup('gold');
  await place({ ax: 500, bx: 590 });
  { const lk = await linkTry({ n: 6, k: 's1', d: 4 });
    ok(lk.ok && lk.act === 'gold_s1', '平A接技能：过肩摔砸地后转身接雷鲨，倒地也打得到 ' + JSON.stringify(lk)); }
  // ↓U 雷蝎尾：扎下跳过来的人
  await place({ ax: 500, bx: 660 });
  await ev(() => { const b = __ND.game.p2; b.setState('air'); b.y = 500; b.vy = -6; });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s1'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  ok((await st()).a.a === 'gold_d1', '安皇 ↓U 出雷蝎尾');
  for (let i = 0; i < 20; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  s = await st();
  ok(s.b.hp < 1000 && s.b.shock >= 1 && s.b.s === 'launched', '雷蝎尾打中空中的人 + 感电 ' + JSON.stringify(s.b));
  await shot('sting');
  // ↓I 皮带看破
  await place({ ax: 500, bx: 590 });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s2'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  ok((await st()).a.a === 'gold_d2', '安皇 ↓I 摆看破架势');
  await step(3); await shot('stance');
  await ev(() => __ND.game.ai2.inp.press('atk')); await step(8);
  s = await st();
  ok(s.a.hp === 1000 && s.texts.includes('看破!'), '看破化解普攻 ' + JSON.stringify(s.a));
  for (let i = 0; i < 40; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  s = await st();
  ok(s.b.hp < 1000 && s.b.s === 'launched', '看破后自动甩鞭反击 ' + JSON.stringify(s.b));
  await shot('counter');
  // 看破架势收招后有破绽
  await place({ ax: 500, bx: 590 });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s2'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  await step(31); await ev(() => __ND.game.ai2.inp.press('atk')); await step(8);
  s = await st(); ok(s.a.hp < 1000, '看破架势结束后被打会中招 ' + s.a.hp);
  // ↓O 皮带飞膝：勾到人就飞过去顶浮
  await place({ ax: 400, bx: 700 });
  await ev(() => { __ND.KB.down = true; __ND.P1IN.press('s3'); }); await step(1); await ev(() => { __ND.KB.down = false; });
  ok((await st()).a.a === 'gold_d3', '安皇 ↓O 出皮带飞膝'); await step(18); await shot('knee');
  for (let i = 0; i < 40; i++) { await step(); if ((await st()).b.s === 'launched') break; }
  s = await st(); ok(s.b.s === 'launched' && s.a.x > 560 && s.b.combo === 2, '皮带勾住、飞过去一膝顶浮 ' + JSON.stringify([s.a.x, s.b.hp, s.b.combo]));
  // 空中 I 雷霆落
  await place({ ax: 500, bx: 600 });
  await ev(() => __ND.P1IN.press('jump')); await step(14);
  await ev(() => __ND.P1IN.press('s2')); await step(1);
  ok((await st()).a.a === 'gold_a2', '安皇 空中I 出雷霆落');
  for (let i = 0; i < 40; i++) { await step(); if ((await st()).b.s === 'launched') break; }
  s = await st();
  ok(s.b.hp < 1000 && s.b.s === 'launched', '雷霆落落地冲击波把人震上天 ' + JSON.stringify(s.b));
  await shot('drop');
  // 感电叠满 → 麻痹
  await place({ ax: 500, bx: 700 });
  await ev(() => { __ND.game.p2.shock = 2; __ND.game.p2.shockT = 300; __ND.P1IN.press('s2'); });
  for (let i = 0; i < 20; i++) { await step(); if ((await st()).b.para > 0) break; }
  s = await st();
  ok(s.b.s === 'stun' && s.b.para > 0 && s.texts.includes('麻痹!!'), '感电叠满被打 → 麻痹 ' + JSON.stringify(s.b));
  ok(s.bolts >= 8, '麻痹有天雷和身上的电流（实时电弧） ' + s.bolts);
  await step(6); await shot('para');
  // U 雷鲨：背鳍贴地冲过去，咬住、甩回面前，叠满 3 层感电；远处也咬得到，但不能隔着全场打
  await place({ ax: 400, bx: 700 });
  await ev(() => __ND.P1IN.press('s1')); await step(2);
  ok((await st()).a.a === 'gold_s1', '安皇 U 出雷鲨');
  let hits = 0, last = 1000;
  for (let i = 0; i < 70; i++) { await step(); s = await st(); if (s.b.hp < last) { hits++; last = s.b.hp; } if (s.a.s !== 'action') break; }
  ok(hits === 2 && s.b.shock === 3 && 1000 - s.b.hp > 50 && s.b.x < 620, '雷鲨：咬一口再甩回面前，叠满感电 ' + JSON.stringify({ hits, b: s.b }));
  await place({ ax: 200, bx: 1000 });
  await ev(() => __ND.P1IN.press('s1'));
  for (let i = 0; i < 80; i++) { await step(); if ((await st()).a.s !== 'action') break; }
  ok((await st()).b.hp === 1000, '雷鲨咬不到全场那么远 ' + JSON.stringify((await st()).b));
  // 防得住：两下都挡，掉一点血
  await place({ ax: 400, bx: 600 });
  await ev(() => { __ND.game.ai2.inp.down = true; __ND.P1IN.press('s1'); });
  for (let i = 0; i < 70; i++) { await step(); if ((await st()).a.s !== 'action') break; }
  await ev(() => { __ND.game.ai2.inp.down = false; });
  s = await st();
  ok(s.b.hp > 960 && s.b.shock === 0, '雷鲨被防住：只掉一点血、不叠感电 ' + JSON.stringify(s.b));
  // 皮带鞭拽过来能接普攻：鞭子 → 普攻 → 雷鲨，叠满感电
  await place({ ax: 400, bx: 700 });
  await ev(() => __ND.P1IN.press('s2'));
  for (let i = 0; i < 60; i++) { await step(); s = await st(); if (s.a.s !== 'action' && s.b.hp < 1000) break; }
  const pulled = s.b.s === 'hit';
  await ev(() => __ND.P1IN.press('atk')); await step(10); s = await st();
  ok(pulled && s.b.hp < 1000 - 40 && s.b.combo >= 2, '皮带鞭拽过来后普攻能接上 ' + JSON.stringify(s.b));
  await ev(() => __ND.P1IN.press('s1'));
  for (let i = 0; i < 80; i++) { await step(); if ((await st()).b.shock === 3) break; }
  s = await st();
  ok(s.b.shock === 3 && s.b.combo >= 4, '皮带鞭 → 普攻 → 雷鲨：接得上，感电叠满 ' + JSON.stringify(s.b));
  await shot('specs_para');
  // 进阶技状态栏 / 技能条（按住 S 时换成进阶技）
  await ev(() => { __ND.KB.down = true; }); await step(1); await shot('skillbar_down'); await ev(() => { __ND.KB.down = false; });

  // ================= 安皇·爆衣变身 =================
  const press = async (k, down) => { await ev(([k, d]) => { __ND.KB.down = d; __ND.P1IN.press(k); }, [k, !!down]); await step(1); await ev(() => { __ND.KB.down = false; }); };
  const refill = () => ev(() => { const a = __ND.game.p1; a.en = 100; for (const k in a.cd) a.cd[k] = 0; });
  // 记录播了哪些语音（真人录音），并确认 mp3 能解码
  await ev(() => { const A = __ND.AU; A.init(); window.__vlog = []; const v = A.voice.bind(A); A.voice = (n, vol) => { window.__vlog.push(n); v(n, vol); }; });
  await p.waitForFunction(() => __ND.AU.vbuf.goldUlt && __ND.AU.vbuf.goldWin && __ND.AU.vbuf.redOi, null, { timeout: 5000 }).catch(() => {});
  ok(await ev(() => !!(__ND.AU.vbuf.goldUlt && __ND.AU.vbuf.goldWin && __ND.AU.vbuf.goldBox && __ND.AU.vbuf.goldOi && __ND.AU.vbuf.goldUlt.duration > 0.8 && __ND.AU.vbuf.goldWin.duration > 3 && __ND.AU.vbuf.goldBox.duration > 0.8 && __ND.AU.vbuf.goldOi.duration > 0.8)), '安皇语音能解码 ' + JSON.stringify(await ev(() => Object.fromEntries(Object.entries(__ND.AU.vbuf).map(([k, b]) => [k, +b.duration.toFixed(2)])))));
  await p.waitForFunction(() => Object.keys(__ND.AU.mCh).length === 3 && __ND.AU.atkS.ui_lose.length, null, { timeout: 15000 }).catch(() => {});
  ok(await ev(() => Object.keys(__ND.AU.mCh).length === 3), '三条音乐循环都拼好了');
  ok(await ev(() => { const L = __ND.AU.mLoop; return Math.abs(L.menu.duration - 40) < 0.01 && Math.abs(L.fight.duration - 160 / 3) < 0.01 && Math.abs(L.last.duration - 80 / 3) < 0.01; }), '三条循环的长度都是整小节，互相换的时候对得上拍');
  ok(await ev(() => ['select', 'back', 'ok', 'vs', 'round', 'fight', 'block', 'blockH', 'parry', 'counter', 'win', 'lose'].every(k => __ND.AU.atkS['ui_' + k].length === 1)), '系统音效 12 个都解码好');
  // 平A 的属性音效（安皇：电）
  await place({ ax: 500, bx: 590 });
  s = await ev(async () => { const A = __ND.AU, log = []; const p0 = A.play; A.play = function (k, v) { if (k.startsWith('el_')) log.push(k); return p0.call(this, k, v); }; __ND.P1IN.press('atk'); for (let i = 0; i < 14; i++) __ND.tick(); A.play = p0; return log; });
  ok(s.includes('el_gj') && s.includes('el_gx'), '安皇重掌：出掌垫电掌、打中垫电击命中 ' + JSON.stringify(s));
  await place({ ax: 500, bx: 800 });
  await press('s3');
  ok((await st()).a.a === 'gold_s3', '安皇 O 出爆衣变身');
  ok(await ev(() => window.__vlog.join() === 'goldBox'), '一按变身就开始喊变身语音 ' + await ev(() => window.__vlog.join()));
  await step(12); await shot('bulk_charge');
  await step((await ev(() => __ND.ACT.gold_s3.hitF)) - 14); ok((await st()).a.bulk === 0, '语音说完前还在蓄力，没变身');
  await step(4); s = await st();
  ok(await ev(() => __ND.game.p1.skillOf('s3')[0] === 'm3' && __ND.game.p1.cd.s3 === 0), '变身后 O 的震地踏不吃变身的冷却');
  ok(s.a.bulk > 850 && s.texts.includes('爆衣变身!!'), '衣服炸开，进入变身 ' + s.a.bulk);
  ok(await ev(() => window.__vlog.join() === 'goldBox'), '变身语音只喊一次 ' + await ev(() => window.__vlog.join()));
  await shot('bulk_burst');
  await step(30); await shot('bulk_idle');
  // 速度 +10%
  const walk = async () => { await ev(() => { __ND.KB.right = true; }); await step(20); const x = (await st()).a.x; await ev(() => { __ND.KB.right = false; }); return x; };
  await place({ ax: 300, bx: 1100 }); await ev(() => { __ND.game.p1.bulkT = 0; }); await step(1);
  const x0 = await walk() - 300;
  await place({ ax: 300, bx: 1100 }); await ev(() => { __ND.game.p1.bulkT = 600; }); await step(1);
  const x1 = await walk() - 300;
  ok(x1 > x0 * 1.07 && x1 < x0 * 1.13, '变身后走路快 10% ' + JSON.stringify([x0, x1]));
  // 力量 +20%：同一招普攻伤害对比
  const jab = async (bulk) => { await place({ ax: 500, bx: 590 }); await ev(b => { __ND.game.p1.bulkT = b; }, bulk); await press('atk'); await step(10); return 1000 - (await st()).b.hp; };
  const d0 = await jab(0), d1 = await jab(600);
  ok(Math.abs(d1 - d0 * 1.2) <= 1, '变身后伤害 +20% ' + JSON.stringify([d0, d1]));
  // 技能键换成肌肉招式
  const bulkMove = async (k, down, name, o) => { await place(o || { ax: 500, bx: 600 }); await ev(() => { __ND.game.p1.bulkT = 600; }); await refill(); await press(k, down); return (await st()).a.a === name; };
  ok(await bulkMove('s1', false, 'gold_m1'), '变身中 U = 蛮牛冲撞');
  await step(8); await shot('bulk_rush');
  for (let i = 0; i < 20; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  ok((await st()).b.hp < 1000, '蛮牛冲撞撞到人');
  // 冲撞中硬吃一下
  await place({ ax: 300, bx: 1000 }); await ev(() => { __ND.game.p1.bulkT = 600; __ND.game.ai2.inp.press('s1'); }); await refill(); await step(14);
  await press('s1');
  for (let i = 0; i < 40; i++) { await step(); if ((await st()).texts.includes('硬吃!')) break; }
  s = await st();
  ok(s.texts.includes('硬吃!') && s.a.a === 'gold_m1', '冲撞中被打不会被打断 ' + JSON.stringify(s.a));
  ok(await bulkMove('s2', false, 'gold_m2'), '变身中 I = 熊抱背摔');
  for (let i = 0; i < 20; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  await step(3); await shot('bulk_suplex'); await step(54); s = await st();
  ok(s.b.hp < 1000 && s.b.x < 500, '背摔把对手砸到身后 ' + JSON.stringify(s.b));
  ok(await bulkMove('s3', false, 'gold_m3', { ax: 300, bx: 700 }), '变身中 O = 震地踏');
  await step(16); s = await st(); await shot('bulk_quake');
  ok(s.ents.includes('Quake'), '震地踏放出地裂冲击波');
  for (let i = 0; i < 50; i++) { await step(); if ((await st()).b.s === 'launched') break; }
  ok((await st()).b.s === 'launched', '地裂冲击波把对手震上天');
  ok(await bulkMove('s1', true, 'gold_md1'), '变身中 ↓U = 擎天上勾');
  ok(await bulkMove('s2', true, 'gold_md2', { ax: 500, bx: 590 }), '变身中 ↓I = 金刚硬气功');
  await step(3); await shot('bulk_flex');
  await ev(() => __ND.game.ai2.inp.press('atk')); await step(8);
  s = await st();
  ok(s.a.hp < 1000 && s.a.hp > 980 && s.texts.includes('硬气功!'), '硬气功只掉三成血 ' + s.a.hp);
  for (let i = 0; i < 30; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  ok((await st()).b.hp < 1000, '硬气功后回敬重拳');
  await place({ ax: 500, bx: 640 }); await ev(() => { __ND.game.p1.bulkT = 600; }); await refill();
  await ev(() => __ND.P1IN.press('jump')); await step(14); await press('s2');
  ok((await st()).a.a === 'gold_ma2', '变身中 空中I = 泰山压顶');
  await step(12); await shot('bulk_splash');
  for (let i = 0; i < 40; i++) { await step(); if ((await st()).b.s === 'launched') break; }
  ok((await st()).b.hp < 1000, '泰山压顶压中 / 震飞对手');
  // ↓O 仍然是皮带飞膝
  ok(await bulkMove('s3', true, 'gold_d3'), '变身中 ↓O 还是皮带飞膝');
  // 15 秒后变回原样
  await place({ ax: 500, bx: 800 }); await ev(() => { __ND.game.p1.bulkT = 3; }); await step(5);
  s = await st();
  ok(s.a.bulk === 0 && s.texts.includes('变身解除'), '时间到变回原样');
  await refill(); await press('s3');
  ok((await st()).a.a === 'gold_s3', '变回来后 O 又是爆衣变身');

  // ================= 隆帝·拳王附身 =================
  await setup('red');
  // 平A 的属性音效（隆帝：火）
  await place({ ax: 500, bx: 590 });
  s = await ev(async () => { const A = __ND.AU, log = []; const p0 = A.play; A.play = function (k, v) { if (k.startsWith('el_')) log.push(k); return p0.call(this, k, v); }; __ND.P1IN.press('atk'); for (let i = 0; i < 12; i++) __ND.tick(); A.play = p0; return log; });
  ok(s.includes('el_rj') && s.includes('el_rx'), '隆帝刺拳：出拳垫火刺拳、打中垫火焰命中 ' + JSON.stringify(s));
  await place({ ax: 500, bx: 800 }); await ev(() => { window.__vlog = []; });
  await press('s3');
  ok((await st()).a.a === 'red_s3', '隆帝 O 出拳王附身');
  ok(await ev(() => window.__vlog.join() === 'redBox'), '拳王附身时喊「真是的」 ' + await ev(() => window.__vlog.join()));
  await step(10); await shot('box_charge');
  await step((await ev(() => __ND.ACT.red_s3.hitF)) - 12); ok((await st()).a.box === 0, '「真是的」说完前还在蓄力，没附身');
  await step(4); s = await st();
  ok(s.a.box > 850 && s.texts.includes('拳王附身!!'), '戴上拳套，进入拳王附身 ' + s.a.box);
  await shot('box_on');
  await step(20); await shot('box_idle');
  // 速度 +10%
  await place({ ax: 300, bx: 1100 }); await ev(() => { __ND.game.p1.boxT = 0; }); await step(1);
  const rx0 = await walk() - 300;
  await place({ ax: 300, bx: 1100 }); await ev(() => { __ND.game.p1.boxT = 600; }); await step(1);
  const rx1 = await walk() - 300;
  ok(rx1 > rx0 * 1.07 && rx1 < rx0 * 1.13, '附身后走路快 10% ' + JSON.stringify([rx0, rx1]));
  // 跳跃 +10%
  const jumpH = async (box) => { await place({ ax: 300, bx: 1100 }); await ev(b => { __ND.game.p1.boxT = b; }, box); await ev(() => __ND.P1IN.press('jump')); let top = 615; for (let i = 0; i < 40; i++) { await step(); top = Math.min(top, await ev(() => __ND.game.p1.y)); } return 615 - top; };
  const h0 = await jumpH(0), h1 = await jumpH(600);
  ok(h1 > h0 * 1.07 && h1 < h0 * 1.14, '附身后跳得高 10% ' + JSON.stringify([Math.round(h0), Math.round(h1)]));
  // 攻速 +20%：普攻一拳从出手到收招的帧数
  const atkLen = async (box) => { await place({ ax: 300, bx: 1100 }); await ev(b => { __ND.game.p1.boxT = b; }, box); await press('atk'); let n = 1; while (n < 60 && (await st()).a.a === 'red_n1') { await step(); n++; } return n; };
  const t0 = await atkLen(0), t1 = await atkLen(600);
  ok(t1 < t0 && Math.abs(t0 / t1 - 1.2) < 0.08, '附身后出拳快 20% ' + JSON.stringify([t0, t1]));
  const boxMove = async (k, down, name, o) => { await place(o || { ax: 500, bx: 600 }); await ev(() => { __ND.game.p1.boxT = 600; }); await refill(); await press(k, down); return (await st()).a.a === name; };
  ok(await boxMove('s1', false, 'red_b1', { ax: 400, bx: 700 }), '附身中 U = 刺拳风压');
  await step(5); s = await st(); await shot('box_jab');
  ok(s.ents.includes('FistWave'), '刺拳打出火焰拳影');
  for (let i = 0; i < 20; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  ok((await st()).b.hp < 1000, '拳影打中远处的对手');
  ok(await boxMove('s2', false, 'red_b2', { ax: 400, bx: 620 }), '附身中 I = 疾风连打');
  await step(20); await shot('box_rush');
  for (let i = 0; i < 40; i++) { await step(); if ((await st()).b.s === 'launched') break; }
  s = await st(); ok(s.b.hp < 950 && s.b.s === 'launched', '连打最后一拳把人打飞 ' + JSON.stringify(s.b));
  ok(await boxMove('s3', false, 'red_b3', { ax: 500, bx: 590 }), '附身中 O = 致命勾拳');
  await ev(() => { __ND.KB.down = false; __ND.game.ai2.inp.down = true; });
  for (let i = 0; i < 20; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  s = await st(); await shot('box_hook');
  ok(s.b.hp <= 945 && s.texts.includes('致命一击!'), '致命勾拳打穿防御 ' + JSON.stringify(s.b));
  ok(await boxMove('s1', true, 'red_bd1', { ax: 400, bx: 600 }), '附身中 ↓U = 摇闪反击');
  await step(6); await shot('box_weave');
  for (let i = 0; i < 25; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  ok((await st()).b.hp < 1000, '摇闪钻到身前打中腹部');
  ok(await boxMove('s2', true, 'red_d2'), '附身中 ↓I 还是升龙炎拳');
  await place({ ax: 400, bx: 600 }); await ev(() => { __ND.game.p1.boxT = 600; }); await refill();
  await ev(() => __ND.P1IN.press('jump')); await step(12); await press('s2');
  ok((await st()).a.a === 'red_ba2', '附身中 空中I = 天降重拳');
  await step(8); await shot('box_dive');
  for (let i = 0; i < 30; i++) { await step(); if ((await st()).b.hp < 1000) break; }
  ok((await st()).b.hp < 1000, '天降重拳砸中');
  await place({ ax: 500, bx: 800 }); await ev(() => { __ND.game.p1.boxT = 3; }); await step(5);
  s = await st(); ok(s.a.box === 0 && s.texts.includes('拳王离体'), '时间到变回原样');
  await refill(); await press('s3');
  ok((await st()).a.a === 'red_s3', '变回来后 O 又是拳王附身');

  // 玩家用隆帝、电脑的安皇爆衣：一样要喊
  await setup('red'); await place({ ax: 400, bx: 800 });
  await ev(() => { window.__vlog = []; const g = __ND.game; g.p2.en = 100; g.p2.cd = {}; g.ai2.tick = () => {}; g.ai2.inp.clear(); g.ai2.inp.press('s3'); });
  for (let i = 0; i < 120 && !(await ev(() => __ND.game.p2.bulkT > 0)); i++) await step();   // 喊完才炸开
  ok(await ev(() => __ND.game.p2.bulkT > 0 && window.__vlog.join() === 'goldBox'), '对手（电脑）的安皇爆衣也喊 ' + await ev(() => window.__vlog.join()));
  // 被平A第 6 下打倒，真的倒到地上那一刻喊一声：隆帝「oi！」、安皇自己的录音；两次之间至少隔 8 秒
  ok(await ev(() => !!(__ND.AU.vbuf.redUlt && __ND.AU.vbuf.redBox && __ND.AU.vbuf.redOi && __ND.AU.vbuf.redUlt.duration > 1.5 && __ND.AU.vbuf.redBox.duration > 1.5 && __ND.AU.vbuf.redOi.duration > 0.8 && __ND.AU.vbuf.redWin && __ND.AU.vbuf.redWin.duration > 1.5)), '隆帝语音能解码（含胜利语音）');
  const vN = (k) => ev(k => window.__vlog.filter(n => n === k).length, k);
  // 对手用 act 这一招、以 type 打中我方一下
  const hitBy = (act, type) => ev(([act, type]) => { const g = __ND.game, A = g.p2, B = g.p1; B.hp = B.maxHp; B.inv = 0; B.setState('idle'); A.actName = act; __ND.applyHit(A, B, { dmg: 5, type }); A.actName = null; }, [act, type]);
  const fall = async () => { await step(60); };   // 等他摔到地上
  await place({ ax: 500, bx: 600 }); await ev(() => { window.__vlog = []; __ND.game.p1.vCd = 0; });
  for (const n of [1, 2, 3, 4, 5]) await hitBy('gold_n' + n, 'hit');
  await hitBy('gold_d1', 'knock'); await hitBy('gold_n6', 'hit');
  ok(await vN('redOi') === 0, '平A前 5 下、别的招打倒、第 6 招里的前一下都不喊 ' + await ev(() => window.__vlog.join()));
  await hitBy('gold_n6', 'knock'); ok(await vN('redOi') === 0, '还在空中：先不喊'); await fall(); ok(await vN('redOi') === 1, '隆帝被平A第 6 下打倒，倒地那一刻喊「oi！」');
  await hitBy('gold_n6', 'knock'); await fall(); ok(await vN('redOi') === 1, '刚喊过，8 秒内不再喊');
  await ev(() => { __ND.game.p1.vCd = 0; }); await hitBy('gold_n6', 'knock'); await fall(); ok(await vN('redOi') === 2, '冷却过了，再被打倒又喊');
  await setup('gold'); await place({ ax: 500, bx: 600 }); await ev(() => { window.__vlog = []; });
  await hitBy('red_n6', 'knock'); await fall();
  ok(await ev(() => window.__vlog.join() === 'goldOi'), '安皇被平A第 6 下打倒喊自己的语音，不喊隆帝的 ' + await ev(() => window.__vlog.join()));
  // 被弹起来接着连：不喊、先记着；站稳了就清掉；这套连招最后真的倒地才喊；被 K.O. 不喊
  for (const pc of ['red', 'gold']) {
    await setup(pc); await place({ ax: 500, bx: 600 });
    const r = await ev(() => { const g = __ND.game, A = g.p1, B = g.p2, L = () => window.__vlog.length, out = []; const hit = () => { B.inv = 0; A.actName = A.id + '_n6'; __ND.applyHit(A, B, { dmg: 5, type: 'knock', kbY: -8 }); A.actName = null; }, run = n => { for (let i = 0; i < n; i++) __ND.tick(); };
      g.ai2.tick = () => {}; g.ai2.inp.clear(); B.vCd = 0; window.__vlog = [];
      hit(); run(12); B.y = 615; B.setState('hit'); B.hitstun = 10; out.push(L()); run(40); out.push(L(), B.oiP);        // 弹起来、站稳了
      hit(); run(12); B.y = 615; B.setState('hit'); B.hitstun = 30; out.push(L()); A.actName = A.id + '_s1'; __ND.applyHit(A, B, { dmg: 60, type: 'knock', kbY: -8, src: 'x' }); A.actName = null; out.push(L()); run(60); out.push(L());   // 弹起来，最后被技能打倒
      run(60); B.vCd = 0; B.setState('idle'); B.hp = 3; hit(); run(120); out.push(L()); return out.join(); });
    ok(r === '0,0,0,0,0,1,1', `「oi！」喊完就倒地：弹起来不喊、站稳就算了、连招最后倒地才喊、K.O. 不喊（打人的是 ${pc}）` + r);
  }
  await setup('gold'); await place({ ax: 500, bx: 600 });
  // 第 6 下没够着、飞出去的远程月牙打中也喊
  await ev(() => { window.__vlog = []; const g = __ND.game, A = g.p2, B = g.p1; B.vCd = 0; B.hp = B.maxHp; B.inv = 0; B.setState('idle'); A.actName = null; __ND.applyHit(A, B, { src: 'n6far', dmg: 30, type: 'knock' }); });
  ok(await ev(() => window.__vlog.join() === 'goldOi'), '第 6 下的远程月牙打倒也喊 ' + await ev(() => window.__vlog.join()));
  // ================= 新奥义 =================
  const ultRun = async (pc) => {
    await setup(pc); await place({ ax: 350, bx: 750 });
    await ev(() => { __ND.game.p1.en = 100; __ND.P1IN.press('ult'); });
    for (let i = 0; i < 400; i++) { await step(); if (!(await ev(() => !!__ND.game.cutin))) break; }
    let seen = {}; for (let i = 0; i < 1040; i++) { await step(); const r = await ev(() => { const g = __ND.game; return { box: g.p1.boxT, bulk: g.p1.bulkT, held: g.p2.state === 'held', rot: Math.abs(g.p2.pose.rot), hp: g.p2.hp, st: g.p2.state, y: Math.min(g.p1.y, g.p2.y), view: !!g.p1.act && !!g.p1.act.view && g.p1.ultLock >= 0, a: g.p1.actName, y1: g.p1.y, x1: g.p1.x }; }); seen.top = Math.min(seen.top || 0, r.y); seen.view = (seen.view || 0) + (r.view ? 1 : 0); seen.end = r.a === null || !/_ult$/.test(r.a); seen.y1 = r.y1; if (i % 60 === 59 && i < 420) await shot('ult_' + pc + '_' + ((i / 60) | 0)); Object.assign(seen, { box: seen.box || r.box > 0, bulk: seen.bulk || r.bulk > 0, held: (seen.held || 0) + (r.held ? 1 : 0), flip: Math.max(seen.flip || 0, r.held ? r.rot : 0), hp: r.hp, st: r.st }); }
    return seen;
  };
  await ev(() => { window.__vlog = []; });
  let u = await ultRun('red');
  ok(await ev(() => window.__vlog[0] === 'redUlt'), '隆帝放奥义先喊「做么一直拍我的脸」 ' + await ev(() => window.__vlog.join()));
  ok(u.box && u.held > 100 && u.top === 0 && u.view > 300 && Math.abs(u.hp - 500) < 20 && u.st !== 'held' && u.end && u.y1 === 615, '焚天隆奥义·拽下夕阳：戴拳套抓住 → 上勾打上天 → 拽下太阳连打二十下 → 抡着砸地 → 最后一拳打爆，最后放手、自己一直站在地上 ' + JSON.stringify(u));
  await ev(() => { window.__vlog = []; });
  u = await ultRun('gold');
  ok(await ev(() => window.__vlog[0] === 'goldUlt' && !window.__vlog.includes('goldBox')), '安皇放奥义先喊「妈的你」，奥义里爆衣不再喊 ' + await ev(() => window.__vlog.join()));
  ok(u.bulk && u.held > 100 && u.top < -500 && u.view > 300 && Math.abs(u.hp - 500) < 20 && u.st !== 'held' && u.end && u.y1 === 615, '安皇奥义·雷枪贯山：爆衣 → 抛上天 → 拔枪掷出去 → 人从天上摔回来，最后放手、自己一直站在地上 ' + JSON.stringify(u));
  // 奥义中间那几下打不死人，最后一击才 K.O.；靠墙、朝左放也正常收招
  for (const [pc, ax, bx] of [['red', 1180, 1060], ['gold', 90, 160], ['red', 60, 150], ['gold', 1220, 1130]]) {
    await setup(pc); await place({ ax, bx }); await ev(() => { __ND.game.p1.en = 100; __ND.game.p2.hp = 60; __ND.P1IN.press('ult'); });
    let mid = 0, ko = false, bad = false; for (let i = 0; i < 760 && !ko; i++) { await step(); const r = await ev(() => { const g = __ND.game; return { hp: g.p2.hp, st: g.p2.state, x: [g.p1.x, g.p2.x], phase: g.phase }; }); if (r.st === 'held' && r.hp > 0) mid++; if (r.st === 'held' && r.hp <= 0) bad = true; if (r.x.some(v => !(v >= 48 && v <= 1232))) bad = true; if (r.hp <= 0) ko = true; }
    ok(ko && mid > 100 && !bad, pc + ' 奥义（站位 ' + ax + ' → ' + bx + '）演完最后一击才 K.O. ' + JSON.stringify({ mid, ko, bad }));
  }
  // 奥义冲空（对手跳起来）：不会抓到人，很快收招
  await setup('gold'); await place({ ax: 350, bx: 750 });
  await ev(() => { __ND.game.p1.en = 100; __ND.P1IN.press('ult'); });
  for (let i = 0; i < 400; i++) { await step(); if (!(await ev(() => !!__ND.game.cutin))) break; }
  await ev(() => { const o = __ND.game.p2; o.inv = 60; });
  let held = false; for (let i = 0; i < 70; i++) { await step(); if (await ev(() => __ND.game.p2.state === 'held')) held = true; }
  ok(!held && await ev(() => __ND.game.p1.actName !== 'gold_ult'), '安皇奥义抓空就收招，不会抓住无敌中的人');
  // 奥义门槛 60 气、伤害八折、血量 1500
  await setup('red'); await place({ ax: 350, bx: 750 });
  await ev(() => { __ND.game.p1.en = 74; __ND.P1IN.press('ult'); }); await step(3);
  ok(await ev(() => __ND.game.p1.actName !== 'red_ult' && __ND.game.p1.state !== 'ultwait' && __ND.game.p1.en >= 74), '74 气放不出奥义');
  await setup('red'); await place({ ax: 350, bx: 750 });
  q = await ev(() => { const g = __ND.game; g.p1.en = 75; __ND.P1IN.press('ult'); return { cost: __ND.ULT_COST, dmg: __ND.ULT_DMG, max: g.p1.maxHp }; });
  await step(3);
  ok(q.cost === 75 && q.dmg === 0.92 && q.max === 1500 && (await ev(() => __ND.game.p1.en)) < 1, '奥义要 75 气、伤害 ×0.92、满血 1500 ' + JSON.stringify(q));
  // 被奥义打中涨的气减半
  await setup('red'); await place({ ax: 500, bx: 600 });
  q = await ev(() => { const g = __ND.game, A = g.p1, B = g.p2; B.en = 0; __ND.applyHit(A, B, { src: 'fist', dmg: 100, type: 'stun', stunT: 10, unblock: true, noScale: true }); const u = B.en; B.en = 0; B.setState('idle'); B.inv = 0; __ND.applyHit(A, B, { dmg: 100, type: 'stun', stunT: 10, unblock: true, noScale: true }); return { u: +u.toFixed(2), n: +B.en.toFixed(2), k: __ND.ULT_EN_DEF }; });
  ok(q.k === 0.5 && Math.abs(q.u - q.n * 0.5) < 0.01, '被奥义打中涨的气只有普通的一半 ' + JSON.stringify(q));
  // 受击脸：挨打就换脸，过一会儿恢复
  await setup('red'); await place({ ax: 500, bx: 590 });
  q = await ev(() => ({ a: !!__ND.IMG.hitHeadA, b: !!__ND.IMG.hitHeadB }));
  ok(q.a && q.b, '两张受击脸图片已载入 ' + JSON.stringify(q));
  await press('atk'); await step(6);
  ok((await ev(() => __ND.game.p2.hurtT)) > 0, '被打中后切换受击脸');
  await shot('hurt_face');
  await step(90);
  ok((await ev(() => __ND.game.p2.hurtT)) === 0 && (await st()).b.s === 'idle', '一会儿后换回普通脸');

  // ================= 训练场：打假人 =================
  // ================= 主页：三个人固定，只在开着的时候画，开打后完全不画 =================
  q = await ev(() => { const H = __ND.HM, on = () => document.getElementById('scrTitle').classList.contains('show'), r = {}; r.fight = !H.L; __ND.startDemo(); __ND.show('scrTitle'); const go = n => { for (let i = 0; i < n; i++) { __ND.tick(); __ND.drawHome(); } }; go(60);
    r.who = [...document.querySelectorAll('#scrTitle .hero')].map(e => e.dataset.id + (e.querySelector('em').textContent === __ND.SETTINGS.names[e.dataset.id] ? '' : '?')).join(); r.men = Object.keys(H.L.men).length; r.done = !H.jobs; r.none = __ND.game.p1 === null && on(); const t = H.t; go(30); r.run = H.t - t;
    __ND.show('scrOnline'); go(4); const t2 = H.t; go(30); r.stop = H.t === t2 && H.still; __ND.show('scrTitle'); go(2); return r; });
  ok(q.fight && q.who === 'red,gold,dark' && q.men === 3 && q.done && q.none && q.run >= 15 && q.run <= 45 && q.stop, '主页三个人固定；没有背后的对打；盖着别的菜单时停住；开打时大图丢掉 ' + JSON.stringify(q));
  await shot('home');
  await ev(() => { __ND.startDemo(); __ND.show('scrTitle'); });
  await p.click('#btnTrain'); await p.waitForTimeout(150);
  q = await ev(() => ({ train: document.querySelector('.sel').classList.contains('train'), go: document.getElementById('btnGo').textContent, dummy: getComputedStyle(document.getElementById('segDummy')).display, diff: getComputedStyle(document.getElementById('segDiff')).display }));
  ok(q.train && q.go === '进入训练' && q.dummy !== 'none' && q.diff === 'none', '主页「训练场」→ 选人页换成假人选项 ' + JSON.stringify(q));
  await ev(() => { __ND.SETTINGS.pc = 'red'; __ND.SETTINGS.stage = 'roof'; });
  await p.click('#btnGo'); await p.waitForTimeout(150);
  await ev(() => { __ND.game.manual = true; });
  await step(120);
  q = await ev(() => { const g = __ND.game; return { tr: !!g.train, vs: !!g.vs, ph: g.phase, timer: g.timer, mode: g.ai2.mode, en: g.p1.en, tag: g.p2.isAI }; });
  ok(q.tr && !q.vs && q.ph === 'fight' && q.timer === 99 * 60 && q.mode === 'stand' && q.en === 100, '训练场：没有开场画面、直接开打、不计时、气是满的 ' + JSON.stringify(q));
  await ev(() => { const g = __ND.game; g.p1.x = 500; g.p2.x = 580; g.p1.face = 1; g.p2.face = -1; });
  await chain(6);
  q = await ev(() => Object.assign({}, __ND.game.train));
  ok(q.hits >= 4 && q.dmg > 50 && q.best >= q.dmg && q.last > 0, '训练场：记下连击数、本套伤害、上一下、最高一套 ' + JSON.stringify(q));
  // 不走普通命中的掉血（灼烧、感电麻痹、防御削血）也要记进“上一下”和本套伤害
  q = await ev(() => { const g = __ND.game, d = g.p2; d.combo = 1; d.comboDmg = 100; const h0 = d.hp; d.burn = 2; d.burnT = 31; d.burnTick(); const r = { burnLast: g.train.last, burnHp: h0 - d.hp, combo: d.comboDmg };
    d.setState('hit'); d.hitstun = 20; d.shock = 2; d.shockImm = 0; __ND.applyHit(g.p1, d, { dmg: 10, stun: 10, kb: 1, shock: 1 }); r.para = g.train.last; r.paraState = d.state; return r; });
  ok(q.burnLast === q.burnHp && q.burnHp > 0 && q.combo === 100 + q.burnHp && q.para === 75, '训练场：灼烧、麻痹的伤害也记下来 ' + JSON.stringify(q));
  await shot('train_hud');
  // 打不死：只剩 5 血再挨一下，血补满接着打，不会 KO
  await step(30);
  await ev(() => { const g = __ND.game; g.p2.hp = 5; g.p1.x = g.p2.x - 80; g.p1.face = 1; g.p2.face = -1; g.p2.setState('idle'); g.p1.setState('idle'); });
  await ev(() => __ND.P1IN.press('atk')); await step(20);
  q = await ev(() => ({ hp: __ND.game.p2.hp, ph: __ND.game.phase, st: __ND.game.p2.state }));
  ok(q.hp > 1000 && q.ph === 'fight' && q.st !== 'ko', '训练场：假人打不死 ' + JSON.stringify(q));
  // 停手一秒，两边血都回满；放技能不耗气、没冷却
  await step(120);
  q = await ev(() => ({ hp: __ND.game.p2.hp, max: __ND.game.p2.maxHp }));
  ok(q.hp === q.max, '训练场：停手后血回满 ' + JSON.stringify(q));
  await ev(() => __ND.P1IN.press('s1')); await step(3);
  q = await ev(() => ({ act: __ND.game.p1.actName, en: __ND.game.p1.en, cd: __ND.game.p1.cd.s1 }));
  ok(q.act === 'red_s1' && q.en === 100 && q.cd === 0, '训练场：技能不耗气、没有冷却 ' + JSON.stringify(q));
  await step(80);
  // 暂停里改成「一直防御」：假人举防，只掉一点血
  await ev(() => __ND.KB.down = false);
  await p.keyboard.press('KeyP'); await p.waitForTimeout(100);
  q = await ev(() => ({ set: getComputedStyle(document.querySelector('#scrPause .trainset')).display, rs: document.getElementById('btnRestart').textContent }));
  ok(q.set !== 'none' && q.rs === '重置位置', '训练场暂停菜单里有训练设置 ' + JSON.stringify(q));
  await shot('train_pause');
  await p.click('#scrPause .segTrain[data-k="dummy"] button[data-v="guard"]');
  await p.click('#btnResume'); await p.waitForTimeout(50);
  await ev(() => { const g = __ND.game; g.p1.x = g.p2.x - 80; g.p1.face = 1; g.p2.face = -1; });
  await step(10); const hp0 = await ev(() => __ND.game.p2.hp);
  await ev(() => __ND.P1IN.press('atk')); await step(12);
  q = await ev(() => ({ mode: __ND.game.ai2.mode, st: __ND.game.p2.state, hp: __ND.game.p2.hp, saved: __ND.SETTINGS.train.dummy }));
  ok(q.mode === 'guard' && q.saved === 'guard' && q.st === 'guard' && hp0 - q.hp < 15, '训练场：假人改成一直防御 ' + JSON.stringify(q));
  // 「会还手」：交给电脑，过一会儿会出招
  await ev(() => __ND.setTrain('dummy', 'cpu'));
  let acted = false;
  for (let k = 0; k < 10 && !acted; k++) acted = await ev(() => { for (let i = 0; i < 60; i++) { __ND.tick(); if (__ND.game.p2.state === 'action') return true; } return false; });
  ok(acted, '训练场：假人会还手');
  // R 重置位置
  await ev(() => { __ND.game.p1.x = 300; });
  await p.keyboard.press('KeyR'); await step(2);
  q = await ev(() => ({ x: __ND.game.p1.x, tr: !!__ND.game.train }));
  ok(q.x === 390 && q.tr, '训练场：按 R 回到起始位置 ' + JSON.stringify(q));
  await ev(() => { __ND.setTrain('dummy', 'stand'); __ND.openSelect(false); });
  await p.click('#btnGo'); await p.waitForTimeout(100);
  q = await ev(() => ({ sel: document.querySelector('.sel').classList.contains('train'), tr: !!__ND.game.train, ai: __ND.game.ai2.constructor.name, vs: !!__ND.game.vs }));
  ok(!q.sel && !q.tr && q.ai === 'AI' && q.vs, '从人机对战进去是正常对局，不是训练场 ' + JSON.stringify(q));
  await ev(() => { __ND.game.mode = 'boot'; __ND.game.vs = null; });

  // ================= 局内表情嘲讽 =================
  await setup('red');
  await place({ ax: 500, bx: 800 });
  await ev(() => __ND.show(null));   // 测试里手动跳过了开场 VS，刷新一下按钮
  await p.click('#btnEmo'); await p.waitForTimeout(100);
  q = await ev(() => ({ show: document.getElementById('emoPanel').classList.contains('show'), n: document.querySelectorAll('#emoPanel .emo').length, g: [...document.querySelectorAll('#emoPanel .egrp')].map(e => e.querySelector('b').textContent + e.querySelectorAll('.emo').length).join() }));
  ok(q.show && q.n === 14 && q.g === '焚天隆3,惊雷安3,暗黑汶帝8', '表情：点表情键弹出 14 个照片表情，按人分三组 ' + JSON.stringify(q));
  const emoHp = await ev(() => [__ND.game.p1.hp, __ND.game.p2.hp, __ND.game.p1.state]);
  await p.click('#emoPanel .emo[data-n="3"]'); await step(2);
  q = await ev(() => ({ emo: __ND.game.p1.emo, t: __ND.game.p1.emoT, panel: document.getElementById('emoPanel').classList.contains('show'), hp: [__ND.game.p1.hp, __ND.game.p2.hp, __ND.game.p1.state] }));
  ok(q.emo === 3 && q.t > 140 && !q.panel && JSON.stringify(q.hp) === JSON.stringify(emoHp), '表情：选中后头上冒出表情、面板收起、不影响对战 ' + JSON.stringify(q));
  await step(10); await p.screenshot({ path: S + 'mv_emote.png' });
  await p.keyboard.press('Digit5'); await step(2);
  ok((await ev(() => __ND.game.p1.emo)) === 3, '表情：冷却中再发不生效');
  await step(130); await p.keyboard.press('Digit5'); await step(2);
  q = await ev(() => ({ emo: __ND.game.p1.emo, t: __ND.game.p1.emoT }));
  ok(q.emo === 5 && q.t > 140, '表情：冷却过后数字键 5 直接发 ' + JSON.stringify(q));
  // 新加的八个：每个都点一遍、按键再发一遍，头上冒出来的就是那个，面板自己收起
  const emoCodes = ['Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight'], emoGot = [];
  for (let n = 7; n <= 14; n++) {
    await step(130); await p.click('#btnEmo'); await p.click(`#emoPanel .emo[data-n="${n}"]`); await step(2);
    const a = await ev(() => [__ND.game.p1.emo, __ND.game.p1.emoT > 140, !document.getElementById('emoPanel').classList.contains('show')]);
    if (n === 8 || n === 9) { await step(12); await shot('emote' + n); }
    await step(130); await p.keyboard.press(emoCodes[n - 7]); await step(2);
    const k = await ev(() => [__ND.game.p1.emo, __ND.game.p1.emoT > 140]);
    if (a[0] !== n || !a[1] || !a[2] || k[0] !== n || !k[1]) emoGot.push([n, a, k]);
  }
  ok(!emoGot.length, '表情：暗黑汶帝的八个，点面板和按键盘都发得出 ' + JSON.stringify(emoGot));
  // 面板不压住右手的按键，也不出屏幕（手机横着，宽的和 16:9 的都看）
  for (const [w, h] of [[844, 390], [667, 375]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const r = await ev(() => { __ND.SETTINGS.touch = true; __ND.show(null); __ND.game.vs = null; const P = document.getElementById('emoPanel'); if (!P.classList.contains('show')) document.getElementById('btnEmo').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      const b = e => e.getBoundingClientRect(), a = b(P), hit = e => { const c = b(e); return c.width && c.left < a.right - 1 && c.right > a.left + 1 && c.top < a.bottom - 1 && c.bottom > a.top + 1; };
      const out = [...document.querySelectorAll('#touch .tb, #touch .tstick, #btnPause, #btnEmo')].filter(hit).map(e => e.id || e.className), over = [...P.querySelectorAll('.emo')].filter(e => { const c = b(e); return c.left < a.left || c.right > a.right || c.bottom > a.bottom; }).length;
      return { w: Math.round(a.width), left: Math.round(a.left), out, over }; });
    ok(r.w > 0 && r.left >= 0 && !r.out.length && !r.over, `表情面板 ${w}×${h}：不压按键、不出屏幕、格子不溢出 ` + JSON.stringify(r)); await shot('emopanel_' + w);
  }
  await ev(() => { __ND.SETTINGS.touch = null; }); await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(150);
  await ev(() => { __ND.game.mode = 'boot'; __ND.game.vs = null; });

  // ================= 两个极限电脑对打 =================
  const used = {};
  for (const pc of ['red', 'gold']) {
    await ev(pc => { __ND.SETTINGS.pc = pc; __ND.SETTINGS.diff = 'hell'; }, pc);
    await ev(() => __ND.show('scrSelect')); await p.click('#btnGo'); await p.waitForTimeout(100);
    await ev(() => { const g = __ND.game; g.manual = true; g.vs = null; g.ai1 = new g.ai2.constructor(g.p1, 'hell'); });
    for (let k = 0; k < 60; k++) {
      const r = await ev(() => { const g = __ND.game, seen = {}; for (let i = 0; i < 100; i++) { __ND.tick(); for (const F of [g.p1, g.p2]) if (F.actName) seen[F.id + ':' + F.actName] = 1; for (const q of g.parts) if (q.type === 'text' && q.life === q.max - 1) seen['txt:' + q.text] = 1; if (g.mode !== 'fight') break; } __ND.render(); return { seen, mode: g.mode }; });
      Object.assign(used, r.seen);
      if (r.mode !== 'fight') break;
    }
    await ev(() => { const g = __ND.game; g.ai1 = null; g.mode = 'boot'; });
  }
  const adv = Object.keys(used).filter(k => /_(d1|d2|d3|d3w|a2|d2c|m1|m2|m3|md1|md2|md2c|ma2|b1|b2|b3|bd1|ba2)$/.test(k)).sort();
  console.log('极限电脑用过的进阶技:', adv.join(' '));
  console.log('出现过的提示:', Object.keys(used).filter(k => k.startsWith('txt:') && !/^txt:-\d/.test(k)).map(k => k.slice(4)).join(' '));
  ok(adv.length >= 4, '极限电脑会用进阶技（' + adv.length + ' 种）');
  // 噩梦难度：选人页有这个按钮，用的是 05b_night.js 的脑子；极限是以前的噩梦（带 smart）。胜率用 versus.js、night.js 测，本事用 night_check.js 测
  await ev(() => __ND.show('scrSelect'));
  q = await ev(() => { const b = document.querySelector('#segDiff [data-v="nightmare"]'), h = document.querySelector('#segDiff [data-v="hell"]'); return { btn: b && b.textContent, smart: !!new __ND.AI({}, 'nightmare').brain && !!new __ND.AI({}, 'hell').L.smart, w: b.offsetWidth, hw: h.offsetWidth, hh: h.offsetHeight, bh: b.offsetHeight }; });
  ok(q.btn === '噩梦' && q.smart, '电脑难度有「噩梦」 ' + JSON.stringify(q));
  ok(q.w < q.hw * 1.5 && q.hh === q.bh, '「噩梦」按钮和别的难度按钮一样宽、别的按钮没被挤成竖排 ' + JSON.stringify(q));
  // 打击 / 喷血 / 骨裂 / 跳跃音效在后台线程里算：开声音那一下主线程不卡（以前要卡两三秒），几秒内全部补齐
  q = await ev(async () => {
    const A = __ND.AU; A.init(); const t0 = performance.now(), n = o => Object.values(o).map(v => v.length).join(',');
    for (let i = 0; i < 150; i++) {
      const full = Object.values(A.impS).every(v => v.length === 4) && Object.values(A.bloodS).every(v => v.length === 3) && A.boneS.length === 3 && A.boneL.length === 3 && Object.values(A.jmpS).every(v => v.length === 1) && Object.values(A.atkS).every(v => v.length === 2);
      if (full) break;
      await new Promise(r => setTimeout(r, 100));
    }
    return { initMs: Math.round(A.initMs), waitMs: Math.round(performance.now() - t0), imp: n(A.impS), blood: n(A.bloodS), bone: A.boneS.length + ',' + A.boneL.length, jmp: n(A.jmpS), atk: n(A.atkS) };
  });
  ok(q.initMs < 150 && q.imp === '4,4,4,4' && q.blood === '3,3,3' && q.bone === '3,3' && q.jmp === '1,1,1,1,1,1' && /^2(,2){15}$/.test(q.atk), '音效在后台算：开声音不卡主线程，几秒内全部算好 ' + JSON.stringify(q));
  // 平A / 技能的属性音效：表里每一项都对得上真实的招式和音效种类；出招、打中时真的会垫这一层
  q = await ev(() => { const N = __ND, bad = []; for (const [k, m] of Object.entries(N.ELEM_SFX)) { const [id, ...r] = k.split('_'), a = r.join('_'); if (!N.ACT[k] && !N.ACT[a]) bad.push(k); for (const v of Object.values(m)) if (!N.ATK_KINDS.includes(v)) bad.push(k + ':' + v); } return bad; });
  ok(!q.length, '属性音效表里的招式和种类都存在 ' + JSON.stringify(q));
  // 触屏按键是「图案 + 小字」：每个角色的每一招都有图案（变身、进阶、空中招式也算），「冲」键写作「替身」
  {
    const vmx = require('vm'), fsx2 = require('fs'), ic = {};
    vmx.createContext(ic); vmx.runInContext(fsx2.readFileSync(require('path').join(__dirname, '../src/07d_icons.js'), 'utf8') + ';this.f = icoSvg;', ic);
    const keys = await ev(() => Object.fromEntries(Object.entries(__ND.CHARS).map(([id, c]) => [id, Object.keys(c.skills).filter(k => k !== 'ult')])));
    const miss = []; for (const id in keys) { for (const k of keys[id]) if (!ic.f(id + '_' + k)) miss.push(id + '_' + k); if (!ic.f('ult' + id)) miss.push('ult' + id); }
    for (const k of ['left', 'right', 'down', 'atk', 'jump', 'dash']) if (!ic.f(k)) miss.push(k);
    ok(!miss.length, '每个招式都有按键图案 ' + JSON.stringify(miss));
    q = await ev(() => { const g = (s) => document.querySelector('#touch ' + s); return { dash: g('.tb-dash b') && g('.tb-dash b').textContent, atk: g('.tb-atk b') && g('.tb-atk b').textContent, svgs: document.querySelectorAll('#touch .tb .ic svg').length }; });
    ok(q.dash === '替身' && q.atk === '攻击' && q.svgs >= 6, '触屏按键是图案 + 小字，「冲」改成「替身」 ' + JSON.stringify(q));
  }
  // 左手摇杆：往右推就往右走、往左推往左走，推得很轻（中间那一小圈）不动，松手就停；左右键已经去掉
    // 有人站到触屏按键后面：按键一直一个样子，不变淡
    { const op = () => ev(() => [...document.querySelectorAll('#touch .tb')].map(e => +getComputedStyle(e).opacity).join()); const go = async x => { await ev(x => { const g = __ND.game; g.ai2.tick = () => {}; g.ai2.inp.clear(); for (const F of [g.p1, g.p2]) { F.setState('idle'); F.vx = 0; } g.p1.x = 640; g.p2.x = x; __ND.P1IN.clear(); }, x); await p.waitForTimeout(250); };
      await go(560); const a = await op(); await go(1130); const b = await op(); ok(a === b, '人站到按键后面，按键不变淡 ' + a + ' / ' + b); }
  q = await ev(() => {
    const g = __ND.game, d = document, st = d.querySelector('#touch .tstick'); if (!st) return { none: true };
    st.getBoundingClientRect = () => ({ left: 100, top: 500, width: 150, height: 150, right: 250, bottom: 650 });
    const pe = (t, x, y) => st.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 9, bubbles: true }));
    const run = n => { for (let i = 0; i < n; i++) __ND.tick(); return g.p1.x; };
    g.ai2.tick = () => {}; g.phase = 'fight'; g.hitstop = 0; g.slow = 0; g.cutin = null; g.react = null; g.paused = false; for (const F of [g.p1, g.p2]) { F.setState('idle'); F.y = 615; F.vx = 0; F.slow = 0; F.paraT = 0; } g.p1.x = 640; g.p2.x = 900;
    const x0 = g.p1.x; pe('pointerdown', 235, 575); const xr = run(20); pe('pointermove', 115, 575); const xl = run(20);
    pe('pointerup', 115, 575); const x1 = g.p1.x, xs = run(10); pe('pointerdown', 181, 575); const xd = run(10); pe('pointerup', 181, 575);
    return { right: xr - x0, left: xl - xr, stop: xs - x1, dead: xd - xs, oldBtns: d.querySelectorAll('#touch .tb-left,#touch .tb-right').length };
  });
  ok(q.right > 20 && q.left < -20 && Math.abs(q.stop) < 3 && Math.abs(q.dead) < 3 && q.oldBtns === 0, '左手摇杆：推右走右、推左走左、轻推不动、松手停 ' + JSON.stringify(q));
  // 设置界面：主页「设置」打开；改特效 / 画质马上存进本机；「调整位置和大小」里拖动攻击键、调大小会记住，「恢复默认」清掉
  q = await ev(() => {
    const d = document, $ = id => d.getElementById(id), S = __ND.SETTINGS, r = {};
    $('btnTSet').click(); r.open = $('scrSettings').classList.contains('show');
    d.querySelector('#scrSettings .seg[data-set="fx"] button[data-v="low"]').click(); r.fx = JSON.parse(localStorage.getItem('ninja_duel')).fx;
    d.querySelector('#scrSettings .seg[data-set="fx"] button[data-v="high"]').click();
    $('btnLayout').click(); r.edit = d.getElementById('touch').classList.contains('edit') && $('leBar').classList.contains('show');
    const atk = d.querySelector('#touch .tb-atk'), b = atk.getBoundingClientRect(), x0 = b.left + b.width / 2, y0 = b.top + b.height / 2;
    atk.dispatchEvent(new PointerEvent('pointerdown', { clientX: x0, clientY: y0, pointerId: 5, bubbles: true }));
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: x0 - 60, clientY: y0 - 30, pointerId: 5, bubbles: true }));
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: x0 - 60, clientY: y0 - 30, pointerId: 5, bubbles: true }));
    const sz = $('leSize'); sz.value = 130; sz.dispatchEvent(new Event('input')); sz.dispatchEvent(new Event('change'));
    const b2 = atk.getBoundingClientRect(); r.moved = Math.round(b2.left + b2.width / 2 - x0); r.bigger = +(b2.width / b.width).toFixed(2);
    r.saved = JSON.parse(localStorage.getItem('ninja_duel')).layout.atk;
    $('leDone').click(); r.back = $('scrSettings').classList.contains('show') && !d.getElementById('touch').classList.contains('edit');
    $('btnLayReset').click(); r.reset = JSON.stringify(S.layout);
    $('btnSetBack').click(); r.closed = !$('scrSettings').classList.contains('show');
    return r;
  });
  ok(q.open && q.fx === 'low' && q.edit && q.moved < -30 && q.bigger > 1.2 && q.saved && q.saved.s === 1.3 && q.back && q.reset === '{}' && q.closed, '设置界面：选项存进本机，按键可以拖动、调大小、恢复默认 ' + JSON.stringify(q));
  console.log(errs.join('\n') || 'no errors');
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
