'use client'
/**
 * KPIs, el cuadro nuevo (28/12/2026). Usuario: «me falta más claridad en números,
 * mejores métricas, que vaya más fluido, automatizado». Solo administradores.
 *
 * Todo sale del servidor (apps/api/src/services/stats/cuadro.py): aquí no se
 * calcula nada, solo se pinta. El embudo va por personas y cada columna suma la de
 * antes. Lo de antes de esta página (visitas de la web, día a día, por closer) sigue
 * debajo, en «Más detalle» (`KpisPanel`).
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Loader2, SlidersHorizontal } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { getCuadro, leerMeta, type Cuadro, type PeriodoKpis } from '@services/stats/cuadro'
import { useRecordado } from '@/lib/nawar/recordado'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import KpisAjustes, { ConectarMeta } from './KpisAjustes'
import { BOTON, Cambio, Cifra, ENLACE, EnlaceSeccion, ROJO, Seccion, Segmentado, TABLA, TD, TD_NUM, TH, TH_NUM, Tira } from './ui'

const PERIODOS: { id: PeriodoKpis; label: string }[] = [
  { id: '7', label: '7 días' },
  { id: 'mes', label: 'Este mes' },
  { id: 'mes-pasado', label: 'Mes pasado' },
  { id: '90', label: '90 días' },
  { id: 'todo', label: 'Desde el inicio' },
]
const AZUL = '#1546d6'
const BANDA = '#dfe7ff'
const SALE = '#e9ecf4'
const TONO = { rojo: '#c8322b', ambar: '#c28a1a', gris: '#8e96b4' }

const eur = (c: number | null | undefined) => (c === null || c === undefined ? '—' : `${Math.round(c / 100).toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)} €`)
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v)} %`)
const veces = (v: number | null) => (v === null ? '—' : v.toLocaleString('es-ES', { maximumFractionDigits: 1 }))

type Sale = { n: number; que: string; tono: keyof typeof TONO }

/** De la agenda a la venta: cada paso con lo que sigue y lo que se queda. */
function Embudo({ d }: { d: Cuadro }) {
  const e = d.embudo
  const uno = (n: number, a: string, b: string) => (n === 1 ? a : b)
  const pasos: { titulo: string; n: number; nota: string; salen: Sale[] }[] = [
    {
      titulo: 'Agendaron',
      n: e.agendaron,
      nota: '',
      salen: [
        { n: e.no_vino, que: uno(e.no_vino, 'no se presentó', 'no se presentaron'), tono: 'rojo' },
        { n: e.cancelaron, que: uno(e.cancelaron, 'canceló', 'cancelaron'), tono: 'gris' },
        { n: e.sin_apuntar, que: 'sin apuntar qué pasó', tono: 'ambar' },
      ],
    },
    { titulo: 'Vinieron', n: e.vinieron, nota: `${pct(e.pct_vinieron)} de los que agendaron`, salen: [{ n: e.no_encajan, que: `no ${uno(e.no_encajan, 'encajaba', 'encajaban')}, sin oferta`, tono: 'gris' }] },
    {
      titulo: 'Recibieron oferta',
      n: e.oferta,
      nota: `${pct(e.pct_oferta)} de los que vinieron`,
      salen: [
        { n: e.dijo_que_si, que: uno(e.dijo_que_si, 'dijo que sí y no ha pagado', 'dijeron que sí y no han pagado'), tono: 'rojo' },
        { n: e.piensa, que: uno(e.piensa, 'lo está pensando', 'lo están pensando'), tono: 'ambar' },
        { n: e.mas_adelante, que: 'más adelante', tono: 'gris' },
      ],
    },
    { titulo: 'Compraron', n: e.compraron, nota: `${pct(e.pct_compraron)} de las ofertas`, salen: [] },
  ]
  const alto = (n: number) => (e.agendaron ? Math.max(n ? 4 : 0, Math.round((n / e.agendaron) * 150)) : 0)
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr_1fr_minmax(150px,0.62fr)] lg:gap-0">
      {pasos.map((p, i) => {
        const sigue = pasos[i + 1]
        const a = alto(p.n)
        const b = sigue ? Math.min(a, alto(sigue.n)) : 0
        return (
          <div key={p.titulo} className="min-w-0">
            <p className="text-[14px] text-[#3a4166]">{p.titulo}</p>
            <p className="mt-0.5 text-[28px] font-semibold leading-none tracking-[-0.025em] tabular-nums text-[#0e1330]">{p.n}</p>
            <p className="mt-1.5 h-[18px] text-[13px] text-[#4a5178]">{p.nota}</p>
            {/* En el móvil, una barra; en el ordenador, el río. */}
            <div className="mt-2 h-2 rounded-full bg-[#e9ecf4] lg:hidden">
              <div className="h-full rounded-full" style={{ width: `${e.agendaron ? (p.n / e.agendaron) * 100 : 0}%`, background: AZUL }} />
            </div>
            <div className="relative mt-3 hidden h-[150px] lg:block" aria-hidden>
              {sigue ? (
                <>
                  <span className="absolute left-0 right-0 top-0" style={{ height: b, background: BANDA }} />
                  {a - b > 3 ? <span className="absolute left-0 w-[34%] rounded-r-[18px]" style={{ top: b + 3, height: a - b - 3, background: SALE }} /> : null}
                </>
              ) : null}
              <span className="absolute left-0 top-0 w-2 rounded-full" style={{ height: a, background: AZUL }} />
            </div>
            <ul className="mt-3 space-y-1.5">
              {p.salen
                .filter((s) => s.n)
                .map((s) => (
                  <li key={s.que} className="flex items-baseline gap-2 pr-4 text-[13.5px] text-[#2b3157]">
                    <span className="h-2 w-2 shrink-0 translate-y-[-0.5px] rounded-full" style={{ background: TONO[s.tono] }} />
                    <span>
                      <b className="font-semibold tabular-nums text-[#0e1330]">{s.n}</b> {s.que}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

/** Del precio a lo que queda, en cascada. */
function UnaVenta({ d }: { d: Cuadro }) {
  const v = d.venta
  const filas = [
    { t: `IVA (${veces(v.iva_pct)} %)`, c: v.iva_cents },
    { t: `Comisión del closer (${veces(v.comision_pct)} %)`, c: v.comision_cents },
    { t: `Klarna, in3 o tarjeta (≈ ${veces(v.cobro_pct)} %)`, c: v.cobro_cents },
    { t: 'Lo que costó traerle (CAC)', c: v.cac_cents },
  ]
  let resto = v.precio_cents
  const ancho = (c: number) => `${Math.max(0, Math.min(100, (c / v.precio_cents) * 100))}%`
  const fila = (t: string, izq: number, c: number, color: string, texto: string, fuerte = false) => (
    <div key={t} className="grid grid-cols-[minmax(0,1fr)_64px] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[218px_minmax(0,1fr)_64px]">
      <span className={`text-[14px] text-[#0e1330] ${fuerte ? 'font-semibold' : ''}`}>{t}</span>
      <span className="relative order-3 col-span-2 h-4 sm:order-none sm:col-span-1">
        <span className="absolute inset-y-0 rounded-[4px]" style={{ left: ancho(izq), width: ancho(c), minWidth: c ? 3 : 0, background: color }} />
      </span>
      <span className="text-right text-[14px] font-semibold tabular-nums text-[#0e1330]">{texto}</span>
    </div>
  )
  return (
    <Seccion titulo={`Qué deja una venta de ${eur(v.precio_cents)}`}>
      <div className="space-y-3.5">
        {fila('Precio', 0, v.precio_cents, AZUL, eur(v.precio_cents), true)}
        {filas.map((f) => {
          resto -= f.c
          return fila(f.t, Math.max(0, resto), f.c, '#b9c3e2', f.c ? `−${eur(f.c)}` : '0 €')
        })}
        {fila('Te queda', 0, Math.max(0, v.queda_cents), v.queda_cents < 0 ? ROJO : '#0e8a4f', eur(v.queda_cents), true)}
      </div>
      <p className="border-t border-[#eef0f6] pt-3 text-[14px] leading-relaxed text-[#2b3157]">
        Las clases cuestan {eur(d.fijo.clases_cents)} al mes{d.fijo.programas_cents ? ` y los programas, ${eur(d.fijo.programas_cents)}` : ''}.{' '}
        {d.fijo.ventas ? (
          <>
            Se pagan con <b className="font-semibold text-[#0e1330]">{d.fijo.ventas === 1 ? '1 venta' : `${d.fijo.ventas} ventas`} al mes</b>; lo demás ya es ganancia.
          </>
        ) : (
          'Con lo que deja cada venta ahora no se pagan.'
        )}
      </p>
    </Seccion>
  )
}

const PALANCA: Record<string, { titulo: string; que: (a: number) => string }> = {
  asistencia: { titulo: 'Que vengan más a la llamada.', que: (a) => `Vienen ${a} de cada 100.` },
  oferta: { titulo: 'Que lleguen mejor filtrados.', que: (a) => `A ${a} de cada 100 que vienen se les puede ofrecer.` },
  cierre: { titulo: 'Cerrar más ofertas.', que: (a) => `Compran ${a} de cada 100 que la reciben.` },
}

function Palanca({ d }: { d: Cuadro }) {
  const p = d.palanca
  return (
    <Seccion titulo="Lo que más te subiría las ventas">
      <p className="text-[14.5px] leading-relaxed text-[#2b3157]">
        {!p ? (
          'Con más llamadas en estas fechas te lo digo: con pocas, un porcentaje engaña.'
        ) : p.clave === 'agendas' ? (
          <>
            <b className="font-semibold text-[#0e1330]">Más llamadas.</b> Vienen, encajan y compran bien: ahora toca traer más gente.
          </>
        ) : (
          <>
            <b className="font-semibold text-[#0e1330]">{PALANCA[p.clave].titulo}</b> {PALANCA[p.clave].que(p.ahora)} {p.ventas_al_mes >= 1 ? `Si llegas a ${p.meta}, son unas ${veces(p.ventas_al_mes)} ventas más al mes, unos ${eur(Math.round(p.cents / 10000) * 10000)}.` : `Lo bueno sería ${p.meta}.`}
          </>
        )}
      </p>
    </Seccion>
  )
}

function Falta({ d, onMeta, onLeer, leyendo }: { d: Cuadro; onMeta: (que: 'gasto' | 'ventas') => void; onLeer: () => void; leyendo: boolean }) {
  const f = d.falta
  const filas: { que: string; accion: React.ReactNode }[] = []
  if (f.sin_apuntar)
    filas.push({
      que: f.sin_apuntar === 1 ? '1 llamada sin apuntar qué pasó' : `${f.sin_apuntar} llamadas sin apuntar qué pasó`,
      accion: (
        <Link href="/dash/estadisticas?tab=llamadas" className={BOTON}>
          Apuntar
        </Link>
      ),
    })
  if (!d.meta.configurado)
    filas.push({
      que: 'El gasto de Meta aún no se lee solo',
      accion: (
        <button type="button" onClick={() => onMeta('gasto')} className={BOTON}>
          Conectar
        </button>
      ),
    })
  else if (d.meta.error)
    filas.push({
      que: `Meta no se ha podido leer: ${d.meta.error}`,
      accion: (
        <button type="button" onClick={onLeer} disabled={leyendo} className={BOTON}>
          Probar otra vez
        </button>
      ),
    })
  if (!d.meta.compras.configurado)
    filas.push({
      que: 'Meta aún no sabe quién compra',
      accion: (
        <button type="button" onClick={() => onMeta('ventas')} className={BOTON}>
          Conectar
        </button>
      ),
    })
  else if (d.meta.compras.error) filas.push({ que: `Meta no aceptó el aviso de una venta: ${d.meta.compras.error}`, accion: null })
  if (f.publicidad_doble)
    filas.push({
      que: 'Hay anuncios apuntados a mano además de lo que lee Meta: mira que no sean los mismos',
      accion: (
        <Link href="/dash/estadisticas?tab=gastos-mes" className={BOTON}>
          Ver gastos
        </Link>
      ),
    })
  if (f.calendly) filas.push({ que: `Calendly: ${f.calendly}`, accion: null })
  return (
    <Seccion titulo="Falta para que cuadre">
      {filas.length ? (
        <ul className="divide-y divide-[#eef0f6]">
          {filas.map((x) => (
            <li key={x.que} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
              <span className="text-[14px] leading-snug text-[#2b3157]">{x.que}</span>
              {x.accion}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[14px] text-[#2b3157]">Nada: está todo apuntado.</p>
      )}
      {d.meta.configurado && d.meta.leido_at && !d.meta.error ? (
        <p className="flex items-center justify-between gap-3 text-[13px] text-[#4a5178]">
          Meta, leído {haceCuanto(d.meta.leido_at)}
          <button type="button" onClick={onLeer} disabled={leyendo} className={ENLACE}>
            {leyendo ? 'Leyendo…' : 'Leer ahora'}
          </button>
        </p>
      ) : null}
      {d.meta.compras.configurado ? (
        <p className="text-[13px] text-[#4a5178]">
          Ventas avisadas a Meta: {d.meta.compras.avisadas} de {d.ventas}. De las demás no hay permiso de publicidad.
        </p>
      ) : null}
    </Seccion>
  )
}

function Canales({ d }: { d: Cuadro }) {
  const suma = (k: 'leads' | 'agendan' | 'vienen' | 'compran' | 'vendido_cents' | 'gastado_cents') => d.canales.reduce((t, c) => t + c[k], 0)
  const celda = (v: React.ReactNode, i: number) => (
    <td key={i} className={TD_NUM}>
      {v}
    </td>
  )
  return (
    <Seccion titulo="De dónde vienen" extra={<EnlaceSeccion href="/dash/estadisticas?tab=anuncios">Ver los anuncios por campaña</EnlaceSeccion>}>
      <div className="-mx-5 overflow-x-auto px-5">
        <table className={`${TABLA} min-w-[760px]`}>
          <thead>
            <tr>
              <th className={TH}>Canal</th>
              {['Gastado', 'Leads', 'Agendan', 'Vienen', 'Compran', 'Vendido', 'CAC', 'ROAS'].map((t) => (
                <th key={t} className={TH_NUM}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.canales.map((c) => (
              <tr key={c.canal}>
                <td className={TD}>{c.nombre}</td>
                {[c.gastado_cents ? eur(c.gastado_cents) : '—', c.leads, c.agendan, c.vienen, c.compran, eur(c.vendido_cents), eur(c.cac_cents), veces(c.roas)].map(celda)}
              </tr>
            ))}
            <tr className="font-semibold">
              <td className={TD}>Todo junto</td>
              {[eur(suma('gastado_cents')), suma('leads'), suma('agendan'), suma('vienen'), suma('compran'), eur(suma('vendido_cents')), eur(d.cac_cents), ''].map(celda)}
            </tr>
          </tbody>
        </table>
      </div>
    </Seccion>
  )
}

export default function KpisNuevos() {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token as string | undefined
  const [periodo, setPeriodo] = useState<PeriodoKpis>('mes')
  const [vistos, setVistos] = useRecordado<Partial<Record<PeriodoKpis, Cuadro>>>('cuadro-kpis', {})
  const [error, setError] = useState('')
  const [ajustes, setAjustes] = useState(false)
  const [conectar, setConectar] = useState<'' | 'gasto' | 'ventas'>('')
  const [leyendo, setLeyendo] = useState(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    setError('')
    try {
      const d = await getCuadro(org.id, periodo, token)
      setVistos((v) => ({ ...v, [periodo]: d }))
    } catch (e: any) {
      setError(e?.message || 'No se han podido leer los datos')
    }
  }, [org?.id, token, periodo, setVistos])
  useEffect(() => {
    cargar()
  }, [cargar])

  const leer = async () => {
    if (!org?.id || !token) return
    setLeyendo(true)
    try {
      await leerMeta(org.id, token)
      toast.success('Gasto de Meta leído')
    } catch (e: any) {
      toast.error(e?.message || 'Meta no contesta ahora')
    } finally {
      setLeyendo(false)
      cargar()
    }
  }

  const d = vistos[periodo]
  const arriba = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="max-w-full overflow-x-auto">
        <Segmentado opciones={PERIODOS} valor={periodo} onChange={setPeriodo} />
      </div>
      {d ? (
        <button type="button" onClick={() => setAjustes(true)} className={BOTON}>
          <SlidersHorizontal size={14} /> Objetivo y costes
        </button>
      ) : null}
    </div>
  )
  if (!d)
    return (
      <div className="space-y-5">
        {arriba}
        {error ? (
          <p className="text-[14px] text-[#c8322b]">{error}</p>
        ) : (
          <div data-cargando className="flex justify-center py-20">
            <Loader2 className="animate-spin text-gray-400" size={26} />
          </div>
        )}
      </div>
    )

  const mas = d.antes ? d.ventas - d.antes.ventas : 0
  const conQue = periodo === 'mes' ? 'que el mes pasado a estas alturas' : periodo === 'mes-pasado' ? 'que el mes anterior' : `que los ${periodo} días de antes`
  return (
    <div className="space-y-5">
      {arriba}
      <Tira>
        <Cifra
          rotulo="Ventas"
          valor={d.ventas}
          sufijo={d.objetivo ? `de ${d.objetivo}` : undefined}
          nota={d.antes ? <>{mas ? <Cambio sentido={mas}>{Math.abs(mas)}</Cambio> : 'Las mismas'} {mas ? (mas > 0 ? 'más ' : 'menos ') : ''}{conQue}</> : undefined}
        />
        <Cifra rotulo="Vendido" valor={eur(d.vendido_cents)} nota={`En estas fechas entraron ${eur(d.cobrado_cents)}`} />
        <Cifra rotulo="CAC, traer a un alumno" valor={eur(d.cac_cents)} nota={d.cac_anuncios_cents !== null ? `Con anuncios: ${eur(d.cac_anuncios_cents)}` : d.gasto.total_cents ? 'Aún sin ventas de anuncios' : 'Sin gasto apuntado'} />
        <Cifra
          rotulo="ROAS de anuncios"
          valor={veces(d.roas)}
          color={d.roas !== null && d.venta.roas_minimo && d.roas < d.venta.roas_minimo ? ROJO : undefined}
          nota={d.gasto.publicidad ? `${eur(d.gasto.publicidad)} gastados. Por debajo de ${veces(d.venta.roas_minimo)} pierdes` : 'Sin anuncios en estas fechas'}
        />
        <Cifra rotulo="Te queda por venta" valor={eur(d.venta.queda_cents)} nota={`El ${d.venta.queda_pct} % de los ${eur(d.venta.precio_cents)}`} />
      </Tira>
      <Seccion titulo="De la agenda a la venta">
        {d.embudo.agendaron ? <Embudo d={d} /> : <p className="text-[14px] text-[#2b3157]">Nadie tenía llamada en estas fechas.</p>}
        {d.embudo.por_venir || d.ventas_sin_llamada ? (
          <p className="border-t border-[#eef0f6] pt-3 text-[13.5px] text-[#4a5178]">
            {[
              d.embudo.por_venir ? (d.embudo.por_venir === 1 ? '1 persona más tiene la llamada por delante' : `${d.embudo.por_venir} personas más tienen la llamada por delante`) : '',
              d.ventas_sin_llamada ? (d.ventas_sin_llamada === 1 ? '1 venta de estas fechas no pasó por una llamada de estas fechas' : `${d.ventas_sin_llamada} ventas de estas fechas no pasaron por una llamada de estas fechas`) : '',
            ]
              .filter(Boolean)
              .join('. ')}
            .
          </p>
        ) : null}
      </Seccion>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <UnaVenta d={d} />
        <div className="space-y-5">
          <Palanca d={d} />
          <Falta d={d} onMeta={setConectar} onLeer={leer} leyendo={leyendo} />
        </div>
      </div>
      <Canales d={d} />
      {ajustes ? (
        <KpisAjustes
          d={d}
          onCerrar={() => setAjustes(false)}
          onGuardado={() => {
            setAjustes(false)
            setVistos({})
            cargar()
          }}
        />
      ) : null}
      {conectar ? <ConectarMeta que={conectar} onCerrar={() => setConectar('')} /> : null}
    </div>
  )
}
