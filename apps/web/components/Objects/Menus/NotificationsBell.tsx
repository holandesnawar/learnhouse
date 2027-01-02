'use client'
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUriWithOrg } from '@services/config/config'
import {
  dismissNotification,
  getNotifications,
  markNotificationsSeen,
  type NotificationFeed,
} from '@services/communities/engagement'
import { msDeFecha } from '@/lib/nawar/haceCuanto'
import { Bell, AtSign, Pin, Megaphone, Unlock, Trash2, MessagesSquare, MessageCircle, UserCheck, Mic, ClipboardCheck, PhoneCall, Presentation, PlayCircle, BookOpenText, Award, Flag, ListChecks, Sparkles, LifeBuoy, Banknote } from 'lucide-react'
import { useEspacio } from '@/lib/nawar/espacioStore'
import { useLoNuevo, useNovedades } from '@services/novedades/novedades'
import { getUnreadMessages } from '@services/messages/direct'
import { ListaConversaciones, useConversaciones } from './MessagesBell'
import { BotonIcono, PanelDesplegable, Pestanas, iconoArriba, useDesplegable } from './Desplegable'

/**
 * Campana del alumno. Recoge lo que se puede perder si no entra ese día:
 * menciones en la comunidad, cuántos mensajes nuevos hay en cada canal, avisos
 * de la escuela y módulos que se le acaban de abrir.
 *
 * Nada de esto manda correo. Abrir la campana apaga el punto rojo, pero NO
 * marca los canales como leídos: el mensaje sigue sin leer hasta que entre.
 */

// `pinned` ya no lo manda el backend: los "Mensaje importante en …" se
// cambiaron por el recuento de mensajes nuevos de cada canal. Se deja la
// entrada por si queda alguno servido por una versión anterior mientras el
// despliegue termina — un aviso sin icono se vería roto.
const KIND_STYLE: Record<string, { icon: any; color: string }> = {
  mention: { icon: AtSign, color: 'text-[#0b2da0]' },
  channel: { icon: MessagesSquare, color: 'text-[#0b2da0]' },
  // «Ana ha comentado tu publicación» (16/11/2026).
  comment: { icon: MessageCircle, color: 'text-[#0b2da0]' },
  pinned: { icon: Pin, color: 'text-[#0b2da0]' },
  announcement: { icon: Megaphone, color: 'text-[#0b2da0]' },
  module: { icon: Unlock, color: 'text-emerald-500' },
  // Solo administradores: un alumno que ha pagado espera que se elija si va al
  // programa nuevo o a la beta (Tandas y grupos).
  decidir: { icon: UserCheck, color: 'text-[#0b2da0]' },
  // «Venta nueva · 797 €», solo administradores (02/01/2027).
  venta: { icon: Banknote, color: 'text-[#0b2da0]' },
  // Las tareas de las clases (28/10): al alumno, la presentación nueva de su
  // clase y su corrección; al equipo, lo que queda por corregir y los
  // check-in de la semana.
  semana: { icon: Presentation, color: 'text-[#0b2da0]' },
  // La grabación de su clase, ya subida (05/11).
  grabacion: { icon: PlayCircle, color: 'text-[#0b2da0]' },
  // «Avisar a la clase» desde una semana (06/11/2026).
  clase: { icon: Megaphone, color: 'text-[#0b2da0]' },
  // La insignia de un módulo superado (13/11/2026).
  insignia: { icon: Award, color: 'text-[#0b2da0]' },
  // Nivel nuevo de los puntos (29/11/2026, en pruebas).
  nivel: { icon: Award, color: 'text-[#0b2da0]' },
  // La lectura de la semana, en Recursos (12/11/2026).
  lectura: { icon: BookOpenText, color: 'text-[#0b2da0]' },
  tarea: { icon: Mic, color: 'text-emerald-500' },
  // El reto de la semana (23/12/2026): el nuevo, y lo que dice tu profe.
  reto: { icon: Mic, color: 'text-[#0b2da0]' },
  'reto-chat': { icon: MessageCircle, color: 'text-emerald-500' },
  corregir: { icon: ClipboardCheck, color: 'text-[#0b2da0]' },
  // «N avisos de fallos en ejercicios», a los administradores (23/11/2026).
  fallos: { icon: Flag, color: 'text-[#0b2da0]' },
  // Ayuda y soporte (14/12/2026): respuesta del equipo / solicitudes sin responder.
  soporte: { icon: LifeBuoy, color: 'text-[#0b2da0]' },
  // «Hoy te toca escribir a Ana y 2 más» (24/12/2026).
  'para-hoy': { icon: ClipboardCheck, color: 'text-[#0b2da0]' },
  checkin: { icon: PhoneCall, color: 'text-[#0b2da0]' },
  // «Te han asignado una tarea» de la sala de profes (03/12/2026).
  'tarea-equipo': { icon: ListChecks, color: 'text-[#0b2da0]' },
  // Tableros (11/12/2026): te mencionan en un comentario o te comparten uno.
  'tablero-mencion': { icon: AtSign, color: 'text-[#0b2da0]' },
  'tablero-compartido': { icon: ListChecks, color: 'text-[#0b2da0]' },
  proceso: { icon: ListChecks, color: 'text-[#0b2da0]' },
  // Novedades de la escuela (04/12/2026, en pruebas).
  novedad: { icon: Sparkles, color: 'text-[#0b2da0]' },
}

