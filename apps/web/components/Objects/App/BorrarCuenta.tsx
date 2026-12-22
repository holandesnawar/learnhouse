'use client'
import React, { useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { signOut } from '@components/Contexts/AuthContext'
import { getAPIUrl } from '@services/config/config'
import { useEsApp } from '@/lib/nawar/app'
import { olvidarCuenta } from '@/lib/nawar/cuentasApp'

/**
 * «Borrar mi cuenta», en Mi cuenta, SOLO dentro de la app (14/12/2026): Apple
 * no acepta una app con cuentas que no se puedan borrar desde dentro. El
 * servidor, en apps/api/src/services/app_movil/app_movil.py. Se pide la
 * contraseña y escribir BORRAR, para que no sea un toque sin querer.
 */
export default function BorrarCuenta() {
  const enApp = useEsApp()
  const session = useLHSession() as any
  const token = session?.data?.tokens?.access_token
  const [abierto, setAbierto] = useState(false)
  const [contrasena, setContrasena] = useState('')
  const [confirmo, setConfirmo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  if (!enApp) return null

  async function borrar() {
    setError('')
    setOcupado(true)
    try {
      const r = await fetch(`${getAPIUrl()}app/borrar-cuenta`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ contrasena }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) {
        setError(typeof j?.detail === 'string' ? j.detail : 'No se ha podido borrar la cuenta')
        return
      }
      const correo = session?.data?.user?.email
      if (correo) olvidarCuenta(correo)
      await signOut({ callbackUrl: '/login?cuenta=borrada' })
    } catch {
      setError('No se ha podido conectar. Prueba otra vez.')
    } finally {
      setOcupado(false)
    }
  }

  const listo = contrasena.length > 0 && confirmo.trim().toUpperCase() === 'BORRAR'

  return (
    <section className="mx-auto mt-8 max-w-3xl border-t border-[#E6E8EE] px-4 pb-16 pt-6 sm:px-0">
      <h2 className="text-[15px] font-semibold text-[#0B1020]">Borrar mi cuenta</h2>
      {!abierto ? (
        <>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#4B5565]">
            Se borra tu cuenta de la escuela y todo tu avance. Esto no se puede deshacer.
          </p>
          <button type="button" onClick={() => setAbierto(true)} className="mt-3 text-[14px] font-semibold text-[#B42318] hover:underline">
            Quiero borrar mi cuenta
          </button>
        </>
      ) : (
        <div className="mt-3 space-y-3">
          <ul className="list-disc space-y-1 pl-5 text-[13.5px] leading-relaxed text-[#374151]">
            <li>No podrás volver a entrar con esta cuenta.</li>
            <li>Se borran tu progreso, tus notas, tus tareas, tus mensajes y lo que has publicado.</li>
            <li>Tus consultas del tablón se quedan, pero sin tu nombre.</li>
            <li>Tus pagos y facturas se guardan, porque la ley lo exige.</li>
            <li>Si pagas a plazos, los pagos no se paran solos: escríbenos a info@holandesnawar.com.</li>
          </ul>
          <label className="block">
            <span className="text-[13px] font-semibold text-[#0a1656]">Tu contraseña</span>
            <input
              type="password"
              autoComplete="current-password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E2E8F4] bg-white px-3 py-2.5 text-[15px] outline-none focus:border-[#4da3ff]"
            />
          </label>
          <label className="block">
            <span className="text-[13px] font-semibold text-[#0a1656]">Escribe BORRAR para confirmar</span>
            <input
              value={confirmo}
              onChange={(e) => setConfirmo(e.target.value)}
              autoCapitalize="characters"
              className="mt-1 w-full rounded-lg border border-[#E2E8F4] bg-white px-3 py-2.5 text-[15px] outline-none focus:border-[#4da3ff]"
            />
          </label>
          {error ? <p className="text-[13.5px] text-[#B42318]">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!listo || ocupado}
              onClick={borrar}
              className="rounded-lg bg-[#B42318] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-40"
            >
              {ocupado ? 'Borrando…' : 'Borrar mi cuenta para siempre'}
            </button>
            <button type="button" onClick={() => setAbierto(false)} className="rounded-lg border border-[#E2E8F4] px-4 py-2.5 text-[14px] font-semibold text-[#374151]">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
