# El vídeo diario de casaslimpias.store

Cada día, un short vertical de 45-59 s publicado en TikTok (`casas.limpiass`) e Instagram (`casas.limpias`) a las **19:00 hora de Madrid**. La persona pidió el 1-1-2027 que salga solo, sin pedirle permiso cada día. YouTube no está conectado: ese lo sube la persona a mano si quiere.

## Pasos
1. Trabaja en la rama `claude/youthful-ramanujan-d5wvsu` (`git fetch origin` esa rama y `git checkout`); ahí están los vídeos y las herramientas. `H=shorts/herramientas`.
2. `python3 $H/publicar.py --lista`. Si hoy ya hay un vídeo programado o publicado, no hagas otro: acaba.
3. `bash $H/preparar.sh` (instala el kit en unos segundos). `K=~/.animaciones-ia/skills/animaciones/kit`, `PY=$K/.venv/bin/python`.
4. **Idea.** Mira qué funciona: las visitas de los vídeos anteriores (`GET https://api.zernio.com/v1/analytics`; el proxy pone la clave, no mandes cabecera) y vídeos virales de aspiradoras (WebSearch; los Shorts de YouTube se pueden abrir con Playwright; TikTok e Instagram no dejan ver sus listados). Se copia **la idea**, nunca las imágenes, el audio ni el texto. Coge una de la lista de abajo o una mejor, y que no repita las hechas.
5. **Datos.** Comprueba cada uno en una fuente fiable y apúntalo en `investigacion.md`. Lo que no se pueda comprobar, fuera.
6. **Guion** (`guion.txt`, 180-214 palabras, cifras en letra). Gancho en la primera frase, frases cortas, y al final: «Los comparamos en casaslimpias punto store. Enlace en la bio.»
7. **Voz**: `export CARTESIA_API_KEY=proxy-injected; $PY $K/voz.py <proyecto> --idioma es-ES --voz diego`. Como mucho, cuatro locuciones por vídeo.
8. **Planos**: copia `perro-alfombra/` como base (`planos/robot.html`, `planos/hacer_plan.py`, `.gitignore`), cambia los modos de la plantilla y ejecuta `hacer_plan.py` y `$PY $K/planos.py <proyecto>`. `pascales/` y `robot-laser/` tienen más piezas (rodillos, filtro, mapa, despiece).
   Sonido: `$PY $K/sonido.py efectos <p>/audio/efectos` y `$PY $K/sonido.py musica <p>/audio/musica.wav --dur 60 --bucle`.
9. **Fotos**: `$H/fotos.sh <proyecto> "01 02" 0.15,0.95 6 300` y míralas todas. Nada importante dentro del recuadro amarillo (ahí van los subtítulos), nada cortado, etiquetas legibles. Corrige antes de renderizar.
10. **Render** en segundo plano: `$H/render.sh <proyecto>` (unos 12 min). Después `$PY $K/corto.py <proyecto>`, también en segundo plano (unos 3 min): cero avisos en `renders/repaso.txt` (el de la duración no cuenta si pasa de 45 s); mira una tira de fotogramas.
11. **Textos**: `publicar.txt` con el mismo formato que los anteriores. La línea de la tienda va justo debajo del titular y el aviso de publicidad va siempre. En YouTube, la línea de la tienda es «👉 Compara robots aspiradores en casaslimpias.store (enlace en el perfil)», sin https: con el enlace entero el cuadro de la descripción sale en rojo. Luego `$PY $K/entregar.py <proyecto>`.
12. **Programar**: `python3 $H/publicar.py <proyecto> --a-las AAAA-MM-DDT19:00` (hora de Madrid). Valida, sube el vídeo y pone las etiquetas de IA y de contenido promocional. Comprueba con `--lista` que salen las dos.
    TikTok puede quedarse en «uploading» un buen rato (hasta 48 h según Zernio): no es un fallo y no se reenvía, saldría dos veces.
13. Apunta la idea en «Hechos», actualiza `ESTADO.md`, commit y push a la rama.

## Reglas que no se saltan
- Sin precios, valoraciones ni logos, y sin decir que hemos probado productos.
- Robot genérico, sin diseño reconocible de ninguna marca. Sin nombres de personas particulares.
- Nunca pedir, leer ni escribir claves. Nada de pull requests.
- Si el vídeo no está bien o algo falla, **no se publica nada**: se dice qué ha pasado. Mejor un día sin vídeo que uno malo.
- Si son más de las 18:45 y no está listo, prográmalo para el día siguiente a las 19:00 y dilo.

## Hechos
- 29-12 robot-laser · el láser del robot
- 30-12 pascales · qué miden y por qué importa el cepillo
- 01-01 perro-alfombra · el robot que confundió a un perro con una alfombra
- 02-01 robot-fugado · el robot que se escapó de casa y los sensores de caída

## Ideas
- El robot y la caca del perro: por qué algunos la esparcen y cuáles la esquivan
- El robot barato que «esquiva la mugre»: por qué pasa por encima y no recoge
- El robot con brazo que recoge calcetines: cómo funciona
- El gato que viaja en el robot: cuánto peso aguanta y qué le pasa al motor
- Por qué se queda atascado debajo del sofá
- Qué hay en tu colchón y qué puede sacar una aspiradora sin cable
- Por qué la aspiradora sin cable pierde fuerza: la batería y el filtro
- El robot friega y deja marcas: qué hace la mopa de verdad
- Qué hay dentro de la base que se vacía sola
- Por qué tu aspiradora huele mal
- De noche, a oscuras: qué robots ven y cuáles no
