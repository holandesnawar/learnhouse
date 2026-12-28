'use client'

/**
 * El reto de 7 días para hablar holandés (nació el 10/11/2026 como «Mijn eerste
 * week»; rehecho el 26/12/2026: con voz, conversaciones y ejercicios).
 *
 * En la misma dirección:
 * - Sin enlace personal: las preguntas de Rida (`RetoVoz/Preguntas`).
 * - Con enlace (`?t=…`, o el que guarda el navegador): primero se graba su voz
 *   de hoy y luego sus siete días, cada uno a pantalla completa (`DiaPasos`).
 *   Quien se apuntó en holandesnawar.com/reto contesta antes las preguntas.
 * - Desde un correo de systeme.io (`?correo=…`): su reto si este navegador lo
 *   recuerda; si no, el final de su WhatsApp (`RetoVoz/Volver`).
 *
 * ⚠️ Mientras está cerrado (Panel → Ventas → Reto de 7 días) solo se apunta
 * quien está en pruebas. El contenido lo arma el servidor: de un día cerrado no
 * llegan ni las frases.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Check, LockSimple, Play } from '@phosphor-icons/react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { BOTON, BOTON_2, Ondas, POPPINS, Rida, base, callar, diaLargo, pedir, sonar, useSuena, type Plan } from '@components/Pages/RetoVoz/comun'
import Preguntas from '@components/Pages/RetoVoz/Preguntas'
import Volver from '@components/Pages/RetoVoz/Volver'
import DiaPasos, { Cierre } from '@components/Pages/RetoVoz/DiaPasos'
import { Comparacion, GrabarTexto } from '@components/Pages/RetoVoz/AntesDespues'
import Armazon, { PaginaConCandado, useEscuela, type Seccion } from './armazon'

const CLAVE_TOKEN = 'nawar.reto.token'
type Estado = { abierto: boolean; salida: string; prueba: boolean }

export default function PrimeraSemana() {
  const params = useSearchParams()
  const session = useLHSession() as any
  const sesion: string = session?.data?.tokens?.access_token || ''
  const [token, setToken] = useState<string | null>(null)
  const [listo, setListo] = useState(false)
  const [estado, setEstado] = useState<Estado | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState(0)
  const [seccion, setSeccion] = useState<Seccion>('semana')
  const [volver, setVolver] = useState(false)
  // Lo que tiene candado sale de la escuela de verdad (nombres y cifras).
  const escuela = useEscuela()

  useEffect(() => {
    let guardado = ''
    try {
      guardado = localStorage.getItem(CLAVE_TOKEN) || ''
    } catch {}
    // `?nuevo=1`: empezar otra vez aunque el navegador recuerde un reto (para probarlo).
    setToken(params.get('t') || (params.get('nuevo') ? '' : guardado) || null)
    setVolver(params.has('correo'))
    setListo(true)
  }, [params])
  useEffect(() => {
    pedir<Estado>('/estado', { sesion })
      .then(setEstado)
      .catch(() => setEstado({ abierto: false, salida: '', prueba: false }))
  }, [sesion])
  useEffect(() => {
    if (!token) return setPlan(null)
    let vivo = true
    pedir<Plan>(`/plan/${encodeURIComponent(token)}`, { sesion })
      .then((p) => vivo && (setPlan(p), setError('')))
      .catch((e) => vivo && setError(e?.message || 'No se ha podido abrir tu reto.'))
    return () => {
      vivo = false
    }
  }, [token, sesion])

  const entrar = useCallback((t: string) => {
    try {
      localStorage.setItem(CLAVE_TOKEN, t)
      window.history.replaceState(null, '', `${window.location.pathname}?t=${encodeURIComponent(t)}`)
    } catch {}
    setPlan(null)
    setToken(t)
    window.scrollTo(0, 0)
  }, [])
  const salir = useCallback(() => {
    try {
      localStorage.removeItem(CLAVE_TOKEN)
      window.history.replaceState(null, '', window.location.pathname)
    } catch {}
    setError('')
    setToken(null)
  }, [])
  const llamar = useCallback(() => {
    if (!plan || !token) return
    pedir(`/plan/${encodeURIComponent(token)}/llamada`, { metodo: 'POST' }).catch(() => {})
    window.open(plan.llamada, '_blank', 'noopener')
  }, [plan, token])
  const terminar = useCallback(
    async (dia: number) => {
      try {
        setPlan(await pedir<Plan>(`/plan/${encodeURIComponent(token || '')}/hecho`, { metodo: 'POST', cuerpo: { dia }, sesion }))
        return true
      } catch (e: any) {
        setError(e?.message || 'No se ha podido guardar.')
        return false
      }
    },
    [token, sesion]
  )

  if (!listo || !estado) return <div className="fixed inset-0 bg-white" data-cargando="" />
  const dia = plan?.dias.find((d) => d.n === abierto)
  // La llamada no se ofrece hasta que ha probado de verdad: primero, el regalo.
  const conLlamada = !!plan && plan.hechos >= 3
  return (
    <Armazon
      nombre={plan?.nombre || ''}
      escuela={escuela}
      seccion={seccion}
      onSeccion={setSeccion}
      dias={(plan?.dias || []).map((d) => ({ n: d.n, titulo: d.titulo, abierto: d.abierto, hecho: d.hecho }))}
      diaElegido={plan?.toca || 0}
      onDia={(n) => plan?.dias.find((d) => d.n === n)?.abierto && setAbierto(n)}
      onLlamada={conLlamada ? llamar : undefined}
    >
      {seccion !== 'semana' ? (
        <PaginaConCandado seccion={seccion} escuela={escuela} onLlamada={conLlamada ? llamar : undefined} onEmpezar={() => setSeccion('semana')} />
      ) : (
        <div className="min-h-[calc(100dvh-3.5rem)] bg-white">
          {token ? (
            plan?.sin_preguntas ? (
              <Preguntas utm={params} salida={plan.empieza} token={token} nombre={plan.nombre} onListo={entrar} onPlan={setPlan} />
            ) : plan ? (
              <MiReto token={token} sesion={sesion} plan={plan} error={error} onPlan={setPlan} onDia={setAbierto} onLlamada={llamar} />
            ) : error ? (
              <Aviso texto={error} boton="Volver a empezar" onClick={salir} />
            ) : (
              <div data-cargando="" className="h-40" />
            )
          ) : volver ? (
            <Volver correo={params.get('correo') || ''} onListo={entrar} onNuevo={estado.abierto || estado.prueba ? () => setVolver(false) : undefined} />
          ) : estado.abierto || estado.prueba ? (
            <>
              <Preguntas utm={params} salida={estado.abierto ? estado.salida : ''} onListo={entrar} />
              <p className="px-5 pb-12 text-center text-[14.5px] text-[#3D4560]">
                ¿Ya te apuntaste?{' '}
                <button type="button" onClick={() => setVolver(true)} className="font-semibold text-[#0b2da0]">
                  Entrar en mi reto
                </button>
              </p>
            </>
          ) : (
            <Aviso texto="El reto de 7 días abre muy pronto. Síguenos en Instagram y te avisamos." />
          )}
        </div>
      )}
      {token && plan && dia ? (
        <DiaPasos
          key={dia.n}
          token={token}
          sesion={sesion}
          dia={dia}
          plan={plan}
          onPlan={setPlan}
          onLlamada={llamar}
          onTerminar={() => terminar(dia.n)}
          onCerrar={() => {
            callar()
            setAbierto(0)
            window.scrollTo(0, 0)
          }}
        />
      ) : null}
    </Armazon>
  )
}

function Aviso({ texto, boton, onClick }: { texto: string; boton?: string; onClick?: () => void }) {
  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <Rida>{texto}</Rida>
      {boton ? (
        <button onClick={onClick} className={`${BOTON} mt-6`}>
          {boton}
        </button>
      ) : null}
    </div>
  )
}

/* ── Mi reto: la voz de hoy y los siete días ─────────────────────────── */

