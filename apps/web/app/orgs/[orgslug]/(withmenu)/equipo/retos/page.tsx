import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import RetosEquipo from '@components/Pages/Reto/RetosEquipo'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Retos' }

/** `/equipo/retos`: corregir los retos, quién falta, las semanas y el banco. */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) redirect(`/login?redirect=${encodeURIComponent('/equipo/retos')}`)
  return <RetosEquipo />
}
