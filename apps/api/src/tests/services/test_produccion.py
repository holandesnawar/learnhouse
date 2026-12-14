"""Los tableros de producción (19/11/2026): cursos, tableros, columnas,
tarjetas, adjuntos, comentarios e importar de Nextcloud, contra una base de
datos de verdad (SQLite en memoria) y un Nextcloud falso."""

import json

import httpx
import pytest

from src.services.produccion import nextcloud as NC
from src.services.produccion import tableros as T
from src.services.produccion.markdown import markdown_a_html


class Persona:
    def __init__(self, id=1, first_name="Rida", last_name="Nawar", username="rida"):
        self.id, self.first_name, self.last_name, self.username = id, first_name, last_name, username


EQUIPO = [{"id": 1, "nombre": "Rida Nawar", "rol": "Dirección"}, {"id": 2, "nombre": "Luna Zegers", "rol": "Profe"}]


# ── el texto de Nextcloud ──────────────────────────────────────────────────


def test_markdown_a_html():
    md = "## 📌 Doelen\n\n- De student kent **woorden**\n- [x] Hecho\n\nIn deze les… zie https://bunny.net/v/1\n\n<script>x</script>"
    h = markdown_a_html(md)
    assert "<h2>📌 Doelen</h2>" in h
    assert "<li><p>De student kent <strong>woorden</strong></p></li>" in h
    assert "☑ Hecho" in h
    assert '<a href="https://bunny.net/v/1">' in h
    assert "<script>" not in h and "&lt;script&gt;" in h
    assert markdown_a_html("") == ""
    tabla = markdown_a_html("| a | b |\n|---|---|\n| 1 | 2 |")
    assert tabla.startswith("<table>") and "<td><p>2</p></td>" in tabla
    # Un enlace a javascript: no se pinta como enlace.
    assert "href" not in markdown_a_html("[mal](javascript:alert(1))")


def test_ayudas_puras():
    assert T.vence_ok("2026-11-20T09:30:00") == "2026-11-20T09:30"
    assert T.vence_ok("2026-11-20") == "2026-11-20"
    assert T.vence_ok("ayer") == ""
    assert T.url_ok("drive.google.com/x") == "https://drive.google.com/x"
    assert T.url_ok("javascript:alert(1)") == ""
    assert T.color_ok("0087C5") == "#0087C5" and T.color_ok("rojo") == "#0b2da0"
    assert T.texto_plano(json.dumps({"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Hola"}]}]})) == "Hola"
    assert T.texto_plano("<h2>Doelen</h2><p></p>") == "Doelen"
    antes = [{"id": 0, "nombre": "Paul Plaat"}]
    assert T.asignados_ok([2, {"id": 0, "nombre": "Paul Plaat"}, {"id": 0, "nombre": "Otro"}, 99], EQUIPO, antes) == [
        {"id": 2, "nombre": "Luna Zegers"},
        {"id": 0, "nombre": "Paul Plaat"},
    ]
    tarjetas = [
        {"id": 1, "vence": "2026-11-10", "hecha_at": "", "archivada": False, "asignados": [{"id": 2}]},
        {"id": 2, "vence": "2026-11-30", "hecha_at": "", "archivada": False, "asignados": []},
        {"id": 3, "vence": "2026-11-01", "hecha_at": "x", "archivada": False, "asignados": []},
        {"id": 4, "vence": "", "hecha_at": "", "archivada": False, "asignados": []},
    ]
    p = T.proximas_de(tarjetas, 2, "2026-11-19")
    assert [t["id"] for t in p] == [1, 2] and p[0]["vencida"] and p[0]["mia"]
    assert [t["id"] for t in T.proximas_de(tarjetas, 2, "2026-11-19", solo_mias=True)] == [1]
    assert NC.base_de("portal.nawar.es") == "https://portal.nawar.es"
    assert NC.base_de("https://portal.nawar.es/index.php/apps/deck/#/board/3") == "https://portal.nawar.es"
    assert NC.persona_del_equipo("luna zegers", EQUIPO)["id"] == 2
    assert NC.persona_del_equipo("Luna", EQUIPO)["id"] == 2
    assert NC.persona_del_equipo("Bas", EQUIPO) is None


