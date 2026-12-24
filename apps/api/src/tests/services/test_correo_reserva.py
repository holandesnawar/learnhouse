"""El correo de Rida al reservar una llamada (27/10/2026). Calendly es de
mentira: se comprueba la firma, qué se saca de cada aviso y que el correo sale
una sola vez por persona (ni en un cambio de hora, ni al volver a reservar)."""

import json
import time
from unittest.mock import patch

import pytest
from sqlmodel import select

from src.db.contact_event import ContactEvent
from src.db.organization_config import OrganizationConfig
from src.db.panel_negocio import LeadPipeline  # noqa: F401  (para que exista la tabla en la base de pruebas)
from src.db.enrollment import Enrollment  # noqa: F401  (ídem: sin esto, el archivo suelto falla)
from src.db.enrollment_request import EnrollmentRequest  # noqa: F401
from src.services.contactos import correo_reserva as C
from src.services.users import emails as E

LLAMADA = "https://api.calendly.com/event_types/LLAMADA"
CLAVE = C.clave_firma("secreto-de-prueba")


def aviso(email="ana@x.com", nombre="ana lópez", tipo=LLAMADA, old_invitee=None, evento="invitee.created", **mas):
    payload = {
        "email": email,
        "name": nombre,
        "first_name": None,
        "timezone": "Europe/Amsterdam",
        "old_invitee": old_invitee,
        "reschedule_url": "https://calendly.com/reschedulings/abc",
        "cancel_url": "https://calendly.com/cancellations/abc",
        "uri": "https://api.calendly.com/scheduled_events/EV1/invitees/INV1",
        "questions_and_answers": [{"question": "Teléfono (WhatsApp)", "answer": "+31 6 1234 5678"}],
        "scheduled_event": {
            "uri": "https://api.calendly.com/scheduled_events/EV1",
            "event_type": tipo,
            "start_time": "2026-10-29T17:00:00.000000Z",
            "location": {"type": "zoom", "join_url": "https://zoom.us/j/123"},
            "event_memberships": [{"user_email": "rida@x.com", "user_name": "Rida"}],
        },
    }
    payload.update(mas)
    return {"event": evento, "payload": payload}


def firmado(cuerpo: dict, clave=CLAVE, t=None):
    crudo = json.dumps(cuerpo).encode()
    return crudo, C.firmar(crudo, clave, int(time.time() if t is None else t))


# ── la firma ───────────────────────────────────────────────────────────────


def test_la_firma_de_calendly():
    crudo, cabecera = firmado(aviso())
    assert C.firma_valida(cabecera, crudo, CLAVE)
    assert not C.firma_valida(cabecera, crudo, C.clave_firma("otro-secreto"))
    assert not C.firma_valida(cabecera, crudo + b" ", CLAVE)  # cuerpo tocado
    assert not C.firma_valida("", crudo, CLAVE)
    assert not C.firma_valida("v1=abc", crudo, CLAVE)
    viejo, cab_vieja = firmado(aviso(), t=time.time() - 3600)
    assert not C.firma_valida(cab_vieja, viejo, CLAVE)  # un aviso viejo reenviado
    # Con dos firmas (cambio de clave en Calendly), vale cualquiera.
    t = cabecera.split(",")[0]
    assert C.firma_valida(f"{t},v1=deadbeef,{cabecera.split(',')[1]}", crudo, CLAVE)


# ── lo que se saca de cada aviso ───────────────────────────────────────────


def test_lo_que_se_saca_de_una_reserva():
    r = C.reserva_de(aviso())
    assert r["email"] == "ana@x.com"
    assert r["nombre_pila"] == "Ana"
    assert r["telefono"] == "+31 6 1234 5678"
    assert r["enlace"] == "https://zoom.us/j/123"
    assert r["cambiar"].endswith("/abc")
    assert r["tipo_evento"] == LLAMADA
    assert r["cambio_de_hora"] is False
    assert C.reserva_de(aviso(old_invitee="https://api.calendly.com/.../OLD"))["cambio_de_hora"] is True
    assert C.reserva_de(aviso(evento="invitee.canceled")) is None
    assert C.reserva_de(aviso(email="")) is None


def test_con_google_meet_tambien_sale_el_enlace():
    """Desde el 01/11/2026 las llamadas van por Google Meet (Calendly lo llama
    `google_conference`): el enlace se saca igual que el de Zoom."""
    ev = aviso()
    ev["payload"]["scheduled_event"]["location"] = {
        "type": "google_conference",
        "join_url": "https://meet.google.com/abc-defg-hij",
    }
    assert C.reserva_de(ev)["enlace"] == "https://meet.google.com/abc-defg-hij"


