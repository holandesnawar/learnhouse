'use client'

import React, { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { loadStripe, type Stripe as StripeJS } from '@stripe/stripe-js'
import {
  Elements,
  EmbeddedCheckout,
  EmbeddedCheckoutProvider,
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js'
import { AlertTriangle, CheckCircle, CreditCard, Info, Mail, ShieldCheck } from 'lucide-react'
import { getSchoolUrl } from '@services/config/config'
import { BRAND } from '@/lib/brand'

// Minimal chrome on the checkout: just the Nawar logo top-left linking back
// to the landing. Full navbar + footer kill the focus the buyer needs on a
// payment page.
// Sobre el azul de la página: el logo para fondo oscuro.
export const LOGO_URL = BRAND.logo.oscuro

// What lands on the right rail. Tweak the copy here without touching layout.
const COURSE_IMAGE = 'https://docs.holandesnawar.com/img/Portada%2016x9.png'
const COURSE_TITLE = 'Formación Nawar A0-A1'
const COURSE_SUBTITLE = 'De cero a A1 en neerlandés'
// El orden importa: primero lo que el comprador viene a comprar (aprender), y
// al final lo que remata. "Acceso de por vida" se quitó (sept 2026): no es un
// beneficio, es una condición del producto, y ocupaba el primer sitio —el que
// más se lee— diciendo algo que no ayuda a decidir. Además promete para siempre
// algo que depende de que la escuela siga en pie.
// Las clases en directo son lo que de verdad separa esto de un curso grabado.
// Desde el 27/10/2026 (programa nuevo) son la masterclass semanal y los grupos
// de conversación, no la «clase semanal» de la beta.
const COURSE_FEATURES = [
  'Lecciones + ejercicios paso a paso',
  'Masterclass semanal y grupos de conversación',
  'Comunidad privada de alumnos',
  'Certificado al terminar',
]

// La garantía sale de la lista de checks y se va a su propio bloque, pegada al
// precio: es el mayor quitamiedos que hay y ahí abajo es donde el comprador
// duda. Como check número cinco pesaba lo mismo que "Certificado al terminar".
// Son 15, no 14: las condiciones de contratación publicadas distinguen a
// propósito el desistimiento legal de 14 días naturales (derecho europeo) de
// una garantía comercial de 15, "más amplia que el desistimiento legal", y la
// landing dice 15 en nueve sitios. Prometer 14 aquí sería ofrecer menos de lo
// que ya está publicado, que es la dirección mala del error.
/**
 * A dónde vuelve quien pulsa "Cambiar" para corregir una errata.
 *
 * ⚠️ Iba a /matricula-formacion-nawar-a0-a1 (con el A0-A1 al final), y esa URL
 * tiene una REDIRECCIÓN 302 a la lista de espera en astro.config.mjs de
 * nawar-web. O sea que alguien a punto de pagar, que solo quería arreglar una
 * letra de su correo, acababa en la lista de espera. El peor sitio posible
 * para perder a alguien: ya había decidido comprar.
 *
 * La buena es /matricula-formacion-nawar, que además tiene su propia puerta de
 * plazas: si la convocatoria está cerrada, redirige ella sola a la lista de
 * espera, que ahí sí es lo correcto.
 *
 * Está aquí arriba y no escrita dos veces abajo para que no vuelvan a
 * separarse: la usan el "Cambiar" y el "Volver a la matrícula" del error.
 */
const MATRICULA_URL = 'https://www.holandesnawar.com/matricula-formacion-nawar'

export const GUARANTEE_DAYS = 15

// El precio de después. Sirve de ancla: un 435 € a secas es solo un número; al
// lado del 597 € es una decisión. 20/10/2026: el pago único pasa de 397 a 435 y
// el ancla de 497 a 597 ("ya que seguirá subiendo"; 497 es ahora el total a 3
// plazos y tacharlo confundiría). Si algún día el total ya vale esto o más, el
// ancla se esconde sola (ver `showAnchor` más abajo).
const REGULAR_PRICE_CENTS = 59700

// Stripe Appearance API — palette + spacing matches the rest of /auth/* and
// nawar-web inputs. Card iframe colours are passed via `variables` (Stripe
// limits HTML access for PCI); the rest is normal Tailwind on the wrapper.
const NAWAR_APPEARANCE = {
  theme: 'flat' as const,
  variables: {
    colorPrimary: '#4da3ff',
    colorBackground: '#F0F5FF',
    colorText: '#1D0084',
    colorTextSecondary: '#1D0084',
    colorDanger: '#dc2626',
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontSizeBase: '15px',
    borderRadius: '12px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': {
      backgroundColor: '#F0F5FF',
      border: '1px solid transparent',
      boxShadow: 'none',
      padding: '12px 14px',
    },
    '.Input:hover': { backgroundColor: '#E5ECFF' },
    '.Input:focus': {
      backgroundColor: '#ffffff',
      border: '1px solid #4da3ff',
      boxShadow: '0 0 0 3px rgba(77,163,255,0.22)',
    },
    '.Label': {
      color: '#0a1656',
      fontWeight: '600',
      fontSize: '13px',
      letterSpacing: '0.01em',
      marginBottom: '6px',
    },
    '.Tab': {
      backgroundColor: '#F0F5FF',
      border: '1px solid transparent',
      padding: '12px',
      color: '#1D0084',
    },
    '.Tab:hover': { backgroundColor: '#E5ECFF', color: '#1D0084' },
    '.Tab--selected': {
      backgroundColor: '#ffffff',
      border: '1px solid #4da3ff',
      boxShadow: '0 0 0 3px rgba(77,163,255,0.22)',
      color: '#1D0084',
    },
    '.Tab--selected:hover': {
      backgroundColor: '#ffffff',
      color: '#1D0084',
    },
    // Stripe flips Tab text to white on selection by default — pin it to
    // the brand dark in every state so the label never disappears against
    // the white selected background.
    '.TabLabel': { fontWeight: '600', color: '#1D0084' },
    '.TabLabel--selected': { color: '#1D0084' },
    '.TabIcon': { color: '#1D0084', fill: '#1D0084' },
    '.TabIcon--selected': { color: '#1D0084', fill: '#1D0084' },
    '.Block': {
      backgroundColor: '#F0F5FF',
      border: '1px solid transparent',
    },
  },
}

function MissingParams() {
  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-2xl p-6 sm:p-8 shadow-xl text-center">
      <AlertTriangle size={36} className="mx-auto text-amber-500 mb-3" />
      <h1
        className="text-2xl font-bold text-[#1D0084]"
        style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")' }}
      >
        Falta información para abrir el pago
      </h1>
      <p className="text-[14.5px] text-gray-600 mt-3 leading-relaxed">
        Volvemos al formulario de matrícula para preparar tu pago de nuevo.
      </p>
      <a
        href={MATRICULA_URL}
        className="mt-6 inline-flex items-center justify-center gap-2 bg-[#4da3ff] hover:bg-[#5eb4ff] text-[#0a1656] font-bold py-3 px-6 rounded-xl transition-colors text-[14.5px]"
      >
        Volver a la matrícula
      </a>
    </div>
  )
}

/**
 * El "Paso 2 de 2 · Pago seguro" de siempre. Con un pago por partes (señal o
 * lo que falta, ver `TipoPago`) el rótulo dice qué se está pagando.
 */
export function CabeceraPago({ tipo = '', cuotas = 0 }: { tipo?: TipoPago; cuotas?: number }) {
  return (
    <div>
      <div className="text-[12px] font-bold text-[#4da3ff] tracking-wider uppercase">
        {cuotas ? `Pago en ${cuotas} plazos` : tipo === 'resto' ? 'Completa tu matrícula' : tipo ? 'Reserva de plaza' : 'Paso 2 de 2'}
      </div>
      <h1
        className="text-[24px] sm:text-[30px] font-bold text-[#1D0084] leading-tight mt-1"
        style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")' }}
      >
        Pago seguro
      </h1>
    </div>
  )
}

/**
 * "Pagando como X · email", con su botón de Cambiar.
 *
 * Se queda aunque la caja de pago la pinte Stripe: le confirma al comprador
 * que sus datos han viajado bien desde el formulario, y el "Cambiar" le deja
 * corregir una errata sin tener que rehacer el pago.
 */
export function PagandoComo({ email, fullName, cambiar = true }: { email: string; fullName: string; cambiar?: boolean }) {
  if (!email) return null
  return (
    <div className="flex items-start gap-2.5 sm:gap-3 bg-[#F0F5FF] rounded-xl px-3 sm:px-4 py-2.5 sm:py-3">
      <Mail size={16} className="shrink-0 mt-0.5 text-[#4da3ff]" strokeWidth={2.5} />
      <div className="flex-1 min-w-0">
        <div className="text-[11px] uppercase tracking-wider font-semibold text-gray-500">
          Pagando como
        </div>
        <div className="text-[13.5px] sm:text-[14px] font-semibold text-[#1D0084] truncate">
          {fullName ? `${fullName} · ` : ''}
          <span className="font-normal text-[#0a1656]">{email}</span>
        </div>
      </div>
      {cambiar ? (
        <a
          href={MATRICULA_URL}
          className="shrink-0 self-center text-[12px] font-semibold text-[#4da3ff] hover:underline"
        >
          Cambiar
        </a>
      ) : null}
    </div>
  )
}

/** El recuadro azul claro con la «i». El mismo en las dos páginas de pago:
 *  la de Stripe (esta) y la de Mollie (financiar.tsx). */
export function AvisoPago({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 bg-[#F0F5FF] rounded-xl px-3 sm:px-4 py-3 text-[13px] text-[#0a1656] leading-relaxed">
      <Info size={16} className="shrink-0 mt-0.5 text-[#4da3ff]" />
      <div>{children}</div>
    </div>
  )
}

/** El aviso de los plazos, que es de los que más pesan en la decisión. */
function AvisoPlazos() {
  return (
    <AvisoPago>
      <strong className="text-[#1D0084]">¿Quieres pagar a plazos?</strong> Selecciona{' '}
      <strong className="text-[#1D0084]">Klarna</strong> (30 días sin comisiones o 3 plazos sin intereses) o{' '}
      <strong className="text-[#1D0084]">Scalapay</strong> (3 o 4 plazos sin intereses, con tu tarjeta).
    </AvisoPago>
  )
}

/** El pie de "pago seguro", sin nombrar a Stripe (decisión del usuario). */
export function PieSeguro() {
  return (
    <div className="flex items-center justify-center gap-1.5 text-[12px] text-gray-500">
      <ShieldCheck size={13} />
      Pago seguro · Cifrado de extremo a extremo
    </div>
  )
}

/**
 * La caja de pago de Stripe, dentro de nuestra página.
 *
 * Es la sesión de pago de Stripe (`ui_mode: "embedded"`), la misma que usa todo
 * el mundo, pero pintada aquí: el alumno no sale de la escuela. A cambio de
 * ceder ese recuadro, Stripe **emite la factura numerada y la manda él**, junto
 * con su recibo de siempre. Fabricarla por nuestra cuenta —que es lo que había
 * antes— falló de tres maneras distintas y todas silenciosas.
 *
 * Alrededor se queda todo lo nuestro: la cabecera, el "pagando como", el aviso
 * de Klarna, el resumen del curso con el precio de después tachado y el bloque
 * de la garantía. Lo único que desaparece es nuestro botón de pagar, porque el
 * suyo va dentro del recuadro.
 */
function CajaDeStripe({
  clientSecret,
  stripePromise,
  email,
  fullName,
  tipo = '',
  cuotas = 0,
}: {
  clientSecret: string
  stripePromise: Promise<StripeJS | null>
  email: string
  fullName: string
  tipo?: TipoPago
  cuotas?: number
}) {
  return (
    <div className="space-y-5">
      <CabeceraPago tipo={tipo} cuotas={cuotas} />
      <PagandoComo email={email} fullName={fullName} cambiar={!tipo && !cuotas} />
      {/* En una señal (50 €) hablar de pagar a plazos confunde; y en el plan
          propio de plazos, Klarna es justo lo que no ha funcionado. */}
      {tipo === 'senal' || cuotas ? null : <AvisoPlazos />}
      {/* La caja de pago se sale del relleno de la tarjeta y llega de borde a
          borde, pegada abajo.

          Metida dentro del relleno quedaba estrecha, con marco propio y con la
          lista de métodos de pago comprimida: se leía como un recuadro ajeno
          pegado en medio de la página. Ocupando el ancho entero se lee como lo
          que es — la parte de pagar de esta pantalla.

          Los márgenes negativos LATERALES cancelan el `p-4 sm:p-7` de la
          tarjeta; si algún día cambia ese relleno, hay que cambiarlos aquí
          también. Abajo NO se cancela a propósito: el relleno de la tarjeta es
          lo que le da aire y evita que la lista de métodos de pago quede
          cortada contra el borde. */}
      <div className="-mx-4 sm:-mx-7 border-t border-[#EEF2FB] overflow-hidden">
        <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
          <EmbeddedCheckout className="min-h-[420px]" />
        </EmbeddedCheckoutProvider>
      </div>
      {/* Debajo de la caja, no encima: encima se quedaba flotando en mitad de
          la tarjeta sin nada a lo que pertenecer. Aquí cierra la pantalla. */}
      <PieSeguro />
    </div>
  )
}

function CheckoutInner({
  email,
  fullName,
  phone,
}: {
  email: string
  fullName: string
  phone: string
}) {
  const stripe = useStripe()
  const elements = useElements()
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState('')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!stripe || !elements) return
    setSubmitting(true)
    setError('')
    // Stripe handles 3DS / SCA / wallet flows by redirecting; come back to
    // /auth/bienvenido on success so the existing post-payment UX runs.
    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        // Sale de la configuración: al cambiar de dominio no hay que tocar esto.
        return_url: getSchoolUrl('/auth/bienvenido'),
      },
    })
    if (stripeError) {
      setError(
        stripeError.message ||
          'No pudimos confirmar el pago. Revisa los datos o prueba con otra tarjeta.',
      )
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-[13.5px] text-red-700">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <CabeceraPago />
      <PagandoComo email={email} fullName={fullName} />

      <PaymentElement
        options={{
          layout: 'tabs',
          defaultValues: {
            billingDetails: {
              name: fullName || undefined,
              email: email || undefined,
              phone: phone || undefined,
            },
          },
          // Hide "Save my info" — Stripe Link is overkill for a one-time
          // formación and adds visual noise on the form.
          wallets: { applePay: 'auto', googlePay: 'auto' },
        }}
      />

      <AvisoPlazos />

      <button
        type="submit"
        disabled={submitting || !stripe || !elements}
        className="w-full inline-flex items-center justify-center gap-2.5 bg-[#4da3ff] hover:bg-[#5eb4ff] disabled:opacity-60 disabled:cursor-not-allowed text-[#0a1656] font-bold py-3.5 rounded-xl transition-colors text-[15px]"
      >
        <CreditCard size={16} strokeWidth={2.5} />
        {submitting ? 'Procesando…' : 'Pagar y entrar'}
      </button>

      <PieSeguro />
    </form>
  )
}

