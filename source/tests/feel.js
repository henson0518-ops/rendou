// 手感表：在浏览器里逐招实测帧数，打印成表格。用法：node source/tests/feel.js [--json 文件路径]
//      node source/tests/feel.js --compare 旧的.json   （和之前存的数据比，列出变了的地方）
// 帧数都是“模拟帧”（60 帧 = 1 秒），不算打中停顿和奥义画面；停顿单独列一栏。
// 测法：对手站着不动（或按住防御），我方按键出招，一帧一帧往前推，记录：
//   出招：按键后第几帧第一次打中      全长：按键后第几帧能再动
//   打中后 / 被防后优势：对手恢复的帧 − 我方恢复的帧（正数 = 我方先动，负数 = 被反打）
const path = require('path'), fsx = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const { chromium } = require('playwright');
const arg = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null;
const jsonOut = arg('--json'), cmpIn = arg('--compare');

// 要测的招式。key：按的键；down：按住↓（进阶技）；air：先跳起来；act：直接开始某个动作（连段第二、三下）
// pre：出招前的准备；opp：对手在第几帧做什么（测看破、对空用）；place：只放东西、不直接打人
const MOVES = [
  { name: '普攻 1', key: 'atk' }, { name: '普攻 2', act: 'n2' }, { name: '普攻 3', act: 'n3' }, { name: '普攻 4', act: 'n4' }, { name: '普攻 5', act: 'n5' }, { name: '普攻 6', act: 'n6' },
  { name: '空中踢', key: 'atk', air: true }, { name: '冲刺', key: 'dash', noHit: true },
  { name: 's1', key: 's1' }, { name: 's2', key: 's2' }, { name: 's3', key: 's3' },
  { name: 'd1', key: 's1', down: true }, { name: 'd2', key: 's2', down: true }, { name: 'd3', key: 's3', down: true },
  { name: 'a2', key: 's2', air: true }, { name: 'ult', key: 'ult' },
];
const SPECIAL = {
  red: { d1: { place: true }, d3: { noHit: true }, s3: { noHit: true } },   // s3 拳王附身是变身，不直接打人
  gold: { d1: { opp: { jump: 0 } }, d2: { opp: { atk: 4 } }, d3: { place: true } },
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.addInitScript(() => { window.__NODOOR = 1; });   // 跳过开场的铁门（门自己的检查在 door.js）
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__muted = true; try { __ND.AU.ctx && __ND.AU.ctx.suspend(); } catch (e) {} });
  const rows = [];
  for (const pc of ['red', 'gold']) {
    await p.evaluate(pc => { __ND.SETTINGS.pc = pc; __ND.SETTINGS.stage = 'roof'; __ND.SETTINGS.diff = 'normal'; __ND.show('scrSelect'); }, pc);
    await p.click('#btnGo'); await p.waitForTimeout(150);
    await p.evaluate(() => {
      const g = __ND.game; g.manual = true; g.vs = null; g.ai2.tick = () => {};
      for (let i = 0; i < 400 && g.phase !== 'fight'; i++) __ND.tick();
    });
    for (const m0 of MOVES) {
      const m = Object.assign({}, m0, (SPECIAL[pc] || {})[m0.name] || {});
      const r = await p.evaluate(({ m, pc }) => {
        const g = __ND.game, A = g.p1, B = g.p2, K = __ND.KB, I1 = __ND.P1IN, I2 = g.ai2.inp;
        const NEU = new Set(['idle', 'walk', 'guard', 'land']);
        const free = F => F.blockstun <= 0 && ((NEU.has(F.state) && !(F.state === 'land' && F.st < 4)) || F.state === 'air');
        const reset = (ax, bx, guard) => {
          K.left = K.right = K.down = false; I1.clear(); I2.clear();
          for (const F of [A, B]) { F.setState('idle'); F.y = 615; F.vx = F.vy = 0; F.hp = 1000; F.en = 100; F.inv = 0; F.combo = 0; F.burn = 0; F.shock = 0; F.shockImm = 0; F.paraT = 0; F.liveT = 0; F.jgWin = 0; F.jgLock = 0; F.blockstun = 0; F.slow = 0; F.dashCd = 0; for (const k in F.cd) F.cd[k] = 0; F.pullX = null; F.juggle = 0; F.wallUsed = false; }
          g.ents = []; g.parts = []; g.hitstop = 0; g.slow = 0; g.shake = 0; g.cutin = null; g.react = null; g.timer = 99 * 60;
          A.x = ax; B.x = bx; A.face = 1; B.face = -1;
          if (guard) { I2.down = true; for (let i = 0; i < 3; i++) step(); }  // 先摆好防御
        };
        let stops = 0;   // 打中停顿等不算模拟帧的 tick
        function step() {   // 推进一个模拟帧，期间的停顿、奥义画面、受击画面都另外计数
          const f0 = __ND.FRAME;
          for (let i = 0; i < 2000 && __ND.FRAME === f0; i++) { if (g.hitstop > 0) stops++; if (g.react && g.react.t !== undefined) g.react.t = Math.max(g.react.t, g.react.dur || 0); __ND.tick(); }
        }
        const run = (dist, guard) => {
          reset(300, 300 + dist, guard); stops = 0;
          if (m.air) { I1.press('jump'); for (let i = 0; i < 7; i++) step(); }
          if (m.act) A.beginAct(pc + '_' + m.act); else { K.down = !!m.down; I1.press(m.key); }
          let hit = 0, blocked = false, unblock = false, atkFree = 0, defFree = 0, started = false, maxHS = 0, maxShake = 0, stopsAtHit = 0;
          let hp = B.hp, bs = B.blockstun;
          for (let f = 1; f <= 300; f++) {
            if (m.opp) { if (m.opp.jump === f - 1) I2.press('jump'); if (m.opp.atk === f) I2.press('atk'); }
            const s0 = stops; step();
            if (f === 2) K.down = false;
            maxHS = Math.max(maxHS, g.hitstop); maxShake = Math.max(maxShake, g.shake);
            if (A.state === 'action' || A.state === 'ultwait' || A.state === 'air' && !m.air) started = true;
            const got = B.hp < hp || B.blockstun > bs || (!NEU.has(B.state) && B.state !== 'air' && !(m.opp && f < 30));
            if (!hit && got && !(m.opp && m.opp.atk && B.state === 'action')) { hit = f; stopsAtHit = stops; blocked = B.blockstun > 0 && B.hp >= hp - 15; unblock = guard && !blocked; }
            hp = B.hp; bs = B.blockstun;
            if (started && !atkFree && f > 1 && free(A) && A.state !== 'action') atkFree = f;
            if (hit && !defFree && f > hit && free(B)) defFree = f;
            if (atkFree && (!hit || defFree) && f > (hit || 0) + 1) break;
          }
          return { hit, atkFree, defFree, dmg: 1000 - B.hp, hs: maxHS, stops: stops, shake: Math.round(maxShake), blocked, unblock };
        };
        const actName = m.act ? pc + '_' + m.act : (m.key === 'atk' ? (m.air ? 'airk' : pc + '_n1') : m.key === 'dash' ? 'dash' : m.key === 'ult' ? pc + '_ult' : pc + '_' + (m.air ? 'a2' : (m.down ? 'd' : 's') + m.key[1]));
        const sk = A.ch.skills[m.name] || null;
        const out = { pc, move: m.name, act: actName, label: sk ? sk.name : m.name };
        if (m.noHit || m.place) { const r = run(900, false); return Object.assign(out, { total: r.atkFree, kind: m.place ? '放置' : '无攻击' }); }
        let best = null, dist = 0;
        for (const d of [90, 180, 320, 520, 760]) { const r = run(d, false); if (r.hit) { best = r; dist = d; break; } }
        if (!best) { const r = run(90, false); return Object.assign(out, { total: r.atkFree, kind: '没打中' }); }
        const gd = m.opp ? null : run(dist, true);   // 对手在空中或正在出招时没法测防御
        return Object.assign(out, {
          dist, startup: best.hit, total: best.atkFree, onHit: best.defFree && best.atkFree ? best.defFree - best.atkFree : null,
          dmg: best.dmg, hitstop: best.hs, shake: best.shake,
          onBlock: !gd ? null : gd.unblock ? '不可防' : gd.hit && gd.defFree && gd.atkFree ? gd.defFree - gd.atkFree : null, chip: !gd || gd.unblock ? null : gd.dmg,
        });
      }, { m, pc });
      rows.push(r);
    }
  }
  await b.close();
  const CH = { red: '焚天隆', gold: '惊雷安' };
  const fmt = v => v === null || v === undefined ? '—' : typeof v === 'number' && v > 0 ? '+' + v : String(v);
  const num = v => v === null || v === undefined || v === 0 ? '—' : String(v);
  for (const pc of ['red', 'gold']) {
    console.log(`\n### ${CH[pc]}\n`);
    console.log('| 招式 | 出招（第几帧打中） | 全长（第几帧能再动） | 打中后优势 | 被防后优势 | 伤害 | 被防掉血 | 停顿 | 震屏 |');
    console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const r of rows.filter(r => r.pc === pc)) {
      const lab = r.label === r.move ? r.move : `${r.label}（${r.move}）`;
      if (r.kind) { console.log(`| ${lab} | ${r.kind} | ${num(r.total)} | — | — | — | — | — | — |`); continue; }
      console.log(`| ${lab} | ${r.startup} | ${num(r.total)} | ${fmt(r.onHit)} | ${fmt(r.onBlock)} | ${r.dmg} | ${num(r.chip)} | ${num(r.hitstop)} | ${num(r.shake)} |`);
    }
  }
  console.log('\n帧数是模拟帧（60 帧 = 1 秒），不含停顿和奥义画面。优势：正数 = 我方先恢复，负数 = 对手可以反打。—：没测到或不适用。');
  if (cmpIn) {
    const old = JSON.parse(fsx.readFileSync(cmpIn, 'utf8')), F = { startup: '出招', total: '全长', onHit: '打中后优势', onBlock: '被防后优势', dmg: '伤害', chip: '被防掉血', hitstop: '停顿', shake: '震屏', kind: '类型' };
    const ch = [];
    for (const r of rows) {
      const o = old.find(x => x.pc === r.pc && x.move === r.move);
      if (!o) { ch.push(`- ${CH[r.pc]} ${r.label}：新招式`); continue; }
      const d = Object.keys(F).filter(k => JSON.stringify(o[k]) !== JSON.stringify(r[k])).map(k => `${F[k]} ${o[k] ?? '—'} → ${r[k] ?? '—'}`);
      if (d.length) ch.push(`- ${CH[r.pc]} ${r.label}：${d.join('，')}`);
    }
    console.log('\n### 和 ' + path.basename(cmpIn) + ' 相比\n\n' + (ch.join('\n') || '没有变化'));
  }
  if (jsonOut) { fsx.writeFileSync(jsonOut, JSON.stringify(rows, null, 1)); console.log('数据已写入', jsonOut); }
  console.log(errs.join('\n') || 'no errors');
  if (errs.length) process.exitCode = 1;
})();
