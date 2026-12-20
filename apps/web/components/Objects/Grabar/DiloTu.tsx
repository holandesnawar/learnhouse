'use client'

/**
 * «Dilo tú» (20/12/2026): una frase en español, el alumno la dice en
 * neerlandés grabándose, y luego escucha su grabación y la versión correcta,
 * una detrás de otra, para compararlas. Él mismo dice si le ha salido bien.
 *
 * La grabación se queda en su móvil (no se sube a ningún sitio) y se tira al
 * salir. Sin micrófono (no hay, o no da permiso), sale la frase para
 * escucharla y repetirla en voz alta, sin grabar.
 *
 * EN PRUEBAS (20/12/2026): a quien está en pruebas (administradores y la lista
 * de pruebas), la grabación se manda a la escuela, que la pasa a texto y le
 * pide a la IA una corrección de profe (`CorreccionIA`, abajo). A los demás,
 * nada cambia: la voz no sale del móvil.
 */
import { useEffect, useRef, useState } from 'react'
import { Microphone, Play, Stop, ArrowCounterClockwise, SpeakerHigh, Check, Sparkle, CircleNotch } from '@phosphor-icons/react'
import { pedirAudio, urlVoz } from '@/lib/nawar/vozPrecarga'
import { useEnPruebas } from '@services/novedades/novedades'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { corregirVoz, type CorreccionVoz } from '@services/student/repaso'

const TOPE_SEG = 15

let sonando: HTMLAudioElement | null = null
function parar() {
  try {
    sonando?.pause()
  } catch {}
  sonando = null
}
function sonar(url: string, rate = 1): Promise<void> {
  parar()
  return new Promise((ok) => {
    const a = new Audio(url)
    a.playbackRate = rate
    sonando = a
    a.onended = () => ok()
    a.onerror = () => ok()
    a.play().catch(() => ok())
  })
}

export async function decirNl(texto: string, rate = 1) {
  const url = (await pedirAudio(texto, urlVoz(texto))) || urlVoz(texto)
  await sonar(url, rate)
}

