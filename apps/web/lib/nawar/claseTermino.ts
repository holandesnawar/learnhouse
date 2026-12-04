/** Con la hora de la clase («19:00», «de 19:00 a 20:00») y la hora de ahora
 *  («21:05»), si la clase de hoy ya ha terminado: 2 horas después de empezar.
 *  Sin hora conocida, no: sale el día entero. */
export function yaTermino(horario: string, ahora: string): boolean {
  const m = horario.match(/(\d{1,2})[:.h](\d{2})/)
  if (!m) return false
  const empieza = Number(m[1]) * 60 + Number(m[2])
  const [h, mi] = ahora.split(':').map(Number)
  return h * 60 + mi >= empieza + 120
}
