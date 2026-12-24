'use client'

/**
 * «Más adelante» (24/12/2026): la ventana que sale al pasar a alguien a esa
 * columna (arrastrando, desde la ficha o en «¿Qué pasó?») y sus campos. Pide
 * lo que hace falta para retomarla: en qué mes quiere empezar, qué nivel le
 * interesa, cuándo volver a llamarle y una nota. Ese día la tarjeta vuelve
 * sola a Por llamar (`services/panel/mas_adelante.py`).
 *
 *   const d = await preguntarMasAdelante('Ana')
 *   if (!d) return
 */

import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { hoyISO } from '@services/stats/contactos'
import { NIVELES_INTERES, fechaPropuesta, mesesQueVienen, nombreMes, type DatosMasAdelante } from '@/lib/nawar/masAdelante'
import { BOTON, BOTON_PRINCIPAL } from './ui'

export const masAdelanteVacio = (previo: Partial<DatosMasAdelante> = {}): DatosMasAdelante => ({
  mes: previo.mes || '',
  nivel: previo.nivel || '',
  fecha: previo.fecha || fechaPropuesta(previo.mes || '', hoyISO()),
  nota: '',
})

const CAMPO = 'w-full h-10 rounded-lg border border-[#D3D8E2] bg-white px-3 text-[14px] text-[#0B1020] outline-none focus:border-[#0B1020]'
const ROTULO = 'block text-[13px] font-medium text-[#0B1020] mb-1.5'

/** Los campos, sueltos: también van dentro de la ventana de la llamada (`sinNota`: allí ya hay una caja de nota). */
export function CamposMasAdelante({ datos, onChange, sinNota = false }: { datos: DatosMasAdelante; onChange: (d: DatosMasAdelante) => void; sinNota?: boolean }) {
  const hoy = hoyISO()
  const meses = useMemo(() => {
    const m = mesesQueVienen(hoy)
    // El mes que ya tenía, aunque haya pasado: que no se pierda al volver a abrir.
    return datos.mes && nombreMes(datos.mes) && !m.some((x) => x.id === datos.mes) ? [{ id: datos.mes, nombre: nombreMes(datos.mes, hoy) }, ...m] : m
  }, [hoy, datos.mes])
  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label>
          <span className={ROTULO}>¿Cuándo quiere empezar?</span>
          <select
            value={datos.mes}
            onChange={(e) => onChange({ ...datos, mes: e.target.value, fecha: fechaPropuesta(e.target.value, hoy) })}
            className={CAMPO}
          >
            <option value="">Aún no lo sabe</option>
            {meses.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre.charAt(0).toUpperCase() + m.nombre.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={ROTULO}>¿Cuándo le llamamos?</span>
          <input type="date" min={hoyISO(1)} value={datos.fecha} onChange={(e) => onChange({ ...datos, fecha: e.target.value })} className={CAMPO} />
        </label>
      </div>
      <div>
        <span className={ROTULO}>¿Qué nivel le interesa?</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Nivel que le interesa">
          {NIVELES_INTERES.map((n) => {
            const si = datos.nivel === n.id
            return (
              <button
                key={n.id}
                type="button"
                aria-pressed={si}
                onClick={() => onChange({ ...datos, nivel: si ? '' : n.id })}
                className={`h-9 px-3.5 rounded-lg border text-[13.5px] font-medium ${si ? 'border-[#0B1020] bg-[#0B1020] text-white' : 'border-[#D3D8E2] text-[#0B1020] hover:border-[#0B1020]'}`}
              >
                {n.nombre}
              </button>
            )
          })}
        </div>
      </div>
      {sinNota ? null : (
        <label className="block">
          <span className={ROTULO}>¿Qué hay que saber al llamarle?</span>
          <textarea
            value={datos.nota}
            onChange={(e) => onChange({ ...datos, nota: e.target.value })}
            rows={3}
            maxLength={1500}
            placeholder="Se muda en febrero, quiere hablarlo con su pareja…"
            className={`${CAMPO} h-auto py-2.5 resize-none`}
          />
        </label>
      )}
    </div>
  )
}

function Ventana({ nombre, previo, fin }: { nombre: string; previo: Partial<DatosMasAdelante>; fin: (d: DatosMasAdelante | null) => void }) {
  const [datos, setDatos] = useState(() => masAdelanteVacio(previo))
  useEffect(() => {
    // En captura y sin dejarlo pasar: Escape cierra esta ventana, no la ficha de debajo.
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      fin(null)
    }
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [fin])
  return (
    <div className="confirmar-app fixed inset-0 z-[10050] flex items-end sm:items-center justify-center bg-black/40 p-3" onClick={() => fin(null)} role="dialog" aria-modal="true" aria-label="Más adelante">
      <form
        className="w-full max-w-[460px] max-h-full overflow-y-auto rounded-2xl bg-white p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (datos.fecha) fin(datos)
        }}
      >
        <p className="text-[17px] font-semibold text-[#0B1020]">{nombre ? `${nombre} quiere empezar más adelante` : 'Quiere empezar más adelante'}</p>
        <p className="mt-1 mb-4 text-[13.5px] text-[#4B5565] leading-relaxed">Ese día su tarjeta vuelve sola a «Por llamar», con lo que apuntes aquí.</p>
        <CamposMasAdelante datos={datos} onChange={setDatos} />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => fin(null)} className={`${BOTON} !h-10`}>
            Cancelar
          </button>
          <button type="submit" disabled={!datos.fecha} className={`${BOTON_PRINCIPAL} !h-10`}>
            Guardar
          </button>
        </div>
      </form>
    </div>
  )
}

export function preguntarMasAdelante(nombre: string, previo: Partial<DatosMasAdelante> = {}): Promise<DatosMasAdelante | null> {
  if (typeof document === 'undefined') return Promise.resolve(null)
  return new Promise((resolver) => {
    const caja = document.createElement('div')
    document.body.appendChild(caja)
    const raiz = createRoot(caja)
    let hecho = false
    const fin = (d: DatosMasAdelante | null) => {
      if (hecho) return
      hecho = true
      raiz.unmount()
      caja.remove()
      resolver(d)
    }
    raiz.render(<Ventana nombre={(nombre || '').trim().split(/\s+/)[0] || ''} previo={previo} fin={fin} />)
  })
}
