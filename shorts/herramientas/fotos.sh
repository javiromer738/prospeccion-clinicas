#!/usr/bin/env bash
# Fotos de prueba en hojas: fotos.sh <proyecto> ["01 02"] [instantes] [columnas] [ancho]   → <salida>/hoja*.jpg
H="$(cd "$(dirname "$0")" && pwd)"; P="$(cd "$1" && pwd)"; D=~/.animaciones-ia/skills; S="${SALIDA:-/tmp/fotos-short}"; cd "$P"
python3 -c 'import PIL' 2>/dev/null || pip install -q --break-system-packages pillow
L=${2:-$(ls planos/[0-9]*.json | sed 's#planos/##;s#-.*##')}; for n in $L; do ls planos/$n-*.json; done | xargs -P4 -I{} $D/animaciones/kit/.venv/bin/python $D/anim-despiece/build.py {} --preparar >/dev/null
rm -rf "$S"; mkdir -p "$S"; for j in 0 1 2 3; do f=$(echo $L | tr ' ' '\n' | awk -v j=$j 'NR%4==j' | paste -sd'|'); [ -n "$f" ] && node $H/fotos.cjs planos "$S/f" ${3:-0.12,0.5,0.95} "^($f)-" & done; wait
python3 - "$S" ${4:-6} ${5:-300} <<'P'
import glob,sys,os
from PIL import Image,ImageDraw
S,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);h=w*16//9;F=sorted(glob.glob(S+'/f/*.jpg'));n=c*3
for k in range(0,len(F),n):
    G=F[k:k+n];im=Image.new('RGB',(c*w,-(-len(G)//c)*h))
    for i,f in enumerate(G):
        a=Image.open(f).resize((w,h));d=ImageDraw.Draw(a);d.rectangle([0,h*.62,w-1,h*.78],outline='yellow');d.text((5,h-14),os.path.basename(f),fill='red');im.paste(a,(i%c*w,i//c*h))
    im.save(f'{S}/hoja{k//n}.jpg')
P
ls "$S"/hoja*.jpg
