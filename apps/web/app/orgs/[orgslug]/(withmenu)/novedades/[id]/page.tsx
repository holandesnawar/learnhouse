import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import NovedadPage from '@components/Pages/Novedades/NovedadPage'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Novedades' }

/** `/novedades/<id>` (04/12/2026): una novedad, como un post. `nueva` = escribir una. */
export default async function Pagina(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params
  const session = await getServerSession()
  if (!session?.tokens?.access_token) {
    redirect(`/login?redirect=${encodeURIComponent(`/novedades/${id}`)}`)
  }
  return <NovedadPage id={id} />
}
