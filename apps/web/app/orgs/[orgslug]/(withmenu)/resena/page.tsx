import { redirect } from 'next/navigation'

/**
 * `/resena` → `/testimonio` (29/11/2026). Se queda para los enlaces y los
 * avisos de la campana que ya se mandaron con la dirección vieja.
 */
export default function Pagina() {
  redirect('/testimonio')
}
