import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import SesionClase from '@components/Pages/Clases/SesionClase'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Clase' }

/**
 * `/sesion/<curso>/<semana>`: una clase en directo en su propia página
 * (19/12/2026: «que se sepa que cada fecha es una clase… otro diseño más
 * profesional para entrar en la clase»). Antes, en «Clases anteriores», cada
 * clase se desplegaba dentro de la lista. Sin sesión, a entrar y de vuelta.
 */
export default async function Sesion(props: { params: Promise<{ courseuuid: string; semanaid: string }> }) {
  const { courseuuid, semanaid } = await props.params
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent(`/sesion/${courseuuid}/${semanaid}`)}`)
  }
  return <SesionClase courseuuid={courseuuid} semanaId={Number(semanaid)} />
}
