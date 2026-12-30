import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import InicioEquipo from '@components/Pages/Home/InicioEquipo'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Sala de profes' }

/**
 * `/equipo`: la sala de profes (08/11/2026). Es donde empieza el equipo al entrar;
 * esta dirección sirve para enlazar una pestaña (`?vista=tareas`, `manual`…).
 * El servidor solo deja ver sus datos al equipo de clases.
 */
export default async function Equipo({ params }: { params: Promise<{ orgslug: string }> }) {
  const { orgslug } = await params
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/equipo')}`)
  }
  return <InicioEquipo orgslug={orgslug} />
}
