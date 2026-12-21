"""
La tarea de cada semana de una clase en directo y lo que entrega cada alumno
(28/10/2026). Tablas aprobadas por el usuario el 28/10. La lógica, en
`services/tareas/tareas.py`.

- `tarea_semana`: UNA semana de la clase (un capítulo del curso de la clase en
  directo: «De kleding», lunes 3 nov) y el enunciado de su tarea. Sin
  enunciado, esa semana no pide tarea.
- `tarea_entrega`: lo que entrega un alumno (texto y/o nota de voz) y la
  corrección del equipo (texto y/o nota de voz). Una fila por alumno y tarea.

Las notas de voz van a `content/privado/tareas/<org>/` y NUNCA se sirven por
`/content`: solo por la ruta de la tarea, al alumno que la entregó y al equipo.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class TareaSemana(SQLModel, table=True):
    __tablename__ = "tarea_semana"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    # Sin el prefijo «course_», como en org_config `salas`.
    course_uuid: str = Field(default="", index=True, max_length=80)
    chapter_uuid: str = Field(default="", index=True, max_length=80)
    tema: str = Field(default="", max_length=160)
    # Día de la clase (AAAA-MM-DD, hora de Países Bajos).
    fecha: str = Field(default="", max_length=10)
    # Vacío = esa semana no hay tarea.
    enunciado: str = Field(default="", max_length=4000)
    # Último día para entregar (AAAA-MM-DD). Vacío = el domingo de esa semana.
    fecha_limite: str = Field(default="", max_length=10)
    creada_por: str = Field(default="", max_length=120)
    created_at: str = ""
    updated_at: str = ""
    # Avisar a los alumnos en la campana (05/11/2026): "" = no; si no, sí, y
    # si es una fecha, desde cuándo (al marcar la casilla). Las semanas de
    # antes avisan de la presentación ("si", como desde el 28/10) y no de la
    # grabación.
    aviso_presentacion: str = Field(default="si", max_length=40)
    aviso_grabacion: str = Field(default="", max_length=40)
    # Los avisos que el equipo mandó a la clase desde esta semana (06/11/2026,
    # «Avisar a la clase»): una lista en JSON, cada uno con su texto y a qué
    # alumnos fue. Salen en la campana de esos alumnos. Vacío = ninguno.
    avisos: str = ""
    # Quién vino a la clase de esa semana, apuntado por el profe (07/11/2026,
    # «pasar lista»): JSON {user_id: {"fue": true/false, "por": nombre, "at":
    # iso}}. Manda sobre lo que diga la sala de Daily. Vacío = nadie lo apuntó.
    asistencia: str = ""
    # «¿Vienes a la clase?» (rediseño, 07/11/2026): {user_id: {va, at}}.
    confirmaciones: str = ""
    # Alumnos que ESA semana van a la clase del otro grupo (08/11/2026,
    # services/tareas/cambio_semana.py): {user_id: {"destino": id de la
    # semana del otro grupo, "por", "at"}}. Va en la semana de SU clase.
    cambios: str = ""
    # El material del profe (09/11/2026, services/tareas/material_profe.py):
    # la presentación completa (archivos o enlaces) y notas para preparar la
    # clase. Solo lo ve el equipo. JSON {notas, archivos: [...]}.
    material_profe: str = ""
    # La grabación de la sala publicada en esta semana (10/11/2026,
    # services/salas/estudio_grabaciones.py): la grabación se queda en Daily y
    # aquí va QUÉ se enseña. JSON {partes: [{id, dur, trozos: [[desde, hasta]]}],
    # titulo, publicada_at, por, vistas: {user_id: iso}}. Vacío = sin publicar.
    grabacion_sala: str = ""
    # La tarea con rúbrica (21/12/2026, services/tareas/rubrica.py): sus cinco
    # partes en JSON {tipo, estandares, situacion, incluir, formato, frases}.
    # Vacío = una tarea de antes, solo con su enunciado.
    rubrica: str = ""


class TareaEntrega(SQLModel, table=True):
    __tablename__ = "tarea_entrega"

    id: Optional[int] = Field(default=None, primary_key=True)
    tarea_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    texto: str = Field(default="", max_length=6000)
    # Ruta relativa dentro de content/ (privado/tareas/<org>/…).
    audio: str = Field(default="", max_length=300)
    audio_seg: int = 0
    entregada_at: str = ""
    actualizada_at: str = ""
    # entregada → corregida
    estado: str = Field(default="entregada", max_length=20)
    correccion_texto: str = Field(default="", max_length=6000)
    correccion_audio: str = Field(default="", max_length=300)
    correccion_audio_seg: int = 0
    corregida_por_id: int = 0
    corregida_por: str = Field(default="", max_length=120)
    corregida_at: str = ""
    # Cuándo vio el alumno la corrección (apaga el aviso de la campana).
    vista_at: str = ""
    # La corrección con rúbrica (21/12/2026): los 4 criterios de 0 a 3, los
    # estándares que trabajaba la tarea, quién y cuándo. Vacío = sin rúbrica.
    rubrica: str = ""
