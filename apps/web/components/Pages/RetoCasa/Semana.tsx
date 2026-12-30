'use client'
/**
 * Su semana ANTES de dejar los datos (usuario: «debe tener claro que lo quiere…
 * día 1 aprendes esto, día 2 esto otro»). `Dias`: los siete, uno a uno, cada uno
 * en su cuarto. `Semana`: la lista entera, lo que dirá el día 7 y el botón.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { SpeakerHigh } from '@phosphor-icons/react'
import type { Cuarto, EscenaCasa } from '@/lib/nawar/casa/escena'
import type { SonidoCasa } from '@/lib/nawar/casa/sonido'
import { Titulo } from './piezas'

export type Previa = {
  dias: { n: number; titulo: string; aprendes: string; frases: number; muestra: { nl: string; es: string } | null }[]
  total: number
  final: { nl: string; es: string }
  diagnostico: { titulo: string; filas: { id: string; rotulo: string; t: string; x: string }[] }
}

/** Qué le frena, qué tiene ya y por dónde empieza (`services/reto/diagnostico.py`).
 * Sale fila a fila, y con cada una se enciende un cuarto. */
export function Diagnostico({ previa, historia, escena, cuartos, onSeguir }: { previa: Previa; historia: string; escena: EscenaCasa; cuartos: Cuarto[]; onSeguir: () => void }) {
  const d = previa.diagnostico
  useEffect(() => {
    const t = d.filas.map((_, i) => setTimeout(() => escena.encender(cuartos[i], 0.8), 700 + i * 1100))
    return () => t.forEach(clearTimeout)
  }, [d, escena, cuartos])
  return (
    <>
      <div>
        <Titulo>{d.titulo}</Titulo>
        <p className="cs-sub">{historia}</p>
      </div>
      <dl className="cs-diag">
        {d.filas.map((f, i) => (
          <div key={f.id} style={{ animationDelay: `${700 + i * 1100}ms` }}>
            <dt>{f.rotulo}</dt>
            <dd>
              <strong>{f.t}</strong>
              {f.x}
            </dd>
          </div>
        ))}
      </dl>
      <button type="button" className="cs-go" onClick={onSeguir}>
        Seguir
      </button>
    </>
  )
}

export function Dias({ previa, cuartos, escena, sonido, onFin }: { previa: Previa; cuartos: Cuarto[]; escena: EscenaCasa; sonido: SonidoCasa; onFin: () => void }) {
  const [i, setI] = useState(0)
  const fin = useRef(false)
  const d = previa.dias[i]
  const pasar = useCallback(() => {
    if (i < previa.dias.length - 1) return setI(i + 1)
    if (fin.current) return
    fin.current = true
    onFin()
  }, [i, previa.dias.length, onFin])
  useEffect(() => {
    let vivo = true
    escena.camara(cuartos[i])
    escena.solo({}, 250)
    const t1 = setTimeout(() => escena.encender(cuartos[i], 1), i ? 650 : 900)
    if (i === 0) void sonido.dice('semana', 200)
    const m = previa.dias[i].muestra
    const t2 = m && i ? setTimeout(() => vivo && void sonido.nl(m.nl), 1500) : 0
    const prox = previa.dias[i + 1]?.muestra
    if (prox) sonido.prepararNl(prox.nl)
    const t3 = setTimeout(pasar, 6200)
    return () => {
      vivo = false
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [i, pasar, cuartos, escena, sonido, previa])
  return (
    <div className="cs-ui" style={{ pointerEvents: 'auto', justifyContent: 'flex-end' }} onClick={() => { sonido.clic(); pasar() }}>
      <div className="cs-dia" aria-live="polite">
        <div className="cs-puntos">
          {previa.dias.map((x, k) => (
            <i key={x.n} className={k <= i ? 'si' : ''} />
          ))}
        </div>
        <div key={i} style={{ minHeight: 208 }} className="cs-frase">
          <p style={{ marginTop: 0, fontSize: 15.5, fontWeight: 600, color: '#ffca7d' }}>Día {d.n}</p>
          <h2>{d.titulo}</h2>
          <p>{d.aprendes}</p>
          {d.muestra ? <p className="nl" lang="nl">{d.muestra.nl}</p> : null}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
          <button type="button" className="cs-go2" onClick={(e) => { e.stopPropagation(); sonido.clic(); onFin() }}>
            Ver la semana entera
          </button>
          <button type="button" className="cs-go2" onClick={(e) => { e.stopPropagation(); sonido.clic(); pasar() }}>
            {i < 6 ? `Día ${d.n + 1}` : 'Terminar'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function Semana({ previa, sonido, onSeguir }: { previa: Previa; sonido: SonidoCasa; onSeguir: () => void }) {
  return (
    <>
      <div>
        <Titulo>Esto sabrás en 7 días</Titulo>
        <p className="cs-sub">{previa.total} frases tuyas, hablando desde el primer día.</p>
      </div>
      <div className="cs-lista">
        <ol>
          {previa.dias.map((d) => (
            <li key={d.n}>
              <b>{d.n}</b>
              <strong>{d.titulo}</strong>
              <p>{d.aprendes}</p>
            </li>
          ))}
        </ol>
        <div className="cs-final">
          <p style={{ fontSize: 16.5, fontWeight: 600 }}>El día 7 dirás esto, de corrido:</p>
          <p className="nl" lang="nl">{previa.final.nl}</p>
          <button type="button" className="cs-go2" style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => { sonido.clic(); void sonido.nl(previa.final.nl.replace(' …', '')) }}>
            <SpeakerHigh size={20} weight="fill" /> Oírlo
          </button>
          <p style={{ marginTop: 16, fontSize: 16, lineHeight: 1.45 }}>Hoy te grabas como te salga. El día 7 te grabas otra vez y escuchas las dos.</p>
        </div>
      </div>
      <div>
        <button type="button" className="cs-go" onClick={onSeguir}>
          Quiero mi semana
        </button>
        <p className="cs-pie">Es gratis. No pedimos tarjeta.</p>
      </div>
    </>
  )
}
