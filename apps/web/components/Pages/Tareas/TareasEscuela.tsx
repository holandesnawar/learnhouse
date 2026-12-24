'use client'
/** La página «Tareas» en la escuela (`/equipo/tareas`), para los profes y el
 *  monitor, que no entran al panel. Con la rúbrica apagada, solo administradores. */
import React from 'react'
import PaginaTareas from './PaginaTareas'

export default function TareasEscuela() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-9 sm:py-8">
      <h1 className="text-[26px] font-bold tracking-tight text-[#0B1020] sm:text-[30px]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
        Tareas de los alumnos
      </h1>
      <p className="mb-5 mt-1 text-[15px] text-[#4B5565]">La tarea de cada semana, lo que hay por corregir y cómo va cada alumno en los 12 estándares A1.</p>
      <PaginaTareas />
    </div>
  )
}
