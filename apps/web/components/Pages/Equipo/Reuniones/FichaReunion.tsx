'use client'
/** Una reunión abierta: cuándo, dónde, quién va y, si se está votando, cómo va cada hora. */
import React, { useState } from 'react'
import { CalendarPlus, Loader2, MapPin, Pencil, Video, X } from 'lucide-react'
import toast from 'react-hot-toast'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { confirmar } from '@/lib/nawar/confirmar'
import { cuandoEs, cuantosFaltan, diaLargo, horaDe, horaFin, terminada } from '@/lib/nawar/reuniones'
import { mediaSrc } from '@services/messages/direct'
import type { Miembro } from '@services/equipo/equipo'
import { cancelarReunion, cambiarReunion, contestarReunion, elegirHora, recordarReunion, type PersonaReunion, type Reunion, type Voto } from '@services/reuniones/reuniones'
import ContestarPropuesta from './ContestarPropuesta'
import { POPPINS } from '../estilo'

const SECUNDARIO = 'inline-flex h-10 items-center gap-2 rounded-lg border border-[#DDE3EF] px-4 text-[14px] font-semibold text-[#0B1033] transition-colors hover:border-[#0b2da0] hover:text-[#0b2da0] disabled:opacity-50'
const PRINCIPAL = 'inline-flex h-10 items-center gap-2 rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white disabled:opacity-50'
const TITULO = 'text-[14px] font-semibold text-[#0B1033]'
const VOTO: Record<Voto, { texto: string; color: string }> = {
  si: { texto: 'Sí', color: '#16A34A' },
  quizas: { texto: 'Si hace falta', color: '#8A6A2A' },
  no: { texto: 'No', color: '#B4413C' },
}