# ── el día a día ───────────────────────────────────────────────────────────


async def test_cursos_tableros_y_tarjetas(db, tmp_path, monkeypatch):
    monkeypatch.setattr(T, "CONTENT_DIR", tmp_path)
    a0 = await T.crear_curso(1, "A0-A1", "#0b2da0", db)
    a1 = await T.crear_curso(1, "A1-A2", "", db)
    general = await T.vista_general(1, db)
    assert [c["nombre"] for c in general["cursos"]] == ["A0-A1", "A1-A2"]
    assert [e["nombre"] for e in general["cursos"][0]["etiquetas"]] == [n for n, _ in T.ETIQUETAS_DE_FABRICA]

    tb = await T.crear_tablero(1, a0["id"], "A1 Module 10: Dagelijks leven", "", db)
    vista = await T.ver_tablero(1, tb["id"], db)
    assert [c["titulo"] for c in vista["columnas"]] == T.COLUMNAS_DE_FABRICA
    col1, col2 = vista["columnas"][0]["id"], vista["columnas"][2]["id"]

    x = await T.crear_tarjeta(1, tb["id"], col1, "Les 1 - Woordenschat", Persona(), db)
    assert "Korte beschrijving" in x["descripcion"] and x["creado_por"] == "Rida Nawar"
    ingeleverd = general["cursos"][0]["etiquetas"][0]["id"]
    otra_etiqueta = general["cursos"][1]["etiquetas"][0]["id"]
    x = await T.cambiar_tarjeta(
        1,
        x["id"],
        {
            "etiquetas": [ingeleverd, otra_etiqueta],
            "asignados": [2],
            "vence": "2026-11-25T10:00",
            "enlaces": [{"titulo": "Vídeo en Bunny", "url": "iframe.mediadelivery.net/play/1/2"}, {"url": "javascript:x"}],
            "columna_id": col2,
            "descripcion": "<h2>Doelen</h2><p>Hablar de la rutina</p>",
        },
        Persona(2, "Luna", "Zegers"),
        EQUIPO,
        db,
    )
    # La etiqueta de otro curso no entra; el enlace malo tampoco.
    assert x["etiquetas"] == [ingeleverd]
    assert [{k: a[k] for k in ("id", "nombre")} for a in x["asignados"]] == [{"id": 2, "nombre": "Luna Zegers"}]
    # Quién y cuándo se la asignó (las tareas de la sala de profes, 03/12/2026).
    assert x["asignados"][0]["por_id"] == 2 and x["asignados"][0]["at"]
    assert [e["url"] for e in x["enlaces"]] == ["https://iframe.mediadelivery.net/play/1/2"]
    assert x["columna_id"] == col2 and x["actualizado_por"] == "Luna Zegers" and x["tiene_descripcion"]

    hecha = await T.cambiar_tarjeta(1, x["id"], {"hecha": True}, Persona(), EQUIPO, db)
    assert hecha["hecha_at"]
    assert (await T.vista_general(1, db))["cursos"][0]["tableros"][0]["hechas"] == 1

    # Adjuntos y comentarios.
    x = await T.subir_adjunto(1, x["id"], "guion.pdf", b"%PDF-1.4", Persona(), db)
    adj = x["adjuntos"][0]
    assert adj["nombre"] == "guion.pdf" and "ruta" not in adj
    ruta, nombre = await T.adjunto(1, x["id"], adj["id"], db)
    assert ruta.read_bytes() == b"%PDF-1.4" and nombre == "guion.pdf"
    with pytest.raises(T.ProduccionError):
        await T.subir_adjunto(1, x["id"], "virus.exe", b"x", Persona(), db)
    c = await T.comentar(1, x["id"], "El vídeo está en Drive", Persona(2, "Luna", "Zegers"), db)
    assert (await T.ver_tarjeta(1, x["id"], db))["n_comentarios"] == 1
    with pytest.raises(T.ProduccionError):
        await T.borrar_comentario(1, c["id"], 1, False, db)  # no es suyo
    await T.borrar_comentario(1, c["id"], 1, True, db)  # el administrador sí
    assert (await T.ver_tarjeta(1, x["id"], db))["n_comentarios"] == 0

    # Buscar, también por el texto de dentro y sin acentos.
    assert [r["id"] for r in await T.buscar(1, "rutina", db)] == [x["id"]]

    # Pasar el tablero al otro curso: la etiqueta pasa por nombre.
    await T.cambiar_tablero(1, tb["id"], {"curso_id": a1["id"]}, db)
    movida = await T.ver_tarjeta(1, x["id"], db)
    etiquetas_a1 = {e["id"]: e["nombre"] for e in (await T.vista_general(1, db))["cursos"][1]["etiquetas"]}
    assert [etiquetas_a1[i] for i in movida["etiquetas"]] == ["Ingeleverd"]

    # Duplicar para preparar otro módulo: sin fechas ni personas ni adjuntos.
    copia = await T.duplicar_tablero(1, tb["id"], "A2 Module 01", a1["id"], True, db, Persona())
    v = await T.ver_tablero(1, copia["id"], db)
    assert [c["titulo"] for c in v["columnas"]] == T.COLUMNAS_DE_FABRICA
    assert len(v["tarjetas"]) == 1 and v["tarjetas"][0]["columna_id"] == v["columnas"][0]["id"]
    assert v["tarjetas"][0]["vence"] == "" and v["tarjetas"][0]["asignados"] == [] and v["tarjetas"][0]["n_adjuntos"] == 0

    # Una columna con tarjetas no se quita; vacía sí.
    with pytest.raises(T.ProduccionError):
        await T.borrar_columna(1, col2, db)
    await T.borrar_columna(1, vista["columnas"][4]["id"], db)

    # Borrar la tarjeta: quien la creó o un administrador.
    with pytest.raises(T.ProduccionError):
        await T.borrar_tarjeta(1, x["id"], 2, False, db)
    await T.borrar_tarjeta(1, x["id"], 1, False, db)
    assert not ruta.exists()

    # Otro colegio no ve nada.
    with pytest.raises(T.ProduccionError):
        await T.ver_tablero(2, tb["id"], db)

    await T.borrar_curso(1, a1["id"], db)
    assert [c["nombre"] for c in (await T.vista_general(1, db))["cursos"]] == ["A0-A1"]


