import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import PerfilPage from '@components/Pages/Perfil/PerfilPage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Mi perfil' }

/**
 * `/perfil` (04/12/2026, EN PRUEBAS, estilo Circle): mi actividad, mis
 * publicaciones, mis comentarios y mis puntos. Quién la ve lo decide el
 * servidor (`/novedades/org/{id}/perfil`).
 */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/perfil')}`)
  }
  return <PerfilPage />
}
