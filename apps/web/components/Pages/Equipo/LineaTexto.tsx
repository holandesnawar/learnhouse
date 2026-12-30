/** Una línea de un proceso: la negrita entre `**` y los enlaces, que se pueden pulsar. */
import React from 'react'
import { trozosNegrita } from '@/lib/nawar/salaProfes'

/** Los enlaces pegados en el texto (Google Docs, Loom…) se pueden pulsar (09/11/2026). */
function ConEnlaces({ t }: { t: string }) {
  const trozos = t.split(/(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/g)
  return (
    <>
      {trozos.map((x, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={x}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0b2da0] underline break-all"
          >
            {x.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}
          </a>
        ) : (
          <React.Fragment key={i}>{x}</React.Fragment>
        )
      )}
    </>
  )
}

export function Linea({ texto }: { texto: string }) {
  return (
    <>
      {trozosNegrita(texto).map((t, i) =>
        t.negrita ? (
          <strong key={i} className="font-semibold text-[#0B1033]">
            <ConEnlaces t={t.t} />
          </strong>
        ) : (
          <ConEnlaces key={i} t={t.t} />
        )
      )}
    </>
  )
}
