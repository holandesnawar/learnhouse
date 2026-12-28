'use client'
/**
 * El chat del equipo (22/12/2026, EN PRUEBAS con los dos espacios): para dejar
 * de hablar de trabajo por WhatsApp.
 *
 * A la izquierda, los canales del equipo y las conversaciones con cada
 * compañero; a la derecha, el MISMO chat de la comunidad (hilos, @menciones,
 * notas de voz, fotos, encuestas, fijados). En el móvil, primero la lista y
 * luego el chat, como cualquier app de mensajes.
 *
 * Ningún alumno ve nada de esto: lo cierra el servidor
 * (apps/api/src/services/equipo/chat_equipo.py).
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Lock, Pencil, Plus, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { IconoCanal } from '@components/Objects/Communities/IconoCanal'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import CommunityClient from '@/app/orgs/[orgslug]/(withmenu)/community/[communityuuid]/community'
import { confirmar, preguntarTexto } from '@/lib/nawar/confirmar'
import { horaDeLista } from '@/lib/nawar/haceCuanto'
import { getUriWithOrg } from '@services/config/config'
import { mediaSrc } from '@services/messages/direct'
import {
  abrirDirecto,
  borrarCanalEquipo,
  cambiarCanalEquipo,
  crearCanalEquipo,
  getChatEquipo,
  type CanalEquipo,
  type Miembro,
} from '@services/equipo/equipo'
import EnLateral from '@components/Objects/Menus/EnLateral'
import { useHuecoLateral } from '@/lib/nawar/lateral'
import { POPPINS } from './estilo'

/** Lo que contesta el servidor a quien no le toca (un alumno con el enlace). */
const NO_ES_SUYO = /equipo de la escuela|en pruebas/

const corto = (uuid: string) => uuid.replace(/^community_/, '')

