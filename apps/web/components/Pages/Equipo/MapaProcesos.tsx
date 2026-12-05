'use client'
/**
 * El mapa del manual (05/12/2026). Usuario: «un manual fácil de tragar, con
 * diseño de marca e ilustraciones, en mapa mental». En el centro el manual,
 * alrededor las áreas (con su icono y su color) y colgando de cada una sus
 * procesos. Al administrador le salen también los propuestos por escribir
 * (borde discontinuo): al tocarlos se crea el proceso con su nombre, su área
 * y la plantilla de las cinco preguntas. Lo escrito se abre al tocarlo.
 *
 * Ordenador: el manual en medio y las áreas a los dos lados, unidas con
 * curvas (un SVG encima que se mide con el DOM). Móvil: el manual arriba y
 * cada área debajo con sus procesos, sin curvas.
 * Lógica pura en lib/nawar/plantillaProceso.ts (con test).
 */
import React, {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  BookOpen,
  Briefcase,
  Coins,
  Folder,
  GraduationCap,
  Megaphone,
  Phone,
  Plus,
  Presentation,
  Users,
} from 'lucide-react'
import { POPPINS } from './estilo'
import {
  normal,
  ramasDelMapa,
  repartir,
  type DocMapa,
  type HojaMapa,
  type RamaMapa,
} from '@/lib/nawar/plantillaProceso'

const COLORES = [
  '#0b2da0',
  '#025dc7',
  '#6D28D9',
  '#0E7490',
  '#1D0084',
  '#3B6EF5',
  '#7C3AED',
  '#155E75',
]

function iconoDe(area: string) {
  const a = normal(area)
  if (/venta|llamad|closer|lead/.test(a)) return Phone
  if (/clase|profe|sala|spreek/.test(a)) return Presentation
  if (/alumn/.test(a)) return GraduationCap
  if (/diner|pago|cobro|factur|gasto/.test(a)) return Coins
  if (/market|conten|campa|redes|web/.test(a)) return Megaphone
  if (/formaci|curso|leccion/.test(a)) return BookOpen
  if (/equipo|operac/.test(a)) return Users
  if (/admin|gesti/.test(a)) return Briefcase
  return Folder
}

type Linea = { d: string; color: string; ancho: number; propuesta?: boolean }

function Hoja({
  h,
  color,
  lado,
  registrar,
  onAbrir,
  onCrear,
  area,
}: {
  h: HojaMapa
  color: string
  lado: 'izq' | 'der' | 'movil'
  registrar: (k: string) => (el: HTMLElement | null) => void
  onAbrir: (id: number) => void
  onCrear?: (titulo: string, area: string) => void
  area: string
}) {
  const alinear =
    lado === 'izq' ? 'justify-end text-right' : 'justify-start text-left'
  if (h.propuesto) {
    return (
      <button
        ref={registrar(h.clave)}
        type="button"
        onClick={() => onCrear?.(h.titulo, area)}
        disabled={!onCrear}
        title="Por escribir: tócalo para crearlo con la plantilla"
        className={`group inline-flex items-center gap-1.5 max-w-[250px] rounded-lg border border-dashed border-[#C9D1E4] bg-white/70 px-2.5 py-1.5 text-[12.5px] leading-snug text-[#6B7393] hover:text-[#0B1033] hover:border-[#8A93B5] ${alinear}`}
      >
        {lado !== 'izq' ? <Plus size={12} className="shrink-0" /> : null}
        <span>{h.titulo}</span>
        {h.primero ? (
          <span
            className="shrink-0 text-[11px] font-semibold"
            style={{ color }}
          >
            · empieza aquí
          </span>
        ) : null}
        {lado === 'izq' ? <Plus size={12} className="shrink-0" /> : null}
      </button>
    )
  }
  return (
    <button
      ref={registrar(h.clave)}
      type="button"
      onClick={() => h.id && onAbrir(h.id)}
      className={`inline-flex items-center gap-1.5 max-w-[250px] rounded-lg border bg-white px-2.5 py-1.5 text-[13px] font-medium leading-snug text-[#0B1033] hover:text-[#0b2da0] ${alinear}`}
      style={{ borderColor: `${color}55` }}
    >
      <span>{h.titulo}</span>
      {h.porLeer ? (
        <span
          className="shrink-0 w-2 h-2 rounded-full bg-[#0b2da0]"
          title="Por leer"
        />
      ) : null}
    </button>
  )
}

