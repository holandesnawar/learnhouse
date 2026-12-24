'use client';
import { use, useEffect, useLayoutEffect, useRef } from "react";
import '@styles/globals.css'
import Watermark from '@components/Objects/Watermark'
import { SessionGate } from '@components/Contexts/LHSessionContext'
import { OrgSidebar } from '@components/Objects/Menus/OrgSidebar'
import AmbitoRepaso from '@components/exercises-app/AmbitoRepaso'
import { useOrg } from '@components/Contexts/OrgContext'
import { OrgJoinBanner, OrgJoinBannerProvider } from '@components/Objects/Banners/OrgJoinBanner'
import { PodcastPlayerProvider } from '@components/Contexts/PodcastPlayerContext'
import dynamic from 'next/dynamic'
const PodcastPlayer = dynamic(() => import('@components/Objects/Podcasts/PodcastPlayer'), { ssr: false })
import Image from 'next/image'
import Link from 'next/link'
import { PageViewTracker } from '@components/Analytics/PageViewTracker'
import { usePathname } from 'next/navigation'
import { usePlan } from '@components/Hooks/usePlan'
import { getGoogleFontUrl, DEFAULT_FONT } from '@/lib/fonts'
import { useEspacio } from '@/lib/nawar/espacioStore'
import { PantallaPausa, useAcceso } from '@components/Pages/Acceso/AccesoPausa'
import { PantallaFormacionPausada } from '@components/Pages/Acceso/FormacionPausada'
import { rutaDeClaseEnDirecto, rutaEnPausa } from '@services/student/acceso'

/** useLayoutEffect en el navegador; en el servidor no existe y avisaría. */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

