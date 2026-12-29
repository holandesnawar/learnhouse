'use client'
/** «Objetivo y costes» de los KPIs y cómo conectar Meta (28/12/2026). */
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Plus, X } from 'lucide-react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { guardarAjustesKpis, type Cuadro } from '@services/stats/cuadro'
import { aCentimos, aNumero } from '@/lib/nawar/importe'
import { nombreMes } from '@/lib/nawar/meses'
import { BOTON, BOTON_PRINCIPAL } from './ui'

const CAMPO = 'h-10 w-full rounded-lg border border-[#d5d9e8] bg-white px-3 text-[14.5px] text-[#0e1330] outline-none focus:border-[#1546d6]'

function Ventana({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onCerrar])
  return (
    <EnElCuerpo>
      <div className="ventana-app fixed inset-0 z-[1000] flex items-end justify-center bg-[#0B1020]/40 sm:items-center sm:p-4" onClick={onCerrar}>
        <div role="dialog" aria-label={titulo} onClick={(e) => e.stopPropagation()} className="flex max-h-[92dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-[#e3e6f0] px-5 py-4">
            <p className="text-[17px] font-semibold text-[#0e1330]">{titulo}</p>
            <button type="button" onClick={onCerrar} aria-label="Cerrar" className="text-[#5a6184] hover:text-[#0e1330]">
              <X size={19} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </EnElCuerpo>
  )
}

const euro = (c: number) => (c / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 })
const numero = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2 })

export default function KpisAjustes({ d, onCerrar, onGuardado }: { d: Cuadro; onCerrar: () => void; onGuardado: () => void }) {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token as string
  const a = d.ajustes
  const mes = d.mes || new Date().toISOString().slice(0, 7)
  const siguiente = (() => {
    const [y, m] = mes.split('-').map(Number)
    return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
  })()
  const [este, setEste] = useState(String(a.objetivos[mes] ?? a.objetivo))
  const [otro, setOtro] = useState(String(a.objetivos[siguiente] ?? a.objetivo))
  const [iva, setIva] = useState(numero(a.iva_pct))
  const [cobro, setCobro] = useState(numero(a.cobro_pct))
  const [clases, setClases] = useState(a.clases.map((c) => ({ nombre: c.nombre, importe: euro(c.importe_cents), veces: numero(c.veces) })))
  const [guardando, setGuardando] = useState(false)
  const cambiar = (i: number, k: 'nombre' | 'importe' | 'veces', v: string) => setClases((cs) => cs.map((c, j) => (j === i ? { ...c, [k]: v } : c)))

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    const listas = clases.filter((c) => c.nombre.trim()).map((c) => ({ nombre: c.nombre.trim(), importe_cents: aCentimos(c.importe), veces: aNumero(c.veces) }))
    const numeros = [aNumero(este), aNumero(otro), aNumero(iva), aNumero(cobro), ...listas.flatMap((c) => [c.importe_cents, c.veces])]
    if (numeros.some((n) => Number.isNaN(n) || n < 0)) return toast.error('Mira los números: hay alguno que no se entiende')
    setGuardando(true)
    try {
      await guardarAjustesKpis(org.id, { iva_pct: aNumero(iva), cobro_pct: aNumero(cobro), clases: listas, objetivos: { ...a.objetivos, [mes]: aNumero(este), [siguiente]: aNumero(otro) } }, token)
      toast.success('Guardado')
      onGuardado()
    } catch (err: any) {
      toast.error(err?.message || 'No se ha podido guardar')
      setGuardando(false)
    }
  }

  const rotulo = 'mb-1.5 block text-[13.5px] font-medium text-[#0e1330]'
  return (
    <Ventana titulo="Objetivo y costes" onCerrar={onCerrar}>
      <form onSubmit={guardar} className="flex min-h-0 flex-1 flex-col">
        <div className="space-y-6 overflow-y-auto px-5 py-5">
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                [`Ventas en ${nombreMes(mes).toLowerCase()}`, este, setEste],
                [`Ventas en ${nombreMes(siguiente).toLowerCase()}`, otro, setOtro],
                ['IVA dentro del precio (%)', iva, setIva],
                ['Klarna, in3 o tarjeta (%)', cobro, setCobro],
              ] as const
            ).map(([t, v, set]) => (
              <label key={t}>
                <span className={rotulo}>{t}</span>
                <input value={v} onChange={(e) => set(e.target.value)} inputMode="decimal" className={CAMPO} />
              </label>
            ))}
          </div>
          <div>
            <p className={rotulo}>Lo que cuestan las clases</p>
            <div className="space-y-2">
              <div className="grid grid-cols-[minmax(0,1fr)_86px_86px_24px] gap-2 text-[12.5px] text-[#4a5178]">
                <span>Qué</span>
                <span>€ cada una</span>
                <span>A la semana</span>
              </div>
              {clases.map((c, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_86px_86px_24px] items-center gap-2">
                  <input value={c.nombre} onChange={(e) => cambiar(i, 'nombre', e.target.value)} aria-label="Qué clase" className={CAMPO} />
                  <input value={c.importe} onChange={(e) => cambiar(i, 'importe', e.target.value)} aria-label="Euros cada una" inputMode="decimal" className={CAMPO} />
                  <input value={c.veces} onChange={(e) => cambiar(i, 'veces', e.target.value)} aria-label="Veces a la semana" inputMode="decimal" className={CAMPO} />
                  <button type="button" onClick={() => setClases((cs) => cs.filter((_, j) => j !== i))} aria-label={`Quitar ${c.nombre}`} className="text-[#5a6184] hover:text-[#c8322b]">
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setClases((cs) => [...cs, { nombre: '', importe: '', veces: '1' }])} className="mt-2.5 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#1546d6] hover:underline">
              <Plus size={14} /> Añadir otra
            </button>
          </div>
          <p className="text-[13.5px] leading-relaxed text-[#2b3157]">La comisión del closer sale de Visión → Ajustes, y los programas, de los gastos fijos de Dinero.</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-[#e3e6f0] px-5 py-3.5">
          <button type="button" onClick={onCerrar} className={BOTON}>
            Cancelar
          </button>
          <button type="submit" disabled={guardando} className={BOTON_PRINCIPAL}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </Ventana>
  )
}

