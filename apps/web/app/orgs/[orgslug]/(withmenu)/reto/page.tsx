import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import RetoPage from '@components/Pages/Reto/RetoPage'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tu reto de la semana' }

/** `/reto` (23/12/2026, en pruebas). */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) redirect(`/login?redirect=${encodeURIComponent('/reto')}`)
  return <RetoPage />
}
