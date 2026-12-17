'use client'
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'
import type { PlanPagos } from './contactos'

/**
 * KPIs de ventas y Pagos a plazos (20/10/2026). Lo calcula el servidor:
 * apps/api/src/services/stats/kpis.py y services/payments/plazos.py
 * (`listar_planes`).
 */

export interface PasoEmbudoWeb {
  clave: string
  nombre: string
  n: number
  /** % respecto al paso anterior (null en el primero o si el anterior es 0). */
  pct_anterior: number | null
  pct_total: number | null
}

export interface EmbudoWeb {
  nombre: string
  canales: { todos: PasoEmbudoWeb[]; ads: PasoEmbudoWeb[]; organico: PasoEmbudoWeb[] }
}

export interface PasoEmbudoVentas {
  clave: string
  nombre: string
  n: number
  /** Sobre cuántos se calcula el %. */
  sobre: number | null
  pct: number | null
}

export interface Kpis {
  desde: string
  hasta: string
  dias: number
  entradas: { n: number; ads: number; organico: number; por_dia: number }
  reservas: { n: number; por_dia: number }
  embudo_web: Record<'anuncio' | 'web' | 'admision' | 'todos', EmbudoWeb>
  embudo_ventas: { pasos: PasoEmbudoVentas[] }
  llamadas: {
    agendadas: number
    canceladas: number
    futuras: number
    hechas: number
    presentadas: number
    no_vino: number
    sin_apuntar: number
    pagadas_sin_apuntar: number
    resultados: Record<string, number>
    personas_presentadas: number
    personas_cerradas: number
    van_a_pagar_sin_pagar: number
    pct_asistencia: number | null
    pct_no_show: number | null
    pct_cierre: number | null
    /** ¿Sirve confirmar? (27/10): no-show de las confirmadas antes contra las que no. */
    confirmacion?: {
      desde: string
      confirmadas: number
      si: NoShow
      no: NoShow
    }
  }
  /** Las llamadas de cada closer (28/10): solo para los administradores. */
  por_closer?: {
    closer: string
    agendadas: number
    presentadas: number
    no_vino: number
    cerradas: number
    pct_no_show: number | null
    pct_cierre: number | null
  }[]
  /** Al closer solo le llega `n` (sin el dinero ni el reparto). */
  ventas: {
    n: number
    /** Vendido ≠ cobrado (22/11/2026): con plazos, el total del plan. */
    vendido_cents?: number
    cobrado_cents?: number
    por_cobrar_cents?: number
    /** Sobre lo vendido. */
    ticket_medio_cents?: number | null
    con_llamada?: number
    tipos?: { unico: number; plazos: number; otro: number }
  }
  /** La versión del closer (25/10/2026): sin lo cobrado. */
  para_closer?: boolean
  serie: {
    dia: string
    visitas: number
    datos: number
    entradas: number
    entradas_ads: number
    reservas: number
    llamadas: number
    presentadas: number
    no_vino: number
    ventas: number
  }[]
  calendly: { conectado: boolean; error: string; corto: boolean }
  /** Desde cuándo se cuentan las visitas de la web. */
  visitas_desde: string
}

export type PlanEnLista = Omit<PlanPagos, 'pausa'> & {
  email: string
  nombre: string
  telefono: string
  /** Stripe tiene puesto el calendario que corta la suscripción al último pago. */
  calendario: boolean
  fuera_de_metricas: boolean
  /** «No pausar a esta persona» (la regla de los plazos sin pagar). */
  sin_pausa?: boolean
  /** Los recordatorios de pago que ya le llegaron de la cuota que debe: 2 = día 3, 3 = día 7. */
  recordatorios?: number[]
  /** Cómo queda con la regla de los plazos sin pagar (apps/api/src/services/payments/pausa.py). */
  pausa?: PausaPlan | null
  /** Los correos de cobro que le han llegado de verdad (email_log), con su día. */
  correos?: {
    fecha: string
    que: string
    asunto: string
    ok: boolean
    /** Lo que dice Resend de ese correo (03/12/2026): entregado, rebotó… Vacío si no se sabe. */
    entrega?: string
    entrega_texto?: string
    entrega_mala?: boolean
  }[]
}

export interface PausaPlan {
  /** Tiene una factura sin pagar. */
  debe: boolean
  sin_pagar_desde: string
  /** AAAA-MM-DD (hora NL): el día en que se cumple el plazo. */
  pausa_el: string
  /** Ya se ha cumplido (con la regla encendida o no): «a quién afectaría». */
  cumple: boolean
  en_pausa: boolean
  sin_pausa: boolean
  debe_cents: number
  /** Por qué no se pausa aunque deba (otra matrícula pagada, sin cuenta…). */
  nota: string
  /** La página de Stripe de la cuota que debe: el enlace para pasarle. */
  pagar_url?: string
}

export interface ReglaPlazos {
  activa: boolean
  /** Los correos de recordatorio del día 3 y del día 7. Encendidos de serie. */
  recordatorios?: boolean
  dias: number
  dias_min: number
  dias_max: number
  afectaria: number
  en_pausa: number
}

