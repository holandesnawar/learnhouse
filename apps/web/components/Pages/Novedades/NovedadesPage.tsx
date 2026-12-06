'use client'
/**
 * Novedades (04/12/2026, EN PRUEBAS): lo nuevo de la escuela, contado como
 * posts. El administrador escribe desde aquí («Nueva novedad») y elige quién
 * prueba lo nuevo («Quién lo ve ahora»).
 */
import React, { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import toast from 'react-hot-toast'
import { confirmar } from '@/lib/nawar/confirmar'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { getAPIUrl, getUriWithOrg } from '@services/config/config'
import { pedir, useLoNuevoEstado, useNovedades } from '@services/novedades/novedades'
import { srcDeImagen } from '@components/Pages/Produccion/MediaNode'
import { CAJA, POPPINS } from '@components/Pages/Puntos/Logros'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { Plus, Sparkle, X, MagnifyingGlass } from '@phosphor-icons/react'

export default function NovedadesPage() {
  const org = useOrg() as any
  const estado = useLoNuevoEstado()
  const { lista, cargando } = useNovedades()
  const ruta = (p: string) => getUriWithOrg(org?.slug || '', p)
  const novedades = lista?.novedades || []

  if (estado && !estado.ve && !novedades.length && !cargando) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-[17px] font-semibold text-[#0B1033]">Aún no hay novedades</p>
        <Link href={ruta('/')} className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white">
          Volver al inicio
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold text-[#0B1020] sm:text-[30px]" style={POPPINS}>Novedades</h1>
          <p className="text-[14px] text-[#6B7280]">Lo que vamos cambiando y mejorando en la escuela.</p>
        </div>
        {estado?.admin ? (
          <Link href={ruta('/novedades/nueva')} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0B1020] px-4 text-[14px] font-semibold text-white hover:bg-[#1F2433]">
            <Plus size={16} weight="bold" /> Nueva novedad
          </Link>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4 min-w-0">
          {cargando && !lista ? (
            [0, 1].map((i) => <div key={i} className="h-[160px] animate-pulse rounded-2xl bg-white" />)
          ) : novedades.length ? (
            novedades.map((n) => (
              <Link key={n.id} href={ruta(`/novedades/${n.id}`)} className={`${CAJA} group flex flex-col sm:flex-row overflow-hidden hover:border-[#D9DDE6]`}>
                {n.portada ? (
                  <span className="relative block h-44 sm:h-auto sm:w-56 shrink-0 overflow-hidden">
                    <img src={srcDeImagen(n.portada)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  </span>
                ) : (
                  <span
                    className="hidden sm:flex sm:w-56 shrink-0 items-center justify-center bg-[#0b2da0] text-white"
                    style={{ backgroundImage: 'radial-gradient(circle at 80% 10%, rgba(77,163,255,0.5), transparent 55%), radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)', backgroundSize: 'auto, 20px 20px' }}
                  >
                    <Sparkle size={34} weight="fill" />
                  </span>
                )}
                <span className="flex-1 min-w-0 p-5">
                  <span className="flex items-center gap-2 text-[12.5px]">
                    {!n.publicada_at ? (
                      <span className="font-semibold text-[#8A6A2A]">Borrador</span>
                    ) : !n.leida ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0b2da0]">
                        <span className="h-2 w-2 rounded-full bg-[#0b2da0]" /> Nuevo
                      </span>
                    ) : null}
                    <span className="text-[#6B7280]">{n.publicada_at ? haceCuanto(n.publicada_at) : `Creada ${haceCuanto(n.creada_at)}`}</span>
                    {estado?.admin && n.para !== 'todos' ? <span className="text-[#9AA1B2]">· en pruebas</span> : null}
                  </span>
                  <span className="mt-1 block text-[18px] font-semibold text-[#0B1020] group-hover:underline underline-offset-2" style={POPPINS}>{n.titulo}</span>
                  {n.resumen ? <span className="mt-1 block text-[14px] text-[#4B5565] line-clamp-2">{n.resumen}</span> : null}
                  <span className="mt-3 block text-[13px] font-semibold text-[#0b2da0]">Leer</span>
                </span>
              </Link>
            ))
          ) : (
            <div className={`${CAJA} px-6 py-14 text-center`}>
              <p className="text-[15px] font-semibold text-[#0B1020]">Aún no hay novedades</p>
              <p className="mt-1 text-[14px] text-[#6B7280]">
                {estado?.admin ? 'Escribe la primera con «Nueva novedad»: por ejemplo, que ya hay puntos y clasificación.' : 'Cuando cambiemos algo en la escuela, te lo contaremos aquí.'}
              </p>
            </div>
          )}
        </div>
        {estado?.admin ? <QuienLoVe /> : null}
      </div>
    </div>
  )
}

/** Quién prueba lo nuevo (administradores): la lista de `estilo_nuevo`. */
function QuienLoVe() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token as string | undefined
  const { data, mutate } = useSWR(org?.id && token ? ['lo-nuevo-ajuste', org.id] : null, async () => {
    const r = await pedir<{ pruebas: number[]; todos?: boolean; personas: { user_id: number; nombre: string; email: string }[] }>(`/org/${org.id}/ajuste`, 'GET', null, token!)
    return r.ok && r.datos ? r.datos : { pruebas: [], todos: false, personas: [] }
  })
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState<{ user_id: number; nombre: string; email: string }[]>([])

  const buscar = async (texto: string) => {
    setQ(texto)
    if (texto.trim().length < 2 || !token) return setResultados([])
    try {
      const r = await fetch(`${getAPIUrl()}puntos/org/${org.id}/buscar?q=${encodeURIComponent(texto.trim())}`, { headers: { Authorization: `Bearer ${token}` } })
      const d = await r.json()
      setResultados(Array.isArray(d?.cuentas) ? d.cuentas : [])
    } catch {
      setResultados([])
    }
  }
  const guardar = async (ids: number[]) => {
    if (!token) return
    const r = await pedir(`/org/${org.id}/ajuste`, 'PUT', { pruebas: ids }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    mutate()
  }
  const ids = data?.pruebas || []
  const todos = !!data?.todos
  // Abrir lo nuevo a toda la escuela (06/12/2026). Las novedades «en pruebas»
  // siguen siendo solo de la lista de abajo.
  const cambiarTodos = async (abrir: boolean) => {
    if (!token) return
    const ok = await confirmar(
      abrir
        ? 'Todos (alumnos, profes y closers) verán la barra lateral nueva, la Clasificación y Mis puntos, Mensajes y Guardado arriba, la campana por pestañas y Mi perfil. Las novedades «en pruebas» siguen siendo solo para la lista.'
        : 'Volverá a verlo solo la lista de pruebas y los administradores. No se borra nada.',
      { boton: abrir ? 'Abrir a toda la escuela' : 'Volver a pruebas' }
    )
    if (!ok) return
    const r = await pedir(`/org/${org.id}/ajuste`, 'PUT', { todos: abrir }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success(abrir ? 'Lo nuevo ya lo ve toda la escuela' : 'Vuelve a estar en pruebas')
    mutate()
  }

  return (
    <aside className={`${CAJA} p-5 h-fit space-y-3`}>
      <div>
        <p className="text-[15px] font-semibold text-[#0B1020]">Quién ve lo nuevo ahora</p>
        {todos ? (
          <p className="mt-0.5 text-[13px] leading-relaxed text-[#6B7280]">
            <strong className="font-semibold text-[#0B1020]">Toda la escuela</strong> ve la barra nueva, la Clasificación, Mis puntos, Guardado, la campana por pestañas y Mi perfil. Las novedades «en pruebas» solo las ven los administradores y estas cuentas.
          </p>
        ) : (
          <p className="mt-0.5 text-[13px] leading-relaxed text-[#6B7280]">
            Los administradores y estas cuentas: la barra de arriba nueva, Mi perfil, Guardado, la campana por pestañas y las novedades en pruebas. El resto de la escuela lo ve como siempre.
          </p>
        )}
        <button
          onClick={() => cambiarTodos(!todos)}
          className={todos ? 'mt-3 h-9 w-full rounded-lg border border-[#E2E5EC] text-[13.5px] font-medium text-[#4B5565] hover:text-[#0B1020]' : 'mt-3 h-9 w-full rounded-lg bg-[#0b2da0] text-[13.5px] font-semibold text-white hover:bg-[#0a2690]'}
        >
          {todos ? 'Volver a pruebas' : 'Abrir a toda la escuela'}
        </button>
      </div>
      <ul className="space-y-1.5">
        {(data?.personas || []).map((p) => (
          <li key={p.user_id} className="flex items-center gap-2 rounded-lg border border-[#EEF0F4] px-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-medium text-[#0B1020]">{p.nombre}</span>
              <span className="block truncate text-[12px] text-[#6B7280]">{p.email}</span>
            </span>
            <button onClick={() => guardar(ids.filter((x) => x !== p.user_id))} aria-label="Quitar" className="text-[#9AA1B2] hover:text-[#B42323]">
              <X size={16} />
            </button>
          </li>
        ))}
        {data && !data.personas.length ? <li className="text-[13px] text-[#9AA1B2]">Solo los administradores.</li> : null}
      </ul>
      <div className="relative">
        <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA1B2]" />
        <input
          value={q}
          onChange={(e) => buscar(e.target.value)}
          placeholder="Añadir: busca por nombre o correo"
          className="h-10 w-full rounded-lg border border-[#E2E5EC] pl-9 pr-3 text-[13.5px] outline-none focus:border-[#0b2da0]"
        />
      </div>
      {resultados.length ? (
        <ul className="space-y-1">
          {resultados
            .filter((r) => !ids.includes(r.user_id))
            .map((r) => (
              <li key={r.user_id}>
                <button
                  onClick={() => {
                    guardar([...ids, r.user_id])
                    setQ('')
                    setResultados([])
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left"
                >
                  <span className="block text-[13.5px] font-medium text-[#0B1020]">{r.nombre}</span>
                  <span className="block text-[12px] text-[#6B7280]">{r.email}</span>
                </button>
              </li>
            ))}
        </ul>
      ) : null}
    </aside>
  )
}
