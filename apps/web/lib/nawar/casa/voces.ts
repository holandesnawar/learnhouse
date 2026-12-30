/**
 * Lo que dice la voz de la casa (el reto de 7 días, 30/12/2026).
 *
 * La lista es FIJA a propósito: `/api/voz-casa?id=…` es público y solo dice lo que
 * está aquí, así nadie gasta la cuenta de ElevenLabs con otros textos.
 * ⚠️ Voz NORMAL y ágil, como quien te habla en una mesa: frases cortas, sin susurros,
 * sin puntos suspensivos ni indicaciones entre corchetes («voz normal, sin silencios
 * ni tensión, no de película de miedo»). Cambiar un texto genera su audio otra vez
 * (y hay que subir `t=` en `sonido.ts`: el navegador guarda el de antes un día).
 * Sin género para la persona («listo/lista» no).
 */
export const VOCES = {
  entra: 'Hola, pasa. Esta casa es tu día a día aquí. Dime, ¿dónde te hace más falta el holandés?',
  oficio: 'Vale, el trabajo. ¿Y en qué trabajas?',
  'escena.trabajo': 'Es la hora de la pausa y todos se ríen de algo. ¿Tú qué haces?',
  'escena.medico': 'Te llaman, entras a la consulta. ¿Quién habla?',
  'escena.colegio': 'Estás en la puerta del cole y los demás padres están hablando. ¿Tú qué haces?',
  'escena.familia': 'Estáis cenando y hablan todos a la vez. ¿Cómo estás tú?',
  'escena.dia': 'Estás en la caja, hay gente detrás y te preguntan algo. ¿Qué haces?',
  'escena.amigos': 'Estás en una terraza con holandeses y alguien cuenta algo gracioso. ¿Qué te pasa a ti?',
  'escena.tramites': 'Te llega una carta del ayuntamiento, dos páginas. ¿Qué haces con ella?',
  decir: 'Y si pudieras decir una sola cosa en ese momento, ¿cuál sería?',
  dicho: 'Repítela en voz alta. Muy bien, ya es tuya.',
  freno: 'Y cuando intentas hablar, ¿qué es lo que te frena?',
  anos: '¿Y cuánto tiempo llevas aquí? Mueve la rueda.',
  oido: 'Vamos a probar una cosa. Escucha esta frase.',
  'oido.si': '¡Muy bien, la has entendido! Sabes más de lo que crees.',
  'oido.no': 'No pasa nada, es normal. Nadie te lo había explicado en tu idioma.',
  ahora: '¿Y por qué quieres aprenderlo justo ahora?',
  hora: 'Son diez minutos al día. ¿A qué hora te viene mejor?',
  pacto: 'Son siete días, diez minutos cada uno. Si vas en serio, mantén pulsado.',
  semana: 'Mira, esto es lo que vas a aprender cada día.',
  datos: 'Esta es tu semana, y es gratis. Dime dónde te la guardo.',
  frase: '¡Ya estás dentro! Empezamos por ti. ¿De dónde eres?',
  primera: '¡Primer día hecho! Ya tienes una luz encendida.',
  otra: '¡Otro día hecho! Mañana, el siguiente.',
  fin: '¡Siete días, lo has conseguido! Mira tu casa.',
} as const

export type IdVoz = keyof typeof VOCES

/** Voces de España, de las más usadas para conversar. La 1 es la de serie. */
export const VOCES_POSIBLES = [
  { id: 'v3V1d2rk6528UrLKRuy8', nombre: 'Susi' },
  { id: 'UOIqAnmS11Reiei1Ytkc', nombre: 'Carolina' },
  { id: 'h2cd3gvcqTp3m65Dysk7', nombre: 'Carolina Ruiz' },
  { id: 'ERYLdjEaddaiN9sDjaMX', nombre: 'Gabriela' },
  { id: '1eHrpOW5I9BcxjSRjbzJ', nombre: 'Raquel' },
] as const
