'use client'
/**
 * «Clases dadas» (rehecha el 30/12/2026). El usuario, de la de antes: «no entiendo nada
 * ahora mismo la verdad». Mezclaba tres meses de cuentas, una lista de dudas y tarjetas.
 *
 * Ahora es un mes cada vez: arriba, cuántas dio cada persona (solo administradores: es
 * con lo que paga); debajo, una línea por clase. Lo que no se sabe si se dio (ni lista,
 * ni sala, ni grabación) lleva «Sin confirmar» y no se cuenta. Buscando, salen todos los
 * meses. Las cuentas, en `lib/nawar/salaProfes.ts` (`clasesPasadas`, `quienDioQue`).
 */
import { coincide } from '@/lib/nawar/buscar'
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { getUriWithOrg } from '@services/config/config'
import { clasesPasadas, diaLegible, nombreDelMes, quienDioQue, tituloDeClase, type ClaseDada, type SemanaEquipo } from '@/lib/nawar/salaProfes'
import { claveDeClase, claveDeSemana, rutaGrabacion } from '@/lib/nawar/verGrabacion'
import { BOTON, Estado, ENLACE, TABLA, TARJETA, TD, TD_NUM, TH, TH_NUM } from '@components/Dashboard/Pages/Panel/ui'
import FichaClase from './FichaClase'
import type { ClaseEquipo } from './useClasesEquipo'

const NADIE = 'Sin apuntar quién'
const plural = (n: number) => (n === 1 ? '1 clase' : `${n} clases`)

