import type { Metadata } from 'next'
import Link from 'next/link'
import PaginaLegal from '@components/Legal/PaginaLegal'

export const metadata: Metadata = {
  title: 'Condiciones de uso — Holandés Nawar',
  description: 'Las normas de la escuela y la app de Holandés Nawar.',
}

export default function Condiciones() {
  return (
    <PaginaLegal titulo="Condiciones de uso de la escuela y la app" fecha="22 de diciembre de 2026">
      <p>
        Al entrar en la escuela de Holandés Nawar, en el navegador o en la app, aceptas estas condiciones. Son para usar la escuela; lo que compraste
        (precio, garantía y devoluciones) está en las condiciones de contratación que aceptaste al matricularte.
      </p>

      <h2>Tu cuenta</h2>
      <p>La cuenta es personal: no la compartas ni dejes tu contraseña a nadie. Si crees que alguien ha entrado con ella, avísanos.</p>

      <h2 id="comunidad">La comunidad: tolerancia cero</h2>
      <p>En los canales, los comentarios, las consultas y los mensajes no se admite:</p>
      <ul>
        <li>insultar, acosar, amenazar o discriminar a nadie;</li>
        <li>contenido sexual, violento, ilegal o que engañe a los demás;</li>
        <li>publicar datos o fotos de otra persona sin su permiso;</li>
        <li>publicidad o mensajes en masa.</li>
      </ul>
      <p>
        <b>No se tolera el contenido ofensivo ni a quien lo publica.</b> Revisamos lo que se reporta en menos de 24 horas, quitamos lo que no cumple
        y podemos cerrar la cuenta de quien lo haya publicado.
      </p>

      <h2>Reportar y bloquear</h2>
      <p>
        Mantén pulsado un mensaje, o toca los tres puntos, y elige «Reportar» o «Bloquear». Quien lo escribió no se entera. A una persona bloqueada
        dejas de leerla y no puede escribirte. También puedes escribirnos a{' '}
        <a href="mailto:info@holandesnawar.com">info@holandesnawar.com</a>.
      </p>

      <h2>Lo que publicas y el material del curso</h2>
      <p>
        Lo que escribes y grabas es tuyo. Nos dejas guardarlo y enseñarlo dentro de la escuela a quien corresponde. Las lecciones, los vídeos, las
        presentaciones y las grabaciones de las clases son de Holandés Nawar y son para tu estudio: no los copies, compartas ni publiques.
      </p>

      <h2>Las clases en directo</h2>
      <p>Las clases se graban para que las pueda ver tu grupo. Si no quieres salir, puedes entrar sin cámara.</p>

      <h2 id="sorteo">El sorteo de cada mes</h2>
      <ul>
        <li>Lo organiza Holandés Nawar. Participan los alumnos con cuenta activa; el equipo de la escuela, no.</li>
        <li>No hay que pagar nada para participar: cada 10 puntos que sumas estudiando durante el mes te dan una papeleta.</li>
        <li>Al terminar el mes se elige a una persona al azar entre todas las papeletas. El premio y la fecha salen en la tarjeta del sorteo.</li>
        <li>Avisamos a quien gana dentro de la escuela.</li>
        <li>Apple y Google no patrocinan este sorteo ni participan en él.</li>
      </ul>

      <h2>Si algo cambia</h2>
      <p>
        Si cambiamos algo importante de estas condiciones, te lo diremos en la escuela. Qué hacemos con tus datos está en la{' '}
        <Link href="/auth/privacidad">política de privacidad</Link>. Se aplica la ley de los Países Bajos, sin quitarte los derechos que te da la ley
        del país donde vives.
      </p>

      <p>Holandés Nawar, Kemphaan 11, 5165KH Waspik, Países Bajos · <a href="mailto:info@holandesnawar.com">info@holandesnawar.com</a></p>
    </PaginaLegal>
  )
}
