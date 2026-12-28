'use client'
/**
 * El marco del Panel nuevo en el ordenador (28/12/2026, en pruebas: solo
 * administradores y la lista de pruebas). Las secciones van en un carril azul a la
 * izquierda; al lado, un lateral blanco con TODAS las páginas de la sección, en
 * grupos (`seccionesNuevas`), y arriba una barra blanca con el buscador. El usuario
 * eligió este entre dos diseños.
 * El azul es el de la escuela (`FONDO_MARCA`), que es el que pidió.
 * Dentro de un cuaderno, del chat o de un tablero, el lateral es el de esa página
 * (`lib/nawar/lateral.ts`), con UN solo botón para volver.
 * El alto de la barra es `--cab`, el ancho del carril `--carril` y el del lateral, `--lat`
 * (globals.css).
 * Los enlaces no se precargan solos: ver `NavegarAlMomento`.
 */
import React, { useEffect, useLayoutEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowSquareOut, CaretLeft, CaretRight, SidebarSimple } from '@phosphor-icons/react'
import { type Donde, type PaginaPanel, type SeccionId, type SeccionPanel } from '@/lib/nawar/panel'
import { ponerHuecoLateral, useAtrasLateral, useTituloLateral } from '@/lib/nawar/lateral'
import { FONDO_MARCA, POPPINS } from '@/lib/nawar/marca'
import { BuscadorPanel, ICONO_PAGINA, ICONO_SECCION } from '@components/Objects/Menus/PanelPiezas'

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/** El mismo azul, con la luz puesta para una franja alta y fina. */
const FONDO_CARRIL: React.CSSProperties = {
  ...FONDO_MARCA,
  backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px), radial-gradient(300% 90% at 50% 46%, #0757c4 0, #0a3bb0 46%, #0c1f97 78%, #12067f 100%)`,
  backgroundSize: '22px 22px, 100% 100%',
  backgroundPosition: '0 0, 0 0',
}

const Numero = ({ n }: { n: number }) =>
  n ? (
    <span className="min-w-[19px] h-[19px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center bg-[#eaf0ff] text-[#1546d6]">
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
          <Link key={s.id} prefetch={false} href={dir(s.paginas[0].href)} aria-current={on ? 'true' : undefined} className={`flex flex-col items-center justify-center gap-[5px] leading-none rounded-xl transition-colors ${clase(on)}`}>
            <span className="relative">
              <Icono size={21} weight={on ? 'fill' : 'regular'} />
              {s.id === 'equipo' && sinLeerChat ? <span className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-[#ff5b52] border-2 border-[#0a3bb0]" /> : null}
            </span>
            {s.label}
          </Link>
        )
      })}
    </>
  )
}

/** El carril azul de la izquierda. */
export function Carril({ secciones, actual, dir, inicio, sinLeerChat, n }: Marco & { n: string }) {
  const clase = (on: boolean) => `w-[66px] h-[54px] shrink-0 text-[11px] ${on ? 'bg-white/[0.18] font-semibold text-white' : 'font-medium text-white/90 hover:text-white'}`
  const pinta = (lista: SeccionPanel[]) => <Secciones secciones={lista} actual={actual} dir={dir} sinLeerChat={sinLeerChat} clase={clase} />
  return (
    <aside className="hidden md:flex flex-col items-center w-[var(--carril)] shrink-0 sticky top-0 -mt-[var(--cab)] h-[100dvh] py-3.5 gap-1 overflow-y-auto sin-barra text-white" style={FONDO_CARRIL}>
      <Link prefetch={false} href={inicio} aria-label="Inicio del Panel" className="shrink-0 mb-3">
        <img src={n} alt="Holandés Nawar" className="h-[34px] w-auto" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
      </Link>
      <nav aria-label="Secciones" className="contents">
        {pinta(secciones.filter((s) => s.id !== 'ajustes'))}
        <span className="flex-1" />
        {pinta(secciones.filter((s) => s.id === 'ajustes'))}
      </nav>
    </aside>
  )
}

