'use client'
/** La página «Tareas» en Panel → Alumnos (24/12/2026), con la ficha del alumno a mano. */
import React, { useState } from 'react'
import dynamic from 'next/dynamic'
import PaginaTareas from '@components/Pages/Tareas/PaginaTareas'

const FichaDeAlumno = dynamic(() => import('./Ficha').then((m) => m.FichaDeAlumno), { ssr: false })

export default function TareasSemanaPanel() {
  const [ficha, setFicha] = useState<{ id: number; nombre: string } | null>(null)
  return (
    <>
      <PaginaTareas onAlumno={(id, nombre) => setFicha({ id, nombre })} />
      {ficha ? <FichaDeAlumno userId={ficha.id} nombre={ficha.nombre} onClose={() => setFicha(null)} /> : null}
    </>
  )
}
