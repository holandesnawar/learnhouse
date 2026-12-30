'use client'
import FormLayout from '@components/Objects/StyledElements/Form/Form'
import * as Form from '@radix-ui/react-form'
import { useFormik } from 'formik'
import React, { useState, useEffect } from 'react'
import { AlertTriangle, Lock, Mail, Shield, X, Clock, Eye, EyeOff, ArrowRight } from 'lucide-react'
import { checkSSOEnabled, redirectToSSOLogin } from '@services/auth/sso'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@components/Contexts/AuthContext'
import { getLEARNHOUSE_TOP_DOMAIN_VAL, getDeploymentMode } from '@services/config/config'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useTranslation } from 'react-i18next'
import { resendVerificationEmail } from '@services/auth/auth'
import AuthShell from '@components/Auth/AuthShell'
import MarcoAcceso, { Ayuda, BotonEnviar, Campo, CampoClave } from '@components/Auth/MarcoAcceso'
import InstallAppPrompt from '@components/PWA/InstallAppPrompt'
import { useEsApp, barraEstado } from '@/lib/nawar/app'
import { olvidarEntrada } from '@/lib/nawar/espacioStore'
import { rutaParaVolver } from '@/lib/auth/volver'
import { CuentaApp, cuentasGuardadas, nombreDePila, olvidarCuenta } from '@/lib/nawar/cuentasApp'
import CuentasGuardadas, { Avatar } from './CuentasGuardadas'

/** El puente de después de entrar, con la ruta a la que volver si la hay. */
function puenteTrasEntrar(): string {
  const puente = `${window.location.origin}/redirect_from_auth`
  const volver = rutaParaVolver(new URLSearchParams(window.location.search).get('redirect'))
  return volver ? `${puente}?redirect=${encodeURIComponent(volver)}` : puente
}

interface LoginClientProps {
  org: any
}

