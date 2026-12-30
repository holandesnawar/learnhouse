'use client'
/**
 * Dinero → Resumen (28/12/2026, el Panel nuevo): un mes de un vistazo. Lo que
 * entró, lo que salió y lo que queda; en qué se fue y qué hay pendiente. Cada
 * pago cuenta en el mes en que entró (apps/api/src/services/stats/dinero.py).
 * Sustituye a tener que mirar Clientes, Pagos a plazos, Facturas y Gastos.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Loader2 } from 'lucide-react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getDinero, type MesDinero, type PanelDinero } from '@services/stats/school'
import { euros, getClientes, type Cliente } from '@services/panel/panel'
import { getPlazos, type PlanEnLista } from '@services/stats/kpis'
import { mesCorto, mesDe, moverMes, nombreMes } from '@/lib/nawar/meses'
import { necesitaAlgo } from '../Panel/PlazosPanel'
import { Cifra, ROJO, Seccion, Tira, VERDE } from '../Panel/ui'
import Mes from './Mes'
import { useRecordado } from '@/lib/nawar/recordado'

const COBRADO = '#2a10a8'
const GASTOS = '#8cb4f5'

/** Seis meses, dos barras cada uno. Tocar un mes lo abre arriba. */
function Barras({ meses, mes, onMes }: { meses: MesDinero[]; mes: string; onMes: (m: string) => void }) {
  const max = Math.max(1, ...meses.flatMap((m) => [m.cobrado_cents, m.gastos_cents]))
  const alto = (c: number) => (c > 0 ? Math.max(3, Math.round((c / max) * 132)) : 0)
  return (
    <div className="flex items-end gap-2 sm:gap-4 border-b border-[#E6E8EE]">
      {meses.map((m) => (
        <button
          key={m.mes}
          type="button"
          onClick={() => onMes(m.mes)}
          title={`${nombreMes(m.mes)}: cobrado ${euros(m.cobrado_cents)}, gastado ${euros(m.gastos_cents)}`}
          aria-label={`${nombreMes(m.mes)}: cobrado ${euros(m.cobrado_cents)}, gastado ${euros(m.gastos_cents)}`}
          className="group flex-1 min-w-0 flex flex-col items-center"
        >
          <span className="h-[136px] flex items-end gap-1">
            <span className="w-4 sm:w-6 rounded-t-[4px]" style={{ height: alto(m.cobrado_cents), background: COBRADO }} />
            <span className="w-4 sm:w-6 rounded-t-[4px]" style={{ height: alto(m.gastos_cents), background: GASTOS }} />
          </span>
          <span className={`mt-2 pb-2 -mb-px text-[13px] border-b-2 px-1 ${m.mes === mes ? 'font-semibold text-[#0B1020] border-[#2a10a8]' : 'text-[#4B5565] border-transparent group-hover:text-[#0B1020]'}`}>{mesCorto(m.mes)}</span>
        </button>
      ))}
    </div>
  )
}

