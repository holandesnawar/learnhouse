'use client'

/**
 * Anuncios (rehecha el 30/12/2026). El usuario: «la clave ya está puesta, así que ahora
 * debería saber cuánto estamos gastando, el ROAS, el CAC y todo esto, dividido en cada
 * campaña junto con el total de media».
 *
 * 31/12/2026: se abre con el TOTAL de cada campaña de principio a fin, si sigue en marcha,
 * y debajo cuánto fue cada mes. Empezaba en «Este mes», que junta todas las campañas, y no
 * se entendía («este mes gasté 600, pero en Black Friday gasté unos 1000»).
 *
 * La tabla por campaña y el total salen de `GET /stats/org/{id}/anuncios`
 * (apps/api/src/services/stats/anuncios.py: LEER su cabecera) y dicen lo mismo que los
 * KPIs. Lo gastado en Meta se lee solo: cada mañana y, si está viejo, al abrir la página.
 * Apuntar a mano queda plegado abajo, para lo que no es de Meta. Solo administradores.
 */

import { aNumero } from '@/lib/nawar/importe'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import {
  borrarCampana,
  cambiarCampana,
  crearCampana,
  fechaCorta,
  getAds,
  nombrarAnuncio,
  type AnuncioVisto,
  type Campana,
  type CampanaNueva,
  type PanelAds,
} from '@services/panel/panel'
import FichaCliente from './Ficha'
import { ConectarMeta } from './KpisAjustes'
import { contarLoDeAntes, getAnuncios, leerMeta, type FilaAnuncios, type PaginaAnuncios, type PeriodoKpis } from '@services/stats/cuadro'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { ChevronRight, Loader2, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { BOTON, BOTON_PRINCIPAL, Cifra, ENLACE, Estado, Plegable, ROJO, Segmentado, TABLA, TARJETA, TD, TD_NUM, TH, TH_NUM, Tira } from './ui'
import { confirmar } from '@lib/nawar/confirmar'
import { useRecordado } from '@/lib/nawar/recordado'

const INPUT =
  'w-full bg-white rounded-md px-3 py-2 text-[13.5px] text-gray-900 placeholder:text-gray-400 border border-[#D1D5DB] outline-none focus:border-gray-900'

const ETAPA: Record<string, { texto: string }> = {
  lead: { texto: 'Lead' },
  pidio: { texto: 'Pidió plaza' },
  'en-pago': { texto: 'Llegó al pago' },
  alumno: { texto: 'Alumno' },
}

function FormCampana({
  plataformas,
  inicial,
  onGuardar,
  onCancelar,
}: {
  plataformas: Record<string, string>
  inicial?: Partial<CampanaNueva>
  onGuardar: (d: CampanaNueva) => Promise<boolean>
  onCancelar?: () => void
}) {
  const [f, setF] = useState({
    nombre: inicial?.nombre ?? '',
    plataforma: inicial?.plataforma ?? 'meta',
    utm_campaign: inicial?.utm_campaign ?? '',
    inicio: inicial?.inicio ?? '',
    fin: inicial?.fin ?? '',
    gasto: inicial?.gasto !== undefined ? String(inicial.gasto) : '',
  })
  const [guardando, setGuardando] = useState(false)
  async function guardar() {
    setGuardando(true)
    const ok = await onGuardar({ ...f, gasto: f.gasto ? aNumero(f.gasto) || 0 : 0 })
    setGuardando(false)
    if (ok && !inicial) setF({ nombre: '', plataforma: f.plataforma, utm_campaign: '', inicio: '', fin: '', gasto: '' })
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
        <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Nombre: «Reels guía de las bases, sept»" className={INPUT} />
        <select value={f.plataforma} onChange={(e) => setF({ ...f, plataforma: e.target.value })} className={INPUT}>
          {Object.entries(plataformas).map(([id, n]) => (
            <option key={id} value={id}>
              {n}
            </option>
          ))}
        </select>
        <input
          value={f.utm_campaign}
          onChange={(e) => setF({ ...f, utm_campaign: e.target.value })}
          placeholder="utm_campaign del enlace"
          className={`${INPUT} font-mono`}
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-[150px_170px_140px_auto] gap-2 items-end">
        <label className="block">
          <span className="block text-[11px] font-semibold text-[#9CA3AF] mb-1">Empieza</span>
          <input type="date" value={f.inicio} onChange={(e) => setF({ ...f, inicio: e.target.value })} className={INPUT} />
        </label>
        <label className="block">
          <span className="block text-[11px] font-semibold text-[#9CA3AF] mb-1">Termina (si ya acabó)</span>
          <input type="date" value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} className={INPUT} />
        </label>
        <label className="block">
          <span className="block text-[11px] font-semibold text-[#9CA3AF] mb-1">Gastado hasta hoy</span>
          <input value={f.gasto} onChange={(e) => setF({ ...f, gasto: e.target.value })} inputMode="decimal" placeholder="€" className={INPUT} />
        </label>
        <div className="flex gap-2 justify-end col-span-2 sm:col-span-1">
          {onCancelar ? (
            <button onClick={onCancelar} className="px-3 py-2 rounded-lg text-[13px] font-semibold text-[#6B7280] hover:bg-[#F3F4F6]">
              Cancelar
            </button>
          ) : null}
          <button
            onClick={guardar}
            disabled={guardando}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg pz-pri bg-[#0B1020] text-white text-[13px] font-medium disabled:opacity-50"
          >
            {guardando ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} {inicial ? 'Guardar' : 'Apuntar'}
          </button>
        </div>
      </div>
      <p className="text-[11.5px] text-[#9CA3AF] leading-relaxed">
        El <span className="font-mono">utm_campaign</span> tiene que ser exactamente el del enlace del anuncio (lo ves en Enlaces UTM): es
        lo que une la campaña con la gente que llegó por ella. El gasto se va sumando a Gastos como publicidad.
      </p>
    </div>
  )
}

/** Un anuncio con su nombre de Meta y el de la escuela (14/10). Meta congela
 *  el nombre al publicar; aquí se le pone el que se quiera ver en la tarjeta de
 *  Matrículas y en la ficha. */
function FilaAnuncio({ a, onGuardado }: { a: AnuncioVisto; onGuardado: () => void }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [nombre, setNombre] = useState(a.nombre)
  const [guardando, setGuardando] = useState(false)
  const cambiado = nombre.trim() !== a.nombre

  async function guardar() {
    setGuardando(true)
    const r = await nombrarAnuncio(org?.id, a.meta, nombre.trim(), accessToken)
    setGuardando(false)
    if (!r.ok) {
      toast.error(r.error || 'No se ha podido guardar')
      return
    }
    toast.success(nombre.trim() ? 'Nombre guardado' : 'Vuelve a salir el nombre de Meta')
    onGuardado()
  }

  return (
    <li className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-gray-900 truncate" title={a.meta}>
          {a.nombre || a.meta}
        </p>
        <p className="text-[11.5px] text-[#6B7280] truncate">
          {a.nombre ? <>En Meta: <span className="font-mono">{a.meta}</span> · </> : null}
          {a.leads} {a.leads === 1 ? 'persona' : 'personas'}
          {a.ventas ? ` · ${a.ventas} ${a.ventas === 1 ? 'venta' : 'ventas'}` : ''}
          {a.primero ? ` · desde el ${fechaCorta(a.primero)}` : ''}
        </p>
      </div>
      <div className="flex items-center gap-2 sm:w-[340px]">
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && cambiado) guardar()
          }}
          placeholder="Nombre en la escuela (p. ej. UGC octubre 1)"
          maxLength={80}
          className={INPUT}
        />
        <button
          onClick={guardar}
          disabled={!cambiado || guardando}
          className="shrink-0 rounded-md px-3 py-2 text-[12.5px] font-semibold text-white bg-gray-900 disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF]"
        >
          {guardando ? <Loader2 size={14} className="animate-spin" /> : 'Guardar'}
        </button>
      </div>
    </li>
  )
}


