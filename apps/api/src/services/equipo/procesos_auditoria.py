"""
Los procesos para la auditoría de calidad (ARP), en borrador (16/12/2026).

Pedido del usuario: "dale con esos borradores de procesos… y la versión PDF
de marca, para tener 2 en 1: si lo piden, aquí está su proceso y su PDF".

Al arrancar, UNA vez por escuela (marca `procesos_auditoria` en org_config),
se crean en Procesos (`equipo_documento`) los procesos de abajo:

- Nacen como **borrador**: `visible = "asignados"` sin nadie asignado, así que
  solo los ven los administradores. Cuando el administrador los revise, en
  «Editar» los pasa a «Todo el equipo» y los asigna a quien toque.
- Si ya hay un proceso con el mismo título, ese no se crea (no se pisa nada).
- El texto va en el formato sencillo (`## `, `- `, `1. `, `**negrita**`):
  Procesos lo lee tal cual y lo pasa al editor al abrirlo.
- El PDF de marca no se guarda: lo saca el botón «Descargar PDF» de cada
  proceso con el texto de ese momento (así nunca se queda viejo).

Las cifras que son una PROPUESTA (plazo de corrección, revisión trimestral…)
van escritas como si ya valieran: el administrador las cambia al revisarlo.
Lo que sale de la escuela (8 h laborables de las consultas, 80 % para superar
un módulo, el certificado al 100 %, la pausa, la garantía de 15 días y los 14
de desistimiento, 5 días hábiles para reclamaciones) es lo que hay de verdad.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

MARCA = "v1"
# 16/12/2026: los mismos procesos, repartidos en subcarpetas.
MARCA_CARPETAS = "carpetas-v1"
CLAVE = "procesos_auditoria"
AUTOR = "Holandés Nawar"

# (área, título, resumen, texto)
PROCESOS: list[tuple[str, str, str, str]] = [
    # ── Alumnos ──────────────────────────────────────────────────────────
    (
        "Alumnos",
        "Alta de un alumno nuevo",
        "Qué pasa desde que alguien paga hasta que entra en la escuela, y qué hacer si algo falla.",
        """## Para qué sirve
Que cada persona que paga pueda entrar el mismo día, con su cuenta, su grupo y su bienvenida.

## Qué hace la escuela sola
1. Al confirmarse el pago, la escuela crea la cuenta y la mete como alumno.
2. Le manda el correo «Crea tu contraseña». El enlace vale 15 días y se puede usar más de una vez.
3. La mete en el grupo «Programa nuevo», que le abre la formación, la Masterclass y el Spreek Club.
4. Stripe le manda el recibo y la factura.
5. Al entrar, ve el vídeo de bienvenida, «Empieza aquí» y la ventana de «Tu plan».

## Qué revisa el equipo
- **El mismo día**: que la persona sale en Panel → Alumnos → Progreso.
- **Si en 48 horas no ha entrado**: escribirle por WhatsApp y, si hace falta, darle el enlace a mano (Progreso → abrir al alumno → «No puede entrar: darle un enlace para crear su contraseña»).
- **Si pagó por otro sitio** (transferencia, enlace de Stripe que no es de la escuela): Panel → Dinero → Facturas → «Dar de alta a mano».
- **Si se equivocó de correo**: Progreso → abrir al alumno → «Cambiar el correo con el que entra».

## Quién lo hace
Dirección. El closer avisa si la persona le dice que no le ha llegado nada.
""",
    ),
    (
        "Alumnos",
        "Responder consultas y mensajes",
        "Cómo y en cuánto tiempo se contestan las dudas de los alumnos.",
        """## Para qué sirve
Que ninguna duda se quede sin respuesta y que el alumno sepa cuándo la tendrá.

## Por dónde llegan
- **Consultas**: dudas de neerlandés o de la formación. Pueden ser públicas (las ve toda la escuela) o privadas (solo el alumno y el equipo).
- **Mensajes**: conversación directa con el equipo.
- **Comunidad**: preguntas en los canales.
- **Correo**: info@holandesnawar.com.

