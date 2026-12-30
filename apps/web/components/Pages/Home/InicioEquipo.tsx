'use client'
/**
 * La sala de profes (`/equipo`) con lo que va encima: una novedad sin leer y la
 * ventana de avisos. Es donde empieza el equipo al entrar; su «Inicio» es el
 * mismo que el de los alumnos (30/12/2026, home-client.tsx).
 */
import React from 'react'
import SalaProfes from '@components/Pages/Equipo/SalaProfes'
import VentanaAvisos from '@components/Objects/AvisosMovil/VentanaAvisos'
import SafeArea from '@components/Objects/StyledElements/Error/SafeArea'
import NovedadesEnInicio from '@components/Pages/Novedades/NovedadesEnInicio'

export default function InicioEquipo({ orgslug }: { orgslug: string }) {
  return (
    <>
      {/* Avisos en el móvil (30/11/2026): al equipo no le sale sola; con
          `?avisos=1` se ve la ventana que les sale a los alumnos. */}
      <SafeArea nombre="Avisos en el móvil" fallback={null}>
        <VentanaAvisos />
      </SafeArea>
      {/* Una novedad sin leer (04/12/2026, en pruebas). */}
      <SafeArea nombre="Novedades" fallback={null}>
        <NovedadesEnInicio orgslug={orgslug} franja />
      </SafeArea>
      <SalaProfes />
    </>
  )
}
