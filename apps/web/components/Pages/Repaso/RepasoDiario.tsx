'use client'

/**
 * El repaso diario de 5 minutos (20/12/2026). Las preguntas salen de
 * `lib/nawar/repasoDiario.ts` con lo que el alumno ya ha hecho en la formación;
 * al terminar se guarda en `/student/repaso` (día, racha y lo fallado, que
 * vuelve antes). Las frases para decir usan «Dilo tú» (grabarse y oírse).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, X, SpeakerHigh, Microphone, Lightning, ArrowCounterClockwise, Leaf } from '@phosphor-icons/react'
import { LESSONS, MODULES } from '@/lib/exercises-app/courseData'
import { armarRepaso, leccionesVistas, TOTAL_PREGUNTAS, type PreguntaRepaso } from '@/lib/nawar/repasoDiario'
import { useStudentInsights } from '@/hooks/queries/useStudentInsights'
import { useRepaso, guardarRepaso } from '@services/student/repaso'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import DiloTu, { decirNl, parar, useSonando, useRepetirUltimo, olvidarUltimo, OndasSonido } from '@components/Objects/Grabar/DiloTu'
import { pedirAudio, urlVoz } from '@/lib/nawar/vozPrecarga'

const ordenModulo = new Map(MODULES.map((m) => [m.id, m.order]))
const LECCIONES = [...LESSONS].sort(
  (a, b) =>
    (ordenModulo.get(a.moduleId) ?? 99) - (ordenModulo.get(b.moduleId) ?? 99) ||
    Number(!!a.isExtra) - Number(!!b.isExtra) ||
    a.order - b.order,
)

const CAJA = 'rounded-2xl border border-[#E4E8F2] bg-white'

export default function RepasoDiario() {
  const router = useRouter()
  const session = useLHSession() as any
  const userId = session?.data?.user?.id ?? ''
  const { data: insights, isLoading: cargandoInsights } = useStudentInsights()
  const { repaso, mutate, token } = useRepaso()
  const [fase, setFase] = useState<'inicio' | 'preparar' | 'jugando' | 'fin'>('inicio')
  const [preguntas, setPreguntas] = useState<PreguntaRepaso[]>([])
  const [i, setI] = useState(0)
  const [resultados, setResultados] = useState<{ id: string; ok: boolean }[]>([])
  const [hablados, setHablados] = useState(0)
  const [final, setFinal] = useState<{ racha: number } | null>(null)
  // Al irse del repaso se para lo que suene (o esté a punto).
  useEffect(() => () => {
    parar()
    olvidarUltimo()
  }, [])
  // En la app, arriba pone «Repaso diario» mientras se juega (antes se quedaba
  // el título de la pantalla de antes, «Prepárate en 10 segundos»).
  useEffect(() => {
    const poner = (t: string) => {
      ;(window as any).__nawarTituloApp = t
      window.dispatchEvent(new Event('nawar-titulo-app'))
    }
    if (fase !== 'jugando') return
    poner('Repaso diario')
    return () => poner('')
  }, [fase])

  const armadas = useMemo(() => {
    if (!insights || !repaso) return null
    const claves = [
      ...Object.keys(insights.attempts || {}),
      ...(insights.completions || []).map((c) => c.lesson_id),
    ]
    const pos = (insights.progress?.current_position || {}) as Record<string, any>
    if (pos.lessonId) claves.push(String(pos.lessonId))
    const fallados = Object.values(insights.attempts || {}).flatMap((a) => a.failedLabels || [])
    const vistas = leccionesVistas(LECCIONES, claves)
    return armarRepaso({ lecciones: LECCIONES, vistas, fallados, memoria: repaso.palabras || {}, semilla: `${repaso.hoy}:${userId}` })
  }, [insights, repaso, userId])

  function empezar() {
    if (!armadas?.length) return
    parar()
    olvidarUltimo()
    setPreguntas(armadas)
    setI(0)
    setResultados([])
    setHablados(0)
    setFinal(null)
    setFase('jugando')
    // Las primeras voces, ya pedidas.
    for (const p of armadas.slice(0, 4)) {
      const nl = p.nl
      if (nl) void pedirAudio(nl, urlVoz(nl))
    }
  }

  async function siguiente(r?: { id: string; ok: boolean }, hablo?: boolean) {
    const res = r ? [...resultados, r] : resultados
    const hab = hablados + (hablo ? 1 : 0)
    parar()
    olvidarUltimo()
    setResultados(res)
    setHablados(hab)
    const n = preguntas[i + 2]
    const nl = n?.nl
    if (nl) void pedirAudio(nl, urlVoz(nl))
    if (i + 1 < preguntas.length) {
      setI(i + 1)
      return
    }
    setFase('fin')
    const guardado = token ? await guardarRepaso(token, res, hab) : null
    if (guardado) {
      setFinal({ racha: guardado.racha })
      void mutate(guardado, { revalidate: false })
    } else {
      setFinal({ racha: repaso?.racha || 0 })
    }
  }

  // ── Antes de empezar ──
  if (fase === 'inicio') {
    const listo = !!armadas
    return (
      <div className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-6 sm:pt-10">
        <div className={`${CAJA} px-5 py-6 sm:px-7 sm:py-8`}>
          <p className="text-[13px] font-semibold text-[#0b2da0]">Repaso diario</p>
          <h1 className="mt-1 text-[26px] font-semibold leading-tight text-[#0B1020] sm:text-[30px]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
            {repaso?.hecho_hoy ? 'Hoy ya has repasado' : 'Tu repaso de hoy'}
          </h1>
          <p className="mt-2 text-[15px] text-[#4B5565]">
            {repaso?.hecho_hoy
              ? 'Puedes hacerlo otra vez si quieres. Mañana te esperan otras preguntas.'
              : `${TOTAL_PREGUNTAS} preguntas · unos 5 minutos · con lo que ya has visto en la formación.`}
          </p>
          {!!repaso?.racha && (
            <p className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B1020]">
              <Lightning size={18} weight="fill" className="text-[#0b2da0]" />
              {repaso.racha === 1 ? '1 día de repaso' : `${repaso.racha} días seguidos`}
            </p>
          )}
          <ul className="mt-5 space-y-3 text-[14.5px] text-[#0B1020]">
            <li className="flex items-start gap-3">
              <Check size={18} weight="bold" className="mt-0.5 shrink-0 text-[#0b2da0]" />
              Palabras de tus lecciones, por escrito y de oído
            </li>
            <li className="flex items-start gap-3">
              <ArrowCounterClockwise size={18} weight="bold" className="mt-0.5 shrink-0 text-[#0b2da0]" />
              Lo que fallaste: vuelve hasta que te sale
            </li>
            <li className="flex items-start gap-3">
              <Microphone size={18} weight="bold" className="mt-0.5 shrink-0 text-[#0b2da0]" />
              Dos frases en voz alta: te grabas y te comparas con la versión correcta
            </li>
          </ul>
          <button
            type="button"
            disabled={!listo || !armadas?.length}
            onClick={() => setFase('preparar')}
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2da0] px-5 py-3.5 text-[16px] font-semibold text-white disabled:opacity-50"
          >
            {listo ? (repaso?.hecho_hoy ? 'Repasar otra vez' : 'Empezar') : 'Preparando tu repaso…'}
            {listo && <ArrowRight size={18} weight="bold" />}
          </button>
          {listo && !armadas?.length && !cargandoInsights && (
            <p className="mt-3 text-[13px] text-[#5A6480]">Empieza la primera lección de la formación y aquí tendrás tu repaso.</p>
          )}
        </div>
      </div>
    )
  }

  // ── Antes de empezar (21/12/2026; usuario: «una pantalla antes de comenzar…
  // sube el volumen… que esté en un lugar tranquilo para corregir mejor su
  // pronunciación»). ──
  if (fase === 'preparar') {
    return <AntesDeEmpezar onEmpezar={empezar} onVolver={() => setFase('inicio')} />
  }

  // ── Al terminar ──
  if (fase === 'fin') {
    const bien = resultados.filter((r) => r.ok).length
    return (
      <div className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-6 sm:pt-10">
        <div className={`${CAJA} px-5 py-8 text-center sm:px-7`}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#16A34A] text-[#16A34A]">
            <Check size={28} weight="bold" />
          </div>
          <h1 className="mt-4 text-[26px] font-semibold text-[#0B1020]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
            ¡Repaso hecho!
          </h1>
          <p className="mt-2 text-[15px] text-[#4B5565]">
            {bien} de {resultados.length} bien
            {hablados ? ` · ${hablados} ${hablados === 1 ? 'frase dicha' : 'frases dichas'} en voz alta` : ''}
          </p>
          {final && final.racha > 0 && (
            <p className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#0B1020]">
              <Lightning size={18} weight="fill" className="text-[#0b2da0]" />
              {final.racha === 1 ? 'Primer día de tu racha' : `${final.racha} días seguidos`}
            </p>
          )}
          <p className="mt-2 text-[13.5px] text-[#5A6480]">Lo que has fallado vuelve mañana.</p>
          <div className="mt-7 flex flex-col gap-2">
            <Link href="/" className="inline-flex items-center justify-center rounded-xl bg-[#0b2da0] px-5 py-3.5 text-[16px] font-semibold text-white">
              Volver al Inicio
            </Link>
            <Link href="/courses" className="inline-flex items-center justify-center rounded-xl border border-[#E4E8F2] px-5 py-3 text-[15px] font-semibold text-[#0B1020]">
              Seguir con la formación
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ── Jugando ──
  const p = preguntas[i]
  return (
    <div className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-4 sm:pt-8">
      <div className="mb-4 flex items-center gap-3">
        <button type="button" onClick={() => router.push('/')} aria-label="Salir del repaso" className="shrink-0 text-[#5A6480]">
          <X size={22} />
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E9EDF5]">
          <div className="h-full rounded-full bg-[#0b2da0] transition-all duration-300" style={{ width: `${(i / preguntas.length) * 100}%` }} />
        </div>
        <span className="shrink-0 text-[13px] font-medium tabular-nums text-[#5A6480]">
          {i + 1}/{preguntas.length}
        </span>
        <BotonOtraVez />
      </div>
      <div className={`${CAJA} px-5 py-6 sm:px-7`}>
        <p className="mb-3 text-[12px] font-medium text-[#8A93A3]">{p.leccion}</p>
        {p.tipo === 'decir' ? (
          <DecirPaso key={p.id} p={p} onSiguiente={(ok) => siguiente({ id: p.id, ok }, true)} />
        ) : (
          <ElegirPaso key={p.id} p={p} onSiguiente={(ok) => siguiente({ id: p.id, ok })} />
        )}
      </div>
    </div>
  )
}

function ElegirPaso({ p, onSiguiente }: { p: Extract<PreguntaRepaso, { tipo: 'elegir' | 'oir' }>; onSiguiente: (ok: boolean) => void }) {
  const [elegida, setElegida] = useState<string | null>(null)
  const suena = useSonando()
  const sono = useRef(false)

  // De oído: suena al entrar (y siempre con el botón, por si el móvil no deja).
  useEffect(() => {
    if (p.tipo === 'oir' && !sono.current) {
      sono.current = true
      const t = setTimeout(() => void decirNl(p.nl), 250)
      return () => clearTimeout(t)
    }
  }, [p])

  function elegir(o: string) {
    if (elegida) return
    setElegida(o)
    const nl = p.nl
    if (nl) void decirNl(nl)
  }

  const ok = elegida === p.correcta
  return (
    <div>
      {p.tipo === 'oir' ? (
        <div className="flex flex-col items-center text-center">
          <p className="text-[13px] font-semibold text-[#5A6480]">¿Qué significa?</p>
          <button
            type="button"
            onClick={() => void decirNl(p.nl)}
            className="relative mt-3 flex h-20 w-20 items-center justify-center rounded-full bg-[#0b2da0] text-white active:scale-95"
            aria-label="Escuchar otra vez"
          >
            {suena && <span className="absolute inset-0 animate-ping rounded-full bg-[#0b2da0]/25" />}
            {suena ? <OndasSonido className="relative scale-150" /> : <SpeakerHigh size={34} weight="fill" />}
          </button>
          <p className="mt-4 h-5 text-[14px] font-medium text-[#0b2da0]">{suena ? 'Sonando…' : 'Escuchar otra vez'}</p>
          <p className={`mt-3 min-h-[28px] text-[20px] font-semibold text-[#0B1020] transition-opacity ${elegida ? 'opacity-100' : 'opacity-0'}`}>{p.nl}</p>
        </div>
      ) : (
        <p className="text-[20px] font-semibold leading-snug text-[#0B1020] sm:text-[22px]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
          {p.enunciado}
        </p>
      )}
      <div className="mt-5 grid gap-2">
        {p.opciones.map((o) => {
          const esLaBuena = o === p.correcta
          const estilo = !elegida
            ? 'border-[#E4E8F2] bg-white text-[#0B1020] active:bg-[#F4F6FB]'
            : esLaBuena
              ? 'border-[#16A34A] bg-[#F0FBF4] text-[#0B1020]'
              : o === elegida
                ? 'border-[#DC2626] bg-[#FEF2F2] text-[#0B1020]'
                : 'border-[#E4E8F2] bg-white text-[#8A93A3]'
          return (
            <button
              key={o}
              type="button"
              onClick={() => elegir(o)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-[16px] font-medium transition-colors ${estilo}`}
            >
              <span>{o}</span>
              {elegida && esLaBuena && <Check size={18} weight="bold" className="shrink-0 text-[#16A34A]" />}
              {elegida && o === elegida && !esLaBuena && <X size={18} weight="bold" className="shrink-0 text-[#DC2626]" />}
            </button>
          )
        })}
      </div>
      {elegida && (
        <div className="mt-5">
          <p className={`text-[15px] font-semibold ${ok ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>{ok ? '¡Bien!' : `Era «${p.correcta}»`}</p>
          {p.tipo === 'elegir' && p.explicacion && <p className="mt-1 text-[14px] leading-relaxed text-[#4B5565]">{p.explicacion}</p>}
          <button
            type="button"
            onClick={() => onSiguiente(ok)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2da0] px-5 py-3.5 text-[16px] font-semibold text-white"
          >
            Siguiente <ArrowRight size={18} weight="bold" />
          </button>
        </div>
      )}
    </div>
  )
}

function DecirPaso({ p, onSiguiente }: { p: Extract<PreguntaRepaso, { tipo: 'decir' }>; onSiguiente: (ok: boolean) => void }) {
  const [ok, setOk] = useState<boolean | null>(null)
  return (
    <div>
      <DiloTu es={p.es} nl={p.nl} onResultado={setOk} />
      {ok !== null && (
        <button
          type="button"
          onClick={() => onSiguiente(ok)}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2da0] px-5 py-3.5 text-[16px] font-semibold text-white"
        >
          Siguiente <ArrowRight size={18} weight="bold" />
        </button>
      )}
    </div>
  )
}

/**
 * Arriba a la derecha mientras se juega: escuchar otra vez lo último que ha
 * sonado en esta pregunta. Apagado hasta que suena algo: en una pregunta
 * escrita, oírlo antes de contestar daría la respuesta.
 */
