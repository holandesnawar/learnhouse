'use client'
/**
 * La foto de cada persona del equipo en los Tableros (08/12/2026). Antes solo
 * salían iniciales («TN»): los Tableros pintaban el nombre sin mirar la foto
 * que ya traía la lista del equipo. Quien pinta la pantalla pone la lista con
 * <FotosEquipo.Provider value={miembros}> y cada cara usa <FotoPersona>.
 */
import React, { createContext, useContext } from 'react'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { mediaSrc } from '@services/messages/direct'
import type { Miembro } from '@services/produccion/produccion'

export const FotosEquipo = createContext<Miembro[]>([])

export default function FotoPersona({ id, nombre, size }: { id?: number | null; nombre: string; size: number }) {
  const miembros = useContext(FotosEquipo)
  const m = (id ? miembros.find((x) => x.id === id) : undefined) || miembros.find((x) => x.nombre === nombre)
  return <AvatarPersona nombre={nombre} src={m?.avatar ? mediaSrc(m.avatar) : null} size={size} />
}
