'use client'

/**
 * El marco de la entrada de la escuela (26/12/2026): el panel azul con el logo
 * y, al lado (debajo en el móvil), lo que toque. Lo usan entrar, contraseña
 * olvidada y nueva, crear cuenta, invitación, verificar el correo, bienvenida,
 * confirmar la llamada y la página que no existe. El diseño es el del chat de la
 * web (nawar-web, `acceso/[pantalla].astro`). Aquí no hay lógica: solo aspecto.
 */

import React from 'react'
import Link from 'next/link'
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import { BRAND, BRAND_SUPPORT_EMAIL } from '@/lib/brand'
import { useEsApp } from '@/lib/nawar/app'
import { REGLAS_CLAVE } from '@/lib/nawar/clave'
import './acceso.css'

const WEB = 'https://www.holandesnawar.com'

export function PanelLogo({ children }: { children?: React.ReactNode }) {
  const enApp = useEsApp()
  const dentro = (
    <>
      <img src={BRAND.n.oscuro} alt="" className="n" />
      <img src={BRAND.logo.oscuro} alt="Holandés Nawar" className="logo" width={302} height={80} />
    </>
  )
  // Dentro de la app no se lleva a la web (allí se vende la formación).
  if (children || enApp) return <div className="ac-panel">{dentro}{children}</div>
  return (
    <a href={`${WEB}/`} className="ac-panel" aria-label="Volver a la web de Holandés Nawar">
      {dentro}
    </a>
  )
}

/** «¿Necesitas ayuda? Escríbenos»: en la app, un correo; en la web, contacto. */
export function Ayuda({ texto = '¿Necesitas ayuda?' }: { texto?: string }) {
  const enApp = useEsApp()
  return (
    <p className="ac-ayuda">
      {texto} <a href={enApp ? `mailto:${BRAND_SUPPORT_EMAIL}` : `${WEB}/contacto`}>Escríbenos</a>
    </p>
  )
}

export default function MarcoAcceso({ children, ayuda = true }: { children: React.ReactNode; ayuda?: boolean }) {
  return (
    <div className="ac">
      <PanelLogo />
      <main className="ac-lado">
        <div className="ac-in">
          {children}
          {ayuda ? <Ayuda /> : null}
        </div>
      </main>
    </div>
  )
}

/** Un campo: su nombre, lo que se escribe y, si hace falta, qué está mal. */
export function Campo({ nombre, error, children }: { nombre: string; error?: string | false; children: React.ReactNode }) {
  return (
    <label className={`ac-campo${error ? ' mal' : ''}`}>
      <span className="nombre">{nombre}</span>
      {children}
      {error ? <span className="ac-fallo">{error}</span> : null}
    </label>
  )
}

export function CampoClave({
  nombre,
  error,
  ...input
}: { nombre: string; error?: string | false } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [ver, setVer] = React.useState(false)
  return (
    <Campo nombre={nombre} error={error}>
      <span className="ac-clave">
        <input {...input} type={ver ? 'text' : 'password'} placeholder="••••••••" />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVer((v) => !v)}
          aria-label={ver ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
        >
          {ver ? <EyeOff size={20} strokeWidth={1.8} /> : <Eye size={20} strokeWidth={1.8} />}
        </button>
      </span>
    </Campo>
  )
}

/** Lo que tiene que llevar la contraseña, que se va marcando al escribir. */
export function ReglasClave({ clave }: { clave: string }) {
  return (
    <ul className="ac-reglas" aria-label="Tu contraseña necesita">
      {REGLAS_CLAVE.map((r) => (
        <li key={r.id} className={r.vale(clave) ? 'ok' : ''}>
          {r.texto}
        </li>
      ))}
    </ul>
  )
}

/** El botón de enviar, con su «espera» dentro. */
export function BotonEnviar({ yendo, children, disabled }: { yendo?: boolean; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="submit" className="ac-btn" disabled={yendo || disabled}>
      {yendo ? <Loader2 className="animate-spin" /> : null}
      {children}
      {yendo ? null : <ArrowRight strokeWidth={2.2} />}
    </button>
  )
}

export function BotonIr({ href, children }: { href: string; children: React.ReactNode }) {
  const dentro = (
    <>
      {children} <ArrowRight strokeWidth={2.2} />
    </>
  )
  return href.startsWith('/') ? (
    <Link href={href} className="ac-btn">{dentro}</Link>
  ) : (
    <a href={href} className="ac-btn">{dentro}</a>
  )
}

/** Un aviso de una pantalla: icono, título (la segunda parte, en azul) y lo que toque hacer. */
export function AvisoAcceso({ icono, titulo, children }: { icono?: React.ReactNode; titulo: [string, string]; children: React.ReactNode }) {
  const h = React.useRef<HTMLHeadingElement>(null)
  // Al pasar del formulario a este aviso, que el lector de pantalla lo lea.
  React.useEffect(() => {
    h.current?.focus({ preventScroll: true })
  }, [])
  return (
    <>
      {icono ? <span className="ac-icono">{icono}</span> : null}
      <h1 ref={h} tabIndex={-1}>
        {titulo[0]} <span>{titulo[1]}</span>
      </h1>
      {children}
    </>
  )
}
