'use client'
/**
 * La barra de la escuela, rediseño de noviembre de 2026 (rama `diseno`).
 *
 * Como Circle o ICO: arriba una franja azul con el logo, las secciones
 * principales y los avisos; a la izquierda una barra CLARA con todo ordenado
 * por bloques, y cada bloque con sus subpáginas a la vista:
 *
 *   Inicio (el feed)
 *   Formación   → la formación, mi progreso, mis notas
 *   Mis clases  → esta semana, tareas, clases grabadas, calendario
 *   Comunidad   → cada canal, con su icono y sus mensajes sin leer
 *   Ayuda       → consultas, mensajes, recursos
 *   Equipo / Panel, solo a quien le toca.
 *
 * Antes todo lo de la clase en directo vivía dentro de la página del curso
 * (la masterclass, la clase semanal, Groep rood…) y el alumno tenía que saber
 * cuál era la suya. Ahora «Mis clases» enseña SOLO las suyas y nunca el
 * nombre del grupo.
 */
import { useHojaArrastrable } from '@/components/Objects/App/useHojaArrastrable'
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getNotifications, type NotificationFeed } from '@services/communities/engagement'
import { claveClase, novedadesPorClase } from '@/lib/nawar/novedadesClase'
import { useUnreadCommunity } from '@/hooks/queries/useUnreadCommunity'
import { useCursosEnDirecto } from '@/hooks/queries/useCursosEnDirecto'
import { getAPIUrl, getUriWithOrg } from '@services/config/config'
import { logoEscuela, nEscuela } from '@/lib/brand'
import { useIsomorphicLayoutEffect } from 'usehooks-ts'
import { getCommunities, type Community } from '@services/communities/communities'
import { splitChannelEmoji } from '@/lib/communities/channelEmoji'
import { IconoCanal } from '@components/Objects/Communities/IconoCanal'
import { esCanalDeInicio, ordenDeInicio } from '@/lib/nawar/empiezaAqui'
import { CURSO_FORMACION_UUID as FORMACION_UUID, ajustesDirecto } from '@/lib/nawar/cursos'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import MenuPerfil from '@components/Objects/Menus/MenuPerfil'
import { usePuntos } from '@components/Pages/Puntos/TusPuntos'
import { FranjaVerComo } from '@components/Objects/VerComo/VerComo'
import VisitaGuiada from '@components/Objects/VisitaGuiada/VisitaGuiada'
import PuntosGanados from '@components/Pages/Puntos/PuntosGanados'
import IndicadorSonando from '@components/Objects/App/IndicadorSonando'
import SinConexion from '@components/Objects/App/SinConexion'
import { claveDeBloque, tipoDeClase } from '@/lib/nawar/visitaGuiada'
import NotificationsBell from '@components/Objects/Menus/NotificationsBell'
import MessagesBell from '@components/Objects/Menus/MessagesBell'
import GuardadoBell from '@components/Objects/Menus/GuardadoBell'
import { useLoNuevo, useLoNuevoEstado, useEnPruebas } from '@services/novedades/novedades'
import { useAccesoReto } from '@services/opdracht/opdracht'
import { useRubrica } from '@components/Pages/Tareas/Rubrica'
import {
  House,
  Compass,
  UsersThree,
  Ranking,
  Student,
  Books,
  ChartLineUp,
  Cards,
  Trophy,
  NotePencil,
  CalendarBlank,
  Question,
  ChatCircleDots,
  FolderSimple,
  List,
  CaretDown,
  CaretLeft,
  CaretRight,
  X,
  ChalkboardTeacher,
  SidebarSimple,
  CircleHalf,
  Gauge,
  PresentationChart,
  ChatsCircle,
  Kanban,
  Sparkle,
  Path,
  Lightning,
  Microphone,
  Star,
  UserCircle,
  ShieldCheck,
  FileText,
} from '@phosphor-icons/react'
import { espacioAlEntrar, espacioDeRuta, inicioDe, type Espacio } from '@/lib/nawar/espacios'
import { barraAdmin, dondeEstoy, hojas, seccionDeRuta, seccionesDe, seccionesNuevas, type PaginaPanel } from '@/lib/nawar/panel'
import { BuscadorPanel, ICONO_PAGINA, ICONO_SECCION, nombreConSeccion, TiraPanel, useFavoritos } from '@components/Objects/Menus/PanelPiezas'
import { BarraAlta, BarraFina, Carril, LateralPanel, useConLateral } from '@components/Objects/Menus/PanelNuevo'
import { disenoGuardado, guardarDiseno, ponerPanelNuevo, type Diseno } from '@/lib/nawar/panelNuevo'
import { ponerEspacios, useEspacio } from '@/lib/nawar/espacioStore'

import { FONDO_MARCA, ACTIVO_SOBRE_MARCA } from '@/lib/nawar/marca'
import { esRaiz, padre, tituloLimpio } from '@/lib/nawar/cabeceraApp'
import { destinoSiCabe, guardarPosicion, limpiarRuta, posicionDe } from '@/lib/nawar/scrollPestanas'
import { useEsApp, barraEstado, vibrar } from '@/lib/nawar/app'

type Item = {
  key: string
  href: string
  label: string
  icon?: React.ReactNode
  emoji?: string | null
  badge?: number
  alerta?: boolean
  /** Activo solo con la ruta exacta (no con las que empiezan igual). */
  exacta?: boolean
  /** Dirección entera (el panel), sin pasar por la escuela. */
  fuera?: boolean
  /** Solo en el menú del móvil (06/12/2026: la Clasificación, que en el
   *  ordenador va en la barra de arriba y en el móvil no hay barra de arriba). */
  soloMovil?: boolean
  /** Activo solo si `?vista=` y `?ver=` coinciden también (el panel del monitor). */
  porQuery?: boolean
  /** Ya se sabe si está activa (las secciones del Panel: `dondeEstoy`). */
  on?: boolean
  /** Página del Panel que se puede poner en Favoritos con la estrella. */
  favorita?: PaginaPanel
}

/**
 * Lo que ya se sabe de una página a la siguiente (24/12/2026). La barra es la
 * misma en la escuela y en /dash, pero son dos marcos de Next y al pasar de uno
 * a otro se vuelve a montar: sin esto parpadeaba (barra azul → blanca, un
 * monitor con la barra de profe…). Solo se escribe en el navegador.
 */
const memoria: { estilo?: 'azul' | 'blanca'; cerrada?: boolean; monitor?: boolean; tableros?: number; espacio?: Espacio; desliza?: number; nuevo?: boolean } = {}

// `fallo`: la lista de ese bloque no se pudo cargar (16/11/2026). En vez de
// esconder el bloque entero (parecía que la persona no tenía clases ni
// comunidad), sale una línea con «Reintentar».
// `clave`: con qué nombre se recuerda plegado (en el Panel hay títulos que
// también son de la escuela: «Comunidad», «Clases»).
type Bloque = { titulo?: string; clave?: string; items: Item[]; fallo?: () => void }

const canalId = (uuid: string) => String(uuid || '').replace('community_', '')

/** Los canales que ve esta persona (el servidor ya filtra por grupos). */
function useCanales() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token = session?.data?.tokens?.access_token as string | undefined
  return useQuery<Community[]>({
    queryKey: ['comunidad', 'canales', org?.id],
    queryFn: async () => {
      const r = await getCommunities(org.id, 1, 50, null, token)
      return Array.isArray(r) ? r : []
    },
    enabled: !!org?.id && !!token,
    staleTime: 60_000,
  })
}

