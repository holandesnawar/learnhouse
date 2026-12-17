/** Si el acceso del alumno está en pausa por una cuota sin pagar.
 *  De dónde sale: apps/api/src/services/payments/pausa.py (la regla de los
 *  plazos sin pagar, que nace APAGADA: entonces contesta siempre «no»). */
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'
import { esCursoEnDirecto } from '@/lib/nawar/cursos'

export interface Acceso {
  pausado: boolean
  /** Parado a mano por el equipo desde la ficha (17/12/2026): no es una cuota. */
  cerrado?: boolean
  /** AAAA-MM-DD: desde cuándo está en pausa. */
  desde?: string
  debe_cents?: number
  moneda?: string
  numero?: number
  cuotas?: number
  /** La página de Stripe de esa factura, para pagarla. */
  pagar_url?: string
  /** La pausa de la formación (03/12/2026, pausa_formacion.py): activa o
   *  programada. Mientras está activa, las clases en directo se cierran. */
  formacion_pausa?: FormacionPausa
}

export interface FormacionPausa {
  estado: 'activa' | 'programada'
  desde: string
  hasta: string
  dias: number
  /** El WhatsApp de la escuela, solo cifras con prefijo («31612345678»). */
  whatsapp: string
}

export async function getAcceso(token: string): Promise<Acceso> {
  try {
    const r = await fetch(`${getAPIUrl()}student/acceso`, RequestBodyWithAuthHeader('GET', null, null, token))
    if (!r.ok) return { pausado: false }
    return (await r.json()) as Acceso
  } catch {
    // Ante cualquier fallo, como si no hubiera pausa: el servidor manda igual.
    return { pausado: false }
  }
}

/** «Ya he pagado»: la escuela le pregunta a Stripe por su plan. */
export async function comprobarMiPago(token: string): Promise<{ ok: boolean; acceso?: Acceso; error?: string }> {
  try {
    const r = await fetch(`${getAPIUrl()}student/acceso/comprobar`, RequestBodyWithAuthHeader('POST', null, null, token))
    const d = await r.json().catch(() => ({}))
    if (!r.ok) return { ok: false, error: typeof d?.detail === 'string' ? d.detail : 'No hemos podido comprobarlo ahora mismo.' }
    return { ok: true, acceso: d as Acceso }
  } catch {
    return { ok: false, error: 'No se ha podido conectar. Prueba en unos minutos.' }
  }
}

/** Rutas que quedan en pausa: la formación y las clases. Lo demás (Inicio,
 *  comunidad, mensajes, consultas, recursos, cuenta) se sigue abriendo. */
const EN_PAUSA = ['course', 'leccion', 'ejercicios', 'clases', 'sala', 'presentacion', 'tarea', 'mis-notas']

export function rutaEnPausa(partes: string[]): boolean {
  return partes.some((p) => EN_PAUSA.includes(p))
}

export function eurosDe(cents: number | undefined): string {
  const n = (cents || 0) / 100
  return `${n.toLocaleString('es-ES', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}\u00a0€`
}

/** ¿Esta ruta es de una clase en directo? (la sala, una grabación, «Mis
 *  clases», una presentación o tarea de la semana, o la página de un curso que
 *  es clase en directo). Con la formación en pausa, ahí sale el aviso. */
export function rutaDeClaseEnDirecto(partes: string[], config: any): boolean {
  if (partes.some((p) => ['sala', 'grabacion', 'clases', 'presentacion', 'tarea'].includes(p))) return true
  const i = partes.indexOf('course')
  return i >= 0 && !!partes[i + 1] && esCursoEnDirecto(partes[i + 1], config)
}
