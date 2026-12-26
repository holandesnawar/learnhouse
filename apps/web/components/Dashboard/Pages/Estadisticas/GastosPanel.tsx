'use client'

/**
 * Gastos: cuadro de mando, NO contabilidad. Se apuntan importes (profes,
 * publicidad, herramientas) para cruzarlos con lo que han pagado los alumnos y
 * ver lo que ningún programa de contabilidad cruza: coste por matrícula,
 * margen y coste por alumno. Las facturas de verdad van al programa del
 * gestor (Moneybird / Holded). Solo administradores.
 */

import { aNumero } from '@/lib/nawar/importe'
import React, { useCallback, useEffect, useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { borrarFijo, borrarGasto, cambiarFijo, crearFijo, deleteManualEntry, euros, getGastos, guardarGasto, type Gasto, type GastoFijo, type PanelGastos } from '@services/stats/school'
import { hoyISO } from '@services/stats/contactos'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { BOTON, BOTON_TEXTO, Cifra, ENLACE, ROJO, Seccion, TABLA, TD, TD_NUM, TH, TH_NUM, Tira, VERDE } from '../Panel/ui'
import toast from 'react-hot-toast'
import { confirmar } from '@lib/nawar/confirmar'

// Las piezas del resto del panel (25/12/2026): sin cajas de color ni rótulos en mayúsculas.
const INPUT =
  'w-full h-9 bg-white rounded-lg px-3 text-[13.5px] text-[#0B1020] placeholder:text-[#8A93A3] border border-[#E6E8EE] outline-none hover:border-[#D3D8E2] focus:border-[#1F3FD0]'
const CATEGORIA = 'shrink-0 w-[150px] truncate text-[13px] text-[#6B7384]'

const MES_ACTUAL = () => new Date().toISOString().slice(0, 7)

function mesLargo(mes: string) {
  if (!mes) return ''
  const d = new Date(`${mes}-01T12:00:00`)
  return Number.isNaN(d.getTime()) ? mes : d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
}

/**
 * Gastos que se repiten cada mes (herramientas, cuotas, un profe fijo). Se
 * apuntan una vez y cuentan solos en cada mes; "Dar de baja" los para desde
 * este mes sin borrar lo que costaron antes.
 */
function GastosFijos({ datos, orgId, accessToken, onCambio }: { datos: PanelGastos; orgId: number; accessToken: string; onCambio: () => void }) {
  const [form, setForm] = useState({ concepto: '', categoria: 'herramientas', importe: '', desde: MES_ACTUAL() })
  const [guardando, setGuardando] = useState(false)
  const cat = datos.categorias

  async function anadir() {
    const importe = aNumero(form.importe)
    if (!form.concepto.trim() || !(importe > 0)) {
      toast.error('Pon qué es y cuánto cuesta al mes')
      return
    }
    setGuardando(true)
    const r = await crearFijo(orgId, { ...form, importe }, accessToken)
    setGuardando(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    setForm({ concepto: '', categoria: form.categoria, importe: '', desde: MES_ACTUAL() })
    toast.success('Gasto fijo apuntado')
    onCambio()
  }
  async function baja(f: GastoFijo) {
    if (!(await confirmar(`¿Dar de baja «${f.concepto}»? Deja de contar a partir del mes que viene; lo de antes se queda.`, { boton: 'Dar de baja', peligro: false }))) return
    const r = await cambiarFijo(orgId, f.id, { hasta: MES_ACTUAL() }, accessToken)
    if (!r.ok) return toast.error(r.error || 'No se ha podido cambiar')
    onCambio()
  }
  async function reactivar(f: GastoFijo) {
    const r = await cambiarFijo(orgId, f.id, { hasta: '' }, accessToken)
    if (!r.ok) return toast.error(r.error || 'No se ha podido cambiar')
    onCambio()
  }
  async function quitar(f: GastoFijo) {
    if (!(await confirmar(`¿Borrar «${f.concepto}» del todo? También desaparece de los meses pasados. Si solo ya no lo pagas, mejor «Dar de baja».`))) return
    const r = await borrarFijo(orgId, f.id, accessToken)
    if (!r.ok) return toast.error(r.error || 'No se ha podido borrar')
    onCambio()
  }

  const activos = datos.fijos.filter((f) => f.activo)
  const inactivos = datos.fijos.filter((f) => !f.activo)

  return (
    <Seccion
      titulo="Gastos fijos mensuales"
      nota="Se apuntan una vez y cuentan solos cada mes: herramientas, cuotas, un profe con sueldo fijo."
      extra={
        <span className="text-[13px] text-[#4B5565]">
          Ahora: <strong className="font-semibold text-[#0B1020] tabular-nums">{euros(datos.fijos_al_mes_cents)}</strong> al mes
        </span>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_150px_120px_140px_auto] gap-2">
        <input
          value={form.concepto}
          onChange={(e) => setForm({ ...form, concepto: e.target.value })}
          placeholder="Qué es: «Calendly», «Zoom», «Profe clase semanal»"
          className={`${INPUT} col-span-2 sm:col-span-1`}
        />
        <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} className={INPUT}>
          {Object.entries(cat).map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </select>
        <input value={form.importe} onChange={(e) => setForm({ ...form, importe: e.target.value })} inputMode="decimal" placeholder="€ al mes" className={INPUT} />
        <input type="month" value={form.desde} onChange={(e) => setForm({ ...form, desde: e.target.value })} className={INPUT} aria-label="Desde" />
        <button
          onClick={anadir}
          disabled={guardando}
          className={`${BOTON} h-9`}
        >
          <Plus size={14} /> Añadir
        </button>
      </div>
      {datos.fijos.length ? (
        <ul className="mt-3 divide-y divide-[#F0F1F5]">
          {[...activos, ...inactivos].map((f) => (
            <li key={f.id} className={`py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 ${f.activo ? '' : 'opacity-55'}`}>
              <span className={CATEGORIA}>{cat[f.categoria] || f.categoria}</span>
              <span className="flex-1 min-w-0 text-[13px] text-[#0B1020] truncate">{f.concepto}</span>
              <span className="text-[12px] text-[#8A93A3]">
                {f.activo ? `desde ${mesLargo(f.desde)}` : f.hasta ? `hasta ${mesLargo(f.hasta)}` : `empieza ${mesLargo(f.desde)}`}
              </span>
              <span className="text-[13px] font-semibold tabular-nums text-[#0B1020]">{euros(f.importe_cents)}/mes</span>
              {f.activo ? (
                <button onClick={() => baja(f)} className={`${BOTON_TEXTO} h-7 px-2`}>
                  Dar de baja
                </button>
              ) : f.hasta ? (
                <button onClick={() => reactivar(f)} className={ENLACE}>
                  Reactivar
                </button>
              ) : null}
              <button onClick={() => quitar(f)} aria-label="Borrar gasto fijo" className="text-gray-400 hover:text-red-600">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </Seccion>
  )
}

/** Lo cobrado contra los gastos, mes a mes: dos barras por mes, la escala la marca el mayor. */
function IngresosVsGastos({ datos }: { datos: PanelGastos }) {
  const meses = [...datos.meses].slice(0, 12).reverse()
  if (!meses.length) return null
  const max = Math.max(1, ...meses.map((m) => Math.max(m.ingresos_cents, m.gastos_cents)))
  return (
    <Seccion
      titulo="Cobrado y gastos por mes"
      extra={
        <div className="flex items-center gap-3 text-[12.5px] text-[#4B5565]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 rounded-sm bg-[#1D0084]" /> Cobrado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 rounded-sm bg-[#C5CAD6]" /> Gastos
          </span>
        </div>
      }
    >
      <div className="space-y-2.5">
        {meses.map((m) => (
          <div key={m.mes} className="grid grid-cols-[112px_minmax(0,1fr)_92px] items-center gap-3">
            <span className="text-[12px] text-[#4B5565] capitalize truncate">{m.label}</span>
            <div className="space-y-1">
              <div className="h-2 rounded-sm bg-[#1D0084]" style={{ width: `${Math.max(m.ingresos_cents ? 1.5 : 0, (m.ingresos_cents / max) * 100)}%` }} />
              <div className="h-2 rounded-sm bg-[#C5CAD6]" style={{ width: `${Math.max(m.gastos_cents ? 1.5 : 0, (m.gastos_cents / max) * 100)}%` }} />
            </div>
            <span className={`text-right text-[12.5px] font-semibold tabular-nums ${m.margen_cents < 0 ? 'text-[#C8322B]' : 'text-[#0E8A4F]'}`}>
              {m.margen_cents >= 0 ? '+' : ''}
              {euros(m.margen_cents)}
            </span>
          </div>
        ))}
      </div>
    </Seccion>
  )
}

export default function GastosPanel() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token

  const [datos, setDatos] = useState<PanelGastos | null>(null)
  const [cargando, setCargando] = useState(true)
  const [form, setForm] = useState({ fecha: hoyISO(), categoria: 'profes', concepto: '', importe: '', nota: '' })
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !accessToken) return
    setDatos(await getGastos(org.id, accessToken))
    setCargando(false)
  }, [org?.id, accessToken])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function anadir() {
    const importe = aNumero(form.importe)
    if (!form.fecha || !(importe > 0)) {
      toast.error('Pon la fecha y un importe mayor que cero')
      return
    }
    setGuardando(true)
    const r = await guardarGasto(org?.id, { ...form, importe }, accessToken)
    setGuardando(false)
    if (!r.ok) {
      toast.error(r.error || 'No se ha podido guardar')
      return
    }
    setForm((f) => ({ ...f, concepto: '', importe: '', nota: '' }))
    toast.success('Gasto apuntado')
    cargar()
  }

  async function quitar(g: Gasto) {
    if (!(await confirmar('¿Borrar este gasto?'))) return
    const ok = g.antiguo_id
      ? await deleteManualEntry(org?.id, g.antiguo_id, accessToken)
      : await borrarGasto(org?.id, g.id as number, accessToken)
    if (!ok) {
      toast.error('No se ha podido borrar')
      return
    }
    cargar()
  }

  if (cargando) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-gray-400" size={24} />
      </div>
    )
  }
  if (!datos) {
    return (
      <p className="text-[14px] text-[#4B5565]">No se han podido cargar los gastos. Prueba a actualizar.</p>
    )
  }

  const t = datos.total
  const cat = datos.categorias

  return (
    <div className="space-y-10">
      <p className="text-[13.5px] text-[#4B5565] leading-relaxed max-w-3xl">
        Apunta aquí lo que gastas (profes, publicidad, herramientas) para ver cómo va el negocio. Lo cobrado sale solo
        de lo que han pagado los alumnos. <strong className="text-[#0B1020]">No es la contabilidad</strong>: las facturas
        siguen yendo al programa de tu gestor.
      </p>

      {/* Las cuatro cifras que deciden algo */}
      <Tira>
        {/* El margen va sobre lo COBRADO (caja). Lo vendido sale al lado: una
            venta a plazos vale más de lo que ha entrado hasta hoy. */}
        <Cifra
          rotulo="Cobrado"
          valor={euros(t.ingresos_cents)}
          nota={`${t.ventas} ${t.ventas === 1 ? 'venta' : 'ventas'} · vendido ${euros(t.vendido_cents ?? t.ingresos_cents)}${
            (t.por_cobrar_cents ?? 0) > 0 ? ` · por cobrar ${euros(t.por_cobrar_cents ?? 0)}` : ''
          }`}
        />
        <Cifra rotulo="Gastos" valor={euros(t.gastos_cents)} nota="Todo lo apuntado" />
        <Cifra
          rotulo="Margen"
          valor={euros(t.margen_cents)}
          nota={t.margen_pct !== null ? `${t.margen_pct}% de lo cobrado` : 'Sin cobros todavía'}
          color={t.margen_cents < 0 ? ROJO : undefined}
        />
        <Cifra
          rotulo="Coste por matrícula"
          valor={t.coste_por_matricula_cents !== null ? euros(t.coste_por_matricula_cents) : '—'}
          nota="Publicidad entre ventas: lo que cuesta traer a un alumno"
        />
      </Tira>

      <IngresosVsGastos datos={datos} />

      <GastosFijos datos={datos} orgId={org?.id} accessToken={accessToken} onCambio={cargar} />

      {/* Apuntar un gasto */}
      <Seccion titulo="Apuntar un gasto suelto">
        <div className="grid grid-cols-2 sm:grid-cols-[130px_150px_minmax(0,1fr)_120px] gap-2">
          <input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} className={INPUT} />
          <select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} className={INPUT}>
            {Object.entries(cat).map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
          <input
            value={form.concepto}
            onChange={(e) => setForm({ ...form, concepto: e.target.value })}
            placeholder="Concepto: «Clases de Laura, septiembre»"
            className={`${INPUT} col-span-2 sm:col-span-1`}
          />
          <input
            value={form.importe}
            onChange={(e) => setForm({ ...form, importe: e.target.value })}
            inputMode="decimal"
            placeholder="Importe €"
            className={INPUT}
          />
        </div>
        <div className="mt-2 flex flex-col sm:flex-row gap-2">
          <input
            value={form.nota}
            onChange={(e) => setForm({ ...form, nota: e.target.value })}
            placeholder="Nota (opcional)"
            className={`${INPUT} flex-1`}
          />
          <button
            onClick={anadir}
            disabled={guardando}
            className={`${BOTON} h-9`}
          >
            <Plus size={14} /> Apuntar
          </button>
        </div>
      </Seccion>

      {/* Mes a mes */}
      <Seccion titulo="Mes a mes">
        {datos.meses.length === 0 ? (
          <p className="text-[13px] text-[#6B7384]">Aún no hay ventas ni gastos apuntados.</p>
        ) : (
          <div className="overflow-x-auto -mx-1">
            <table className={`${TABLA} min-w-[720px]`}>
              <thead>
                <tr>
                  <th className={TH}>Mes</th>
                  <th className={TH_NUM}>Ventas</th>
                  <th className={TH_NUM}>Vendido</th>
                  <th className={TH_NUM}>Cobrado</th>
                  <th className={TH_NUM}>Gastos</th>
                  <th className={TH_NUM}>Margen</th>
                  <th className={TH_NUM}>Coste/matrícula</th>
                  <th className={TH_NUM}>Coste/alumno</th>
                </tr>
              </thead>
              <tbody>
                {datos.meses.map((m) => (
                  <tr key={m.mes}>
                    <td className={`${TD} font-medium capitalize`}>{m.label}</td>
                    <td className={TD_NUM}>{m.ventas}</td>
                    <td className={TD_NUM}>{euros(m.vendido_cents ?? m.ingresos_cents)}</td>
                    <td className={TD_NUM}>{euros(m.ingresos_cents)}</td>
                    <td className={TD_NUM} title={Object.entries(m.por_categoria).filter(([, v]) => v).map(([k, v]) => `${cat[k] || k}: ${euros(v)}`).join(' · ')}>
                      {euros(m.gastos_cents)}
                    </td>
                    <td className={`${TD_NUM} font-medium`} style={{ color: m.margen_cents < 0 ? ROJO : VERDE }}>
                      {euros(m.margen_cents)}
                    </td>
                    <td className={TD_NUM}>{m.coste_por_matricula_cents !== null ? euros(m.coste_por_matricula_cents) : '—'}</td>
                    <td className={TD_NUM}>{m.coste_por_alumno_cents !== null ? euros(m.coste_por_alumno_cents) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-[12.5px] text-[#8A93A3] leading-relaxed">
          Coste por matrícula = publicidad del mes entre las ventas del mes. Coste por alumno = todo el gasto del mes entre
          los {datos.alumnos} alumnos que hay ahora.
          {datos.desde ? ` Las ventas cuentan desde el ${datos.desde} (antes eran pruebas).` : ''} Pasa el ratón por
          encima de un gasto para ver el reparto por categoría.
        </p>
      </Seccion>

      {/* Lo apuntado */}
      <Seccion titulo="Lo apuntado">
        {datos.gastos.length === 0 ? (
          <p className="text-[13px] text-[#6B7384]">Todavía no has apuntado ningún gasto.</p>
        ) : (
          <ul className="divide-y divide-[#F0F1F5]">
            {datos.gastos.map((g) => (
              <li key={g.id ?? (g.anuncio_id ? `anuncio-${g.anuncio_id}` : g.vision_id ? `vision-${g.vision_id}-${g.concepto}` : `antiguo-${g.antiguo_id}`)} className="py-2.5 flex items-center gap-3">
                <span className="text-[12px] text-[#6B7384] tabular-nums w-[82px] shrink-0">{g.fecha}</span>
                <span className={CATEGORIA}>
                  {cat[g.categoria] || g.categoria}
                </span>
                <span className="flex-1 min-w-0 text-[13px] text-[#0B1020] truncate" title={g.nota || undefined}>
                  {g.concepto || <span className="text-gray-400">Sin concepto</span>}
                </span>
                <span className="text-[13px] font-semibold tabular-nums text-[#0B1020]">{euros(g.importe_cents)}</span>
                {g.anuncio_id ? (
                  <a href="/dash/estadisticas?tab=anuncios" className={ENLACE}>
                    Anuncios
                  </a>
                ) : g.vision_id ? (
                  <a href="/dash/estadisticas?tab=vision" className={ENLACE}>
                    Visión
                  </a>
                ) : (
                  <button onClick={() => quitar(g)} aria-label="Borrar gasto" className="text-gray-400 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Seccion>
    </div>
  )
}
