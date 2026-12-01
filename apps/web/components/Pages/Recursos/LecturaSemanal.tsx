'use client'

/**
 * La «Lectura semanal» (12/11/2026), arriba de Recursos y en el Inicio.
 *
 * Usuario: "en Recursos, la lectura de esta semana, y luego pasa a un archivo
 * de lecturas con el texto, todo lo que va escrito y su vídeo… que salga al
 * inicio también como lectura de esta semana". Cada lectura lleva (todo
 * opcional menos el título): la hoja en PDF hecha en Claude Design (se ve
 * aquí y se descarga para imprimir), el texto en neerlandés para leer en
 * pantalla y escuchar párrafo a párrafo, su traducción plegada, las palabras
 * de la semana con su audio, el vídeo (YouTube se ve dentro; NOS u otro, un
 * enlace) y el enlace a los ejercicios de la comunidad, que es donde se
 * contestan.
 *
 * Se publica sola el lunes de su semana: la de antes pasa al archivo. El
 * equipo (administradores y profes) la crea aquí mismo y ve las que vienen.
 * Servidor: `services/lecturas/lecturas.py`.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { BookOpenText, ChatsCircle, PencilSimpleLine, SpeakerHigh } from '@phosphor-icons/react'
import { ChevronDown, Download, ExternalLink, FileText, ImageIcon, Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react'
import {
  borrarLectura,
  crearLectura,
  editarLectura,
  getLecturas,
  bloquesTexto,
  portadaDe,
  quitarHoja,
  quitarPortada,
  semanaTexto,
  subirHoja,
  subirPortada,
  videoIncrustado,
  type Lectura,
  type MisLecturas,
} from '@services/lecturas/lecturas'
import { mediaSrc } from '@services/messages/direct'
import { getUriWithOrg } from '@services/config/config'
import { confirmar } from '@lib/nawar/confirmar'
import { fotoEnJpeg } from '@lib/nawar/prepararFoto'
import { aTexto, leerEjercicios } from '@lib/nawar/ejerciciosLectura'
import { audioListo, precargarVoz, urlVoz } from '@lib/nawar/vozPrecarga'
import { Cargando, Esqueleto, EsqueletoLineas } from '@components/Objects/Esqueleto'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import EjerciciosLectura, { resultadoGuardado } from './EjerciciosLectura'
import ResultadosLectura from './ResultadosLectura'

const PaginasPdf = dynamic(() => import('@components/Objects/Activities/DocumentPdf/PaginasPdf'), { ssr: false })

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
const TARJETA = 'rounded-2xl border border-[#E4E8F2] bg-white'
const BOTON = 'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E4E8F2] bg-white text-[13.5px] font-semibold text-[#0b2da0] hover:border-[#C9D4EC]'
const BOTON_PRINCIPAL = 'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold disabled:opacity-50'

export function useLecturas() {
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [datos, setDatos] = useState<MisLecturas | null>(null)
  // Ya contestó el servidor (bien o mal): para no dejar el esqueleto puesto si falla.
  const [cargado, setCargado] = useState(false)
  const cargar = useCallback(() => {
    if (!accessToken) return
    getLecturas(accessToken)
      .then(setDatos)
      .finally(() => setCargado(true))
  }, [accessToken])
  useEffect(() => {
    cargar()
  }, [cargar])
  return { datos, cargar, accessToken, cargado }
}

// ── Escuchar: la voz de la escuela (/api/tts) y, si falla, la del navegador ──

// Los audios ya pedidos, listos para sonar al momento (19/11/2026: «tarda unos
// segundos al pulsar escuchar»). La pantalla los pide por adelantado al abrir
// la lectura (`precargarVoz`), de uno en uno y sin estorbar a lo demás. La
// caché vive en `lib/nawar/vozPrecarga.ts` (la usan también las lecciones).
export { precargarVoz }

function useVoz() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [sonando, setSonando] = useState<string>('')
  const [cargando, setCargando] = useState<string>('')
  const parar = useCallback(() => {
    audio.current?.pause()
    audio.current = null
    try {
      window.speechSynthesis?.cancel()
    } catch {
      /* sin voz del navegador */
    }
    setSonando('')
    setCargando('')
  }, [])
  const hablar = useCallback(
    (texto: string) => {
      if (sonando === texto || cargando === texto) return parar()
      parar()
      const conVozDelNavegador = () => {
        try {
          const u = new SpeechSynthesisUtterance(texto)
          u.lang = 'nl-NL'
          u.onend = () => setSonando('')
          window.speechSynthesis.speak(u)
        } catch {
          setSonando('')
        }
      }
      // Si ya está pedido, suena al instante; si no, se reproduce mientras
      // llega (el servidor lo manda a trozos).
      const a = new Audio(audioListo(texto) || urlVoz(texto))
      audio.current = a
      if (!audioListo(texto)) setCargando(texto)
      a.onplaying = () => {
        setCargando('')
        setSonando(texto)
      }
      a.onended = () => setSonando('')
      a.play().catch(() => {
        setCargando('')
        setSonando(texto)
        conVozDelNavegador()
      })
    },
    [sonando, cargando, parar]
  )
  useEffect(() => parar, [parar])
  return { hablar, sonando, cargando }
}

