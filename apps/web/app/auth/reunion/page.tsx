import type { Metadata } from 'next'
import { Suspense } from 'react'
import ReunionPorEnlace from './reunion'

export const metadata: Metadata = {
  title: 'Reunión del equipo — Holandés Nawar',
  description: 'Di qué horas te van para la reunión.',
  robots: { index: false, follow: false },
}

export default function ReunionPagina() {
  return (
    <Suspense>
      <ReunionPorEnlace />
    </Suspense>
  )
}
