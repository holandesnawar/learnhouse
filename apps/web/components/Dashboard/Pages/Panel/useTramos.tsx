'use client'
/**
 * Una lista larga, por tramos (25/12/2026): enseña los primeros y «Ver más».
 * Con cien alumnos, Progreso o Clientes medían doce pantallas de móvil.
 * `clave` = los filtros puestos: al cambiarlos se vuelve al principio.
 */
import React, { useEffect, useState } from 'react'
import { BOTON } from './ui'

export function useTramos<T>(lista: T[], clave = '', tramo = 30) {
  const [n, setN] = useState(tramo)
  useEffect(() => setN(tramo), [clave, tramo])
  const faltan = Math.max(0, lista.length - n)
  return {
    visibles: faltan ? lista.slice(0, n) : lista,
    verMas: faltan ? (
      <div className="flex flex-wrap items-center justify-center gap-3 py-4 text-[13px] text-[#6B7384]">
        <button type="button" onClick={() => setN(n + tramo)} className={BOTON}>
          Ver {Math.min(tramo, faltan)} más
        </button>
        <span className="tabular-nums">
          {n} de {lista.length}
        </span>
      </div>
    ) : null,
  }
}

/** Lo mismo como pieza, para donde la lista se calcula después de un `return`. */
export function EnTramos<T>({ lista, clave, tramo, children }: { lista: T[]; clave?: string; tramo?: number; children: (visibles: T[]) => React.ReactNode }) {
  const t = useTramos(lista, clave, tramo)
  return (
    <>
      {children(t.visibles)}
      {t.verMas}
    </>
  )
}
