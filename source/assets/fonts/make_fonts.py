#!/usr/bin/env python3
"""界面字体：从思源宋体 Heavy（Noto Serif SC Black）和 Oswald 里只挑出游戏用到的字，压成 woff2，存进 fonts.json。

为什么要挑字：完整的中文字体有 10 MB 以上，只留游戏里出现过的几百个字，大约 125 KB。
所以改了界面文字、招式名之后，如果新加了以前没用过的字，要重新跑一次：
    pip install fonttools brotli
    python3 source/assets/fonts/make_fonts.py          # 重新生成 fonts.json
    python3 source/assets/fonts/make_fonts.py --check  # 只检查有没有漏字（/check 会跑这个）
没收进去的字会用手机自带字体显示，不会报错，只是那个字的字形不一样。
原字体下载后放在系统临时目录，不进仓库。两套字体都是 SIL Open Font License 1.1（许可证在同一文件夹）。
"""
import base64, glob, io, json, os, re, sys, tempfile, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', 'src')
OUT = os.path.join(HERE, '..', 'fonts.json')
FONTS = {
    'serif': ('NotoSerifSC-Black.otf', 'https://raw.githubusercontent.com/notofonts/noto-cjk/main/Serif/SubsetOTF/SC/NotoSerifSC-Black.otf'),
    'num': ('Oswald.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/oswald/Oswald%5Bwght%5D.ttf'),
}
ASCII = ''.join(chr(c) for c in range(32, 127))
EXTRA = '·…—！？×'


def used_chars():
    """源代码里（去掉注释后）出现的所有中文字和标点。"""
    txt = ''
    for f in sorted(glob.glob(os.path.join(SRC, '*.js'))) + [os.path.join(SRC, 'template.html')]:
        s = open(f, encoding='utf-8').read()
        s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
        s = re.sub(r'(?m)(^|[^:\\\'"`])//.*$', r'\1', s)
        s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
        txt += s
    return ''.join(sorted(set(c for c in txt if ord(c) > 0x2e80)))


def fetch(name, url):
    p = os.path.join(tempfile.gettempdir(), 'rendou-fonts', name)
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        print('下载', name, '…')
        urllib.request.urlretrieve(url, p)
    return p


def subset(path, text, wght=None):
    from fontTools import subset as fs
    from fontTools.ttLib import TTFont
    f = TTFont(path)
    if wght is not None:   # Oswald 是可变字体，固定成一个粗细，体积更小
        from fontTools.varLib import instancer
        f = instancer.instantiateVariableFont(f, {'wght': wght})
    o = fs.Options(); o.flavor = 'woff2'; o.hinting = False; o.desubroutinize = True; o.layout_features = ['kern'] if wght else []
    s = fs.Subsetter(o); s.populate(text=text); s.subset(f)
    b = io.BytesIO(); f.flavor = 'woff2'; f.save(b)
    return b.getvalue()


def check():
    from fontTools.ttLib import TTFont
    data = json.load(open(OUT))
    uri = data['serif']
    f = TTFont(io.BytesIO(base64.b64decode(uri.split(',', 1)[1])))
    have = set(chr(c) for c in f.getBestCmap())
    miss = [c for c in used_chars() if c not in have]
    if miss:
        print('字体里缺这些字（会用系统字体顶上）：' + ''.join(miss))
        print('跑一次 python3 source/assets/fonts/make_fonts.py 补上')
        return 1
    print('界面字体齐全：', len(have), '个字')
    return 0


if __name__ == '__main__':
    if '--check' in sys.argv:
        try:
            sys.exit(check())
        except ImportError:
            print('没装 fonttools / brotli，跳过字体检查（pip install fonttools brotli）'); sys.exit(0)
    chars = used_chars()
    serif = subset(fetch(*FONTS['serif']), chars + ASCII + EXTRA)
    num = subset(fetch(*FONTS['num']), ASCII + EXTRA, wght=600)
    out = {'serif': 'data:font/woff2;base64,' + base64.b64encode(serif).decode(),
           'num': 'data:font/woff2;base64,' + base64.b64encode(num).decode()}
    json.dump(out, open(OUT, 'w'))
    print(f'{len(chars)} 个中文字符；宋体 {len(serif)//1024} KB，数字字体 {len(num)//1024} KB -> {os.path.relpath(OUT)}')
