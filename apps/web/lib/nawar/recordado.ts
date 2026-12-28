'use client'
/**
 * Lo último que enseñó una pantalla (28/12/2026). Usuario: «como 3 segundos entre
 * cada página». Al volver a una página del Panel se enseña al momento lo que ya
 * se vio y, mientras, la pantalla pide lo nuevo como siempre y lo cambia.
 *
 * Se usa en lugar de `useState` para la lista principal de una pantalla:
 *   const [datos, setDatos] = useRecordado<Tablero | null>('tablero', null)
 *
 * Vive en la memoria de la pestaña (recargar la vacía) y por cuenta: la clave
 * lleva quién ha entrado. Si lo que se pide depende de algo (un mes, un filtro),
 * eso tiene que ir en la clave, o saldría lo de otro. La clave no puede cambiar
 * con la pantalla abierta.
 */
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'

const memoria = new Map<string, unknown>()

export function useRecordado<T>(clave: string, inicial: T): [T, Dispatch<SetStateAction<T>>] {
  const quien = (useLHSession() as any)?.data?.user?.id
  const k = `${quien}·${clave}`
  const [valor, setValor] = useState<T>(() => (quien && memoria.has(k) ? (memoria.get(k) as T) : inicial))
  useEffect(() => {
    if (quien) memoria.set(k, valor)
  }, [quien, k, valor])
  return [valor, setValor]
}
