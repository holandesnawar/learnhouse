import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import NovedadesPage from '@components/Pages/Novedades/NovedadesPage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Novedades' }

/** `/novedades` (04/12/2026, EN PRUEBAS): lo nuevo de la escuela, como posts. */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/novedades')}`)
  }
  return <NovedadesPage />
}
