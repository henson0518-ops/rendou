// ================= 选人页：双方并排（你 / 对手） =================
// 联机、人机、训练场都能用的一层界面：顶上两边各一个位置（头像、名字、定了没），每张人物卡上挂着是谁在选。
// 纯界面，只管显示，不管谁能选、什么时候开打。用法：
//   seatShow({ me: { id: 'red', name: '焚天隆', lock: false, note: '正在选', tag: '你' }, op: { id: 'dark', ... tag: '对手' } });
//     id   亮着哪个角色（CHARS 里的编号；还不知道就给 null）
//     lock 定了没：定了标签变实心、写上「已定」，那个人物摆一下姿势
//     name 位置上写的名字，不给就用 SETTINGS.names；note 名字下面那行小字；tag 标签上的字，不给就是「你」「对手」
//     taken 这个角色被这一边拿走了、别人不能再选（联机用）：那张卡变暗，写「已被选」
//     active 现在正在替这一边选（单机用）：位置下面多一条线
//   再给一个 click: s => {} 的话，两个位置就点得下去，s 是 'me' 或 'op'（联机不给，点了没反应）
//   seatShow(null);   收起来，选人页回到原来的样子
// 「你」那张卡就是选人页本来的大卡（SETTINGS.pc），所以 me.id 要和 SETTINGS.pc 一样；对手那张卡亮一半、宽一点。
// 人机 / 训练场用法见 07i_solo.js：那边正在选对手时，大卡换成对手（.sel.foe）。
// 两个位置中间是 #seatMid，放倒数、VS 之类；联机的倒数在 08b_pick.js 里填。每帧都可以叫，没变化就不动页面。
const SEAT = { me: null, op: null, key: '', click: null };
// 这张卡亮多少：2 = 大卡（正在选的那一边）全亮，1 = 另一边那张，亮一半，0 = 压暗。选人页画人物时照这个
const selLit = id => (selId() === id ? 2 : SEAT.op && SEAT.op.taken && SEAT.op.id === id ? 0 : [SEAT.me, SEAT.op].some(o => !!o && o.id === id) ? 1 : 0);
function seatShow(v) {
  SEAT.click = v && v.click || null;
  const key = v ? JSON.stringify([v.me, v.op, !!v.click]) : '';
  if (key === SEAT.key) return; SEAT.key = key;
  const box = document.querySelector('.sel'), old = [SEAT.me, SEAT.op];
  SEAT.me = v ? v.me : null; SEAT.op = v ? v.op : null;
  box.classList.toggle('duo', !!v); box.classList.toggle('locked', !!v && !!v.me.lock);
  const D = { me: '你', op: '对手' };
  ['me', 'op'].forEach((s, i) => {
    const o = SEAT[s], was = old[i];
    for (const c of document.querySelectorAll('.card')) {
      const mine = !!o && c.dataset.id === o.id, t = c.querySelector('.who .' + s);
      c.classList.toggle(s === 'me' ? 'mine' : 'opp', mine); if (s === 'op') c.classList.toggle('tk', mine && !!o.taken); if (!t) continue;
      t.classList.toggle('show', mine); if (mine) { t.classList.toggle('lk', !!o.lock); t.textContent = o.tag || D[s]; }
    }
    if (!o) return;
    if (o.lock && was && !was.lock && o.id && SELF.pop[o.id] !== undefined) SELF.pop[o.id] = 50;   // 定下来的那一下，人物摆个姿势
    const el = $(s === 'me' ? 'seatMe' : 'seatOp'), ch = CHARS[o.id], im = el.querySelector('img');
    if (!was || was.id !== o.id) { if (ch && IMG[ch.head]) { im.src = IMG[ch.head].src; im.style.visibility = ''; } else im.style.visibility = 'hidden'; }
    el.classList.toggle('lk', !!o.lock); el.classList.toggle('act', !!o.active); el.classList.toggle('tap', !!SEAT.click);
    el.onclick = () => { if (SEAT.click) SEAT.click(s); };
    el.querySelector('i').textContent = o.tag || D[s];
    el.querySelector('b').textContent = o.name || (ch ? SETTINGS.names[o.id] : '…');
    el.querySelector('span').textContent = o.note || (o.lock ? '已定' : '正在选');
  });
}
