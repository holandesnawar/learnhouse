'use client'

/**
 * Crear la cuenta con una invitación (profes, monitores y equipo). Los alumnos
 * no pasan por aquí: la suya se crea al pagar (`/auth/crear-cuenta`). Sin
 * código solo sale si la escuela tuviera el registro abierto.
 */

import React from 'react'
import { useFormik } from 'formik'
import { Mail } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { signup, signUpWithInviteCode } from '@services/auth/auth'
import { useOrg } from '@components/Contexts/OrgContext'
import { AvisoAcceso, BotonEnviar, BotonIr, Campo, CampoClave, ReglasClave } from '@components/Auth/MarcoAcceso'
import { claveVale, falloCorreo } from '@/lib/nawar/clave'

export default function FormularioRegistro({ inviteCode = '' }: { inviteCode?: string }) {
  const { t } = useTranslation()
  const org = useOrg() as any
  const correoDado = useSearchParams().get('email') || ''
  const [enviando, setEnviando] = React.useState(false)
  const [error, setError] = React.useState('')
  const [creada, setCreada] = React.useState('')

  const formik = useFormik({
    initialValues: {
      org_slug: org?.slug,
      org_id: org?.id,
      email: correoDado,
      password: '',
      username: '',
      bio: '',
      first_name: '',
      last_name: '',
    },
    validate: (v) => {
      const f: Record<string, string> = {}
      const c = falloCorreo(v.email)
      if (c) f.email = c
      if (!v.password) f.password = 'Escribe una contraseña.'
      else if (!claveVale(v.password)) f.password = 'A la contraseña le falta algo. Mira la lista.'
      if (!v.username) f.username = 'Escribe un nombre de usuario.'
      else if (v.username.length < 4) f.username = t('validation.username_min_length')
      return f
    },
    enableReinitialize: true,
    onSubmit: async (values) => {
      setError('')
      setEnviando(true)
      try {
        const res = inviteCode ? await signUpWithInviteCode(values, inviteCode) : await signup(values)
        const data = await res.json().catch(() => ({}))
        if (res.status === 200) setCreada(values.email)
        else setError(typeof data?.detail === 'string' ? data.detail : t('common.something_went_wrong'))
      } catch {
        setError('No se ha podido conectar. Vuelve a probar.')
      } finally {
        setEnviando(false)
      }
    },
  })

  if (creada) {
    return (
      <AvisoAcceso icono={<Mail strokeWidth={1.8} />} titulo={['Tu cuenta está creada.', 'Mira tu correo.']}>
        <p className="ac-texto">
          Hemos mandado un enlace a <b>{creada}</b> para verificarlo. Después ya puedes entrar.
        </p>
        <BotonIr href={`/login?email=${encodeURIComponent(creada)}`}>Iniciar sesión</BotonIr>
      </AvisoAcceso>
    )
  }

  const campo = (k: 'email' | 'first_name' | 'last_name' | 'username' | 'password') => ({
    name: k,
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    value: formik.values[k],
  })
  const err = (k: 'email' | 'username' | 'password') => formik.touched[k] && (formik.errors[k] as string)
  return (
    <>
      <h1>
        Crea <span>tu cuenta.</span>
      </h1>
      <form noValidate onSubmit={formik.handleSubmit}>
        <div className="ac-dos nombres">
          <Campo nombre="Nombre">
            <input type="text" autoComplete="given-name" {...campo('first_name')} />
          </Campo>
          <Campo nombre="Apellidos">
            <input type="text" autoComplete="family-name" {...campo('last_name')} />
          </Campo>
        </div>
        <Campo nombre="Correo electrónico" error={err('email')}>
          <input type="email" inputMode="email" autoComplete="email" placeholder="tu@correo.com" {...campo('email')} />
        </Campo>
        <Campo nombre="Nombre de usuario" error={err('username')}>
          <input type="text" autoComplete="off" autoCapitalize="none" {...campo('username')} />
        </Campo>
        <CampoClave nombre="Contraseña" autoComplete="new-password" {...campo('password')} error={err('password')} />
        <ReglasClave clave={formik.values.password} />
        {error ? (
          <p className="ac-error" role="alert">
            {error}
          </p>
        ) : null}
        <BotonEnviar yendo={enviando}>{enviando ? 'Creando tu cuenta…' : 'Crear cuenta'}</BotonEnviar>
      </form>
      <Link href="/login" className="ac-otro">
        Ya tengo cuenta
      </Link>
    </>
  )
}
