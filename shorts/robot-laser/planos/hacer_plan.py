"""Escribe plan.json: 23 planos atados a las palabras de voz/palabras.json."""
import json
from pathlib import Path
A = Path(__file__).parent
def p(modo, palabra, que, ev=None, ef=()):
    return {"nombre": modo, "palabra": palabra, "spec": {"modo": modo}, "ev": ev or {}, "efectos": [["whoosh", [palabra, -0.15], -4]] * (palabra > 0) + list(ef), "que": que}
PL = [
 p("gancho", 0, "Robot cerrado limpiando, con el láser girando y el título", None, [["pop", 0], ["brillo", 7, -3]]),
 p("pregunta", 13, "La torreta de cerca, girando", None, [["tic", 16, -4]]),
 p("abre", 21, "Barre y se abre entero", {"abre": 23}, [["cajon", 25, -5]]),
 p("torreta", 26, "Sube la torreta", {"et": 28}, [["golpe", 28]]),
 p("oscuras", 33, "Gira y se apaga la luz del salón", {"et": 35, "noche": 41}, [["ding", 35, -4], ["impacto", 43, -4]]),
 p("tapa", 44, "Tapa y parachoques", {"a": 46, "b": 49}, [["golpe", 46], ["golpe", 49]]),
 p("silla", 50, "Toca la pata de una silla y gira", {"toca": 53}, [["boing", 53, -4]]),
 p("placa", 60, "La placa recibe señales de los sensores", {"a": 61, "b": 65}, [["golpe", 61], ["brillo", 65, -4]]),
 p("escalera", 69, "Se para al borde de la escalera", {"a": 71}, [["error", 75, -6]]),
 p("deposito", 76, "Cae la suciedad; sale el filtro", {"a": 78, "cae": 79, "b": 84}, [["golpe", 78], ["golpe", 84]]),
 p("lleno", 89, "El depósito se llena", {"a": 94}, [["pop", 94]]),
 p("motor", 96, "El motor tira del aire", {"a": 97, "aire": 98, "b": 106}, [["golpe", 97], ["siseo", 98, -8], ["pop", 106]]),
 p("bateria", 107, "La batería baja de nivel", {"a": 108, "baja": 109}, [["golpe", 108]]),
 p("base", 111, "Vuelve solo a la base", {"llega": 116}, [["acierto", 116, -4]]),
 p("cepillos", 117, "Por debajo: ruedas y cepillo lateral", {"c": 118, "a": 122}, [["golpe", 120], ["pop", 122]]),
 p("rodillo", 129, "El rodillo recoge la pelusa", {"a": 131}, [["golpe", 131]]),
 p("rayo", 134, "El rayo va a la pared y vuelve", {"lanza": 137, "rebota": 140, "vuelve": 145, "dist": 149}, [["whoosh", 139, -3], ["pop", 140], ["ding", 149, -4]]),
 p("mapa", 150, "Punto a punto se forma el plano", {"plano": 161, "casa": 164, "a": 163}, [["garabato", 156, -4], ["subida", 161, -8], ["acierto", 164, -4]]),
 p("limpia", 165, "Lo limpio y lo que falta", {"a": 169, "b": 173}, [["pop", 169]]),
 p("camara", 176, "Otro robot, con cámara", {"a": 184}, [["pop", 184]]),
 p("ciegas", 185, "Otro va a tumbos", {"a": 188}, [["boing", 190, -6]]),
 p("cierra", 191, "El robot se cierra", {"cierra": 193, "laser": 198, "pa": 202}, [["impacto", 195, -4], ["ding", 198, -3], ["pop", 202]]),
 p("final", 203, "Robot cerrado y la web arriba", {"url": 206, "bio": 209}, [["brillo", 206, -4], ["pop", 209]]),
]
pal = json.loads((A.parent / "voz/palabras.json").read_text())
for x in PL:   # el whoosh del corte sobra si ya hay un golpe pegado a él
    e = x["efectos"]
    if len(e) > 1 and e[0][0] == "whoosh" and any(isinstance(y[1], int) and pal[y[1]]["ini"] - pal[x["palabra"]]["ini"] < .45 for y in e[1:]): e.pop(0)
plan = {"plantilla": "robot.html", "comun": {"accent": "#0EA5FF", "labels": [["Robot", ""]], "title": "", "subtitle": "", "tam": "movil"},
 "subtitulos": {"y": 0.70, "tam": 112}, "musica": {"archivo": "audio/musica.wav", "db": -2, "entrada": 0.1, "salida": 0.8}, "planos": PL}
(A / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
