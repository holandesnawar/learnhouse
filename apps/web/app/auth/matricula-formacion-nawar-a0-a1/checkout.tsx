'use client'

import React, { Suspense } from 'react'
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
import { Check, ChevronDown, ShieldCheck } from 'lucide-react'
import { getSchoolUrl } from '@services/config/config'
import { masMeses, repartir } from '@/lib/nawar/plazosNuestros'
import { BRAND } from '@/lib/brand'
import { AvisoAcceso, BotonEnviar, BotonIr } from '@components/Auth/MarcoAcceso'
import '@components/Auth/acceso.css'

// El aspecto (26/12/2026) es el de la entrada de la escuela: a un lado, en azul,
// qué se compra y cuánto; al otro, pagar. Los estilos, en
// `components/Auth/acceso.css` (`.pg`). Sin menú ni pie: una página de pago tiene
// un solo trabajo.

// Lo que se compra. La portada no va: llevaba el logo antiguo y empujaba el pago
// hacia abajo en el móvil.
const COURSE_TITLE = 'Formación Holandés Nawar Principiante'
const COURSE_SUBTITLE = 'De cero a defenderte en tu día a día'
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
 * A dónde va quien ve un dato mal escrito, o llega aquí sin su enlace.
 *
 * ⚠️ Nunca a un formulario que cobre (27/12/2026). Había un «Cambiar» que
 * llevaba al de la web, y ese abría un pago nuevo de 435 € a quien tenía un
 * enlace nuestro de 597 €. Los datos los corrige el equipo mandando otro enlace.
 */
const ESCRIBENOS_URL = 'https://www.holandesnawar.com/contacto'

export const GUARANTEE_DAYS = 15

// Stripe Appearance API — palette + spacing matches the rest of /auth/* and
// nawar-web inputs. Card iframe colours are passed via `variables` (Stripe
// limits HTML access for PCI); the rest is normal Tailwind on the wrapper.
const NAWAR_APPEARANCE = {
  theme: 'flat' as const,
  variables: {
    colorPrimary: '#2a10a8',
    colorBackground: '#F0F5FF',
    colorText: '#120a4d',
    colorTextSecondary: '#120a4d',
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
      border: '1px solid #2a10a8',
      boxShadow: 'none',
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
      border: '1px solid #2a10a8',
      boxShadow: 'none',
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
    <AvisoAcceso titulo={['Falta tu', 'enlace de pago.']}>
      <p className="ac-texto">Abre el enlace completo que te enviamos. Si ya no funciona, escríbenos y te mandamos otro.</p>
      <BotonIr href={ESCRIBENOS_URL}>Escríbenos</BotonIr>
    </AvisoAcceso>
  )
}

/** El título. Con un pago por partes (señal o lo que falta, ver `TipoPago`) dice qué se está pagando. */
export function CabeceraPago({ tipo = '', cuotas = 0, resto = 0 }: { tipo?: TipoPago; cuotas?: number; resto?: number }) {
  const [a, b] = resto
    ? ['Guarda', 'cómo pagas el resto.']
    : cuotas
    ? ['Tu matrícula,', `en ${cuotas} pagos.`]
    : tipo === 'resto'
      ? ['Completa', 'tu matrícula.']
      : tipo
        ? ['Reserva', 'tu plaza.']
        : ['Elige cómo', 'quieres pagar.']
  return (
    <h1>
      {a} <span>{b}</span>
    </h1>
  )
}

/**
 * "Pagando como X · email".
 *
 * Se queda aunque la caja de pago la pinte Stripe: le confirma al comprador que
 * el enlace es el suyo. Con `corregir`, a la derecha sale cómo avisar de un dato
 * mal escrito (se abre aparte, sin perder el pago).
 */
export function PagandoComo({ email, fullName, corregir = true }: { email: string; fullName: string; corregir?: boolean }) {
  if (!email) return null
  return (
    <div className="pg-como">
      <span>
        {fullName ? <b>{fullName}</b> : null}
        {email}
      </span>
      {corregir ? (
        <a href={ESCRIBENOS_URL} target="_blank" rel="noreferrer">
          ¿Un dato mal? Escríbenos
        </a>
      ) : null}
    </div>
  )
}