## Plazos
- **Primera respuesta**: en 8 horas laborables como mucho (de lunes a viernes, de 9:00 a 18:00, hora de Países Bajos).
- **Lo que necesita más tiempo**: se contesta igual en ese plazo, diciendo cuándo llegará la respuesta completa.
- El panel mide los tiempos solo: Panel → Comunicación → Consultas → «Privadas».

## Cómo se responde
1. Mirar cada día laborable Consultas (pendientes y privadas) y Mensajes.
2. Contestar en español claro, con el ejemplo en neerlandés y su traducción.
3. Si la duda es de un ejercicio que está mal, apuntarlo también como fallo (ver «Incidencias técnicas y fallos avisados»).
4. En las privadas, cuando esté resuelta, marcarla como resuelta. El alumno puede decir si le ha servido.

## Quién lo hace
Profes y dirección. Las consultas de gramática, el profe; las de pagos y acceso, dirección.
""",
    ),
    (
        "Alumnos",
        "Seguimiento del progreso y alumnos que se atascan",
        "Cómo vemos por dónde va cada alumno y qué hacemos con quien deja de avanzar.",
        """## Para qué sirve
Detectar a tiempo a quien se atasca y ayudarle antes de que abandone.

## Dónde se mira
- **Panel → Alumnos → Progreso**: por dónde va cada uno, cuándo entró por última vez y su avance por módulo.
- **«Sin avanzar en la formación»** (arriba de Progreso): quien lleva 14 días o más sin terminar ninguna clase.
- **Semana a semana**: quién fue a la clase en directo, quién entregó la tarea y quién vio la grabación.
- **Camino de 16 semanas**: en qué semana va cada uno y cuántas clases en directo lleva.
- **Seguimiento**: notas internas por alumno y semana (cómo lo vemos, qué necesita, qué le preocupa).

## Qué se hace
1. Cada lunes, mirar «Sin avanzar en la formación».
2. A cada uno, un WhatsApp corto y cercano (la escuela lo deja escrito) o el recordatorio por correo.
3. Si en una semana sigue igual, llamada o mensaje de voz del profe.
4. Apuntar en su Seguimiento qué le pasa y qué se acordó.
5. En las semanas 4, 8 y 12 del camino, check-in con cada alumno (sale en Semana a semana).

## Quién lo hace
Dirección y el monitor. Los profes avisan si ven a alguien perdido en clase.
""",
    ),
    (
        "Alumnos",
        "Pausa de la formación",
        "Cuándo y cómo se pausa la formación de un alumno que lo necesita.",
        """## Para qué sirve
Que quien tiene un parón de verdad (trabajo, salud, familia, un viaje) no pierda su formación.

## Las reglas
- Una pausa por alumno, de 2 meses como mucho.
- Durante la pausa no entra a las clases en directo, pero sigue teniendo la formación grabada, la comunidad y las consultas.
- Su acceso de 6 meses se alarga los días que dure la pausa.
- Si paga a plazos, los cobros siguen igual.

## Cómo se hace
1. El alumno lo pide por mensaje, consulta o WhatsApp.
2. Dirección abre su ficha → «Pausa de la formación» y pone desde cuándo y hasta cuándo.
3. Se le confirma por escrito la fecha de vuelta.
4. El día que vuelve, un mensaje de bienvenida y su próxima clase.

## Quién lo hace
Dirección.
""",
    ),
    (
        "Alumnos",
        "Opinión de los alumnos y encuesta de satisfacción",
        "Cómo recogemos lo que piensan los alumnos y qué hacemos con ello.",
        """## Para qué sirve
Saber qué funciona y qué no, con datos, y mejorar la formación con ellos.

