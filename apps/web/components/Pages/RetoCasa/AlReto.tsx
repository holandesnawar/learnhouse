'use client'
/**
 * Quien hace el reto tiene cuenta, pero no es de la escuela: al entrar va a su casa
 * (`/auth/reto`) en vez de a un Inicio vacío. A quien sí es de la escuela no le hace nada.
 */
import { useEffect } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { pedir } from '@components/Pages/RetoVoz/comun'

export default function AlReto() {
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const roles = session?.data?.roles
  const suelto = session?.status === 'authenticated' && Array.isArray(roles) && !roles.length && !session?.data?.user?.is_superadmin
  useEffect(() => {
    if (!suelto || !token) return
    void pedir<{ token: string }>('/mio', { sesion: token })
      .then((x) => {
        if (x.token) window.location.replace('/auth/reto')
      })
      .catch(() => {})
  }, [suelto, token])
  return null
}
