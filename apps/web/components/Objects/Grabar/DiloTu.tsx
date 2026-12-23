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
 *
 * Diseño (20/12/2026, segunda vuelta; usuario: «que sea como una persona que
 * te corrige… textos más cortos… letra más negra… cada botón con su propio
 * diseño, no se siente todo de uno»): la corrección sale como un mensaje de
 * Rida, con su foto (PROFE), corto; todos los botones de escuchar y repetir
 * son la MISMA pastilla (BOTON), iconos sin fondo, letra de 15-16 px casi
 * negra. Al cambiar algo aquí, mantener una sola forma de botón.
 */

/** Quien firma la corrección. La foto, la misma de la web (equipo). */
const PROFE = { nombre: 'Rida', foto: '/rida-profe-cara.webp' }

/** El único botón secundario de «Dilo tú»: pastilla blanca con borde fino. */
const BOTON =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D9DFEA] bg-white px-2 py-2 text-[14px] font-medium text-[#0B1020] transition-colors active:bg-[#F3F5FA] hover:border-[#B9C3D6]'
import { useEffect, useRef, useState } from 'react'
import { Microphone, Play, Stop, ArrowCounterClockwise, SpeakerHigh, Check, Gauge, Repeat } from '@phosphor-icons/react'
import { audioListo, pedirAudio, urlVoz } from '@/lib/nawar/vozPrecarga'
import { ponerSuena, useSonando } from '@/lib/nawar/sonando'
import { useEnPruebas } from '@services/novedades/novedades'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { corregirVoz, type CorreccionVoz } from '@services/student/repaso'

const TOPE_SEG = 15

/**
 * UN solo reproductor para todo (23/12/2026: «suena la primera vez y luego no
 * me deja escucharlo otra vez»). Antes cada escucha creaba un `Audio` nuevo y,
 * en el iPhone, uno nuevo puede quedarse mudo sin avisar; el que ya ha sonado
 * una vez vuelve a sonar siempre.
 */
let altavoz: HTMLAudioElement | null = null
/** Avisa a quien esperaba a que acabara (`false` = lo han parado). */
let alAcabar: ((entero: boolean) => void) | null = null
let vigia: ReturnType<typeof setInterval> | null = null
// Cada «suena esto» o «para» es un turno: un audio que llega tarde no suena.
let turno = 0

export function parar() {
  turno += 1
  if (vigia) clearInterval(vigia)
  vigia = null
  try {
    altavoz?.pause()
  } catch {}
  ponerSuena(false)
  const avisar = alAcabar
  alAcabar = null
  avisar?.(false)
}
export { useSonando }
/** `true` si ha sonado entero; `false` si se ha parado. */
export function sonar(url: string, rate = 1): Promise<boolean> {
  parar()
  const mio = turno
  return new Promise((ok) => {
    const a = (altavoz ??= new Audio())
    alAcabar = ok
    ponerSuena(true, parar)
    const fin = () => {
      if (mio !== turno) return
      if (vigia) clearInterval(vigia)
      vigia = null
      alAcabar = null
      ponerSuena(false)
      ok(true)
    }
    a.onended = fin
    a.onerror = fin
    a.src = url
    // Cargar otro audio devuelve la velocidad a la de serie: van las dos.
    a.defaultPlaybackRate = rate
    a.playbackRate = rate
    a.play().catch(fin)
    // Si se queda parado (no avanza en 6 s), se da por acabado: el botón
    // nunca se queda en «Sonando…» sin que suene nada.
    let antes = -1
    let quieto = 0
    vigia = setInterval(() => {
      quieto = a.currentTime === antes ? quieto + 1 : 0
      antes = a.currentTime
      if (quieto >= 6) {
        try {
          a.pause()
        } catch {}
        fin()
      }
    }, 1000)
  })
}

// Lo último que ha dicho la voz de la escuela, para «escuchar otra vez».
let ultimo: { texto: string; voz: string } | null = null
const oyentes = new Set<() => void>()
function ponerUltimo(v: typeof ultimo) {
  ultimo = v
  oyentes.forEach((f) => f())
}
/** Al pasar de pregunta: lo de la anterior ya no se repite. */
export function olvidarUltimo() {
  ponerUltimo(null)
}
/** Cómo repetir lo último que ha sonado, o `null` si aún no ha sonado nada. */
export function useRepetirUltimo(): (() => void) | null {
  const [v, setV] = useState(ultimo)
  useEffect(() => {
    const f = () => setV(ultimo)
    oyentes.add(f)
    f()
    return () => {
      oyentes.delete(f)
    }
  }, [])
  return v ? () => void decirNl(v.texto, 1, v.voz) : null
}

/** `voz`: otra voz de ElevenLabs (la otra persona de un diálogo). */
export async function decirNl(texto: string, rate = 1, voz = ''): Promise<boolean> {
  const dir = urlVoz(texto) + (voz ? `&voice=${encodeURIComponent(voz)}` : '')
  ponerUltimo({ texto, voz })
  // Ya bajado: suena en el mismo toque, sin esperar a nada.
  const listo = audioListo(texto, dir)
  if (listo) return sonar(listo, rate)
  parar()
  ponerSuena(true, parar)
  const mio = turno
  const url = (await pedirAudio(texto, dir)) || dir
  // Se ha ido, lo ha parado o ha pedido otra cosa mientras llegaba.
  if (mio !== turno) return false
  return sonar(url, rate)
}

/** Tres barras que suben y bajan: «está sonando». */
export function OndasSonido({ className = '', color = 'currentColor' }: { className?: string; color?: string }) {
  return (
    <span className={`inline-flex h-[18px] items-end gap-[3px] ${className}`} aria-hidden>
      <style>{`@keyframes nw-onda{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}`}</style>
      {[0, 180, 90].map((d, i) => (
        <span
          key={i}
          className="block h-full w-[3px] origin-bottom rounded-full"
          style={{ background: color, animation: `nw-onda 0.8s ease-in-out ${d}ms infinite` }}
        />
      ))}
    </span>
  )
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
  const vivo = useRef(true)
  const abriendo = useRef(false)
  // Lo último que se ha mandado sonar aquí: lo anterior no toca la pantalla.
  const toca = useRef(0)
  const acabado = (t: number) => {
    if (vivo.current && t === toca.current) setReproduciendo('')
  }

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

  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
      parar()
      if (reloj.current) clearInterval(reloj.current)
      try {
        rec.current?.state === 'recording' && rec.current.stop()
      } catch {}
    }
  }, [])
  useEffect(() => () => {
    if (miAudio) URL.revokeObjectURL(miAudio)
  }, [miAudio])

  async function grabar() {
    parar()
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setEstado('sinmicro')
      return
    }
    if (abriendo.current || rec.current?.state === 'recording') return
    abriendo.current = true
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!vivo.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const r = new MediaRecorder(stream)
      trozos.current = []
      r.ondataavailable = (e) => e.data.size > 0 && trozos.current.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        // Se fue mientras grababa: ni suena en la otra pantalla ni se corrige.
        if (!vivo.current) return
        const blob = new Blob(trozos.current, { type: r.mimeType || 'audio/mp4' })
        const url = blob.size ? URL.createObjectURL(blob) : null
        setMiAudio(url)
        void pedirCorreccion(blob)
        setEstado('grabado')
        // Nada más parar: se oye él y luego la correcta.
        setTimeout(() => vivo.current && void escucharLosDos(url), 150)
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
    } finally {
      abriendo.current = false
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
    const t = ++toca.current
    setReproduciendo('los-dos')
    if (mio) {
      setReproduciendo('yo')
      if (!(await sonar(mio))) return acabado(t)
      await new Promise((r) => setTimeout(r, 350))
      if (!vivo.current || t !== toca.current) return
    }
    setReproduciendo('bien')
    await decirNl(nl)
    acabado(t)
  }

  async function oirYo() {
    if (!miAudio) return
    const t = ++toca.current
    setReproduciendo('yo')
    await sonar(miAudio)
    acabado(t)
  }
  async function oirBien(rate = 1) {
    const t = ++toca.current
    setReproduciendo('bien')
    await decirNl(nl, rate)
    acabado(t)
  }

  function responder(ok: boolean) {
    setRespondido(ok)
    onResultado?.(ok)
  }

  const mostrarNl = estado === 'grabado' || estado === 'sinmicro'

  return (
    <div className={compacto ? '' : 'flex flex-col items-center text-center'}>
      <p className="text-[14px] font-semibold text-[#3D4560]">Dilo en neerlandés</p>
      <p className="mt-1.5 text-[21px] font-semibold leading-snug text-[#0B1020] sm:text-[23px]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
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
          <p className="text-[15px] text-[#3D4560]">Toca y dilo en voz alta</p>
          <button type="button" onClick={() => setEstado('sinmicro')} className="mt-1 text-[14px] text-[#3D4560] underline underline-offset-2">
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
          <p className="text-[15px] font-medium text-[#DC2626]">Grabando · {seg} s</p>
          <p className="text-[14px] text-[#3D4560]">Toca otra vez al terminar</p>
        </div>
      )}

      {mostrarNl && (
        <div className="mt-5 w-full max-w-[440px] text-left">
          <div className="divide-y divide-[#EDF0F6] rounded-2xl border border-[#E4E8F2] bg-white">
            {estado === 'grabado' && miAudio && (
              <FilaAudio
                icono={<Play size={20} weight="fill" />}
                sonando={reproduciendo === 'yo'}
                onClick={oirYo}
                etiqueta="Tu grabación"
                texto="Escúchate"
                aria="Escuchar tu grabación"
              />
            )}
            <FilaAudio
              icono={<SpeakerHigh size={21} weight="fill" />}
              sonando={reproduciendo === 'bien'}
              onClick={() => oirBien()}
              etiqueta="Así se dice"
              texto={nl}
              fuerte
              aria="Escuchar la versión correcta"
            />
          </div>

          <div className={`mt-3 grid gap-2 ${estado === 'grabado' ? 'grid-cols-3' : 'grid-cols-1 sm:w-1/3'}`}>
            <button type="button" onClick={() => oirBien(0.75)} className={BOTON}>
              <Gauge size={16} className="text-[#0b2da0]" /> Despacio
            </button>
            {estado === 'grabado' && (
              <>
                <button type="button" onClick={() => escucharLosDos()} className={BOTON} title="Tu grabación y luego la correcta">
                  <Repeat size={16} className="text-[#0b2da0]" /> Los dos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRespondido(null)
                    vez.current++
                    setIa({ estado: 'nada' })
                    setEstado('listo')
                  }}
                  className={BOTON}
                >
                  <ArrowCounterClockwise size={16} className="text-[#0b2da0]" /> Otra vez
                </button>
              </>
            )}
          </div>
          {estado === 'sinmicro' && (
            <p className="mt-3 text-[15px] text-[#3D4560]">Escúchalo y repítelo en voz alta.</p>
          )}

          {estado === 'grabado' && ia.estado !== 'nada' && <CorreccionIA ia={ia} />}

          {onResultado && (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={respondido !== null}
                onClick={() => responder(false)}
                className={`rounded-xl border px-3 py-3 text-[15px] font-semibold ${respondido === false ? 'border-[#0B1020] bg-[#0B1020] text-white' : 'border-[#D9DFEA] bg-white text-[#0B1020]'} disabled:opacity-100`}
              >
                Me ha costado
              </button>
              <button
                type="button"
                disabled={respondido !== null}
                onClick={() => responder(true)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-[15px] font-semibold ${respondido === true ? 'bg-[#16A34A] text-white' : 'bg-[#0b2da0] text-white'}`}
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

/** Una fila para escuchar: el icono suelto (sin fondo) y su texto. */
function FilaAudio({
  icono,
  sonando,
  onClick,
  etiqueta,
  texto,
  fuerte,
  aria,
}: {
  icono: React.ReactNode
  sonando: boolean
  onClick: () => void
  etiqueta: string
  texto: string
  fuerte?: boolean
  aria: string
}) {
  return (
    <button type="button" onClick={onClick} aria-label={aria} className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left">
      <span className="flex w-[22px] shrink-0 justify-center text-[#0b2da0]">{sonando ? <OndasSonido /> : icono}</span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[13px] font-medium ${sonando ? 'text-[#0b2da0]' : 'text-[#3D4560]'}`}>{sonando ? 'Sonando…' : etiqueta}</span>
        <span className={`block ${fuerte ? 'text-[18px] font-semibold' : 'text-[15px] font-medium'} text-[#0B1020]`}>{texto}</span>
      </span>
    </button>
  )
}

