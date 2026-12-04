import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import ClasificacionPage from '@components/Pages/Puntos/ClasificacionPage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Clasificación' }

/** `/clasificacion` (04/12/2026, lo nuevo): el podio del mes, desde la barra de arriba. */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/clasificacion')}`)
  }
  return <ClasificacionPage />
}
