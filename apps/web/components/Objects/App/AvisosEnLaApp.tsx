'use client'
import { useEffect } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { esApp } from '@/lib/nawar/app'
import { renovarEnApp } from '@components/Objects/AvisosMovil/avisosApp'

/** Dentro de la app, al entrar: mantiene al día el código de avisos de este móvil. */
export default function AvisosEnLaApp() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  useEffect(() => {
    if (!esApp() || !org?.id || !token) return
    let quitar = () => {}
    let vivo = true
    renovarEnApp(org.id, token).then((q) => {
      if (vivo) quitar = q
      else q()
    })
    return () => {
      vivo = false
      quitar()
    }
  }, [org?.id, token])
  return null
}
