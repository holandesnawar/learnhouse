/**
 * Cuándo sale la ventana «¿Te avisamos en el móvil?» del Inicio (30/11/2026).
 *
 * Usuario: «que les salga una vez entren y luego cada cuánto?». Decidido:
 * como mucho TRES veces en ese móvil: al entrar, a los 3 días y a la semana.
 * Cada vez que sale cuenta, la cierre como la cierre; después ya no vuelve
 * y se activa desde Mi cuenta. Si los activa, no vuelve nunca (ya no le toca).
 *
 * Se guarda en el navegador de ese móvil (`nawar.avisos.ventana`), que es
 * donde viven los avisos. En el iPhone, la escuela instalada en la pantalla
 * de inicio tiene su propio almacén: ahí la ventana vuelve a salir, justo
 * para el paso 2 (activarlos), que es lo que se quiere.
 *
 * 01/12/2026, usuario: «mejor que les salga el segundo día, el primero ya
 * tienen bastante». La primera vez que la escuela ve a ese alumno en ese móvil
 * apunta el momento (`primera`) y la ventana no sale hasta pasadas
 * `ESPERA_PRIMERA_HORAS` y vuelve a entrar. Luego, como antes: a los 3 días y a la semana.
 */
export const CLAVE_VENTANA = 'nawar.avisos.ventana'
export const MAX_VECES = 3
const DIA = 24 * 3600 * 1000
/** Días hasta la siguiente vez, tras la 1.ª y la 2.ª. */
export const ESPERAS_DIAS = [3, 7]
/** La primera vez, cuando vuelve a entrar pasadas unas horas (01/12/2026: «cuando
 *  pasen algunas horas y entre de nuevo, o un día»). El primer día ya tiene la
 *  ventana de «Tu plan». */
export const ESPERA_PRIMERA_HORAS = 6

export type EstadoVentana = { veces: number; siguiente: number; primera?: number }

export function leerEstado(texto: string | null | undefined): EstadoVentana {
  try {
    const v = JSON.parse(texto || '')
    const veces = Number(v?.veces) || 0
    const siguiente = Number(v?.siguiente) || 0
    const primera = Number(v?.primera) || 0
    return { veces: Math.max(0, veces), siguiente: Math.max(0, siguiente), ...(primera > 0 ? { primera } : {}) }
  } catch {
    return { veces: 0, siguiente: 0 }
  }
}

/** La primera vez que se le ve en este móvil se apunta; nada más. */
export function conPrimera(e: EstadoVentana, ahora: number): EstadoVentana {
  return e.primera ? e : { ...e, primera: ahora }
}

export function tocaVentana(e: EstadoVentana, ahora: number): boolean {
  if (!e.primera || ahora - e.primera < ESPERA_PRIMERA_HORAS * 3600 * 1000) return false
  return e.veces < MAX_VECES && ahora >= e.siguiente
}

/** Lo que se guarda al enseñarla: una vez más y cuándo puede volver. */
export function trasEnsenarla(e: EstadoVentana, ahora: number): EstadoVentana {
  const veces = e.veces + 1
  const dias = ESPERAS_DIAS[Math.min(veces - 1, ESPERAS_DIAS.length - 1)]
  return { ...e, veces, siguiente: ahora + dias * DIA }
}
