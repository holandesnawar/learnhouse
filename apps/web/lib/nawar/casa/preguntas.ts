/**
 * Lo que se pregunta en la casa (30/12/2026). Cada pregunta nos da UN dato del
 * lead, sin que parezca una encuesta. Dos reglas (usuario: «en todas partes le hace
 * falta, y así no segmentamos»):
 *
 * 1. Se empieza por HECHOS que solo pueden ser uno: qué le trajo, cuánto lleva, a
 *    qué se dedica.
 * 2. Lo que duele se pregunta por LA ÚLTIMA VEZ, que fue en un solo sitio, no por
 *    «dónde te hace falta».
 *
 * Y cada pantalla usa lo que acaba de contestar (`eco`, `retrato`, y la voz por su
 * respuesta): tiene que notar que se le escucha.
 *
 *   trajo → si vive aquí y por qué se queda · años → cuánto lleva con el problema
 *   oficio → su sector y sus frases · lugar + escena → dónde duele y qué le frena
 *   probado → si ya ha pagado por aprender · oído → su nivel · ahora → la prisa
 *
 * ⚠️ Títulos en UNA línea: 29 letras como mucho. No se pregunta por dinero, salud
 * ni papeles. Sin género («callado» no). En `OIDO`, la buena es la primera y la
 * pantalla baraja. Los ids de TRAJO, PROBADO y AHORAS son los de `reto.py`.
 */
import type { Cuarto } from './escena'

export type Motivo = 'trabajo' | 'medico' | 'colegio' | 'familia' | 'dia' | 'amigos' | 'tramites'
type Dichas = { trajo: string; anos: number; motivo: string; escena: string; probado: string }

export const TRAJO: [string, string][] = [
  ['amor', 'El amor'],
  ['trabajo', 'El trabajo'],
  ['familia', 'Mi familia'],
  ['cero', 'Empezar de cero'],
  ['estudios', 'Los estudios'],
  ['fuera', 'Aún no me he mudado'],
]

/** El tercero, como se dice en mitad de una frase. */
export const LUGARES: { id: Motivo; nombre: string; cuarto: Cuarto; en: string }[] = [
  { id: 'trabajo', nombre: 'En el trabajo', cuarto: 'trabajo', en: 'en el trabajo' },
  { id: 'medico', nombre: 'En el médico', cuarto: 'medico', en: 'en el médico' },
  { id: 'familia', nombre: 'Con la familia', cuarto: 'familia', en: 'con la familia' },
  { id: 'amigos', nombre: 'Con amigos', cuarto: 'amigos', en: 'con amigos' },
  { id: 'colegio', nombre: 'En el colegio', cuarto: 'colegio', en: 'en el colegio' },
  { id: 'dia', nombre: 'En una tienda', cuarto: 'super', en: 'en una tienda' },
  { id: 'tramites', nombre: 'Con una carta o un trámite', cuarto: 'cartas', en: 'con una carta' },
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
  ['studie', 'Estudio'],
  ['thuis', 'Cuido de mi familia'],
  ['anders', 'Otra cosa'],
]

/** Qué hizo esa vez: lo que elige, qué le frena (`reto.BLOQUEOS`) y cómo se lo decimos después. */
type Hizo = [texto: string, freno: string, tu: string]
const INGLES: Hizo = ['Me pasé al inglés', 'ingles', 'acabaste en inglés']
const BLANCO: Hizo = ['Me quedé en blanco', 'blanco', 'te quedaste en blanco']
const SONREI: Hizo = ['Sonreí sin haber entendido', 'rapido', 'sonreíste sin entender']
const OTRO: Hizo = ['Habló otra persona por mí', 'verguenza', 'habló otra persona por ti']
export const ESCENA: Record<Motivo, { sub: string; ops: Hizo[] }> = {
  trabajo: { sub: 'En el trabajo, con todos delante.', ops: [['Me reí sin haber entendido', 'rapido', 'te reíste sin entender'], INGLES, BLANCO, OTRO] },
  medico: { sub: 'En la consulta, explicando qué te pasaba.', ops: [OTRO, INGLES, BLANCO, ['Dije que sí sin entender', 'rapido', 'dijiste que sí sin entender']] },
  colegio: { sub: 'En el cole, con otros padres o la profe.', ops: [SONREI, OTRO, INGLES, BLANCO] },
  familia: { sub: 'En la mesa, con todos hablando a la vez.', ops: [SONREI, ['Me lo tuvieron que traducir', 'verguenza', 'te lo tuvieron que traducir'], INGLES, BLANCO] },
  dia: { sub: 'En la tienda, con gente esperando detrás.', ops: [['Dije que sí a todo', 'rapido', 'dijiste que sí a todo'], INGLES, BLANCO, ['Me fui sin contestar', 'verguenza', 'te fuiste sin contestar']] },
  amigos: { sub: 'En el grupo, cuando todos se rieron.', ops: [['Me reí sin haber entendido', 'rapido', 'te reíste sin entender'], ['Acabamos en inglés', 'ingles', 'acabasteis en inglés'], BLANCO, ['No abrí la boca', 'verguenza', 'no abriste la boca']] },
  tramites: { sub: 'Con el papel delante y sin entenderlo.', ops: [['Usé el traductor del móvil', 'rapido', 'tiraste del traductor'], ['Se lo di a otra persona', 'verguenza', 'se lo diste a otra persona'], ['Llamé y acabé en inglés', 'ingles', 'acabaste en inglés'], ['Lo dejé para otro día', 'blanco', 'lo dejaste para otro día']] },
}
/** Quien aún no se ha mudado no tiene «última vez»: qué le da más respeto. */
export const RESPETO: Hizo[] = [
  ['Quedarme en blanco', 'blanco', ''],
  ['Que me hablen muy rápido', 'rapido', ''],
  ['Hablar mal y que se rían', 'verguenza', ''],
  ['Acabar siempre en inglés', 'ingles', ''],
]

