import type { Metadata } from 'next'
import Link from 'next/link'
import PaginaLegal from '@components/Legal/PaginaLegal'

export const metadata: Metadata = {
  title: 'Privacidad — Holandés Nawar',
  description: 'Qué datos guarda la escuela y la app de Holandés Nawar, para qué y cómo se borran.',
}

// ⚠️ Si se añade un servicio nuevo que reciba datos de los alumnos, va en esta
// lista. Es también la dirección de privacidad de App Store y Google Play.
export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de privacidad de la escuela y la app" fecha="22 de diciembre de 2026">
      <p>
        Esta página explica qué datos guardamos cuando usas la escuela de Holandés Nawar, en el navegador o en la app, para qué los
        usamos y cómo puedes verlos, corregirlos o borrarlos.
      </p>

      <h2>Quién es el responsable</h2>
      <p>
        Holandés Nawar, Kemphaan 11, 5165KH Waspik, Países Bajos. Para cualquier cosa sobre tus datos, escríbenos a{' '}
        <a href="mailto:info@holandesnawar.com">info@holandesnawar.com</a>.
      </p>

      <h2>Qué guardamos</h2>
      <ul>
        <li><b>Tu cuenta:</b> nombre, correo, teléfono si nos lo diste, foto si la pones y tu contraseña cifrada.</li>
        <li><b>Tu avance:</b> las lecciones y ejercicios que haces, tus fallos, tus notas y subrayados, tu plan de estudio y los días que entras.</li>
        <li><b>Lo que escribes o grabas:</b> tareas, notas de voz, mensajes, publicaciones, comentarios, consultas, fotos y archivos que subes.</li>
        <li><b>Las clases en directo:</b> cuánto rato estuviste en la sala. Las clases se graban para que las pueda ver tu grupo.</li>
        <li><b>Tu matrícula:</b> qué compraste, los pagos y las facturas. Los datos de tu tarjeta los tiene Stripe, nosotros no los vemos.</li>
        <li><b>Tu móvil:</b> si activas los avisos, un código para poder mandártelos. Y, si algo falla, qué pantalla falló.</li>
      </ul>

      <h2>La cámara, el micrófono, las fotos y los avisos</h2>
      <p>
        La app solo los usa cuando tú lo pides: la cámara y el micrófono en las clases en directo, en las notas de voz, en los ejercicios de hablar y
        si grabas un testimonio; las fotos, cuando eliges una para subirla. Puedes quitar cada permiso en los ajustes de tu móvil.
      </p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Para darte la formación que compraste: clases, corrección, consultas, comunidad y certificado.</li>
        <li>Para avisarte de tus clases, tus correcciones y tus pagos.</li>
        <li>Para cuidar la comunidad y revisar lo que se reporta.</li>
        <li>Para cumplir con la ley, por ejemplo guardando las facturas.</li>
      </ul>
      <p>No vendemos tus datos, no hay publicidad dentro de la escuela y la app no te sigue en otras apps ni webs.</p>

      <h2>Quién nos ayuda</h2>
      <p>Usamos estos servicios, que tratan los datos solo para darnos el suyo. Algunos pueden guardarlos fuera de la Unión Europea, con las garantías que pide la ley.</p>
      <ul>
        <li>Railway y Cloudflare: donde está alojada la escuela y sus copias de seguridad.</li>
        <li>Daily: las clases en directo y sus grabaciones.</li>
        <li>Bunny: los vídeos.</li>
        <li>Supabase: las consultas.</li>
        <li>Stripe: los pagos y las facturas.</li>
        <li>Mollie y la empresa de financiación que elijas (Riverty, in3, Klarna, Billink o Alma), solo si financias el pago por ahí: tu nombre, correo, teléfono y dirección.</li>
        <li>Resend y systeme.io: los correos.</li>
        <li>Calendly: las llamadas que reservas.</li>
        <li>Google Firebase y Apple: los avisos en el móvil.</li>
        <li>ElevenLabs: la voz que lee las palabras y los textos de las lecciones.</li>
      </ul>

      <h2>Quién ve lo tuyo dentro de la escuela</h2>
      <p>
        Lo que publicas en la comunidad y en el tablón de consultas lo ven los demás alumnos, con tu nombre. Tus tareas, tus notas de voz, tus
        mensajes y las consultas que marcas como privadas solo los veis tú y el equipo.
      </p>

      <h2>Cuánto tiempo</h2>
      <p>
        Mientras tengas cuenta. Si la borras, se borra lo que has hecho en la escuela; en las copias de seguridad desaparece en unos 30 días. Las
        facturas y los pagos se guardan el tiempo que obliga la ley.
      </p>

      <h2>Borrar tu cuenta</h2>
      <p>
        En la app: Más → Mi cuenta → Borrar mi cuenta, abajo del todo. Si no puedes entrar, mira{' '}
        <Link href="/auth/borrar-cuenta">cómo pedir que la borremos</Link>.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes pedirnos ver tus datos, corregirlos, borrarlos, llevártelos o que dejemos de usarlos para algo. Escríbenos a{' '}
        <a href="mailto:info@holandesnawar.com">info@holandesnawar.com</a>. Si crees que no lo hacemos bien, puedes reclamar ante la autoridad
        neerlandesa de protección de datos, la Autoriteit Persoonsgegevens, o la de tu país.
      </p>

      <h2>Menores</h2>
      <p>Si tienes menos de 16 años, necesitamos el permiso de tu padre, madre o tutor.</p>

      <p>Las normas de la escuela están en las <Link href="/auth/condiciones">condiciones de uso</Link>.</p>
    </PaginaLegal>
  )
}
