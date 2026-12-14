'use client'

/**
 * Panel → Comunicación → Soporte (14/12/2026): las solicitudes de ayuda de
 * los alumnos (lo técnico, pagos, acceso), con su estado y los tiempos de
 * respuesta. Para la certificación de calidad (ARP): «seguimiento del soporte»
 * y «tiempos de respuesta» se ven aquí, en cifras.
 *
 * Arriba la tira de cifras de 90 días; debajo, la lista (lo que espera al
 * equipo primero, lo más viejo arriba, con lo que falta para el plazo) y, al
 * abrir una, la conversación con «Responder» y «Responder y dar por
 * resuelta». Solo administradores. Servidor: services/soporte/soporte.py.
 */

import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import {
  cambiarEstadoSolicitud,
  getSoporteEquipo,
  guardarHorarioSoporte,
  horasEnTexto,
  responderComoEquipo,
  textoCompromiso,
  type Solicitud,
  type SoporteEquipo,
} from '@services/soporte/soporte'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO, Cifra, Estado, META, Plegable, Seccion, Tira, filtro } from './ui'

const CAMPO =
  'w-full rounded-lg border border-[#E6E8EE] bg-white px-3 py-2 text-[14px] text-[#0B1020] outline-none focus:border-[#1F3FD0] focus:ring-[3px] focus:ring-[#1F3FD0]/15'

type Filtro = 'pendientes' | 'abierta' | 'respondida' | 'resuelta' | 'todas'