/**
 * Pago por partes (06/10/2026): una señal para reservar la plaza, un pago a
 * cuenta o lo que falta. Lo pone el enlace que crea el equipo desde la ficha
 * (services/payments/reservas.py). Vacío = la matrícula de siempre.
 */
type TipoPago = '' | 'senal' | 'parcial' | 'resto'

function DesglosePorPartes({
  tipo,
  amountCents,
  totalCents,
  prevCents,
  money,
}: {
  tipo: TipoPago
  amountCents: number
  totalCents: number
  prevCents: number
  money: (v: number) => string
}) {
  const quedara = Math.max(0, totalCents - prevCents - amountCents)
  const etiqueta = tipo === 'senal' ? 'Señal · reserva tu plaza' : tipo === 'resto' ? 'Pagas ahora (lo que falta)' : 'Pagas ahora'
  return (
    <div className="border-t border-gray-200 mt-6 pt-4 space-y-2">
      <div className="flex items-baseline justify-between gap-3 text-[13.5px] text-gray-600">
        <span>Total de la formación</span>
        <span className="tabular-nums">{money(totalCents / 100)}</span>
      </div>
      {prevCents > 0 ? (
        <div className="flex items-baseline justify-between gap-3 text-[13.5px] text-gray-600">
          <span>Ya pagado</span>
          <span className="tabular-nums">− {money(prevCents / 100)}</span>
        </div>
      ) : null}
      <div className="flex items-baseline justify-between gap-3 pt-1">
        <span className="text-[13px] text-[#1D0084] font-semibold uppercase tracking-wider">{etiqueta}</span>
        <span className="text-[24px] font-extrabold text-[#1D0084] leading-none tabular-nums">{money(amountCents / 100)}</span>
      </div>
      <p className="text-[12.5px] text-[#0a1656] bg-[#F0F5FF] rounded-xl px-3 py-2.5 leading-relaxed">
        {tipo === 'resto' ? (
          <>
            <strong className="text-[#1D0084]">Con este pago completas tu matrícula.</strong> Al terminar te llega un
            correo para crear tu contraseña y entrar en la escuela.
          </>
        ) : (
          <>
            <strong className="text-[#1D0084]">Tu plaza queda reservada.</strong> El acceso a la escuela se abre cuando
            completes el pago: te quedarán {money(quedara / 100)}.
          </>
        )}
      </p>
      <div className="text-[12px] text-gray-500 text-right">IVA incl.</div>
    </div>
  )
}

