'use client'
/**
 * Correos y avisos → Avisos a los alumnos (02/12/2026). Qué avisos al móvil
 * manda la escuela a los alumnos: cada uno con su interruptor, para todos a la
 * vez. Cada alumno puede además apagar los suyos en Mi cuenta (ahí solo le
 * salen los que la escuela tiene encendidos). Servidor:
 * services/avisos_movil/avisos_movil.py (`encendidos_escuela`).
 */
import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Loader2, Send, Smartphone } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { BRAND } from '@/lib/brand'
import { avisoDePrueba, avisosEscuela, encenderAvisoEscuela, type AvisosEscuela } from '@services/avisosMovil/avisosMovil'

export default function AvisosAlumnos() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [datos, setDatos] = useState<AvisosEscuela | null>(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await avisosEscuela(org.id, token)
    if (r.ok && r.datos) {
      setDatos(r.datos)
      setError('')
    } else setError(r.error || 'No se ha podido cargar')
  }, [org?.id, token])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function cambiar(tipo: string, encendido: boolean) {
    if (!org?.id || !token) return
    setOcupado(tipo)
    const r = await encenderAvisoEscuela(org.id, tipo, encendido, token)
    setOcupado('')
    if (!r.ok || !r.datos) return toast.error(r.error || 'No se ha podido guardar')
    setDatos(r.datos)
    toast.success(encendido ? 'Encendido para todos los alumnos' : 'Apagado: ya no le llega a ningún alumno')
  }

  async function probar(tipo: string) {
    if (!org?.id || !token) return
    setOcupado('p:' + tipo)
    const r = await avisoDePrueba(org.id, '', token, tipo)
    setOcupado('')
    if (!r.ok) return toast.error(r.error || 'No se ha podido mandar')
    toast.success('Mira tu móvil: te ha llegado el ejemplo')
  }

  if (error) return <p className="text-[14px] text-[#C8322B]">{error}</p>
  if (!datos)
    return (
      <p className="flex items-center gap-2 text-[14px] text-[#6B7384]">
        <Loader2 size={16} className="animate-spin" /> Cargando los avisos…
      </p>
    )

  const encendidos = datos.tipos.filter((t) => t.encendido).length
  return (
    <div className="max-w-[860px] space-y-6">
      <div className="flex flex-wrap items-start gap-4">
        <p className="min-w-0 flex-1 text-[14px] leading-relaxed text-[#4B5565]">
          Los avisos que la escuela manda al móvil de los alumnos. Lo que apagues aquí no le llega a <strong className="font-semibold text-[#0B1020]">ningún alumno</strong>, y desaparece de su Mi cuenta. Lo que dejes encendido, cada alumno lo puede apagar para él.
        </p>
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E6E8EE] px-4 py-2.5">
          <Smartphone size={18} className="text-[#1D0084]" />
          <span className="text-[13.5px] text-[#4B5565]">
            <strong className="text-[18px] font-semibold tabular-nums text-[#0B1020]">{datos.alumnos_con_movil}</strong>{' '}
            {datos.alumnos_con_movil === 1 ? 'alumno los tiene' : 'alumnos los tienen'} activados
          </span>
        </div>
      </div>

      <p className="text-[12.5px] text-[#8A93A3]">
        {encendidos} de {datos.tipos.length} encendidos
      </p>

      <ul className="divide-y divide-[#E6E8EE] border-y border-[#E6E8EE]">
        {datos.tipos.map((t) => (
          <li key={t.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-semibold text-[#0B1020]">{t.nombre}</span>
                {!t.de_serie ? (
                  <span className="rounded-full bg-[#FFFBF2] px-2 py-0.5 text-[11.5px] font-medium text-[#8A6A2A]">Nuevo · apagado de serie</span>
                ) : null}
              </div>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#4B5565]">{t.descripcion}</p>
              {/* Cómo le llega al alumno */}
              <div className={`mt-3 flex max-w-[420px] items-start gap-3 rounded-2xl bg-[#F4F6FA] px-3.5 py-3 ${t.encendido ? '' : 'opacity-55'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={BRAND.icono.mediano} alt="" className="mt-0.5 h-8 w-8 shrink-0 rounded-lg" />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-[#0B1020]">{t.ejemplo.titulo}</span>
                  <span className="block text-[12.5px] leading-snug text-[#4B5565]">{t.ejemplo.texto}</span>
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
              <button
                type="button"
                role="switch"
                aria-checked={t.encendido}
                disabled={ocupado === t.id}
                onClick={() => cambiar(t.id, !t.encendido)}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${t.encendido ? 'bg-[#1D0084]' : 'bg-[#D5DAE5]'}`}
                title={t.encendido ? 'Apagar para todos' : 'Encender para todos'}
              >
                <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${t.encendido ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
              <span className={`text-[12.5px] font-medium ${t.encendido ? 'text-[#1E7A45]' : 'text-[#8A93A3]'}`}>{t.encendido ? 'Encendido' : 'Apagado'}</span>
              <button
                type="button"
                onClick={() => probar(t.id)}
                disabled={ocupado === 'p:' + t.id}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#025dc7] hover:underline"
              >
                <Send size={13} /> Mandarme un ejemplo
              </button>
            </div>
          </li>
        ))}
      </ul>

      <p className="text-[12.5px] leading-relaxed text-[#8A93A3]">
        Los correos automáticos (una semana sin entrar, resumen semanal, recordatorio del plan) tienen su propio interruptor en sus pestañas.
      </p>
    </div>
  )
}
