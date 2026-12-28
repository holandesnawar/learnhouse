'use client'
/**
 * El marco del Panel nuevo en el ordenador (28/12/2026, en pruebas: solo
 * administradores y la lista de pruebas). Dos diseños a la vez, para que el usuario
 * elija con sus datos (`lib/nawar/panelNuevo.ts`):
 *  - A, «barra alta»: las secciones en una barra azul de 84 px, de lado a lado.
 *  - B, «carril»: las secciones en una franja azul a la izquierda y arriba una
 *    barra blanca con el buscador.
 * El azul es el de la escuela (`FONDO_MARCA`), que es el que pidió. En los dos, el
 * lateral lleva TODAS las páginas de la sección, en grupos (`seccionesNuevas`).
 * Dentro de un cuaderno, del chat o de un tablero, el lateral es el de esa página
 * (`lib/nawar/lateral.ts`), con «‹ Equipo» para volver a las de la sección.
 * El alto de la barra es `--cab` (globals.css).
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowSquareOut, CaretLeft, CaretRight, SidebarSimple } from '@phosphor-icons/react'
import { type Donde, type PaginaPanel, type SeccionId, type SeccionPanel } from '@/lib/nawar/panel'
import { ponerHuecoLateral, useTituloLateral } from '@/lib/nawar/lateral'
import { FONDO_MARCA, POPPINS } from '@/lib/nawar/marca'
import { type Diseno } from '@/lib/nawar/panelNuevo'
import { BuscadorPanel, ICONO_PAGINA, ICONO_SECCION } from '@components/Objects/Menus/PanelPiezas'

/** El mismo azul, con la luz puesta para una barra ancha y baja o una alta y fina. */
const fondo = (luz: string): React.CSSProperties => ({
  ...FONDO_MARCA,
  backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px), ${luz}`,
  backgroundSize: '22px 22px, 100% 100%',
  backgroundPosition: '0 0, 0 0',
})
const FONDO_BARRA = fondo('radial-gradient(120% 260% at 46% 60%, #0757c4 0, #0a3bb0 38%, #0c1f97 72%, #12067f 100%)')
const FONDO_CARRIL = fondo('radial-gradient(300% 90% at 50% 46%, #0757c4 0, #0a3bb0 46%, #0c1f97 78%, #12067f 100%)')

const Numero = ({ n, claro = false }: { n: number; claro?: boolean }) =>
  n ? (
    <span className={`min-w-[19px] h-[19px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center ${claro ? 'bg-white text-[#0b2da0]' : 'bg-[#eaf0ff] text-[#1546d6]'}`}>
      <i className="cifra-centrada">{n > 99 ? '99+' : n}</i>
    </span>
  ) : null

type Marco = {
  secciones: SeccionPanel[]
  actual: SeccionId | null
  dir: (href: string) => string
  inicio: string
  sinLeerChat: number
}
type Cabecera = Marco & {
  logo: string
  /** A dónde lleva «Escuela», y qué hacer al tocarlo. */
  escuela: { href: string; onClick: () => void; nuevos: number }
  cerrada: boolean
  onBarra: () => void
  /** Mensajes, campana y la foto. */
  children: React.ReactNode
}

function BotonLateral({ cerrada, onBarra, className }: { cerrada: boolean; onBarra: () => void; className: string }) {
  const t = cerrada ? 'Enseñar el lateral' : 'Esconder el lateral'
  return (
    <button type="button" onClick={onBarra} aria-label={t} title={t} className={`p-2 rounded-lg transition-colors ${className}`}>
      <SidebarSimple size={20} />
    </button>
  )
}

function Secciones({ secciones, actual, dir, sinLeerChat, clase }: Omit<Marco, 'inicio'> & { clase: (on: boolean) => string }) {
  return (
    <>
      {secciones.map((s) => {
        const Icono = ICONO_SECCION[s.id]
        const on = s.id === actual
        return (
          <Link key={s.id} href={dir(s.paginas[0].href)} aria-current={on ? 'true' : undefined} className={`flex flex-col items-center justify-center gap-[5px] leading-none rounded-xl transition-colors ${clase(on)}`}>
            <span className="relative">
              <Icono size={24} weight={on ? 'fill' : 'regular'} />
              {s.id === 'equipo' && sinLeerChat ? <span className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-[#ff5b52] border-2 border-[#0a3bb0]" /> : null}
            </span>
            {s.label}
          </Link>
        )
      })}
    </>
  )
}

/** Diseño A: la barra alta azul. */
export function BarraAlta({ secciones, actual, dir, logo, inicio, escuela, sinLeerChat, cerrada, onBarra, children }: Cabecera) {
  return (
    <header className="cabecera-app hidden md:flex fixed top-0 inset-x-0 h-[var(--cab)] items-center pl-2.5 pr-5 text-white" style={{ ...FONDO_BARRA, zIndex: 'var(--z-nav)' }}>
      <div className="flex items-center gap-1 shrink-0 pr-3 xl:w-[232px]">
        <BotonLateral cerrada={cerrada} onBarra={onBarra} className="text-white/85 hover:text-white" />
        <Link href={inicio} className="flex items-center h-[30px] lg:h-[34px]">
          <img src={logo} alt="Holandés Nawar" className="h-full w-auto" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
        </Link>
      </div>
      <nav aria-label="Secciones" className="flex items-center gap-0.5 xl:gap-1 min-w-0">
        <Secciones
          secciones={secciones}
          actual={actual}
          dir={dir}
          sinLeerChat={sinLeerChat}
          clase={(on) => `h-[62px] min-w-[62px] xl:min-w-[80px] px-1.5 xl:px-2.5 text-[12px] xl:text-[13px] ${on ? 'bg-white font-semibold text-[#1d0084]' : 'font-medium text-white/90 hover:text-white'}`}
        />
      </nav>
      <div className="flex-1 min-w-0 hidden xl:flex justify-end pl-5 pr-3">
        <BuscadorPanel secciones={secciones} dir={dir} sobreAzul estrecho />
      </div>
      <div className="flex items-center gap-1 shrink-0 max-xl:ml-auto">
        <Link href={escuela.href} onClick={escuela.onClick} title="Ver la escuela como la ven los alumnos" className="h-9 px-2 flex items-center gap-1.5 text-[14px] font-medium text-white/95 hover:text-white">
          Escuela <Numero n={escuela.nuevos} claro />
          <ArrowSquareOut size={16} />
        </Link>
        {children}
      </div>
    </header>
  )
}

/** Diseño B: el carril azul de la izquierda. */
export function Carril({ secciones, actual, dir, inicio, sinLeerChat, n }: Marco & { n: string }) {
  const clase = (on: boolean) => `w-[76px] h-[62px] shrink-0 text-[12px] ${on ? 'bg-white/[0.18] font-semibold text-white' : 'font-medium text-white/90 hover:text-white'}`
  const pinta = (lista: SeccionPanel[]) => <Secciones secciones={lista} actual={actual} dir={dir} sinLeerChat={sinLeerChat} clase={clase} />
  return (
    <aside className="hidden md:flex flex-col items-center w-[92px] shrink-0 sticky top-0 -mt-[var(--cab)] h-[100dvh] py-3.5 gap-1 overflow-y-auto sin-barra text-white" style={FONDO_CARRIL}>
      <Link href={inicio} aria-label="Inicio del Panel" className="shrink-0 mb-3">
        <img src={n} alt="Holandés Nawar" className="h-10 w-auto" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
      </Link>
      <nav aria-label="Secciones" className="contents">
        {pinta(secciones.filter((s) => s.id !== 'ajustes'))}
        <span className="flex-1" />
        {pinta(secciones.filter((s) => s.id === 'ajustes'))}
      </nav>
    </aside>
  )
}

/** Diseño B: la barra blanca de arriba, a la derecha del lateral. */
export function BarraFina({ secciones, dir, escuela, cerrada, conLateral, onBarra, children }: Pick<Cabecera, 'secciones' | 'dir' | 'escuela' | 'cerrada' | 'onBarra' | 'children'> & { conLateral: boolean }) {
  return (
    <header className={`cabecera-app hidden md:flex fixed top-0 right-0 h-[var(--cab)] items-center gap-3 pr-5 bg-white border-b border-[#e3e6f0] ${conLateral ? 'left-[324px] pl-6' : 'left-[92px] pl-4'}`} style={{ zIndex: 'var(--z-nav)' }}>
      {cerrada ? <BotonLateral cerrada onBarra={onBarra} className="text-[#5a6184] hover:text-[#0e1330]" /> : null}
      <div className="flex-1 min-w-0">
        <BuscadorPanel secciones={secciones} dir={dir} />
      </div>
      <Link href={escuela.href} onClick={escuela.onClick} title="Ver la escuela como la ven los alumnos" className="h-[38px] px-3.5 shrink-0 flex items-center gap-2 rounded-[9px] border border-[#d5d9e8] text-[13.5px] font-semibold text-[#0e1330] hover:border-[#aeb5d0] transition-colors">
        Ver la escuela <Numero n={escuela.nuevos} />
        <ArrowSquareOut size={16} />
      </Link>
      <div className="flex items-center gap-1 shrink-0">{children}</div>
    </header>
  )
}

/** ¿Hay algo que poner al lado? Con una sola página, no (el Inicio de un profe). */
export function useConLateral(seccion: SeccionPanel, cerrada: boolean) {
  const titulo = useTituloLateral()
  return !cerrada && (seccion.paginas.length > 1 || !!titulo)
}

/** Las páginas en sus grupos, en el orden en que vienen. */
function enGrupos(paginas: PaginaPanel[]) {
  const grupos: { titulo: string; paginas: PaginaPanel[] }[] = []
  for (const pg of paginas) {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.titulo === (pg.grupo || '')) ultimo.paginas.push(pg)
    else grupos.push({ titulo: pg.grupo || '', paginas: [pg] })
  }
  return grupos
}