const ORDINAL: Record<number, string> = { 2: 'segundo', 3: 'tercero', 4: 'cuarto', 5: 'quinto', 6: 'sexto' }

/**
 * El plan de pagos propio (14/10/2026): la formación en 3 o 4 pagos al mes,
 * cobrados solos con el mismo método de pago. Se entra con el primero y al
 * último se acaba sin hacer nada (apps/api/src/services/payments/plazos.py).
 */
function DesglosePlazos({
  cuotas,
  cuotaCents,
  totalCents = 0,
  money,
}: {
  cuotas: number
  cuotaCents: number
  totalCents?: number
  money: (v: number) => string
}) {
  // El total llega en `tot` (desde el 20/10, 497 € en 3 o 540 € en 4). 497 en 3 no se divide: los
  // céntimos que sobran van en las primeras cuotas (165,67 · 165,67 · 165,66),
  // igual que `reparto` en plazos.py.
  const total = totalCents > 0 ? totalCents : cuotas * cuotaCents
  const base = Math.floor(total / cuotas)
  const resto = total - base * cuotas
  const siguientes = Array.from({ length: cuotas }, (_, i) => (i < resto ? base + 1 : base)).slice(1)
  const iguales = siguientes.every((c) => c === siguientes[0])
  return (
    <div className="border-t border-gray-200 mt-6 pt-4 space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-[#1D0084] font-semibold uppercase tracking-wider">Hoy pagas</span>
        <span className="text-[24px] font-extrabold text-[#1D0084] leading-none tabular-nums">{money(cuotaCents / 100)}</span>
      </div>
      <div className="flex items-baseline justify-between gap-3 text-[13.5px] text-gray-600">
        <span>
          Después, {cuotas - 1} {cuotas - 1 === 1 ? 'pago' : 'pagos'} más al mes
        </span>
        <span className="tabular-nums text-right shrink-0">
          {iguales
            ? `${money(siguientes[0] / 100)} / mes`
            : siguientes.map((c, i) => (
                <span key={i} className="block whitespace-nowrap">
                  {money(c / 100)}
                </span>
              ))}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3 text-[13.5px] text-gray-600">
        <span>Total en {cuotas} pagos</span>
        <span className="tabular-nums">{money(total / 100)}</span>
      </div>
      <p className="text-[12.5px] text-[#0a1656] bg-[#F0F5FF] rounded-xl px-3 py-2.5 leading-relaxed">
        <strong className="text-[#1D0084]">Entras en la escuela desde hoy.</strong> Los otros pagos se cobran solos cada
        mes con el mismo método de pago, y al {ORDINAL[cuotas] || `pago ${cuotas}`} se acaba: no hay nada que cancelar.
      </p>
      <div className="text-[12px] text-gray-500 text-right">IVA incl.</div>
    </div>
  )
}

