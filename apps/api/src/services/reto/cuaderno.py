"""
El PDF del final del reto (30/12/2026): «Tus 7 días de holandés». Cinco páginas con
lo SUYO: de dónde partía (`diagnostico`), lo que ha hecho y lo que ha mejorado su
voz, todas sus frases con la traducción, su presentación y cómo seguir.

Se hace al pedirlo (`GET /reto/plan/{token}/cuaderno.pdf`) y no se guarda: sale de lo
mismo que su plan. Lo pinta la escuela y no el navegador porque dentro de Instagram
no se puede bajar un archivo hecho en la página, y así vale también desde un correo.

- La letra (`pdf/inter-*.ttf`) es la de la escuela y solo tiene letras latinas: lo
  que no esté se cambia o se quita (`limpio`).
- La portada es la casa del reto con todo encendido (`pdf/casa.jpg`).
- De la voz solo se dice lo que ha MEJORADO (`voz.comparacion`), nunca otra cosa.
- Sin precios.
"""

from __future__ import annotations

import json
import unicodedata
from datetime import date
from pathlib import Path
from typing import Optional

from fpdf import FPDF

from src.db.reto import RetoSemana
from src.services.reto import reto as R
from src.services.reto.diagnostico import diagnostico

CARPETA = Path(__file__).parent / "pdf"
TINTA, CLAVE, NOCHE, FILETE = (11, 13, 26), (42, 16, 168), (22, 14, 112), (222, 226, 238)
M = 20.0  # margen
ANCHO = 210 - 2 * M
_OTRAS = str.maketrans("łŁđĐıħĦ", "lLdDihH")
_MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def _dia(iso: str, ano: bool = False) -> str:
    try:
        d = date.fromisoformat(iso[:10])
    except ValueError:
        return ""
    return f"{d.day} de {_MESES[d.month - 1]}" + (f" de {d.year}" if ano else "")


def _fechas(a: str, b: str) -> str:
    """«del 11 al 17 de enero de 2027». Pura."""
    if not a or a >= b:
        return _dia(b, True)
    return f"del {int(a[8:10]) if a[:7] == b[:7] else _dia(a, a[:4] != b[:4])} al {_dia(b, True)}"


def datos_de(fila: RetoSemana, hoy: Optional[str] = None) -> dict:
    """Todo lo que lleva el PDF, ya escrito. Pura sobre la fila."""
    from src.services.reto.voz import comparacion, leer_voces

    try:
        crudas = json.loads(fila.respuestas or "{}")
    except (ValueError, TypeError):
        crudas = {}
    r = R.limpiar_respuestas(crudas)
    dias = R.armar(fila.nombre, crudas)
    hechos = R.leer_hechos(fila.hechos)
    vistas: set[str] = set()
    frases = []
    for d in dias[:6]:  # las del 7 son su presentación, que va aparte
        suyas = []
        for f in d["frases"]:
            if f["nl"] not in vistas:
                vistas.add(f["nl"])
                suyas.append((f["nl"], f["es"]))
        frases.append({"n": d["n"], "titulo": d["titulo"], "frases": suyas})
    c = comparacion(leer_voces(fila.voces)) or {}
    return {
        "nombre": (fila.nombre or "").split(" ")[0],
        "desde": fila.inicio,
        "hasta": max(hechos.values())[:10] if hechos else (hoy or R.hoy_nl()),
        "diagnostico": diagnostico(r) if r["trajo"] else None,
        "dias": [{"n": d["n"], "titulo": d["titulo"], "aprendes": d["aprendes"], "hecho": hechos.get(d["n"], "")[:10]} for d in dias],
        "frases": frases,
        "total": len(vistas | {f["nl"] for f in dias[6]["frases"]}),
        "presentacion": dias[6]["presentacion"],
        "voz": c,
        "llamada": R.url_de_la_llamada(fila.nombre, fila.email).replace("utm_medium=escuela", "utm_medium=pdf"),
    }


