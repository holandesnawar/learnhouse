'use client'
import React from 'react'
import { Check, Mail } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useFormik } from 'formik'
import { estadoEnlaceAlta, resetPassword } from '@services/auth/auth'
import { useTranslation } from 'react-i18next'
import MarcoAcceso, { AvisoAcceso, BotonEnviar, BotonIr, Campo, CampoClave, ReglasClave } from '@components/Auth/MarcoAcceso'
import { useAuth } from '@components/Contexts/AuthContext'
import { fallosClave } from '@/lib/nawar/clave'

interface CrearCuentaClientProps {
  org: any
}

function CrearCuentaClient({ org }: CrearCuentaClientProps) {
  const { t } = useTranslation()
  const searchParams = useSearchParams()
  const reset_code = searchParams.get('resetCode') || ''
  const email = searchParams.get('email') || ''

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState('')
  const { signIn } = useAuth()
  // ⚠️ Un solo envío (14/10/2026). Antes, tras crear la cuenta, el formulario
  // seguía ahí con «Crear cuenta y entrar» activo: quien lo pulsaba otra vez
  // para entrar —o pulsaba dos veces— gastaba un código ya usado y veía
  // «caducado» aunque su contraseña ya estuviera puesta. Ahora el botón se
  // bloquea mientras envía y, al acabar, se entra solo en la escuela.
  const enviando = React.useRef(false)
  const [hecho, setHecho] = React.useState(false)
  // ¿El enlace sirve? (23/11/2026) Vale 15 días y no se gasta al usarlo: si
  // ya puso su contraseña, se le dice «entra con ella» en vez de «caducado».
  const [enlace, setEnlace] = React.useState<'cargando' | 'valido' | 'usado' | 'no_vale'>('cargando')
  const [ponerOtra, setPonerOtra] = React.useState(false)
  React.useEffect(() => {
    if (!email || !reset_code || !org?.id) {
      setEnlace('valido')
      return
    }
    let vivo = true
    estadoEnlaceAlta(email, org.id, reset_code).then((r) => {
      if (!vivo) return
      if (r.estado === 'usado') setEnlace('usado')
      else if (r.estado === 'caducado' || r.estado === 'no_valido') setEnlace('no_vale')
      else setEnlace('valido')
    })
    return () => {
      vivo = false
    }
  }, [email, reset_code, org?.id])
  const yaTiene = !hecho && !ponerOtra && (enlace === 'usado' || enlace === 'no_vale')
  const conCorreo = (ruta: string) => (email ? `${ruta}?email=${encodeURIComponent(email)}` : ruta)

  const formik = useFormik({
    initialValues: {
      email,
      new_password: '',
      confirm_password: '',
      reset_code,
    },
    validate: (v) => {
      const f: Record<string, string> = { ...fallosClave(v.new_password, v.confirm_password) }
      if (!v.email || !v.reset_code) f.new_password = 'Al enlace le falta algo. Ábrelo otra vez desde el correo.'
      return f
    },
    enableReinitialize: true,
    onSubmit: async (values) => {
      if (enviando.current || hecho) return
      enviando.current = true
      setIsSubmitting(true)
      setError('')
      const res = await resetPassword(
        values.email,
        values.new_password,
        org?.id,
        values.reset_code
      )
      if (res.status == 200) {
        setHecho(true)
        // Lo que promete el botón: crear la cuenta Y entrar.
        try {
          const puente = `${window.location.origin}/redirect_from_auth`
          const entrada = await signIn('credentials', {
            redirect: false,
            email: values.email,
            password: values.new_password,
            callbackUrl: puente,
          })
          if (entrada && !entrada.error) {
            window.location.href = puente
            return
          }
        } catch {
          /* si no entra solo, queda el botón de «Entrar» */
        }
        setIsSubmitting(false)
      } else {
        const detalle = res.data?.detail
        setError(
          typeof detalle === 'string'
            ? detalle
            : detalle?.message ?? t('auth.error_generic')
        )
        setIsSubmitting(false)
        enviando.current = false
      }
    },
  })

  if (yaTiene) {
    return (
      <MarcoAcceso>
        {enlace === 'usado' ? (
          <AvisoAcceso icono={<Check strokeWidth={2.6} />} titulo={['Ya creaste', 'tu contraseña.']}>
            <p className="ac-texto">Entra con tu correo y la contraseña que pusiste.</p>
            <BotonIr href={conCorreo('/login')}>Iniciar sesión</BotonIr>
            <button type="button" className="ac-otro" onClick={() => setPonerOtra(true)}>
              ¿No la recuerdas? Pon una nueva
            </button>
          </AvisoAcceso>
        ) : (
          <AvisoAcceso icono={<Mail strokeWidth={1.8} />} titulo={['Este enlace', 'ya no vale.']}>
            <p className="ac-texto">Si ya creaste tu contraseña, entra con ella. Si no la recuerdas, te mandamos un enlace nuevo.</p>
            <BotonIr href={conCorreo('/forgot')}>Pedir un enlace nuevo</BotonIr>
            <Link href={conCorreo('/login')} className="ac-otro">
              Iniciar sesión
            </Link>
          </AvisoAcceso>
        )}
      </MarcoAcceso>
    )
  }

  if (hecho) {
    return (
      <MarcoAcceso>
        <AvisoAcceso icono={<Check strokeWidth={2.6} />} titulo={['Tu cuenta', 'está creada.']}>
          <p className="ac-texto">
            {isSubmitting ? 'Hemos guardado tu contraseña. Entrando en tu escuela…' : 'Hemos guardado tu contraseña. Ya puedes entrar en tu escuela.'}
          </p>
          {isSubmitting ? null : <BotonIr href={conCorreo('/login')}>Entrar en la escuela</BotonIr>}
        </AvisoAcceso>
      </MarcoAcceso>
    )
  }

  const err = (k: 'new_password' | 'confirm_password') => formik.touched[k] && (formik.errors[k] as string)
  return (
    <MarcoAcceso>
      <h1>
        {ponerOtra ? 'Pon una' : 'Crea'}
        <span>{ponerOtra ? 'contraseña nueva.' : 'tu cuenta.'}</span>
      </h1>
      <p className="ac-texto">Elige una contraseña y ya puedes entrar en tu escuela.</p>
      <form noValidate onSubmit={formik.handleSubmit}>
        <Campo nombre="Correo electrónico">
          <input type="email" name="email" autoComplete="username" value={formik.values.email} readOnly />
        </Campo>
        <CampoClave
          nombre="Contraseña"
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
        <BotonEnviar yendo={isSubmitting}>{isSubmitting ? 'Creando tu cuenta…' : ponerOtra ? 'Guardar y entrar' : 'Crear cuenta y entrar'}</BotonEnviar>
      </form>
    </MarcoAcceso>
  )
}

export default CrearCuentaClient
