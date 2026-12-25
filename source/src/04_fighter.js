// ================= 战斗角色 =================
const NEUTRAL = new Set(['idle', 'walk', 'guard', 'land']);
// 技能取消：技能打中后最早第几帧能取消、每段连击最多取消几次、对手处在哪些状态才算连上
// 招式最早能取消的帧：cancelF 可以是数字，也可以按角色当前状态算（比如雷鲨要等它把人甩回来）
const cancelAt = (A, F) => typeof A.cancelF === 'function' ? A.cancelF(F) : (A.cancelF || 0);
// 平A 时按住前进的走速（普通走路 4.8 的六成，和以前平A自己往前冲的距离差不多）；不按就原地打；按住后退也能平A，边打边往后退（NORM_BACK 倍）
const NORM_WALK = 2.9, NORM_BACK = 0.8;
// 平A 打中后自动跟进：对手被打退、还在硬直里时，自己往前追的速度；离对手 NORM_GAP 以内就不再往前挤
const NORM_FOLLOW = 3.4, NORM_GAP = 78;
const N6_DASH_MIN = 110;   // 第六下打中后接技能：对手被打飞离得比这远就瞬步追过去（安皇摔中的不用）
const CANCEL_GAP = 3, COMBO_ST = new Set(['hit', 'launched', 'stun']), DOWN_ST = new Set(['down', 'getup']);
// 平A打中后接的技能，最多等它 LINK_T 帧打中：这期间对手硬直不结束、倒地也能被打到
const LINK_T = 36;
// ---------- 接招（三个人共用一套）：打中以后按下一招，人会自己跟上去、对手会停在够得着的地方，普通手速也接得上 ----------
//   cost：连招里接的技能只收几成气；down：对手刚倒地的这几帧还捞得起来（只有技能行）；gap / gapS：平A / 技能跟到离对手多近；step：一帧最多跟多远；
//   air：对手在空中时停在离地多高；slip：先按技能、后按「防」差这几帧以内，也算「防＋技能」
//   同一招在一套里只有第一次有这些好处（skUsed），第六下把人打倒以后不能再用平A捞，所以一套总有尽头
const CHAIN = { cost: 0.5, down: 16, gap: 92, gapS: 124, step: 32, air: 64, slip: 5, hold: 30 };
const comboOn = F => { const o = F.opp; return o.combo > 0 && o.hp > 0 && FRAME - o.cbF <= COMBO_LONG && (COMBO_ST.has(o.state) || (o.state === 'down' && o.st <= CHAIN.down)); };
// 跳跃：squat 起跳前先蹲几帧（还在地上，会被打到）；again / soon：落地 soon 帧以内又跳，要蹲 again 帧；land 落地站稳几帧；fall 往下掉时多加的重力
//   对手正在放奥义时不蹲、不加重力，躲奥义的时机和以前一样
const JUMP = { squat: 4, again: 10, soon: 30, land: 7, fall: 0.3 };
const isAtk = A => !!A && !A.parry && !!(A.threat || A.hitF);   // 会打人的技能（变身、埋雷、看破这些不算）
const enBusy = F => ultOn(F) || COMBO_ST.has(F.state) || DOWN_ST.has(F.state) || F.state === 'held';   // 奥义还没完：在放、在挨打、倒在地上
const ultOn = o => o.state === 'ultwait' || !!(o.state === 'action' && o.act && o.act.ult);
// ---------- 看时机的规矩（三个人共用一套，数字都在这里） ----------
// 抢招：站着按下技能后的前 win 帧里，对方平A（第六下除外）正好打到 → 吃得住，技能照出，对方被弹开。按完一次，lock 帧内不再给（抢中了只等 again 帧），乱按蒙不中几次
//   take：抢中时扣原来伤害的几成；stag：对方最少愣几帧（愣到这招打中为止，最多 LINK_T 帧）；tie：两个人隔几帧以内一起出技能，就都弹开
const CLASH = { win: 10, lock: 90, again: 40, take: 0.4, stag: 26, tie: 4, back: 16 };
// 完美防御：按下防御后的前 win 帧挡到；lock：隔这么久才给下一次，连点防御不算；stag：近身的对手愣几帧，这期间按技能一定接得上
const JUST = { win: 12, lock: 40, stag: 34 };
// 防守体力：按住防御一直扣（hold，约 3 秒用完；正被打得后退的那几帧不扣），挡下一招按它的伤害扣（hit，至少 least）；用完 = 破防，愣 stun 帧，体力补满，之后 imm 帧里不扣，不会一破再破
//   松开以后先等 wait 帧，才慢慢回（regen，空到满约 5 秒）：点一下松一下不算休息。完美防御不扣
//   chip / chipN：防住技能 / 平A 时照样掉原伤害的几成
const GRD = { max: 100, hold: 100 / 180, hit: 0.4, least: 4, wait: 45, regen: 100 / 300, stun: 60, imm: 120, low: 35, chip: 0.35, chipN: 0.12 };
// 打空要还：平A打空，整下要站满 norm 帧（至少多站 least 帧）才能接下一下——出手慢的人本来就站得久，少罚一点；技能打空多站 skill 帧（只算自己身上打出去的招；飞出去的、埋在地上的还没分出中没中，不算）
const MISS = { norm: 22, least: 3, skill: 13 };
const COMBO_LONG = 210;   // 一套连了 3.5 秒以后（打中的停顿不算，看起来约 7 秒），下一下直接把人打飞出去，落地前打不到，免得没完没了（03_combat.js 的 landHit）。三个人一样
const FLOW_KEEP = 24;   // 没打中时，提前按的下一招最多记多少帧
// 安皇爆衣变身：持续帧数、力量 / 速度倍率、变身期间技能键对应的肌肉招式
const BULK_DUR = 900, BULK_DMG = 1.2, BULK_SPD = 1.1, BULK_DEF = 0.8;   // BULK_DEF：变身期间受到的伤害倍率（脂包肌抗揍）
const BULK_SKILL = { s1: 'm1', s2: 'm2', s3: 'm3', d1: 'md1', d2: 'md2', a2: 'ma2' };
// 隆帝拳王附身：持续帧数、攻速（出招动作每帧多走 0.2 帧）、速度、跳跃高度倍率、拳击招式
const BOX_DUR = 900, BOX_ATK = 0.2, BOX_SPD = 1.1, BOX_JUMP = Math.sqrt(1.1);
const BOX_SKILL = { s1: 'b1', s2: 'b2', s3: 'b3', d1: 'bd1', a2: 'ba2' };
// 奥义确定打空的那一刻（三个人的奥义都从这里走）
function ultWhiff(F) {
  F.ultMiss = true;
  if (F.en > ULT_RULE.keep) { F.enG = F.en; F.enGT = 50; F.en = ULT_RULE.keep; }
}
class Fighter {
  constructor(id, side, name) {
    this.id = id; this.ch = CHARS[id]; this.side = side; this.name = name;
    this.wins = 0; this.stats = { dmg: 0, maxCombo: 0 }; this.opp = null; this.isAI = false;
    this.emo = 0; this.emoT = 0; this.emoCd = 0;   // 头顶表情（跨回合保留，不在 reset 里清）
    this.reset();
  }
  reset() {
    this.x = this.side === 0 ? 390 : 890; this.y = GROUND; this.vx = 0; this.vy = 0; this.face = this.side === 0 ? 1 : -1;
    this.hp = this.maxHp = 1500; this.hpGhost = 1500; this.en = 20; this.ucd = 0; this.enG = 0; this.enGT = 0;   // 生命值上调 50%（原 1000）；ucd：奥义冷却还剩几帧（-1 = 奥义还没演完，0 = 能放）；enG / enGT：奥义打空前的气、气条上还亮几帧（见 ultWhiff）
    this.state = 'intro'; this.st = 0; this.act = null; this.actName = null; this.actF = 0; this.actSerial = 0;
    this.hitstun = 0; this.inv = 0; this.blockstun = 0; this.stunT = 0; this.slow = 0; this.downT = 0;
    this.cd = { s1: 0, s2: 0, s3: 0, d1: 0, d2: 0, d3: 0, a2: 0, tf: 0, s1w: 0 };   // tf：变身单独冷却，变身期间 O 键的招式不受影响 this.dashCd = 0; this.airJumps = 1; this.airDash = 1; this.airAtk = 1;
    this.combo = 0; this.comboDmg = 0; this.cbF = 0; this.cancelN = 0; this.skUsed = new Set(); this.n6Hit = false; this.kK = ''; this.kF = -99; this.jqN = 0; this.kP = 0; this.kA = -1; this.hov = 0; this.qN = false; this.qLd = ''; this.jq = 0; this.landAt = -99; this.hitSer = -1; this.hitAt = 0; this.juggle = 0; this.pullX = null; this.n6Pop = false; this.n6Snd = 0; this.oiP = 0; this.shX = 0; this.shF = -1; this.shG = 0; this.heldRot = 0; this.heldPose = ''; this.holdTh = -Math.PI / 2; this.ultLock = -1; this.ultLand = -1; this.ultMiss = false; this.flash = 0; this.squash = 0; this.hidden = 0; this.hurtT = 0; this.vCd = 0;
    this.ghosts = []; this.hitIds = new Set(); this.hitConfirm = false; this.qSk = null; this.link = null;
    this.noBelt = false; this.beltLen = 0; this.beltAmp = 0; this.flipT = -1; this.dashBack = false; this.walkDir = 1;
    this.denyT = 0;
    this.qT = 0;   // 技能途中先记下的下一招是第几帧按的
    this.qAir = false;   // 这一招是在空中先按好的（升龙、上勾、火踵打中以后）：落地出手时，对手还没站起来就接得上
    // 状态：灼烧 / 感电 / 麻痹 / 完美防御窗口 / 撞墙
    this.burn = 0; this.burnT = 0; this.shock = 0; this.shockT = 0; this.shockImm = 0; this.paraT = 0;
    this.jgWin = 0; this.jgLock = 0; this.gst = GRD.max; this.gWait = 0; this.gImm = 0; this.clT = 0; this.clLock = 0; this.clSer = -1; this.clF = 0; this.stagT = 0; this.landT = -1; this.actT = 0; this.whN = 0; this.whBig = 0; this.whNx = null; this.whQ = null; this.wallUsed = false; this.landF = -1;
    this.bulkT = 0;   // 安皇爆衣变身剩余帧数
    this.hkF = -1; this.knF = -1; this.wlH = -1; this.wlB = -1;   // 皮带飞膝：第几帧勾到、第几帧顶到；风火轮：第几帧滚到、第几帧被防住
    this.boxT = 0; this.atkAcc = 0;   // 隆帝拳王附身剩余帧数、攻速累计
    this.maskT = 0; this.hugF = -1; this.hw = 0; this.gkT = 0; this.gkS = -1; this.gkH = -1; this.gkX = 0; this.gkD = 1; this.gkF = 0; this.gkQ = 0; this.mark = 0; this.markT = 0; this.markCd = 0;   // 暗：戴口罩剩余帧数；mark 是身上被砍的影痕
    this.pose = clonePose(this.introPose()); computeSkel(this);
  }
  get grounded() { return this.y >= GROUND && this.vy >= 0; }
  setState(s) {
    if (this.state === 'action' && this.act && this.act.end && s !== 'action') this.act.end(this);
    if (s !== 'action') { this.act = null; this.actName = null; }
    if (this.id === 'dark' && (COMBO_ST.has(s) || s === 'held' || s === 'ko')) AU.play('dt_cut', { o: this.side });   // 挨打了：技能自己的声音跟着收掉
    this.state = s; this.st = 0; if (s !== 'land') this.jq = 0;
    if (s !== 'hit' && s !== 'launched' && s !== 'down' && s !== 'held' && s !== 'stun') this.oiP = 0;   // 站稳了：这套连招没把人打倒，那声「oi！」就不喊了
  }
  beginAct(name, opts) {
    const A = ACT[name], on = comboOn(this) && this.canLink(A, name);
    if (this.state === 'action' && this.act && this.act.end) this.act.end(this);
    this.jq = 0; this.state = 'action'; this.st = 0; this.act = A; this.actName = name; this.actF = 0; this.actSerial++; this.actT = FRAME; this.clT = 0; this.whQ = null;
    this.hitIds.clear(); this.hitConfirm = false; this.armorHit = false; this.qSk = null;
    if (on) { this.link = { ser: this.actSerial, t: Math.max(LINK_T, (A.hitF || 0) + 14), go: true }; if (!A.air && this.grounded && Math.abs(this.opp.x - this.x) > 20) this.face = sgn(this.opp.x - this.x); }
    this.hov = 0; this.qN = false; this.qLd = ''; if (!A.normal && !A.ult) this.skUsed.add(name);
    SFX_F = this; if (A.start) A.start(this, opts); SFX_F = null;
  }
  // 这一招算不算接招：平A 不能捞倒地的，也不能接在第六下后面（弹起来那次由 n6Loop 自己接）；变身、埋雷这些不打人的不算
  canLink(A, name) {
    if (A.ult || A === ACT.dash) return false;
    if (A.normal && A.air) return !!this.ch.airLink && this.opp.state === 'launched';   // 连招里的空中踢：对手会停在脚边，踢得到
    if (A.normal) return this.opp.state !== 'down' && !this.n6Hit;
    return isAtk(A) && !this.skUsed.has(name);
  }
  // 接招时：自己往对手身前滑，对手（在空中的）停在够得着的高度，直到打中或者 link 用完
  chase() {
    const L = this.link, A = this.act, o = this.opp;
    // 下一招已经按好了、这一招还没收完：对手快落地时先托住一下（最多 CHAIN.hold 帧）
    if ((this.qSk || this.qLd) && (this.state === 'action' ? !A.n6 && !A.ult : this.state === 'air' || this.state === 'land') && this.hov < CHAIN.hold && o.state === 'launched' && o.combo > 0 && o.hp > 0 && this.hitSer === this.actSerial && o.vy > 0 && o.y > GROUND - 96) { this.hov++; o.vy = -GRAV; o.vx *= 0.8; return; }
    if (!L || !L.go || L.ser !== this.actSerial || this.state !== 'action' || this.hitSer === this.actSerial || !comboOn(this)) return;
    if (o.state === 'launched') { const y = A.air && A.normal ? Math.min(this.y, GROUND - CHAIN.air) : GROUND - CHAIN.air; o.vy = clamp((y - o.y) * 0.22, -9, 13) - GRAV; o.vx *= 0.6; }
    const gap = A.normal ? CHAIN.gap : A.gap || CHAIN.gapS, rel = (o.x - this.x) * this.face, left = Math.max(1, (A.hitF || 6) - this.actF);
    if (this.grounded && !A.air && rel > gap && this.actF <= (A.hitF || 6) + 1) this.x = clamp(this.x + this.face * Math.min(CHAIN.step, Math.max(8, (rel - gap) / left)), ARENA_L, ARENA_R);
  }
  costOf(sk, name) { return comboOn(this) && !this.skUsed.has(name) && isAtk(ACT[name]) ? Math.ceil(sk.cost * CHAIN.cost) : sk.cost; }
  // 先按了技能、慢几帧才按到「防」：换成「防＋」的那一招（还没打到人才换，气和冷却照退）
  slipFix(inp) {
    if (!this.kK || FRAME - this.kF > CHAIN.slip || !inp.down) return false;
    const k = this.kK, d = 'd' + k[1]; this.kK = ''; if (!this.ch.skills[d]) return false;
    if (this.qSk === k) { this.qSk = d; return false; }
    const [an, sk] = this.skillOf(k); if (this.actSerial === this.kA) { if (this.hitSer !== this.actSerial && !comboOn(this)) return false; this.qSk = d; this.qT = FRAME; return false; }   // 那一招在冷却、没放出来：当作按的是「防＋」
    if (this.actName !== this.id + '_' + an || this.actF > CHAIN.slip || this.hitSer === this.actSerial || !isAtk(this.act)) return false;
    const [dn, ds] = this.skillOf(d), pay = this.kP; if (this.cd[ds.cdKey || d] > 0 || this.en + pay < ds.cost * CHAIN.cost) return false;
    this.en += pay; this.cd[sk.cdKey || k] = 0; this.skUsed.delete(this.actName); return this.trySkill(d);
  }
  endAct() {
    const A = this.act; if (A && A.end) A.end(this);
    const w = this.whiffN(A), q = this.whQ;
    this.act = null; this.actName = null; this.state = w ? 'whiff' : this.grounded ? 'idle' : 'air'; this.st = 0;
    if (!w) return;
    this.whN = w; this.whNx = A.normal ? A.next : null; this.whQ = q || this.qSk; this.qSk = null; this.whBig = A.normal ? 0 : 1;
    if (!A.normal) { popText(this.x, this.y - 262, '落空', '#b9b2c4', 20, 30); fxq(() => fxPuff(this.x + this.face * 30, GROUND - 3, 4, { dir: this.face > 0 ? 0 : Math.PI, spread: 0.4, sp: 0.8, sz: 0.7, a: 0.35 })); }
  }
  // 这一招打空了没有、要多站几帧：打中、被挡、连招途中都不罚；没有 threat 的（变身、埋雷、飞出去的拳风……）不罚
  whiffN(A) {
    if (!A || A.ult || A.air && A.normal || A.n6 || A === ACT.dash || game.phase !== 'fight' || !this.grounded || this.hp <= 0) return 0;
    if (!this.missed()) return 0;
    if (A.normal) return Math.max(MISS.least, MISS.norm - A.dur);
    return A.threat && (A.threat.kind === 'melee' || A.threat.kind === 'grab' || A.threat.kind === 'beam') ? (A.miss === undefined ? MISS.skill : A.miss) : 0;
  }
  missed() { const o = this.opp; return !this.hitConfirm && this.hitSer !== this.actSerial && this.landT < this.actT && !(o.combo > 0 && (COMBO_ST.has(o.state) || DOWN_ST.has(o.state) || o.state === 'held')); }
  // 打空以后站着收招：不能动、不能防；这时按的下一招先记着，站稳了马上出
  sWhiff(inp) {
    this.vx *= 0.8; this.physics();
    for (const k of ['s1', 's2', 's3']) if (inp.take(k)) this.whQ = inp.dn ? 'd' + k[1] : k;
    if (inp.take('atk')) this.whQ = 'atk'; if (inp.take('ult')) this.whQ = 'ult';
    if (this.st < this.whN) return;
    const q = this.whQ, nx = this.whNx; this.whQ = null; this.whNx = null; this.setState('idle'); if (Math.abs(this.opp.x - this.x) > 20) this.face = sgn(this.opp.x - this.x);
    if (game.phase !== 'fight' || !q) return;
    if (q === 'atk') { this.beginAct(nx || this.id + '_n1'); this.normWalk(inp); }
    else if (q === 'ult') { if (this.ultOk) this.startUlt(); else this.ultNo(); }
    else this.trySkill(q);
  }
  boxW(b) { const x0 = this.face > 0 ? this.x + b.x0 : this.x - b.x1; return { x: x0, y: this.y + b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 }; }
  hurt() {
    // 对面平A接的技能还没打到：倒地 / 贴地飞的人受击框放高一点，接得上（只在这一下有效）
    if (this.opp.link && (this.state === 'down' || (this.state === 'launched' && this.pose.ly > 0.5))) return { x: this.x - 62, y: this.y - 140, w: 124, h: 140 };
    if (this.state === 'down' || this.state === 'ko' || (this.state === 'launched' && this.pose.ly > 0.5)) return { x: this.x - 62, y: this.y - 44, w: 124, h: 44 };
    return { x: this.x - 30, y: this.y - 228, w: 60, h: 228 };
  }
  strike(id, box, p) {
    if (this.hitIds.has(id)) return false;
    const w = foeFirst(this); if (w === 'cut' || !overlap(this.boxW(box), this.opp.hurt())) return false;
    this.hitIds.add(id);
    const r = w ? tradeHit(this, this.opp, p, w) : applyHit(this, this.opp, p);
    if (r && r !== 'parry') this.hitConfirm = true;
    return w && this.state !== 'action' ? false : r;   // 同一刻自己也挨打了：伤害照算，但后面的动作（踢中弹起来、抱住、飞过去顶膝）不接，不然挨了打还能马上动
  }
  addGhost() {
    const sk = Object.assign({}, this.sk);
    this.ghosts.push({ x: this.x, y: this.y, face: this.face, pose: clonePose(this.pose), sk, ch: this.ch, id: this.id, noBelt: this.noBelt, bulkT: this.bulkT, boxT: this.boxT, maskT: maskOn(this) ? 1 : 0, squash: 0, life: 14 });
    if (this.ghosts.length > 8) this.ghosts.shift();
  }

