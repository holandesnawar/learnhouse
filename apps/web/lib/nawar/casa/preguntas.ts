/**
 * Lo que se pregunta en la casa (30/12/2026). Sale de escuchar las llamadas de
 * venta: casi todos dicen «entiendo, pero no me sale contestar», hablan de
 * vergüenza y de no querer depender de nadie. Cada respuesta cambia algo de su
 * semana (`reto.armar`, en la API) o le sirve al equipo para la llamada.
 *
 * ⚠️ Títulos en UNA línea: 29 letras como mucho. No se pregunta por dinero, salud
 * ni papeles. En `OIDO`, la buena es la primera y la pantalla baraja.
 */
import type { Cuarto } from './escena'

export type Motivo = 'trabajo' | 'medico' | 'colegio' | 'familia' | 'dia' | 'amigos' | 'tramites'

export const LUGARES: { id: Motivo; nombre: string; cuarto: Cuarto }[] = [
  { id: 'trabajo', nombre: 'En el trabajo', cuarto: 'trabajo' },
  { id: 'medico', nombre: 'En el médico', cuarto: 'medico' },
  { id: 'familia', nombre: 'Con la familia', cuarto: 'familia' },
  { id: 'amigos', nombre: 'Con la gente', cuarto: 'amigos' },
  { id: 'colegio', nombre: 'En el colegio', cuarto: 'colegio' },
  { id: 'dia', nombre: 'En la calle', cuarto: 'super' },
  { id: 'tramites', nombre: 'Con las cartas y los papeles', cuarto: 'cartas' },
]

export const OFICIOS: [string, string][] = [
  ['schoonmaak', 'Limpieza'],
  ['horeca', 'Hostelería'],
  ['magazijn', 'Almacén o reparto'],
  ['zorg', 'Cuidados o sanidad'],
  ['bouw', 'Construcción'],
  ['winkel', 'Tienda'],
  ['kantoor', 'Oficina'],
  ['it', 'Informática'],
  ['zoek', 'Busco trabajo'],
  ['anders', 'Otra cosa'],
]
/** Los que solo salen al completar sus datos dentro. */
export const OFICIOS_DE_MAS: [string, string][] = [
  ['studie', 'Estudio'],
  ['thuis', 'Cuido de mi familia'],
]

export const ESCENA: Record<Motivo, { t: string; sub: string; ops: string[] }> = {
  trabajo: { t: 'En la pausa, ¿qué haces?', sub: 'Se ríen de algo y tú no lo has pillado.', ops: ['Me río también, sin entender', 'Miro el móvil', 'Les hablo en inglés', 'Me voy a tomar el café aparte'] },
  medico: { t: 'En la consulta, ¿quién habla?', sub: 'Te toca explicar qué te pasa.', ops: ['Mi pareja o un amigo', 'Mis hijos', 'Yo, en inglés o con el traductor', 'Nadie: si puedo, no voy'] },
  colegio: { t: 'En el cole, ¿qué haces?', sub: 'Los otros padres hablan en la puerta.', ops: ['Sonrío y espero aparte', 'Dejo que hable mi pareja', 'Pregunto en inglés', 'Llego justo para no hablar'] },
  familia: { t: 'En la cena, ¿dónde estás?', sub: 'Hablan todos a la vez y muy rápido.', ops: ['Sonriendo, sin entender', 'Esperando a que me traduzcan', 'Hablando en inglés', 'En la cocina, recogiendo'] },
  dia: { t: 'En la caja, ¿qué haces?', sub: 'Te preguntan algo y hay gente detrás.', ops: ['Digo que sí a todo', 'Me paso al inglés', 'Me quedo en blanco', 'Voy a la caja automática'] },
  amigos: { t: 'En la mesa, ¿qué te pasa?', sub: 'Quedas con holandeses. Sois seis.', ops: ['Acaban hablándome en inglés', 'En grupo me pierdo', 'Pongo una excusa y no voy', 'Aún no conozco a nadie'] },
  tramites: { t: 'Llega una carta. ¿Qué haces?', sub: 'Es del ayuntamiento y tiene dos páginas.', ops: ['Le hago una foto al traductor', 'Se la doy a alguien', 'La dejo para otro día', 'Me preocupo y no duermo'] },
}

export const FRENOS: [string, string][] = [
  ['blanco', 'Entiendo, pero no me sale contestar'],
  ['rapido', 'Hablan rápido y voy adivinando'],
  ['verguenza', 'Me da vergüenza decirlo mal'],
  ['ingles', 'Me cambian al inglés'],
]

export const OIDO: Record<Motivo, { nl: string; ops: [string, string, string] }> = {
  trabajo: { nl: 'Kun je me even helpen?', ops: ['¿Me ayudas un momento?', '¿Has terminado ya?', '¿Vienes mañana?'] },
  medico: { nl: 'Wat zijn uw klachten?', ops: ['¿Qué síntomas tiene?', '¿Cuándo es su cita?', '¿Cómo se apellida?'] },
  colegio: { nl: 'Komt hij morgen weer naar school?', ops: ['¿Vuelve mañana al colegio?', '¿Ha hecho los deberes?', '¿A qué hora sale?'] },
  familia: { nl: 'Wil je nog wat?', ops: ['¿Quieres un poco más?', '¿Nos vamos ya?', '¿Qué te pasa?'] },
  dia: { nl: 'Wilt u het bonnetje?', ops: ['¿Quiere el tique?', '¿Quiere una bolsa?', '¿Paga con tarjeta?'] },
  amigos: { nl: 'Ga je mee?', ops: ['¿Te vienes?', '¿Vives por aquí?', '¿Qué tal estás?'] },
  tramites: { nl: 'U moet nog vijftig euro betalen.', ops: ['Le quedan cincuenta euros por pagar', 'Le devolvemos cincuenta euros', 'Tiene cita el día quince'] },
}

export const AHORAS = ['No quiero depender de nadie más', 'Quiero un trabajo mejor', 'He decidido quedarme', 'Ha pasado algo y no quiero repetirlo']

/** Lo que dice la rueda de los años. */
export function notaAnos(a: number): string {
  return a ? `Unos ${(a * 365).toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)} días oyéndolo.` : 'Buen momento para empezar bien.'
}
export const HORAS = Array.from({ length: 18 }, (_, i) => i + 6)
export function notaHora(h: number): string {
  if (h < 9) return 'Antes de que empiece todo.'
  if (h < 12) return 'Con el segundo café.'
  if (h < 15) return 'En la pausa.'
  if (h < 19) return 'Al salir del trabajo.'
  if (h < 22) return 'Después de cenar.'
  return 'Con la casa en silencio.'
}
/** Luz del día sobre la casa: color y cuánta. */
export function luzDeHora(h: number): [string, number] {
  if (h < 8) return ['#f0a070', 0.16]
  if (h < 17) return ['#8fb4e8', 0.3]
  if (h < 20) return ['#e8895a', 0.2]
  return ['#0b1230', 0]
}

/** Un orden distinto para cada persona, pero que no baila al repintar. Pura. */
export function barajadas(ops: readonly string[], semilla: string): string[] {
  let h = 7
  for (const c of semilla) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const l = [...ops]
  for (let i = l.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0
    const j = h % (i + 1)
    ;[l[i], l[j]] = [l[j], l[i]]
  }
  return l
}
