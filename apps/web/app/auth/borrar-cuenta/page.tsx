import type { Metadata } from 'next'
import Link from 'next/link'
import PaginaLegal from '@components/Legal/PaginaLegal'

export const metadata: Metadata = {
  title: 'Borrar tu cuenta — Holandés Nawar',
  description: 'Cómo borrar tu cuenta de la escuela Holandés Nawar y qué datos se borran.',
}

// Google Play pide una dirección pública donde pedir el borrado sin la app.
export default function BorrarCuentaPagina() {
  return (
    <PaginaLegal titulo="Borrar tu cuenta de Holandés Nawar" fecha="App «Nawar» y app.holandesnawar.com">
      <h2>Desde la app</h2>
      <p>Entra con tu cuenta y toca tu foto, arriba a la derecha, y luego «Ajustes de la cuenta». Abajo del todo está «Borrar mi cuenta». Se borra en el momento.</p>

      <h2>Sin la app</h2>
      <p>
        Escríbenos a{' '}
        <a href="mailto:info@holandesnawar.com?subject=Borrar%20mi%20cuenta&body=Quiero%20que%20borr%C3%A9is%20mi%20cuenta%20de%20la%20escuela.">
          info@holandesnawar.com
        </a>{' '}
        desde el correo con el que entras, con el asunto «Borrar mi cuenta». Lo hacemos en 30 días como mucho y te lo confirmamos.
      </p>

      <h2>Qué se borra</h2>
      <p>Tu cuenta, tu foto, tu avance, tus notas, tus tareas y notas de voz, tus mensajes y lo que has publicado y comentado.</p>

      <h2>Qué se queda</h2>
      <ul>
        <li>Los pagos y las facturas, el tiempo que obliga la ley.</li>
        <li>Tus consultas del tablón, sin tu nombre ni tu correo, para que la respuesta siga sirviendo a los demás.</li>
        <li>Las copias de seguridad, que se borran solas en unos 30 días.</li>
      </ul>
      <p>
        Si pagas a plazos, borrar la cuenta no para los pagos: dínoslo en el mismo correo. Más detalles en la{' '}
        <Link href="/auth/privacidad">política de privacidad</Link>.
      </p>
    </PaginaLegal>
  )
}
