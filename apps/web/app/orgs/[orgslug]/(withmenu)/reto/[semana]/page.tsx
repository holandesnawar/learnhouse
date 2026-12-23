import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import RetoDetalle from '@components/Pages/Reto/RetoDetalle'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tu reto' }

/** `/reto/<semana>`: un reto, su grabación y el chat con el profe. */
export default async function Pagina({ params }: { params: Promise<{ semana: string }> }) {
  const { semana } = await params
  const session = await getServerSession()
  if (!session?.tokens?.access_token) redirect(`/login?redirect=${encodeURIComponent(`/reto/${semana}`)}`)
  return <RetoDetalle semanaId={semana} />
}