export default function FichaReunion({
  r,
  orgId,
  token,
  equipo,
  ahora,
  onCambio,
  onEditar,
  onCancelada,
  onCerrar,
}: {
  r: Reunion
  orgId: number
  token: string
  equipo: Miembro[]
  ahora: string
  onCambio: (r: Reunion) => void
  onEditar: () => void
  onCancelada: () => void
  onCerrar: () => void
}) {
  const [ocupado, setOcupado] = useState('')
  const foto = (p: PersonaReunion) => equipo.find((m) => m.id === p.user_id)?.avatar
  const faltan = cuantosFaltan(r)
  const pasada = terminada(r, ahora)
  const yo = r.personas.find((p) => p.clave === r.mi_clave)
  const votando = r.estado === 'propuesta'
  // Con una sola hora no se vota: se acepta o no.
  const una = votando && r.opciones.length === 1 ? r.opciones[0] : null
  const otras = r.personas.filter((p) => p.propone)

  async function hacer(que: string, f: () => Promise<Reunion | void>, bien?: string) {
    setOcupado(que)
    try {
      const x = await f()
      if (x) onCambio(x)
      if (bien) toast.success(bien)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido hacer')
    }
    setOcupado('')
  }

  const estadoDe = (p: PersonaReunion) => {
    if (!p.contestado) return p.correo && !p.correo.ok ? { t: 'No le ha llegado el correo', c: '#B4413C' } : { t: 'Sin contestar', c: '#8A6A2A' }
    if (p.propone) return { t: 'Propone otra hora', c: '#8A6A2A' }
    if (una) return p.votos[una.id] === 'si' ? { t: 'Acepta', c: '#16A34A' } : { t: 'No puede', c: '#B4413C' }
    if (votando) return { t: 'Ha contestado', c: '#16A34A' }
    return p.va === 'si' ? { t: 'Viene', c: '#16A34A' } : { t: 'No puede', c: '#B4413C' }
  }

  return (
    <EnElCuerpo>
      <div className="fixed inset-0 z-[990] flex justify-end bg-[#0B1033]/35" onClick={onCerrar} role="dialog" aria-modal="true" aria-label={r.titulo}>
        <div className="flex h-full w-full max-w-[560px] flex-col bg-white" style={{ paddingTop: 'var(--sa-top, 0px)' }} onClick={(e) => e.stopPropagation()}>
          <div className="flex items-start gap-3 px-5 pt-5 sm:px-7">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#0b2da0]">{una ? (faltan ? 'Propuesta, esperando respuesta' : 'Propuesta, han contestado todos') : votando ? 'Buscando hora' : pasada ? 'Ya ha pasado' : 'Reunión confirmada'}</p>
              <h2 className="mt-0.5 text-[22px] font-bold leading-tight text-[#0B1033]" style={POPPINS}>
                {r.titulo}
              </h2>
              <p className="mt-1.5 text-[15px] text-[#0B1033] first-letter:uppercase">{una ? cuandoEs(una.inicio, r.duracion) : votando ? `${r.opciones.length} horas propuestas, de ${r.duracion} min` : cuandoEs(r.inicio, r.duracion)}</p>
              <p className="text-[13.5px] text-[#3B4262]">{r.mia ? 'La organizas tú' : `La organiza ${r.creado_por}`}</p>
            </div>
            <button onClick={onCerrar} aria-label="Cerrar" className="-mr-1.5 p-1.5 text-[#5B6382] hover:text-[#0B1033]">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 space-y-7 overflow-y-auto px-5 pb-8 pt-5 sm:px-7">
            <div className="flex flex-wrap gap-2 empty:hidden">
              {r.lugar.startsWith('http') && !votando ? (
                <a href={r.lugar} target="_blank" rel="noreferrer" className={PRINCIPAL}>
                  <Video size={16} /> Entrar
                </a>
              ) : null}
              {r.google && !pasada ? (
                <a href={r.google} target="_blank" rel="noreferrer" className={SECUNDARIO}>
                  <CalendarPlus size={16} /> Google Calendar
                </a>
              ) : null}
              {r.puedo && !pasada ? (
                <button onClick={onEditar} className={SECUNDARIO}>
                  <Pencil size={15} /> Cambiar
                </button>
              ) : null}
            </div>
            {r.lugar && (votando || !r.lugar.startsWith('http')) ? (
              <p className="!mt-4 flex items-start gap-2 text-[14.5px] text-[#0B1033]">
                <MapPin size={17} className="mt-0.5 shrink-0 text-[#0b2da0]" />
                <span className="break-all">{r.lugar.replace(/^https?:\/\//, '')}</span>
              </p>
            ) : null}
            {r.notas ? <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[#1F2440]">{r.notas}</p> : null}

            {yo && !pasada ? (
              <section>
                <h3 className={`${TITULO} mb-2.5`}>{una ? '¿Te va bien?' : votando ? '¿Qué horas te van?' : '¿Vienes?'}</h3>
                {votando ? (
                  <ContestarPropuesta key={r.opciones.map((o) => o.id).join() + yo.propone} opciones={r.opciones} duracion={r.duracion} votos={yo.votos} propone={yo.propone} contestado={yo.contestado} onMandar={(x) => hacer('voto', () => contestarReunion(orgId, r.id, x, token), 'Respuesta mandada')} />
                ) : (
                  <div className="flex gap-2">
                    {(['si', 'no'] as const).map((v) => (
                      <button key={v} disabled={!!ocupado} aria-pressed={yo.va === v} onClick={() => hacer(v, () => contestarReunion(orgId, r.id, { va: v }, token))} className={yo.va === v ? PRINCIPAL : SECUNDARIO}>
                        {ocupado === v ? <Loader2 size={15} className="animate-spin" /> : null}
                        {v === 'si' ? 'Voy' : 'No puedo'}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            ) : null}

            {otras.length ? (
              <section>
                <h3 className={`${TITULO} mb-1`}>{otras.length === 1 ? 'Proponen otra hora' : 'Proponen otras horas'}</h3>
                <ul className="divide-y divide-[#EEF1F7] border-y border-[#EEF1F7]">
                  {otras.map((p) => (
                    <li key={p.clave} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                      <span className="min-w-[190px] flex-1">
                        <span className="block text-[15px] font-semibold leading-snug text-[#0B1033] first-letter:uppercase">{cuandoEs(p.propone, r.duracion)}</span>
                        <span className="block text-[13.5px] text-[#3B4262]">{p.clave === r.mi_clave ? 'La propones tú' : p.nombre}</span>
                      </span>
                      {r.puedo ? (
                        <button
                          disabled={!!ocupado}
                          onClick={async () => {
                            const sola = r.personas.length === 1
                            if (await confirmar(`¿Pasarla al ${cuandoEs(p.propone, r.duracion)}? ${sola ? `A ${p.nombre} le llega la confirmación.` : 'A los demás les llega como propuesta nueva.'}`, { boton: 'Pasar a esa hora', peligro: false }))
                              hacer(`o${p.clave}`, () => cambiarReunion(orgId, r.id, { opciones: [p.propone] }, token), sola ? 'Reunión confirmada' : 'Les llega la hora nueva')
                          }}
                          className={PRINCIPAL}
                        >
                          {ocupado === `o${p.clave}` ? <Loader2 size={15} className="animate-spin" /> : null} Pasar a esa hora
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {votando && !una ? (
              <section>
                <h3 className={TITULO}>Cómo va cada hora</h3>
                <p className="mb-2.5 text-[13.5px] text-[#3B4262]">{faltan ? `Han contestado ${r.personas.length - faltan} de ${r.personas.length}` : 'Ya han contestado todos'}</p>
                <ul className="divide-y divide-[#EEF1F7] border-y border-[#EEF1F7]">
                  {r.opciones.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                      <div className="min-w-[190px] flex-1">
                        <p className="text-[15px] font-semibold leading-snug text-[#0B1033] first-letter:uppercase">
                          {diaLargo(o.inicio)}
                          {o.mejor ? <span className="ml-2 text-[13px] font-semibold text-[#16A34A]">La mejor</span> : null}
                        </p>
                        <p className="text-[13.5px] text-[#3B4262]">
                          {horaDe(o.inicio)} a {horaFin(o.inicio, r.duracion)}
                        </p>
                        <p className="mt-1 flex flex-wrap gap-x-3 text-[13px]">
                          {(['si', 'quizas', 'no'] as Voto[]).map((v) => {
                            const quien = r.personas.filter((p) => p.votos[o.id] === v).map((p) => p.nombre.split(' ')[0])
                            return quien.length ? (
                              <span key={v} className="text-[#1F2440]">
                                <b className="font-semibold" style={{ color: VOTO[v].color }}>
                                  {VOTO[v].texto}
                                </b>{' '}
                                {quien.join(', ')}
                              </span>
                            ) : null
                          })}
                        </p>
                      </div>
                      {r.puedo ? (
                        <button
                          disabled={!!ocupado}
                          onClick={async () => {
                            if (await confirmar(`¿Quedáis el ${cuandoEs(o.inicio, r.duracion)}? Les llega a todos la confirmación${faltan ? `, también a quien aún no ha contestado (${faltan})` : ''}.`, { boton: 'Sí, a esa hora', peligro: false })) hacer(o.id, () => elegirHora(orgId, r.id, o.id, token), 'Reunión confirmada')
                          }}
                          className={o.mejor ? PRINCIPAL : SECUNDARIO}
                        >
                          {ocupado === o.id ? <Loader2 size={15} className="animate-spin" /> : null} Elegir
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section>
              <h3 className={`${TITULO} mb-1`}>{votando ? 'Qué ha dicho cada uno' : 'Quién va'}</h3>
              <ul>
                {r.personas.map((p) => {
                  const e = estadoDe(p)
                  return (
                    <li key={p.clave} className="flex items-center gap-3 py-2">
                      <AvatarPersona nombre={p.nombre} src={foto(p) ? mediaSrc(foto(p)!) : null} size={32} />
                      <span className="min-w-0 flex-1 truncate text-[14.5px] text-[#0B1033]">{p.clave === r.mi_clave ? 'Tú' : p.nombre}</span>
                      <span className="shrink-0 text-[13px] font-semibold" style={{ color: e.c }}>
                        {e.t}
                      </span>
                    </li>
                  )
                })}
              </ul>
              {r.puedo && faltan && !pasada ? (
                <button disabled={!!ocupado} onClick={() => hacer('recordar', async () => void (await recordarReunion(orgId, r.id, token)), 'Les llega otro correo')} className={`${SECUNDARIO} mt-2`}>
                  {ocupado === 'recordar' ? <Loader2 size={15} className="animate-spin" /> : null} Recordárselo a quien falta
                </button>
              ) : null}
              {una && r.puedo ? (
                <div className="mt-4">
                  <button
                    disabled={!!ocupado}
                    onClick={async () => {
                      if (await confirmar(`¿Confirmarla para el ${cuandoEs(una.inicio, r.duracion)}${faltan ? ', aunque falte gente por contestar' : ''}? Les llega a todos.`, { boton: 'Confirmar ya', peligro: false })) hacer('ya', () => elegirHora(orgId, r.id, una.id, token), 'Reunión confirmada')
                    }}
                    className={faltan || otras.length ? SECUNDARIO : PRINCIPAL}
                  >
                    {ocupado === 'ya' ? <Loader2 size={15} className="animate-spin" /> : null} Confirmar ya
                  </button>
                  {faltan ? <p className="mt-2 text-[13.5px] text-[#3B4262]">Si aceptan todos, se confirma sola.</p> : null}
                </div>
              ) : null}
            </section>

            {r.puedo && !pasada ? (
              <button
                disabled={!!ocupado}
                onClick={async () => {
                  if (!(await confirmar(`¿Cancelar «${r.titulo}»? A todos les llega un correo.`, { boton: 'Sí, cancelar', peligro: true }))) return
                  hacer('cancelar', async () => {
                    await cancelarReunion(orgId, r.id, token)
                    onCancelada()
                  }, 'Reunión cancelada')
                }}
                className="text-[14px] font-semibold text-[#B4413C]"
              >
                Cancelar la reunión
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </EnElCuerpo>
  )
}