function MiReto({ token, sesion, plan, error, onPlan, onDia, onLlamada }: { token: string; sesion: string; plan: Plan; error: string; onPlan: (p: Plan) => void; onDia: (n: number) => void; onLlamada: () => void }) {
  const [saltada, setSaltada] = useState(false)
  const suena = useSuena()
  const sinVoz = !plan.voz.inicio
  const completo = plan.hechos >= 7
  const toca = plan.dias.find((d) => d.n === plan.toca)

  // Lo primero de todo: su voz de hoy, antes de enseñarle nada.
  if (sinVoz && !saltada && !plan.hechos)
    return (
      <div className="mx-auto w-full max-w-[600px] px-5 pb-10 pt-8 sm:px-6 sm:pt-12">
        <GrabarTexto
          token={token}
          sesion={sesion}
          cual="inicio"
          voz={plan.voz}
          titulo={`${plan.nombre}, antes de enseñarte nada…`}
          mensaje="Lee esto en voz alta, como te salga. No te lo pongo en audio a propósito: quiero tu voz de hoy. El día 7 lees lo mismo y oímos las dos."
          onPlan={onPlan}
          onSaltar={() => setSaltada(true)}
        />
      </div>
    )

  return (
    <div className="mx-auto w-full max-w-[680px] px-5 pb-16 pt-8 sm:px-6 sm:pt-12">
      {plan.todo_abierto ? <p className="mb-6 text-[13.5px] text-[#8A6A2A]">En pruebas: ves los siete días abiertos. Quien se apunte verá uno nuevo cada día.</p> : null}
      <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0B1020] sm:text-[38px]" style={POPPINS}>
        {completo ? `Lo has hecho, ${plan.nombre}.` : plan.empieza ? `Todo listo, ${plan.nombre}.` : plan.hechos ? `Hola otra vez, ${plan.nombre}.` : `Tus siete días, ${plan.nombre}.`}
      </h1>
      <p className="mt-2.5 text-[17px] leading-relaxed text-[#0B1020]">
        {completo
          ? `Siete días y ${plan.frases} frases.`
          : plan.empieza
            ? `Empezamos el ${diaLargo(plan.empieza)}. Ese día se abre el primero.`
            : plan.hechos
              ? `Llevas ${plan.hechos} de 7 días y ${plan.frases} frases.`
              : 'Unos diez minutos al día. Hoy, el primero.'}
      </p>
      {error ? <p className="mt-3 text-[15px] text-[#B91C1C]">{error}</p> : null}

      {completo ? (
        <>
          <Cierre plan={plan} onLlamada={onLlamada} />
          <div className="mt-10">
            <Comparacion token={token} sesion={sesion} voz={plan.voz} nombre={plan.nombre} onPlan={onPlan} />
          </div>
        </>
      ) : toca?.abierto && !toca.hecho ? (
        <button type="button" onClick={() => onDia(toca.n)} className={`${BOTON} mt-6`}>
          Empezar el día {toca.n}: {toca.titulo.toLowerCase()}
        </button>
      ) : null}

      <ol className="mt-9 divide-y divide-[#EDF0F6] border-y border-[#EDF0F6]">
        {plan.dias.map((d) => (
          <li key={d.n}>
            <button type="button" disabled={!d.abierto} onClick={() => onDia(d.n)} className="group flex w-full items-center gap-4 py-4 text-left">
              <span className={`w-7 shrink-0 text-center text-[24px] font-semibold tabular-nums ${d.abierto ? 'text-[#0b2da0]' : 'text-[#B4BDD0]'}`} style={POPPINS}>
                {d.n}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[17px] font-semibold leading-snug ${d.abierto ? 'text-[#0B1020] group-hover:text-[#0b2da0]' : 'text-[#7C8AA8]'}`}>{d.titulo}</span>
                <span className="block text-[14px] text-[#3D4560]">{d.abierto ? d.nl : `Se abre el ${diaLargo(d.se_abre)}`}</span>
              </span>
              {d.hecho ? <Check size={22} weight="bold" className="shrink-0 text-[#16A34A]" /> : !d.abierto ? <LockSimple size={19} className="shrink-0 text-[#B4BDD0]" /> : null}
            </button>
          </li>
        ))}
      </ol>

      {plan.voz.inicio && !completo ? (
        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
          <button type="button" onClick={() => void sonar(`${base()}/plan/${encodeURIComponent(token)}/voz/inicio?v=${encodeURIComponent(plan.voz.inicio?.at || '')}`, 'inicio')} className={BOTON_2}>
            {suena === 'inicio' ? <Ondas className="text-[#0b2da0]" /> : <Play size={16} weight="fill" className="text-[#0b2da0]" />} Tu voz del primer día
          </button>
          <p className="min-w-0 flex-1 basis-[220px] text-[14.5px] leading-snug text-[#3D4560]">Guardada para el día 7.</p>
        </div>
      ) : sinVoz && !completo && !plan.hechos ? (
        <button type="button" onClick={() => setSaltada(false)} className={`${BOTON_2} mt-8`}>
          Grabar mi voz de hoy
        </button>
      ) : null}
      <p className="mt-10 text-[13.5px] leading-relaxed text-[#5A6480]">Guarda esta página: es tu enlace personal. Si la pierdes, entra con tu correo. ¿Dudas? info@holandesnawar.com</p>
    </div>
  )
}