# ── Nextcloud ──────────────────────────────────────────────────────────────


def _nextcloud_falso(llamadas: list):
    tableros = [
        {"id": 7, "title": "A1 MODULE 10: DAGELIJKS LEVEN", "color": "8E44AD", "archived": False, "deletedAt": 0, "labels": [{"id": 1, "title": "Ingeleverd", "color": "0082C9"}]},
        {"id": 8, "title": "A2 MODULE 01", "color": "31CC7C", "archived": False, "deletedAt": 0, "labels": []},
    ]
    stacks = [
        {
            "id": 70,
            "title": "Niet begonnen",
            "order": 1,
            "cards": [],
        },
        {
            "id": 72,
            "title": "Ingeleverd",
            "order": 3,
            "cards": [
                {
                    "id": 701,
                    "title": "Les 1 - Woordenschat | Dagelijkste routine",
                    "description": "# Korte Beschrijving\nIn deze les leren studenten…\n\n## 📌 Doelen\n- De student kent woorden",
                    "order": 1,
                    "labels": [{"id": 1, "title": "Ingeleverd", "color": "0082C9"}],
                    "assignedUsers": [{"participant": {"uid": "luna", "displayname": "Luna Zegers"}}, {"participant": {"uid": "paul", "displayname": "Paul Plaat"}}],
                    "duedate": "2026-08-17T06:00:00+00:00",
                    "done": "2026-10-05T13:02:00+00:00",
                    "archived": False,
                    "deletedAt": 0,
                    "attachmentCount": 1,
                    "commentsCount": 1,
                    "createdAt": 1767225600,
                    "lastModified": 1767312000,
                    "owner": {"displayname": "Rida"},
                }
            ],
        },
    ]

    def manejar(req: httpx.Request) -> httpx.Response:
        llamadas.append(str(req.url))
        if req.headers.get("authorization") is None:
            return httpx.Response(401)
        p = req.url.path
        if p.endswith("/apps/deck/api/v1.0/boards"):
            return httpx.Response(200, json=tableros)
        if p.endswith("/boards/7/stacks"):
            return httpx.Response(200, json=stacks)
        if p.endswith("/boards/7/stacks/archived"):
            return httpx.Response(200, json=[{"id": 70, "title": "Niet begonnen", "order": 1, "cards": [{"id": 702, "title": "Vieja", "order": 1, "archived": True, "deletedAt": 0}]}])
        if p.endswith("/cards/701/attachments"):
            return httpx.Response(200, json=[{"id": 5, "type": "file", "data": "Les1.mp4", "extendedData": {"fileid": 4242}, "deletedAt": 0}])
        if p.endswith("/cards/701/comments"):
            return httpx.Response(200, json={"ocs": {"data": [{"id": 1, "message": "Grabado, falta subirlo a Bunny", "actorDisplayName": "Luna Zegers", "creationDateTime": "2026-10-05T13:00:00+00:00"}]}})
        return httpx.Response(404)

    return httpx.MockTransport(manejar)


