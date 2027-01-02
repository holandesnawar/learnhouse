/**
 * El Panel, uno solo (24/12/2026). Usuario: «la parte de trabajo no la
 * entiendo bien, es como la de panel… puede quedar como dos paneles… quiero
 * algo bien hecho y no abrir "trabajo" y no entender nada». Hasta entonces el
 * trabajo del equipo vivía en dos sitios: «Trabajo» (clases, alumnos, chat,
 * tableros) y el panel de /dash (ventas, dinero, ajustes), y la mitad de las
 * cosas estaban en los dos.
 *
 * Ahora solo hay dos sitios: la **Escuela** (lo que ve un alumno) y el
 * **Panel** (todo el trabajo). El Panel son como mucho siete entradas en la
 * barra; lo de dentro de cada una, en pestañas arriba de la página. Los profes
 * y el monitor entran en el MISMO Panel y ven solo Inicio, Alumnos, Clases y
 * Equipo: nada de ventas ni dinero.
 *
 * Aquí, lo puro (test en `__tests__/panel.test.ts`): qué entradas ve cada uno,
 * en cuál está cada dirección y el buscador. **Una página nueva del equipo se
 * añade AQUÍ**, en su sección, y en `BARRA_ADMIN` (el test avisa si falta): así
 * sale en la barra, en las pestañas y en el buscador. Las direcciones de siempre no cambian. El closer sigue con su
 * panel de antes (NawarSidebar).
 */
import { CURSO_FORMACION_UUID } from './cursos'

export type PaginaPanel = {
  id: string
  label: string
  /** Desde la raíz de la escuela, con su `?…` si lo lleva. */
  href: string
  /** Otras direcciones que son esta misma página. */
  tambien?: string[]
  /** Palabras para el buscador, además del nombre. */
  claves?: string
  /** Páginas hermanas que van juntas en una pestaña (salen debajo, en pequeño). */
  sub?: PaginaPanel[]
  /** El título del grupo en el lateral del Panel nuevo ('' = sin título). */
  grupo?: string
}
export type SeccionId = 'inicio' | 'ventas' | 'marketing' | 'alumnos' | 'clases' | 'equipo' | 'dinero' | 'ajustes'
export type SeccionPanel = { id: SeccionId; label: string; paginas: PaginaPanel[] }

export type QuienEntra = {
  admin: boolean
  /** Monitor (grupo «Monitores»): solo su Spreekclub y sus alumnos. */
  monitor?: boolean
  /** Tiene la página de las tareas semanales con rúbrica. */
  tareas?: boolean
  /** Corrige los retos de la semana (en pruebas). */
  retos?: boolean
  /** Al monitor, «Tableros». */
  tableros?: boolean
  /** El chat del equipo (en pruebas: lo abre el servidor a cada uno). De serie, sí. */
  chat?: boolean
}

const dash = (tab: string) => `/dash/estadisticas?tab=${tab}`
const p = (id: string, label: string, href: string, claves = '', extra: Partial<PaginaPanel> = {}): PaginaPanel => ({ id, label, href, claves, ...extra })
/** Una pestaña con varias páginas dentro: su dirección es la de la primera. */
const grupo = (id: string, label: string, sub: (PaginaPanel | false | undefined)[]): PaginaPanel[] => {
  const hay = sub.filter(Boolean) as PaginaPanel[]
  if (!hay.length) return []
  // Con una sola no hace falta agrupar.
  if (hay.length === 1) return [hay[0]]
  return [{ id, label, href: hay[0].href, sub: hay }]
}
const si = <T,>(ok: unknown, x: T): T[] => (ok ? [x] : [])