export function CourseSummary({
  amountCents,
  currency,
  tipo = '',
  totalCents = 0,
  prevCents = 0,
  cuotas = 0,
  pagos = null,
}: {
  amountCents: number
  currency: string
  tipo?: TipoPago
  totalCents?: number
  prevCents?: number
  cuotas?: number
  /** Financiando por Mollie: qué paga y cuándo, según lo que elija. El primero va en grande. */
  pagos?: { cuando: string; cents: number }[] | null
}) {
  // Price comes off the Stripe Price object via the payment_url so the
  // displayed total tracks whatever you set in Dashboard without a redeploy.
  // Fallback to 297 EUR if the params are missing for any reason.
  const totalValue = amountCents > 0 ? amountCents / 100 : 297
  const money = (value: number) =>
    new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: (currency || 'eur').toUpperCase(),
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value)
  const totalLabel = money(totalValue)
  // El ancla solo tiene sentido mientras el precio de hoy sea menor.
  // El día que la formación valga 597, enseñar "después 597" sería ridículo.
  const showAnchor = amountCents > 0 && amountCents < REGULAR_PRICE_CENTS
  const anchorLabel = money(REGULAR_PRICE_CENTS / 100)

  // Si el CDN falla o alguien renombra la portada, la imagen se esconde y
  // queda el bloque azul limpio. Antes salía el icono de imagen rota con el
  // texto alternativo suelto, justo al lado del botón de pagar.
  const [imageOk, setImageOk] = React.useState(true)

  return (
    <aside className="min-w-0 bg-white rounded-2xl p-4 sm:p-7 shadow-xl order-1 lg:order-2 lg:sticky lg:top-8 lg:self-start">
      <div className="rounded-xl overflow-hidden aspect-[16/9] mb-5 bg-[#F0F5FF]">
        {imageOk && (
          <img
            src={COURSE_IMAGE}
            alt={COURSE_TITLE}
            onError={() => setImageOk(false)}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <h2
        className="text-[20px] font-bold text-[#1D0084] leading-tight"
        style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")' }}
      >
        {COURSE_TITLE}
      </h2>
      <p className="text-[13.5px] text-[#4da3ff] font-semibold mt-0.5">
        {COURSE_SUBTITLE}
      </p>

      <ul className="mt-5 space-y-2.5">
        {COURSE_FEATURES.map((f) => (
          <li
            key={f}
            className="flex items-start gap-2 text-[14px] text-gray-700 leading-snug"
          >
            <CheckCircle
              size={16}
              className="shrink-0 mt-0.5 text-[#4da3ff]"
              strokeWidth={2.5}
            />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      {cuotas && amountCents > 0 ? (
        <DesglosePlazos cuotas={cuotas} cuotaCents={amountCents} totalCents={totalCents} money={money} />
      ) : tipo && totalCents > 0 ? (
        <DesglosePorPartes tipo={tipo} amountCents={amountCents} totalCents={totalCents} prevCents={prevCents} money={money} />
      ) : (
      <div className="border-t border-gray-200 mt-6 pt-4 flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-gray-500 font-semibold uppercase tracking-wider">
          Total
        </span>
        <div className="text-right min-w-0">
          <div className="flex items-baseline justify-end gap-2">
            {showAnchor && (
              <span className="text-[15px] text-gray-400 line-through">{anchorLabel}</span>
            )}
            <span className="text-[24px] font-extrabold text-[#1D0084] leading-none">
              {totalLabel}
            </span>
          </div>
          {showAnchor && (
            <div className="text-[12px] font-semibold text-[#4da3ff] mt-1">
              Precio fundador · después {anchorLabel}
            </div>
          )}
          <div className="text-[12px] text-gray-500 mt-1">{pagos ? 'IVA incl.' : 'Pago único · IVA incl.'}</div>
        </div>
      </div>
      )}
      {pagos?.length ? (
        <div className="border-t border-gray-200 mt-4 pt-4 space-y-2">
          {pagos.map((p, i) => (
            <div key={p.cuando} className={`flex items-baseline justify-between gap-3 text-[14px] ${i ? 'text-gray-700' : 'font-bold text-[#1D0084]'}`}>
              <span>{p.cuando}</span>
              <span className="tabular-nums">{money(p.cents / 100)}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex items-start gap-2.5 bg-[#F0F5FF] rounded-xl px-3 py-3">
        <ShieldCheck size={16} className="shrink-0 mt-0.5 text-[#4da3ff]" strokeWidth={2.5} />
        <p className="text-[12.5px] text-[#0a1656] leading-relaxed">
          <strong className="text-[#1D0084]">{GUARANTEE_DAYS} días de garantía.</strong>{' '}
          Si no es para ti, escribes a soporte@holandesnawar.com y te devolvemos el 100 %.
        </p>
      </div>
    </aside>
  )
}

function CheckoutPageBody() {
  const sp = useSearchParams()
  const clientSecret = sp.get('cs') || ''
  const publishableKey = sp.get('pk') || ''
  const amountCents = parseInt(sp.get('amt') || '0', 10)
  const currency = sp.get('cur') || 'eur'
  const email = decodeURIComponent(sp.get('em') || '')
  const fullName = decodeURIComponent(sp.get('nm') || '')
  const phone = decodeURIComponent(sp.get('ph') || '')
  // Pago por partes (señal / a cuenta / lo que falta): ver `TipoPago`.
  const tipoCrudo = sp.get('tipo') || ''
  const tipo: TipoPago = tipoCrudo === 'senal' || tipoCrudo === 'parcial' || tipoCrudo === 'resto' ? tipoCrudo : ''
  const totalCents = parseInt(sp.get('tot') || '0', 10) || 0
  const prevCents = parseInt(sp.get('prev') || '0', 10) || 0
  // El plan propio en plazos (3 pagos al mes): ver `DesglosePlazos`.
  const cuotasCrudo = parseInt(sp.get('cuotas') || '0', 10) || 0
  const cuotas = cuotasCrudo >= 2 && cuotasCrudo <= 12 ? cuotasCrudo : 0

  const stripePromise = React.useMemo<Promise<StripeJS | null> | null>(() => {
    if (!publishableKey) return null
    return loadStripe(publishableKey)
  }, [publishableKey])

  if (!clientSecret || !publishableKey || !stripePromise) {
    return <MissingParams />
  }

  const esSesionDePago = clientSecret.startsWith('cs_')

  return (
    <div className="w-full max-w-5xl mx-auto min-w-0">
      <Link
        href="https://www.holandesnawar.com/"
        className="inline-flex items-center mb-5 sm:mb-6"
        aria-label="Volver a Holandés Nawar"
      >
        <img src={LOGO_URL} alt="Holandés Nawar" className="h-10 sm:h-11 w-auto" />
      </Link>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 sm:gap-6 lg:gap-8 items-start">
        <div className="min-w-0 bg-white rounded-2xl p-4 sm:p-7 shadow-xl order-2 lg:order-1">
          {/* Cuál de los dos, por el prefijo del secreto.
              `cs_…` es una sesión de pago de Stripe (lo normal desde ahora, y
              lo que hace que la factura salga sola). `pi_…` es el PaymentIntent
              del camino anterior, que se queda funcionando por si hubiera algún
              enlace de pago a medias dando vueltas. */}
          {esSesionDePago ? (
            <CajaDeStripe
              clientSecret={clientSecret}
              stripePromise={stripePromise}
              email={email}
              fullName={fullName}
              tipo={tipo}
              cuotas={cuotas}
            />
          ) : (
            <Elements
              stripe={stripePromise}
              options={{ clientSecret, appearance: NAWAR_APPEARANCE, locale: 'es' }}
            >
              <CheckoutInner email={email} fullName={fullName} phone={phone} />
            </Elements>
          )}
        </div>
        <CourseSummary
          amountCents={amountCents}
          currency={currency}
          tipo={tipo}
          totalCents={totalCents}
          prevCents={prevCents}
          cuotas={cuotas}
        />
      </div>
    </div>
  )
}

// Minimal page chrome: just the Nawar gradient background + logo top-left
// linking back to the landing. No navbar, no footer — a payment page has
// one job and every other element competes with it. Background is the
// EXACT same recipe as AuthShell (color + dots + corner glows) on the
// page container, so it scrolls with content the way the other auth
// pages do — not pinned to the viewport.
export function FondoPago({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative min-h-screen flex flex-col text-white overflow-x-hidden"
      style={{
        backgroundColor: '#1D0084',
        backgroundImage:
          'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px), ' +
          'radial-gradient(ellipse 960px 560px at 50% 0%, rgba(11,109,240,0.50) 0%, transparent 65%), ' +
          'radial-gradient(ellipse 600px 400px at 100% 100%, rgba(77,163,255,0.16) 0%, transparent 65%)',
        backgroundSize: '28px 28px, auto, auto',
        backgroundRepeat: 'repeat, no-repeat, no-repeat',
      }}
    >
      <main className="relative w-full flex items-start justify-center px-3 sm:px-6 pt-6 sm:pt-12 pb-10 sm:pb-16">
        <Suspense
          fallback={<div className="text-white/70 mt-12">Cargando pago…</div>}
        >
          {children}
        </Suspense>
      </main>
    </div>
  )
}

export default function PagoClient() {
  return (
    <FondoPago>
      <CheckoutPageBody />
    </FondoPago>
  )
}