def test_el_correo_ya_no_dice_zoom():
    assert "zoom" not in C.DE_FABRICA["texto"].lower()
    assert C.FRASE_VIDEOLLAMADA in C.DE_FABRICA["texto"]
    # Un texto guardado en el panel con la frase de antes sale con la de ahora,
    # aunque el resto lo hubiera retocado.
    viejo = "Hola {nombre}, gracias.\n\n" + C.FRASES_ANTERIORES[0] + "\n\nUn abrazo"
    limpio = C.config_limpia({"activo": True, "texto": viejo})
    assert "Zoom" not in limpio["texto"]
    assert limpio["texto"] == "Hola {nombre}, gracias.\n\n" + C.FRASE_VIDEOLLAMADA + "\n\nUn abrazo"
    # Lo que no tiene esa frase no se toca.
    assert C.config_limpia({"texto": "Por Zoom, sí"})["texto"] == "Por Zoom, sí"


def test_dia_y_hora_en_la_hora_de_la_persona():
    assert C.cuando("2026-10-29T17:00:00.000000Z", "Europe/Amsterdam") == ("jueves 29 de octubre", "18:00")
    assert C.cuando("2026-10-29T17:00:00Z", "America/Mexico_City") == ("jueves 29 de octubre", "11:00")
    assert C.cuando("2026-10-29T17:00:00Z", "No/Existe") == ("jueves 29 de octubre", "18:00")
    assert C.cuando("", "") == ("", "")


def test_los_huecos():
    valores = {"nombre": "Ana", "dia": "jueves 29 de octubre", "hora": "18:00"}
    assert C.rellenar("¡Hola, {nombre}! El {dia} a las {hora}.", valores) == "¡Hola, Ana! El jueves 29 de octubre a las 18:00."
    assert C.rellenar("¡Hola, {nombre}!", {}) == "¡Hola!"
    assert C.huecos_que_no_valen("Hola {Nombre} {dia} {x}") == ["Nombre", "x"]
    assert C.huecos_que_no_valen(C.DE_FABRICA["asunto"] + C.DE_FABRICA["texto"]) == []


def test_el_correo_es_una_carta_de_rida():
    r = C.armar(C.reserva_de_ejemplo("ana@x.com", "Ana"), C.DE_FABRICA["asunto"], C.DE_FABRICA["texto"], preview=True)
    assert r["asunto"].startswith("Confirma tu llamada del ")
    # El botón de confirmar (24/12), con el enlace firmado y su plazo escrito.
    assert "Confirmo mi asistencia" in r["html"] and "/auth/confirmar-llamada?c=ejemplo." in r["html"]
    assert "[confirmar]" not in r["html"] and "antes del " in r["html"]
    assert "¡Hola, Ana!" in r["html"] and "Rida Nawar" in r["html"]
    assert "El equipo de Nawar" not in r["html"]  # sin la firma del equipo: firma Rida
    assert "{" not in r["html"].split("<body")[1].split("<style")[0]


# ── el ciclo entero, con base de datos ─────────────────────────────────────


@pytest.fixture
async def escuela(db, org):
    db.add(OrganizationConfig(org_id=org.id, config={"correo_reserva": {"activo": True}}))
    await db.commit()
    return org


class Envios:
    def __init__(self, falla=False):
        self.a: list[tuple[str, str, str]] = []
        self.falla = falla

    def __call__(self, email, asunto, texto, preview=False, botones=None):
        if self.falla:
            raise RuntimeError("Resend no contesta")
        self.a.append((email, asunto, texto))
        return None


async def _sin_aviso_al_equipo(*a, **k):
    return None


async def _tipo():
    return {LLAMADA}


def _parches(envios):
    return [
        patch.object(C, "_secreto", lambda: "secreto-de-prueba"),
        patch.object(C, "_tipos_de_llamada", _tipo),
        patch.object(C, "_avisar_reparto", _sin_aviso_al_equipo),
        patch.object(C, "_redis", lambda: None),
        patch.object(E, "send_correo_reserva_email", envios),
    ]


async def _atender(db, cuerpo, envios):
    crudo, cabecera = firmado(cuerpo)
    ps = _parches(envios)
    for p in ps:
        p.start()
    try:
        return await C.atender_aviso(crudo, cabecera, db)
    finally:
        for p in ps:
            p.stop()


async def test_sale_una_vez_por_persona(db, escuela):
    envios = Envios()
    assert await _atender(db, aviso(), envios) == "enviado"
    assert len(envios.a) == 1
    email, asunto, texto = envios.a[0]
    assert email == "ana@x.com" and asunto == "Confirma tu llamada del jueves 29 de octubre"
    assert texto.startswith("¡Hola, Ana!") and "jueves 29 de octubre a las 18:00" in texto
    # La marca queda en su ficha.
    marcas = (await db.execute(select(ContactEvent).where(ContactEvent.kind == C.TIPO_EVENTO))).scalars().all()
    assert [m.email for m in marcas] == ["ana@x.com"]
    # Cancela y vuelve a reservar: no le llega otra vez.
    assert await _atender(db, aviso(nombre="Ana"), envios) == "ya-lo-tenia"
    assert len(envios.a) == 1


async def test_un_cambio_de_hora_no_manda_nada(db, escuela):
    envios = Envios()
    assert await _atender(db, aviso(old_invitee="https://api.calendly.com/x/OLD"), envios) == "cambio-de-hora"
    assert envios.a == []


