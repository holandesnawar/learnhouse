'use client'
/**
 * «Para hoy» en el panel (24/12/2026): la lista de `Pages/Equipo/ParaHoy.tsx`
 * con los botones que solo tiene un administrador (su ficha, sus pagos), y
 * el mismo «qué hacer ahora» dentro de la ficha del alumno.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import ParaHoy from '@components/Pages/Equipo/ParaHoy'
import { BOTON, LoQueSabemos, QueHacer, SusSemanas } from '@components/Pages/Equipo/ParaHoyCaso'
import { getParaHoy, type DatosHoy } from '@services/equipo/equipo'

// La ficha usa a su vez este archivo: se carga aparte para no hacer un círculo.
const FichaDeAlumno = dynamic(() => import('./Ficha').then((m) => m.FichaDeAlumno), { ssr: false })

export default function ParaHoyPanel() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token = session?.data?.tokens?.access_token
  const [ficha, setFicha] = useState<{ id: number; nombre: string } | null>(null)
  const [vuelta, setVuelta] = useState(0)
  if (!org?.id || !token) return null
  return (
    <>
      <ParaHoy
        key={vuelta}
        orgId={org.id}
        token={token}
        enlaces={(a) =>
          a.recomendacion.motivo === 'pago' ? (
            <Link href="/dash/estadisticas?tab=plazos" className={BOTON}>
              Ir a Pagos a plazos
            </Link>
          ) : null
        }
        cabecera={(a) => (
          <button type="button" onClick={() => setFicha({ id: a.user_id, nombre: a.nombre })} className={`${BOTON} shrink-0`}>
            Ver su ficha
          </button>
        )}
      />
      {ficha ? (
        <FichaDeAlumno
          userId={ficha.id}
          nombre={ficha.nombre}
          onClose={() => {
            setFicha(null)
            setVuelta((v) => v + 1)
          }}
        />
      ) : null}
    </>
  )
}

/** En la ficha del alumno: qué hacer ahora, sus semanas y lo que se ha hecho. */
export function QueHacerFicha({
  orgId,
  userId,
  token,
  siNoHay,
  onPagos,
  onHecho,
}: {
  orgId: number
  userId: number
  token: string
  /** Lo que se enseña si no sale en la lista (cuentas del equipo, pruebas) o falla. */
  siNoHay: React.ReactNode
  onPagos: () => void
  onHecho?: () => void
}) {
  const [datos, setDatos] = useState<DatosHoy | null>(null)
  const [falla, setFalla] = useState(false)
  const cargar = useCallback(async () => {
    try {
      setDatos(await getParaHoy(orgId, token, userId))
      setFalla(false)
    } catch {
      setFalla(true)
    }
  }, [orgId, token, userId])
  useEffect(() => {
    if (orgId && token) cargar()
  }, [orgId, token, cargar])

  const a = datos?.alumnos[0]
  if (!a) return falla || datos ? siNoHay ? <div className="mt-6">{siNoHay}</div> : null : null
  return (
    <div className="mt-6 space-y-6">
      <QueHacer
        alumno={a}
        hoy={datos.hoy}
        orgId={orgId}
        token={token}
        onHecho={() => {
          cargar()
          onHecho?.()
        }}
        enlaces={
          a.recomendacion.motivo === 'pago' ? (
            <button type="button" onClick={onPagos} className={BOTON}>
              Ver sus pagos
            </button>
          ) : undefined
        }
      />
      <SusSemanas alumno={a} />
      <LoQueSabemos alumno={a} soy={datos.soy} orgId={orgId} token={token} onCambio={cargar} sinDatos />
    </div>
  )
}
