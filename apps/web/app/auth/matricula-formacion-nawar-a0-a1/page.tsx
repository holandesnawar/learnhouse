import type { Metadata } from 'next'
import CheckoutClient from './checkout'
import ElegirPlazos from './elegir'
import Financiar from './financiar'

export const metadata: Metadata = {
  title: 'Matrícula — Formación Holandés Nawar Principiante',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

// La caja de pago: se abre solo con un enlace del equipo (`cs` + `pk`). Sin él
// sale «Falta tu enlace de pago». Aquí hubo un formulario que cobraba 435 € a
// cualquiera; se quitó el 27/12/2026 (ver `solo_con_enlace` en routers/payments.py).
export default async function MatriculaPage({
  searchParams,
}: {
  searchParams: Promise<{ elegir?: string; t?: string; financiar?: string }>
}) {
  const params = await searchParams
  // El enlace «A plazos» del equipo: primero se elige 3 o 4 pagos (elegir.tsx).
  if (params.elegir === 'plazos' && params.t) {
    return <ElegirPlazos />
  }
  // Financiar por Mollie (Riverty, in3…): su dirección y cómo quiere pagar.
  if (params.financiar) {
    return <Financiar />
  }
  return <CheckoutClient />
}
