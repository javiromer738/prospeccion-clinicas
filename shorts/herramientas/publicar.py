"""Publica un short ya subido a Zernio en TikTok e Instagram, con sus etiquetas.
   python3 publicar.py <carpeta> <url pública del vídeo> [--de-verdad]     (sin --de-verdad solo valida)
La clave de Zernio la pone el proxy del entorno: aquí no va ninguna."""
import json, re, subprocess, sys, time, uuid
from pathlib import Path
A = 'https://api.zernio.com/v2/'
def c(m, p, b=None, k=None):
    a = ['curl', '-sS', '-m', '60', '-w', '\n%{http_code}', '-X', m, A + p]
    if b is not None: a += ['-H', 'Content-Type: application/json', '-d', json.dumps(b)]
    if k: a += ['-H', 'Idempotency-Key: ' + k]
    r = subprocess.run(a, capture_output=True, text=True).stdout.rsplit('\n', 1)
    try: return r[-1], json.loads(r[0])
    except Exception: return r[-1], r[0]
t = (Path(sys.argv[1]) / 'publicar.txt').read_text(); url = sys.argv[2]
sec = lambda n: re.search(r'===== ' + n + r' =====\n(.*?)(?=\n\n\n=====|\Z)', t, re.S).group(1).strip().replace('Título: ', '', 1)
P = [('TIKTOK', dict(platform='tiktok', accountId='6b34279c5518c240013b5fc6', platformOptions=dict(privacyLevel='PUBLIC_TO_EVERYONE', allowComment=True, allowDuet=True, allowStitch=True, videoMadeWithAi=True, commercialContentType='brand_organic', contentPreviewConfirmed=True, expressConsentGiven=True))),
     ('INSTAGRAM REELS', dict(platform='instagram', accountId='6b342878dacd0d76dbedce22', platformOptions=dict(shareToFeed=True, isAiGenerated=True)))]
B = [dict(content=sec(n), mediaItems=[dict(type='video', url=url)], platforms=[p]) for n, p in P]
for b in B:
    s, d = c('POST', 'posts/validations', b); print('valida', b['platforms'][0]['platform'], s, d)
    if s != '200' or not d.get('valid'): sys.exit('no pasa la validación: no se publica nada')
if '--de-verdad' not in sys.argv: sys.exit()
ids = []
for b in B:
    s, d = c('POST', 'posts', {**b, 'publishNow': True}, str(uuid.uuid4())); i = d.get('id') if isinstance(d, dict) else None
    print('publica', b['platforms'][0]['platform'], s, i or d); ids += [i] if i else []
for _ in range(14):
    time.sleep(10); st = []
    for i in ids:
        g = c('GET', 'posts/' + i)[1]; q = g['platforms'][0]; st.append((q['platform'], q['status'], q['platformPostUrl'], q['error'], q['platformError']))
    if all(x[1] == 'failed' or (x[1] == 'published' and x[2]) for x in st): break
print(*st, sep='\n')
