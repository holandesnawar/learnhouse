'use client'
/**
 * La ficha de una pieza del Planificador (25/12/2026): cuándo sale, el texto,
 * el material y dónde se ha publicado. Se guarda sola. Una nueva se crea al
 * pulsar «Añadir»; entonces ya se le puede subir material.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Copy, CopyPlus, Download, FileUp, Link2, Loader2, Trash2, X } from 'lucide-react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { bajarArchivo, quitarArchivo, subirArchivo, type CambioItem, type ItemEstudio, type PlanDatos } from '@services/estudio/estudio'
import { cuandoEs, esTrabajo, estadoDe, tamano } from '@/lib/nawar/planificador'
import { BOTON, BOTON_PRINCIPAL } from '../ui'
import { CAMPO, ETIQUETA, IconoFormato, NOMBRE_ESTADO, Punto } from './piezas'

export type Borrador = Partial<ItemEstudio> & { id: 0 }

export default function FichaPieza({
  pieza,
  datos,
  orgId,
  token,
  onCerrar,
  onCambiar,
  onCrear,
  onBorrar,
  onDuplicar,
  onPuesta,
}: {
  pieza: ItemEstudio | Borrador
  datos: PlanDatos
  orgId: number
  token: string
  onCerrar: () => void
  onCambiar: (id: number, cambio: CambioItem) => Promise<boolean>
  onCrear: (datos: CambioItem) => Promise<boolean>
  onBorrar: (p: ItemEstudio) => void
  onDuplicar: (p: ItemEstudio) => void
  /** Tras subir o quitar un archivo llega la pieza entera. */
  onPuesta: (p: ItemEstudio) => void
}) {
  const nueva = !pieza.id
  const [v, setV] = useState(() => ({
    titulo: pieza.titulo || '',
    texto: pieza.texto || '',
    formato: pieza.formato || '',
    objetivo: pieza.objetivo || '',
    fecha: pieza.fecha || '',
    hora: pieza.hora || '',
    campana_id: pieza.campana_id || 0,
    responsable: pieza.responsable || '',
  }))
  const [guardando, setGuardando] = useState(false)
  const [subiendo, setSubiendo] = useState(0)
  const [enlace, setEnlace] = useState('')
  const [encima, setEncima] = useState(false)
  const elegir = useRef<HTMLInputElement>(null)
  const espera = useRef<{ id: ReturnType<typeof setTimeout> | null; cambio: CambioItem }>({ id: null, cambio: {} })

  // Se guarda sola: lo que se elige, al momento; lo que se escribe, al parar.
  const soltar = useCallback(async () => {
    if (espera.current.id) clearTimeout(espera.current.id)
    const cambio = espera.current.cambio
    espera.current = { id: null, cambio: {} }
    if (nueva || !Object.keys(cambio).length) return
    // Un título vacío no se guarda: se queda el de antes.
    if (cambio.titulo !== undefined && !cambio.titulo.trim()) delete cambio.titulo
    if (!Object.keys(cambio).length) return
    setGuardando(true)
    await onCambiar(pieza.id, cambio)
    setGuardando(false)
  }, [nueva, onCambiar, pieza.id])
  const poner = (cambio: Partial<typeof v>, ya = true) => {
    setV((x) => ({ ...x, ...cambio }))
    if (nueva) return
    espera.current.cambio = { ...espera.current.cambio, ...cambio }
    if (espera.current.id) clearTimeout(espera.current.id)
    espera.current.id = setTimeout(soltar, ya ? 0 : 700)
  }
  const soltarRef = useRef(soltar)
  soltarRef.current = soltar
  useEffect(() => () => void soltarRef.current(), [])
  const cerrar = useCallback(() => {
    void soltarRef.current()
    onCerrar()
  }, [onCerrar])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [cerrar])

  const p = pieza as ItemEstudio
  const estado = nueva ? 'por-preparar' : estadoDe(p, datos.hoy)
  const trabajo = esTrabajo(v.formato)

  const crear = async () => {
    if (!v.titulo.trim()) return toast.error('Escribe qué es')
    setGuardando(true)
    await onCrear({ ...v, tipo: 'idea', area: 'contenido' })
    setGuardando(false)
  }
  const subir = async (lista: FileList | null) => {
    for (const f of Array.from(lista || [])) {
      setSubiendo((n) => n + 1)
      try {
        onPuesta(await subirArchivo(orgId, p.id, f, token))
      } catch (e: any) {
        toast.error(`${f.name}: ${e?.message || 'no se ha podido subir'}`)
      }
      setSubiendo((n) => n - 1)
    }
    if (elegir.current) elegir.current.value = ''
  }
  const ponerEnlace = async () => {
    if (!enlace.trim()) return
    if (await onCambiar(p.id, { enlaces: [...p.enlaces, { url: enlace.trim(), titulo: '' }] })) setEnlace('')
  }

  return (
    <EnElCuerpo>
      <div className="fixed inset-0 flex justify-end">
        <button aria-label="Cerrar" onClick={cerrar} className="absolute inset-0 bg-[#0B1020]/35" />
        <aside role="dialog" aria-label={nueva ? 'Nueva pieza' : v.titulo} className="relative h-full w-full max-w-[560px] bg-white shadow-2xl flex flex-col">
          <header className="flex items-center gap-3 px-5 h-14 border-b border-[#E6E8EE]">
            <Punto estado={estado} size={16} />
            <span className="text-[13.5px] text-[#4B5565]">{nueva ? 'Nueva' : NOMBRE_ESTADO[estado]}</span>
            <span className="text-[12.5px] text-[#8A93A3]">{guardando ? 'Guardando…' : ''}</span>
            <span className="flex-1" />
            {!nueva ? (
              <>
                <button onClick={() => onDuplicar(p)} title="Duplicar" className="p-1.5 text-[#6B7384] hover:text-[#0B1020]">
                  <CopyPlus size={17} />
                </button>
                <button onClick={() => onBorrar(p)} title="Borrar" className="p-1.5 text-[#6B7384] hover:text-[#C8322B]">
                  <Trash2 size={17} />
                </button>
              </>
            ) : null}
            <button onClick={cerrar} title="Cerrar" className="p-1.5 text-[#6B7384] hover:text-[#0B1020]">
              <X size={19} />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
            <textarea
              value={v.titulo}
              onChange={(e) => poner({ titulo: e.target.value.replace(/\n/g, ' ') }, false)}
              rows={1}
              autoFocus={nueva}
              placeholder="¿Qué es? Reel · los tres errores…"
              className="w-full resize-none text-[21px] font-semibold leading-snug tracking-[-0.01em] text-[#0B1020] placeholder:text-[#B4BAC7] outline-none"
            />

            <div className="flex flex-wrap gap-1.5">
              {datos.formatos.map((f) => (
                <button
                  key={f.id}
                  onClick={() => poner({ formato: v.formato === f.id ? '' : f.id })}
                  className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[13px] font-medium ${
                    v.formato === f.id ? 'border-[#0B1020] bg-[#0B1020] text-white' : 'border-[#E6E8EE] text-[#4B5565] hover:border-[#B4BAC7] hover:text-[#0B1020]'
                  }`}
                >
                  <IconoFormato formato={f.id} /> {f.nombre.replace('Publicación en la comunidad', 'Comunidad').replace('Artículo del blog', 'Blog')}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <div>
                <label className={ETIQUETA}>Día{v.fecha ? <span className="text-[#8A93A3] font-normal"> · {cuandoEs(v.fecha, datos.hoy)}</span> : null}</label>
                <input type="date" value={v.fecha} onChange={(e) => poner({ fecha: e.target.value })} className={CAMPO} />
              </div>
              <div>
                <label className={ETIQUETA}>Hora</label>
                <input type="time" value={v.hora} onChange={(e) => poner({ hora: e.target.value })} className={CAMPO} />
              </div>
              <div>
                <label className={ETIQUETA}>Campaña</label>
                <select value={v.campana_id} onChange={(e) => poner({ campana_id: Number(e.target.value) })} className={CAMPO}>
                  <option value={0}>Ninguna, contenido normal</option>
                  {datos.campanas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={ETIQUETA}>Quién lo hace</label>
                <input value={v.responsable} onChange={(e) => poner({ responsable: e.target.value }, false)} placeholder="Yo" className={CAMPO} />
              </div>
              {!trabajo ? (
                <div className="col-span-2">
                  <label className={ETIQUETA}>Para qué</label>
                  <div className="flex gap-1.5">
                    {datos.objetivos.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => poner({ objetivo: v.objetivo === o.id ? '' : o.id })}
                        className={`h-8 px-3 rounded-lg border text-[13px] font-medium ${v.objetivo === o.id ? 'border-[#0B1020] bg-[#0B1020] text-white' : 'border-[#E6E8EE] text-[#4B5565] hover:border-[#B4BAC7]'}`}
                      >
                        {o.nombre}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className={`${ETIQUETA} !mb-0`}>{trabajo ? 'Notas' : v.formato === 'correo' ? 'El correo: asunto y texto' : 'El texto: guion, frases y descripción'}</label>
                {v.texto.trim() ? (
                  <button
                    onClick={() => navigator.clipboard.writeText(v.texto).then(() => toast.success('Copiado'))}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1F3FD0] hover:underline"
                  >
                    <Copy size={13} /> Copiar
                  </button>
                ) : null}
              </div>
              <textarea
                value={v.texto}
                onChange={(e) => poner({ texto: e.target.value }, false)}
                rows={6}
                placeholder={trabajo ? 'Lo que haya que recordar.' : 'Déjalo escrito aquí: el día que toque, solo hay que copiarlo.'}
                className="w-full rounded-lg border border-[#DDE1EA] px-3 py-2.5 text-[14.5px] leading-relaxed text-[#0B1020] placeholder:text-[#9AA2B1] outline-none focus:border-[#1F3FD0] focus:ring-2 focus:ring-[#1F3FD0]/12"
              />
            </div>

            {!nueva ? (
              <div>
                <label className={ETIQUETA}>El material</label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setEncima(true)
                  }}
                  onDragLeave={() => setEncima(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setEncima(false)
                    void subir(e.dataTransfer.files)
                  }}
                  className={`rounded-lg border border-dashed px-3 py-3 ${encima ? 'border-[#1F3FD0] bg-[#F5F7FF]' : 'border-[#CFD5E1]'}`}
                >
                  {p.archivos.map((a) => (
                    <div key={a.id} className="flex items-center gap-2 py-1.5 text-[13.5px]">
                      <button onClick={() => bajarArchivo(orgId, p.id, a, token).catch((e) => toast.error(e.message))} className="min-w-0 flex-1 inline-flex items-center gap-2 text-left text-[#0B1020] hover:text-[#1F3FD0]">
                        <Download size={15} className="shrink-0" /> <span className="truncate">{a.nombre}</span>
                        <span className="shrink-0 text-[12px] text-[#8A93A3]">{tamano(a.tamano)}</span>
                      </button>
                      <button onClick={() => quitarArchivo(orgId, p.id, a.id, token).then(onPuesta).catch((e) => toast.error(e.message))} title="Quitar" className="p-1 text-[#8A93A3] hover:text-[#C8322B]">
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                  {p.enlaces.map((e, i) => (
                    <div key={e.url + i} className="flex items-center gap-2 py-1.5 text-[13.5px]">
                      <a href={e.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 inline-flex items-center gap-2 text-[#1F3FD0] hover:underline">
                        <Link2 size={15} className="shrink-0" /> <span className="truncate">{e.titulo || e.url.replace(/^https?:\/\/(www\.)?/, '')}</span>
                      </a>
                      <button onClick={() => onCambiar(p.id, { enlaces: p.enlaces.filter((_, j) => j !== i) })} title="Quitar" className="p-1 text-[#8A93A3] hover:text-[#C8322B]">
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input ref={elegir} type="file" multiple hidden onChange={(e) => void subir(e.target.files)} />
                    <button onClick={() => elegir.current?.click()} disabled={!!subiendo} className={BOTON}>
                      {subiendo ? <Loader2 size={14} className="animate-spin" /> : <FileUp size={14} />} {subiendo ? 'Subiendo…' : 'Subir archivos'}
                    </button>
                    <input
                      value={enlace}
                      onChange={(e) => setEnlace(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && void ponerEnlace()}
                      onBlur={() => void ponerEnlace()}
                      placeholder="o pega un enlace de Drive o Canva"
                      className={`${CAMPO} flex-1 min-w-[180px] !h-8 !text-[13px]`}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {!nueva && !trabajo && v.formato !== 'correo' && v.formato !== 'anuncio' && v.formato !== 'directo' ? (
              <div>
                <label className={ETIQUETA}>Dónde está publicado</label>
                <div className="flex flex-wrap gap-1.5">
                  {datos.canales.map((c) => {
                    const dia = p.canales[c.id]
                    return (
                      <button
                        key={c.id}
                        onClick={() => onCambiar(p.id, dia ? { canales: { [c.id]: false } } : { canales: { [c.id]: true }, estado: 'hecho' })}
                        className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[13px] font-medium ${dia ? 'border-[#0E8A4F] text-[#0E8A4F]' : 'border-[#E6E8EE] text-[#4B5565] hover:border-[#B4BAC7]'}`}
                      >
                        {dia ? <Check size={14} strokeWidth={3} /> : null} {c.nombre}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>

          <footer className="flex flex-wrap items-center gap-2 px-5 py-3 border-t border-[#E6E8EE]">
            {nueva ? (
              <button onClick={crear} disabled={guardando} className={BOTON_PRINCIPAL}>
                {v.fecha ? 'Añadir al calendario' : 'Guardar como idea'}
              </button>
            ) : p.estado === 'hecho' ? (
              <button onClick={() => onCambiar(p.id, { estado: 'idea' })} className={BOTON}>
                {trabajo ? 'Volver a abrir' : 'No está publicada'}
              </button>
            ) : (
              <>
                <button onClick={() => onCambiar(p.id, { estado: 'hecho' })} className={BOTON_PRINCIPAL}>
                  <Check size={15} /> {trabajo ? 'Hecha' : 'Ya está publicada'}
                </button>
                {!trabajo ? (
                  <button onClick={() => onCambiar(p.id, { listo: !p.listo })} className={BOTON}>
                    {p.listo ? 'Le falta algo todavía' : 'El material está listo'}
                  </button>
                ) : null}
              </>
            )}
          </footer>
        </aside>
      </div>
    </EnElCuerpo>
  )
}