function NodoArea({
  r,
  color,
  registrar,
}: {
  r: RamaMapa
  color: string
  registrar: (k: string) => (el: HTMLElement | null) => void
}) {
  const Icono = iconoDe(r.area)
  return (
    <div
      ref={registrar(`a:${r.area}`)}
      className="shrink-0 w-[150px] rounded-xl bg-white border-2 px-3 py-2.5"
      style={{ borderColor: color }}
    >
      <div className="flex items-center gap-2">
        <Icono
          size={22}
          strokeWidth={1.8}
          style={{ color }}
          className="shrink-0"
        />
        <p
          className="text-[14.5px] font-bold leading-tight text-[#0B1033] min-w-0"
          style={POPPINS}
        >
          {r.area}
        </p>
      </div>
      <p className="mt-1 text-[11.5px] text-[#6B7393]">
        {r.escritos} {r.escritos === 1 ? 'escrito' : 'escritos'}
        {r.porEscribir ? ` · ${r.porEscribir} por escribir` : ''}
      </p>
    </div>
  )
}

export default function MapaProcesos({
  docs,
  conPropuestos,
  onAbrir,
  onCrear,
}: {
  docs: DocMapa[]
  conPropuestos: boolean
  onAbrir: (id: number) => void
  /** Solo el administrador crea procesos. */
  onCrear?: (titulo: string, area: string) => void
}) {
  const ramas = useMemo(
    () => ramasDelMapa(docs, conPropuestos),
    [docs, conPropuestos]
  )
  const { izquierda, derecha } = useMemo(() => repartir(ramas), [ramas])
  const colorDe = useCallback(
    (area: string) =>
      COLORES[
        Math.max(
          0,
          ramas.findIndex((r) => r.area === area)
        ) % COLORES.length
      ],
    [ramas]
  )
  const escritos = docs.length
  const porEscribir = ramas.reduce((n, r) => n + r.porEscribir, 0)

  const caja = useRef<HTMLDivElement | null>(null)
  const nodos = useRef(new Map<string, HTMLElement>())
  const registrar = useCallback(
    (k: string) => (el: HTMLElement | null) => {
      if (el) nodos.current.set(k, el)
      else nodos.current.delete(k)
    },
    []
  )
  const [lineas, setLineas] = useState<Linea[]>([])
  const [tam, setTam] = useState({ w: 0, h: 0 })

  const medir = useCallback(() => {
    const c = caja.current
    const centro = nodos.current.get('centro')
    if (!c || !centro || c.offsetParent === null) return
    const base = c.getBoundingClientRect()
    if (base.width < 900) {
      setLineas([])
      return
    }
    const rect = (el: HTMLElement) => {
      const r = el.getBoundingClientRect()
      return {
        l: r.left - base.left,
        r: r.right - base.left,
        y: r.top - base.top + r.height / 2,
      }
    }
    const curva = (x1: number, y1: number, x2: number, y2: number) => {
      const m = (x1 + x2) / 2
      return `M ${x1} ${y1} C ${m} ${y1}, ${m} ${y2}, ${x2} ${y2}`
    }
    const out: Linea[] = []
    const ce = rect(centro)
    const lado = (lista: RamaMapa[], izq: boolean) => {
      for (const r of lista) {
        const el = nodos.current.get(`a:${r.area}`)
        if (!el) continue
        const a = rect(el)
        const color = colorDe(r.area)
        out.push({
          d: izq ? curva(ce.l, ce.y, a.r, a.y) : curva(ce.r, ce.y, a.l, a.y),
          color,
          ancho: 2.5,
        })
        for (const h of r.hojas) {
          const he = nodos.current.get(h.clave)
          if (!he) continue
          const b = rect(he)
          out.push({
            d: izq ? curva(a.l, a.y, b.r, b.y) : curva(a.r, a.y, b.l, b.y),
            color,
            ancho: 1.5,
            propuesta: h.propuesto,
          })
        }
      }
    }
    lado(izquierda, true)
    lado(derecha, false)
    setTam({ w: base.width, h: base.height })
    setLineas(out)
  }, [izquierda, derecha, colorDe])

  useLayoutEffect(() => {
    medir()
    const c = caja.current
    if (!c || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => medir())
    ro.observe(c)
    return () => ro.disconnect()
  }, [medir])

  const columna = (lista: RamaMapa[], izq: boolean) => (
    <div className="flex flex-col justify-center gap-7 min-w-0">
      {lista.map((r) => {
        const color = colorDe(r.area)
        return (
          <div
            key={r.area}
            className={`flex items-center gap-10 ${izq ? 'flex-row-reverse' : ''}`}
          >
            <NodoArea r={r} color={color} registrar={registrar} />
            <div
              className={`flex flex-col gap-1.5 min-w-0 ${izq ? 'items-end' : 'items-start'}`}
            >
              {r.hojas.map((h) => (
                <Hoja
                  key={h.clave}
                  h={h}
                  color={color}
                  lado={izq ? 'izq' : 'der'}
                  registrar={registrar}
                  onAbrir={onAbrir}
                  onCrear={onCrear}
                  area={r.area}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )

  const centroNodo = (ref?: (el: HTMLElement | null) => void) => (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-2xl px-5 py-4 text-white text-center w-[200px]"
      style={{
        background:
          'radial-gradient(circle at 80% 0%, rgba(77,163,255,0.55), transparent 60%), linear-gradient(160deg, #0b2da0, #1D0084)',
      }}
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.10) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />
      <BookOpen size={26} strokeWidth={1.7} className="relative mx-auto" />
      <p
        className="relative mt-1.5 text-[17px] font-bold leading-tight"
        style={POPPINS}
      >
        Manual del equipo
      </p>
      <p className="relative mt-1 text-[12px] text-white/85">
        {escritos} {escritos === 1 ? 'proceso escrito' : 'procesos escritos'}
        {porEscribir ? (
          <>
            <br />
            {porEscribir} por escribir
          </>
        ) : null}
      </p>
    </div>
  )

  if (!ramas.length) {
    return (
      <p className="text-[14px] text-[#6B7393]">
        Aún no hay procesos para dibujar el mapa.
      </p>
    )
  }

  return (
    <div ref={caja} className="relative">
      {/* Ordenador: dos lados y curvas. */}
      <div className="hidden min-[900px]:grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-14 items-center py-4">
        {columna(izquierda, true)}
        {centroNodo(registrar('centro'))}
        {columna(derecha, false)}
      </div>
      {lineas.length ? (
        <svg
          className="hidden min-[900px]:block absolute inset-0 pointer-events-none"
          width={tam.w}
          height={tam.h}
          aria-hidden
        >
          {lineas.map((l, i) => (
            <path
              key={i}
              d={l.d}
              fill="none"
              stroke={l.color}
              strokeWidth={l.ancho}
              strokeOpacity={l.propuesta ? 0.25 : 0.55}
              strokeDasharray={l.propuesta ? '4 4' : undefined}
            />
          ))}
        </svg>
      ) : null}
      {/* Móvil: el manual arriba y las áreas debajo. */}
      <div className="min-[900px]:hidden">
        <div className="flex justify-center">{centroNodo()}</div>
        <div className="mt-5 space-y-5">
          {ramas.map((r) => {
            const color = colorDe(r.area)
            return (
              <div key={r.area}>
                <NodoArea r={r} color={color} registrar={() => () => {}} />
                <div
                  className="mt-2 ml-5 pl-4 border-l-2 flex flex-col items-start gap-1.5"
                  style={{ borderColor: `${color}55` }}
                >
                  {r.hojas.map((h) => (
                    <Hoja
                      key={h.clave}
                      h={h}
                      color={color}
                      lado="movil"
                      registrar={() => () => {}}
                      onAbrir={onAbrir}
                      onCrear={onCrear}
                      area={r.area}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
