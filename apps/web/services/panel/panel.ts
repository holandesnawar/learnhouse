'use client'
import type { Templada, Temperatura } from '@services/stats/contactos'
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'
import type { NotaContacto, VolverALlamar } from '@services/stats/contactos'

/**
 * Panel de negocio: kanban de matrículas, ficha completa del cliente y tareas.
 * Lo que devuelve el servidor sale de `apps/api/src/services/panel/`.
 */

export type EtapaTablero =
  | 'nuevo'
  | 'llamar'
  | 'no-contesta'
  | 'contactado'
  | 'agendado'
  | 'seguimiento'
  | 'pendiente-pago'
  | 'no-show'
  | 'mas-adelante'
  | 'descartado'
  | 'alumno'
export type Canal = '' | 'whatsapp' | 'llamada' | 'email' | 'instagram' | 'otro'

export const CANALES: { id: Canal; nombre: string }[] = [
  { id: 'whatsapp', nombre: 'WhatsApp' },
  { id: 'llamada', nombre: 'Llamada' },
  { id: 'email', nombre: 'Correo' },
  { id: 'instagram', nombre: 'Instagram' },
  { id: 'otro', nombre: 'Otro' },
]
export const NOMBRE_CANAL: Record<string, string> = Object.fromEntries(CANALES.map((c) => [c.id, c.nombre]))

export interface Tarjeta {
  /** El correo; o «llamada:<id>» en las sueltas (de Llamadas, sin ficha). */
  id: string
  email: string
  nombre: string
  telefono: string
  etapa: EtapaTablero
  canal: Canal
  motivo: string
  desde: string
  movido_por: string
  vio_precio: boolean
  vino_de: string
  que_hizo: string
  utm_campaign: string
  /** De dónde viene, corto: «Anuncio Meta», «Web · inicio», «Guía»… */
  origen?: string
  fuera_de_metricas: boolean
  /** Día que pidió plaza o llegó al pago: ordena las columnas (lo nuevo arriba). */
  llegada: string
  /** Fuera del tablero: quitada a mano o fuera de los números (prueba). */
  oculto: boolean
  tareas: number
  /** Notas del equipo sobre esta persona, y la última (para el aviso de la tarjeta). */
  notas: number
  ultima_nota: string
  /** Plaza reservada con señal: lo pagado y lo que le falta (sin acceso aún). */
  reserva?: { pagado_cents: number; total_cents: number; pendiente_cents: number } | null
  /** En Nuevo y Por llamar, si está pendiente en Llamadas: su fila (dónde se quedó, temperatura a mano). */
  llamada?: Templada | null
  /** Rojo (llamar ya), amarillo o verde, por cuándo llegó (o puesta a mano en Llamadas). */
  temperatura?: Temperatura
  /** De Llamadas sin ficha (apuntada a mano solo con el móvil): no se arrastra. */
  suelta?: boolean
  /** La fecha de volver a llamar, si la tiene. */
  volver_a_llamar?: VolverALlamar | null
  /** La llamada de Calendly que la tiene en Agendado (14/10): reservó después
   *  del último movimiento a mano. */
  cita?: { inicio: string; id: string; confirmada?: boolean; /** Cuántos de sus tres WhatsApp se le han mandado (02/11). */ whatsapp?: number } | null
  /** Leads (del embudo a la llamada) o Ventas (de la llamada al cobro), 22/10. */
  mesa?: 'leads' | 'ventas'
  /** El closer que lleva su llamada (0 = sin asignar). */
  closer_id?: number
  closer?: string
  /** Viene de Black Friday (29/10): compró el ebook o solo desbloqueó la oferta. */
  /** Su grupo de Black Friday (24/11, services/panel/black_friday.py → grupo), del más caliente al más frío. */
  black_friday?: '' | 'ebook-plaza' | 'plaza' | 'ebook' | 'lista'
  /** En qué intento de contacto va (08/11): 0 = ninguno apuntado, 1-3. */
  intentos?: number
  /** Cuándo fue el último seguimiento apuntado (24/12). */
  intento_at?: string
  /** «Más adelante» (24/12, services/panel/mas_adelante.py): mes en que quiere
   *  empezar («2027-03»), nivel que le interesa, día en que vuelve y si ya ha vuelto. */
  empieza_mes?: string
  nivel_interes?: string
  vuelve_el?: string
  ha_vuelto?: boolean
  /** Se apuntó en la web a la lista de espera de intermedio (27/12). */
  en_lista_intermedio?: boolean
}

/** Los intentos de contacto de «Contactado» (08/11, services/panel/intentos.py). */
export type PasoIntento = { autor: string; cuando: string; nota: string } | null
export interface Intentos {
  nivel: number
  intentos: { intento: number; llamada: PasoIntento; whatsapp: PasoIntento }[]
}

export async function apuntarIntento(orgId: number, token: string, email: string, intento: number, que: 'llamada' | 'whatsapp', nota = '') {
  const r = await fetch(`${getAPIUrl()}panel/org/${orgId}/intentos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include',
    body: JSON.stringify({ email, intento, que, nota }),
  })
  if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.detail || 'No se ha podido apuntar')
  return r.json()
}

export async function quitarIntento(orgId: number, token: string, email: string, intento: number, que: 'llamada' | 'whatsapp') {
  const q = new URLSearchParams({ email, intento: String(intento), que })
  const r = await fetch(`${getAPIUrl()}panel/org/${orgId}/intentos?${q}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'include',
  })
  if (!r.ok) throw new Error('No se ha podido quitar')
  return r.json()
}

export interface Tablero {
  etapas: { id: EtapaTablero; nombre: string }[]
  tarjetas: Tarjeta[]
}

export interface Tarea {
  id: number
  titulo: string
  notas: string
  fecha: string
  prioridad: 'normal' | 'alta'
  estado: 'pendiente' | 'hecha'
  asignado_id: number
  asignado: string
  creado_por_id: number
  creado_por: string
  email: string
  created_at: string
  done_at: string
  /** «flotar» (mantener a flote) o «mover» (hacer avanzar), 22/11/2026. */
  tipo?: '' | 'flotar' | 'mover'
}

/** Flotar contra mover de quien mira, esta semana (lunes a domingo). */
export interface BalanceTareas {
  desde: string
  hechas: { flotar: number; mover: number; sin: number }
  pendientes: { flotar: number; mover: number; sin: number }
  flotar_pct: number
  mover_pct: number
}

export interface MiembroEquipo {
  id: number
  nombre: string
  rol: string
  email: string
}

export interface ItemLinea {
  tipo: 'evento' | 'correo' | 'nota' | 'tarea'
  cuando: string
  texto: string
  kind?: string
  ok?: boolean
  autor?: string
  estado?: string
}

/** Black Friday en la ficha (services/panel/black_friday.py → resumen, 29/10):
 *  de dónde vino, si tiene el ebook y qué correos de systeme.io le han llegado
 *  (por el calendario de la campaña: abrir un correo no se puede saber). */