async def test_importar_de_nextcloud(db):
    llamadas: list = []
    tr = _nextcloud_falso(llamadas)
    lista = await NC.listar("portal.nawar.es", "rida", "app-pass", transporte=tr)
    assert [b["titulo"] for b in lista] == ["A1 MODULE 10: DAGELIJKS LEVEN", "A2 MODULE 01"]
    assert lista[0]["color"] == "#8E44AD"

    curso = await T.crear_curso(1, "A0-A1", "", db)
    r = await NC.importar(1, curso["id"], "https://portal.nawar.es", "rida", "app-pass", [7], EQUIPO, Persona(), db, transporte=tr)
    info = r["tableros"][0]
    assert info["creado"] and info["nuevas"] == 2 and not info.get("error")

    v = await T.ver_tablero(1, info["tablero_id"], db)
    assert v["tablero"]["titulo"] == "A1 MODULE 10: DAGELIJKS LEVEN" and v["tablero"]["color"] == "#8E44AD"
    assert [c["titulo"] for c in v["columnas"]] == ["Niet begonnen", "Ingeleverd"]
    assert len(v["tarjetas"]) == 1 and v["n_archivadas"] == 1
    t = await T.ver_tarjeta(1, v["tarjetas"][0]["id"], db)
    assert t["titulo"].startswith("Les 1") and "<h1>Korte Beschrijving</h1>" in t["descripcion"]
    assert t["asignados"] == [{"id": 2, "nombre": "Luna Zegers"}, {"id": 0, "nombre": "Paul Plaat"}]
    assert t["vence"] == "2026-08-17T08:00" and t["hecha_at"]
    assert t["enlaces"][0]["url"] == "https://portal.nawar.es/f/4242"
    assert t["comentarios"][0]["autor"] == "Luna Zegers" and t["n_comentarios"] == 1
    general = await T.vista_general(1, db)
    assert [e["nombre"] for e in general["cursos"][0]["etiquetas"]].count("Ingeleverd") == 1

    # Volver a importar no repite nada.
    otra = await NC.importar(1, curso["id"], "portal.nawar.es", "rida", "app-pass", [7], EQUIPO, Persona(), db, transporte=tr)
    assert not otra["tableros"][0]["creado"] and otra["tableros"][0]["nuevas"] == 0 and otra["tableros"][0]["ya_estaban"] == 2

    # Sin contraseña, no.
    with pytest.raises(NC.NextcloudError):
        await NC.listar("portal.nawar.es", "rida", "", transporte=tr)



# ── las tareas del equipo en la sala de profes (03/12/2026) ────────────────


