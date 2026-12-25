// ================= 奥义怎么碰到人（三个人共用一套） =================
// 三个奥义都防不住，跳起来也躲不掉：只要在够得着的距离里，对手跳多高、跳到身后都抓得到。躲法只有离远一点（特写一放完就往外走、往外跳），或者正好无敌（替身、升龙起手那几帧……）。
// 看得见的和打得到的一样：冲上去抓人的，自己会跟着跳上去抓（ultRush）；推出去的那圈波，圈碰到人才算（ultRing）。
// 还没碰到人之前 F.ultLock = -1；抓到以后各自的演出接着放，在空中抓到的用 ultLift 算还差多高落地。
const ULT_GRAB = { rise: 46, soon: 9, hand: 40, fall: 9 };   // rise：一帧最多往上跟多少；soon：离碰到人还有几帧就开始往上跟；hand：抓人时自己的脚比对手低多少；fall：抓到以后几帧落回地面
const ultAim = F => { const dx = F.opp.x - F.x; if (F.ultLock < 0 && !F.ultMiss && Math.abs(dx) > 10) F.face = sgn(dx); };   // 出手前一直看着对手：从头顶跳过去也没用
// 冲上去抓人：每帧叫一次。R = { v 冲多快, near 冲到多近就停, creep 停下后还往前挪多少, x1 手伸多长 }；返回 strike 的结果（'hit' 就是抓到了）
function ultRush(F, id, R, p) {
  const o = F.opp; ultAim(F);
  const rel = Math.abs(o.x - F.x), loose = COMBO_ST.has(o.state) || DOWN_ST.has(o.state), up = GROUND - o.y;
  F.vx = rel > R.near ? F.face * R.v : F.face * (R.creep || 0);
  // 对手在空中：快碰到时脚一蹬跟着上去；还远就贴着地冲
  const n = Math.ceil(Math.max(0, rel - R.x1 - 30) / R.v) + 1, to = up > 50 && n <= ULT_GRAB.soon ? Math.min(GROUND, o.y + ULT_GRAB.hand) : GROUND;
  F.y += clamp((to - F.y) / Math.max(1, Math.min(n, 3)), -ULT_GRAB.rise, ULT_GRAB.rise);
  const uoh = GROUND - o.y, rot = o.pose.rot, r = F.strike(id, { x0: 0, x1: R.x1, y0: loose || up <= 50 ? -210 : -150, y1: R.y1 || -30 }, Object.assign({ type: 'stun', unblock: true, noScale: true, otg: true, keep: 1, clean: 1, mute: 1 }, p));
  if (r === 'hit') { F.uh = GROUND - F.y; F.uoh = uoh; F.uor = Math.atan2(Math.sin(rot), Math.cos(rot)) * (o.face === -F.face ? 1 : -1); F.uox = (o.x - F.x) * F.face; }   // 抓到那一刻：自己多高、对手多高、翻到一半转了多少、离多远
  return r;
}
// 一圈往外推的波：圆心 (x, y)、现在多大 r，碰到人身上任何一处就算
function ultRing(F, id, x, y, r, p) {
  const h = F.opp.hurt(), dx = x - clamp(x, h.x, h.x + h.w), dy = y - clamp(y, h.y, h.y + h.h);
  if (dx * dx + dy * dy > r * r) return false;
  ultAim(F); return F.strike(id, { x0: -2000, x1: 2000, y0: -2000, y1: 400 }, Object.assign({ type: 'stun', unblock: true, noScale: true, otg: true, keep: 1, clean: 1, mute: 1 }, p));
}
// 没抓到：人还在半空就落回来
const ultDrop = F => { if (F.y < GROUND) F.y = Math.min(GROUND, F.y + 16); };
// 对手空翻到一半被抓：还没转正的那一点，几帧里转回来（不是一下翻正）
const ultTurn = (F, k, n = ULT_GRAB.fall) => F.uor * (1 - uEase(k / n));
// 抓到时离地多高（h0），第 k 帧还剩多高：越落越快，fall 帧落地
const ultLift = (h0, k, n = ULT_GRAB.fall) => h0 * (1 - Math.pow(clamp(k / n, 0, 1), 2));
