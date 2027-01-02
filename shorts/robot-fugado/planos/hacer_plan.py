"""Escribe plan.json: los planos atados a las palabras de voz/palabras.json."""
import json
from pathlib import Path
A = Path(__file__).parent
def p(modo, palabra, que, ev=None, ef=()):
    return {"nombre": modo, "palabra": palabra, "spec": {"modo": modo}, "ev": ev or {}, "efectos": [["whoosh", [palabra, -0.15], -4]] * (palabra > 0) + list(ef), "que": que}
PL = [
 p("gancho", 0, "El robot sale por la puerta de casa", None, [["pop", 0], ["boing", 4, -6]]),
 p("adornos", 13, "El árbol de Navidad y el robot que pasa", None, [["campana", 22, -8]]),
 p("cruza", 24, "Cruza la puerta abierta", None, [["pop", 28], ["whoosh", 32, -5]]),
 p("hojas", 34, "Aparece en un montón de hojas", None, [["garabato", 37, -9], ["boing", 41, -5]]),
 p("visitas", 42, "El contador sube a 27 millones", {"a": 47}, [["subida", 44, -9], ["acierto", 47, -5]]),
 p("hotel", 50, "Otro robot sale de un hotel", None, [["pop", 55], ["ding", 60, -5]]),
 p("seto", 61, "Bajo un seto", {"a": 65}, [["pop", 65]]),
 p("escalon", 66, "El robot delante de un escalón", {"a": 70}, [["tic", 70]]),
 p("sensores", 71, "La panza: los sensores", {"a": 74}, [["golpe", 74]]),
 p("vuelve", 79, "La luz baja, rebota y vuelve", {"a": 92}, [["siseo", 81, -9], ["ding", 91, -5], ["pop", 93]]),
 p("hueco", 94, "La luz se pierde en el hueco", {"a": 99}, [["error", 99, -6]]),
 p("escalera", 100, "Frena ante la escalera y da la vuelta", {"a": 101}, [["golpe", 100, -4], ["acierto", 112, -7]]),
 p("umbral", 113, "Cruza una puerta casi sin escalón", {"a": 117}, [["pop", 117], ["tic", 121]]),
 p("negro", 126, "Una alfombra negra", {"a": 133}, [["impacto", 133, -6]]),
 p("traga", 134, "La alfombra negra se traga la luz", {"a": 138}, [["siseo", 138, -8], ["pop", 140]]),
 p("precipicio", 141, "El robot cree ver un precipicio", {"a": 146}, [["error", 148, -7]]),
 p("evita", 149, "El robot rodea la alfombra", {"a": 152}, [["pop", 153]]),
 p("pano", 161, "Un paño limpia los sensores", {"a": 165}, [["pop", 165], ["brillo", 168, -6]]),
 p("portazo", 169, "La puerta se cierra", {"a": 172}, [["golpe", 172]]),
 p("zonas", 173, "El mapa con una zona prohibida", {"a": 182}, [["tic", 178], ["ding", 182, -5]]),
 p("final", 184, "Robot y la web arriba", {"url": 187, "bio": 190}, [["brillo", 187, -4], ["pop", 190]]),
]
pal = json.loads((A.parent / "voz/palabras.json").read_text())
for x in PL:   # el whoosh del corte sobra si ya hay un golpe pegado a él
    e = x["efectos"]
    if len(e) > 1 and e[0][0] == "whoosh" and any(pal[y[1] if isinstance(y[1], int) else y[1][0]]["ini"] - pal[x["palabra"]]["ini"] < .45 for y in e[1:]): e.pop(0)
plan = {"plantilla": "robot.html", "comun": {"accent": "#0EA5FF", "labels": [["Robot", ""]], "title": "", "subtitle": "", "tam": "movil"},
 "subtitulos": {"y": 0.70, "tam": 112}, "musica": {"archivo": "audio/musica.wav", "db": -2, "entrada": 0.1, "salida": 0.8}, "planos": PL}
(A / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
