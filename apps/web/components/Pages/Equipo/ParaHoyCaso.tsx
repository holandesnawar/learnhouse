'use client'
/**
 * El caso de UN alumno en «Para hoy» (24/12/2026): qué hacer ahora, con el
 * WhatsApp ya escrito, y todo lo que hay que saber antes de escribirle (qué
 * hizo cada semana, a qué clases vino, qué se habló). Se usa en la lista
 * (`ParaHoy.tsx`) y en la ficha del alumno del panel.
 *
 * Nada se manda solo: se abre WhatsApp con el texto y al volver se pregunta
 * si se envió. Con lo que se apunta, la escuela sabe cuándo toca el paso
 * siguiente (apps/api/src/services/equipo/para_hoy.py).
 */
import React, { useEffect, useState } from 'react'
import { Check, Copy, Minus, Phone, X } from 'lucide-react'
import { WhatsappLogo } from '@phosphor-icons/react'
import toast from 'react-hot-toast'
import { apuntarContacto, deshacerContacto, type AlumnoHoy, type ApunteContacto, type DatosHoy, type SemanaAlumno } from '@services/equipo/equipo'
import { enlaceWhatsApp, faltaPrefijo } from '@/lib/nawar/mensajesMonitor'
import { diaConNombre, diaCorto, enLaborable, enlaceLlamar, masDias, rango, textoContacto } from '@/lib/nawar/paraHoy'

export const BOTON = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#DDE3EF] bg-white px-3.5 text-[14px] font-semibold text-[#0B1033] hover:border-[#0b2da0] disabled:opacity-50'
const PRINCIPAL = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-50'
const VERDE = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#16794A] px-4 text-[14px] font-semibold text-white hover:bg-[#12653d]'
const TITULO = 'text-[15px] font-semibold text-[#0B1033]'

