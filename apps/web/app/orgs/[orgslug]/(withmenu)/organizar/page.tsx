import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import OrganizarPage from '@components/Pages/Organizar/OrganizarPage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Grupos' }

/** `/organizar`: qué clases ve cada alumno y por qué grupo. */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/organizar')}`)
  }
  return <OrganizarPage />
}
