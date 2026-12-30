'use client'
/**
 * A qué hora se le avisa cada día, y si le llega a este móvil o por correo. Las
 * reglas, en `apps/api/src/services/reto/recordatorio.py`. Al móvil solo se puede si
 * ha entrado con la cuenta del reto (el enlace personal no basta: con él, cualquiera
 * recibiría los avisos de otra persona).
 */
import React, { useEffect, useState } from 'react'
import { esApp } from '@/lib/nawar/app'
import { HORAS } from '@/lib/nawar/casa/preguntas'
import { motivoSinAvisos, suscribirNavegador } from '@services/avisosMovil/avisosMovil'
import { activarEnApp, estadoEnApp } from '@components/Objects/AvisosMovil/avisosApp'
import { BOTON, POPPINS, TITULO, pedir, type Plan } from '@components/Pages/RetoVoz/comun'

type Avisos = { puede: boolean; correo: boolean; org?: number; email?: string; clave?: string; moviles?: string[] }

export default function Recordatorio({ token, sesion, plan, onPlan, onCerrar }: { token: string; sesion: string; plan: Plan; onPlan: (p: Plan) => void; onCerrar: () => void }) {
  const [hora, setHora] = useState(typeof plan.recuerda === 'number' ? plan.recuerda : 20)
  const [avisos, setAvisos] = useState<Avisos | null>(null)
  const [movil, setMovil] = useState(false)
  const [va, setVa] = useState(false)
  const [mal, setMal] = useState('')

  useEffect(() => {
    let vivo = true
    void (async () => {
      const a = await pedir<Avisos>('/avisos', { sesion }).catch(() => ({ puede: false, correo: true }) as Avisos)
      let ya = ''
      if (a.puede)
        try {
          ya = esApp() ? (await estadoEnApp()).endpoint : (await (await navigator.serviceWorker?.getRegistration('/'))?.pushManager.getSubscription())?.endpoint || ''
        } catch {}
      if (!vivo) return
      setMovil(!!ya && !!a.moviles?.includes(ya))
      setAvisos(a)
    })()
    return () => {
      vivo = false
    }
  }, [sesion])

  // Solo si la sesión es la de este reto: los avisos van a esa cuenta.
  const puede = !!avisos?.puede && !motivoSinAvisos() && avisos.email?.toLowerCase() === plan.email?.toLowerCase()

  async function guardar(h: number | null, conMovil = false) {
    if (va) return
    setVa(true)
    setMal('')
    try {
      if (conMovil && avisos?.org) {
        const r = esApp() ? await activarEnApp(avisos.org, sesion) : await suscribirNavegador(avisos.org, avisos.clave || '', sesion)
        if (!r.ok) {
          setMal(r.error || 'No se ha podido activar.')
          return setVa(false)
        }
      }
      onPlan(await pedir<Plan>(`/plan/${encodeURIComponent(token)}/recordatorio`, { metodo: 'PUT', sesion, cuerpo: { hora: h, zona: Intl.DateTimeFormat().resolvedOptions().timeZone } }))
      onCerrar()
    } catch (e: any) {
      setMal(e?.message || 'No se ha podido guardar.')
      setVa(false)
    }
  }

  const porCorreo = avisos?.correo ? 'Te llega un correo a esa hora' : 'Te llega un correo cada día'
  return (
    <div className="flex min-h-[calc(100dvh-90px)] flex-col">
      <div className="flex-1">
        <h2 className={TITULO} style={POPPINS}>
          ¿A qué hora te aviso?
        </h2>
        <p className="mt-3 text-[16.5px] leading-relaxed text-[#0B1020]">Elige un rato que de verdad tengas: al volver a casa, después de cenar. Son diez minutos.</p>
        <select value={hora} onChange={(e) => setHora(Number(e.target.value))} aria-label="Hora del aviso" className="mt-6 h-14 w-full rounded-2xl border border-[#C9D2E6] bg-white px-4 text-[18px] font-semibold text-[#0B1020] outline-none focus:border-[#0b2da0]">
          {HORAS.map((h) => (
            <option key={h} value={h}>
              A las {h}:00
            </option>
          ))}
        </select>
        {avisos ? (
          <p className="mt-4 text-[15.5px] leading-relaxed text-[#0B1020]">
            {movil ? 'Te llega a este móvil' : puede ? 'Te llega a este móvil. Cuando te pregunte, acepta los avisos' : porCorreo}
            {'. Si ese día ya lo has hecho, no te digo nada.'}
          </p>
        ) : null}
        {mal ? (
          <p role="alert" className="mt-4 text-[15px] leading-relaxed text-[#B91C1C]">
            {mal}
          </p>
        ) : null}
      </div>
      <div className="space-y-2 pt-8">
        <button type="button" disabled={va || !avisos} onClick={() => void guardar(hora, puede && !movil)} className={BOTON}>
          {va ? 'Guardando…' : `Avísame a las ${hora}:00`}
        </button>
        {puede && !movil ? (
          <button type="button" disabled={va} onClick={() => void guardar(hora)} className="block w-full py-2.5 text-[15.5px] font-medium text-[#0b2da0]">
            Mejor por correo
          </button>
        ) : null}
        <div className="flex justify-between text-[15px] text-[#3D4560]">
          <button type="button" disabled={va} onClick={() => void guardar(null)} className="py-2.5">
            No me avises
          </button>
          <button type="button" onClick={onCerrar} className="py-2.5">
            Volver
          </button>
        </div>
      </div>
    </div>
  )
}
