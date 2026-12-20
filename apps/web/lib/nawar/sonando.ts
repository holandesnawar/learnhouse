'use client'
import { useEffect, useState } from 'react'

/**
 * ¿Está sonando algo? (20/12/2026). Un solo sitio para TODO el audio de la
 * escuela: el repaso y «Dilo tú» (`DiloTu.tsx`) y las lecciones
 * (`speakDutch` en `LessonViewer.tsx`). Lo escuchan los iconos con
 * `useSonando()` y, en la app, la pastilla «Sonando» (`IndicadorSonando`).
 *
 * `quien` guarda cómo parar lo que suena: la pastilla lo usa para «parar».
 */
let suena = false
let pararLoQueSuena: (() => void) | null = null
const escuchas = new Set<(v: boolean) => void>()

export function ponerSuena(v: boolean, parar?: () => void) {
  if (v && parar) pararLoQueSuena = parar
  if (!v) pararLoQueSuena = null
  if (suena === v) return
  suena = v
  escuchas.forEach((f) => f(v))
}

export function estaSonando(): boolean {
  return suena
}

/** Para lo que esté sonando, venga de donde venga. */
export function pararSonido() {
  const p = pararLoQueSuena
  pararLoQueSuena = null
  try {
    p?.()
  } catch {}
  ponerSuena(false)
}

export function useSonando() {
  const [v, setV] = useState(suena)
  useEffect(() => {
    escuchas.add(setV)
    setV(suena)
    return () => {
      escuchas.delete(setV)
    }
  }, [])
  return v
}