async def test_otro_evento_del_calendly_no_manda_nada(db, escuela):
    envios = Envios()
    assert await _atender(db, aviso(tipo="https://api.calendly.com/event_types/PROVEEDOR"), envios) == "otro-evento"
    assert envios.a == []


async def test_apagado_no_manda_nada(db, org):
    db.add(OrganizationConfig(org_id=org.id, config={}))
    await db.commit()
    envios = Envios()
    assert await _atender(db, aviso(), envios) == "apagado"
    assert envios.a == []


async def test_sin_firma_no_entra(db, escuela):
    crudo = json.dumps(aviso()).encode()
    with patch.object(C, "_secreto", lambda: "secreto-de-prueba"), patch.object(C, "_redis", lambda: None):
        with pytest.raises(PermissionError):
            await C.atender_aviso(crudo, C.firmar(crudo, C.clave_firma("otro"), int(time.time())), db)


async def test_si_el_envio_falla_se_reintenta(db, escuela):
    with pytest.raises(RuntimeError):
        await _atender(db, aviso(), Envios(falla=True))
    # Sin marca: el reintento de Calendly lo manda.
    assert (await db.execute(select(ContactEvent).where(ContactEvent.kind == C.TIPO_EVENTO))).first() is None
    envios = Envios()
    assert await _atender(db, aviso(), envios) == "enviado"
    assert len(envios.a) == 1


async def test_guardar_el_texto(db, org):
    db.add(OrganizationConfig(org_id=org.id, config={}))
    await db.commit()
    estado = await C.leer(db, org.id)
    assert estado["activo"] is False and estado["asunto"] == C.DE_FABRICA["asunto"]
    with pytest.raises(ValueError):
        await C.guardar(org.id, {"texto": "Hola {Nombre}"}, "Rida", db)
    estado = await C.guardar(org.id, {"activo": True, "asunto": "Hola {nombre}", "texto": "Texto {dia}"}, "Rida", db)
    assert estado["activo"] is True and estado["por"] == "Rida" and estado["cambiado_en"]
    assert estado["asunto"] == "Hola {nombre}"
    # Vacío = el de fábrica.
    estado = await C.guardar(org.id, {"texto": "  "}, "Rida", db)
    assert estado["texto"] == C.DE_FABRICA["texto"] and estado["activo"] is True


# ── el «llamada nueva» al equipo no se repite ──────────────────────────────


class RedisFalso:
    def __init__(self):
        self.d: dict = {}

    def set(self, k, v, nx=False, ex=None):
        if nx and k in self.d:
            return None
        self.d[k] = v
        return True

    def delete(self, k):
        self.d.pop(k, None)


async def test_la_misma_reserva_avisa_una_vez_al_equipo(db):
    from src.services.panel import reparto

    enviados = []
    r = RedisFalso()

    async def _equipo(_db):
        return 1, []

    async def _admins(_db):
        return ["admin@x.com"]

    with patch("src.core.redis.get_redis_client", lambda: r), patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch(
        "src.services.contactos.llamadas.emails_de_administradores", _admins
    ), patch.object(E, "send_llamada_agendada_email", lambda destino, datos: enviados.append((destino, datos))):
        assert await reparto.avisar_llamada_nueva({"email": "Ana@x.com", "cuando": "jue 29 oct · 18:00"}, db) == 1
        # La web avisa de la misma reserva un momento después: no se repite.
        assert await reparto.avisar_llamada_nueva({"email": "ana@x.com"}, db) == 0
    assert len(enviados) == 1

    # Si el correo al equipo falla, el siguiente aviso de esa reserva lo intenta.
    def _falla(destino, datos):
        raise RuntimeError("Resend no contesta")

    with patch("src.core.redis.get_redis_client", lambda: r), patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch(
        "src.services.contactos.llamadas.emails_de_administradores", _admins
    ):
        with patch.object(E, "send_llamada_agendada_email", _falla):
            assert await reparto.avisar_llamada_nueva({"email": "luis@x.com"}, db) == 0
        with patch.object(E, "send_llamada_agendada_email", lambda destino, datos: enviados.append((destino, datos))):
            assert await reparto.avisar_llamada_nueva({"email": "luis@x.com"}, db) == 1


