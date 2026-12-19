# 源文件说明

仓库根目录的 `index.html` 是打包好的成品（GitHub Pages 直接用它）。这里是它的源文件。

## 改游戏的流程

1. 改 `src/` 里的代码，或者 `assets/` 里的素材。
2. 运行 `python3 source/build.py`，它会重新生成根目录的 `index.html`、`peerjs.min.js` 和 `peerjs.LICENSE.txt`。
3. 跑一下测试（见下面），然后提交并推送到 `main`。GitHub Pages 会在 1～2 分钟内自动更新网页。

同一个 `index.html` 也可以发布到 claude.ai 当页面用。那里的页面需要声明 `room` 能力（`{"room": {}}`），联机才会走 claude.ai 的实时房间。

## 目录

| 文件 | 内容 |
| --- | --- |
| `src/template.html` | 页面结构和样式（菜单、选人、联机界面、触屏按键） |
| `src/01_core.js` | 常量、工具函数、可设种子的随机数 `SRND`、音效与背景音乐（WebAudio 合成）、键盘输入 |
| `src/02_chars.js` | 两个角色的数据（技能、配色）、骨骼姿势系统、人物绘制 |
| `src/03_combat.js` | 粒子特效、命中判定 `applyHit`、所有招式 `ACT`、飞行道具和召唤物（荷包蛋、激光、火龙、奶牛、天雷、替身木头） |
| `src/04_fighter.js` | `Fighter`：状态机、移动跳跃、出招、受击、替身术、姿势 |
| `src/05_ai.js` | 电脑 AI（简单 / 普通 / 困难） |
| `src/06_stage.js` | 两个场地（黄昏屋顶、美食广场）的绘制 |
| `src/07_game.js` | 比赛流程、主循环、HUD、菜单、触屏按键、手机竖屏自动横过来 |
| `src/07b_scenes.js` | 照片演出：开场 VS 画面、奥义画面、被奥义打中后的受击画面、比赛结束的胜利 / 失败画面 |
| `src/08_net.js` | 联机：大厅、配对、测延迟、帧锁定同步；claude.ai 房间和浏览器直连（PeerJS）两种传输 |
| `assets/` | 抠好的两个头像（`headA.png`、`headB.png`）、奥义眼部特写（`cutA.jpg`、`cutB.jpg`）、照片演出用图（`vs` 开场、`ult` 奥义、`hit` 受击、`win` 胜利、`lose` 失败；`A` 是隆帝，`B` 是安皇）。`assets.json` 是它们压缩后的 data URI，打包时嵌进页面 |
| `vendor/` | PeerJS 1.5.5（MIT 许可） |
| `tests/` | 浏览器自动化测试 |

## 联机是怎么同步的（改代码时要注意）

联机用的是“帧锁定”：两边各自跑同一套模拟，只交换每一帧的按键，某一帧双方的按键都到了才往前算。所以**两边的模拟必须完全一致**：

- 会影响胜负的随机数只能用 `SRND`（开局时双方用同一个种子），不能用 `Math.random` 或 `rnd`。`rnd` 只用于纯视觉效果（粒子、抖动等）。
- 画面代码（`render`、各种 `draw*`）不能修改任何模拟状态。
- `tick()` 里不能读本机才有的东西（时间、窗口大小、设置等）去影响玩法。
- 联机时不能真的暂停（`game.paused` 必须保持 `false`），菜单只是盖在上面。
- 开场 VS 画面、奥义画面和受击画面会让对战停住，它们的开始、结束都在 `tick()` 里按帧数推进，两边同一帧开始；胜利 / 失败画面在比赛结束后才播，只在本机。

测试会每 60 帧比较一次两边状态的哈希值，不一致会报出来。

## 测试

需要 Node.js 和 Playwright（能 `require('playwright')` 并启动 Chromium）。

```bash
node source/tests/smoke.js        # 单机：选人、开打、放技能和奥义
node source/tests/scenes.js       # 照片演出：开场 VS 画面 → 奥义画面 → 受击画面 → 胜利画面 → 失败画面 → 结算，点击跳过
node source/tests/net_room.js     # 联机（模拟 claude.ai 实时房间，带延迟抖动）：两个 AI 打一整局，比较两边状态
cd source/tests && npm install && cd ../..
node source/tests/net_p2p.js      # 联机（浏览器直连，本机配对服务器）：邀请链接、房间已满、房间号错误、对手离开
```

截图保存在系统临时目录的 `rendou-shots` 文件夹里。