function BotonOtraVez() {
  const suena = useSonando()
  const repetir = useRepetirUltimo()
  return (
    <button
      type="button"
      onClick={() => repetir?.()}
      disabled={!repetir}
      aria-label="Escuchar otra vez"
      title="Escuchar otra vez"
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95 ${
        suena
          ? 'border-[#0b2da0] bg-[#0b2da0] text-white'
          : repetir
            ? 'border-[#D9DFEA] bg-white text-[#0b2da0]'
            : 'border-[#E9EDF5] bg-transparent text-[#B9C3D6]'
      }`}
    >
      {suena ? <OndasSonido className="scale-90" /> : <SpeakerHigh size={20} weight="fill" />}
    </button>
  )
}

/** La pantalla de antes de empezar: volumen, sitio tranquilo y micrófono. */
function AntesDeEmpezar({ onEmpezar, onVolver }: { onEmpezar: () => void; onVolver: () => void }) {
  const suena = useSonando()
  const [probado, setProbado] = useState(false)
  const filas = [
    {
      icono: <SpeakerHigh size={26} weight="fill" />,
      titulo: 'Sube el volumen',
      texto: 'Vas a escuchar palabras y frases en neerlandés.',
      extra: (
        <button
          type="button"
          onClick={() => {
            setProbado(true)
            void decirNl('Goedemorgen! Hoe gaat het?')
          }}
          className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#D9DFEA] bg-white px-3.5 py-1.5 text-[14px] font-medium text-[#0B1020] active:bg-[#F3F5FA]"
        >
          {suena ? <OndasSonido className="text-[#0b2da0]" /> : <SpeakerHigh size={16} weight="fill" className="text-[#0b2da0]" />}
          {suena ? 'Sonando…' : probado ? 'Probar otra vez' : 'Probar el sonido'}
        </button>
      ),
    },
    {
      icono: <Leaf size={26} weight="fill" />,
      titulo: 'Busca un sitio tranquilo',
      texto: 'Sin ruido de fondo se te oye mejor, y así corriges mejor tu pronunciación.',
    },
    {
      icono: <Microphone size={26} weight="fill" />,
      titulo: 'Ten el micrófono a mano',
      texto: 'Al final dirás dos frases en voz alta. El móvil te pedirá permiso para usar el micrófono.',
    },
  ]
  return (
    <div className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-6 sm:pt-10">
      <div className={`${CAJA} px-5 py-6 sm:px-7 sm:py-8`}>
        <p className="text-[13px] font-semibold text-[#0b2da0]">Antes de empezar</p>
        <h1 className="mt-1 text-[26px] font-semibold leading-tight text-[#0B1020] sm:text-[30px]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
          Prepárate en 10 segundos
        </h1>
        <ul className="mt-6 space-y-5">
          {filas.map((f) => (
            <li key={f.titulo} className="flex items-start gap-4">
              <span className="mt-0.5 shrink-0 text-[#0b2da0]">{f.icono}</span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-[#0B1020]">{f.titulo}</span>
                <span className="mt-0.5 block text-[14.5px] leading-relaxed text-[#3D4560]">{f.texto}</span>
                {f.extra}
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onEmpezar}
          className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2da0] px-5 py-3.5 text-[16px] font-semibold text-white"
        >
          Estoy listo, empezar <ArrowRight size={18} weight="bold" />
        </button>
        <button type="button" onClick={onVolver} className="mt-3 w-full text-center text-[14px] text-[#3D4560]">
          Volver
        </button>
      </div>
    </div>
  )
}
