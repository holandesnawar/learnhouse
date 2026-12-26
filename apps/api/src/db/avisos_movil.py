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


class AvisoMovilPref(SQLModel, table=True):
    """Lo que cada persona NO quiere recibir (Mi cuenta → Avisos en el móvil).
    Una fila por persona; sin fila = recibe todos los tipos."""

    __tablename__ = "aviso_movil_pref"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(default=0, index=True)
    # JSON: lista de tipos apagados («clase», «grabacion»…).
    apagados: str = ""
    updated_at: str = Field(default="", max_length=40)


class AvisoMovilEnviado(SQLModel, table=True):
    """Cada aviso a una persona, una vez: la marca de «ya se le avisó de esto»
    (en la base de datos, no en Redis: un recordatorio de clase que se repitiera
    cada 5 minutos por un Redis caído sería lo peor que puede pasar) y lo que
    cuenta para el tope diario."""

    __tablename__ = "aviso_movil_enviado"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(default=0, index=True)
    clave: str = Field(default="", index=True, max_length=200)
    tipo: str = Field(default="", max_length=40)
    at: str = Field(default="", max_length=40)
    # Lo que decía (24/12/2026), para la ficha del alumno. Vacío en los de antes.
    titulo: str = Field(default="", max_length=160)
    texto: str = Field(default="", max_length=300)


class AvisoMovilCola(SQLModel, table=True):
    """Avisos que esperan a la mañana (de 21:00 a 8:00 no se manda nada)."""

    __tablename__ = "aviso_movil_cola"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(default=0, index=True)
    tipo: str = Field(default="", max_length=40)
    # JSON {titulo, texto, url, etiqueta}.
    aviso: str = ""
    enviar_desde: str = Field(default="", max_length=40)
    # Pasada esta hora ya no tiene sentido (un aviso de clase): se tira.
    caduca: str = Field(default="", max_length=40)
    created_at: str = Field(default="", max_length=40)
