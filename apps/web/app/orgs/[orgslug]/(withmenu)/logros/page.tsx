import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import LogrosPage from '@components/Pages/Puntos/LogrosPage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Logros' }

/**
 * `/logros` (29/11/2026, EN PRUEBAS): nivel, ranking, sorteo e insignias.
 * Quién la ve lo decide el servidor (`/puntos/org/{id}/mios`).
 */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/logros')}`)
  }
  return <LogrosPage />
}
