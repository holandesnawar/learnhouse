'use client'
/**
 * «Quién entra al Panel» (22/12/2026), solo administradores, al final de
 * Equipo → Quién tiene qué. Mientras está en pruebas: los administradores siempre y cada
 * profe o monitor que se marque aquí. Lo comprueba el servidor
 * (apps/api/src/services/equipo/espacios.py).
 */
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { confirmar } from '@/lib/nawar/confirmar'
import { mediaSrc } from '@services/messages/direct'
import { getEspacios, guardarEspacios, type QuienEspacios } from '@services/equipo/equipo'

export default function QuienVeEspacios({ orgId, token }: { orgId: number; token: string }) {
  const [d, setD] = useState<QuienEspacios | null>(null)
  const [abierto, setAbierto] = useState(false)
  useEffect(() => {
    if (!orgId || !token) return
    getEspacios(orgId, token).then(setD).catch(() => {})
  }, [orgId, token])
  if (!d) return null
  const guardar = async (cambio: { pruebas?: number[]; todos?: boolean }, antes?: QuienEspacios) => {
    try {
      setD(await guardarEspacios(orgId, cambio, token))
    } catch (e: any) {
      if (antes) setD(antes)
      toast.error(e?.message || 'No se ha podido guardar')
    }
  }
  const elegibles = d.personas.filter((p) => !p.siempre)
  const marcados = elegibles.filter((p) => p.lo_ve).map((p) => p.id)
  const cambiar = (id: number) => {
    // Se marca ya; si el servidor no lo guarda, vuelve a como estaba.
    const antes = d
    setD({ ...d, personas: d.personas.map((p) => (p.id === id ? { ...p, lo_ve: !p.lo_ve } : p)) })
    guardar({ pruebas: marcados.includes(id) ? marcados.filter((x) => x !== id) : [...marcados, id] }, antes)
  }
  const abrir = async () => {
    const ok = await confirmar(
      d.todos
        ? 'Los profes y monitores que no estén marcados volverán a su barra de antes. No se borra nada, tampoco los mensajes del chat.'
        : 'Todos los profes y monitores entrarán a este Panel, con el botón Panel / Escuela y el chat del equipo. Ven solo Inicio, Alumnos, Clases y Equipo: nada de ventas ni dinero. Los alumnos no ven ningún cambio.',
      { boton: d.todos ? 'Volver a pruebas' : 'Abrir a todo el equipo' },
    )
    if (ok) guardar({ todos: !d.todos })
  }
  return (
    <section className="mt-10 pt-5 border-t border-[#E4E8F2]">
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className="flex flex-wrap items-baseline gap-x-2 text-left">
        <span className="text-[14.5px] font-semibold text-[#0B1033]">Quién entra al Panel</span>
        <span className="text-[13.5px] text-[#5B6382]">
          {d.todos ? 'todo el equipo' : marcados.length ? `los administradores y ${marcados.length} más` : 'solo los administradores'} · {abierto ? 'Cerrar' : 'Cambiar'}
        </span>
      </button>
      {abierto ? (
        <div className="mt-4 max-w-[520px]">
          {d.todos ? null : (
            <ul className="mb-4 space-y-1">
              {elegibles.map((p) => (
                <li key={p.id}>
                  <label className="flex items-center gap-3 py-1.5 cursor-pointer">
                    <input type="checkbox" checked={p.lo_ve} onChange={() => cambiar(p.id)} className="w-4 h-4 accent-[#0b2da0]" />
                    <AvatarPersona nombre={p.nombre} src={p.avatar ? mediaSrc(p.avatar) : null} size={28} />
                    <span className="text-[14.5px] text-[#0B1033]">{p.nombre}</span>
                    <span className="text-[13px] text-[#6B7393]">{p.rol}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={abrir} className="h-10 px-4 rounded-lg border border-[#DDE3EF] text-[14px] font-semibold text-[#0b2da0] hover:border-[#0b2da0]">
            {d.todos ? 'Volver a pruebas' : 'Abrir a todo el equipo'}
          </button>
        </div>
      ) : null}
    </section>
  )
}
