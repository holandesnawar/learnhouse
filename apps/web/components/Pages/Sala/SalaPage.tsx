'use client'

/**
 * La videollamada del curso, DENTRO de la escuela (27/10/2026). Pide a la API
 * una entrada con el nombre de quien entra y pinta la sala de Daily: sin otra
 * pestaña, sin app y sin escribir el nombre. Ver
 * apps/api/src/services/salas/salas.py.
 *
 * Va con la librería de Daily (`@daily-co/daily-js`, cargada solo aquí) y no
 * con un iframe suelto por dos cosas que solo da la librería: los COLORES de
 * la marca (`TEMA_NAWAR`; sin él, Daily sale en su verde) y saber cuándo se
 * pulsa «Salir» para volver al curso. Si la librería no carga, se pinta el
 * iframe suelto de antes: nadie se queda sin sala por eso.
 *
 * ⚠️ La cámara y el micro dependen también de la cabecera Permissions-Policy
 * de nginx (docker/nginx.conf), que NO puede prohibirlos (`camera=()` los
 * bloqueaba en toda la escuela).
 *
 * 02/11/2026:
 * - **Pantalla completa** ("echo de menos la pantalla completa"): un botón
 *   nuestro, que pone la sala a toda la ventana (también en el iPhone, donde el
 *   navegador no deja poner a pantalla completa un trozo de página) y, si el
 *   navegador deja, la pantalla entera. El contenedor de Daily no se mueve: solo
 *   cambia su caja, así la llamada no se corta. Además, el botón de pantalla
 *   completa de la propia sala de Daily (`showFullscreenButton`), con el permiso
 *   `fullscreen` en su iframe.
 * - **Grabar, sin botones ni avisos** (02/11/2026: "graba de principio a fin
 *   y listo"): se graba siempre, la empieza el primero que entra y nadie ve el
 *   botón de grabar (lo esconde la entrada que da la escuela). Esta pantalla
 *   no dice nada de la grabación; solo si Daily NO deja grabar, el equipo
 *   (anfitrión) ve el motivo, y el alumno nada. Si a los 6 s de entrar nadie ha
 *   empezado a grabar y quien entra es anfitrión, la empieza él
 *   (`startRecording`).
 * - **«idle-timeout»** (12/11/2026): Daily corta la grabación cuando nadie
 *   tiene cámara ni micro encendidos un rato. La entrada pide una hora de
 *   margen (`OPCIONES_GRABACION` en `salas.py`) y, si aun así la corta, aquí
 *   no es un fallo: el anfitrión la vuelve a poner.
 *
 * 08/11/2026 ("cuando estás en la sala y tocas una pestaña te saca de la clase
 * directo: un aviso, ¿quieres salir?"): mientras se está DENTRO de la llamada,
 * cualquier enlace de la escuela (la barra, «Volver al curso», la campana…)
 * pregunta antes «Vas a salir de la clase». Se escucha el clic en la fase de
 * captura del documento, antes que el `Link` de Next, y solo si el «sí» se
 * navega. Cerrar la pestaña o recargar lo pregunta el navegador
 * (`beforeunload`). «Salir» dentro de la llamada no pregunta: ya se ha elegido.
 *
 * 12/11/2026 ("con una pantalla no sirve… ¿cómo comparte el profe la
 * pizarra?"): el equipo tiene «Pizarra». Se abre la pizarra de la semana AL
 * LADO de la llamada (la llamada pasa a una columna estrecha, sin cortarse:
 * su caja no se mueve en la página, solo cambia de tamaño) y «Enseñar a la
 * clase» pone la pizarra a TODA la pestaña (encima de la llamada, que sigue
 * sonando debajo) y comparte ESTA pestaña en la llamada
 * (`startScreenShare` con `preferCurrentTab`: Chrome pregunta «¿Compartir
 * esta pestaña?»). Los alumnos ven lo que ve el profe, con su zoom.
 * ⚠️ Mandar un lienzo propio a la llamada (`startScreenShare({ mediaStream })`)
 * NO vale aquí: Daily solo lo deja en su modo «call object», no en la sala
 * ya hecha (Prebuilt) que usa la escuela. Comprobado en daily-js 0.93.
 *
 * 12/11/2026, segunda vuelta ("estando ya dentro de la llamada, compartir solo
 * esa parte de la página"): «Enseñar a la clase» ya NO comparte la pestaña.
 * La pizarra entra en la MISMA sala como un segundo participante,
 * «Pizarra · Paul» (un «call object» de Daily aparte, con
 * `allowMultipleCallInstances`, sin cámara ni micro y sin escuchar a nadie),
 * y comparte como pantalla un lienzo en el que la pizarra copia diez veces
 * por segundo SOLO la página que se ve (`lienzo` de PizarraClase). Sin el
 * cuadro de Chrome, también en Safari, y la llamada sigue a la vista al
 * lado. La entrada la da `POST /salas/course/{curso}/pizarra`. Si su pantalla
 * se corta (red), se vuelve a poner sola.
 *
 * 25/12/2026 («no se siente estable… si entras en pantalla completa coge todo
 * lo de arriba y no te deja salir; debe sentirse nativo»): en el MÓVIL (app o
 * navegador) la clase ocupa siempre su propia pantalla, como una llamada del
 * teléfono: nada que deslizar, sin la barra ni las pestañas de la escuela, con
 * su barra arriba (`BarraSala`) por debajo de la hora. La flecha la minimiza a
 * la ventanita y vuelve al curso; por eso ahí no hay «Pantalla completa». En el
 * ordenador, a pantalla completa sale la misma barra con «Salir de pantalla
 * completa»: antes ese botón quedaba DEBAJO de la llamada.
 * La caja de la llamada (`contenedor`) no cambia de sitio en la página: solo
 * cambian las clases de quien la lleva dentro.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, AlertTriangle, EyeOff, Loader2, ChevronDown, Maximize2, Minimize2, PenLine, Power, X, ZoomIn } from 'lucide-react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import toast from 'react-hot-toast'
import { conMano, haceCuantoMano, manosLevantadas, sinMano, tieneMano, type ManoLevantada } from '@/lib/nawar/mano'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import {
  entrarPizarra,
  entrarSala,
  fotoHojaComun,
  getHojaComun,
  getSala,
  guardarSala,
  ponerHojaComun,
  quitarHojaComun,
  type EntradaSala,
} from '@services/salas/salas'
import { crearClase, getSemanas, diaCorto, type Semana } from '@services/tareas/tareas'
import { diaDeSesion, rotuloDeSesion, sesionParaLaSala } from '@/lib/nawar/sesionDeLaSala'
import { confirmar } from '@/lib/nawar/confirmar'
import { useOrg } from '@components/Contexts/OrgContext'
import EtiquetaCurso from '@components/Pages/Courses/EtiquetaCurso'
import { ajustesDirecto } from '@/lib/nawar/cursos'
import { textosDeClase } from '@/lib/nawar/palabraClase'
import { useCursosEnDirecto } from '@/hooks/queries/useCursosEnDirecto'
import SafeArea from '@components/Objects/StyledElements/Error/SafeArea'
import * as LV from '@/lib/nawar/llamadaViva'
import { barraEstado, esApp, girar } from '@/lib/nawar/app'

// La pizarra solo se carga si el profe la abre (pdf.js pesa).
const PizarraClase = dynamic(() => import('@components/Pages/Pizarra/PizarraClase'), { ssr: false })

// Los colores de la sala, los de la marca: el azul de los botones (#4da3ff
// con letra #0a1656) sobre el azul oscuro (#1D0084). Daily deja cambiar diez.
const TEMA_NAWAR = {
  colors: {
    accent: '#4DA3FF',
    accentText: '#0A1656',
    background: '#0D1452',
    backgroundAccent: '#1A2470',
    baseText: '#FFFFFF',
    border: '#2B3A8F',
    mainAreaBg: '#070B33',
    mainAreaBgAccent: '#1D0084',
    mainAreaText: '#FFFFFF',
    supportiveText: '#B8C4E6',
  },
}

const ALTO = 'h-[calc(100dvh-150px)] min-h-[460px]'

// Un móvil, de pie o tumbado (la app lo es siempre).
const ES_MOVIL = '(max-width: 767px), (max-height: 560px) and (pointer: coarse)'

type Grabacion = { estado: 'esperando' | 'grabando' | 'parada' | 'error'; motivo?: string }

export default function SalaPage({ courseUuid }: { courseUuid: string }) {
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const curso = String(courseUuid || '').replace(/^course_/, '')
  const router = useRouter()
  const contenedor = useRef<HTMLDivElement>(null)
  const [entrada, setEntrada] = useState<EntradaSala | null>(null)
  const [error, setError] = useState('')
  const [sinLibreria, setSinLibreria] = useState(false)
  const [grande, setGrande] = useState(false)
  const [movil, setMovil] = useState(false)
  useEffect(() => {
    const m = window.matchMedia(ES_MOVIL)
    const mirar = () => setMovil(esApp() || m.matches)
    mirar()
    m.addEventListener('change', mirar)
    return () => m.removeEventListener('change', mirar)
  }, [])
  // En el móvil, la clase es su propia pantalla. En el ordenador, si se pide.
  const inmersiva = movil && !!entrada && !error
  const amplia = inmersiva || grande
  const [grabacion, setGrabacionEstado] = useState<Grabacion>({ estado: 'esperando' })
  // Lo mismo, para leerlo desde los avisos de Daily sin esperar a pintar.
  const grabacionRef = useRef<Grabacion['estado']>('esperando')
  const setGrabacion = (g: Grabacion) => {
    grabacionRef.current = g.estado
    setGrabacionEstado(g)
  }
  const volver = `/course/${curso}`
  const org = useOrg() as any
  // En el Spreek Club no se dice «clase» (18/11/2026): «sesión».
  const { data: cursosDir } = useCursosEnDirecto()
  const nombreCurso = entrada?.curso || cursosDir?.find((c) => c.uuid.replace(/^course_/, '') === curso)?.nombre || ''
  const t = textosDeClase(nombreCurso)
  // Dentro de la llamada (entre «joined-meeting» y «left-meeting»).
  const [dentro, setDentro] = useState(false)
  // Mientras está dentro, cada minuto: «sigo en la clase» (19/11/2026). Así la
  // escuela sabe quién fue y quién la dio aunque Daily no conteste. En blando.
  // Desde el 10/12/2026 lo hace lib/nawar/llamadaViva.ts, que sigue aunque
  // se vaya a otra página con la llamada en la ventanita.
  const tokenRef = useRef('')
  tokenRef.current = token
  LV.ponerToken(token)
  useEffect(() => {
    if (nombreCurso) LV.ponerNombre(nombreCurso)
  }, [nombreCurso])
  const llamadaRef = useRef<any>(null)

  // Levantar la mano (17/11/2026, ver lib/nawar/mano.ts): un botón propio en
  // la barra de Daily; el nombre lleva «✋» delante y el equipo ve el orden.
  const [manos, setManos] = useState<ManoLevantada[]>([])
  const [miMano, setMiMano] = useState(false)
  const manoDesde = useRef<Record<string, number>>({})
  const [, setTicMano] = useState(0)
  useEffect(() => {
    if (!manos.length) return
    const id = window.setInterval(() => setTicMano((n) => n + 1), 30000)
    return () => window.clearInterval(id)
  }, [manos.length])
  const botonesMano = (arriba: boolean) => ({
    mano: {
      iconPath: `${typeof window !== 'undefined' ? window.location.origin : ''}/mano.svg`,
      label: arriba ? 'Bajar la mano' : 'Levantar la mano',
      tooltip: arriba ? 'Bajar la mano' : 'Levantar la mano para preguntar',
      visualState: (arriba ? 'active' : 'default') as 'active' | 'default',
    },
  })
  const recalcularManos = useCallback(() => {
    const ll = llamadaRef.current
    if (!ll) return
    try {
      const otros = Object.values(ll.participants() || {}).filter((p: any) => p && !p.local) as any[]
      const vistos = new Set<string>()
      for (const p of otros) {
        if (!tieneMano(p.user_name)) continue
        vistos.add(p.session_id)
        if (manoDesde.current[p.session_id] === undefined) manoDesde.current[p.session_id] = Date.now()
      }
      for (const id of Object.keys(manoDesde.current)) if (!vistos.has(id)) delete manoDesde.current[id]
      setManos(manosLevantadas(otros, manoDesde.current, Date.now()))
      setMiMano(tieneMano(ll.participants()?.local?.user_name))
    } catch {
      /* la llamada se está cerrando */
    }
  }, [])
  const ponerMiMano = useCallback((arriba: boolean, porElProfe = false) => {
    const ll = llamadaRef.current
    if (!ll) return
    try {
      const yo = ll.participants()?.local
      const base = sinMano(yo?.user_name || '')
      if (base || arriba) void Promise.resolve(ll.setUserName(arriba ? conMano(base) : base)).catch(() => undefined)
      try {
        ll.updateCustomTrayButtons(botonesMano(arriba))
      } catch {
        /* versión de Daily sin botones propios */
      }
      ll.sendAppMessage({ nawar: 'mano', arriba }, '*')
    } catch {
      /* fuera de la llamada */
    }
    setMiMano(arriba)
    if (porElProfe) toast('El profe ha bajado tu mano')
  }, [])
  const bajarManoDe = (id?: string) => {
    const ll = llamadaRef.current
    if (!ll) return
    const ids = id ? [id] : manos.map((m) => m.id)
    for (const x of ids) {
      try {
        ll.sendAppMessage({ nawar: 'bajar-mano' }, x)
      } catch {
        /* ya no está */
      }
    }
  }
  const ponerMiManoRef = useRef(ponerMiMano)
  ponerMiManoRef.current = ponerMiMano

  // ── La pizarra al lado de la llamada (equipo) ────────────────────────────
  const [pizarra, setPizarra] = useState(false)
  const [semanas, setSemanas] = useState<Semana[] | null>(null)
  const [hoy, setHoy] = useState('')
  const [semanaId, setSemanaId] = useState<number | null>(null)
  const [ensenando, setEnsenando] = useState(false)

  async function abrirPizarra() {
    setPizarra(true)
    if (semanas || !token) return
    try {
      const datos = await getSemanas(curso, token)
      const lista = [...(datos.semanas || [])].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
      setSemanas(lista)
      setHoy(datos.hoy)
      // Solo se abre sola la de HOY (22/11/2026). Si hoy no hay sesión creada
      // no se abre en silencio la próxima: se dice, y se deja crear la de hoy
      // o elegir otra a sabiendas (lib/nawar/sesionDeLaSala.ts).
      setSemanaId(sesionParaLaSala(lista, datos.hoy).deHoy?.id ?? null)
    } catch (e: any) {
      setSemanas([])
      toast.error(e?.message || 'No se pudieron leer las semanas de esta clase')
    }
  }

  // Hoy no hay sesión creada: se crea aquí mismo (la misma «Nueva clase» del
  // calendario de la sala de profesores, sin tema) y se abre su pizarra.
  const [creandoHoy, setCreandoHoy] = useState(false)
  async function crearSesionDeHoy() {
    if (!token || !hoy || creandoHoy) return
    setCreandoHoy(true)
    try {
      await crearClase(curso, { fecha: hoy }, token)
      const datos = await getSemanas(curso, token)
      const lista = [...(datos.semanas || [])].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
      setSemanas(lista)
      const deHoy = sesionParaLaSala(lista, datos.hoy).deHoy
      if (deHoy) setSemanaId(deHoy.id)
      else toast.error(t('No se ha podido crear la clase de hoy. Créala en el calendario de la sala de profesores.'))
    } catch (e: any) {
      toast.error(e?.message || t('No se ha podido crear la clase de hoy'))
    } finally {
      setCreandoHoy(false)
    }
  }

  // ── «Enseñar a la clase»: la pizarra como otro participante ──────────────
  const lienzoRef = useRef<HTMLCanvasElement | null>(null)
  const ponerLienzo = useCallback((c: HTMLCanvasElement | null) => {
    lienzoRef.current = c
  }, [])
  const emisionRef = useRef<{ cliente: any; stream: MediaStream | null; parando: boolean } | null>(null)

  // ── «Enseñar a todas las salas» (01/12/2026, services/salas/hoja_comun.py) ──
  // El profe: la pizarra manda la página como foto. El alumno: pregunta cada
  // 5 s y la pinta al lado de la llamada, en la sala pequeña en la que esté.
  const [aTodas, setATodas] = useState(false)
  const avisoFalloTodas = useRef(0)
  const enviarATodas = useCallback(
    (foto?: Blob) => {
      ponerHojaComun(curso, tokenRef.current || token, foto).catch((e: any) => {
        if (Date.now() - avisoFalloTodas.current > 30000) {
          avisoFalloTodas.current = Date.now()
          toast.error(e?.message || 'No se ha podido mandar la página a las salas')
        }
      })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curso, token]
  )
  const pararTodas = useCallback(() => {
    setATodas(false)
    quitarHojaComun(curso, tokenRef.current || token).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curso, token])
  const alternarTodas = useCallback(() => {
    if (aTodas) return pararTodas()
    setATodas(true)
    toast.success('Todos los alumnos ven esta página al lado de la llamada, también en las salas pequeñas')
  }, [aTodas, pararTodas])

  const [hoja, setHoja] = useState<{ version: number; url: string; por: string } | null>(null)
  const [hojaEscondida, setHojaEscondida] = useState(0)
  const [hojaGrande, setHojaGrande] = useState(false)

  async function pararEmision() {
    const em = emisionRef.current
    emisionRef.current = null
    setEnsenando(false)
    if (!em) return
    em.parando = true
    try {
      em.stream?.getTracks().forEach((t) => t.stop())
    } catch {
      /* ya parado */
    }
    try {
      await em.cliente?.leave()
    } catch {
      /* ya fuera */
    }
    try {
      em.cliente?.destroy()
    } catch {
      /* ya cerrado */
    }
  }

  async function alternarEmision() {
    if (ensenando || emisionRef.current) return pararEmision()
    if (!llamadaRef.current) {
      toast.error('Entra primero en la llamada')
      return
    }
    const lienzo = lienzoRef.current as any
    if (!lienzo?.captureStream) {
      toast.error('Este navegador no deja enseñar la pizarra. Prueba con Chrome.')
      return
    }
    setEnsenando(true) // la pizarra empieza a copiar la página en el lienzo
    const em: { cliente: any; stream: MediaStream | null; parando: boolean } = { cliente: null, stream: null, parando: false }
    emisionRef.current = em
    const compartir = async () => {
      em.stream?.getTracks().forEach((t) => t.stop())
      em.stream = lienzo.captureStream(10) as MediaStream
      // Es TEXTO, no vídeo en movimiento (12/11/2026: "se ve fatal lo
      // compartido", salía borroso). Sin esto el navegador trata el lienzo
      // como una cámara y, con poco ancho de banda, le BAJA LA RESOLUCIÓN;
      // con la pista marcada como texto mantiene la resolución y baja los
      // fotogramas, que aquí da igual.
      for (const pista of em.stream.getVideoTracks()) {
        try {
          ;(pista as any).contentHint = 'text'
          if ((pista as any).contentHint !== 'text') (pista as any).contentHint = 'detail'
        } catch {
          /* navegador sin contentHint */
        }
      }
      // Una sola capa, al tamaño del lienzo (sin reducir) y con ancho de
      // banda de sobra para que se lea la letra pequeña.
      try {
        await em.cliente.startScreenShare({
          mediaStream: em.stream,
          screenVideoSendSettings: {
            maxQuality: 'low',
            encodings: { low: { maxBitrate: 3000000, maxFramerate: 10, scaleResolutionDownBy: 1 } },
          },
        })
      } catch {
        // Si Daily no acepta esos ajustes, con su preajuste para texto.
        await em.cliente.startScreenShare({ mediaStream: em.stream, screenVideoSendSettings: 'detail-optimized' })
      }
    }
    try {
      const datos = await entrarPizarra(curso, token)
      const { default: DailyIframe } = await import('@daily-co/daily-js')
      if (em.parando) return
      em.cliente = DailyIframe.createCallObject({
        allowMultipleCallInstances: true,
        videoSource: false,
        audioSource: false,
        startVideoOff: true,
        startAudioOff: true,
        subscribeToTracksAutomatically: false,
      } as any)
      // Si Daily corta la pantalla de la pizarra (un corte de red…), se
      // vuelve a poner sola; si la pizarra sale de la llamada, se avisa.
      let reintentos = 0
      em.cliente.on('local-screen-share-stopped', () => {
        if (em.parando || emisionRef.current !== em || reintentos >= 5) return
        reintentos += 1
        window.setTimeout(() => {
          if (!em.parando && emisionRef.current === em) compartir().catch(() => undefined)
        }, 1500)
      })
      em.cliente.on('left-meeting', () => {
        if (em.parando || emisionRef.current !== em) return
        pararEmision()
        toast.error('La pizarra ha salido de la llamada. Pulsa «Enseñar a la clase» otra vez.')
      })
      await Promise.race([
        em.cliente.join({ url: datos.url, token: datos.token }),
        new Promise((_, no) => window.setTimeout(() => no(new Error('la llamada no contesta (20 s)')), 20000)),
      ])
      if (em.parando) return
      await compartir()
    } catch (e: any) {
      if (em.parando) return
      pararEmision()
      toast.error('No se pudo enseñar la pizarra: ' + (e?.message || e?.errorMsg || 'inténtalo otra vez'))
    }
  }
  // Al salir de la sala, la pizarra sale también de la llamada.
  useEffect(
    () => () => {
      const em = emisionRef.current
      emisionRef.current = null
      if (!em) return
      em.parando = true
      try {
        em.stream?.getTracks().forEach((t) => t.stop())
        em.cliente?.destroy()
      } catch {
        /* ya cerrada */
      }
    },
    []
  )

  // Las semanas que se pueden abrir: las de cerca de hoy primero.
  const opcionesSemana = useMemo(() => {
    if (!semanas) return []
    return semanas.slice().reverse()
  }, [semanas])

  const sesionAbierta = useMemo(() => (semanas || []).find((x) => x.id === semanaId) || null, [semanas, semanaId])
  const otraSesion = useMemo(() => (semanas && hoy ? sesionParaLaSala(semanas, hoy).otra : null), [semanas, hoy])

  // Salir de la página estando en la llamada (10/12/2026): ya no se pregunta.
  // La llamada sigue en una ventanita en la esquina (lib/nawar/llamadaViva.ts)
  // y se vuelve con «Volver a la clase». Solo cerrar la pestaña o recargar la
  // corta, y eso lo pregunta el navegador.
  useEffect(() => {
    if (!dentro) return
    const alCerrar = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', alCerrar)
    return () => window.removeEventListener('beforeunload', alCerrar)
  }, [dentro])

  // Pantalla completa: la caja de la sala a toda la ventana y, si el
  // navegador deja, la pantalla entera. Esc (o salir del modo del navegador)
  // la devuelve a su sitio.
  async function alternarGrande() {
    const poner = !grande
    setGrande(poner)
    try {
      if (poner && !document.fullscreenElement) await document.documentElement.requestFullscreen?.()
      if (!poner && document.fullscreenElement) await document.exitFullscreen?.()
    } catch {
      /* el iPhone no deja: se queda a toda la ventana */
    }
  }
  // En pantalla completa, la barra de arriba y la lateral de la escuela se
  // escondían por encima de la llamada (18/11/2026, «se medio rompe»): la caja
  // de la sala no puede salir de su sitio (la llamada se cortaría), así que lo
  // que se esconde es el marco de la escuela (`html.sala-grande` en globals.css).
  useEffect(() => {
    document.documentElement.classList.toggle('sala-grande', amplia)
    return () => document.documentElement.classList.remove('sala-grande')
  }, [amplia])
  // Sobre el azul oscuro de la sala, la hora y la batería en blanco.
  useEffect(() => {
    if (!inmersiva || !esApp()) return
    barraEstado(false)
    return () => barraEstado(true)
  }, [inmersiva])
  // En la app, el móvil solo gira dentro de la llamada (24/12/2026).
  useEffect(() => {
    if (!esApp() || !dentro) return
    girar(true)
    return () => girar(false)
  }, [dentro])
  useEffect(() => {
    const alCambiar = () => {
      if (!document.fullscreenElement) setGrande(false)
    }
    const conEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGrande(false)
    }
    document.addEventListener('fullscreenchange', alCambiar)
    window.addEventListener('keydown', conEsc)
    return () => {
      document.removeEventListener('fullscreenchange', alCambiar)
      window.removeEventListener('keydown', conEsc)
    }
  }, [])

  // La sala aún apagada (12/11/2026): se espera y se vuelve a probar sola.
  const [esperando, setEsperando] = useState(false)
  // El equipo (profes incluidos) la enciende y la apaga desde aquí mismo.
  const [soyEquipo, setSoyEquipo] = useState(false)
  const [cambiando, setCambiando] = useState(false)
  const [reintento, setReintento] = useState(0)
  useEffect(() => {
    if (!token || !curso) return
    getSala(curso, token)
      .then((e) => setSoyEquipo(!!e.equipo))
      .catch(() => undefined)
  }, [token, curso])
  async function encender() {
    setCambiando(true)
    try {
      await guardarSala(curso, { activo: true }, token)
      toast.success('Sala encendida. Entrando…')
      setReintento((n) => n + 1)
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo encender la sala')
    } finally {
      setCambiando(false)
    }
  }
  async function apagar() {
    const ok = await confirmar(
      'Apagar la sala.\nQuien esté dentro sigue en la llamada hasta que salga, pero nadie más podrá entrar y «Entrar a la clase» dejará de llevar aquí. ¿Apagarla?',
      { boton: 'Sí, apagar la sala', peligro: true }
    )
    if (!ok) return
    setCambiando(true)
    try {
      await guardarSala(curso, { activo: false }, token)
      toast.success('Sala apagada')
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo apagar la sala')
    } finally {
      setCambiando(false)
    }
  }
  useEffect(() => {
    if (!token || !curso || entrada) return
    // Volviendo a la sala con la llamada en la esquina: la misma entrada.
    const viva = LV.de(curso)
    if (viva) {
      setEntrada(viva.entrada)
      return
    }
    let vivo = true
    let t: number | undefined
    const probar = () =>
      entrarSala(curso, token)
        .then((e) => {
          if (!vivo) return
          setEsperando(false)
          setEntrada(e)
        })
        .catch((e) => {
          if (!vivo) return
          const msg = String(e?.message || '')
          if (/no est[aá] abierta/i.test(msg)) {
            setEsperando(true)
            t = window.setTimeout(probar, 10000)
          } else setError(msg || 'No se pudo entrar a la sala')
        })
    probar()
    return () => {
      vivo = false
      window.clearTimeout(t)
    }
    // Una entrada por visita: pedir otra al cambiar la sesión volvería a
    // montar la sala en mitad de la llamada. `reintento`: al encenderla aquí.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, curso, reintento])

  // La sala de Daily, con la librería y los colores de la marca.
  useEffect(() => {
    if (!entrada || sinLibreria || !contenedor.current) return
    let vivo = true
    let llamada: any = null
    let reutilizada = false
    const quitar: (() => void)[] = []
    // Volver a grabar, solo el anfitrión y con freno: como mucho 6 veces por
    // visita y 15 s entre una y otra, para no hacer un bucle si Daily la corta
    // nada más empezar.
    let intentos = 0
    let ultimo = 0
    let espera: number | undefined
    // Las opciones con las que graba (el margen de una hora antes de que
    // Daily la corte por silencio). Si Daily se queja al volver a grabar con
    // ellas, se prueba una vez sin nada.
    const opciones = entrada.opciones && Object.keys(entrada.opciones).length ? entrada.opciones : null
    let conOpciones = !!opciones
    let ultimaConOpciones = false
    const grabarDeNuevo = (ms: number) => {
      if (!entrada.grabar || !entrada.anfitrion) return
      window.clearTimeout(espera)
      espera = window.setTimeout(() => {
        if (!vivo || !llamada) return
        if (grabacionRef.current === 'grabando' || grabacionRef.current === 'error') return
        try {
          if (llamada.meetingState() !== 'joined-meeting') return
        } catch {
          return
        }
        if (intentos >= 6) return
        const pronto = 15000 - (Date.now() - ultimo)
        if (pronto > 0) return grabarDeNuevo(pronto)
        intentos += 1
        ultimo = Date.now()
        try {
          ultimaConOpciones = conOpciones
          if (conOpciones) llamada.startRecording(opciones)
          else llamada.startRecording()
        } catch {
          /* lo dirá recording-error */
        }
      }, ms)
    }
    ;(async () => {
      try {
        const { default: DailyIframe } = await import('@daily-co/daily-js')
        if (!vivo || !contenedor.current) return
        // La llamada de este curso sigue viva en la esquina (10/12/2026): se
        // vuelve a poner aquí, sin volver a entrar.
        const viva = LV.de(curso)
        if (viva) {
          llamada = viva.llamada
          reutilizada = true
        } else {
          // Otra sala viva (otro curso) se cierra: una sola llamada a la vez.
          LV.terminar()
          // Una sola sala a la vez: Daily no deja dos en la misma página.
          if (!emisionRef.current) DailyIframe.getCallInstance()?.destroy()
          const host = LV.crearHost()
          llamada = DailyIframe.createFrame(host, {
          // La pizarra del profe entra como otra instancia (12/11/2026).
          allowMultipleCallInstances: true,
          iframeStyle: { width: '100%', height: '100%', border: '0', borderRadius: '16px' },
          showLeaveButton: true,
          // En el móvil ya ocupa la pantalla: ese botón solo liaba.
          showFullscreenButton: !(esApp() || window.matchMedia(ES_MOVIL).matches),
          theme: TEMA_NAWAR,
          customTrayButtons: botonesMano(false),
          })
          // El botón de pantalla completa de Daily necesita este permiso en su iframe.
          try {
            const marco = llamada.iframe?.()
            if (marco) {
              const permisos = marco.getAttribute('allow') || ''
              if (!permisos.includes('fullscreen')) marco.setAttribute('allow', `${permisos} fullscreen;`.trim())
              marco.allowFullscreen = true
            }
          } catch {
            /* sin el botón de Daily: queda el nuestro */
          }
          LV.registrar({ curso, nombre: nombreCurso, entrada, llamada, host })
        }
        LV.ponerEn(contenedor.current, true)
        // Los avisos de Daily de ESTA visita a la página: se quitan al irse
        // (la llamada sigue en la esquina sin ellos).
        const escuchar = (ev: string, fn: (...a: any[]) => void) => {
          llamada.on(ev, fn)
          quitar.push(() => {
            try {
              llamada.off(ev, fn)
            } catch {
              /* ya cerrada */
            }
          })
        }
        // «Salir» dentro de la llamada = de vuelta al curso. Solo con la sala
        // en pantalla: al irse a otra página por la barra, cerrar la llamada
        // también avisa de «left-meeting», y no hay que mandarle al curso.
        llamadaRef.current = llamada
        escuchar('joined-meeting', () => vivo && setDentro(true))
        // Levantar la mano (17/11/2026).
        escuchar('custom-button-click', (ev: any) => {
          if (!vivo || ev?.button_id !== 'mano') return
          let arriba = true
          try {
            arriba = !tieneMano(llamada.participants()?.local?.user_name)
          } catch {
            /* se queda en levantarla */
          }
          ponerMiManoRef.current(arriba)
        })
        escuchar('app-message', (ev: any) => {
          if (!vivo) return
          const d = ev?.data
          if (!d || typeof d !== 'object') return
          if (d.nawar === 'mano') {
            if (d.arriba) {
              manoDesde.current[ev.fromId] = Date.now()
              if (entrada.anfitrion) {
                let quien = 'Alguien'
                try {
                  quien = sinMano(llamada.participants()?.[ev.fromId]?.user_name) || quien
                } catch {
                  /* sin nombre */
                }
                toast(`✋ ${quien} ha levantado la mano`)
              }
            } else delete manoDesde.current[ev.fromId]
            window.setTimeout(recalcularManos, 400)
          } else if (d.nawar === 'bajar-mano') {
            ponerMiManoRef.current(false, true)
          }
        })
        for (const ev of ['joined-meeting', 'participant-joined', 'participant-updated', 'participant-left'] as const) {
          escuchar(ev, () => vivo && recalcularManos())
        }
        escuchar('left-meeting', () => {
          if (!vivo) return
          setDentro(false)
          router.push(volver)
        })
        // ¿Se está grabando? (02/11/2026)
        escuchar('recording-started', () => vivo && setGrabacion({ estado: 'grabando' }))
        escuchar('recording-stopped', () => {
          if (!vivo) return
          setGrabacion({ estado: 'parada' })
          // Nadie la para a mano (no hay botón): si se ha parado, es que Daily
          // la ha cortado (todos sin cámara ni micro unos minutos, tiempo
          // máximo…). El anfitrión la vuelve a poner. Con un poco de azar para
          // que dos anfitriones no lo intenten a la vez.
          grabarDeNuevo(3000 + Math.random() * 3000)
        })
        escuchar('recording-error', (ev: any) => {
          const motivo = String(ev?.errorMsg || ev?.error || 'Daily no ha podido grabar')
          // Otra persona ya la había empezado: no es un fallo.
          if (/already|in progress|ya/i.test(motivo)) return
          if (!vivo) return
          // «idle-timeout» (12/11/2026): Daily la corta cuando nadie tiene la
          // cámara ni el micro encendidos un rato. No es un fallo: se había
          // quedado como error y ya no se volvía a grabar en toda la clase.
          // Se vuelve a poner, como cuando se para.
          if (/idle/i.test(motivo)) {
            setGrabacion({ estado: 'parada' })
            grabarDeNuevo(3000 + Math.random() * 3000)
            return
          }
          // Se quejó al volver a grabar con las opciones: una vez más, sin ellas.
          if (ultimaConOpciones && conOpciones) {
            conOpciones = false
            ultimo = 0
            setGrabacion({ estado: 'parada' })
            grabarDeNuevo(2000)
            return
          }
          setGrabacion({ estado: 'error', motivo })
        })
        if (entrada.grabar) {
          // Si a los 6 s nadie la ha empezado, la empieza el anfitrión.
          escuchar('joined-meeting', () => grabarDeNuevo(6000))
        }
      } catch {
        if (vivo) setSinLibreria(true)
        return
      }
      if (reutilizada) {
        // De vuelta de la esquina: ya está dentro. Se ponen al día las manos
        // y, si toca, la grabación (si ya graba, Daily dice «ya está» y nada).
        let ya = false
        try {
          ya = llamada.meetingState() === 'joined-meeting'
        } catch {
          /* cerrándose */
        }
        setDentro(ya)
        recalcularManos()
        if (ya && entrada.grabar) grabarDeNuevo(6000)
        return
      }
      // Si entrar falla (entrada caducada…), Daily lo enseña dentro de la sala.
      llamada.join({ url: entrada.url, token: entrada.token }).catch(() => {})
    })()
    return () => {
      vivo = false
      window.clearTimeout(espera)
      llamadaRef.current = null
      quitar.forEach((f) => f())
      // Irse de la página: dentro de la llamada, pasa a la esquina; si no, se
      // cierra (lib/nawar/llamadaViva.ts).
      if (llamada) LV.soltar(llamada)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entrada, sinLibreria])

  // El alumno (quien no es anfitrión): ¿hay hoja del profe para todas las salas?
  const veHoja = !!entrada && !entrada.anfitrion && !!token
  useEffect(() => {
    if (!veHoja) return
    let vivo = true
    let version = 0
    let url = ''
    const mirar = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const e = await getHojaComun(curso, token)
        if (!vivo) return
        if (!e.activo) {
          if (version) {
            version = 0
            setHoja(null)
          }
          return
        }
        if (e.version === version) return
        const nueva = await fotoHojaComun(curso, e.version, token)
        if (!vivo) return URL.revokeObjectURL(nueva)
        const vieja = url
        version = e.version
        url = nueva
        setHoja({ version: e.version, url: nueva, por: e.por })
        if (vieja) window.setTimeout(() => URL.revokeObjectURL(vieja), 2000)
      } catch {
        /* se vuelve a mirar en 5 s */
      }
    }
    mirar()
    const t = window.setInterval(mirar, 5000)
    return () => {
      vivo = false
      window.clearInterval(t)
      if (url) URL.revokeObjectURL(url)
    }
  }, [veHoja, curso, token])
  // «Esconder» vale hasta que el profe la quita y la vuelve a enseñar.
  useEffect(() => {
    if (!hoja) setHojaEscondida(0)
  }, [hoja])
  const conHoja = !pizarra && !!hoja && !hojaEscondida
  const alternarPizarra = () => {
    if (!pizarra) return abrirPizarra()
    if (ensenando) pararEmision()
    if (aTodas) pararTodas()
    setPizarra(false)
  }
  const puedePizarra = !!entrada?.anfitrion && !error && !sinLibreria

  // Las manos y los avisos: encima de la sala o, a toda la pantalla, dentro.
  const avisos = (
    <>
      {/* Manos levantadas (17/11/2026): el equipo ve el orden y las baja. */}
      {entrada?.anfitrion && manos.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DDE6F5] bg-[#F0F5FF] px-3 py-2 text-[13px] text-[#0a1656]">
          <span className="font-semibold">✋ Manos levantadas ({manos.length})</span>
          {manos.map((m, i) => (
            <span key={m.id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5DEEE] bg-white px-2 py-1">
              <span className="font-semibold">{i + 1}.</span> {m.nombre}
              <span className="text-[#5A6480]">· {haceCuantoMano(m.desde, Date.now())}</span>
              <button onClick={() => bajarManoDe(m.id)} className="ml-1 font-semibold text-[#0b2da0] hover:underline">
                Bajar
              </button>
            </span>
          ))}
          {manos.length > 1 ? (
            <button onClick={() => bajarManoDe()} className="ml-auto font-semibold text-[#0b2da0] hover:underline">
              Bajar todas
            </button>
          ) : null}
        </div>
      ) : null}
      {!entrada?.anfitrion && miMano ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#DDE6F5] bg-[#F0F5FF] px-3 py-2 text-[13px] text-[#0a1656]">
          <span>✋ Tienes la mano levantada. El profe lo ve y te dará la palabra.</span>
          <button onClick={() => ponerMiMano(false)} className="ml-auto font-semibold text-[#0b2da0] hover:underline">
            Bajar la mano
          </button>
        </div>
      ) : null}

      {/* Solo el equipo ve por qué no se graba; el alumno, nada. */}
      {grabacion.estado === 'error' && entrada?.anfitrion ? (
        <p className="bg-[#FFFBF2] text-[#8A6A2A] rounded-xl px-3 py-2 text-[13px] flex items-start gap-2">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" /> No se está grabando. Lo que dice Daily: {grabacion.motivo}
        </p>
      ) : null}

      {entrada?.aviso && entrada.anfitrion && (
        <p className="bg-[#FFFBF2] text-[#8A6A2A] rounded-xl px-3 py-2 text-[13px] flex items-start gap-2">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" /> {entrada.aviso}
        </p>
      )}
    </>
  )

  return (
    <div className="w-full px-3 sm:px-6 py-3 sm:py-4 flex flex-col gap-3 min-h-0">
      <div className={amplia ? 'hidden' : 'flex items-center gap-3 flex-wrap'}>
        <Link
          href={volver}
          className="solo-web inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#025dc7] hover:text-[#1D0084]"
        >
          <ArrowLeft size={16} /> Volver al curso
        </Link>
        <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
          {entrada?.curso ? `Sala · ${entrada.curso}` : 'Sala en directo'}
        </h1>
        {/* El equipo ve de qué grupo es (Groep rood / blauw), 16/11/2026. */}
        {soyEquipo || entrada?.anfitrion ? <EtiquetaCurso texto={ajustesDirecto(org?.config?.config, `course_${curso}`).etiqueta} /> : null}
        {puedePizarra ? (
          <button
            onClick={alternarPizarra}
            className={`ml-auto inline-flex items-center gap-1.5 h-8 px-3 rounded-md border text-[13px] font-semibold ${
              pizarra ? 'border-[#0b2da0] bg-[#0b2da0] text-white' : 'border-[#0b2da0] bg-white text-[#0b2da0] hover:bg-[#F0F5FF]'
            }`}
            title="Abrir la presentación de la semana al lado de la llamada, escribir encima y enseñarla"
          >
            <PenLine size={14} /> {pizarra ? 'Cerrar la pizarra' : 'Pizarra'}
          </button>
        ) : null}
        {entrada && !error && soyEquipo ? (
          <button
            onClick={apagar}
            disabled={cambiando}
            className={`${entrada?.anfitrion && !sinLibreria ? '' : 'ml-auto '}inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#DC2626] text-[13px] font-semibold text-white shadow-sm hover:bg-[#B91C1C] disabled:opacity-60`}
            title={t('Al acabar la clase: que nadie más pueda entrar')}
          >
            <Power size={14} /> Apagar la sala
          </button>
        ) : null}
        {entrada && !error ? (
          <button
            onClick={alternarGrande}
            className={`${(entrada?.anfitrion && !sinLibreria) || soyEquipo ? '' : 'ml-auto '}inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#D1D5DB] bg-white text-[13px] font-medium text-gray-800 hover:bg-[#F9FAFB]`}
          >
            <Maximize2 size={14} /> Pantalla completa
          </button>
        ) : null}
      </div>

      {amplia ? null : avisos}

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-[13.5px] flex items-start gap-2 max-w-xl">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>
            {error}
            <br />
            <button onClick={() => window.location.reload()} className="font-semibold underline mr-4">
              Volver a intentarlo
            </button>
            <Link href={volver} className="font-semibold underline">
              Volver al curso
            </Link>
          </span>
        </div>
      ) : !entrada && esperando ? (
        <div className="max-w-xl rounded-2xl border border-[#DDE6F5] bg-white px-5 py-6">
          <p className="flex items-center gap-2 text-[16px] font-semibold text-[#0a1656]">
            <Loader2 size={18} className="animate-spin text-[#0b2da0]" /> {t('La clase aún no ha comenzado')}
          </p>
          <p className="mt-2 text-[14px] leading-relaxed text-[#171a2e]">
            Empieza en cuanto el profe abra la sala. No hace falta recargar: quédate en esta página y entrarás automáticamente.
          </p>
          {soyEquipo ? (
            <button
              onClick={encender}
              disabled={cambiando}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {cambiando ? <Loader2 size={16} className="animate-spin" /> : <Power size={16} />} Encender la sala y entrar
            </button>
          ) : null}
        </div>
      ) : !entrada ? (
        <div className="flex items-center gap-2 text-[14px] text-[#5A6480] py-10">
          <Loader2 size={18} className="animate-spin" /> Preparando la sala…
        </div>
      ) : (
        <>
          {/* Pantalla completa: la misma caja, a toda la ventana (la llamada no se corta). */}
          <div
            className={
              amplia
                ? `sala-entera ${inmersiva ? 'sala-movil' : ''} ${pizarra || conHoja ? 'sala-con-hoja' : ''}`
                : `relative ${pizarra || conHoja ? 'grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]' : ''}`
            }
          >
            {amplia ? (
              <div className="sala-cabecera">
                <BarraSala
                  titulo={nombreCurso || 'Clase en directo'}
                  movil={inmersiva}
                  onSalir={inmersiva ? () => router.push(volver) : alternarGrande}
                  pizarra={puedePizarra ? { abierta: pizarra, alternar: alternarPizarra } : null}
                  apagar={soyEquipo ? { ocupado: cambiando, hacer: apagar } : null}
                  hoja={hoja && hojaEscondida ? () => setHojaEscondida(0) : null}
                />
                <div className="sala-avisos">{avisos}</div>
              </div>
            ) : null}
            {pizarra ? (
              <div
                className={`min-w-0 overflow-hidden rounded-2xl border bg-white ${ensenando ? 'border-[#B4413C] ring-2 ring-[#B4413C]/30' : 'border-[#DDE6F5]'} ${amplia ? 'h-full min-h-0' : ALTO}`}
              >
                {semanas === null ? (
                  <div className="flex h-full items-center justify-center gap-2 text-[14px] text-[#5A6480]">
                    <Loader2 size={18} className="animate-spin" /> Buscando la semana…
                  </div>
                ) : !semanaId ? (
                  // Hoy no hay sesión creada de esta clase: no se abre otra en
                  // silencio. Se crea la de hoy o se elige otra a sabiendas.
                  <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                    <p className="text-[16px] font-semibold text-[#0a1656]">
                      {t('Hoy no hay ninguna clase creada')}
                      {nombreCurso ? ` de ${nombreCurso}` : ''}
                    </p>
                    <p className="max-w-[440px] text-[13.5px] leading-relaxed text-[#5A6480]">
                      {t('La pizarra guarda la presentación y lo que escribas en la clase de un día concreto. Crea la de hoy y todo quedará en su sitio; o abre la de otro día si es esa la que quieres.')}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                      <button
                        onClick={crearSesionDeHoy}
                        disabled={creandoHoy || !hoy}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-60"
                      >
                        {creandoHoy ? <Loader2 size={15} className="animate-spin" /> : null}
                        {t('Crear la clase de hoy')}
                      </button>
                      {otraSesion ? (
                        <button
                          onClick={() => setSemanaId(otraSesion.id)}
                          disabled={creandoHoy}
                          className="inline-flex h-10 items-center rounded-lg border border-[#D5DEEE] bg-white px-4 text-[14px] font-semibold text-[#0a1656] hover:bg-[#F7F9FD] disabled:opacity-60"
                        >
                          Usar la del {diaDeSesion(otraSesion.fecha)}
                          {otraSesion.tema ? ` · ${otraSesion.tema}` : ''}
                        </button>
                      ) : null}
                    </div>
                    {opcionesSemana.length > 1 ? (
                      <label className="mt-1 flex w-full max-w-[420px] flex-col items-center gap-1.5 text-[12.5px] text-[#5A6480] sm:w-auto sm:flex-row sm:gap-2">
                        <span className="shrink-0">U otra:</span>
                        <select
                          value=""
                          onChange={(e) => e.target.value && setSemanaId(Number(e.target.value))}
                          className="w-full min-w-0 rounded-md border border-[#D5DEEE] bg-white px-2 py-1 text-[12.5px] text-[#0a1656] sm:w-auto"
                        >
                          <option value="">Elegir…</option>
                          {opcionesSemana.map((x) => (
                            <option key={x.id} value={x.id}>
                              {diaCorto(x.fecha)}
                              {x.tema ? ` · ${x.tema}` : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex h-full flex-col">
                    {ensenando ? (
                      <div className="flex shrink-0 items-center gap-2 border-b border-[#F3D3D1] bg-[#FDF3F2] px-3 py-1.5 text-[12.5px] font-semibold text-[#9B2C26]">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-[#B4413C]" /> Los alumnos ven esta página en la llamada
                      </div>
                    ) : (
                      // Siempre a la vista: de qué clase y de qué día es esta
                      // pizarra (lo que se suba o se escriba queda en ESA).
                      <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-[#E2E8F4] bg-[#F7F9FD] px-3 py-1.5 text-[12.5px] text-[#5A6480]">
                        <span className="font-semibold text-[#0a1656]">{rotuloDeSesion(nombreCurso, sesionAbierta?.fecha || '', hoy)}</span>
                        {sesionAbierta && sesionAbierta.fecha !== hoy ? (
                          <span className="font-semibold text-[#8A6A2A]">· no es la de hoy</span>
                        ) : null}
                        {opcionesSemana.length > 1 ? (
                          <label className="ml-auto flex items-center gap-1.5">
                            <span className="max-sm:hidden">Cambiar:</span>
                            <select
                              value={semanaId}
                              onChange={(e) => {
                                if (ensenando) pararEmision()
                                if (aTodas) pararTodas()
                                setSemanaId(Number(e.target.value))
                              }}
                              aria-label={t('De qué clase es la pizarra')}
                              className="max-w-[230px] rounded-md border border-[#D5DEEE] bg-white px-2 py-1 text-[12.5px] text-[#0a1656]"
                            >
                              {opcionesSemana.map((x) => (
                                <option key={x.id} value={x.id}>
                                  {diaCorto(x.fecha)}
                                  {x.fecha === hoy ? ' (hoy)' : ''}
                                  {x.tema ? ` · ${x.tema}` : ''}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : null}
                      </div>
                    )}
                    <div className="min-h-0 flex-1">
                      {/* Cortafuegos (23/11/2026): si la pizarra se rompe, se
                          rompe SOLO la pizarra. Sin esto, React tiraba la página
                          entera de la sala, la llamada se cortaba y el profe
                          salía de la clase («lo expulsa al escribir»). */}
                      <SafeArea nombre="la pizarra" key={`zona-${semanaId}`}>
                      <PizarraClase
                        key={semanaId}
                        semanaId={String(semanaId)}
                        enSala={{
                          ensenando,
                          // En local no hay Daily: las pruebas fingen estar dentro.
                          puede: dentro || (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined' && !!(window as any).__salaDentro),
                          alternar: alternarEmision,
                          lienzo: ponerLienzo,
                          cerrar: () => {
                            if (ensenando) pararEmision()
                            if (aTodas) pararTodas()
                            setPizarra(false)
                          },
                          todas: { activo: aTodas, alternar: alternarTodas, enviar: enviarATodas },
                        }}
                      />
                      </SafeArea>
                    </div>
                  </div>
                )}
              </div>
            ) : conHoja && hoja ? (
              <div className={`min-w-0 overflow-hidden rounded-2xl border border-[#DDE6F5] bg-white flex flex-col ${amplia ? 'h-full min-h-0' : 'h-[55vh] lg:h-[calc(100dvh-150px)] lg:min-h-[460px]'}`}>
                <div className="flex shrink-0 items-center gap-2 border-b border-[#E2E8F4] bg-[#F7F9FD] px-3 py-1.5 text-[12.5px] text-[#5A6480]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#0b2da0]" />
                  <span className="font-semibold text-[#0a1656]">{hoja.por ? `La hoja de ${hoja.por}` : 'La hoja del profe'}</span>
                  <span className="max-sm:hidden">· se actualiza sola</span>
                  <button onClick={() => setHojaGrande(true)} className="ml-auto inline-flex items-center gap-1 font-semibold text-[#0b2da0] hover:underline">
                    <ZoomIn size={14} /> Ampliar
                  </button>
                  <button onClick={() => setHojaEscondida(hoja.version)} className="inline-flex items-center gap-1 font-semibold text-[#5A6480] hover:text-[#0a1656]">
                    <EyeOff size={14} /> Esconder
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto bg-[#EEF2F9] p-2">
                  <img src={hoja.url} alt="La hoja del profe" className="mx-auto block w-full max-w-[1000px] rounded-md bg-white shadow-sm" />
                </div>
              </div>
            ) : null}
            {sinLibreria ? (
              <iframe
                onLoad={() => setDentro(true)}
                title="Sala en directo"
                src={`${entrada.url}?t=${encodeURIComponent(entrada.token)}`}
                allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
                className={`w-full bg-[#070B33] ${amplia ? 'h-full min-h-0' : `rounded-2xl border border-[#DDE6F5] ${ALTO}`}`}
              />
            ) : (
              <div
                ref={contenedor}
                className={`w-full overflow-hidden bg-[#070B33] ${amplia ? 'h-full min-h-0' : `rounded-2xl ${pizarra || conHoja ? 'h-[360px] lg:h-[calc(100dvh-150px)] lg:min-h-[460px]' : ALTO}`}`}
              />
            )}
          </div>
          {hoja && hojaEscondida && !amplia ? (
            <button onClick={() => setHojaEscondida(0)} className="self-start text-[13px] font-semibold text-[#0b2da0] hover:underline">
              Ver la hoja del profe
            </button>
          ) : null}
          {hojaGrande && hoja ? (
            <EnElCuerpo>
              <div className="fixed inset-0 z-[999] flex flex-col bg-[#070B33]/95" onClick={() => setHojaGrande(false)}>
                <div className="flex shrink-0 justify-end p-3">
                  <button onClick={() => setHojaGrande(false)} className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0a1656]">
                    <X size={15} /> Cerrar
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto px-3 pb-3" onClick={(e) => e.stopPropagation()}>
                  <img src={hoja.url} alt="La hoja del profe" className="mx-auto block w-full max-w-[1400px] rounded-md bg-white" />
                </div>
              </div>
            </EnElCuerpo>
          ) : null}
          <p className={amplia ? 'hidden' : 'text-[12px] text-[#5A6480]'}>
            Entras como <strong className="text-gray-900">{entrada.nombre}</strong>
            {entrada.anfitrion ? ' (anfitrión: puedes silenciar y compartir pantalla)' : ''}. Si el navegador te
            pregunta por la cámara y el micrófono, dale a «Permitir». ¿Una pregunta? Pulsa «Levantar la mano» en la barra de la llamada.
          </p>
        </>
      )}
    </div>
  )
}

/** La barra de la clase a toda la pantalla (25/12/2026). */
function BarraSala({
  titulo,
  movil,
  onSalir,
  pizarra,
  apagar,
  hoja,
}: {
  titulo: string
  movil: boolean
  onSalir: () => void
  pizarra: { abierta: boolean; alternar: () => void } | null
  apagar: { ocupado: boolean; hacer: () => void } | null
  hoja: (() => void) | null
}) {
  const boton = 'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-white'
  return (
    <div className="flex h-12 items-center gap-2">
      {movil ? (
        <button onClick={onSalir} className="-ml-1 inline-flex h-11 w-11 shrink-0 items-center justify-center text-white" aria-label="Minimizar la clase y volver al curso">
          <ChevronDown size={26} />
        </button>
      ) : null}
      <h1 className="min-w-0 flex-1 truncate text-[16px] font-semibold text-white">{titulo}</h1>
      {hoja ? (
        <button onClick={hoja} className={`${boton} bg-white/15`}>
          Ver la hoja
        </button>
      ) : null}
      {pizarra ? (
        <button onClick={pizarra.alternar} className={`${boton} ${pizarra.abierta ? 'bg-[#4DA3FF] !text-[#0A1656]' : 'bg-white/15'}`} aria-pressed={pizarra.abierta}>
          <PenLine size={15} /> Pizarra
        </button>
      ) : null}
      {apagar ? (
        <button onClick={apagar.hacer} disabled={apagar.ocupado} className={`${boton} bg-[#DC2626] disabled:opacity-60`} aria-label="Apagar la sala">
          <Power size={15} /> {movil ? null : 'Apagar la sala'}
        </button>
      ) : null}
      {movil ? null : (
        <button onClick={onSalir} className={`${boton} bg-white !text-[#0a1656]`}>
          <Minimize2 size={15} /> Salir de pantalla completa
        </button>
      )}
    </div>
  )
}
