'use client'
/**
 * El marco del Panel nuevo en el ordenador (28/12/2026, en pruebas: solo
 * administradores y la lista de pruebas). Las secciones arriba, con icono y
 * nombre; en el lateral, solo las páginas de la sección abierta. Dentro de un
 * cuaderno, del chat o de un tablero, el lateral es el de esa página
 * (`lib/nawar/lateral.ts`), con «‹ Equipo» para volver a las de la sección.
 * Qué hay en cada sección: `seccionesNuevas` en `lib/nawar/panel.ts`.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowSquareOut, CaretLeft, GearSix, SidebarSimple } from '@phosphor-icons/react'
import { type Donde, type SeccionId, type SeccionPanel } from '@/lib/nawar/panel'
import { ponerHuecoLateral, useTituloLateral } from '@/lib/nawar/lateral'
import { BuscadorPanel, ICONO_SECCION } from '@components/Objects/Menus/PanelPiezas'

const FONDO = 'linear-gradient(100deg, #160e70, #1d0084 45%, #2437b8)'

const Numero = ({ n, claro = false }: { n: number; claro?: boolean }) =>
  n ? (
    <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-bold flex items-center justify-center ${claro ? 'bg-[#8CC4FF] text-[#0a1656]' : 'bg-[#2a10a8] text-white'}`}>
      <i className="cifra-centrada">{n > 99 ? '99+' : n}</i>
    </span>
  ) : null

export function CabeceraPanel({
  secciones,
  actual,
  dir,
  logo,
  inicio,
  escuela,
  sinLeerChat,
  cerrada,
  onBarra,
  children,
}: {
  secciones: SeccionPanel[]
  actual: SeccionId | null
  dir: (href: string) => string
  logo: string
  inicio: string
  /** A dónde lleva «Escuela», y qué hacer al tocarlo. */
  escuela: { href: string; onClick: () => void; nuevos: number }
  sinLeerChat: number
  cerrada: boolean
  onBarra: () => void
  /** Mensajes, campana y la foto. */
  children: React.ReactNode
}) {
  const ajustes = secciones.find((s) => s.id === 'ajustes')
  return (
    <header className="cabecera-app hidden md:flex fixed top-0 inset-x-0 h-14 items-stretch pl-2 pr-4" style={{ background: FONDO, zIndex: 'var(--z-nav)' }}>
      <div className="flex items-center gap-1 shrink-0 pr-3 lg:pr-5">
        <button
          type="button"
          onClick={onBarra}
          aria-label={cerrada ? 'Enseñar el lateral' : 'Esconder el lateral'}
          title={cerrada ? 'Enseñar el lateral' : 'Esconder el lateral'}
          className="p-2 rounded-lg text-white/80 hover:text-white transition-colors"
        >
          <SidebarSimple size={20} />
        </button>
        <Link href={inicio} className="flex items-center h-[27px]">
          <img src={logo} alt="Holandés Nawar" className="h-full w-auto" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
        </Link>
      </div>
      <nav aria-label="Secciones" className="flex items-stretch min-w-0">
        {secciones
          .filter((s) => s.id !== 'ajustes')
          .map((s) => {
            const Icono = ICONO_SECCION[s.id]
            const on = s.id === actual
            return (
              <Link
                key={s.id}
                href={dir(s.paginas[0].href)}
                aria-current={on ? 'true' : undefined}
                className={`relative flex flex-col items-center justify-center gap-[3px] min-w-[62px] px-2 xl:px-3 text-[12px] leading-none transition-colors ${on ? 'font-semibold text-white' : 'font-medium text-white/85 hover:text-white'}`}
              >
                <span className="relative">
                  <Icono size={20} weight={on ? 'fill' : 'regular'} />
                  {s.id === 'equipo' && sinLeerChat ? <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#8CC4FF]" /> : null}
                </span>
                {s.label}
                {on ? <span aria-hidden className="absolute bottom-0 inset-x-2.5 h-[3px] rounded-t-full bg-[#8CC4FF]" /> : null}
              </Link>
            )
          })}
      </nav>
      <div className="flex-1 min-w-0 hidden lg:flex items-center justify-end pl-4 pr-2">
        <BuscadorPanel secciones={secciones} dir={dir} sobreAzul estrecho />
      </div>
      <div className="flex items-center gap-0.5 shrink-0 max-lg:ml-auto">
        <Link href={escuela.href} onClick={escuela.onClick} title="Ver la escuela como la ven los alumnos" className="h-9 px-2.5 mr-0.5 flex items-center gap-1.5 text-[13.5px] font-medium text-white/90 hover:text-white">
          Escuela <Numero n={escuela.nuevos} claro />
          <ArrowSquareOut size={15} />
        </Link>
        {ajustes ? (
          <Link href={dir(ajustes.paginas[0].href)} aria-label="Ajustes" title="Ajustes" aria-current={actual === 'ajustes' ? 'true' : undefined} className={`p-2 rounded-lg transition-colors ${actual === 'ajustes' ? 'text-white' : 'text-white/85 hover:text-white'}`}>
            <GearSix size={20} weight={actual === 'ajustes' ? 'fill' : 'regular'} />
          </Link>
        ) : null}
        {children}
      </div>
    </header>
  )
}

export function LateralPanel({
  seccion,
  donde,
  dir,
  avisos,
  onVolverAntes,
}: {
  seccion: SeccionPanel
  donde: Donde | null
  dir: (href: string) => string
  avisos: Record<string, number>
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
  // Una sola página: el lateral no diría nada (el Inicio de un profe).
  if (seccion.paginas.length === 1 && !titulo) return null
  return (
    <aside className="hidden md:flex flex-col w-[236px] shrink-0 sticky top-14 h-[calc(100dvh-3.5rem)] bg-[#FBFCFF] border-r border-[#E4E8F5]">
      {propio ? (
        <button type="button" onClick={() => setVerSeccion(true)} className="shrink-0 mx-2.5 mt-3 h-9 px-2.5 flex items-center gap-1.5 text-[14px] font-medium text-[#3B3A63] hover:text-[#2a10a8] transition-colors">
          <CaretLeft size={14} weight="bold" /> {seccion.label}
        </button>
      ) : (
        <nav aria-label={seccion.label} className="flex-1 min-h-0 overflow-y-auto px-2.5 pt-5 pb-3">
          <p className="px-3 pb-2.5 text-[16px] font-semibold text-[#120a4d]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
            {seccion.label}
          </p>
          {seccion.paginas.map((pg) => {
            const on = pg.id === pagina
            const n = avisos[pg.id] || 0
            const cls = `w-full flex items-center gap-2 min-h-[40px] px-3 rounded-[9px] text-left text-[14.5px] transition-colors ${on ? 'bg-[#E6EBFD] font-semibold text-[#2a10a8]' : 'font-medium text-[#2B2A55] hover:text-[#2a10a8]'}`
            const dentro = (
              <>
                <span className="flex-1 min-w-0 truncate">{pg.label}</span>
                <Numero n={n} />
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
        </nav>
      )}
      <div ref={setHueco} className={propio ? 'flex-1 min-h-0 overflow-y-auto' : 'hidden'} />
      {propio ? null : (
        <button type="button" onClick={onVolverAntes} className="shrink-0 mx-5 mb-4 text-left text-[13px] text-[#4B4A74] hover:text-[#2a10a8]">
          Volver a la barra de antes
        </button>
      )}
    </aside>
  )
}