## Cuándo se pregunta
- **En el check-in de las semanas 4, 8 y 12**: cómo va, qué le cuesta y qué cambiaría.
- **Al terminar las 16 semanas**: una encuesta corta de 5 preguntas.
  1. Del 1 al 10, ¿cómo valoras la formación?
  2. ¿Qué es lo que más te ha servido?
  3. ¿Qué mejorarías?
  4. ¿Has usado el neerlandés en tu día a día? ¿Dónde?
  5. ¿Recomendarías la escuela? ¿Por qué?
- **En cualquier momento**: consultas, mensajes, los «Avísanos» de cada ejercicio y las encuestas de la comunidad.

## Qué se hace con las respuestas
1. Se guardan con la fecha (las notas en el Seguimiento del alumno; la encuesta, en su hoja de respuestas).
2. Una vez al trimestre, dirección las lee juntas y apunta las mejoras en el tablero «Calidad».
3. A quien está contento, se le invita a dejar su testimonio (Panel → Alumnos → Reseñas).

## Quién lo hace
Dirección y el monitor.
""",
    ),
    # ── Clases y evaluación ──────────────────────────────────────────────
    (
        "Clases y evaluación",
        "Preparar, dar y grabar una clase en directo",
        "Los pasos de cada clase en directo, de la preparación a la grabación publicada.",
        """## Para qué sirve
Que todas las clases salgan igual de bien, las dé quien las dé.

## Antes de la clase
1. En la Sala de profesores → Calendario, la clase tiene su día, su tema y quién la da.
2. El profe sube la presentación en la ficha de la clase. La ven los alumnos antes y es la que abre la pizarra.
3. Lee el mensaje de dirección, si lo hay, y mira «¿Quién viene?».

## Durante la clase
1. Entrar a la sala 5 minutos antes desde la ficha o la página de la clase.
2. La sala graba sola desde que entra la primera persona y apunta sola quién asiste.
3. Dar la clase con la pizarra. Al terminar, «Guardar para los alumnos» deja la presentación con las notas de la clase.

## Después de la clase
1. Publicar la grabación (Grabaciones → recortar el principio y el final → Publicar), el mismo día o al siguiente.
2. Escribir dos líneas en «Cómo fue la clase».
3. Si alguien asistió por otro camino, corregir la asistencia.

## Quién lo hace
El profe que da la clase. Dirección revisa cada semana en la Sala de profesores que no falte nada.
""",
    ),
    (
        "Clases y evaluación",
        "Corregir tareas: plazo y criterios",
        "En cuánto tiempo se corrige una tarea y con qué criterios se valora.",
        """## Para qué sirve
Que cada alumno reciba una corrección útil, a tiempo y con los mismos criterios.

## Plazo
- Cada tarea se corrige en **3 días laborables** como mucho desde que se entrega.
- Las pendientes salen en Seguimiento → «Por corregir» y en la campana del profe.

## Cómo se corrige
1. Leer o escuchar la entrega completa.
2. Marcar lo que está bien antes que lo que falla.
3. Corregir como mucho 3 o 4 errores importantes, con la forma correcta y el porqué.
4. Responder por escrito o con nota de voz (la nota de voz sirve sobre todo para la pronunciación).
5. Terminar con un siguiente paso concreto («repasa la lección 2.3», «practica la g»).

## Criterios (nivel A1)
Cada tarea se mira con estos cinco puntos:
- **Comprensión**: entiende y responde a lo que se pide.
- **Vocabulario**: usa las palabras del tema de la semana.
- **Gramática**: aplica lo trabajado (orden de la frase, verbos, artículos).
- **Pronunciación** (si es oral): se le entiende y cuida los sonidos trabajados.
- **Expresión**: se comunica, aunque cometa errores.

En el nivel A1 se valora sobre todo que se comunique. Un error no es un suspenso.

## Quién lo hace
El profe de la clase de esa semana.
""",
    ),
    (
        "Clases y evaluación",
        "Evaluación y certificado",
        "Cómo se mide lo que aprende cada alumno y cuándo recibe su certificado.",
        """## Para qué sirve
Que el alumno y el equipo sepan en todo momento si está aprendiendo, y que el certificado tenga detrás un recorrido de verdad.

