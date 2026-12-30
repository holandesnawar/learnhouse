/**
 * Lo que dice la voz de la casa (el reto de 7 días, 30/12/2026).
 *
 * La lista es FIJA a propósito: `/api/voz-casa?id=…` es público y solo dice lo que
 * está aquí, así nadie gasta la cuenta de ElevenLabs con otros textos.
 * Entre corchetes, indicaciones para el modelo eleven_v3 (susurro, pausa): con otro
 * modelo se quitan (`sinIndicaciones`). Cambiar un texto genera su audio otra vez.
 * Sin género para la persona («listo/lista» no).
 */
export const VOCES = {
  entra: '[whispers] Ssh… Pasa. [pause] Esta casa es tu vida aquí. Y casi todo está a oscuras. [pause] ¿Dónde te falta el holandés?',
  oficio: '[whispers] El trabajo. Tantas horas a media luz… [pause] ¿En qué trabajas?',
  'escena.trabajo': '[whispers] Es la hora de la pausa. Todos se ríen de algo. [pause] ¿Y tú, qué haces?',
  'escena.medico': '[whispers] Dicen tu nombre. Entras. Cierras la puerta. [pause] ¿Quién habla?',
  'escena.colegio': '[whispers] La puerta del colegio. Los demás padres hablan. [pause] ¿Qué haces tú?',
  'escena.familia': '[whispers] La mesa está puesta. Hablan todos a la vez. [pause] ¿Dónde estás tú?',
  'escena.dia': '[whispers] La caja. Gente detrás. Te preguntan algo… [pause] ¿Qué haces?',
  'escena.amigos': '[whispers] Una terraza. Seis personas. Alguien cuenta algo y todos se ríen. [pause] ¿Y tú?',
  'escena.tramites': '[whispers] Un sobre encima de la mesa. Lleva ahí varios días. [pause] ¿Qué haces con él?',
  decir: '[whispers] Si en ese momento pudieras decir una sola cosa… [pause] ¿cuál sería?',
  dicho: '[whispers] Repítela. [pause] Ya es tuya.',
  freno: '[whispers] Y cuando lo intentas… [pause] ¿qué te frena?',
  anos: '[whispers] ¿Cuánto tiempo llevas aquí? [pause] Mueve la rueda.',
  oido: '[whispers] Silencio. [pause] Escucha.',
  'oido.si': '[whispers] Lo has entendido. [pause] Sabes más de lo que crees.',
  'oido.no': '[whispers] Es normal. [pause] Nadie te lo había explicado en tu idioma.',
  ahora: '[whispers] Podrías seguir así un año más. [pause] ¿Por qué ahora?',
  hora: '[whispers] Diez minutos. Solo tuyos. [pause] ¿A qué hora?',
  pacto: '[whispers] Siete días. Diez minutos. [pause] Si vas en serio… mantén pulsado.',
  semana: '[whispers] Mira. [pause] Esto es lo que vas a aprender. Día a día.',
  datos: '[whispers] Es tu semana. Y es gratis. [pause] Dime dónde te la guardo.',
  frase: '[whispers] Ya estás dentro. [pause] Empecemos por ti. ¿De dónde vienes?',
  primera: '[whispers] Hoy se enciende la primera luz.',
  otra: '[whispers] Una luz más. [pause] Mañana, otra.',
  fin: '[whispers] Siete luces. [pause] Mira tu casa.',
} as const

export type IdVoz = keyof typeof VOCES

/** Las que se pueden elegir mientras se prueba. La 1 es la de serie. */
export const VOCES_POSIBLES = [
  { id: 'pFZP5JQG7iQjIQuC4Bku', nombre: 'Lily' },
  { id: 'EXAVITQu4vr4xnSDxMaL', nombre: 'Sarah' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', nombre: 'George' },
] as const

export function sinIndicaciones(t: string): string {
  return t.replace(/\[pause\]/g, '…').replace(/\[[^\]]*\]/g, '').replace(/([.?!…])\s*…/g, '$1').replace(/\s+/g, ' ').trim()
}