class _Hoja(FPDF):
    def __init__(self) -> None:
        super().__init__(format="A4")
        self.set_auto_page_break(False)
        self.set_margins(M, M, M)
        self.c_margin = 0
        for estilo, peso in (("", 400), ("B", 600)):
            self.add_font("Inter", estilo, str(CARPETA / f"inter-{peso}.ttf"))
        self.tiene = set(self.fonts["inter"].cmap)

    def limpio(self, t: str) -> str:
        """Solo letras que la fuente sabe pintar: «ł» a «l», «ș» a «s», y lo demás fuera."""
        salida = ""
        for ch in unicodedata.normalize("NFC", (t or "").translate(_OTRAS)):
            if ch == "\n" or ord(ch) in self.tiene:
                salida += ch
            else:
                salida += "".join(x for x in unicodedata.normalize("NFD", ch) if ord(x) in self.tiene and not unicodedata.combining(x))
        return salida

    def letra(self, tam: float, negrita: bool = False, color: tuple = TINTA) -> None:
        self.set_font("Inter", "B" if negrita else "", tam)
        self.set_text_color(*color)
        # Los títulos, un poco más juntos, como en la escuela.
        self.set_char_spacing(-0.022 * tam if negrita and tam >= 16 else 0)

    def alto(self, t: str, w: float, h: float) -> float:
        return float(self.multi_cell(w, h, self.limpio(t), align="L", dry_run=True, output="HEIGHT"))

    def pon(self, x: float, y: float, w: float, h: float, t: str) -> float:
        """Escribe en ese sitio y devuelve dónde acaba."""
        self.set_xy(x, y)
        self.multi_cell(w, h, self.limpio(t), align="L", new_x="LEFT", new_y="NEXT")
        return self.get_y()

    def raya(self, y: float) -> None:
        self.set_draw_color(*FILETE)
        self.set_line_width(0.2)
        self.line(M, y, 210 - M, y)

    def pagina(self, uno: str = "", dos: str = "") -> float:
        """Página nueva con su título: la primera parte en negro y la segunda en azul.
        Sin título, la que sigue a otra."""
        self.add_page()
        self.image(str(CARPETA / "logo-claro.png"), x=M, y=15, w=34)
        if not uno:
            self.letra(9)
            self.set_xy(M, 283)
            self.cell(ANCHO, 5, f"{self.page_no()}", align="R")
            return 34
        self.letra(25, True)
        y = self.pon(M, 34, ANCHO, 10.5, uno)
        if dos:
            self.letra(25, True, CLAVE)
            y = self.pon(M, y, ANCHO, 10.5, dos)
        self.letra(9)
        self.set_xy(M, 283)
        self.cell(ANCHO, 5, f"{self.page_no()}", align="R")
        return y + 8


