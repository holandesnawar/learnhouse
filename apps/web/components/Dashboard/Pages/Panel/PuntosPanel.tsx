'use client'
/**
 * Panel → Alumnos → Puntos (29/11/2026, en pruebas). Los puntos de cada
 * alumno hoy, quién los ve en pruebas, el premio y el sorteo del mes.
 * Todo lo importante, en apps/api/src/services/puntos/puntos.py.
 */
import { coincide } from '@/lib/nawar/buscar'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Copy, Loader2, Search, Trash2, Trophy, UserPlus } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@/lib/nawar/confirmar'
import {
  buscarCuentas,
  diaLargo,
  guardarAjustePuntos,
  hacerSorteo,
  panelPuntos,
  type PanelPuntos,
} from '@services/puntos/puntos'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO, Cifra, Seccion, Tira } from './ui'
import { useRecordado } from '@/lib/nawar/recordado'

const CAMPO = 'h-9 w-full rounded-lg border border-[#E6E8EE] bg-white px-3 text-[14px] outline-none focus:border-[#1D0084]'

export default function PuntosPanel() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [datos, setDatos] = useRecordado<PanelPuntos | null>('puntos', null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [buscar, setBuscar] = useState('')
  const [encontradas, setEncontradas] = useState<{ user_id: number; nombre: string; email: string }[]>([])
  const [premio, setPremio] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await panelPuntos(org.id, token)
    if (r.ok && r.datos) {
      setDatos(r.datos)
      setPremio(r.datos.ajuste.premio)
      setError('')
    } else setError(r.error || 'No se ha podido cargar')
  }, [org?.id, token])

  useEffect(() => {
    cargar()
  }, [cargar])

  useEffect(() => {
    if (!org?.id || !token || buscar.trim().length < 2) {
      setEncontradas([])
      return
    }
    const t = setTimeout(async () => {
      const r = await buscarCuentas(org.id, buscar.trim(), token)
      setEncontradas(r.ok && r.datos ? r.datos.cuentas : [])
    }, 300)
    return () => clearTimeout(t)
  }, [buscar, org?.id, token])

  const personas = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (datos?.personas || []).filter((p) => coincide(t, p.nombre, p.email))
  }, [datos, q])

  async function guardarPruebas(ids: number[]) {
    if (!org?.id || !token) return
    const r = await guardarAjustePuntos(org.id, { pruebas: ids }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    setBuscar('')
    setEncontradas([])
    await cargar()
  }

  async function guardarPremio() {
    if (!org?.id || !token) return
    const r = await guardarAjustePuntos(org.id, { premio }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success('Premio guardado')
    await cargar()
  }

  // «Sacar de los puntos» (06/12/2026): cuentas de prueba que no compiten
  // (clasificación, sorteo y anuncio de ganadores). Siguen viendo sus puntos.
  async function cambiarFuera(id: number, sacar: boolean) {
    if (!datos) return
    const ahora = datos.ajuste.fuera || []
    const lista = sacar ? [...ahora.filter((x) => x !== id), id] : ahora.filter((x) => x !== id)
    setOcupado(true)
    const r = await guardarAjustePuntos(org.id, { fuera: lista }, token)
    setOcupado(false)
    if (!r.ok) return toast.error('No se ha podido guardar')
    toast.success(sacar ? 'Fuera de la clasificación y del sorteo' : 'Vuelve a contar')
    cargar()
  }

  async function cambiarPara(para: 'pruebas' | 'alumnos') {
    if (!org?.id || !token) return
    const ok = await confirmar(
      para === 'alumnos'
        ? 'Todos los alumnos verán desde ya «Logros», sus puntos, su nivel y el sorteo del mes, y entrarán en el sorteo de verdad. Los puntos de este mes ya cuentan desde el día 1.'
        : 'Los alumnos dejarán de ver sus puntos, su nivel y el sorteo. Solo lo verás tú, los administradores y las cuentas de pruebas. No se borra nada.',
      { boton: para === 'alumnos' ? 'Abrir a todos los alumnos' : 'Volver a pruebas' }
    )
    if (!ok) return
    setOcupado(true)
    const r = await guardarAjustePuntos(org.id, { para }, token)
    setOcupado(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success(para === 'alumnos' ? 'Abierto a todos los alumnos' : 'Vuelve a estar en pruebas')
    await cargar()
  }

  async function sortear() {
    if (!org?.id || !token || !datos) return
    const pruebas = datos.ajuste.para !== 'alumnos'
    const ok = await confirmar(
      pruebas
        ? `Sorteo de PRUEBA de ${datos.mes_nombre}: solo entre las cuentas de «Lo ven en pruebas». No le puede tocar a ningún alumno y se puede repetir.`
        : `Sorteo de ${datos.mes_nombre} entre todos los alumnos con papeletas. Solo se puede hacer una vez por mes.`,
      { boton: 'Hacer el sorteo' }
    )
    if (!ok) return
    setOcupado(true)
    const r = await hacerSorteo(org.id, datos.mes, token)
    setOcupado(false)
    if (!r.ok || !r.datos) return toast.error(r.error || 'No se ha podido hacer')
    toast.success(`Le ha tocado a ${r.datos.ganador}`)
    await cargar()
  }

  if (error) return <p className="text-[14px] text-[#C8322B]">{error}</p>
  if (!datos)
    return (
      <p className="flex items-center gap-2 text-[14px] text-[#6B7384]">
        <Loader2 size={16} className="animate-spin" /> Calculando los puntos…
      </p>
    )

  const pruebas = datos.ajuste.para !== 'alumnos'
  const conPapeletas = datos.personas.filter((p) => p.papeletas > 0)
  const totalPapeletas = conPapeletas.reduce((s, p) => s + p.papeletas, 0)

  return (
    <div className="space-y-8">
      {pruebas ? (
        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#F0E2C0] bg-[#FFFBF2] px-4 py-3">
          <p className="min-w-0 flex-1 text-[13.5px] leading-relaxed text-[#6B5320]">
            <strong className="font-semibold">En pruebas.</strong> Ningún alumno ve sus puntos todavía: solo tú (y los administradores) y las cuentas que pongas abajo. El sorteo de prueba es solo entre esas cuentas.
          </p>
          <button className={BOTON_PRINCIPAL} disabled={ocupado} onClick={() => cambiarPara('alumnos')}>
            Abrir a todos los alumnos
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#CDE9D6] bg-[#F3FBF5] px-4 py-3">
          <p className="min-w-0 flex-1 text-[13.5px] leading-relaxed text-[#1E5A33]">
            <strong className="font-semibold">Abierto a todos los alumnos.</strong> Ven «Logros», sus puntos, su nivel y el sorteo del mes.
          </p>
          <button className={BOTON} disabled={ocupado} onClick={() => cambiarPara('pruebas')}>
            Volver a pruebas
          </button>
        </div>
      )}

      <Tira>
        <Cifra rotulo={`Puntos de ${(datos.puntos_mes_nombre || datos.mes_nombre).split(' ')[0]}`} valor={datos.personas.reduce((s, p) => s + p.puntos_mes, 0)} nota="entre todos" />
        <Cifra rotulo="Con papeleta" valor={conPapeletas.length} sufijo={`de ${datos.personas.length}`} />
        <Cifra rotulo="Papeletas" valor={totalPapeletas} />
        <Cifra rotulo="Sorteo" valor={diaLargo(datos.sorteo_el)} pequena />
      </Tira>

      <Seccion
        titulo={`Sorteo de ${datos.mes_nombre}`}
        nota={`Cada 10 puntos del mes son una papeleta. Gana una persona al azar, con tantas oportunidades como papeletas tenga.`}
        extra={
          <button className={BOTON_PRINCIPAL} disabled={ocupado} onClick={sortear}>
            <Trophy size={15} /> {ocupado ? 'Sorteando…' : pruebas ? 'Sorteo de prueba' : 'Hacer el sorteo'}
          </button>
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="shrink-0 text-[13px] text-[#4B5565]">Premio</label>
          <input value={premio} onChange={(e) => setPremio(e.target.value)} maxLength={160} className={CAMPO} />
          <button className={BOTON} onClick={guardarPremio} disabled={premio === datos.ajuste.premio}>
            Guardar
          </button>
        </div>
        {datos.sorteos.length ? (
          <ul className="mt-4 divide-y divide-[#F0F1F5] border-y border-[#E6E8EE]">
            {datos.sorteos.map((s) => (
              <li key={s.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-[13.5px]">
                <span>
                  <strong className="font-semibold text-[#0B1020]">{s.ganador}</strong>
                  <span className="text-[#6B7384]"> · {s.mes_nombre} · {s.premio}</span>
                  {s.pruebas ? <span className="ml-1 text-[#9A6B12]">· de prueba</span> : null}
                </span>
                <span className="text-[12.5px] text-[#8A93A3]">
                  {s.participantes} con papeleta · {s.papeletas} papeletas · lo hizo {s.por || '—'}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </Seccion>

      {datos.anuncio ? (
        <Seccion
          titulo={`Anuncio para Victorias · ${datos.anuncio.mes_nombre.split(' ')[0]}`}
          nota="Los ganadores del mes que acaba de terminar, listos para pegar en el canal de Victorias. Cámbialo a tu gusto antes de publicarlo."
          extra={
            <button
              className={BOTON}
              onClick={() => {
                navigator.clipboard
                  ?.writeText(datos.anuncio!.texto)
                  .then(() => toast.success('Copiado'))
                  .catch(() => toast.error('No se ha podido copiar'))
              }}
            >
              <Copy size={15} /> Copiar el anuncio
            </button>
          }
        >
          <pre className="whitespace-pre-wrap rounded-[10px] border border-[#E6E8EE] bg-[#FAFBFD] px-4 py-3 font-sans text-[14px] leading-relaxed text-[#0B1020]">
            {datos.anuncio.texto}
          </pre>
        </Seccion>
      ) : null}

      {pruebas ? (
        <Seccion titulo="Lo ven en pruebas" nota="Además de los administradores. Estas cuentas ven sus puntos en el Inicio y en Mi progreso, y entran en el sorteo de prueba.">
          {datos.ajuste.pruebas_personas.length ? (
            <ul className="mb-3 divide-y divide-[#F0F1F5] border-y border-[#E6E8EE]">
              {datos.ajuste.pruebas_personas.map((p) => (
                <li key={p.user_id} className="flex items-center justify-between gap-3 py-2 text-[14px]">
                  <span>
                    {p.nombre} <span className="text-[#8A93A3]">· {p.email}</span>
                  </span>
                  <button
                    className={BOTON_TEXTO}
                    onClick={() => guardarPruebas(datos.ajuste.pruebas.filter((x) => x !== p.user_id))}
                    aria-label={`Quitar a ${p.nombre}`}
                  >
                    <Trash2 size={15} /> Quitar
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-3 text-[13.5px] text-[#6B7384]">Nadie todavía. Busca la cuenta de Rida Nawar y añádela.</p>
          )}
          <div className="relative max-w-md">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar una cuenta por nombre o correo" className={`${CAMPO} pl-9`} />
          </div>
          {encontradas.length ? (
            <ul className="mt-2 max-w-md divide-y divide-[#F0F1F5] rounded-[10px] border border-[#E6E8EE]">
              {encontradas.map((c) => {
                const ya = datos.ajuste.pruebas.includes(c.user_id)
                return (
                  <li key={c.user_id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13.5px]">
                    <span className="min-w-0 truncate">
                      {c.nombre} <span className="text-[#8A93A3]">· {c.email}</span>
                    </span>
                    <button className={BOTON} disabled={ya} onClick={() => guardarPruebas([...datos.ajuste.pruebas, c.user_id])}>
                      <UserPlus size={14} /> {ya ? 'Ya está' : 'Añadir'}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </Seccion>
      ) : null}

      <Seccion
        titulo="Los puntos de cada uno hoy"
        nota="Salen solos de lo que ya guarda la escuela: clases de la formación, módulos superados, clases en directo, tareas y lecturas. El nivel cuenta todo lo hecho; las papeletas, solo este mes."
        extra={<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className={`${CAMPO} w-44`} />}
        junto
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="text-left text-[12px] text-[#8A93A3]">
                <th className="py-2 pr-3 font-normal">Persona</th>
                <th className="py-2 pr-3 text-right font-normal">Este mes</th>
                <th className="py-2 pr-3 text-right font-normal">Papeletas ({datos.mes_nombre.split(" ")[0]})</th>
                <th className="py-2 pr-3 text-right font-normal">Desde el inicio</th>
                <th className="py-2 pr-3 font-normal">Nivel</th>
                <th className="py-2 font-normal" />
              </tr>
            </thead>
            <tbody>
              {personas.map((p) => (
                <tr key={p.user_id} className="border-t border-[#F0F1F5]">
                  <td className="py-2 pr-3">
                    <span className="text-[#0B1020]">{p.nombre}</span>
                    {p.pruebas ? <span className="ml-1.5 text-[12px] text-[#9A6B12]">en pruebas</span> : null}
                    {p.fuera ? <span className="ml-1.5 text-[12px] text-[#8A93A3]">no compite</span> : null}
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums text-[#0B1020]">{p.puntos_mes}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{p.papeletas}</td>
                  <td className="py-2 pr-3 text-right tabular-nums text-[#4B5565]">{p.puntos_total}</td>
                  <td className="py-2 pr-3 text-[#4B5565]">{p.nivel}</td>
                  <td className="py-2 text-right">
                    <button
                      className="text-[12.5px] text-[#4B5565] hover:text-[#0B1020] disabled:opacity-50 whitespace-nowrap"
                      disabled={ocupado}
                      onClick={() => cambiarFuera(p.user_id, !p.fuera)}
                    >
                      {p.fuera ? 'Volver a contar' : 'Sacar de los puntos'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>
    </div>
  )
}
