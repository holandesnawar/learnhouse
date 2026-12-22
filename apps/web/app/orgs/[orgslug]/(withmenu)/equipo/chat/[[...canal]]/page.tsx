import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import ChatEquipo from '@components/Pages/Equipo/ChatEquipo'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Chat del equipo' }

/**
 * `/equipo/chat` y `/equipo/chat/<canal>`: el chat del equipo (22/12/2026).
 * Quién entra lo decide el servidor (services/equipo/chat_equipo.py).
 */
export default async function PaginaChatEquipo(props: { params: Promise<{ canal?: string[] }> }) {
  const { canal } = await props.params
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent(`/equipo/chat${canal?.[0] ? `/${canal[0]}` : ''}`)}`)
  }
  return <ChatEquipo canal={canal?.[0] || ''} />
}
