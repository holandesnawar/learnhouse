'use client'
import React from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useFormik } from 'formik'
import { resetPassword } from '@services/auth/auth'
import { useTranslation } from 'react-i18next'
import MarcoAcceso, { AvisoAcceso, BotonEnviar, BotonIr, Campo, CampoClave, ReglasClave } from '@components/Auth/MarcoAcceso'
import { falloCorreo, fallosClave } from '@/lib/nawar/clave'

interface ResetPasswordClientProps {
  org: any
}

function ResetPasswordClient({ org }: ResetPasswordClientProps) {
  const { t } = useTranslation()
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const searchParams = useSearchParams()
  const reset_code = searchParams.get('resetCode') || ''
  const email = searchParams.get('email') || ''
  const [error, setError] = React.useState('')
  const [hecho, setHecho] = React.useState(false)

  const formik = useFormik({
    initialValues: {
      email: email,
      new_password: '',
      confirm_password: '',
      reset_code: reset_code,
    },
    validate: (v) => {
      const f: Record<string, string> = { ...fallosClave(v.new_password, v.confirm_password) }
      const c = falloCorreo(v.email)
      if (c) f.email = c
      if (!v.reset_code) f.reset_code = 'Escribe el código del correo.'
      return f
    },
    enableReinitialize: true,
    onSubmit: async (values) => {
      setIsSubmitting(true)
      setError('')
      try {
        const res = await resetPassword(
          values.email,
          values.new_password,
          org?.id,
          values.reset_code
        )
        if (res.status == 200) {
          setHecho(true)
        } else if (res.status === 0) {
          setError('No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.')
        } else {
          const detail = res.data?.detail
          const msg =
            typeof detail === 'string'
              ? detail
              : detail && typeof detail.message === 'string'
                ? detail.message
                : typeof res.data === 'string' && res.data
                  ? res.data
                  : t('auth.error_generic')
          setError(msg)
        }
      } catch (e) {
        // Never leave the button stuck on "loading": surface a friendly error
        // if the request itself fails (network, non-JSON 5xx, etc.).
        setError(t('auth.error_generic'))
      } finally {
        setIsSubmitting(false)
      }
    },
  })

  if (hecho) {
    return (
      <MarcoAcceso>
        <AvisoAcceso icono={<Check strokeWidth={2.6} />} titulo={['Contraseña', 'cambiada.']}>
          <p className="ac-texto">Ya puedes entrar en tu escuela con la nueva.</p>
          <BotonIr href={`/login?email=${encodeURIComponent(formik.values.email)}`}>Iniciar sesión</BotonIr>
        </AvisoAcceso>
      </MarcoAcceso>
    )
  }

  const err = (k: 'email' | 'reset_code' | 'new_password' | 'confirm_password') => formik.touched[k] && (formik.errors[k] as string)
  return (
    <MarcoAcceso>
      <Link href="/login" className="ac-volver">
        <ArrowLeft strokeWidth={2.2} /> Volver a iniciar sesión
      </Link>
      <h1>
        Introduce una <span>contraseña nueva.</span>
      </h1>
      <p className="ac-texto">Elige una nueva y vuelve a entrar con ella.</p>
      <form noValidate onSubmit={formik.handleSubmit}>
        {/* El correo y el código vienen en el enlace: solo se piden si faltan. */}
        <Campo nombre="Correo electrónico" error={err('email')}>
          <input type="email" name="email" autoComplete="username" readOnly={!!email} onChange={formik.handleChange} value={formik.values.email} />
        </Campo>
        {reset_code ? null : (
          <Campo nombre="Código del correo" error={err('reset_code')}>
            <input type="text" name="reset_code" autoComplete="one-time-code" onChange={formik.handleChange} value={formik.values.reset_code} />
          </Campo>
        )}
        <CampoClave
          nombre="Contraseña nueva"
          name="new_password"
          autoComplete="new-password"
          onChange={formik.handleChange}
          value={formik.values.new_password}
          error={err('new_password')}
        />
        <ReglasClave clave={formik.values.new_password} />
        <CampoClave
          nombre="Repite la contraseña"
          name="confirm_password"
          autoComplete="new-password"
          onChange={formik.handleChange}
          value={formik.values.confirm_password}
          error={err('confirm_password')}
        />
        {error ? (
          <p className="ac-error" role="alert">
            {error}
          </p>
        ) : null}
        <BotonEnviar yendo={isSubmitting}>{isSubmitting ? 'Guardando…' : 'Guardar contraseña'}</BotonEnviar>
      </form>
    </MarcoAcceso>
  )
}

export default ResetPasswordClient
