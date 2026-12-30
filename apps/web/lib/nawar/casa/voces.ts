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
  // Las preguntas. Con punto, la misma pregunta según lo que acaba de contestar.
  entra: 'Hola, pasa. Antes de empezar, quiero conocerte un poco. ¿Qué te trajo aquí?',
  'anos.amor': '¡Por amor! Qué bonito. ¿Y cuánto tiempo llevas aquí? Mueve la rueda.',
  'anos.trabajo': 'Por trabajo, como mucha gente. ¿Y cuánto tiempo llevas aquí? Mueve la rueda.',
  'anos.familia': 'Por la familia, claro. ¿Y cuánto tiempo llevas aquí? Mueve la rueda.',
  'anos.cero': 'Empezar de cero, qué valiente. ¿Y cuánto tiempo llevas aquí? Mueve la rueda.',
  'anos.estudios': 'A estudiar, muy bien. ¿Y cuánto tiempo llevas aquí? Mueve la rueda.',
  oficio: 'Vale. ¿Y a qué te dedicas?',
  'oficio.fuera': '¡Qué bien, así llegas con algo aprendido! ¿Y a qué te dedicas?',
  lugar: 'Ahora piensa en la última vez que te hablaron en holandés y no supiste contestar. ¿Dónde fue?',
  'lugar.fuera': 'Y cuando te mudes, ¿dónde crees que lo vas a necesitar primero?',
  'escena.trabajo': 'En el trabajo, con todos delante. ¿Y qué hiciste?',
  'escena.medico': 'En el médico, uf. ¿Y qué hiciste?',
  'escena.colegio': 'En el cole, con los otros padres. ¿Y qué hiciste?',
  'escena.familia': 'En familia, con todos hablando a la vez. ¿Y qué hiciste?',
  'escena.dia': 'En la tienda, con gente detrás. ¿Y qué hiciste?',
  'escena.amigos': 'Con amigos, cuando todos se ríen. ¿Y qué hiciste?',
  'escena.tramites': 'Con una carta que no hay quien entienda. ¿Y qué hiciste?',
  'escena.fuera': '¿Y qué es lo que más respeto te da?',
  decir: 'Le pasa a casi todo el mundo. ¿Y qué te habría gustado decir?',
  'decir.fuera': 'Es normal. ¿Y qué te gustaría poder decir allí?',
  dicho: 'Repítela en voz alta, y ya es tuya.',
  probado: '¿Has intentado aprenderlo antes? Dime lo último que probaste.',
  'oido.app': 'Con una app aprendes palabras, pero no a contestar. Vamos a probar una cosa. Escucha.',
  'oido.curso': 'Mucha regla y poco hablar, ¿a que sí? Vamos a probar una cosa. Escucha.',
  'oido.particular': 'Con el profe te sale, y en la calle menos. Vamos a probar una cosa. Escucha.',
  'oido.videos': 'Con los vídeos entiendes, pero no hablas. Vamos a probar una cosa. Escucha.',
  'oido.oido': 'De oído se te queda más de lo que crees. Vamos a comprobarlo. Escucha.',
  'oido.nada': 'Mejor, así empiezas desde el principio. Vamos a probar una cosa. Escucha.',
  'oido.si': '¡Muy bien, la has entendido! Sabes más de lo que crees.',
  'oido.no': 'No pasa nada, es normal. Nadie te lo había explicado en tu idioma.',
  ahora: '¿Y por qué quieres aprenderlo justo ahora?',
  diagnostico: 'Vale, ya lo veo claro. Mira, esto es lo que te frena y por dónde vas a empezar.',
  pacto: 'Son siete días, diez minutos cada uno. Si vas en serio, mantén pulsado.',
  semana: 'Mira, esto es lo que vas a aprender cada día.',
  datos: 'Esta es tu semana, y es gratis. Dime dónde te la guardo.',
  frase: '¡Ya estás dentro! Vamos con tu primera frase. ¿De dónde eres?',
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
] as const
