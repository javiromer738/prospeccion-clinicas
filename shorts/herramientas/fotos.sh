# f2.sh "01 02 03" instantes columnas ancho
S=/tmp/claude-0/s/016710909229/scratchpad; P=/home/user/prospeccion-clinicas/shorts/pascales; K=~/.animaciones-ia/skills/animaciones/kit; cd $P
L=${1:-$(seq -w 1 24)}; for n in $L; do ls planos/$n-*.json; done | xargs -P4 -I{} $K/.venv/bin/python ~/.animaciones-ia/skills/anim-despiece/build.py {} --preparar >/dev/null
rm -rf $S/fotos; i=0; set -- "$L" "$2" "$3" "$4"; for j in 0 1 2 3; do f=$(echo $L | tr ' ' '\n' | awk -v j=$j 'NR%4==j' | paste -sd'|'); [ -n "$f" ] && node $S/fotos.cjs planos $S/fotos ${2:-0.12,0.5,0.95} "^($f)-" & done; wait
rm -f $S/hoja*.jpg; cd $S; python3 - ${3:-6} ${4:-300} <<'P'
import glob,sys,os
from PIL import Image,ImageDraw
c,w=int(sys.argv[1]),int(sys.argv[2]);h=w*16//9;F=sorted(glob.glob('fotos/*.jpg'));n=c*3
for k in range(0,len(F),n):
    G=F[k:k+n];im=Image.new('RGB',(c*w,-(-len(G)//c)*h))
    for i,f in enumerate(G):
        a=Image.open(f).resize((w,h));d=ImageDraw.Draw(a);d.rectangle([0,h*.62,w-1,h*.78],outline='yellow');d.text((5,h-14),os.path.basename(f),fill='red');im.paste(a,(i%c*w,i//c*h))
    im.save(f'hoja{k//n}.jpg')
P
ls hoja*.jpg