const PASOS: React.ReactNode[] = [
  <>
    Entra en <b>business.facebook.com</b> → Configuración → Usuarios → <b>Usuarios del sistema</b> → Añadir. Nombre «Nawar KPIs», rol empleado.
  </>,
  <>
    En ese usuario, <b>Asignar activos</b> → Cuentas publicitarias → la tuya → solo «Ver rendimiento».
  </>,
  <>
    <b>Generar token</b>: elige tu app, caducidad «Nunca» y marca solo el permiso <b>ads_read</b>. Si no te sale ninguna app, créala antes en developers.facebook.com (tipo Empresa).
  </>,
  <>
    Cópialo y pégalo en Railway → learnhouse → Variables, con el nombre <b>LEARNHOUSE_META_ADS_TOKEN</b>.
  </>,
  <>Vuelve aquí y pulsa «Leer ahora». Desde ese día se lee solo cada mañana.</>,
]

/** Que Meta sepa quién compra (29/12/2026, services/stats/meta_compras.py). */
const PASOS_VENTAS: React.ReactNode[] = [
  <>
    Entra en <b>Administrador de eventos</b> de Meta y elige el píxel <b>Hebben&amp;Zijn</b> (el que acaba en 8099).
  </>,
  <>
    <b>Configuración</b> → API de conversiones → <b>Generar token de acceso</b>.
  </>,
  <>
    Cópialo y pégalo en Railway → learnhouse → Variables, con el nombre <b>LEARNHOUSE_META_CAPI_TOKEN</b>.
  </>,
]

export function ConectarMeta({ que = 'gasto', onCerrar }: { que?: 'gasto' | 'ventas'; onCerrar: () => void }) {
  return (
    <Ventana titulo={que === 'gasto' ? 'Leer el gasto de Meta' : 'Que Meta sepa quién compra'} onCerrar={onCerrar}>
      <div className="space-y-4 overflow-y-auto px-5 py-5">
        <ol className="space-y-3.5">
          {(que === 'gasto' ? PASOS : PASOS_VENTAS).map((p, i) => (
            <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-[#2b3157] [&_b]:font-semibold [&_b]:text-[#0e1330]">
              <span className="w-4 shrink-0 font-semibold tabular-nums text-[#1546d6]">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
        <p className="text-[13.5px] leading-relaxed text-[#2b3157]">{que === 'gasto' ? 'Es una clave solo para mirar: con ella no se puede gastar ni cambiar un anuncio. No la mandes por el chat.' : 'Solo se avisa de quien aceptó la publicidad en la web, con sus datos cifrados. No mandes la clave por el chat.'}</p>
      </div>
    </Ventana>
  )
}
