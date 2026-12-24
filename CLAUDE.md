# 逆天决（原名“忍斗·双雄对决”）— 给 Claude 的说明

一个人做的 2D 格斗网页游戏。根目录的 `index.html` 是打包好的成品，推到 `main` 后 GitHub Pages 自动上线。
详细的文件说明、招式机制和测试列表在 [source/README.md](source/README.md)，动手前先读它。

## 和用户沟通

- 用户用中文，回复、提交信息、代码注释都用中文。
- 用户看不到代码细节，汇报时说"游戏里有什么变化、测过什么、结果如何"，不要贴大段代码。

## 改游戏的流程

1. 只改 `source/src/`、`source/assets/` 里的文件。**不要直接改根目录的 `index.html`、`peerjs.min.js`、`peerjs.LICENSE.txt`**，它们是打包生成的，下次打包就会被覆盖。
2. 运行 `/check`（就是 `bash .claude/scripts/check.sh`）：重新打包、确认 `index.html` 和源文件一致、跑浏览器测试。只改了一点时可以 `/check quick`。
3. 改了画面、界面或演出，要打开 `rendou-shots/` 里的截图看一眼，测试通过不代表画面对。
4. 改了招式的速度、伤害、停顿，或者加了新招，用 `/feel` 看手感表，改之前存一份、改完对比。
5. 新加的招式或机制，在 `source/tests/` 里对应的测试（多半是 `moves.js`）加上检查。
6. 推送 `main` 就是上线。没有用户明确说，不要推 `main`；在别的分支上做，开 PR 给用户看。

## 联机铁律（改模拟代码时一定要守）

联机是"帧锁定"：两边各跑同一套模拟，只交换每帧按键。两边只要有一点不一样就会不同步，而且单机测试发现不了。

- 影响胜负的随机数只能用 `SRND`。`Math.random` 和 `rnd` 只能用于纯视觉效果（粒子、抖动）。
- `render` 和各种 `draw*` 只能读状态，不能改任何模拟状态。
- `tick()` 里不能用本机才有的东西（当前时间、窗口大小、本机设置）去影响玩法。
- 联机时 `game.paused` 必须保持 `false`，菜单只是盖在上面。
- 让对战停住的演出（开场 VS、奥义、受击画面）要在 `tick()` 里按帧数开始和结束。
- 电脑 AI（`05_ai.js`）只能通过"按键"操作角色，不能直接改角色状态。联机测试的机器人也用它。

改了 `03_combat.js`、`04_fighter.js`、`05_ai.js`、`07_game.js`、`07b_scenes.js`、`08_net.js` 之后，`/check` 里的 `net_room` 必须通过且 `mismatches: 0`。

## 体积

`index.html` 大约 1.4 MB，大部分是 `assets/assets.json` 里的图片，另有约 180 KB 是嵌入的界面字体（`assets/fonts.json`）。加新图片前先压缩，并告诉用户页面会变大多少。

## 外部技能（`npx skills add` 装的，别直接改）

`.claude/skills/game-feel` 和 `.claude/skills/web-game-playtest` 来自 [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)（Apache-2.0），版本记在 `skills-lock.json`，用 `npx skills update` 更新。它们是通用写法，用在 rendou 上要注意：

- **game-feel**：里面的停顿、震屏示例是 Godot / Unity 写法，按"真实时间"计时。rendou 不能这样做：停顿是 `game.hitstop`，在 `tick()` 里按帧数倒数，两边联机必须一致；只有纯画面的东西（震屏怎么抖、闪白、粒子）才可以用 `rnd` 或本机时间。分级（小 / 中 / 大）和"减弱震屏 / 闪烁"开关的思路可以参考。改完用 `/feel` 对比停顿和震屏数字。
- **web-game-playtest**：用 JSON 写一段"按键 → 期望看到什么 → 截图"的试玩路线，适合临时检查手机横竖屏、按钮位置。跑法：`NODE_PATH=$(npm root -g) node .claude/skills/web-game-playtest/scripts/playtest.mjs --file index.html --plan 路线.json --out 新文件夹`。它和 `source/tests/` 的测试不冲突；要长期保留的检查还是写进 `source/tests/`。
