"""Escribe plan.json: los planos atados a las palabras de voz/palabras.json."""
import json
from pathlib import Path
A = Path(__file__).parent
def p(modo, palabra, que, ev=None, ef=()):
    return {"nombre": modo, "palabra": palabra, "spec": {"modo": modo}, "ev": ev or {}, "efectos": [["whoosh", [palabra, -0.15], -4]] * (palabra > 0) + list(ef), "que": que}
PL = [
 p("gancho", 0, "El robot se para delante de un perro tumbado en el baño", None, [["pop", 0], ["boing", 9, -5]]),
 p("movil", 10, "El móvil pregunta si limpia la alfombra", None, [["ding", [10, .1], -3]]),
 p("perro", 15, "El perro, dormido", None, [["golpe", 17, -4]]),
 p("mira", 27, "La cámara lo mira y dibuja su silueta", {"a": 31, "b": 34}, [["garabato", 31, -8]]),
 p("aviso", 34, "El aviso llega al móvil", None, [["ding", 37, -4], ["pop", 40]]),
 p("visitas", 42, "El contador sube a tres millones", {"a": 48}, [["subida", 44, -9], ["acierto", 48, -5]]),
 p("pregunta", 53, "Un perro y una alfombra, lado a lado", {"a": 57, "b": 60}, [["pop", 57], ["pop", 60]]),
 p("nove", 61, "La cámara del robot, de frente", None, [["tic", 63, -3]]),
 p("laser", 66, "El láser de la torreta gira", {"a": 70}, [["golpe", 70]]),
 p("calcetin", 76, "El láser pasa por encima de un calcetín", {"a": 79, "b": 82, "c": 87}, [["golpe", 79], ["pop", 82], ["error", 90, -8]]),
 p("camara", 91, "Un robot con cámara delante", {"a": 97}, [["brillo", 97, -3]]),
 p("compara", 99, "La foto de un calcetín y la pregunta", {"a": 104}, [["tic", 101], ["pop", 104]]),
 p("objetos", 110, "Reconoce la zapatilla, el cable y el calcetín", {"a": 110, "b": 111, "c": 112}, [["ding", 110, -5], ["ding", 111, -5], ["ding", 112, -5]]),
 p("plano", 113, "El perro, encuadrado: plano, peludo, quieto", {"a": 115, "b": 116, "c": 119}, [["tic", 115], ["tic", 116], ["tic", 119]]),
 p("alfombra", 122, "Alfombra. El perro levanta la cabeza", {"a": 122, "b": 124}, [["acierto", 122, -5], ["boing", 124, -4]]),
 p("no", 125, "El móvil: no, gracias", None, [["pop", 129]]),
 p("empuja", 130, "Un robot sin cámara empuja la zapatilla y se lía con el cable", {"a": 132, "b": 140}, [["pop", 132], ["golpe", 136, -4], ["error", 142, -7]]),
 p("esquiva", 143, "El robot rodea los objetos", {"a": 149}, [["pop", 149], ["brillo", 150, -5]]),
 p("recoge", 156, "Los cables se recogen solos", {"a": 161, "b": 163}, [["cajon", 161, -5], ["acierto", 163, -5]]),
 p("duerme", 167, "El perro duerme y el robot lo rodea", None, [["campana", 171, -8]]),
 p("final", 172, "Robot y la web arriba", {"url": 175, "bio": 178}, [["brillo", 175, -4], ["pop", 178]]),
]
pal = json.loads((A.parent / "voz/palabras.json").read_text())
for x in PL:   # el whoosh del corte sobra si ya hay un golpe pegado a él
    e = x["efectos"]
    if len(e) > 1 and e[0][0] == "whoosh" and any(pal[y[1] if isinstance(y[1], int) else y[1][0]]["ini"] - pal[x["palabra"]]["ini"] < .45 for y in e[1:]): e.pop(0)
plan = {"plantilla": "robot.html", "comun": {"accent": "#0EA5FF", "labels": [["Robot", ""]], "title": "", "subtitle": "", "tam": "movil"},
 "subtitulos": {"y": 0.70, "tam": 112}, "musica": {"archivo": "audio/musica.wav", "db": -2, "entrada": 0.1, "salida": 0.8}, "planos": PL}
(A / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
