---
name: check
description: 改完游戏后的一键检查：重新打包 index.html，确认它和源文件一致，再跑浏览器测试（单机、招式、照片演出、联机同步）。提交或推送 main 之前用。
argument-hint: "[quick | all]"
allowed-tools: Read, Bash(bash .claude/scripts/check.sh*)
---

# /check

在仓库根目录运行：

```bash
bash .claude/scripts/check.sh $ARGUMENTS
```

- 不带参数：打包 + `smoke`、`moves`、`scenes`、`net_room`，大约 3 分钟。
- `quick`：打包 + 只跑 `smoke`，十几秒，适合改了一点画面或数值时。
- `all`：再加 `net_p2p`（需要先 `cd source/tests && npm install`）。

## 怎么看结果

1. **打包那一行说"对不上"**：说明有人改了 `source/` 却没重新打包，或者直接改了根目录的 `index.html`。脚本已经重新生成了，提交时要把 `index.html`（以及 `peerjs.min.js`、`peerjs.LICENSE.txt`，如果它们也变了）一起提交。如果是直接手改了 `index.html`，那份改动已经被覆盖，要把它挪回 `source/` 再打包。
2. **某个测试是 ✗**：把脚本列出的失败行原样告诉用户，再读 `source/tests/<名字>.js` 找出是哪一步。
   - `net_room` 里 `mismatches` 不是 0，或出现 `DIFF at frame` / `SCENE MISMATCH`：两边模拟不一致，联机会不同步。先按 CLAUDE.md 里的"联机铁律"查最近改的代码（`Math.random`、画面代码改了状态、`tick()` 读了本机的东西）。
   - `PAGEERR` / `CONSOLE`：页面报错，先看报错的那一行代码。
3. **要看画面**：截图在系统临时目录的 `rendou-shots/` 里，用 Read 打开 PNG 看。测试通过不代表画面没问题，改了界面或演出时要看一眼截图。

只汇报看到的结果，不要在测试没跑或没通过时说"没问题"。失败时不要为了通过去改测试本身，除非用户确认是测试过时了。
