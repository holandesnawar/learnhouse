'use client'

/**
 * «Qué ve y qué le llega» en la ficha del alumno (24/12/2026; solo
 * administradores). Usuario: «si por usuario pudiéramos activar lo que ve y lo
 * que no… en grupos no me fío mucho, no sé bien qué ven y por qué no».
 *
 * Cada clase en directo y cada chat, con un interruptor y al lado POR QUÉ lo ve
 * o no. Los grupos dan lo normal; lo que se cambia aquí manda y se puede
 * devolver a lo normal. Reglas en el servidor: services/panel/acceso_persona.py.
 */

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { msDeFecha } from '@/lib/nawar/haceCuanto'
import {
  getAvisosAlumno,
  getQueVe,
  ponerQueVe,
  type AvisoRecibido,
  type AvisosAlumno,
  type QueVe as Datos,
  type RecursoAlumno,
} from '@services/panel/panel'
import { Sec, Vacio } from './FichaPiezas'
import { AMBAR, ENLACE, ROJO } from './ui'

function cuando(iso: string): string {
  const ms = msDeFecha(iso)
  if (Number.isNaN(ms)) return ''
  // Lo que solo lleva el día (una clase nueva), sin una hora inventada.
  const soloDia = iso.length === 10 || /T00:00:00/.test(iso)
  return new Date(ms).toLocaleString('es-ES', {
    day: 'numeric',
    month: 'short',
    ...(soloDia ? {} : { hour: '2-digit', minute: '2-digit' }),
    timeZone: 'Europe/Amsterdam',
  })
}

function Interruptor({ activo, disabled, nombre, onClick }: { activo: boolean; disabled?: boolean; nombre: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={nombre}
      disabled={disabled}
      onClick={onClick}
      className={`relative shrink-0 h-[22px] w-[38px] rounded-full transition-colors disabled:opacity-40 ${activo ? 'bg-[#0E8A4F]' : 'bg-[#D3D8E2]'}`}
    >
      <span className={`absolute top-[2px] left-[2px] h-[18px] w-[18px] rounded-full bg-white transition-transform ${activo ? 'translate-x-4' : ''}`} />
    </button>
  )
}

/** «Encendida» una clase, «Encendido» un chat. */
const conGenero = (r: RecursoAlumno, verbo: string) => `${verbo}${r.recurso.startsWith('community_') ? 'o' : 'a'} a mano`

function Fila({ r, guardando, fijo, onPoner }: { r: RecursoAlumno; guardando: string; fijo: boolean; onPoner: (r: RecursoAlumno, ve: boolean | null) => void }) {
  return (
    <li className="py-2.5 border-t border-[#F0F1F5] first:border-[#E6E8EE] flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className={`text-[14px] ${r.ve ? 'text-[#0B1020]' : 'text-[#6B7384]'}`}>{r.nombre}</p>
        <p className="text-[12.5px] text-[#6B7384]">
          {r.a_mano ? (
            <>
              <span className="font-medium text-[#0B1020]">{r.ve ? conGenero(r, 'Encendid') : r.publicado ? conGenero(r, 'Apagad') : 'Sin publicar'}</span>
              {r.a_mano.por ? ` por ${r.a_mano.por}` : ''}
              {cuando(r.a_mano.at) ? ` · ${cuando(r.a_mano.at)}` : ''} ·{' '}
              <button type="button" disabled={!!guardando} onClick={() => onPoner(r, null)} className={`${ENLACE} !text-[12.5px]`}>
                Volver a lo de sus grupos
              </button>
            </>
          ) : (
            r.por_que
          )}
        </p>
      </div>
      <Interruptor activo={r.ve} disabled={fijo || !!guardando || (!r.publicado && !r.ve)} nombre={r.nombre} onClick={() => onPoner(r, !r.ve)} />
    </li>
  )
}