export interface ListaPlazos {
  planes: PlanEnLista[]
  totales: {
    vivos: number
    fallidos: number
    completados: number
    cancelados: number
    pendiente_cents: number
    cobrado_cents: number
    sin_calendario: number
  }
  /** La regla de los plazos sin pagar. Nace apagada. */
  regla?: ReglaPlazos
  /** Solo al comprobar con Stripe: lo que hizo (números). */
  resultado?: { revisados: number; al_dia: number; fallidos: number; completados: number; errores: number }
}

async function pedir<T>(url: string, metodo: string, accessToken: string): Promise<{ ok: boolean; datos?: T; error?: string }> {
  try {
    const res = await fetch(`${getAPIUrl()}${url}`, RequestBodyWithAuthHeader(metodo, null, null, accessToken))
    const datos = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: (datos as any)?.detail || 'No se han podido leer los datos' }
    return { ok: true, datos: datos as T }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

export const getKpis = (orgId: number, dias: number, accessToken: string) =>
  pedir<Kpis>(`stats/org/${orgId}/kpis?dias=${dias}`, 'GET', accessToken)

export const getPlazos = (orgId: number, accessToken: string) =>
  pedir<ListaPlazos>(`stats/org/${orgId}/plazos`, 'GET', accessToken)

export const comprobarTodosLosPlazos = (orgId: number, accessToken: string) =>
  pedir<ListaPlazos>(`stats/org/${orgId}/plazos/comprobar`, 'POST', accessToken)

async function enviar<T>(url: string, metodo: string, cuerpo: any, accessToken: string): Promise<{ ok: boolean; datos?: T; error?: string }> {
  try {
    const res = await fetch(`${getAPIUrl()}${url}`, RequestBodyWithAuthHeader(metodo, cuerpo, null, accessToken))
    const datos = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: typeof (datos as any)?.detail === 'string' ? (datos as any).detail : 'No se ha podido guardar' }
    return { ok: true, datos: datos as T }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

/** Encender, apagar o cambiar los días de la regla de los plazos sin pagar. */
export const guardarReglaPlazos = (orgId: number, datos: { activa?: boolean; dias?: number; recordatorios?: boolean }, accessToken: string) =>
  enviar<ListaPlazos>(`stats/org/${orgId}/plazos/regla`, 'PUT', datos, accessToken)

/** «No pausar a esta persona». */
/** «Ya ha pagado por otro sitio»: apunta la cuota como pagada y la marca así en Stripe. */
export const pagadoFuera = (orgId: number, planId: number, nota: string, accessToken: string) =>
  enviar<ListaPlazos & { aviso?: string }>(`stats/org/${orgId}/plazos/${planId}/pagado-fuera`, 'POST', { nota }, accessToken)

export const cobrarLoQueFalta = (orgId: number, planId: number, todas: boolean, accessToken: string) =>
  enviar<ListaPlazos & { cobro?: { url: string; pagos: number[]; importe_cents: number } }>(
    `stats/org/${orgId}/plazos/${planId}/cobrar`, 'POST', { todas }, accessToken,
  )

/** Manda a mano un correo de cobro: 1 = «No hemos podido cobrar», 2 = recordatorio, 3 = último aviso.
 * Con `prueba`, solo a quien lo pide. */
export const mandarCorreoCobro = (orgId: number, planId: number, paso: 1 | 2 | 3, prueba: boolean, accessToken: string) =>
  enviar<ListaPlazos & { correo?: { a: string; con_boton: boolean; prueba: boolean } }>(
    `stats/org/${orgId}/plazos/${planId}/correo`, 'POST', { paso, prueba }, accessToken,
  )

export const anularCobro = (orgId: number, planId: number, factura: string, accessToken: string) =>
  enviar<ListaPlazos>(`stats/org/${orgId}/plazos/${planId}/cobrar/anular`, 'POST', { factura }, accessToken)

/** «Cerrar el plan»: sale de los que deben y no se le cobra ni avisa más. Con `enStripe`
 * además para la suscripción y anula lo que quedaba sin pagar. */
export const cerrarPlan = (orgId: number, planId: number, motivo: string, enStripe: boolean, accessToken: string) =>
  enviar<ListaPlazos & { hecho?: string[]; fallos?: string[] }>(
    `stats/org/${orgId}/plazos/${planId}/cerrar`, 'POST', { motivo, en_stripe: enStripe }, accessToken,
  )

export const reabrirPlan = (orgId: number, planId: number, accessToken: string) =>
  enviar<ListaPlazos>(`stats/org/${orgId}/plazos/${planId}/cerrar`, 'DELETE', null, accessToken)

export const cambiarSinPausa = (orgId: number, planId: number, sinPausa: boolean, accessToken: string) =>
  enviar<ListaPlazos>(`stats/org/${orgId}/plazos/${planId}/sin-pausa`, 'PUT', { sin_pausa: sinPausa }, accessToken)

export interface NoShow {
  con_resultado: number
  no_vino: number
  pct_no_show: number | null
}
