'use client'
/**
 * La portada de un espacio, como en Circle (rediseño, rama diseno, 07/11/2026):
 * un banner limpio con el título del espacio y, debajo, lo que se quiera
 * poner (las carpetas de Recursos, la descripción de un canal).
 *
 * Lo pone el administrador con «Editar portada»: título, una frase y una
 * imagen, que se sube ahí mismo (26/12/2026, «como en las clases»). Con
 * `solo_imagen` (de serie al subirla) el diseño ya trae el título: sale entero,
 * sin texto ni velo encima, también en la app. Medida: 1600 × 560, la misma que
 * las portadas de los cursos. Sin imagen, el azul de la escuela con su luz
 * y sus puntos, igual que el banner de «Bienvenida» (08/11).
 *
 * `enChat` (27/12/2026, Victorias): un canal de chat no lleva portada de serie.
 * Con imagen, sale encima de los mensajes sin pasar del 30 % de la pantalla; la
 * pone el administrador desde «⋯ → Poner portada» (`abierta`).
 * Se guarda en org_config `portadas[clave]` (`PUT /orgs/{id}/config/portadas/{clave}`).
 */
import React, { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Pencil, Trash2, X } from 'lucide-react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { getAPIUrl } from '@services/config/config'
import { useEsApp } from '@/lib/nawar/app'
import { fotoEnJpeg } from '@/lib/nawar/prepararFoto'
import { subirImagenNovedad } from '@services/novedades/novedades'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { mediaSrc } from '@services/messages/direct'

export type PortadaDatos = { titulo: string; subtitulo: string; imagen: string; solo_imagen?: boolean }

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

export function usePortada(clave: string, porDefecto: Partial<PortadaDatos>) {
  const org = useOrg() as any
  const guardada = (org?.config?.config?.portadas || {})[clave] as PortadaDatos | undefined
  return {
    titulo: guardada?.titulo || porDefecto.titulo || '',
    subtitulo: guardada?.subtitulo ?? porDefecto.subtitulo ?? '',
    imagen: guardada?.imagen || porDefecto.imagen || '',
    solo_imagen: !!guardada?.imagen && !!guardada?.solo_imagen,
  }
}

