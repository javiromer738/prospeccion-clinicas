"""Escribe plan.json: los planos atados a las palabras de voz/palabras.json."""
import json
from pathlib import Path
A = Path(__file__).parent
def p(modo, palabra, que, ev=None, ef=()):
    return {"nombre": modo, "palabra": palabra, "spec": {"modo": modo}, "ev": ev or {}, "efectos": [["whoosh", [palabra, -0.15], -4]] * (palabra > 0) + list(ef), "que": que}
PL = [
 p("gancho", 0, "El robot pasa y los pelos se quedan", None, [["pop", 0], ["error", 11, -8]]),
 p("huracan", 15, "Un torbellino alrededor del robot", None, [["siseo", 16, -6]]),
 p("pajita", 21, "El agua sube un metro por una pajita", {"sube": 24, "a": 29}, [["subida", 26, -8], ["ding", 30, -4]]),
 p("medir", 34, "Se tapa la entrada y el manómetro sube", {"a": 43, "b": 46}, [["golpe", 43], ["ding", 46, -4]]),
 p("nopasa", 47, "El aire y los pelos chocan con la tapa", {"a": 57}, [["pop", 57]]),
 p("casa", 59, "El robot en el suelo, con un hueco debajo", {"a": 67}, [["pop", 68]]),
 p("escapa", 72, "La aguja baja", {"a": 77}, [["error", 79, -8]]),
 p("abre", 80, "El robot se abre entero", None, [["cajon", 82, -5]]),
 p("motor", 84, "El motor tira del aire", {"a": 85, "aire": 86}, [["golpe", 85], ["siseo", 86, -8]]),
 p("filtro", 89, "El filtro se llena y el aire no pasa", {"a": 92, "sucio": 94, "no": 100}, [["golpe", 92], ["impacto", 100, -6]]),
 p("nariz", 102, "Una pinza tapa una nariz", {"a": 107}, [["boing", 107, -4]]),
 p("rodillo", 109, "Por debajo: el rodillo", {"a": 116}, [["golpe", 117]]),
 p("peina", 118, "El rodillo peina la alfombra", None, [["garabato", 119, -8]]),
 p("lanza", 122, "Despega el pelo y lo lanza hacia dentro", {"a": 128}, [["pop", 128]]),
 p("cerdas", 130, "El pelo largo se enrolla en las cerdas", {"a": 133, "en": 137}, [["golpe", 134], ["garabato", 139, -8]]),
 p("ovillo", 140, "Crece hasta parecer un ovillo", {"a": 146}, [["boing", 147, -5]]),
 p("apenas", 148, "Las cerdas no llegan al suelo", {"a": 149}, [["error", 150, -8]]),
 p("goma", 153, "El rodillo de goma, casi limpio", {"a": 155}, [["golpe", 155]]),
 p("ninguno", 159, "Los dos, con pelos", None, [["tic", 162, -4]]),
 p("comparan", 165, "Dos robots: uno deja pelos y el otro no", {"a": 170, "b": 175}, [["pop", 170], ["pop", 175], ["acierto", 177, -5]]),
 p("vuelta", 178, "Le da la vuelta al robot", {"a": 182}, [["cajon", 184, -5]]),
 p("mira", 185, "El cepillo, marcado", {"a": 187}, [["brillo", 187, -3]]),
 p("quita", 192, "Unas tijeras quitan los pelos", {"a": 197, "b": 202}, [["tic", 198, -3], ["tic", 200, -3], ["acierto", 203, -3]]),
 p("final", 204, "Robot cerrado y la web arriba", {"url": 207, "bio": 210}, [["brillo", 207, -4], ["pop", 210]]),
]
pal = json.loads((A.parent / "voz/palabras.json").read_text())
for x in PL:   # el whoosh del corte sobra si ya hay un golpe pegado a él
    e = x["efectos"]
    if len(e) > 1 and e[0][0] == "whoosh" and any(isinstance(y[1], int) and pal[y[1]]["ini"] - pal[x["palabra"]]["ini"] < .45 for y in e[1:]): e.pop(0)
plan = {"plantilla": "robot.html", "comun": {"accent": "#0EA5FF", "labels": [["Robot", ""]], "title": "", "subtitle": "", "tam": "movil"},
 "subtitulos": {"y": 0.70, "tam": 112}, "musica": {"archivo": "audio/musica.wav", "db": -2, "entrada": 0.1, "salida": 0.8}, "planos": PL}
(A / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