async def test_si_ya_tenia_closer_el_aviso_va_a_su_closer(db):
    """Segunda closer (28/10): quien ya tenía closer y vuelve a reservar (tras
    un No show) no pasa por «Por asignar»: el aviso le llega a su closer."""
    from src.services.panel import pipeline, reparto

    await pipeline.asignar("eva@x.com", 7, "Laura", "Rida", db)
    agendadas, asignadas = [], []

    async def _equipo(_db):
        return 1, [{"id": 7, "nombre": "Laura", "email": "laura@x.com"}, {"id": 3, "nombre": "Diego", "email": "diego@x.com"}]

    async def _admins(_db):
        return ["admin@x.com"]

    with patch("src.core.redis.get_redis_client", lambda: None), patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch(
        "src.services.contactos.llamadas.emails_de_administradores", _admins
    ), patch.object(E, "send_llamada_agendada_email", lambda d, x: agendadas.append(d)), patch.object(
        E, "send_llamada_asignada_email", lambda d, x: asignadas.append((d, x))
    ):
        assert await reparto.avisar_llamada_nueva({"email": "Eva@x.com", "cuando": "vie 30 oct · 18:00"}, db) == 1
        # Alguien nuevo, sin closer: a quien reparte (aquí, los administradores).
        assert await reparto.avisar_llamada_nueva({"email": "nuevo@x.com"}, db) == 1
    assert asignadas == [("laura@x.com", {"email": "Eva@x.com", "cuando": "vie 30 oct · 18:00", "vuelve": True})]
    assert agendadas == ["admin@x.com"]
    html = E.send_llamada_asignada_email("laura@x.com", {"nombre": "Eva", "vuelve": True}, preview=True)
    assert "Ha reservado una llamada contigo" in str(html)


async def test_un_cambio_de_hora_del_equipo_no_manda_nada(db, escuela):
    """31/10: el equipo cambia la hora desde la escuela. Calendly avisa de la
    reserva nueva sin `old_invitee`; la marca de la ficha la reconoce."""
    from datetime import datetime, timezone

    from src.services.contactos import reservar as R

    db.add(ContactEvent(
        email="ana@x.com", kind=R.TIPO_CAMBIO, source="equipo",
        extra=json.dumps({"autor": "Diego", "inicio": "2026-10-29T17:00:00+00:00"}),
        created_at=datetime.now(timezone.utc).isoformat(),
    ))
    await db.commit()
    envios, equipo = Envios(), []

    async def _al_equipo(*a, **k):
        equipo.append(a)

    with patch.object(C, "_avisar_reparto", _al_equipo):
        crudo, cabecera = firmado(aviso())
        ps = [p for p in _parches(envios) if getattr(p, "attribute", "") != "_avisar_reparto"]
        for p in ps:
            p.start()
        try:
            assert await C.atender_aviso(crudo, cabecera, db) == "cambio-de-hora"
        finally:
            for p in ps:
                p.stop()
    assert envios.a == [] and equipo == []


# ── Calendly Teams (31/10): el closer que elige Calendly por turnos ────────


def test_el_anfitrion_de_la_reserva():
    """El aviso trae quién atiende la cita (`event_memberships`)."""
    a = aviso()
    a["payload"]["scheduled_event"]["event_memberships"] = [
        {"user": "https://api.calendly.com/users/BELEN", "user_email": "Belen@Nawar.com", "user_name": "Belén"}
    ]
    assert C.reserva_de(a)["anfitrion_email"] == "belen@nawar.com"
    sin = aviso()
    del sin["payload"]["scheduled_event"]["event_memberships"]
    assert C.reserva_de(sin)["anfitrion_email"] == ""


def test_que_closer_es_el_anfitrion():
    from src.services.panel.reparto import closer_del_anfitrion

    equipo = [
        {"id": 1, "nombre": "Rida", "rol": "Administrador", "email": "holandesnawar@gmail.com"},
        {"id": 4, "nombre": "Diego Ruiz", "rol": "Closer", "email": "diego.personal@gmail.com"},
        {"id": 5, "nombre": "Belén Soto", "rol": "Closer", "email": "belen@holandesnawar.com"},
    ]
    mapa = {"4": "diego@holandesnawar.com"}
    # Con su correo de Calendly apuntado, o con el de su cuenta si es closer.
    assert closer_del_anfitrion("Diego@holandesnawar.com", equipo, mapa)["id"] == 4
    assert closer_del_anfitrion("belen@holandesnawar.com", equipo, mapa)["id"] == 5
    # El usuario principal de Calendly no es closer: sigue a «Por asignar».
    assert closer_del_anfitrion("holandesnawar@gmail.com", equipo, mapa) is None
    assert closer_del_anfitrion("", equipo, mapa) is None
    # Si el administrador también atiende, se le apunta a mano.
    assert closer_del_anfitrion("holandesnawar@gmail.com", equipo, {"1": "holandesnawar@gmail.com"})["id"] == 1


def test_los_correos_de_calendly_se_guardan_limpios():
    from src.services.panel.reparto import correos_calendly

    assert correos_calendly({"4": " Diego@X.com ", "x": "a@b.com", "5": "sin-arroba", 6: "c@d.com"}) == {
        "4": "diego@x.com", "6": "c@d.com",
    }
    assert correos_calendly(None) == {}


EQUIPO_TEAMS = [
    {"id": 1, "nombre": "Rida", "rol": "Administrador", "email": "rida@x.com"},
    {"id": 4, "nombre": "Diego Ruiz", "rol": "Closer", "email": "diego@x.com"},
    {"id": 5, "nombre": "Belén Soto", "rol": "Closer", "email": "belen@x.com"},
]


