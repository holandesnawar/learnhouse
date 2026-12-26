'use client'

/**
 * Actualizaciones (22/12/2026). Todo lo que se va pidiendo, con un título que
 * se reconozca, para subirlo junto una vez a la semana. Arriba, la tanda que
 * viene; al lado se apunta lo que se ocurra; abajo, lo que ya se subió, por
 * versiones. Desde aquí NO se publica: se decide, se copia y se pide en el
 * chat. Servidor: apps/api/src/services/actualizaciones/actualizaciones.py.
 */

import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ChevronDown, Copy, Loader2, Trash2 } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@/lib/nawar/confirmar'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { diaCorto, dondeVa, paraClaude, TIPO } from '@/lib/nawar/actualizaciones'
import {
  apuntarCambio,
  borrarApunte,
  decidirCambio,
  getActualizaciones,
  type Actualizaciones,
  type CambioEscuela,
} from '@services/panel/panel'
import { BOTON, BOTON_PRINCIPAL, Cifra, Estado, META, Seccion, TARJETA, Tira, type Tono } from './ui'

const ESTADO: Record<string, [string, Tono]> = {
  apuntado: ['Apuntado', 'gris'],
  haciendo: ['Haciéndose', 'azul'],
  listo: ['Listo para subir', 'verde'],
}
const CAMPO =
  'w-full rounded-lg border border-[#E6E8EE] bg-white px-3 py-2 text-[14px] text-[#0B1020] placeholder:text-[#8A93A3] outline-none focus:border-[#1F3FD0] focus:ring-[3px] focus:ring-[#1F3FD0]/15'
const TEXTO = 'text-[13px] font-medium text-[#4B5565] hover:text-[#1F3FD0] disabled:opacity-50'

