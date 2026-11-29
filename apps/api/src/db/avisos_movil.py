"""
Los móviles a los que la escuela manda avisos (29/11/2026). La lógica y el
porqué, en `services/avisos_movil/avisos_movil.py`.

Una fila por móvil (o navegador) que ha dicho «Activar avisos». Tabla nueva:
la crea `create_all` al arrancar.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class AvisoMovil(SQLModel, table=True):
    __tablename__ = "aviso_movil"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(default=0, index=True)
    # La dirección del servicio de avisos del navegador (Apple, Google, Mozilla).
    endpoint: str = Field(default="", index=True)
    # Las dos claves que da el navegador para cifrar lo que se le manda.
    p256dh: str = Field(default="", max_length=200)
    auth: str = Field(default="", max_length=60)
    dispositivo: str = Field(default="", max_length=160)
    created_at: str = Field(default="", max_length=40)
    ultimo_ok: str = Field(default="", max_length=40)
    fallos: int = 0
