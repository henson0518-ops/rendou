// 看时机的规矩：抢招、完美防御、打空要还。不用浏览器，几秒钟：node source/tests/timing.js（加 -v 看每一招的细账）
const { load } = require('./sim_lib.js');
const V = process.argv.includes('-v'); let bad = 0;
const ok = (c, m) => { if (!c) { console.log('FAIL', m); process.exitCode = 1; bad++; } else console.log('ok  ', m); };
load().then(ND => {
  const g = ND.game, GR = 615, IDS = ['red', 'gold', 'dark'], FORM = { red: 'boxT', gold: 'bulkT', dark: 'maskT' }, N = { red: '焚天隆', gold: '惊雷安', dark: '暗黑汶帝' };
  // 单机开局不让两边选同一个人（会随便换一个），这里要自己换成同一个
  const same = y => { if (!y) return; const p = g.p1, q = new p.constructor(p.id, 1, 'x'); q.opp = p; p.opp = q; q.state = p.state; g.p2 = q; g.ai2.me = q; };
  // a 是守的 / 抢招的那一方（side 0 在左，side 1 在右），b 是出平A的
  const set = (ida, idb, d, o = {}) => {
    const sw = o.side === 1; ND.startMatch({ pc: sw ? idb : ida, vsc: sw ? ida : idb, diff: 'easy', stage: 'roof' }); same(ida === idb); g.vs = null; g.ai2.tick = () => {}; for (let i = 0; i < 400 && g.phase !== 'fight'; i++) ND.tick();
    const a = sw ? g.p2 : g.p1, b = sw ? g.p1 : g.p2; for (const F of [a, b]) { F.setState('idle'); F.y = GR; F.vx = F.vy = 0; F.inv = 0; F.en = 100; F.maxHp = F.hp = 1500; }
    const dir = sw ? -1 : 1; a.x = o.ax || 640 - dir * 60; b.x = a.x + dir * d; a.face = dir; b.face = -dir; if (o.form) a[FORM[ida]] = 900; if (o.form2) b[FORM[idb]] = 900; g.ents = []; g.hitstop = 0;
    a.IN = sw ? g.ai2.inp : ND.P1IN; b.IN = sw ? ND.P1IN : g.ai2.inp; return [a, b];
  };
  const press = (F, k) => { if (k[0] === 'd' && k.length === 2) { hold(F, true); F.IN.press('s' + k[1]); } else F.IN.press(k); };
  const hold = (F, v) => { if (F.IN === ND.P1IN) ND.KB.down = v; else F.IN.down = v; };
  const free = () => { ND.KB.down = false; g.ai2.inp.down = false; ND.P1IN.clear(); g.ai2.inp.clear(); };
  // 对方这一下平A第几帧打到（先空跑一次量出来）
  const reach = {}; for (const id of IDS) for (let n = 1; n <= 6; n++) { const [a, b] = set('red', id, 110); b.beginAct(`${id}_n${n}`); let f = 0; const h = a.hp; while (a.hp === h && f < 60) { ND.tick(); f++; } reach[id + n] = f; }

  // ---------- 1 抢招 ----------
  // 平A第 n 下打到之前 k 帧按 key：回 'win'（抢中）/ 'cut'（技能被打断）/ 'late'（没放出来）
  const clash = (ida, idb, n, k, key, o = {}) => { const [a, b] = set(ida, idb, o.d || 110, o), T = 70, at = T - reach[idb + n]; let act = null, r = null;
    for (let i = 0; i < T + 3 && !r; i++) { if (i === at) b.beginAct(`${idb}_n${n}`); if (i === T - k) press(a, key); ND.tick(); hold(a, false); if (a.actName && a.actName !== 'dash') act = a.actName; if (a.stats.clash) r = 'win'; else if (a.state === 'hit' || a.state === 'launched') r = act ? 'cut' : 'late'; }
    return [r || 'none', a, b]; };
  for (const idb of IDS) for (const ida of IDS) { const row = []; for (let k = 16; k >= -1; k--) row.push(clash(ida, idb, 1, k, 's1')[0]); const w = row.filter(x => x === 'win').length;
    if (V) console.log(N[ida], '对', N[idb], '第一下：提前 16→-1 帧按：', row.join(' ')); ok(w >= 8 && w <= 11 && row[0] !== 'win' && row[17] === 'late', `${N[ida]}抢${N[idb]}的平A：有 ${w} 帧按得中，太早被打断，太晚放不出来`); }
  for (const idb of IDS) for (const n of [2, 3, 4, 5]) ok(clash('dark', idb, n, 4, 's1')[0] === 'win', `抢${N[idb]}第 ${n} 下平A也行`);
  for (const idb of IDS) ok(clash('red', idb, 6, 4, 's1')[0] !== 'win', `${N[idb]}的第六下抢不了`);
  { const [r, a] = clash('dark', 'red', 1, 4, 's2'); ok(r === 'win' && a.hp < 1500 && a.hp > 1485, '抢中只扣一点血：' + (1500 - a.hp)); }
  // 抢中之后，每一招都要真的打到对方；贴身、远一点、靠墙、换边都试
  const SK = { red: ['s1', 's2', 'd1', 'd2'], gold: ['s1', 's2', 'd2'], dark: ['s1', 's2', 'd1', 'd2', 'd3'] }, SKF = { red: ['s1', 's2', 's3', 'd1', 'd2'], gold: ['s1', 's2', 's3', 'd1', 'd2'], dark: ['s1', 's2', 's3', 'd1', 'd2', 'd3'] };
  const lands = (a, b, n = 100) => { const h = b.hp; let i = 0; for (; i < n && b.hp >= h; i++) { ND.tick(); if (a.state === 'hit') return -1; } return b.hp < h ? i : 0; };
  const PARRY = { gold0d2: 1, gold1d2: 1, dark1d2: 1, red0d1: 1 };   // 架势（要对方再打过来才还手）和地雷（对方踩到才炸）：只要放得出来就行
  const every = (what, go) => { for (const id of IDS) for (const form of [0, 1]) for (const key of (form ? SKF : SK)[id]) { const miss = []; for (const idb of IDS) for (const [d, side, ax] of [[80, 0], [125, 0], [200, 1], [100, 0, 1130], [100, 1, 150]]) { const r = go(id, idb, key, { d, side, ax, form }); if (r) miss.push(`${N[idb]}${d}${ax ? '墙' : ''}${side ? '右' : ''}:${r}`); } ok(!miss.length, `${what}：${N[id]}${form ? '变身' : ''} ${key} ${miss.length ? '漏了 ' + miss.join(' ') : '都接得上'}`); } };
  every('抢招以后', (id, idb, key, o) => { const [r, a, b] = clash(id, idb, 1, 3, key, o); free(); if (r === 'none') return ''; if (r !== 'win') return a.actName && /d2$/.test(a.actName) ? '' : r; if (PARRY[id + o.form + key]) return a.state === 'action' ? '' : '没放出来'; return lands(a, b) > 0 ? '' : '没打到'; });

  // ---------- 2 完美防御 ----------
  const just = (id, idb, k, o = {}) => { const [a, b] = set(id, idb, o.d || 110, o), T = 70, at = T - reach[idb + 1]; for (let i = 0; i < T + 2; i++) { if (i === at) b.beginAct(`${idb}_n1`); if (i >= T - k) hold(a, true); ND.tick(); if (b.stagT > 0) break; } hold(a, false); return [b.stagT > 0, a, b]; };
  for (const idb of IDS) { let w = 0; for (let k = 0; k < 26; k++) if (just('red', idb, k)[0]) w++; ok(w >= 11 && w <= 13, `完美防御对${N[idb]}：有 ${w} 帧按得中`); }
  for (const wait of [2, 14, 26]) every(`完美防御后隔 ${wait} 帧`, (id, idb, key, o) => { const [r, a, b] = just(id, idb, 4, o); if (!r) return o.d > 190 ? '' : '没挡准'; while (g.hitstop > 0) ND.tick(); for (let i = 0; i < wait; i++) ND.tick(); const h = b.hp; press(a, key); for (let i = 0; i < 9 && a.state !== 'action'; i++) ND.tick(); free(); if (PARRY[id + o.form + key]) return a.state === 'action' ? '' : '没放出来'; return b.hp < h || lands(a, b) > 0 ? '' : '没打到'; });
  { const [a, b] = set('red', 'gold', 110); let n = 0; for (let i = 0; i < 600; i++) { hold(a, i % 8 < 4); if (i % 60 === 30) { b.setState('idle'); b.stagT = 0; b.x = a.x + 110; b.beginAct('gold_n1'); } const s = b.stagT; ND.tick(); if (b.stagT > s) n++; } free(); ok(n <= 1, '连点防御蒙不出完美防御：10 秒里 ' + n + ' 次'); }

  // ---------- 2b 防守体力、破防、奥义防不住 ----------
  { const [a] = set('red', 'gold', 700); hold(a, true); let f = 0; while (a.state !== 'stun' && f < 400) { ND.tick(); f++; } ok(f > 165 && f < 195, `一直按住防御：${(f / 60).toFixed(1)} 秒破防`); let n = 0; while (a.state === 'stun') { ND.tick(); if (!g.hitstop) n++; } ok(n >= 55 && n <= 65 && a.gst === 100, `破防愣 ${n} 帧，体力补满`); let m = 0; while (a.state !== 'stun' && m < 600) { ND.tick(); m++; } ok(m > 270, `破防以后马上再按住：${m} 帧才会再破`); free(); }
  { const [a] = set('red', 'gold', 700); let br = 0; for (let i = 0; i < 900 && !br; i++) { hold(a, i % 40 < 34); ND.tick(); if (a.state === 'stun') br = i; } free(); ok(br > 0 && br < 260, '松一下再按不算休息：点按一样会破防 ' + br); }
  { const [a] = set('red', 'gold', 700); hold(a, true); for (let i = 0; i < 90; i++) ND.tick(); free(); const s = a.gst; for (let i = 0; i < 40; i++) ND.tick(); ok(a.gst - s < 1, '松开先等一会儿才回体力'); for (let i = 0; i < 200; i++) ND.tick(); ok(a.gst === 100, '松开几秒就回满'); }
  for (const id of IDS) { const [a, b] = set(id === 'red' ? 'gold' : 'red', id, 110); hold(a, true); for (let i = 0; i < 14; i++) ND.tick(); b.beginAct(id + '_n1'); let last = -1, fin = 0; for (let i = 0; i < 400 && a.state !== 'stun'; i++) { if (b.act && b.act.next && b.actSerial !== last && b.actF >= b.act.chain - 2) { last = b.actSerial; press(b, 'atk'); } if (!b.act && !fin) { fin = a.gst; b.en = 100; press(b, 's1'); } ND.tick(); } ok(fin > 10 && a.state === 'stun', `防完${N[id]}一轮平A还剩 ${fin.toFixed(0)} 体力，再防就破`); const h = a.hp; b.x = a.x + 100; while (g.hitstop > 0) ND.tick(); b.setState('idle'); press(b, 'atk'); for (let i = 0; i < 20; i++) ND.tick(); free(); ok(a.hp < h, '破防时能打进去'); }
  { const [a, b] = set('red', 'gold', 110); a.en = 0; hold(a, true); for (let i = 0; i < 20; i++) ND.tick(); const e = a.en, h = a.hp, s = a.gst; ND.applyHit(b, a, { src: 'fk', dmg: 100, stun: 20 }); ok(h - a.hp === 35, '防住技能掉三成半：100 → ' + (h - a.hp)); ok(a.en - e < 0.01 && a.gst < s - 30, '按住防御挡招不涨气，还扣体力'); free(); }
  { const [r, a] = just('red', 'gold', 4); ok(r && a.gst > 95 && a.en === 100, '完美防御几乎不耗体力'); free(); }
  // 奥义：按住防御、刚好防御都挡不住；跳起来也躲不掉（够得着的距离里），离得远往外跑才躲得开
  const ult = (id, d, way) => { const [a, b] = set(id === 'red' ? 'gold' : 'red', id, d, { ax: 500 }); b.startUlt(); let t = -1; for (let i = 0; i < 700; i++) { const on = b.actName === id + '_ult'; if (on || t >= 0) t++; if (t >= 0) { if (way === 'hold' || (way > 0 && t >= way)) hold(a, true); if (way === 'jump') { ND.KB.left = true; if (t === 2 || t === 14) press(a, 'jump'); } if (way[0] === 'j' && way !== 'jump') { const [, dir, t1, t2] = way.split(','); ND.KB[dir] = t >= 0; if (t === +t1 || t === +t2) press(a, 'jump'); } } else if (way === 'hold') hold(a, true); ND.tick(); if (b.ultLock >= 0 || (t > 0 && !on)) break; } free(); ND.KB.left = ND.KB.right = false; return b.ultLock >= 0; };
  for (const id of IDS) { ok(ult(id, 110, 'hold') && ult(id, 300, 'hold'), `${N[id]}的奥义：按住防御挡不住`); let all = true; for (let k = 4; k < 34; k += 2) all = all && ult(id, 200, k); ok(all, `${N[id]}的奥义：完美防御也挡不住`); let n = 0, got = 0; for (const d of [70, 150, 250, 350]) for (const dir of ['left', 'right', 'down']) for (const t1 of [0, 6, 12, 18, 24]) for (const t2 of [6, 14, 22]) { n++; if (ult(id, d, `j,${dir},${t1},${t1 + t2}`)) got++; } ok(got === n, `${N[id]}的奥义：原地跳、往后跳、跳过头顶、二段跳都躲不掉 ${got}/${n}`); ok(!ult(id, 500, 'jump') && !ult(id, 700, 0), `${N[id]}的奥义：离得远（开局站位），往外跳就躲得开`); }

  // ---------- 3 打空要还 ----------
  const whiff = (id, act, form) => { const [a] = set(id, 'red', 500, { form }); a.beginAct(act); let i = 0; for (; i < 200 && (a.state === 'action' || a.state === 'whiff'); i++) ND.tick(); return i; };
  for (const id of IDS) { const [a] = set(id, 'red', 500), T = []; let last = ''; for (let i = 0; i < 90; i++) { a.IN.press('atk'); ND.tick(); if (a.actName && a.actName !== last) { last = a.actName; T.push([i, last.slice(-2)]); } } const gap = T[1][0] - T[0][0], [c, d] = set(id, 'red', 100), U = []; last = ''; for (let i = 0; i < 60; i++) { c.IN.press('atk'); ND.tick(); if (c.actName && c.actName !== last) { last = c.actName; U.push(i); } } free();
    ok(T[1][1] === 'n2' && gap >= 20, `${N[id]}平A打空：隔 ${gap} 帧才出第二下（打中是 ${U[1] - U[0]} 帧），接的还是第二下`); }
  for (const id of IDS) for (const form of [0, 1]) { const L = []; for (const key of (form ? SKF : SK)[id]) { const [a] = set(id, 'red', 560, { form }); const [an] = a.skillOf(key), n = whiff(id, id + '_' + an, form); L.push(key + ' ' + n); } console.log('     ', N[id] + (form ? '变身' : ''), '技能打空要多久才能动（帧）：' + L.join('，')); }
  { const [a, b] = set('red', 'gold', 300); a.beginAct('red_n1'); for (let i = 0; i < 15; i++) ND.tick(); ok(a.state === 'whiff', '打空后站着收招'); b.x = a.x + 100; b.beginAct('gold_n1'); const h = a.hp; hold(a, true); for (let i = 0; i < 8; i++) ND.tick(); free(); ok(a.hp < h, '收招时防不住，会被打回来'); }

  // ---------- 4 撞在一起 ----------
  const tie = (ka, kb, gap, ida, idb, o = {}) => { const [a, b] = set(ida, idb, 120, o); const seen = new Set(); for (let i = 0; i < 160; i++) { if (i === 5) press(a, ka); if (i === 5 + gap) press(b, kb); ND.tick(); free(); if (a.state === 'hit' && b.state === 'hit') seen.add('tie'); } return { tie: seen.has('tie') && a.hp === 1500 && b.hp === 1500, a, b, free: ['idle', 'walk', 'action', 'air', 'whiff', 'land'].includes(a.state) && ['idle', 'walk', 'action', 'air', 'whiff', 'land'].includes(b.state) }; };
  for (const [ida, ka, idb, kb] of [['dark', 's1', 'red', 's2'], ['red', 's2', 'gold', 's1'], ['dark', 's2', 'dark', 's2'], ['gold', 's2', 'dark', 's1']]) for (const side of [0, 1]) for (const gap of [0, 3]) { const r = tie(ka, kb, gap, ida, idb, { side }); ok(r.tie, `${N[ida]} ${ka} 和${N[idb]} ${kb} 隔 ${gap} 帧一起按${side ? '（换边）' : ''}：都弹开，谁也不掉血`); }
  { const r = [0, 1].map(side => { const x = tie('s1', 's1', 0, 'dark', 'dark', { side }); return [x.a.hp, x.b.hp].join(); }); ok(r[0] === r[1], '同一刻抢招，站哪边结果都一样'); }
  // 平A 撞上架势、硬吃、影遁：按架势的那一刻抢招，不抢到就由架势接手，不会卡住
  for (const [id, key, form] of [['gold', 'd2', 0], ['gold', 'd2', 1], ['dark', 'd2', 0], ['dark', 'd2', 1], ['gold', 's1', 1]]) for (const idb of IDS) { const out = []; for (let k = 0; k <= 22; k++) { const [r, a, b] = clash(id, idb, 1, k, key, { form }); free(); for (let i = 0; i < 200; i++) ND.tick(); out.push(r === 'win' ? '抢' : r === 'none' ? '挡' : r); if (!['idle', 'walk'].includes(a.state) || !['idle', 'walk'].includes(b.state)) out.push('卡住' + a.state + b.state); } ok(!out.some(x => /cut|卡/.test(x)), `${N[id]}${form ? '变身' : ''} ${key} 对${N[idb]}平A：提前 0～22 帧按，都没被打断也没卡住 ${V ? out.join('') : ''}`); }
  // ---------- 5 左右公平 ----------
  // 同一帧一起出同一下平A：两边都中、一起缓过来；站哪边、谁先算（actSerial 单双）结果都一样
  for (const id of IDS) for (const n of [1, 2, 3]) { const out = []; for (const add of [0, 1]) { const [a, b] = set(id, id, 100); a.actSerial += add; a.beginAct(`${id}_n${n}`); b.beginAct(`${id}_n${n}`); let fa = 0, fb = 0; for (let i = 0; i < 90; i++) { ND.tick(); if (a.state === 'hit') fa++; if (b.state === 'hit') fb++; } out.push([1500 - a.hp, 1500 - b.hp, fa, fb]); } ok(out[0][0] > 0 && out.every(r => r[0] === r[1] && r[2] === r[3] && r.join() === out[0].join()), `${N[id]}第 ${n} 下同时打到：两边都掉 ${out[0][0]}，一起缓过来`); }
  // 平A 和技能碰到一起：两个人换边站，结果一样
  { let bad2 = 0, all = 0; for (const [ida, ka] of [['red', 's2'], ['gold', 's1'], ['dark', 's2'], ['dark', 'd1']]) for (const idb of IDS) for (let k = 0; k < 24; k += 2) { const r = [0, 1].map(side => { const [a, b] = set(ida, idb, 110, { side }); for (let i = 0; i < 120; i++) { if (i === 10) press(a, ka); if (i === k) press(b, 'atk'); ND.tick(); free(); } return [a.hp, b.hp].join(); }); all++; if (r[0] !== r[1]) bad2++; } ok(bad2 <= all * 0.04, `平A撞技能，换边站结果一样：${all - bad2}/${all}`); }
  { const [a, b] = set('red', 'dark', 300); press(a, 'ult'); press(b, 'ult'); ND.tick(); const w = [a, b].filter(F => F.state === 'ultwait').length; ok(w === 1 && a.en + b.en > 120, '同一刻一起按奥义：只放一个，另一个不扣气，也不会卡住'); for (let i = 0; i < 900; i++) ND.tick(); ok(![a, b].some(F => F.state === 'ultwait'), '放完两个人都能动'); }
  { let bad3 = 0, both = 0; for (const add of [0, 1]) for (let k = 0; k < 30; k++) { const [a, b] = set('red', 'red', 100); a.actSerial += add; a.y = 615 - 90; a.vy = -2; a.setState('air'); a.trySkill('a2'); for (let i = 0; i < 60; i++) { if (i === k) b.beginAct('red_n1'); const h0 = a.hp, e0 = b.hp; ND.tick(); if (a.hp < h0 && b.hp < e0) { both++; if (a.state === 'air' || a.state === 'idle') bad3++; break; } } } ok(both > 0 && !bad3, `空中踢和拳同时打到：${both} 次都要挨硬直，不会马上能动`); }
  { const [a, b] = set('red', 'red', 100); a.hp = b.hp = 5; a.beginAct('red_n1'); b.beginAct('red_n1'); for (let i = 0; i < 12; i++) ND.tick(); ok(a.hp === 0 && b.hp === 0 && g.phase === 'ko' && g.koWinner === null, '同一刻互相打倒：平手'); }
  // 乱按技能：抢招用过以后一段时间内不再给
  { const [a] = set('dark', 'red', 560); press(a, 's1'); ND.tick(); const t0 = a.clT; a.setState('idle'); a.cd.s2 = 0; press(a, 's2'); ND.tick(); ok(t0 > 0 && a.clT === 0, '刚用过一次，马上再按别的技能不会再有抢招的时机'); }
  console.log(bad ? bad + ' 项没通过' : '全部通过'); process.exit(process.exitCode || 0);
}).catch(e => { console.log('FAIL', e.stack); process.exit(1); });
