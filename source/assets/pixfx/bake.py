#!/usr/bin/env python3
"""像素招式特效：用 Anormal VFX Pix 引擎（MIT，https://github.com/AlanUncommon/anormal-vfx-pix）
把本目录里的 *.vfx.json 配方渲染成序列帧，拼成网格精灵图，写进 ../assets.json（键名 pix_<配方名>）。

用法：python3 source/assets/pixfx/bake.py <anormal-vfx-pix 仓库路径>
需要 Node 20+ 和 Pillow。打印出的 PIX_SHEETS 表要和 src/03d_pixfx.js 里的一致。
"""
import base64, glob, io, json, os, subprocess, sys, tempfile
from PIL import Image, ImageFilter
import numpy as np

# 像素帧直接放大会有马赛克颗粒，和游戏的高清画风不搭（用户否决过），所以烘焙时柔化成光效：
# 去锯齿、暗描边按亮度变透明、亮部加一层辉光。
def soften(fr, S=1):
    """像素帧 → 柔和光效：放大去锯齿、暗描边变透明、加辉光"""
    w,h=fr.size
    a=np.asarray(fr).astype(np.float32)/255
    rgb=a[...,:3]; al=a[...,3]
    lum=(rgb*[0.3,0.55,0.15]).sum(-1)
    # 暗描边（低亮度不透明像素）淡掉：亮度决定透明度
    al2=al*np.clip((lum-0.28)/0.42,0,1)**1.2
    im=Image.fromarray((np.dstack([rgb,al2])*255).astype(np.uint8),'RGBA')
    big=im.resize((w*S,h*S),Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.7 + 0.55 * S))
    # 辉光：亮部大半径模糊
    glow=im.resize((w*S,h*S),Image.BILINEAR).filter(ImageFilter.GaussianBlur(6*S))
    g=np.asarray(glow).astype(np.float32)/255; b=np.asarray(big).astype(np.float32)/255
    ga=np.clip(g[...,3]*1.1,0,0.85)
    oa=b[...,3]+ga*(1-b[...,3])
    orgb=(b[...,:3]*b[...,3,None]+g[...,:3]*ga[...,None]*(1-b[...,3,None]))/np.maximum(oa[...,None],1e-4)
    return Image.fromarray((np.dstack([orgb,oa])*255).clip(0,255).astype(np.uint8),'RGBA')

here = os.path.dirname(os.path.abspath(__file__))
eng = os.path.join(sys.argv[1], 'vfx-studio/sdk/cli/vfx.mjs')
COLS = 8           # 每行 8 帧（整张宽 1024，手机贴图上限内）
assets_path = os.path.join(here, '..', 'assets.json')
assets = json.load(open(assets_path))
table = {}
for f in sorted(glob.glob(os.path.join(here, '*.vfx.json'))):
    name = os.path.basename(f)[:-9]
    out = tempfile.mkdtemp()
    subprocess.run(['node', eng, 'render', f, out], check=True, stdout=subprocess.DEVNULL)
    front = Image.open(glob.glob(out + '/*_front.png')[0]).convert('RGBA')
    back = Image.open(glob.glob(out + '/*_back.png')[0]).convert('RGBA')
    meta = json.load(open(glob.glob(out + '/*_meta.json')[0]))
    fw, fh, n = meta['frameWidth'], meta['frameHeight'], meta['frameCount']
    frames = []
    for i in range(n):
        fr = back.crop((i * fw, 0, i * fw + fw, fh)); fr.alpha_composite(front.crop((i * fw, 0, i * fw + fw, fh)))
        frames.append(soften(fr))
    fw, fh = frames[0].size
    while frames and frames[-1].getbbox() is None: frames.pop()     # 去掉末尾的空帧
    lead = 0
    while lead < len(frames) - 1 and frames[lead].getbbox() is None: lead += 1
    frames = frames[lead:]
    n = len(frames); rows = (n + COLS - 1) // COLS
    sheet = Image.new('RGBA', (min(n, COLS) * fw, rows * fh), (0, 0, 0, 0))
    for i, fr in enumerate(frames): sheet.paste(fr, ((i % COLS) * fw, (i // COLS) * fh))
    buf = io.BytesIO(); sheet.save(buf, 'WEBP', quality=60, alpha_quality=70, method=6)
    assets['pix_' + name] = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()
    table[name] = {'w': fw, 'h': fh, 'n': n, 'fps': meta['fps']}
    print(f'{name}: {n} 帧 {fw}x{fh}，{len(buf.getvalue()) // 1024} KB')
json.dump(assets, open(assets_path, 'w'))
print('PIX_SHEETS =', json.dumps(table))
