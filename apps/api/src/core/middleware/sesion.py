"""
«Tu permiso ha caducado», dicho en una cabecera (24/12/2026).

La API trata un permiso caducado como a un visitante y contesta 200 con solo lo
público: a un alumno le faltaban las clases y los chats de su grupo sin ningún
error («no le aparece la clase y luego mágicamente sí»). El navegador ya renueva
antes de que caduque (AuthContext), pero mira SU reloj: con el reloj mal puesto
no se entera.

No se contesta 401 a propósito: las páginas que pinta el servidor de Next
también preguntan con el permiso guardado, y con un 401 se romperían. La
respuesta es la de siempre y lleva además `X-Sesion-Caducada: 1`; el vigilante
de AuthContext la lee, renueva y repite la lectura.

ASGI puro: no toca el cuerpo. Lo marca `security/auth.py::get_current_user`.
"""

from __future__ import annotations

CABECERA = (b"x-sesion-caducada", b"1")


class SesionCaducadaMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") != "http":
            return await self.app(scope, receive, send)

        async def enviar(mensaje):
            if mensaje.get("type") == "http.response.start" and (scope.get("state") or {}).get("sesion_caducada"):
                mensaje = {**mensaje, "headers": [*(mensaje.get("headers") or []), CABECERA]}
            await send(mensaje)

        await self.app(scope, receive, enviar)
