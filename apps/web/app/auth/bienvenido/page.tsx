import type { Metadata } from 'next'
import { Check, Mail } from 'lucide-react'
import MarcoAcceso, { AvisoAcceso, BotonIr } from '@components/Auth/MarcoAcceso'

export const metadata: Metadata = {
  title: 'Bienvenido a Holandés Nawar',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function euros(cents: number, moneda: string): string {
  const v = (cents || 0) / 100
  try {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: (moneda || 'eur').toUpperCase(),
      minimumFractionDigits: v % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(v)
  } catch {
    return `${v} €`
  }
}

/**
 * Después de pagar una SEÑAL o un pago a cuenta (06/10/2026): la plaza queda
 * guardada, pero todavía no hay cuenta ni correo de contraseña. Decirle
 * "bienvenido, mira tu correo" aquí sería mentirle. Lo manda la vuelta de la
 * sesión de pago con `?reserva=1&pag=…&pend=…` (services/payments/reservas.py).
 */
function PlazaReservada({ pagado, pendiente, moneda }: { pagado: number; pendiente: number; moneda: string }) {
  return (
    <MarcoAcceso>
      <AvisoAcceso icono={<Check strokeWidth={2.6} />} titulo={['Tu plaza', 'está reservada.']}>
        <p className="ac-texto">
          Hemos recibido tu pago. Cuando pagues el resto, te llegará un correo para crear tu contraseña y entrar en la escuela.
        </p>
        <dl className="ac-cuentas">
          <div>
            <dt>Has pagado</dt>
            <dd>{euros(pagado, moneda)}</dd>
          </div>
          <div>
            <dt>Te queda</dt>
            <dd>{euros(pendiente, moneda)}</dd>
          </div>
        </dl>
        <p className="ac-texto">El recibo de este pago te llega por correo.</p>
        <BotonIr href="https://www.holandesnawar.com/">Volver a la web</BotonIr>
      </AvisoAcceso>
    </MarcoAcceso>
  )
}

/** Pagó por adelantado, ya está dentro y acaba de guardar con qué paga el resto (30/12/2026). */
function RestoGuardado({ pagos, cuota, dia }: { pagos: number; cuota: number; dia: number }) {
  const cuando = dia
    ? new Date(dia * 1000).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' })
    : ''
  return (
    <MarcoAcceso>
      <AvisoAcceso icono={<Check strokeWidth={2.6} />} titulo={['Todo', 'listo.']}>
        <p className="ac-texto">
          {cuando
            ? `Hoy no has pagado nada. ${pagos === 1 ? 'El pago que falta' : 'El primer pago'}, de ${euros(cuota, 'eur')}, se cobra solo el ${cuando}.`
            : `Hemos cobrado ${euros(cuota, 'eur')}.`}
          {pagos > 1 ? ' Los demás, cada mes, hasta completar tu matrícula.' : ''}
        </p>
        <BotonIr href="/login">Entrar en la escuela</BotonIr>
      </AvisoAcceso>
    </MarcoAcceso>
  )
}

/**
 * Landing the buyer sees right after Stripe Checkout succeeds.
 * Account provisioning happens server-side via the webhook (seconds), and a
 * "create your password" link arrives by email. This page tells them that
 * and offers a button to log in once they have the password set.
 */
export default async function BienvenidoPage({
  searchParams,
}: {
  searchParams: Promise<{ reserva?: string; pag?: string; pend?: string; cur?: string; resto?: string; cuota?: string; dia?: string }>
}) {
  const sp = await searchParams
  const pendiente = parseInt(sp.pend || '0', 10) || 0
  if (sp.reserva === '1' && pendiente > 0) {
    return <PlazaReservada pagado={parseInt(sp.pag || '0', 10) || 0} pendiente={pendiente} moneda={sp.cur || 'eur'} />
  }
  const resto = parseInt(sp.resto || '0', 10) || 0
  if (resto > 0) {
    return <RestoGuardado pagos={resto} cuota={parseInt(sp.cuota || '0', 10) || 0} dia={parseInt(sp.dia || '0', 10) || 0} />
  }
  return (
    <MarcoAcceso>
      <AvisoAcceso icono={<Mail strokeWidth={1.8} />} titulo={['Ya formas parte', 'de la escuela.']}>
        <p className="ac-texto">
          Tu compra está confirmada. Te acabamos de mandar un correo con un enlace para crear tu contraseña.
        </p>
        <p className="ac-texto">¿No lo ves? Mira en spam o en promociones. Suele tardar un minuto.</p>
        <BotonIr href="/login">Ya he creado mi contraseña</BotonIr>
      </AvisoAcceso>
    </MarcoAcceso>
  )
}
