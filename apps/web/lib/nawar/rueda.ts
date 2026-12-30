/** La rueda de temas: el lunes de cada semana, saltándose las de vacaciones. */
import { lunesDe, sumar } from '@/lib/nawar/planificador'

export function semanasDeLaRueda(inicio: string, cuantas: number, vacaciones: string[] = []): string[] {
  const salida: string[] = []
  let lunes = lunesDe(inicio)
  // Tope por si las vacaciones cubrieran el año entero.
  for (let i = 0; salida.length < cuantas && i < cuantas + 60; i++) {
    if (!vacaciones.includes(lunes)) salida.push(lunes)
    lunes = sumar(lunes, 7)
  }
  return salida
}
