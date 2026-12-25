cd /tmp/w/s5
run(){ SS=3 PPU=240 timeout 300 python3 -I -c "import sys;sys.path.insert(0,'.');sys.argv=['spear.py','$1'];exec(open('spear.py').read())"; }
run lm & run lt & wait; run lr & run lh & wait
python3 - <<'P'
from PIL import Image
import os
D='/tmp/w/gu/source/assets/fx/'
for n in('lh','lm','lt','lr'):
    i=Image.open('n_%s.png'%n);i.save(D+'fx_gl_%s.webp'%n,quality=78,alpha_quality=85,method=6);print(n,i.size,os.path.getsize(D+'fx_gl_%s.webp'%n)//1024)
P
