'use client'
import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUriWithOrg } from '@services/config/config'
import { getThreads, getUnreadMessages, mediaSrc, precargarHilo, type DirectThread } from '@services/messages/direct'
import { useLoNuevo } from '@services/novedades/novedades'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { BotonIcono, PanelDesplegable, Pestanas, Vacio, iconoArriba, useDesplegable } from './Desplegable'
import { MessageCircle } from 'lucide-react'
import NoCargo from '@components/Objects/NoCargo'

/**
 * El sobre del menú: mensajes directos sin leer.
 *
 * Para quien ve lo nuevo (04/12/2026, estilo Circle) se abre un desplegable
 * con las conversaciones (al tocar o al pasar el ratón), sin entrar a
 * Mensajes: «Todos / Sin leer» y, al tocar una, se abre en Mensajes. A los
 * demás, el enlace de siempre.
 *
 * La primera consulta también crea la conversación del alumno en el servidor,
 * con la bienvenida dentro: por eso el punto se enciende sin que nadie escriba.
 */
export default function MessagesBell(props: { orgslug: string; claro?: boolean }) {
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token as string | undefined
  const nuevo = useLoNuevo()

  const { data: unread } = useQuery<number>({
    queryKey: ['messages', 'unread'],
    queryFn: () => getUnreadMessages(accessToken),
    enabled: !!accessToken,
    staleTime: 20_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })

  if (!accessToken) return null
  if (nuevo) return <MensajesDesplegable orgslug={props.orgslug} claro={props.claro} unread={unread || 0} token={accessToken} />

  return (
    <Link
      href={getUriWithOrg(props.orgslug, '/mensajes')}
      aria-label="Mensajes"
      title="Mensajes"
      className={`relative p-1.5 transition-colors duration-100 inline-flex ${iconoArriba(!!props.claro)}`}
    >
      <MessageCircle size={19} />
      {!!unread && unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  )
}

/** La lista de conversaciones (la usa también la campana, pestaña Mensajes). */
export function ListaConversaciones({
  orgslug,
  hilos,
  cargando,
  soloSinLeer,
  onElegir,
  token,
}: {
  orgslug: string
  hilos: DirectThread[] | undefined
  cargando?: boolean
  soloSinLeer?: boolean
  onElegir?: () => void
  /** Con él, al pasar el ratón la conversación se pide por adelantado. */
  token?: string
}) {
  const queryClient = useQueryClient()
  const lista = (hilos || []).filter((t) => !soloSinLeer || t.unread > 0)
  if (cargando && !hilos) {
    return (
      <div className="px-5 py-3 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3 items-center animate-pulse">
            <span className="w-10 h-10 rounded-full bg-[#F1F3F7]" />
            <span className="flex-1 space-y-2">
              <span className="block h-3 w-1/3 rounded bg-[#F1F3F7]" />
              <span className="block h-3 w-3/4 rounded bg-[#F1F3F7]" />
            </span>
          </div>
        ))}
      </div>
    )
  }
  if (!hilos) {
    return (
      <NoCargo
        texto="No se han podido cargar tus mensajes"
        onReintentar={() => queryClient.invalidateQueries({ queryKey: ['messages', 'threads'] })}
      />
    )
  }
  if (!lista.length) {
    return soloSinLeer ? (
      <Vacio titulo="Todo leído" texto="No tienes mensajes sin leer." />
    ) : (
      <Vacio titulo="Sin conversaciones" texto="Aquí salen tus mensajes con el equipo de la escuela." />
    )
  }
  return (
    <ul className="py-1">
      {lista.map((t) => (
        <li key={t.id}>
          <Link
            href={getUriWithOrg(orgslug, `/mensajes?hilo=${t.id}`)}
            onClick={onElegir}
            onMouseEnter={() => precargarHilo(t.id, token)}
            onTouchStart={() => precargarHilo(t.id, token)}
            className="group/fila flex items-start gap-3 px-5 py-3"
          >
            <AvatarPersona nombre={t.title} src={t.title_avatar ? mediaSrc(t.title_avatar) : ''} size={40} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className={`truncate text-[14px] transition-colors duration-100 group-hover/fila:text-[#0b2da0] ${t.unread ? 'font-semibold text-[#0B1020]' : 'font-medium text-[#1F2433]'}`}>{t.title}</span>
                <span className="shrink-0 text-[12px] text-[#9AA1B2]">{haceCuanto(t.last_message_at)}</span>
              </span>
              <span className={`block truncate text-[13px] transition-colors duration-100 group-hover/fila:text-[#2B3040] ${t.unread ? 'text-[#2B3040]' : 'text-[#6B7280]'}`}>{t.last_message_preview || ' '}</span>
            </span>
            {t.unread ? <span className="mt-2 w-2 h-2 rounded-full bg-[#0b2da0] shrink-0" aria-label="Sin leer" /> : null}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function useConversaciones(token: string | undefined, activo: boolean) {
  return useQuery<DirectThread[]>({
    queryKey: ['messages', 'threads'],
    queryFn: async () => {
      const lista = await getThreads(token)
      if (!lista) throw new Error('No se han podido cargar')
      return lista
    },
    enabled: !!token && activo,
    staleTime: 15_000,
  })
}

function MensajesDesplegable({ orgslug, claro, unread, token }: { orgslug: string; claro?: boolean; unread: number; token: string }) {
  const d = useDesplegable({ ancho: 400, alPasar: true })
  const [pestana, setPestana] = useState<'todos' | 'sin'>('todos')
  const { data: hilos, isLoading } = useConversaciones(token, d.abierto)
  return (
    <>
      <BotonIcono d={d} etiqueta="Mensajes" claro={claro} cifra={unread}>
        <MessageCircle size={19} />
      </BotonIcono>
      <PanelDesplegable
        d={d}
        titulo="Mensajes"
        pie={
          <Link href={getUriWithOrg(orgslug, '/mensajes')} onClick={d.cerrar} className="text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
            Ver todos los mensajes
          </Link>
        }
      >
        <Pestanas
          valor={pestana}
          onCambio={setPestana}
          opciones={[
            { id: 'todos', texto: 'Todos' },
            { id: 'sin', texto: 'Sin leer', cifra: unread },
          ]}
        />
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <ListaConversaciones orgslug={orgslug} hilos={hilos} cargando={isLoading} soloSinLeer={pestana === 'sin'} onElegir={d.cerrar} token={token} />
        </div>
      </PanelDesplegable>
    </>
  )
}