/** Lo último que probó, y lo que se le contesta. */
export const PROBADO: [string, string, string][] = [
  ['app', 'Una app', 'Con una app aprendes palabras, no a contestar.'],
  ['curso', 'Un curso en grupo', 'Mucha regla y poco hablar, ¿verdad?'],
  ['particular', 'Clases particulares', 'Con el profe te sale. En la calle, menos.'],
  ['videos', 'Vídeos por mi cuenta', 'Viendo vídeos entiendes, pero no hablas.'],
  ['oido', 'Aprender de oído', 'De oído se te queda más de lo que crees.'],
  ['nada', 'Todavía nada', 'Mejor: empiezas desde el principio.'],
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

export const AHORAS: [string, string][] = [
  ['depender', 'No quiero depender de nadie'],
  ['trabajo', 'Quiero un trabajo mejor'],
  ['quedo', 'Me quedo a vivir aquí'],
  ['fecha', 'Tengo una fecha por delante'],
  ['curiosidad', 'Por curiosidad'],
]
export const AHORAS_FUERA: [string, string][] = [
  ['fecha', 'Ya tengo fecha para mudarme'],
  ['trabajo', 'Quiero llegar con trabajo'],
  ['depender', 'No quiero depender de nadie'],
  ['curiosidad', 'Por curiosidad'],
]

const cuantos = (a: number) => (a < 1 ? 'menos de un año' : a === 1 ? 'un año' : `${a} años`)
const POR: Record<string, string> = { amor: 'Viniste por amor.', trabajo: 'Viniste por trabajo.', familia: 'Viniste por tu familia.', cero: 'Viniste a empezar de cero.', estudios: 'Viniste a estudiar.' }

/** La cuenta debajo de la rueda. Pura. */
export const cuenta = (a: number) => (a < 1 ? 'Buen momento para empezar bien.' : `Son ${a * 12} meses con el holandés alrededor.`)

/** Lo que se le devuelve de la pregunta anterior, debajo del título. Pura. */
export function eco(paso: string, r: Dichas): string {
  const fuera = r.trajo === 'fuera'
  if (paso === 'anos') return POR[r.trajo] || ''
  if (paso === 'oficio') return fuera ? 'Así llegas con algo aprendido.' : `Llevas ${cuantos(r.anos)} aquí.`
  if (paso === 'lugar') return fuera ? 'En cuanto te mudes.' : 'Te hablaron y no supiste contestar.'
  if (paso === 'escena') return fuera ? 'Cuando te imaginas hablando.' : ESCENA[r.motivo as Motivo]?.sub || ''
  if (paso === 'decir') return 'Elige una y te la llevas en holandés.'
  if (paso === 'probado') return 'Lo último, aunque lo dejaras.'
  if (paso === 'oido') return PROBADO.find((x) => x[0] === r.probado)?.[2] || ''
  return ''
}

/** Antes de comprometerse, su historia en dos frases. Pura. */
export function retrato(r: Dichas): string {
  if (r.trajo === 'fuera') return 'Aún no te has mudado. En siete días ya tienes tus primeras frases.'
  const en = LUGARES.find((x) => x.id === r.motivo)?.en
  const tu = ESCENA[r.motivo as Motivo]?.ops.find((x) => x[0] === r.escena)?.[2]
  return `Llevas ${cuantos(r.anos)} aquí${en && tu ? ` y la última vez, ${en}, ${tu}` : ''}. En siete días, contestas tú.`
}

/** Lo que dice la rueda de los años. */
export function notaAnos(a: number): string {
  return a ? `Unos ${(a * 365).toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)} días oyéndolo.` : 'Buen momento para empezar bien.'
}
export const HORAS = Array.from({ length: 18 }, (_, i) => i + 6)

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
