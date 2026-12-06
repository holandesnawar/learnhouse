'use client'
import React from 'react'
import { partirNegrita } from '@/lib/nawar/negrita'

/** El texto con lo de entre *asteriscos* en negrita, como en WhatsApp. */
export default function ConNegrita({ texto }: { texto: string | null | undefined }) {
  if (!texto) return null
  return (
    <>
      {partirNegrita(texto).map((t, i) =>
        t.negrita ? (
          <strong key={i} className="font-semibold">
            {t.texto}
          </strong>
        ) : (
          <React.Fragment key={i}>{t.texto}</React.Fragment>
        )
      )}
    </>
  )
}