  update(inp) {
    this.st++;
    if (this.opp.combo === 0) { this.cancelN = 0; this.n6Hit = false; this.skUsed.clear(); if (this.act && !this.act.normal) this.skUsed.add(this.actName); }   // 这一段连击结束，重新来过
    if (this.link && (--this.link.t <= 0 || (this.state !== 'action' && this.state !== 'ultwait'))) this.link = null;
    for (const k in this.cd) if (this.cd[k] > 0) this.cd[k]--;
    if (this.dashCd > 0) this.dashCd--; if (this.gkT > 0) this.gkT--; if (this.clT > 0) this.clT--; if (this.clLock > 0) this.clLock--; if (this.stagT > 0) this.stagT--; if (this.inv > 0) this.inv--; if (this.slow > 0) this.slow--;
    if (this.flash > 0) this.flash--; if (this.hurtT > 0) this.hurtT--; if (this.vCd > 0) this.vCd--; if (this.squash > 0) this.squash--; if (this.hidden > 0) this.hidden--; if (this.denyT > 0) this.denyT--;
    if (this.jgWin > 0) this.jgWin--; if (this.jgLock > 0) this.jgLock--; if (this.paraT > 0) this.paraT--; if (this.shockImm > 0) this.shockImm--;
    if (this.gImm > 0) this.gImm--;
    if (this.state !== 'guard') { if (this.gWait > 0) this.gWait--; else if (this.gst < GRD.max) this.gst = Math.min(GRD.max, this.gst + GRD.regen); }
    if (this.shock > 0 && --this.shockT <= 0) this.shock = 0;
    if (this.burn > 0) this.burnTick();
    if (this.shock > 0 && this.paraT <= 0 && this.hp > 0 && FRAME % (10 - this.shock * 2) === 0) {
      const a = rnd(TAU), r = rnd(28, 58), cy = this.y - 120, pa = this.paraT > 0;
      boltFx(this.x + Math.cos(a) * r, cy + Math.sin(a) * r * 1.6, this.x + rnd(-20, 20), cy + rnd(-70, 70), pa ? '#cff6ff' : '#fff3a0', pa ? 8 : 6, pa ? 2.6 : 1.5);
    }
    if (this.bulkT > 0) this.bulkTick();
    if (this.boxT > 0 && --this.boxT === 0) { poofAt(this.x, this.y - 120, 12); sfx('poof'); popText(this.x, this.y - 290, '拳王离体', '#ffd2a0', 22, 40); }
    if (this.maskT > 0 && --this.maskT === 0) { sfx('poof'); fxq(() => dkUnmask(this)); popText(this.x, this.y - 290, '影子散了', '#c9b4ff', 22, 40); }
    if (this.mark > 0 && --this.markT <= 0) this.mark = 0; if (this.markCd > 0) this.markCd--;
    if (this.enGT > 0) this.enGT--; if (this.ucd) this.ultCool(); if (game.phase === 'fight' && this.hp > 0) this.en = Math.min(100, this.en + 0.05);
    if (this.ultOk && this.hp > 0 && FRAME % 5 === 0) { if (this.id === 'red') fireAt(this.x + rnd(-35, 35), this.y - rnd(0, 40), 1, 0.8); else if (this.id === 'dark') part({ x: this.x + rnd(-44, 44), y: this.y - rnd(0, 170), vy: rnd(-2.6, -1.2), life: 28, size: rnd(1.6, 3.2), type: 'dot', col: '#a884ff', glow: true }); else sparkAt(this.x + rnd(-40, 40), this.y - rnd(20, 200), 1); }
    if (this.slow > 0 && this.st % 7 === 0) part({ x: this.x + rnd(-20, 20), y: this.y - rnd(60, 200), vy: 1, grav: 0.25, life: 24, size: 4, col: '#ffc21a', type: 'dot' });
    if (this.qSk && this.state !== 'action' && this.state !== 'whiff' && this.state !== 'air' && !NEUTRAL.has(this.state)) this.qSk = null;
    this.chase();
    switch (this.state) {
      case 'idle': case 'walk': case 'guard': case 'land': this.sNeutral(inp); break;
      case 'air': this.sAir(inp); break;
      case 'action': this.sAction(inp); break;
      case 'hit': this.sHit(inp); break;
      case 'whiff': this.sWhiff(inp); break;
      case 'launched': if (!(this.hp > 0 && this.tryEscape(inp))) this.physics(); break;
      case 'down': this.downT--; this.vx *= 0.85; this.physics(); if (this.downT <= 0) { if (this.hp <= 0) this.setState('ko'); else this.setState('getup'); } break;
      case 'getup': this.vx = 0; this.physics(); if (this.st >= 16) { this.setState('idle'); this.inv = Math.max(this.inv, 12); this.combo = 0; } break;
      case 'stun':
        this.stunT--;
        if (this.pullX !== null) { this.x += (this.pullX - this.x) * 0.25; this.vx = 0; if (Math.abs(this.pullX - this.x) < 3) this.pullX = null; } else this.vx *= 0.8;
        this.physics();
        if (this.st % 6 === 0 && this.paraT <= 0) { const h = headWorld(this); part({ x: h[0] + rnd(-30, 30), y: h[1] - 60, vy: -0.4, type: 'star', col: '#ffe14d', size: 8, life: 22, vr: 0.2 }); }
        if (this.stunT <= 0) this.setState('idle');
        break;
      case 'held': this.vx = 0; this.vy = 0; if ((this.opp.actName === 'gold_n6' || this.opp.actName === 'gold_m2') && this.hp > 0 && this.tryEscape(inp)) this.heldRot = 0; break;   // 被安皇奥义抓着：位置由对方的招式每帧摆好
      default: this.vx *= 0.85; this.physics(); break;
    }
    if (NEUTRAL.has(this.state) || this.state === 'air' || this.state === 'action' || this.state === 'whiff') {
      if (this.combo >= 4 && game.mode !== 'demo') game.comboRate = { side: this.opp.side, n: this.combo, t: 90 };
      this.combo = 0; this.juggle = 0; this.wallUsed = false; this.n6Pop = false;
    }
    if (this.hpGhost > this.hp && (this.combo === 0 || this.hp <= 0)) this.hpGhost = Math.max(this.hp, this.hpGhost - Math.max(2, (this.hpGhost - this.hp) * 0.05));
    if (this.hpGhost < this.hp) this.hpGhost = this.hp;
    for (const g of this.ghosts) g.life--;
    this.ghosts = this.ghosts.filter(g => g.life > 0);
    this.updatePose();
  }
  // 奥义冷却：气够了、冷却也好了才能放
  get ultOk() { return this.en >= ULT_COST && this.ucd === 0; }
  get ultSec() { return Math.ceil((this.ucd < 0 ? ULT_RULE.cd : this.ucd) / 60); }
  ultCool() { if (this.ucd > 0) this.ucd--; else if (!enBusy(this) && !enBusy(this.opp)) this.ucd = ULT_RULE.cd; }
  ultNo() { this.deny(this.ucd ? `奥义还要等${this.ultSec}秒` : `奥义需${ULT_COST}气`); }
  // 爆衣变身：力量 +20%（在 applyHit 里乘）、速度 +10%（spd）；时间到了穿回衣服
  get spd() { return this.bulkT > 0 ? BULK_SPD : this.boxT > 0 ? BOX_SPD : this.maskT > 0 ? MASK_SPD : 1; }
  get jmp() { return this.boxT > 0 ? BOX_JUMP : 1; }
  bulkTick() {
    if (this.hp > 0 && FRAME % 5 === 0) {   // 油汗往下滴
      part({ x: this.x + rnd(-30, 30), y: this.y - rnd(90, 230), vx: rnd(-0.6, 0.6), vy: rnd(-1.5, 0), grav: 0.32, drag: 0.99, life: 34, size: rnd(2.5, 4), type: 'dot', col: '#d8f1ff' });
    }
    if (--this.bulkT === 0) {
      poofAt(this.x, this.y - 120, 16); sfx('poof');
      popText(this.x, this.y - 290, '变身解除', '#e8dcc0', 22, 40);
    }
  }
  burnTick() {
    this.burnT--;
    if (this.burnT % 30 === 0 && game.phase === 'fight' && this.hp > 1) { const d = Math.min(this.hp - 1, 2 * this.burn); this.hp -= d; noteDmg(this.opp, this, d, 'burn'); }
    if (this.burnT <= 0) this.burn = 0;
    if (this.hp > 0 && FRAME % (5 - this.burn) === 0) fireAt(this.x + rnd(-26, 26), this.y - rnd(20, 190), 1, 0.5 + this.burn * 0.15);
  }
  // 按住防御扣体力（每帧）；扣完就破防，回 true
  guardHold() { this.gWait = GRD.wait; if (this.blockstun > 0 || this.gImm > 0 || game.phase !== 'fight') return false; this.gst -= GRD.hold; if (this.gst > 0) return false; guardBreak(this, this.face * -1); return true; }
  sNeutral(inp) {
    const o = this.opp;
    if (this.state === 'guard' && this.guardHold()) return;
    if (this.blockstun > 0) { this.blockstun--; this.state = 'guard'; this.vx *= 0.82; this.physics(); return; }
    if (this.state !== 'guard' && Math.abs(o.x - this.x) > 4) this.face = sgn(o.x - this.x);
    if (this.kK && inp.down && FRAME - this.kF <= CHAIN.slip && comboOn(this)) { const d = 'd' + this.kK[1]; this.kK = ''; if (this.trySkill(d)) return; }
    if (this.jq > 0) { this.vx *= 0.6; if (ultOn(o)) this.jq = 1; if (--this.jq > 0) this.physics(); else this.leap(inp); return; }   // 起跳前的一蹲
    if (this.state === 'land' && this.st < (comboOn(this) ? 1 : ultOn(o) ? 4 : JUMP.land)) { this.vx *= 0.6; this.physics(); return; }
    if (game.phase === 'fight' && this.tryActs(inp)) return;
    if (inp.down) {
      // 刚按下防御的几帧内挡住攻击 = 完美防御；连续乱按防御不算
      if (this.state !== 'guard') { this.state = 'guard'; this.st = 0; if (this.jgLock <= 0) this.jgWin = JUST.win; this.jgLock = JUST.lock; }
      this.vx *= 0.7;
    } else {
      if (this.state === 'guard' && Math.abs(o.x - this.x) > 4) this.face = sgn(o.x - this.x);
      const d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (d) {
        const back = d !== this.face, sp = (back ? 3.8 : 4.8) * (this.slow > 0 ? 0.55 : 1) * this.spd;
        this.vx = d * sp; this.walkDir = back ? -1 : 1;
        if (this.state !== 'walk') { this.state = 'walk'; this.st = 0; }
      } else {
        this.vx *= 0.6;
        if (this.state !== 'idle') { this.state = 'idle'; this.st = 0; }
      }
    }
    this.physics();
  }
  key(k, dn) { this.kK = dn ? '' : k; this.kF = FRAME; this.kA = this.actSerial; }
  tryActs(inp) {
    if (this.qSk) {   // 上一招途中先按好的
      const k = this.qSk, ok = !(FRAME - this.qT > FLOW_KEEP) || this.hitSer === this.actSerial, air = this.qAir && this.hitSer === this.actSerial && this.opp.combo > 0 && (this.opp.state === 'launched' || this.opp.state === 'down'); this.qSk = null; this.qAir = false;
      if (ok && k === 'ult' && this.ultOk) { this.startUlt(); return true; }
      if (ok && k === 'atk') { this.beginAct(this.id + '_n1'); this.normWalk(inp); this.physics(); return true; }
      if (ok && k !== 'ult' && k !== 'atk' && k !== 'a2' && this.trySkill(k)) { if (air && !this.link) this.link = { ser: this.actSerial, t: LINK_T }; return true; }
    }
    if (inp.take('ult')) { if (this.ultOk) { this.startUlt(); return true; } this.ultNo(); }
    for (const k of ['s1', 's2', 's3']) if (inp.take(k)) { this.key(k, inp.dn); if (this.trySkill(inp.dn ? 'd' + k[1] : k)) return true; }
    if (inp.take('atk')) { this.beginAct(this.id + '_n1'); this.normWalk(inp); this.physics(); return true; }
    if (inp.take('dash') && this.dashCd <= 0) { const d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); this.beginAct('dash', { back: d === -this.face }); this.physics(true); return true; }
    if (inp.take('jump')) { this.doJump(inp); return true; }
    return false;
  }
  // 地面平A途中的移动：没打中时只听玩家的（按住前进慢慢往前走，按住后退慢慢往后退，不按就站在原地）；打中后自动往前跟
  normWalk(inp) {
    const A = this.act;
    if (!A || !A.normal || A.air || (A.lockMove && A.lockMove(this))) return;
    const d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), o = this.opp, rel = (o.x - this.x) * this.face;
    let v = d === this.face ? NORM_WALK : d ? -NORM_WALK * NORM_BACK : 0;   // 按住后退：边打边慢慢往后退
    // 打中了：对手还在硬直里（被打退了）就自己往前跟上去，贴到身前就停；按住后退时不跟、也不退
    const hitting = COMBO_ST.has(o.state) && o.combo > 0 && rel > 0 && rel < 300;
    if (hitting && d !== -this.face && rel > NORM_GAP) v = Math.max(v, NORM_FOLLOW);
    else if (hitting && d === -this.face) v = 0;   // 正在连上：按住后退也先站住不退，连段不会因为自己退远了断掉
    this.vx = this.face * v * (this.slow > 0 ? 0.55 : 1) * this.spd;
  }
  // k：s1-s3 普通技能，d1-d3 按住↓的进阶技能，a2 空中技
  skillOf(k) {
    if (k === 's1' && this.id === 'dark' && gkCan(this)) return ['s1w', this.ch.skills.s1w];   // 隔空斩打中以后再按一次：从裂口走出来
    if (this.bulkT > 0 && BULK_SKILL[k]) return [BULK_SKILL[k], this.ch.skills[BULK_SKILL[k]]];
    if (this.maskT > 0 && MASK_SKILL[k]) return [MASK_SKILL[k], this.ch.skills[MASK_SKILL[k]]];
    if (this.boxT > 0 && BOX_SKILL[k]) return [BOX_SKILL[k], this.ch.skills[BOX_SKILL[k]]];
    return [k, this.ch.skills[k]];
  }
  trySkill(k) {
    const [an, sk] = this.skillOf(k);
    const ck = sk.cdKey || k;
    if (this.cd[ck] > 0) { this.deny('冷却中'); return false; }
    const pay = this.costOf(sk, this.id + '_' + an); if (this.en < pay) { this.deny('气不足'); return false; }
    const free = NEUTRAL.has(this.state) && this.grounded;
    this.en -= pay; this.kP = pay; this.cd[ck] = sk.cd; this.beginAct(this.id + '_' + an);
    if (free) {   // 站着放的技能：给抢招的那一小段；对手正愣着（刚被抢招或完美防御），这招一定接得上
      if (this.clLock <= 0) { this.clT = CLASH.win; this.clSer = this.actSerial; this.clF = FRAME; this.clLock = CLASH.lock; }
      if (this.opp.stagT > 0 && this.opp.state === 'hit') this.link = { ser: this.actSerial, t: LINK_T };
    }
    popText(this.x, this.y - 262, sk.name, this.ch.col, 22, 40);
    return true;
  }
  deny(msg) {
    if (this.isAI || this.denyT > 0) return;
    this.denyT = 20; sfx('deny'); popText(this.x, this.y - 262, msg, '#c8c8c8', 20, 30);
  }
  doJump(inp) {
    if (ultOn(this.opp)) { this.leap(inp); return; }
    this.setState('land'); this.jq = this.jqN = FRAME - this.landAt < JUMP.soon ? JUMP.again : JUMP.squat; this.vx *= 0.6; this.physics();
  }
  leap(inp) {
    const d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    this.vy = -17 * this.jmp; this.vx = d * 5.2 * (this.slow > 0 ? 0.6 : 1) * this.spd; this.y = GROUND - 1;
    this.setState('air'); this.airJumps = 1; this.airDash = 1; this.airAtk = 1; this.flipT = -1;
    sfx('jump' + this.id); jumpFx(this, false);   // 起跳的尘土也在 jumpFx 里（换成柔和的暗烟）
    this.physics();
  }
  startUlt() {
    if (game.cutin) return;   // 同一刻两个人一起按奥义：只放先算的那一个，另一个不扣气
    this.en -= ULT_COST; if (ULT_RULE.cd) this.ucd = -1; this.vx = 0; this.setState('ultwait'); this.ultN = (this.ultN || 0) + 1;
    // 放奥义先喊台词，说完再出招（隆帝「做么一直拍我的脸」约 1.9 秒，演出拉长到说完；安皇「妈的你」1 秒，原长就够）；按帧数算，联机两边一致
    game.cutin = { f: this, t: 0, dur: this.ch.cutDur || CUT_DUR }; sfx('cutin');
    AU.voice(this.id + 'Ult');
  }
  sAir(inp) {
    const d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (game.phase === 'fight') {
      if (inp.take('atk') && this.airAtk > 0) { this.airAtk--; this.beginAct('airk'); this.physics(); return; }
      if (inp.take('jump') && this.airJumps > 0) { this.airJumps--; this.vy = -14 * this.jmp; this.flipT = 0; if (d) this.vx = d * 5.2; sfx('air' + this.id); jumpFx(this, true); }
      if (inp.take('dash') && this.airDash > 0 && this.dashCd <= 0) { this.airDash--; this.beginAct('dash', { back: d === -this.face }); this.physics(true); return; }
      if (inp.take('s2') && this.trySkill('a2')) { this.physics(true); return; }
      // 空中技踢中弹起来以后，按的地面技能先记着，一落地就追上去
      if (this.hitSer === this.actSerial && COMBO_ST.has(this.opp.state)) { for (const k of ['s1', 's3']) if (inp.take(k)) { this.qSk = inp.dn ? 'd' + k[1] : k; this.qT = FRAME; this.qAir = true; } if (inp.take('atk')) { this.qSk = 'atk'; this.qT = FRAME; } }
    }
    if (d) { const m = 5.5 * this.spd; this.vx = clamp(this.vx + d * 0.45, -m, m); }
    if (this.flipT >= 0) this.flipT++;
    if (Math.abs(this.opp.x - this.x) > 20) this.face = sgn(this.opp.x - this.x);
    this.physics();
  }
  // 技能手感（三个人一样）：途中按的下一招先记着，不会丢；打中后到了 cancelF 就接上；到了 freeF 人就能动（按键马上听，按住方向再等 6 帧，留住帅的那一拍）
  // freeF 以后影刀该爆的照样爆（DkFuse、影牢、地刺、刀浪都是自己在算）
  dkFlow(A, f, inp) {
    const low = GROUND - this.y < 60, no = (k, sk) => { const c = this.cd[sk.cdKey || k]; if (c > FLOW_KEEP) { this.deny('冷却中'); return true; } if (this.en < (this.hitSer === this.actSerial ? this.costOf(sk, this.id + '_' + this.skillOf(k)[0]) : sk.cost * CHAIN.cost)) { this.deny('气不足'); return true; } return false; };
    for (const k of ['s1', 's2', 's3']) if (inp.take(k)) { this.key(k, inp.dn); const key = !low && !A.air && k === 's2' ? 'a2' : inp.dn ? 'd' + k[1] : k; if (!no(key, this.skillOf(key)[1])) { this.qSk = key; this.qT = FRAME; this.qAir = A.air ? !A.freeF : !low; } }
    if (inp.take('ult')) { if (this.ultOk) { this.qSk = 'ult'; this.qT = FRAME; } else this.ultNo(); }
    if (inp.take('atk')) { this.qSk = 'atk'; this.qT = FRAME; }
    const q = this.qSk, turn = () => { if (Math.abs(this.opp.x - this.x) > 20) this.face = sgn(this.opp.x - this.x); };
    if (q && q !== 'atk' && low && this.hitSer === this.actSerial && COMBO_ST.has(this.opp.state) && f >= Math.max(this.hitAt + CANCEL_GAP, cancelAt(A, this))) {
      if (q === 'ult') { this.qSk = null; turn(); cancelFx(this, 9); this.startUlt(); return true; }
      if (q !== 'a2' && !this.skUsed.has(this.id + '_' + this.skillOf(q)[0]) && this.cd[this.skillOf(q)[1].cdKey || q] <= 0) { this.qSk = null; turn(); if (this.trySkill(q)) { this.qAir = false; this.cancelN++; cancelFx(this, this.cancelN); this.physics(); return true; } }
    }
    // 自己也跟着跳高了（升龙、上勾）：打中后按 I 接空中技，按平A 接空中踢；别的技能记着，一落地就出
    if (q && !low && !A.air && this.hitSer === this.actSerial && COMBO_ST.has(this.opp.state) && f >= this.hitAt + CANCEL_GAP) {
      if (q === 'a2') { this.qSk = null; if (this.trySkill('a2')) { this.cancelN++; cancelFx(this, this.cancelN); this.physics(true); return true; } }
      else if (q === 'atk' && f >= this.hitAt + 8) { this.qSk = null; this.airAtk = 0; this.beginAct('airk'); this.physics(); return true; }
    }
    const fr = typeof A.freeF === 'function' ? A.freeF(this) : A.freeF;
    if (this.grounded && f >= fr && (this.qSk || inp.buf.length || ((inp.left || inp.right || inp.down) && f >= fr + 6))) { this.endAct(); this.sNeutral(inp); return true; }
    return false;
  }
  sAction(inp) {
    const A = this.act, f = this.actF;
    if (this.slipFix(inp)) { this.physics(); return; }
    SFX_F = this; if (A.run) A.run(this, f, inp); SFX_F = null;
    if (this.state !== 'action' || this.act !== A) return;
    if (game.phase === 'fight') {
      if (A.normal) {
        // 平A途中按技能：先记下来（后按的覆盖先按的），到能取消的那一帧马上放。
        // 这样连按平A时按的技能不会被下一下平A吃掉，按早了（还没打中）也不会丢。
        if (A.air && this.ch.airLink && this.opp.state === 'launched' && comboOn(this)) { if (inp.take('atk')) this.qLd = 'atk'; for (const k of ['s1', 's3']) if (inp.take(k)) this.qLd = inp.dn ? 'd' + k[1] : k; }   // 连招里在空中踢中了：接着按的平A、技能先记着，一落地就出
        for (const k of ['s1', 's2', 's3']) if (inp.take(k)) { this.key(k, inp.dn); const key = A.air ? (k === 's2' ? 'a2' : null) : (inp.dn ? 'd' + k[1] : k); if (key) this.qSk = key; }
        if (!A.air && inp.take('ult')) this.qSk = 'ult';
        if (this.qSk) {
          // 打中（或被防）：打中后过 CANCEL_GAP 帧就能取消，最晚不超过原来接下一下平A的帧；没打中：和接下一下平A同一帧出
          const hitF = this.hitConfirm && this.hitSer === this.actSerial ? this.hitAt + CANCEL_GAP : 99;
          const at = Math.max(cancelAt(A, this), this.hitConfirm ? Math.min(A.chain || 10, hitF) : this.whiffN(A) ? 999 : (A.chain || A.dur));
          if (f >= at) {
            const key = this.qSk, hit = this.hitSer === this.actSerial && (COMBO_ST.has(this.opp.state) || DOWN_ST.has(this.opp.state)); this.qSk = null;
            if (!A.air && Math.abs(this.opp.x - this.x) > 20) this.face = sgn(this.opp.x - this.x);   // 过肩摔把人摔到身后了：先转过来再出招
            // 第六下把人打飞了（隆帝炎·重拳、两人的远程月牙）：瞬步追到对手身前再出招，接得上
            if (hit && A.n6) this.opp.vx *= 0.3;   // 被打飞的人先别飞太远
            if (hit && !A.air && A.n6 && !(A.lockMove && A.lockMove(this)) && Math.abs(this.opp.x - this.x) > N6_DASH_MIN) {
              for (let i = 0; i < 4; i++) this.addGhost();
              this.x = clamp(this.opp.x - this.face * 80, ARENA_L, ARENA_R); dust(this.x, this.y, 6, this.face); sfx('dash');
            }
            // 打中后接的技能（hit）：技能出手前对手的硬直不会先结束，被摔倒在地也能打到（见 LINK_T），保证接得上
            if (key === 'ult') { if (this.ultOk) { this.startUlt(); if (hit) this.link = { ser: this.actSerial + 1, t: LINK_T }; return; } this.ultNo(); }
            else if ((key !== 'a2' || !this.grounded) && this.trySkill(key)) { if (hit && !this.link) this.link = { ser: this.actSerial, t: LINK_T }; this.physics(A.air); return; }
          }
        }
      }
      if (!A.normal && !A.ult && A !== ACT.dash && this.dkFlow(A, f, inp)) return;
      if (A.next && f < A.chain && inp.take('atk')) this.qN = true;   // 平A 按早了也记着，到时候就接下一下
      if (A.next && f >= A.chain && !this.qSk && this.whiffN(A)) { if (inp.take('atk') || this.qN) this.whQ = 'atk'; }   // 打空了：先记着，站稳了再接
      else if (A.next && f >= A.chain && !this.qSk && (inp.take('atk') || this.qN)) { this.beginAct(A.next); this.normWalk(inp); this.physics(); return; }
      // 技能打中后取消：对手还在硬直 / 被打飞 / 晕眩时，可以马上接另一个技能或奥义（被防住不行）
      if (!A.normal && !A.ult && A !== ACT.dash && this.hitSer === this.actSerial && f >= Math.max(this.hitAt + CANCEL_GAP, cancelAt(A, this)) && COMBO_ST.has(this.opp.state)) {
        const low = GROUND - this.y < 60;   // 只是小跳一下（连拳上勾）也算在地面，能接地面技能和奥义；跳高了只能接空中技
        for (const k of ['s1', 's2', 's3']) {
          const key = !low ? (k === 's2' ? 'a2' : null) : (inp.isD(k) ? 'd' + k[1] : k);
          if (!key || this.skUsed.has(this.id + '_' + this.skillOf(key)[0])) continue;
          if (inp.take(k) && this.trySkill(key)) { this.cancelN++; cancelFx(this, this.cancelN); this.physics(!low); return; }
        }
        if (low && inp.take('ult') && this.ultOk) { cancelFx(this, 9); this.startUlt(); return; }
      }
    }
    this.actF++;
    // 拳王附身：攻速 +20%，每 5 帧出招动作多走 1 帧（奥义和冲刺不加速）
    if (this.boxT > 0 && !A.ult && A !== ACT.dash && (this.atkAcc += BOX_ATK) >= 1) {
      this.atkAcc -= 1;
      if (this.actF < A.dur) { SFX_F = this; if (A.run) A.run(this, this.actF, inp); SFX_F = null; if (this.state !== 'action' || this.act !== A) return; this.actF++; }
    }
    this.normWalk(inp);
    this.physics(A.noGrav);
    if (this.state === 'action' && this.act === A && this.actF >= A.dur) this.endAct();
  }
  sHit(inp) {
    if (this.tryEscape(inp)) return;
    if (!this.opp.link || this.hitstun > 1) this.hitstun--;   // 对面平A接技能还没打到：先别从硬直里出来
    if (this.pullX !== null) { this.x += (this.pullX - this.x) * 0.25; this.vx = 0; if (Math.abs(this.pullX - this.x) < 3) this.pullX = null; }
    else this.vx *= 0.86;
    this.physics();
    if (this.hitstun <= 0) { this.setState('idle'); this.pullX = null; }
  }
  tryEscape(inp) {
    if (game.phase !== 'fight' || this.hp <= 0) return false;
    if (inp.take('dash')) { if (this.en >= 25) { this.doSub(); return true; } this.deny('替身术需25气'); }
    return false;
  }
  doSub() {
    const o = this.opp; this.en -= 25; this.n6Snd = 0;
    game.ents.push(new Log(this.x, this.y - 100)); poofAt(this.x, this.y - 100, 16); sfx('poof');
    const away = sgn(this.x - o.x);
    let nx = o.x + away * 260;
    if (nx < ARENA_L + 20 || nx > ARENA_R - 20) nx = o.x - away * 260;
    this.x = clamp(nx, ARENA_L + 20, ARENA_R - 20); this.y = GROUND - 150; this.vy = -3; this.vx = 0;
    this.setState('air'); this.inv = 26; this.hitstun = 0; this.pullX = null; this.combo = 0; this.juggle = 0;
    this.airJumps = 1; this.airDash = 0; this.airAtk = 1; this.flipT = -1; this.face = sgn(o.x - this.x);
    this.pose.rot = 0; this.pose.ly = 0;
    poofAt(this.x, this.y - 60, 12); popText(this.x, this.y - 150, '替身术!', '#9fe6ff', 26, 45);
  }
  physics(noGrav) {
    if (!noGrav && (this.y < GROUND || this.vy < 0)) this.vy += GRAV + (this.state === 'air' && this.vy > 0 && !ultOn(this.opp) ? JUMP.fall : 0);
    this.x += this.vx; this.y += this.vy;
    if (this.y >= GROUND) { this.y = GROUND; if (this.vy > 0) { this.vy = 0; this.onLand(); } }
    if (this.x < ARENA_L) { this.x = ARENA_L; this.wallHit(-1); }
    else if (this.x > ARENA_R) { this.x = ARENA_R; this.wallHit(1); }
  }
  // 被重击打飞撞到场地边缘：每段连击弹一次墙，可以继续追打
  wallHit(side) {
    if (this.state !== 'launched') return;
    const sp = this.vx * side;
    if (sp > 7 && !this.wallUsed && this.hp > 0 && game.phase === 'fight') {
      this.wallUsed = true; this.vx = -side * 3.2; this.vy = Math.min(this.vy, -8.5);
      const d = Math.min(this.hp - 1, 20); this.hp -= d; this.comboDmg = this.combo ? this.comboDmg : 0; this.combo++; noteDmg(this.opp, this, d, 'wall');
      game.comboPop = { side: this.opp.side, n: this.combo, dmg: this.comboDmg, t: 70 };
      game.hitstop = Math.max(game.hitstop, 6); game.shake = Math.max(game.shake, 10);
      game.zoom = 0.8; game.zx = this.x; game.zy = this.y - 110;
      wallFx(this.x + side * 16, this.y - 110, side); sfx('heavy'); sfx('wall');
      popText(this.x - side * 50, this.y - 250, '撞墙!', '#ffb36b', 30, 46);
    } else if (sp > 5) { this.vx = -side * 2.5; dust(this.x, this.y - 80, 6); }
  }
  onLand() {
    if (this.state === 'air') { this.setState('land'); this.landAt = FRAME; this.vx *= 0.3; landFx(this); sfx('land' + this.id); this.flipT = -1; this.pose.rot = 0; }
    else if (this.state === 'launched') {
      if (this.hp <= 0) this.setState('ko'); else { this.setState('down'); this.downT = 40; }
      this.vx *= 0.5; dust(this.x, GROUND, 10); if (this.hp > 0 && !this.opp.qSk && !this.opp.link) knockCry(this);   // 连招最后真的倒地：补喊那声「oi！」；对面马上又要接技能的话再等等
      if (this.hp <= 0) { sfx(game.koUlt ? 'slam' : 'koland_' + game.koBy); game.shake = Math.max(game.shake, 12); } else { sfx(this.n6Snd ? 'n6down' : 'slam'); this.n6Snd = 0; game.shake = Math.max(game.shake, 5); }   // 被 K.O. 的人摔到地上：低沉的轰响 + 骨头声
    } else if (this.state === 'action' && this.act && this.act.landEnd) { const q = this.qLd; this.endAct(); this.setState('land'); dust(this.x, GROUND, 4); if (q) { this.qSk = q; this.qT = FRAME; this.qAir = true; this.qLd = ''; } }
    this.airJumps = 1; this.airDash = 1; this.airAtk = 1;
  }
  updatePose() {
    const t = this.targetPose();
    let k = 0.3;
    if (this.state === 'action' || this.state === 'hit' || this.state === 'launched') k = 0.5;
    else if (this.state === 'getup') k = 0.22;
    lerpPose(this.pose, t, this.state === 'held' ? 0.6 : k);
    if (this.state === 'held') { this.pose.rot = this.heldRot; this.pose.bob = 0; this.pose.ly = 0; }
    if (this.flipT >= 0 && this.state === 'air') {
      if (this.flipT >= 22) { this.flipT = -1; this.pose.rot = 0; } else this.pose.rot = this.flipT / 22 * TAU;
    }
    computeSkel(this);
  }
  targetPose() {
    const t = this.st;
    switch (this.state) {
      case 'intro': return this.introPose();
      case 'idle': if (this.boxT > 0) return this.boxStance(0);
      if (this.id === 'dark') return this.knifeStance(0);
      { const b = Math.sin(FRAME * 0.09 + this.side * 2); return P({ bob: b * 2.5 + 2, aF: [0.75 + b * 0.05, 1.55], aB: [0.45 - b * 0.04, 1.85] }); }
      case 'walk': if (this.boxT > 0) return this.boxStance(this.walkDir); if (this.id === 'dark') return this.knifeStance(this.walkDir);
      {
        const ph = FRAME * 0.24 * this.walkDir, s = Math.sin(ph);
        return P({ lean: 0.15, bob: 3 - Math.abs(Math.cos(ph)) * 3, lF: [0.1 + 0.55 * s, -0.15 - 0.6 * Math.max(0, -Math.cos(ph))], lB: [0.1 - 0.55 * s, -0.15 - 0.6 * Math.max(0, Math.cos(ph))], aF: [0.8 - 0.2 * s, 1.5], aB: [0.5 + 0.2 * s, 1.8] });
      }
      case 'guard': if (this.id === 'dark') return dkGuardPose(this); return P({ lean: -0.05, bob: 6, aF: [0.95, 1.95], aB: [1.15, 1.75], lF: [0.55, -0.75], lB: [-0.4, -0.35], hd: 0.05 });
      case 'whiff': { const u = Math.min(1, t / 4) * (1 - clamp((t - this.whN + 4) / 5, 0, 1)); return this.whBig ? P({ lean: 0.12 + 0.34 * u, bob: 3 + 9 * u, hd: 0.3 * u, aF: [0.75 - 0.35 * u, 1.5 - 1.1 * u], aB: [0.45 - 0.75 * u, 1.8 - 1.35 * u], lF: [0.3 + 0.35 * u, -0.2 - 0.6 * u], lB: [-0.3 - 0.1 * u, -0.1 - 0.25 * u] }) : P({ lean: 0.1 + 0.2 * u, bob: 2 + 4 * u, hd: 0.12 * u, aF: [1.2, 0.35], aB: [0.2, 1.2], lF: [0.5, -0.4], lB: [-0.4, -0.1] }); }
      case 'land': return P({ bob: 10, lF: [0.7, -1.1], lB: [-0.3, -0.8] });
      case 'air': if (this.id === 'dark') return dkAirPose(this); return this.vy < 0 ? P({ lean: 0.05, lF: [0.95, -1.5], lB: [-0.2, -0.7], aF: [2.2, 0.6], aB: [-0.8, 0.4] }) : P({ lean: 0.1, lF: [0.45, -0.45], lB: [-0.3, -0.35], aF: [1.8, 0.3], aB: [-1.5, 0.3] });
      case 'action': return this.act.pose(this, this.actF);
      case 'hit': return P({ lean: -0.35, hd: -0.3, aF: [0.4, 0.6], aB: [-0.5, 0.4], lF: [0.35, -0.2], lB: [-0.35, -0.2], bob: 2 });
      case 'launched': return P({ rot: -0.55 + Math.sin(t * 0.3) * 0.1, lean: -0.3, aF: [2.6, 0.3], aB: [2.2, 0.4], lF: [0.6, -0.5], lB: [0.2, -0.8], hd: -0.4 });
      case 'down': case 'ko': return P({ ly: 1, rot: -Math.PI / 2, lean: 0, aF: [2.6, 0.2], aB: [2.9, 0.1], lF: [0.15, -0.05], lB: [-0.05, -0.1], hd: this.state === 'ko' ? 0.5 : 0.2 });
      case 'getup': return P({ bob: 16, lean: 0.3, lF: [1.0, -1.8], lB: [-0.3, -1.2], aF: [0.6, 1.2], aB: [0.2, 1.5] });
      case 'stun': return P({ lean: 0.15 + Math.sin(t * 0.12) * 0.12, hd: Math.sin(t * 0.09) * 0.3, aF: [0.15, 0.2], aB: [-0.15, 0.2], lF: [0.3 + Math.sin(t * 0.1) * 0.1, -0.2], lB: [-0.25, -0.1], bob: 3 });
      case 'held': if (HELD_POSE[this.heldPose]) return HELD_POSE[this.heldPose];
        return P({ lean: -0.2, hd: -0.5, aF: [2.7, 0.4], aB: [2.3, 0.5], lF: [0.25, -0.1], lB: [-0.2, -0.15] });   // 被抡着：手臂甩开、腿被夹住
      case 'win': return this.winPose();
      case 'ultwait': return P({ lean: -0.1, bob: 6, aF: [0.4, 2.3], aB: [0.5, 2.2], lF: [0.6, -0.8], lB: [-0.5, -0.4] });
    }
    return P({});
  }
  // 拳击步：双拳护脸，脚下一直前后小跳着晃
  boxStance(dir) {
    const ph = FRAME * (dir ? 0.32 : 0.26), s = Math.sin(ph), c = Math.cos(ph);
    return P({ lean: 0.2 + s * 0.05, bob: 5 - Math.abs(c) * 7, hd: 0.08 + s * 0.04,
      aF: [0.75 + s * 0.08, 2.3], aB: [0.55 - s * 0.06, 2.4],
      lF: [0.45 + s * 0.22 * (dir || 1), -0.35 - Math.max(0, c) * 0.35], lB: [-0.35 + s * 0.22 * (dir || 1), -0.2 - Math.max(0, -c) * 0.35] });
  }
  // 拿刀的站法写在 03l_dark.js（KNIFE_ST）
  knifeStance(dir) { return dkStand(this, dir); }
  introPose() {
    if (this.id === 'dark') return P({ lean: 0.0, aF: [0.6, 1.42], aB: [-0.2, 0.3], lF: [0.24, -0.12], lB: [-0.22, -0.05] });   // 照参考照：小刀举在胸前
    return this.id === 'red'
      ? P({ lean: 0.0, aF: [0.65, 2.25], aB: [0.75, 2.05], lF: [0.25, -0.1], lB: [-0.2, -0.05] })
      : P({ lean: -0.05, aF: [2.3, 1.35], aB: [0.25, 0.3], lF: [0.25, -0.1], lB: [-0.2, -0.05] });
  }
  winPose() {
    const t = this.st;
    if (this.id === 'dark') return P({ lean: -0.04, aF: [0.7, 1.36 + Math.sin(t * 0.1) * 0.12], aB: [-0.25, 0.35], lF: [0.26, -0.12], lB: [-0.24, -0.05], hd: -0.05 + Math.sin(t * 0.08) * 0.05, bob: -Math.abs(Math.sin(t * 0.1)) * 3 });
    return this.id === 'red'
      ? P({ lean: -0.08, aF: [2.6, 0.45], aB: [0.3, 0.4], prop: 'phone', lF: [0.25, -0.1], lB: [-0.25, -0.05], hd: Math.sin(t * 0.1) * 0.06, bob: -Math.abs(Math.sin(t * 0.12)) * 5 })
      : P({ lean: -0.05, aF: [2.3, 1.35], aB: [2.9, 0.2], lF: [0.25, -0.1], lB: [-0.25, -0.05], bob: -Math.abs(Math.sin(t * 0.12)) * 4 });
  }
}

