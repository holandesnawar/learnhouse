'use client'
/**
 * Dinero → Gastos (28/12/2026, el Panel nuevo): un mes, los fijos y los sueltos,
 * y cada gasto con su factura al lado. Junta «Gastos» y «Facturas de la empresa»,
 * que eran dos páginas con lo mismo, sobre las mismas tablas (stats/gastos.py).
 * El papel de un gasto fijo no suma: el fijo ya cuenta solo cada mes. No es
 * contabilidad: «Descargar para el gestor» le pasa la lista del mes.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Download, FileText, Loader2, Plus, Upload, X } from 'lucide-react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { aNumero } from '@/lib/nawar/importe'
import { delMes, mesDe, nombreMes } from '@/lib/nawar/meses'
import { confirmar } from '@lib/nawar/confirmar'
import {
  abrirFactura,
  borrarFijo,
  borrarGasto,
  cambiarFijo,
  crearFijo,
  deleteManualEntry,
  euros,
  getGastos,
  guardarGasto,
  subirFactura,
  type Gasto,
  type GastoFijo,
  type PanelGastos,
} from '@services/stats/school'
import { hoyISO } from '@services/stats/contactos'
import { csv } from '../Estadisticas/FacturasEmpresaPanel'
import { BOTON, BOTON_PRINCIPAL, ENLACE, Seccion } from '../Panel/ui'
import { MenuMas, Opcion } from '../Panel/FichaPiezas'
import Mes from './Mes'
import { useRecordado } from '@/lib/nawar/recordado'

const CAMPO =
  'w-full h-10 rounded-lg border border-[#E6E8EE] bg-white px-3 text-[14.5px] text-[#0B1020] placeholder:text-[#6B7384] outline-none focus:border-[#0B1020]'
const ROTULO = 'mb-1.5 block text-[13px] font-medium text-[#0B1020]'
const ACEPTA = 'application/pdf,image/*'

/** «Con factura» (se abre) o «Subir factura». */
function Factura({ tiene, onVer, onSubir }: { tiene: boolean; onVer: () => void; onSubir: (f: File) => Promise<void> }) {
  const caja = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  if (tiene)
    return (
      <button type="button" onClick={onVer} className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#0E8A4F] hover:underline">
        <FileText size={15} /> Ver factura
      </button>
    )
  return (
    <>
      <button type="button" onClick={() => caja.current?.click()} disabled={subiendo} className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#9A6B12] hover:underline disabled:opacity-60">
        {subiendo ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Subir factura
      </button>
      <input
        ref={caja}
        type="file"
        accept={ACEPTA}
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          setSubiendo(true)
          await onSubir(f)
          setSubiendo(false)
        }}
      />
    </>
  )
}

