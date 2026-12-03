'use client'

/**
 * La formación en pausa (03/12/2026, apps/api/src/services/panel/pausa_formacion.py).
 * Mientras dura, las clases en directo (la clase semanal, la Masterclass, el
 * Spreekclub y su sala) enseñan `PantallaFormacionPausada` en vez de su
 * contenido: el servidor ya se las cierra, esto es para que se entienda y
 * pueda escribirnos por WhatsApp si quiere volver antes. El Inicio lleva
 * `AvisoFormacionPausada`. La formación (autoestudio) sigue abierta.
 */

import React from 'react'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUriWithOrg } from '@services/config/config'
import type { FormacionPausa } from '@services/student/acceso'
import { RUTA_FORMACION } from '@/lib/nawar/cursos'
import { useAcceso } from './AccesoPausa'

function fechaLarga(d?: string) {
  if (!d) return ''
  return new Date(`${d}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' })
}

/** El día después del último día de la pausa: cuando vuelven las clases. */
function diaSiguiente(d: string) {
  const f = new Date(`${d}T12:00:00Z`)
  f.setUTCDate(f.getUTCDate() + 1)
  return f.toISOString().slice(0, 10)
}

function enlaceWhatsApp(pausa: FormacionPausa, nombre: string) {
  if (!pausa.whatsapp) return ''
  const texto = `Hola, soy ${nombre || 'alumno/a de la escuela'}. Tengo la formación en pausa hasta el ${fechaLarga(pausa.hasta)} y me gustaría hablar para reanudarla.`
  return `https://wa.me/${pausa.whatsapp}?text=${encodeURIComponent(texto)}`
}

function Botones({ pausa, orgslug, conFormacion }: { pausa: FormacionPausa; orgslug: string; conFormacion: boolean }) {
  const session = useLHSession() as any
  const nombre = [session?.data?.user?.first_name, session?.data?.user?.last_name].filter(Boolean).join(' ')
  const wa = enlaceWhatsApp(pausa, nombre)
  return (
    <div className="flex flex-wrap gap-2">
      {wa ? (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b2da0] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0a2690]"
        >
          <MessageCircle size={16} />
          Escríbenos por WhatsApp
        </a>
      ) : (
        <Link
          href={getUriWithOrg(orgslug, '/mensajes')}
          className="inline-flex items-center justify-center rounded-lg bg-[#0b2da0] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0a2690]"
        >
          Escribir al equipo
        </Link>
      )}
      {conFormacion ? (
        <Link
          href={getUriWithOrg(orgslug, RUTA_FORMACION)}
          className="inline-flex items-center justify-center rounded-lg border border-[#DDE6F5] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#0b2da0] hover:bg-[#F0F5FF]"
        >
          Seguir con la formación
        </Link>
      ) : null}
    </div>
  )
}

/** En lugar de una clase en directo, mientras la formación está en pausa. */
export function PantallaFormacionPausada({ pausa, orgslug }: { pausa: FormacionPausa; orgslug: string }) {
  return (
    <div className="max-w-[640px] mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="rounded-2xl border border-[#DDE6F5] bg-white p-6 sm:p-8">
        <h1
          className="text-[24px] sm:text-[28px] font-bold text-[#0B1033] tracking-tight"
          style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}
        >
          Tu formación está en pausa
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#2B3150]">
          Tienes la formación en pausa hasta el {fechaLarga(pausa.hasta)}. Mientras tanto, las clases en directo quedan
          cerradas y vuelven solas el {fechaLarga(diaSiguiente(pausa.hasta))}. No pierdes nada: tus semanas y tu acceso se
          alargan lo que dure la pausa.
        </p>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5B6382]">
          Las lecciones de la formación, la comunidad y tus consultas siguen abiertas. Si quieres volver antes a las clases,
          escríbenos y la reanudamos.
        </p>
        <div className="mt-6">
          <Botones pausa={pausa} orgslug={orgslug} conFormacion />
        </div>
      </div>
    </div>
  )
}

/** Arriba del Inicio, mientras la formación está en pausa. */
export function AvisoFormacionPausada({ orgslug }: { orgslug: string }) {
  const acceso = useAcceso()
  const pausa = acceso?.formacion_pausa
  if (!pausa || pausa.estado !== 'activa' || acceso?.pausado) return null
  return (
    <div className="rounded-2xl border border-[#DDE6F5] bg-white p-5 sm:p-6">
      <p className="text-[16px] font-semibold text-[#0B1033]">Tu formación está en pausa hasta el {fechaLarga(pausa.hasta)}</p>
      <p className="mt-1.5 text-[14px] leading-relaxed text-[#5B6382]">
        Las clases en directo vuelven el {fechaLarga(diaSiguiente(pausa.hasta))}. Las lecciones de la formación siguen
        abiertas por si quieres repasar. ¿Quieres volver antes? Escríbenos.
      </p>
      <div className="mt-4">
        <Botones pausa={pausa} orgslug={orgslug} conFormacion={false} />
      </div>
    </div>
  )
}
