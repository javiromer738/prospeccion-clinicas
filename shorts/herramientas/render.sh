#!/usr/bin/env bash
# Renderiza todos los planos de un proyecto, 4 a la vez (~12 min): render.sh <proyecto>
H="$(cd "$(dirname "$0")" && pwd)"; cd "$1"; D=~/.animaciones-ia/skills
ls planos/[0-9]*.json | xargs -P4 -I{} $D/animaciones/kit/.venv/bin/python $D/anim-despiece/build.py {} --preparar >/dev/null
ls planos/[0-9]*.json | xargs -n1 basename -s .json | xargs -P4 -I{} node $H/render.cjs planos {}
echo "$(ls planos/*.mp4 | grep -vc parcial) de $(ls planos/[0-9]*.json | wc -l) planos"
