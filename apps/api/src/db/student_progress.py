"""
Per-student progress signals: streak, last position, onboarding checks, theme
preference and a couple of derived counters. One row per user.

The `lesson_completion` table tracks each lesson the student has finished, with
the time spent on it — that powers the "real" /progreso page and the
"continue where you left off" experience.
"""

from typing import List, Optional

from pydantic import BaseModel
from sqlalchemy import Column, ForeignKey, Index, Integer, JSON, String, Text
from sqlmodel import Field, SQLModel


class StudentProgress(SQLModel, table=True):
    __tablename__ = "student_progress"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(
        sa_column=Column(
            Integer,
            ForeignKey("user.id", ondelete="CASCADE"),
            index=True,
            unique=True,
        )
    )
    last_visit_date: str = ""  # ISO date YYYY-MM-DD
    current_streak: int = 0
    longest_streak: int = 0
    # Free-form so we can evolve without migrations.
    current_position: dict = Field(default_factory=dict, sa_column=Column(JSON))
    onboarding_state: dict = Field(default_factory=dict, sa_column=Column(JSON))
    theme: str = "light"  # "light" | "dark" | "system"
    time_seconds_total: int = 0
    # Su objetivo y sus días de estudio (JSON en texto; services/plan/plan.py).
    plan: Optional[str] = Field(default="", sa_column=Column(Text, default="", nullable=True))
    # Lo que sacó en los ejercicios de cada lectura semanal (services/lecturas/resultados.py).
    lecturas: Optional[str] = Field(default="", sa_column=Column(Text, default="", nullable=True))
    # El repaso diario (20/12/2026): días hechos y palabras falladas, JSON.
    repaso: Optional[str] = Field(default="", sa_column=Column(Text, default="", nullable=True))
    # «Mis palabras» (20/12/2026): las que marca «No la domino», con su próximo repaso. JSON.
    palabras: Optional[str] = Field(default="", sa_column=Column(Text, default="", nullable=True))
    creation_date: str = ""
    update_date: str = ""


class StudentVisitDay(SQLModel, table=True):
    """Un día en que el alumno entró. Una fila por alumno y día.

    `student_progress` solo guarda la ÚLTIMA visita, y con un único valor no
    se puede dibujar la retención por cohortes (qué % de los que entraron en
    septiembre seguía entrando en su semana 3). Esto es el historial mínimo
    para poder responder a eso: dos columnas y nada más.
    """

    __tablename__ = "student_visit_day"
    __table_args__ = (
        Index("ix_student_visit_day_user_day", "user_id", "day", unique=True),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(
        sa_column=Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), index=True)
    )
    day: str = Field(sa_column=Column(String(10), index=True))  # YYYY-MM-DD


class LessonCompletion(SQLModel, table=True):
    __tablename__ = "lesson_completion"
    __table_args__ = (
        Index(
            "ix_lesson_completion_user_lesson",
            "user_id",
            "lesson_id",
            unique=True,
        ),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(
        sa_column=Column(
            Integer, ForeignKey("user.id", ondelete="CASCADE"), index=True
        )
    )
    lesson_id: str = Field(sa_column=Column(String(255), index=True))
    module_id: str = ""
    completed_at: str = ""
    time_seconds: int = 0


# ── API DTOs ────────────────────────────────────────────────────────────────

class StudentProgressRead(BaseModel):
    last_visit_date: str
    current_streak: int
    longest_streak: int
    current_position: dict
    onboarding_state: dict
    theme: str
    time_seconds_total: int


class StudentProgressPatch(BaseModel):
    # Every field optional — PUT acts as a partial update.
    current_position: Optional[dict] = None
    onboarding_state: Optional[dict] = None
    theme: Optional[str] = None
    time_seconds_total: Optional[int] = None


class LessonCompletionCreate(BaseModel):
    module_id: str = ""
    time_seconds: int = 0


class LessonCompletionRead(BaseModel):
    lesson_id: str
    module_id: str
    completed_at: str
    time_seconds: int


class WeakWord(BaseModel):
    label: str
    fails: int


class StudentVisitResponse(BaseModel):
    last_visit_date: str
    current_streak: int
    longest_streak: int


class AttemptWithKey(BaseModel):
    section_key: str
    score: int
    total: int
    failed_labels: List[str]
    date: str


class StudentInsightsRead(BaseModel):
    """Everything the Home / Progreso pages need, in one round trip."""

    progress: StudentProgressRead
    completions: List[LessonCompletionRead]
    attempts: List[AttemptWithKey]
    weak_words: List[WeakWord]
