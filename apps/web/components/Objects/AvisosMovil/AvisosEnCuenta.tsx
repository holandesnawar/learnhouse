'use client'
import React, { useState } from 'react'
import { BellRinging, BellSlash, CaretDown } from '@phosphor-icons/react'
import { useAvisosMovil } from './useAvisosMovil'

/**
 * Mi cuenta → «Avisos en el móvil» (30/11/2026, rehecho).
 *
 * Usuario: «que se pueda ajustar en ajustes… pero activar UNO solo: activar
 * notificaciones para que te avisemos de tu rato de aprendizaje y tu próxima
 * clase; si es que sí, se avisa de lo demás también». Así que arriba hay UN
 * interruptor (activar en este móvil) con lo que trae, y debajo, plegado,
 * «Elegir qué avisos te llegan» con uno por tipo (todos encendidos de serie).
 * El equipo ve además los suyos (28/12/2026: mensajes de los alumnos, consultas,
 * menciones, ventas…), arriba del todo, y el administrador «Mandarme un ejemplo».
 */
function Interruptor({ encendido, onClick, etiqueta, desactivado }: { encendido: boolean; onClick: () => void; etiqueta: string; desactivado?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={encendido}
      aria-label={etiqueta}
      onClick={onClick}
      disabled={desactivado}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${encendido ? 'bg-[#0b2da0]' : 'bg-gray-300'}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${encendido ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

export default function AvisosEnCuenta() {
  const a = useAvisosMovil()
  const [elegir, setElegir] = useState(false)
  if (a.motivo === 'cargando' || a.motivo === 'sin-acceso') return null

  const alumnos = a.tipos.filter((t) => t.para === 'alumno')
  const mios = a.tipos.filter((t) => t.para !== 'alumno')
  const puedeAqui = !a.motivo

  const Fila = ({ id, nombre, descripcion }: { id: string; nombre: string; descripcion: string }) => {
    const encendido = !a.apagados.includes(id)
    return (
      <li className="flex items-start justify-between gap-3 py-3">
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-gray-900">{nombre}</p>
          <p className="text-[13px] text-gray-500">{descripcion}</p>
          {a.admin && a.activo && (
            <button onClick={() => a.probar(id)} disabled={a.ocupado} className="mt-1 text-[13px] font-medium text-[#0b2da0]">
              Mandarme un ejemplo
            </button>
          )}
        </div>
        <Interruptor encendido={encendido} etiqueta={nombre} onClick={() => a.cambiarTipo(id, !encendido)} />
      </li>
    )
  }

  const explicacion =
    a.motivo === 'iphone-sin-instalar'
      ? 'En el iPhone solo llegan con la escuela añadida a la pantalla de inicio (Compartir → Añadir a pantalla de inicio). Ábrela desde su icono y vuelve aquí para activarlos.'
      : a.motivo === 'no-soporta'
        ? 'Este navegador no puede recibir avisos. Prueba desde el móvil.'
        : a.permisoBloqueado && !a.activo
          ? 'Los avisos están bloqueados para la escuela en este móvil. Actívalos en los ajustes del móvil (Notificaciones) y vuelve aquí.'
          : a.activo
            ? 'Activados en este móvil. Te recordamos tu rato de neerlandés y tu próxima clase, y te avisamos de tu tarea corregida, cada módulo nuevo y lo que te escribe el equipo.'
            : 'Te recordamos tu rato de neerlandés y tu próxima clase, y te avisamos de tu tarea corregida, cada módulo nuevo y lo que te escribe el equipo. Nada de publicidad.'

  return (
    <div className="mt-6 rounded-xl bg-white p-5 nice-shadow sm:p-6">
      <div className="flex items-start gap-3">
        {a.activo ? <BellRinging size={24} weight="fill" className="mt-0.5 shrink-0 text-[#0b2da0]" /> : <BellSlash size={24} className="mt-0.5 shrink-0 text-gray-400" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-[17px] font-semibold text-gray-900">Avisos en el móvil</h2>
            {puedeAqui && (
              <Interruptor
                encendido={a.activo}
                etiqueta="Avisos en este móvil"
                desactivado={a.ocupado}
                onClick={() => (a.activo ? a.desactivar() : a.activar())}
              />
            )}
          </div>
          <p className="mt-1 text-[14px] leading-relaxed text-gray-600">{explicacion}</p>
          {a.ocupado && <p className="mt-2 text-[13px] text-gray-500">Un momento…</p>}
          {a.aviso && <p className="mt-2 text-[13px] text-gray-900">{a.aviso}</p>}
          {a.activo && (
            <button onClick={() => a.probar()} disabled={a.ocupado} className="mt-2 text-[13px] font-medium text-[#0b2da0]">
              Mandarme uno de prueba
            </button>
          )}
        </div>
      </div>

      {a.activo && alumnos.length > 0 && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          <button onClick={() => setElegir((v) => !v)} className="flex w-full items-center justify-between text-left text-[14px] font-medium text-gray-800" aria-expanded={elegir}>
            Elegir qué avisos te llegan
            <CaretDown size={16} className={`transition-transform ${elegir ? 'rotate-180' : ''}`} />
          </button>
          {elegir && (
            <>
              {mios.length > 0 && (
                <>
                  <p className="mt-3 text-[13px] font-medium text-gray-900">Los tuyos, del equipo</p>
                  <ul className="divide-y divide-gray-100">
                    {mios.map((t) => (
                      <Fila key={t.id} {...t} />
                    ))}
                  </ul>
                  <p className="mt-5 text-[13px] font-medium text-gray-900">Los de los alumnos</p>
                </>
              )}
              <ul className="divide-y divide-gray-100">
                {alumnos.map((t) => (
                  <Fila key={t.id} {...t} />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