export default function ArchivoClases({
  orgslug,
  semanas,
  clases,
  hoy,
  token = '',
  admin = false,
  nombres = [],
  recargar,
}: {
  orgslug: string
  semanas: SemanaEquipo[]
  clases: ClaseEquipo[]
  hoy: string
  token?: string
  admin?: boolean
  nombres?: string[]
  recargar?: () => void
}) {
  const ruta = (p: string) => getUriWithOrg(orgslug, p)
  const [ficha, setFicha] = useState('')
  const abierta = (ficha && semanas.find((x) => x.key === ficha)) || null
  const todas = useMemo(() => clasesPasadas(semanas, Object.fromEntries(clases.map((c) => [c.uuid, c.profe])), hoy), [semanas, clases, hoy])
  const meses = useMemo(() => Array.from(new Set([hoy.slice(0, 7), ...todas.map((c) => c.semana.fecha.slice(0, 7))])).sort(), [todas, hoy])
  const [elegido, setElegido] = useState('')
  // De entrada, este mes; si aún no hay ninguna, el último con clases.
  const mes = elegido || (todas.length && !todas.some((c) => c.semana.fecha.startsWith(hoy.slice(0, 7))) ? todas[0].semana.fecha.slice(0, 7) : hoy.slice(0, 7))
  const [persona, setPersona] = useState<string | null>(null)
  const [dudosas, setDudosas] = useState(false)
  const [buscar, setBuscar] = useState('')

  const q = buscar.trim()
  const delMes = todas.filter((c) => c.semana.fecha.startsWith(mes))
  const gente = quienDioQue(delMes)
  const total = delMes.filter((c) => c.dada).length
  const sinConfirmar = delMes.length - total
  const lista = q
    ? todas.filter((c) => coincide(q, c.semana.tema, c.semana.curso, c.persona))
    : delMes.filter((c) => (dudosas ? !c.dada : persona === null || (c.dada && c.persona === persona)))
  const i = meses.indexOf(mes)
  const irA = (m: string | undefined) => {
    if (!m) return
    setElegido(m)
    setPersona(null)
    setDudosas(false)
  }
  const grabacion = (s: SemanaEquipo) =>
    s.grabaciones.length
      ? ruta(s.grabaciones[0].video ? rutaGrabacion(s.courseUuid, claveDeClase(s.grabaciones[0].activity_uuid)) : `/course/${s.courseUuid.replace(/^course_/, '')}/activity/${s.grabaciones[0].activity_uuid.replace(/^activity_/, '')}`)
      : s.grabacionSala
        ? ruta(rutaGrabacion(s.courseUuid, claveDeSemana(s.semanaId)))
        : ''
  const flecha = 'flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E8EE] bg-white text-[#0e1330] hover:border-[#1F3FD0] hover:text-[#1F3FD0] disabled:opacity-35'

  const Vinieron = ({ c }: { c: ClaseDada }) => {
    const l = c.semana.lista
    return <>{l && (l.pasada || l.vinieron > 0) ? l.vinieron : '—'}</>
  }
  const nombre = (c: ClaseDada) => (c.persona ? c.persona : <span className="text-[#9A5B00]">{NADIE}</span>)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Mes anterior" disabled={i <= 0} onClick={() => irA(meses[i - 1])} className={flecha}>
            <ChevronLeft size={17} />
          </button>
          <p className="min-w-[150px] text-center text-[17px] font-semibold text-[#0e1330] first-letter:uppercase">{nombreDelMes(mes)}</p>
          <button type="button" aria-label="Mes siguiente" disabled={i < 0 || i >= meses.length - 1} onClick={() => irA(meses[i + 1])} className={flecha}>
            <ChevronRight size={17} />
          </button>
        </div>
        <label className="relative w-full sm:w-[280px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4a5178]" />
          <input
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            placeholder="Buscar en todos los meses"
            className="h-9 w-full rounded-lg border border-[#D9DDE8] bg-white pl-9 pr-3 text-[14px] text-[#0e1330] outline-none placeholder:text-[#6b7290] focus:border-[#1F3FD0]"
          />
        </label>
      </div>

      {admin && !q && delMes.length ? (
        <section className={`${TARJETA} px-5 py-4`}>
          <h2 className="text-[15px] font-semibold text-[#0e1330]">Cuántas dio cada persona</h2>
          {gente.length ? (
            <table className={`${TABLA} mt-2`}>
              <tbody>
                {gente.map((p) => {
                  const on = persona === p.nombre
                  return (
                    <tr key={p.nombre || NADIE}>
                      <td className={TD}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            setDudosas(false)
                            setPersona(on ? null : p.nombre)
                          }}
                          className={`text-left font-semibold hover:text-[#1F3FD0] ${on ? 'text-[#1F3FD0]' : p.nombre ? 'text-[#0e1330]' : 'text-[#9A5B00]'}`}
                        >
                          {p.nombre || NADIE}
                        </button>
                        <span className="block text-[13px] text-[#2b3157] sm:hidden">{p.porClase.map((c) => `${c.clases} ${c.curso}`).join(', ')}</span>
                      </td>
                      <td className={`${TD} hidden text-[13.5px] text-[#2b3157] sm:table-cell`}>{p.porClase.map((c) => `${c.clases} ${c.curso}`).join(', ')}</td>
                      <td className={`${TD_NUM} text-[15px] font-semibold`}>{p.clases}</td>
                    </tr>
                  )
                })}
                <tr>
                  <td className="py-3 text-[14px] text-[#0e1330]">Total</td>
                  <td className="hidden sm:table-cell" />
                  <td className="py-3 text-right text-[15px] font-semibold tabular-nums text-[#0e1330]">{total}</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="mt-2 text-[14px] text-[#2b3157]">Ninguna confirmada este mes.</p>
          )}
          {sinConfirmar ? (
            <p className="mt-1 border-t border-[#eef0f6] pt-3 text-[13.5px] leading-relaxed text-[#2b3157]">
              <b className="font-semibold text-[#9A5B00]">{plural(sinConfirmar)} sin confirmar.</b> Estaban en el calendario, pero nadie entró en la sala, no hay lista ni grabación: no se {sinConfirmar === 1 ? 'cuenta' : 'cuentan'}.{' '}
              <button
                type="button"
                onClick={() => {
                  setPersona(null)
                  setDudosas(!dudosas)
                }}
                className={ENLACE}
              >
                {dudosas ? 'Ver todas' : sinConfirmar === 1 ? 'Ver cuál' : 'Ver cuáles'}
              </button>
            </p>
          ) : null}
        </section>
      ) : null}

      {persona !== null && !q ? (
        <p className="flex items-center gap-3 text-[14px] text-[#0e1330]">
          Solo las de <b className="font-semibold">{persona || NADIE.toLowerCase()}</b>
          <button type="button" onClick={() => setPersona(null)} className={ENLACE}>
            Ver todas
          </button>
        </p>
      ) : null}

      {!lista.length ? (
        <p className={`${TARJETA} px-5 py-8 text-[14px] text-[#2b3157]`}>{q ? `Ninguna clase con «${q}».` : `En ${nombreDelMes(mes)} no hay clases dadas.`}</p>
      ) : (
        <>
          <div className={`${TARJETA} hidden px-5 py-1.5 md:block`}>
            <table className={TABLA}>
              <thead>
                <tr>
                  <th className={TH}>Día</th>
                  <th className={TH}>Clase</th>
                  <th className={TH}>Tema</th>
                  <th className={TH}>La dio</th>
                  <th className={TH_NUM}>Vinieron</th>
                  <th className={`${TH} pl-6`}>Grabación</th>
                  <th className={TH_NUM} aria-label="Ficha" />
                </tr>
              </thead>
              <tbody>
                {lista.map((c) => {
                  const s = c.semana
                  const g = grabacion(s)
                  return (
                    <tr key={s.key}>
                      <td className={`${TD} whitespace-nowrap first-letter:uppercase`}>
                        {diaLegible(s.fecha)}
                        {q && s.fecha.slice(0, 4) !== hoy.slice(0, 4) ? ` ${s.fecha.slice(0, 4)}` : ''}
                      </td>
                      <td className={TD}>{s.curso}</td>
                      <td className={`${TD} max-w-[280px]`}>
                        <span className="block truncate font-medium" title={s.tema || ''}>
                          {tituloDeClase(s.tema, s.fecha)}
                        </span>
                      </td>
                      <td className={TD}>{c.dada ? nombre(c) : <Estado tono="ambar">Sin confirmar</Estado>}</td>
                      <td className={TD_NUM}>
                        <Vinieron c={c} />
                      </td>
                      <td className={`${TD} pl-6`}>
                        {g ? (
                          <Link href={g} className={ENLACE}>
                            Ver
                          </Link>
                        ) : (
                          'No hay'
                        )}
                      </td>
                      <td className={TD_NUM}>
                        {s.suelta ? null : (
                          <button type="button" onClick={() => setFicha(s.key)} className={BOTON}>
                            Ficha
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <ul className={`${TARJETA} divide-y divide-[#eef0f6] md:hidden`}>
            {lista.map((c) => {
              const s = c.semana
              const g = grabacion(s)
              return (
                <li key={s.key} className="px-4 py-3.5 text-[14px] text-[#0e1330]">
                  <p className="text-[13px] text-[#2b3157] first-letter:uppercase">
                    {diaLegible(s.fecha)}, {s.curso}
                  </p>
                  <p className="mt-0.5 text-[15px] font-semibold leading-snug">{tituloDeClase(s.tema, s.fecha)}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {c.dada ? <span>{nombre(c)}</span> : <Estado tono="ambar">Sin confirmar</Estado>}
                    {s.lista && s.lista.vinieron > 0 ? <span>Vinieron {s.lista.vinieron}</span> : null}
                    {g ? (
                      <Link href={g} className={ENLACE}>
                        Grabación
                      </Link>
                    ) : null}
                    {s.suelta ? null : (
                      <button type="button" onClick={() => setFicha(s.key)} className={ENLACE}>
                        Ficha
                      </button>
                    )}
                  </p>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {admin && !q && total ? (
        <p className="text-[13px] leading-relaxed text-[#2b3157]">Si una la dio otra persona, cámbialo en su ficha y las cuentas se ponen al día.</p>
      ) : null}
      {abierta ? (
        <FichaClase
          semana={abierta}
          clase={clases.find((c) => c.uuid === abierta.courseUuid)}
          hoy={hoy}
          ruta={ruta}
          admin={admin}
          nombres={nombres}
          token={token}
          onCerrar={() => setFicha('')}
          onCambio={() => recargar?.()}
        />
      ) : null}
    </div>
  )
}
