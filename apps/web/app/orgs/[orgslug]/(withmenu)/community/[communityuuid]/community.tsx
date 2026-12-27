'use client'

import React from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { ArrowLeft, Image as ImageIcon, MoreHorizontal, Pin, Search, X } from 'lucide-react'
import { ChannelChat } from '@components/Objects/Communities/ChannelChat'
import ChannelPosts from '@components/Objects/Communities/ChannelPosts'
import Portada, { usePortada } from '@components/Pages/Espacios/Portada'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import ThreadPanel from '@components/Objects/Communities/ThreadPanel'
import PinnedFeed from '@components/Objects/Communities/PinnedFeed'
import { getUriWithOrg } from '@services/config/config'
import { Community } from '@services/communities/communities'
import { DiscussionWithAuthor } from '@services/communities/discussions'
import { splitChannelEmoji } from '@/lib/communities/channelEmoji'
import { IconoCanal } from '@components/Objects/Communities/IconoCanal'
import { esCanalDeInicio } from '@/lib/nawar/empiezaAqui'
import { useEsApp } from '@/lib/nawar/app'

interface CommunityClientProps {
  community: Community
  initialDiscussions: DiscussionWithAuthor[]
  orgslug: string
  org_id: number
  /** Un canal del chat del equipo (22/12/2026, /equipo/chat): el mismo chat
   *  dentro de su página, con la lista de canales al lado. */
  equipo?: { nombres: string[]; directo?: boolean; alEnviar?: () => void; icono?: React.ReactNode; menu?: React.ReactNode }
}

/**
 * La pantalla de un canal.
 *
 * Un canal puede ser de dos formas, y se elige al crearlo:
 *   chat  → conversación seguida. **La página ES el chat**: ocupa la pantalla
 *           entera, no se desplaza (solo la lista de mensajes), y el
 *           compositor vive abajo del todo. Nada de una tarjeta con bordes
 *           redondeados flotando en medio de una página que se desplaza.
 *   posts → tablón: título, cuerpo, fotos y comentarios. Ese sí es una página
 *           normal que se desplaza, porque es una lista de publicaciones.
 *
 * A la derecha hay un panel que enseña una cosa cada vez: los mensajes
 * fijados (por defecto) o el hilo que se acaba de abrir. Se cierra desde su
 * propia X y se vuelve a abrir desde el menú «…» de la cabecera; la
 * preferencia se recuerda en el navegador.
 */

const PINNED_PREF_KEY = 'nawar_channel_pinned_open'