/** Las secciones del Panel para esta persona, en orden. */
export function seccionesDe(q: QuienEntra): SeccionPanel[] {
  const { admin, monitor = false } = q
  const mensajes = p('mensajes', 'Mensajes', '/mensajes', 'escribir alumnos bandeja chat privado')
  const tareasSemana = p('tareas-semana', 'Tareas', admin ? dash('tareas-semana') : '/equipo/tareas', 'tarea semanal rubrica corregir estandares a1 banco deberes', {
    tambien: [dash('tareas-semana'), '/equipo/tareas'],
  })
  const retos = p('retos', 'Retos', '/equipo/retos', 'reto de la semana voz corregir')
  const chat = p('chat', 'Chat', '/equipo/chat', 'chat del equipo canales companeros mensajes')
  const tareasEquipo = p('tareas-equipo', 'Tareas', '/equipo?vista=tareas', 'tareas del equipo encargos youtube videos pendiente')
  const tableros = p('tableros', 'Tableros', '/tableros', 'trello deck nextcloud modulos produccion formacion a1 a2 tarjetas')
  const temas = p('temas', 'Temas de clase', '/equipo?vista=temas', 'tema de la semana spreek club masterclass conversatieles vistos banco')
  const reuniones = p('reuniones', 'Reuniones', '/equipo?vista=reuniones', 'meeting calendario del equipo proponer hora cita videollamada google meet', { tambien: [dash('reuniones')] })
  const procesos = p('procesos', 'Procesos', '/equipo?vista=manual', 'sop manual instrucciones procedimientos como se hace', { tambien: [dash('procesos')] })

  if (!admin) {
    return [
      { id: 'inicio', label: 'Inicio', paginas: [p('hoy', 'Inicio', '/equipo', 'hoy lo que tengo que hacer sala de profesores')] },
      {
        id: 'alumnos',
        label: 'Alumnos',
        paginas: monitor
          ? [
              p('para-hoy', 'Para hoy', '/equipo?vista=alumnos', 'a quien escribir whatsapp'),
              ...si(q.tareas, tareasSemana),
              ...si(q.retos, retos),
              p('notas', 'Seguimiento', '/equipo?vista=alumnos&ver=notas', 'notas internas como lo veo'),
              p('progreso', 'Progreso', '/equipo?vista=alumnos&ver=progreso', 'por donde va cada alumno'),
              p('camino', 'Camino', '/equipo?vista=alumnos&ver=camino', '16 semanas'),
              mensajes,
            ]
          : [
              ...si(q.tareas, tareasSemana),
              p('seguimiento', q.tareas ? 'Asistencia' : 'Tareas y asistencia', '/seguimiento', 'semana a semana asistencia quien vino corregir', { tambien: [dash('seguimiento')] }),
              ...si(q.retos, retos),
              p('consultas', 'Consultas', '/responder-consultas', 'dudas responder', { tambien: ['/dash/consultas'] }),
              mensajes,
            ],
      },
      {
        id: 'clases',
        label: 'Clases',
        paginas: [
          p('calendario', 'Calendario', '/equipo?vista=calendario', 'proximas clases quien la da nueva clase'),
          temas,
          p('presentaciones', 'Presentaciones', '/equipo?vista=presentaciones', 'pdf pizarra notas'),
          ...si(!monitor, p('grabaciones', 'Grabaciones', '/grabaciones', 'recortar publicar video sala')),
          p('dadas', 'Clases dadas', '/equipo?vista=archivo', 'archivo anteriores'),
          // Solo el monitor (30/12/2026): la ve entera, sin poder cambiar nada.
          ...si(monitor, p('organizar', 'Grupos', '/organizar', 'quien ve que acceso clases alumnos ver como')),
        ],
      },
      {
        id: 'equipo',
        label: 'Equipo',
        paginas: [...si(q.chat !== false, chat), reuniones, tareasEquipo, ...si(!monitor || q.tableros, tableros), procesos],
      },
    ]
  }

  return [
    {
      id: 'inicio',
      label: 'Inicio',
      paginas: [
        p('hoy', 'Hoy', '/dash', 'portada resumen lo que toca'),
        p('numeros', 'Estadísticas', dash('numeros'), 'numeros vendido cobrado ingresos embudo', { tambien: ['/dash/estadisticas'] }),
        p('kpis', 'KPIs', dash('kpis'), 'cierre no show conversion embudo visitas'),
        p('vision', 'Visión', dash('vision'), 'mapa del negocio tablero campañas'),
        p('planificador', 'Planificador', dash('planificador'), 'calendario campañas lanzamiento historias reels correos contenido redes instagram youtube'),
        p('estudio', 'Estudio', dash('estudio'), 'pizarra notas ideas contenido reels carrusel blog prompts apuntes'),
      ],
    },
    {
      id: 'ventas',
      label: 'Ventas',
      paginas: [
        p('matriculas', 'Matrículas', dash('matriculas'), 'leads tablero crm kanban'),
        p('llamadas', 'Llamadas', dash('llamadas'), 'calendly agenda whatsapp'),
        p('grabaciones-llamadas', 'Grabaciones', dash('grabaciones'), 'llamadas grabadas zoom drive objeciones notas'),
        p('contactos', 'Contactos', dash('contactos'), 'leads personas buscar'),
        p('reto', 'Reto de 7 días', dash('reto'), 'lead magnet regalo mijn eerste week enero voz videos'),
        p('tareas-ventas', 'Tareas', dash('tareas'), 'tareas de ventas flotar mover pendientes'),
        ...grupo('material', 'Material', [
          p('guion', 'Guion', dash('guion'), 'guion de llamada material de venta'),
          p('enfoque', 'Enfoque', dash('enfoque'), 'programa nuevo material de venta'),
          p('recursos-venta', 'Recursos', dash('recursos'), 'documentos carpetas material de venta'),
        ]),
        p('anuncios', 'Anuncios', dash('anuncios'), 'meta ads campañas coste lead'),
        p('web', 'Web', '/dash/webs', 'analitica trafico visitas fuentes paginas enlaces utm redirecciones landing', { tambien: [dash('paginas'), dash('utm')] }),
      ],
    },
    {
      id: 'alumnos',
      label: 'Alumnos',
      paginas: [
        p('para-hoy', 'Para hoy', dash('para-hoy'), 'a quien escribir whatsapp sin entrar', { tambien: ['/equipo?vista=alumnos'] }),
        ...grupo('tareas', 'Tareas', [{ ...tareasSemana, label: q.retos ? 'Tarea semanal' : 'Tareas' }, q.retos && retos]),
        ...grupo('progreso', 'Progreso', [
          p('progreso-alumnos', 'Progreso', dash('progreso'), 'progreso recordatorio ultima vez', { tambien: ['/equipo?vista=alumnos&ver=progreso'] }),
          p('seguimiento', 'Semana a semana', dash('seguimiento'), 'asistencia quien vino check-in', { tambien: ['/seguimiento'] }),
          p('camino', 'Camino de 16 semanas', dash('camino'), 'cuando termina', { tambien: ['/equipo?vista=alumnos&ver=camino'] }),
          p('fin-curso', 'Fin de curso', dash('fin-curso'), 'terminan 16 semanas cierre ultima llamada certificado siguiente nivel correo final'),
        ]),
        p('notas', 'Seguimiento', dash('notas'), 'notas internas como lo veo monitor', { tambien: ['/equipo?vista=alumnos&ver=notas'] }),
        ...grupo('preguntas', 'Consultas', [
          p('consultas', 'Consultas', '/dash/consultas', 'dudas responder privadas soporte ayuda', { tambien: ['/responder-consultas', dash('soporte')] }),
          mensajes,
        ]),
        ...grupo('comunidad', 'Comunidad', [
          p('canales', 'Canales', '/dash/communities', 'comunidad chat tablon'),
          p('puntos', 'Puntos y sorteo', dash('puntos'), 'clasificacion ganadores papeletas'),
          p('resenas', 'Reseñas', dash('resenas'), 'testimonios video opinion'),
          p('reportes', 'Reportes', dash('reportes'), 'reportar bloquear denuncias moderar'),
        ]),
        ...grupo('cuentas', 'Usuarios', [
          p('usuarios', 'Usuarios', '/dash/users/settings/users', 'cuentas roles profes closers equipo invitaciones monitores', { tambien: ['/dash/users'] }),
          p('grupos', 'Quién ve qué', dash('tandas'), 'grupos tandas beta programa nuevo acceso'),
        ]),
      ],
    },
    {
      id: 'clases',
      label: 'Clases',
      paginas: [
        p('calendario', 'Calendario', '/equipo?vista=calendario', 'proximas clases quien la da nueva clase', { tambien: [dash('profes')] }),
        temas,
        p('presentaciones', 'Presentaciones', '/equipo?vista=presentaciones', 'pdf pizarra notas'),
        p('grabaciones', 'Grabaciones', '/grabaciones', 'recortar publicar video sala'),
        p('dadas', 'Clases dadas', '/equipo?vista=archivo', 'archivo anteriores quien ha dado que pagar'),
        p('organizar', 'Grupos', '/organizar', 'organizar clases rood blauw mover alumno ver como quien ve que acceso'),
        p('cursos', 'Cursos', '/dash/courses', 'formacion modulos lecciones editor contenido goteo'),
        p('fallos', 'Fallos avisados', dash('fallos'), 'errores ejercicios avisan'),
      ],
    },
    {
      id: 'equipo',
      label: 'Equipo',
      paginas: [p('equipo-hoy', 'Quién tiene qué', '/equipo', 'sala de profesores asignar modulo tema de la semana'), chat, reuniones, tareasEquipo, tableros, procesos],
    },
    {
      id: 'dinero',
      label: 'Dinero',
      paginas: [
        p('clientes', 'Clientes', dash('clientes'), 'ventas comisiones closer pagos'),
        p('plazos', 'Pagos a plazos', dash('plazos'), 'cuotas cobros fallidos señal'),
        p('facturas', 'Facturas', dash('facturas'), 'stripe dar de alta a mano empresa gestoria'),
        p('gastos', 'Gastos', dash('gastos'), 'margen fijos'),
        p('campanas', 'Campañas', dash('campanas'), 'cierre black friday roas cac'),
      ],
    },
    {
      id: 'ajustes',
      label: 'Ajustes',
      paginas: [
        p('escuela', 'La escuela', '/dash/org/settings/general', 'ajustes generales logo portada organizacion', { tambien: ['/dash/org'] }),
        p('correos', 'Correos y avisos', '/dash/avisos', 'email newsletter notificaciones plantillas', { tambien: [dash('correos')] }),
        p('novedades', 'Novedades', '/novedades', 'publicar noticia que hay nuevo'),
        p('automatizaciones', 'Automatizaciones', '/dash/workflows', 'workflows'),
        p('estado', 'Estado', dash('estado'), 'errores fallos lento caida velocidad'),
        p('actualizaciones', 'Actualizaciones', dash('actualizaciones'), 'developer cambios versiones subir publicar'),
        p('auditoria', 'Auditoría', dash('auditoria'), 'auditor arp certificacion calidad'),
      ],
    },
  ]
}