/** La barra blanca de arriba, a la derecha del lateral. */
export function BarraFina({ secciones, dir, escuela, cerrada, conLateral, onBarra, children }: Pick<Cabecera, 'secciones' | 'dir' | 'escuela' | 'cerrada' | 'onBarra' | 'children'> & { conLateral: boolean }) {
  return (
    <header className={`cabecera-app hidden md:flex fixed top-0 right-0 h-[var(--cab)] items-center gap-3 pr-5 bg-white border-b border-[#e3e6f0] ${conLateral ? 'left-[calc(var(--carril)+var(--lat))] pl-6' : 'left-[var(--carril)] pl-4'}`} style={{ zIndex: 'var(--z-nav)' }}>
      {cerrada ? <BotonLateral cerrada onBarra={onBarra} className="text-[#5a6184] hover:text-[#0e1330]" /> : null}
      <div className="flex-1 min-w-0">
        <BuscadorPanel secciones={secciones} dir={dir} />
      </div>
      <Link prefetch={false} href={escuela.href} onClick={escuela.onClick} title="Ver la escuela como la ven los alumnos" className="h-[38px] px-3.5 shrink-0 flex items-center gap-2 rounded-[9px] border border-[#d5d9e8] text-[13.5px] font-semibold text-[#0e1330] hover:border-[#aeb5d0] transition-colors">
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
  onBarra,
}: {
  seccion: SeccionPanel
  donde: Donde | null
  dir: (href: string) => string
  avisos: Record<string, number>
  onBarra: () => void
}) {
  const titulo = useTituloLateral()
  const atras = useAtrasLateral()
  // «‹ Todas las páginas» enseña las páginas de la sección sin salir de donde estás.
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
  // Una lista con títulos largos (los procesos) necesita algo más de ancho.
  useIsoLayoutEffect(() => {
    document.documentElement.classList.toggle('lateral-propio', propio)
    return () => document.documentElement.classList.remove('lateral-propio')
  }, [propio])
  return (
    <aside className="hidden md:flex flex-col shrink-0 sticky top-0 -mt-[var(--cab)] h-[100dvh] w-[var(--lat)] bg-white border-r border-[#e3e6f0]">
      <div className="shrink-0 h-[var(--cab)] flex items-center gap-1 pl-[18px] pr-1.5">
        <p className="flex-1 min-w-0 truncate text-[18px] font-semibold text-[#0e1330]" style={POPPINS}>
          {seccion.label}
        </p>
        <BotonLateral cerrada={false} onBarra={onBarra} className="text-[#7b83a8] hover:text-[#0e1330]" />
      </div>
      {propio ? (
        <button
          type="button"
          onClick={atras ? atras.volver : () => setVerSeccion(true)}
          className="shrink-0 mx-2 h-9 px-2.5 flex items-center gap-1.5 text-[14px] font-medium text-[#2b3152] hover:text-[#1546d6] transition-colors"
        >
          <CaretLeft size={14} weight="bold" /> {atras?.label || 'Todas las páginas'}
        </button>
      ) : (
        <nav aria-label={seccion.label} className="flex-1 min-h-0 overflow-y-auto px-2 pb-4 pt-0.5">
          {enGrupos(seccion.paginas).map((g, i) => (
            <div key={g.titulo || i} className="mb-[18px]">
              {g.titulo ? <p className="px-2.5 pb-1.5 text-[13px] font-semibold text-[#5a6184]">{g.titulo}</p> : null}
              {g.paginas.map((pg) => {
                const on = pg.id === pagina
                const Icono = ICONO_PAGINA[pg.id] || CaretRight
                const cls = `w-full flex items-center gap-2 h-9 pl-2.5 pr-1 rounded-lg text-left text-[14.5px] transition-colors ${on ? 'bg-[#eaf0ff] font-semibold text-[#1d0084]' : 'font-medium text-[#2b3152] hover:text-[#1546d6]'}`
                const dentro = (
                  <>
                    <Icono size={18} weight={on ? 'fill' : 'regular'} className={`shrink-0 ${on ? 'text-[#1546d6]' : 'text-[#7b83a8]'}`} />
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
                  <Link key={pg.id} prefetch={false} href={dir(pg.href)} aria-current={on ? 'page' : undefined} className={cls}>
                    {dentro}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>
      )}
      <div ref={setHueco} className={propio ? 'flex-1 min-h-0 overflow-y-auto' : 'hidden'} />
    </aside>
  )
}
