// ================= 像素招式特效（纯画面，不碰对战状态） =================
// 序列帧精灵图由 Anormal VFX Pix 引擎（MIT，github.com/AlanUncommon/anormal-vfx-pix）离线渲染：
// 配方在 source/assets/pixfx/*.vfx.json，用 bake.py 渲染后拼成网格图写进 assets.json（键名 pix_<名字>）。
// 每帧 8 列排开；n 帧数、fps 播放帧率（游戏 60 帧 / 秒，按真实比例换算）。改了配方重新烘焙后，这张表要跟着 bake.py 打印的更新。
const PIX_SHEETS = {
  box_hit: { w: 128, h: 128, n: 11, fps: 24 },
  bulk_hit: { w: 128, h: 128, n: 11, fps: 24 },
  burn_boom: { w: 128, h: 128, n: 11, fps: 24 },
  fire_boom: { w: 128, h: 128, n: 39, fps: 24 },
  fire_hit: { w: 128, h: 128, n: 11, fps: 24 },
  flame_slash: { w: 128, h: 128, n: 10, fps: 24 },
  para: { w: 128, h: 128, n: 36, fps: 24 },
  volt_hit: { w: 128, h: 128, n: 11, fps: 24 }
};
const PIX_COLS = 8;
// 放一个像素特效：size = 画出来的边长（游戏坐标）；dir = 左右翻转；ay = 锚点在帧里的纵向位置（0.5 中心，1 底边）
// 走 part()：联机回滚重算时会进 FXQ，不会重复播放
function pixFx(name, x, y, size, o = {}) {
  const S = PIX_SHEETS[name]; if (!S) return;
  const life = Math.ceil(S.n * 60 / S.fps);
  part({ x, y, type: 'pix', sheet: name, size, rot: o.dir || 1, life, drag: 1, glow: !!o.add, ay: o.ay === undefined ? 0.5 : o.ay, ang: o.ang || 0, vx: o.vx || 0, a: o.a || 1 });
}
function drawPix(ctx, p) {
  const S = PIX_SHEETS[p.sheet], im = IMG['pix_' + p.sheet]; if (!S || !im) return;
  const i = Math.min(S.n - 1, Math.floor((p.max - p.life) * S.fps / 60));
  const sx = (i % PIX_COLS) * S.w, sy = Math.floor(i / PIX_COLS) * S.h, z = p.size;
  ctx.save(); ctx.globalAlpha = p.a; ctx.translate(p.x, p.y); if (p.ang) ctx.rotate(p.ang); ctx.scale(p.rot, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, sx, sy, S.w, S.h, -z / 2, -z * p.ay, z, z * S.h / S.w);
  ctx.restore();
}
// 命中时按招式风格叠一层像素爆点（vfxHit 里调用）：重击大、轻击小；雷电系每一下都有
const PIX_HIT = { fire: 'fire_hit', box: 'box_hit', volt: 'volt_hit', bulk: 'bulk_hit' };
function pixHit(S, x, y, dmg, big, dirX) {
  const name = PIX_HIT[S.kind]; if (!name) return;
  if (!big && S.kind !== 'volt' && dmg < 25) return;
  pixFx(name, x, y, big ? (dmg >= 70 ? 256 : 208) : 128, { dir: dirX || 1 });
}