/**
 * La barra del administrador (24/12/2026, la misma tarde de estrenar el Panel;
 * usuario: «me siento tonto, no encuentro nada… tengo que ver en la barra
 * lateral todo como antes… todo en subpáginas no mola»). Con siete entradas y
 * lo demás en pestañas no se veía nada: ahora cada página es una fila, en
 * bloques con título que se pliegan. En el ordenador ya no lleva pestañas
 * arriba; solo quedan juntas, como siempre, las tres del material de venta y
 * las tres del progreso (`juntas`). Los profes siguen con sus cuatro entradas.
 */
const BARRA_ADMIN: { titulo: string; ids: (string | { id: string; label: string; juntas?: string[] })[] }[] = [
  { titulo: '', ids: [{ id: 'hoy', label: 'Inicio' }, 'planificador', 'estudio'] },
  { titulo: 'Ventas', ids: ['matriculas', 'llamadas', 'grabaciones-llamadas', 'contactos', 'reto', 'tareas-ventas', { id: 'guion', label: 'Material de venta', juntas: ['enfoque', 'recursos-venta'] }] },
  {
    titulo: 'Alumnos',
    ids: ['para-hoy', { id: 'progreso-alumnos', label: 'Progreso', juntas: ['seguimiento', 'camino'] }, { id: 'tareas-semana', label: 'Tarea semanal' }, 'retos', 'notas', 'fin-curso', 'consultas', 'mensajes', 'usuarios', 'grupos'],
  },
  { titulo: 'Clases', ids: ['calendario', 'temas', 'presentaciones', 'grabaciones', 'dadas', 'organizar', 'cursos', 'fallos'] },
  { titulo: 'Equipo', ids: [{ id: 'chat', label: 'Chat del equipo' }, 'reuniones', 'equipo-hoy', 'tareas-equipo', 'tableros', 'procesos'] },
  { titulo: 'Números', ids: ['numeros', 'kpis', 'vision', 'anuncios', 'web'] },
  { titulo: 'Dinero', ids: ['clientes', 'plazos', 'facturas', 'gastos', 'campanas'] },
  { titulo: 'Comunidad', ids: ['canales', 'puntos', 'resenas', 'reportes'] },
  { titulo: 'Ajustes', ids: ['correos', 'novedades', 'escuela', 'automatizaciones', 'estado', 'actualizaciones', 'auditoria'] },
]
export type FilaBarra = { pagina: PaginaPanel; label: string; juntas: string[] }

