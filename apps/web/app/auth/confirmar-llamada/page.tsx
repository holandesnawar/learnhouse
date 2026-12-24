import type { Metadata } from 'next'
import { Suspense } from 'react'
import ConfirmarLlamada from './confirmar'

export const metadata: Metadata = {
  title: 'Confirma tu llamada — Holandés Nawar',
  description: 'Dinos que vienes a tu llamada con Holandés Nawar.',
  robots: { index: false, follow: false },
}

export default function ConfirmarLlamadaPagina() {
  return (
    <Suspense>
      <ConfirmarLlamada />
    </Suspense>
  )
}
