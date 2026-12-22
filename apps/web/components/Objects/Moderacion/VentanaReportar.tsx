'use client'
/** La ventana de «Reportar» (22/12/2026). Se abre con `abrirReporte()`. */
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MOTIVOS_REPORTE } from '@services/moderacion/moderacion'

export type Respuesta = { motivo: string; detalle: string; bloquear: boolean }

function Ventana({ nombre, texto, conBloquear, fin }: { nombre: string; texto: string; conBloquear: boolean; fin: (r: Respuesta | null) => void }) {
  const [motivo, setMotivo] = useState('')
  const [detalle, setDetalle] = useState('')
  const [bloquear, setBloquear] = useState(false)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fin(null) }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [fin])
  return (
    <div className="confirmar-app fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/40 p-3" onClick={() => fin(null)} role="dialog" aria-modal="true" aria-label="Reportar">
      <form
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); if (motivo) fin({ motivo, detalle: detalle.trim(), bloquear }) }}
      >
        <div className="min-h-0 overflow-y-auto p-5 pb-2">
          <p className="text-[17px] font-semibold text-[#0B1020]">¿Qué pasa con esto?</p>
          <p className="mt-1 text-[14px] leading-relaxed text-[#4B5565]">
            Lo revisa el equipo de Nawar. {nombre} no sabrá quién lo ha reportado.
          </p>
          {texto ? <p className="mt-3 line-clamp-2 border-l-2 border-[#D3D8E2] pl-3 text-[14px] text-[#4B5565]">{texto}</p> : null}
          <div className="mt-3" role="radiogroup" aria-label="Motivo">
            {MOTIVOS_REPORTE.map((m) => (
              <label key={m.id} className="flex cursor-pointer items-center gap-3 border-b border-[#F0F1F5] py-2.5 text-[15px] text-[#0B1020]">
                <input type="radio" name="motivo" value={m.id} checked={motivo === m.id} onChange={() => setMotivo(m.id)} className="h-[18px] w-[18px] accent-[#0b2da0]" />
                {m.texto}
              </label>
            ))}
          </div>
          <textarea
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
            maxLength={600}
            rows={2}
            placeholder="¿Quieres contarnos algo más?"
            className="mt-3 w-full resize-none rounded-lg border border-[#DDE3EF] px-3 py-2.5 text-[15px] text-[#0B1020] outline-none focus:border-[#0b2da0]"
          />
          {conBloquear ? (
            <label className="mt-2 flex cursor-pointer items-start gap-3 py-1 text-[14.5px] text-[#0B1020]">
              <input type="checkbox" checked={bloquear} onChange={(e) => setBloquear(e.target.checked)} className="mt-0.5 h-[18px] w-[18px] accent-[#0b2da0]" />
              <span>Bloquear también a {nombre}, para no ver lo que escribe</span>
            </label>
          ) : null}
        </div>
        <div className="flex gap-2 p-5 pt-3">
          <button type="button" onClick={() => fin(null)} className="flex-1 rounded-lg border border-[#DDE3EF] px-4 py-2.5 text-[14.5px] font-semibold text-[#4B5565]">
            Cancelar
          </button>
          <button type="submit" disabled={!motivo} className="flex-1 rounded-lg bg-[#0b2da0] px-4 py-2.5 text-[14.5px] font-semibold text-white disabled:bg-[#E9ECF3] disabled:text-[#8A93A3]">
            Enviar reporte
          </button>
        </div>
      </form>
    </div>
  )
}

export function abrirReporte(o: { nombre: string; texto: string; conBloquear: boolean }): Promise<Respuesta | null> {
  return new Promise((resolver) => {
    const caja = document.createElement('div')
    document.body.appendChild(caja)
    const raiz = createRoot(caja)
    let hecho = false
    raiz.render(
      <Ventana
        {...o}
        fin={(r) => {
          if (hecho) return
          hecho = true
          raiz.unmount()
          caja.remove()
          resolver(r)
        }}
      />
    )
  })
}
