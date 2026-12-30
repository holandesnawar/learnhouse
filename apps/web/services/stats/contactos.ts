'use client'
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'

/**
 * Contactos: la ficha de cada persona que ha tratado con la escuela.
 * Lo que devuelve el servidor sale de `services/contactos/contactos.py`.
 */

export type EstadoContacto = 'lead' | 'matriculado-sin-pagar' | 'alumno'

export interface EventoContacto {
  kind: string
  /** En cristiano: "Descargó la guía de las bases". */
  que: string
  when: string
  source: string
  tag: string
  recorrido: string
  referrer: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  extra: Record<string, unknown>
}

export interface Contacto {
  email: string
  nombre: string
  telefono: string
  estado: EstadoContacto
  vio_precio: boolean
  vino_de: string
  camino: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  etiquetas: string[]
  primer_contacto: { kind: string; que: string; when: string }
  ultimo_contacto: { kind: string; que: string; when: string }
  n_eventos: number
  /** La etapa más avanzada a la que llegó. Una sola por persona. */
  etapa: EtapaContacto
  /** Cuándo se matriculó por primera vez (pidió plaza o llegó al pago). Vacío si nunca. */
  matricula_at: string
  /** La última solicitud de plaza (para marcarla atendida) y si ya lo está. */
  solicitud_id?: number | null
  atendida?: boolean
  /** Quitado de los números (prueba). Sigue pudiendo entrar a la escuela. */
  fuera_de_metricas?: boolean
  /** Las páginas por las que pasó, en orden (marcas de `recorrido.ts`). */
  pasos?: string[]
  utm_content?: string
  /** «Ads» u «Orgánico» y el detalle ("Meta · VSL A", "Instagram · DM"…): lo
   *  mismo que la etiqueta de la ficha. Lo usa el tablero de Contactos. */
  canal?: { canal: 'ads' | 'organico'; detalle: string; antes?: string } | null
}

export type EtapaContacto = 'lead' | 'pidio' | 'en-pago' | 'alumno'

/** Lo que hizo al matricularse, en una línea (para el closer y "Matrículas hechas"). */
export const ETAPA_MATRICULA: Record<EtapaContacto, string> = {
  lead: 'Dejó sus datos',
  pidio: 'Pidió plaza por el formulario (campaña de lanzamiento)',
  'en-pago': 'Llegó al pago y no pagó',
  alumno: 'Ya es alumno',
}

export const ETAPA_TEXTO: Record<EtapaContacto, string> = {
  lead: 'Lead',
  pidio: 'Pidió plaza',
  'en-pago': 'Llegó al pago',
  alumno: 'Alumno',
}

export interface ContactoDetalle extends Contacto {
  eventos: EventoContacto[]
  systeme: {
    ok: boolean
    existe?: boolean
    motivo?: string
    etiquetas: string[]
    campos: { slug: string; valor: string }[]
  }
}

