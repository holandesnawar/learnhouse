/**
 * Los WhatsApp ya escritos de cada llamada, por momentos (14/12/2026).
 *
 * Es el menú «WhatsApp ⌄» de la ventana de una llamada: contacto inicial,
 * recordatorios y qué mandar si no contesta. Tres de ellos SON los tres
 * mensajes de siempre (presentarte, el método en PDF y el enlace), que el
 * equipo cambia en «Mensajes» y que la escuela apunta como enviados: llevan
 * `paso`. Los demás son textos de partida, escritos aquí, que se abren en
 * WhatsApp tal cual (se pueden retocar antes de mandar). Los que necesitan
 * algo que aún no tenemos (los testimonios) llevan `porConfigurar`: salen en
 * el menú, apagados.
 *
 * Los huecos son los de `mensajeRecordatorio` (recordatorioLlamada.ts):
 * {nombre}, {yo}, {dia}, {hora}, {falta}, {enlace}, {plataforma}, {pdf}, {confirmar}.
 */

import type { PasoWhatsApp } from './recordatorioLlamada'

export interface PlantillaLlamada {
  id: string
  nombre: string
  /** Uno de los tres mensajes de siempre: su texto es el del equipo y se apunta. */
  paso?: PasoWhatsApp
  texto?: string
  /** Aún sin texto: sale apagado en el menú. */
  porConfigurar?: string
}

export interface GrupoPlantillas {
  id: string
  titulo: string
  plantillas: PlantillaLlamada[]
}

export const GRUPOS_WHATSAPP: GrupoPlantillas[] = [
  {
    id: 'inicial',
    titulo: 'Contacto inicial',
    plantillas: [
      { id: 'saludo', nombre: 'Saludo y confirmación', paso: 'presentacion' },
      {
        id: 'detalles',
        nombre: 'Detalles de la reunión',
        texto:
          'Hola {nombre}, te paso los detalles de nuestra llamada:\n\n' +
          '📅 {dia} a las {hora} (hora de Países Bajos)\n' +
          '💻 Por {plataforma}\n' +
          '⏱️ Unos 30 minutos\n\n' +
          'Hablaremos de tu situación con el neerlandés y de cómo te podemos ayudar. Si te viene mal la hora, dímelo y la cambiamos.\n\n{yo}',
      },
      { id: 'nutricion', nombre: 'Nutrición (el método en PDF)', paso: 'recurso' },
      { id: 'testimonios', nombre: 'Testimonios', porConfigurar: 'Falta elegir los testimonios que se mandan' },
      { id: 'testimonios-2', nombre: 'Testimonios 2', porConfigurar: 'Falta elegir los testimonios que se mandan' },
    ],
  },
  {
    id: 'recordatorios',
    titulo: 'Recordatorios',
    plantillas: [
      {
        id: 'asegurar-nutricion',
        nombre: 'Asegurar la nutrición',
        texto:
          'Hola {nombre}, ¿pudiste echarle un ojo al PDF del método que te mandé? Así en la llamada vamos al grano con tus dudas.\n\n{pdf}',
      },
      {
        id: 'noche-antes',
        nombre: 'Noche / día anterior',
        texto:
          'Hola {nombre}, te recuerdo que mañana a las {hora} tenemos nuestra llamada por {plataforma}. ¿Me confirmas que te sigue viniendo bien? 🙂\n\nEs un toque: {confirmar}',
      },
      {
        id: 'dia-de-la-llamada',
        nombre: 'Día de la llamada',
        texto: '¡Buenos días {nombre}! Hoy a las {hora} nos vemos en nuestra llamada. Unas horas antes te mando el enlace para entrar.',
      },
      { id: 'horas-antes', nombre: '1-2 horas antes (el enlace)', paso: 'enlace' },
    ],
  },
  {
    id: 'no-contesta',
    titulo: 'Si no contesta',
    plantillas: [
      {
        id: 'no-contesta-1',
        nombre: 'Primer mensaje',
        texto:
          'Hola {nombre}, te he intentado llamar para confirmar nuestra llamada de {dia} a las {hora}. ¿Me dices si te sigue viniendo bien?\n\nPuedes confirmarla aquí: {confirmar}',
      },
      {
        id: 'no-contesta-2',
        nombre: 'Segundo mensaje',
        texto:
          'Hola {nombre}, no he sabido nada de ti. Si no te va bien {dia} a las {hora}, dime qué día te viene mejor y la movemos sin problema.',
      },
      {
        id: 'cancelar',
        nombre: 'Cancelar llamada',
        texto:
          'Hola {nombre}, como no he podido confirmar contigo, dejo libre la llamada de {dia} a las {hora}. Cuando quieras retomarlo, escríbeme por aquí y buscamos otro hueco. ¡Un saludo!',
      },
    ],
  },
]

/** Todas, en una lista. */
export const PLANTILLAS_LLAMADA: PlantillaLlamada[] = GRUPOS_WHATSAPP.flatMap((g) => g.plantillas)