async def test_la_reserva_por_turnos_queda_para_su_closer_sin_repartela(db, escuela):
    """Calendly le da la llamada a Belén: la tarjeta es suya y a los
    administradores les llega solo «la lleva Belén» (31/10, "yo me quiero
    enterar"), no «repártela». Si el anfitrión no es un closer (el usuario
    principal), como siempre: «repártela»."""
    from src.services.panel import pipeline, reparto

    async def _equipo(_db):
        return 1, EQUIPO_TEAMS

    async def _admins(_db):
        return ["rida@x.com"]

    agendadas = []
    suyas = []
    with patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch(
        "src.services.contactos.llamadas.emails_de_administradores", _admins
    ), patch("src.core.redis.get_redis_client", lambda: None), patch(
        "src.services.crm.systeme.marcar_llamada_reservada", lambda *a, **k: None
    ), patch.object(E, "send_llamada_agendada_email", lambda d, x: agendadas.append((d, x.get("closer", "")))), patch.object(
        E, "send_llamada_asignada_email", lambda d, x: suyas.append((d, x))
    ):
        await C._avisar_reparto(
            {"email": "ana@x.com", "nombre": "Ana", "anfitrion_email": "belen@x.com", "enlace": "https://zoom.us/j/1"}, db
        )
        await C._avisar_reparto({"email": "leo@x.com", "nombre": "Leo", "anfitrion_email": "rida@x.com"}, db)
    g = await pipeline.guardadas(db)
    assert (g["ana@x.com"]["closer_id"], g["ana@x.com"]["closer"]) == (5, "Belén Soto")
    assert "leo@x.com" not in g
    assert agendadas == [("rida@x.com", "Belén Soto"), ("rida@x.com", "")]
    # A Belén la escuela no le escribe: ya le avisa Calendly (04/11).
    assert suyas == []


async def test_al_closer_solo_se_le_avisa_si_tiene_puesto_a_quien(db, escuela):
    """Diego usa la cuenta de Calendly del administrador: el aviso de Calendly
    le llega al administrador, no a él. Con «Avisarle a» puesto, la escuela le
    escribe a ese correo; a quien no lo tiene puesto, nada (04/11)."""
    from src.services.panel import reparto

    async def _equipo(_db):
        return 1, EQUIPO_TEAMS

    async def _admins(_db):
        return ["rida@x.com"]

    async def _leer(_db, org_id=None):
        return {"repartidor_id": 0, "calendly": {"4": "rida.calendly@x.com"}, "avisar": {"4": "diego@nawar.es"}}

    agendadas, suyas = [], []
    with patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch.object(reparto, "leer", _leer), patch(
        "src.services.contactos.llamadas.emails_de_administradores", _admins
    ), patch("src.core.redis.get_redis_client", lambda: None), patch(
        "src.services.crm.systeme.marcar_llamada_reservada", lambda *a, **k: None
    ), patch.object(E, "send_llamada_agendada_email", lambda d, x: agendadas.append((d, x.get("closer", "")))), patch.object(
        E, "send_llamada_asignada_email", lambda d, x: suyas.append((d, x))
    ):
        await C._avisar_reparto(
            {"email": "ana@x.com", "nombre": "Ana", "anfitrion_email": "rida.calendly@x.com", "enlace": "https://meet.google.com/a"},
            db,
        )
        await C._avisar_reparto({"email": "leo@x.com", "nombre": "Leo", "anfitrion_email": "belen@x.com"}, db)
    assert agendadas == [("rida@x.com", "Diego Ruiz"), ("rida@x.com", "Belén Soto")]
    assert [(d, x.get("calendly"), x.get("enlace")) for d, x in suyas] == [
        ("diego@nawar.es", True, "https://meet.google.com/a")
    ]


async def test_el_closer_recibe_su_aviso_aunque_la_web_avisara_antes(db, escuela):
    """05/11, "no le llega nada a Diego": si la web había avisado antes de la
    misma reserva, la marca del «la lleva» ya estaba puesta y el correo del
    closer no salía. Ahora lleva su propia marca, y una sola vez."""
    from src.services.panel import reparto

    class RedisFalso:
        def __init__(self):
            self.claves = {"llamada-nueva:ana@x.com": "1"}  # la web avisó antes

        def set(self, k, v, nx=False, ex=None):
            if nx and k in self.claves:
                return None
            self.claves[k] = v
            return True

        def delete(self, k):
            self.claves.pop(k, None)

        def get(self, k):
            return self.claves.get(k)

    falso = RedisFalso()

    async def _equipo(_db):
        return 1, EQUIPO_TEAMS

    async def _admins(_db):
        return ["rida@x.com"]

    async def _leer(_db, org_id=None):
        return {"repartidor_id": 0, "calendly": {"4": "rida.calendly@x.com"}, "avisar": {"4": "diego@nawar.es"}}

    agendadas, suyas = [], []
    with patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch.object(reparto, "leer", _leer), patch(
        "src.services.contactos.llamadas.emails_de_administradores", _admins
    ), patch("src.core.redis.get_redis_client", lambda: falso), patch.object(C, "_redis", lambda: falso), patch(
        "src.services.crm.systeme.marcar_llamada_reservada", lambda *a, **k: None
    ), patch.object(E, "send_llamada_agendada_email", lambda d, x: agendadas.append(d)), patch.object(
        E, "send_llamada_asignada_email", lambda d, x: suyas.append(d)
    ):
        reserva = {"email": "ana@x.com", "nombre": "Ana", "anfitrion_email": "rida.calendly@x.com"}
        await C._avisar_reparto(reserva, db)
        await C._avisar_reparto(reserva, db)  # Calendly reintenta: no se repite
        hecho = C.ultima_reserva()
    assert suyas == ["diego@nawar.es"]
    assert agendadas == []  # el «la lleva» ya lo había mandado la web
    assert hecho["persona"] == "Ana" and "La lleva Diego" in hecho["texto"]