function Fila({ c, haciendo, decidir }: { c: CambioEscuela; haciendo: boolean; decidir: (c: CambioEscuela, decision: string, nota: string) => void }) {
  const [nota, setNota] = useState<string | null>(null)
  const [texto, tono] = ESTADO[c.estado] || ESTADO.apuntado
  return (
    <li className="py-4 border-b border-[#F0F1F5] last:border-0">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-[15px] font-semibold text-[#0B1020] leading-snug">{c.titulo}</h3>
        <Estado tono={tono} className="shrink-0 pt-0.5">{texto}</Estado>
      </div>
      {c.que ? <p className="mt-1 text-[14px] leading-relaxed text-[#4B5565] max-w-[62ch]">{c.que}</p> : null}
      {c.nota && nota === null ? <p className="mt-1.5 text-[13.5px] text-[#0B1020]">Tu nota: {c.nota}</p> : null}
      {nota !== null ? (
        <form
          className="mt-2 space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            decidir(c, c.decision || '', nota)
            setNota(null)
          }}
        >
          <textarea autoFocus rows={2} maxLength={600} value={nota} onChange={(e) => setNota(e.target.value)} className={CAMPO} placeholder="Lo que quieres que cambie" aria-label={`Nota de ${c.titulo}`} />
          <div className="flex gap-2">
            <button type="submit" className={BOTON}>Guardar la nota</button>
            <button type="button" className={TEXTO} onClick={() => setNota(null)}>Cancelar</button>
          </div>
        </form>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className={META}>{[dondeVa(c), TIPO[c.tipo]].filter(Boolean).join(' · ')}</span>
        {nota === null ? <button className={TEXTO} disabled={haciendo} onClick={() => setNota(c.nota || '')}>{c.nota ? 'Cambiar la nota' : 'Poner una nota'}</button> : null}
        {c.decision ? (
          <button className={TEXTO} disabled={haciendo} onClick={() => decidir(c, '', c.nota || '')}>Pasar a esta tanda</button>
        ) : (
          <>
            <button className={TEXTO} disabled={haciendo} onClick={() => decidir(c, 'siguiente', c.nota || '')}>Dejar para la siguiente</button>
            <button className={TEXTO} disabled={haciendo} onClick={() => decidir(c, 'no', c.nota || '')}>No hacerlo</button>
          </>
        )}
      </div>
    </li>
  )
}

export default function ActualizacionesPanel() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [datos, setDatos] = useState<Actualizaciones | null>(null)
  const [error, setError] = useState('')
  const [idea, setIdea] = useState('')
  const [haciendo, setHaciendo] = useState(false)
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({})

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await getActualizaciones(org.id, token)
    if (r.ok) {
      setDatos(r.datos!)
      setError('')
    } else setError(r.error || 'No se han podido cargar las actualizaciones')
  }, [org?.id, token])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function hacer(pide: () => Promise<{ ok: boolean; datos?: Actualizaciones | null; error?: string }>) {
    setHaciendo(true)
    const r = await pide()
    setHaciendo(false)
    if (r.ok && r.datos) setDatos(r.datos)
    else toast.error(r.error || 'No se ha guardado. Vuelve a intentarlo.')
    return r.ok
  }

  const decidir = (c: CambioEscuela, decision: string, nota: string) => hacer(() => decidirCambio(org.id, c.id, { decision, nota: nota.trim() }, token))

  async function apuntar(e: React.FormEvent) {
    e.preventDefault()
    if (!idea.trim() || haciendo) return
    if (await hacer(() => apuntarCambio(org.id, idea, token))) {
      setIdea('')
      toast.success('Apuntado')
    }
  }

  if (error && !datos)
    return (
      <div className={`${TARJETA} p-6 text-[14px] text-[#0B1020]`}>
        {error}{' '}
        <button className="font-medium text-[#1F3FD0]" onClick={cargar}>Reintentar</button>
      </div>
    )
  if (!datos) return <div data-cargando className="py-16 flex justify-center text-[#8A93A3]"><Loader2 className="animate-spin" size={20} aria-label="Cargando" /></div>

  const listos = datos.semana.filter((c) => c.estado === 'listo').length
  const lista = (cambios: CambioEscuela[]) => (
    <ul>{cambios.map((c) => <Fila key={c.id} c={c} haciendo={haciendo} decidir={decidir} />)}</ul>
  )

  return (
    <div className="space-y-10">
      <Tira>
        <Cifra rotulo="Listos para subir" valor={listos} />
        <Cifra rotulo="Por hacer en esta tanda" valor={datos.semana.length - listos} />
        <Cifra rotulo="Última subida" valor={datos.versiones[0] ? diaCorto(datos.versiones[0].fecha) : '—'} />
      </Tira>

      {!datos.al_dia ? (
        <p className="text-[13.5px] text-[#9A6B12]">Ahora mismo no se puede leer lo último que se ha preparado: puede faltar algo en esta lista. Prueba en un minuto.</p>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-10 min-w-0">
          <Seccion
            titulo="La próxima subida"
            nota="Va todo junto. Para subirla, copia la lista y pídelo en el chat de Claude."
            filete
            junto
            extra={
              <button
                className={BOTON_PRINCIPAL}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(paraClaude(datos))
                    toast.success('Copiado: pégalo en el chat')
                  } catch {
                    toast.error('No se pudo copiar')
                  }
                }}
              >
                <Copy size={14} aria-hidden /> Copiar para Claude
              </button>
            }
          >
            {datos.semana.length ? lista(datos.semana) : <p className="py-6 text-[14px] text-[#4B5565]">No hay nada preparado para subir.</p>}
          </Seccion>

          {datos.siguiente.length ? <Seccion titulo="Para la siguiente" filete junto>{lista(datos.siguiente)}</Seccion> : null}
          {datos.fuera.length ? <Seccion titulo="No se hace" filete junto>{lista(datos.fuera)}</Seccion> : null}

          <Seccion titulo="Ya subido" filete junto>
            {datos.versiones.map((v, i) => {
              const abierta = abiertas[v.id] ?? i === 0
              return (
                <div key={v.id} className="border-b border-[#F0F1F5] last:border-0">
                  <button className="w-full py-3.5 flex items-center justify-between gap-3 text-left group" aria-expanded={abierta} onClick={() => setAbiertas({ ...abiertas, [v.id]: !abierta })}>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-[#0B1020] group-hover:text-[#1F3FD0]">{v.titulo}</span>
                      <span className={META}>{diaCorto(v.fecha)} · {v.cambios.length} {v.cambios.length === 1 ? 'cambio' : 'cambios'}</span>
                    </span>
                    <ChevronDown size={17} className={`shrink-0 text-[#8A93A3] transition-transform ${abierta ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                  {abierta ? (
                    <ul className="pb-4 space-y-3">
                      {v.cambios.map((c) => (
                        <li key={c.id}>
                          <p className="text-[14px] font-medium text-[#0B1020]">{c.titulo} <span className={`${META} font-normal`}>· {dondeVa(c)}</span></p>
                          {c.que ? <p className="text-[13.5px] leading-relaxed text-[#4B5565] max-w-[62ch]">{c.que}</p> : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )
            })}
          </Seccion>
        </div>

        <Seccion titulo="Apuntar algo" nota="Lo que veas durante la semana. Sale en lo que copias para Claude." className="lg:order-none order-first">
          <form onSubmit={apuntar} className="space-y-2">
            <textarea rows={3} maxLength={600} value={idea} onChange={(e) => setIdea(e.target.value)} className={CAMPO} placeholder="Qué falla o qué quieres cambiar" aria-label="Apuntar algo" />
            <button type="submit" className={BOTON} disabled={haciendo || !idea.trim()}>Apuntar</button>
          </form>
          <ul>
            {datos.apuntes.map((a) => (
              <li key={a.id} className="py-3 border-t border-[#F0F1F5] flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] leading-relaxed text-[#0B1020] whitespace-pre-wrap break-words">{a.texto}</p>
                  <p className={META}>{[a.por, haceCuanto(a.at)].filter(Boolean).join(' · ')}</p>
                </div>
                <button
                  className="shrink-0 p-1 text-[#8A93A3] hover:text-[#C8322B]"
                  aria-label="Borrar lo apuntado"
                  onClick={async () => {
                    if (await confirmar(`¿Borrar lo que apuntaste? «${a.texto.slice(0, 140)}»`, { boton: 'Borrar', peligro: true })) hacer(() => borrarApunte(org.id, a.id, token))
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </Seccion>
      </div>
    </div>
  )
}