export function barraAdmin(secciones: SeccionPanel[]): { titulo: string; filas: FilaBarra[] }[] {
  const todas = new Map(secciones.flatMap(hojas).map((h) => [h.id, h]))
  return BARRA_ADMIN.map((b) => ({
    titulo: b.titulo,
    filas: b.ids.flatMap((x) => {
      const { id, label, juntas = [] } = typeof x === 'string' ? { id: x, label: '' } : x
      const pagina = todas.get(id)
      return pagina ? [{ pagina, label: label || pagina.label, juntas }] : []
    }),
  })).filter((b) => b.filas.length)
}

/**
 * El Panel nuevo (28/12/2026, EN PRUEBAS: administradores y lista de pruebas).
 * Usuario: «todo en un lateral casi infinito no me gusta… el lateral para
 * subsecciones y no para secciones generales». Las secciones van aparte (arriba en
 * el diseño A, en el carril azul en el B: `PanelNuevo.tsx`) y el lateral lleva las
 * páginas de la sección abierta.
 *
 * La misma tarde: «hay muchas secciones que quitaste… ¿dónde están?». Estaban
 * juntas de dos en dos o de cuatro en cuatro (Comunidad, Usuarios, Cobros…). Ahora
 * CADA página tiene su fila, en grupos con título. **No volver a juntarlas.**
 *
 * Son las MISMAS páginas y direcciones que `seccionesDe`, recolocadas. «Clientes»
 * abre `cobros`, que es la lista de clientes con sus plazos y su comisión.
 */