def test_tareas_puras():
    cols = [{"id": 10, "orden": 1}, {"id": 11, "orden": 2}, {"id": 12, "orden": 3}]
    assert T.estado_de({"columna_id": 10, "hecha_at": ""}, cols) == "por_hacer"
    assert T.estado_de({"columna_id": 11, "hecha_at": ""}, cols) == "en_marcha"
    assert T.estado_de({"columna_id": 12, "hecha_at": ""}, cols) == "hecho"
    assert T.estado_de({"columna_id": 10, "hecha_at": "2026-12-01"}, cols) == "hecho"
    assert T.columna_para("en_marcha", cols, 10) == 11
    assert T.columna_para("en_marcha", cols, 11) == 11
    assert T.columna_para("hecho", cols, 10) == 12 and T.columna_para("por_hacer", cols, 12) == 10
    # Quien ya estaba asignado conserva su fecha; la nueva, la de ahora.
    antes = [{"id": 2, "nombre": "Luna Zegers", "at": "2026-11-01T10:00:00", "por": "Rida", "por_id": 1}]
    a = T.asignados_ok([2, 1], EQUIPO, antes, ahora="2026-12-03T10:00:00", por={"id": 1, "nombre": "Rida Nawar"})
    assert a[0]["at"] == "2026-11-01T10:00:00" and a[1]["at"] == "2026-12-03T10:00:00" and a[1]["por_id"] == 1


def test_aviso_de_tarea_asignada():
    from datetime import date

    t = {"id": 5, "titulo": "Vídeo de YouTube: de of het", "tablero": "YouTube", "vence": "2026-12-10", "hecha_at": "", "archivada": False,
         "asignados": [{"id": 2, "nombre": "Luna", "at": "2026-12-02T09:00:00", "por": "Rida", "por_id": 1}]}
    avisos = T.avisos_de_tareas([t], 2, date(2026, 12, 3))
    assert len(avisos) == 1 and avisos[0]["url"] == "/equipo?vista=tareas&tarea=5" and "Rida" in avisos[0]["excerpt"]
    # Ni a quien se la puso a sí misma, ni hecha, ni de hace más de 14 días.
    yo = {**t, "asignados": [{**t["asignados"][0], "por_id": 2}]}
    assert T.avisos_de_tareas([yo], 2, date(2026, 12, 3)) == []
    assert T.avisos_de_tareas([{**t, "hecha_at": "x"}], 2, date(2026, 12, 3)) == []
    assert T.avisos_de_tareas([t], 2, date(2026, 12, 30)) == []


@pytest.mark.asyncio
async def test_tareas_en_la_sala(db):
    from src.db.user_organizations import UserOrganization

    # Desde el 11/12/2026 la campana mira quién ve el tablero: Rida dirige, Luna es profe.
    db.add(UserOrganization(user_id=1, org_id=1, role_id=1, creation_date="", update_date=""))
    db.add(UserOrganization(user_id=2, org_id=1, role_id=5, creation_date="", update_date=""))
    await db.commit()
    curso = await T.crear_curso(1, "Equipo", "", db)
    tb = await T.crear_tablero(1, curso["id"], "Clases de YouTube", "", db)
    x = await T.crear_tarea(1, tb["id"], "Grabar «de of het»", [2], "2026-12-10", Persona(), EQUIPO, db)
    assert x["vence"].startswith("2026-12-10")
    luna = await T.tareas_de(1, 2, False, db)
    assert [t["titulo"] for t in luna["tareas"]] == ["Grabar «de of het»"] and luna["tareas"][0]["estado"] == "por_hacer"
    assert (await T.tareas_de(1, 1, False, db))["tareas"] == []
    assert len((await T.tareas_de(1, 1, True, db))["tareas"]) == 1
    await T.mover_tarea(1, x["id"], "en_marcha", Persona(2, "Luna", "Zegers"), db)
    assert (await T.tareas_de(1, 2, False, db))["tareas"][0]["estado"] == "en_marcha"
    await T.mover_tarea(1, x["id"], "hecho", Persona(2, "Luna", "Zegers"), db)
    hecha = (await T.tareas_de(1, 2, False, db))["tareas"][0]
    assert hecha["estado"] == "hecho" and hecha["hecha_at"]
    await T.mover_tarea(1, x["id"], "por_hacer", Persona(2, "Luna", "Zegers"), db)
    assert (await T.tareas_de(1, 2, False, db))["tareas"][0]["estado"] == "por_hacer"
    # El aviso de la campana: Rida se la asignó a Luna.
    # Desde el 14/12/2026 asignar una tarjeta no avisa: solo las menciones.
    assert await T.avisos(2, [1], db) == [] and await T.avisos(1, [1], db) == []


