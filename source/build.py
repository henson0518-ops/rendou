#!/usr/bin/env python3
"""把 src/ 下的代码和 assets/ 素材打包成单文件 index.html，输出到仓库根目录（GitHub Pages 直接用这个文件）。

同一个 index.html 也能直接放到 claude.ai 上当页面用：在那里联机走 claude.ai 自带的实时房间，
在普通网站上联机走浏览器直连（PeerJS），游戏会自己判断。
用法：python3 source/build.py
"""
import base64, json, glob, os
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.dirname(here)  # 仓库根目录

tpl = open(os.path.join(here, 'src/template.html'), encoding='utf-8').read()
code = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(here, 'src/0*.js'))))
assets = json.load(open(os.path.join(here, 'assets/assets.json')))
for f in sorted(glob.glob(os.path.join(here, 'assets/fx/*.webp'))):   # 奥义用的火焰 / 爆炸 / 云 / 太阳 / 月亮（见 assets/fx/make/）
    assets[os.path.splitext(os.path.basename(f))[0]] = 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
voice = json.load(open(os.path.join(here, 'assets/voice.json')))   # 角色语音（mp3 的 data URI）
sfxatk = json.load(open(os.path.join(here, 'assets/sfx_atk.json')))   # 平A / 技能属性音效（CC0 真实录音拼的 mp3 data URI，见 assets/sfx_atk/）
music = {os.path.splitext(os.path.basename(f))[0]: 'data:audio/mpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(os.path.join(here, 'assets/music/*.mp3')))}   # 背景音乐「黑日之影」，切成一段一段（见 assets/music/make_music.py）
for f in sorted(glob.glob(os.path.join(here, 'assets/sfx_ui/*.mp3'))):   # 系统音效「电影重击」（点菜单、开战、防御、胜负……，见 assets/sfx_ui/make_sfx_ui.py）
    sfxatk['ui_' + os.path.splitext(os.path.basename(f))[0]] = ['data:audio/mpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode()]
for f in sorted(glob.glob(os.path.join(here, 'assets/sfx_hit/*.mp3'))):   # 打击加厚（咚 + 脆裂，三档）和隆帝第六下的两声，每种两份，文件名末尾的数字是第几份（见 assets/sfx_hit/make_sfx_hit.py）
    sfxatk.setdefault('hit_' + os.path.splitext(os.path.basename(f))[0][:-1], []).append('data:audio/mpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode())
for f in sorted(glob.glob(os.path.join(here, 'assets/sfx_dark/*.mp3'))):   # 第三个角色（暗·影刀）的整套音效：平A、技能、跳跃、奥义、K.O.，文件名末尾的数字是第几份（见 assets/sfx_dark/make_sfx_dark.py）
    k = os.path.splitext(os.path.basename(f))[0]
    sfxatk.setdefault(k if k.startswith('ko_') else k[:-1], []).append('data:audio/mpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode())
for f in sorted(glob.glob(os.path.join(here, 'assets/sfx_ko/*.mp3'))):   # K.O. 声「连环炸」：隆帝赢是火、大鼓、锣，安皇赢是雷、大钟（见 assets/sfx_ko/make_sfx_ko.py）
    sfxatk['ko_' + os.path.splitext(os.path.basename(f))[0]] = ['data:audio/mpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode()]
fonts = json.load(open(os.path.join(here, 'assets/fonts.json')))   # 界面字体（只含用到的字，见 assets/fonts/make_fonts.py）
face = ''.join('@font-face{font-family:%s;src:url(%s) format("woff2");font-weight:%s;font-display:swap}' % (n, fonts[k], w)
               for n, k, w in (('RDSerif', 'serif', '100 900'), ('RDNum', 'num', '100 900')))
tpl = tpl.replace('/*__FONTS__*/', face)
page = tpl.replace('/*__ASSETS__*/null', json.dumps(assets)).replace('/*__VOICE__*/null', json.dumps(voice)).replace('/*__SFXATK__*/null', json.dumps(sfxatk)).replace('/*__MUSIC__*/null', json.dumps(music)).replace('/*__CODE__*/', code)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)

# 浏览器直连用的 PeerJS（MIT 许可），联机时才加载
js = open(os.path.join(here, 'vendor/peerjs.min.js'), encoding='utf-8').read().replace('//# sourceMappingURL=peerjs.min.js.map', '')
open(os.path.join(out, 'peerjs.min.js'), 'w', encoding='utf-8').write(js)
open(os.path.join(out, 'peerjs.LICENSE.txt'), 'w', encoding='utf-8').write(open(os.path.join(here, 'vendor/peerjs.LICENSE'), encoding='utf-8').read())
print('index.html', len(page) // 1024, 'KB  ->', out)
