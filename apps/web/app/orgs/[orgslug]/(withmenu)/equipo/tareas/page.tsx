import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/server'
import TareasEscuela from '@components/Pages/Tareas/TareasEscuela'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tareas de los alumnos' }

/** `/equipo/tareas`: la tarea de la semana, por corregir y el progreso. */
export default async function Pagina() {
  const session = await getServerSession()
  if (!session?.tokens?.access_token) redirect(`/login?redirect=${encodeURIComponent('/equipo/tareas')}`)
  return <TareasEscuela />
}
