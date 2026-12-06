"""
Novedades de la escuela y Guardado (04/12/2026, EN PRUEBAS). Todo lo que
importa está en `services/novedades/novedades.py`. Tablas nuevas: las crea
`create_all` al arrancar.
"""

from typing import Optional

from sqlalchemy import Column, Text
from sqlmodel import Field, SQLModel


class Novedad(SQLModel, table=True):
    """Un «post» de la escuela contando un cambio («Ya tenemos puntos y
    niveles», «Pon la escuela en tu móvil»)."""

    __tablename__ = "novedad"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    titulo: str = Field(default="", max_length=160)
    # Una línea para la lista del Inicio y la campana.
    resumen: str = Field(default="", max_length=300)
    # El texto del editor de la escuela (JSON de Tiptap), con imágenes y vídeos.
    cuerpo: Optional[str] = Field(default="", sa_column=Column(Text, default=""))
    # Foto de portada (ruta /content/orgs/... o vacía).
    portada: str = Field(default="", max_length=400)
    # "" = borrador (solo administradores); si no, cuándo se publicó (ISO, UTC).
    publicada_at: str = Field(default="", max_length=40, index=True)
    # "pruebas" = solo quien ve lo nuevo; "todos" = toda la escuela.
    para: str = Field(default="pruebas", max_length=16)
    autor_id: int = 0
    autor_nombre: str = Field(default="", max_length=160)
    creada_at: str = Field(default="", max_length=40)
    cambiada_at: str = Field(default="", max_length=40)
    # Enviada por correo a todos (06/12/2026): cuándo, a cuántos y quién.
    correo_at: str = Field(default="", max_length=40)
    correo_n: int = 0
    correo_por: str = Field(default="", max_length=160)


class NovedadLeida(SQLModel, table=True):
    __tablename__ = "novedad_leida"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(default=0, index=True)
    novedad_id: int = Field(default=0, index=True)
    at: str = Field(default="", max_length=40)


class Guardado(SQLModel, table=True):
    """Lo que cada uno guarda para luego (una publicación, una novedad)."""

    __tablename__ = "guardado"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(default=0, index=True)
    org_id: int = Field(default=0, index=True)
    # "post" (publicación de un tablón) o "novedad".
    tipo: str = Field(default="post", max_length=20)
    # El uuid de la publicación o el id de la novedad.
    ref: str = Field(default="", max_length=120, index=True)
    titulo: str = Field(default="", max_length=200)
    extracto: str = Field(default="", max_length=300)
    # Ruta de la escuela para abrirla.
    url: str = Field(default="", max_length=400)
    at: str = Field(default="", max_length=40)