export default function QueVe({ orgId, userId, token, nombre }: { orgId?: number; userId: number; token: string; nombre: string }) {
  const [v, setV] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState('')

  useEffect(() => {
    if (!orgId || !userId || !token) return
    let vivo = true
    getQueVe(orgId, userId, token).then((r) => {
      if (!vivo) return
      if (r.ok && r.datos) setV(r.datos)
      else setError(r.error || 'No se ha podido cargar')
    })
    return () => {
      vivo = false
    }
  }, [orgId, userId, token])

  if (error) return <p className="text-[13.5px] text-[#C8322B]">{error}</p>
  if (!v) return <Vacio>Cargando…</Vacio>

  async function poner(r: RecursoAlumno, ve: boolean | null) {
    if (!orgId) return
    setGuardando(r.recurso)
    const res = await ponerQueVe(orgId, userId, r.recurso, ve, token)
    setGuardando('')
    if (!res.ok || !res.datos) {
      toast.error(res.error || 'No se ha podido cambiar')
      return
    }
    setV(res.datos)
    const ahora = [...res.datos.clases, ...res.datos.canales].find((x) => x.recurso === r.recurso)
    toast.success(`${nombre.trim().split(/\s+/)[0] || 'El alumno'} ${ahora?.ve ? 've' : 'ya no ve'} ${r.nombre}`)
  }

  const lista = (filas: RecursoAlumno[], vacio: string) =>
    filas.length ? (
      <ul>
        {filas.map((r) => (
          <Fila key={r.recurso} r={r} guardando={guardando} fijo={!v.es_alumno} onPoner={poner} />
        ))}
      </ul>
    ) : (
      <Vacio>{vacio}</Vacio>
    )

  return (
    <>
      {!v.es_alumno ? <p className="mb-4 text-[13.5px] text-[#4B5565]">No es una cuenta de alumno: ve las clases y los chats por su papel, y aquí no se le cambia.</p> : null}
      {v.parado ? (
        <p className="mb-4 text-[13.5px]" style={{ color: ROJO }}>
          {v.parado}
        </p>
      ) : null}
      <Sec titulo="Clases en directo que ve" extra={<span className="text-[#8A93A3]">{v.grupos.length ? `Grupos: ${v.grupos.join(', ')}` : 'En ningún grupo'}</span>}>
        {v.aviso ? (
          <p className="mb-2 text-[13px]" style={{ color: AMBAR }}>
            {v.aviso}
          </p>
        ) : null}
        {lista(v.clases, 'No hay clases en directo.')}
      </Sec>
      <Sec titulo="Chats de la comunidad que ve">{lista(v.canales, 'No hay chats.')}</Sec>
      <p className="mt-2 text-[12.5px] text-[#8A93A3]">
        Sus grupos dan lo normal; lo que cambies aquí manda. Si tiene la escuela abierta, le cambia al volver a entrar o al minuto. La formación grabada no va aquí: para eso está «Parar acceso».
      </p>
    </>
  )
}

function Avisos({ items, vacio }: { items: AvisoRecibido[]; vacio: string }) {
  const [todos, setTodos] = useState(false)
  if (!items.length) return <Vacio>{vacio}</Vacio>
  return (
    <>
      <ul>
        {(todos ? items : items.slice(0, 8)).map((a, i) => (
          <li key={i} className="py-2 border-t border-[#F0F1F5] first:border-[#E6E8EE] flex items-baseline justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-[14px]">{a.titulo}</span>
              {a.texto ? <span className="block truncate text-[12.5px] text-[#6B7384]">{a.texto}</span> : null}
            </span>
            <span className="shrink-0 text-right text-[12.5px] text-[#8A93A3]">
              {cuando(a.at)}
              {a.visto === undefined ? null : <span className="block">{a.visto ? 'Vista' : 'Sin ver'}</span>}
            </span>
          </li>
        ))}
      </ul>
      {items.length > 8 && !todos ? (
        <button type="button" onClick={() => setTodos(true)} className={`${ENLACE} mt-2`}>
          Ver los {items.length}
        </button>
      ) : null}
    </>
  )
}

export function QueLeLlega({ orgId, userId, token }: { orgId?: number; userId: number; token: string }) {
  const [v, setV] = useState<AvisosAlumno | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!orgId || !userId || !token) return
    let vivo = true
    getAvisosAlumno(orgId, userId, token).then((r) => {
      if (!vivo) return
      if (r.ok && r.datos) setV(r.datos)
      else setError(r.error || 'No se han podido cargar sus avisos')
    })
    return () => {
      vivo = false
    }
  }, [orgId, userId, token])
  if (error) return <p className="mt-7 text-[13.5px] text-[#C8322B]">{error}</p>
  if (!v) return null
  return (
    <>
      <Sec titulo="Avisos al móvil" extra={<span className="text-[#8A93A3]">{v.moviles ? `Activados en ${v.moviles === 1 ? '1 móvil' : `${v.moviles} móviles`}` : 'Sin activar'}</span>}>
        {!v.moviles ? <p className="mb-2 text-[13.5px] text-[#4B5565]">No ha activado los avisos en ningún móvil, así que ahí no le llega nada. En la campana y por correo, sí.</p> : null}
        {v.apagados.length ? <p className="mb-2 text-[13.5px] text-[#4B5565]">Ha apagado: {v.apagados.join(', ')}.</p> : null}
        {v.esperan.length ? (
          <p className="mb-2 text-[13.5px] text-[#4B5565]">
            Por la mañana le saldrá: {v.esperan.map((a) => a.titulo).join(' · ')}.
          </p>
        ) : null}
        {v.moviles || v.enviados.length ? <Avisos items={v.enviados} vacio="Aún no le ha salido ninguno." /> : null}
        {v.enviados.length ? <p className="mt-2 text-[12.5px] text-[#8A93A3]">Los de los últimos 40 días.</p> : null}
      </Sec>
      <Sec titulo="En su campana ahora">
        {v.campana ? <Avisos items={v.campana} vacio="No tiene nada en la campana." /> : <Vacio>No se ha podido leer su campana.</Vacio>}
        <p className="mt-2 text-[12.5px] text-[#8A93A3]">«Vista» quiere decir que ha abierto la campana después de que saliera.</p>
      </Sec>
    </>
  )
}