export default function DiloTu({
  es,
  nl,
  onResultado,
  compacto,
}: {
  es: string
  nl: string
  /** Al decir él si le ha salido bien (true) o lo repite (false). */
  onResultado?: (ok: boolean) => void
  compacto?: boolean
}) {
  const [estado, setEstado] = useState<'listo' | 'grabando' | 'grabado' | 'sinmicro'>('listo')
  const [seg, setSeg] = useState(0)
  const [miAudio, setMiAudio] = useState<string | null>(null)
  const [reproduciendo, setReproduciendo] = useState<'' | 'yo' | 'bien' | 'los-dos'>('')
  const [respondido, setRespondido] = useState<boolean | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const trozos = useRef<BlobPart[]>([])
  const reloj = useRef<any>(null)
  const enPruebas = useEnPruebas()
  const session = useLHSession() as any
  const org = useOrg() as any
  const token: string | undefined = session?.data?.tokens?.access_token
  const [ia, setIa] = useState<
    | { estado: 'nada' }
    | { estado: 'cargando' }
    | { estado: 'ok'; datos: CorreccionVoz }
    | { estado: 'error'; motivo: string }
  >({ estado: 'nada' })
  const vez = useRef(0)

  async function pedirCorreccion(blob: Blob) {
    if (!enPruebas || !token || !org?.id || !blob.size) return
    const mia = ++vez.current
    setIa({ estado: 'cargando' })
    const r = await corregirVoz(token, org.id, blob, es, nl)
    if (mia !== vez.current) return
    setIa(r.ok ? { estado: 'ok', datos: r.datos } : { estado: 'error', motivo: r.motivo })
  }

  // Pedir la voz correcta mientras habla: al terminar, suena al momento.
  useEffect(() => {
    void pedirAudio(nl, urlVoz(nl))
  }, [nl])

  useEffect(
    () => () => {
      parar()
      if (reloj.current) clearInterval(reloj.current)
      try {
        rec.current?.state === 'recording' && rec.current.stop()
      } catch {}
    },
    [],
  )
  useEffect(() => () => {
    if (miAudio) URL.revokeObjectURL(miAudio)
  }, [miAudio])

  async function grabar() {
    parar()
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setEstado('sinmicro')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream)
      trozos.current = []
      r.ondataavailable = (e) => e.data.size > 0 && trozos.current.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(trozos.current, { type: r.mimeType || 'audio/mp4' })
        const url = blob.size ? URL.createObjectURL(blob) : null
        setMiAudio(url)
        void pedirCorreccion(blob)
        setEstado('grabado')
        // Nada más parar: se oye él y luego la correcta.
        setTimeout(() => void escucharLosDos(url), 150)
      }
      r.start()
      rec.current = r
      setEstado('grabando')
      setSeg(0)
      reloj.current = setInterval(() => {
        setSeg((s) => {
          if (s + 1 >= TOPE_SEG) pararGrabacion()
          return s + 1
        })
      }, 1000)
    } catch {
      setEstado('sinmicro')
    }
  }

  function pararGrabacion() {
    if (reloj.current) clearInterval(reloj.current)
    reloj.current = null
    try {
      rec.current?.state === 'recording' && rec.current.stop()
    } catch {}
  }

  async function escucharLosDos(mio: string | null = miAudio) {
    setReproduciendo('los-dos')
    if (mio) {
      setReproduciendo('yo')
      await sonar(mio)
      await new Promise((r) => setTimeout(r, 350))
    }
    setReproduciendo('bien')
    await decirNl(nl)
    setReproduciendo('')
  }

  async function oirYo() {
    if (!miAudio) return
    setReproduciendo('yo')
    await sonar(miAudio)
    setReproduciendo('')
  }
  async function oirBien(rate = 1) {
    setReproduciendo('bien')
    await decirNl(nl, rate)
    setReproduciendo('')
  }

  function responder(ok: boolean) {
    setRespondido(ok)
    onResultado?.(ok)
  }

  const mostrarNl = estado === 'grabado' || estado === 'sinmicro'

  return (
    <div className={compacto ? '' : 'flex flex-col items-center text-center'}>
      <p className="text-[13px] font-semibold text-[#5A6480]">Dilo en neerlandés</p>
      <p className="mt-1.5 text-[20px] font-semibold leading-snug text-[#0B1020] sm:text-[22px]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
        {es}
      </p>

      {estado === 'listo' && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={grabar}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-[#0b2da0] text-white transition-transform active:scale-95"
            aria-label="Grabar"
          >
            <Microphone size={34} weight="fill" />
          </button>
          <p className="text-[13px] text-[#5A6480]">Toca y dilo en voz alta</p>
          <button type="button" onClick={() => setEstado('sinmicro')} className="mt-1 text-[12.5px] text-[#8A93A3] underline-offset-2 hover:underline">
            Ahora no puedo hablar
          </button>
        </div>
      )}

      {estado === 'grabando' && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={pararGrabacion}
            className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#DC2626] text-white"
            aria-label="Parar"
          >
            <span className="absolute inset-0 animate-ping rounded-full bg-[#DC2626]/30" />
            <Stop size={30} weight="fill" className="relative" />
          </button>
          <p className="text-[13px] font-medium text-[#DC2626]">Grabando · {seg} s</p>
          <p className="text-[12.5px] text-[#8A93A3]">Toca otra vez al terminar</p>
        </div>
      )}

      {mostrarNl && (
        <div className="mt-5 w-full max-w-[420px] text-left">
          {estado === 'grabado' && miAudio && (
            <button
              type="button"
              onClick={oirYo}
              className="flex w-full items-center gap-3 rounded-xl border border-[#E4E8F2] bg-white px-4 py-3"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${reproduciendo === 'yo' ? 'bg-[#0b2da0] text-white' : 'bg-[#F0F4FD] text-[#0b2da0]'}`}>
                <Play size={16} weight="fill" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-[#0B1020]">Tú</span>
                <span className="block text-[12.5px] text-[#5A6480]">Tu grabación</span>
              </span>
            </button>
          )}
          <div className="mt-2 flex w-full items-center gap-3 rounded-xl border border-[#E4E8F2] bg-white px-4 py-3">
            <button
              type="button"
              onClick={() => oirBien()}
              aria-label="Escuchar la versión correcta"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${reproduciendo === 'bien' ? 'bg-[#0b2da0] text-white' : 'bg-[#F0F4FD] text-[#0b2da0]'}`}
            >
              <SpeakerHigh size={17} weight="fill" />
            </button>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] text-[#5A6480]">Así se dice</span>
              <span className="block text-[16px] font-semibold text-[#0B1020]">{nl}</span>
            </span>
            <button type="button" onClick={() => oirBien(0.75)} className="shrink-0 text-[12px] font-medium text-[#0b2da0]">
              Despacio
            </button>
          </div>
          {estado === 'grabado' && (
            <div className="mt-2 flex items-center justify-between text-[13px]">
              <button type="button" onClick={() => escucharLosDos()} className="font-medium text-[#0b2da0]">
                Oír los dos seguidos
              </button>
              <button
                type="button"
                onClick={() => {
                  setRespondido(null)
                  vez.current++
                  setIa({ estado: 'nada' })
                  setEstado('listo')
                }}
                className="inline-flex items-center gap-1 text-[#5A6480]"
              >
                <ArrowCounterClockwise size={14} /> Grabar otra vez
              </button>
            </div>
          )}
          {estado === 'sinmicro' && (
            <p className="mt-2 text-[13px] text-[#5A6480]">Escúchalo y repítelo en voz alta.</p>
          )}

          {estado === 'grabado' && ia.estado !== 'nada' && <CorreccionIA ia={ia} />}

          {onResultado && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={respondido !== null}
                onClick={() => responder(false)}
                className={`rounded-xl border px-3 py-3 text-[14px] font-semibold ${respondido === false ? 'border-[#0B1020] bg-[#0B1020] text-white' : 'border-[#E4E8F2] bg-white text-[#0B1020]'} disabled:opacity-100`}
              >
                Me ha costado
              </button>
              <button
                type="button"
                disabled={respondido !== null}
                onClick={() => responder(true)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-[14px] font-semibold ${respondido === true ? 'bg-[#16A34A] text-white' : 'bg-[#0b2da0] text-white'}`}
              >
                <Check size={16} weight="bold" /> Me ha salido
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** La corrección de la IA, debajo de «Así se dice». Solo en pruebas. */
function CorreccionIA({
  ia,
}: {
  ia: { estado: 'cargando' } | { estado: 'ok'; datos: CorreccionVoz } | { estado: 'error'; motivo: string }
}) {
  return (
    <div className="mt-3 rounded-xl border border-[#E4E8F2] bg-white px-4 py-3" aria-live="polite">
      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#5A6480]">
        <Sparkle size={13} weight="fill" className="text-[#0b2da0]" />
        Tu corrección
        <span className="font-normal text-[#8A93A3]">· en pruebas</span>
      </p>
      {ia.estado === 'cargando' && (
        <p className="mt-2 flex items-center gap-2 text-[14px] text-[#5A6480]">
          <CircleNotch size={16} className="animate-spin text-[#0b2da0]" /> Escuchando lo que has dicho…
        </p>
      )}
      {ia.estado === 'error' && <p className="mt-2 text-[13.5px] text-[#5A6480]">{ia.motivo}</p>}
      {ia.estado === 'ok' && <Correccion d={ia.datos} />}
    </div>
  )
}

function Correccion({ d }: { d: CorreccionVoz }) {
  const titulo = d.nota === 'bien' ? 'Bien dicho' : d.nota === 'casi' ? 'Casi' : 'Vuelve a intentarlo'
  const color = d.nota === 'bien' ? 'text-[#16A34A]' : d.nota === 'casi' ? 'text-[#0b2da0]' : 'text-[#8A6A2A]'
  return (
    <div className="mt-2">
      {d.transcripcion && (
        <p className="text-[13px] text-[#5A6480]">
          Te hemos entendido: <span className="font-medium text-[#0B1020]">«{d.transcripcion}»</span>
        </p>
      )}
      <p className={`mt-2 flex items-center gap-1.5 text-[15px] font-semibold ${color}`}>
        {d.nota === 'bien' && <Check size={16} weight="bold" />}
        {titulo}
      </p>
      {d.mensaje && <p className="mt-1 text-[14px] leading-relaxed text-[#0B1020]">{d.mensaje}</p>}
      {d.errores.length > 0 && (
        <ul className="mt-2 divide-y divide-[#EEF1F7]">
          {d.errores.map((e, i) => (
            <li key={i} className="py-2">
              <p className="text-[14px]">
                <span className="text-[#8A93A3] line-through decoration-[#C9CFDB]">{e.dijiste}</span>
                <span className="mx-1.5 text-[#8A93A3]">→</span>
                <span className="font-semibold text-[#0B1020]">{e.correcto}</span>
              </p>
              {e.explicacion && <p className="mt-0.5 text-[13px] leading-relaxed text-[#5A6480]">{e.explicacion}</p>}
            </li>
          ))}
        </ul>
      )}
      {d.consejo && <p className="mt-2 text-[13px] leading-relaxed text-[#5A6480]">Consejo: {d.consejo}</p>}
    </div>
  )
}