## Cómo se evalúa
- **Nivel de entrada**: se pregunta en el proceso de admisión y se confirma en la llamada con el equipo.
- **Ejercicios de cada lección** (Oefening, Lezen, Luisteren, Spreken): se corrigen solos y la nota de cada intento queda guardada. El alumno ve sus fallos y lo que le conviene repasar en Mi progreso.
- **Módulo superado**: cuando termina el 80 % de las clases de un módulo. Recibe la insignia y se le abre el siguiente.
- **Tareas de la clase semanal**: las corrige un profe con los criterios del proceso «Corregir tareas».
- **Clases en directo**: la sala apunta sola la asistencia.

## Certificado
1. Se emite al completar todas las clases de la formación.
2. Tiene página propia, se descarga en PDF y lleva un enlace público para comprobar que es auténtico.
3. Al alumno le llega un correo cuando está listo.
4. Es un certificado propio de Holandés Nawar, no un título oficial (así lo dicen las condiciones de contratación).

## Quién lo hace
La escuela calcula el avance sola. Dirección revisa cada mes quién está cerca de terminar.
""",
    ),
    (
        "Clases y evaluación",
        "Autoría y antifraude",
        "Cómo sabemos que el trabajo es del propio alumno y que el acceso no se comparte.",
        """## Para qué sirve
Que el progreso y el certificado sean de quien dice ser.

## Qué medidas hay
- **Acceso personal**: cada alumno entra con su correo y su contraseña. Compartirlo está prohibido por las condiciones de contratación.
- **Nota de voz en las tareas**: el profe oye la voz del alumno, que es la misma que en clase.
- **Clases en directo con cámara y micro**: el profe conoce a sus alumnos.
- **Ejercicios con las opciones barajadas**: no se pueden copiar las respuestas de otro.
- **Registro**: la escuela guarda cuándo entra cada alumno, qué clases hace y cuándo.

## Qué hacer si se sospecha algo
1. El profe lo comenta con dirección, sin acusar al alumno.
2. Dirección mira su actividad (horas, días, si entra desde muchos sitios).
3. Si hace falta, se habla con el alumno. Si se confirma, se aplican las condiciones de contratación.

## Quién lo hace
Profes (avisan) y dirección (decide).
""",
    ),
    # ── Contenido y calidad ──────────────────────────────────────────────
    (
        "Contenido y calidad",
        "Revisar y actualizar el contenido del curso",
        "Cada cuánto se revisa la formación y cómo se registra cada cambio.",
        """## Para qué sirve
Que el contenido esté siempre correcto, al día y mejorado con lo que dicen los alumnos.

## Cada cuánto
- **Revisión completa**: cada 3 meses, un módulo a fondo por cada profe.
- **Al momento**: cada fallo avisado por un alumno o un profe.

## Cómo se revisa
1. El neerlandés lo revisa un profe nativo.
2. Se comprueba que cada ejercicio tiene una sola respuesta correcta y que las pistas no dan la respuesta.
3. Se comprueba que el audio suena bien y que los vídeos se ven.
4. Las mejoras que piden los alumnos (encuestas, check-in, consultas) se valoran en la revisión.
5. Antes de publicar, la escuela pasa un control automático del curso entero.

## Cómo se registra
- Cada cambio queda guardado con su fecha en el historial del curso.
- Los fallos avisados quedan en Panel → «Fallos avisados», con la fecha en que se arreglaron.
- Los cambios grandes (un módulo nuevo, una lección rehecha) se apuntan en el tablero «Calidad», con la fecha y el motivo.

## Quién lo hace
Profes (revisan) y dirección (aprueba y publica).
""",
    ),
    (
        "Contenido y calidad",
        "Avisar a los alumnos de los cambios",
        "Cómo se cuenta a los alumnos lo que cambia en la escuela o en la formación.",
        """## Para qué sirve
Que los alumnos se enteren de lo nuevo sin tener que buscarlo.