const PERIODOS: { id: PeriodoKpis; label: string }[] = [
  { id: 'todo', label: 'Total de cada campaña' },
  { id: 'mes', label: 'Este mes' },
  { id: 'mes-pasado', label: 'Mes pasado' },
  { id: '7', label: '7 días' },
]
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const mes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1] || ''
const eur = (c: number | null | undefined) =>
  c === null || c === undefined ? '—' : `${(c / 100).toLocaleString('es-ES', { maximumFractionDigits: c < 10000 ? 2 : 0, useGrouping: 'always' } as Intl.NumberFormatOptions)} €`
const veces = (v: number | null) => (v === null ? '—' : v.toLocaleString('es-ES', { maximumFractionDigits: 1 }))
const n = (v: number) => (v ? String(v) : '—')
/** Meta se lee solo al abrir si lo último es de hace más de tres horas. */
const VIEJO_MS = 3 * 3600_000
const SIN_ABRIR = ['gastos', 'contenido']

/** «En marcha, desde el 28 dic» o «Del 29 oct al 30 nov». */
function Cuando({ f }: { f: FilaAnuncios }) {
  if (!f.inicio) return null
  return (
    <Estado tono={f.activa ? 'verde' : 'gris'} className="mt-0.5 !text-[12.5px]">
      {f.activa ? `En marcha, desde el ${fechaCorta(f.inicio)}` : f.ultimo ? `Terminada, del ${fechaCorta(f.inicio)} al ${fechaCorta(f.ultimo)}` : `Desde el ${fechaCorta(f.inicio)}`}
    </Estado>
  )
}