def hacer(d: dict) -> bytes:
    p = _Hoja()
    p.set_title("Tus 7 días de holandés")
    p.set_author("Holandés Nawar")
    p.set_lang("es")

    # 1 · La casa encendida.
    p.add_page()
    p.image(str(CARPETA / "casa.jpg"), x=0, y=0, w=210, h=297)
    p.image(str(CARPETA / "logo-oscuro.png"), x=16, y=12, w=36)
    p.letra(33, True, (255, 255, 255))
    p.pon(16, 27, ANCHO, 13, "Tus 7 días de holandés")
    p.letra(12.5, False, (255, 255, 255))
    p.pon(16, 41.5, 120, 6.2, f"{d['nombre']}, {_fechas(d['desde'], d['hasta'])}")

    # 2 · De dónde partías y lo que has hecho.
    y = p.pagina("De dónde partías,", "y lo que has hecho.")
    for f in (d["diagnostico"] or {}).get("filas", [])[:2]:
        p.letra(10.5, False, CLAVE)
        p.pon(M, y, 45, 6, f["rotulo"])
        p.letra(13, True)
        y = p.pon(M + 48, y - 0.3, ANCHO - 48, 6.4, f["t"])
        p.letra(11)
        y = p.pon(M + 48, y + 0.8, ANCHO - 48, 5.8, f["x"]) + 5
    if d["diagnostico"]:
        y += 1
        p.raya(y)
        y += 9
    cifras = [(str(sum(1 for x in d["dias"] if x["hecho"])), "días hechos"), (str(d["total"]), "frases que ya son tuyas")]
    palabras, segundos = d["voz"].get("palabras"), d["voz"].get("segundos")
    if palabras:
        cifras.append((f"{palabras['ahora']} de {palabras['total']}", f"palabras claras al presentarte. El primer día, {palabras['antes']}."))
    elif segundos:
        cifras.append((f"{segundos['ahora']} s", f"tardas en presentarte. El primer día, {segundos['antes']}."))
    ancho, bajo = ANCHO / 3, y
    for i, (n, que) in enumerate(cifras):
        p.letra(29, True, CLAVE)
        p.pon(M + i * ancho, y, ancho - 4, 12, n)
        p.letra(10.5)
        bajo = max(bajo, p.pon(M + i * ancho, y + 13, ancho - (0 if i == 2 else 6), 5.2, que))
    y = bajo + 6
    if d["voz"].get("mensaje"):
        p.letra(12)
        y = p.pon(M, y, ANCHO, 6.4, d["voz"]["mensaje"]) + 1
        p.letra(9.5)
        y = p.pon(M, y, ANCHO, 5, "Escrito automáticamente al comparar tu voz del día 1 y la del día 7.") + 6
    for x in d["dias"]:
        p.raya(y)
        p.letra(12, True, CLAVE)
        p.pon(M, y + 2.4, 10, 6, str(x["n"]))
        p.letra(12, True)
        fin = p.pon(M + 9, y + 2.4, ANCHO - 48, 6, x["titulo"])
        p.letra(10.5)
        fin = p.pon(M + 9, fin + 0.2, ANCHO - 9, 5.2, x["aprendes"])
        p.set_xy(210 - M - 36, y + 2.4)
        p.cell(36, 6, _dia(x["hecho"]), align="R")
        y = fin + 2.6

    # 3 y 4 · Sus frases.
    y = p.pagina("Tus frases.", "Tapa el holandés y dilas en voz alta.")
    mitad = ANCHO / 2
    for g in d["frases"]:
        filas = []
        for nl, es in g["frases"]:
            p.letra(11.5, True)
            a = p.alto(nl, mitad - 5, 5.8)
            p.letra(11)
            filas.append((nl, es, max(a, p.alto(es, mitad - 2, 5.8)) + 2.8))
        # Un día empieza en página nueva si no caben su título y tres frases.
        if y + 14 + sum(f[2] for f in filas[:3]) > 276:
            y = p.pagina()
        p.letra(12.5, True, CLAVE)
        y = p.pon(M, y, ANCHO, 6, f"Día {g['n']} · {g['titulo']}") + 2.5
        for nl, es, alto in filas:
            if y + alto > 278:
                y = p.pagina()
            p.raya(y)
            p.letra(11.5, True)
            p.pon(M, y + 1.4, mitad - 5, 5.8, nl)
            p.letra(11)
            p.pon(M + mitad, y + 1.4, mitad - 2, 5.8, es)
            y += alto
        y += 7

    # La última · Su presentación y cómo seguir.
    y = p.pagina("Esto ya lo dices tú,", "todo seguido.")
    p.letra(16, True)
    y = p.pon(M, y, ANCHO, 8.6, d["presentacion"]["nl"]) + 3
    p.letra(11)
    y = p.pon(M, y, ANCHO, 5.8, d["presentacion"]["es"]) + 10
    p.raya(y)
    y += 8
    p.letra(16, True, CLAVE)
    y = p.pon(M, y, ANCHO, 8, "Para que no se te vaya") + 3
    for t, x in (
        ("Cinco minutos al día", "Coge las frases de un día, tapa el holandés y dilas mirando el español."),
        ("Una en la calle", "Elige una frase y úsala fuera, aunque te contesten en inglés."),
        ("Grábate dentro de un mes", "Lee esta presentación y compárala con la del día 7."),
    ):
        p.letra(12, True)
        p.pon(M, y, 56, 6, t)
        p.letra(11)
        y = p.pon(M + 58, y, ANCHO - 58, 5.8, x) + 4
    alto = 58.0
    y = max(y + 4, 270 - alto)
    p.set_fill_color(*NOCHE)
    p.rect(M, y, ANCHO, alto, style="F", round_corners=True, corner_radius=5)
    p.letra(16, True, (255, 255, 255))
    p.pon(M + 9, y + 9, ANCHO - 18, 8, "Esto ha sido una semana. La formación son 16.")
    p.letra(11, False, (255, 255, 255))
    p.pon(M + 9, y + 19, ANCHO - 18, 5.8, "Con profes nativos, clases en directo para hablar y alguien que te corrige. Lo vemos en una llamada gratuita, y si no es para ti, te lo decimos.")
    p.set_fill_color(255, 255, 255)
    p.rect(M + 9, y + 39, 62, 11, style="F", round_corners=True, corner_radius=3)
    p.letra(11, True, NOCHE)
    p.set_xy(M + 9, y + 39)
    p.cell(62, 11, "Reservar mi llamada gratuita", align="C", link=d["llamada"])
    return bytes(p.output())