export default function ChatEquipo({ canal }: { canal: string }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const orgslug: string = org?.slug || ''
  const router = useRouter()
  const cliente = useQueryClient()
  const [nuevo, setNuevo] = useState(false)
  const hueco = useHuecoLateral()
  const [abriendo, setAbriendo] = useState(0)
  const clave = ['equipo', 'chat', org?.id]
  const { data, error, refetch } = useQuery({
    queryKey: clave,
    queryFn: () => getChatEquipo(org.id, token),
    enabled: !!org?.id && !!token,
    staleTime: 10_000,
    retry: (n, e) => !NO_ES_SUYO.test((e as Error)?.message || '') && n < 2,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })
  const ruta = (uuid: string) => getUriWithOrg(orgslug, `/equipo/chat/${corto(uuid)}`)
  const todos = [...(data?.canales || []), ...(data?.directos || [])]
  const abierto = todos.find((c) => corto(c.uuid) === corto(canal))

  // En el ordenador hay sitio para la lista y un chat: se abre el primer canal.
  const primero = data?.canales[0]?.uuid
  useEffect(() => {
    if (canal || !primero || !window.matchMedia('(min-width: 1024px)').matches) return
    router.replace(getUriWithOrg(orgslug, `/equipo/chat/${corto(primero)}`))
  }, [canal, primero, orgslug, router])

  const fuera = !data && NO_ES_SUYO.test((error as Error)?.message || '')
  useEffect(() => {
    if (fuera) router.replace(getUriWithOrg(orgslug, '/'))
  }, [fuera, orgslug, router])

  // La lista mide la pantalla y va en blanco también en la app.
  useEffect(() => {
    document.documentElement.classList.add('pagina-blanca')
    return () => document.documentElement.classList.remove('pagina-blanca')
  }, [canal])

  // Al abrir un canal, sus mensajes quedan leídos: el número se va ya.
  const enseñado = (c: CanalEquipo) => (corto(c.uuid) === corto(canal) ? 0 : c.sin_leer)

  const escribirA = async (p: Miembro) => {
    setAbriendo(p.id)
    try {
      const { uuid } = await abrirDirecto(org.id, p.id, token)
      await cliente.invalidateQueries({ queryKey: clave })
      router.push(ruta(uuid))
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido abrir')
    } finally {
      setAbriendo(0)
    }
  }

  const cambiarNombre = async (c: CanalEquipo) => {
    const nombre = await preguntarTexto('Nombre del canal', { inicial: c.nombre, boton: 'Guardar' })
    if (!nombre || nombre === c.nombre) return
    try {
      await cambiarCanalEquipo(org.id, c.uuid, { nombre }, token)
      refetch()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido cambiar')
    }
  }
  const borrar = async (c: CanalEquipo) => {
    if (!(await confirmar(`Se borra «${c.nombre}» con todos sus mensajes, para todo el equipo. No se puede deshacer.`, { boton: 'Borrar el canal' }))) return
    try {
      await borrarCanalEquipo(org.id, c.uuid, token)
      await cliente.invalidateQueries({ queryKey: clave })
      router.replace(getUriWithOrg(orgslug, '/equipo/chat'))
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido borrar')
    }
  }

  const conHilo = new Set((data?.directos || []).map((d) => d.persona?.id))
  const sinHilo = (data?.personas || []).filter((p) => !conHilo.has(p.id))
  const nombresDe = (c: CanalEquipo) =>
    [...(data?.personas || [])]
      .filter((p) => !c.miembros.length || c.miembros.includes(p.id))
      .map((p) => p.nombre.split(' ')[0])

  const lista = (
    <div className="h-full overflow-y-auto px-3 py-5">
      <div className="px-2 flex items-center justify-between gap-2">
        <h1 className="text-[20px] font-bold tracking-tight text-[#0B1033]" style={POPPINS}>
          Chat del equipo
        </h1>
        {data?.admin ? (
          <button type="button" onClick={() => setNuevo(true)} aria-label="Nuevo canal" title="Nuevo canal" className="w-9 h-9 flex items-center justify-center text-[#0b2da0] hover:text-[#081f70]">
            <Plus size={21} strokeWidth={2.2} />
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="mt-4 px-2 text-[14px] text-[#5B6382]">
          {(error as Error).message}{' '}
          <button type="button" onClick={() => refetch()} className="font-semibold text-[#0b2da0]">
            Reintentar
          </button>
        </p>
      ) : null}
      {data ? (
        <>
          <Rotulo>Canales</Rotulo>
          {data.canales.map((c) => (
            <FilaChat key={c.uuid} c={c} href={ruta(c.uuid)} on={corto(c.uuid) === corto(canal)} n={enseñado(c)} />
          ))}
          <Rotulo>Compañeros</Rotulo>
          {data.directos.map((c) => (
            <FilaChat key={c.uuid} c={c} href={ruta(c.uuid)} on={corto(c.uuid) === corto(canal)} n={enseñado(c)} />
          ))}
          {sinHilo.map((p) => (
            <button key={p.id} type="button" onClick={() => escribirA(p)} disabled={!!abriendo} className="group w-full flex items-center gap-3 px-2 py-2 text-left disabled:opacity-60">
              <AvatarPersona nombre={p.nombre} src={p.avatar ? mediaSrc(p.avatar) : null} size={34} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-medium text-[#0B1033] group-hover:text-[#0b2da0]">{p.nombre}</span>
                <span className="block truncate text-[12.5px] text-[#6B7393]">{abriendo === p.id ? 'Abriendo…' : p.rol || 'Equipo'}</span>
              </span>
            </button>
          ))}
          {!data.directos.length && !sinHilo.length ? (
            <p className="px-2 py-1 text-[13.5px] leading-relaxed text-[#5B6382]">
              {data.admin
                ? 'Todavía no hay nadie más con el Panel. Añade a un profe en Equipo → Quién tiene qué → «Quién entra al Panel».'
                : 'Todavía no hay más compañeros aquí.'}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  )

  if (fuera || (!data && !error)) {
    return (
      <div data-cargando className="h-[calc(100dvh-3.5rem)] bg-white flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-[#9AA3BD]" />
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] bg-white">
      <EnLateral
        titulo="Chat del equipo"
        fuera={<aside className={`${canal ? 'hidden lg:block' : ''} w-full lg:w-[290px] shrink-0 lg:border-r border-[#E6EAF3]`}>{lista}</aside>}
      >
        {lista}
      </EnLateral>
      <section className={`${canal || hueco ? '' : 'hidden lg:block'} flex-1 min-w-0`}>
        {abierto ? (
          <CommunityClient
            key={abierto.uuid}
            community={{ community_uuid: abierto.uuid, name: abierto.nombre, description: abierto.descripcion, kind: 'chat' } as any}
            initialDiscussions={[]}
            orgslug={orgslug}
            org_id={org?.id}
            equipo={{
              nombres: nombresDe(abierto),
              directo: abierto.tipo === 'directo',
              alEnviar: () => void refetch(),
              icono: abierto.persona ? (
                <AvatarPersona nombre={abierto.nombre} src={abierto.persona.avatar ? mediaSrc(abierto.persona.avatar) : null} size={30} />
              ) : undefined,
              menu:
                data?.admin && abierto.tipo === 'canal' ? (
                  <>
                    <OpcionMenu onClick={() => cambiarNombre(abierto)} icono={<Pencil size={15} />}>Cambiar el nombre</OpcionMenu>
                    <OpcionMenu onClick={() => borrar(abierto)} icono={<Trash2 size={15} />} rojo>Borrar el canal</OpcionMenu>
                  </>
                ) : undefined,
            }}
          />
        ) : data && canal ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-[15px] text-[#5B6382]">Esta conversación no existe o no estás en ella.</p>
            <Link href={getUriWithOrg(orgslug, '/equipo/chat')} className="text-[14.5px] font-semibold text-[#0b2da0]">
              Ver el chat del equipo
            </Link>
          </div>
        ) : null}
      </section>
      {nuevo && data ? (
        <NuevoCanal
          personas={data.personas}
          onCerrar={() => setNuevo(false)}
          onCrear={async (datos) => {
            const { uuid } = await crearCanalEquipo(org.id, datos, token)
            await cliente.invalidateQueries({ queryKey: clave })
            setNuevo(false)
            router.push(ruta(uuid))
          }}
        />
      ) : null}
    </div>
  )
}

const Rotulo = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-5 mb-1 px-2 text-[12.5px] font-semibold text-[#6B7393]">{children}</p>
)

const OpcionMenu = ({ onClick, icono, rojo, children }: { onClick: () => void; icono: React.ReactNode; rojo?: boolean; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className={`w-full text-left px-3.5 py-2 text-[13.5px] flex items-center gap-2.5 transition-colors ${rojo ? 'text-[#B4413C] hover:text-[#8E2F2B]' : 'text-[#3F4A61] hover:text-[#0b2da0]'}`}>
    {icono}
    {children}
  </button>
)

function FilaChat({ c, href, on, n }: { c: CanalEquipo; href: string; on: boolean; n: number }) {
  return (
    <Link href={href} aria-current={on ? 'page' : undefined} className={`group flex items-center gap-3 px-2 py-2 rounded-lg ${on ? 'bg-[#EEF3FF]' : ''}`}>
      {c.persona ? (
        <AvatarPersona nombre={c.nombre} src={c.persona.avatar ? mediaSrc(c.persona.avatar) : null} size={34} />
      ) : (
        <span className="w-[34px] shrink-0 flex justify-center">
          <IconoCanal nombre={c.nombre} size={21} className="text-[#0b2da0]" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={`truncate text-[14.5px] ${n ? 'font-bold' : 'font-medium'} ${on ? 'text-[#0b2da0]' : 'text-[#0B1033] group-hover:text-[#0b2da0]'}`}>{c.nombre}</span>
          {c.tipo === 'canal' && c.miembros.length ? <Lock size={12} className="shrink-0 text-[#8A93A8]" aria-label="Solo algunas personas" /> : null}
          {c.ultimo ? <span className="ml-auto shrink-0 text-[11.5px] text-[#8A93A8]">{horaDeLista(c.ultimo.at)}</span> : null}
        </span>
        <span className="flex items-center gap-2">
          <span className={`flex-1 truncate text-[12.5px] ${n ? 'text-[#0B1033]' : 'text-[#6B7393]'}`}>
            {c.ultimo ? `${c.persona && c.ultimo.autor !== 'Tú' ? '' : `${c.ultimo.autor}: `}${c.ultimo.texto}` : c.descripcion || 'Sin mensajes todavía'}
          </span>
          {n ? (
            <span className={`shrink-0 min-w-[19px] h-[19px] px-1 rounded-full text-[11px] font-bold text-white flex items-center justify-center ${c.menciones ? 'bg-[#E5484D]' : 'bg-[#0b2da0]'}`}>
              <i className="cifra-centrada">{n > 99 ? '99+' : n}</i>
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  )
}

function NuevoCanal({ personas, onCerrar, onCrear }: { personas: Miembro[]; onCerrar: () => void; onCrear: (d: { nombre: string; descripcion: string; miembros: number[] }) => Promise<void> }) {
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [soloAlgunos, setSoloAlgunos] = useState(false)
  const [quienes, setQuienes] = useState<number[]>([])
  const [guardando, setGuardando] = useState(false)
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [onCerrar])
  const listo = nombre.trim() && (!soloAlgunos || quienes.length)
  const crear = async () => {
    if (!listo || guardando) return
    setGuardando(true)
    try {
      await onCrear({ nombre, descripcion, miembros: soloAlgunos ? quienes : [] })
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido crear')
      setGuardando(false)
    }
  }
  const campo = 'w-full rounded-lg border border-[#DDE3EF] px-3 h-11 text-[15px] text-[#0B1033] outline-none focus:border-[#0b2da0]'
  return (
    <EnElCuerpo>
      <div className="ventana-app fixed inset-0 z-[1000] flex items-center justify-center bg-[#0a1656]/35 p-4" onClick={onCerrar}>
        <div role="dialog" aria-label="Nuevo canal" className="w-full max-w-[440px] max-h-[85dvh] overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#0B1033]" style={POPPINS}>Nuevo canal</h2>
            <button type="button" onClick={onCerrar} aria-label="Cerrar" className="text-[#6B7393] hover:text-[#0B1033]"><X size={20} /></button>
          </div>
          <label className="mt-4 block text-[13.5px] font-semibold text-[#0B1033]">
            Nombre
            <input autoFocus value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && crear()} placeholder="Reels de enero" className={`${campo} mt-1.5 font-normal`} />
          </label>
          <label className="mt-3 block text-[13.5px] font-semibold text-[#0B1033]">
            Para qué es
            <input value={descripcion} maxLength={200} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ideas y guiones de los vídeos" className={`${campo} mt-1.5 font-normal`} />
          </label>
          <p className="mt-4 text-[13.5px] font-semibold text-[#0B1033]">Quién entra</p>
          <div className="mt-1.5 flex gap-5 text-[14.5px] text-[#0B1033]">
            {[false, true].map((v) => (
              <label key={String(v)} className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={soloAlgunos === v} onChange={() => setSoloAlgunos(v)} className="accent-[#0b2da0]" />
                {v ? 'Solo algunas personas' : 'Todo el equipo'}
              </label>
            ))}
          </div>
          {soloAlgunos ? (
            <div className="mt-3 space-y-1">
              {personas.map((p) => (
                <label key={p.id} className="flex items-center gap-3 py-1.5 cursor-pointer">
                  <input type="checkbox" checked={quienes.includes(p.id)} onChange={() => setQuienes((q) => (q.includes(p.id) ? q.filter((x) => x !== p.id) : [...q, p.id]))} className="w-4 h-4 accent-[#0b2da0]" />
                  <AvatarPersona nombre={p.nombre} src={p.avatar ? mediaSrc(p.avatar) : null} size={28} />
                  <span className="text-[14.5px] text-[#0B1033]">{p.nombre}</span>
                </label>
              ))}
              {!personas.length ? <p className="text-[13.5px] text-[#5B6382]">Aún no hay más compañeros en el Panel.</p> : null}
            </div>
          ) : null}
          <button type="button" onClick={crear} disabled={!listo || guardando} className="mt-5 w-full h-11 rounded-lg bg-[#0b2da0] text-white text-[15px] font-semibold hover:bg-[#0a2690] disabled:opacity-50">
            {guardando ? 'Creando…' : 'Crear el canal'}
          </button>
        </div>
      </div>
    </EnElCuerpo>
  )
}