const CommunityClient = ({ community, orgslug, equipo }: CommunityClientProps) => {
  const { text } = splitChannelEmoji(community.name)
  const isBoard = community.kind === 'posts'
  const enApp = useEsApp()
  // La portada de un canal de chat (27/12/2026, Victorias): solo si se ha puesto.
  const { isAdmin } = useAdminStatus() as any
  const tienePortada = !!usePortada(community.community_uuid, {}).imagen
  const [portadaAbierta, setPortadaAbierta] = React.useState(false)

  // En la app (19/12/2026, «sale doble»): el nombre del canal va arriba, en
  // la cabecera de la app, y la lupa y «⋯» se pasan a su lado derecho (en el
  // sitio de Mensajes y la campana). Así no hay una segunda cabecera debajo.
  // En un tablón no: ahí la portada lleva el título grande.
  const [hueco, setHueco] = React.useState<HTMLElement | null>(null)
  React.useEffect(() => {
    if (!enApp || isBoard) return
    const poner = (t: string) => {
      ;(window as any).__nawarTituloApp = t
      window.dispatchEvent(new Event('nawar-titulo-app'))
    }
    poner(text)
    let n = 0
    const buscar = () => {
      const el = document.getElementById('acciones-cabecera-app')
      if (el) setHueco(el)
      else if (n++ < 20) t = window.setTimeout(buscar, 100)
    }
    let t = window.setTimeout(buscar, 0)
    // Página blanca de arriba abajo, como un chat (sin la franja gris debajo
    // de la caja de escribir).
    document.documentElement.classList.add('pagina-blanca')
    return () => {
      window.clearTimeout(t)
      document.documentElement.classList.remove('pagina-blanca')
      setHueco(null)
      poner('')
    }
  }, [enApp, isBoard, text])

  // Qué enseña la columna derecha. El hilo manda sobre los fijados: si abres
  // uno, ocupa el panel; al cerrarlo vuelven los fijados si los tenías.
  const [threadUuid, setThreadUuid] = React.useState<string | null>(null)
  const [pinnedOpen, setPinnedOpen] = React.useState(!equipo)
  const [searching, setSearching] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)
  // Los fijados en el móvil van en su propio estado, y arrancan CERRADOS.
  // `pinnedOpen` vale `true` por defecto porque en el escritorio es una columna
  // al lado del chat, que no molesta; en el móvil sería una hoja tapando el
  // canal nada más entrar. Son dos cosas distintas aunque se llamen igual.
  const [fijadosMovil, setFijadosMovil] = React.useState(false)

  // ¿Estamos por debajo del corte `lg` de Tailwind (1024 px)? Hace falta para
  // que el menú diga "Ver" u "Ocultar" según lo que el alumno tenga DELANTE:
  // en el móvil la columna de la derecha no existe, así que mirar `pinnedOpen`
  // daba un "Ocultar los fijados" con los fijados sin aparecer por ningún lado.
  const [esMovil, setEsMovil] = React.useState(false)
  React.useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 1023px)')
    if (!mq) return
    const aplicar = () => setEsMovil(mq.matches)
    aplicar()
    mq.addEventListener?.('change', aplicar)
    return () => mq.removeEventListener?.('change', aplicar)
  }, [])

  // La preferencia del panel se recuerda: quien prefiere el chat a pantalla
  // completa no tiene que cerrarlo cada vez que entra.
  React.useEffect(() => {
    if (equipo) return
    try {
      const saved = localStorage.getItem(PINNED_PREF_KEY)
      if (saved !== null) setPinnedOpen(saved === '1')
    } catch {
      /* sin localStorage: se queda abierto, que es el valor por defecto */
    }
  }, [])

  const togglePinned = (open: boolean) => {
    setPinnedOpen(open)
    if (equipo) return
    try {
      localStorage.setItem(PINNED_PREF_KEY, open ? '1' : '0')
    } catch {
      /* da igual: solo se pierde la preferencia */
    }
  }

  // Cerrar el menú al pulsar fuera.
  React.useEffect(() => {
    if (!menuOpen) return
    const close = () => setMenuOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [menuOpen])

  const backLink = (
    <Link
      href={getUriWithOrg(orgslug, equipo ? '/equipo/chat?lista=1' : '/communities')}
      className="solo-web inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5A6480] hover:text-[#1D0084] transition-colors"
    >
      <ArrowLeft size={15} /> {equipo ? 'Chat del equipo' : 'Canales'}
    </Link>
  )

  const title = (
    <div className="flex items-center gap-2.5 min-w-0">
      <span className="w-8 h-8 flex items-center justify-center shrink-0">
        {equipo?.icono || <IconoCanal nombre={text} size={21} className="text-[#0b2da0]" />}
      </span>
      <div className="min-w-0">
        {/* En la app el nombre ya va en la barra de arriba, con la flecha. */}
        <h1 className="solo-web text-[17px] sm:text-[19px] font-bold text-gray-900 leading-tight truncate">
          {text}
        </h1>
        {community.description && (
          <p className="text-[12.5px] text-[#8A96AB] truncate">{community.description}</p>
        )}
      </div>
    </div>
  )

  /* ── Tablón: una página normal, que se desplaza como cualquier lista ── */
  if (isBoard) {
    return (
      // Mismo ancho y misma portada que Bienvenida y Recursos (08/11/2026: «que sean todos iguales»).
      <div className="max-w-[1040px] mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-5">
        <Portada
          clave={community.community_uuid}
          titulo={text}
          subtitulo={community.description || ''}
          etiqueta={esCanalDeInicio(community.name) ? 'Empieza aquí' : 'Comunidad'}
        />
        <ChannelPosts
          communityUuid={community.community_uuid}
          channelName={text}
          orgslug={orgslug}
        />
      </div>
    )
  }

  /* ── Chat: la página entera, sin desplazamiento ── */
  const sidePanelOpen = Boolean(threadUuid) || pinnedOpen

  const acciones = (
    <>
          <button
            type="button"
            onClick={() => setSearching((v) => !v)}
            aria-label="Buscar en el canal"
            title="Buscar en el canal"
            className={`shrink-0 inline-flex items-center justify-center w-9 h-9 transition-colors ${
              searching ? 'text-[#025dc7]' : 'text-[#4B5563] hover:text-[#025dc7]'
            }`}
          >
            <Search size={18} />
          </button>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setMenuOpen((v) => !v)
              }}
              aria-label="Opciones del canal"
              title="Opciones del canal"
              className={`inline-flex items-center justify-center w-9 h-9 transition-colors ${
                menuOpen ? 'text-[#025dc7]' : 'text-[#4B5563] hover:text-[#025dc7]'
              }`}
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-1 z-20 w-56 rounded-xl border border-[#E3E8EF] bg-white py-1 shadow-lg"
              >
                {/* Aquí había también "Buscar en el canal", y la lupa está
                    justo al lado: dos botones para lo mismo, uno de ellos
                    escondido bajo un menú. Fuera. El menú queda para lo que NO
                    tiene botón propio, que es esto. */}
                <button
                  type="button"
                  onClick={() => {
                    if (esMovil) {
                      setFijadosMovil((v) => !v)
                    } else {
                      togglePinned(!pinnedOpen)
                    }
                    setThreadUuid(null)
                    setMenuOpen(false)
                  }}
                  className="w-full text-left px-3.5 py-2 text-[13.5px] text-[#3F4A61] hover:bg-[#F0F5FF] hover:text-[#025dc7] transition-colors flex items-center gap-2.5"
                >
                  <Pin size={15} />
                  {(esMovil ? fijadosMovil : pinnedOpen) ? 'Ocultar los fijados' : 'Ver los fijados'}
                </button>
                {isAdmin && !equipo ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPortadaAbierta(true)
                      setMenuOpen(false)
                    }}
                    className="w-full text-left px-3.5 py-2 text-[13.5px] text-[#3F4A61] hover:text-[#025dc7] transition-colors flex items-center gap-2.5"
                  >
                    <ImageIcon size={15} />
                    {tienePortada ? 'Cambiar la portada' : 'Poner portada'}
                  </button>
                ) : null}
                {equipo?.menu}
              </div>
            )}
          </div>
    </>
  )

  return (
    <div className="h-[calc(100dvh-3.5rem)] flex flex-col overflow-hidden bg-white">
      {/* Cabecera del canal */}
      {hueco ? createPortal(<div className="flex items-center text-[#0B1033]">{acciones}</div>, hueco) : null}
      <header className={`shrink-0 border-b border-[#EEF3FB] px-4 sm:px-6 py-3 ${hueco ? 'hidden' : ''}`}>
        <div className={equipo ? 'mb-2 lg:hidden' : 'mb-2'}>{backLink}</div>
        <div className="flex items-center gap-3">
          {title}
          <div className="flex-1" />

          {hueco ? null : acciones}
        </div>
      </header>

      {/* Cuerpo: el chat y, si toca, el panel de la derecha */}
      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 flex flex-col">
          {equipo ? null : (
            <div className={`sin-teclado-app shrink-0 ${tienePortada ? 'px-4 pb-3 pt-4 sm:px-6' : ''}`}>
              <Portada
                enChat
                clave={community.community_uuid}
                titulo={text}
                subtitulo={community.description || ''}
                abierta={portadaAbierta}
                onCerrar={() => setPortadaAbierta(false)}
              />
            </div>
          )}
          <ChannelChat
            communityUuid={community.community_uuid}
            channelName={text}
            threadUuid={threadUuid}
            onOpenThread={setThreadUuid}
            searching={searching}
            onSearchingChange={setSearching}
            equipo={equipo}
          />
        </div>

        {/* Móvil: el hilo ocupa la pantalla, que no hay sitio para dos columnas */}
        {threadUuid && (
          <div
            className="hoja-app lg:hidden fixed inset-0 bg-white flex flex-col"
            style={{ zIndex: 'var(--z-modal-content, 220)' }}
          >
            <ThreadPanel
              communityUuid={community.community_uuid}
              parentUuid={threadUuid}
              onClose={() => setThreadUuid(null)}
            />
          </div>
        )}

        {/* Los fijados en el móvil. Hasta ahora NO SE VEÍAN: el panel de la
            derecha es `hidden lg:flex`, así que por debajo de 1024 px no se
            pintaba, y los mensajes que el equipo fija —los importantes— no
            llegaban a quien entra desde el teléfono, que son casi todos.
            Va como hoja a pantalla completa, igual que los hilos, y solo
            cuando se pide desde el menú: una barra permanente robaría alto en
            la pantalla donde menos sobra. */}
        {fijadosMovil && !threadUuid && (
          /* ⚠️ Por encima de la barra superior del móvil, que va en `--z-nav`
             (50). Con `z-30` la barra se pintaba ENCIMA de la cabecera de esta
             hoja y se comía el botón de cerrar: quedabas dentro de los fijados
             sin ninguna forma de salir. Le pasaba lo mismo al hilo. */
          <div
            className="hoja-app lg:hidden fixed inset-0 bg-white flex flex-col"
            style={{ zIndex: 'var(--z-modal-content, 220)' }}
          >
            <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-[#EEF3FB]">
              <div className="flex items-center gap-2">
                <Pin size={16} className="text-[#025dc7]" />
                <h2 className="text-[15px] font-bold text-gray-900">Fijados</h2>
              </div>
              <button
                type="button"
                onClick={() => setFijadosMovil(false)}
                aria-label="Cerrar los fijados"
                className="inline-flex items-center justify-center w-9 h-9 -mr-2 text-[#9CA3AF] hover:text-[#025dc7] transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">
              <PinnedFeed communityUuid={community.community_uuid} hideHeader />
            </div>
          </div>
        )}

        {sidePanelOpen && (
          <aside className="hidden lg:flex w-[340px] shrink-0 border-l border-[#EEF3FB] flex-col min-h-0">
            {threadUuid ? (
              <ThreadPanel
                communityUuid={community.community_uuid}
                parentUuid={threadUuid}
                onClose={() => setThreadUuid(null)}
              />
            ) : (
              <>
                <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-[#EEF3FB]">
                  <div className="flex items-center gap-2">
                    <Pin size={15} className="text-[#025dc7]" />
                    <h2 className="text-[14px] font-bold text-gray-900">Fijados</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePinned(false)}
                    aria-label="Ocultar los fijados"
                    title="Ocultar los fijados"
                    className="text-[#9CA3AF] hover:text-[#025dc7] transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <PinnedFeed communityUuid={community.community_uuid} hideHeader />
                </div>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}

export default CommunityClient