/** Qué hacer ahora: el paso, el mensaje y qué pasó. */
export function QueHacer({
  alumno,
  hoy,
  orgId,
  token,
  onHecho,
  enlaces,
}: {
  alumno: AlumnoHoy
  hoy: string
  orgId: number
  token: string
  onHecho: () => void
  /** Botones propios del panel (abrir su ficha, ir a los pagos). */
  enlaces?: React.ReactNode
}) {
  const r = alumno.recomendacion
  const [texto, setTexto] = useState(r.mensaje || '')
  const [tel, setTel] = useState(alumno.telefono || '')
  const [fase, setFase] = useState<'' | 'enviado' | 'hablado' | 'otro-dia'>('')
  const [nota, setNota] = useState('')
  const [volver, setVolver] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    setTexto(r.mensaje || '')
    setTel(alumno.telefono || '')
    setFase('')
    setNota('')
    setVolver('')
  }, [alumno.user_id, r.motivo, r.paso, r.mensaje, alumno.telefono])

  const apuntar = async (d: Omit<ApunteContacto, 'motivo'>, aviso: string) => {
    setGuardando(true)
    try {
      await apuntarContacto(orgId, alumno.user_id, { motivo: r.motivo, hito: r.hito, ...d }, token)
      toast.success(aviso)
      onHecho()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido apuntar')
    } finally {
      setGuardando(false)
    }
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto)
      toast.success('Mensaje copiado')
      setFase('enviado')
    } catch {
      toast.error('No se ha podido copiar: selecciónalo y cópialo a mano')
    }
  }

  if (r.estado !== 'hoy') {
    const t =
      r.estado === 'esperando'
        ? `Ya se ha contactado. Si no hay novedades, te volverá a salir el ${diaConNombre(r.hasta || '')}.`
        : r.estado === 'direccion'
          ? 'Esto ya lo lleva la dirección. Tú no tienes que hacer nada.'
          : r.estado === 'pausa'
            ? 'Tiene la formación en pausa: no hace falta escribirle.'
            : 'Va bien. No hace falta escribirle.'
    return (
      <div className="rounded-2xl border border-[#E4E8F2] bg-white p-5">
        {r.por_que ? <p className="text-[15px] font-semibold text-[#0B1033]">{r.por_que}</p> : null}
        <p className={`text-[14.5px] text-[#1F2433] ${r.por_que ? 'mt-1' : ''}`}>{t}</p>
        {enlaces ? <div className="mt-3 flex flex-wrap gap-2">{enlaces}</div> : null}
      </div>
    )
  }

  const llamada = r.canal === 'llamada'
  return (
    <div className="rounded-2xl border border-[#C9D5F5] bg-white p-5">
      <p className="text-[13px] font-semibold text-[#0b2da0]">
        {r.nombre}
        {(r.pasos || 1) > 1 ? ` · paso ${r.paso} de ${r.pasos}` : ''}
      </p>
      <p className="mt-0.5 text-[18px] font-semibold leading-snug text-[#0B1033]">{r.por_que}</p>
      <ol className="mt-3 space-y-1.5">
        {(r.que_hacer || []).map((q, i) => (
          <li key={i} className="flex gap-2.5 text-[14.5px] leading-relaxed text-[#1F2433]">
            <span className="w-4 shrink-0 text-right font-semibold tabular-nums text-[#0b2da0]">{i + 1}.</span>
            {q}
          </li>
        ))}
      </ol>

      {r.canal ? (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label className="text-[13px] font-semibold text-[#0B1033]" htmlFor={`tel-${alumno.user_id}`}>
              Su teléfono
            </label>
            <input
              id={`tel-${alumno.user_id}`}
              value={tel}
              onChange={(e) => setTel(e.target.value)}
              placeholder="+31 6 1234 5678"
              className="h-8 w-[190px] rounded-lg border border-[#DDE3EF] px-2.5 text-[14px] text-[#0B1033] outline-none focus:border-[#0b2da0]"
            />
            {!tel.trim() ? (
              <span className="text-[12.5px] text-[#8A6A2A]">No lo tenemos: escríbelo aquí.</span>
            ) : faltaPrefijo(tel) ? (
              <span className="text-[12.5px] text-[#8A6A2A]">Falta el prefijo del país (+31, +34…).</span>
            ) : null}
          </div>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={6}
            aria-label="Mensaje de WhatsApp"
            className="mt-2 w-full rounded-xl border border-[#DDE3EF] bg-[#F8FAFE] px-3.5 py-3 text-[14.5px] leading-relaxed text-[#0B1033] outline-none focus:border-[#0b2da0]"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {llamada ? (
              <a href={tel.trim() ? enlaceLlamar(tel) : undefined} aria-disabled={!tel.trim()} className={PRINCIPAL}>
                <Phone size={16} /> Llamar
              </a>
            ) : null}
            <a href={enlaceWhatsApp(tel, texto)} target="_blank" rel="noopener noreferrer" onClick={() => setFase('enviado')} className={llamada ? BOTON : VERDE}>
              <WhatsappLogo size={18} weight="fill" /> Abrir WhatsApp
            </a>
            <button type="button" onClick={copiar} className={BOTON}>
              <Copy size={15} /> Copiar
            </button>
          </div>
        </>
      ) : null}
      {enlaces ? <div className="mt-3 flex flex-wrap gap-2">{enlaces}</div> : null}

      <div className="mt-4 border-t border-[#EEF1F7] pt-4">
        {fase === 'enviado' ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-1 text-[14.5px] font-semibold text-[#0B1033]">¿Se lo has enviado?</p>
            <button type="button" disabled={guardando} onClick={() => apuntar({ canal: 'whatsapp', resultado: llamada ? 'no-contesta' : 'enviado' }, 'Apuntado. Te avisaremos si no hay novedades')} className={PRINCIPAL}>
              <Check size={16} /> Sí, enviado
            </button>
            <button type="button" onClick={() => setFase('')} className={BOTON}>
              No
            </button>
          </div>
        ) : fase === 'hablado' || fase === 'otro-dia' ? (
          <div>
            <p className="text-[14.5px] font-semibold text-[#0B1033]">{fase === 'hablado' ? '¿Qué te ha contado?' : '¿Qué día vuelves a escribirle?'}</p>
            <textarea
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder={fase === 'hablado' ? 'Qué le cuesta, en qué habéis quedado…' : 'Por qué (opcional)'}
              className="mt-2 w-full rounded-xl border border-[#DDE3EF] px-3.5 py-2.5 text-[14.5px] text-[#0B1033] outline-none focus:border-[#0b2da0]"
            />
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[13.5px] font-semibold text-[#0B1033]">{fase === 'hablado' ? 'Volver a escribirle' : 'El día'}</span>
              {[
                ...(fase === 'hablado' ? [{ t: 'No hace falta', v: '' }] : []),
                { t: 'En 3 días', v: enLaborable(masDias(hoy, 3)) },
                { t: 'En una semana', v: enLaborable(masDias(hoy, 7)) },
                { t: 'En dos', v: enLaborable(masDias(hoy, 14)) },
              ].map((o) => (
                <button
                  key={o.t}
                  type="button"
                  onClick={() => setVolver(o.v)}
                  className={`h-8 rounded-full border px-3 text-[13px] font-semibold ${volver === o.v ? 'border-[#0b2da0] bg-[#0b2da0] text-white' : 'border-[#DDE3EF] text-[#1F2433] hover:border-[#0b2da0]'}`}
                >
                  {o.t}
                </button>
              ))}
              <input
                type="date"
                min={masDias(hoy, 1)}
                value={volver}
                onChange={(e) => setVolver(e.target.value)}
                aria-label="Otro día"
                className="h-8 rounded-full border border-[#DDE3EF] px-3 text-[13px] text-[#1F2433]"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={guardando || (fase === 'otro-dia' && !volver)}
                onClick={() =>
                  apuntar(
                    fase === 'hablado' ? { canal: r.canal || '', resultado: 'hablado', nota, volver_el: volver } : { resultado: 'pospuesto', nota, volver_el: volver },
                    volver ? `Apuntado. Te lo recordamos el ${diaConNombre(volver)}` : 'Apuntado'
                  )
                }
                className={PRINCIPAL}
              >
                Guardar
              </button>
              <button type="button" onClick={() => setFase('')} className={BOTON}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-1 text-[14.5px] font-semibold text-[#0B1033]">¿Qué ha pasado?</p>
            <button type="button" onClick={() => setFase('hablado')} className={BOTON}>
              Hemos hablado
            </button>
            {llamada ? (
              <button type="button" disabled={guardando} onClick={() => apuntar({ canal: 'llamada', resultado: 'no-contesta' }, 'Apuntado')} className={BOTON}>
                No contesta
              </button>
            ) : null}
            <button type="button" onClick={() => setFase('otro-dia')} className={BOTON}>
              Otro día
            </button>
            <button type="button" disabled={guardando} onClick={() => apuntar({ resultado: 'descartado' }, 'Quitado de la lista')} className="h-10 px-2 text-[14px] font-semibold text-[#1F2433] hover:text-[#0b2da0]">
              No hace falta
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const Marca = ({ si }: { si: boolean | null }) =>
  si === null ? <Minus size={15} className="shrink-0 text-[#8A93A3]" /> : si ? <Check size={15} strokeWidth={3} className="shrink-0 text-[#16A34A]" /> : <X size={15} strokeWidth={3} className="shrink-0 text-[#C8322B]" />

/** La semana en curso aún no ha acabado: no se marca en rojo. */
const Nada = ({ estaSemana }: { estaSemana: boolean }) => (estaSemana ? <span>Aún nada</span> : <span className="font-semibold text-[#C8322B]">Nada</span>)

function CeldaClases({ s }: { s: SemanaAlumno }) {
  if (!s.clases.length) return <span className="text-[#8A93A3]">Sin clases</span>
  return (
    <ul className="space-y-1">
      {s.clases.map((c, i) => (
        <li key={i} className="flex items-start gap-1.5" title={c.tema}>
          <span className="mt-[3px]">
            <Marca si={c.fue} />
          </span>
          <span>
            {c.curso.split(' · ')[0]} <span className="text-[#5B6382]">{diaCorto(c.dia)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

const TAREA: Record<string, { si: boolean | null; t: string }> = {
  pendiente: { si: false, t: 'Sin entregar' },
  entregada: { si: true, t: 'Entregada' },
  corregida: { si: true, t: 'Corregida' },
}

/** Las últimas cuatro semanas, lado a lado: dónde sí y dónde no. */
export function SusSemanas({ alumno }: { alumno: AlumnoHoy }) {
  const semanas = alumno.semanas.filter((s, i) => i === 0 || !s.antes_de_entrar)
  const esta = semanas[0]
  const celda = 'py-2.5 pr-4 align-top text-[13.5px] text-[#1F2433]'
  return (
    <section>
      <h3 className={TITULO}>Qué ha hecho</h3>
      <p className="mt-1 text-[14.5px] leading-relaxed text-[#1F2433]">
        <span className="font-semibold">Esta semana:</span> {esta.frase.charAt(0).toLowerCase() + esta.frase.slice(1)}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse">
          <thead>
            <tr>
              <th className="w-[112px]" />
              {semanas.map((s, i) => (
                <th key={s.lunes} className="border-b border-[#E4E8F2] py-1.5 pr-4 text-left text-[12.5px] font-semibold text-[#0B1033]">
                  {i === 0 ? 'Esta semana' : rango(s.lunes)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF1F7]">
            <tr>
              <th className={`${celda} text-left font-semibold`}>Entró</th>
              {semanas.map((s, i) => (
                <td key={s.lunes} className={celda}>
                  {s.dias ? `${s.dias} ${s.dias === 1 ? 'día' : 'días'}` : <Nada estaSemana={i === 0} />}
                </td>
              ))}
            </tr>
            <tr>
              <th className={`${celda} text-left font-semibold`}>Formación</th>
              {semanas.map((s, i) => (
                <td key={s.lunes} className={celda} title={s.lecciones.join('\n')}>
                  {s.hechas ? `${s.hechas} ${s.hechas === 1 ? 'parte' : 'partes'}` : <Nada estaSemana={i === 0} />}
                </td>
              ))}
            </tr>
            <tr>
              <th className={`${celda} text-left font-semibold`}>En directo</th>
              {semanas.map((s) => (
                <td key={s.lunes} className={celda}>
                  <CeldaClases s={s} />
                </td>
              ))}
            </tr>
            {semanas.some((s) => s.tareas.length) ? (
              <tr>
                <th className={`${celda} text-left font-semibold`}>Tarea</th>
                {semanas.map((s) => (
                  <td key={s.lunes} className={celda}>
                    {s.tareas.length
                      ? s.tareas.map((t, i) => (
                          <span key={i} className="flex items-center gap-1.5" title={t.tema}>
                            <Marca si={(TAREA[t.estado] || TAREA.pendiente).si} /> {(TAREA[t.estado] || TAREA.pendiente).t}
                          </span>
                        ))
                      : <span className="text-[#8A93A3]">—</span>}
                  </td>
                ))}
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** Lo que conviene saber antes de escribirle: para qué estudia, notas y lo hablado. */
/** `sinDatos`: en la ficha, que ya enseña su objetivo y por dónde va. */
export function LoQueSabemos({ alumno, soy, orgId, token, onCambio, sinDatos }: { alumno: AlumnoHoy; soy: DatosHoy['soy']; orgId: number; token: string; onCambio: () => void; sinDatos?: boolean }) {
  const deshacer = async (id: number) => {
    try {
      await deshacerContacto(orgId, id, token)
      toast.success('Deshecho')
      onCambio()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido deshacer')
    }
  }
  const datos: [string, string][] = sinDatos ? [] : [
    ['Para qué estudia', alumno.objetivo_texto || alumno.objetivo],
    ['Lo que más le cuesta', alumno.problema],
    ['Se quedó en', alumno.seguir],
  ]
  return (
    <section className="space-y-5">
      <div className={datos.some(([, v]) => v) || alumno.notas.length ? '' : 'hidden'}>
        <h3 className={TITULO}>{sinDatos ? 'Notas de las últimas semanas' : 'Antes de escribirle'}</h3>
        <dl className="mt-1.5 space-y-1">
          {datos
            .filter(([, v]) => v)
            .map(([t, v]) => (
              <div key={t} className="text-[14.5px] leading-relaxed text-[#1F2433]">
                <dt className="inline font-semibold">{t}: </dt>
                <dd className="inline">{v}</dd>
              </div>
            ))}
        </dl>
        {alumno.notas.map((n) => (
          <div key={`${n.id}`} className="mt-3 border-l-2 border-[#C9D5F5] pl-3 text-[14.5px] leading-relaxed text-[#1F2433]">
            {[
              ['Cómo va', n.como_va],
              ['Necesita', n.necesita],
              ['Le preocupa', n.preocupa],
            ]
              .filter(([, v]) => v)
              .map(([t, v]) => (
                <p key={t} className="whitespace-pre-wrap">
                  <span className="font-semibold">{t}: </span>
                  {v}
                </p>
              ))}
            <p className="text-[12.5px] text-[#5B6382]">
              Nota de {n.por || 'la dirección'} · semana del {diaCorto(n.semana)}
            </p>
          </div>
        ))}
      </div>
      <div>
        <h3 className={TITULO}>Lo que se ha hecho con {alumno.nombre.split(' ')[0]}</h3>
        {alumno.contactos.length ? (
          <ul className="mt-1.5 divide-y divide-[#EEF1F7]">
            {alumno.contactos.map((c, i) => (
              <li key={c.id ?? `v${i}`} className="py-2 text-[14.5px] text-[#1F2433]">
                <div className="flex items-baseline justify-between gap-3">
                  <p>
                    <span className="font-semibold">{textoContacto(c)}</span>
                    <span className="text-[#5B6382]">
                      {' '}
                      · {diaCorto(c.dia)}
                      {c.por ? ` · ${c.por}` : ''}
                    </span>
                  </p>
                  {c.id && (soy.admin || c.por_id === soy.id) ? (
                    <button type="button" onClick={() => deshacer(c.id as number)} className="shrink-0 text-[12.5px] font-semibold text-[#5B6382] hover:text-[#C8322B]">
                      Deshacer
                    </button>
                  ) : null}
                </div>
                {c.nota ? <p className="mt-0.5 whitespace-pre-wrap leading-relaxed">{c.nota}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[14.5px] text-[#1F2433]">Todavía nada. Este sería el primer contacto.</p>
        )}
      </div>
    </section>
  )
}
