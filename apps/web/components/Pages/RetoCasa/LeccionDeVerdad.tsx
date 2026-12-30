'use client'
/**
 * El puente con la formación (30/12/2026). Usuario: «alguna forma de enlazar esto con
 * nuestra formación que sea natural; el que entren y vean todo bloqueado no me
 * convence». Nada de candados: al acabar el día se abre una parte de una lección DE
 * VERDAD, la que sigue a lo que acaba de aprender, tal cual la hacen los alumnos.
 */
import React, { useEffect, useState } from 'react'
import { X } from '@phosphor-icons/react'
import { Altavoz, BOTON, BOTON_2, POPPINS, TITULO, callar, decir } from '@components/Pages/RetoVoz/comun'
import type { VocabularyItem } from '@/lib/exercises-app/types'

type Cual = { id: string; modulo: number; leccion: number; boton: string }
const L: Record<string, Cual> = {
  presentarte: { id: 'les-1-voorstellen', modulo: 1, leccion: 1, boton: 'Seguir cinco minutos más' },
  dias: { id: 'm2-les-3-kalender', modulo: 2, leccion: 3, boton: 'Seguir con los días y los meses' },
  trabajo: { id: 'm4-les-1-werk-beroep', modulo: 4, leccion: 1, boton: 'Seguir con el trabajo' },
  horas: { id: 'm4-les-4-hoe-laat', modulo: 4, leccion: 4, boton: 'Seguir con las horas' },
  medico: { id: 'm6-les-1-lichaam', modulo: 7, leccion: 1, boton: 'Seguir con el cuerpo y el médico' },
  familia: { id: 'm2-les-1-familie', modulo: 2, leccion: 1, boton: 'Seguir con la familia' },
  comida: { id: 'm3-les-1-eten-en-drinken', modulo: 3, leccion: 1, boton: 'Seguir con la comida' },
  aficiones: { id: 'm5-les-1-hobbys', modulo: 5, leccion: 1, boton: 'Seguir con lo que te gusta' },
}
const DE_MOTIVO: Record<string, [keyof typeof L, keyof typeof L]> = {
  trabajo: ['trabajo', 'horas'],
  medico: ['medico', 'horas'],
  colegio: ['familia', 'horas'],
  familia: ['familia', 'comida'],
  pareja: ['familia', 'comida'],
  dia: ['comida', 'aficiones'],
  amigos: ['aficiones', 'comida'],
  tramites: ['dias', 'horas'],
}

/** Qué lección toca abrir tras cada día. La de su situación, los días 4 y 6. Pura. */
export function leccionDelDia(dia: number, motivo: string): Cual {
  const [a, b] = DE_MOTIVO[motivo] || DE_MOTIVO.dia
  const resto = (['presentarte', 'trabajo', 'horas', 'dias', 'aficiones', 'comida'] as const).filter((x) => x !== a && x !== b)
  return dia >= 6 ? L[b] : dia >= 4 ? (dia === 4 ? L[a] : L[resto[2]]) : L[dia === 1 ? 'presentarte' : resto[dia === 2 ? 2 : 1]]
}