function FilaGasto({ titulo, detalle, importe, factura, menu }: { titulo: string; detalle: string; importe: string; factura: React.ReactNode; menu?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-1 py-3 border-b border-[#F0F1F5]">
      <span className="flex-1 min-w-0">
        <span className="block truncate text-[15px] font-medium text-[#0B1020]">{titulo}</span>
        <span className="block truncate text-[13.5px] text-[#4B5565]">{detalle}</span>
      </span>
      <span className="order-last sm:order-none basis-full sm:basis-auto shrink-0 sm:w-[130px] sm:text-right empty:hidden sm:empty:block">{factura}</span>
      <b className="shrink-0 w-[92px] text-right text-[15px] font-semibold tabular-nums text-[#0B1020]">{importe}</b>
      <span className="shrink-0 w-8 flex justify-end">{menu}</span>
    </li>
  )
}

function NuevoGasto({ datos, mes, onCerrar, onHecho }: { datos: PanelGastos; mes: string; onCerrar: () => void; onHecho: () => void }) {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const hoy = hoyISO()
  const [cada, setCada] = useState<'una' | 'mes'>('una')
  const [f, setF] = useState({ concepto: '', proveedor: '', importe: '', categoria: 'otros', fecha: hoy.startsWith(mes) ? hoy : `${mes}-01` })
  const [papel, setPapel] = useState<File | null>(null)
  const [guardando, setGuardando] = useState(false)
  const caja = useRef<HTMLInputElement>(null)
  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    const importe = aNumero(f.importe)
    if (!f.concepto.trim() || !(importe > 0)) return toast.error('Escribe qué es y cuánto cuesta')
    setGuardando(true)
    if (cada === 'mes') {
      const r = await crearFijo(org.id, { concepto: f.concepto.trim(), categoria: f.categoria, importe, desde: f.fecha.slice(0, 7) }, token)
      setGuardando(false)
      if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
      toast.success('Guardado: cuenta solo cada mes')
      return onHecho()
    }
    const r = await guardarGasto(org.id, { fecha: f.fecha, categoria: f.categoria, concepto: f.concepto.trim(), proveedor: f.proveedor.trim(), importe, nota: '' }, token)
    if (!r.ok || !r.id) {
      setGuardando(false)
      return toast.error(r.error || 'No se ha podido guardar')
    }
    if (papel) {
      const s = await subirFactura(org.id, r.id, papel, token)
      if (!s.ok) toast.error(`El gasto está apuntado, pero la factura no se ha subido: ${s.error}`)
    }
    setGuardando(false)
    toast.success('Gasto apuntado')
    onHecho()
  }
  return (
    <EnElCuerpo>
      <div className="ventana-app fixed inset-0 z-[1000] flex items-center justify-center bg-[#0a1656]/35 p-4" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
        <form onSubmit={guardar} role="dialog" aria-label="Añadir un gasto" className="w-full max-w-[460px] max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold text-[#0B1020]">Añadir un gasto</h2>
            <button type="button" onClick={onCerrar} aria-label="Cerrar" className="p-1.5 -mr-1.5 text-[#4B5565] hover:text-[#0B1020]">
              <X size={19} />
            </button>
          </div>
          <div role="group" aria-label="Cada cuánto" className="mt-4 grid grid-cols-2 rounded-lg border border-[#E6E8EE] p-1">
            {([['una', 'Una vez'], ['mes', 'Cada mes']] as const).map(([id, n]) => (
              <button key={id} type="button" onClick={() => setCada(id)} aria-pressed={cada === id} className={`h-8 rounded-md text-[14px] font-medium ${cada === id ? 'bg-[#0B1020] text-white' : 'text-[#4B5565]'}`}>
                {n}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className={ROTULO}>Qué es</span>
              <input autoFocus value={f.concepto} onChange={(e) => setF({ ...f, concepto: e.target.value })} placeholder={cada === 'mes' ? 'Zoom, correos, profe fijo…' : 'Clases de diciembre, vídeo…'} className={CAMPO} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={ROTULO}>{cada === 'mes' ? 'Cuánto al mes' : 'Cuánto'}</span>
                <input value={f.importe} onChange={(e) => setF({ ...f, importe: e.target.value })} inputMode="decimal" placeholder="0,00 €" className={CAMPO} />
              </label>
              <label className="block">
                <span className={ROTULO}>{cada === 'mes' ? 'Desde' : 'Qué día'}</span>
                {cada === 'mes' ? (
                  <input type="month" value={f.fecha.slice(0, 7)} onChange={(e) => e.target.value && setF({ ...f, fecha: `${e.target.value}-01` })} className={CAMPO} />
                ) : (
                  <input type="date" required value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} className={CAMPO} />
                )}
              </label>
            </div>
            <label className="block">
              <span className={ROTULO}>Categoría</span>
              <select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })} className={CAMPO}>
                {Object.entries(datos.categorias).map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            {cada === 'una' ? (
              <>
                <label className="block">
                  <span className={ROTULO}>A quién se lo pagas</span>
                  <input value={f.proveedor} onChange={(e) => setF({ ...f, proveedor: e.target.value })} placeholder="Si lo sabes" className={CAMPO} />
                </label>
                <button type="button" onClick={() => caja.current?.click()} className={`${CAMPO} flex items-center gap-2 text-left ${papel ? '' : '!text-[#4B5565]'}`}>
                  {papel ? <FileText size={16} className="shrink-0 text-[#0E8A4F]" /> : <Upload size={16} className="shrink-0" />}
                  <span className="truncate">{papel ? papel.name : 'Añadir la factura (PDF o foto)'}</span>
                </button>
                <input ref={caja} type="file" accept={ACEPTA} className="hidden" onChange={(e) => setPapel(e.target.files?.[0] || null)} />
              </>
            ) : null}
          </div>
          <button type="submit" disabled={guardando} className={`${BOTON_PRINCIPAL} mt-5 w-full !h-11 !text-[14.5px]`}>
            {guardando ? <Loader2 size={15} className="animate-spin" /> : null} Guardar
          </button>
        </form>
      </div>
    </EnElCuerpo>
  )
}

