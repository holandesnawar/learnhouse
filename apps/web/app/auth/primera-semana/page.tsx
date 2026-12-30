import type { Metadata } from 'next'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import PrimeraSemana from './primera-semana'

export const metadata: Metadata = {
  title: '7 días para hablar holandés | Holandés Nawar',
  description: 'Te grabas hoy, te grabas el día 7 y oyes la diferencia. Diez minutos al día, con tus frases. Gratis.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/**
 * El reto de antes («Mijn eerste week», 10/11/2026). Desde el 30/12/2026 el reto es la casa
 * (`/auth/reto`) y esta dirección lleva allí con todo lo que traiga: los botones de los
 * correos de systeme.io apuntan aquí (`?correo=…`). El de antes se guarda en `?antes=1`.
 */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams
  if (!p.antes) {
    const q = new URLSearchParams(Object.entries(p).map(([k, v]) => [k, String(Array.isArray(v) ? v[0] : (v ?? ''))])).toString()
    redirect(`/auth/reto${q ? `?${q}` : ''}`)
  }
  return (
    <Suspense fallback={null}>
      <PrimeraSemana />
    </Suspense>
  )
}