export interface BlackFridayFicha {
  estado: '' | 'ebook' | 'lista' | 'empezo-ebook'
  titulo: string
  desbloqueo: { cuando: string; via: string } | null
  ebook: { cuando: string; via: string } | null
  empezo_ebook: string
  /** «Compradores», «No compradores» o vacío (fuera, o sin campaña). */
  campana: string
  /** Si los correos aún no están encendidos, o entró antes de encenderlos. */
  aviso: string
  salida: { motivo: string; cuando: string } | null
  correos: { id: string; asunto: string; cuando: string; campana: string }[]
  proximo: { id: string; asunto: string; cuando: string } | null
  /** Los correos en los que pulsó el botón. */
  volvio_por: { id: string; asunto: string; cuando: string }[]
  paginas: { id: string; nombre: string }[]
  /** Dónde está con la llamada («Reservó su llamada», «Empezó el formulario…»). */
  llamada: string
}

/** El proceso de admisión de una persona (services/panel/cliente.py → proceso_admision). */
export interface ProcesoAdmision {
  terminado: boolean
  cuando: string
  apto: boolean | null
  motivo_fuera: string
  reservo: boolean
  video: '' | 'empezado' | 'visto'
  embudo: '' | 'admision'
  ultima: string
  /** Dónde se quedó, en una frase. */
  resumen: string
  respuestas: { pregunta: string; respuesta: string }[]
}

export interface FichaCliente {
  /** Los intentos de contacto de «Contactado» (08/11). */
  intentos?: Intentos
  email: string
  nombre: string
  telefono: string
  etapa_contacto: string
  tablero: Tarjeta
  vio_precio: boolean
  /** Por qué ha visto el precio, en una frase (vacío si no lo ha visto). */
  precio_por?: string
  vino_de: string
  /** «Ads» u «Orgánico» (`canal_de` en pipeline.py): `detalle` dice por dónde
   *  («Meta · VSL A», «Setter · Laura», «Instagram · historias») y `antes`, si
   *  llegó por un anuncio, por dónde había llegado antes sin él. */
  canal?: { canal: 'ads' | 'organico'; detalle: string; antes: string }
  /** `correo`: el asunto si el último enlace era el botón de un correo (29/10). */
  utm: { source: string; medium: string; campaign: string; content?: string; content_meta?: string; term?: string; placement?: string; correo?: string }
  etiquetas: string[]
  fuera_de_metricas: boolean
  primer_contacto: { kind: string; que: string; when: string }
  paginas: { id: string; nombre: string; precio: boolean }[]
  /** Lo que contestó en las preguntas de admisión (o de /agendar) y dónde se
   *  quedó. null si nunca empezó el proceso. */
  admision?: ProcesoAdmision | null
  /** Si pasó por la campaña de Black Friday (null si no). */
  black_friday?: BlackFridayFicha | null
  /** «Mijn eerste week», el reto de 7 días (apps/api/src/services/reto/reto.py). */
  reto?: RetoFicha | null
  pagos: { fecha: string; importe_cents: number; moneda: string; producto: string }[]
  total_pagado_cents: number
  correos: { asunto: string; ok: boolean; created_at: string }[]
  notas: NotaContacto[]
  volver_a_llamar: VolverALlamar | null
  tareas: Tarea[]
  /** Sus llamadas de Calendly, pasadas y próximas, con lo que pasó. */
  llamadas: import('@services/stats/contactos').Cita[]
  /** Por dónde va en la formación (null si no tiene cuenta). */
  avance?: AvanceAlumno | null
  /** Su fila en Llamadas templadas, si la tiene. */
  templada?: Templada | null
  /** Plaza reservada con señal (la abierta, o la última si no hay ninguna abierta). */
  reserva?: import('@services/stats/contactos').Reserva | null
  /** Su plan de pagos propio en 3 plazos (el vivo, o el último). */
  plan_pagos?: import('@services/stats/contactos').PlanPagos | null
  /** Solo administradores. */
  systeme: { ok: boolean; motivo?: string; existe?: boolean; etiquetas: string[]; campos: { slug: string; valor: string }[] } | null
  linea: ItemLinea[]
  /** La cuenta de la escuela con ESTE correo (null si no tiene, o entra con otro). */
  user_id?: number | null
  /** Vendido ≠ cobrado (22/11/2026). Solo administradores y solo si tiene una matrícula pagada. */
  venta?: { vendido_cents: number; cobrado_cents: number; por_cobrar_cents: number } | null
  /** La comisión del closer de esta venta (solo administradores). */
  comision?: ComisionVenta | null
  porcentajes_comision?: number[]
}

type Resp<T> = { ok: boolean; datos?: T; error?: string }

