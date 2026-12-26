'use client'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import React, { useEffect, useState } from 'react'
import { Check, Mail } from 'lucide-react'
import { useOrg } from '@components/Contexts/OrgContext'
import FormularioRegistro from './FormularioRegistro'
import { useRouter, useSearchParams } from 'next/navigation'
import { validateInviteCode } from '@services/organizations/invites'
import { joinOrg } from '@services/organizations/orgs'
import { getAPIUrl, getUriWithOrg } from '@services/config/config'
import { useTranslation } from 'react-i18next'
import MarcoAcceso, { AvisoAcceso, BotonEnviar, Campo } from '@components/Auth/MarcoAcceso'

interface SignUpClientProps {
  org: any
}

function SignUpClient(props: SignUpClientProps) {
  const { t } = useTranslation()
  const session = useLHSession() as any
  const [joinMethod, setJoinMethod] = React.useState('open')
  const [inviteCode, setInviteCode] = React.useState('')
  const searchParams = useSearchParams()
  const inviteCodeParam = searchParams.get('inviteCode')

  useEffect(() => {
    if (props.org.config) {
      const config = props.org?.config?.config
      const isV2 = config?.config_version?.startsWith('2')
      const signupMode = isV2
        ? config?.admin_toggles?.members?.signup_mode
        : config?.features?.members?.signup_mode
      setJoinMethod(signupMode || 'open')
    }
    if (inviteCodeParam) {
      setInviteCode(inviteCodeParam)
    }
  }, [props.org, inviteCodeParam])

  return (
    <MarcoAcceso>
      {joinMethod == 'open' &&
        (session.status == 'authenticated' ? (
          <LoggedInJoinScreen inviteCode={inviteCode} org={props.org} />
        ) : (
          <FormularioRegistro />
        ))}
      {joinMethod == 'inviteOnly' &&
        (inviteCode ? (
          session.status == 'authenticated' ? (
            <LoggedInJoinScreen inviteCode={inviteCode} org={props.org} />
          ) : (
            <FormularioRegistro inviteCode={inviteCode} />
          )
        ) : (
          <NoTokenScreen org={props.org} />
        ))}
    </MarcoAcceso>
  )
}

interface JoinScreenProps {
  inviteCode: string
  org: any
}

const LoggedInJoinScreen = ({ inviteCode, org }: JoinScreenProps) => {
  const { t } = useTranslation()
  const session = useLHSession() as any
  const contextOrg = useOrg() as any
  const activeOrg = contextOrg || org
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  // Reenviar el correo de verificación, y saber si ya se pidió.
  const [enviandoVerificacion, setEnviandoVerificacion] = useState(false)
  const [verificacionEnviada, setVerificacionEnviada] = useState(false)
  const router = useRouter()

  /**
   * Pedir de verdad el correo de verificación.
   *
   * El endpoint contesta lo mismo exista o no la cuenta (y tiene su propio
   * límite de intentos), así que aquí no hay nada que distinguir: se avisa de
   * que se ha mandado y punto.
   */
  const reenviarVerificacion = async () => {
    const email = session?.data?.user?.email
    if (!email || enviandoVerificacion) return
    setEnviandoVerificacion(true)
    try {
      await fetch(`${getAPIUrl()}auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, org_id: activeOrg?.id }),
      })
    } catch {
      /* Da igual el motivo: el mensaje que se enseña es el mismo. */
    }
    setVerificacionEnviada(true)
    setEnviandoVerificacion(false)
  }

  const join = async () => {
    setIsSubmitting(true)
    setError('')
    setSuccess('')

    const res = await joinOrg(
      { org_id: activeOrg.id, user_id: session?.data?.user?.user_uuid, invite_code: inviteCode },
      null,
      session.data?.tokens?.access_token
    )

    if (res.success) {
      setSuccess(typeof res.data === 'string' ? res.data : t('auth.join_organization_success'))
      // Refresh session so the new org membership appears in session.data.roles
      await session.update?.(true)
      setTimeout(() => {
        router.push(getUriWithOrg(activeOrg.slug, '/'))
      }, 2000)
    } else {
      const detail = res.data?.detail
      let errorMsg = t('common.something_went_wrong')
      if (typeof detail === 'string') {
        errorMsg = detail
      } else if (Array.isArray(detail) && detail.length > 0) {
        errorMsg = detail[0]?.msg || t('common.something_went_wrong')
      }
      setError(errorMsg)
    }
    setIsSubmitting(false)
  }

  const user = session.data?.user
  const nombre = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username
  // Con la cuenta sin verificar no se puede unir: el botón pide el correo de
  // verdad y se dice con qué cuenta está, porque lo típico es tener otra abierta.
  if (user?.email_verified === false) {
    return (
      <AvisoAcceso icono={<Mail strokeWidth={1.8} />} titulo={['Antes,', 'verifica tu correo.']}>
        <p className="ac-texto">
          Has entrado como <b>{user?.email}</b>. Para unirte hay que verificar ese correo.
        </p>
        {verificacionEnviada ? (
          <p className="ac-texto" role="status">
            <b>Te lo hemos mandado.</b> Mira también en spam.
          </p>
        ) : (
          <button type="button" className="ac-btn" onClick={reenviarVerificacion} disabled={enviandoVerificacion}>
            {enviandoVerificacion ? 'Enviando…' : 'Mandarme el correo'}
          </button>
        )}
      </AvisoAcceso>
    )
  }
  if (success) {
    return (
      <AvisoAcceso icono={<Check strokeWidth={2.6} />} titulo={['Ya estás', 'dentro.']}>
        <p className="ac-texto">Te llevamos a la escuela…</p>
      </AvisoAcceso>
    )
  }
  return (
    <>
      <h1>
        Únete a <span>la escuela.</span>
      </h1>
      <p className="ac-texto">
        Vas a entrar como <b>{nombre}</b>
        {user?.email ? ` (${user.email})` : ''}.
      </p>
      <button type="button" className="ac-btn" onClick={join} disabled={isSubmitting}>
        {isSubmitting ? 'Un momento…' : 'Unirme'}
      </button>
      {error ? (
        <p className="ac-error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  )
}

interface NoTokenScreenProps {
  org: any
}

const NoTokenScreen = ({ org }: NoTokenScreenProps) => {
  const { t } = useTranslation()
  const session = useLHSession() as any
  const contextOrg = useOrg() as any
  const activeOrg = contextOrg || org
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const validateCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    setSuccess('')

    const res = await validateInviteCode(activeOrg?.id, inviteCode, session?.data?.tokens?.access_token)

    if (res.success) {
      setSuccess(t('auth.invite_code_valid'))
      setTimeout(() => {
        router.push(`/signup?inviteCode=${inviteCode}`)
      }, 1500)
    } else {
      setError(t('auth.invite_code_invalid'))
    }
    setIsSubmitting(false)
  }

  return (
    <>
      <h1>
        Necesitas <span>una invitación.</span>
      </h1>
      <p className="ac-texto">Escribe el código que te hemos mandado para crear tu cuenta.</p>
      <form noValidate onSubmit={validateCode}>
        <Campo nombre="Código de invitación" error={error}>
          <input type="text" autoComplete="off" onChange={(e) => setInviteCode(e.target.value)} value={inviteCode} required />
        </Campo>
        {success ? (
          <p className="ac-error" style={{ color: 'var(--clave)' }} role="status">
            {success}
          </p>
        ) : null}
        <BotonEnviar yendo={isSubmitting} disabled={!inviteCode}>
          Seguir
        </BotonEnviar>
      </form>
    </>
  )
}

export default SignUpClient
