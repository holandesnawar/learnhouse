import type { Metadata } from 'next'
import { Suspense } from 'react'
import Verificar from './verificar'

export const metadata: Metadata = {
  title: 'Echtheid controleren — Holandés Nawar',
  description: 'Controleer of een certificaat van Holandés Nawar echt is.',
  robots: { index: false, follow: false },
}

export default function VerificarPagina() {
  return (
    <Suspense>
      <Verificar />
    </Suspense>
  )
}