/** Una explicación corta encima de pagar. La misma en las dos páginas de pago:
 *  la de Stripe (esta) y la de Mollie (financiar.tsx). */
export function AvisoPago({ children }: { children: React.ReactNode }) {
  return <p className="pg-aviso">{children}</p>
}

/** El aviso de los plazos, que es de los que más pesan en la decisión. */
function AvisoPlazos() {
  return (
    <AvisoPago>
      ¿Quieres pagar a plazos? Selecciona <b>Klarna</b> (30 días sin comisiones o 3 plazos sin intereses) o{' '}
      <b>Scalapay</b> (3 o 4 plazos sin intereses, con tu tarjeta).
    </AvisoPago>
  )
}

/**
 * El pie de "pago seguro", sin nombrar a Stripe (decisión del usuario), y las
 * condiciones de contratación: quien paga tiene que poder leerlas ANTES. Desde
 * el 27/12/2026 ya no están en el pie de la web nueva, así que no quitarlas.
 */
export function PieSeguro() {
  return (
    <>
      <p className="pg-seguro">
        <ShieldCheck strokeWidth={2} />
        Pago seguro y cifrado
      </p>
      <p className="pg-condiciones">
        Al pagar aceptas las{' '}
        <a href="https://www.holandesnawar.com/condiciones-de-contratacion" target="_blank" rel="noreferrer">
          condiciones de contratación
        </a>
        .
      </p>
    </>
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
  resto = 0,
}: {
  clientSecret: string
  stripePromise: Promise<StripeJS | null>
  email: string
  fullName: string
  tipo?: TipoPago
  cuotas?: number
  resto?: number
}) {
  return (
    <>
      <CabeceraPago tipo={tipo} cuotas={cuotas} resto={resto} />
      <PagandoComo email={email} fullName={fullName} corregir={!tipo && !cuotas && !resto} />
      {/* En una señal (50 €) hablar de pagar a plazos confunde; y en el plan
          propio de plazos, Klarna es justo lo que no ha funcionado. */}
      {tipo === 'senal' || cuotas || resto ? null : <AvisoPlazos />}
      {/* Los colores de DENTRO de este recuadro (botón, campos) no se cambian
          aquí: salen de la marca puesta en Stripe (Configuración → Marca). */}
      <div className="pg-stripe">
        <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
          <EmbeddedCheckout className="min-h-[420px]" />
        </EmbeddedCheckoutProvider>
      </div>
      <PieSeguro />
    </>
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
    <form onSubmit={onSubmit}>
      <CabeceraPago />
      <PagandoComo email={email} fullName={fullName} />
      <AvisoPlazos />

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

      {error ? (
        <p className="ac-error" role="alert">
          {error}
        </p>
      ) : null}
      <BotonEnviar yendo={submitting} disabled={!stripe || !elements}>
        {submitting ? 'Procesando…' : 'Pagar y entrar'}
      </BotonEnviar>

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
    <div className="pg-dinero">
      <div className="pg-fila">
        <span>Total de la formación</span>
        <span>{money(totalCents / 100)}</span>
      </div>
      {prevCents > 0 ? (
        <div className="pg-fila">
          <span>Ya pagado</span>
          <span>− {money(prevCents / 100)}</span>
        </div>
      ) : null}
      <div className="pg-fila total">
        <span>{etiqueta}</span>
        <span className="cifra">{money(amountCents / 100)}</span>
      </div>
      <p className="pg-nota">IVA incluido</p>
      <p className="pg-nota">
        {tipo === 'resto' ? (
          <>
            <b>Con este pago completas tu matrícula.</b> Al terminar te llega un correo para crear tu contraseña y entrar
            en la escuela.
          </>
        ) : (
          <>
            <b>Tu plaza queda reservada.</b> El acceso a la escuela se abre cuando completes el pago: te quedarán{' '}
            {money(quedara / 100)}.
          </>
        )}
      </p>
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
  // El primero puede ser más alto que los demás (28/12/2026): lo que queda, a partes iguales.
  const siguientes = repartir(total - cuotaCents, cuotas - 1)
  const iguales = siguientes.every((c) => c === siguientes[0])
  return (
    <div className="pg-dinero">
      <div className="pg-fila total">
        {/* Más alto que los demás: es el pago adelantado (30/12/2026). */}
        <span>{cuotaCents > siguientes[0] + 1 ? 'Pago adelantado, hoy' : 'Hoy pagas'}</span>
        <span className="cifra">{money(cuotaCents / 100)}</span>
      </div>
      <div className="pg-fila">
        <span>
          Después, {cuotas - 1} {cuotas - 1 === 1 ? 'pago' : 'pagos'} más al mes
        </span>
        <span>
          {iguales
            ? `${money(siguientes[0] / 100)} al mes`
            : siguientes.map((c, i) => (
                <span key={i} className="block whitespace-nowrap">
                  {money(c / 100)}
                </span>
              ))}
        </span>
      </div>
      <div className="pg-fila">
        <span>Total en {cuotas} pagos</span>
        <span>{money(total / 100)}</span>
      </div>
      <p className="pg-nota">IVA incluido</p>
      <p className="pg-nota">
        <b>Entras en la escuela desde hoy.</b> Los otros pagos se cobran solos cada mes con el mismo método de pago, y al{' '}
        {ORDINAL[cuotas] || `pago ${cuotas}`} se acaba: no hay nada que cancelar.
      </p>
    </div>
  )
}

/**
 * Ya pagó por adelantado y está dentro: aquí solo guarda con qué paga el resto
 * (30/12/2026, apps/api/src/services/payments/pago_adelantado.py). Hoy, 0 €, salvo
 * que la fecha del primer cobro ya haya pasado (`dia` a 0).
 */
function DesgloseResto({ resto, cuotaCents, totalCents, prevCents, dia, money }: {
  resto: number
  cuotaCents: number
  totalCents: number
  prevCents: number
  dia: number
  money: (v: number) => string
}) {
  const pagos = repartir(totalCents - prevCents, resto)
  const fechaDe = (i: number) =>
    new Date(masMeses(dia || Date.now() / 1000, i) * 1000).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' })
  return (
    <div className="pg-dinero">
      <div className="pg-fila total">
        <span>Hoy pagas</span>
        <span className="cifra">{money(dia ? 0 : cuotaCents / 100)}</span>
      </div>
      <div className="pg-fila">
        <span>Ya has pagado</span>
        <span>{money(prevCents / 100)}</span>
      </div>
      {pagos.map((c, i) => (
        <div key={i} className="pg-fila">
          <span>{i === 0 && !dia ? 'Hoy' : `El ${fechaDe(i)}`}</span>
          <span>{money(c / 100)}</span>
        </div>
      ))}
      <div className="pg-fila">
        <span>Total</span>
        <span>{money(totalCents / 100)}</span>
      </div>
      <p className="pg-nota">IVA incluido</p>
      <p className="pg-nota">
        <b>Ya estás dentro de la escuela.</b> Los pagos se cobran solos y, al terminar, se acaba: no hay nada que cancelar.
      </p>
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
  resto = 0,
  dia = 0,
  pagos = null,
}: {
  amountCents: number
  currency: string
  tipo?: TipoPago
  totalCents?: number
  prevCents?: number
  cuotas?: number
  /** Tras un pago adelantado: cuántos pagos quedan y el día del primero (segundos). */
  resto?: number
  dia?: number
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

  return (
    <PanelCurso>
      {resto && totalCents > 0 ? (
        <DesgloseResto resto={resto} cuotaCents={amountCents} totalCents={totalCents} prevCents={prevCents} dia={dia} money={money} />
      ) : cuotas && amountCents > 0 ? (
        <DesglosePlazos cuotas={cuotas} cuotaCents={amountCents} totalCents={totalCents} money={money} />
      ) : tipo && totalCents > 0 ? (
        <DesglosePorPartes tipo={tipo} amountCents={amountCents} totalCents={totalCents} prevCents={prevCents} money={money} />
      ) : (
        <div className="pg-dinero">
          <div className="pg-fila total">
            <span>Total</span>
            <span className="cifra">{totalLabel}</span>
          </div>
          <p className="pg-nota">
            {pagos ? 'IVA incluido' : 'Pago único, IVA incluido'}
          </p>
        </div>
      )}
      {pagos?.length ? (
        <div className="pg-dinero">
          {pagos.map((p, i) => (
            <div key={p.cuando} className={`pg-fila${i ? '' : ' total'}`}>
              <span>{p.cuando}</span>
              <span>{money(p.cents / 100)}</span>
            </div>
          ))}
        </div>
      ) : null}
    </PanelCurso>
  )
}

/** El panel azul: el curso, el dinero (lo que se le pase), qué incluye y, pegada
 *  al precio, la garantía. En el móvil, «Qué incluye» va plegado. */
export function PanelCurso({ children }: { children?: React.ReactNode }) {
  return (
    <aside className="ac-panel">
      <img src={BRAND.n.oscuro} alt="" className="n" />
      <a href="https://www.holandesnawar.com/" aria-label="Volver a Holandés Nawar">
        <img src={BRAND.logo.oscuro} alt="Holandés Nawar" className="logo" />
      </a>
      <p className="pg-que">{COURSE_TITLE}</p>
      <p className="pg-sub">{COURSE_SUBTITLE}</p>
      <details className="pg-incluye">
        <summary>
          Qué incluye <ChevronDown strokeWidth={2.2} />
        </summary>
        <ul className="pg-lista">
          {COURSE_FEATURES.map((f) => (
            <li key={f}>
              <Check strokeWidth={2.6} />
              {f}
            </li>
          ))}
        </ul>
      </details>
      {children}
      <p className="pg-garantia">
        <ShieldCheck strokeWidth={1.9} />
        <span>
          <b>{GUARANTEE_DAYS} días de garantía.</b> Si no es para ti, escribes a soporte@holandesnawar.com y te devolvemos el 100 %.
        </span>
      </p>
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

  // El resto tras un pago adelantado: ver `DesgloseResto`.
  const restoCrudo = parseInt(sp.get('resto') || '0', 10) || 0
  const resto = restoCrudo >= 1 && restoCrudo <= 6 ? restoCrudo : 0
  const dia = parseInt(sp.get('dia') || '0', 10) || 0

  const stripePromise = React.useMemo<Promise<StripeJS | null> | null>(() => {
    if (!publishableKey) return null
    return loadStripe(publishableKey)
  }, [publishableKey])

  if (!clientSecret || !publishableKey || !stripePromise) {
    return (
      <MarcoPago resumen={<PanelCurso />}>
        <MissingParams />
      </MarcoPago>
    )
  }

  const esSesionDePago = clientSecret.startsWith('cs_')

  return (
    <MarcoPago
      resumen={
        <CourseSummary
          amountCents={amountCents}
          currency={currency}
          tipo={tipo}
          totalCents={totalCents}
          prevCents={prevCents}
          cuotas={cuotas}
          resto={resto}
          dia={dia}
        />
      }
    >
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
          resto={resto}
        />
      ) : (
        <Elements stripe={stripePromise} options={{ clientSecret, appearance: NAWAR_APPEARANCE, locale: 'es' }}>
          <CheckoutInner email={email} fullName={fullName} phone={phone} />
        </Elements>
      )}
    </MarcoPago>
  )
}

/** El marco de todas las páginas de pago: el resumen en azul y, al lado, lo que toque. */
export function MarcoPago({ resumen, children }: { resumen: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="ac pg">
      {resumen}
      <main className="ac-lado">
        <div className="ac-in">{children}</div>
      </main>
    </div>
  )
}

export function EsperaPago({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="min-h-dvh bg-white" />}>{children}</Suspense>
}

export default function PagoClient() {
  return (
    <EsperaPago>
      <CheckoutPageBody />
    </EsperaPago>
  )
}
