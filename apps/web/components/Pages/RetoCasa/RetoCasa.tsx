'use client'
/**
 * El reto de 7 días, en una casa (30/12/2026). Dirección: `/auth/reto`.
 *
 * Una casa de canal de noche, abierta por la mitad: cada cuarto es un sitio donde a la
 * persona le falta el holandés. Contesta (`Preguntas`), ve su semana día a día, crea
 * su cuenta y, desde entonces, cada día hecho enciende un cuarto (`MiCasa`).
 *
 * - `?t=` su enlace personal · `?ok=` el de confirmar el correo · `?nuevo=1` empezar
 *   otra vez aunque el navegador recuerde un reto. Con la sesión abierta, el suyo.
 * - `?correo=` (los botones de los correos de systeme.io) o «Ya lo he empezado»: entra con
 *   el final de su WhatsApp (`Volver`). `?r=&de=&v=&m=`: lo que manda la página de la web,
 *   holandesnawar.com/reto (`lib/nawar/casa/desdeLaWeb.ts`).
 * - ⚠️ Cerrado, solo entran administradores, la lista de pruebas y Testers. Se abre en Panel
 *   → Ventas → Reto de 7 días. `/auth/primera-semana` trae aquí; el reto de antes se guarda
 *   en `/auth/primera-semana?antes=1`.
 * - El sonido, en `lib/nawar/casa/sonido.ts`; la casa, en `escena.ts`; lo que se
 *   pregunta, en `preguntas.ts`; lo que dice la voz, en `voces.ts`. Los siete días los
 *   arma la API (`services/reto/`).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useAuth } from '@components/Contexts/AuthContext'
import { pedir, type Plan } from '@components/Pages/RetoVoz/comun'
import { BRAND } from '@/lib/brand'
import { EscenaCasa } from '@/lib/nawar/casa/escena'
import { EfectosCasa } from '@/lib/nawar/casa/efectos'
import { SonidoCasa } from '@/lib/nawar/casa/sonido'
import Preguntas from './Preguntas'
import MiCasa, { type Velo } from './MiCasa'
import { Titulo } from './piezas'
import Volver from './Volver'
import './casa.css'

const CLAVE = 'nawar.reto.token'

export default function RetoCasa() {
  const params = useSearchParams()
  const session = useLHSession() as any
  const { signIn } = useAuth() as any
  const sesion: string = session?.data?.tokens?.access_token || ''
  const cargandoSesion = session?.status === 'loading'
  const marco = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const toque = useRef<((c: string) => void) | null>(null)
  const [escena, setEscena] = useState<EscenaCasa | null>(null)
  const [sonido] = useState(() => new SonidoCasa())
  const [mudo, setMudo] = useState(false)
  const [lista, setLista] = useState(false)
  const [velo, setVelo] = useState<Velo>('')
  const [cab, setCab] = useState<{ v: number; atras: (() => void) | null }>({ v: 0, atras: null })
  const [estado, setEstado] = useState<{ casa: boolean; prueba: boolean; salida: string } | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [error, setError] = useState('')
  const [volver, setVolver] = useState(params.has('correo'))

  useEffect(() => {
    if (!marco.current) return
    const e = new EscenaCasa(marco.current, (c) => toque.current?.(c))
    e.alEncender = () => sonido.interruptor()
    const ef = lienzo.current ? new EfectosCasa(lienzo.current) : null
    if (ef) {
      ef.alEstallar = () => sonido.cohete()
      e.efectos = ef
      ef.nieve(true)
    }
    setEscena(e)
    let vivo = true
    void e.lista().then(() => vivo && setLista(true))
    return () => {
      vivo = false
      e.quitar()
      ef?.quitar()
      sonido.cerrar()
    }
  }, [sonido])

  // Quién es: su enlace, el del correo, lo que recuerda el navegador o su sesión.
  useEffect(() => {
    if (cargandoSesion) return
    let vivo = true
    void (async () => {
      const e = await pedir<{ casa: boolean; prueba: boolean; salida: string }>('/estado', { sesion }).catch(() => ({ casa: false, prueba: false, salida: '' }))
      if (!vivo) return
      let t = params.get('t') || ''
      if (params.get('ok')) t = (await pedir<{ token: string }>('/confirmar', { metodo: 'POST', cuerpo: { firma: params.get('ok') } }).catch((x) => (setError(x.message), { token: '' }))).token
      if (!t && !params.get('nuevo')) {
        try {
          t = localStorage.getItem(CLAVE) || ''
        } catch {}
        if (!t && sesion) t = (await pedir<{ token: string }>('/mio', { sesion }).catch(() => ({ token: '' }))).token
      }
      if (!vivo) return
      setEstado(e)
      setToken((ya) => ya || t || null)
      if (t) {
        try {
          localStorage.setItem(CLAVE, t)
          if (params.get('ok')) window.history.replaceState(null, '', window.location.pathname)
        } catch {}
      }
    })()
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargandoSesion, sesion])
  useEffect(() => {
    if (!token) return
    let vivo = true
    pedir<Plan>(`/plan/${encodeURIComponent(token)}`, { sesion })
      .then((p) => vivo && (setPlan(p), setError('')))
      .catch((e) => vivo && setError(e?.message || 'No se ha podido abrir tu reto.'))
    return () => {
      vivo = false
    }
  }, [token, sesion])

  const onAvance = useCallback((v: number, atras: (() => void) | null, x: Velo) => {
    setCab({ v, atras })
    setVelo(x)
  }, [])
  const onListo = useCallback(
    (t: string, entrar?: { email: string; clave: string }) => {
      try {
        localStorage.setItem(CLAVE, t)
        window.history.replaceState(null, '', window.location.pathname)
      } catch {}
      setCab({ v: 1, atras: null })
      setToken(t)
      // Entra también con su cuenta, para que otro día le baste el correo.
      if (entrar && signIn) void signIn('credentials', { redirect: false, email: entrar.email, password: entrar.clave }).catch(() => {})
    },
    [signIn]
  )
  const otraVez = () => {
    try {
      localStorage.removeItem(CLAVE)
    } catch {}
    window.location.href = window.location.pathname
  }

  const listo = lista && !!escena && !!estado && (!token || !!plan || !!error)
  const puede = !!estado?.casa
  return (
    <main className="cs">
      <div className="cs-marco">
        <div ref={marco} style={{ position: 'absolute', inset: 0 }} />
        <div className={`cs-velo ${volver && !token ? 'todo' : velo}`} />
        <canvas ref={lienzo} className="cs-efectos" aria-hidden />
        {listo && escena ? (
          <>
            <header className="cs-cab">
              {!token && puede && !volver ? (
                <div className="cs-bar">
                  <i style={{ width: `${cab.v * 100}%` }} />
                </div>
              ) : null}
              <div className="cs-fila">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {cab.atras && !token ? (
                    <button type="button" className="cs-ic" style={{ marginLeft: -13 }} aria-label="Atrás" onClick={() => { sonido.clic(); cab.atras?.() }}>
                      <ArrowLeft size={22} weight="bold" />
                    </button>
                  ) : null}
                  <img src={BRAND.logo.oscuro} alt="Holandés Nawar" />
                </div>
                <button type="button" className="cs-ic" style={{ marginRight: -10 }} aria-label={mudo ? 'Poner el sonido' : 'Quitar el sonido'} onClick={() => { sonido.silencio(!mudo); setMudo(!mudo) }}>
                  {mudo ? <SpeakerSlash size={23} /> : <SpeakerHigh size={23} />}
                </button>
              </div>
            </header>
            {token && plan ? (
              <MiCasa token={token} sesion={sesion} plan={plan} escena={escena} sonido={sonido} onPlan={setPlan} onVelo={setVelo} />
            ) : error ? (
              <div className="cs-ui" style={{ justifyContent: 'flex-end' }}>
                <div>
                  <Titulo>No hemos podido entrar</Titulo>
                  <p className="cs-sub">{error}</p>
                  <button type="button" className="cs-go" style={{ marginTop: 20 }} onClick={otraVez}>
                    Empezar de nuevo
                  </button>
                </div>
              </div>
            ) : volver ? (
              <Volver correo={params.get('correo') || ''} onListo={(t) => onListo(t)} onNuevo={puede ? () => setVolver(false) : undefined} />
            ) : puede ? (
              <Preguntas escena={escena} sonido={sonido} utm={params as unknown as URLSearchParams} sesion={sesion} yo={session?.data?.user} prueba={estado.prueba} salida={estado.prueba ? '' : estado.salida} toque={toque} onAvance={onAvance} onListo={onListo} onVolver={() => (sonido.clic(), setVolver(true))} />
            ) : (
              <div className="cs-ui">
                <div>
                  <Titulo>Abrimos muy pronto</Titulo>
                  <p className="cs-sub">El reto de 7 días para hablar holandés empieza en enero. Síguenos en Instagram y te avisamos.</p>
                </div>
              </div>
            )}
          </>
        ) : null}
        <div className={`cs-carga${listo ? ' f' : ''}`} data-cargando={listo ? undefined : ''}>
          <img src={BRAND.n.oscuro} alt="" width={64} />
        </div>
      </div>
    </main>
  )
}
