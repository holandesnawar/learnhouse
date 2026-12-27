/**
 * El mapa del embudo: qué páginas hay en holandesnawar.com, en qué etapa
 * está cada una, si enseña el precio, a dónde manda su botón y con qué
 * etiqueta entra la persona en systeme.io.
 *
 * ⚠️ Está escrito A MANO, porque las páginas viven en OTRO repo
 * (holandesnawar/nawar-web) y la escuela no puede leerlas. Cuando se cree,
 * se cambie o se retire una página allí, hay que tocar esto aquí, o el panel
 * mentirá. La fuente de verdad para comprobarlo:
 *   - rutas:      nawar-web/src/pages/
 *   - redirects:  nawar-web/astro.config.mjs
 *   - etiquetas:  cada página (`ETIQUETA_CRM`, `tagName`), waitlist.ts
 *                 (`TAG_NAME`) e inro-systeme.ts (`ETIQUETA_POR_DEFECTO`).
 * Última revisión: 27/12/2026 (web nueva publicada; la anterior, guardada en /zz-web-anterior).
 */

export type Etapa = 'captar' | 'convencer' | 'matricular' | 'pagar'

export interface PaginaWeb {
  ruta: string
  nombre: string
  etapa: Etapa
  /** Qué hace la página, en una frase. */
  que: string
  /** A dónde manda su botón principal. */
  boton: string
  /** Si la persona ve la cifra del precio en esta página. */
  precio: boolean
  /** Etiqueta(s) que recibe en systeme.io al rellenarla. Vacío = no da de alta. */
  etiquetas: string[]
  /** Solo se llega por anuncios. */
  ads?: boolean
  /** Redirige a otra: existe solo para no romper enlaces viejos. */
  redirigeA?: string
}

export const ETAPAS: { id: Etapa; nombre: string; que: string }[] = [
  { id: 'captar', nombre: '1 · Captar', que: 'Dejan el correo a cambio de algo gratis. No ven precio.' },
  { id: 'convencer', nombre: '2 · Convencer', que: 'La landing de la formación. Unas enseñan el precio y otras no.' },
  { id: 'matricular', nombre: '3 · Matricular', que: 'Formularios: el que cobra y los que solo recogen el contacto.' },
  { id: 'pagar', nombre: '4 · Pagar', que: 'La caja de pago, dentro de la escuela.' },
]

