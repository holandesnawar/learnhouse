/**
 * Confirmar la llamada (24/12/2026): el día y la hora para la persona, y a
 * quién se le ha pasado el plazo sin confirmar. Funciones puras, con test.
 */

const NL = 'Europe/Amsterdam'

/** «jueves, 14 de enero» y «18:00» en la hora de quien mira. `otraZona`: no
 *  tiene la misma hora que Países Bajos (hay que decirlo). */
export function diaYHoraPara(iso: string, zona?: string): { dia: string; hora: string; otraZona: boolean } | null {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const suya = zona || Intl.DateTimeFormat().resolvedOptions().timeZone || NL
  const hora = (z: string) => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: z })
  return {
    dia: d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: suya }).replace(',', ''),
    hora: hora(suya),
    otraZona: hora(suya) !== hora(NL),
  }
}

/** Las llamadas que vienen y que nadie ha confirmado a tiempo: la más próxima arriba. */
export function plazoPasado<T extends { inicio: string; estado: string; resultado?: unknown; confirmada?: unknown; confirmar_antes?: string }>(
  citas: T[],
  ahora: Date = new Date()
): T[] {
  return (citas || [])
    .filter((c) => {
      if (c.estado !== 'activa' || c.resultado || c.confirmada || !c.confirmar_antes) return false
      return new Date(c.inicio).getTime() > ahora.getTime() && new Date(c.confirmar_antes).getTime() <= ahora.getTime()
    })
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
}

/** Lo que lee la persona en el correo de Calendly si se cancela por no confirmar. */
export const MENSAJE_SIN_CONFIRMAR =
  'No hemos recibido tu confirmación, así que hemos dejado libre este hueco. Si quieres otra hora, contesta a nuestro WhatsApp y la buscamos.'