/** De dónde sale lo de cada mes: una fila por campaña y una columna por mes. */
function PorMeses({ m }: { m: PaginaAnuncios['meses'] }) {
  if (!m.filas.length) return null
  return (
    <section>
      <h3 className="text-[16px] font-semibold text-[#0e1330]">Lo gastado, mes a mes</h3>
      <div className="mt-2 overflow-x-auto">
        <table className={TABLA} style={{ minWidth: 190 + m.columnas.length * 105 }}>
          <thead>
            <tr>
              <th className={TH}>Campaña</th>
              {m.columnas.map((c) => (
                <th key={c} className={TH_NUM}>
                  {mes(c)[0].toUpperCase() + mes(c).slice(1)}
                </th>
              ))}
              <th className={TH_NUM}>Total</th>
            </tr>
          </thead>
          <tbody>
            {m.filas.map((f) => (
              <tr key={f.clave}>
                <td className={TD}>
                  <span className="block max-w-[190px] sm:max-w-[340px] truncate" title={f.nombre}>
                    {f.nombre}
                  </span>
                </td>
                {m.columnas.map((c) => (
                  <td key={c} className={TD_NUM}>
                    {f.meses[c] ? eur(f.meses[c]) : '—'}
                  </td>
                ))}
                <td className={`${TD_NUM} font-semibold`}>{eur(f.total_cents)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className={TD}>Todas</td>
              {m.columnas.map((c) => (
                <td key={c} className={TD_NUM}>
                  {eur(m.total[c])}
                </td>
              ))}
              <td className={TD_NUM}>{eur(m.total_cents)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** El ROAS, en rojo si el anuncio cuesta más de lo que deja la venta. */
function Roas({ v, minimo }: { v: number | null; minimo: number | null }) {
  const malo = !!v && minimo !== null && v < minimo
  return <span style={malo ? { color: ROJO } : undefined}>{v === 0 ? '—' : veces(v)}</span>
}

function Detalle({ f, onAbrir }: { f: FilaAnuncios; onAbrir: (email: string) => void }) {
  const gente = f.personas || []
  const [todas, setTodas] = useState(false)
  return (
    <div className="grid gap-x-10 gap-y-4 pb-3 pl-6 pt-1 lg:grid-cols-2">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-[#0e1330]">Quién llegó por aquí</p>
        {gente.length ? (
          <ul className="mt-1 divide-y divide-[#eef0f6]">
            {gente.slice(0, todas ? 200 : 8).map((p) => (
              <li key={p.email}>
                <button type="button" onClick={() => onAbrir(p.email)} className="flex w-full items-center gap-3 py-1.5 text-left text-[13.5px] text-[#0e1330] hover:text-[#1F3FD0]">
                  <span className="min-w-0 flex-1 truncate">{p.nombre || p.email}</span>
                  <Estado tono={p.etapa === 'alumno' ? 'verde' : p.etapa === 'en-pago' ? 'ambar' : 'gris'}>{ETAPA[p.etapa]?.texto || p.etapa}</Estado>
                  <span className="w-14 shrink-0 text-right text-[12.5px] text-[#4a5178]">{fechaCorta(p.when)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[13.5px] text-[#2b3157]">Nadie en estas fechas.</p>
        )}
        {gente.length > 8 && !todas ? (
          <button type="button" onClick={() => setTodas(true)} className={`${ENLACE} mt-1.5`}>
            Ver las {gente.length}
          </button>
        ) : null}
      </div>
      <div className="min-w-0 text-[13.5px] leading-relaxed text-[#2b3157]">
        {(f.partes || []).length ? (
          <>
            <p className="text-[13px] font-semibold text-[#0e1330]">En Meta</p>
            <ul className="mt-1 divide-y divide-[#eef0f6]">
              {(f.partes || []).map((p) => (
                <li key={p.nombre} className="flex justify-between gap-4 py-1.5">
                  <span className="min-w-0 truncate">{p.nombre || 'Campaña sin nombre'}</span>
                  <span className="shrink-0 tabular-nums">{eur(p.gastado_cents)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {f.clave === 'sin-campana' ? (
          <p>Vinieron por un anuncio, pero el enlace no decía de qué campaña. Pasa si el anuncio no lleva utm_campaign en sus parámetros de URL.</p>
        ) : f.utm ? (
          <p className="mt-2">
            Se reconoce por <span className="font-mono text-[12.5px]">{f.utm}</span> en el enlace.
          </p>
        ) : (
          <p className="mt-2">Sus anuncios no llevan utm_campaign en el enlace: se sabe lo que gasta, pero no a quién trae.</p>
        )}
      </div>
    </div>
  )
}

function Tabla({ d, onAbrir }: { d: PaginaAnuncios; onAbrir: (email: string) => void }) {
  const [abierta, setAbierta] = useState('')
  const celdas = (f: Omit<FilaAnuncios, 'clave' | 'utm' | 'nombre'>) => [
    f.gastado_cents ? eur(f.gastado_cents) : '—',
    n(f.leads),
    eur(f.por_lead_cents),
    n(f.agendan),
    n(f.compran),
    f.vendido_cents ? eur(f.vendido_cents) : '—',
    eur(f.cac_cents),
    <Roas key="r" v={f.roas} minimo={d.roas_minimo} />,
  ]
  return (
    <div className="overflow-x-auto">
      <table className={`${TABLA} min-w-[860px]`}>
        <thead>
          <tr>
            <th className={TH}>Campaña</th>
            {['Gastado', 'Leads', 'Por lead', 'Llamadas', 'Ventas', 'Vendido', 'CAC', 'ROAS'].map((t) => (
              <th key={t} className={TH_NUM}>
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {d.filas.map((f) => {
            const se_abre = !SIN_ABRIR.includes(f.clave)
            const on = abierta === f.clave
            return (
              <React.Fragment key={f.clave}>
                <tr>
                  <td className={TD}>
                    {se_abre ? (
                      <button type="button" aria-expanded={on} onClick={() => setAbierta(on ? '' : f.clave)} className="flex max-w-[190px] sm:max-w-[340px] items-center gap-2 text-left font-medium hover:text-[#1F3FD0]">
                        <ChevronRight size={15} className={`shrink-0 transition-transform ${on ? 'rotate-90' : ''}`} />
                        <span className="min-w-0">
                          <span className="block truncate" title={f.nombre}>
                            {f.nombre}
                          </span>
                          <Cuando f={f} />
                        </span>
                      </button>
                    ) : (
                      <span className="block max-w-[190px] sm:max-w-[340px] truncate pl-[23px]">{f.nombre}</span>
                    )}
                  </td>
                  {celdas(f).map((v, i) => (
                    <td key={i} className={TD_NUM}>
                      {v}
                      {i === 0 && d.periodo !== 'todo' && f.total_cents && f.total_cents > f.gastado_cents ? <span className="block text-[12.5px] font-normal text-[#2b3157]">{eur(f.total_cents)} en total</span> : null}
                    </td>
                  ))}
                </tr>
                {on ? (
                  <tr>
                    <td colSpan={9} className="border-b border-[#F0F1F5]">
                      <Detalle f={f} onAbrir={onAbrir} />
                    </td>
                  </tr>
                ) : null}
              </React.Fragment>
            )
          })}
          <tr className="font-semibold">
            <td className={TD}>
              <span className="block pl-[23px]">Total y media</span>
            </td>
            {celdas(d.total).map((v, i) => (
              <td key={i} className={TD_NUM}>
                {v}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export default function AnunciosPanel() {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token as string | undefined
  const [periodo, setPeriodo] = useState<PeriodoKpis>('todo')
  const [vistos, setVistos] = useRecordado<Partial<Record<PeriodoKpis, PaginaAnuncios>>>('anuncios-campanas', {})
  const [datos, setDatos] = useRecordado<PanelAds | null>('anuncios', null)
  const [error, setError] = useState('')
  const [leyendo, setLeyendo] = useState(false)
  const [conectar, setConectar] = useState(false)
  const [nueva, setNueva] = useState<Partial<CampanaNueva> | null>(null)
  const [editando, setEditando] = useState<number | null>(null)
  const [abierta, setAbierta] = useState<string | null>(null)
  const probado = useRef(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return null
    setError('')
    try {
      const d = await getAnuncios(org.id, periodo, token)
      setVistos((v) => ({ ...v, [periodo]: d }))
      return d
    } catch (e: any) {
      setError(e?.message || 'No se han podido leer los datos')
      return null
    }
  }, [org?.id, token, periodo, setVistos])
  // Lo de abajo (apuntar a mano y los nombres) va aparte: no frena la tabla.
  const cargarAMano = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await getAds(org.id, token)
    if (r.ok && r.datos) setDatos(r.datos)
  }, [org?.id, token, setDatos])

  const leer = useCallback(
    async (solo = false) => {
      if (!org?.id || !token) return
      setLeyendo(true)
      try {
        await leerMeta(org.id, token)
        if (!solo) toast.success('Gasto de Meta leído')
      } catch (e: any) {
        if (!solo) toast.error(e?.message || 'Meta no contesta ahora')
      }
      setVistos({})
      await cargar()
      setLeyendo(false)
    },
    [org?.id, token, cargar, setVistos]
  )

  useEffect(() => {
    let vivo = true
    cargar().then((d) => {
      if (!vivo || !d || probado.current || !d.meta.configurado) return
      const leido = d.meta.leido_at ? Date.parse(d.meta.leido_at) : 0
      if (Date.now() - leido < VIEJO_MS) return
      probado.current = true
      leer(true)
    })
    return () => {
      vivo = false
    }
    // `leer` cambia con `cargar`: con uno basta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargar])
  useEffect(() => {
    cargarAMano()
  }, [cargarAMano])

  const alCambiar = () => {
    setVistos({})
    cargar()
    cargarAMano()
  }
  async function guardar(d: CampanaNueva, id: number | null) {
    const r = id === null ? await crearCampana(org?.id, d, token as string) : await cambiarCampana(org?.id, id, d, token as string)
    if (!r.ok) {
      toast.error(r.error || 'No se ha podido guardar')
      return false
    }
    toast.success(id === null ? 'Campaña apuntada' : 'Guardado')
    setNueva(null)
    setEditando(null)
    alCambiar()
    return true
  }
  async function quitar(c: Campana) {
    if (c.id === null || !(await confirmar(`¿Borrar la campaña «${c.nombre}»? La gente que trajo no se toca.`))) return
    const r = await borrarCampana(org?.id, c.id, token as string)
    if (!r.ok) return toast.error(r.error || 'No se ha podido borrar')
    alCambiar()
  }
  async function contarAntes(todo: boolean) {
    const a = vistos[periodo]?.antes
    if (
      todo &&
      !(await confirmar(
        `¿Contar también los ${eur(a?.cents)} que Meta gastó antes? Saldrán en KPIs y en Gastos. Si ya los tenías apuntados a mano en Gastos, bórralos allí para que no cuenten dos veces.`
      ))
    )
      return
    try {
      await contarLoDeAntes(org.id, todo, token as string)
      alCambiar()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    }
  }

  const d = vistos[periodo]
  const aMano = (datos?.campanas || []).filter((c) => c.id !== null)
  const m = d?.meta
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto">
          <Segmentado opciones={PERIODOS} valor={periodo} onChange={setPeriodo} />
        </div>
        {m?.configurado ? (
          <p className="flex items-center gap-3 text-[13px] text-[#2b3157]">
            {leyendo ? 'Leyendo Meta…' : m.leido_at ? `Meta, leído ${haceCuanto(m.leido_at)}` : 'Meta aún no se ha leído'}
            {leyendo ? null : (
              <button type="button" onClick={() => leer()} className={ENLACE}>
                Leer ahora
              </button>
            )}
          </p>
        ) : null}
      </div>

      {m && !m.configurado ? (
        <div className={`${TARJETA} flex flex-wrap items-center justify-between gap-3 px-5 py-4`}>
          <p className="text-[14px] text-[#2b3157]">Lo gastado en Meta se puede leer solo. Falta una clave en Railway.</p>
          <button type="button" onClick={() => setConectar(true)} className={BOTON}>
            Cómo ponerla
          </button>
        </div>
      ) : null}
      {m?.configurado && m.error && !leyendo ? (
        <div className={`${TARJETA} px-5 py-4 text-[14px] text-[#2b3157]`}>
          <p>
            <b className="font-semibold text-[#c8322b]">Meta no deja leer el gasto.</b> Lo que dice: {m.error}
          </p>
        </div>
      ) : null}

      {!d ? (
        error ? (
          <p className="text-[14px] text-[#c8322b]">{error}</p>
        ) : (
          <div data-cargando className="flex justify-center py-20">
            <Loader2 className="animate-spin text-gray-400" size={26} />
          </div>
        )
      ) : (
        <>
          <Tira>
            <Cifra rotulo="Gastado en anuncios" valor={eur(d.total.publicidad_cents)} nota={d.total.contenido_cents ? `Y ${eur(d.total.contenido_cents)} en vídeos y contenido` : d.total.leads ? `${eur(d.total.por_lead_cents)} por lead` : undefined} />
            <Cifra rotulo="Vendido por anuncios" valor={eur(d.total.vendido_cents)} nota={d.total.compran === 1 ? '1 venta' : `${d.total.compran} ventas`} />
            <Cifra
              rotulo="ROAS"
              valor={veces(d.total.roas)}
              color={d.total.roas !== null && d.roas_minimo && d.total.roas < d.roas_minimo ? ROJO : undefined}
              nota={d.roas_minimo ? `Euros vendidos por cada euro. Por debajo de ${veces(d.roas_minimo)} pierdes` : 'Euros vendidos por cada euro'}
            />
            <Cifra rotulo="CAC, traer a un alumno" valor={eur(d.total.cac_cents)} nota={d.total.cac_cents === null ? 'Sin ventas de anuncios en estas fechas' : 'Lo gastado entre los que compraron'} />
          </Tira>

          <p className="text-[14.5px] leading-relaxed text-[#2b3157]">
            {periodo === 'todo'
              ? 'Cada campaña entera, desde que empezó hasta hoy, y arriba la suma de todas.'
              : `Solo lo de ${periodo === '7' ? 'los últimos 7 días' : mes(d.desde)}, con todas las campañas juntas. Para ver una campaña entera, «Total de cada campaña».`}
          </p>
          {d.filas.length ? (
            <Tabla d={d} onAbrir={setAbierta} />
          ) : (
            <p className={`${TARJETA} px-5 py-8 text-[14px] text-[#2b3157]`}>En estas fechas no hay nada gastado ni nadie que haya venido por un anuncio.</p>
          )}
          <PorMeses m={d.meses} />
          {d.antes ? (
            <div className={`${TARJETA} flex flex-wrap items-center justify-between gap-3 px-5 py-4`}>
              <p className="min-w-0 flex-1 basis-[320px] text-[14px] leading-relaxed text-[#2b3157]">
                <b className="font-semibold text-[#0e1330]">En los KPIs y en Gastos aún no cuentan {eur(d.antes.cents)}</b> {mes(d.antes.desde) === mes(d.antes.hasta) ? `de ${mes(d.antes.desde)}` : `de ${mes(d.antes.desde)} a ${mes(d.antes.hasta)}`}, de antes de
                conectar Meta. Aquí sí salen.
              </p>
              <button type="button" onClick={() => contarAntes(true)} className={BOTON}>
                Contarlos también
              </button>
            </div>
          ) : null}
          {d.apuntado.some((g) => g.de_meta) && d.meta.leido_at ? (
            <p className="text-[13.5px] leading-relaxed text-[#9A5B00]">
              En Gastos tienes apuntado a mano{' '}
              {d.apuntado
                .filter((g) => g.de_meta)
                .map((g) => `«${g.concepto}» (${eur(g.importe_cents)})`)
                .join(', ')}
              . Aquí no se suma, porque Meta ya lo lee.
            </p>
          ) : null}
          <p className="text-[13px] leading-relaxed text-[#2b3157]">
            Lo gastado es lo que dice Meta, sin IVA. Las ventas son las de estas fechas, aunque la persona llegara antes. Quien pasó por dos campañas cuenta en las dos, y una sola vez en el total.
            {d.todo_contado ? (
              <>
                {' '}
                En los KPIs y en Gastos cuenta también lo de antes de conectar Meta.{' '}
                <button type="button" onClick={() => contarAntes(false)} className={ENLACE}>
                  Dejar de contarlo
                </button>
              </>
            ) : null}
          </p>
          {d.a_mano.length ? (
            <p className="text-[13.5px] leading-relaxed text-[#9A5B00]">
              Apuntaste a mano {d.a_mano.map((x) => `«${x}»`).join(', ')}. Si es una de las que ya lee Meta, bórrala abajo o contará dos veces.
            </p>
          ) : null}
        </>
      )}

      {datos ? (
        <Plegable titulo="Apuntar a mano y nombres de los anuncios" recordarComo="anuncios-a-mano" resumen="Para lo que no es de Meta">
          <div className="space-y-7 pt-2">
            <div>
              <p className="mb-3 text-[14px] font-semibold text-[#0e1330]">Apuntar una campaña que no es de Meta</p>
              <FormCampana key={JSON.stringify(nueva)} plataformas={datos.plataformas} inicial={nueva ?? undefined} onGuardar={(x) => guardar(x, null)} />
            </div>
            {aMano.length ? (
              <div>
                <p className="text-[14px] font-semibold text-[#0e1330]">Apuntadas a mano</p>
                <ul className="mt-1 divide-y divide-[#eef0f6]">
                  {aMano.map((c) => (
                    <li key={c.id} className="py-2.5">
                      {editando === c.id ? (
                        <FormCampana plataformas={datos.plataformas} inicial={{ ...c, gasto: c.gasto_cents / 100 }} onCancelar={() => setEditando(null)} onGuardar={(x) => guardar(x, c.id)} />
                      ) : (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-[#0e1330]">
                          <span className="min-w-0 flex-1 basis-[220px] truncate">
                            {c.nombre} <span className="font-mono text-[12.5px] text-[#4a5178]">{c.utm_campaign}</span>
                          </span>
                          <span className="tabular-nums">{c.de_meta ? 'Lo gastado lo lee Meta' : eur(c.gasto_cents)}</span>
                          <button type="button" onClick={() => setEditando(c.id)} className={ENLACE}>
                            Cambiar
                          </button>
                          <button type="button" onClick={() => quitar(c)} className="text-[13px] font-medium text-[#C8322B] hover:underline">
                            Borrar
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {datos.sin_apuntar.length ? (
              <div>
                <p className="text-[14px] font-semibold text-[#0e1330]">Enlaces con gente y sin campaña</p>
                <ul className="mt-1 divide-y divide-[#eef0f6]">
                  {datos.sin_apuntar.map((s) => (
                    <li key={s.utm_campaign} className="flex items-center gap-3 py-2 text-[13.5px] text-[#0e1330]">
                      <span className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{s.utm_campaign}</span>
                      <span className="tabular-nums">
                        {s.leads} {s.leads === 1 ? 'lead' : 'leads'}
                        {s.ventas ? `, ${s.ventas} ${s.ventas === 1 ? 'venta' : 'ventas'}` : ''}
                      </span>
                      <button type="button" onClick={() => setNueva({ utm_campaign: s.utm_campaign, nombre: s.utm_campaign })} className={ENLACE}>
                        Apuntar
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {datos.anuncios?.length ? (
              <div>
                <p className="text-[14px] font-semibold text-[#0e1330]">Nombres de tus anuncios</p>
                <p className="mt-0.5 text-[13px] text-[#2b3157]">Meta guarda el nombre que tenía el anuncio al publicarlo. Aquí le pones el que quieres ver en las fichas.</p>
                <ul className="divide-y divide-[#eef0f6]">
                  {datos.anuncios.map((a) => (
                    <FilaAnuncio key={`${a.meta}-${a.nombre}`} a={a} onGuardado={cargarAMano} />
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Plegable>
      ) : null}

      {abierta ? <FichaCliente email={abierta} onClose={() => setAbierta(null)} /> : null}
      {conectar ? <ConectarMeta onCerrar={() => setConectar(false)} /> : null}
    </div>
  )
}
