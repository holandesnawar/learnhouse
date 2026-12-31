'use client'
/**
 * Panel → Dinero → Campañas (02/12/2026). El cierre de cada campaña: qué se
 * gastó y en qué, qué entró, qué queda en caja, el embudo, quién se quedó
 * fuera y dónde, y los KPIs. Lo que se gastó se apunta AQUÍ (es un gasto
 * normal con su campaña: sale también en Gastos y en Facturas); lo demás lo
 * calcula la escuela. Servidor: services/stats/campanas_cierre.py.
 * 31/12/2026: se abre con TODAS las campañas y lo gastado en cada una (`Resumen`), y las de
 * Meta que aún no son de ninguna, para ponerlas donde tocan.
 */
import { aNumero } from '@/lib/nawar/importe'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { CheckCircle2, ChevronRight, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@/lib/nawar/confirmar'
import {
  apuntarGasto,
  borrarCampana,
  cambiarCampana,
  cierreDe,
  crearCampana,
  eur,
  listarCampanas,
  quitarGasto,
  type Campana,
  type CampanaSuelta,
  type Cierre,
  type ListaCampanas,
} from '@services/stats/campanas'
import CampanaMeta from './CampanaMeta'
import FichaCliente from './Ficha'
import {
  AMBAR,
  BarraEmbudo,
  BOTON,
  BOTON_PRINCIPAL,
  BOTON_TEXTO,
  Cifra,
  ENLACE,
  Estado,
  filtro,
  MARCA,
  Plegable,
  ROJO,
  Seccion,
  TABLA,
  TD,
  TD_NUM,
  TH,
  TH_NUM,
  Tira,
  VERDE,
} from './ui'
import { useRecordado } from '@/lib/nawar/recordado'

const CAMPO = 'w-full rounded-lg border border-[#E6E8EE] bg-white px-3 py-2 text-[14px] text-[#0B1020] outline-none focus:border-[#1D0084]'

function fechaCorta(d: string): string {
  if (!d) return ''
  const x = new Date(d.length === 10 ? `${d}T12:00:00` : d)
  return isNaN(x.getTime()) ? d : x.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}
const pct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${v.toLocaleString('es-ES')} %`)

export default function CampanasPanel() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [lista, setLista] = useRecordado<ListaCampanas | null>('campanas', null)
  const [elegida, setElegida] = useState<number | null>(null)
  const [editando, setEditando] = useState<Partial<Campana> | null>(null)
  const [error, setError] = useState('')
  const [vuelta, setVuelta] = useState(0)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await listarCampanas(org.id, token)
    if (!r.ok || !r.datos) return setError(r.error || 'No se han podido cargar las campañas')
    setLista(r.datos)
    setElegida((e) => (e && r.datos!.campanas.some((c) => c.id === e) ? e : laDeAhora(r.datos!.campanas)))
  }, [org?.id, token])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function guardar(datos: Partial<Campana>) {
    if (!org?.id) return
    const { meta, ...resto } = datos
    // Las de Meta solo al crearla: cambiar el nombre no debe tocar las que cuentan.
    datos = datos.id || !meta?.length ? resto : datos
    const r = datos.id ? await cambiarCampana(org.id, datos.id, datos, token) : await crearCampana(org.id, datos, token)
    if (!r.ok || !r.datos) return toast.error(r.error || 'No se ha podido guardar')
    setEditando(null)
    await cargar()
    setElegida(r.datos.id)
    toast.success('Guardada')
  }

  if (error) return <p className="text-[14px] text-[#C8322B]">{error}</p>
  if (!lista)
    return (
      <p className="flex items-center gap-2 text-[14px] text-[#6B7384]">
        <Loader2 size={16} className="animate-spin" /> Cargando las campañas…
      </p>
    )

  async function ponerEn(s: CampanaSuelta, id: number) {
    const c = lista?.campanas.find((x) => x.id === id)
    if (!c || !org?.id) return
    const r = await cambiarCampana(org.id, id, { meta: [...(c.meta_ids || []), `*${s.id}`] }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success(`Ahora cuenta en «${c.nombre}»`)
    setVuelta((v) => v + 1)
    cargar()
  }

  const actual = lista.campanas.find((c) => c.id === elegida) || null
  return (
    <div className="space-y-8">
      <Resumen
        lista={lista}
        elegida={elegida}
        onElegir={setElegida}
        onPoner={ponerEn}
        onCrear={(s) => setEditando({ tipo: 'anuncios', nombre: s.nombre, utm: s.utm, inicio: s.inicio, fin: s.activa ? '' : s.ultimo, meta: [`*${s.id}`] })}
      />
      <div className="flex flex-wrap items-center gap-2">
        {lista.campanas.map((c) => (
          <button key={c.id} onClick={() => setElegida(c.id)} className={filtro(c.id === elegida)}>
            {c.nombre}
            {c.cerrada_at ? <span className="ml-1.5 text-[11.5px] opacity-70">· cerrada</span> : null}
          </button>
        ))}
        <button onClick={() => setEditando({ tipo: 'lead-magnet' })} className={BOTON_TEXTO}>
          <Plus size={15} /> Nueva campaña
        </button>
      </div>

      {lista.sugerida && !lista.campanas.length ? (
        <div className="rounded-[10px] border border-[#E6E8EE] bg-[#F7F8FA] p-5">
          <p className="text-[15px] font-semibold text-[#0B1020]">Empieza por cerrar Black Friday</p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#4B5565]">
            La escuela ya sabe quién entró por Black Friday, quién compró el ebook, quién reservó y quién pagó. Créala con un toque y luego apunta lo que gastaste.
          </p>
          <button onClick={() => guardar(lista.sugerida!)} className={`${BOTON_PRINCIPAL} mt-3`}>
            Crear «Black Friday 2026»
          </button>
        </div>
      ) : null}

      {editando ? <EditarCampana c={editando} tipos={lista.tipos} onGuardar={guardar} onCerrar={() => setEditando(null)} /> : null}

      {actual ? (
        <CierreCampana
          key={`${actual.id}-${vuelta}`}
          c={actual}
          categorias={lista.categorias}
          onEditar={() => setEditando(actual)}
          onCambio={cargar}
          onBorrada={async () => {
            setElegida(null)
            await cargar()
          }}
        />
      ) : lista.campanas.length ? null : !lista.sugerida ? (
        <p className="text-[14px] text-[#6B7384]">Aún no hay campañas. Crea una con «Nueva campaña».</p>
      ) : null}
    </div>
  )
}

/** La que se abre: la que está en marcha o, si no hay, la última que empezó. */
function laDeAhora(campanas: Campana[]): number | null {
  const hoy = new Date().toISOString().slice(0, 10)
  const empezadas = campanas.filter((c) => c.inicio <= hoy)
  const ahora = empezadas.find((c) => !c.fin || c.fin >= hoy) || campanas.find((c) => c.anuncios?.activa)
  return (ahora || empezadas[0] || campanas[0])?.id ?? null
}

/** Todas las campañas con lo gastado de principio a fin. Tocar una abre su cierre. */
function Resumen({
  lista,
  elegida,
  onElegir,
  onPoner,
  onCrear,
}: {
  lista: ListaCampanas
  elegida: number | null
  onElegir: (id: number) => void
  onPoner: (s: CampanaSuelta, id: number) => void
  onCrear: (s: CampanaSuelta) => void
}) {
  const hoy = new Date().toISOString().slice(0, 10)
  const sueltas = lista.sueltas || []
  if (!lista.campanas.length && !sueltas.length) return null
  const fechas = (a: string, b: string) => (a ? (b ? `Del ${fechaCorta(a)} al ${fechaCorta(b)}` : `Desde el ${fechaCorta(a)}`) : '')
  const suma = (f: (c: Campana) => number) => lista.campanas.reduce((s, c) => s + f(c), 0)
  const enAnuncios = (c: Campana) => c.anuncios?.total_cents || 0
  const enOtros = (c: Campana) => c.otros_cents || 0
  return (
    <div className="space-y-6">
      {lista.campanas.length ? (
        <div className="overflow-x-auto">
          <table className={`${TABLA} sm:min-w-[620px]`}>
            <thead>
              <tr>
                <th className={TH}>Campaña</th>
                <th className={TH_NUM}>En anuncios</th>
                <th className={`${TH_NUM} max-sm:hidden`}>Otros gastos</th>
                <th className={TH_NUM}>
                  <span className="sm:hidden">Total</span>
                  <span className="max-sm:hidden">Gastado en total</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.campanas.map((c) => {
                const activa = !c.cerrada_at && (c.anuncios?.activa || (c.inicio <= hoy && (!c.fin || c.fin >= hoy)))
                return (
                  <tr key={c.id}>
                    <td className={TD}>
                      <button type="button" onClick={() => onElegir(c.id)} className="max-w-[360px] text-left hover:text-[#1F3FD0]">
                        <span className={`block sm:truncate ${c.id === elegida ? 'font-semibold' : 'font-medium'}`}>{c.nombre}</span>
                        <Estado tono={activa ? 'verde' : 'gris'} className="!text-[12.5px]">
                          {[c.inicio > hoy && activa ? 'Anuncios en marcha' : activa ? 'En marcha' : c.inicio > hoy ? 'Aún no ha empezado' : 'Terminada', fechas(c.inicio, c.fin)].filter(Boolean).join(' · ')}
                        </Estado>
                      </button>
                    </td>
                    <td className={TD_NUM}>{enAnuncios(c) ? eur(enAnuncios(c)) : '—'}</td>
                    <td className={`${TD_NUM} max-sm:hidden`}>{enOtros(c) ? eur(enOtros(c)) : '—'}</td>
                    <td className={`${TD_NUM} font-semibold`}>{eur(enAnuncios(c) + enOtros(c))}</td>
                  </tr>
                )
              })}
              {lista.campanas.length > 1 ? (
                <tr className="font-semibold">
                  <td className={TD}>Todas</td>
                  <td className={TD_NUM}>{eur(suma(enAnuncios))}</td>
                  <td className={`${TD_NUM} max-sm:hidden`}>{eur(suma(enOtros))}</td>
                  <td className={TD_NUM}>{eur(suma(enAnuncios) + suma(enOtros))}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      ) : null}
      {sueltas.length ? (
        <Seccion titulo="En Meta, sin campaña aquí" nota="Gastan o han gastado y no son de ninguna de las de arriba. Dile de cuál es cada una y contará allí.">
          <ul className="divide-y divide-[#F0F1F5] border-y border-[#E6E8EE]">
            {sueltas.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <span className="min-w-0 flex-1 basis-[240px]">
                  <span className="block truncate text-[14px] font-medium text-[#0B1020]" title={s.nombre}>
                    {s.nombre}
                  </span>
                  <Estado tono={s.activa ? 'verde' : 'gris'} className="!text-[12.5px]">
                    {s.activa ? `En marcha · Desde el ${fechaCorta(s.inicio)}` : `Terminada · ${fechas(s.inicio, s.ultimo)}`}
                  </Estado>
                </span>
                <b className="w-20 shrink-0 text-right text-[14px] font-semibold tabular-nums">{eur(s.total_cents)}</b>
                <select
                  aria-label={`De qué campaña es ${s.nombre}`}
                  value=""
                  onChange={(e) => (e.target.value === 'nueva' ? onCrear(s) : onPoner(s, Number(e.target.value)))}
                  className="h-9 w-[190px] shrink-0 rounded-lg border border-[#E6E8EE] bg-white px-2.5 text-[13.5px] text-[#0B1020] outline-none focus:border-[#1D0084]"
                >
                  <option value="" disabled>
                    ¿De cuál es?
                  </option>
                  <option value="nueva">Crear una campaña nueva</option>
                  {lista.campanas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </Seccion>
      ) : null}
    </div>
  )
}

function EditarCampana({
  c,
  tipos,
  onGuardar,
  onCerrar,
}: {
  c: Partial<Campana>
  tipos: Record<string, string>
  onGuardar: (c: Partial<Campana>) => void
  onCerrar: () => void
}) {
  const [d, setD] = useState<Partial<Campana>>(c)
  const caja = React.useRef<HTMLDivElement>(null)
  useEffect(() => {
    setD(c)
    caja.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [c])
  const pon = (k: keyof Campana, v: string) => setD((x) => ({ ...x, [k]: v }))
  return (
    <div ref={caja} className="rounded-[10px] border border-[#E6E8EE] p-5">
      <p className="text-[15px] font-semibold text-[#0B1020]">{c.id ? 'Cambiar la campaña' : 'Nueva campaña'}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-[13px] text-[#4B5565]">
          Nombre
          <input className={`${CAMPO} mt-1`} value={d.nombre || ''} onChange={(e) => pon('nombre', e.target.value)} placeholder="Black Friday 2026" />
        </label>
        <label className="text-[13px] text-[#4B5565]">
          Tipo
          <select className={`${CAMPO} mt-1`} value={d.tipo || 'otra'} onChange={(e) => pon('tipo', e.target.value)}>
            {Object.entries(tipos).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="text-[13px] text-[#4B5565]">
          Su campaña en los enlaces (utm_campaign)
          <input className={`${CAMPO} mt-1`} value={d.utm || ''} onChange={(e) => pon('utm', e.target.value)} placeholder="clase-gratis-02nov" />
          <span className="mt-1 block text-[12px] text-[#8A93A3]">Cuenta quien haya llegado por un enlace con esta campaña.</span>
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label className="text-[13px] text-[#4B5565]">
            Empieza
            <input type="date" className={`${CAMPO} mt-1`} value={d.inicio || ''} onChange={(e) => pon('inicio', e.target.value)} />
          </label>
          <label className="text-[13px] text-[#4B5565]">
            Termina
            <input type="date" className={`${CAMPO} mt-1`} value={d.fin || ''} onChange={(e) => pon('fin', e.target.value)} />
          </label>
          <label className="text-[13px] text-[#4B5565]">
            Ventas hasta
            <input type="date" className={`${CAMPO} mt-1`} value={d.ventas_hasta || ''} onChange={(e) => pon('ventas_hasta', e.target.value)} />
          </label>
        </div>
        <label className="text-[13px] text-[#4B5565] sm:col-span-2">
          Objetivo
          <input className={`${CAMPO} mt-1`} value={d.objetivo || ''} onChange={(e) => pon('objetivo', e.target.value)} placeholder="Qué querías conseguir" />
        </label>
      </div>
      <p className="mt-2 text-[12px] text-[#8A93A3]">«Ventas hasta»: las ventas de esta gente cuentan hasta ese día (las llamadas siguen tras el último día). Vacío = 14 días después.</p>
      <div className="mt-4 flex gap-2">
        <button onClick={() => onGuardar(d)} className={BOTON_PRINCIPAL} disabled={!(d.nombre || '').trim() || !d.inicio}>
          Guardar
        </button>
        <button onClick={onCerrar} className={BOTON}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

function CierreCampana({
  c,
  categorias,
  onEditar,
  onCambio,
  onBorrada,
}: {
  c: Campana
  categorias: Record<string, string>
  onEditar: () => void
  onCambio: () => void
  onBorrada: () => void
}) {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [d, setD] = useState<Cierre | null>(null)
  const [error, setError] = useState('')
  const [ficha, setFicha] = useState<string | null>(null)
  // «Apuntar ahora» desde «Para cerrarla bien»: abre el formulario de gastos.
  const [abrirGasto, setAbrirGasto] = useState(0)
  // Contar también las ventas de esas fechas de gente que no pasó por la
  // campaña (03/12/2026: «solo hay 6 ventas, no puede ser»). Se recuerda por
  // campaña en este navegador.
  const claveTodas = `nawar.campana.todas.${c.id}`
  const [todas, setTodasEstado] = useState<boolean>(() => {
    try {
      return localStorage.getItem(claveTodas) === '1'
    } catch {
      return false
    }
  })
  function setTodas(v: boolean) {
    setTodasEstado(v)
    try {
      localStorage.setItem(claveTodas, v ? '1' : '0')
    } catch {}
  }

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await cierreDe(org.id, c.id, token, todas)
    if (!r.ok || !r.datos) return setError(r.error || 'No se ha podido calcular el cierre')
    setD(r.datos)
    setError('')
  }, [org?.id, token, c.id, todas])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function cerrar(cerrada: boolean) {
    const r = await cambiarCampana(org.id, c.id, { cerrada }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    toast.success(cerrada ? 'Campaña cerrada' : 'Campaña abierta otra vez')
    onCambio()
  }

  async function borrar() {
    if (!(await confirmar(`¿Borrar la campaña «${c.nombre}»? Sus gastos no se borran: se quedan en Gastos, sin campaña.`, { peligro: true } as any))) return
    const r = await borrarCampana(org.id, c.id, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    onBorrada()
  }

  if (error) return <p className="text-[14px] text-[#C8322B]">{error}</p>
  if (!d)
    return (
      <p className="flex items-center gap-2 text-[14px] text-[#6B7384]">
        <Loader2 size={16} className="animate-spin" /> Calculando el cierre (lee a toda la gente de la campaña, tarda unos segundos)…
      </p>
    )

  const $ = d.dinero
  const k = d.kpis
  const apuntados = $.lineas.filter((l) => l.origen === 'apuntado')
  const sinApuntar = d.grupos.find((g) => g.clave === 'sin-apuntar')
  const falta: { texto: string; ok: boolean; gasto?: boolean }[] = [
    {
      texto: apuntados.length ? `${apuntados.length} gastos apuntados` : 'Apunta lo que gastaste (anuncios, UGC, diseño, herramientas…)',
      ok: apuntados.length > 0,
      gasto: true,
    },
    {
      texto: $.lineas.some((l) => l.categoria === 'publicidad') ? 'Gasto en anuncios apuntado' : 'Falta lo gastado en anuncios: tráelo de Meta o apúntalo',
      ok: $.lineas.some((l) => l.categoria === 'publicidad'),
      gasto: true,
    },
    { texto: sinApuntar ? `${sinApuntar.n} llamadas sin «¿Qué pasó?»: sin eso no se sabe si vinieron` : 'Todas las llamadas tienen «¿Qué pasó?»', ok: !sinApuntar },
    { texto: c.conclusiones.trim() ? 'Conclusiones escritas' : 'Escribe qué funcionó y qué no (abajo del todo)', ok: !!c.conclusiones.trim() },
  ]
  const resultadoColor = $.resultado_final_cents >= 0 ? VERDE : ROJO

  return (
    <div className="space-y-10">
      {/* Cabecera de la campaña */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[22px] font-semibold tracking-[-0.01em] text-[#0B1020]" style={{ fontFamily: 'Poppins, Inter, sans-serif' }}>
            {c.nombre}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#4B5565]">
            {c.tipo_nombre} · {c.fin ? `del ${fechaCorta(c.inicio)} al ${fechaCorta(c.fin)}` : `desde el ${fechaCorta(c.inicio)}`}
            {d.ventas_hasta ? ` · ventas hasta el ${fechaCorta(d.ventas_hasta)}` : ''}
            {c.utm ? <span className="text-[#8A93A3]"> · utm «{c.utm}»</span> : null}
          </p>
          {c.objetivo ? <p className="mt-1 text-[13.5px] text-[#4B5565]">{c.objetivo}</p> : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button onClick={onEditar} className={BOTON}>
            Cambiar
          </button>
          {c.cerrada_at ? (
            <button onClick={() => cerrar(false)} className={BOTON}>
              Abrirla otra vez
            </button>
          ) : (
            <button onClick={() => cerrar(true)} className={BOTON_PRINCIPAL}>
              Cerrar la campaña
            </button>
          )}
          <button onClick={borrar} className={BOTON_TEXTO} title="Borrar la campaña">
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {/* Lo que falta para cerrarla */}
      {!c.cerrada_at ? (
        <div className="rounded-[10px] border border-[#E6E8EE] bg-[#F7F8FA] px-5 py-4">
          <p className="text-[14px] font-semibold text-[#0B1020]">Para cerrarla bien</p>
          <ul className="mt-2 space-y-1.5">
            {falta.map((f) => (
              <li key={f.texto} className="flex items-start gap-2 text-[13.5px]" style={{ color: f.ok ? '#4B5565' : '#0B1020' }}>
                {f.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" style={{ color: VERDE }} /> : <span className="mt-[7px] h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: AMBAR }} />}
                <span>
                  {f.texto}
                  {!f.ok && f.gasto ? (
                    <button onClick={() => setAbrirGasto((n) => n + 1)} className={`${ENLACE} ml-2`}>
                      Apuntar ahora
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Las ventas de esas fechas que no son de gente de la campaña */}
      {d.otras_totales && d.otras_totales.ventas ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E6E8EE] px-5 py-4">
          <p className="min-w-0 flex-1 text-[13.5px] text-[#0B1020]">
            {d.todas ? (
              <>
                Contando también <strong>{d.otras_totales.ventas} ventas</strong> ({eur(d.otras_totales.vendido_cents)}) de estas fechas de gente que no pasó por las páginas de la campaña.
              </>
            ) : (
              <>
                En estas fechas hubo <strong>{d.otras_totales.ventas} ventas más</strong> ({eur(d.otras_totales.vendido_cents)}) de gente que no pasó por las páginas de la campaña: leads de antes o de otros sitios. Salen abajo, en «Otras ventas de estas fechas».
              </>
            )}
          </p>
          <button onClick={() => setTodas(!d.todas)} className={d.todas ? BOTON : BOTON_PRINCIPAL}>
            {d.todas ? 'Contar solo las de la campaña' : 'Contarlas también'}
          </button>
        </div>
      ) : null}

      {/* El dinero en una tira */}
      <Tira>
        <Cifra rotulo="Ingresos (vendido)" valor={eur($.ingresos_vendidos_cents)} nota={`Cobrado hasta hoy ${eur($.ingresos_cobrados_cents)}`} />
        <Cifra rotulo="Gastado en anuncios" valor={eur($.por_categoria.find((x) => x.categoria === 'publicidad')?.cents || 0)} />
        <Cifra rotulo="Todos los gastos" valor={eur($.gasto_total_cents)} nota={$.comisiones.total_cents ? `Con ${eur($.comisiones.total_cents)} de comisiones` : 'Lo apuntado + anuncios'} />
        <Cifra rotulo="Resultado" valor={eur($.resultado_final_cents)} color={resultadoColor} nota="Si se cobra todo y se paga todo" />
        <Cifra rotulo="En caja hoy" valor={eur($.en_caja_cents)} color={$.en_caja_cents < 0 ? ROJO : undefined} nota="Lo que entró menos lo que ya salió" />
        <Cifra rotulo="Por cobrar" valor={eur($.por_cobrar_cents)} nota={$.por_pagar_cents ? `Por pagar: ${eur($.por_pagar_cents)} de comisiones` : 'Plazos que faltan'} />
      </Tira>

      {/* KPIs */}
      <Seccion titulo="Los números que importan" nota="Arriba, lo que te costó cada cosa: todo lo gastado en la campaña dividido entre cuántas hubo. Abajo, cómo pasó la gente de un paso al siguiente.">
        <Tira>
          <Cifra pequena rotulo="Por persona" valor={eur(k.coste_por_persona_cents)} nota={`${d.personas} personas`} />
          {$.ebook_n ? <Cifra pequena rotulo="Por ebook" valor={eur(k.coste_por_ebook_cents)} nota={`${$.ebook_n} ebooks`} /> : null}
          <Cifra pequena rotulo="Por llamada reservada" valor={eur(k.coste_por_reserva_cents)} />
          <Cifra pequena rotulo="Por llamada hecha" valor={eur(k.coste_por_llamada_hecha_cents)} />
          <Cifra pequena rotulo="CAC" valor={eur(k.cac_cents)} nota="Anuncios y vídeos por venta" />
          <Cifra pequena rotulo="ROAS" valor={k.roas ? k.roas.toLocaleString('es-ES') : '—'} nota={k.retorno ? `Contando todo lo gastado: ${k.retorno.toLocaleString('es-ES')}` : 'Vendido por euro en anuncios'} />
        </Tira>
        <Tira>
          <Cifra pequena rotulo="Ticket medio" valor={eur(k.ticket_medio_cents)} />
          {$.ebook_n ? <Cifra pequena rotulo="Compraron el ebook" valor={pct(k.pct_ebook)} nota="de los que entraron" /> : null}
          <Cifra pequena rotulo="Reservaron llamada" valor={pct(k.pct_reservaron)} nota="de los que entraron" />
          <Cifra pequena rotulo="Vinieron" valor={pct(k.pct_asistencia)} nota="de las llamadas con resultado" />
          <Cifra pequena rotulo="Cierre" valor={pct(k.pct_cierre)} nota="de los que vinieron, compraron" />
          <Cifra pequena rotulo="Días hasta comprar" valor={k.dias_hasta_comprar ?? '—'} nota="mediana" />
        </Tira>
        {k.ebook_cubre_anuncios_pct !== null && k.ebook_cubre_anuncios_pct !== undefined ? (
          <p className="text-[13px] text-[#4B5565]">El ebook pagó el {pct(k.ebook_cubre_anuncios_pct)} de lo gastado en anuncios.</p>
        ) : null}
      </Seccion>

      <div className="grid gap-10 lg:grid-cols-2">
        <Seccion titulo="El embudo" nota={`${d.personas} personas pasaron por la campaña: ${d.nuevos} nuevas y ${d.ya_conocian} que ya te conocían.`}>
          <div>
            {d.embudo.map((e, i) => (
              <BarraEmbudo
                key={e.clave}
                nombre={e.titulo}
                n={e.n}
                max={d.embudo[0].n}
                fuerte={e.clave === 'pagaron'}
                pct={i ? pct(e.pct_paso) : ''}
              />
            ))}
          </div>
          <p className="text-[12px] text-[#8A93A3]">El % de la derecha es sobre el paso de arriba.</p>
        </Seccion>

        <DondeSeFue d={d} c={c} categorias={categorias} onCambio={cargar} abrir={abrirGasto} />
      </div>

      <Seccion titulo="Dónde se quedó cada uno" nota="Cada persona en un solo sitio: el paso más avanzado al que llegó. Toca a alguien para abrir su ficha.">
        <div className="space-y-2">
          {d.grupos.map((g) => (
            <Plegable
              key={g.clave}
              titulo={g.titulo}
              cifra={`${g.n}${g.pct !== null ? ` · ${g.pct.toLocaleString('es-ES')} %` : ''}`}
              resumen={g.hacer}
              recordarComo={`campana-${g.clave}`}
              aviso={g.clave === 'sin-reservar' || g.clave === 'sin-apuntar'}
            >
              <ul className="divide-y divide-[#F0F1F5]">
                {g.personas.map((p) => (
                  <li key={p.email}>
                    <button onClick={() => setFicha(p.email)} className="flex w-full items-center gap-3 px-1 py-2.5 text-left hover:bg-[#F7F8FA]">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-[#0B1020]">{p.nombre || p.email}</span>
                        <span className="block truncate text-[12.5px] text-[#8A93A3]">
                          {[fechaCorta(p.dia), p.fuente, p.detalle].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <ChevronRight size={15} className="shrink-0 text-[#C2C8D3]" />
                    </button>
                  </li>
                ))}
              </ul>
              {g.n > g.personas.length ? <p className="pt-2 text-[12.5px] text-[#8A93A3]">Salen los {g.personas.length} más nuevos.</p> : null}
            </Plegable>
          ))}
        </div>
        {d.motivos_no_encaja.length ? (
          <div className="pt-2">
            <p className="text-[13px] font-medium text-[#4B5565]">Por qué no encajan</p>
            <ul className="mt-1 space-y-1">
              {d.motivos_no_encaja.map((m) => (
                <li key={m.motivo} className="flex justify-between gap-3 text-[13.5px] text-[#0B1020]">
                  <span>{m.motivo}</span>
                  <b className="tabular-nums font-semibold">{m.n}</b>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Seccion>

      <Seccion titulo="De dónde vino la gente" nota="Por la fuente que se lleva el mérito en su ficha (un anuncio gana a todo).">
        <div className="overflow-x-auto">
          <table className={TABLA}>
            <thead>
              <tr>
                <th className={TH}>Fuente</th>
                <th className={TH_NUM}>Personas</th>
                {$.ebook_n ? <th className={TH_NUM}>Ebook</th> : null}
                <th className={TH_NUM}>Reservaron</th>
                <th className={TH_NUM}>Vinieron</th>
                <th className={TH_NUM}>Compraron</th>
                <th className={TH_NUM}>Vendido</th>
              </tr>
            </thead>
            <tbody>
              {d.fuentes.map((f) => (
                <tr key={f.fuente}>
                  <td className={TD}>
                    {f.fuente}
                    {f.canal === 'ads' ? <span className="ml-1.5 text-[12px] text-[#8A93A3]">· anuncio</span> : null}
                  </td>
                  <td className={TD_NUM}>{f.personas}</td>
                  {$.ebook_n ? <td className={TD_NUM}>{f.ebook}</td> : null}
                  <td className={TD_NUM}>{f.reservaron}</td>
                  <td className={TD_NUM}>{f.vinieron}</td>
                  <td className={TD_NUM}>
                    {f.pagaron}
                    {f.pct_venta ? <span className="ml-1 text-[12px] text-[#8A93A3]">{pct(f.pct_venta)}</span> : null}
                  </td>
                  <td className={TD_NUM}>{f.vendido_cents ? eur(f.vendido_cents) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      {d.serie.length ? <Serie d={d} /> : null}

      <Seccion
        titulo={`Las ventas (${d.ventas.length})`}
        nota={
          d.todas
            ? 'Todas las cobradas entre el primer día y «ventas hasta»: las de la gente de la campaña y las de los demás.'
            : 'Las de la gente de la campaña, cobradas entre el primer día y «ventas hasta».'
        }
      >
        {d.ventas.length ? (
          <div className="overflow-x-auto">
            <table className={TABLA}>
              <thead>
                <tr>
                  <th className={TH}>Persona</th>
                  <th className={TH}>Día</th>
                  <th className={TH}>Closer</th>
                  <th className={TH_NUM}>Vendido</th>
                  <th className={TH_NUM}>Cobrado</th>
                  <th className={TH_NUM}>Comisión</th>
                </tr>
              </thead>
              <tbody>
                {d.ventas.map((v) => (
                  <tr key={v.email} className="cursor-pointer hover:bg-[#F7F8FA]" onClick={() => setFicha(v.email)}>
                    <td className={TD}>
                      {v.nombre || v.email}
                      <span className="block text-[12.5px] text-[#8A93A3]">
                        {[v.por_campana === false ? 'no pasó por la campaña' : '', v.fuente, v.ebook ? 'compró el ebook' : '', v.plazos ? 'a plazos' : ''].filter(Boolean).join(' · ')}
                      </span>
                    </td>
                    <td className={TD}>{fechaCorta(v.dia)}</td>
                    <td className={TD}>{v.closer || '—'}</td>
                    <td className={TD_NUM}>{eur(v.vendido_cents)}</td>
                    <td className={TD_NUM}>{eur(v.cobrado_cents)}</td>
                    <td className={TD_NUM}>{v.comision_cents ? eur(v.comision_cents) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[13.5px] text-[#8A93A3]">Ninguna venta de esta gente en esas fechas.</p>
        )}
      </Seccion>

      {!d.todas && d.otras_ventas && d.otras_ventas.length ? (
        <Seccion
          titulo={`Otras ventas de estas fechas (${d.otras_ventas.length})`}
          nota="Cobradas entre el primer día y «ventas hasta», de gente que no pasó por las páginas ni los enlaces de la campaña. No cuentan en los números de arriba salvo que pulses «Contarlas también»."
        >
          <div className="overflow-x-auto">
            <table className={TABLA}>
              <thead>
                <tr>
                  <th className={TH}>Persona</th>
                  <th className={TH}>Día</th>
                  <th className={TH}>Closer</th>
                  <th className={TH_NUM}>Vendido</th>
                  <th className={TH_NUM}>Cobrado</th>
                </tr>
              </thead>
              <tbody>
                {d.otras_ventas.map((v) => (
                  <tr key={v.email} className="cursor-pointer hover:bg-[#F7F8FA]" onClick={() => setFicha(v.email)}>
                    <td className={TD}>
                      {v.nombre || v.email}
                      <span className="block text-[12.5px] text-[#8A93A3]">
                        {[v.fuente, v.entro ? `llegó el ${fechaCorta(v.entro)}` : '', v.plazos ? 'a plazos' : ''].filter(Boolean).join(' · ')}
                      </span>
                    </td>
                    <td className={TD}>{fechaCorta(v.dia)}</td>
                    <td className={TD}>{v.closer || '—'}</td>
                    <td className={TD_NUM}>{eur(v.vendido_cents)}</td>
                    <td className={TD_NUM}>{eur(v.cobrado_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Seccion>
      ) : null}

      <Conclusiones c={c} onCambio={onCambio} />

      {!d.calendly ? <p className="text-[12.5px] text-[#8A93A3]">Calendly no ha contestado: las llamadas salen solo de lo que la escuela tiene apuntado.</p> : null}

      {ficha ? <FichaCliente email={ficha} onClose={() => setFicha(null)} /> : null}
    </div>
  )
}

function DondeSeFue({
  d,
  c,
  categorias,
  onCambio,
  abrir = 0,
}: {
  d: Cierre
  c: Campana
  categorias: Record<string, string>
  onCambio: () => void
  abrir?: number
}) {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const $ = d.dinero
  const hoy = new Date().toISOString().slice(0, 10)
  const vacio = { fecha: c.fin && c.fin < hoy ? c.fin : hoy, categoria: 'publicidad', concepto: '', proveedor: '', importe: '' }
  const [nuevo, setNuevo] = useState(vacio)
  const [abierto, setAbierto] = useState(false)
  const [guardando, setGuardando] = useState(false)
  // El gasto que se está cambiando (null = uno nuevo).
  const [editando, setEditando] = useState<number | null>(null)
  const [notaEditada, setNotaEditada] = useState('')
  const caja = React.useRef<HTMLDivElement>(null)
  const max = Math.max(1, ...$.por_categoria.map((x) => x.cents))

  useEffect(() => {
    if (!abrir) return
    setAbierto(true)
    setTimeout(() => caja.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }, [abrir])

  function cambiar(l: Cierre['dinero']['lineas'][number]) {
    if (!l.id) return
    setEditando(l.id)
    setNotaEditada(l.nota || '')
    setNuevo({ fecha: l.fecha || vacio.fecha, categoria: l.categoria, concepto: l.concepto, proveedor: l.proveedor || '', importe: String(l.importe_cents / 100).replace('.', ',') })
    setAbierto(true)
    setTimeout(() => caja.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }

  async function apuntar() {
    const importe = aNumero(nuevo.importe)
    if (!nuevo.concepto.trim() || !(importe > 0)) return toast.error('Pon qué fue y cuánto costó')
    setGuardando(true)
    const r = await apuntarGasto(
      org.id,
      {
        fecha: nuevo.fecha,
        categoria: nuevo.categoria,
        concepto: nuevo.concepto,
        proveedor: nuevo.proveedor,
        importe,
        campana_id: c.id,
        ...(editando ? { nota: notaEditada } : {}),
      },
      token,
      editando ?? undefined
    )
    setGuardando(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido apuntar')
    setNuevo({ ...vacio, categoria: nuevo.categoria, fecha: nuevo.fecha })
    toast.success(editando ? 'Cambiado. También en Gastos.' : 'Apuntado. Sale también en Gastos.')
    setEditando(null)
    onCambio()
  }

  async function quitar(id: number, concepto: string) {
    if (!(await confirmar(`¿Quitar «${concepto}»? Se borra también de Gastos.`))) return
    const r = await quitarGasto(org.id, id, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    onCambio()
  }

  return (
    <Seccion
      titulo="Dónde se fue el dinero"
      nota="Lo que apuntes aquí es un gasto normal: sale también en Gastos y en Facturas."
      extra={
        <button
          onClick={() => {
            setAbierto((x) => !x)
            setEditando(null)
            setNuevo(vacio)
          }}
          className={abierto ? ENLACE : BOTON_PRINCIPAL}
        >
          {abierto ? 'Cerrar' : '+ Apuntar un gasto'}
        </button>
      }
    >
      {abierto ? (
        <div ref={caja} className="grid gap-2 rounded-[10px] border border-[#E6E8EE] p-4 sm:grid-cols-2">
          <p className="sm:col-span-2 text-[13px] font-semibold text-[#0B1020]">{editando ? 'Cambiar este gasto' : 'Apuntar un gasto de la campaña'}</p>
          <input className={CAMPO} placeholder="Qué fue (vídeo UGC, anuncios de Meta, diseño del ebook…)" value={nuevo.concepto} onChange={(e) => setNuevo({ ...nuevo, concepto: e.target.value })} />
          <select className={CAMPO} value={nuevo.categoria} onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })}>
            {Object.entries(categorias).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input className={CAMPO} placeholder="A quién (opcional)" value={nuevo.proveedor} onChange={(e) => setNuevo({ ...nuevo, proveedor: e.target.value })} />
          <div className="flex gap-2">
            <input type="date" className={CAMPO} value={nuevo.fecha} onChange={(e) => setNuevo({ ...nuevo, fecha: e.target.value })} />
            <input className={`${CAMPO} w-[120px]`} inputMode="decimal" placeholder="€" value={nuevo.importe} onChange={(e) => setNuevo({ ...nuevo, importe: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex items-center gap-3">
            <button onClick={apuntar} disabled={guardando} className={BOTON_PRINCIPAL}>
              {guardando ? 'Guardando…' : editando ? 'Guardar el cambio' : 'Apuntar'}
            </button>
            <span className="text-[12px] text-[#8A93A3]">La comisión del closer no hace falta: la calcula la escuela de cada venta.</span>
          </div>
        </div>
      ) : null}

      {d.meta ? <CampanaMeta c={c} meta={d.meta} onCambio={onCambio} /> : null}

      {$.por_categoria.length ? (
        <div className="space-y-2.5">
          {$.por_categoria.map((x) => (
            <div key={x.categoria} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
              <span className="truncate text-[13.5px] text-[#0B1020]">{categorias[x.categoria] || x.categoria}</span>
              <b className="text-right text-[13.5px] font-semibold tabular-nums">{eur(x.cents)}</b>
              <span className="col-span-2 block h-[8px] rounded-full bg-[#F0F1F5]">
                <span className="block h-full rounded-full" style={{ width: `${(x.cents / max) * 100}%`, background: MARCA }} />
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13.5px] text-[#8A93A3]">Aún no hay nada apuntado.</p>
      )}

      {$.lineas.length ? (
        <ul className="divide-y divide-[#F0F1F5] border-t border-[#E6E8EE]">
          {$.lineas.map((l, i) => (
            <li key={`${l.origen}-${l.id ?? i}`} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] text-[#0B1020]">{l.concepto}</span>
                <span className="block truncate text-[12.5px] text-[#8A93A3]">
                  {[categorias[l.categoria] || l.categoria, l.proveedor, fechaCorta(l.fecha), l.nota].filter(Boolean).join(' · ')}
                </span>
              </span>
              <b className="shrink-0 text-[13.5px] font-semibold tabular-nums">{eur(l.importe_cents)}</b>
              {l.origen === 'apuntado' && l.id ? (
                <span className="flex shrink-0 items-center gap-2">
                  <button onClick={() => cambiar(l)} className="text-[#8A93A3] hover:text-[#1F3FD0]" title="Cambiar">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => quitar(l.id!, l.concepto)} className="text-[#C2C8D3] hover:text-[#C8322B]" title="Quitar">
                    <Trash2 size={15} />
                  </button>
                </span>
              ) : (
                <span className="w-[15px] shrink-0" />
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="space-y-1 border-t border-[#E6E8EE] pt-3 text-[13.5px]">
        {$.ebook_n ? (
          <p className="flex justify-between">
            <span className="text-[#4B5565]">Entró por el ebook ({$.ebook_n})</span>
            <b className="tabular-nums font-semibold">{eur($.ebook_cents)}</b>
          </p>
        ) : null}
        <p className="flex justify-between">
          <span className="text-[#4B5565]">
            Entró por la formación ({$.formacion.ventas} {$.formacion.ventas === 1 ? 'venta' : 'ventas'}
            {$.formacion.a_plazos ? `, ${$.formacion.a_plazos} a plazos` : ''})
          </span>
          <b className="tabular-nums font-semibold">
            {eur($.formacion.cobrado_cents)} <span className="font-normal text-[#8A93A3]">de {eur($.formacion.vendido_cents)}</span>
          </b>
        </p>
      </div>
    </Seccion>
  )
}

function Serie({ d }: { d: Cierre }) {
  const max = Math.max(1, ...d.serie.map((s) => s.entraron))
  const [sobre, setSobre] = useState<number | null>(null)
  const s = sobre !== null ? d.serie[sobre] : null
  return (
    <Seccion titulo="Día a día" nota={s ? `${fechaCorta(s.dia)}: ${s.entraron} entraron · ${s.ventas} ventas` : 'Cuánta gente entró cada día. Las ventas, en verde.'}>
      <div className="flex h-[120px] items-end gap-[2px]" onMouseLeave={() => setSobre(null)}>
        {d.serie.map((x, i) => (
          <div key={x.dia} className="relative flex h-full min-w-0 flex-1 items-end" onMouseEnter={() => setSobre(i)}>
            <div className="w-full rounded-t-[2px]" style={{ height: `${(x.entraron / max) * 100}%`, minHeight: x.entraron ? 2 : 0, background: sobre === i ? MARCA : '#C9D0F0' }} />
            {x.ventas ? <span className="absolute -top-2 left-1/2 h-[7px] w-[7px] -translate-x-1/2 rounded-full" style={{ background: VERDE }} /> : null}
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[12px] text-[#8A93A3]">
        <span>{fechaCorta(d.serie[0].dia)}</span>
        <span>{fechaCorta(d.serie[d.serie.length - 1].dia)}</span>
      </div>
    </Seccion>
  )
}

function Conclusiones({ c, onCambio }: { c: Campana; onCambio: () => void }) {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [texto, setTexto] = useState(c.conclusiones || '')
  const cambiado = texto !== (c.conclusiones || '')
  const plantilla = useMemo(
    () => 'Qué funcionó:\n- \n\nQué no funcionó:\n- \n\nQué repetiría:\n- \n\nQué cambiaría la próxima vez:\n- ',
    []
  )
  async function guardar() {
    const r = await cambiarCampana(org.id, c.id, { conclusiones: texto }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success('Guardado')
    onCambio()
  }
  return (
    <Seccion titulo="Conclusiones" nota="Lo que te llevas de esta campaña, para la próxima.">
      <textarea className={`${CAMPO} min-h-[180px] leading-relaxed`} value={texto} placeholder={plantilla} onChange={(e) => setTexto(e.target.value)} />
      <div className="flex gap-2">
        <button onClick={guardar} disabled={!cambiado} className={BOTON_PRINCIPAL}>
          Guardar
        </button>
        {!texto ? (
          <button onClick={() => setTexto(plantilla)} className={BOTON_TEXTO}>
            Usar la plantilla
          </button>
        ) : null}
      </div>
    </Seccion>
  )
}