async function pedir<T>(url: string, metodo: string, cuerpo: unknown, accessToken: string): Promise<Resp<T>> {
  try {
    const init = RequestBodyWithAuthHeader(metodo, cuerpo, null, accessToken)
    // `RequestBodyWithAuthHeader` no manda el cuerpo en los PATCH (solo POST,
    // PUT y DELETE): cambiar o marcar una tarea daba 422 (22/11/2026).
    if (metodo === 'PATCH' && cuerpo !== null) init.body = JSON.stringify(cuerpo)
    const res = await fetch(`${getAPIUrl()}${url}`, init)
    const datos = await res.json().catch(() => ({}))
    if (!res.ok) {
      // Un 422 de FastAPI trae una lista de objetos: pintarla rompe la página.
      const detalle = (datos as any)?.detail
      return { ok: false, error: typeof detalle === 'string' && detalle ? detalle : 'No se ha podido hacer' }
    }
    return { ok: true, datos: datos as T }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

export const getTablero = (orgId: number, t: string) => pedir<Tablero>(`panel/org/${orgId}/tablero`, 'GET', null, t)

export const moverTarjeta = (
  orgId: number,
  // nombre y teléfono: por si, al ir a Seguimiento, entra nueva en Llamadas.
  cambio: { email: string; etapa: EtapaTablero; canal?: Canal; motivo?: string; nombre?: string; telefono?: string; /** Solo a «Más adelante». */ fecha?: string; mes?: string; nivel?: string; nota?: string },
  t: string
) => pedir<{ ok: boolean }>(`panel/org/${orgId}/tablero`, 'PUT', cambio, t)

/** Le pone (o le quita, con 0) el closer que lleva su llamada. `mesa`: desde
 *  qué mesa se asigna (en Leads aún no hay llamada y el correo lo dice). */
/** Lo que contesta el servidor cuando un closer cambia el closer de un lead que
 *  ya tenía uno sin decir por qué (19/12/2026). Empieza siempre igual. */
export const FALTA_MOTIVO = 'Falta el motivo del cambio de closer'

/**
 * Le pone (o le quita) el closer. Si el lead YA tenía otro closer y quien lo
 * cambia no es administrador, el servidor pide un motivo: aquí se pregunta en
 * una ventana y se vuelve a mandar con él (a los administradores les llega un
 * correo con el cambio y el motivo). Si se cancela la ventana, no se cambia
 * nada y vuelve `{ ok: false, cancelado: true }`, sin mensaje de error.
 */
export const asignarCloser = async (
  orgId: number,
  email: string,
  closerId: number,
  t: string,
  mesa: 'leads' | 'ventas' | '' = ''
): Promise<Resp<{ ok: boolean; closer_id: number; closer: string; avisado?: boolean }> & { cancelado?: boolean }> => {
  const mandar = (motivo = '') =>
    pedir<{ ok: boolean; closer_id: number; closer: string; avisado?: boolean }>(
      `panel/org/${orgId}/tablero/asignar`,
      'PUT',
      { email, closer_id: closerId, mesa, motivo },
      t
    )
  const r = await mandar()
  if (r.ok || !String(r.error || '').startsWith(FALTA_MOTIVO)) return r
  const { preguntarTexto } = await import('@/lib/nawar/confirmar')
  const lleva = String(r.error).slice(FALTA_MOTIVO.length).replace(/^[\s:(]+|[)\s.]+$/g, '')
  const motivo = await preguntarTexto(lleva ? `Este lead ya lo lleva ${lleva}` : 'Este lead ya tiene closer', {
    ayuda: '¿Por qué cambias el closer? Escribe el motivo antes de cambiarlo.',
    boton: 'Cambiar el closer',
    largo: true,
    placeholder: 'Por ejemplo: me escribió a mí por WhatsApp y ya estoy hablando con él.',
  })
  if (!motivo) return { ok: false, error: '', cancelado: true }
  return mandar(motivo)
}

/** Quién reparte las llamadas (0 = nadie: avisa a los administradores) y el equipo. */
export const getReparto = (orgId: number, t: string) =>
  pedir<{
    repartidor_id: number
    calendly?: Record<string, string>
    avisar?: Record<string, string>
    equipo: MiembroEquipo[]
    yo: number
    ultima_reserva?: UltimaReserva | null
  }>(
    `panel/org/${orgId}/reparto`,
    'GET',
    null,
    t
  )

export const guardarReparto = (orgId: number, repartidorId: number, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/reparto`, 'PUT', { repartidor_id: repartidorId }, t)

/** El correo de Calendly de cada closer (31/10, Calendly Teams): {id: correo}.
 *  Con eso la escuela sabe a quién le dio Calendly cada llamada. Y `avisar`
 *  (04/11): a qué correo le escribe la escuela a ese closer cuando Calendly le
 *  da una llamada, solo para quien no recibe el aviso de Calendly. */
export const guardarCorreosCalendly = (
  orgId: number,
  calendly: Record<string, string>,
  avisar: Record<string, string>,
  t: string
) =>
  pedir<{ ok: boolean; calendly: Record<string, string>; avisar: Record<string, string> }>(
    `panel/org/${orgId}/reparto`,
    'PUT',
    { calendly, avisar },
    t
  )

/** Quitar del tablero (o devolver) sin borrar nada. Solo administradores. */
export const ocultarTarjeta = (orgId: number, email: string, oculto: boolean, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/tablero/ocultar`, 'PUT', { email, oculto }, t)

export const getFichaCliente = (orgId: number, email: string, t: string) =>
  pedir<FichaCliente>(`panel/org/${orgId}/cliente?${new URLSearchParams({ email }).toString()}`, 'GET', null, t)

export const getEquipo = (orgId: number, t: string) =>
  pedir<{ equipo: MiembroEquipo[]; yo: number }>(`panel/org/${orgId}/equipo`, 'GET', null, t)

export const getTareas = (orgId: number, t: string, filtro: { email?: string; pendientes?: boolean } = {}) => {
  const q = new URLSearchParams()
  if (filtro.email) q.set('email', filtro.email)
  if (filtro.pendientes) q.set('pendientes', 'true')
  return pedir<{ tareas: Tarea[]; yo: number; es_admin: boolean; balance?: BalanceTareas }>(
    `panel/org/${orgId}/tareas?${q.toString()}`,
    'GET',
    null,
    t
  )
}

export type TareaNueva = Partial<Pick<Tarea, 'titulo' | 'notas' | 'fecha' | 'prioridad' | 'asignado_id' | 'email' | 'estado' | 'tipo'>>

export const crearTarea = (orgId: number, datos: TareaNueva, t: string) =>
  pedir<{ tarea: Tarea }>(`panel/org/${orgId}/tareas`, 'POST', datos, t)

export const cambiarTarea = (orgId: number, id: number, datos: TareaNueva, t: string) =>
  pedir<{ tarea: Tarea }>(`panel/org/${orgId}/tareas/${id}`, 'PATCH', datos, t)

export const borrarTarea = (orgId: number, id: number, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/tareas/${id}`, 'DELETE', null, t)

/** "hace 3 días", "hoy", "ayer". */
export function haceCuanto(cuando: string): string {
  if (!cuando) return ''
  const d = new Date(cuando.includes('T') && !/[zZ]|[+-]\d\d:?\d\d$/.test(cuando) ? `${cuando}Z` : cuando)
  if (Number.isNaN(d.getTime())) return ''
  const dias = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (dias <= 0) return 'hoy'
  if (dias === 1) return 'ayer'
  if (dias < 30) return `hace ${dias} días`
  const meses = Math.floor(dias / 30)
  return meses === 1 ? 'hace 1 mes' : `hace ${meses} meses`
}

export function fechaCorta(cuando: string): string {
  if (!cuando) return ''
  const d = new Date(cuando.length === 10 ? `${cuando}T12:00:00` : cuando)
  if (Number.isNaN(d.getTime())) return cuando
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}

// Con el punto de los miles también en 1.000-9.999 («2.388 €»): en español
// el navegador no lo pone hasta 10.000 y las cifras del panel se leían peor.
export const euros = (cents: number) =>
  `${(cents / 100).toLocaleString('es-ES', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2, useGrouping: 'always' } as Intl.NumberFormatOptions)} €`

export interface Cliente {
  email: string
  nombre: string
  telefono: string
  /** Lo COBRADO hasta hoy (lo que ha entrado). */
  total_cents: number
  /** Vendido ≠ cobrado (22/11/2026): con plazos, lo vendido es el total del plan. */
  vendido_cents?: number
  cobrado_cents?: number
  por_cobrar_cents?: number
  pagos: number
  ultimo_pago: string
  primer_pago: string
  productos: string[]
  tiene_cuenta: boolean
  ultima_visita: string
  /** Por dónde va en la formación (sin el reparto por módulo). */
  avance: Omit<AvanceAlumno, 'modulos'> | null
  /** Si paga en 3 plazos: cuántos lleva y si alguno no entró. */
  plazos?: Pick<
    import('@services/stats/contactos').PlanPagos,
    'estado' | 'estado_nombre' | 'cuotas' | 'cuotas_pagadas' | 'total_cents' | 'pendiente_cents' | 'proximo_cobro' | 'fallo'
  > | null
  /** La comisión del closer de esta venta (27/10, solo administradores). */
  comision?: ComisionVenta | null
}

/** ¿Pagada la comisión del closer? Ver apps/api/src/services/panel/comisiones.py. */
export interface ComisionVenta {
  pagada: { importe_cents: number; cuando: string; por: string; nota?: string } | null
  /** Sobre qué se calcula: el TOTAL de la venta (con plazos, el del plan). */
  base_cents: number
  /** El % con el que se calcula: el elegido a mano para esta venta o, si no, el del día del primer pago (Visión → Ajustes). */
  pct: number
  /** El % se puso a mano en esta venta (p. ej. 18 % si el closer la seteó). */
  pct_elegido?: boolean
  /** El % de los tramos de Visión para el día del primer pago. */
  pct_tramo?: number
  /** Lo que le toca, aproximado: ese % sobre el total de la venta. */
  estimada_cents: number
  /** Pasó por una llamada: solo esas cuentan como pendientes. */
  con_llamada: boolean
  closer: string
}

export interface ComisionesCloser {
  closer: string
  pendientes: number
  pendiente_cents: number
  pagadas: number
  pagado_cents: number
  emails: string[]
}

/**
 * Avance en la formación, contado por CLASES del curso (cada sección de una
 * lección es una clase). Ver apps/api/src/services/panel/avance.py.
 */
export interface AvanceAlumno {
  hechas: number
  total: number
  pct: number
  /** La última que terminó (por fecha). */
  ultima: { modulo: string; clase: string; fecha: string } | null
  /** La primera que le falta, en el orden del curso. */
  siguiente: { modulo: string; clase: string } | null
  modulos: { nombre: string; hechas: number; total: number }[]
}

export const getClientes = (orgId: number, t: string) =>
  pedir<{ clientes: Cliente[]; total_cents: number; vendido_cents?: number; cobrado_cents?: number; por_cobrar_cents?: number; n: number; comisiones?: ComisionesCloser[]; porcentajes_comision?: number[] }>(
    `panel/org/${orgId}/clientes`,
    'GET',
    null,
    t
  )

export const marcarComision = (orgId: number, email: string, importe_cents: number, t: string, pct?: number | null) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/comisiones`, 'POST', { email, importe_cents, ...(pct ? { pct } : {}) }, t)

/** El % de comisión de una venta (0 = el de los tramos de Visión). 24/11/2026. */
export const elegirPctComision = (orgId: number, email: string, pct: number, t: string) =>
  pedir<{ ok: boolean; pct: number }>(`panel/org/${orgId}/comisiones/pct`, 'PUT', { email, pct }, t)

export const marcarComisiones = (orgId: number, emails: string[], t: string) =>
  pedir<{ ok: boolean; marcadas: number }>(`panel/org/${orgId}/comisiones/todas`, 'POST', { emails }, t)

export const quitarComision = (orgId: number, email: string, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/comisiones?email=${encodeURIComponent(email)}`, 'DELETE', null, t)

/** Un alumno en Panel → Alumnos → Progreso. Ver apps/api/src/services/panel/alumnos.py. */
export interface AlumnoProgreso {
  user_id: number
  nombre: string
  email: string
  alta: string
  /** ISO en UTC con hora ("…T18:05:00Z") o solo el día ("2026-10-04"). */
  ultima_entrada: string
  /** Dónde se quedó: la última clase que abrió o terminó. */
  donde: { modulo: string; clase: string; cuando: string; como: 'abrio' | 'termino' | 'repaso' } | null
  siguiente: { modulo: string; clase: string } | null
  hechas: number
  total: number
  pct: number
  modulos: { nombre: string; hechas: number; total: number }[]
  dias_que_entro: number
  entradas_7d: number
  racha: number
  estado: { id: 'activo' | 'enfriando' | 'descolgado' | 'sin-empezar' | 'nunca'; texto: string; dias: number | null }
  /** La clase a la que lleva "Seguir donde lo dejé" en el recordatorio. */
  seguir_uuid: string
  ultimo_recordatorio: { sent_at: string; tipo: string; por: string } | null
  /** El resumen semanal: si se dio de baja y cuándo recibió el último. */
  resumen?: { baja: boolean; ultimo: string }
  /** El WhatsApp que dejó al matricularse. */
  telefono?: string
  /** Su objetivo y sus días de estudio, si los ha rellenado. */
  /** El vídeo de bienvenida (24/11/2026): fecha en que lo marcó visto, «curso» si lo vio en la formación, o vacío. */
  bienvenida?: string
  plan?: {
    objetivo: string
    texto: string
    dias: string
    hora: string
    minutos: number
    /** «Para conocerte»: de_donde, vive_en, problema, en_4_meses (solo lo contestado). */
    conocerte?: Record<string, string>
    conocerte_at?: string
  } | null
  /** Lo que sacó en los ejercicios de cada lectura semanal (la más nueva primero). */
  lecturas?: { id: string; titulo: string; semana: string; aciertos: number; total: number; mejor?: number; veces?: number; ultima?: string }[]
  /** ¿Lleva dos semanas o más sin terminar ninguna clase de la formación? */
  sin_avanzar?: { atascado: boolean; dias: number | null; desde: string; sin_empezar: boolean; escrito_hace_poco?: boolean }
  /** Entró desde el 10/10/2026: la formación se le abre por avance. */
  por_avance: boolean
  /** Solo si va por avance: cada módulo con su candado. Ver apps/api/src/services/courses/avance_modulos.py. */
  aperturas: AperturaModulo[]
}

export interface AperturaModulo {
  uuid: string
  nombre: string
  numero: number | null
  abierto: boolean
  /** entrada = desde el primer día; avance = lo abrió su avance; mano = lo abrió el equipo. */
  como: 'entrada' | 'avance' | 'mano' | 'empezado' | null
  /** Cuándo se abrió (o se abrirá, si ya solo falta tiempo). ISO con Z. */
  abre: string | null
  /** La primera fecha en que podría abrirse, si aún no ha llegado. */
  fecha_minima: string | null
  /** Por qué sigue cerrado ("Se abre cuando termine el módulo 2: le faltan 3 clases."). */
  motivo: string | null
  hechas: number
  necesarias: number
  total: number
}

export const abrirModulo = (orgId: number, userId: number, chapterUuid: string, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/alumnos/${userId}/modulos/${encodeURIComponent(chapterUuid)}/abrir`, 'POST', {}, t)

export const quitarAperturaModulo = (orgId: number, userId: number, chapterUuid: string, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/alumnos/${userId}/modulos/${encodeURIComponent(chapterUuid)}/abrir`, 'DELETE', null, t)

export type TipoRecordatorio = 'tres_dias' | 'semana'
export interface PlantillasRecordatorio {
  tres_dias: { asunto: string; texto: string }
  semana: { asunto: string; texto: string }
  botones: { seguir: string; victoria: string; consulta: string }
  /** A dónde llevan: una ruta de la escuela ("/community/…") o una dirección entera. */
  enlaces: { victoria: string; consulta: string }
}

export const getPlantillasRecordatorio = (orgId: number, t: string) =>
  pedir<{ plantillas: PlantillasRecordatorio; de_fabrica: PlantillasRecordatorio }>(`panel/org/${orgId}/recordatorio/plantillas`, 'GET', null, t)

export const guardarPlantillasRecordatorio = (orgId: number, datos: PlantillasRecordatorio, t: string) =>
  pedir<{ plantillas: PlantillasRecordatorio; de_fabrica: PlantillasRecordatorio }>(`panel/org/${orgId}/recordatorio/plantillas`, 'PUT', datos, t)

export const vistaRecordatorio = (orgId: number, userId: number, datos: { tipo: TipoRecordatorio; asunto: string; texto: string }, t: string) =>
  pedir<{ para: string; asunto: string; html: string }>(`panel/org/${orgId}/recordatorio/${userId}/vista`, 'POST', datos, t)

export interface RecordatorioAuto {
  activo: boolean
  cambiado_en: string
  por: string
  dias: number
  le_tocaria_hoy: { user_id: number; nombre: string; email: string; ultima_entrada: string; dias: number | null }[]
  testers: { grupo: string; cuentas: number }
}

export const getRecordatorioAuto = (orgId: number, t: string) =>
  pedir<RecordatorioAuto>(`panel/org/${orgId}/recordatorio-auto`, 'GET', null, t)

export const guardarRecordatorioAuto = (orgId: number, activo: boolean, t: string) =>
  pedir<{ activo: boolean }>(`panel/org/${orgId}/recordatorio-auto`, 'PUT', { activo }, t)

export const vistaRecordatorioAuto = (orgId: number, datos: { asunto: string; texto: string; a_mi?: boolean }, t: string) =>
  pedir<{ para: string; asunto: string; html: string }>(`panel/org/${orgId}/recordatorio-auto/vista`, 'POST', datos, t)

/** El resumen semanal por correo (apps/api/src/services/notifications/resumen_semanal.py). */
export interface ResumenSemanalLinea {
  user_id: number
  nombre: string
  email: string
  /** Qué partes lleva el suyo: «clase», «formación», «tarea», «corrección», «lectura». */
  partes: string[]
  motivo?: string
  motivo_texto?: string
}

export interface ResumenSemanalPanel {
  activo: boolean
  cambiado_en: string
  por: string
  /** El lunes en que sale el próximo (AAAA-MM-DD). */
  proximo: string
  le_tocaria: ResumenSemanalLinea[]
  no_les_toca: ResumenSemanalLinea[]
  alumnos: number
}

export const getResumenSemanal = (orgId: number, t: string) =>
  pedir<ResumenSemanalPanel>(`panel/org/${orgId}/resumen-semanal`, 'GET', null, t)

export const guardarResumenSemanal = (orgId: number, activo: boolean, t: string) =>
  pedir<{ activo: boolean }>(`panel/org/${orgId}/resumen-semanal`, 'PUT', { activo }, t)

export const vistaResumenSemanal = (orgId: number, datos: { user_id?: number | null; a_mi?: boolean }, t: string) =>
  pedir<{ para: string; asunto: string; html: string; partes: string[]; motivo: string; motivo_texto: string; vacio: boolean }>(
    `panel/org/${orgId}/resumen-semanal/vista`,
    'POST',
    datos,
    t
  )

/** Quitarle (o devolverle) el resumen semanal a un alumno. */
export const bajaResumenSemanal = (orgId: number, userId: number, baja: boolean, t: string) =>
  pedir<{ baja: boolean }>(`panel/org/${orgId}/alumnos/${userId}/resumen-semanal`, 'PUT', { baja }, t)

/** El recordatorio del plan de estudio de cada alumno (apps/api/src/services/plan/plan.py). */
export interface PlanEstudioPanel {
  recordatorios: boolean
  alumnos: number
  con_plan: number
}

export const getPlanEstudio = (orgId: number, t: string) => pedir<PlanEstudioPanel>(`panel/org/${orgId}/plan-estudio`, 'GET', null, t)

export const guardarPlanEstudio = (orgId: number, activo: boolean, t: string) =>
  pedir<PlanEstudioPanel>(`panel/org/${orgId}/plan-estudio`, 'PUT', { activo }, t)

/** El correo de Rida al reservar una llamada (apps/api/src/services/contactos/correo_reserva.py). */
export interface CorreoReserva {
  activo: boolean
  asunto: string
  texto: string
  cambiado_en: string
  por: string
  de_fabrica: { asunto: string; texto: string }
  huecos: string[]
  conexion: { conectado: boolean; motivo: string; plan?: boolean; alcance?: 'organization' | 'user' }
  ultimo_aviso: { at: string; ok: boolean; que: string } | null
  ultima_reserva?: UltimaReserva | null
  enviados: number
}

/** Qué hizo la escuela con la última reserva que avisó Calendly (05/11). */
export interface UltimaReserva {
  at: string
  persona: string
  cuando: string
  /** El correo de la cuenta de Calendly que la atiende. */
  anfitrion: string
  texto: string
}

export const getCorreoReserva = (orgId: number, t: string) =>
  pedir<CorreoReserva>(`panel/org/${orgId}/correo-reserva`, 'GET', null, t)

export const guardarCorreoReserva = (orgId: number, datos: { activo?: boolean; asunto?: string; texto?: string }, t: string) =>
  pedir<CorreoReserva>(`panel/org/${orgId}/correo-reserva`, 'PUT', datos, t)

export const vistaCorreoReserva = (orgId: number, datos: { asunto: string; texto: string; a_mi?: boolean }, t: string) =>
  pedir<{ para: string; asunto: string; html: string }>(`panel/org/${orgId}/correo-reserva/vista`, 'POST', datos, t)

export const conectarCorreoReserva = (orgId: number, t: string) =>
  pedir<CorreoReserva>(`panel/org/${orgId}/correo-reserva/conectar`, 'POST', {}, t)

export const enviarRecordatorio = (
  orgId: number,
  userId: number,
  datos: { tipo: TipoRecordatorio; asunto: string; texto: string; a_mi?: boolean },
  t: string
) => pedir<{ ok: boolean; para: string; asunto: string; prueba: boolean }>(`panel/org/${orgId}/recordatorio/${userId}`, 'POST', datos, t)

export const getAlumnosProgreso = (orgId: number, t: string) =>
  pedir<{ alumnos: AlumnoProgreso[]; total_clases: number }>(`panel/org/${orgId}/alumnos`, 'GET', null, t)

/**
 * Cómo va UN alumno (su fila de Progreso y su camino), SIN dinero: lo que
 * pide la ficha del alumno cuando quien mira es un closer. La lista entera
 * (`getAlumnosProgreso`, `getCamino`) sigue siendo solo de administradores.
 */
export const getAlumnoDeFicha = (orgId: number, email: string, t: string) =>
  pedir<{ alumno: AlumnoProgreso | null; camino: AlumnoCamino | null }>(`panel/org/${orgId}/alumno?email=${encodeURIComponent(email)}`, 'GET', null, t)

/** «Sí, se lo he mandado»: apunta el WhatsApp a un alumno que no avanza. */
export interface EnlaceContrasena {
  ok: boolean
  email?: string
  nombre?: string
  enlace: string
  dias?: number
  correo_enviado: boolean
  motivo: string
}

/** Un enlace nuevo de «crear contraseña» (7 días) y, con `enviar`, el correo (17/11/2026). */
export const darEnlaceContrasena = (orgId: number, userId: number, enviar: boolean, t: string) =>
  pedir<EnlaceContrasena>(`panel/org/${orgId}/alumnos/${userId}/enlace-contrasena`, 'POST', { enviar }, t)

/** Cambia el correo con el que entra un alumno (18/11/2026, solo administradores). */
export const cambiarCorreoAlumno = (orgId: number, userId: number, email: string, t: string) =>
  pedir<{ ok: boolean; email: string; antes: string; cambiado: boolean; juntado?: { movidas: number } }>(
    `panel/org/${orgId}/alumnos/${userId}/correo`,
    'PUT',
    { email },
    t,
  )

/** Pasa a su correo de ahora lo que la escuela tenía con el de antes: pagos,
 *  ficha, notas (24/11/2026, services/contactos/juntar_correo.py). */
export const juntarCorreoAlumno = (orgId: number, userId: number, email: string, t: string) =>
  pedir<{ movidas: number; por_tabla: Record<string, number> }>(`panel/org/${orgId}/alumnos/${userId}/juntar-correo`, 'POST', { email }, t)

export const apuntarWhatsappAlumno = (orgId: number, userId: number, t: string) =>
  pedir<{ sent_at: string; tipo: string; por: string }>(`panel/org/${orgId}/alumnos/${userId}/whatsapp`, 'POST', {}, t)

/** El camino de 16 semanas de cada alumno (apps/api/src/services/panel/camino.py). */
export type EstadoCamino = 'en-curso' | 'ultimas' | 'terminado' | 'sin-empezar' | 'sin-fecha' | 'en-pausa'

export interface AlumnoCamino {
  user_id: number
  nombre: string
  email: string
  grupos: string[]
  /** El día que entró (AAAA-MM-DD, hora de Países Bajos). */
  entro: string
  semana: number
  /** Último día de la semana 16. */
  termina: string
  estado: EstadoCamino
  dias_quedan: number | null
  /** Clases en directo a las que fue (sala de la escuela, 10 min o más). */
  clases_directo: number
  clases_por_curso: { curso: string; n: number }[]
  /** La pausa de la formación, si la tiene (03/12/2026). */
  pausa?: PausaFormacion | null
  /** Hasta cuándo le tocan los 6 meses de acceso, con la pausa sumada. */
  acceso_hasta?: string
}

/** La pausa de la formación de un alumno (03/12/2026,
 *  apps/api/src/services/panel/pausa_formacion.py): una vez, 61 días como
 *  mucho; cierra las clases en directo y deja la formación. */
export interface PausaFormacion {
  id: number
  user_id: number
  desde: string
  hasta: string
  dias: number
  estado: 'programada' | 'activa' | 'terminada' | ''
  motivo: string
  por: string
  creada_at: string
  terminada_at: string
  terminada_por: string
}

export interface VerPausa {
  pausa: PausaFormacion | null
  /** Si se le puede poner (o cambiar): no la ha usado ya. */
  puede: boolean
  max_dias: number
  hoy: string
  whatsapp: string
}

export const getPausa = (orgId: number, userId: number, t: string) =>
  pedir<VerPausa>(`panel/org/${orgId}/alumnos/${userId}/pausa`, 'GET', null, t)

export const ponerPausa = (orgId: number, userId: number, datos: { desde: string; hasta: string; motivo: string }, t: string) =>
  pedir<VerPausa>(`panel/org/${orgId}/alumnos/${userId}/pausa`, 'PUT', datos, t)

export const terminarPausa = (orgId: number, userId: number, t: string) =>
  pedir<VerPausa>(`panel/org/${orgId}/alumnos/${userId}/pausa`, 'DELETE', null, t)

export const guardarWhatsappPausa = (orgId: number, whatsapp: string, t: string) =>
  pedir<{ whatsapp: string }>(`panel/org/${orgId}/pausa-formacion/whatsapp`, 'PUT', { whatsapp }, t)

export const getCamino = (orgId: number, t: string) =>
  pedir<{
    semanas: number
    hoy: string
    alumnos: AlumnoCamino[]
    cursos: { uuid: string; nombre: string }[]
    minimo_min: number
    aviso: string
  }>(`panel/org/${orgId}/camino`, 'GET', null, t)

// ── Fin de curso (28/12/2026) ──
export type DecisionCierre = 'sigue' | 'termina'
export interface AlumnoCierre {
  user_id: number
  nombre: string
  email: string
  entro: string
  semana: number
  termina: string
  acceso_hasta: string
  avance: number
  directo: number
  tareas: number
  dias_sin_entrar: number | null
  certificado: string
  /** Compró con acceso indefinido a la plataforma. */
  indefinido: boolean
  propuesta: DecisionCierre | 'mirar'
  clases_hasta: string
  cartas: Record<DecisionCierre, { asunto: string; texto: string }>
  cierre: null | { decision: DecisionCierre; clases_hasta: string; cerradas: boolean; correo_at: string; fuera: boolean; por: string; at: string; indefinido: boolean }
}
export const getCierre = (orgId: number, t: string) =>
  pedir<{ hoy: string; alumnos: AlumnoCierre[]; llamada: string; sin_subir: number[]; activo: boolean; aviso: string }>(`panel/org/${orgId}/cierre`, 'GET', null, t)
export const decidirCierre = (orgId: number, userId: number, d: { decision: DecisionCierre; clases_hasta: string; correo: boolean; paso: boolean; asunto: string; texto: string }, t: string) =>
  pedir<{ aviso: string }>(`panel/org/${orgId}/cierre/${userId}`, 'PUT', d, t)
export const probarCierre = (orgId: number, userId: number, d: { asunto: string; texto: string }, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/cierre/${userId}/prueba`, 'POST', d, t)
export const deshacerCierre = (orgId: number, userId: number, t: string) => pedir<{ ok: boolean }>(`panel/org/${orgId}/cierre/${userId}`, 'DELETE', null, t)
export const encenderCierre = (orgId: number, activo: boolean, t: string) => pedir<{ activo: boolean }>(`panel/org/${orgId}/cierre/activo`, 'PUT', { activo }, t)
export const guardarEnlaceCierre = (orgId: number, llamada: string, t: string) => pedir<{ llamada: string }>(`panel/org/${orgId}/cierre/enlace`, 'PUT', { llamada }, t)

export interface Campana {
  /** Sin id: solo está en Meta, nadie la ha apuntado (28/12/2026). */
  id: number | null
  /** Lo gastado se lee solo de Meta. */
  de_meta?: boolean
  nombre: string
  plataforma: string
  utm_campaign: string
  inicio: string
  fin: string
  gasto_cents: number
  notas: string
  leads: number
  matriculas: number
  ventas: number
  /** Lo VENDIDO (22/11/2026): con plazos, el total del plan. */
  ingresos_cents: number
  vendido_cents?: number
  cobrado_cents?: number
  por_cobrar_cents?: number
  coste_por_lead_cents: number | null
  coste_por_venta_cents: number | null
  retorno: number | null
  personas: { email: string; nombre: string; etapa: string; when: string }[]
}

/** Un anuncio concreto (utm_content): el nombre que manda Meta, congelado al
 *  publicar, y el que se le ha puesto en la escuela (vacío si ninguno). */
export interface AnuncioVisto {
  meta: string
  nombre: string
  leads: number
  ventas: number
  primero: string
  ultimo: string
}

export interface PanelAds {
  campanas: Campana[]
  anuncios: AnuncioVisto[]
  sin_apuntar: { utm_campaign: string; leads: number; ventas: number }[]
  total: { gasto_cents: number; leads: number; ventas: number; ingresos_cents: number; vendido_cents?: number; cobrado_cents?: number; por_cobrar_cents?: number; retorno: number | null }
  plataformas: Record<string, string>
}

export type CampanaNueva = { nombre?: string; plataforma?: string; utm_campaign?: string; inicio?: string; fin?: string; gasto?: number; notas?: string }

export const getAds = (orgId: number, t: string) => pedir<PanelAds>(`panel/org/${orgId}/ads`, 'GET', null, t)
export const crearCampana = (orgId: number, d: CampanaNueva, t: string) => pedir<{ ok: boolean }>(`panel/org/${orgId}/ads`, 'POST', d, t)
export const cambiarCampana = (orgId: number, id: number, d: CampanaNueva, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/ads/${id}`, 'PUT', d, t)
export const borrarCampana = (orgId: number, id: number, t: string) => pedir<{ ok: boolean }>(`panel/org/${orgId}/ads/${id}`, 'DELETE', null, t)
export const nombrarAnuncio = (orgId: number, meta: string, nombre: string, t: string) =>
  pedir<{ ok: boolean; nombre: string }>(`panel/org/${orgId}/ads/nombre`, 'PUT', { meta, nombre }, t)

// ── Tandas y grupos (25/10/2026, apps/api/src/services/panel/tandas.py) ──

export interface AccesoRecurso {
  nombre: string
  uuid: string
  grupos: string[]
  /** «Todo el mundo», «Solo Beta», «Todos los que han entrado»… */
  texto: string
  /** Algo raro: con grupo pero marcado como público, colaboradores que lo
   * ven sin estar en el grupo, o alumnos que ven dos cursos con el mismo nombre. */
  aviso: string
  /** Solo cursos: quien lo ve por ser colaborador, sin estar en sus grupos. */
  colaboradores?: string[]
}

export interface GrupoTanda {
  id: number
  nombre: string
  personas: number
  alumnos: number
  es_programa: boolean
  es_beta: boolean
  es_tanda: boolean
}

/** Un alumno que ha entrado desde el día del cambio. */
export interface AlumnoNuevo {
  id: number
  nombre: string
  email: string
  /** Cuándo pagó (ISO, UTC). */
  entro: string
  /** '' = por decidir (venía de antes del cambio: «Por pagar», señal o enlace). */
  programa: '' | 'nuevo' | 'beta' | 'los dos'
  /** Por qué podría ser de la beta («Estaba en «Por pagar» desde el 20/10…»). */
  motivo: string
  /** El botón que se marca: la beta si hay motivo. Decide el equipo. */
  sugerencia?: 'nuevo' | 'beta'
}

export interface Tandas {
  activo: boolean
  desde: string
  programa_id: number
  tanda: string
  tanda_de_hoy: string
  grupos: GrupoTanda[]
  alumnos: number
  alumnos_sin_grupo: number
  nuevos: AlumnoNuevo[]
  por_decidir: number
  cursos: AccesoRecurso[]
  canales: AccesoRecurso[]
}

export const getTandas = (orgId: number, t: string) => pedir<Tandas>(`panel/org/${orgId}/tandas`, 'GET', null, t)

export const guardarTandas = (orgId: number, cambios: { activo?: boolean; desde?: string; tanda?: string }, t: string) =>
  pedir<Tandas>(`panel/org/${orgId}/tandas`, 'PUT', cambios, t)

export const meterEnBeta = (orgId: number, t: string) =>
  pedir<{ ok: boolean; grupo: string; entran: number; total: number }>(`panel/org/${orgId}/tandas/beta`, 'POST', {}, t)

export const getPorDecidir = (orgId: number, t: string) =>
  pedir<{ n: number; alumnos: { id: number; nombre: string; entro: string }[] }>(`panel/org/${orgId}/tandas/por-decidir`, 'GET', null, t)

export const decidirPrograma = (orgId: number, userId: number, a: 'nuevo' | 'beta', t: string) =>
  pedir<{ ok: boolean; programa: string; grupos: string[] }>(`panel/org/${orgId}/tandas/decidir`, 'POST', { user_id: userId, a }, t)

/** Lo que ve el closer del reto de 7 días de esa persona. */
export interface RetoFicha {
  empezo: string
  hechos: number
  de: number
  dias: number[]
  ultimo: string
  motivo: string
  trabajo: string
  nivel: string
  vive: string
  origen: string
  pulso_llamada: boolean
  /** Cinco días o más, o pidió la llamada: a quién llamar primero. */
  caliente: boolean
  /** Desde el 26/12/2026: qué le pasa al hablar, cuánto lleva allí y qué haría si ya hablara. */
  bloqueo?: string
  // De la casa del reto (30/12/2026).
  ahora?: string
  escena?: string
  trajo?: string
  probado?: string
  anos?: string
  prioridad?: string
  tiempo?: string
  meta?: string
}

/* ── El inicio del panel del administrador (22/11/2026, services/panel/inicio.py) ── */

export type PeriodoInicio = 'semana' | '30' | 'mes'
/** Una cifra con la del periodo anterior del mismo largo. */
export interface CifraComparada {
  valor: number
  antes: number | null
  dif: number | null
  pct: number | null
  /** 1 sube, -1 baja, 0 igual o sin con qué comparar. */
  sentido: number
}
export interface FilaHoy {
  clave: string
  tono: 'rojo' | 'ambar' | 'gris'
  titulo: string
  n: number
  detalle: string
  href: string
}
export interface VentaInicio {
  email: string
  nombre: string
  origen: string
  pago: { texto: string; detalle: string; aviso: boolean }
  closer: string
  closer_id: number | null
  vendido_cents: number
  cobrado_cents: number
  dia: string
}
export interface InicioPanel {
  rango: { periodo: PeriodoInicio; nombre: string; antes_texto: string; desde: string; hasta: string; antes_desde: string; antes_hasta: string }
  hoy: string
  cifras: {
    vendido?: CifraComparada & { cobrado_cents: number; por_cobrar_cents: number }
    ventas?: CifraComparada & { a_plazos: number }
    llamadas?: CifraComparada & { con_resultado: number; no_vino: number; futuras: number; sin_apuntar: number; pct_cierre: number | null }
    leads?: CifraComparada & { visitas: number; visitas_antes: number }
    alumnos?: { total: number; activos: number; sin_avanzar: number }
  }
  /** `null` = ese bloque no se pudo calcular (el resto sale igual). */
  hoy_filas: FilaHoy[] | null
  embudo: { clave: string; nombre: string; n: number; pct: number | null }[] | null
  ventas: VentaInicio[] | null
}

export const getInicio = (orgId: number, periodo: PeriodoInicio, t: string) =>
  pedir<InicioPanel>(`panel/org/${orgId}/inicio?periodo=${periodo}`, 'GET', null, t)

// ── Cuenta de auditoría (ARP, 14/12/2026) ────────────────────────────────────
// La cuenta con la que un auditor externo ve la escuela como un alumno, sin
// candados y sin escribir. Solo administradores. Servidor:
// apps/api/src/services/equipo/auditores.py.
/** `revision`: la de quien revisa la app para Apple o Google (puede escribir). */
export type CuentaAuditor = { id: number; email: string; nombre: string; creada: string; ultima_vez: string; revision?: boolean }
export type Auditoria = { cuentas: CuentaAuditor[]; login_url: string; email_arp: string }
export type ClaveAuditor = { id: number; email: string; contrasena: string; login_url: string }

export const getAuditoria = (orgId: number, t: string) => pedir<Auditoria>(`panel/org/${orgId}/auditoria`, 'GET', null, t)
export const crearAuditoria = (orgId: number, datos: { email: string; nombre: string; revision?: boolean }, t: string) =>
  pedir<ClaveAuditor>(`panel/org/${orgId}/auditoria`, 'POST', datos, t)
export const nuevaClaveAuditoria = (orgId: number, userId: number, t: string) =>
  pedir<ClaveAuditor>(`panel/org/${orgId}/auditoria/${userId}/contrasena`, 'POST', {}, t)
export const quitarAuditoria = (orgId: number, userId: number, t: string) =>
  pedir<{ ok: boolean }>(`panel/org/${orgId}/auditoria/${userId}`, 'DELETE', {}, t)

/** «Parar acceso» a mano desde la ficha (17/12/2026, acceso_cerrado.py). */
export interface AccesoParado {
  cerrado: boolean
  at?: string
  por?: string
  motivo?: string
  avisado?: boolean
  aviso_error?: string
}

export const getAccesoParado = (orgId: number, userId: number, t: string) =>
  pedir<AccesoParado>(`panel/org/${orgId}/alumnos/${userId}/acceso`, 'GET', null, t)

export const pararAcceso = (orgId: number, userId: number, datos: { motivo: string; avisar: boolean }, t: string) =>
  pedir<AccesoParado>(`panel/org/${orgId}/alumnos/${userId}/acceso/parar`, 'POST', datos, t)

export const abrirAcceso = (orgId: number, userId: number, t: string) =>
  pedir<AccesoParado>(`panel/org/${orgId}/alumnos/${userId}/acceso/parar`, 'DELETE', null, t)

// ─── Qué ve y qué le llega a un alumno (24/12/2026) ────────────────────────
// Servidor: services/panel/acceso_persona.py. Solo administradores.
export type RecursoAlumno = {
  recurso: string
  nombre: string
  ve: boolean
  /** Lo que vería sin nada puesto a mano. */
  normal: boolean
  por_que: string
  publicado: boolean
  a_mano: { por: string; at: string } | null
}
export type QueVe = {
  es_alumno: boolean
  grupos: string[]
  clases: RecursoAlumno[]
  canales: RecursoAlumno[]
  aviso: string
  parado: string
}
export type AvisoRecibido = { titulo: string; texto: string; tipo?: string; at: string; visto?: boolean }
export type AvisosAlumno = {
  moviles: number
  apagados: string[]
  enviados: AvisoRecibido[]
  esperan: AvisoRecibido[]
  campana: AvisoRecibido[] | null
}

export const getQueVe = (orgId: number, userId: number, t: string) =>
  pedir<QueVe>(`panel/org/${orgId}/alumnos/${userId}/que-ve`, 'GET', null, t)

/** true = encender, false = apagar, null = volver a lo de sus grupos. */
export const ponerQueVe = (orgId: number, userId: number, recurso: string, ve: boolean | null, t: string) =>
  pedir<QueVe>(`panel/org/${orgId}/alumnos/${userId}/que-ve`, 'PUT', { recurso, ve }, t)

export const getAvisosAlumno = (orgId: number, userId: number, t: string) =>
  pedir<AvisosAlumno>(`panel/org/${orgId}/alumnos/${userId}/avisos`, 'GET', null, t)

// ─── Actualizaciones (22/12/2026) ──────────────────────────────────────────
// Servidor: services/actualizaciones/actualizaciones.py. Solo administradores.
export type CambioEscuela = {
  id: string
  titulo: string
  que: string
  donde: ('escuela' | 'web' | 'app')[]
  tipo: 'nuevo' | 'mejora' | 'arreglo'
  estado: 'apuntado' | 'haciendo' | 'listo' | 'publicado'
  dia: string
  decision?: '' | 'siguiente' | 'no'
  nota?: string
}
export type Actualizaciones = {
  semana: CambioEscuela[]
  siguiente: CambioEscuela[]
  fuera: CambioEscuela[]
  versiones: { id: string; titulo: string; fecha: string; cambios: CambioEscuela[] }[]
  apuntes: { id: string; texto: string; por: string; at: string }[]
  /** Falso si no se ha podido leer lo que está sin publicar. */
  al_dia: boolean
}
export const getActualizaciones = (orgId: number, t: string) =>
  pedir<Actualizaciones>(`panel/org/${orgId}/actualizaciones`, 'GET', null, t)
export const decidirCambio = (orgId: number, id: string, datos: { decision: string; nota: string }, t: string) =>
  pedir<Actualizaciones>(`panel/org/${orgId}/actualizaciones/cambio/${id}`, 'PUT', datos, t)
export const apuntarCambio = (orgId: number, texto: string, t: string) =>
  pedir<Actualizaciones>(`panel/org/${orgId}/actualizaciones/apuntes`, 'POST', { texto }, t)
export const borrarApunte = (orgId: number, id: string, t: string) =>
  pedir<Actualizaciones>(`panel/org/${orgId}/actualizaciones/apuntes/${id}`, 'DELETE', {}, t)
