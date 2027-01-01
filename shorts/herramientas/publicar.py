"""Sube un short a Zernio y lo publica en TikTok e Instagram, con sus etiquetas.
   python3 publicar.py <carpeta>                          solo valida los textos y las cuentas
   python3 publicar.py <carpeta> --a-las 2027-01-02T19:00 lo programa (hora de Madrid)
   python3 publicar.py <carpeta> --ya                     lo publica ahora
   python3 publicar.py --lista                            lo programado y lo último publicado
   python3 publicar.py --cancela <id> [<id>]              borra publicaciones programadas
No programa dos vídeos el mismo día en la misma cuenta. La clave de Zernio la pone el proxy del entorno: aquí no va ninguna."""
import json, re, subprocess, sys, time, uuid
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
A, MAD = 'https://api.zernio.com/v2/', ZoneInfo('Europe/Madrid')
def c(m, p, b=None, k=None):
    a = ['curl', '-sS', '-m', '60', '-w', '\n%{http_code}', '-X', m, A + p]
    if b is not None: a += ['-H', 'Content-Type: application/json', '-d', json.dumps(b)]
    if k: a += ['-H', 'Idempotency-Key: ' + k]
    r = subprocess.run(a, capture_output=True, text=True).stdout.rsplit('\n', 1)
    try: return r[-1], json.loads(r[0])
    except Exception: return r[-1], r[0]
hora = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00')).astimezone(MAD) if s else None
def posts():
    s, d = c('GET', 'posts?limit=50')
    if s != '200': sys.exit(f'no se puede leer Zernio: {s} {d}')
    return d['data']
fila = lambda g: (g['id'], g['platforms'][0]['platform'] if g['platforms'] else '-', g['status'], f"{hora(g['scheduledFor']):%d-%m %H:%M}" if g['scheduledFor'] else '-', (g['platforms'] or [{}])[0].get('platformPostUrl'), (g['platforms'] or [{}])[0].get('error'), g['content'][:45])
v = sys.argv[1:]
if '--lista' in v: [print(*fila(g), sep=' | ') for g in posts()[:12]]; sys.exit()
if '--cancela' in v:
    for i in v[v.index('--cancela') + 1:]:
        s, g = c('GET', 'posts/' + i)
        if s != '200' or g['status'] not in ('scheduled', 'draft'): print(i, 'no está programado:', g.get('status') if isinstance(g, dict) else s); continue
        print(i, 'cancelado', c('DELETE', 'posts/' + i)[0])
    sys.exit()
P = Path(v[0]); t = (P / 'publicar.txt').read_text(); mp4 = P / 'entrega' / f'contenido_{P.resolve().name}.mp4'
sec = lambda n: re.search(r'===== ' + n + r' =====\n(.*?)(?=\n\n\n=====|\Z)', t, re.S).group(1).strip().replace('Título: ', '', 1)
R = [('TIKTOK', dict(platform='tiktok', accountId='6b34279c5518c240013b5fc6', platformOptions=dict(privacyLevel='PUBLIC_TO_EVERYONE', allowComment=True, allowDuet=True, allowStitch=True, videoMadeWithAi=True, commercialContentType='brand_organic', contentPreviewConfirmed=True, expressConsentGiven=True))),
     ('INSTAGRAM REELS', dict(platform='instagram', accountId='6b342878dacd0d76dbedce22', platformOptions=dict(shareToFeed=True, isAiGenerated=True)))]
for n, _ in R:
    for f in ('casaslimpias.store', 'Publicidad. Enlaces de afiliado'):
        if f not in sec(n): sys.exit(f'al texto de {n} le falta «{f}»')
if not mp4.exists(): sys.exit(f'falta {mp4}')
cu = datetime.fromisoformat(v[v.index('--a-las') + 1]).replace(tzinfo=MAD) if '--a-las' in v else None
if cu and cu <= datetime.now(MAD): sys.exit('esa hora ya ha pasado')
if cu or '--ya' in v:
    dia = (cu or datetime.now(MAD)).date()
    if '--repite' not in v:
        ya = [g for g in posts() if g['status'] in ('scheduled', 'published', 'publishing') and g['scheduledFor'] and hora(g['scheduledFor']).date() == dia]
        if ya: sys.exit('ese día ya tiene vídeo:\n' + '\n'.join(' | '.join(map(str, fila(g))) for g in ya))
    s, u = c('POST', 'media/uploads', dict(filename=mp4.name, contentType='video/mp4'), str(uuid.uuid4()))
    if s not in ('200', '201'): sys.exit(f'no da permiso de subida: {s} {u}')
    r = subprocess.run(['curl', '-sS', '-m', '300', '-o', '/dev/null', '-w', '%{http_code}', '-T', str(mp4), '-H', 'Content-Type: video/mp4', u['uploadUrl']], capture_output=True, text=True).stdout
    if r != '200': sys.exit(f'la subida falla: {r}')
    s, d = c('POST', f"media/uploads/{u['id']}/complete", {}, str(uuid.uuid4())); url = (d if isinstance(d, dict) else {}).get('url') or u.get('url') or u.get('publicUrl')
    print('subido', s, url)
    if not url: sys.exit('la subida no devuelve dirección')
else: url = None
B = [dict(content=sec(n), mediaItems=[dict(type='video', url=url)] if url else [dict(type='video', url='https://media.zernio.com/media/1798580167030_7077655f5f6b2422_contenido_robot-laser.mp4')], platforms=[p]) for n, p in R]
for b in B:
    s, d = c('POST', 'posts/validations', b); print('valida', b['platforms'][0]['platform'], s, d.get('issues') if isinstance(d, dict) else d)
    if s != '200' or not d.get('valid'): sys.exit('no pasa la validación: no se publica nada')
if not url: sys.exit()
q = dict(scheduledFor=cu.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), timezone='Europe/Madrid') if cu else dict(publishNow=True)
ids = []
for b in B:
    s, d = c('POST', 'posts', {**b, **q}, str(uuid.uuid4())); i = d.get('id') if isinstance(d, dict) else None
    print('programa' if cu else 'publica', b['platforms'][0]['platform'], s, i or d); ids += [i] if i else []
for _ in range(1 if cu else 14):
    time.sleep(3 if cu else 10); g = [c('GET', 'posts/' + i)[1] for i in ids]
    if all(x['platforms'][0]['status'] == 'failed' or x['platforms'][0]['platformPostUrl'] for x in g): break
[print(*fila(x), sep=' | ') for x in g]
if len(ids) < 2: sys.exit('OJO: no han entrado las dos')