export default function LeccionDeVerdad({ dia, motivo, onCerrar }: { dia: number; motivo: string; onCerrar: () => void }) {
  const cual = leccionDelDia(dia, motivo)
  const [cartas, setCartas] = useState<VocabularyItem[] | null>(null)
  const [titulo, setTitulo] = useState('')
  const [i, setI] = useState(-1)
  const [vuelta, setVuelta] = useState(false)
  useEffect(() => {
    let vivo = true
    void import('@/lib/exercises-app/courseData').then(({ LESSONS }) => {
      if (!vivo) return
      const l = LESSONS.find((x) => x.id === cual.id)
      const b = l?.blocks.find((x) => x.type === 'vocabulary') as { items: VocabularyItem[] } | undefined
      setTitulo((l?.title || '').replace(/^Les \d+ — /, '').replace(/^Woordenschat \| /, ''))
      setCartas((b?.items || []).filter((x) => x.emoji && x.exampleNl).slice(0, 10))
    })
    return () => {
      vivo = false
      callar()
    }
  }, [cual.id])
  const c = cartas?.[i]
  useEffect(() => {
    setVuelta(false)
    if (c) void decir(c.dutch)
  }, [c])
  const fin = !!cartas && i >= cartas.length
  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-white text-[#0B1020]" role="dialog" aria-label="Una lección de la formación" style={{ paddingTop: 'env(safe-area-inset-top)', colorScheme: 'light' }}>
      <div className="mx-auto flex w-full max-w-[600px] items-center gap-3 px-4 py-3 sm:px-6">
        <button type="button" onClick={onCerrar} aria-label="Salir" className="-ml-2 p-2">
          <X size={22} weight="bold" />
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EDF0F6]">
          <div className="h-full rounded-full bg-[#0b2da0] transition-[width] duration-500" style={{ width: `${cartas?.length ? Math.max(3, (Math.max(0, i) / cartas.length) * 100) : 3}%` }} />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col overflow-y-auto px-5 pt-4 sm:px-6" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }} data-cargando={cartas ? undefined : ''}>
        {i < 0 ? (
          <>
            <div className="flex-1">
              <p className="text-[14.5px] font-medium text-[#0b2da0]">Módulo {cual.modulo}, lección {cual.leccion}</p>
              <h2 className={`mt-1.5 ${TITULO}`} style={POPPINS}>{titulo || ' '}</h2>
              <p className="mt-4 text-[17px] leading-relaxed">Esto es un trozo de una lección de verdad, tal cual la hacen los alumnos de la formación. Son diez tarjetas, con su audio.</p>
            </div>
            <button type="button" disabled={!cartas?.length} onClick={() => setI(0)} className={`${BOTON} mt-8`}>Abrir</button>
          </>
        ) : c ? (
          <>
            <button type="button" onClick={() => setVuelta(true)} className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-[#D9DFEA] px-6 py-8 text-center">
              <span className="text-[76px] leading-none">{c.emoji}</span>
              <span className="mt-6 text-[28px] font-semibold leading-tight" style={POPPINS} lang="nl">{c.dutch}</span>
              {vuelta ? (
                <>
                  <span className="mt-2 text-[18px]">{c.spanish}</span>
                  <span className="mt-6 text-[17px] font-medium" lang="nl">{c.exampleNl}</span>
                  <span className="mt-1 text-[15.5px] text-[#3D4560]">{c.exampleEs}</span>
                </>
              ) : (
                <span className="mt-3 text-[15.5px] text-[#3D4560]">Toca para ver qué es</span>
              )}
            </button>
            <div className="mt-5 flex items-center gap-3">
              <Altavoz texto={vuelta ? c.exampleNl : c.dutch} tam={28} />
              <button type="button" onClick={() => (vuelta ? setI(i + 1) : setVuelta(true))} className={BOTON}>{vuelta ? 'Siguiente' : 'Ver qué es'}</button>
            </div>
          </>
        ) : fin ? (
          <>
            <div className="flex-1">
              <h2 className={TITULO} style={POPPINS}>Diez palabras más</h2>
              <p className="mt-4 text-[17px] leading-relaxed">En la formación, detrás de estas tarjetas vienen los ejercicios, una lectura, una conversación para escuchar y otra para hablar. Y cada semana, clase en directo con profes nativos.</p>
              <p className="mt-3 text-[17px] leading-relaxed">Tu casa se enciende en siete días. La calle entera son dieciséis semanas.</p>
            </div>
            <button type="button" onClick={onCerrar} className={`${BOTON} mt-8`}>Volver a mi casa</button>
            {dia >= 3 ? (
              <a href="https://www.holandesnawar.com/formacion?utm_source=reto&utm_medium=escuela&utm_campaign=mijn-eerste-week" target="_blank" rel="noreferrer" className={`${BOTON_2} mt-3 w-full rounded-2xl py-4`}>Ver cómo es la formación</a>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  )
}
