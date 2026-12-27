// 最强电脑「噩梦」（05b_night.js）的规矩和本事，不用浏览器，十几秒。用法：node source/tests/night_check.js
const { loadAll } = require('./sim_lib.js');
loadAll().then(({ ND, ev }) => {
  const g = ND.game, Input = ev('Input'), IDS = Object.keys(ND.CHARS); let bad = 0; const ok = (c, t) => { console.log((c ? 'PASS ' : 'FAIL ') + t); if (!c) bad++; };
  const LV = ev('LEVELS');
  ok(LV.hell.react === 3 && LV.hell.smart && !LV.hell.brain && LV.hell_old.react === 5 && !LV.hell_old.smart && LV.nightmare.brain, '极限是以前的噩梦，旧极限留给测试用，噩梦用新的脑子');
  const set = (cpu, man, d, f) => { ND.startMatch({ pc: man, vsc: cpu, diff: 'nightmare', stage: 'roof' }); g.vs = null; g.phase = 'fight'; const inp = new Input(); g.ai1 = { inp, tick() { inp.left = inp.right = inp.down = false; if (f) f(inp, g.p1, g.p2); } }; for (const p of [g.p1, g.p2]) { p.setState('idle'); p.en = 20; } g.p1.x = 500; g.p2.x = 500 + d; return [g.p1, g.p2]; };
  for (const c of IDS) {
    // 有变身可用时，贴身放奥义抓不到它
    let miss = 0; for (let i = 0; i < 6; i++) { let done = 0; const [p, q] = set(c, 'red', 300, (inp) => { if (!done) { done = 1; inp.press('ult'); } }); p.en = 100; q.en = 60; g.ai2.inp.clear(); const hp = q.hp; let t = 0; const L = g.ai2.brain, keep = L.press; L.press = () => {}; for (; t < 400 && !p.ultMiss && p.ultLock < 0; t++) ND.tick(); L.press = keep; if (p.ultMiss && q.hp === hp) miss++; }
    ok(miss >= 5, `${c} 会用变身躲奥义（6 次躲掉 ${miss} 次）`);
    // 站着连按平A 的人：大多数时候第一套被它化解
    let first = 0; for (let i = 0; i < 20; i++) { let n = 0; const [p, q] = set(c, 'red', 330, (inp, a, b) => { if (b.x - a.x > 150) inp.right = true; else if (n++ % 5 === 0) inp.press('atk'); }); for (let t = 0; t < 900 && p.hp > 1400 && q.hp > 1400; t++) ND.tick(); if (q.hp > 1400) first++; }
    ok(first >= 16, `${c} 对着连按平A 的人先打中（20 次里 ${first} 次）`);
    // 站着不动的人：很快就上来打，不躲着
    let far = 0; for (let i = 0; i < 6; i++) { const [p] = set(c, 'gold', 500); let t = 0; for (; t < 600 && p.hp >= p.maxHp; t++) ND.tick(); far = Math.max(far, t); } ok(far < 240, `${c} 会主动压上来（最慢 ${(far / 60).toFixed(1)} 秒打到人）`);
  }
  // 规矩：打一整局，它的血只减不加，气和冷却不会凭空变好，按的都是真人有的键
  const KEYS = new Set(['atk', 's1', 's2', 's3', 'ult', 'jump', 'dash']); let cheat = '';
  for (const c of IDS) { ND.startMatch({ pc: 'red', vsc: c, diff: 'nightmare', stage: 'roof' }); g.vs = null; g.ai1 = new ND.AI(g.p1, 'hell'); const q = g.p2, brain = g.ai2;
    const tk = brain.tick.bind(brain), pr = brain.inp.press.bind(brain.inp); brain.inp.press = k => { if (!KEYS.has(k)) cheat = '键 ' + k; pr(k); };
    const snap = f => [f.x, f.y, f.vx, f.vy, f.hp, f.en, f.state, f.inv, f.gst, f.jgWin, JSON.stringify(f.cd), f.boxT, f.bulkT, f.maskT].join(); brain.tick = () => { const a = snap(q), b = snap(g.p1); tk(); if (a !== snap(q) || b !== snap(g.p1)) cheat = '直接改了角色'; };
    for (let i = 0; i < 40000 && g.mode === 'fight'; i++) ND.tick(); g.mode = 'boot'; }
  ok(!cheat, '只按键，不碰血、气、冷却和位置' + (cheat ? '：' + cheat : ''));
  // 没写进 NIGHT / MOVES 的新角色也能玩（拿焚天隆当“没写过的人”）
  const N = ev('NIGHT'), M = ev('MOVES'), sv = N.red, mv = {}; delete N.red; for (const k in M) if (k.startsWith('red_')) { mv[k] = M[k]; delete M[k]; }
  let w = 0, err = ''; for (let i = 0; i < 6; i++) try { ND.startMatch({ pc: 'gold', vsc: 'red', diff: 'nightmare', stage: 'roof' }); g.vs = null; g.ai1 = new ND.AI(g.p1, 'normal'); for (let t = 0; t < 60000 && g.mode === 'fight'; t++) ND.tick(); w += g.p2.wins > g.p1.wins; g.mode = 'boot'; } catch (e) { err = e.stack; }
  N.red = sv; Object.assign(M, mv); ok(!err && w >= 4, `没写招式表的新角色也不会出错，照样赢普通（6 局赢 ${w}）${err}`);
  process.exitCode = bad ? 1 : 0;
});
