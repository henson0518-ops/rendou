// ================= 两边是同一个角色时，分清谁是谁（纯画面，只读状态） =================
// 头上一个金色小箭头 + 「你」：只有两边同一个人才画；金色 = 自己，和选人页「你」的标签同一个颜色
function drawMine(ctx) {
  const g = game, F = g.me; if (!F || g.p1.id !== g.p2.id || F.hidden > 0 || F.emoT > 0 || g.phase === 'ko' || g.phase === 'timeup' || g.cutin || g.react) return;
  const h = headWorld(F), x = clamp(h[0], -VX + 20, W + VX - 20), y = Math.max(60, h[1] - 72 + Math.sin(g.phaseT * 0.07) * 1.6);
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(0, 1); ctx.lineTo(10, -3); ctx.lineTo(0, 10); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,8,10,0.7)'; ctx.stroke(); ctx.fillStyle = '#ead2a0'; ctx.fill();
  ctx.font = `900 23px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; softText(ctx, '你', 0, -18, '#f4e2b8', 4, 0.95);
  ctx.restore();
}
// 报谁赢了：两边名字一样时，前面加上是谁的，例如「电脑·焚天隆」
function whoName(F) {
  if (!F.opp || F.name !== F.opp.name) return F.name;
  return (F === game.me ? '你' : game.online ? '对手' : game.train ? '假人' : '电脑') + '·' + F.name;
}