/** Escuchar: el icono solo, sin cuadrito detrás (19/11/2026: «el icono con el
 * cuadrito de fondo hace ver la plataforma barata»). Sonando, en azul y con
 * ondas; mientras llega, un círculo que gira. */
function BotonOir({ texto, voz, etiqueta }: { texto: string; voz: ReturnType<typeof useVoz>; etiqueta?: string }) {
  const activo = voz.sonando === texto
  const espera = voz.cargando === texto
  return (
    <button
      type="button"
      onClick={() => voz.hablar(texto)}
      title={activo || espera ? 'Parar' : 'Escuchar'}
      aria-label={activo || espera ? 'Parar' : 'Escuchar'}
      className={`shrink-0 inline-flex items-center gap-1.5 transition-colors ${etiqueta ? 'h-8 text-[12.5px] font-semibold' : 'h-8 w-7 justify-center'} ${
        activo || espera ? 'text-[#0b2da0]' : 'text-[#8A93B3] hover:text-[#0b2da0]'
      }`}
    >
      {espera ? (
        <span className="h-[15px] w-[15px] rounded-full border-2 border-[#0b2da0]/25 border-t-[#0b2da0] animate-spin" aria-hidden />
      ) : (
        <SpeakerHigh size={18} weight={activo ? 'fill' : 'regular'} className={activo ? 'animate-pulse' : ''} />
      )}
      {etiqueta ? <span>{activo || espera ? 'Parar' : etiqueta}</span> : null}
    </button>
  )
}

// ── Lo que se ve de una lectura ──────────────────────────────────────────

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <h4 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6B7393]">{titulo}</h4>
      {children}
    </div>
  )
}