def test_lo_que_hizo_la_escuela_en_una_frase():
    diego = EQUIPO_TEAMS[1]
    assert "no es de ningún closer" in C.texto_de_lo_hecho(None, "h@x.com", {})
    assert "Por asignar" in C.texto_de_lo_hecho(None, "", {})
    t = C.texto_de_lo_hecho(diego, "h@x.com", {"avisar_a": "diego@nawar.es", "closer_avisado": "diego@nawar.es", "avisados": ["rida@x.com"]})
    assert t == "La lleva Diego. Se le avisó por correo a diego@nawar.es. «La lleva» a: rida@x.com."
    assert "No tiene puesto «La escuela le avisa a»" in C.texto_de_lo_hecho(diego, "h@x.com", {})


async def test_si_el_aviso_no_trae_anfitrion_se_pide_a_calendly():
    async def _pedir(cliente, metodo, url, **kw):
        return {"resource": {"start_time": "2026-11-06T17:00:00Z", "event_type": "https://api/et/1",
                             "event_memberships": [{"user_email": "H@X.com", "user_name": "H"}]}}

    class _Cliente:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

    with patch.object(C.R, "_pedir", _pedir), patch.object(C.R, "_cliente", lambda: _Cliente()):
        r = await C._completar({"email": "a@x.com", "inicio": "2026-11-06T17:00:00Z", "tipo_evento": "https://api/et/1",
                                "evento": "https://api/ev/1", "anfitrion_email": ""})
    assert r["anfitrion_email"] == "h@x.com"


def test_avisarle_a_se_guarda_limpio():
    from src.services.panel.reparto import correos_calendly

    assert correos_calendly({"4": " Diego@Nawar.es ", "5": ""}) == {"4": "diego@nawar.es"}


def test_el_aviso_al_closer_de_calendly():
    r = E.send_llamada_asignada_email(
        "diego@x.com",
        {"nombre": "Ana", "email": "ana@x.com", "telefono": "+31612345678", "cuando": "jue 6 nov · 18:00",
         "enlace": "https://meet.google.com/abc", "calendly": True},
        preview=True,
    )
    assert r["subject"] == "Te ha tocado una llamada: Ana · jue 6 nov · 18:00"
    assert "Te la ha dado Calendly" in r["html"] and "meet.google.com/abc" in r["html"]
    assert "wa.me/31612345678" in r["html"]


def test_el_aviso_de_la_lleva_x():
    """A quién: administradores y quien reparte, sin el closer (ya le avisó
    Calendly) y sin repetir. Y el correo dice quién la lleva."""
    from src.services.panel.reparto import destinos_con_closer

    belen = EQUIPO_TEAMS[2]
    assert destinos_con_closer(belen, 4, EQUIPO_TEAMS, ["rida@x.com"]) == ["rida@x.com", "diego@x.com"]
    # Si reparte la propia Belén, a ella no (ya le llegó de Calendly).
    assert destinos_con_closer(belen, 5, EQUIPO_TEAMS, ["Rida@x.com", "rida@x.com"]) == ["rida@x.com"]
    r = E.send_llamada_agendada_email("rida@x.com", {"nombre": "Ana", "email": "ana@x.com", "cuando": "jue 6 nov · 18:00", "closer": "Belén Soto"}, preview=True)
    assert r["subject"] == "Llamada nueva: Ana · jue 6 nov · 18:00 · la lleva Belén"
    assert "La lleva <strong>Belén</strong>" in r["html"] and "Por asignar" not in r["html"]
    r = E.send_llamada_agendada_email("rida@x.com", {"nombre": "Ana", "email": "ana@x.com"}, preview=True)
    assert "Por asignar" in r["html"] and "la lleva" not in r["subject"]