export default function ResumenDinero() {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const [datos, setDatos] = useRecordado<PanelDinero | null>('dinero', null)
  const [fallo, setFallo] = useState(false)
  const [planes, setPlanes] = useRecordado<PlanEnLista[]>('dinero-planes', [])
  const [clientes, setClientes] = useRecordado<Cliente[]>('dinero-clientes', [])
  const [mes, setMes] = useState(() => mesDe(new Date()))
  useEffect(() => {
    if (!org?.id || !token) return
    getDinero(org.id, token).then((d) => (d ? setDatos(d) : setFallo(true)))
    getPlazos(org.id, token).then((r) => r.ok && r.datos && setPlanes(r.datos.planes))
    getClientes(org.id, token).then((r) => r.ok && r.datos && setClientes(r.datos.clientes))
  }, [org?.id, token])

  if (!datos)
    return fallo ? (
      <p className="text-[14px] text-[#4B5565]">No se ha podido cargar. Prueba a actualizar.</p>
    ) : (
      <div data-cargando className="flex justify-center py-16">
        <Loader2 className="animate-spin text-gray-400" size={24} />
      </div>
    )

  const vacio = (m: string): MesDinero => ({ mes: m, label: '', ventas: 0, vendido_cents: 0, cobrado_cents: 0, gastos_cents: 0, queda_cents: 0, por_categoria: {} })
  const fila = (m: string) => datos.meses.find((x) => x.mes === m) || vacio(m)
  const f = fila(mes)
  const antes = fila(moverMes(mes, -1))
  const ultimo = datos.meses[0]?.mes || mes
  const fin = moverMes(mes, 5) < ultimo ? moverMes(mes, 5) : ultimo
  const seis = Array.from({ length: 6 }, (_, i) => fila(moverMes(fin, i - 5)))
  const cats = Object.entries(f.por_categoria).sort((a, b) => b[1] - a[1])
  const deben = planes.filter((p) => necesitaAlgo(p) && !p.sin_tarjeta)
  const comisiones = clientes.filter((c) => c.comision && !c.comision.pagada && c.comision.con_llamada)
  const pendiente = [
    { n: deben.length, que: deben.length === 1 ? '1 persona debe un pago' : `${deben.length} personas deben un pago`, detalle: deben.slice(0, 3).map((p) => p.nombre || p.email).join(', '), href: '/dash/estadisticas?tab=cobros&ver=debe' },
    ...[planes.filter((p) => p.sin_tarjeta && !p.cerrado)].map((l) => ({ n: l.length, que: l.length === 1 ? 'A 1 persona le falta guardar su tarjeta' : `A ${l.length} personas les falta guardar su tarjeta`, detalle: l.slice(0, 3).map((p) => p.nombre || p.email).join(', '), href: '/dash/estadisticas?tab=plazos' })),
    { n: datos.por_cobrar_cents, que: `${euros(datos.por_cobrar_cents)} por cobrar`, detalle: 'De los pagos a plazos que faltan', href: '/dash/estadisticas?tab=cobros&ver=plazos' },
    {
      n: comisiones.length,
      que: `${euros(comisiones.reduce((t, c) => t + (c.comision?.estimada_cents || 0), 0))} en comisiones`,
      detalle: comisiones.length === 1 ? '1 venta sin pagar al closer' : `${comisiones.length} ventas sin pagar al closer`,
      href: '/dash/estadisticas?tab=cobros&ver=comision',
    },
    { n: datos.sin_factura, que: datos.sin_factura === 1 ? '1 gasto sin factura' : `${datos.sin_factura} gastos sin factura`, detalle: 'Súbelas para tu gestor', href: '/dash/estadisticas?tab=gastos-mes' },
  ].filter((x) => x.n)

  return (
    <div className="space-y-9">
      <Mes mes={mes} onMes={setMes} desde={datos.meses[datos.meses.length - 1]?.mes} />
      <Tira>
        <Cifra rotulo="Vendido" valor={euros(f.vendido_cents)} nota={f.ventas === 1 ? '1 venta' : `${f.ventas} ventas`} />
        <Cifra rotulo="Cobrado" valor={euros(f.cobrado_cents)} nota={`el mes anterior, ${euros(antes.cobrado_cents)}`} />
        <Cifra rotulo="Gastado" valor={euros(f.gastos_cents)} nota={`el mes anterior, ${euros(antes.gastos_cents)}`} />
        <Cifra rotulo="Queda" valor={euros(f.queda_cents)} color={f.queda_cents < 0 ? ROJO : f.queda_cents > 0 ? VERDE : undefined} nota="lo cobrado menos lo gastado" />
      </Tira>
      <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Seccion
          titulo="Entra y sale"
          extra={
            <span className="flex items-center gap-4 text-[13px] text-[#4B5565]">
              {[['Cobrado', COBRADO], ['Gastado', GASTOS]].map(([t, c]) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <i className="w-2.5 h-2.5 rounded-[3px]" style={{ background: c }} /> {t}
                </span>
              ))}
            </span>
          }
        >
          <Barras meses={seis} mes={mes} onMes={setMes} />
        </Seccion>
        <Seccion titulo="En qué se fue">
          {cats.length ? (
            <ul className="space-y-3.5">
              {cats.map(([id, c]) => (
                <li key={id}>
                  <span className="flex items-baseline justify-between gap-3 text-[14px] text-[#0B1020]">
                    {datos.categorias[id] || id} <span className="font-semibold tabular-nums">{euros(c)}</span>
                  </span>
                  <span className="mt-1.5 block h-1.5 rounded-full bg-[#EEF0F6]">
                    <i className="block h-full rounded-full" style={{ width: `${Math.max(2, (c / f.gastos_cents) * 100)}%`, background: GASTOS }} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-[#4B5565]">Ningún gasto apuntado este mes.</p>
          )}
        </Seccion>
      </div>
      <Seccion titulo="Pendiente ahora">
        {pendiente.length ? (
          <ul className="border-t border-[#E6E8EE]">
            {pendiente.map((x) => (
              <li key={x.href}>
                <Link href={x.href} className="group flex items-center gap-4 py-3.5 border-b border-[#F0F1F5]">
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-semibold text-[#0B1020] group-hover:text-[#2a10a8] transition-colors">{x.que}</span>
                    <span className="block truncate text-[13.5px] text-[#4B5565]">{x.detalle}</span>
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-[#8A93A3]" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-[#4B5565]">Nada pendiente.</p>
        )}
      </Seccion>
    </div>
  )
}