## Cuándo se avisa
- Un módulo o una lección nueva.
- Un cambio en cómo funcionan las clases (días, horarios, salas).
- Una función nueva de la escuela.
- Cualquier cosa que cambie lo que el alumno tiene que hacer.

## Cómo se avisa
1. Se escribe una Novedad (Gestión → Novedades): título, una línea de resumen y el texto, con foto o vídeo si ayuda.
2. Se publica para toda la escuela: sale en el Inicio y en la campana.
3. Si es importante, «Enviar a todos los alumnos» la manda también por correo.
4. Si afecta solo a una clase, «Avisar a la clase» desde la propia clase.

## Quién lo hace
Dirección.
""",
    ),
    (
        "Contenido y calidad",
        "Incidencias técnicas y fallos avisados",
        "Qué hacer cuando algo de la escuela no funciona o un ejercicio está mal.",
        """## Para qué sirve
Que cualquier fallo se arregle rápido y que el alumno sepa que lo hemos visto.

## Por dónde llegan
- **«¿Ves un fallo? Avísanos»** en cada ejercicio: llega a Panel → «Fallos avisados» y a la campana de dirección.
- **Consulta privada** de tipo técnico, **mensaje** o **correo**.
- **La propia escuela**: Panel → Escuela → Estado enseña los errores y lo que va lento.

## Plazos
- **Respuesta al alumno**: en 8 horas laborables.
- **Algo que impide entrar o dar clase**: se atiende en el momento.
- **Un ejercicio mal escrito**: se corrige en la revisión siguiente, en una semana como mucho.

## Cómo se trata
1. Comprobar el fallo (pedir una captura si hace falta).
2. Contestar al alumno: lo hemos visto y cuándo estará.
3. Arreglarlo o pasarlo a quien lo arregla.
4. Marcar el fallo como arreglado y avisar al alumno.

## Quién lo hace
Dirección.
""",
    ),
    # ── Administración ───────────────────────────────────────────────────
    (
        "Administración",
        "Devoluciones, desistimiento y garantía",
        "Cómo se gestiona una petición de devolución, según las condiciones de contratación.",
        """## Para qué sirve
Devolver el dinero rápido y sin discusiones cuando el alumno tiene derecho.

## Lo que dicen las condiciones
- **Desistimiento**: 14 días naturales desde la compra, sin dar motivos.
- **Garantía de devolución**: 15 días naturales desde la compra, sin condiciones.
- **Plazo para devolver**: 14 días naturales como mucho desde que lo pide, por el mismo medio de pago.
- Pasados esos días no hay devolución, salvo un caso excepcional que decida dirección.

## Cómo se hace
1. El alumno lo pide por correo, mensaje o consulta, con su nombre y su correo de compra.
2. Dirección comprueba la fecha de compra.
3. Dentro de plazo: se devuelve en Stripe (el pago → Reembolsar), también si pagó con Klarna. Si pagaba a plazos, se cancela su plan en Stripe.
4. Se le quita el acceso (Panel → Usuarios).
5. Se le confirma por escrito, con la fecha, y se le pregunta, sin obligarle, qué no ha encajado.
6. Se apunta en el tablero «Calidad»: fecha, importe y motivo si lo dio.

## Quién lo hace
Dirección.
""",
    ),
    (
        "Administración",
        "Quejas y reclamaciones",
        "Cómo se recoge, se responde y se registra una queja.",
        """## Para qué sirve
Que toda queja tenga respuesta y nos sirva para mejorar.

## Por dónde llegan
Correo (info@holandesnawar.com), consulta privada, mensaje o a cualquier persona del equipo.

## Plazos
- **Acuse de recibo**: en 2 días hábiles.
- **Respuesta con una solución**: en 5 días hábiles como mucho (lo que dicen las condiciones de contratación).

## Cómo se trata
1. Quien la recibe la pasa a dirección el mismo día, aunque parezca pequeña.
2. Dirección acusa recibo al alumno y le dice cuándo tendrá respuesta.
3. Se escucha a las personas del equipo implicadas.
4. Se le responde por escrito con lo que se va a hacer.
5. Se apunta en el tablero «Calidad»: fecha, quién, qué pasó, qué se hizo y cuándo se cerró.
6. Si de la queja sale una mejora, se apunta también en la revisión trimestral.