async def test_manda_el_anfitrion_salvo_al_leer_la_agenda(db, escuela):
    """Una reserva nueva: manda quien la tiene en su calendario. Al leer la
    agenda, solo se rellena a quien no tiene closer."""
    from src.services.panel import pipeline, reparto

    async def _equipo(_db):
        return 1, EQUIPO_TEAMS

    await pipeline.asignar("ana@x.com", 4, "Diego Ruiz", "Rida", db)
    with patch.object(reparto, "_equipo_de_la_escuela", _equipo):
        hechas = await reparto.asignar_citas_por_anfitrion(
            [
                {"email": "ana@x.com", "estado": "activa", "anfitrion_email": "belen@x.com"},
                {"email": "eva@x.com", "estado": "activa", "anfitrion_email": "belen@x.com"},
                {"email": "sol@x.com", "estado": "cancelada", "anfitrion_email": "belen@x.com"},
                {"email": "leo@x.com", "estado": "activa", "anfitrion_email": "rida@x.com"},
            ],
            db,
        )
        g = await pipeline.guardadas(db)
        assert hechas == 1 and g["ana@x.com"]["closer_id"] == 4 and g["eva@x.com"]["closer_id"] == 5
        assert "sol@x.com" not in g and "leo@x.com" not in g
        # El aviso de una reserva nueva sí lo cambia: la llamada es de Belén.
        assert (await reparto.asignar_por_anfitrion("ana@x.com", "belen@x.com", db))["id"] == 5
    assert (await pipeline.guardadas(db))["ana@x.com"]["closer_id"] == 5


def test_el_aviso_de_la_web_cede_al_de_calendly():
    """Si Calendly avisa a la escuela, el «repártela» lo manda su aviso (que
    sabe el closer) y no el de la web."""
    from datetime import datetime, timedelta, timezone

    ahora = datetime.now(timezone.utc)
    with patch.object(C, "ultimo_aviso", lambda: {"at": ahora.isoformat(), "ok": True}):
        assert C.calendly_avisa()
    with patch.object(C, "ultimo_aviso", lambda: {"at": (ahora - timedelta(days=30)).isoformat(), "ok": True}):
        assert not C.calendly_avisa()
    with patch.object(C, "ultimo_aviso", lambda: {"at": ahora.isoformat(), "ok": False}):
        assert not C.calendly_avisa()
    with patch.object(C, "ultimo_aviso", lambda: None):
        assert not C.calendly_avisa()


async def test_en_un_cambio_de_hora_la_tarjeta_sigue_a_calendly(db, escuela):
    """06/11: la llevaba Diego, la persona cambia la hora con el enlace de
    Calendly y el por turnos se la da a Belén: la tarjeta pasa a Belén. Sin
    correos. Si el anfitrión no es un closer, la tarjeta no se toca."""
    from src.services.panel import pipeline, reparto

    async def _equipo(_db):
        return 1, EQUIPO_TEAMS

    await pipeline.asignar("ana@x.com", 4, "Diego Ruiz", "Rida", db)
    await pipeline.asignar("leo@x.com", 4, "Diego Ruiz", "Rida", db)
    envios = Envios()
    with patch.object(reparto, "_equipo_de_la_escuela", _equipo):
        cambio = aviso(old_invitee="https://api.calendly.com/x/OLD")
        cambio["payload"]["scheduled_event"]["event_memberships"] = [{"user_email": "belen@x.com", "user_name": "Belén"}]
        assert await _atender(db, cambio, envios) == "cambio-de-hora"
        otro = aviso(email="leo@x.com", old_invitee="https://api.calendly.com/x/OLD2")
        assert await _atender(db, otro, envios) == "cambio-de-hora"  # anfitrión rida@x.com: no es closer
    g = await pipeline.guardadas(db)
    assert g["ana@x.com"]["closer_id"] == 5
    assert g["leo@x.com"]["closer_id"] == 4
    assert envios.a == []


async def test_al_cambiar_la_hora_el_closer_recibe_el_enlace_nuevo(db, escuela):
    """12/11, "al reprogramar, el link anterior no vale y el closer no puede
    entrar": Calendly crea otra reunión con otro enlace y la escuela no le
    decía nada al closer. Ahora le llega el enlace nuevo a quien lleva la
    llamada y tiene puesto «La escuela le avisa a». A los demás, nada (ya les
    avisa Calendly)."""
    from src.services.panel import pipeline, reparto

    async def _equipo(_db):
        return 1, EQUIPO_TEAMS

    async def _leer(_db, org_id=None):
        return {"repartidor_id": 0, "calendly": {"4": "rida@x.com"}, "avisar": {"4": "diego@nawar.es"}}

    await pipeline.asignar("ana@x.com", 4, "Diego Ruiz", "Rida", db)
    await pipeline.asignar("leo@x.com", 5, "Belén Soto", "Rida", db)
    suyas = []
    envios = Envios()
    with patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch.object(reparto, "leer", _leer), patch(
        "src.core.redis.get_redis_client", lambda: None
    ), patch.object(E, "send_llamada_asignada_email", lambda d, x: suyas.append((d, x))):
        assert await _atender(db, aviso(old_invitee="https://api.calendly.com/x/OLD"), envios) == "cambio-de-hora"
        de_belen = aviso(email="leo@x.com", old_invitee="https://api.calendly.com/x/OLD2")
        de_belen["payload"]["scheduled_event"]["event_memberships"] = [{"user_email": "belen@x.com", "user_name": "Belén"}]
        assert await _atender(db, de_belen, envios) == "cambio-de-hora"
    assert envios.a == []  # el correo de Rida a la persona no se repite
    assert len(suyas) == 1
    destino, datos = suyas[0]
    assert destino == "diego@nawar.es"
    assert datos["cambio"] is True and datos["email"] == "ana@x.com"
    assert datos["enlace"].startswith("http") and datos["cuando"]