export function LateralPanel({
  seccion,
  donde,
  dir,
  avisos,
  diseno,
  onDiseno,
  onBarra,
  onVolverAntes,
}: {
  seccion: SeccionPanel
  donde: Donde | null
  dir: (href: string) => string
  avisos: Record<string, number>
  diseno: Diseno
  onDiseno: (d: Diseno) => void
  onBarra: () => void
  onVolverAntes: () => void
}) {
  const titulo = useTituloLateral()
  // «‹ Equipo» enseña las páginas de la sección sin salir de donde estás.
  const [verSeccion, setVerSeccion] = useState(false)
  const pagina = donde?.pagina.id
  // En el móvil este lateral no se ve: ahí cada página enseña su lista donde siempre.
  const [hueco, setHueco] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!hueco) return
    const mq = window.matchMedia('(min-width: 768px)')
    const poner = () => ponerHuecoLateral(mq.matches ? hueco : null)
    poner()
    mq.addEventListener('change', poner)
    return () => {
      mq.removeEventListener('change', poner)
      ponerHuecoLateral(null)
    }
  }, [hueco])
  useEffect(() => setVerSeccion(false), [pagina, titulo])
  const propio = !!titulo && !verSeccion
  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 sticky bg-white border-r border-[#e3e6f0] ${diseno === 'b' ? 'w-[232px] top-0 -mt-[var(--cab)] h-[100dvh]' : 'w-[240px] top-[var(--cab)] h-[calc(100dvh-var(--cab))]'}`}
    >
      {diseno === 'b' ? (
        <div className="shrink-0 h-[var(--cab)] flex items-center gap-1 pl-[22px] pr-2">
          <p className="flex-1 min-w-0 truncate text-[19px] font-semibold text-[#0e1330]" style={POPPINS}>
            {seccion.label}
          </p>
          <BotonLateral cerrada={false} onBarra={onBarra} className="text-[#7b83a8] hover:text-[#0e1330]" />
        </div>
      ) : null}
      {propio ? (
        <button type="button" onClick={() => setVerSeccion(true)} className={`shrink-0 mx-3 ${diseno === 'b' ? '' : 'mt-3'} h-9 px-2.5 flex items-center gap-1.5 text-[14px] font-medium text-[#2b3152] hover:text-[#1546d6] transition-colors`}>
          <CaretLeft size={14} weight="bold" /> {diseno === 'b' ? 'Todas las páginas' : seccion.label}
        </button>
      ) : (
        <nav aria-label={seccion.label} className={`flex-1 min-h-0 overflow-y-auto px-3 pb-3 ${diseno === 'b' ? 'pt-0.5' : 'pt-[18px]'}`}>
          {enGrupos(seccion.paginas).map((g, i) => (
            <div key={g.titulo || i} className="mb-[18px]">
              {g.titulo ? <p className="px-2.5 pb-1.5 text-[12px] font-semibold text-[#5a6184]">{g.titulo}</p> : null}
              {g.paginas.map((pg) => {
                const on = pg.id === pagina
                const Icono = ICONO_PAGINA[pg.id] || CaretRight
                const cls = `w-full flex items-center gap-[11px] h-9 px-2.5 rounded-lg text-left text-[14px] transition-colors ${on ? 'bg-[#eaf0ff] font-semibold text-[#1d0084]' : 'font-medium text-[#2b3152] hover:text-[#1546d6]'}`
                const dentro = (
                  <>
                    <Icono size={19} weight={on ? 'fill' : 'regular'} className={`shrink-0 ${on ? 'text-[#1546d6]' : 'text-[#7b83a8]'}`} />
                    <span className="flex-1 min-w-0 truncate">{pg.label}</span>
                    <Numero n={avisos[pg.id] || 0} />
                  </>
                )
                // La página abierta, si tiene su propio lateral: se vuelve a él.
                return on && titulo ? (
                  <button key={pg.id} type="button" aria-current="page" onClick={() => setVerSeccion(false)} className={cls}>
                    {dentro}
                  </button>
                ) : (
                  <Link key={pg.id} href={dir(pg.href)} aria-current={on ? 'page' : undefined} className={cls}>
                    {dentro}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>
      )}
      <div ref={setHueco} className={propio ? 'flex-1 min-h-0 overflow-y-auto' : 'hidden'} />
      {/* Mientras elige: los dos diseños, a un clic, y la barra de antes. */}
      <div className="shrink-0 px-[22px] py-3 border-t border-[#eef0f6]">
        <div className="flex items-center gap-2 text-[13px] text-[#5a6184]">
          Diseño
          <div className="flex p-[3px] rounded-lg bg-[#f0f2f9]">
            {(['a', 'b'] as Diseno[]).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === diseno}
                onClick={() => onDiseno(d)}
                className={`h-7 w-10 rounded-md text-center font-semibold transition-colors ${d === diseno ? 'bg-white text-[#0e1330] shadow-[0_1px_2px_rgba(20,25,70,0.14)]' : 'hover:text-[#0e1330]'}`}
              >
                {d.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <button type="button" onClick={onVolverAntes} className="mt-2 text-left text-[13px] text-[#5a6184] hover:text-[#1546d6]">
          Volver a la barra de antes
        </button>
      </div>
    </aside>
  )
}
