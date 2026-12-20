import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import MisPalabras from '@components/Pages/Palabras/MisPalabras'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Mis palabras' }

/** `/mis-palabras` (20/12/2026): las palabras que marcaste «No la domino». */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/mis-palabras')}`)
  }
  return <MisPalabras />
}
