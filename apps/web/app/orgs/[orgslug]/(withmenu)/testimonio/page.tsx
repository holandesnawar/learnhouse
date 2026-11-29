import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import ResenaPage from '@components/Pages/Resena/ResenaPage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Tu testimonio' }

/**
 * `/testimonio` (29/11/2026; antes `/resena`, que ahora redirige aquí): el
 * alumno invitado deja su testimonio, por escrito o en vídeo, sin salir de la
 * escuela. Las invitaciones se mandan desde Panel → Alumnos → Reseñas.
 */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent('/testimonio')}`)
  }
  return <ResenaPage />
}
