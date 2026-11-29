'use client'
/**
 * El Inicio del equipo (rediseño, rama diseno): los profes, monitores y
 * administradores no ven el Inicio del alumno sino la sala de profes
 * (08/11/2026): lo que toca hoy, las tareas del equipo, las clases, el
 * archivo y el manual. Ver components/Pages/Equipo/SalaProfes.tsx.
 */
import React from 'react'
import SalaProfes from '@components/Pages/Equipo/SalaProfes'
import TarjetaAvisos from '@components/Objects/AvisosMovil/TarjetaAvisos'
import SafeArea from '@components/Objects/StyledElements/Error/SafeArea'

export default function InicioEquipo(_: { orgslug: string }) {
  return (
    <>
      {/* Avisos en el móvil (29/11/2026): mientras están en pruebas, el
          administrador ve aquí la misma tarjeta que verán los alumnos. */}
      <SafeArea nombre="Avisos en el móvil" fallback={null}>
        <div className="mx-auto max-w-[1040px] px-4 pt-4 sm:px-6">
          <TarjetaAvisos />
        </div>
      </SafeArea>
      <SalaProfes />
    </>
  )
}