// Helper to convert hex to rgba
const hexToRgba = (hex: string, alpha: number): string => {
  if (!hex || hex.length < 7) return 'transparent'
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function OrgFooter() {
  const org = useOrg() as any
  const footerText = org?.config?.config?.customization?.general?.footer_text || org?.config?.config?.general?.footer_text || ''
  const plan = usePlan()
  const watermarkConfig = org?.config?.config?.customization?.general?.watermark ?? org?.config?.config?.general?.watermark
  const isFree = plan === 'free'
  // White-label Holandés Nawar: nunca mostramos la marca de LearnHouse.
  const showWatermark = false && (isFree || watermarkConfig !== false)

  return (
    <footer className="w-full py-8 mt-12">
      <div className="flex flex-col items-center justify-center space-y-4">
        {footerText && <p className="text-sm text-gray-500">{footerText}</p>}
        {showWatermark && (
          <Link href="https://learnhouse.app" target="_blank" rel="noopener noreferrer">
            <Image
              src="/lrn.svg"
              alt="LearnHouse"
              width={24}
              height={24}
              style={{ height: 'auto' }}
              className="opacity-15 hover:opacity-40 transition-opacity duration-300 cursor-pointer"
            />
          </Link>
        )}
      </div>
    </footer>
  )
}

function LayoutContent({ children, orgslug }: { children: React.ReactNode; orgslug: string }) {
  const org = useOrg() as any
  const primaryColor = org?.config?.config?.customization?.general?.color || org?.config?.config?.general?.color || ''
  const customFont = org?.config?.config?.customization?.general?.font || org?.config?.config?.general?.font || ''
  const pathname = usePathname()
  // En la app, cada página nueva entra con un fundido corto (como al pasar de
  // pantalla en el iPhone). Solo opacidad: un desplazamiento crearía un marco
  // nuevo para lo que va fijo dentro de la página.
  const entrada = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = entrada.current
    if (!el || !document.documentElement.classList.contains('en-app')) return
    el.classList.remove('entrada-pagina-app')
    void el.offsetWidth
    el.classList.add('entrada-pagina-app')
  }, [pathname])

  // Inject Google Font stylesheet into document head
  useEffect(() => {
    if (!customFont || customFont === DEFAULT_FONT) return

    const fontId = `gfont-${customFont.replace(/\s/g, '-')}`
    if (document.getElementById(fontId)) return

    // Add preconnect hints
    const preconnect1 = document.createElement('link')
    preconnect1.rel = 'preconnect'
    preconnect1.href = 'https://fonts.googleapis.com'
    document.head.appendChild(preconnect1)

    const preconnect2 = document.createElement('link')
    preconnect2.rel = 'preconnect'
    preconnect2.href = 'https://fonts.gstatic.com'
    preconnect2.crossOrigin = 'anonymous'
    document.head.appendChild(preconnect2)

    // Add font stylesheet
    const link = document.createElement('link')
    link.id = fontId
    link.rel = 'stylesheet'
    link.href = getGoogleFontUrl(customFont)
    document.head.appendChild(link)

    return () => {
      document.head.removeChild(preconnect1)
      document.head.removeChild(preconnect2)
      const existing = document.getElementById(fontId)
      if (existing) document.head.removeChild(existing)
    }
  }, [customFont])

  const pathParts = pathname?.split('/').filter(Boolean) || []

  // Pages that use a full-bleed layout (no footer/watermark)
  // 'mensajes' va aquí porque la página ES el chat: ocupa la pantalla entera
  // y no se desplaza. Un pie de página debajo la haría scrollear entera.
  const noFooterPaths = ['copilot', 'community', 'mensajes']
  // El chat del equipo (22/12/2026, /equipo/chat), igual que Mensajes.
  const isFullBleedPage = noFooterPaths.some((p) => pathParts.includes(p)) || (pathParts.includes('equipo') && pathParts.includes('chat'))

  // Inside a lesson (course player) → focus mode: hide the platform sidebar,
  // footer and watermark so the lesson + its own "Contenido del curso" panel
  // get the whole screen (Thinkific-style). Leaving the lesson restores the
  // normal chrome.
  const enLeccion =
    pathParts.includes('course') && pathParts.includes('activity')

  // La regla de los plazos sin pagar (pausa.py): con el acceso en pausa, la
  // formación y las clases enseñan la pantalla de pausa. Solo se pregunta en
  // esas rutas, y con la regla apagada el servidor contesta siempre «no».
  const enRutaDePausa = rutaEnPausa(pathParts)
  // La pausa de la formación (03/12/2026, pausa_formacion.py): con ella
  // activa, las clases en directo enseñan el aviso con el WhatsApp.
  const enClaseEnDirecto = rutaDeClaseEnDirecto(pathParts, org?.config?.config)
  const acceso = useAcceso(enRutaDePausa || enClaseEnDirecto)
  const enPausa = enRutaDePausa && !!acceso?.pausado
  const formacionPausada = !enPausa && enClaseEnDirecto && acceso?.formacion_pausa?.estado === 'activa'
  // El Panel (24/12/2026) va sobre blanco, igual en /equipo que en /dash.
  const { activo: conEspacios, espacio } = useEspacio()
  const enPanel = conEspacios && espacio === 'trabajo'
  const isLessonPage = enLeccion && !enPausa && !formacionPausada

  // El ancho reservado para la barra del curso se fija AQUÍ, en cuanto se sabe
  // que estamos en una lección, sin esperar a que cargue la lección y monte su
  // barra. Si no, el hueco empezaba en 340 px y se animaba hasta 0 al llegar
  // la barra ya plegada: ese era el tirón al pasar a la lección siguiente.
  useIsoLayoutEffect(() => {
    if (typeof window === 'undefined') return
    const root = document.documentElement
    if (!isLessonPage) {
      root.style.removeProperty('--course-sidebar-w')
      root.style.removeProperty('--course-focus-pad')
      return
    }
    let focus = false
    try {
      focus = localStorage.getItem('nawar_course_sidebar_collapsed') === '1'
    } catch {
      /* localStorage no disponible */
    }
    root.style.setProperty('--course-sidebar-w', focus ? '0px' : '340px')
    root.style.setProperty('--course-focus-pad', focus ? '38px' : '0px')
  }, [isLessonPage])

  return (
    <div
      data-platform-bg
      className="min-h-[100dvh]"
      style={{
        backgroundColor: enPanel ? '#FFFFFF' : '#F5F7FB',
        ...(customFont ? { fontFamily: `'${customFont}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")` } : {}),
      }}
    >
      <PageViewTracker />
      <OrgJoinBanner />
      <div className={`flex min-h-[100dvh] ${isLessonPage ? '' : 'pt-14 contenido-app'}`}>
        {!isLessonPage && <OrgSidebar orgslug={orgslug} />}
        <div className={`flex flex-1 min-w-0 flex-col ${isLessonPage ? 'lg:pl-[var(--course-sidebar-w,340px)] transition-[padding] duration-200' : ''}`}>
          {/* Las pestañas del Panel (24/12/2026): las pinta OrgSidebar aquí. */}
          <div id="tira-panel" />
          <div ref={entrada} className="flex-1 relative" style={{ zIndex: 'var(--z-content)' }}>
            {enPausa && acceso ? (
              <PantallaPausa acceso={acceso} orgslug={orgslug} />
            ) : formacionPausada && acceso?.formacion_pausa ? (
              <PantallaFormacionPausada pausa={acceso.formacion_pausa} orgslug={orgslug} />
            ) : (
              children
            )}
          </div>
          {!isFullBleedPage && !isLessonPage && <OrgFooter />}
          {!isFullBleedPage && !isLessonPage && <Watermark />}
        </div>
      </div>
      {/* Widget flotante "Primeros pasos" del alumno (se auto-oculta en lecciones,
          sin sesión, o cuando se completan todos los pasos). */}
      <AmbitoRepaso />
            {/* Rediseño (diseno): los primeros pasos viven en «Empieza aquí» → Bienvenida. */}
    </div>
  )
}

export default function RootLayout(
  props: {
    children: React.ReactNode
    params: Promise<any>
  }
) {
  const params = use(props.params);

  const {
    children
  } = props;

  return (
    <>
      <SessionGate>
      <OrgJoinBannerProvider>
        <PodcastPlayerProvider>
          <LayoutContent orgslug={params?.orgslug}>
            {children}
          </LayoutContent>
          <PodcastPlayer />
        </PodcastPlayerProvider>
      </OrgJoinBannerProvider>
      </SessionGate>
    </>
  )
}