export async function getContactos(
  orgId: number,
  q: string,
  accessToken: string,
  // Todas por defecto: la pantalla cuenta y filtra sobre esta lista. Con el
  // tope de 500 que hubo hasta el 25/12/2026, las etapas y los orígenes de
  // Contactos no sumaban a todo el mundo en cuanto había más gente.
  limite = 20000
): Promise<{ total: number; mostrados: number; contactos: Contacto[] } | null> {
  try {
    const params = new URLSearchParams({ q, limit: String(limite) })
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}?${params.toString()}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export type NumerosLeads = { leads_7d: number; leads_30d: number; matriculas_7d: number; matriculas_30d: number; por_llamar: number }

/** Leads y matrículas de 7 y 30 días, contados en el servidor sobre todos. */
export async function getNumerosLeads(orgId: number, accessToken: string): Promise<NumerosLeads | null> {
  try {
    const res = await fetch(`${getAPIUrl()}contactos/org/${orgId}/numeros`, RequestBodyWithAuthHeader('GET', null, null, accessToken))
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}

export async function getContactoDetalle(
  orgId: number,
  email: string,
  accessToken: string
): Promise<ContactoDetalle | null> {
  try {
    const params = new URLSearchParams({ email })
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/detalle?${params.toString()}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export const ESTADO_TEXTO: Record<EstadoContacto, string> = {
  lead: 'Lead',
  'matriculado-sin-pagar': 'Matriculado sin pagar',
  alumno: 'Alumno',
}

/**
 * Una llamada pedida: quien terminó la cualificación de /agendar. Sale de
 * `services/contactos/llamadas.py`. `solicitud_id` + `contacted_at` son la
 * misma marca de "atendida" que usa Matrículas nuevas.
 */
export interface Llamada {
  id: number
  /** false = dejó sus datos y se fue a mitad del formulario. */
  terminado: boolean
  name: string
  email: string
  phone: string
  created_at: string
  apto: boolean
  puntuacion: number
  /** Por qué se quedó fuera (línea roja de la web). Vacío si encaja. */
  motivo_fuera: string
  /** Cuándo reservó hora en el calendario de /agendar. Vacío si no. */
  reservada_at: string
  /** Los que no terminaron: la última pregunta que contestaron. */
  ultima_pregunta?: string
  /** 'admision' = viene de /proceso-de-admision. Vacío = /agendar. */
  embudo?: string
  /** En el proceso de admisión: 'empezado' o 'visto' (vio el vídeo entero). */
  video?: string
  respuestas: { pregunta: string; respuesta: string; puntos: number }[]
  sin_respuestas: boolean
  vio_precio: boolean
  vino_de: string
  camino: string
  utm_campaign: string
  solicitud_id: number | null
  contacted_at: string
}

export async function getLlamadas(orgId: number, accessToken: string): Promise<Llamada[] | null> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/llamadas`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!res.ok) return null
    const data = await res.json()
    return Array.isArray(data?.llamadas) ? data.llamadas : []
  } catch {
    return null
  }
}

/** Marca como atendida una llamada que no tiene solicitud (las que no
 *  terminaron el formulario). La marca va en el propio evento. */
export async function marcarLlamada(
  orgId: number,
  eventId: number,
  atendida: boolean,
  accessToken: string | undefined
): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/llamadas/${eventId}`,
      RequestBodyWithAuthHeader('PUT', { atendida }, null, accessToken)
    )
    return res.ok
  } catch {
    return false
  }
}

/** Una cita reservada en Calendly (services/contactos/agenda.py). */
export interface Cita {
  inicio: string
  fin: string
  titulo: string
  nombre: string
  email: string
  telefono: string
  enlace: string
  /** «Google Meet», «Zoom»… según el closer de esa llamada (04/11); vacío si no se sabe. */
  plataforma?: string
  cancelar_url: string
  cambiar_url: string
  /** uuid del evento + correo: a esto se cuelga el resultado. */
  id: string
  estado: 'activa' | 'cancelada'
  reprogramada: boolean
  motivo_cancelacion: string
  /** Lo que apuntó el closer al colgar (se guarda en la escuela, no en Calendly). */
  resultado?: { resultado: ResultadoLlamada; nombre: string; nota: string; autor: string; cuando: string; auto?: boolean } | null
  /** Solo en `quitadas`: a mano (se puede devolver) o por ser una prueba fuera de los números. */
  quitada_por?: 'mano' | 'prueba'
  /** El closer que lleva la llamada (22/10): 0 = sin asignar. */
  closer_id?: number
  closer?: string
  /** La persona ha dicho que viene (27/10): quién lo apuntó y cuándo. */
  confirmada?: { autor: string; cuando: string; /** «enlace»: lo pulsó la propia persona (24/12). */ como?: string } | null
  /** Su página para confirmar ella misma y hasta cuándo (24/12, confirmar_enlace.py). */
  confirmar_url?: string
  confirmar_antes?: string
  /** Cuándo se reservó en Calendly. */
  reservada?: string
  /** A quién se la dio Calendly (el anfitrión de la cita). */
  anfitrion?: string
  anfitrion_email?: string
  /** Si la agendó o la movió alguien desde la escuela (05/11); null = en Calendly. */
  desde_la_escuela?: { autor: string; cuando: string; como: 'agendo' | 'cambio' } | null
  /** Otra llamada del mismo closer a la misma hora (05/11): con quién; vacío si no. */
  choca_con?: string
  /** El closer al que se la dio Calendly (su calendario y su enlace), solo
   *  para enseñarlo: quien la lleva es `closer`, lo que decidió el equipo. */
  calendly_closer?: string
  calendly_closer_id?: number
  /** Sus tres WhatsApp (02/11): cuál se le ha mandado, quién y cuándo. */
  whatsapp?: Partial<Record<'presentacion' | 'recurso' | 'enlace', { autor: string; cuando: string }>> | null
}

export type ResultadoLlamada = 'pagado' | 'compra' | 'piensa' | 'mas-adelante' | 'no-encaja' | 'no-vino'

export const RESULTADOS: { id: ResultadoLlamada; nombre: string; que: string }[] = [
  { id: 'pagado', nombre: 'Pagó', que: 'Venta cerrada: deja de salir para llamar' },
  { id: 'compra', nombre: 'Va a pagar', que: 'Pasa a Seguimiento' },
  { id: 'piensa', nombre: 'Lo piensa', que: 'Pasa a Seguimiento' },
  { id: 'mas-adelante', nombre: 'Más adelante', que: 'Quiere empezar en unos meses' },
  { id: 'no-encaja', nombre: 'No encaja', que: 'Pasa a Descartado' },
  { id: 'no-vino', nombre: 'No vino', que: 'Pasa a No show' },
]

export async function guardarResultado(
  orgId: number,
  datos: { cita_id: string; email: string; resultado: ResultadoLlamada; nota: string; inicio: string; fecha?: string; mes?: string; nivel?: string },
  accessToken: string
) {
  return pedir<{ ok: boolean; columna: string }>(`contactos/org/${orgId}/llamadas/resultado`, 'POST', datos, accessToken)
}

export interface AgendaGoogle {
  ids: string[]
  zona: string
  url: string
}

export const getAgendaGoogle = (orgId: number, accessToken: string) =>
  pedir<AgendaGoogle>(`contactos/org/${orgId}/agenda-google`, 'GET', null, accessToken)

export const guardarAgendaGoogle = (orgId: number, codigo: string, accessToken: string) =>
  pedir<AgendaGoogle>(`contactos/org/${orgId}/agenda-google`, 'PUT', { codigo }, accessToken)

export interface Agenda {
  configurado: boolean
  citas: Cita[]
  /** Las que no se enseñan: quitadas a mano o de pruebas fuera de los números. */
  quitadas?: Cita[]
  error?: string
  /** Quién soy, para «Solo las mías». */
  yo?: number
}

/** Esconde una cita del calendario de Llamadas. En Calendly sigue igual. */
export const quitarCita = (orgId: number, c: Cita, accessToken: string) =>
  pedir<{ ok: boolean }>(
    `contactos/org/${orgId}/agenda/quitar`,
    'POST',
    { cita_id: c.id, email: c.email, nombre: c.nombre, inicio: c.inicio },
    accessToken
  )

export const devolverCita = (orgId: number, citaId: string, accessToken: string) =>
  pedir<{ ok: boolean }>(`contactos/org/${orgId}/agenda/quitar?cita_id=${encodeURIComponent(citaId)}`, 'DELETE', null, accessToken)

/** «Confirmada» (27/10): la persona ha dicho que sí viene a su llamada. */
export const confirmarCita = (orgId: number, c: Cita, accessToken: string) =>
  pedir<{ ok: boolean; confirmada: { autor: string; cuando: string } }>(
    `contactos/org/${orgId}/llamadas/confirmar`,
    'POST',
    { cita_id: c.id, email: c.email, nombre: c.nombre, inicio: c.inicio },
    accessToken
  )

export const quitarConfirmacion = (orgId: number, citaId: string, accessToken: string) =>
  pedir<{ ok: boolean }>(`contactos/org/${orgId}/llamadas/confirmar?cita_id=${encodeURIComponent(citaId)}`, 'DELETE', null, accessToken)

/** Las horas libres de un día en Calendly (15/10), para agendar desde la escuela. */
export interface Huecos {
  configurado: boolean
  huecos: { inicio: string; url: string }[]
  evento?: string
  duracion?: number
  error?: string
}

/** Quién puede llevar la llamada y por dónde (05/11): «Por turnos» o el evento
 *  propio de cada closer en Calendly, con sus videollamadas. */
export interface OpcionAgenda {
  id: string
  closer_id: number
  quien: string
  evento: string
  uri: string
  por_turnos: boolean
  ubicaciones: { kind: string; nombre: string }[]
}

export interface OpcionesAgenda {
  configurado: boolean
  opciones: OpcionAgenda[]
  propuesta: string
  /** Closers sin evento propio en Calendly. */
  faltan: string[]
  error?: string
}

export type EventoVisto = { evento: string; como: string; de: string; gestionado: boolean; secreto: boolean; vale: boolean; motivo: string }

/** Qué eventos de Calendly ve la escuela y por qué cuenta o no cada uno (06/11). */
export async function getEventosAgenda(
  orgId: number,
  accessToken: string
): Promise<{ configurado: boolean; fuente: string; filas: EventoVisto[]; error?: string } | null> {
  try {
    const res = await fetch(`${getAPIUrl()}contactos/org/${orgId}/agenda/eventos`, RequestBodyWithAuthHeader('GET', null, null, accessToken))
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function getOpcionesAgenda(orgId: number, email: string, accessToken: string): Promise<OpcionesAgenda | null> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/agenda/opciones?email=${encodeURIComponent(email || '')}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

/** Por qué Calendly da esas horas ese día: horario, zona horaria y ocupado (06/11). */
export async function getPorQueHoras(
  orgId: number,
  dia: string,
  accessToken: string,
  evento = ''
): Promise<{ configurado: boolean; evento?: string; frases: string[]; avisos: string[] } | null> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/agenda/por-que-horas?dia=${encodeURIComponent(dia)}${evento ? `&evento=${encodeURIComponent(evento)}` : ''}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function getHuecos(orgId: number, dia: string, accessToken: string, evento = ''): Promise<Huecos | null> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/agenda/huecos?dia=${encodeURIComponent(dia)}${evento ? `&evento=${encodeURIComponent(evento)}` : ''}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

/**
 * Agenda una llamada en Calendly. `modo: "reservada"` = ya está, y Calendly le
 * ha mandado el correo con el enlace; `modo: "enlace"` = Calendly no deja
 * hacerlo desde fuera (su plan gratis): `url` es su página de esa hora con
 * nombre y correo puestos, solo falta confirmar.
 */
export async function reservarLlamada(
  orgId: number,
  datos: { nombre: string; email: string; telefono?: string; inicio: string; url?: string; evento?: string; ubicacion?: string },
  accessToken: string
): Promise<{ ok: boolean; modo?: 'reservada' | 'enlace'; url?: string; motivo?: string; plan?: boolean; codigo?: number; error?: string }> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/agenda/reservar`,
      RequestBodyWithAuthHeader('POST', datos, null, accessToken)
    )
    const cuerpo = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: cuerpo?.detail || 'No se ha podido agendar' }
    return { ok: true, ...cuerpo }
  } catch {
    return { ok: false, error: 'No se ha podido agendar' }
  }
}

/**
 * Cambia la hora de una llamada (31/10): Calendly reserva la nueva y, si sale
 * bien, cancela la vieja. A la persona le llegan de Calendly la cancelación
 * («Hemos cambiado la hora de tu llamada…») y la invitación nueva. `aviso`:
 * la nueva está, pero la vieja no se pudo cancelar.
 */
export const cambiarHoraLlamada = (
  orgId: number,
  datos: {
    cita_id: string
    email: string
    nombre: string
    telefono?: string
    antes: string
    inicio: string
    confirmada: boolean
    evento?: string
    ubicacion?: string
  },
  accessToken: string
) => pedir<{ ok: boolean; cita_id: string; inicio: string; aviso: string }>(`contactos/org/${orgId}/agenda/cambiar`, 'POST', datos, accessToken)

/** Cancela la llamada en Calendly (31/10). `mensaje` = lo que lee la persona. */
export const cancelarLlamada = (orgId: number, c: Cita, mensaje: string, accessToken: string) =>
  pedir<{ ok: boolean }>(
    `contactos/org/${orgId}/agenda/cancelar`,
    'POST',
    { cita_id: c.id, email: c.email, nombre: c.nombre, inicio: c.inicio, mensaje },
    accessToken
  )

export async function getAgenda(orgId: number, accessToken: string, forzar = false): Promise<Agenda | null> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/agenda${forzar ? '?forzar=true' : ''}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

/** Crea un enlace de pago personal: el checkout de la escuela ya rellenado. */
/**
 * Plan de pagos propio: la formación en 3 pagos al mes (14/10/2026). Es una
 * suscripción de Stripe que corta sola al último pago; el acceso se da con
 * el primero. Ver apps/api/src/services/payments/plazos.py.
 */
export interface PlanPagos {
  id: number
  /** activo | fallido | completado | cancelado */
  estado: string
  estado_nombre: string
  cuotas: number
  cuota_cents: number
  /** Lo que cuesta cada pago, en orden: el primero puede ser más alto. */
  partes?: number[]
  total_cents: number
  cuotas_pagadas: number
  pagado_cents: number
  pendiente_cents: number
  moneda: string
  /** Fecha ISO del siguiente cobro (vacía si ya no quedan). */
  proximo_cobro: string
  /** Por qué no entró el último cobro, si no entró. */
  fallo: string
  creado_por: string
  created_at: string
  completado_at: string
  sincronizado_at: string
  pagos: { factura: string; importe_cents: number; fecha: string; numero: number; fuera?: { por: string; nota: string } | null }[]
  /** Un cobro por domiciliación que tarda unos días (no es un fallo). */
  en_camino?: boolean
  /** Stripe cortó la suscripción sin estar pagado entero: lo que falta ya no se cobra solo. */
  cortado?: boolean
  /** «Cobrar lo que falta»: enlaces sueltos de Stripe para los pagos que ya no se cobran solos. */
  cobros?: { factura: string; pagos: number[]; importe_cents: number; url: string; at: string; por: string; estado: string }[]
  /** Pagos de un plan cortado que aún no tienen ningún enlace para pagar. */
  sin_enlace?: number[]
  /** Pagó por adelantado y falta que guarde su tarjeta para el resto. */
  sin_tarjeta?: boolean
  /** «Cerrar el plan» (17/12/2026): devolución, baja… Ya no se le cobra ni se le avisa. */
  cerrado?: { at: string; por: string; motivo: string } | null
  /** Si debe una cuota: desde cuándo y el enlace de Stripe para pagarla. */
  pausa?: { debe: boolean; pagar_url?: string; sin_pagar_desde?: string } | null
}

export interface CondicionesPlazos {
  cuotas: number
  /** La primera cuota. */
  cuota_cents: number
  /** La última: con 497 € en 3, un céntimo menos que las otras. */
  ultima_cents?: number
  total_cents: number
  moneda: string
  /** Lo que cuesta cada pago, en orden: el primero puede ser más alto. */
  pagos?: number[]
}

/** Pregunta a Stripe cómo va un plan (cobros hechos, fallos, próximo cobro). */
export async function comprobarPlazos(
  orgId: number,
  planId: number,
  accessToken: string
): Promise<{ ok: boolean; plan?: PlanPagos; error?: string }> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/plazos/${planId}/comprobar`,
      RequestBodyWithAuthHeader('POST', {}, null, accessToken)
    )
    const cuerpo = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: cuerpo?.detail || 'No se ha podido comprobar' }
    return { ok: true, plan: cuerpo }
  } catch {
    return { ok: false, error: 'No se ha podido comprobar' }
  }
}

