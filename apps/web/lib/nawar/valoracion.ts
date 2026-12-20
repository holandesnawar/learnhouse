/**
 * Cuándo pedir que valoren la app en la App Store (20/12/2026). Solo en buenos
 * momentos (insignia de un módulo, lección entera), cuando la persona ya ha
 * usado la app varios días, y como mucho una vez cada 60 días en ese móvil.
 * Apple, además, la enseña como mucho 3 veces al año. Puro, con test.
 */
export interface EstadoValoracion {
  dias: string[]
  ultima: string
}

export const DIAS_MINIMOS = 5
export const ESPERA_DIAS = 60

export function leerEstado(crudo: string | null): EstadoValoracion {
  try {
    const d = JSON.parse(crudo || '{}')
    return {
      dias: Array.isArray(d.dias) ? d.dias.filter((x: unknown) => typeof x === 'string').slice(-30) : [],
      ultima: typeof d.ultima === 'string' ? d.ultima : '',
    }
  } catch {
    return { dias: [], ultima: '' }
  }
}

export function apuntarDia(e: EstadoValoracion, hoy: string): EstadoValoracion {
  return e.dias.includes(hoy) ? e : { ...e, dias: [...e.dias, hoy].slice(-30) }
}

export function tocaPedir(e: EstadoValoracion, hoy: string): boolean {
  if (e.dias.length < DIAS_MINIMOS) return false
  if (!e.ultima) return true
  const dias = (new Date(`${hoy}T12:00:00`).getTime() - new Date(`${e.ultima}T12:00:00`).getTime()) / 86_400_000
  return dias >= ESPERA_DIAS
}

/** ¿La versión de la app (1.2, 1.10…) es más vieja que la mínima? */
export function versionVieja(actual: string, minima: string): boolean {
  if (!actual || !minima) return false
  const a = actual.split('.').map((x) => parseInt(x, 10) || 0)
  const m = minima.split('.').map((x) => parseInt(x, 10) || 0)
  for (let i = 0; i < Math.max(a.length, m.length); i++) {
    const x = a[i] || 0
    const y = m[i] || 0
    if (x !== y) return x < y
  }
  return false
}
