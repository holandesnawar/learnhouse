'use client'

/** La tarea de la semana en el Inicio del alumno (24/12/2026). Sale con la
 *  rúbrica encendida, desde el día de la clase: hacerla, esperar la corrección
 *  o verla. Un solo botón. El servidor decide cuál toca (tareas/pagina.py). */
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, ChatCircleText, Check, NotePencil } from '@phosphor-icons/react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { cuantoQueda } from '@/lib/nawar/reto'
import { getMiTarea } from '@services/tareas/tareas'

export default function TareaEnInicio() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const { data } = useQuery({
    queryKey: ['tareas', 'mi-tarea', org?.id],
    queryFn: () => getMiTarea(org.id, token),
    enabled: !!org?.id && !!token,
    staleTime: 60_000,
    retry: 1,
  })
  const t = data?.tarea
  if (!t) return null
  const ruta = `/tarea/${t.tarea_id}`

  if (t.estado === 'entregada')
    return (
      <Link href={ruta} className="group flex items-center gap-4 rounded-2xl border border-[#E4E8F2] bg-white px-5 py-4">
        <Check size={26} weight="bold" className="shrink-0 text-[#16A34A]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold text-[#0B1020] group-hover:text-[#0b2da0]">Tu tarea de la semana, entregada</span>
          <span className="block text-[14px] text-[#3D4560]">Te avisamos en cuanto esté corregida.</span>
        </span>
        <ArrowRight size={18} className="shrink-0 text-[#0b2da0]" />
      </Link>
    )

  const corregida = t.estado === 'corregida'
  return (
    <Link href={ruta} className="group block rounded-2xl border border-[#CBD8F5] bg-[#F5F8FF] px-5 py-5">
      <span className="flex items-start gap-3.5">
        {corregida ? <ChatCircleText size={30} weight="fill" className="shrink-0 text-[#0b2da0]" /> : <NotePencil size={30} weight="fill" className="shrink-0 text-[#0b2da0]" />}
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-medium text-[#3D4560]">{corregida ? t.tema : cuantoQueda(data!.hoy!, t.limite)}</span>
          <span className="block text-[19px] font-semibold leading-snug text-[#0B1020]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
            {corregida ? `${t.corregida_por.split(' ')[0] || 'Tu profe'} te ha corregido la tarea` : 'Tu tarea de la semana'}
          </span>
          {corregida ? null : <span className="mt-1 block text-[15px] leading-relaxed text-[#1F2937]">{t.situacion || t.tema}</span>}
        </span>
      </span>
      <span className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#0b2da0] px-5 py-3 text-[16px] font-semibold text-white transition-colors group-hover:bg-[#0a2690] sm:inline-flex">
        {corregida ? 'Ver la corrección' : 'Hacer la tarea'}
      </span>
    </Link>
  )
}