## Si el alumno no está de acuerdo
Puede escribir otra vez a dirección, que lo revisa de nuevo. Si sigue sin acuerdo, puede acudir a los organismos de consumo de su país, como dicen las condiciones de contratación.

## Quién lo hace
Dirección.
""",
    ),
    (
        "Administración",
        "Protección de datos: quién ve qué",
        "Qué datos guarda la escuela, quién puede verlos y qué hacer si alguien pide los suyos.",
        """## Para qué sirve
Cuidar los datos de los alumnos y cumplir el reglamento europeo de protección de datos.

## Qué datos guardamos
Nombre, correo, teléfono, lo que contestó en la admisión, su avance, sus tareas y notas de voz, sus mensajes y sus pagos. Los datos de la tarjeta no los vemos nunca: los guarda Stripe.

## Quién ve qué
- **Alumno**: solo lo suyo.
- **Profes y monitores**: lo que necesitan para dar clase (asistencia, tareas y avance de sus alumnos). No ven pagos.
- **Closers**: los datos de quien quiere matricularse. No ven el avance de los alumnos.
- **Dirección**: todo.
- **Auditores**: la formación y la comunidad, solo para mirar, sin datos personales ni dinero.

## Cómo se protegen
- Cada persona del equipo entra con su propia cuenta, nunca compartida.
- Copia de seguridad diaria de la base de datos y de los archivos, guardada fuera del servidor durante 30 días.
- Los archivos privados (facturas, notas de voz, tareas) no se pueden abrir con un enlace suelto: piden la sesión.

## Si alguien pide sus datos o borrarlos
1. Se responde en un mes como mucho.
2. Para borrar la cuenta: el propio alumno desde la app (Mi cuenta → Borrar mi cuenta) o dirección desde Panel → Usuarios.
3. Pagos y facturas se conservan los años que pide la ley fiscal de los Países Bajos (7 años).
4. Se le confirma por escrito.

## Quién lo hace
Dirección.
""",
    ),
    (
        "Administración",
        "Acceso para auditores",
        "Cómo se da y se quita el acceso a una persona que audita la escuela.",
        """## Para qué sirve
Que quien audita vea la escuela como la ve un alumno, sin datos personales ni dinero.

## Cómo se da
1. Panel → Ajustes → Auditoría: correo y nombre del auditor → «Crear la cuenta».
2. La contraseña sale una sola vez: copiarla y mandarla por el canal que pida el auditor.
3. Comprobar con «Ver como» lo que ve.

## Qué ve el auditor
- La formación entera, sin candados.
- La Masterclass y el Spreek Club con sus grabaciones.
- La comunidad, solo para leer.
- No ve el panel, ni datos de alumnos, ni pagos. No cuenta en las estadísticas ni recibe correos.

## Cómo se quita
Al terminar la auditoría: Panel → Ajustes → Auditoría → «Quitar el acceso».