# ── compartir un tablero y las @menciones (11/12/2026) ─────────────────────


def test_acceso_de_un_tablero():
    from types import SimpleNamespace

    from src.services.produccion import compartir as CO

    equipo = SimpleNamespace(visible="", compartido="[]")
    privado = SimpleNamespace(visible="personas", compartido=json.dumps([{"id": 7, "editar": False}, {"id": 2, "editar": True}]))
    # El administrador lo ve y lo cambia todo.
    assert CO.acceso_de(privado, 1, True, True) == "editar"
    # Un tablero de todo el equipo: el profe lo cambia, un alumno ni lo ve.
    assert CO.acceso_de(equipo, 2, True, False) == "editar"
    assert CO.acceso_de(equipo, 9, False, False) == ""
    # Solo unas personas: el profe que no está, fuera; los de la lista, con su permiso.
    assert CO.acceso_de(privado, 3, True, False) == ""
    assert CO.acceso_de(privado, 2, True, False) == "editar"
    assert CO.acceso_de(privado, 7, False, False) == "ver"
    # Alguien de fuera del equipo con un tablero de todo el equipo compartido.
    abierto = SimpleNamespace(visible="", compartido=json.dumps([{"id": 9, "editar": True}]))
    assert CO.acceso_de(abierto, 9, False, False) == "editar"


def test_limpiar_compartido_y_avisos():
    from datetime import date

    from src.services.produccion import compartir as CO

    antes = [{"id": 2, "nombre": "Luna", "editar": True, "at": "2026-12-01T10:00:00", "por": "Rida", "por_id": 1}]
    lista = CO.limpiar_compartido(
        [{"id": 2, "editar": False}, {"id": 7}, {"id": 7}, {"id": 99}, "x"], {2: "Luna", 7: "Tom"}, antes, {"id": 1, "nombre": "Rida"}, "2026-12-11T09:00:00"
    )
    assert [(c["id"], c["editar"], c["at"][:10]) for c in lista] == [(2, False, "2026-12-01"), (7, True, "2026-12-11")]

    comentarios = [
        {"id": 5, "tablero_id": 3, "tarjeta_id": 8, "tarjeta": "Les 3", "autor": "Rida", "user_id": 1, "texto": "@Tom mira esto", "menciones": [7], "created_at": "2026-12-10T10:00:00"},
        {"id": 6, "tablero_id": 3, "tarjeta_id": 8, "tarjeta": "Les 3", "autor": "Tom", "user_id": 7, "texto": "yo mismo", "menciones": [7], "created_at": "2026-12-10T10:00:00"},
        {"id": 4, "tablero_id": 3, "tarjeta_id": 8, "tarjeta": "Les 3", "autor": "Rida", "user_id": 1, "texto": "viejo", "menciones": [7], "created_at": "2026-11-01T10:00:00"},
    ]
    av = CO.avisos_de(comentarios, {3: ("Module 3", lista)}, 7, date(2026, 12, 11))
    kinds = [a["kind"] for a in av]
    assert kinds == ["tablero-mencion", "tablero-compartido"]
    assert av[0]["url"] == "/tableros?t=3&tarjeta=8" and "Rida te ha mencionado" in av[0]["title"]


