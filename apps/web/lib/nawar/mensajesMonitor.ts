/**
 * Los WhatsApp del monitor para los alumnos (16/12/2026). Usuario: «mensajes
 * listos para copiar y pegar… con botón hablar por WhatsApp y enviar el mensaje
 * medio hecho, que él toque algunas cosas».
 *
 * No se manda nada solo: la escuela abre WhatsApp con el texto puesto y el
 * monitor lo retoca. Los mismos textos van escritos en el proceso «El trabajo
 * del monitor» (apps/api/src/services/equipo/procesos_auditoria_textos.py):
 * si se cambia uno, cambiar el otro.
 */
import { numeroWhatsApp } from './telefono'

export type MensajeMonitor = { id: string; nombre: string; cuando: string; texto: string }

/** {nombre} = el nombre de pila del alumno; {yo} = el del monitor. */
export const MENSAJES_MONITOR: MensajeMonitor[] = [
  {
    id: 'presentarme',
    nombre: 'Presentarme',
    cuando: 'El primer mensaje a cada alumno',
    texto:
      '¡Holaa {nombre}! 👋 Soy {yo}, el monitor de la Formación Nawar. Me encargo de acompañar a los alumnos durante la formación para que nadie se quede atascado.\n\n¿Qué tal te está yendo? Si quieres, agendamos una llamada de tutoría de 15 minutos y te resuelvo las dudas que tengas.\n\nAquí estamos para lo que haga falta 😊',
  },
  {
    id: 'como-vas',
    nombre: '¿Cómo vas?',
    cuando: 'Para saber de él, sin motivo especial',
    texto:
      '¡Hola {nombre}! Soy {yo}, el monitor de la formación 😊 Te escribo para saber cómo vas. ¿Qué tal las lecciones y las clases? ¿Hay algo que se te esté haciendo cuesta arriba?',
  },
  {
    id: 'sin-avanzar',
    nombre: 'Lleva días sin avanzar',
    cuando: 'Más de una semana sin entrar o sin hacer clases',
    texto:
      '¡Hola {nombre}! Soy {yo}, el monitor de la formación. He visto que llevas unos días sin avanzar y quería saber qué tal estás. Pasa mucho, no te preocupes 🙂\n\n¿Te has atascado con algo o es cuestión de tiempo? Si quieres, buscamos juntos un ratito a la semana que te vaya bien.',
  },
  {
    id: 'no-vino',
    nombre: 'No vino a la clase',
    cuando: 'Después de una clase en directo a la que no fue',
    texto:
      '¡Hola {nombre}! Soy {yo}, el monitor de la formación. Te echamos de menos en la clase de esta semana 😊 La grabación ya está en la escuela, por si quieres verla.\n\n¿Todo bien? Si hay algo que te impide venir, cuéntamelo y lo vemos.',
  },
  {
    id: 'tutoria',
    nombre: 'Proponer tutoría',
    cuando: 'Cuando tiene dudas o va con dificultad',
    texto:
      '¡Hola {nombre}! Soy {yo}, el monitor de la formación. ¿Te apetece que hagamos una llamada de tutoría de 15 minutos? Repasamos cómo vas, te resuelvo dudas y vemos cómo seguir.\n\nDime qué día y hora te vienen bien esta semana 🙂',
  },
  {
    id: 'felicitar',
    nombre: 'Felicitar un avance',
    cuando: 'Ha terminado un módulo o está muy constante',
    texto:
      '¡{nombre}! 🎉 Soy {yo}, el monitor de la formación. He visto que vas muy bien, ¡enhorabuena! Se nota el esfuerzo.\n\nSi te apetece, compártelo en el canal de Victorias de la comunidad, que anima mucho a los demás. ¡Sigue así!',
  },
]

/** El nombre de pila, sin apellidos. */
export const nombreDePila = (nombre: string) => (nombre || '').trim().split(/\s+/)[0] || ''

export function rellenar(texto: string, p: { nombre: string; yo: string }): string {
  const nombre = nombreDePila(p.nombre)
  const yo = nombreDePila(p.yo)
  // Sin nombre en su cuenta: «Soy el monitor de la formación».
  const conYo = yo ? texto.replace(/\{yo\}/g, yo) : texto.replace(/Soy \{yo\}, /g, 'Soy ').replace(/\{yo\}/g, 'el monitor')
  return conYo
    .replace(/ \{nombre\}/g, nombre ? ` ${nombre}` : '')
    .replace(/\{nombre\}/g, nombre)
}

/** Si el número empieza por 0 (sin el + del país), avisar: no se adivina el país. */
export const faltaPrefijo = (tel: string) => {
  const t = (tel || '').trim()
  return !!t && !t.startsWith('+') && !t.startsWith('00') && /^0/.test(t.replace(/\s/g, ''))
}

export function enlaceWhatsApp(tel: string, texto: string): string {
  const numero = numeroWhatsApp(tel)
  const t = encodeURIComponent(texto)
  return numero ? `https://wa.me/${numero}?text=${t}` : `https://wa.me/?text=${t}`
}
