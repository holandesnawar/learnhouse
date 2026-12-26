import { redirect } from 'next/navigation'

/** «Mis consultas» es ahora la pestaña «Mías» del tablón (26/12/2026). La
 *  dirección sigue porque la llevan los correos ya enviados. */
export default function MisConsultasPage() {
  redirect('/consultas?ver=mias')
}