export default function GastosMes() {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const [datos, setDatos] = useRecordado<PanelGastos | null>('gastos-mes', null)
  const [fallo, setFallo] = useState(false)
  const [mes, setMes] = useState(() => mesDe(new Date()))
  const [nuevo, setNuevo] = useState(false)
  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const d = await getGastos(org.id, token)
    if (d) setDatos(d)
    else setFallo(true)
  }, [org?.id, token])
  useEffect(() => void cargar(), [cargar])

  if (!datos)
    return fallo ? (
      <p className="text-[14px] text-[#4B5565]">No se ha podido cargar. Prueba a actualizar.</p>
    ) : (
      <div data-cargando className="flex justify-center py-16">
        <Loader2 className="animate-spin text-gray-400" size={24} />
      </div>
    )
  const cat = datos.categorias
  const m = delMes(datos.gastos, datos.fijos, mes)
  const ver = async (id: number) => {
    if (!(await abrirFactura(org.id, id, token))) toast.error('No se ha podido abrir la factura')
  }
  async function subirA(id: number, f: File) {
    const r = await subirFactura(org.id, id, f, token)
    if (!r.ok) return void toast.error(r.error || 'No se ha podido subir')
    toast.success('Factura guardada')
    await cargar()
  }
  // El papel de un gasto fijo: su línea de ese mes (no suma) y el archivo.
  async function subirDeFijo(x: { fijo: GastoFijo; papel: Gasto | null }, f: File) {
    if (x.papel?.id) return subirA(x.papel.id, f)
    const r = await guardarGasto(
      org.id,
      { fecha: `${mes}-01`, categoria: x.fijo.categoria, concepto: x.fijo.concepto, proveedor: x.fijo.concepto, importe: x.fijo.importe_cents / 100, nota: '', fijo_id: x.fijo.id },
      token
    )
    if (!r.ok || !r.id) return void toast.error(r.error || 'No se ha podido guardar')
    await subirA(r.id, f)
  }
  async function quitar(g: Gasto) {
    if (!(await confirmar(`¿Borrar «${g.concepto || g.proveedor || 'este gasto'}»?`, { boton: 'Borrar' }))) return
    const ok = g.antiguo_id ? await deleteManualEntry(org.id, g.antiguo_id, token) : await borrarGasto(org.id, g.id as number, token)
    if (!ok) return void toast.error('No se ha podido borrar')
    cargar()
  }
  async function deFijo(p: Promise<{ ok: boolean; error?: string }>) {
    const r = await p
    if (!r.ok) return void toast.error(r.error || 'No se ha podido guardar')
    cargar()
  }
  function descargar() {
    const filas: Gasto[] = [
      ...m.fijos.map((x) => x.papel || ({ id: null, fecha: `${mes}-01`, categoria: x.fijo.categoria, concepto: x.fijo.concepto, importe_cents: x.fijo.importe_cents, nota: 'Gasto fijo' } as Gasto)),
      ...m.sueltos,
    ]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv(filas, cat)], { type: 'text/csv;charset=utf-8' }))
    a.download = `gastos-${mes}.csv`
    a.click()
  }

  return (
    <div className="space-y-9">
      <div className="flex flex-wrap items-center gap-3">
        <Mes mes={mes} onMes={setMes} />
        <div className="sm:ml-auto flex flex-wrap gap-2">
          <button type="button" onClick={descargar} className={`${BOTON} !h-9`}>
            <Download size={15} /> Descargar para el gestor
          </button>
          <button type="button" onClick={() => setNuevo(true)} className={`${BOTON_PRINCIPAL} !h-9`}>
            <Plus size={15} /> Añadir gasto
          </button>
        </div>
      </div>
      <p className="text-[15px] text-[#0B1020]">
        <b className="text-[26px] font-semibold tracking-[-0.02em] tabular-nums">{euros(m.total)}</b> en {nombreMes(mes)}
        {m.sinPapel ? <span className="text-[#9A6B12]">. {m.sinPapel === 1 ? 'Falta 1 factura' : `Faltan ${m.sinPapel} facturas`}</span> : null}
      </p>
      <Seccion titulo="Fijos, cada mes">
        {m.fijos.length ? (
          <ul className="border-t border-[#E6E8EE]">
            {m.fijos.map((x) => (
              <FilaGasto
                key={x.fijo.id}
                titulo={x.fijo.concepto}
                detalle={`${cat[x.fijo.categoria] || x.fijo.categoria}${x.fijo.hasta ? `, hasta ${nombreMes(x.fijo.hasta)}` : ''}`}
                importe={euros(x.fijo.importe_cents)}
                factura={<Factura tiene={!!x.papel?.tiene_archivo} onVer={() => ver(x.papel!.id as number)} onSubir={(f) => subirDeFijo(x, f)} />}
                menu={
                  <MenuMas>
                    {(cerrar) => (
                      <>
                        <Opcion onClick={() => (cerrar(), deFijo(cambiarFijo(org.id, x.fijo.id, { hasta: x.fijo.hasta ? '' : mesDe(new Date()) }, token)))}>{x.fijo.hasta ? 'Seguir pagándolo' : 'Ya no lo pago'}</Opcion>
                        <Opcion
                          onClick={async () => {
                            cerrar()
                            if (await confirmar(`¿Borrar «${x.fijo.concepto}» del todo? También desaparece de los meses pasados.`, { boton: 'Borrar' })) deFijo(borrarFijo(org.id, x.fijo.id, token))
                          }}
                        >
                          Borrarlo del todo
                        </Opcion>
                      </>
                    )}
                  </MenuMas>
                }
              />
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-[#4B5565]">Ningún gasto fijo este mes.</p>
        )}
      </Seccion>
      <Seccion titulo="Sueltos">
        {m.sueltos.length ? (
          <ul className="border-t border-[#E6E8EE]">
            {m.sueltos.map((g, i) => (
              <FilaGasto
                key={g.id ?? `x${i}`}
                titulo={g.concepto || g.proveedor || 'Sin nombre'}
                detalle={[new Date(`${g.fecha}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), cat[g.categoria] || g.categoria, g.proveedor && g.proveedor !== g.concepto ? g.proveedor : ''].filter(Boolean).join(', ')}
                importe={euros(g.importe_cents)}
                factura={
                  g.id ? (
                    <Factura tiene={!!g.tiene_archivo} onVer={() => ver(g.id as number)} onSubir={(f) => subirA(g.id as number, f)} />
                  ) : g.anuncio_id ? (
                    <Link href="/dash/estadisticas?tab=anuncios" className={ENLACE}>
                      De Anuncios
                    </Link>
                  ) : g.vision_id ? (
                    <Link href="/dash/estadisticas?tab=vision" className={ENLACE}>
                      De Visión
                    </Link>
                  ) : null
                }
                menu={
                  g.id || g.antiguo_id ? (
                    <MenuMas>
                      {(cerrar) => <Opcion onClick={() => (cerrar(), quitar(g))}>Borrar</Opcion>}
                    </MenuMas>
                  ) : null
                }
              />
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-[#4B5565]">Ningún gasto suelto en {nombreMes(mes)}.</p>
        )}
      </Seccion>
      {nuevo ? (
        <NuevoGasto
          datos={datos}
          mes={mes}
          onCerrar={() => setNuevo(false)}
          onHecho={() => {
            setNuevo(false)
            cargar()
          }}
        />
      ) : null}
    </div>
  )
}
