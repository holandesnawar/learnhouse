import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import RepasoDiario from '@components/Pages/Repaso/RepasoDiario'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Repaso diario' }

/** `/repaso` (20/12/2026): el repaso diario de 5 minutos. */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/repaso')}`)
  }
  return <RepasoDiario />
}