// 气满时身后那团光：渐变只画一次，之后只改浓淡
const HALO = {};
function ultHalo(rgb) { if (HALO[rgb]) return HALO[rgb]; const c = document.createElement('canvas'); c.width = c.height = 150; const x = c.getContext('2d'), g = x.createRadialGradient(75, 75, 5, 75, 75, 75); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 150, 150); return (HALO[rgb] = c); }
function renderFighter(ctx, F) {
  for (const g of F.ghosts.slice(-3)) { ctx.globalAlpha = g.life / 14 * 0.26; drawFighter(ctx, g, F.ch.col); }
  ctx.globalAlpha = 1;
  if (F.hidden > 0) return;
  const UV = ultView();   // 奥义演出里不画平时的气场光
  if (!UV) drawAura(ctx, F);
  if (!UV && F.ultOk && F.hp > 0 && F.state !== 'ko') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const a = 0.22 + 0.1 * Math.sin(FRAME * 0.15);
ctx.globalAlpha = a; ctx.drawImage(ultHalo(F.ch.rgb), F.x - 150, F.y - 260, 300, 300); ctx.restore();
  }
  const blink = F.inv > 0 && (F.state === 'idle' || F.state === 'walk' || F.state === 'air' || F.state === 'land') && FRAME % 6 < 3;
  ctx.globalAlpha = blink ? 0.55 : 1;
  // 命中停顿里，挨打的人原地哆嗦（格斗游戏的“受击震动”），只是画的位置偏一下
  const shiver = game.hitstop > 0 && (F.state === 'hit' || F.state === 'launched' || F.state === 'stun' || F.state === 'held') ? Math.min(6, 2 + game.hitstop * 0.35) : 0;
  if (shiver) { ctx.save(); ctx.translate(rnd(-shiver, shiver), rnd(-shiver, shiver) * 0.4); }
  drawGuardBack(ctx, F);   // 防守时的边缘光（画在身后）
  drawFighter(ctx, F, null);
  if (shiver) ctx.restore();
  if (F.slow > 0) { ctx.globalAlpha = 0.18; drawFighter(ctx, F, '#ffc21a'); }
  if (F.burn > 0) { ctx.globalAlpha = 0.07 * F.burn + 0.05 * Math.sin(FRAME * 0.4); drawFighter(ctx, F, '#ff5a1f'); }
  if (F.paraT > 0) { ctx.globalAlpha = 0.3 + 0.2 * Math.sin(FRAME * 1.3); drawFighter(ctx, F, '#bfefff'); }
  if (F.state === 'action' && F.act && F.act.parry && F.actF <= F.act.parry) { ctx.globalAlpha = 0.16 + 0.1 * Math.sin(FRAME * 0.6); drawFighter(ctx, F, '#ffe680'); }
  if (F.flash > 0) { ctx.globalAlpha = F.flash / 7 * 0.45; drawFighter(ctx, F, '#ffffff'); }
  else if (F.hurtT > 36 && F.hp > 0) { ctx.globalAlpha = (F.hurtT - 36) / 9 * 0.32; drawFighter(ctx, F, '#ff1a2a'); }   // 白闪过后泛一下红：打到肉了
  ctx.globalAlpha = 1;
  drawGuard(ctx, F);   // 防守特效（纯画面）
  if (F.state === 'stun' && F.paraT <= 0) {
    const h = headWorld(F);
    ctx.fillStyle = '#ffe14d';
    for (let i = 0; i < 3; i++) { const a = FRAME * 0.15 + i * TAU / 3; star(ctx, h[0] + Math.cos(a) * 44, h[1] - 62 + Math.sin(a) * 12, 9, a); }
  }
}
function drawShadow(ctx, F) {
  const hgt = GROUND - F.y, k = clamp(1 - hgt / 400, 0.3, 1);
  const w = (F.state === 'down' || F.state === 'ko') ? 110 : 62;
  ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`;
  ctx.beginPath(); ctx.ellipse(F.x, GROUND + 4, w * k, 11 * k, 0, 0, TAU); ctx.fill();
}
