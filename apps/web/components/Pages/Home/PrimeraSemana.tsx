'use client'
/**
 * «Tu primera semana» (19/12/2026). Usuario: «cuando alguien entra nuevo, es
 * posible que se pierda un poco… en su primera semana algo de necesitas ayuda,
 * escríbenos, para guiarlo».
 *
 * Una tarjeta arriba del Inicio, NO otra ventana (ya salen la de «Tu plan» y
 * la de los avisos): los alumnos (rol 4) en sus 7 primeros días ven cuatro
 * pasos con su check, el siguiente con su botón, y «¿Te has perdido?
 * Escríbenos» a Mensajes. Se va sola a los 7 días, al hacer los cuatro o con
 * «Ocultar». Lleva el vídeo de bienvenida como primer paso: mientras sale esta
 * tarjeta, la del vídeo (VideoBienvenidaInicio) no sale.
 *
 * Los pasos se marcan como en «Empieza aquí» (misma clave del navegador):
 * el vídeo si lo vio, «Preséntate» si publicó en presentaciones, la lección si
 * ya abrió alguna y la clase al abrirla.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, MessageCircle, X } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUriWithOrg } from '@services/config/config'
import { CURSO_FORMACION_UUID } from '@/lib/nawar/cursos'
import { esCanalDePresentarse } from '@/lib/nawar/empiezaAqui'
import { useBienvenida, VentanaVideoBienvenida } from './VideoBienvenida'
import { useEmpiezaAquiDatos } from '@components/Pages/EmpiezaAqui/EmpiezaAqui'

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
export const DIAS_PRIMERA_SEMANA = 7

/** ¿Le toca la tarjeta? Alumno, con 0 a 7 días dentro. `?primera=1` la fuerza. */
export function usePrimeraSemana(): boolean {
  const { data } = useBienvenida()
  const [forzada, setForzada] = useState(false)
  useEffect(() => {
    try {
      setForzada(new URLSearchParams(window.location.search).get('primera') === '1')
    } catch {}
  }, [])
  if (forzada) return true
  const d = data?.dias_dentro ?? -1
  return !!data?.alumno && d >= 0 && d < DIAS_PRIMERA_SEMANA
}