export async function crearEnlacePago(
  orgId: number,
  datos: {
    email: string
    first_name: string
    last_name?: string
    phone?: string
    plan?: '' | 'plazos'
    /** Con plan «plazos»: total y número de pagos a medida (de 2 a 6). Sin
     *  total, la persona elige 3 o 4 pagos al abrirlo. */
    total_cents?: number
    cuotas?: number
    /** El primer pago, si es más alto que los demás. */
    primero_cents?: number
  },
  accessToken: string
): Promise<{
  url?: string
  dias?: number
  /** Pago único (o Klarna): el precio firmado en el enlace. */
  precio_cents?: number
  /** «A plazos»: lo que podrá elegir la persona al abrirlo (3 o 4 pagos), o
   *  el único plan si es a medida. */
  opciones?: CondicionesPlazos[]
  /** El total y los pagos los fijó el equipo: la persona no elige nada. */
  a_medida?: boolean
  /** Ya es alumna (pagó o tiene cuenta de alumno). Si ya pagó, al abrir el
   *  enlace no se le cobra: le sale «Ya estás matriculado/a». */
  ya_alumna?: boolean
  error?: string
}> {
  try {
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/enlace-pago`,
      RequestBodyWithAuthHeader('POST', datos, null, accessToken)
    )
    const cuerpo = await res.json().catch(() => ({}))
    if (!res.ok) return { error: cuerpo?.detail || 'No se ha podido crear el enlace' }
    return cuerpo
  } catch {
    return { error: 'No se ha podido crear el enlace' }
  }
}

/**
 * Borra el rastro de una persona que era una prueba (o un lead que no vale):
 * eventos, solicitudes y matrículas sin pagar. No toca pagos, cuentas ni el
 * CRM. Solo administradores.
 */
export async function borrarContacto(
  orgId: number,
  email: string,
  accessToken: string
): Promise<{ ok: boolean; quedan?: { pagadas: number; cuenta: boolean }; error?: string }> {
  try {
    const params = new URLSearchParams({ email })
    const res = await fetch(
      `${getAPIUrl()}contactos/org/${orgId}/contacto?${params.toString()}`,
      RequestBodyWithAuthHeader('DELETE', null, null, accessToken)
    )
    const cuerpo = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: cuerpo?.detail || 'No se ha podido borrar' }
    return { ok: true, quedan: cuerpo?.quedan }
  } catch {
    return { ok: false, error: 'No se ha podido borrar' }
  }
}

/** El texto que se enseña tras borrar, diciendo qué NO se ha tocado. */
export function avisoTrasBorrar(quedan?: { pagadas: number; cuenta: boolean }): string {
  if (!quedan || (!quedan.pagadas && !quedan.cuenta)) return 'Borrado'
  const partes = []
  if (quedan.pagadas) partes.push(quedan.pagadas === 1 ? 'un pago' : `${quedan.pagadas} pagos`)
  if (quedan.cuenta) partes.push('una cuenta en la escuela')
  return `Borrado. Tiene ${partes.join(' y ')}: eso no se borra desde aquí, así que sigue saliendo como alumno.`
}

// ── Seguimiento: notas y "volver a llamar" ────────────────────────────────

export interface NotaContacto {
  id: number
  texto: string
  autor: string
  autor_id: number
  created_at: string
}

export interface VolverALlamar {
  fecha: string
  motivo: string
  autor?: string
}

async function pedir<T>(url: string, metodo: string, cuerpo: unknown, accessToken: string): Promise<{ ok: boolean; datos?: T; error?: string }> {
  try {
    const res = await fetch(`${getAPIUrl()}${url}`, RequestBodyWithAuthHeader(metodo, cuerpo, null, accessToken))
    const datos = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: (datos as any)?.detail || 'No se ha podido guardar' }
    return { ok: true, datos: datos as T }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

export async function getSeguimiento(orgId: number, email: string, accessToken: string) {
  return pedir<{ notas: NotaContacto[]; volver_a_llamar: VolverALlamar | null }>(
    `contactos/org/${orgId}/seguimiento?${new URLSearchParams({ email }).toString()}`,
    'GET',
    null,
    accessToken
  )
}

/**
 * Corrige el nombre y el teléfono de una persona desde su ficha (06/11/2026).
 * No borra lo que dejó: se apunta como un cambio más, con quién lo hizo.
 */
export async function corregirDatos(
  orgId: number,
  datos: { email: string; nombre: string; telefono: string; userId?: number; correo?: string },
  accessToken: string
) {
  return pedir<{ ok: boolean; cambios: string[]; cuenta?: boolean; nombre: string; telefono: string; email?: string }>(
    `contactos/org/${orgId}/contacto/datos`,
    'PUT',
    { email: datos.email, nombre: datos.nombre, apellidos: '', telefono: datos.telefono, user_id: datos.userId || null, correo: datos.correo || '' },
    accessToken
  )
}

export async function anadirNota(orgId: number, email: string, texto: string, accessToken: string) {
  return pedir<NotaContacto>(`contactos/org/${orgId}/notas`, 'POST', { email, texto }, accessToken)
}

export async function borrarNota(orgId: number, notaId: number, accessToken: string) {
  return pedir<{ ok: boolean }>(`contactos/org/${orgId}/notas/${notaId}`, 'DELETE', null, accessToken)
}

export async function ponerRecordatorio(orgId: number, email: string, fecha: string, motivo: string, accessToken: string) {
  return pedir<{ volver_a_llamar: VolverALlamar | null }>(
    `contactos/org/${orgId}/recordatorio`,
    'PUT',
    { email, fecha, motivo },
    accessToken
  )
}

export async function getRecordatorios(orgId: number, accessToken: string): Promise<Record<string, VolverALlamar>> {
  const r = await pedir<{ recordatorios: Record<string, VolverALlamar> }>(
    `contactos/org/${orgId}/recordatorios`,
    'GET',
    null,
    accessToken
  )
  return r.datos?.recordatorios ?? {}
}

// ── Guion de llamada ──────────────────────────────────────────────────────

export async function getGuion(orgId: number, accessToken: string) {
  return pedir<{ texto: string; de_fabrica: boolean }>(`contactos/org/${orgId}/guion`, 'GET', null, accessToken)
}

export async function guardarGuion(orgId: number, texto: string, accessToken: string) {
  return pedir<{ texto: string; de_fabrica: boolean }>(`contactos/org/${orgId}/guion`, 'PUT', { texto }, accessToken)
}

// ── Enfoque: el programa nuevo contado para el closer (25/10/2026) ────────

export async function getEnfoque(orgId: number, accessToken: string) {
  return pedir<{ texto: string; de_fabrica: boolean }>(`contactos/org/${orgId}/enfoque`, 'GET', null, accessToken)
}

export async function guardarEnfoque(orgId: number, texto: string, accessToken: string) {
  return pedir<{ texto: string; de_fabrica: boolean }>(`contactos/org/${orgId}/enfoque`, 'PUT', { texto }, accessToken)
}

/** "AAAA-MM-DD" de hoy en la hora del que mira. */
export function hoyISO(dias = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** "hoy", "mañana", "ayer" o "jue 26 sep". */
export function cuandoLlamar(fecha: string): string {
  if (!fecha) return ''
  if (fecha === hoyISO()) return 'hoy'
  if (fecha === hoyISO(1)) return 'mañana'
  if (fecha === hoyISO(-1)) return 'ayer'
  const d = new Date(`${fecha}T12:00:00`)
  if (Number.isNaN(d.getTime())) return fecha
  return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
}

// ── Quitar de las métricas (pruebas): sigue pudiendo entrar a la escuela ──

export async function quitarDeMetricas(orgId: number, email: string, accessToken: string, motivo: 'prueba' | 'equipo' = 'prueba') {
  return pedir<{ ok: boolean }>(`contactos/org/${orgId}/metricas/excluir`, 'POST', { email, motivo }, accessToken)
}

export async function volverAContar(orgId: number, email: string, accessToken: string) {
  return pedir<{ ok: boolean }>(
    `contactos/org/${orgId}/metricas/excluir?${new URLSearchParams({ email }).toString()}`,
    'DELETE',
    null,
    accessToken
  )
}

// ── Resumen de seguimiento: fechas, notas por persona y últimas notas ─────

export interface NotaReciente {
  id: number
  email: string
  texto: string
  autor: string
  created_at: string
}

export interface ResumenSeguimiento {
  recordatorios: Record<string, VolverALlamar>
  notas_por_email: Record<string, number>
  ultimas_notas: NotaReciente[]
}

export async function getResumenSeguimiento(orgId: number, accessToken: string): Promise<ResumenSeguimiento> {
  const r = await pedir<ResumenSeguimiento>(`contactos/org/${orgId}/seguimiento-resumen`, 'GET', null, accessToken)
  return r.datos ?? { recordatorios: {}, notas_por_email: {}, ultimas_notas: [] }
}

// ── Números de /agendar ───────────────────────────────────────────────────

export interface PasoAgendar {
  empezaron: number
  terminaron: number
  encajan: number
  no_encajan: number
  reservaron: number
}

export async function getEmbudoAgendar(orgId: number, accessToken: string) {
  const r = await pedir<{ '7d': PasoAgendar; '30d': PasoAgendar; total: PasoAgendar }>(
    `contactos/org/${orgId}/agendar-embudo`,
    'GET',
    null,
    accessToken
  )
  return r.datos ?? null
}

// ── Llamadas templadas: gente que mostró interés y se quedó ahí ────────────

export type Templada = {
  id: number
  nombre: string
  telefono: string
  email: string
  /** Solo de quien NO tiene correo; con correo, las notas son las de su ficha. */
  notas: string
  n_notas: number
  ultima_nota: string
  /** Solo en las pendientes: cuánto de caliente está (06/10). La manual manda. */
  temperatura?: Temperatura
  temperatura_auto?: Temperatura
  /** Puesta a mano por el equipo; vacía = automática. */
  temperatura_manual?: Temperatura | ''
  /** Cuándo entró en el flujo según su ficha (su primera matrícula). */
  entro?: string
  /** Lo último que hizo, tal como lo cuenta su ficha. */
  que_hizo?: string
  que_hizo_at?: string
  origen: 'mano' | 'agendar' | 'admision'
  origen_nombre: string
  /** Las automáticas: qué dejó a medias. */
  detalle: string
  estado: 'pendiente' | 'hecha' | 'descartada'
  creado_por: string
  created_at: string
  updated_at: string
  hecha_at: string
}

/** Rojo (menos de 48 h), amarillo (hasta 7 días), verde (más). */
export type Temperatura = 'caliente' | 'templado' | 'frio'

export type DatosTemplada = Partial<Pick<Templada, 'nombre' | 'telefono' | 'email' | 'notas' | 'estado'>> & {
  /** caliente · templado · frio, o '' para volver a la automática. */
  temperatura?: Temperatura | ''
}

export const getTempladas = (orgId: number, accessToken: string) =>
  pedir<{ pendientes: Templada[]; cerradas: Templada[] }>(`contactos/org/${orgId}/templadas`, 'GET', null, accessToken)

export const crearTemplada = (orgId: number, datos: DatosTemplada, accessToken: string) =>
  pedir<{ templada: Templada }>(`contactos/org/${orgId}/templadas`, 'POST', datos, accessToken)

export const cambiarTemplada = (orgId: number, id: number, datos: DatosTemplada, accessToken: string) =>
  pedir<{ templada: Templada }>(`contactos/org/${orgId}/templadas/${id}`, 'PUT', datos, accessToken)

/** Desde la ficha: a la lista, pendiente. Si ya estaba, no se duplica. */
export const mandarATemplada = (
  orgId: number,
  datos: { email: string; nombre?: string; telefono?: string },
  accessToken: string
) => pedir<{ ya_estaba: boolean; templada: Templada }>(`contactos/org/${orgId}/templadas/mandar`, 'POST', datos, accessToken)

export const quitarTemplada = (orgId: number, id: number, accessToken: string) =>
  pedir<{ borrada: boolean }>(`contactos/org/${orgId}/templadas/${id}`, 'DELETE', null, accessToken)

// ── Reservar plaza con señal y cobrar el resto (06/10/2026) ──────────────
// Ver services/payments/reservas.py en la API.

export type PagoReserva = {
  id: number
  tipo: 'senal' | 'parcial' | 'resto' | 'unico'
  /** «Señal (reserva de plaza)», «Pago parcial», «Pago restante», «Pago único». */
  nombre: string
  importe_cents: number
  /** pendiente = enlace abierto y sin pagar todavía. */
  estado: 'pendiente' | 'pagado' | 'caducado'
  creado_por: string
  created_at: string
  paid_at: string
}

export type Reserva = {
  id: number
  email: string
  nombre: string
  telefono: string
  /** financiada: lo pagado pasó a ser un pago adelantado y el resto va a plazos. */
  estado: 'abierta' | 'completada' | 'cancelada' | 'financiada'
  total_cents: number
  pagado_cents: number
  pendiente_cents: number
  moneda: string
  creado_por: string
  created_at: string
  completada_at: string
  cancelada_at: string
  /** Si el resto se financia, el día del primer cobro. */
  primer_cobro?: string
  pagos: PagoReserva[]
}

export type EnlaceReserva = {
  url: string
  dias: number
  tipo: 'senal' | 'parcial' | 'resto' | 'unico'
  importe_cents: number
  reserva: Reserva
}

export type MetodoMollie = { id: string; nombre: string; min_cents: number; max_cents: number }

export const getPrecioReserva = (orgId: number, accessToken: string) =>
  pedir<{ total_cents: number; moneda: string; senal_cents: number; mollie?: { activo: boolean; pruebas: boolean; metodos: MetodoMollie[] | null } }>(`contactos/org/${orgId}/reserva/precio`, 'GET', null, accessToken)

export const crearEnlaceReserva = (
  orgId: number,
  datos: { email: string; first_name: string; last_name?: string; phone?: string; importe_cents: number; total_cents?: number; metodo?: 'mollie' },
  accessToken: string
) => pedir<EnlaceReserva>(`contactos/org/${orgId}/reserva/enlace`, 'POST', datos, accessToken)

export const getReservas = (orgId: number, accessToken: string) =>
  pedir<{ reservas: Reserva[] }>(`contactos/org/${orgId}/reservas`, 'GET', null, accessToken)

export const cambiarTotalReserva = (orgId: number, id: number, total_cents: number, accessToken: string) =>
  pedir<Reserva>(`contactos/org/${orgId}/reserva/${id}`, 'PUT', { total_cents }, accessToken)

/** La señal pasa a ser un pago adelantado: entra hoy y el resto, cada mes (30/12/2026). */
export const financiarResto = (orgId: number, id: number, meses: number, accessToken: string) =>
  pedir<{ url: string; dias: number; correo: boolean; plan: PlanPagos; reserva: Reserva }>(
    `contactos/org/${orgId}/reserva/${id}/financiar`,
    'POST',
    { meses },
    accessToken
  )

/** El enlace para que guarde su tarjeta, si aún no lo ha hecho. */
export const getEnlaceTarjeta = (orgId: number, planId: number, accessToken: string) =>
  pedir<{ url: string; dias: number }>(`contactos/org/${orgId}/plazos/${planId}/enlace-tarjeta`, 'GET', null, accessToken)

export const cancelarReserva = (orgId: number, id: number, accessToken: string) =>
  pedir<Reserva>(`contactos/org/${orgId}/reserva/${id}`, 'DELETE', null, accessToken)

// ── Grabaciones de llamadas (13/12/2026) ──────────────────────────────────

export interface LlamadaGrabada {
  cita_id: string
  email: string
  nombre: string
  inicio: string
  evento: string
  plataforma: string
  closer_id: number
  closer: string
  resultado: string
  resultado_nombre: string
  nota: string
  apuntado_por: string
  alumno: boolean
  url: string
  url_origen: string
  url_donde: string
  url_por: string
  url_at: string
  notas?: NotaLlamada[]
}

export interface NotaLlamada {
  id: number
  cita_id: string
  autor_id: number
  autor: string
  respuestas: Record<string, string | string[]>
  texto: string
  created_at: string
  updated_at: string
}

export interface PreguntaLlamada {
  id: string
  tipo: 'elegir' | 'texto' | 'corto'
  titulo: string
}

export const getGrabaciones = (orgId: number, accessToken: string) =>
  pedir<{
    llamadas: LlamadaGrabada[]
    sin_apuntar: LlamadaGrabada[]
    aviso: string
    yo: number
    preguntas?: PreguntaLlamada[]
    objeciones?: { id: string; nombre: string }[]
    objeciones_mas?: { id: string; nombre: string; llamadas: number }[]
  }>(
    `contactos/org/${orgId}/grabaciones`,
    'GET',
    null,
    accessToken
  )

export const ponerGrabacion = (orgId: number, citaId: string, url: string, accessToken: string) =>
  pedir<{ ok: boolean; url: string; url_donde: string; url_por: string; url_at: string; url_origen: string }>(
    `contactos/org/${orgId}/grabaciones/${encodeURIComponent(citaId)}`,
    'PUT',
    { url },
    accessToken
  )

/** Notas del equipo en una llamada grabada (13/12/2026). Sin id = nueva. */
export const guardarNotaLlamada = (
  orgId: number,
  citaId: string,
  datos: { respuestas: Record<string, string | string[]>; texto: string },
  accessToken: string,
  notaId?: number
) =>
  pedir<NotaLlamada>(
    `contactos/org/${orgId}/grabaciones/${encodeURIComponent(citaId)}/notas${notaId ? `/${notaId}` : ''}`,
    notaId ? 'PUT' : 'POST',
    datos,
    accessToken
  )

export const borrarNotaLlamada = (orgId: number, citaId: string, notaId: number, accessToken: string) =>
  pedir<{ ok: boolean }>(
    `contactos/org/${orgId}/grabaciones/${encodeURIComponent(citaId)}/notas/${notaId}`,
    'DELETE',
    null,
    accessToken
  )
