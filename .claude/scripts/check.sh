#!/usr/bin/env bash
# 一次做完改游戏后的检查：重新打包 → 看 index.html 和源文件是否一致 → 跑浏览器测试。
# 用法：bash .claude/scripts/check.sh [quick|all]
#   不带参数：smoke、door、dark、emote、night_check、solo_pick、net_pick、moves、scenes、net_room
#   quick：只跑 smoke、dark、emote、night_check（后三个不用浏览器，几秒钟）
#   all：再加 net_p2p、net_lobby 和 net_direct（需要先在 source/tests 里 npm install）
# 有任何一项不通过，最后会列出来，退出码为 1。
set -u
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 2
mode="${1:-default}"
case "$mode" in
  quick) tests="smoke dark emote night_check" ;;
  all) tests="smoke door dark emote night_check solo_pick net_pick moves scenes net_room net_p2p net_lobby net_direct" ;;
  default|"") tests="smoke door dark emote night_check solo_pick net_pick moves scenes net_room" ;;
  *) echo "不认识的参数：$mode（可用：quick、all）"; exit 2 ;;
esac

problems=()
tmp="$(mktemp -d)"
trap 'rm -r "$tmp"' EXIT

echo "== 1. 重新打包"
outs="index.html peerjs.min.js peerjs.LICENSE.txt"
for f in $outs; do [ -f "$f" ] && cp "$f" "$tmp/$f"; done
if ! python3 source/build.py; then
  echo "打包失败"; exit 1
fi
stale=""
for f in $outs; do
  if [ ! -f "$tmp/$f" ] || ! cmp -s "$f" "$tmp/$f"; then stale="$stale $f"; fi
done
if [ -n "$stale" ]; then
  echo "注意：打包前的$stale 和源文件对不上，现在已经重新生成。提交时要把它们一起提交。"
else
  echo "index.html 和源文件一致。"
fi

if ! python3 source/assets/fonts/make_fonts.py --check; then problems+=("字体缺字"); fi
echo
echo "== 2. 浏览器测试：$tests"
for t in $tests; do
  log="$tmp/$t.log"
  start=$(date +%s)
  timeout 900 node "source/tests/$t.js" >"$log" 2>&1
  code=$?
  secs=$(( $(date +%s) - start ))
  # 有的测试只打印不设退出码，所以也看输出里的失败标记
  bad="$(grep -E '^FAIL|PAGEERR|^CONSOLE|DIFF at frame|SCENE MISMATCH|Error:|mismatches:? [1-9]' "$log" | head -8)"
  if [ "$code" -eq 124 ]; then bad="超时（900 秒）${bad:+
$bad}"; fi
  if [ "$code" -ne 0 ] || [ -n "$bad" ]; then
    echo "✗ $t（${secs}s，退出码 $code）"
    [ -n "$bad" ] && echo "$bad" | sed 's/^/    /'
    [ -z "$bad" ] && tail -5 "$log" | sed 's/^/    /'
    problems+=("$t")
  else
    echo "✓ $t（${secs}s）"
  fi
  grep -E '^final|mismatches|advanced moves seen' "$log" | sed 's/^/    /'
done

echo
echo "截图在：${TMPDIR:-/tmp}/rendou-shots/"
if [ ${#problems[@]} -gt 0 ]; then
  echo "结果：没通过 → ${problems[*]}"
  exit 1
fi
echo "结果：全部通过"
