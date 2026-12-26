'use client'
import React, { useEffect, useState } from 'react'
import { Check, Loader2, Mail } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { verifyEmail } from '@services/auth/auth'
import MarcoAcceso, { AvisoAcceso, BotonIr } from '@components/Auth/MarcoAcceso'

interface VerifyEmailClientProps {
    org: any
}

function VerifyEmailClient(_: VerifyEmailClientProps) {
    const searchParams = useSearchParams()
    const token = searchParams.get('token') || ''
    const userUuid = searchParams.get('user') || ''
    const orgUuid = searchParams.get('org') || ''

    const [isVerifying, setIsVerifying] = useState(true)
    const [success, setSuccess] = useState(false)

    useEffect(() => {
        const verify = async () => {
            if (!token || !userUuid || !orgUuid) {
                setIsVerifying(false)
                return
            }

            try {
                const res = await verifyEmail(token, userUuid, orgUuid)
                if (res.success) {
                    setSuccess(true)
                }
            } catch {
                /* se queda en «No hemos podido verificar» */
            } finally {
                setIsVerifying(false)
            }
        }

        verify()
    }, [token, userUuid, orgUuid])

    return (
        <MarcoAcceso>
            {isVerifying ? (
                <>
                    <span className="ac-icono"><Loader2 className="animate-spin" strokeWidth={1.8} /></span>
                    <h1>Un momento, <span>estamos verificando tu correo.</span></h1>
                </>
            ) : success ? (
                <AvisoAcceso icono={<Check strokeWidth={2.6} />} titulo={['Tu correo', 'está verificado.']}>
                    <p className="ac-texto">Ya puedes entrar en tu escuela.</p>
                    <BotonIr href="/login">Iniciar sesión</BotonIr>
                </AvisoAcceso>
            ) : (
                <AvisoAcceso icono={<Mail strokeWidth={1.8} />} titulo={['No hemos podido', 'verificar tu correo.']}>
                    <p className="ac-texto">Puede que el enlace haya caducado. Inicia sesión y pide que te mandemos otro.</p>
                    <BotonIr href="/login">Iniciar sesión</BotonIr>
                </AvisoAcceso>
            )}
        </MarcoAcceso>
    )
}

export default VerifyEmailClient
