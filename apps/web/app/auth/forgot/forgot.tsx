'use client'
import React from 'react'
import { ArrowLeft, Mail } from 'lucide-react'
import Link from 'next/link'
import { useFormik } from 'formik'
import { sendResetLink } from '@services/auth/auth'
import { useTranslation } from 'react-i18next'
import MarcoAcceso, { AvisoAcceso, BotonEnviar, BotonIr, Campo } from '@components/Auth/MarcoAcceso'
import { falloCorreo } from '@/lib/nawar/clave'

interface ForgotPasswordClientProps {
  org: any
}

function ForgotPasswordClient({ org }: ForgotPasswordClientProps) {
  const { t } = useTranslation()
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState('')
  // El correo al que se ha mandado: con él puesto se enseña «Mira tu correo».
  const [enviadoA, setEnviadoA] = React.useState('')

  const formik = useFormik({
    initialValues: { email: '' },
    validate: ({ email }) => {
      const f = falloCorreo(email)
      return f ? { email: f } : {}
    },
    validateOnBlur: true,
    onSubmit: async (values) => {
      setIsSubmitting(true)
      setError('')
      try {
        const res = await sendResetLink(values.email, org?.id)
        if (res.status == 200) {
          setEnviadoA(values.email)
        } else if (res.status === 0) {
          setError('No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.')
        } else if (res.status >= 500) {
          setError('Ahora mismo no podemos mandar el correo. Vuelve a probar en unos minutos.')
        } else {
          const detail = res.data?.detail
          const msg =
            typeof detail === 'string'
              ? detail
              : detail && typeof detail.message === 'string'
                ? detail.message
                : t('auth.error_generic')
          setError(msg)
        }
      } catch (e) {
        setError(t('auth.error_generic'))
      } finally {
        setIsSubmitting(false)
      }
    },
  })

  // El correo que trae la dirección (?email=…), p. ej. desde «Crea tu cuenta»
  // cuando el enlace ya se usó (23/11/2026): que no tenga que escribirlo.
  React.useEffect(() => {
    try {
      const e = new URLSearchParams(window.location.search).get('email')
      if (e && !formik.values.email) formik.setFieldValue('email', e)
    } catch {
      /* sin dirección: se escribe a mano */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (enviadoA) {
    return (
      <MarcoAcceso>
        <AvisoAcceso icono={<Mail strokeWidth={1.8} />} titulo={['Mira', 'tu correo.']}>
          <p className="ac-texto">
            Si tienes cuenta con <b>{enviadoA}</b>, te llegará un enlace para crear una contraseña nueva.
          </p>
          <p className="ac-texto">¿No lo ves? Mira en spam o en promociones. Suele tardar un minuto.</p>
          <BotonIr href={`/login?email=${encodeURIComponent(enviadoA)}`}>Volver a iniciar sesión</BotonIr>
          <button type="button" className="ac-otro" onClick={() => setEnviadoA('')}>
            Probar con otro correo
          </button>
        </AvisoAcceso>
      </MarcoAcceso>
    )
  }

  return (
    <MarcoAcceso>
      <Link href="/login" className="ac-volver">
        <ArrowLeft strokeWidth={2.2} /> Volver a iniciar sesión
      </Link>
      <h1>
        ¿Olvidaste tu <span>contraseña?</span>
      </h1>
      <p className="ac-texto">Escribe el correo con el que entras y te mandamos un enlace para crear una nueva.</p>
      <form noValidate onSubmit={formik.handleSubmit}>
        <Campo nombre="Correo electrónico" error={formik.touched.email && (formik.errors.email as string)}>
          <input
            type="email"
            name="email"
            inputMode="email"
            placeholder="tu@correo.com"
            autoComplete="email"
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.email}
          />
        </Campo>
        {error ? (
          <p className="ac-error" role="alert">
            {error}
          </p>
        ) : null}
        <BotonEnviar yendo={isSubmitting}>{isSubmitting ? 'Enviando…' : 'Enviar enlace'}</BotonEnviar>
      </form>
    </MarcoAcceso>
  )
}

export default ForgotPasswordClient
