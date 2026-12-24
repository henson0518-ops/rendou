// 三个奥义都防不住，只能躲。冲上去抓人的那两个：对手自己跳起来了，就只抓得到这么高；被打飞在半空的照样抓得到
const ULT_TOP = 120, ultTop = o => (o.grounded || COMBO_ST.has(o.state) || DOWN_ST.has(o.state) ? -210 : -ULT_TOP);
// 奥义通用：贴身命中（中间几下不打死人、不出普通火花），打完对手仍处在 held
function ultHit(F, o, p) {
  const vb = p.vib; if (vb) FXQ.on ? FXQ.fx.push(() => vibrateHit(vb)) : vibrateHit(vb);   // 手机震动
  const r = applyHit(F, o, Object.assign({ mute: 1, type: 'stun', stunT: 300, unblock: true, noScale: true, otg: true, keep: 1, clean: 1, kb: 0, dirX: F.face }, p));
  if (r === 'hit' && o.hp > 0 && p.type !== 'launch') { o.setState('held'); o.vx = o.vy = 0; }
  return r;
}
function ultGrab(F, o, pose) { F.vx = 0; F.vy = 0; o.setState('held'); o.heldRot = 0; o.heldPose = pose; o.vx = o.vy = 0; o.face = -F.face; }

// 隆帝 · 陨日：贴身重拳 → 上勾打上夜空 → 举起一颗太阳 → 连人带太阳砸回地面
const RA_HIT = [0, 10, 19, 27, 34, 40, 45, 49, 53, 57], RA_UP = 78, RA_SKY = 112, RA_DOWN = 164, RA_LAND = 180, RA_END = 262, RA_TOP = -1180;
const RA_STOP = [14, 7, 7, 7, 6, 6, 5, 5, 5, 20], RA_USTOP = 32, RA_LSTOP = 44;   // 顿帧：连拳短促，第十拳、上勾、砸地一下比一下久
const raN = k => { let n = 0; for (const h of RA_HIT) if (k >= h) n++; return n; };
const raSun = (F, k) => { const g = uKey(k, [[118, 0], [150, 215, uOut], [RA_DOWN, 262]]), h = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); return { r: g, x: F.x + F.face * 14, y: F.y - 236 - g * 0.93 }; };
ACT.red_ult = {
  dur: 330, ult: true, lastSpawn: 250, noGrav: true,
  start(F) { F.inv = Math.max(F.inv, 40); F.ultLock = -1; F.ultMiss = false; F.vx = 0; },
  end(F) { holdRelease(F); if (F.y < GROUND) F.vy = 0; },
  run(F, f) {
    const o = F.opp;
    if (F.ultLock < 0 && F.y < GROUND) F.y = Math.min(GROUND, F.y + 9);   // 刚离地一点点就放奥义：先落回地面
    if (f === 6) { F.boxT = Math.max(F.boxT, 300); sfx('ting'); }
    if (f === 14) { sfx('dash'); sfx('fire'); }
    if (f >= 14 && f < 34 && F.ultLock < 0 && !F.ultMiss) {
      const rel = (o.x - F.x) * F.face; F.vx = rel > 80 ? F.face * 26 : 0; if (f % 2 === 0) F.addGhost();
      const r = F.strike('urush', { x0: 0, x1: 110, y0: ultTop(o), y1: -30 }, { src: 'fist', dmg: 30, type: 'stun', stunT: 80, unblock: true, noScale: true, otg: true, keep: 1, clean: 1, mute: 1, hitstop: 6 });
      if (r === 'hit') { F.ultLock = f; ultGrab(F, o, 'jolt'); F.ux = clamp(F.x, 170, W - 170); ultStop(RA_STOP[0]); AU.play('ult_rp', { v: 0.95 }); }
      else if (r) F.ultMiss = true;
    }
    if (f === 34 && F.ultLock < 0) { F.ultMiss = true; F.vx *= 0.3; }
    if (F.ultMiss) { F.vx *= 0.8; if (f >= 44) F.endAct(); return; }
    if (F.ultLock < 0) return;
    F.inv = Math.max(F.inv, 2);
    const k = f - F.ultLock, d = F.face; F.vx = 0; F.vy = 0;
    if (k < RA_UP) {
      F.x += (F.ux - F.x) * 0.2; F.y = GROUND;
      const i = RA_HIT.indexOf(k), n = raN(k), since = k - RA_HIT[n - 1];
      if (i > 0) { ultHit(F, o, { src: 'fist', dmg: 12, vib: i === 9 ? 60 : 18 }); ultStop(RA_STOP[i]); i === 9 ? AU.play('ult_rx', { duck: 0.3, solo: 1 }) : AU.play('ult_rp', { v: 0.72 + i * 0.03, r: 0.94 + i * 0.022 + (i % 2) * 0.05 }); }
      o.heldPose = k > 60 ? 'slump' : n % 2 ? 'jolt' : 'fold';
      o.x = F.x + d * (84 + 16 * Math.exp(-since * 0.3)); o.y = GROUND;
    }
    if (k === RA_UP - 19) AU.play('ult_rc');
    if (k === RA_UP) { ultHit(F, o, { src: 'fist', dmg: 45, up: 1.91, vib: [70, 40, 120] }); ultStop(RA_USTOP); ultPunch(W / 2, H / 2, 0.8, d); AU.play('ult_r1', { duck: 1.2, solo: 1 }); o.heldPose = 'limp'; }
    if (k > RA_UP && k < RA_DOWN) {   // 打上天
      const t = uOut((k - RA_UP) / (RA_SKY - RA_UP)), cx = clamp(F.ux + d * 90, 300, W - 300);
      o.x = lerp(F.ux + d * 84, cx + d * 95, t); o.y = lerp(GROUND, RA_TOP + 96, t) + Math.sin(k * 0.06) * 6; o.heldRot = -d * (0.35 + (k - RA_UP) * 0.013);
      if (k > RA_UP + 14) { const q = uOut((k - RA_UP - 14) / 24); F.x = lerp(F.ux, cx - d * 120, q); F.y = lerp(GROUND, RA_TOP - 40, q) - uSpan(k, 128, RA_DOWN) * 40; }
      if (k === 116) AU.play('ult_r2');
    }
    if (k >= RA_DOWN) {
      const q = uIn((k - RA_DOWN) / (RA_LAND - RA_DOWN)), cx = clamp(F.ux + d * 90, 300, W - 300);
      if (k < RA_LAND) { F.x = lerp(cx - d * 120, cx, Math.min(1, q * 3)); F.y = lerp(RA_TOP - 80, GROUND, q); o.x = lerp(cx + d * 95, cx + d * 30, Math.min(1, q * 3)); o.y = Math.min(GROUND, F.y + 150 * (1 - q)); o.heldRot = -d * 1.4; }
      if (k === RA_LAND) {
        F.x = cx; F.y = GROUND; o.x = cx + d * 60; o.y = GROUND - 1; o.heldRot = 0;
        ultHit(F, o, { src: 'fist', dmg: 144, up: 1.87, keep: 0, type: 'launch', kb: 7, kbY: -17, burn: 1, heavy: true, vib: [120, 60, 260] }); ultStop(RA_LSTOP); ultPunch(W / 2, H * 0.7, 1, d);
        if (o.state === 'held') holdRelease(F);
        game.shake = 12; AU.play('ult_r3', { duck: 2, solo: 1 });
      }
      if (k > RA_LAND) { if (k === RA_LAND + 1) ultPunch(W / 2, H * 0.7, 1, d); F.y = GROUND; if (k >= RA_END) F.endAct(); }
    }
  },
  pose(F, f) {
    if (f < 14) return P({ lean: -0.1, bob: 6, aF: [0.5, 2.4], aB: [0.6, 2.3], lF: [0.6, -0.8], lB: [-0.5, -0.4] });
    if (F.ultLock < 0 || F.ultMiss) return P({ lean: 0.6, bob: 8, aF: [1.0, 2.0], aB: [0.4, 2.2], lF: [1.0, -1.0], lB: [-0.9, -0.6], hd: 0.2 });
    const k = f - F.ultLock;
    if (k < 62) {
      const n = raN(k), since = k - RA_HIT[n - 1], body = n % 2 === 0;
      if (since > 5 && k < 40) return P({ lean: 0.1, bob: 8, aF: n % 2 ? [0.2, 2.3] : [0.9, 2.2], aB: n % 2 ? [0.8, 2.3] : [-0.3, 2.0], lF: [0.6, -0.6], lB: [-0.5, -0.2] });
      return n % 2 ? P({ lean: 0.36, aF: [1.62, 0.03], aB: [0.6, 2.35], lF: [0.75, -0.5], lB: [-0.62, 0] }) : P({ lean: 0.5, bob: 14, aB: [1.35, 0.05], aF: [0.8, 2.2], lF: [0.85, -0.95], lB: [-0.72, -0.1], hd: -0.15 });
    }
    if (k < RA_UP) return P({ lean: 0.62, bob: 26, aF: [-0.75, 1.3], aB: [0.9, 2.1], lF: [1.15, -1.7], lB: [-0.65, -1.0], hd: -0.25 });
    if (k < RA_UP + 14) return P({ lean: -0.2, bob: -6, aF: [2.55, 0.05], aB: [0.3, 2.3], lF: [0.5, -0.3], lB: [-0.4, -0.35], hd: -0.35 });
    if (k < 116) return P({ lean: 0.0, aF: [2.35, 0.3], aB: [-0.5, 0.6], lF: [0.8, -1.4], lB: [-0.1, -0.5], hd: -0.2 });
    if (k < RA_DOWN) return P({ lean: -0.16, aF: [2.35, 0.35], aB: [-0.75, 0.5], lF: [0.95, -1.5], lB: [-0.25, -0.45], hd: 0.12 });
    if (k < RA_LAND) return P({ lean: 0.55, rot: 0.25, aF: [1.0, 0.0], aB: [-1.3, 0.3], lF: [0.4, -1.4], lB: [-0.8, -0.7], hd: 0.1 });
    if (k < 226) return P({ lean: 0.72, bob: 34, aF: [0.62, 0.0], aB: [-0.9, 0.7], lF: [1.4, -2.0], lB: [-0.75, -1.25], hd: 0.1 });
    return P({ lean: -0.05, aF: [0.35, 0.5], aB: [-0.1, 0.4], lF: [0.3, -0.1], lB: [-0.25, -0.05], hd: -0.1 });
  },
  view: {
    hudBack: RA_END - 12,
    hits: [...RA_HIT.map((q, i) => [q, RA_STOP[i], i === 9 ? 55 : i ? 20 + i * 2 : 32, 1, i % 2 ? 0.25 : -0.2, i === 9 ? 0.16 : 0.05]), [RA_UP, RA_USTOP, 85, 0.25, -1, 0.2], [RA_UP, RA_USTOP, 50, 0, -1, 0.06, RA_USTOP], [RA_LAND, RA_LSTOP, 120, 0.15, 1, 0.3], [RA_LAND, RA_LSTOP, 110, 0, 1, 0.14, RA_LSTOP]],
    rumble: k => k < RA_UP ? 3.5 * uSpan(k, 60, 76) : k < RA_LAND ? 5 * uSpan(k, 122, RA_DOWN) + 14 * uSpan(k, RA_DOWN, RA_LAND) : 14 * (1 - uSpan(k, RA_LAND + 10, RA_LAND + 60)),
    cam(F, k) {
      const o = F.opp, mid = F.ux + F.face * 44;
      if (k < RA_UP + 3) { const n = raN(k), pun = Math.exp(-(k - RA_HIT[Math.max(0, n - 1)]) * 0.35) * 0.05; return { x: mid + F.face * uKey(k, [[0, 0], [57, 26], [74, -14]]), y: uKey(k, [[0, 480], [57, 478], [74, 505]]), z: uKey(k, [[0, 1.1], [8, 1.7, uOut], [57, 1.95], [74, 2.25]]) + pun, r: F.face * uKey(k, [[0, 0], [57, -0.03], [74, 0.045]]) }; }
      if (k < RA_DOWN) { const a = uSpan(k, RA_UP + 3, RA_SKY + 4); const ty = uKey(k, [[RA_UP + 3, 505], [RA_UP + 8, 430], [RA_SKY, RA_TOP + 20, uOut], [146, RA_TOP - 232], [RA_DOWN, RA_TOP - 250]]); return { sky: 1, x: lerp(mid, clamp(F.ux + F.face * 90, 300, W - 300), uEase(a)), y: ty, z: uKey(k, [[RA_UP + 3, 2.2], [RA_UP + 12, 1.25], [RA_SKY, 1.3], [146, 0.98], [RA_DOWN, 1.04]]), r: F.face * uKey(k, [[RA_UP, 0.04], [RA_UP + 20, -0.05], [RA_DOWN, 0.03]]) }; }
      if (k < RA_LAND) { const q = uIn((k - RA_DOWN - 1) / (RA_LAND - RA_DOWN - 1)); return { sky: 1, x: F.x + F.face * 20, y: lerp(RA_TOP - 250, H / 2, q), z: lerp(1.04, 1, q), r: F.face * lerp(0.03, -0.04, q) }; }
      return { x: F.x, y: uKey(k, [[RA_LAND, 640], [RA_LAND + 24, 420], [240, 430]]), z: uKey(k, [[RA_LAND, 1.02], [RA_LAND + 24, 1.12], [236, 1.5]]) - uSpan(k, 242, RA_END) * 0.45, r: 0 };
    },
    back(ctx, F, k, U) {
      const d = F.face, o = F.opp, s = k * 0.55;
      U.screen(() => {
        // 场景压暗：越打越暗，只剩火光
        if (k < RA_SKY || k >= RA_DOWN + 6) { ctx.globalAlpha = uKey(k, [[0, 0], [12, 0.62], [60, 0.8], [74, 0.92], [RA_UP, 0.6], [RA_LAND, 0.55], [RA_END - 20, 0.5], [RA_END, 0]]); ctx.fillStyle = '#0b0309'; ctx.fillRect(-VX - 60, -60, VW + 120, H + 120); ctx.globalAlpha = 1; }
        // 夜空：离地之后换成赤红的高空，云从身边掠过
        const sky = k < RA_DOWN ? uSpan(k, RA_UP + 8, RA_UP + 20) : 1 - uSpan(k, RA_DOWN + 11, RA_LAND - 1);
        if (sky > 0) {
          const sun = uSpan(k, 118, 160), cy = U.c.y;
          ctx.globalAlpha = sky;
          const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07030d'); g.addColorStop(0.5, '#1c0613'); g.addColorStop(1, '#4a0f14'); uFill(ctx, g);
          for (let i = 0; i < 90; i++) { const y = ((uHash(i) * 900 - cy * 0.12) % 760 + 760) % 760 - 20; ctx.globalAlpha = sky * (0.25 + 0.6 * uHash(i + 50)) * (1 - sun * 0.7); ctx.fillStyle = '#ffd9c0'; const z = 1 + uHash(i + 80) * 1.6; ctx.fillRect(-VX + uHash(i + 20) * VW, y, z, z); }
          if (sun > 0) uGlow(ctx, W / 2 - d * 90, 210, 900, '255,70,20', 0.55 * sun * sky);
          uMeteors(ctx, k, 9, 40, -d, '255,130,60', sky * (0.35 + 0.65 * sun));
          const rel = cy - RA_TOP;
          uClouds(ctx, 470 - rel * 0.35, 260, k * 0.5, '#1a0509', '#6b2320', sky); uClouds(ctx, 560 - rel * 0.6, 330, 300 + k * 0.9, '#12040a', '#8a2c22', sky);
          if (sun > 0) { ctx.globalCompositeOperation = 'lighter'; uClouds(ctx, 470 - rel * 0.35, 260, k * 0.5, '#000000', '#a03410', sky * sun * 0.7); uClouds(ctx, 560 - rel * 0.6, 330, 300 + k * 0.9, '#000000', '#c24412', sky * sun * 0.7); }
          ctx.globalAlpha = 1;
        }
      });
      // 贴身重拳：身后一圈火墙，一拳比一拳高
      if (k < RA_UP + 10) {
        const n = raN(k), suck = uSpan(k, 60, 74), out = uSpan(k, RA_UP, RA_UP + 8), mid = F.ux + d * 44;
        uFireWall(ctx, mid - 560, mid + 560, GROUND + 4, 60 + 26 * n * (1 - suck * 0.7), s, { a: Math.min(0.95, n * 0.3) * (1 - out), env: u => clamp((n - Math.abs(u - 0.5) * 9) / 7, 0, 1), rot: x => suck * (mid - x) * -0.0016 });
        uGlow(ctx, mid, GROUND, 520, '255,70,20', 0.2 + 0.02 * n, 0.3);
      }
      // 上勾：火柱从地面追着人冲上去
      if (k >= RA_UP && k < RA_SKY + 14) {
        const t = k - RA_UP, x = F.ux + d * 70, top = Math.max(o.y - 60, U.c.y - 520), a = 1 - uSpan(k, RA_SKY - 4, RA_SKY + 14);
        uGlow(ctx, x, Math.min(GROUND, U.c.y + 200), 560, '255,80,20', 0.38 * a);
        ctx.save(); ctx.beginPath(); ctx.rect(-VX - 900, -3000, VW + 1800, 3000 + GROUND + 8); ctx.clip();   // 火从地面冒出来，地面以下不画
        for (let y = GROUND + 10, i = 0; y > top + 60 && i < 22; y -= 104 + 34 * uHash(i), i++) { if (y < U.c.y - 700 || y > U.c.y + 900) continue; uFlame(ctx, x + Math.sin(i * 1.7 + t * 0.3) * 30, y, 300 + 190 * uHash(i + 6), s * 1.6 + i * 6.1, { a: a * 0.85, flip: i % 2, wide: 0.9 + 0.5 * uHash(i + 3), rot: Math.sin(i * 2.3 + t * 0.2) * 0.16 }); }
        { const y0 = Math.max(top, U.c.y - 700), g = ctx.createLinearGradient(x - 90, 0, x + 90, 0); g.addColorStop(0, 'rgba(255,90,20,0)'); g.addColorStop(0.35, 'rgba(255,140,40,0.32)'); g.addColorStop(0.5, 'rgba(255,225,150,0.6)'); g.addColorStop(0.65, 'rgba(255,140,40,0.32)'); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - 90, y0 + 90, 180, GROUND - y0); ctx.restore(); }   // 火柱中间一道热芯，把上下的火接成一条
        // 绕着火柱往上转的火星
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 0; i < 70; i++) { const an = uHash(i) * TAU + t * (0.24 + 0.2 * uHash(i + 4)), R = 60 + 90 * uHash(i + 8), yy = U.c.y + 520 - ((uHash(i + 2) * 1100 + t * (16 + 22 * uHash(i + 6))) % 1100), yb = 9 + 16 * uHash(i + 1); if (yy > GROUND || yy < top) continue; ctx.globalAlpha = a * (0.45 + 0.55 * Math.sin(an)) ; if (ctx.globalAlpha < 0.05 || Math.sin(an) < -0.8) continue; ctx.strokeStyle = i % 3 ? '#ffa03c' : '#fff0c0'; ctx.lineWidth = 0.9 + 1.8 * uHash(i + 5); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * R, yy); ctx.lineTo(x + Math.cos(an - 0.22) * R, yy + yb); ctx.stroke(); } ctx.restore();
        uFlame(ctx, x, top + 150, 330, s * 1.8, { a, wide: 0.9 });
        fbDraw(ctx, 'boom', 1.6 + t * 0.75, x + d * 50, GROUND - 175, 460, 460, { a: 1 - uSpan(t, 14, 26) }); uGlow(ctx, x + d * 50, GROUND - 175, 190, '255,190,90', 0.8 * (1 - uSpan(t, 3, 16)));
        ctx.restore();
      }
      // 太阳
      if (k >= 118 && k < RA_LAND) raDrawSun(ctx, F, k);
      if (k >= 124 && k < RA_LAND) { const e = uSpan(k, 124, 148); uRim(ctx, F, '#ffb45a', 0, -4, e); uRim(ctx, o, '#ff9a48', 0, -4, 0.9 * e); }   // 太阳从头顶照下来，两人上沿镀一圈亮边
      // 打中的一瞬间，火光从旁边照亮两人的边
      if (k < RA_UP) { const n = raN(k), e = Math.exp(-(k - RA_HIT[n - 1]) * 0.22) * 0.9 + 0.1 * n / 10; uRim(ctx, F, '#ffb060', d * 3, -2, e); uRim(ctx, o, '#ffc070', d * -3, -2, e); }
      if (k >= RA_LAND && k < RA_END - 16) { const e = 1 - uSpan(k, RA_LAND + 40, RA_END - 16); uRim(ctx, F, '#ff9a48', 0, -4, e); }
      if (k >= RA_LAND) {
        const t = k - RA_LAND, x = F.x + d * 30, fade = 1 - uSpan(k, RA_END - 24, RA_END);
        ctx.globalAlpha = fade; uCracks(ctx, x, GROUND + 10, 560, 3, '255,96,20', uOut(t / 7), (1.15 - t / 62) * fade);
        // 烧焦的坑：中间发红，边上翘起石板
        { ctx.save(); ctx.translate(x, GROUND + 12); ctx.scale(1, 0.2); const q = uOut(t / 6) * 230 + 1, g = ctx.createRadialGradient(0, 0, 0, 0, 0, q), hot = Math.max(0, 1 - t / 74); g.addColorStop(0, `rgba(${Math.round(60 + 195 * hot)},${Math.round(14 + 130 * hot)},${Math.round(8 + 50 * hot)},0.95)`); g.addColorStop(0.4, `rgba(${Math.round(30 + 170 * hot)},${Math.round(8 + 44 * hot)},8,0.9)`); g.addColorStop(0.72, 'rgba(14,6,8,0.85)'); g.addColorStop(1, 'rgba(14,6,8,0)'); ctx.globalAlpha = fade; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, q, 0, TAU); ctx.fill(); ctx.restore(); }
        uRing(ctx, x, GROUND + 4, 90 + uOut(t / 26) * 980, 26 * (1 - t / 26), '255,140,60', Math.pow(Math.max(0, 1 - t / 26), 1.8));
        // 大爆炸：身后一团大的，两边各一团小的
        fbDraw(ctx, 'ground', t * 0.46, x - 290, GROUND + 14, 780, 430, { ay: 1, a: 0.9 * fade, flip: 1 });
        fbDraw(ctx, 'ground', (t - 4) * 0.4, x + 330, GROUND + 14, 900, 350, { ay: 1, a: 0.85 * fade });
        fbDraw(ctx, 'ground', t * 0.36, x, GROUND + 22, 1180, 850, { ay: 1, a: fade });
        uSlabs(ctx, x, GROUND + 8, 24, 250, 31, t, [255, 140, 60], [20, 11, 14], -1, Math.max(0.12, 1 - t / 70), uEase(uSpan(k, RA_END - 26, RA_END - 2)));
        uGlow(ctx, x, GROUND - 120, 900, '255,110,40', Math.max(0, 0.9 - t / 34));
        uFireWall(ctx, x - 620, x + 620, GROUND + 6, 150 * uSpan(t, 8, 24) * (1 - uSpan(t, 44, 80)), s, { step: 44, seed: 9, env: u => Math.pow(uHash(Math.floor(u * 9) + 4), 0.8) * Math.sin(u * Math.PI) });
      }
    },
    front(ctx, F, k, U) {
      const d = F.face, o = F.opp, s = k * 0.55;
      if (k < RA_UP) {
        const n = raN(k), q = RA_HIT[n - 1], t = k - q, y = GROUND - (n % 2 ? 168 : 118), x = o.x - d * 10;
        // 每一拳：拳头处一团火炸开，火从背后喷出去
        for (let j = Math.max(0, n - 3); j < n; j++) { const tt = k - RA_HIT[j], yy = GROUND - (j % 2 ? 118 : 168), L = 130 + j * 30; if (tt > 13) continue;
          uFlame(ctx, x + d * 22, yy, L * (0.55 + 0.45 * uOut(tt / 4)), tt * 1.5 + j * 7, { rot: d * (Math.PI / 2 - 0.12 + 0.24 * uHash(j)), a: 1 - uSpan(tt, 4, 13), wide: 0.62 });
          fbDraw(ctx, 'boom', 1 + tt * 1.35, x + d * 16, yy, 104 + j * 7, 104 + j * 7, { a: 1 - uSpan(tt, 5, 13), rot: j * 1.7 });
          uSparks(ctx, x, yy, 12, j * 31, tt, { dir: d > 0 ? -0.15 : Math.PI + 0.15, spread: 0.8, life: 22 }); }
        uGlow(ctx, x, y, 210, '255,150,70', Math.max(0, 0.55 - t * 0.14));
        // 拳套一直烧着
        for (const h of [F.sk.hdF, F.sk.hdB]) { const p = toWorld(F, h[0], h[1]); uFlame(ctx, p[0] - d * 4, p[1] + 6, 44 + n * 2, s * 1.4 + h[0], { rot: -d * 0.7, a: 0.92 }); }
        // 蓄力：火全被吸进拳头，拳头白热
        const c = uSpan(k, 60, 76);
        if (c > 0) { const p = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          for (let i = 0; i < 40; i++) { const a = uHash(i) * TAU, ph = (uHash(i + 40) + (k - 60) * 0.055) % 1, r1 = (1 - ph) * (1 - ph) * (330 + 160 * uHash(i + 7)) + 14, r2 = r1 + 16 + 60 * (1 - ph); ctx.globalAlpha = c * ph; ctx.strokeStyle = i % 3 ? '#ff8a2c' : '#ffe0a0'; ctx.lineWidth = 1 + 1.8 * uHash(i + 5); ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(a) * r1, p[1] + Math.sin(a) * r1); ctx.lineTo(p[0] + Math.cos(a + 0.12) * r2, p[1] + Math.sin(a + 0.12) * r2); ctx.stroke(); }
          ctx.restore(); uGlow(ctx, p[0], p[1], 60 + 90 * c, '255,170,80', c); uGlow(ctx, p[0], p[1], 26 + 22 * c, '255,250,230', c); }
      }
      if (k >= RA_UP && k < RA_UP + 34) { const t = k - RA_UP, x = F.ux + d * 74;  uSparks(ctx, x, GROUND - 190, 46, 5, t, { dir: -Math.PI / 2, spread: 0.7, sp: 1.6 }); uRocks(ctx, x, GROUND, 14, 9, t, { sz: 0.7 });
        const p = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); uFlame(ctx, p[0], p[1] + 10, 130, s * 1.5, { a: 1 }); }
      if (k > RA_UP + 14 && k < 118) { const p = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); uFlame(ctx, p[0], p[1] + 10, 90, s * 1.4, {}); }
      // 对手身上还带着火，飞的时候往后拖
      if (k > RA_UP + 6 && k < RA_LAND) { const e = k < RA_DOWN ? 1 : 1.5, sk = o.sk; if (sk) for (let i = 0; i < 4; i++) { const h = i < 2 ? (i ? sk.hdB : sk.hdF) : null, p = h ? toWorld(o, h[0], h[1]) : [o.x + (i - 2.5) * 34, o.y - 70 + 14 * (i % 2)]; uFlame(ctx, p[0], p[1] + 6, (34 + 22 * uHash(i + 2)) * e, s * 1.3 + i * 6, { rot: Math.sin(k * 0.1 + i) * 0.25, a: 0.8, flip: i % 2 }); } }
      // 近处的云从镜头前掠过，挡住一点下沿
      if (k > RA_UP + 16 && k < RA_DOWN + 11) U.screen(() => { const rel = U.c.y - RA_TOP, a = uSpan(k, RA_UP + 18, RA_SKY) * (1 - uSpan(k, RA_DOWN + 2, RA_DOWN + 11)), sun = uSpan(k, 118, 160); uClouds(ctx, 520 - rel * 0.42, 360, 700 + k * 2.6, '#12040a', '#8a2c22', a * 0.92); if (sun > 0) { ctx.globalCompositeOperation = 'lighter'; uClouds(ctx, 520 - rel * 0.42, 360, 700 + k * 2.6, '#000000', '#a03410', a * sun * 0.45); } });
      if (k >= RA_DOWN && k < RA_LAND) { const p = toWorld(F, F.sk.hdF[0], F.sk.hdF[1]); uGlow(ctx, p[0], p[1], 200, '255,200,120', 0.7); }
      if (k >= RA_LAND) {
        const t = k - RA_LAND, x = F.x + d * 30;
        fbDraw(ctx, 'boom', t * 0.55, x, GROUND - 235, 640, 640, { a: 0.9 * (1 - uSpan(t, 14, 30)) });
        uGlow(ctx, x, GROUND - 190, 330, '255,170,70', 0.95 * (1 - uSpan(t, 3, 20))); uGlow(ctx, x, GROUND - 150, 210, '255,250,225', 1 - uSpan(t, 2, 15));   // 火球里面最亮、往外变橙，不是一块平的黄
        uSlabs(ctx, x, GROUND + 14, 15, 250, 37, t, [255, 140, 60], [20, 11, 14], 1, Math.max(0.12, 1 - t / 70), uEase(uSpan(k, RA_END - 26, RA_END - 2)));
        uRocks(ctx, x, GROUND, 46, 21, t, { sp: 1.15, sz: 1.1 }); uSparks(ctx, x, GROUND - 40, 120, 77, t, { sp: 1.7, life: 70, spread: 1.5 });
        for (let i = 0; i < 2; i++) { const p = toWorld(F, (i ? F.sk.hdB : F.sk.hdF)[0], (i ? F.sk.hdB : F.sk.hdF)[1]); uFlame(ctx, p[0], p[1] + 8, 60, s + i * 9, { a: 1 - uSpan(k, RA_END - 20, RA_END) }); }
      }
      U.screen(() => {
        uEmbers(ctx, 46, k, k < RA_UP ? 0.5 * uSpan(k, 0, 20) : k < RA_LAND ? 0.55 : 0.9 * (1 - uSpan(k, RA_END - 26, RA_END)), false);
        // 俯冲：竖直的速度线
        const dv = uSpan(k, RA_DOWN + 3, RA_DOWN + 8) * (k < RA_LAND ? 1 : 0) + uSpan(k, RA_UP + 4, RA_UP + 8) * (1 - uSpan(k, RA_SKY - 16, RA_SKY - 4));
        if (dv > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 44; i++) { const x = -VX + uHash(i + k * 3) * VW, L = 160 + 420 * uHash(i + 9 + k), y = uHash(i + 30 + k * 7) * (H + L) - L; ctx.globalAlpha = 0.16 * dv; ctx.fillStyle = i % 3 ? '#ff9a5a' : '#ffe9d0'; ctx.fillRect(x, y, 1 + 2.4 * uHash(i + 2), L); } ctx.restore(); }
      });
      if (k >= 118 && k < RA_DOWN) { const e = uSpan(k, 122, 150); uBacklit(ctx, F, '#2a0505', 0.42 * e); }
      uImpact(ctx, U, k, RA_LAND, F, F.x + d * 30, GROUND - 60, '#fff3dc', '#1a0408', '255,112,36', RA_LSTOP, 26, 18);
      if (k < RA_UP + 2) uImpact(ctx, U, k, RA_UP, F, o.x - d * 6, GROUND - 190, '#fff3dc', '#1a0408', '255,112,36', RA_USTOP, 14, 12);
    }
  }
};
function raDrawSun(ctx, F, k) {
  const S = raSun(F, Math.min(k, RA_DOWN)), d = F.face, r = S.r, im = IMG.fx_sun; if (r < 3 || !im) return;
  let x = S.x, y = S.y; const fall = uSpan(k, RA_DOWN, RA_DOWN + 5);
  if (k >= RA_DOWN) { x = lerp(x, F.x + d * 40, fall); y = lerp(F.y - 100 - r * 0.86 - 120, F.y - 60, fall); }
  uRays(ctx, x, y, r * 0.9, r * 4.2, k, '255,150,70', 0.8 * uSpan(r, 60, 230) * (1 - fall * 0.6));
  uGlow(ctx, x, y, r * 3.4, '255,80,20', 0.75);
  // 四面八方的火被卷进太阳里：绕着转、越靠近越快
  if (k < RA_DOWN) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; const m = lite() ? 60 : 130, e = uSpan(k, 118, 130); for (let i = 0; i < m; i++) { const u = (uHash(i) + (k - 118) * (0.012 + 0.014 * uHash(i + 3))) % 1, R = r * 0.95 + (1 - u) * (1 - u) * (240 + 420 * uHash(i + 6)), an = uHash(i + 9) * TAU + u * u * 3.4 + k * 0.01, R2 = R + 8 + 34 * (1 - u), a2 = an - 0.05 - 0.1 * u; ctx.globalAlpha = e * Math.sin(u * Math.PI) * 0.9; ctx.strokeStyle = i % 4 ? '#ff8a34' : '#ffe7a8'; ctx.lineWidth = 0.8 + 2 * uHash(i + 12); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * R, y + Math.sin(an) * R * 0.92); ctx.lineTo(x + Math.cos(a2) * R2, y + Math.sin(a2) * R2 * 0.92); ctx.stroke(); } ctx.restore(); }
  uGlow(ctx, x, y, r * 2, '255,150,60', 0.8);
  // 日冕：火舌绕一圈，往外甩；下坠时全往上拖成尾巴
  const n = lite() ? 22 : 40;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.012, up = lerp(a, Math.sin(a) * 0.35, fall), L = r * (0.42 + 0.62 * uHash(i) * uHash(i + 60)) * (1 + fall * 2.4 * (0.5 + 0.5 * Math.cos(a))); uFlame(ctx, x + Math.sin(a) * r * 0.86, y - Math.cos(a) * r * 0.86, L, k * (0.5 + 0.3 * uHash(i + 7)) + i * 5.7, { rot: up + (uHash(i + 3) - 0.5) * 0.5, flip: i % 2, wide: 2.3, a: 0.8 }); }
  ctx.save(); ctx.translate(x, y); ctx.save(); ctx.rotate(k * 0.01); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; ctx.rotate(-k * 0.017 + 2); ctx.drawImage(im, -r * 0.99, -r * 0.99, r * 1.98, r * 1.98); ctx.restore();
  // 边缘化开，不留一条硬边
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, r * 0.78, x, y, r * 1.2); g.addColorStop(0, 'rgba(255,150,50,0)'); g.addColorStop(0.45, 'rgba(255,185,90,0.62)'); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.2, 0, TAU); ctx.fill();
  ctx.restore();
  uGlow(ctx, x, y, r * 1.45, '255,205,120', 0.42);
}