export function CuerpoLectura({ l, orgId }: { l: Lectura; orgId?: number }) {
  const voz = useVoz()
  const [traduccion, setTraduccion] = useState(false)
  const [hojaAbierta, setHojaAbierta] = useState(!l.texto)
  const [visorNavegador, setVisorNavegador] = useState(false)
  const hoja = l.hoja?.url ? mediaSrc(l.hoja.url) : ''
  const yt = l.video ? videoIncrustado(l.video) : ''
  const bloques = bloquesTexto(l.texto || '')
  const trozos = bloques.map((b) => b.texto)
  const ejercicios = l.ejercicios || []
  const [haciendo, setHaciendo] = useState(false)
  const [viendoResultados, setViendoResultados] = useState(false)
  const [resultado, setResultado] = useState<{ aciertos: number; total: number } | null>(null)
  useEffect(() => setResultado(resultadoGuardado(l.id)), [l.id])
  // Las palabras primero (son las que más se pulsan), luego los párrafos.
  const paraPrecargar = [
    ...(l.palabras || []).map((p) => (p.ejemplo ? `${p.nl}. ${p.ejemplo}` : p.nl)),
    ...trozos,
  ].join('\u0000')
  useEffect(() => precargarVoz(paraPrecargar.split('\u0000')), [paraPrecargar])

  return (
    <div className="space-y-6">
      {haciendo ? (
        <EjerciciosLectura
          id={l.id}
          titulo={l.titulo}
          ejercicios={ejercicios}
          onCerrar={(r) => {
            setHaciendo(false)
            if (r) setResultado(r)
          }}
        />
      ) : null}
      {viendoResultados && orgId ? (
        <ResultadosLectura orgId={orgId} lecturaId={l.id} titulo={l.titulo} onCerrar={() => setViendoResultados(false)} />
      ) : null}
      {hoja || l.comunidad || ejercicios.length ? (
        <div className="flex flex-wrap gap-2">
          {ejercicios.length ? (
            <button type="button" onClick={() => setHaciendo(true)} className={BOTON_PRINCIPAL}>
              <PencilSimpleLine size={16} />
              {resultado ? `Ejercicios · ${resultado.aciertos} de ${resultado.total} · Repetir` : `Hacer los ejercicios (${ejercicios.length})`}
            </button>
          ) : null}
          {ejercicios.length && orgId ? (
            <button type="button" onClick={() => setViendoResultados(true)} className={BOTON}>
              Resultados de los alumnos
            </button>
          ) : null}
          {hoja ? (
            <>
              <button type="button" onClick={() => setHojaAbierta((v) => !v)} className={BOTON}>
                <FileText size={15} /> {hojaAbierta ? 'Esconder la hoja' : 'Ver la hoja'}
              </button>
              <a href={hoja} download={l.hoja?.name || 'lectura.pdf'} target="_blank" rel="noopener" className={BOTON}>
                <Download size={15} /> Descargar para imprimir
              </a>
            </>
          ) : null}
          {l.comunidad ? (
            <a href={l.comunidad} className={ejercicios.length ? BOTON : BOTON_PRINCIPAL}>
              <ChatsCircle size={16} /> {ejercicios.length ? 'Comentarlo en la comunidad' : 'Los ejercicios, en la comunidad'}
            </a>
          ) : null}
        </div>
      ) : null}

      {hoja && hojaAbierta ? (
        <div className="rounded-xl border border-[#EEF1F7] bg-[#F7F9FD] p-2 sm:p-3">
          {visorNavegador ? (
            <iframe src={`${hoja}#navpanes=0&view=FitH`} className="w-full h-[80vh] rounded-lg bg-white" title={l.titulo} />
          ) : (
            <PaginasPdf url={hoja} alFallar={() => setVisorNavegador(true)} />
          )}
        </div>
      ) : null}

      {trozos.length ? (
        <Seccion titulo="El texto">
          <div className="space-y-3">
            {bloques.map((b, i) => (
              <div key={i} className={`flex items-start gap-2 ${b.tipo === 'subtitulo' && i > 0 ? 'pt-3' : ''}`}>
                {b.tipo === 'parrafo' ? (
                  <p lang="nl" className="flex-1 text-[16px] leading-[1.7] text-[#0B1033]">
                    {b.texto}
                  </p>
                ) : (
                  <h3
                    lang="nl"
                    className={`flex-1 font-semibold text-[#0B1033] ${b.tipo === 'titulo' ? 'text-[19px] font-[Poppins]' : 'text-[16.5px]'}`}
                  >
                    {b.texto}
                  </h3>
                )}
                <BotonOir texto={b.texto} voz={voz} />
              </div>
            ))}
          </div>
          {l.traduccion ? (
            <div>
              <button type="button" onClick={() => setTraduccion((v) => !v)} className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#0b2da0]">
                <ChevronDown size={15} className={traduccion ? 'rotate-180' : ''} /> {traduccion ? 'Esconder el español' : 'Ver en español'}
              </button>
              {traduccion ? (
                <div className="mt-2 space-y-2.5">
                  {bloquesTexto(l.traduccion, 100000).map((b, i) =>
                    b.tipo === 'parrafo' ? (
                      <p key={i} className="text-[14.5px] leading-[1.65] text-[#4A5272]">{b.texto}</p>
                    ) : (
                      <h4 key={i} className={`font-semibold text-[#2A3150] ${b.tipo === 'titulo' ? 'text-[15.5px]' : 'text-[14.5px] pt-1'}`}>{b.texto}</h4>
                    )
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
        </Seccion>
      ) : null}

      {l.palabras?.length ? (
        <Seccion titulo="Palabras de la semana">
          <ul className="grid sm:grid-cols-2 gap-2">
            {l.palabras.map((p, i) => (
              <li key={i} className="flex items-start gap-2 rounded-xl border border-[#EEF1F7] px-3 py-2.5">
                <BotonOir texto={p.ejemplo ? `${p.nl}. ${p.ejemplo}` : p.nl} voz={voz} />
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-[#0B1033]" lang="nl">
                    {p.nl}
                  </span>
                  {p.es ? <span className="block text-[13.5px] text-[#4A5272]">{p.es}</span> : null}
                  {p.ejemplo ? (
                    <span className="block text-[13px] text-[#6B7393] italic mt-0.5" lang="nl">
                      {p.ejemplo}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </Seccion>
      ) : null}

      {l.video && l.video_equipo ? (
        <Seccion titulo="Vídeo para la clase · solo lo ve el equipo">
          <p className="text-[13.5px] text-[#4A5272]">
            Los alumnos no lo ven aquí: ábrelo en otra pestaña y compártelo en la sala durante la clase.
          </p>
          <a href={l.video} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className={BOTON}>
            <ExternalLink size={15} /> Abrir el vídeo
          </a>
        </Seccion>
      ) : l.video_en_clase ? (
        <Seccion titulo="Vídeo">
          <p className="text-[13.5px] text-[#4A5272]">El vídeo de esta lectura lo veréis juntos en la clase.</p>
        </Seccion>
      ) : l.video ? (
        <Seccion titulo="Escucha">
          <p className="text-[13.5px] text-[#4A5272]">Escúchalo aunque no lo entiendas todo: fíjate en las palabras de la semana.</p>
          {yt ? (
            <div className="relative w-full max-w-[640px] overflow-hidden rounded-xl bg-black" style={{ aspectRatio: '16 / 9' }}>
              <iframe
                src={yt}
                title={l.titulo}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
          ) : (
            <a href={l.video} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className={BOTON}>
              <ExternalLink size={15} /> Ver el vídeo
            </a>
          )}
        </Seccion>
      ) : null}
    </div>
  )
}

// ── La portada de una lectura (01/12/2026) ───────────────────────────────
//
// Usuario: «un mini banner o foto del tema de la semana, así no queda tan soso
// el archivo de lecturas», mirando cómo lo hace Nieuwsbegrip (tarjetas con
// foto y la semana en una etiqueta). La foto se sube al crear la lectura; sin
// ella, la miniatura del vídeo de YouTube; y sin nada, una portada azul con el
// libro, para que ninguna tarjeta quede vacía.

function Portada({ l, className = '', grande = false }: { l: Lectura; className?: string; grande?: boolean }) {
  const [rota, setRota] = useState(false)
  const src = portadaDe(l, mediaSrc)
  if (src && !rota) {
    return (
      <div className={`relative overflow-hidden bg-[#E8EEFA] ${className}`}>
        <img src={src} alt="" loading="lazy" onError={() => setRota(true)} className="absolute inset-0 h-full w-full object-cover" />
      </div>
    )
  }
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        backgroundColor: '#0b2da0',
        backgroundImage:
          'radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px), radial-gradient(circle 260px at 100% 0%, rgba(77,163,255,0.55) 0%, transparent 70%)',
        backgroundSize: '18px 18px, auto',
      }}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <BookOpenText size={grande ? 44 : 30} weight="duotone" className="text-white/85" />
      </div>
    </div>
  )
}

/** Una tarjeta del archivo: la foto, la semana en una etiqueta y el título. */
function TarjetaLectura({ l, abierta, onAbrir, acciones }: { l: Lectura; abierta: boolean; onAbrir: () => void; acciones?: React.ReactNode }) {
  return (
    <li className={`group relative overflow-hidden rounded-xl border bg-white transition-colors ${abierta ? 'border-[#0b2da0]' : 'border-[#E4E8F2] hover:border-[#C9D4EC]'}`}>
      <button type="button" onClick={onAbrir} aria-expanded={abierta} className="block w-full text-left">
        <div className="relative">
          <Portada l={l} grande className="aspect-[16/9] w-full" />
          <span className="absolute right-2 top-2 rounded-full bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0B1033]">
            {semanaTexto(l.semana)}
          </span>
        </div>
        <span className="block px-3.5 pt-2.5 pb-3">
          <span lang="nl" style={POPPINS} className="block text-[15px] font-bold leading-snug text-[#0B1033] line-clamp-2">
            {l.titulo}
          </span>
          {l.titulo_es ? <span className="mt-0.5 block text-[13px] text-[#6B7393] line-clamp-1">{l.titulo_es}</span> : null}
        </span>
      </button>
      {acciones ? <span className="absolute left-2 top-2 rounded-lg bg-white shadow-sm">{acciones}</span> : null}
    </li>
  )
}

// ── El bloque de Recursos ────────────────────────────────────────────────

/** Mientras llega: la forma de la tarjeta «Lectura de la semana». */
function LecturaCargando() {
  return (
    <Cargando className={TARJETA}>
      <div className="px-5 pt-4 pb-3 border-b border-[#EEF1F7] flex items-start gap-3">
        <Esqueleto ancho={24} alto={24} redondo={6} />
        <div className="flex-1 space-y-2">
          <Esqueleto ancho={170} alto={11} />
          <Esqueleto ancho="52%" alto={20} />
          <Esqueleto ancho="34%" alto={12} />
        </div>
      </div>
      <div className="px-5 py-5 space-y-5">
        <div className="flex flex-wrap gap-2">
          <Esqueleto ancho={120} alto={36} />
          <Esqueleto ancho={150} alto={36} />
        </div>
        <EsqueletoLineas lineas={4} alto={12} hueco={10} />
        <EsqueletoLineas lineas={3} alto={12} hueco={10} />
      </div>
    </Cargando>
  )
}

export default function LecturaSemanal() {
  const { datos, cargar, accessToken, cargado } = useLecturas()
  const [editando, setEditando] = useState<Lectura | 'nueva' | null>(null)
  const [abierta, setAbierta] = useState<string>('')

  if (!datos) return accessToken && !cargado ? <LecturaCargando /> : null
  const { actual, archivo, proximas, equipo, org_id } = datos
  if (!actual && !archivo.length && !equipo) return null

  async function quitar(l: Lectura) {
    if (!(await confirmar(`¿Quitar la lectura «${l.titulo}»?`, { peligro: true, boton: 'Quitar' }))) return
    await borrarLectura(org_id, l.id, accessToken).catch(() => null)
    cargar()
  }

  const Acciones = ({ l }: { l: Lectura }) =>
    equipo ? (
      <div className="shrink-0 flex items-center gap-1">
        <button type="button" onClick={() => setEditando(l)} title="Cambiar" className="p-2 rounded-lg text-[#6B7393] hover:text-[#0b2da0]">
          <Pencil size={15} />
        </button>
        <button type="button" onClick={() => quitar(l)} title="Quitar" className="p-2 rounded-lg text-[#A3AAC2] hover:text-red-600">
          <Trash2 size={15} />
        </button>
      </div>
    ) : null

  return (
    <div id="lectura" className="space-y-5 scroll-mt-20">
      {/* En una ventana (01/12/2026): antes se abría arriba de todo y, desde el
          lápiz de una tarjeta del archivo, quedaba fuera de la vista («el
          lápiz no hace nada»). */}
      {editando ? (
        <EnElCuerpo>
          <div className="fixed inset-0 z-[998] overflow-y-auto bg-[#0B1033]/45 px-3 py-6 sm:py-10" onClick={() => setEditando(null)}>
            <div className="mx-auto w-full max-w-[760px]" onClick={(e) => e.stopPropagation()}>
              <EditorLectura
                orgId={org_id}
                accessToken={accessToken}
                lectura={editando === 'nueva' ? null : editando}
                onCerrar={() => setEditando(null)}
                onHecho={() => {
                  setEditando(null)
                  cargar()
                }}
              />
            </div>
          </div>
        </EnElCuerpo>
      ) : null}

      <section className={TARJETA}>
        <div className="px-5 pt-4 pb-3 border-b border-[#EEF1F7] flex items-start gap-3">
          {actual ? (
            <Portada l={actual} className="hidden sm:block h-[68px] w-[120px] shrink-0 rounded-lg" />
          ) : (
            <BookOpenText size={24} className="text-[#0b2da0] shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0b2da0]">
              Lectura de la semana{actual ? ` · ${semanaTexto(actual.semana)}` : ''}
            </p>
            {actual ? (
              <>
                <h2 style={POPPINS} className="text-[20px] font-bold text-[#0B1033] leading-snug" lang="nl">
                  {actual.titulo}
                </h2>
                {actual.titulo_es ? <p className="text-[14px] text-[#4A5272]">{actual.titulo_es}</p> : null}
              </>
            ) : (
              <p className="text-[14px] text-[#4A5272] mt-1">Esta semana todavía no hay lectura.</p>
            )}
          </div>
          {actual ? <Acciones l={actual} /> : null}
          {equipo ? (
            <button type="button" onClick={() => setEditando('nueva')} className={`${BOTON_PRINCIPAL} shrink-0`}>
              <Plus size={15} /> <span className="hidden sm:inline">Nueva lectura</span>
            </button>
          ) : null}
        </div>
        {actual ? (
          <div className="px-5 py-5">
            <CuerpoLectura l={actual} orgId={equipo ? org_id : undefined} />
          </div>
        ) : null}
      </section>

      {equipo && proximas.length ? (
        <section className={TARJETA}>
          <h3 className="px-5 pt-4 pb-2 text-[14.5px] font-bold text-[#0B1033]">Programadas · solo las ve el equipo</h3>
          <ul className="divide-y divide-[#EEF1F7]">
            {proximas.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-5 py-3">
                <span className="flex-1 min-w-0">
                  <span className="block text-[14.5px] font-medium text-[#0B1033] truncate">{l.titulo}</span>
                  <span className="block text-[12.5px] text-[#8A91AD]">Se publica el lunes · {semanaTexto(l.semana)}</span>
                </span>
                <Acciones l={l} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {archivo.length ? (
        <section className={`${TARJETA} p-5`}>
          <h3 className="pb-3 text-[14.5px] font-bold text-[#0B1033]">Archivo de lecturas</h3>
          <ul className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-3">
            {archivo.map((l) => (
              <TarjetaLectura
                key={l.id}
                l={l}
                abierta={abierta === l.id}
                onAbrir={() => {
                  const ya = abierta === l.id
                  setAbierta(ya ? '' : l.id)
                  if (!ya) setTimeout(() => document.getElementById('lectura-abierta')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
                }}
                acciones={equipo ? <Acciones l={l} /> : null}
              />
            ))}
          </ul>
          {(() => {
            const l = archivo.find((x) => x.id === abierta)
            if (!l) return null
            return (
              <div id="lectura-abierta" className="mt-5 scroll-mt-20 rounded-xl border border-[#E4E8F2]">
                <div className="flex items-start gap-3 border-b border-[#EEF1F7] px-5 pt-4 pb-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0b2da0]">{semanaTexto(l.semana)}</p>
                    <h4 style={POPPINS} className="text-[18px] font-bold leading-snug text-[#0B1033]" lang="nl">
                      {l.titulo}
                    </h4>
                    {l.titulo_es ? <p className="text-[14px] text-[#4A5272]">{l.titulo_es}</p> : null}
                  </div>
                  <button type="button" onClick={() => setAbierta('')} className="p-1.5 rounded-lg text-[#6B7393]" aria-label="Cerrar">
                    <X size={17} />
                  </button>
                </div>
                <div className="px-5 py-5">
                  <CuerpoLectura l={l} orgId={equipo ? org_id : undefined} />
                </div>
              </div>
            )
          })()}
        </section>
      ) : null}
    </div>
  )
}

// ── Crear y cambiar una lectura (equipo) ─────────────────────────────────

const CAMPO = 'w-full h-10 px-3 rounded-lg border border-[#DDE3F0] text-[14px] outline-none focus:border-[#0b2da0]'
const AREA = 'w-full px-3 py-2 rounded-lg border border-[#DDE3F0] text-[14px] leading-relaxed outline-none focus:border-[#0b2da0]'

function lunesDe(d: Date): string {
  const x = new Date(d)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

function EditorLectura({
  orgId,
  accessToken,
  lectura,
  onCerrar,
  onHecho,
}: {
  orgId: number
  accessToken: string
  lectura: Lectura | null
  onCerrar: () => void
  onHecho: () => void
}) {
  const [semana, setSemana] = useState(lectura?.semana || lunesDe(new Date()))
  const [titulo, setTitulo] = useState(lectura?.titulo || '')
  const [tituloEs, setTituloEs] = useState(lectura?.titulo_es || '')
  const [texto, setTexto] = useState(lectura?.texto || '')
  const [traduccion, setTraduccion] = useState(lectura?.traduccion || '')
  const [palabras, setPalabras] = useState((lectura?.palabras || []).map((p) => [p.nl, p.es, p.ejemplo].filter(Boolean).join(' | ')).join('\n'))
  const [video, setVideo] = useState(lectura?.video || '')
  const [videoEquipo, setVideoEquipo] = useState(!!lectura?.video_equipo)
  const [comunidad, setComunidad] = useState(lectura?.comunidad || '')
  const [ejerciciosTexto, setEjerciciosTexto] = useState(aTexto(lectura?.ejercicios))
  const leidos = leerEjercicios(ejerciciosTexto)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [foto, setFoto] = useState<File | null>(null)
  // La portada que tiene ahora (cambia al quitarla sin cerrar la ventana).
  const [portadaActual, setPortadaActual] = useState(lectura?.portada || null)
  const [sinPortada, setSinPortada] = useState(!!lectura?.sin_portada)
  const [cambio, setCambio] = useState(false)
  const miniVideo = portadaDe({ video, video_equipo: videoEquipo })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  async function guardar() {
    if (!titulo.trim() || !semana) return
    setGuardando(true)
    setError('')
    try {
      const datos = { semana, titulo, titulo_es: tituloEs, texto, traduccion, palabras, video, video_equipo: videoEquipo, comunidad, ejercicios: leidos.ejercicios, sin_portada: sinPortada }
      const hecha = lectura ? await editarLectura(orgId, lectura.id, datos, accessToken) : await crearLectura(orgId, datos, accessToken)
      if (archivo) await subirHoja(orgId, hecha.id, archivo, accessToken)
      if (foto) await subirPortada(orgId, hecha.id, await fotoEnJpeg(foto), accessToken)
      onHecho()
    } catch (e: any) {
      setError(String(e?.message || 'No se pudo guardar'))
    } finally {
      setGuardando(false)
    }
  }

  async function sinFoto() {
    if (!lectura) return
    setError('')
    try {
      await quitarPortada(orgId, lectura.id, accessToken)
      setPortadaActual(null)
      setCambio(true)
    } catch (e: any) {
      setError(String(e?.message || 'No se pudo quitar la foto'))
    }
  }

  async function sinHoja() {
    if (!lectura) return
    await quitarHoja(orgId, lectura.id, accessToken).catch(() => null)
    onHecho()
  }

  return (
    <section className={`${TARJETA} p-5 space-y-3`}>
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-bold text-[#0B1033]">{lectura ? 'Cambiar la lectura' : 'Nueva lectura'}</h2>
        <button type="button" onClick={() => (cambio ? onHecho() : onCerrar())} className="p-1.5 rounded-lg text-[#6B7393]" aria-label="Cerrar">
          <X size={17} />
        </button>
      </div>
      <label className="block">
        <span className="block text-[13px] font-semibold text-[#3B4262] mb-1">Semana</span>
        <input type="date" value={semana} onChange={(e) => setSemana(e.target.value)} className={CAMPO} />
        <span className="block text-[12px] text-[#6B7393] mt-1">Sale sola el lunes de esa semana. La de antes pasa al archivo.</span>
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Título en neerlandés (Fietsen in Nederland)" className={CAMPO} />
        <input value={tituloEs} onChange={(e) => setTituloEs(e.target.value)} placeholder="Título en español (La bici en Países Bajos)" className={CAMPO} />
      </div>
      <div className="rounded-lg border border-dashed border-[#C9D4EC] bg-[#FAFBFE] px-3 py-2.5 space-y-1.5">
        <span className="block text-[13px] font-semibold text-[#3B4262]">La hoja en PDF (la de Claude Design)</span>
        {lectura?.hoja?.url && !archivo ? (
          <div className="flex items-center gap-2 text-[13px] text-[#3B4262]">
            <FileText size={15} className="text-[#0b2da0]" />
            <span className="truncate flex-1">{lectura.hoja.name}</span>
            <button type="button" onClick={sinHoja} className="text-[12.5px] font-semibold text-red-600">
              Quitar
            </button>
          </div>
        ) : null}
        <label className="flex items-center gap-2 text-[13.5px] text-[#0b2da0] font-semibold cursor-pointer">
          <Upload size={15} />
          <span className="truncate">{archivo ? archivo.name : lectura?.hoja?.url ? 'Cambiar el PDF' : 'Elegir el PDF'}</span>
          <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => setArchivo(e.target.files?.[0] || null)} />
        </label>
      </div>
      <div className="rounded-lg border border-dashed border-[#C9D4EC] bg-[#FAFBFE] px-3 py-2.5 space-y-1.5">
        <span className="block text-[13px] font-semibold text-[#3B4262]">La foto del tema (sale en el archivo de lecturas)</span>
        <span className="block text-[12px] text-[#6B7393]">Mejor apaisada. Sin foto, se usa la del vídeo de YouTube si lo hay; si no, una portada azul con un libro.</span>
        {foto ? (
          <div className="flex items-center gap-2 text-[13px] text-[#3B4262]">
            <ImageIcon size={15} className="text-[#0b2da0]" />
            <span className="truncate flex-1">{foto.name} · se sube al guardar</span>
            <button type="button" onClick={() => setFoto(null)} className="text-[12.5px] font-semibold text-red-600">
              Quitar
            </button>
          </div>
        ) : portadaActual?.url ? (
          <div className="flex items-center gap-2 text-[13px] text-[#3B4262]">
            <img src={mediaSrc(portadaActual.url)} alt="" className="h-9 w-16 rounded object-cover" />
            <span className="truncate flex-1">Tu foto</span>
            <button type="button" onClick={sinFoto} className="text-[12.5px] font-semibold text-red-600">
              Quitar
            </button>
          </div>
        ) : miniVideo && !sinPortada ? (
          <div className="flex items-center gap-2 text-[13px] text-[#3B4262]">
            <img src={miniVideo} alt="" className="h-9 w-16 rounded object-cover" />
            <span className="truncate flex-1">Ahora sale la miniatura del vídeo</span>
            <button type="button" onClick={() => setSinPortada(true)} className="text-[12.5px] font-semibold text-red-600">
              Quitar
            </button>
          </div>
        ) : miniVideo && sinPortada ? (
          <div className="flex items-center gap-2 text-[13px] text-[#3B4262]">
            <span className="h-9 w-16 rounded bg-[#1D0084] grid place-items-center text-white"><BookOpenText size={16} /></span>
            <span className="truncate flex-1">Sale la portada azul (al guardar)</span>
            <button type="button" onClick={() => setSinPortada(false)} className="text-[12.5px] font-semibold text-[#0b2da0]">
              Usar la del vídeo
            </button>
          </div>
        ) : null}
        <label className="flex items-center gap-2 text-[13.5px] text-[#0b2da0] font-semibold cursor-pointer">
          <ImageIcon size={15} />
          <span className="truncate">{portadaActual?.url || foto ? 'Cambiar la foto' : 'Elegir la foto'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              setFoto(e.target.files?.[0] || null)
              e.target.value = ''
            }}
          />
        </label>
      </div>
      <label className="block">
        <span className="block text-[13px] font-semibold text-[#3B4262] mb-1">El texto en neerlandés (para leer en pantalla y escuchar)</span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} className={AREA} placeholder="Una línea en blanco entre párrafo y párrafo" />
      </label>
      <label className="block">
        <span className="block text-[13px] font-semibold text-[#3B4262] mb-1">La traducción (sale plegada)</span>
        <textarea value={traduccion} onChange={(e) => setTraduccion(e.target.value)} rows={4} className={AREA} />
      </label>
      <label className="block">
        <span className="block text-[13px] font-semibold text-[#3B4262] mb-1">Palabras de la semana</span>
        <textarea
          value={palabras}
          onChange={(e) => setPalabras(e.target.value)}
          rows={5}
          className={AREA}
          placeholder={'Una por línea: palabra | traducción | ejemplo\nde fiets | la bici | Ik ga met de fiets naar mijn werk.'}
        />
      </label>
      <label className="block">
        <span className="block text-[13px] font-semibold text-[#3B4262] mb-1">Ejercicios sobre el texto (se hacen aquí mismo)</span>
        <textarea
          value={ejerciciosTexto}
          onChange={(e) => setEjerciciosTexto(e.target.value)}
          rows={7}
          className={`${AREA} font-mono text-[13px]`}
          placeholder={
            'Uno por línea:\nVF | Anna fietst naar haar werk. | niet waar >> Ze gaat met de bus.\nOP | Hoe laat staat Anna op? | om zeven uur | om acht uur | om zes uur\nHU | Anna drinkt ___ bij het ontbijt. | koffie | thee | melk\nHU | Ik sta om zeven uur ___. | op\nAB | Hoe laat sta jij op? | Ik sta om half zeven op.'
          }
        />
        <span className="block text-[12px] text-[#6B7393] mt-1">
          VF = verdadero o falso · OP = elegir (la primera es la buena) · HU = completar el ___ (la primera es la buena; sin más opciones, se escribe) · AB = escribir tú (con un ejemplo) · «&gt;&gt;» explicación.
          {ejerciciosTexto.trim() ? ` ${leidos.ejercicios.length} ejercicios.` : ''}
        </span>
        {leidos.noEntendidas.length ? (
          <span className="block text-[12.5px] text-red-600 mt-1">
            No entiendo {leidos.noEntendidas.length === 1 ? 'esta línea' : 'estas líneas'} (no se guardarán): {leidos.noEntendidas.slice(0, 3).join(' · ')}
          </span>
        ) : null}
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <input value={video} onChange={(e) => setVideo(e.target.value)} placeholder="Enlace del vídeo (Bunny, YouTube, Vimeo o NOS)" className={CAMPO} />
        <input value={comunidad} onChange={(e) => setComunidad(e.target.value)} placeholder="Enlace a los ejercicios en la comunidad" className={CAMPO} />
      </div>
      <label className="flex items-start gap-2.5 text-[13.5px] text-[#3B4262] cursor-pointer">
        <input type="checkbox" checked={videoEquipo} onChange={(e) => setVideoEquipo(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#0b2da0]" />
        <span>
          <span className="font-semibold text-[#0B1033]">El vídeo solo lo ve el equipo</span> (profes y monitores lo ponen en la clase
          compartiendo pantalla). Para vídeos con licencia, como los de Nieuwsbegrip: pega el enlace de la página donde lo ves tú con tu
          cuenta, no el de Bunny.
        </span>
      </label>
      {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
      <div className="flex justify-end">
        <button type="button" disabled={guardando || !titulo.trim() || !semana} onClick={guardar} className={BOTON_PRINCIPAL}>
          {guardando ? <Loader2 size={15} className="animate-spin" /> : null}
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </section>
  )
}

// ── En el Inicio ─────────────────────────────────────────────────────────

export function LecturaEnInicio({ orgslug }: { orgslug: string }) {
  const { datos } = useLecturas()
  const l = datos?.actual
  if (!l) return null
  return (
    <Link
      href={`${getUriWithOrg(orgslug, '/recursos')}#lectura`}
      className={`${TARJETA} flex items-center gap-3 px-4 py-3.5 hover:border-[#C9D4EC]`}
    >
      <Portada l={l} className="h-[52px] w-[80px] shrink-0 rounded-lg" />
      <span className="flex-1 min-w-0">
        <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0b2da0]">Lectura de la semana</span>
        <span className="block text-[14.5px] font-semibold text-[#0B1033] truncate" lang="nl">
          {l.titulo}
        </span>
        {l.titulo_es ? <span className="block text-[13px] text-[#6B7393] truncate">{l.titulo_es}</span> : null}
      </span>
    </Link>
  )
}