@pytest.mark.asyncio
async def test_compartir_y_mencionar(db, monkeypatch):
    from src.db.user_organizations import UserOrganization
    from src.db.users import User
    from src.services.produccion import compartir as CO

    avisados = []
    monkeypatch.setattr(CO, "_avisar_movil", lambda uid, *a: avisados.append((uid, a[-1])))
    for uid, nombre, rol in [(1, "Rida", 1), (2, "Luna", 5), (7, "Tom", 4)]:
        db.add(User(id=uid, username=f"u{uid}", first_name=nombre, last_name="", email=f"{uid}@x.nl", user_uuid=f"u{uid}", creation_date="", update_date=""))
        db.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
    await db.commit()
    curso = await T.crear_curso(1, "A0-A1", "", db)
    tb = await T.crear_tablero(1, curso["id"], "Module 3", "", db)
    # Solo para unas personas: Tom (alumno) puede verlo, Luna (profe) no.
    r = await CO.compartir(1, tb["id"], "personas", [{"id": 7, "editar": False}, {"id": 404}], Persona(), db)
    assert [p["id"] for p in r["personas"]] == [7] and r["visible"] == "personas"
    assert avisados == []  # desde el 14/12/2026 compartir no avisa
    assert await CO.tableros_visibles(1, 7, False, False, db) == {tb["id"]}
    assert await CO.tableros_visibles(1, 2, True, False, db) == set()
    assert await CO.tableros_visibles(1, 1, True, True, db) is None
    vista = await T.vista_general(1, db, await CO.tableros_visibles(1, 2, True, False, db))
    assert vista["cursos"] == []
    # Con quién está compartido, con su nombre (el color del título, 14/12/2026).
    toda = await T.vista_general(1, db)
    tab = next(x for c in toda["cursos"] for x in c["tableros"] if x["id"] == tb["id"])
    assert [p["id"] for p in tab["compartido_con"]] == [7] and tab["compartido_con"][0]["nombre"]
    assert [p["id"] for p in toda["personas_compartidas"]] == [7]
    assert "_compartido" not in tab and "_ids" not in tab
    # Menciones: solo cuentan quienes ven el tablero, y nunca uno mismo.
    t = await T._tablero(1, tb["id"], db)
    assert await CO.menciones_validas(1, t, [2, 7, 1, "x"], 1, db) == [7]
    col = (await T.ver_tablero(1, tb["id"], db))["columnas"][0]["id"]
    x = await T.crear_tarjeta(1, tb["id"], col, "Les 3", Persona(), db)
    c = await T.comentar(1, x["id"], "@Tom mira esto", Persona(), db, [7])
    assert c["menciones"] == [7]
    from datetime import date as _d

    tableros = {t.id: t}
    av = await CO.avisos(1, 7, tableros, db, _d.today())
    # Desde el 14/12/2026 compartir no avisa: solo las menciones.
    assert {a["kind"] for a in av} == {"tablero-mencion"}


@pytest.mark.asyncio
async def test_persona_oculta_en_un_tablero(db):
    """14/12/2026: el administrador comparte con alguien «oculto» (una
    revisión extra): lo ve, pero no sale en la lista del tablero, ni en el
    color del título, ni en la cuenta."""
    from src.db.user_organizations import UserOrganization
    from src.db.users import User
    from src.services.produccion import compartir as CO

    for uid, nombre, rol in [(1, "Rida", 1), (2, "Miguel", 5), (3, "Luna", 5)]:
        db.add(User(id=uid, username=f"u{uid}", first_name=nombre, last_name="", email=f"{uid}@x.nl", user_uuid=f"u{uid}", creation_date="", update_date=""))
        db.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
    await db.commit()
    curso = await T.crear_curso(1, "A0-A1", "", db)
    tb = await T.crear_tablero(1, curso["id"], "Module 4", "", db)
    r = await CO.compartir(1, tb["id"], "personas", [{"id": 2}, {"id": 3, "oculto": True, "editar": False}], Persona(), db)
    assert [(p["id"], p["oculto"]) for p in r["personas"]] == [(2, False), (3, True)]
    t = await T._tablero(1, tb["id"], db)
    assert CO.acceso_de(t, 3, True, False) == "ver"
    ids = lambda ps: sorted(p["id"] for p in ps)
    assert 3 not in ids(await CO.personas_del_tablero(1, t, db, False, 2))
    assert 3 in ids(await CO.personas_del_tablero(1, t, db, False, 3))
    assert 3 in ids(await CO.personas_del_tablero(1, t, db, True, 1))
    toda = await T.vista_general(1, db)
    tab = toda["cursos"][0]["tableros"][0]
    assert [p["id"] for p in tab["compartido_con"]] == [2] and tab["n_compartido"] == 1
    assert [p["id"] for p in toda["personas_compartidas"]] == [2]
