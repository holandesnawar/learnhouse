'use client'

/**
 * La página de UNA clase en directo (`/sesion/<curso>/<semana>`, 19/12/2026).
 * Arriba, la clase (cuál, el tema, el día y el profe); debajo, lo que tuvo
 * con su estado, la grabación del otro grupo y la clase anterior y la
 * siguiente. Lo de dentro lo pinta `SemanasClase` con `vista="sesion"`, así
 * es la misma lista que «Esta semana».
 */

import React from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useOrg } from '@components/Contexts/OrgContext'
import { getUriWithOrg } from '@services/config/config'
import { Cargando, Esqueleto } from '@components/Objects/Esqueleto'
import SemanasClase, { useSemanasClase } from '@components/Pages/Courses/SemanasClase'
import { useCursosEnDirecto } from '@/hooks/queries/useCursosEnDirecto'
import { diaCorto } from '@services/tareas/tareas'
import { tituloDeClase } from '@/lib/nawar/salaProfes'
import { textosDeClase } from '@/lib/nawar/palabraClase'
import { motivoClaro } from '@/lib/nawar/motivoClaro'

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
const sinPrefijo = (uuid: string) => String(uuid || '').replace(/^course_/, '')

export default function SesionClase({ courseuuid, semanaId }: { courseuuid: string; semanaId: number }) {
  const courseUuid = sinPrefijo(courseuuid)
  const org = useOrg() as any
  const orgslug: string = org?.slug || ''
  const ruta = (p: string) => getUriWithOrg(orgslug, p)
  const { data, isLoading, isError: conError, error, refetch } = useSemanasClase(courseUuid)
  // Un corte al refrescar no quita la clase que ya se veía.
  const isError = conError && !data
  const { data: cursos } = useCursosEnDirecto()
  const curso = (cursos || []).find((c: any) => sinPrefijo(c.uuid) === courseUuid) as any
  const nombreCurso: string = curso?.nombre || ''
  const t = textosDeClase(nombreCurso)
  const sem = data?.semanas.find((s) => s.id === semanaId) || null
  const profe = (sem?.clases || []).find((c) => c.profe)?.profe || ''
  const volver = ruta(`/course/${courseUuid}`)

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-[#F4F6FB]">
      {/* Sin clase que enseñar (no es suya, se quitó), la tarjeta vacía sobra:
          el aviso de abajo ya lleva «Volver a la clase». */}
      {isError || (!isLoading && !sem) ? null : (
      <div className="mx-auto w-full max-w-[760px] px-3 pt-4 sm:px-6 sm:pt-8">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E8F2] bg-white px-5 py-5 sm:px-6">
          <Link href={volver} prefetch={false} className="solo-web inline-flex w-fit items-center gap-1.5 text-[13px] font-semibold text-[#0b2da0] hover:underline">
            <ArrowLeft size={15} /> {nombreCurso || t('La clase')}
          </Link>
          {!data && isLoading ? (
            <Cargando className="space-y-2">
              <Esqueleto ancho={120} alto={11} />
              <Esqueleto ancho={220} alto={24} />
              <Esqueleto ancho={160} alto={12} />
            </Cargando>
          ) : sem ? (
            <div className="min-w-0">
              {nombreCurso ? <p className="text-[13px] font-semibold text-[#0b2da0]">{nombreCurso}</p> : null}
              <h1 className="mt-1 break-words text-[24px] font-bold leading-tight text-[#0B1033] sm:text-[28px]" style={POPPINS}>
                {t(tituloDeClase(sem.tema, sem.fecha))}
              </h1>
              <p className="mt-1 text-[14px] text-[#6B7393] first-letter:uppercase">
                {[sem.fecha ? diaCorto(sem.fecha) : '', profe ? `con ${profe}` : ''].filter(Boolean).join(' · ')}
              </p>
            </div>
          ) : null}
        </div>
      </div>
      )}

      <div className="mx-auto w-full max-w-[760px] px-3 pb-5 pt-3 sm:px-6 sm:pb-8 sm:pt-4">
        {!data && isLoading ? (
          <Cargando className="rounded-2xl border border-[#E4E8F2] bg-white p-5 space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Esqueleto ancho={22} alto={22} redondo="circulo" />
                <div className="flex-1 space-y-1.5">
                  <Esqueleto ancho="40%" alto={12} />
                  <Esqueleto ancho="24%" alto={10} />
                </div>
              </div>
            ))}
          </Cargando>
        ) : isError || !sem ? (
          <div className="mx-auto max-w-md px-6 py-20 text-center">
            <p className="text-[17px] font-semibold text-[#0B1033]" style={POPPINS}>
              {isError ? 'No se ha podido cargar la clase' : t('Esta clase no está aquí')}
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-[#4A5272]">
              {isError ? motivoClaro(error, 'Mira tu conexión y vuelve a intentarlo.') : t('Puede que se haya quitado. Las que hay están en la página de la clase.')}
            </p>
            {isError ? (
              <button type="button" onClick={() => refetch()} className="mt-6 inline-flex h-10 items-center rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white hover:bg-[#0a2690]">
                Reintentar
              </button>
            ) : (
              <Link href={volver} className="mt-6 inline-flex h-10 items-center rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white hover:bg-[#0a2690]">
                {t('Volver a la clase')}
              </Link>
            )}
          </div>
        ) : (
          <SemanasClase
            courseUuid={courseUuid}
            courseuuid={courseUuid}
            orgslug={orgslug}
            curso={{ name: nombreCurso }}
            vista="sesion"
            sesionId={semanaId}
          />
        )}
      </div>
    </div>
  )
}
