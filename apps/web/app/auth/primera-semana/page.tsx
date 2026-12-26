import type { Metadata } from 'next'
import { Suspense } from 'react'
import PrimeraSemana from './primera-semana'

export const metadata: Metadata = {
  title: '7 días para hablar holandés | Holandés Nawar',
  description: 'Te grabas hoy, te grabas el día 7 y oyes la diferencia. Diez minutos al día, con tus frases. Gratis.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/**
 * «Mijn eerste week» (10/11/2026): el reto personalizado de 7 días. Vive bajo
 * /auth porque ahí las páginas se ven sin sesión (ver CLAUDE.md, el middleware
 * de /auth/*). Todo lo demás, en `primera-semana.tsx` y, en el servidor,
 * `apps/api/src/services/reto/reto.py`.
 */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <PrimeraSemana />
    </Suspense>
  )
}