type Sitio = string | [id: string, label: string]
const PANEL_NUEVO: { id: SeccionId; label: string; grupos: [titulo: string, paginas: Sitio[]][] }[] = [
  { id: 'inicio', label: 'Inicio', grupos: [['', ['hoy', 'numeros', 'kpis', 'vision']]] },
  {
    id: 'ventas',
    label: 'Ventas',
    grupos: [
      ['Personas', ['matriculas', 'llamadas', 'contactos']],
      ['Equipo de venta', ['grabaciones-llamadas', 'tareas-ventas']],
      ['Material', ['guion', 'enfoque', 'recursos-venta']],
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    grupos: [
      ['Preparar', ['planificador', ['estudio', 'Ideas'], 'reto']],
      ['Medir', ['anuncios', 'campanas', 'web']],
    ],
  },
  {
    id: 'alumnos',
    label: 'Alumnos',
    grupos: [
      ['Cada día', ['para-hoy', ['tareas-semana', 'Tareas'], 'retos', 'consultas', 'mensajes']],
      ['Cómo van', ['progreso-alumnos', 'seguimiento', 'camino', 'notas', 'fin-curso']],
      ['Comunidad', ['canales', 'puntos', 'resenas', 'reportes']],
      ['Cuentas', ['usuarios', 'grupos']],
    ],
  },
  {
    id: 'clases',
    label: 'Clases',
    grupos: [
      ['Preparar', ['calendario', 'temas', 'presentaciones', 'organizar']],
      ['Ya dadas', ['grabaciones', 'dadas']],
      ['Formación', ['cursos', 'fallos']],
    ],
  },
  {
    id: 'equipo',
    label: 'Equipo',
    grupos: [
      // La primera página es la que se abre al tocar «Equipo»: quién tiene qué, no el chat.
      ['Trabajo', ['equipo-hoy', 'tareas-equipo', 'tableros']],
      ['Hablar', [['chat', 'Chat del equipo'], 'reuniones']],
      ['Cómo se hace', ['procesos']],
    ],
  },
  {
    id: 'dinero',
    label: 'Dinero',
    grupos: [
      ['', ['dinero-resumen']],
      ['Entra', ['cobros', 'plazos', 'facturas']],
      ['Sale', ['gastos-mes']],
    ],
  },
  {
    id: 'ajustes',
    label: 'Ajustes',
    grupos: [
      ['Escuela', ['escuela', 'correos', 'novedades', 'automatizaciones']],
      ['Técnico', ['estado', 'actualizaciones', 'auditoria']],
    ],
  },
]
/** Las páginas que solo existen en el Panel nuevo. */
const DEL_NUEVO: PaginaPanel[] = [
  p('dinero-resumen', 'Resumen', dash('dinero'), 'dinero margen vendido cobrado gastado queda mes'),
  p('gastos-mes', 'Gastos', dash('gastos-mes'), 'margen fijos facturas empresa gestor csv proveedor', { tambien: [dash('gastos')] }),
  p('cobros', 'Clientes', dash('cobros'), 'cobros ventas pagos comisiones closer deben señal', { tambien: [dash('clientes')] }),
]

export function seccionesNuevas(q: QuienEntra): SeccionPanel[] {
  const antes = seccionesDe(q)
  // Los profes y el monitor ya tienen pocas páginas: las suyas, en este orden.
  if (!q.admin) return (['inicio', 'clases', 'alumnos', 'equipo'] as SeccionId[]).flatMap((id) => antes.filter((s) => s.id === id))
  const todas = new Map([...antes.flatMap(hojas), ...DEL_NUEVO].map((h) => [h.id, h]))
  return PANEL_NUEVO.map(({ id, label, grupos }) => ({
    id,
    label,
    paginas: grupos.flatMap(([grupo, sitios]) =>
      sitios.flatMap((x): PaginaPanel[] => {
        const [pid, nombre] = typeof x === 'string' ? [x, ''] : x
        const pg = todas.get(pid)
        return pg ? [{ ...pg, label: nombre || pg.label, grupo }] : []
      }),
    ),
  })).filter((s) => s.paginas.length)
}

function partir(dir: string): [string, URLSearchParams] {
  const [ruta, q = ''] = dir.split('#')[0].split('?')
  return [ruta.replace(/\/+$/, '') || '/', new URLSearchParams(q)]
}

/**
 * Cuánto casa una dirección con donde está la persona: 0 = nada; más alto =
 * más exacto (la ruta más larga y, con la misma ruta, más parámetros iguales).
 */
export function puntuar(dir: string, ruta: string, busqueda: string): number {
  const [r, pide] = partir(dir)
  const [aqui] = partir(ruta)
  // El Inicio del panel y el del equipo son solo esa página, no todo lo que cuelga.
  const exacta = r === '/dash' || r === '/equipo'
  if (aqui !== r && (exacta || !aqui.startsWith(r + '/'))) return 0
  const hay = new URLSearchParams(busqueda)
  let iguales = 0
  for (const [k, v] of Array.from(pide.entries())) {
    if (hay.get(k) !== v) return 0
    iguales += 1
  }
  return r.length * 10 + iguales
}

const mejor = (pg: PaginaPanel, ruta: string, busqueda: string) => Math.max(...[pg.href, ...(pg.tambien || [])].map((d) => puntuar(d, ruta, busqueda)))

/** Todas las páginas de una sección, sin grupos. */
export const hojas = (s: SeccionPanel): PaginaPanel[] => s.paginas.flatMap((x) => x.sub || [x])

export type Donde = { seccion: SeccionPanel; pagina: PaginaPanel; hoja: PaginaPanel }

/** En qué sección y pestaña está esta dirección, o null si no es de ninguna. */
export function dondeEstoy(secciones: SeccionPanel[], ruta: string, busqueda: string): Donde | null {
  let hallado: Donde | null = null
  let puntos = 0
  for (const seccion of secciones) {
    for (const pagina of seccion.paginas) {
      for (const hoja of pagina.sub || [pagina]) {
        const n = mejor(hoja, ruta, busqueda)
        if (n > puntos) {
          puntos = n
          hallado = { seccion, pagina, hoja }
        }
      }
    }
  }
  return hallado
}

/** Una clase abierta desde el Panel (su página, la sala, una grabación…) no es
 *  una pestaña, pero pertenece a «Clases»: la barra la deja encendida. */
export function seccionDeRuta(ruta: string): SeccionId | null {
  const [r] = partir(ruta)
  if (r === `/course/${CURSO_FORMACION_UUID}` || r.startsWith(`/course/${CURSO_FORMACION_UUID}/`)) return null
  return /^\/(course|sala|sesion|grabacion|presentacion|pizarra|clases|calendario)(\/|$)/.test(r) ? 'clases' : null
}

const plano = (t: string) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** El buscador: por el nombre, la sección o las palabras de cada página. Los
 *  que empiezan por lo escrito, primero. */
export function buscarPaginas(secciones: SeccionPanel[], q: string): { pagina: PaginaPanel; seccion: SeccionPanel }[] {
  const t = plano(q.trim())
  if (!t) return []
  const palabras = t.split(/\s+/)
  return secciones
    .flatMap((seccion) => hojas(seccion).map((pagina) => ({ pagina, seccion })))
    .map((x) => {
      const nombre = plano(x.pagina.label)
      const todo = `${nombre} ${plano(x.seccion.label)} ${plano(x.pagina.claves || '')}`
      // Palabra entera, o el principio de una: «sop» es Procesos, no «soporte».
      const lista = todo.split(/\s+/)
      const peso = nombre.startsWith(t)
        ? 4
        : palabras.every((w) => lista.includes(w))
          ? 3
          : nombre.includes(t)
            ? 2
            : palabras.every((w) => lista.some((x) => x.startsWith(w)))
              ? 1
              : 0
      return { ...x, peso }
    })
    .filter((x) => x.peso)
    .sort((a, b) => b.peso - a.peso)
    .map(({ pagina, seccion }) => ({ pagina, seccion }))
}