def test_el_correo_del_cambio_de_hora():
    r = E.send_llamada_asignada_email(
        "diego@nawar.es",
        {"nombre": "Ana", "email": "ana@x.com", "cuando": "jue 13 nov · 18:00", "enlace": "https://meet.google.com/nuevo", "cambio": True},
        preview=True,
    )
    assert r["subject"].startswith("Ha cambiado la hora de una llamada: Ana")
    assert "ya no vale" in r["html"] and "https://meet.google.com/nuevo" in r["html"] and "Enlace NUEVO" in r["html"]
    sin = E.send_llamada_asignada_email("d@x.com", {"nombre": "Ana", "email": "ana@x.com", "cuando": "jue", "cambio": True}, preview=True)
    assert "aún no ha llegado de Calendly" in sin["html"]



def test_la_marca_de_aviso_va_por_cita():
    from src.services.panel.reparto import marca_de_aviso

    assert marca_de_aviso("llamada-nueva", "ana@x.com", {}) == "llamada-nueva:ana@x.com"
    a = marca_de_aviso("llamada-nueva", "ana@x.com", {"cuando": "jue 20 nov · 18:00"})
    b = marca_de_aviso("llamada-nueva", "ana@x.com", {"cuando": "jue 20 nov · 18:30"})
    assert a != b and a.startswith("llamada-nueva:ana@x.com:")


async def test_cancelar_y_volver_a_reservar_en_media_hora_avisa_otra_vez(db, escuela):
    """16/11: la marca iba por correo y quien cancelaba y volvía a reservar en
    menos de 30 minutos no le llegaba al closer."""
    from src.services.panel import reparto

    class RedisFalso:
        def __init__(self):
            self.claves = {}

        def set(self, k, v, nx=False, ex=None):
            if nx and k in self.claves:
                return None
            self.claves[k] = v
            return True

        def delete(self, k):
            self.claves.pop(k, None)

        def get(self, k):
            return self.claves.get(k)

    falso = RedisFalso()

    async def _equipo(_db):
        return 1, EQUIPO_TEAMS

    async def _admins(_db):
        return ["rida@x.com"]

    async def _leer(_db, org_id=None):
        return {"repartidor_id": 0, "calendly": {"4": "rida.calendly@x.com"}, "avisar": {"4": "diego@nawar.es"}}

    suyas = []
    with patch.object(reparto, "_equipo_de_la_escuela", _equipo), patch.object(reparto, "leer", _leer), patch(
        "src.services.contactos.llamadas.emails_de_administradores", _admins
    ), patch("src.core.redis.get_redis_client", lambda: falso), patch.object(C, "_redis", lambda: falso), patch(
        "src.services.crm.systeme.marcar_llamada_reservada", lambda *a, **k: None
    ), patch.object(E, "send_llamada_agendada_email", lambda d, x: None), patch.object(
        E, "send_llamada_asignada_email", lambda d, x: suyas.append(x.get("cuando"))
    ):
        base = {"email": "ana@x.com", "nombre": "Ana", "anfitrion_email": "rida.calendly@x.com"}
        await C._avisar_reparto({**base, "inicio": "2026-11-20T17:00:00Z"}, db)
        await C._avisar_reparto({**base, "inicio": "2026-11-20T17:00:00Z"}, db)  # reintento: no se repite
        await C._avisar_reparto({**base, "inicio": "2026-11-21T17:00:00Z"}, db)  # otra cita
    assert len(suyas) == 2 and suyas[0] != suyas[1]


def test_el_texto_de_antes_guardado_tal_cual_pasa_al_de_ahora():
    from src.services.contactos import correo_reserva as C

    for asunto, texto in zip(C.ASUNTOS_ANTERIORES, C.TEXTOS_ANTERIORES, strict=True):
        limpio = C.config_limpia({"activo": True, "asunto": asunto, "texto": texto})
        assert limpio["asunto"] == C.DE_FABRICA["asunto"]
        assert limpio["texto"] == C.DE_FABRICA["texto"]
    assert C.MARCA_CONFIRMAR in C.DE_FABRICA["texto"]
    # Lo retocado a mano se respeta.
    propio = C.config_limpia({"asunto": "Hola", "texto": "Mi texto propio"})
    assert propio["asunto"] == "Hola" and propio["texto"] == "Mi texto propio"
    # Los huecos del texto nuevo existen todos.
    assert C.huecos_que_no_valen(C.DE_FABRICA["asunto"] + C.DE_FABRICA["texto"]) == []
    salida = C.rellenar(C.DE_FABRICA["asunto"], {"dia": "jueves 17 de diciembre"})
    assert salida == "Confirma tu llamada del jueves 17 de diciembre"
