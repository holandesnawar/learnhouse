'use client'
import { useEffect } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUserAvatarMediaDirectory } from '@services/media/media'
import { esApp } from '@/lib/nawar/app'
import { recordarCuenta } from '@/lib/nawar/cuentasApp'
import { nombreVerComo } from '@components/Objects/VerComo/VerComo'

/**
 * Dentro de la app, con la sesión abierta: apunta esta cuenta en el móvil para
 * que la próxima vez salga en «Iniciar sesión» (como Duolingo). Nunca la
 * contraseña. «Ver como» un alumno no se apunta: esa cuenta no es de quien
 * tiene el móvil.
 */
export default function RecordarCuenta() {
  const session = useLHSession() as any
  const u = session?.data?.user
  const email = u?.email
  useEffect(() => {
    if (!esApp() || session?.status !== 'authenticated' || !email || nombreVerComo()) return
    const nombre = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username || ''
    let foto: string | undefined
    const a = u.avatar_image
    if (typeof a === 'string' && a) {
      foto = /^https?:\/\//.test(a) ? a : u.user_uuid ? getUserAvatarMediaDirectory(u.user_uuid, a) : undefined
      if (foto && !/^https?:\/\//.test(foto)) foto = new URL(foto, window.location.origin).toString()
    }
    recordarCuenta({ email, nombre, foto, ultima: Date.now() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.status, email, u?.first_name, u?.last_name, u?.avatar_image])
  return null
}
