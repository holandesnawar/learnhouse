"""
Una página suelta con la marca (26/12/2026): los avisos cortos que sirve la API
sin pasar por la web (un enlace de pago caducado, «ya está pagado», una baja, la
descarga del ebook). Es el mismo diseño que la entrada de la escuela
(`apps/web/components/Auth/acceso.css`): si cambia allí, cambiarlo aquí.

El logo se pide a la propia escuela (`/nawar-marca-oscuro.svg`): la API y la web
comparten dirección.
"""

import html

from fastapi.responses import HTMLResponse

_CSS = """*{box-sizing:border-box}body{margin:0;background:#fff;color:#120a4d;font-family:Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.ac{display:grid;grid-template-columns:1fr 1fr;min-height:100vh;min-height:100dvh;padding:12px}
.p{position:relative;display:grid;place-items:center;overflow:hidden;border-radius:28px;background:radial-gradient(circle at 88% 8%,#2474e5 0%,transparent 52%),linear-gradient(165deg,#2a10a8 0%,#160e70 60%,#0f0858 100%)}
.p .n{position:absolute;right:-16%;bottom:-14%;width:88%;opacity:.1}.p .l{position:relative;width:min(46%,302px)}
main{display:grid;align-items:center;padding:40px 48px}main>div{width:100%;max-width:440px;margin:0 auto}
h1{margin:0 0 16px;font-size:42px;line-height:1.14;font-weight:600;letter-spacing:-.04em;text-wrap:balance}h1 span{display:block;color:#2a10a8}
p{margin:0;font-size:17px;line-height:27px}form{margin:0}
.b{display:flex;align-items:center;justify-content:center;width:100%;height:52px;margin-top:34px;padding:0 20px;border:0;border-radius:12px;background:linear-gradient(180deg,#2a10a8,#160070);color:#fff;font:600 16px Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-decoration:none;cursor:pointer}
.b:hover{background:linear-gradient(180deg,#3418c4,#1d0084)}.a{margin-top:24px;font-size:15.5px;text-align:center}.a a{color:#2a10a8;font-weight:600;text-underline-offset:3px}
@media(max-width:900px){.ac{display:block;padding:20px 24px}.p{height:128px;border-radius:18px}.p .n{right:-8%;bottom:-70%;width:62%}.p .l{width:148px}main{padding:28px 0}h1{margin-bottom:12px;font-size:27px}p{font-size:16px;line-height:25px}.b{height:50px;margin-top:26px}}"""


def pagina_aviso(
    titulo: str, texto: str, boton: str = "", enlace: str = "", accion: str = "", status_code: int = 200
) -> HTMLResponse:
    """`titulo` lleva una «|» donde cambia de línea y de color («Este enlace|ya no
    vale.»). `enlace` = a dónde lleva el botón. `accion` = lo mismo, pero mandándolo por
    POST: para lo que no debe hacerse con solo abrir la página (una baja), porque
    los filtros de correo abren los enlaces solos."""
    uno, _, dos = (html.escape(t) for t in titulo.partition("|"))
    t = f"{uno} {dos}".strip()
    x, b = html.escape(texto), html.escape(boton)
    pieza = ""
    if boton and accion:
        pieza = f'<form method="post" action="{html.escape(accion, quote=True)}"><button type="submit" class="b">{b}</button></form>'
    elif boton and enlace:
        pieza = f'<a href="{html.escape(enlace, quote=True)}" class="b">{b}</a>'
    return HTMLResponse(
        f"""<!doctype html><html lang="es" translate="no"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>{t} · Holandés Nawar</title><style>{_CSS}</style></head>
<body><div class="ac"><div class="p"><img src="/nawar-n.svg" alt="" class="n"><img src="/nawar-marca-oscuro.svg" alt="Holandés Nawar" class="l"></div>
<main><div><h1>{uno}{f'<span>{dos}</span>' if dos else ''}</h1><p>{x}</p>{pieza}<p class="a">¿Necesitas ayuda? <a href="mailto:info@holandesnawar.com">Escríbenos</a></p></div></main></div></body></html>""",
        status_code=status_code,
    )