const LoginClient = (props: LoginClientProps) => {
  const { t } = useTranslation()
  const { signIn } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [ssoEnabled, setSsoEnabled] = useState(false)
  const [ssoLoading, setSsoLoading] = useState(false)
  const enApp = useEsApp()
  // La pantalla de entrar DENTRO de la app (18/12/2026): blanca, con las cuentas
  // del móvil. En la web es la del marco nuevo (26/12/2026, `MarcoAcceso`).
  const c = {
    bloque: 'w-full',
    sub: 'text-center text-[15px] text-[#5B6382] mt-3 mb-7',
    label: 'text-[13px] font-semibold text-[#2B3150] tracking-[0.01em]',
    input:
      'w-full px-4 py-3.5 rounded-xl bg-white text-[#0B1033] placeholder:text-[#8A93A3] outline-none border border-[#DCE2EF] focus:border-[#0b2da0] focus:ring-[3px] focus:ring-[#0b2da0]/12 text-[16px] transition-colors',
    ojo: 'text-[#8A93A3] hover:text-[#0B1033]',
    error: 'text-xs text-rose-600',
    olvido: 'text-[13px] font-semibold text-[#0b2da0]',
    boton: 'mt-2 w-full inline-flex items-center justify-center gap-2.5 bg-[#0b2da0] active:bg-[#0a2690] text-white font-semibold py-3.5 rounded-xl transition-colors text-[16px]',
    ayuda: 'text-center text-[13px] text-[#6B7393]',
    ayudaLink: 'text-[#0b2da0] font-semibold',
  }
  useEffect(() => {
    if (enApp) barraEstado(true)
  }, [enApp])
  // Entrar otra vez = empezar por lo de cada uno (el equipo, en su sala).
  useEffect(() => olvidarEntrada(), [])
  // Las cuentas de este móvil (18/12/2026, como Duolingo): si hay, primero se
  // elige la cuenta y luego solo se pone la contraseña.
  const [cuentas, setCuentas] = useState<CuentaApp[]>([])
  const [vista, setVista] = useState<'cuentas' | 'form'>('form')
  const [elegida, setElegida] = useState<CuentaApp | null>(null)
  useEffect(() => {
    if (!enApp) return
    const l = cuentasGuardadas()
    setCuentas(l)
    let conCorreo = false
    try {
      conCorreo = !!new URLSearchParams(window.location.search).get('email')
    } catch {}
    if (l.length && !conCorreo) setVista('cuentas')
  }, [enApp])
  const router = useRouter();
  const session = useLHSession() as any;

  // Error state with type information
  const [error, setError] = useState('')
  const [errorType, setErrorType] = useState<string | null>(null)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)
  const [isResendingVerification, setIsResendingVerification] = useState(false)
  const [verificationResent, setVerificationResent] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [retryAfter, setRetryAfter] = useState<number | null>(null)

  const handleGoogleSignIn = () => {
    // Store org context in cookies before OAuth redirect
    if (props.org?.slug) {
      const topDomain = getLEARNHOUSE_TOP_DOMAIN_VAL();
      const isSecure = window.location.protocol === 'https:';
      const secureAttr = isSecure ? '; secure' : '';
      const baseAttributes = `; path=/; SameSite=Lax${secureAttr}`;
      const domainAttr = topDomain === 'localhost' ? '' : `; domain=.${topDomain}`;
      document.cookie = `LH_oauth_orgslug=${props.org.slug}${baseAttributes}${domainAttr}`;
      document.cookie = `LH_oauth_org_id=${props.org.id}${baseAttributes}${domainAttr}`;
    }
    // Use absolute URL with current origin for custom domain support
    signIn('google', { callbackUrl: puenteTrasEntrar() });
  };

  // Check if SSO is enabled for this organization (requires enterprise plan)
  useEffect(() => {
    const checkSSO = async () => {
      // SSO is only available for enterprise plan (requires EE or SaaS/enterprise)
      const orgConfig = props.org?.config?.config
      const plan = orgConfig?.plan ?? orgConfig?.cloud?.plan
      const mode = getDeploymentMode()
      if (mode === 'oss' || (mode === 'saas' && plan !== 'enterprise')) {
        setSsoEnabled(false)
        return
      }

      if (props.org?.slug) {
        try {
          const result = await checkSSOEnabled(props.org.slug)
          setSsoEnabled(result.sso_enabled)
        } catch (error) {
          // SSO not available, silently ignore
          console.debug('SSO check failed:', error)
        }
      }
    }
    checkSSO()
  }, [props.org?.slug, props.org?.config?.config?.plan, props.org?.config?.config?.cloud?.plan]) // eslint-disable-line

  const handleSSOLogin = async () => {
    setSsoLoading(true)
    try {
      await redirectToSSOLogin(props.org.slug)
    } catch (error: any) {
      setError(error.message || t('auth.sso_error'))
      setSsoLoading(false)
    }
  }

  const validate = (values: any) => {
    const errors: any = {}

    if (!values.email) {
      errors.email = t('validation.required')
    } else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(values.email)) {
      errors.email = t('validation.invalid_email')
    }

    if (!values.password) {
      errors.password = t('validation.required')
    } else if (values.password.length < 8) {
      errors.password = t('validation.password_min_length')
    }

    return errors
  }

  const handleResendVerification = async () => {
    if (!unverifiedEmail || !props.org?.id) return

    setIsResendingVerification(true)
    try {
      const res = await resendVerificationEmail(unverifiedEmail, props.org.id)
      if (res.success) {
        setVerificationResent(true)
      } else {
        setError(res.error || t('auth.resend_verification_failed'))
      }
    } catch (err) {
      setError(t('auth.resend_verification_failed'))
    } finally {
      setIsResendingVerification(false)
    }
  }

  const formik = useFormik({
    initialValues: {
      email: '',
      password: '',
    },
    validate,
    validateOnBlur: true,
    validateOnChange: true,
    onSubmit: async (values, {validateForm, setErrors, setSubmitting}) => {
      setIsSubmitting(true)
      setError('')
      setErrorType(null)
      setUnverifiedEmail(null)
      setVerificationResent(false)
      setShowErrorModal(false)
      setRetryAfter(null)

      const errors = await validateForm(values);
      if (Object.keys(errors).length > 0) {
        setErrors(errors);
        setSubmitting(false);
        setIsSubmitting(false);
        return;
      }

      // Use absolute URL with current origin for custom domain support
      const callbackUrl = puenteTrasEntrar();

      const res = await signIn('credentials', {
        redirect: false,
        email: values.email,
        password: values.password,
        callbackUrl
      });

      if (res && res.error) {
        // Try to parse the error message for error codes
        try {
          // The error from next-auth might contain our structured error
          const errorData = JSON.parse(res.error);
          if (errorData.code) {
            setErrorType(errorData.code);
            // Use our Spanish copy for known codes; never surface the backend's
            // English message (e.g. "Incorrect Email or password").
            if (errorData.code === 'EMAIL_NOT_VERIFIED') {
              setError(t('auth.email_not_verified_message'));
              setUnverifiedEmail(errorData.email || values.email);
            } else if (errorData.code === 'ACCOUNT_LOCKED') {
              setError(t('auth.account_locked_message'));
            } else if (errorData.code === 'RATE_LIMITED') {
              setError(t('auth.rate_limited_message'));
            } else {
              setError(t('auth.wrong_email_password'));
            }
            if (errorData.retry_after) {
              setRetryAfter(errorData.retry_after);
            }
          } else {
            setError(t('auth.wrong_email_password'));
          }
        } catch {
          // If parsing fails, check for specific error strings
          if (res.error.includes('EMAIL_NOT_VERIFIED')) {
            setErrorType('EMAIL_NOT_VERIFIED');
            setError(t('auth.email_not_verified_message'));
            setUnverifiedEmail(values.email);
          } else if (res.error.includes('ACCOUNT_LOCKED')) {
            setErrorType('ACCOUNT_LOCKED');
            setError(t('auth.account_locked_message'));
          } else if (res.error.includes('RATE_LIMITED')) {
            setErrorType('RATE_LIMITED');
            setError(t('auth.rate_limited_message'));
          } else {
            setError(t('auth.wrong_email_password'));
          }
        }
        setShowErrorModal(true);
        setIsSubmitting(false);
      } else {
        // First signIn already authenticated and set cookies — just redirect
        window.location.href = callbackUrl;
      }
    },
  })

  // El correo que trae la dirección (?email=…), p. ej. desde «Crea tu cuenta»
  // cuando el enlace ya se usó (23/11/2026): que no tenga que escribirlo.
  useEffect(() => {
    try {
      const e = new URLSearchParams(window.location.search).get('email')
      if (e && !formik.values.email) formik.setFieldValue('email', e)
    } catch {
      /* sin dirección: se escribe a mano */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // En la web (26/12/2026): el marco nuevo, con el fallo dicho debajo de los
  // campos y no en una franja arriba.
  if (!enApp) {
    const minutos = retryAfter ? ` ${t('auth.try_again_in', { minutes: Math.max(1, Math.ceil(retryAfter / 60)) })}` : ''
    const fallo = !showErrorModal || verificationResent
      ? ''
      : errorType === 'ACCOUNT_LOCKED' || errorType === 'RATE_LIMITED'
        ? `Demasiados intentos seguidos.${minutos || ' Espera unos minutos y vuelve a probar.'}`
        : error
    return (
      <MarcoAcceso ayuda={false}>
        <h1>
          Iniciar sesión <span>en tu escuela.</span>
        </h1>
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
          <CampoClave
            nombre="Contraseña"
            name="password"
            autoComplete="current-password"
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.password}
            error={formik.touched.password && (formik.errors.password as string)}
          />
          <Link href={formik.values.email ? `/forgot?email=${encodeURIComponent(formik.values.email)}` : '/forgot'} className="ac-olvido">
            ¿Olvidaste tu contraseña?
          </Link>
          {fallo ? (
            <p className="ac-error" role="alert">
              {fallo}{' '}
              {errorType === 'EMAIL_NOT_VERIFIED' ? (
                <button type="button" onClick={handleResendVerification} disabled={isResendingVerification}>
                  {isResendingVerification ? 'Enviando…' : 'Mándame otra vez el correo'}
                </button>
              ) : null}
            </p>
          ) : null}
          {verificationResent ? (
            <p className="ac-error" style={{ color: 'var(--clave)' }} role="status">
              Te lo hemos mandado otra vez. Mira también en spam.
            </p>
          ) : null}
          <BotonEnviar yendo={isSubmitting}>{isSubmitting ? 'Entrando…' : 'Entrar'}</BotonEnviar>
        </form>
        <InstallAppPrompt />
        <Ayuda texto="¿No puedes entrar?" />
        <a href="https://www.holandesnawar.com/formacion" className="ac-nuevo">
          <span>
            <b>¿Todavía no estudias con nosotros?</b>Mira cómo es la formación por dentro.
          </span>
          <ArrowRight strokeWidth={2.2} />
        </a>
      </MarcoAcceso>
    )
  }

  return (
    <AuthShell claro>
        {/* Error Top Bar */}
        {showErrorModal && (
          <div className={`
            arriba-fija-app absolute top-0 inset-x-0 z-10 w-full px-4 py-3 flex items-center justify-between gap-3 animate-in slide-in-from-top duration-200
            ${errorType === 'EMAIL_NOT_VERIFIED' && !verificationResent ? 'bg-amber-500 text-white' : ''}
            ${verificationResent ? 'bg-green-500 text-white' : ''}
            ${errorType === 'ACCOUNT_LOCKED' ? 'bg-red-500 text-white' : ''}
            ${errorType === 'RATE_LIMITED' ? 'bg-orange-500 text-white' : ''}
            ${error && !verificationResent && errorType !== 'EMAIL_NOT_VERIFIED' && errorType !== 'ACCOUNT_LOCKED' && errorType !== 'RATE_LIMITED' ? 'bg-red-500 text-white' : ''}
          `}>
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {errorType === 'EMAIL_NOT_VERIFIED' && !verificationResent && <Mail size={18} className="shrink-0" />}
              {verificationResent && <Mail size={18} className="shrink-0" />}
              {errorType === 'ACCOUNT_LOCKED' && <Lock size={18} className="shrink-0" />}
              {errorType === 'RATE_LIMITED' && <Clock size={18} className="shrink-0" />}
              {error && !verificationResent && errorType !== 'EMAIL_NOT_VERIFIED' && errorType !== 'ACCOUNT_LOCKED' && errorType !== 'RATE_LIMITED' && <AlertTriangle size={18} className="shrink-0" />}

              <div className="flex-1 min-w-0">
                {errorType === 'EMAIL_NOT_VERIFIED' && !verificationResent && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium">{t('auth.email_not_verified_message')}</span>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={isResendingVerification}
                      className="text-sm underline hover:no-underline disabled:opacity-50"
                    >
                      {isResendingVerification ? t('common.loading') : t('auth.resend_verification_email')}
                    </button>
                  </div>
                )}
                {verificationResent && (
                  <span className="text-sm font-medium">{t('auth.verification_email_resent')} - {t('auth.check_inbox_message')}</span>
                )}
                {errorType === 'ACCOUNT_LOCKED' && (
                  <span className="text-sm font-medium">
                    {t('auth.account_locked')}
                    {retryAfter ? ` · ${t('auth.try_again_in', { minutes: Math.max(1, Math.ceil(retryAfter / 60)) })}` : ''}
                  </span>
                )}
                {errorType === 'RATE_LIMITED' && (
                  <span className="text-sm font-medium">
                    {t('auth.rate_limited')}
                    {retryAfter ? ` · ${t('auth.try_again_in', { minutes: Math.max(1, Math.ceil(retryAfter / 60)) })}` : ''}
                  </span>
                )}
                {error && !verificationResent && errorType !== 'EMAIL_NOT_VERIFIED' && errorType !== 'ACCOUNT_LOCKED' && errorType !== 'RATE_LIMITED' && (
                  <span className="text-sm font-medium">{error}</span>
                )}
              </div>
            </div>

            <button
              onClick={() => {
                setShowErrorModal(false)
                if (verificationResent) setVerificationResent(false)
              }}
              className="p-1 hover:bg-white/20 rounded transition-colors shrink-0"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {vista === 'cuentas' ? (
          <CuentasGuardadas
            cuentas={cuentas}
            onElegir={(c) => {
              setElegida(c)
              formik.setFieldValue('email', c.email)
              formik.setFieldValue('password', '')
              setVista('form')
            }}
            onOtra={() => {
              setElegida(null)
              formik.setFieldValue('email', '')
              setVista('form')
            }}
            onQuitar={(email) => {
              const l = olvidarCuenta(email)
              setCuentas(l)
              if (!l.length) setVista('form')
            }}
          />
        ) : (
        <div className="relative z-0 w-full max-w-[420px] flex flex-col items-center gap-8">
          <div className={c.bloque}>
            <h1
              className="text-center font-bold leading-[1.1]"
              style={{
                fontFamily: 'var(--font-poppins), system-ui, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")',
                fontSize: 'clamp(26px, 4vw, 36px)',
                letterSpacing: '-0.03em',
              }}
            >
              <span
                style={{ color: '#0B1033' }}
              >
                {elegida ? 'Hola,' : 'Bienvenid@'}
              </span>{' '}
              <span style={{ color: '#0b2da0' }}>
                {elegida ? nombreDePila(elegida.nombre) || 'de vuelta' : 'de vuelta'}
              </span>
            </h1>
            {/* "Tu escuela", no "tu plataforma de alumno": la palabra del
                producto es escuela (y "plataforma de alumno" suena a programa,
                no a un sitio al que perteneces). `mt-4` en vez de `mt-2`: iba
                pegada al titular y se leía como parte de él. */}
            <p className={c.sub}>
              {elegida ? 'Pon tu contraseña para entrar.' : 'Accede a tu escuela.'}
            </p>

          <FormLayout onSubmit={formik.handleSubmit}>
            <div className="flex flex-col gap-4 text-left">
              {elegida ? (
                <div className="flex items-center gap-3 rounded-2xl border-2 border-[#E3E8F3] bg-white px-3.5 py-3">
                  {/* El correo va en un campo (escondido) para que el llavero
                      del iPhone sepa de qué cuenta es la contraseña. */}
                  <input type="email" name="email" autoComplete="username" value={elegida.email} readOnly tabIndex={-1} className="sr-only" aria-hidden />
                  <Avatar c={elegida} tam={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-[#0B1033] truncate">{elegida.nombre}</span>
                    <span className="block text-[13px] text-[#7A8299] truncate">{elegida.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setElegida(null)
                      formik.setFieldValue('email', '')
                      setVista(cuentas.length ? 'cuentas' : 'form')
                    }}
                    className="text-[13px] font-semibold text-[#0b2da0] shrink-0 active:opacity-60"
                  >
                    Cambiar
                  </button>
                </div>
              ) : (
              <Form.Field name="email" className="flex flex-col gap-1.5">
                <Form.Label className={c.label}>
                  {t('auth.email')}
                </Form.Label>
                <Form.Control asChild>
                  <input
                    type="email"
                    placeholder="tu@email.com"
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    value={formik.values.email}
                    autoComplete="email"
                    className={c.input}
                  />
                </Form.Control>
                {formik.touched.email && formik.errors.email && (
                  <p className={c.error}>{formik.errors.email as string}</p>
                )}
              </Form.Field>
              )}

              <Form.Field name="password" className="flex flex-col gap-1.5">
                <Form.Label className={c.label}>
                  {t('auth.password')}
                </Form.Label>
                <div className="relative">
                  <Form.Control asChild>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      autoFocus={!!elegida}
                      placeholder="••••••••"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.password}
                      className={`${c.input} pr-11`}
                    />
                  </Form.Control>
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    tabIndex={-1}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${c.ojo}`}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {formik.touched.password && formik.errors.password && (
                  <p className={c.error}>{formik.errors.password as string}</p>
                )}
              </Form.Field>

              {/* Aquí había una casilla "Recuérdame" que NO hacía nada: su
                  valor no se mandaba al entrar ni se guardaba en ningún sitio.
                  La sesión dura 30 días (`REFRESH_TOKEN_MAX_AGE`) marcaras o no.
                  Y como venía marcada por defecto, el único al que engañaba era
                  justo el que se molestaba en desmarcarla —alguien en un
                  ordenador prestado— que se iba creyendo que no quedaba la
                  sesión abierta. Una casilla que no hace nada es ruido; una que
                  promete lo contrario de lo que pasa es peor. */}
              <div className="flex items-center justify-end pt-1">
                <Link
                  href="/forgot"
                  className={`${c.olvido} transition-colors`}
                >
                  {t('auth.forgot_password')}
                </Link>
              </div>

              <Form.Submit asChild>
                <button className={c.boton}>
                  {isSubmitting ? t('common.loading') : (
                    <>
                      Entrar
                      <ArrowRight size={15} strokeWidth={2.5} />
                    </>
                  )}
                </button>
              </Form.Submit>

              {!elegida && cuentas.length ? (
                <button type="button" onClick={() => setVista('cuentas')} className="text-center text-[14px] font-semibold text-[#0b2da0] active:opacity-60">
                  Volver a mis cuentas
                </button>
              ) : null}
              <p className={c.ayuda}>
                ¿Problemas para entrar?{' '}
                <a
                  href="mailto:info@holandesnawar.com"
                  className={`${c.ayudaLink} transition-colors`}
                >
                  Escríbenos
                </a>
                .
              </p>
              {/* Las normas de la comunidad y la privacidad se aceptan al entrar (22/12/2026). */}
              <p className="text-center text-[12.5px] leading-relaxed text-[#4B5272]">
                Al entrar aceptas las{' '}
                <Link href="/auth/condiciones" className="font-semibold text-[#0b2da0]">condiciones de uso</Link> y la{' '}
                <Link href="/auth/privacidad" className="font-semibold text-[#0b2da0]">política de privacidad</Link>.
              </p>
            </div>
          </FormLayout>
          </div>

        </div>
        )}
    </AuthShell>
  )
}

export default LoginClient