export default function Portada({
  clave,
  titulo,
  subtitulo = '',
  pequena = false,
  etiqueta = '',
  enChat = false,
  abierta = false,
  onCerrar,
  rellenar = (t) => t,
  ayudaTitulo = '',
  children,
}: {
  clave: string
  titulo: string
  subtitulo?: string
  pequena?: boolean
  /** La línea pequeña encima del título («Comunidad», «Empieza aquí»). */
  etiqueta?: string
  enChat?: boolean
  /** La ventana de editar, abierta desde fuera (con `onCerrar`). */
  abierta?: boolean
  onCerrar?: () => void
  /** Lo que cambia según quién mira («{nombre}»): se guarda el hueco, no el nombre. */
  rellenar?: (texto: string) => string
  ayudaTitulo?: string
  children?: React.ReactNode
}) {
  const org = useOrg() as any
  const enApp = useEsApp()
  const session = useLHSession() as any
  const { isAdmin } = useAdminStatus() as any
  const inicial = usePortada(clave, { titulo, subtitulo })
  const [datos, setDatos] = useState<PortadaDatos>(inicial)
  const queryClient = useQueryClient()
  // Lo guardado puede llegar después de pintar (la escuela aún cargaba) o
  // cambiar al guardar: la portada sigue a lo guardado (09/11/2026, "lo guardo
  // y me lo pone como antes").
  const huella = `${inicial.titulo}|${inicial.subtitulo}|${inicial.imagen}|${inicial.solo_imagen}`
  useEffect(() => {
    setDatos(inicial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [huella])
  const [editandoAqui, setEditandoAqui] = useState(false)
  const editando = editandoAqui || abierta
  const setEditando = (v: boolean) => {
    setEditandoAqui(v)
    if (!v) onCerrar?.()
  }
  const [borrador, setBorrador] = useState<PortadaDatos>(inicial)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (abierta) setBorrador(inicial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierta])
  const [subiendo, setSubiendo] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)
  // Una imagen que ya no se puede cargar no deja un hueco: vuelve el azul.
  const [rota, setRota] = useState('')

  async function subir(f: File | undefined) {
    if (!f) return
    setSubiendo(true)
    setError('')
    // 2400 px de ancho: nítida también en pantallas retina.
    const r = await subirImagenNovedad(org.id, await fotoEnJpeg(f, 2400, 0.9), session?.data?.tokens?.access_token)
    setSubiendo(false)
    if (!r.ok || !r.url) return setError(r.error || 'No se ha podido subir la imagen')
    setBorrador((b) => ({ ...b, imagen: r.url!, solo_imagen: b.imagen ? b.solo_imagen : true }))
  }

  async function guardar() {
    setGuardando(true)
    setError('')
    try {
      const r = await fetch(`${getAPIUrl()}orgs/${org.id}/config/portadas/${encodeURIComponent(clave)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.data?.tokens?.access_token}` },
        body: JSON.stringify(borrador),
      })
      if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.detail || 'No se pudo guardar')
      const d = await r.json()
      setDatos({ titulo: d.titulo || titulo, subtitulo: d.subtitulo ?? '', imagen: d.imagen || '', solo_imagen: !!d.solo_imagen })
      setEditando(false)
      // Que la escuela vuelva a leer su configuración: si no, al volver a
      // esta página salía la portada de antes (la guardada en memoria 5 min).
      queryClient.invalidateQueries({ queryKey: ['org'] })
    } catch (e: any) {
      setError(String(e?.message || 'No se pudo guardar'))
    } finally {
      setGuardando(false)
    }
  }

  const conImagen = !!datos.imagen && rota !== datos.imagen
  const soloImagen = conImagen && !!datos.solo_imagen
  const fondo = conImagen
    ? { backgroundImage: `linear-gradient(rgba(6,18,80,0.45), rgba(6,18,80,0.45)), url('${mediaSrc(datos.imagen)}')`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : undefined
  const frase = rellenar(datos.subtitulo)
  const nombre = rellenar(datos.titulo || titulo)

  // En la app, sin el cartel azul (19/12/2026: «parece una web»): un título
  // grande como el de las apps del iPhone, la frase debajo y lo de dentro.
  if (enApp && !soloImagen && !enChat) {
    return (
      <div>
        <div className="px-1 pb-3 pt-1">
          <h1 className="text-[28px] font-bold leading-tight text-[#0B1033]" style={POPPINS}>
            {nombre}
          </h1>
          {frase ? <p className="mt-1 text-[15px] leading-snug text-[#6B7393]">{frase}</p> : null}
        </div>
        {children ? <div className="rounded-2xl border border-[#E4E8F2] bg-white px-4 py-3.5">{children}</div> : null}
      </div>
    )
  }

  const editar = isAdmin && !enChat ? (
      <button
        type="button"
        onClick={() => {
          setBorrador(datos)
          setEditando(true)
        }}
        className="absolute top-3 right-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/90 text-[#0b2da0] text-[12.5px] font-semibold hover:bg-white"
      >
        <Pencil size={13} /> Editar portada
      </button>
  ) : null

  return (
    <div className={children ? 'rounded-2xl overflow-hidden border border-[#E4E8F2] bg-white' : ''}>
      {/* El mismo banner que «Bienvenida» (Empieza aquí): azul de la escuela,
          la luz arriba a la derecha y los puntos de la marca. */}
      {enChat && !conImagen ? null : soloImagen ? (
        <section className={`relative overflow-hidden rounded-2xl ${children ? 'rounded-b-none' : ''} bg-[#F0F5FF]`}>
          <h1 className="sr-only">{nombre}</h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mediaSrc(datos.imagen)}
            alt=""
            fetchPriority="high"
            onError={() => setRota(datos.imagen)}
            className={`block h-auto w-full object-cover ${enChat ? 'max-h-[30vh]' : 'max-h-[460px]'}`}
          />
          {editar}
        </section>
      ) : (
      <section
        className={`rounded-2xl ${children ? 'rounded-b-none' : ''} bg-[#0b2da0] text-white px-5 sm:px-8 ${pequena ? 'py-6 sm:py-7' : 'py-7 sm:py-9'} relative overflow-hidden`}
        style={fondo}
      >
        {!conImagen ? (
          <div aria-hidden className="absolute inset-0 opacity-60" style={{ backgroundImage: 'radial-gradient(circle 420px at 100% 0%, rgba(77,163,255,0.35), transparent 70%), radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)', backgroundSize: 'auto, 26px 26px' }} />
        ) : null}
        <div className="relative pr-28 sm:pr-36">
          {etiqueta ? <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#9CC9FF]">{etiqueta}</p> : null}
          <h1 className={`${etiqueta ? 'mt-2' : ''} text-[26px] sm:text-[32px] font-bold leading-tight`} style={POPPINS}>
            {nombre}
          </h1>
          {frase ? <p className="mt-2 text-[15px] text-white/90 max-w-[560px]">{frase}</p> : null}
        </div>
        {editar}
      </section>
      )}
      {children ? <div className="px-5 sm:px-6 py-4">{children}</div> : null}

      {editando ? (
        <EnElCuerpo>
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-[#0a1656]/40" onClick={() => setEditando(false)}>
          <div className="w-full max-h-full max-w-[520px] overflow-y-auto rounded-2xl bg-white p-5 space-y-3.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#0B1033]">Portada de «{rellenar(titulo)}»</h2>
              <button type="button" onClick={() => setEditando(false)} className="p-1.5 rounded-lg text-[#6B7393] hover:bg-[#F2F5FB]" aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            {(
              [
                ['titulo', 'Título', titulo],
                ['subtitulo', 'Frase debajo (opcional)', 'Para qué sirve este espacio'],
              ] as const
            ).map(([k, etiqueta, ph]) => (
              <label key={k} className="block">
                <span className="block text-[12.5px] font-semibold text-[#3B4262] mb-1">{etiqueta}</span>
                <input
                  value={(borrador as any)[k]}
                  onChange={(e) => setBorrador({ ...borrador, [k]: e.target.value })}
                  placeholder={ph}
                  className="w-full h-10 px-3 rounded-lg border border-[#DDE3F0] text-[14px] outline-none focus:border-[#0b2da0]"
                />
                {k === 'titulo' && ayudaTitulo ? <span className="mt-1 block text-[12.5px] text-[#3B4262]">{ayudaTitulo}</span> : null}
              </label>
            ))}
            <div>
              <span className="mb-1 block text-[12.5px] font-semibold text-[#3B4262]">Banner (opcional)</span>
              <input
                ref={archivo}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  subir(f)
                }}
              />
              {borrador.imagen ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaSrc(borrador.imagen)} alt="" className="mb-2 block h-auto max-h-[220px] w-full rounded-xl border border-[#E4E8F2] object-cover" />
              ) : null}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  disabled={subiendo}
                  onClick={() => archivo.current?.click()}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#DDE3F0] px-3.5 text-[13.5px] font-semibold text-[#0b2da0] hover:border-[#0b2da0] disabled:opacity-60"
                >
                  <ImagePlus size={16} /> {subiendo ? 'Subiendo…' : borrador.imagen ? 'Cambiar la imagen' : 'Subir una imagen'}
                </button>
                {borrador.imagen && !subiendo ? (
                  <button
                    type="button"
                    onClick={() => setBorrador({ ...borrador, imagen: '', solo_imagen: false })}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#6B7393] hover:text-red-600"
                  >
                    <Trash2 size={15} /> Quitarla
                  </button>
                ) : null}
              </div>
              {borrador.imagen ? (
                <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[13.5px] text-[#171a2e]">
                  <input
                    type="checkbox"
                    checked={!!borrador.solo_imagen}
                    onChange={(e) => setBorrador({ ...borrador, solo_imagen: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[#0b2da0]"
                  />
                  El título ya va en la imagen: enseñarla sola, sin texto encima
                </label>
              ) : null}
              <p className="mt-2 text-[12.5px] text-[#3B4262]">
                1600 × 560 px, como las portadas de los cursos. Sin imagen sale el azul de la escuela.
              </p>
            </div>
            {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEditando(false)} className="h-9 px-3.5 rounded-lg text-[13.5px] font-semibold text-[#3B4262] hover:bg-[#F2F5FB]">
                Cancelar
              </button>
              <button type="button" disabled={guardando || subiendo} onClick={guardar} className="h-9 px-4 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold disabled:opacity-60">
                {guardando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
        </EnElCuerpo>
      ) : null}
    </div>
  )
}