export const OrgSidebar = (props: { orgslug: string }) => {
  const orgslug = props.orgslug
  const org = useOrg() as any
  const session = useLHSession() as any
  const pathname = usePathname() || ''
  const [abierta, setAbierta] = useState(false)
  const { data: sinLeer } = useUnreadCommunity()
  const clasesQ = useCursosEnDirecto()
  const canalesQ = useCanales()
  const enDirecto = clasesQ.data
  const canales = canalesQ.data
  const falloClases = clasesQ.isError && !(enDirecto || []).length ? () => void clasesQ.refetch() : undefined
  const falloCanales = canalesQ.isError && !(canales || []).length ? () => void canalesQ.refetch() : undefined
  const { isProfe, isAdmin: puedeEntrarAlPanel, isStaff, isCloser } = useAdminStatus()
  const autenticado = session?.status === 'authenticated'
  // ¿Es monitor? (grupo «Monitores», 08/11/2026): solo tiene la sala de
  // profes con su Spreekclub dentro. Lo dice el servidor.
  const [monitor, setMonitor] = useState(!!memoria.monitor)
  const tokenSesion: string = session?.data?.tokens?.access_token || ''
  useEffect(() => {
    if (!autenticado || !isStaff || !org?.id || !tokenSesion) return
    let vivo = true
    fetch(`${getAPIUrl()}equipo/org/${org.id}/yo`, { headers: { Authorization: `Bearer ${tokenSesion}` }, credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo) return
        memoria.monitor = !!d?.monitor
        setMonitor(!!d?.monitor)
        if (!d) return
        // Los dos espacios (22/12/2026, en pruebas): lo decide el servidor. Se
        // recuerda para que la próxima vez la barra salga ya bien.
        ponerEspacios({ activo: isAdmin || !!d.espacios })
        try {
          if (d.espacios) localStorage.setItem('nawar.espacios.cuenta', String(session?.data?.user?.id || ''))
          else localStorage.removeItem('nawar.espacios.cuenta')
        } catch {}
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [autenticado, isStaff, org?.id, tokenSesion])
  const isAdmin = autenticado && !!puedeEntrarAlPanel
  // Un administrador tiene siempre el Panel: no hace falta esperar al servidor.
  const { activo: espaciosDeCuenta, espacio: espacioGuardado } = useEspacio()
  const conEspacios = isAdmin || espaciosDeCuenta
  const miId = String(session?.data?.user?.id || '')
  useEffect(() => {
    if (!miId) return
    let guardada = ''
    try {
      guardada = localStorage.getItem('nawar.espacios.cuenta') || ''
    } catch {}
    ponerEspacios({ activo: isAdmin || (isStaff && guardada === miId) })
  }, [miId, isStaff, isAdmin])
  // Tableros compartidos con esta persona (11/12/2026): a quien no es profe
  // (closer, alumno, monitor) le sale «Tableros» si alguien le compartió uno.
  const [tablerosMios, setTablerosMios] = useState(memoria.tableros || 0)
  useEffect(() => {
    if (!autenticado || isAdmin || (isStaff && !monitor) || !org?.id || !tokenSesion) return
    let vivo = true
    fetch(`${getAPIUrl()}produccion/org/${org.id}/compartidos-conmigo`, { headers: { Authorization: `Bearer ${tokenSesion}` }, credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        memoria.tableros = Number(d?.n) || 0
        if (vivo) setTablerosMios(memoria.tableros)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [autenticado, isAdmin, isStaff, monitor, org?.id, tokenSesion])
  const itemTablerosCompartidos = tablerosMios ? [{ key: 'tableros', href: '/tableros', label: 'Tableros', icon: <Kanban size={20} weight="fill" /> }] : []

  // El «1» junto a la clase con presentación o grabación nueva (01/12/2026).
  // Los mismos avisos que la campana (misma consulta, se comparte).
  const queryClient = useQueryClient()
  const avisosQ = useQuery<NotificationFeed>({
    queryKey: ['community', 'notifications'],
    queryFn: () => getNotifications(tokenSesion),
    enabled: autenticado && !!tokenSesion,
    staleTime: 20_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
  const novedades = novedadesPorClase(avisosQ.data?.items, pathname)
  // Al abrir una presentación o una grabación, la campana se pone al día
  // en unos segundos (el servidor ya sabe que la ha visto).
  useEffect(() => {
    if (!/\/(presentacion|grabacion)\//.test(pathname)) return
    const t = setTimeout(() => queryClient.invalidateQueries({ queryKey: ['community', 'notifications'] }), 4000)
    return () => clearTimeout(t)
  }, [pathname, queryClient])

  useEffect(() => setAbierta(false), [pathname])
  useSinDesplazar(abierta)
  // Dentro de la app (18/12/2026): pestañas abajo en vez del ☰ (OrgSidebar
  // pinta la barra; globals.css deja su hueco con `con-pestanas`).
  const enApp = useEsApp()
  const conPestanas = enApp && autenticado
  useEffect(() => {
    if (!conPestanas) return
    const html = document.documentElement
    html.classList.add('con-pestanas')
    return () => html.classList.remove('con-pestanas')
  }, [conPestanas])

  // Bloques plegados: abiertos de serie; cada uno decide y se recuerda en el navegador.
  const [plegados, setPlegados] = useState<string[]>([])
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem('nawar.barra.plegados') || '[]')
      if (Array.isArray(v)) setPlegados(v)
    } catch {}
  }, [])
  const plegar = (t: string) =>
    setPlegados((p) => {
      const n = p.includes(t) ? p.filter((x) => x !== t) : [...p, t]
      try {
        localStorage.setItem('nawar.barra.plegados', JSON.stringify(n))
      } catch {}
      return n
    })

  const ruta = (href: string) => getUriWithOrg(orgslug, href)
  const base = ruta('/').replace(/\/$/, '')
  const actual = pathname.replace(base, '') || '/'
  // La parte `?…` de la dirección (09/12/2026, el panel del monitor: tres
  // entradas en /equipo que se distinguen por `?vista=` y `?ver=`). La sala
  // avisa con `nawar-vista` al cambiar de pestaña.
  const [busqueda, setBusqueda] = useState('')
  useEffect(() => {
    const leer = () => setBusqueda(typeof window !== 'undefined' ? window.location.search : '')
    leer()
    let t = window.setTimeout(leer, 60)
    // Otra vez un momento después (23/12/2026: en Calendario seguía marcada
    // «Hoy»): el aviso puede llegar antes de que cambie la dirección.
    const alCambiar = () => {
      leer()
      window.clearTimeout(t)
      t = window.setTimeout(leer, 150)
    }
    window.addEventListener('nawar-vista', alCambiar)
    window.addEventListener('popstate', leer)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('nawar-vista', alCambiar)
      window.removeEventListener('popstate', leer)
    }
  }, [pathname])
  const activo = (it: Item) => {
    if (it.on !== undefined) return it.on
    if (it.fuera) return !it.href.includes('?') && pathname.includes(it.href)
    const h = it.href.split('#')[0].split('?')[0]
    if (h === '/') return actual === '/'
    const ok = it.exacta ? actual === h : actual === h || actual.startsWith(h + '/')
    if (!ok || !it.porQuery) return ok
    // Con `porQuery`, además los parámetros: los suyos tienen que estar y
    // los de otra entrada hermana, no.
    const pide = new URLSearchParams(it.href.split('?')[1] || '')
    const hay = new URLSearchParams(busqueda)
    for (const clave of ['vista', 'ver']) if ((pide.get(clave) || '') !== (hay.get(clave) || '')) return false
    return true
  }

  // Los dos espacios: cada página es de uno (lib/nawar/espacios.ts) y lo que
  // vale en los dos (Mensajes, una clase) se queda en el que estaba. Al entrar
  // en la escuela por el Inicio, el profe empieza en el Panel.
  const enrutador = useRouter()
  // Lo que dice la página gana a lo recordado (y así no parpadea al entrar).
  const espacio: Espacio = espacioDeRuta(actual) || espacioGuardado
  useEffect(() => {
    if (!conEspacios) return
    let guardado: string | null = null
    let primera = false
    try {
      guardado = localStorage.getItem('nawar.espacio')
      primera = !sessionStorage.getItem('nawar.espacio.entrada')
      sessionStorage.setItem('nawar.espacio.entrada', '1')
    } catch {}
    const deInicio = espacioAlEntrar(guardado, isStaff && !isAdmin)
    if (primera && actual === '/' && deInicio === 'trabajo') {
      ponerEspacios({ espacio: 'trabajo' })
      enrutador.replace(isAdmin ? '/dash' : ruta('/equipo'))
      return
    }
    // Al recargar en una página que vale en los dos (Mensajes), donde lo dejó.
    const e: Espacio = espacioDeRuta(actual) || memoria.espacio || (primera || guardado !== 'escuela' ? deInicio : 'escuela')
    memoria.espacio = e
    ponerEspacios({ espacio: e })
    try {
      localStorage.setItem('nawar.espacio', e)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conEspacios, actual, isAdmin])
  const enTrabajo = conEspacios && espacio === 'trabajo'
  // Las pestañas del Panel solo cambian el `?tab=` / `?vista=` de la misma
  // página y Next no avisa: se mira cada poco.
  useEffect(() => {
    if (!enTrabajo) return
    const t = window.setInterval(() => setBusqueda(window.location.search), 250)
    return () => window.clearInterval(t)
  }, [enTrabajo])

  const sinLeerDe = (uuid: string) => (sinLeer || []).find((r) => r.community_uuid === uuid)
  const tieneClases = (enDirecto || []).length > 0 || isStaff

  // Sin emojis de Apple en la barra (10/11/2026: "está como mix, deja solo los
  // nuestros"): cada canal lleva un icono de la escuela según su nombre.
  const iconoCanal = (texto: string) => <IconoCanal nombre={texto} />
  const itemCanal = (c: Community): Item => {
    const { text } = splitChannelEmoji(c.name)
    const u = sinLeerDe(c.community_uuid)
    return {
      key: c.community_uuid,
      href: `/community/${canalId(c.community_uuid)}`,
      label: text,
      icon: iconoCanal(text),
      badge: u?.unread || 0,
      alerta: (u?.mentions || 0) > 0,
    }
  }
  const canalesInicio = (canales || []).filter((c) => esCanalDeInicio(c.name)).sort((a, b) => ordenDeInicio(a.name) - ordenDeInicio(b.name))
  const canalesComunidad = (canales || []).filter((c) => !esCanalDeInicio(c.name))

  // La barra según quién entra (08/11/2026: «para admin, profe y closer
  // también debería ser más fácil»). Alumno: su camino. Profe: dar clase.
  // Closer: ventas. Administrador: organizar la escuela y todas las clases.
  const esProfe = autenticado && isStaff && !isAdmin
  const esCloser = autenticado && isCloser && !isAdmin && !isStaff
  const conEtiqueta = (c: { uuid: string; nombre: string }) => {
    const et = ajustesDirecto(org?.config?.config, c.uuid).etiqueta
    // «Clase semanal · rood»: entero no cabía en la barra.
    return et ? `${c.nombre} · ${et.replace(/^groep\s+/i, '')}` : c.nombre
  }
  // Dos clases con el mismo nombre en la barra (las dos «Conversatieles» de
  // Groep rood y blauw): un alumno nunca las ve a la vez, pero la cuenta de
  // auditoría (14/12/2026) las ve todas. Entonces llevan su grupo.
  const nombresRepetidos = new Set(
    (enDirecto || []).map((c) => c.nombre).filter((n, i, todos) => todos.indexOf(n) !== i),
  )
  const itemsClases: Item[] = (enDirecto || []).map((c) => ({
    key: `clase-${c.uuid}`,
    href: `/course/${String(c.uuid).replace(/^course_/, '')}`,
    label: isStaff || isAdmin || nombresRepetidos.has(c.nombre) ? conEtiqueta(c) : c.nombre,
    // Un icono por tipo de clase (10/11/2026: la Masterclass no lleva el del Spreken Club).
    icon:
      tipoDeClase(c.nombre) === 'masterclass' ? (
        <PresentationChart size={20} weight="fill" />
      ) : tipoDeClase(c.nombre) === 'conversacion' ? (
        <ChatsCircle size={20} weight="fill" />
      ) : (
        <ChalkboardTeacher size={20} weight="fill" />
      ),
    badge: novedades[claveClase(c.uuid)] || 0,
  }))
  const inicio: Bloque = { items: [{ key: 'inicio', href: '/', label: 'Inicio', icon: <House size={20} weight="fill" /> }] }
  const empieza: Bloque = {
    titulo: 'Empieza aquí',
    items: [
      { key: 'bienvenida', href: '/empieza-aqui', label: 'Bienvenida', icon: <Compass size={20} weight="fill" /> },
      ...canalesInicio.map(itemCanal),
      { key: 'recursos', href: '/recursos', label: 'Recursos', icon: <FolderSimple size={20} weight="fill" /> },
    ],
  }
  const comunidad: Bloque[] =
    canalesComunidad.length || falloCanales ? [{ titulo: 'Comunidad', items: canalesComunidad.map(itemCanal), fallo: falloCanales }] : []
  const puntosVisibles = !!usePuntos()
  // Lo nuevo al estilo Circle (04/12/2026, en pruebas): la Clasificación (el
  // podio) va arriba y en la barra lateral queda «Mis puntos» (tu nivel, cómo
  // sumar y el sorteo), en la misma página de siempre.
  const loNuevo = useLoNuevo()
  // El repaso diario (20/12/2026, en pruebas: administradores y la lista).
  const enPruebas = useEnPruebas()
  // El reto de la semana (23/12/2026, en pruebas): quién lo tiene lo dice el servidor.
  const accesoReto = useAccesoReto()
  // Las tareas semanales con rúbrica (24/12/2026): el equipo, cuando está
  // encendida; los administradores, siempre (para prepararla).
  const rubrica = useRubrica(isStaff)
  const itemTareasAlumnos: Item[] = rubrica?.puede?.preparar ? [{ key: 'tareas-alumnos', href: '/equipo/tareas', label: 'Tareas de los alumnos', icon: <NotePencil size={20} weight="fill" /> }] : []
  const itemReto: Item[] = accesoReto?.alumno ? [{ key: 'reto', href: '/reto', label: 'Tu reto', icon: <Microphone size={20} weight="fill" /> }] : []
  const itemRepaso: Item[] = enPruebas ? [{ key: 'repaso', href: '/repaso', label: 'Repaso diario', icon: <Lightning size={20} weight="fill" /> }] : []
  const verLogros = puntosVisibles
  const verFormacion: Item = { key: 'formacion', href: `/course/${FORMACION_UUID}`, label: 'Formación A0-A1', icon: <Books size={20} weight="fill" /> }

  // La barra ordenada por lo que hace el alumno (05/12/2026, en pruebas con
  // «lo nuevo»; usuario: "empieza aquí, Formación A0-A1 con Lecciones,
  // Masterclass y clases y Recursos; luego Comunidad; y debajo Mi espacio,
  // mis puntos, mis notas… y de última mensajes con el icono de chatear y
  // consultas"). Las clases en directo van DENTRO de la formación, debajo de
  // las lecciones grabadas: así no se entra solo a «Clases». El Calendario ya
  // está arriba.
  // En el móvil no hay barra de arriba: la Clasificación va aquí, debajo de
  // «Mis puntos» (06/12/2026). En el ordenador sigue arriba.
  const itemClasificacion: Item[] =
    loNuevo && verLogros ? [{ key: 'clasificacion', href: '/clasificacion', label: 'Clasificación', icon: <Ranking size={20} weight="fill" />, soloMovil: true }] : []
  const itemPuntos: Item[] = verLogros
    ? [{ key: 'logros', href: '/logros', label: 'Mis puntos', icon: <Trophy size={20} weight="fill" /> }, ...itemClasificacion]
    : []
  const formacionNueva: Bloque = {
    titulo: 'Formación A0-A1',
    fallo: falloClases,
    items: [
      { ...verFormacion, label: 'Lecciones' },
      ...itemReto,
      ...itemsClases,
      { key: 'recursos', href: '/recursos', label: 'Recursos', icon: <FolderSimple size={20} weight="fill" /> },
    ],
  }
  const empiezaNuevo: Bloque = { ...empieza, items: empieza.items.filter((i) => i.key !== 'recursos') }
  const barraNueva = (): Bloque[] => [
    inicio,
    empiezaNuevo,
    formacionNueva,
    ...comunidad,
    {
      titulo: 'Mi espacio',
      items: [
        ...itemRepaso,
        { key: 'progreso', href: '/ejercicios/progreso', label: 'Mi progreso', icon: <ChartLineUp size={20} weight="fill" /> },
          { key: 'palabras', href: '/mis-palabras', label: 'Mis palabras', icon: <Cards size={20} weight="fill" /> },
        ...itemPuntos,
        { key: 'notas', href: '/mis-notas', label: 'Mis notas', icon: <NotePencil size={20} weight="fill" /> },
        { key: 'mensajes', href: '/mensajes', label: 'Mensajes', icon: <ChatCircleDots size={20} weight="fill" /> },
        { key: 'consultas', href: '/consultas', label: 'Consultas', icon: <Question size={20} weight="fill" /> },
      ],
    },
  ]

  const barraAlumno = (): Bloque[] => loNuevo ? barraNueva() : barraVieja()
  const barraVieja = (): Bloque[] => [
      inicio,
      empieza,
      {
        titulo: 'Formación',
        items: [
          verFormacion,
          ...itemReto,
          { key: 'progreso', href: '/ejercicios/progreso', label: 'Mi progreso', icon: <ChartLineUp size={20} weight="fill" /> },
          { key: 'palabras', href: '/mis-palabras', label: 'Mis palabras', icon: <Cards size={20} weight="fill" /> },
          // Logros (29/11/2026): solo si el servidor dice que esta cuenta los ve (en pruebas).
          ...(verLogros ? [{ key: 'logros', href: '/logros', label: loNuevo ? 'Mis puntos' : 'Logros', icon: <Trophy size={20} weight="fill" /> }, ...itemClasificacion] : []),
          { key: 'notas', href: '/mis-notas', label: 'Mis notas', icon: <NotePencil size={20} weight="fill" /> },
        ],
      },
      ...(tieneClases || falloClases
        ? [
            {
              titulo: 'Mis clases',
              fallo: falloClases,
              items: [
                // La página de cada clase, a un clic (08/11: «es difícil llegar hasta ella»).
                ...itemsClases,
                // Una sola página por clase (08/11): «Esta semana», «Tareas» y
                // «Clases grabadas» ya están dentro de la página de cada clase.
                { key: 'calendario', href: '/calendario', label: 'Calendario', icon: <CalendarBlank size={20} weight="fill" /> },
              ] as Item[],
            },
          ]
        : []),
      ...comunidad,
      {
        titulo: 'Ayuda',
        items: [
          { key: 'consultas', href: '/consultas', label: 'Consultas', icon: <Question size={20} weight="fill" /> },
          { key: 'mensajes', href: '/mensajes', label: 'Mensajes', icon: <ChatCircleDots size={20} weight="fill" /> },
        ],
      },
  ]

  // ── El Panel (24/12/2026) ───────────────────────────────────────────────
  // Uno solo para todo el equipo: sus secciones y lo que ve cada uno están en
  // `lib/nawar/panel.ts`. Aquí, la barra (una fila por sección y los
  // favoritos); las páginas de cada sección son las pestañas de `TiraPanel`.
  const sinLeerChat = (sinLeer || []).reduce((t, r) => t + (r.equipo ? r.unread || 0 : 0), 0)
  const conTareas = !!rubrica?.puede?.preparar || isAdmin
  const conRetos = !!accesoReto?.equipo
  // El Panel nuevo (28/12/2026, en pruebas: administradores y la lista): las
  // secciones arriba y el lateral solo con las páginas de la abierta. Lo pintan
  // `PanelNuevo.tsx`. Se recuerda para no enseñar un instante la
  // barra de antes, y se puede volver a ella.
  const estadoNuevo = useLoNuevoEstado()
  const [recordado, setRecordado] = useState(!!memoria.nuevo)
  const [deAntes, setDeAntes] = useState(false)
  useEffect(() => {
    try {
      setDeAntes(localStorage.getItem('nawar.panel.antes') === 'si')
      setRecordado(!!miId && localStorage.getItem('nawar.panel.nuevo') === miId)
    } catch {}
  }, [miId])
  useEffect(() => {
    if (!estadoNuevo || !miId) return
    memoria.nuevo = !!estadoNuevo.pruebas
    try {
      if (estadoNuevo.pruebas) localStorage.setItem('nawar.panel.nuevo', miId)
      else localStorage.removeItem('nawar.panel.nuevo')
    } catch {}
  }, [estadoNuevo, miId])
  const puedeNuevo = conEspacios && (estadoNuevo ? !!estadoNuevo.pruebas : recordado)
  const panelNuevo = enTrabajo && puedeNuevo && !deAntes
  // Los dos diseños que está comparando (A y B).
  const [diseno, setDiseno] = useState<Diseno>('b')
  useEffect(() => setDiseno(disenoGuardado()), [])
  useIsomorphicLayoutEffect(() => {
    ponerPanelNuevo(panelNuevo ? diseno : '')
    return () => ponerPanelNuevo('')
  }, [panelNuevo, diseno])
  const cambiarPanel = (antes: boolean) => {
    setDeAntes(antes)
    try {
      localStorage.setItem('nawar.panel.antes', antes ? 'si' : 'no')
    } catch {}
  }
  const secciones = React.useMemo(
    () => (panelNuevo ? seccionesNuevas : seccionesDe)({ admin: isAdmin, monitor, tareas: conTareas, retos: conRetos, tableros: tablerosMios > 0 }),
    [panelNuevo, isAdmin, monitor, conTareas, conRetos, tablerosMios],
  )
  // El panel de /dash no lleva el nombre de la escuela en la dirección.
  const dir = (href: string) => (href.startsWith('/dash') ? href : ruta(href))
  const donde = enTrabajo ? dondeEstoy(secciones, actual, busqueda) : null
  const seccionActual = donde?.seccion.id || (enTrabajo ? seccionDeRuta(actual) : null)
  const { favoritos, alternar: alternarFavorito } = useFavoritos(secciones)
  // El administrador ve cada página en la barra, en bloques (`barraAdmin`); los
  // profes, una fila por sección y las páginas en pestañas arriba.
  const filasAdmin = React.useMemo(() => (isAdmin && !panelNuevo ? barraAdmin(secciones) : []), [isAdmin, panelNuevo, secciones])
  const filaActual = donde ? filasAdmin.flatMap((b) => b.filas).find((f) => f.pagina.id === donde.hoja.id || f.juntas.includes(donde.hoja.id)) : undefined
  const bloquesPanel = (): Bloque[] => {
    const marcados: Bloque[] = favoritos.length
      ? [
          {
            titulo: 'Favoritos',
            clave: 'panel:Favoritos',
            items: favoritos.map((f) => ({
              key: `fav-${f.hoja.href}`,
              href: f.hoja.href,
              label: nombreConSeccion(f),
              icon: <Star size={18} weight="fill" />,
              fuera: f.hoja.href.startsWith('/dash'),
              // Su fila ya sale encendida en su sitio: aquí no se repite.
              on: false,
              favorita: isAdmin ? f.hoja : undefined,
            })),
          },
        ]
      : []
    // En el móvil, el menú del Panel nuevo son las secciones; sus páginas, arriba.
    if (!isAdmin || panelNuevo) return [...barraPanel(), ...marcados]
    const [arribaDelTodo, ...resto] = filasAdmin.map((b) => ({
      titulo: b.titulo || undefined,
      clave: b.titulo ? `panel:${b.titulo}` : undefined,
      items: b.filas.map((f) => {
        const Icono = ICONO_PAGINA[f.pagina.id] || CaretRight
        return {
          key: `pg-${f.pagina.id}`,
          href: f.pagina.href,
          label: f.label,
          icon: <Icono size={18} weight="fill" />,
          fuera: f.pagina.href.startsWith('/dash'),
          badge: f.pagina.id === 'chat' ? sinLeerChat : 0,
          on: filaActual === f,
          favorita: f.pagina,
        }
      }),
    }))
    return arribaDelTodo ? [arribaDelTodo, ...marcados, ...resto] : []
  }
  const barraPanel = (): Bloque[] => [
    {
      items: secciones.map((x) => {
        const Icono = ICONO_SECCION[x.id]
        return {
          key: `panel-${x.id}`,
          href: x.paginas[0].href,
          label: x.label,
          icon: <Icono size={20} weight="fill" />,
          fuera: x.paginas[0].href.startsWith('/dash'),
          badge: x.id === 'equipo' ? sinLeerChat : 0,
          on: seccionActual === x.id,
        }
      }),
    },
  ]
  // Con tantas filas, la barra se queda donde estaba al pasar de /dash a la
  // escuela (son dos marcos y se vuelve a montar) y la página abierta siempre
  // está a la vista.
  const barraLarga = enTrabajo && isAdmin && !panelNuevo
  useEffect(() => {
    if (!barraLarga) return
    document.querySelectorAll<HTMLElement>('[data-barra]').forEach((el) => {
      if (memoria.desliza !== undefined && !el.scrollTop) el.scrollTop = memoria.desliza
      const fila = el.querySelector<HTMLElement>('[aria-current="page"]')
      if (!fila) return
      const caja = el.getBoundingClientRect()
      const r = fila.getBoundingClientRect()
      if (r.top < caja.top || r.bottom > caja.bottom) el.scrollTop += r.top - caja.top - caja.height / 2
    })
  }, [barraLarga, filaActual?.pagina.id, filasAdmin, abierta])
  // La Escuela del equipo: la barra del alumno, sin la bandeja de trabajo
  // (los mensajes y las consultas de los alumnos están en el Panel).
  const barraEscuela = (): Bloque[] =>
    barraAlumno()
      .map((b) => ({ ...b, items: b.items.filter((i) => i.key !== 'mensajes' && i.key !== 'consultas') }))
      .filter((b) => b.items.length || b.fallo)

  let bloques: Bloque[]
  if (conEspacios) {
    bloques = enTrabajo ? bloquesPanel() : barraEscuela()
  } else if (esProfe) {
    // Profes y monitores (08/11/2026, segunda vuelta: "quita que vean tantos
    // links en la barra, solo Sala de profesores y ahí dentro ya ir tocando").
    // Su Inicio ES la sala. El monitor (grupo «Monitores») solo la sala y
    // los mensajes: solo tiene el Spreekclub.
    const sala: Bloque = {
      items: [
        { key: 'inicio', href: '/', label: 'Sala de profesores', icon: <ChalkboardTeacher size={20} weight="fill" /> },
        // Los tableros de producción (19/11/2026): el profe ve y trabaja sus
        // tarjetas (entregables, enlaces). El monitor, no: solo el Spreekclub.
        ...(monitor ? [] : [{ key: 'tableros', href: '/tableros', label: 'Tableros', icon: <Kanban size={20} weight="fill" /> }, ...itemTareasAlumnos]),
      ],
    }
    const ayuda: Bloque = { titulo: 'Ayuda', items: [{ key: 'mensajes', href: '/mensajes', label: 'Mensajes', icon: <ChatCircleDots size={20} weight="fill" /> }] }
    // El monitor (10/11/2026, "no puede ver nada… no es así el monitor"):
    // como un profe, más su Spreekclub a la vista.
    const susClases: Bloque[] =
      monitor && (itemsClases.length || falloClases) ? [{ titulo: 'Mis clases', items: itemsClases, fallo: falloClases }] : []
    if (monitor) {
      // Logros (04/12/2026): el monitor también, si el servidor dice que los ve
      // (está en «Lo ven en pruebas»). Antes su barra no lo llevaba.
      bloques = [
        sala,
        ...susClases,
        // Las notas de seguimiento de cada alumno (06/12/2026: "que le salga en
        // la barra lateral Alumnos y vea lo de seguimientos"). Solo leerlas:
        // nada de la ficha general del alumno.
        // Su panel (09/12/2026, "un panel para el monitor: sala de profesores,
        // tareas y una página de alumnos con seguimiento, progreso y camino de
        // 16 semanas… nada que haga una acción con peso"): todo dentro de la
        // sala de profesores, solo para mirar (y sus notas de seguimiento).
        { titulo: 'Mi panel', items: [{ key: 'tareas-equipo', href: '/equipo?vista=tareas', label: 'Tareas', icon: <Kanban size={20} weight="fill" />, porQuery: true }, ...itemTablerosCompartidos] },
        {
          titulo: 'Alumnos',
          items: [
            ...itemTareasAlumnos,
            { key: 'seguimiento', href: '/equipo?vista=alumnos', label: 'Seguimiento', icon: <Student size={20} weight="fill" />, porQuery: true },
            { key: 'progreso-alumnos', href: '/equipo?vista=alumnos&ver=progreso', label: 'Progreso', icon: <ChartLineUp size={20} weight="fill" />, porQuery: true },
            { key: 'camino-alumnos', href: '/equipo?vista=alumnos&ver=camino', label: 'Camino de 16 semanas', icon: <Path size={20} weight="fill" />, porQuery: true },
          ],
        },
        { titulo: 'Formación', items: [verFormacion, ...(verLogros ? [{ key: 'logros', href: '/logros', label: loNuevo ? 'Mis puntos' : 'Logros', icon: <Trophy size={20} weight="fill" /> }, ...itemClasificacion] : [])] },
        ...comunidad,
        ayuda,
      ]
    } else {
      // El profe (16/11/2026, una profe: "lo prefiero como lo estaba viendo
      // antes… así veo quién hace clase cuándo y con qué material"): la barra
      // del alumno, con la sala de profesores como Inicio y sin Mi progreso ni
      // Mis notas. Todas las clases en directo, con su grupo (rood / blauw).
      const [, ...resto] = barraAlumno()
      bloques = [
        sala,
        ...resto.map((b) =>
          b.titulo === 'Formación'
            ? { ...b, items: b.items.filter((i) => i.key !== 'progreso' && i.key !== 'notas') }
            : b.titulo === 'Ayuda' || b.titulo === 'Mi espacio'
              ? {
                  ...b,
                  items: [
                    ...b.items.filter((i) => i.key !== 'consultas' && i.key !== 'progreso' && i.key !== 'notas'),
                    { key: 'responder', href: '/responder-consultas', label: 'Responder consultas', icon: <Question size={20} weight="fill" /> },
                  ],
                }
              : b
        ),
      ]
    }
  } else if (esCloser) {
    // El closer ve la escuela ENTERA como un alumno (11/11/2026, usuario:
    // "que los closers vean todo como un alumno, pero al inicio lo de Panel
    // para ir a su parte de matrículas"). Es la barra del alumno con «Panel»
    // justo debajo de Inicio; dentro del panel tiene Matrículas, Llamadas,
    // Contactos y lo demás.
    const [primero, ...resto] = barraAlumno()
    bloques = [
      primero,
      { items: [{ key: 'panel', href: '/dash', label: 'Panel', icon: <Gauge size={20} weight="fill" />, fuera: true }, ...itemTablerosCompartidos] },
      ...resto,
    ]
  } else {
    bloques = barraAlumno()
    if (itemTablerosCompartidos.length) bloques = [bloques[0], { items: itemTablerosCompartidos }, ...bloques.slice(1)]
  }

  // Las secciones de arriba: lo mismo que la barra, en grande.
  // En el Panel, sus secciones (son las pestañas de abajo de la app; en el
  // ordenador, arriba va el buscador).
  const DE_LA_APP = isAdmin ? ['inicio', 'ventas', 'alumnos', 'clases'] : ['inicio', 'alumnos', 'clases', 'equipo']
  const arriba: Item[] = enTrabajo ? secciones.filter((x) => DE_LA_APP.includes(x.id)).map((x) => ({ key: `panel-${x.id}`, href: x.paginas[0].href, label: x.label, on: seccionActual === x.id })) : [
    { key: 'inicio', href: '/', label: 'Inicio' },
    { key: 'formacion', href: `/course/${FORMACION_UUID}`, label: 'Formación' },
    ...(tieneClases ? [{ key: 'clases', href: itemsClases[0]?.href || '/clases', label: 'Clases' }] : []),
    { key: 'comunidad', href: '/communities', label: 'Comunidad' },
    { key: 'calendario', href: '/calendario', label: 'Calendario' },
    ...(loNuevo && puntosVisibles ? [{ key: 'clasificacion', href: '/clasificacion', label: 'Clasificación' }] : []),
  ]
  const arribaActivo = (it: Item) =>
    it.on !== undefined ? it.on :
    it.key === 'comunidad' ? actual.startsWith('/communit') : it.key === 'clases'
      ? actual.startsWith('/clases') || (enDirecto || []).some((c) => actual.startsWith(`/course/${String(c.uuid).replace(/^course_/, '')}`))
      : activo(it)

  // Las pestañas de abajo de la app (18/12/2026): las mismas secciones de
  // arriba (sin Calendario ni Clasificación, que van en «Más»).
  const ICONO_PESTANA: Record<string, React.ElementType> = {
    inicio: House,
    formacion: Books,
    clases: ChalkboardTeacher,
    comunidad: UsersThree,
    ...Object.fromEntries(Object.entries(ICONO_SECCION).map(([k, v]) => [`panel-${k}`, v])),
  }
  const hayComunidadNueva = (sinLeer || []).some((r) => (r.unread || 0) > 0 && !r.equipo)
  const hayClaseNueva = Object.values(novedades || {}).some((n) => Number(n) > 0)
  const pestanas: { key: string; href?: string; label: string; Icono: React.ElementType; on: boolean; punto?: boolean }[] = [
    ...arriba
      .filter((it) => ICONO_PESTANA[it.key])
      .map((it) => ({
        key: it.key,
        // Con varias clases, la pestaña «Clases» de la app abre la lista para
        // elegir (19/12/2026); con una, va directa a ella.
        // Siempre la lista salvo con UNA sola clase ya cargada (19/12/2026:
        // «a veces me deja elegir y otras me abre la de conversación»).
        href: it.key === 'clases' && itemsClases.length !== 1 ? '/clases' : it.href,
        label: esProfe && !conEspacios && it.key === 'inicio' ? 'Sala' : it.label,
        Icono: ICONO_PESTANA[it.key],
        on: !abierta && arribaActivo(it),
        punto: it.key === 'comunidad' ? hayComunidadNueva : it.key === 'clases' ? hayClaseNueva : it.key === 'panel-equipo' ? sinLeerChat > 0 : false,
      })),
    { key: 'mas', label: 'Más', Icono: List, on: abierta },
  ]
  const pestanasNav = pestanas.filter((p) => p.href)
  // Al tocar una pestaña, la burbuja va YA a ella (18/12/2026): esperar a que
  // cargue la página nueva para moverla se sentía de web. Se suelta en cuanto
  // cambia la ruta (o a los 4 s, si la navegación no llega).
  const [tocada, setTocada] = useState<string | null>(null)
  useEffect(() => setTocada(null), [actual, busqueda])
  useEffect(() => {
    if (!tocada) return
    const t = window.setTimeout(() => setTocada(null), 4000)
    return () => window.clearTimeout(t)
  }, [tocada])
  // Cada pestaña vuelve a donde se quedó (19/12/2026): antes de cualquier
  // navegación se apunta la posición de la página que se deja, y al volver
  // tocando su pestaña se pone otra vez, en cuanto la página es lo bastante
  // larga (lib/nawar/scrollPestanas.ts).
  const actualRef = React.useRef(actual)
  actualRef.current = actual
  const restaurar = React.useRef<string | null>(null)
  useEffect(() => {
    if (!conPestanas) return
    const alTocar = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank') return
      try {
        const u = new URL(a.href, window.location.href)
        if (u.origin !== window.location.origin) return
      } catch {
        return
      }
      guardarPosicion(actualRef.current, window.scrollY)
    }
    document.addEventListener('click', alTocar, true)
    return () => document.removeEventListener('click', alTocar, true)
  }, [conPestanas])
  useEffect(() => {
    const destino = restaurar.current
    if (!destino || limpiarRuta(destino) !== limpiarRuta(actual)) return
    restaurar.current = null
    const objetivo = posicionDe(actual)
    if (objetivo <= 0) return
    const fin = Date.now() + 3000
    let bien = 0
    let raf = 0
    const paso = () => {
      const y = destinoSiCabe(objetivo, document.documentElement.scrollHeight, window.innerHeight)
      if (y !== null) {
        if (Math.abs(window.scrollY - y) > 4) {
          window.scrollTo(0, y)
          bien = 0
        } else if (++bien >= 4) return
      }
      if (Date.now() < fin) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    // Si la persona mueve la página mientras tanto, se deja de insistir.
    const parar = () => cancelAnimationFrame(raf)
    window.addEventListener('touchstart', parar, { once: true, passive: true })
    window.addEventListener('wheel', parar, { once: true, passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('touchstart', parar)
      window.removeEventListener('wheel', parar)
    }
  }, [actual])

  const iReal = pestanasNav.findIndex((p) => p.on)
  const iTocada = tocada ? pestanasNav.findIndex((p) => p.key === tocada) : -1
  const iPestana = iTocada >= 0 ? iTocada : iReal

  // La flecha para volver (18/12/2026): en la app, fuera de las páginas de las
  // pestañas, la cabecera lleva «‹» y el título de la página, como en las apps
  // del iPhone (lib/nawar/cabeceraApp.ts). Vuelve a la página de antes si se
  // llegó navegando por la app; si se entró desde un aviso o un enlace, a la
  // de arriba de esta.
  const router = useRouter()
  const raices = [
    '/',
    '/clases',
    '/communities',
    '/equipo',
    // Las páginas con pestañas arriba son raíces; un chat abierto, no.
    ...(enTrabajo ? secciones.flatMap(hojas).map((h) => h.href).filter((h) => h !== '/mensajes' && h !== '/equipo/chat') : []),
    ...arriba.map((it) => it.href),
    ...(enDirecto || []).map((c: any) => `/course/${String(c.uuid).replace(/^course_/, '')}`),
  ]
  const conFlecha = conPestanas && !esRaiz(actual, raices)
  const [tituloPagina, setTituloPagina] = useState('')
  useEffect(() => {
    if (!conFlecha) return
    // En la comunidad el título del navegador va por detrás (al entrar a una
    // publicación decía un segundo su título entero y luego el canal, y en un
    // canal salía «Community»): ahí manda lo que pone la propia página.
    const enComunidad = /\/community\//.test(actual)
    const leer = () =>
      setTituloPagina(
        (window as any).__nawarTituloApp ||
          (enComunidad ? '' : tituloLimpio(document.title, org?.name || '', actual)),
      )
    leer()
    const t = window.setTimeout(leer, 500)
    const mo = new MutationObserver(leer)
    mo.observe(document.head, { childList: true, subtree: true, characterData: true })
    window.addEventListener('nawar-titulo-app', leer)
    return () => {
      window.clearTimeout(t)
      mo.disconnect()
      window.removeEventListener('nawar-titulo-app', leer)
    }
  }, [conFlecha, actual, org?.name])
  // Título grande como en el iPhone (19/12/2026): si la página ya lleva su
  // título grande arriba («Mis mensajes», «Consultas»), el de la cabecera no
  // se repite; sale cuando ese título se va por debajo de la cabecera, y
  // entonces dice lo mismo que él.
  const [conTituloGrande, setConTituloGrande] = useState(false)
  const [tituloGrandeVisto, setTituloGrandeVisto] = useState(true)
  const [textoTituloGrande, setTextoTituloGrande] = useState('')
  useEffect(() => {
    setConTituloGrande(false)
    setTituloGrandeVisto(true)
    setTextoTituloGrande('')
    if (!conFlecha) return
    let io: IntersectionObserver | null = null
    let visto: Element | null = null
    const buscar = () => {
      // Una página que pone su propio título (una conversación abierta en
      // Mensajes, un canal) lo enseña siempre arriba.
      if ((window as any).__nawarTituloApp) {
        io?.disconnect()
        visto = null
        setConTituloGrande(false)
        return
      }
      const h1 = Array.from(document.querySelectorAll('h1')).find((h) => {
        if (h.closest('.cabecera-app') || !(h as HTMLElement).offsetParent) return false
        const top = h.getBoundingClientRect().top + window.scrollY
        return top < 520 && (h.textContent || '').trim().length > 1
      })
      if (!h1 || h1 === visto) return
      visto = h1
      io?.disconnect()
      setConTituloGrande(true)
      setTextoTituloGrande((h1.textContent || '').trim())
      const cab = document.querySelector('.cabecera-app') as HTMLElement | null
      const alto = cab ? cab.getBoundingClientRect().bottom : 56
      io = new IntersectionObserver(
        ([e]) => setTituloGrandeVisto(e.isIntersecting),
        { rootMargin: `-${Math.round(alto)}px 0px 0px 0px` },
      )
      io.observe(h1)
    }
    const tiempos = [0, 300, 900, 1800, 3500].map((ms) => window.setTimeout(buscar, ms))
    const otraVez = () => {
      visto = null
      buscar()
    }
    window.addEventListener('nawar-titulo-app', otraVez)
    return () => {
      tiempos.forEach((t) => window.clearTimeout(t))
      window.removeEventListener('nawar-titulo-app', otraVez)
      io?.disconnect()
    }
  }, [conFlecha, actual])
  // Al bajar, la cabecera de la app se vuelve de cristal (19/12/2026).
  useEffect(() => {
    if (!conPestanas) return
    const html = document.documentElement
    const mirar = () => html.classList.toggle('desplazado', window.scrollY > 6)
    mirar()
    window.addEventListener('scroll', mirar, { passive: true })
    return () => {
      window.removeEventListener('scroll', mirar)
      html.classList.remove('desplazado')
    }
  }, [conPestanas, actual])
  const pasos = React.useRef(-1)
  useEffect(() => {
    pasos.current += 1
  }, [pathname])
  const volver = () => {
    vibrar()
    // Un paso dentro de la misma página (una conversación abierta en
    // Mensajes): se deshace ese paso, sin salir de la página.
    if (window.history.state?.nawarAtras) {
      window.history.back()
      return
    }
    if (pasos.current > 0 && window.history.length > 1) {
      pasos.current = Math.max(-1, pasos.current - 2)
      router.back()
    } else {
      router.push(ruta(padre(actual)))
    }
  }

  // Dos estilos de barra para comparar en la escuela de pruebas (08/11/2026):
  //  - «azul»: la de la escuela de siempre (fondo de marca, letra blanca), de
  //    arriba abajo, con la franja de arriba en blanco a su lado.
  //  - «blanca»: blanca, con toques del azul (lo elegido con el fondo de marca,
  //    iconos y títulos en azul) y la franja de arriba azul.
  // Lo elige cada uno en su menú de perfil (arriba a la derecha, «Barra
  // lateral»), o con ?barra=azul|blanca. Se guarda en ese navegador.
  const [estilo, setEstilo] = useState<'azul' | 'blanca'>(memoria.estilo || 'azul')
  useEffect(() => {
    const leer = () => {
      try {
        const q = new URLSearchParams(window.location.search).get('barra')
        const v = q === 'azul' || q === 'blanca' ? q : localStorage.getItem('nawar.barra.estilo')
        if (v === 'azul' || v === 'blanca') setEstilo(v)
        if (q === 'azul' || q === 'blanca') localStorage.setItem('nawar.barra.estilo', q)
      } catch {}
    }
    leer()
    const alCambiar = (e: Event) => {
      const v = (e as CustomEvent).detail
      if (v === 'azul' || v === 'blanca') setEstilo(v)
    }
    window.addEventListener('nawar-barra', alCambiar)
    return () => window.removeEventListener('nawar-barra', alCambiar)
  }, [])
  const azul = estilo === 'azul'
  useEffect(() => {
    memoria.estilo = estilo
  }, [estilo])
  // La hora y la batería, del color que toca según lo que tienen debajo: con
  // la barra azul, la franja de arriba del móvil es blanca (y el menú abierto,
  // azul); con la blanca, al revés.
  useEffect(() => {
    // Con las pestañas, la cabecera de la app es siempre clara (19/12/2026).
    if (enApp) barraEstado(conPestanas ? true : abierta ? !azul : azul)
  }, [enApp, azul, abierta, conPestanas])
  // Un clic para cambiar el color de la barra (arriba, al lado de los avisos).
  const cambiarColor = () => {
    const v = azul ? 'blanca' : 'azul'
    setEstilo(v)
    try {
      localStorage.setItem('nawar.barra.estilo', v)
    } catch {}
  }

  // Cerrar la barra en el ordenador (como en la escuela de antes). Se recuerda.
  const [cerrada, setCerrada] = useState(!!memoria.cerrada)
  useEffect(() => {
    memoria.cerrada = cerrada
  }, [cerrada])
  useEffect(() => {
    try {
      setCerrada(localStorage.getItem('nawar.barra.cerrada') === 'si')
    } catch {}
  }, [])
  const alternarBarra = () =>
    setCerrada((c) => {
      try {
        localStorage.setItem('nawar.barra.cerrada', c ? 'no' : 'si')
      } catch {}
      return !c
    })
  const BotonBarra = ({ claro }: { claro: boolean }) => (
    <button
      type="button"
      onClick={alternarBarra}
      aria-label={cerrada ? 'Abrir la barra lateral' : 'Cerrar la barra lateral'}
      title={cerrada ? 'Abrir la barra lateral' : 'Cerrar la barra lateral'}
      className={`p-2 rounded-lg shrink-0 transition-colors ${claro ? 'text-[#5B6382] hover:text-[#0B1033]' : 'text-white/85 hover:text-white'}`}
    >
      <SidebarSimple size={20} weight="fill" />
    </button>
  )
  const BotonColor = ({ claro }: { claro: boolean }) => (
    <button
      type="button"
      onClick={cambiarColor}
      data-visita="color"
      aria-label="Cambiar el color de la barra"
      title={azul ? 'Barra blanca' : 'Barra azul'}
      className={`p-2 rounded-lg shrink-0 transition-colors ${claro ? 'text-[#5B6382] hover:text-[#0B1033]' : 'text-white/85 hover:text-white'}`}
    >
      <CircleHalf size={20} weight="fill" />
    </button>
  )

  const filaCls = (on: boolean) =>
    azul
      ? `group flex items-center gap-3 h-10 px-3 rounded-lg text-[15px] transition-colors ${on ? 'text-white font-semibold' : 'text-white/95 hover:text-white font-medium'}`
      : `group flex items-center gap-3 h-10 px-3 rounded-lg text-[15px] transition-colors ${on ? 'text-white font-semibold' : 'text-[#2B3150] hover:text-[#0b2da0] font-medium'}`
  const filaStyle = (on: boolean): React.CSSProperties | undefined =>
    on ? (azul ? { backgroundColor: ACTIVO_SOBRE_MARCA } : { ...FONDO_MARCA }) : undefined
  const iconoCls = (on: boolean) =>
    `w-5 shrink-0 flex justify-center ${on ? 'text-white' : azul ? 'text-white' : 'text-[#0b2da0]'}`
  const tituloCls = azul
    ? 'group w-full flex items-center justify-between px-3 pb-2 text-[13px] font-semibold uppercase tracking-[0.1em] text-white/95 hover:text-white'
    : 'group w-full flex items-center justify-between px-3 pb-2 text-[13px] font-semibold uppercase tracking-[0.1em] text-[#0b2da0]/80 hover:text-[#0b2da0]'

  const Fila = ({ it }: { it: Item }) => {
    const on = activo(it)
    const marcada = it.favorita ? favoritos.some((f) => f.hoja.href === it.favorita!.href) : false
    return (
      <Link
        href={it.fuera ? it.href : ruta(it.href)}
        aria-current={on ? 'page' : undefined}
        className={`${filaCls(on)}${it.soloMovil ? ' md:hidden' : ''}${it.favorita ? ' !h-[34px] !text-[14.5px]' : ''}`}
        style={filaStyle(on)}
        data-visita={it.key}
      >
        <span className={iconoCls(on)}>{it.emoji ? <span className="text-[16px] leading-none">{it.emoji}</span> : it.icon}</span>
        <span className="truncate flex-1">{it.label}</span>
        {it.badge ? (
          <span
            className={`shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${
              it.alerta ? 'bg-rose-500 text-white' : on ? 'bg-white/25 text-white' : azul ? 'bg-[#4da3ff] text-[#0a1656]' : 'bg-[#E6ECFA] text-[#0b2da0]'
            }`}
          >
            <i className="cifra-centrada">{it.badge > 99 ? '99+' : it.badge}</i>
          </span>
        ) : null}
        {it.favorita ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              alternarFavorito(it.favorita!)
            }}
            aria-pressed={marcada}
            aria-label={marcada ? `Quitar ${it.label} de favoritos` : `Poner ${it.label} en favoritos`}
            title={marcada ? 'Quitar de favoritos' : 'Poner en favoritos: sale arriba del todo'}
            className="shrink-0 max-md:hidden opacity-0 group-hover:opacity-70 hover:!opacity-100 focus-visible:opacity-100"
          >
            <Star size={15} weight={marcada ? 'fill' : 'regular'} />
          </button>
        ) : null}
      </Link>
    )
  }

  // El botón de los dos espacios (22/12/2026). En el otro espacio, cuántos
  // avisos nuevos hay allí.
  const nuevosEn = (e: Espacio) => (avisosQ.data?.items || []).filter((n) => n.is_new && !!n.trabajo === (e === 'trabajo')).length
  const CambiarEspacio = ({ sobreAzul = false }: { sobreAzul?: boolean }) =>
    conEspacios ? (
      <div role="group" aria-label="Panel o Escuela" className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${sobreAzul ? 'bg-white/[0.14]' : 'bg-[#0B1033]/[0.07]'}`}>
        {(['trabajo', 'escuela'] as const).map((e) => {
          const on = espacio === e
          const n = on ? 0 : nuevosEn(e)
          return (
            <Link
              key={e}
              href={dir(inicioDe(e, isAdmin))}
              onClick={() => {
                vibrar()
                memoria.espacio = e
                ponerEspacios({ espacio: e })
              }}
              aria-current={on ? 'true' : undefined}
              className={`h-9 px-3 rounded-[9px] flex items-center justify-center gap-1.5 text-[14px] font-semibold transition-colors ${
                on ? 'bg-white text-[#0b2da0]' : sobreAzul ? 'text-white/85 hover:text-white' : 'text-[#5B6382] hover:text-[#0B1033]'
              }`}
            >
              {e === 'trabajo' ? 'Panel' : 'Escuela'}
              {n ? (
                <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-bold flex items-center justify-center ${sobreAzul ? 'bg-[#4da3ff] text-[#0a1656]' : 'bg-[#0b2da0] text-white'}`}>
                  <i className="cifra-centrada">{n > 9 ? '9+' : n}</i>
                </span>
              ) : null}
            </Link>
          )
        })}
      </div>
    ) : null

  const Barra = ({ conLogo = false }: { conLogo?: boolean }) => (
    <div className="flex flex-col h-full">
      {conLogo ? (
        <div className="h-16 shrink-0 flex items-center justify-between pl-3.5 pr-2">
          <Link href={ruta('/')} className="flex items-center h-[29px]">
            <img src={logoSobreAzul} alt="" onError={sinRomper} className="h-full w-auto" />
          </Link>
          <BotonBarra claro={false} />
        </div>
      ) : null}
      {conEspacios ? <div className={`shrink-0 px-3 ${conLogo ? 'pt-1' : 'pt-4'}`}>{CambiarEspacio({ sobreAzul: azul })}</div> : null}
      {enTrabajo && !conLogo ? <div className="md:hidden shrink-0 px-3 pt-3"><BuscadorPanel secciones={secciones} dir={dir} enMenu sobreAzul={azul} /></div> : null}
      <nav
        data-barra={enTrabajo ? '' : undefined}
        onScroll={barraLarga ? (e) => (memoria.desliza = e.currentTarget.scrollTop) : undefined}
        className={`${azul ? 'lh-scroll-light' : ''} flex-1 overflow-y-auto px-3 ${conLogo && !conEspacios ? 'pt-2' : 'pt-5'} pb-5 ${barraLarga ? 'space-y-5' : 'space-y-6'}`}
        // Al bajar, lo que pasa por debajo de «Panel / Escuela» se desvanece en vez
        // de quedar cortado por la mitad.
        style={{ maskImage: 'linear-gradient(to bottom, transparent, #000 18px)', WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000 18px)' }}
      >
        {bloques.map((b, i) => {
          const clave = b.clave || b.titulo || ''
          const cerrado = !!b.titulo && plegados.includes(clave) && !b.items.some(activo)
          return (
            <div key={b.titulo || i} data-visita={b.titulo && !b.clave ? claveDeBloque(b.titulo) : undefined}>
              {b.titulo ? (
                <button type="button" onClick={() => plegar(clave)} aria-expanded={!cerrado} className={tituloCls}>
                  <span>{b.titulo}</span>
                  <CaretDown size={13} weight="bold" className={`transition-transform ${cerrado ? '-rotate-90' : ''} opacity-70 group-hover:opacity-100`} />
                </button>
              ) : null}
              {!cerrado && (
                <div className="space-y-0.5">
                  {b.items.map((it) => (
                    <Fila key={it.key} it={it} />
                  ))}
                  {b.fallo ? (
                    <p className={`px-3 py-1.5 text-[13px] ${azul ? 'text-white/80' : 'text-[#5B6382]'}`}>
                      No se han podido cargar ·{' '}
                      <button
                        type="button"
                        onClick={b.fallo}
                        className={`font-semibold underline-offset-2 hover:underline ${azul ? 'text-white' : 'text-[#0b2da0]'}`}
                      >
                        Reintentar
                      </button>
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          )
        })}
        {enTrabajo && puedeNuevo && deAntes ? (
          <button type="button" onClick={() => cambiarPanel(false)} className={`px-3 text-left text-[14px] font-semibold ${azul ? 'text-white' : 'text-[#0b2da0]'}`}>
            Probar el Panel nuevo
          </button>
        ) : null}
      </nav>
    </div>
  )

  // El menú «Más» de la app (18/12/2026, noche): las mismas secciones de la
  // barra, pero como las listas de Ajustes del iPhone (grupos blancos con las
  // esquinas redondeadas, filas con su raya fina y la flecha a la derecha). Se
  // desplaza solo esta lista; la hoja se arrastra desde el asa.
  // «Tu cuenta», al final (24/12/2026): Apple pide que la privacidad y borrar la
  // cuenta se encuentren sin buscar. Antes solo estaban tocando la foto.
  const cuentaApp: Bloque[] = [
    {
      titulo: 'Tu cuenta',
      items: [
        { key: 'cuenta', href: '/account/general', label: 'Mi cuenta', icon: <UserCircle size={20} weight="fill" /> },
        { key: 'privacidad', href: '/auth/privacidad', label: 'Privacidad', icon: <ShieldCheck size={20} weight="fill" /> },
        { key: 'condiciones', href: '/auth/condiciones', label: 'Condiciones de uso', icon: <FileText size={20} weight="fill" /> },
      ],
    },
  ]
  const ListaApp = () => (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-2" style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y', paddingBottom: 'calc(1.75rem + var(--sa-bottom, 0px))' }}>
      {CambiarEspacio({})}
      {enTrabajo ? <div className="mt-3"><BuscadorPanel secciones={secciones} dir={dir} enMenu /></div> : null}
      {[...bloques, ...cuentaApp].map((b, i) => {
        const clave = b.clave || b.titulo || ''
          const cerrado = !!b.titulo && plegados.includes(clave) && !b.items.some(activo)
        if (!b.items.length && !b.fallo) return null
        return (
          <section key={b.titulo || i} className="mt-5 first:mt-2">
            {b.titulo ? (
              <button
                type="button"
                onClick={() => plegar(clave)}
                aria-expanded={!cerrado}
                className="w-full flex items-center justify-between px-4 pb-1.5 text-[13px] font-semibold text-[#6D7390]"
              >
                <span>{b.titulo}</span>
                <CaretDown size={12} weight="bold" className={`transition-transform ${cerrado ? '-rotate-90' : ''}`} />
              </button>
            ) : null}
            {!cerrado ? (
              <div className="bg-white rounded-[18px] overflow-hidden shadow-[0_0_0_0.5px_rgba(16,24,64,0.06)]">
                {b.items.map((it, j) => {
                  const on = activo(it)
                  return (
                    <Link
                      key={it.key}
                      href={it.fuera ? it.href : ruta(it.href)}
                      onClick={() => vibrar()}
                      className={`flex items-center gap-3.5 pl-4 min-h-[50px]${it.soloMovil ? ' md:hidden' : ''}`}
                    >
                      <span className="w-6 shrink-0 flex justify-center text-[#0b2da0] text-[20px]">
                        {it.emoji ? <span className="text-[18px] leading-none">{it.emoji}</span> : it.icon}
                      </span>
                      <span className={`flex-1 min-w-0 flex items-center gap-2 pr-4 self-stretch ${j ? 'border-t border-[#E9EBF2]' : ''}`}>
                        <span className={`flex-1 truncate text-[16px] ${on ? 'font-semibold text-[#0b2da0]' : 'text-[#0B1033]'}`}>{it.label}</span>
                        {it.badge ? (
                          <span className={`shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-[11.5px] font-bold flex items-center justify-center ${it.alerta ? 'bg-[#E5484D] text-white' : 'bg-[#0b2da0] text-white'}`}>
                            <i className="cifra-centrada">{it.badge > 99 ? '99+' : it.badge}</i>
                          </span>
                        ) : null}
                        <CaretRight size={14} weight="bold" className="shrink-0 text-[#C4C8D6]" />
                      </span>
                    </Link>
                  )
                })}
                {b.fallo ? (
                  <button type="button" onClick={b.fallo} className="w-full text-left px-4 min-h-[50px] text-[15px] text-[#0b2da0]">
                    No se han podido cargar · Reintentar
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>
        )
      })}
    </div>
  )

  // El logo, según el fondo donde va (lib/brand.ts): con la barra azul, la
  // franja de arriba es blanca, y al revés.
  const logoSobreAzul = logoEscuela(org, 'oscuro')
  const logoSobreBlanco = logoEscuela(org, 'claro')
  // Si no carga, el hueco (nunca el icono roto).
  const sinRomper = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.visibility = 'hidden'
  }

  const enlacesArriba = (claro: boolean) =>
    arriba.map((it) => {
      const on = arribaActivo(it)
      return (
        <Link
          key={it.key}
          data-visita={`top-${it.key}`}
          href={ruta(it.href)}
          className={`h-9 px-4 rounded-lg text-[14px] font-semibold flex items-center transition-colors ${
            claro
              ? on
                ? 'bg-[#EAF0FE] text-[#0b2da0]'
                : 'text-[#3B4262] hover:text-[#0B1033]'
              : on
                ? 'bg-white text-[#0b2da0]'
                : 'text-white/90 hover:text-white'
          }`}
        >
          {it.label}
        </Link>
      )
    })

  // Lo que comparten los dos diseños del Panel nuevo.
  const seccionNueva = secciones.find((x) => x.id === seccionActual) || secciones[0]
  const conLateral = useConLateral(seccionNueva, cerrada)
  const marcoNuevo = {
    secciones,
    actual: seccionActual,
    dir,
    inicio: dir(secciones[0].paginas[0].href),
    escuela: {
      href: dir(inicioDe('escuela', isAdmin)),
      nuevos: nuevosEn('escuela'),
      onClick: () => {
        memoria.espacio = 'escuela'
        ponerEspacios({ espacio: 'escuela' })
      },
    },
    sinLeerChat,
    cerrada,
    onBarra: alternarBarra,
  }

  // Las pestañas de la sección, en el hueco que deja cada marco (la escuela y
  // /dash) encima de la página.
  const [hueco, setHueco] = useState<HTMLElement | null>(null)
  useEffect(() => setHueco(document.getElementById('tira-panel')), [])

  return (
    <>
      {hueco && donde && hojas(donde.seccion).length > 1
        ? createPortal(
            <TiraPanel
              donde={donde}
              dir={dir}
              avisos={{ chat: sinLeerChat }}
              favorita={favoritos.some((f) => f.hoja.href === donde.hoja.href)}
              onFavorita={() => alternarFavorito(donde.hoja)}
              enLaBarra={panelNuevo ? { juntas: !!donde.pagina.sub } : isAdmin ? { juntas: !!filaActual?.juntas.length } : null}
              soloEscritorio={/^\/(mensajes|equipo\/chat)(\/|$)/.test(actual)}
            />,
            hueco,
          )
        : null}
      {/* Mirando la escuela como un alumno (08/11): para volver a tu cuenta. */}
      <FranjaVerComo />
      {/* «+5 puntos» (02/12): al ganar puntos, a quien los ve. */}
      {autenticado ? <PuntosGanados /> : null}
      <IndicadorSonando />
      <SinConexion />
      {/* Visita guiada (09/11): sola una vez a cada alumno, al entrar al Inicio. */}
      <VisitaGuiada
        clases={(enDirecto || []).map((c: any) => ({ uuid: c.uuid, nombre: c.nombre }))}
        esAlumno={autenticado && !isStaff && !isAdmin && !isCloser}
        enInicio={actual === '/'}
        onMenu={setAbierta}
      />
      {/* Franja de arriba en el móvil (08/11: con el botón de color, como en el
          ordenador): con la barra azul, la franja blanca; con la blanca, azul. */}
      <header
        className={
          conPestanas
            ? 'cabecera-app cabecera-nueva-app md:hidden fixed top-0 inset-x-0 h-14 flex items-center gap-3 px-3'
            : `cabecera-app md:hidden fixed top-0 inset-x-0 h-14 flex items-center gap-3 px-3 ${azul ? 'bg-white border-b border-[#E6EAF3]' : ''}`
        }
        style={azul || conPestanas ? { zIndex: 'var(--z-nav)' } : { ...FONDO_MARCA, zIndex: 'var(--z-nav)' }}
      >
        {conFlecha ? (
          <>
            {/* Como Circle (19/12/2026): el botón de volver es un círculo de
                cristal y el título va en el centro. */}
            <button
              type="button"
              onClick={volver}
              aria-label="Volver"
              className="relative z-10 w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-[#0B1033] boton-redondo-app active:scale-[0.92] transition-transform"
            >
              <CaretLeft size={22} weight="bold" />
            </button>
            <h1
              className="letra-titulo-app absolute inset-x-[104px] text-center truncate text-[17px] text-[#0B1033] transition-[opacity,transform] duration-200"
              style={{
                top: 'var(--sa-top, 0px)',
                lineHeight: '3.5rem',
                opacity: conTituloGrande && tituloGrandeVisto ? 0 : 1,
                transform: conTituloGrande && tituloGrandeVisto ? 'translateY(4px)' : 'none',
              }}
            >
              {conTituloGrande && textoTituloGrande ? textoTituloGrande : tituloPagina}
            </h1>
            <div className="capsula-acciones-app iconos-grandes-app relative z-10 ml-auto flex items-center h-11 px-1.5 rounded-full shrink-0 boton-redondo-app">
              {/* Una página puede poner aquí sus botones (el canal: buscar y
                  «⋯»), con un portal; entonces Mensajes y la campana se
                  esconden y no queda una segunda cabecera debajo. */}
              <div id="acciones-cabecera-app" className="contents" />
              <span className="iconos-generales-app flex items-center gap-1">
                <MessagesBell orgslug={orgslug} claro />
                <NotificationsBell orgslug={orgslug} claro />
              </span>
            </div>
          </>
        ) : conPestanas ? (
          <>
            {/* La cabecera de las pestañas en la app (19/12/2026, «como
                Circle»): del color de la página y sin raya; al bajar se vuelve
                de cristal y el logo deja sitio al nombre de la sección. */}
            <Link href={ruta('/')} className="relative flex items-center h-[26px] shrink-0 logo-cabecera-app">
              <img src={logoSobreBlanco} alt="" onError={sinRomper} className="h-full w-auto" />
            </Link>
            <span className="titulo-cabecera-app letra-titulo-app absolute left-4 text-[17px] text-[#0B1033] truncate max-w-[45%]" style={{ top: 'var(--sa-top, 0px)', lineHeight: '3.5rem' }}>
              {pestanasNav.find((p) => p.on)?.label || ''}
            </span>
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <div className="iconos-grandes-app flex items-center gap-1 h-11 px-1.5 rounded-full boton-redondo-app">
                <GuardadoBell orgslug={orgslug} claro />
                <MessagesBell orgslug={orgslug} claro />
                <NotificationsBell orgslug={orgslug} claro />
              </div>
              <MenuPerfil claro />
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => setAbierta(true)}
              data-visita="menu"
              aria-label="Menú"
              className={`p-1.5 -ml-1 rounded-lg ${azul ? 'text-[#3B4262] hover:text-[#0B1033]' : 'text-white/85 hover:text-white'}`}
            >
              <List size={22} weight="bold" />
            </button>
            <Link href={ruta('/')} className="flex items-center h-6 min-[390px]:h-[26px] shrink-0">
              <img src={azul ? logoSobreBlanco : logoSobreAzul} alt="" onError={sinRomper} className="h-full w-auto" />
            </Link>
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-0.5">
                <BotonColor claro={azul} />
                <GuardadoBell orgslug={orgslug} claro={azul} />
                <MessagesBell orgslug={orgslug} claro={azul} />
                <NotificationsBell orgslug={orgslug} claro={azul} />
              </div>
              <MenuPerfil claro={azul} />
            </div>
          </>
        )}
      </header>

      {/* Franja de arriba en el ordenador: blanca al lado de la barra azul, o azul de lado a lado con la barra blanca. */}
      {panelNuevo && diseno === 'a' ? (
        <BarraAlta {...marcoNuevo} logo={logoSobreAzul}>
          <MessagesBell orgslug={orgslug} />
          <NotificationsBell orgslug={orgslug} />
          <MenuPerfil />
        </BarraAlta>
      ) : panelNuevo ? (
        <BarraFina {...marcoNuevo} conLateral={conLateral}>
          <MessagesBell orgslug={orgslug} claro />
          <NotificationsBell orgslug={orgslug} claro />
          <MenuPerfil claro />
        </BarraFina>
      ) : azul ? (
        <header
          className={`cabecera-app hidden md:flex fixed top-0 right-0 ${cerrada ? 'left-0 pl-2.5' : `left-[260px] ${enTrabajo ? 'pl-9' : 'pl-5'}`} h-14 items-center gap-3 pr-5 bg-white border-b border-[#E6EAF3]`}
          style={{ zIndex: 'var(--z-nav)' }}
        >
          {cerrada ? (
            <div className="flex items-center gap-1 shrink-0">
              <BotonBarra claro />
              <Link href={ruta('/')} className="flex items-center h-[26px]">
                <img src={logoSobreBlanco} alt="" onError={sinRomper} className="h-full w-auto" />
              </Link>
              {conEspacios ? <div className="ml-2 w-[208px]">{CambiarEspacio({})}</div> : null}
            </div>
          ) : null}
          {enTrabajo ? (
            <div className="flex-1 min-w-0"><BuscadorPanel secciones={secciones} dir={dir} /></div>
          ) : (
            <nav className="flex-1 flex items-center justify-center gap-2.5">{enlacesArriba(true)}</nav>
          )}
          <div className="flex items-center gap-1 shrink-0">
            <BotonColor claro />
            <GuardadoBell orgslug={orgslug} claro />
            <MessagesBell orgslug={orgslug} claro />
            <NotificationsBell orgslug={orgslug} claro />
            <MenuPerfil claro />
          </div>
        </header>
      ) : (
        <header className="cabecera-app hidden md:flex fixed top-0 inset-x-0 h-14 items-center gap-3 pl-2.5 pr-5" style={{ ...FONDO_MARCA, zIndex: 'var(--z-nav)' }}>
          <div className="flex items-center gap-1 shrink-0 w-[246px]">
            <BotonBarra claro={false} />
            <Link href={ruta('/')} className="flex items-center h-[26px]">
              <img src={logoSobreAzul} alt="" onError={sinRomper} className="h-full w-auto" />
            </Link>
          </div>
          {enTrabajo ? (
            <div className="flex-1 min-w-0 pl-[38px]"><BuscadorPanel secciones={secciones} dir={dir} sobreAzul /></div>
          ) : (
            <nav className="flex-1 flex items-center justify-center gap-2.5">{enlacesArriba(false)}</nav>
          )}
          <div className="flex items-center gap-1 shrink-0">
            <BotonColor claro={false} />
            <GuardadoBell orgslug={orgslug} />
            <MessagesBell orgslug={orgslug} />
            <NotificationsBell orgslug={orgslug} />
            <MenuPerfil />
          </div>
        </header>
      )}

      {/* La barra del ordenador (nada si está cerrada). */}
      {panelNuevo && diseno === 'b' ? <Carril {...marcoNuevo} n={nEscuela(org, 'oscuro')} /> : null}
      {cerrada ? null : panelNuevo ? (
        conLateral ? (
          <LateralPanel
            seccion={seccionNueva}
            donde={donde}
            dir={dir}
            avisos={{ chat: sinLeerChat }}
            diseno={diseno}
            onDiseno={(d) => {
              setDiseno(d)
              guardarDiseno(d)
            }}
            onBarra={alternarBarra}
            onVolverAntes={() => cambiarPanel(true)}
          />
        ) : null
      ) : azul ? (
        <aside className="barra-app hidden md:flex flex-col w-[260px] shrink-0 sticky top-0 -mt-14 h-[100dvh] border-r border-white/10" style={FONDO_MARCA}>
          {Barra({ conLogo: true })}
        </aside>
      ) : (
        <aside className="hidden md:flex flex-col w-[260px] shrink-0 sticky top-14 h-[calc(100dvh-3.5rem)] bg-white border-r border-[#E6EAF3]">
          {Barra({})}
        </aside>
      )}

      {/* La misma barra en el móvil, por encima. Va colgada del cuerpo de la
          página y con la página quieta debajo (`useSinDesplazar`): dentro del
          marco de la escuela, en el iPhone instalado, al deslizar por la parte
          oscura se movía la página de detrás y el menú se iba con ella
          (salía cortado, con la página por encima). */}
      {abierta && typeof document !== 'undefined' && !conPestanas && createPortal(
        <div className="md:hidden fixed inset-0 overscroll-none" style={{ zIndex: 'var(--z-nav-menu)' }}>
          <div
            className="absolute inset-0 bg-[#0a1656]/40 touch-none"
            onClick={() => setAbierta(false)}
          />
          <aside
            className={`cajon-app absolute left-0 top-0 h-full w-[280px] max-w-[85%] flex flex-col shadow-xl ${azul ? '' : 'bg-white'}`}
            style={azul ? FONDO_MARCA : undefined}
          >
            <div className={`h-14 flex items-center justify-between px-3 border-b ${azul ? 'border-white/10' : 'border-[#E6EAF3]'}`}>
              <img src={azul ? logoSobreAzul : logoSobreBlanco} alt="" onError={sinRomper} className="h-[26px] w-auto" />
              <button
                onClick={() => setAbierta(false)}
                aria-label="Cerrar"
                className={`p-2 rounded-lg ${azul ? 'text-white/75 hover:text-white' : 'text-[#6B7393] hover:text-[#0B1033]'}`}
              >
                <X size={20} weight="bold" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overscroll-contain">{Barra({})}</div>
          </aside>
        </div>,
        document.body
      )}

      {/* En la app (18/12/2026, «más app y menos web»), «Más» no abre el menú
          de lado: sube una hoja desde abajo, como en las apps del iPhone. Se
          cierra tocando fuera, con la X o arrastrándola hacia abajo. */}
      {abierta && typeof document !== 'undefined' && conPestanas && createPortal(
        <HojaMas logo={logoSobreBlanco} onCerrar={() => setAbierta(false)}>
          {ListaApp()}
        </HojaMas>,
        document.body
      )}

      {/* Las pestañas de abajo, solo dentro de la app y en el móvil
          (18/12/2026, «más cómodo, como una app»): lo de arriba de siempre a
          un toque del pulgar, y «Más» abre el menú entero. */}
      {conPestanas ? (
        <div aria-hidden className="borde-abajo-app md:hidden fixed inset-x-0 bottom-0 pointer-events-none" style={{ zIndex: 'var(--z-nav)' }} />
      ) : null}
      {conPestanas ? (
        <nav
          aria-label="Secciones"
          className="pestanas-app md:hidden fixed left-4 right-4 flex items-center gap-1.5"
          style={{ zIndex: 'var(--z-nav)', bottom: 'calc(max(var(--sa-bottom, 0px), 0.75rem) + 0.25rem)' }}
        >
          {/* La pastilla de cristal que flota (volvió el 19/12/2026: «la de
              cristal sí me gustó, solo que Comunidad casi se salía»). La lente
              de la pestaña elegida es un rectángulo redondeado, no una cápsula:
              con las puntas en semicírculo, «Comunidad» quedaba tocando el
              borde curvo. */}
          <div className="cristal-app relative flex-1 min-w-0 h-[62px] rounded-[26px] flex items-stretch px-1">
            {iPestana >= 0 ? (
              <span
                aria-hidden
                className="lente-app absolute top-1 bottom-1 left-1 rounded-[22px]"
                style={{ width: `calc((100% - 0.5rem) / ${pestanasNav.length})`, transform: `translateX(${iPestana * 100}%)` }}
              />
            ) : null}
            {pestanasNav.map((p, i) => {
              const on = i === iPestana
              const Icono = p.Icono
              return (
                <Link
                  key={p.key}
                  href={dir(p.href!)}
                  prefetch
                  onClick={(e) => {
                    vibrar()
                    // En la pestaña en la que ya estás: sube arriba del todo,
                    // como en las apps del iPhone. Si estás DENTRO de ella
                    // (una lección, un canal), vuelve a su principio
                    // (19/12/2026).
                    if (p.on && tocada === null && (enTrabajo ? actual + busqueda === p.href : limpiarRuta(actual) === limpiarRuta(p.href!))) {
                      e.preventDefault()
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                      return
                    }
                    if (!p.on) restaurar.current = p.href!
                    setTocada(p.key)
                  }}
                  aria-current={on ? 'page' : undefined}
                  className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-[3px] px-0.5 transition-[color,transform] duration-150 active:scale-[0.92] ${on ? 'text-[#0b2da0]' : 'text-[#2F3B6B]'}`}
                >
                  <span className="relative">
                    <Icono size={24} weight={on ? 'fill' : 'regular'} />
                    {p.punto ? <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#E5484D] ring-2 ring-white" /> : null}
                  </span>
                  <span className={`relative max-w-full truncate text-[9.5px] leading-[1.15] tracking-[-0.015em] ${on ? 'font-semibold' : 'font-medium'}`}>{p.label}</span>
                </Link>
              )
            })}
          </div>
          {/* «Más», aparte: un botón redondo de cristal (como el de buscar de
              las apps de iOS 26). */}
          <button
            type="button"
            aria-label="Más"
            aria-expanded={abierta}
            onClick={() => {
              vibrar()
              setAbierta(true)
            }}
            className={`cristal-app relative shrink-0 w-[52px] h-[52px] rounded-full flex items-center justify-center transition-transform duration-150 active:scale-[0.92] ${abierta ? 'text-[#0b2da0]' : 'text-[#2F3B6B]'}`}
          >
            <List size={24} weight="bold" />
          </button>
        </nav>
      ) : null}
    </>
  )
}

export default OrgSidebar

/**
 * Con el menú del móvil abierto, la página de detrás no se mueve: se deja
 * quieta en su sitio (cuerpo fijo con el desplazamiento guardado) y se
 * devuelve al mismo punto al cerrar. `overflow: hidden` solo no basta en el
 * iPhone.
 */
function useSinDesplazar(activo: boolean) {
  useEffect(() => {
    if (!activo || typeof document === 'undefined') return
    const b = document.body
    const y = window.scrollY
    const antes = { position: b.style.position, top: b.style.top, width: b.style.width, overflow: b.style.overflow }
    b.style.position = 'fixed'
    b.style.top = `-${y}px`
    b.style.width = '100%'
    b.style.overflow = 'hidden'
    return () => {
      b.style.position = antes.position
      b.style.top = antes.top
      b.style.width = antes.width
      b.style.overflow = antes.overflow
      window.scrollTo(0, y)
    }
  }, [activo])
}

/**
 * La hoja de «Más» de la app (18/12/2026): sube desde abajo con las mismas
 * secciones que el menú de siempre. Desde el 19/12/2026 sigue al dedo al
 * deslizarla hacia abajo (desde el asa, la cabecera o la lista arriba del
 * todo) y se cierra desde donde está, sin saltar (useHojaArrastrable).
 */
function HojaMas({
  logo,
  onCerrar,
  children,
}: {
  logo: string
  onCerrar: () => void
  children: React.ReactNode
}) {
  const { hoja, fondo, cerrar } = useHojaArrastrable(onCerrar)
  return (
    <div className="md:hidden fixed inset-0 overscroll-none" style={{ zIndex: 'var(--z-nav-menu)' }}>
      <div ref={fondo} className="absolute inset-0 bg-[#0a1656]/30 backdrop-blur-[2px] touch-none" style={{ opacity: 0 }} onClick={cerrar} />
      <div
        ref={hoja}
        role="dialog"
        aria-label="Más"
        className="hoja-cristal-app absolute inset-x-0 bottom-0 h-[86dvh] flex flex-col rounded-t-[32px] overflow-hidden shadow-[0_-12px_40px_rgba(10,22,86,0.22)] will-change-transform"
        style={{ transform: 'translate3d(0, 100%, 0)' }}
      >
        <div className="shrink-0 touch-none">
          <div className="flex justify-center pt-2.5 pb-1">
            <span className="w-10 h-[5px] rounded-full bg-[#0B1033]/18" />
          </div>
          <div className="h-12 flex items-center justify-between px-5">
            <img src={logo} alt="" onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = 'hidden')} className="h-[26px] w-auto" />
            <button
              onClick={cerrar}
              aria-label="Cerrar"
              className="w-8 h-8 -mr-1 rounded-full bg-[#0B1033]/[0.07] text-[#4A5272] flex items-center justify-center"
            >
              <X size={15} weight="bold" />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      </div>
    </div>
  )
}

