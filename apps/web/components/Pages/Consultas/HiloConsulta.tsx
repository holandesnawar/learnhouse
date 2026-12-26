'use client'

/**
 * La conversación debajo de una consulta (14/12/2026): lo que se escriben
 * quien la hizo y el equipo después de la primera respuesta. La usan el
 * tablón del alumno y el panel del equipo.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { escribirHilo, getHilo, type MensajeHilo } from '@services/consultas/hilo'
import NoCargo from '@components/Objects/NoCargo'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { claveBorrador, useBorrador } from '@/lib/nawar/borradores'

export default function HiloConsulta({
  consultaId,
  respondida,
  alEscribir,
}: {
  consultaId: string
  /** Si ya tiene la primera respuesta (cambia el texto de la caja). */
  respondida: boolean
  alEscribir?: (m: MensajeHilo) => void
}) {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [mensajes, setMensajes] = useState<MensajeHilo[] | null>(null)
  const [puedo, setPuedo] = useState(false)
  const [fallo, setFallo] = useState(false)
  const [equipo, setEquipo] = useState(false)
  const [texto, setTexto] = useBorrador(claveBorrador('consulta-hilo', session?.data?.user?.id, consultaId))
  const [enviando, setEnviando] = useState(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !token || !consultaId) return
    const r = await getHilo(org.id, consultaId, token)
    if (r.ok && r.datos) {
      setMensajes(r.datos.mensajes)
      setPuedo(r.datos.puedo_escribir)
      setEquipo(r.datos.equipo)
      setFallo(false)
    } else setFallo(true)
  }, [org?.id, token, consultaId])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function enviar() {
    if (!texto.trim()) return
    setEnviando(true)
    const r = await escribirHilo(org.id, consultaId, texto.trim(), token)
    setEnviando(false)
    if (!r.ok || !r.datos) return toast.error(r.error || 'No se ha podido enviar')
    setTexto('')
    setMensajes((m) => [...(m || []), r.datos!])
    alEscribir?.(r.datos)
  }

  if (fallo && mensajes === null) return <NoCargo texto="No se ha podido cargar la conversación" onReintentar={cargar} className="py-3" />
  if (mensajes === null) return null
  if (!mensajes.length && !puedo) return null

  return (
    <div className="space-y-3">
      {mensajes.length ? (
        <div className="space-y-2.5">
          {mensajes.map((m) => (
            <div key={m.id} className={`flex ${m.equipo ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 ${m.equipo ? 'bg-[#F3F5F9]' : 'bg-[#E9EFFE]'}`}>
                <p className="text-[12px] font-semibold text-[#6B7384]">
                  {m.equipo ? m.por || 'El equipo' : m.por || 'Alumno'} · {haceCuanto(m.at)}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[#0B1020]">{m.texto}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {puedo ? (
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={
              equipo
                ? 'Escribir otra respuesta…'
                : respondida
                  ? '¿Te queda alguna duda? Contesta aquí y seguimos…'
                  : 'Añade algo más a tu consulta…'
            }
            className="flex-1 rounded-xl border border-[#E3E8F2] bg-white px-3.5 py-2.5 text-[14px] text-[#0B1020] outline-none focus:border-[#0b2da0]"
          />
          <button
            onClick={enviar}
            disabled={enviando || !texto.trim()}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0b2da0] px-4 text-[13.5px] font-semibold text-white disabled:opacity-50"
          >
            {enviando ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Enviar
          </button>
        </div>
      ) : null}
    </div>
  )
}
