import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

/** `/soporte` (14/12/2026): desde el mismo día lo de ayuda va por Consultas
 *  (con la casilla de privada). Los enlaces viejos llevan allí. */
export default async function Pagina({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams
  redirect(s ? `/consultas?privada=${encodeURIComponent(s)}` : '/consultas')
}