## Quién lo hace
Dirección.
""",
    ),
]


# Dónde va cada proceso dentro de su área (la carpeta se guarda como ruta con
# «/»). Lo que no está aquí se queda en su área de primer nivel.
CARPETAS: dict[str, str] = {
    "Alta de un alumno nuevo": "Alumnos / Alta y acompañamiento",
    "Seguimiento del progreso y alumnos que se atascan": "Alumnos / Alta y acompañamiento",
    "Pausa de la formación": "Alumnos / Alta y acompañamiento",
    "Responder consultas y mensajes": "Alumnos / Atención al alumno",
    "Opinión de los alumnos y encuesta de satisfacción": "Alumnos / Atención al alumno",
    "Preparar, dar y grabar una clase en directo": "Clases y evaluación / Clases en directo",
    "Corregir tareas: plazo y criterios": "Clases y evaluación / Evaluación",
    "Evaluación y certificado": "Clases y evaluación / Evaluación",
    "Autoría y antifraude": "Clases y evaluación / Evaluación",
    "Revisar y actualizar el contenido del curso": "Contenido y calidad / Cambios en el curso",
    "Avisar a los alumnos de los cambios": "Contenido y calidad / Cambios en el curso",
    "Incidencias técnicas y fallos avisados": "Contenido y calidad / Incidencias",
    "Devoluciones, desistimiento y garantía": "Administración / Dinero y reclamaciones",
    "Quejas y reclamaciones": "Administración / Dinero y reclamaciones",
    "Protección de datos: quién ve qué": "Administración / Datos y auditoría",
    "Acceso para auditores": "Administración / Datos y auditoría",
}


def carpeta_de(seccion: str, titulo: str) -> str:
    return CARPETAS.get(titulo, seccion)


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Crea los procesos en borrador en cada escuela que aún no los tenga.
    Devuelve los ids de las escuelas tocadas. Nunca rompe el arranque."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    tocadas: list[int] = []
    filas = (await db.execute(select(OrganizationConfig))).scalars().all()
    for fila in filas:
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list):
            marcas = []
        if MARCA in marcas:
            continue
        org_id = fila.org_id
        existentes = (
            await db.execute(select(EquipoDocumento).where(EquipoDocumento.org_id == org_id))
        ).scalars().all()
        titulos = {(d.titulo or "").strip().lower() for d in existentes}
        orden = max([float(d.orden or 0) for d in existentes] + [0.0])
        ahora = datetime.now(timezone.utc).isoformat()
        nuevos = 0
        for seccion, titulo, resumen, texto in PROCESOS:
            if titulo.strip().lower() in titulos:
                continue
            orden += 1
            db.add(
                EquipoDocumento(
                    org_id=org_id,
                    titulo=titulo,
                    seccion=carpeta_de(seccion, titulo),
                    resumen=resumen,
                    texto=texto.strip() + "\n",
                    orden=orden,
                    creado_por=AUTOR,
                    actualizado_por=AUTOR,
                    created_at=ahora,
                    updated_at=ahora,
                    cambiado_at=ahora,
                    asignados="{}",
                    lecturas="{}",
                    # Borrador: solo lo ven los administradores.
                    visible="asignados",
                )
            )
            nuevos += 1
        fila.config = {**config, CLAVE: marcas + [MARCA, MARCA_CARPETAS]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Procesos de auditoría: %s creados en borrador (escuela %s)", nuevos, org_id)
        tocadas.append(org_id)
    return tocadas


async def ordenar_en_carpetas(db: AsyncSession) -> list[int]:
    """Una vez por escuela: pasa los procesos de auditoría ya creados a sus
    subcarpetas. Solo los que creó la escuela (autor «Holandés Nawar») y que
    siguen en su área de origen: si alguien ya movió uno, no se toca."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    origen = {titulo: seccion for seccion, titulo, _, _ in PROCESOS}
    tocadas: list[int] = []
    filas = (await db.execute(select(OrganizationConfig))).scalars().all()
    for fila in filas:
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list) or MARCA not in marcas or MARCA_CARPETAS in marcas:
            continue
        docs = (
            await db.execute(
                select(EquipoDocumento).where(
                    EquipoDocumento.org_id == fila.org_id,
                    EquipoDocumento.creado_por == AUTOR,
                )
            )
        ).scalars().all()
        movidos = 0
        for d in docs:
            titulo = (d.titulo or "").strip()
            nueva = CARPETAS.get(titulo)
            if not nueva or (d.seccion or "").strip() != origen.get(titulo):
                continue
            d.seccion = nueva
            db.add(d)
            movidos += 1
        fila.config = {**config, CLAVE: marcas + [MARCA_CARPETAS]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Procesos de auditoría: %s pasados a subcarpetas (escuela %s)", movidos, fila.org_id)
        tocadas.append(fila.org_id)
    return tocadas