export const MAPA_WEB: PaginaWeb[] = [
  // ── 1 · Captar ──
  {
    ruta: '/guia/bases-neerlandes',
    nombre: 'Guía de las bases',
    etapa: 'captar',
    que: 'Guía gratis. Nombre y correo.',
    boton: 'Descargar → página de gracias',
    precio: false,
    etiquetas: ['Guía Bases', 'Nuevo Bases (solo si no estaba en el CRM)'],
  },
  {
    ruta: '/guia/bases-neerlandes-a',
    nombre: 'Guía de las bases (anuncios)',
    etapa: 'captar',
    que: 'La misma guía, con UTM del anuncio.',
    boton: 'Descargar → página de gracias',
    precio: false,
    etiquetas: ['Guía Bases', 'Nuevo Bases (solo si no estaba en el CRM)'],
    ads: true,
  },
  {
    ruta: '/guia/hebben-zijn',
    nombre: 'Guía hebben / zijn',
    etapa: 'captar',
    que: 'Guía gratis. Nombre y correo.',
    boton: 'Descargar → gracias',
    precio: false,
    etiquetas: ['Hebben / Zijn'],
  },
  {
    ruta: '/guia/hebben-zijn-a',
    nombre: 'Guía hebben / zijn (anuncios)',
    etapa: 'captar',
    que: 'La misma guía desde un anuncio. Su página de gracias manda a la landing de anuncios.',
    boton: 'Gracias → /formacion-a0-a1-sept-ads',
    precio: false,
    etiquetas: ['Hebben / Zijn'],
    ads: true,
  },
  {
    ruta: '/lista-de-espera',
    nombre: 'Lista de espera',
    etapa: 'captar',
    que: 'Para cuando la matrícula está cerrada.',
    boton: 'Apuntarse',
    precio: false,
    etiquetas: ['Lista de espera'],
  },
  {
    ruta: '/recursos',
    nombre: 'Recursos gratuitos',
    etapa: 'captar',
    que: 'Las dos guías, con su ficha cada una (/recursos/bases-neerlandes y /recursos/hebben-zijn). Piden nombre, correo y teléfono.',
    boton: 'Descargar → gracias',
    precio: false,
    etiquetas: ['Guía Bases', 'Hebben / Zijn'],
  },
  {
    ruta: '/lista-de-espera-a1-a2',
    nombre: 'Lista de espera de intermedio',
    etapa: 'captar',
    que: 'Para el nivel siguiente (A1-A2), aún sin fecha. Sale en Matrículas → «Más adelante», con el nivel puesto.',
    boton: 'Me apunto',
    precio: false,
    etiquetas: [],
  },
  {
    ruta: 'Instagram (DM por Inrō)',
    nombre: 'DM de Instagram',
    etapa: 'captar',
    que: 'Comentan «quiero», Inrō pide el correo por DM y lo manda a la web.',
    boton: '—',
    precio: false,
    etiquetas: ['Lista de espera (o la que mande el escenario)'],
  },

  // ── 2 · Convencer ──
  {
    ruta: '/',
    nombre: 'Home',
    etapa: 'convencer',
    que: 'La portada. Sin precio.',
    boton: 'Ver formación → /formacion · Hablar con un asesor → ventana (nombre, teléfono y WhatsApp)',
    precio: false,
    etiquetas: [],
  },
  {
    ruta: '/formacion-nawar',
    nombre: 'Landing con precio',
    etapa: 'convencer',
    que: 'Retirada el 27/12: enseñaba 435 €. Manda a la formación y conserva la campaña del enlace.',
    boton: '—',
    precio: false,
    etiquetas: [],
    redirigeA: '/formacion',
  },
  {
    ruta: '/formacion-nawar-a0-a1',
    nombre: 'Landing sin precio',
    etapa: 'convencer',
    que: 'Misma página, para tráfico frío. No enseña cifra.',
    boton: 'Reservar mi plaza → /agendar',
    precio: false,
    etiquetas: [],
  },
  {
    ruta: '/formacion-a0-a1-sept-ads',
    nombre: 'Landing de anuncios',
    etapa: 'convencer',
    que: 'La de las campañas de Meta. Sin precio.',
    boton: 'Reservar mi plaza → /agendar',
    precio: false,
    etiquetas: [],
    ads: true,
  },
  {
    ruta: '/formacion-a0-a1',
    nombre: 'Landing larga (precio, garantía, desglose)',
    etapa: 'convencer',
    que: 'Retirada el 27/12: enseñaba el precio con todo el desglose. Manda a la formación y conserva la campaña del enlace.',
    boton: '—',
    precio: false,
    etiquetas: [],
    redirigeA: '/formacion',
  },
  {
    ruta: '/nuestra-vision',
    nombre: 'Nuestra visión',
    etapa: 'convencer',
    que: 'Quiénes somos. Sin precio.',
    boton: 'Ver la formación → /formacion',
    precio: false,
    etiquetas: [],
  },

  // ── 3 · Matricular ──
  {
    ruta: '/matricula-formacion-nawar',
    nombre: 'Matrícula (la que cobra)',
    etapa: 'matricular',
    que: 'Retirada el 27/12: cobraba 435 € sin pasar por vosotros. Ahora solo se paga con un enlace del equipo.',
    boton: '—',
    precio: false,
    etiquetas: [],
    redirigeA: '/formacion',
  },
  {
    ruta: '/matricula-a0-a1',
    nombre: 'Formulario corto (matrícula general)',
    etapa: 'matricular',
    que: 'Nombre, correo y teléfono (obligatorio). NO cobra: la venta se cierra hablando. Se manda por enlace (WhatsApp, bio). Sale en Contactos como «Pidió plaza».',
    boton: 'Enviar → gracias',
    precio: false,
    etiquetas: ['Matrícula'],
  },
  {
    ruta: '/agendar',
    nombre: 'Matrícula: agendar llamada (con cualificación)',
    etapa: 'matricular',
    que: 'La matrícula de las landings sin precio (anuncios). Nombre, correo y teléfono + nueve preguntas (nivel, dónde vive, para qué, edad, ocupación, qué espera conseguir, horas, dinero y compromiso). Quien encaja confirma que asistirá y elige hora en Calendly; al resto se le ofrece la guía gratis. Todo sale en Llamadas, con las respuestas, aunque se vaya a mitad.',
    boton: 'Elegir día y hora → Calendly (calendly.com/holandesnawar/llamada-de-consultoria)',
    precio: false,
    etiquetas: ['Llamada'],
  },
  {
    ruta: '/proceso-de-admision',
    nombre: 'Proceso de admisión (solo por enlace)',
    etapa: 'matricular',
    que: 'Embudo nuevo del 02/10, en tres pasos. 1) Vídeo bloqueado: para verlo deja nombre, correo y WhatsApp (con prefijo del país). 2) El vídeo; el botón de seguir está bloqueado hasta que termina. 3) Las mismas preguntas que /agendar con los datos ya puestos (/proceso-de-admision/paso-3) y, si encaja, Calendly. En Llamadas sale marcado "Proceso de admisión" y si vio el vídeo entero.',
    boton: 'Siguiente paso → /proceso-de-admision/paso-3 → Calendly',
    precio: false,
    etiquetas: ['Llamada'],
  },
  {
    ruta: '/formacion-nawar-fb',
    nombre: 'Página del anuncio de Facebook e Instagram',
    etapa: 'matricular',
    que: 'A donde llevan los anuncios de Meta (desde el 07/10; antes /formacion/v2, que redirige aquí). Una página que EXPLICA la formación, sin precio (los dolores de depender de otros, lo que cambia, cómo es una semana, el plan de estudios y para quién es), con nombre, correo y WhatsApp arriba del todo. Al mandarlo: el vídeo con el botón "Agenda tu llamada de admisión" bloqueado y una cuenta atrás (/formacion-nawar-fb/vsl) y luego el formulario de admisión (/formacion-nawar-fb/proceso-de-admision) y Calendly. En el panel cuenta como el proceso de admisión y su recorrido dice "la página del anuncio de Facebook e Instagram"; la campaña sale de los utm_* del anuncio; en systeme.io, origen "formacion-nawar-fb". Llamar en cuanto entra.',
    boton: 'Solicitar información → vídeo → formulario de admisión → Calendly',
    precio: false,
    etiquetas: ['Admisión - datos', 'Admisión - vio el vídeo', 'Llamada'],
  },
  {
    ruta: '/formacion',
    nombre: 'Página de la formación de la web',
    etapa: 'matricular',
    que: 'Desde el 09/10: la MISMA página que la del anuncio (/formacion-nawar-fb), pero con la barra y el pie de la web, para quien llega desde la web. Su propio camino: /formacion/vsl (el vídeo) y /formacion/proceso-de-admision (las preguntas y Calendly). En el panel cuenta como el proceso de admisión y su recorrido dice "la página de la formación de la web"; en systeme.io, origen "formacion-web". Es la página principal de venta: sale en Google y los botones de la web llevan aquí.',
    boton: 'Solicitar información → vídeo → formulario de admisión → Calendly',
    precio: false,
    etiquetas: ['Admisión - datos', 'Admisión - vio el vídeo', 'Llamada'],
  },
  {
    ruta: '/matricula-formacion-nawar-a0-a1',
    nombre: '(ruta vieja)',
    etapa: 'matricular',
    que: 'Ya no existe: manda a /agendar. Igual que /matricula-formacion-nawar-a0-a1-ads, el formulario de anuncios retirado el 29/09 (conserva la campaña del enlace).',
    boton: '—',
    precio: false,
    etiquetas: [],
    redirigeA: '/lista-de-espera',
  },

  // ── 4 · Pagar ──
  {
    ruta: 'app.holandesnawar.com/auth/matricula-formacion-nawar-a0-a1',
    nombre: 'Caja de pago',
    etapa: 'pagar',
    que: 'Tarjeta, iDEAL, Klarna, Bancontact. Al pagar: cuenta, correo con la contraseña y factura.',
    boton: 'Pagar → /auth/bienvenido',
    precio: true,
    etiquetas: ['Se quita «Matriculado sin pagar»; se pone la de alumno'],
  },
]