function falta(vence: string): string {
  const ms = new Date(vence).getTime() - Date.now()
  if (!Number.isFinite(ms)) return ''
  const h = Math.abs(ms) / 3600000
  const t = h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} días`
  return ms >= 0 ? `vence en ${t}` : `fuera de plazo hace ${t}`
}

function Detalle({ s, orgId, token, alCambiar }: { s: Solicitud; orgId: number; token: string; alCambiar: () => void }) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function responder(resolver: boolean) {
    if (!texto.trim() && !resolver) return
    setEnviando(true)
    const r = await responderComoEquipo(orgId, s.id, texto, resolver, token)
    setEnviando(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    toast.success(resolver ? 'Respondida y resuelta' : 'Respuesta enviada')
    setTexto('')
    alCambiar()
  }

  async function estado(e: string) {
    const r = await cambiarEstadoSolicitud(orgId, s.id, e, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    alCambiar()
  }

  return (
    <div className="space-y-3 pb-5 pt-1">
      <p className={META}>
        {s.email} · {s.tipo_nombre}
        {s.pagina ? ` · venía de ${s.pagina}` : ''}
      </p>
      {s.navegador ? <p className={`${META} truncate`} title={s.navegador}>Navegador: {s.navegador}</p> : null}
      <div className="space-y-2">
        {s.mensajes.map((m, i) => (
          <div key={i} className={`rounded-lg px-3.5 py-2.5 ${m.equipo ? 'bg-[#EEF2FF] ml-8' : 'bg-[#F7F8FA] mr-8'}`}>
            <p className="text-[12px] font-medium text-[#6B7384]">
              {m.equipo ? m.por || 'El equipo' : s.nombre || 'Alumno'} · {haceCuanto(m.at)}
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-[14px] text-[#0B1020]">{m.texto}</p>
          </div>
        ))}
      </div>
      {s.valoracion ? (
        <p className="text-[13px] text-[#4B5565]">
          Valoración: {s.valoracion > 0 ? '👍 le sirvió' : '👎 no le sirvió'}
          {s.valoracion_nota ? ` · «${s.valoracion_nota}»` : ''}
        </p>
      ) : null}
      <textarea className={CAMPO} rows={3} placeholder="Escribe la respuesta…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <button className={BOTON_PRINCIPAL} disabled={enviando || !texto.trim()} onClick={() => responder(false)}>
          {enviando ? <Loader2 size={14} className="animate-spin" /> : null} Responder
        </button>
        <button className={BOTON} disabled={enviando} onClick={() => responder(true)}>
          {texto.trim() ? 'Responder y dar por resuelta' : 'Dar por resuelta'}
        </button>
        {s.estado === 'resuelta' ? (
          <button className={BOTON_TEXTO} onClick={() => estado('abierta')}>
            Volver a abrir
          </button>
        ) : null}
      </div>
      <p className={META}>Al responder le llega al alumno por correo, en la campana y en el móvil si tiene los avisos.</p>
    </div>
  )
}

export default function SoportePanel() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [datos, setDatos] = useState<SoporteEquipo | null>(null)
  const [error, setError] = useState('')
  const [ver, setVer] = useState<Filtro>('pendientes')
  const [abierta, setAbierta] = useState<number | null>(null)
  const [h, setH] = useState({ horas: 8, desde: 9, hasta: 18 })

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await getSoporteEquipo(org.id, token)
    if (r.ok) {
      setDatos(r.datos!)
      setH(r.datos!.horario)
      setError('')
    } else setError(r.error || 'No se ha podido cargar')
  }, [org?.id, token])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function guardarHorario() {
    const r = await guardarHorarioSoporte(org.id, h, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    toast.success('Guardado')
    cargar()
  }

  if (error) return <p className="text-[14px] text-[#C8322B]">{error}</p>
  if (!datos)
    return (
      <p className="flex items-center gap-2 text-[14px] text-[#8A93A3]">
        <Loader2 size={16} className="animate-spin" /> Cargando…
      </p>
    )

  // Con las del tablón, las cifras son de todas las consultas (14/12/2026).
  const m = datos.metricas_todas || datos.metricas
  const todas = datos.solicitudes
  const lista = todas.filter((s) => (ver === 'todas' ? true : ver === 'pendientes' ? s.estado === 'abierta' : s.estado === ver))
  const cuenta = (f: Filtro) => todas.filter((s) => (f === 'todas' ? true : f === 'pendientes' ? s.estado === 'abierta' : s.estado === f)).length

  return (
    <div className="space-y-10">
      <Tira>
        <Cifra rotulo="Sin responder" valor={String(m.abiertas)} nota={m.abiertas_fuera_de_plazo ? `${m.abiertas_fuera_de_plazo} fuera de plazo` : 'todas en plazo'} />
        <Cifra rotulo="Primera respuesta" valor={horasEnTexto(m.primera_mediana_h)} nota={`mediana, en horas laborables · ${m.contestadas} contestadas`} />
        <Cifra rotulo="Dentro del plazo" valor={m.pct_dentro == null ? '—' : `${m.pct_dentro} %`} nota={`compromiso: ${datos.horario.horas} h laborables`} />
        <Cifra rotulo="Hasta resolverse" valor={horasEnTexto(m.resolucion_mediana_h)} nota={`mediana · ${m.resueltas} resueltas`} />
        <Cifra rotulo="Les sirvió" valor={m.pct_bien == null ? '—' : `${m.pct_bien} %`} nota={`${m.valoradas} valoraciones`} />
      </Tira>
      <p className={META}>
        Cifras de los últimos {m.dias} días{datos.metricas_todas ? ', de todas las consultas (del tablón y privadas)' : ''}. Las horas cuentan solo{' '}
        {textoCompromiso(datos.horario)}. «Les sirvió» sale de las privadas, que se pueden valorar.
      </p>

      <Seccion
        titulo="Consultas privadas"
        nota="Lo que espera al equipo va primero, lo más antiguo arriba."
        extra={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['pendientes', 'Sin responder'],
                ['respondida', 'Respondidas'],
                ['resuelta', 'Resueltas'],
                ['todas', 'Todas'],
              ] as [Filtro, string][]
            ).map(([k, t]) => (
              <button key={k} className={filtro(ver === k)} onClick={() => setVer(k)}>
                {t} {cuenta(k)}
              </button>
            ))}
          </div>
        }
        filete
        junto
      >
        {lista.length === 0 ? (
          <p className="py-6 text-[14px] text-[#8A93A3]">{ver === 'pendientes' ? 'Nada sin responder. 🎉' : 'No hay ninguna.'}</p>
        ) : (
          lista.map((s) => (
            <div key={s.id} className="border-b border-[#F0F1F5]">
              <button type="button" className="flex w-full items-start justify-between gap-3 py-3 text-left" onClick={() => setAbierta(abierta === s.id ? null : s.id)}>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium text-[#0B1020]">{s.asunto}</span>
                  <span className={META}>
                    {s.nombre || s.email} · {s.tipo_nombre} · {haceCuanto(s.created_at)}
                    {s.horas_primera != null ? ` · primera respuesta en ${horasEnTexto(s.horas_primera)}` : ''}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  {s.estado === 'abierta' ? (
                    <Estado tono={s.fuera_de_plazo ? 'rojo' : 'ambar'}>{falta(s.vence)}</Estado>
                  ) : s.estado === 'respondida' ? (
                    <Estado tono="azul">Respondida</Estado>
                  ) : (
                    <Estado tono="verde">Resuelta</Estado>
                  )}
                </span>
              </button>
              {abierta === s.id ? <Detalle s={s} orgId={org.id} token={token} alCambiar={cargar} /> : null}
            </div>
          ))
        )}
      </Seccion>

      <Plegable recordarComo="soporte-compromiso" titulo="Compromiso de respuesta" resumen={textoCompromiso(datos.horario)}>
        <div className="flex flex-wrap items-end gap-3">
          {(
            [
              ['horas', 'Responder en (horas laborables)'],
              ['desde', 'Desde las'],
              ['hasta', 'Hasta las'],
            ] as ['horas' | 'desde' | 'hasta', string][]
          ).map(([k, t]) => (
            <label key={k} className="block">
              <span className="mb-1 block text-[12.5px] text-[#4B5565]">{t}</span>
              <input className={`${CAMPO} w-[120px]`} type="number" value={h[k]} onChange={(e) => setH({ ...h, [k]: Number(e.target.value) })} />
            </label>
          ))}
          <button className={BOTON_PRINCIPAL} onClick={guardarHorario}>
            Guardar
          </button>
        </div>
        <p className={`${META} mt-2`}>De lunes a viernes, hora de Países Bajos. El alumno lo ve en Ayuda y soporte («te respondemos en menos de…»).</p>
      </Plegable>
    </div>
  )
}