/**
 * La corrección, como un mensaje de Rida: su foto, su nombre y un globo
 * corto. Debajo, en pequeño, lo que se entendió y que es automática (no se
 * hace pasar por una corrección hecha a mano). Solo en pruebas.
 */
function CorreccionIA({
  ia,
}: {
  ia: { estado: 'cargando' } | { estado: 'ok'; datos: CorreccionVoz } | { estado: 'error'; motivo: string }
}) {
  return (
    <div className="mt-5 flex items-start gap-3" aria-live="polite">
      <img src={PROFE.foto} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-[#0B1020]">
          {PROFE.nombre} <span className="font-normal text-[#3D4560]">· tu profe</span>
        </p>
        <div className="mt-1 inline-block max-w-full rounded-2xl rounded-tl-md bg-[#EFF3FB] px-4 py-3">
          {ia.estado === 'cargando' && (
            <span className="flex h-5 items-center gap-1" aria-label="Escuchando">
              {[0, 150, 300].map((d) => (
                <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-[#7C8AA8]" style={{ animationDelay: `${d}ms` }} />
              ))}
            </span>
          )}
          {ia.estado === 'error' && <p className="text-[15px] leading-relaxed text-[#3D4560]">{ia.motivo}</p>}
          {ia.estado === 'ok' && <Correccion d={ia.datos} />}
        </div>
        {ia.estado === 'ok' && (
          <p className="mt-1.5 text-[12.5px] leading-snug text-[#5A6480]">
            {ia.datos.transcripcion ? <>Se te ha entendido «{ia.datos.transcripcion}» · </> : null}
            corrección automática
          </p>
        )}
      </div>
    </div>
  )
}

function Correccion({ d }: { d: CorreccionVoz }) {
  return (
    <div className="text-[16px] leading-relaxed text-[#0B1020]">
      <p className="flex items-start gap-1.5">
        {d.nota === 'bien' && <Check size={18} weight="bold" className="mt-[3px] shrink-0 text-[#16A34A]" />}
        <span>{d.mensaje}</span>
      </p>
      {d.errores.slice(0, 2).map((e, i) => (
        <div key={i} className="mt-2">
          <p>
            <span className="text-[#5A6480] line-through decoration-[#B9C3D6]">{e.dijiste}</span>
            <span className="mx-1.5 text-[#5A6480]">→</span>
            <span className="font-semibold">{e.correcto}</span>
          </p>
          {e.explicacion && <p className="text-[14.5px] text-[#3D4560]">{e.explicacion}</p>}
        </div>
      ))}
      {d.consejo && <p className="mt-2 text-[14.5px] text-[#3D4560]">{d.consejo}</p>}
    </div>
  )
}
