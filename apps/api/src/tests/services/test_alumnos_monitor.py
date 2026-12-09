"""Progreso y camino para el monitor (09/12/2026): solo lo que puede mirar,
nada de contacto, recordatorios ni dinero."""

from src.services.equipo import alumnos_monitor as AM


def _fila_progreso():
    return {
        "user_id": 7,
        "nombre": "Ana López",
        "email": "ana@ejemplo.com",
        "telefono": "+31612345678",
        "user_uuid": "user_x",
        "avatar": "a.png",
        "alta": "2026-10-01",
        "ultima_entrada": "2026-12-08T10:00:00",
        "donde": {"titulo": "1.3 Lezen"},
        "siguiente": {"titulo": "1.4 Luisteren"},
        "seguir_uuid": "activity_x",
        "hechas": 30,
        "total": 100,
        "pct": 30,
        "modulos": [{"numero": 1, "hechas": 30, "total": 40}],
        "estado": {"id": "activo"},
        "ultimo_recordatorio": {"sent_at": "2026-12-01", "por": "Rida"},
        "resumen": {"baja": False, "ultimo": "2026-12-07"},
        "sin_avanzar": {"atascado": False, "dias": 2, "desde": "2026-12-06", "sin_empezar": False, "escrito_hace_poco": True},
        "pausa": {"desde": "2026-12-01", "hasta": "2026-12-20", "dias": 20, "estado": "activa", "motivo": "operación", "por": "Rida"},
        "plan": {"objetivo": "Trabajo", "texto": "", "dias": "lun, mié", "hora": "19:00", "minutos": 20, "conocerte": {"problema": "hablar"}},
        "importe_cents": 59700,
    }


def test_progreso_sin_contacto_ni_dinero():
    fila = AM.progreso_para(_fila_progreso(), ["Groep rood", ""])
    for fuera in ("email", "telefono", "user_uuid", "seguir_uuid", "ultimo_recordatorio", "resumen", "importe_cents"):
        assert fuera not in fila
    assert fila["nombre"] == "Ana López"
    assert fila["pct"] == 30
    assert fila["grupos"] == ["Groep rood"]
    assert "escrito_hace_poco" not in fila["sin_avanzar"]
    assert fila["pausa"] == {"desde": "2026-12-01", "hasta": "2026-12-20", "dias": 20, "estado": "activa"}
    assert fila["plan"]["objetivo"] == "Trabajo"
    assert fila["plan"]["conocerte"] == {"problema": "hablar"}


def test_camino_sin_correo():
    fila = AM.camino_para(
        {
            "user_id": 7,
            "nombre": "Ana",
            "email": "ana@ejemplo.com",
            "grupos": ["Groep rood"],
            "entro": "2026-10-01",
            "semana": 10,
            "termina": "2027-01-20",
            "estado": "en-curso",
            "acceso_hasta": "2027-04-01",
            "clases_directo": 6,
            "clases_por_curso": [{"curso": "Conversatieles", "n": 6}],
            "pausa": None,
        }
    )
    assert "email" not in fila and "acceso_hasta" not in fila
    assert fila["semana"] == 10 and fila["clases_directo"] == 6
    assert fila["pausa"] is None