/**
 * Las pestañas de la campana para quien ve lo nuevo (04/12/2026, como en
 * Circle): Actividad (todo lo demás), Menciones, Mensajes (las
 * conversaciones) y Novedades (lo que la escuela cuenta como un post).
 */
type Pestana = 'actividad' | 'menciones' | 'mensajes' | 'novedades'
export function pestanaDe(kind: string): Exclude<Pestana, 'mensajes'> {
  if (kind === 'mention' || kind === 'tablero-mencion') return 'menciones'
  if (kind === 'novedad') return 'novedades'
  return 'actividad'
}

/** El aviso puede traer una ruta de la escuela o una dirección completa. */
function buildHref(orgslug: string, url: string): string {
  if (!url) return getUriWithOrg(orgslug, '/')
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return getUriWithOrg(orgslug, url.startsWith('/') ? url : `/${url}`)
}
export default function NotificationsBell(props: { orgslug: string; claro?: boolean }) {
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token as string | undefined
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  // Quitadas en esta pantalla: se ocultan sin esperar al servidor.
  const [hidden, setHidden] = useState<string[]>([])
  const boxRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // El panel se coloca a mano (position: fixed) en vez de colgar del botón:
  // la campana vive dentro de la barra lateral (256 px), así que un panel de
  // 340 px anclado a la derecha se salía de la pantalla por la izquierda.
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)

  const { data } = useQuery<NotificationFeed>({
    queryKey: ['community', 'notifications'],
    queryFn: () => getNotifications(accessToken),
    enabled: !!accessToken,
    staleTime: 20_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })

  // Con los dos espacios (22/12/2026), cada campana enseña lo de su espacio y
  // abrirla no apaga la del otro.
  const { dos: conEspacios, espacio } = useEspacio()
  const deAqui = (n: { trabajo?: boolean }) => !conEspacios || !!n.trabajo === (espacio === 'trabajo')
  const items = (data?.items || []).filter((n) => !hidden.includes(n.id) && deAqui(n))
  const nuevo = useLoNuevo()
  const [pestana, setPestana] = useState<Pestana>('actividad')
  const lista = nuevo ? items.filter((n) => pestanaDe(n.kind) === pestana) : items
  const nuevasDe = (p: Pestana) => items.filter((n) => n.is_new && pestanaDe(n.kind) === p).length
  const { data: sinLeerMensajes } = useQuery<number>({
    queryKey: ['messages', 'unread'],
    queryFn: () => getUnreadMessages(accessToken),
    enabled: !!accessToken && nuevo,
    staleTime: 20_000,
  })
  const { lista: listaNovedades } = useNovedades()
  const novedades = (listaNovedades?.novedades || []).filter((x) => x.publicada_at)
  const unseen = conEspacios ? items.filter((n) => n.is_new).length : data?.unseen || 0
  const d = useDesplegable({
    ancho: 400,
    alPasar: true,
    alAbrir: async () => {
      if (unseen > 0) {
        await markNotificationsSeen(accessToken, conEspacios ? espacio : undefined)
        queryClient.invalidateQueries({ queryKey: ['community', 'notifications'] })
      }
    },
  })
  const { data: hilos, isLoading: cargandoHilos } = useConversaciones(accessToken, nuevo && (open || d.abierto) && pestana === 'mensajes')

  /** Debajo de la campana, pegado a su derecha y siempre dentro de la pantalla. */
  const place = React.useCallback(() => {
    const btn = btnRef.current
    if (!btn) return
    const r = btn.getBoundingClientRect()
    const margin = 12
    const width = Math.min(360, window.innerWidth - margin * 2)
    const left = Math.min(
      Math.max(margin, r.right - width),
      window.innerWidth - width - margin
    )
    // El alto que se VE de verdad: en el iPhone, 100vh mide también lo que
    // tapa la barra de Safari y el final de la lista quedaba debajo de ella.
    const alto = window.visualViewport?.height || window.innerHeight
    setPos({ top: r.bottom + 8, left, width, maxHeight: Math.max(160, alto - (r.bottom + 8) - 16) })
  }, [])

  // Cerrar al pulsar fuera — en móvil el panel tapa media pantalla.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (boxRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false)
    }
    // Con el scroll de DENTRO del panel no hay que recolocarlo.
    const onMove = (e?: Event) => {
      if (e && panelRef.current && e.target instanceof Node && panelRef.current.contains(e.target)) return
      place()
    }
    // pointerdown y no mousedown: en el iPhone, tocar una zona que no es un
    // enlace ni un botón no dispara mousedown, y el panel no se cerraba.
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('resize', onMove)
    window.addEventListener('scroll', onMove, true)
    window.visualViewport?.addEventListener('resize', onMove)
    return () => {
      window.visualViewport?.removeEventListener('resize', onMove)
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('resize', onMove)
      window.removeEventListener('scroll', onMove, true)
    }
  }, [open, place])

  /** Quitar una: desaparece al instante y se guarda para que no vuelva. */
  const dismiss = async (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    e.stopPropagation()
    setHidden((cur) => [...cur, id])
    await dismissNotification(id, accessToken)
    queryClient.invalidateQueries({ queryKey: ['community', 'notifications'] })
  }

  const toggle = async () => {
    const next = !open
    if (next) place()
    setOpen(next)
    if (next && unseen > 0) {
      await markNotificationsSeen(accessToken, conEspacios ? espacio : undefined)
      queryClient.invalidateQueries({ queryKey: ['community', 'notifications'] })
    }
  }

  if (!accessToken) return null

  const cerrarTodo = () => {
    setOpen(false)
    d.cerrar()
  }
  const cuerpo = (
    <>
          {nuevo && pestana === 'novedades' ? (
        novedades.length ? (
          <ul className="py-1">
            {novedades.slice(0, 8).map((x) => (
              <li key={x.id}>
                <Link href={buildHref(props.orgslug, `/novedades/${x.id}`)} onClick={cerrarTodo} className="group/fila flex gap-3 px-5 py-3">
                  <span className="mt-0.5 w-6 flex justify-center shrink-0 text-[#0b2da0]">
                    <Sparkles size={19} strokeWidth={1.7} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13.5px] leading-snug transition-colors duration-100 group-hover/fila:text-[#0b2da0] ${x.leida ? 'font-medium text-[#3B4262]' : 'font-semibold text-[#0B1033]'}`}>{x.titulo}</span>
                    {x.resumen ? <span className="block mt-0.5 text-[13px] text-[#6B7393] leading-snug line-clamp-2">{x.resumen}</span> : null}
                    <span className="block mt-1 text-[12px] text-[#A3AAC2]">{formatWhen(x.publicada_at)}</span>
                  </span>
                  {!x.leida ? <span className="mt-2 w-2 h-2 rounded-full bg-[#0b2da0] shrink-0" aria-label="Sin leer" /> : null}
                </Link>
              </li>
            ))}
            <li className="px-5 py-3 border-t border-[#EEF1F7]">
              <Link href={buildHref(props.orgslug, '/novedades')} onClick={cerrarTodo} className="text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
                Ver todas las novedades
              </Link>
            </li>
          </ul>
        ) : (
          <div className="px-6 py-12 text-center">
            <p className="text-[15px] font-semibold text-[#0B1020]">Nada por aquí</p>
            <p className="mt-1 text-[13.5px] text-[#6B7280] leading-relaxed">Aquí te contamos lo nuevo de la escuela.</p>
          </div>
        )
      ) : nuevo && pestana === 'mensajes' ? (
        <ListaConversaciones orgslug={props.orgslug} hilos={hilos} cargando={cargandoHilos} onElegir={cerrarTodo} />
      ) : lista.length === 0 && nuevo ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-[#0B1020]">Nada por aquí</p>
          <p className="mt-1 text-[13.5px] text-[#6B7280] leading-relaxed">
            {pestana === 'menciones'
              ? 'Cuando alguien te mencione con @ en la comunidad, saldrá aquí.'
              : pestana === 'novedades'
                ? 'Aquí te contamos lo nuevo de la escuela.'
                : 'Aquí salen los comentarios, las clases, las correcciones y los avisos.'}
          </p>
        </div>
      ) : lista.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <p className="text-[13.5px] text-[#6B7393] leading-relaxed">
            Todavía no hay nada. Aquí te avisamos de mensajes nuevos, menciones, avisos de la escuela y módulos que se abren.
          </p>
        </div>
      ) : (
        <ul>
          {lista.map((n) => {
            const style = KIND_STYLE[n.kind] || KIND_STYLE.mention
            const Icon = style.icon
            return (
              <li key={n.id} className="group/notif relative border-b border-[#F3F6FC] last:border-0">
                {/* Papelera: quitar esta novedad de la lista */}
                <button
                  type="button"
                  onClick={(e) => dismiss(e, n.id)}
                  title="Quitar de las notificaciones"
                  aria-label="Quitar de las notificaciones"
                  className="absolute top-2 right-2 z-10 w-7 h-7 inline-flex items-center justify-center rounded-lg text-gray-300 hover:text-rose-500 transition-colors opacity-100 sm:opacity-0 sm:group-hover/notif:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
                <Link
                  href={buildHref(props.orgslug, n.url)}
                  onClick={cerrarTodo}
                  className={`group/fila flex gap-3 ${nuevo ? 'pl-5' : 'pl-4'} pr-10 py-3`}
                >
                  <span className="mt-0.5 w-6 flex justify-center shrink-0 text-[#6B7393]">
                    <Icon size={20} strokeWidth={1.7} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13.5px] leading-snug transition-colors duration-100 group-hover/fila:text-[#0b2da0] ${n.is_new ? 'font-semibold text-[#0B1033]' : 'font-medium text-[#3B4262]'}`}>
                      {n.title}
                    </span>
                    {n.excerpt && (
                      <span className="block mt-0.5 text-[13px] text-[#6B7393] leading-snug line-clamp-2">
                        {n.excerpt}
                      </span>
                    )}
                    <span className="block mt-1 text-[12px] text-[#A3AAC2]">
                      {formatWhen(n.date)}
                    </span>
                  </span>
                  {n.is_new ? <span className="mt-2 w-2 h-2 rounded-full bg-[#0b2da0] shrink-0" aria-label="Sin leer" /> : null}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )

  // Lo nuevo (04/12/2026): la campana se abre como Mensajes y Guardado, al
  // pasar el ratón y solo una a la vez, con su lista desplazándose por dentro.
  if (nuevo) {
    return (
      <>
        <BotonIcono d={d} etiqueta="Notificaciones" claro={props.claro} cifra={unseen}>
          <Bell size={19} />
        </BotonIcono>
        <PanelDesplegable d={d} titulo="Notificaciones">
          <Pestanas
            valor={pestana}
            onCambio={setPestana}
            opciones={[
              { id: 'actividad', texto: 'Actividad', cifra: nuevasDe('actividad') },
              { id: 'menciones', texto: 'Menciones', cifra: nuevasDe('menciones') },
              { id: 'mensajes', texto: 'Mensajes', cifra: sinLeerMensajes || 0 },
              { id: 'novedades', texto: 'Novedades', cifra: novedades.filter((x) => !x.leida).length },
            ]}
          />
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain lh-thin-scroll">{cuerpo}</div>
        </PanelDesplegable>
      </>
    )
  }

  return (
    <div className="relative" ref={boxRef}>
      <button
        ref={btnRef}
        onClick={toggle}
        aria-label="Notificaciones"
        title="Notificaciones"
        className={`relative p-1.5 transition-colors duration-100 ${iconoArriba(!!props.claro, open)}`}
      >
        <Bell size={19} />
        {unseen > 0 && (
          <span className={`absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 ring-2 ${props.claro ? 'ring-white' : 'ring-[#0b2da0]'} text-white text-[10px] font-bold flex items-center justify-center`}>
            {unseen > 9 ? '9+' : unseen}
          </span>
        )}
      </button>

      {/* El panel se cuelga del <body>: dentro de la barra lateral (que es
          sticky, y por tanto su propio contexto de apilado) quedaba POR DETRÁS
          de las tarjetas del Inicio por mucho z-index que le pusiéramos. */}
      {open && pos && typeof document !== 'undefined' && createPortal(
        <div
          ref={panelRef}
          className="lh-thin-scroll fixed overflow-y-auto bg-white rounded-xl shadow-[0_12px_40px_rgba(10,22,86,0.16)] border border-[#E4E8F2]"
          style={{
            top: pos.top,
            left: pos.left,
            width: pos.width,
            maxHeight: pos.maxHeight,
            overscrollBehavior: 'contain',
            zIndex: 'var(--z-modal-content, 220)',
          }}
        >
          {nuevo ? (
            <div className="pt-4">
              <p className="px-5 pb-1 text-[16px] font-semibold text-[#0B1020]">Notificaciones</p>
              <Pestanas
                valor={pestana}
                onCambio={setPestana}
                opciones={[
                  { id: 'actividad', texto: 'Actividad', cifra: nuevasDe('actividad') },
                  { id: 'menciones', texto: 'Menciones', cifra: nuevasDe('menciones') },
                  { id: 'mensajes', texto: 'Mensajes', cifra: sinLeerMensajes || 0 },
                  { id: 'novedades', texto: 'Novedades', cifra: novedades.filter((x) => !x.leida).length },
                ]}
              />
            </div>
          ) : (
            <div className="px-4 pt-3.5 pb-2 border-b border-[#EEF1F7]">
              <p className="text-[15px] font-bold text-[#0B1033]">Notificaciones</p>
            </div>
          )}

          {cuerpo}
        </div>,
        document.body
      )}
    </div>
  )
}

/** "hace 3 h", "ayer", o la fecha corta. */
function formatWhen(iso: string): string {
  if (!iso) return ''
  // msDeFecha: las fechas sin zona del servidor son UTC (si no, salía una
  // hora de más en Países Bajos) y Safari no entiende «2026-11-16 10:00».
  const d = new Date(msDeFecha(iso))
  if (Number.isNaN(d.getTime())) return ''
  const mins = Math.round((Date.now() - d.getTime()) / 60000)
  if (mins < 1) return 'ahora mismo'
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.round(hours / 24)
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days} días`
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}
