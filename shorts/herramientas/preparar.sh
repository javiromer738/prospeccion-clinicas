#!/usr/bin/env bash
# Deja listo el kit de animaciones en una máquina nueva de la nube (sin bajar Chromium: usa el que ya viene). Se puede repetir.
set -euo pipefail
O=$(ls -d /root/.claude/plugins/synced/*/anim-despiece/skills/anim-despiece 2>/dev/null | head -1 || true)
[ -n "$O" ] || { echo "falta el plugin anim-despiece"; exit 1; }
D="${ANIM_DESTINO:-$HOME/.animaciones-ia/skills}"; K="$D/animaciones/kit"
if [ "$(cat "$D/anim-despiece/VERSION" 2>/dev/null)" = "$(cat "$O/VERSION")" ] && [ -x "$K/.venv/bin/python" ] && [ -d "$K/node_modules" ]; then echo "kit listo"; exit 0; fi
mkdir -p "$D/animaciones" "$D/anim-despiece"
cp -r "$O/animaciones/." "$D/animaciones/"; (cd "$O" && tar cf - --exclude=./animaciones --exclude=./VERSION .) | (cd "$D/anim-despiece" && tar xf -)
(cd "$K" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --silent --no-audit --no-fund)
mkdir -p "$K/vendor"; T=$(mktemp -d); (cd "$T" && npm pack --silent gsap@3.12.5 >/dev/null && tar xzf gsap-*.tgz && cp package/dist/gsap.min.js "$K/vendor/"); rm -rf "$T"
sed -i "s#chromium.launch({ headless: true, args: \['--disable-gpu'#chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--disable-gpu'#" "$K/ensayo.mjs"
[ -x "$K/.venv/bin/python" ] || python3 -m venv "$K/.venv"
"$K/.venv/bin/python" -m pip install -q numpy scipy soundfile
cp "$O/VERSION" "$D/animaciones/VERSION"; cp "$O/VERSION" "$D/anim-despiece/VERSION"; echo "kit instalado"
