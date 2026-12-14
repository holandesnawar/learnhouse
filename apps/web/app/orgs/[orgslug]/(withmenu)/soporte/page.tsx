import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import SoportePage from '@components/Pages/Soporte/SoportePage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Ayuda y soporte' }

/** `/soporte` (14/12/2026): los canales de la escuela y las solicitudes de ayuda. */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/soporte')}`)
  }
  return <SoportePage />
}
