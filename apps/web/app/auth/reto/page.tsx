import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import RetoCasa from '@components/Pages/RetoCasa/RetoCasa'

export const metadata: Metadata = {
  title: 'Reto de 7 días para hablar holandés | Holandés Nawar',
  description: 'Año nuevo, nueva oportunidad. Siete días, diez minutos al día, con tus frases. Gratis.',
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#05070f' }
export const dynamic = 'force-dynamic'

/** La casa del reto. Todo, en `components/Pages/RetoCasa/RetoCasa.tsx`. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <RetoCasa />
    </Suspense>
  )
}