export default function PrimeraSemana({ orgslug, empezoFormacion }: { orgslug: string; empezoFormacion: boolean }) {
  const toca = usePrimeraSemana()
  const session = useLHSession() as any
  const yo = session?.data?.user
  const { data: bienvenida } = useBienvenida()
  const { data } = useEmpiezaAquiDatos()
  const ruta = (p: string) => getUriWithOrg(orgslug, p)
  const claveHechos = `nawar.empieza.${yo?.id || 'anon'}`
  const claveOculta = `nawar.primera-semana.oculta.${yo?.id || 'anon'}`
  const [hechos, setHechos] = useState<Record<string, boolean>>({})
  const [oculta, setOculta] = useState(true)
  const [video, setVideo] = useState(false)
  useEffect(() => {
    try {
      setHechos(JSON.parse(localStorage.getItem(claveHechos) || '{}') || {})
      setOculta(localStorage.getItem(claveOculta) === '1')
    } catch {
      setOculta(false)
    }
  }, [claveHechos, claveOculta])
  const marcar = (id: string) => {
    const n = { ...hechos, [id]: true }
    setHechos(n)
    try {
      localStorage.setItem(claveHechos, JSON.stringify(n))
    } catch {}
  }
  const ocultar = () => {
    setOculta(true)
    try {
      localStorage.setItem(claveOculta, '1')
    } catch {}
  }

  if (!toca || oculta) return null

  const presentaciones = (data?.canales || []).find((c) => esCanalDePresentarse(c.name))
  const pasos = [
    { id: 'video', titulo: 'Mira el vídeo de bienvenida', texto: 'Cómo funciona la escuela, en unos minutos.', hecho: !!bienvenida?.visto, href: '' },
    {
      id: 'formacion',
      titulo: 'Haz tu primera lección',
      texto: 'Empieza por el módulo 1. Con 20 minutos al día basta.',
      hecho: empezoFormacion || !!hechos.formacion,
      href: ruta(`/course/${CURSO_FORMACION_UUID}`),
    },
    {
      id: 'presentate',
      titulo: 'Preséntate en la comunidad',
      texto: 'Quién eres, dónde vives y para qué quieres el neerlandés.',
      hecho: !!data?.presentado || !!hechos.presentate,
      href: presentaciones ? ruta(`/community/${presentaciones.community_uuid.replace('community_', '')}`) : ruta('/communities'),
    },
    { id: 'clase', titulo: 'Mira tu clase de esta semana', texto: 'El día, la hora y la presentación.', hecho: !!hechos.clase, href: ruta('/clases') },
  ]
  const n = pasos.filter((p) => p.hecho).length
  if (n === pasos.length) return null
  const siguiente = pasos.find((p) => !p.hecho)
  const dia = Math.min(DIAS_PRIMERA_SEMANA, (bienvenida?.dias_dentro ?? 0) + 1)

  return (
    <section className="rounded-2xl border border-[#DDE6F5] bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold text-[#0b2da0]">
            Tu primera semana · día {dia} de {DIAS_PRIMERA_SEMANA}
          </p>
          <h2 className="mt-1 text-[19px] font-bold leading-snug text-gray-900" style={POPPINS}>
            {n === 0 ? 'Empieza por aquí' : `Vas muy bien: ${n} de ${pasos.length}`}
          </h2>
        </div>
        <button type="button" onClick={ocultar} aria-label="Ocultar" className="-mr-1 -mt-1 p-1.5 text-[#9AA2BC] hover:text-[#0B1033]">
          <X size={18} />
        </button>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EDF2FC]">
        <div className="h-full rounded-full bg-[#0b2da0] transition-all" style={{ width: `${(n / pasos.length) * 100}%` }} />
      </div>

      <ol className="mt-3 divide-y divide-[#EEF1F7]">
        {pasos.map((p) => {
          const actual = p.id === siguiente?.id
          const contenido = (
            <>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${p.hecho ? 'border-[#16A34A] text-[#16A34A]' : actual ? 'border-[#0b2da0]' : 'border-[#D5DBE8]'}`}
              >
                {p.hecho ? <Check size={13} strokeWidth={3.4} /> : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[15px] font-semibold ${p.hecho ? 'text-[#8A91AD] line-through decoration-[#C9D0E0]' : 'text-[#0B1033]'}`}>{p.titulo}</span>
                {actual ? <span className="block text-[13px] text-[#5A6380]">{p.texto}</span> : null}
              </span>
              {!p.hecho ? <ArrowRight size={16} className={actual ? 'text-[#0b2da0]' : 'text-[#B5BCD0]'} /> : null}
            </>
          )
          const clase = 'flex w-full items-center gap-3 py-3 text-left'
          if (p.hecho) return <li key={p.id} className={clase}>{contenido}</li>
          return (
            <li key={p.id}>
              {p.id === 'video' ? (
                <button type="button" className={clase} onClick={() => setVideo(true)}>
                  {contenido}
                </button>
              ) : (
                <Link href={p.href} className={clase} onClick={() => marcar(p.id)}>
                  {contenido}
                </Link>
              )}
            </li>
          )
        })}
      </ol>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#EEF1F7] pt-3 text-[13.5px]">
        <Link href={ruta('/mensajes')} className="inline-flex items-center gap-1.5 font-semibold text-[#0b2da0]">
          <MessageCircle size={15} /> ¿Te has perdido? Escríbenos
        </Link>
        <Link href={ruta('/empieza-aqui')} className="text-[#5A6380] hover:text-[#0B1033]">
          Todos los primeros pasos
        </Link>
      </div>
      {video ? <VentanaVideoBienvenida onCerrar={() => setVideo(false)} /> : null}
    </section>
  )
}
