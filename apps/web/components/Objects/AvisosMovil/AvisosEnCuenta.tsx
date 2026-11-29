'use client'
import React from 'react'
import { BellRinging, BellSlash } from '@phosphor-icons/react'
import { useAvisosMovil } from './useAvisosMovil'

/**
 * Mi cuenta → «Avisos en el móvil» (29/11/2026): activarlos o quitarlos en
 * este móvil, un interruptor por tipo y, al administrador, «Probar» en cada
 * tipo para ver cómo le llega a un alumno. Solo sale a quien puede activarlos.
 */
export default function AvisosEnCuenta() {
  const a = useAvisosMovil()
  if (a.motivo === 'cargando' || a.motivo === 'sin-acceso') return null

  const alumnos = a.tipos.filter((t) => t.para === 'alumno')
  const ventas = a.tipos.filter((t) => t.para === 'admin')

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
        <button
          role="switch"
          aria-checked={encendido}
          aria-label={nombre}
          onClick={() => a.cambiarTipo(id, !encendido)}
          className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors ${encendido ? 'bg-[#0b2da0]' : 'bg-gray-300'}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${encendido ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </li>
    )
  }

  return (
    <div className="mt-6 rounded-xl bg-white p-5 nice-shadow sm:p-6">
      <div className="flex items-start gap-3">
        {a.activo ? <BellRinging size={22} weight="fill" className="mt-0.5 shrink-0 text-[#0b2da0]" /> : <BellSlash size={22} className="mt-0.5 shrink-0 text-gray-400" />}
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-semibold text-gray-900">
            Avisos en el móvil
            {a.admin && <span className="ml-2 text-[12px] font-normal text-gray-400">en pruebas: solo administradores</span>}
          </h2>
          <p className="mt-1 text-[14px] text-gray-600">
            {a.motivo === 'iphone-sin-instalar'
              ? 'En el iPhone solo llegan con la escuela añadida a la pantalla de inicio. Ábrela desde su icono y vuelve aquí.'
              : a.motivo === 'no-soporta'
                ? 'Este navegador no puede recibir avisos.'
                : a.activo
                  ? 'Activados en este móvil. Elige de qué quieres que te avisemos.'
                  : 'Te avisamos solo de lo importante. Nunca de noche (de 21:00 a 8:00) y como mucho dos al día, sin contar lo que es solo para ti.'}
          </p>
          {a.aviso && <p className="mt-2 text-[13px] text-gray-900">{a.aviso}</p>}
          {!a.motivo && (
            <div className="mt-3 flex flex-wrap gap-2">
              {a.activo ? (
                <>
                  <button onClick={() => a.probar()} disabled={a.ocupado} className="rounded-lg border border-gray-300 px-3 py-2 text-[14px] font-medium text-gray-800">
                    Mandarme uno de prueba
                  </button>
                  <button onClick={a.desactivar} disabled={a.ocupado} className="px-3 py-2 text-[14px] font-medium text-gray-500">
                    Quitar de este móvil
                  </button>
                </>
              ) : (
                <button onClick={() => a.activar()} disabled={a.ocupado} className="rounded-lg bg-[#0b2da0] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60">
                  {a.ocupado ? 'Activando…' : 'Activar avisos en este móvil'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {alumnos.length > 0 && (
        <div className="mt-5">
          {a.admin && <p className="text-[13px] font-medium text-gray-500">Los de los alumnos</p>}
          <ul className="divide-y divide-gray-100">
            {alumnos.map((t) => (
              <Fila key={t.id} {...t} />
            ))}
          </ul>
        </div>
      )}
      {ventas.length > 0 && (
        <div className="mt-4">
          <p className="text-[13px] font-medium text-gray-500">Los tuyos, de ventas</p>
          <ul className="divide-y divide-gray-100">
            {ventas.map((t) => (
              <Fila key={t.id} {...t} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