/**
 * Para el closer: qué sabe ya quien viene de cada página, antes de llamarle.
 * Aparte del mapa para no repetir en cada entrada lo que solo importa en la
 * pantalla "Páginas de la web" del closer. Si falta una ruta, no se enseña nada.
 */
export const SABE_POR_RUTA: Record<string, string> = {
  '/guia/bases-neerlandes': 'Ha bajado una guía gratis. No conoce el precio ni la formación a fondo: es un lead frío.',
  '/guia/bases-neerlandes-a': 'Viene de un anuncio y ha bajado la guía. No conoce el precio.',
  '/guia/hebben-zijn': 'Ha bajado la guía de hebben/zijn. No conoce el precio.',
  '/guia/hebben-zijn-a': 'Viene de un anuncio; tras la guía pasa por la landing de anuncios, sin precio.',
  '/recursos': 'Ha bajado una guía gratis desde la web y ha dejado su teléfono. No conoce el precio.',
  '/lista-de-espera-a1-a2': 'Quiere el nivel intermedio, que aún no está abierto. Ya tiene base.',
  '/lista-de-espera': 'Quería apuntarse cuando la matrícula estaba cerrada. Tiene interés, pero no sabe el precio.',
  '/formacion-nawar': 'Ha visto la landing CON precio (435 €, pago a plazos con Klarna). Ya sabe cuánto cuesta.',
  '/formacion-nawar-a0-a1': 'Ha visto la landing SIN precio. Sabe qué es la formación, pero no cuánto cuesta.',
  '/formacion-a0-a1-sept-ads': 'Viene de anuncios, landing SIN precio. No sabe cuánto cuesta: empieza por su caso.',
  '/formacion-a0-a1': 'Ha visto la landing larga, con precio, garantía y desglose.',
  '/matricula-formacion-nawar': 'Ha rellenado la matrícula que cobra y ha llegado a la caja: conoce el precio. Si no pagó, algo le frenó: pregúntale qué.',
  // Formulario corto, retirado el 29/09: se quedan por quien entró antes.
  '/matricula-formacion-nawar-a0-a1-ads': 'Pidió plaza desde un anuncio (formulario viejo), sin ver el precio. Espera que le llamemos.',
  '/matricula-a0-a1': 'Pidió plaza por el formulario corto (nombre, correo y teléfono), sin ver el precio. Espera que le llamemos.',
  '/proceso-de-admision': 'Vio (o empezó) el vídeo de la formación. En Llamadas pone si lo vio entero. Sabe que el último paso es una llamada.',
  '/formacion-nawar-fb': 'Viene de un anuncio de Facebook o Instagram: ha leído la página que explica la formación (sin precio) y ha dejado nombre, correo y WhatsApp. Le dijimos que le escribiríamos muy pronto: llámale ya. En Llamadas pone si vio el vídeo y hasta dónde llegó en las preguntas.',
  '/formacion': 'Viene de la web: ha leído la página que explica la formación (sin precio) y ha dejado nombre, correo y WhatsApp. Le dijimos que le escribiríamos muy pronto. En Llamadas pone si vio el vídeo y hasta dónde llegó en las preguntas.',
  '/agendar': 'No ha visto el precio en esta página. Sabe que es una llamada de media hora para ver su caso, sin compromiso. Sus respuestas están en Llamadas.',
  'app.holandesnawar.com/auth/matricula-formacion-nawar-a0-a1': 'Está en la caja de pago: conoce el precio y está a un paso.',
}
