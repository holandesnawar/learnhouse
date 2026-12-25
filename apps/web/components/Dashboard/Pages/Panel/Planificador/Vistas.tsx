'use client'
/** Las dos maneras de mirar el Planificador (25/12/2026): el mes y la lista. */
import React, { useState } from 'react'
import { Check, ChevronDown, Copy, Paperclip, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import type { CambioItem, ItemEstudio, PlanDatos } from '@services/estudio/estudio'
import { cuandoEs, cuantas, esTrabajo, estadoDe, loQueFalta, lunesDe, porHora, porSemanas, semanasDelMes, tituloCorto } from '@/lib/nawar/planificador'
import { alArrastrar, IconoFormato, Punto, TIPO_ARRASTRE } from './piezas'

type Comun = {
  datos: PlanDatos
  piezas: ItemEstudio[]
  colorDe: (campanaId: number) => string
  abrir: (p: ItemEstudio) => void
  cambiar: (id: number, cambio: CambioItem) => Promise<boolean>
}
const CABECERA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const A_LA_VISTA = 4

export function Mes({ datos, piezas, colorDe, abrir, cambiar, mes, conClases, campana, nueva }: Comun & { mes: string; conClases: boolean; campana: number; nueva: (fecha: string) => void }) {
  const [encima, setEncima] = useState('')
  const [enteros, setEnteros] = useState<string[]>([])
  const porDia = new Map<string, ItemEstudio[]>()
  for (const p of piezas) if (p.fecha) porDia.set(p.fecha, [...(porDia.get(p.fecha) || []), p])
  const bandas = datos.campanas.filter((c) => c.inicio && (!campana || c.id === campana))

  return (
    <div className="rounded-[10px] border border-[#E6E8EE] overflow-hidden">
      <div className="grid grid-cols-7 border-b border-[#E6E8EE] bg-[#F7F8FA]">
        {CABECERA.map((d) => (
          <div key={d} className="px-2 py-1.5 text-[12px] font-medium text-[#6B7384]">
            {d}
          </div>
        ))}
      </div>
      {semanasDelMes(mes).map((semana) => (
        <div key={semana[0]} className="grid grid-cols-7 [&:not(:last-child)]:border-b border-[#E6E8EE]">
          {semana.map((dia, i) => {
            const suyas = [...(porDia.get(dia) || [])].sort(porHora)
            const entero = enteros.includes(dia)
            const vistas = entero ? suyas : suyas.slice(0, suyas.length > A_LA_VISTA + 1 ? A_LA_VISTA : suyas.length)
            const fuera = dia.slice(0, 7) !== mes
            const hoy = dia === datos.hoy
            const clases = conClases ? datos.clases.filter((c) => c.fecha === dia) : []
            const tema = conClases && i === 0 ? datos.temas[dia] : ''
            return (
              <div
                key={dia}
                data-dia={dia}
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes(TIPO_ARRASTRE)) return
                  e.preventDefault()
                  setEncima(dia)
                }}
                onDragLeave={() => setEncima((x) => (x === dia ? '' : x))}
                onDrop={(e) => {
                  const id = Number(e.dataTransfer.getData(TIPO_ARRASTRE))
                  setEncima('')
                  if (id) void cambiar(id, { fecha: dia })
                }}
                className={`group relative min-h-[118px] px-1.5 pt-1 pb-6 ${i ? 'border-l border-[#F0F1F5]' : ''} ${encima === dia ? 'bg-[#EEF3FF]' : fuera ? 'bg-[#FBFBFC]' : 'bg-white'}`}
              >
                <div className="flex items-center gap-1 h-6">
                  <span className={`text-[12.5px] tabular-nums ${hoy ? 'inline-flex items-center justify-center w-[22px] h-[22px] rounded-full bg-[#0B1020] text-white font-semibold' : fuera ? 'text-[#B4BAC7]' : 'text-[#4B5565]'}`}>
                    {Number(dia.slice(8))}
                  </span>
                </div>
                {bandas
                  .filter((c) => dia >= c.inicio && dia <= (c.fin || c.inicio))
                  .map((c) => (
                    <div key={c.id} title={c.nombre} className="-mx-1.5 mb-1 h-[17px] flex items-center overflow-hidden" style={{ background: `${colorDe(c.id)}1F` }}>
                      {dia === c.inicio || i === 0 ? (
                        <span className="px-1.5 text-[11px] font-semibold truncate" style={{ color: colorDe(c.id) }}>
                          {c.nombre}
                        </span>
                      ) : null}
                    </div>
                  ))}
                <div className="space-y-[3px]">
                  {vistas.map((p) => {
                    const estado = estadoDe(p, datos.hoy)
                    return (
                      <button
                        key={p.id}
                        {...alArrastrar(p)}
                        onClick={() => abrir(p)}
                        title={`${p.hora ? `${p.hora} · ` : ''}${p.titulo}`}
                        className="w-full flex items-start gap-1.5 rounded-md border border-[#E6E8EE] bg-white pl-1.5 pr-1 py-[3px] text-left hover:border-[#B4BAC7] cursor-grab active:cursor-grabbing"
                        style={p.campana_id ? { borderLeft: `3px solid ${colorDe(p.campana_id)}` } : undefined}
                      >
                        <IconoFormato formato={p.formato} size={12} className={`mt-[2.5px] ${estado === 'publicada' ? 'text-[#B4BAC7]' : 'text-[#4B5565]'}`} />
                        <span className={`min-w-0 flex-1 line-clamp-2 [overflow-wrap:anywhere] text-[12px] leading-[16px] ${estado === 'publicada' ? 'text-[#8A93A3]' : estado === 'tarde' ? 'text-[#C8322B]' : 'text-[#0B1020]'}`}>{tituloCorto(p.titulo, p.formato)}</span>
                        {estado === 'por-preparar' ? null : (
                          <span className="mt-[2.5px]">
                            <Punto estado={estado} size={11} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                  {suyas.length > vistas.length || entero ? (
                    <button onClick={() => setEnteros((x) => (entero ? x.filter((d) => d !== dia) : [...x, dia]))} className="px-1 text-[11.5px] font-medium text-[#6B7384] hover:text-[#0B1020]">
                      {entero ? 'Ver menos' : `+${suyas.length - vistas.length} más`}
                    </button>
                  ) : null}
                  {tema ? <p className="px-1 text-[11.5px] leading-tight text-[#8A93A3] line-clamp-2">Tema: {tema}</p> : null}
                  {clases.map((c, n) => (
                    <p key={n} className="px-1 text-[11.5px] leading-tight text-[#8A93A3] truncate" title={`${c.nombre}${c.tema ? ` · ${c.tema}` : ''}`}>
                      {c.nombre}
                    </p>
                  ))}
                </div>
                <button
                  onClick={() => nueva(dia)}
                  title="Añadir aquí"
                  className="absolute left-1 right-1 bottom-0.5 h-5 flex items-center justify-center gap-1 text-[12px] font-medium text-[#1F3FD0] opacity-0 group-hover:opacity-100 focus:opacity-100"
                >
                  <Plus size={13} /> Añadir
                </button>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

export function Lista({ datos, piezas, colorDe, abrir, cambiar }: Comun) {
  const [cerradas, setCerradas] = useState<string[]>([])
  const bloques = porSemanas(piezas, datos.hoy)
  const campanas = new Map(datos.campanas.map((c) => [c.id, c.nombre]))
  if (!bloques.length) return <p className="py-10 text-center text-[14px] text-[#6B7384]">No hay nada con día todavía. Pulsa «Añadir» o arrastra una idea al calendario.</p>
  return (
    <div className="space-y-7">
      {bloques.map((b) => {
        const cerrada = cerradas.includes(b.clave)
        const vivas = b.piezas.filter((p) => p.estado !== 'hecho')
        const listas = vivas.filter((p) => p.listo).length
        const tema = b.clave === 'atras' ? '' : datos.temas[lunesDe(b.clave)]
        return (
          <section key={b.clave}>
            <button onClick={() => setCerradas((x) => (cerrada ? x.filter((c) => c !== b.clave) : [...x, b.clave]))} className="w-full flex flex-wrap items-baseline gap-x-2 pb-2 border-b border-[#E6E8EE] text-left">
              <ChevronDown size={15} className={`shrink-0 self-center text-[#8A93A3] transition-transform ${cerrada ? '-rotate-90' : ''}`} />
              <h3 className={`text-[15px] font-semibold ${b.clave === 'atras' ? 'text-[#C8322B]' : 'text-[#0B1020]'}`}>{b.titulo}</h3>
              <span className="text-[13px] text-[#6B7384]">
                {vivas.length ? `${vivas.length === 1 ? 'queda' : 'quedan'} ${vivas.length}${listas ? ` · ${cuantas(listas, 'lista', 'listas')}` : ''}` : 'todo hecho'}
                {tema ? ` · tema de clase: ${tema}` : ''}
              </span>
            </button>
            {cerrada
              ? null
              : b.dias.map((d) => (
                  <div key={d.dia} className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[150px_minmax(0,1fr)] gap-x-4 border-b border-[#F0F1F5] py-2">
                    <p className={`pt-2 text-[13.5px] first-letter:uppercase ${d.dia === datos.hoy ? 'font-semibold text-[#0B1020]' : 'text-[#4B5565]'}`}>{cuandoEs(d.dia, datos.hoy)}</p>
                    <ul>
                      {d.piezas.map((p) => {
                        const estado = estadoDe(p, datos.hoy)
                        const falta = loQueFalta(p)
                        const hecha = estado === 'publicada'
                        return (
                          <li key={p.id} className="flex items-center gap-3 py-1.5">
                            <button
                              onClick={() => cambiar(p.id, { estado: hecha ? 'idea' : 'hecho' })}
                              title={hecha ? 'Quitar la marca' : esTrabajo(p.formato) ? 'Marcar como hecha' : 'Marcar como publicada'}
                              className={`shrink-0 w-5 h-5 rounded-full border-[1.8px] inline-flex items-center justify-center ${hecha ? 'border-[#0E8A4F] text-[#0E8A4F]' : 'border-[#CFD5E1] text-transparent hover:border-[#0E8A4F] hover:text-[#0E8A4F]'}`}
                            >
                              <Check size={12} strokeWidth={3.4} />
                            </button>
                            <button onClick={() => abrir(p)} className="group min-w-0 flex-1 text-left">
                              <span className={`flex items-center gap-2 text-[14.5px] ${hecha ? 'text-[#8A93A3]' : 'text-[#0B1020] group-hover:text-[#1F3FD0]'}`}>
                                <IconoFormato formato={p.formato} size={15} className="text-[#6B7384]" />
                                <span className="sm:truncate">{p.titulo}</span>
                              </span>
                              <span className="block pl-[23px] text-[12.5px] text-[#8A93A3] truncate">
                                {[
                                  p.hora,
                                  p.campana_id ? (
                                    <span key="c" style={{ color: colorDe(p.campana_id) }} className="font-medium">
                                      {campanas.get(p.campana_id)}
                                    </span>
                                  ) : (
                                    ''
                                  ),
                                  p.responsable,
                                  hecha ? '' : p.listo ? 'Lista para subir' : falta,
                                ]
                                  .filter(Boolean)
                                  .map((x, i) => (
                                    <React.Fragment key={i}>
                                      {i ? ' · ' : ''}
                                      {x}
                                    </React.Fragment>
                                  ))}
                              </span>
                            </button>
                            {p.archivos.length + p.enlaces.length ? (
                              <span className="shrink-0 inline-flex items-center gap-1 text-[12.5px] text-[#6B7384]">
                                <Paperclip size={13} /> {p.archivos.length + p.enlaces.length}
                              </span>
                            ) : null}
                            {p.texto.trim() && !esTrabajo(p.formato) && !hecha ? (
                              <button onClick={() => navigator.clipboard.writeText(p.texto).then(() => toast.success('Texto copiado'))} className="shrink-0 hidden sm:inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1F3FD0] hover:underline">
                                <Copy size={13} /> Copiar texto
                              </button>
                            ) : null}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
          </section>
        )
      })}
    </div>
  )
}
