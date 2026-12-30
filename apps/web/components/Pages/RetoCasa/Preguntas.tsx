'use client'
/**
 * Las preguntas de la casa, una por pantalla: la cámara entra en el cuarto que
 * eligió, la luz sube o baja con lo que contesta y una voz se lo pregunta.
 * Al final, su semana día a día (`Semana`) y solo entonces sus datos (`Datos`).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { SpeakerHigh } from '@phosphor-icons/react'
import { pedir } from '@components/Pages/RetoVoz/comun'
import { CUARTOS, CUARTO_DE, cuartosDeLaSemana, type EscenaCasa } from '@/lib/nawar/casa/escena'
import type { SonidoCasa } from '@/lib/nawar/casa/sonido'
import { VOCES_POSIBLES, type IdVoz } from '@/lib/nawar/casa/voces'
import { AHORAS, ESCENA, FRENOS, HORAS, LUGARES, OFICIOS, OIDO, barajadas, luzDeHora, notaAnos, notaHora, type Motivo } from '@/lib/nawar/casa/preguntas'
import { Opciones, Pacto, Rueda, Titulo } from './piezas'
import { Dias, Semana, type Previa } from './Semana'
import Datos from './Datos'

export type Respuestas = { casa: true; motivo: Motivo | ''; trabajo: string; escena: string; decir: string; bloqueo: string; anos: number; tiempo: string; nivel: string; ahora: string; hora: number; pacto: boolean }
const VACIAS: Respuestas = { casa: true, motivo: '', trabajo: '', escena: '', decir: '', bloqueo: '', anos: 2, tiempo: '', nivel: '', ahora: '', hora: 21, pacto: false }
type Paso = 'intro' | 'lugar' | 'oficio' | 'escena' | 'decir' | 'freno' | 'anos' | 'oido' | 'ahora' | 'hora' | 'pacto' | 'dias' | 'semana' | 'datos'
type Decir = Record<string, { id: string; es: string; nl: string }[]>
const pasosDe = (r: Respuestas): Paso[] => ['intro', 'lugar', ...(r.motivo === 'trabajo' ? (['oficio'] as Paso[]) : []), 'escena', 'decir', 'freno', 'anos', 'oido', 'ahora', 'hora', 'pacto', 'dias', 'semana', 'datos']

type Props = {
  escena: EscenaCasa
  sonido: SonidoCasa
  utm: URLSearchParams
  sesion: string
  yo?: { first_name?: string; last_name?: string; email?: string }
  prueba: boolean
  toque: React.MutableRefObject<((c: string) => void) | null>
  onAvance: (v: number, atras: (() => void) | null, velo: '' | 'si' | 'todo') => void
  onHora: (color: string, v: number) => void
  onListo: (token: string, entrar?: { email: string; clave: string }) => void
}

export default function Preguntas({ escena, sonido, utm, sesion, yo, prueba, toque, onAvance, onHora, onListo }: Props) {
  const [r, setR] = useState<Respuestas>(VACIAS)
  const [paso, setPaso] = useState<Paso>('intro')
  const [fuera, setFuera] = useState(false)
  const [decir, setDecir] = useState<Decir>({})
  const [previa, setPrevia] = useState<Previa | null>(null)
  const [voz, setVoz] = useState(1)
  const ocupado = useRef(false)
  const pasos = pasosDe(r)
  const n = pasos.indexOf(paso)
  const motivo = (r.motivo || 'dia') as Motivo
  const cuarto = CUARTO_DE[motivo]

  useEffect(() => {
    pedir<{ decir: Decir }>('/casa').then((x) => setDecir(x.decir)).catch(() => {})
  }, [])

  const ir = useCallback(
    (a: Paso, espera = 0) => {
      if (ocupado.current) return
      ocupado.current = true
      setTimeout(() => {
        setFuera(true)
        sonido.paso()
        setTimeout(() => {
          setPaso(a)
          setFuera(false)
          ocupado.current = false
        }, 300)
      }, espera)
    },
    [sonido]
  )
  const siguiente = (nuevo: Respuestas, espera = 0) => {
    const l = pasosDe(nuevo)
    ir(l[l.indexOf(paso) + 1], espera)
  }
  /** Una respuesta: clic, la luz reacciona y se pasa solo. */
  const contestar = (cambio: Partial<Respuestas>, luzFinal = 0.75) => {
    const nuevo = { ...r, ...cambio }
    setR(nuevo)
    sonido.clic()
    if (paso !== 'ahora') {
      const c = CUARTO_DE[nuevo.motivo || 'dia']
      setTimeout(() => escena.encender(c, luzFinal), 130)
    }
    siguiente(nuevo, 760)
  }

  // Lo que pasa al entrar en cada pantalla: cámara, luces, voz y tensión.
  useEffect(() => {
    let vivo = true
    const dice = (id: IdVoz, espera?: number) => void sonido.dice(id, espera)
    const l = pasosDe(r)
    const i = l.indexOf(paso)
    const atras: Record<string, Paso | undefined> = { semana: 'pacto', dias: undefined }
    const previo = paso in atras ? atras[paso] : l[i - 1]
    onAvance(i / (l.length - 1), i > 1 && previo ? () => ir(previo) : null, paso === 'intro' || paso === 'pacto' ? '' : paso === 'semana' || paso === 'datos' ? 'todo' : 'si')
    onHora('#0b1230', 0)
    toque.current = null
    sonido.callar()
    if (paso === 'intro') {
      escena.solo({})
      escena.camara('casa')
    } else if (paso === 'lugar') {
      escena.camara('alto')
      escena.solo({}, 300)
      LUGARES.forEach((x, k) => setTimeout(() => vivo && escena.luz(x.cuarto, 0.5, 260), 300 + k * 260))
      toque.current = (c) => {
        const x = LUGARES.find((y) => y.cuarto === c)
        if (x) document.querySelector<HTMLButtonElement>(`[data-lugar] .cs-op:nth-child(${LUGARES.indexOf(x) + 1})`)?.click()
      }
      dice('entra')
      sonido.preparar('oficio', 'decir', 'freno')
    } else if (paso === 'oficio' || paso === 'escena' || paso === 'decir') {
      escena.solo({ [cuarto]: paso === 'escena' ? 0.34 : 0.62 })
      escena.camara(cuarto)
      sonido.tension(paso === 'escena' ? 0.65 : 0.4)
      dice(paso === 'escena' ? (`escena.${motivo}` as IdVoz) : paso)
      if (paso === 'oficio') sonido.preparar('escena.trabajo')
      if (paso === 'escena') sonido.preparar('decir', 'dicho')
      if (paso === 'decir') {
        ;(decir[motivo] || []).forEach((x) => sonido.prepararNl(x.nl))
        sonido.preparar('freno', 'anos')
      }
    } else if (paso === 'freno') {
      escena.solo({ [cuarto]: 0.3 })
      escena.camara(cuarto)
      sonido.tension(0.75)
      dice('freno')
      sonido.preparar('anos', 'oido')
    } else if (paso === 'anos') {
      escena.solo({ [cuarto]: 0.9 })
      escena.camara('alto')
      sonido.tension(0.5)
      dice('anos')
      sonido.preparar('oido', 'oido.si', 'oido.no')
      sonido.prepararNl(OIDO[motivo].nl, true)
    } else if (paso === 'oido') {
      escena.solo({ [cuarto]: 0.18 })
      escena.camara(cuarto)
      sonido.tension(0.3)
      sonido.preparar('ahora', 'hora')
    } else if (paso === 'ahora') {
      escena.solo({ [cuarto]: 0.7 })
      escena.camara('lejos')
      sonido.tension(0.8)
      dice('ahora')
      sonido.preparar('hora', 'pacto')
    } else if (paso === 'hora') {
      escena.solo({ [cuarto]: 0.8 })
      escena.camara('alto')
      onHora(...luzDeHora(r.hora))
      sonido.tension(0.45)
      dice('hora')
      sonido.preparar('pacto', 'semana')
    } else if (paso === 'pacto') {
      escena.solo({})
      escena.camara('casa')
      sonido.tension(0.95)
      dice('pacto')
      sonido.preparar('semana', 'datos')
      pedir<Previa>('/previa', { metodo: 'POST', cuerpo: { respuestas: r } }).then((p) => vivo && setPrevia(p)).catch(() => {})
      CUARTOS.forEach((c) => escena.grande(c))
    } else if (paso === 'semana') {
      escena.camara('casa')
      escena.solo(Object.fromEntries(CUARTOS.map((c) => [c, 1])))
      sonido.tension(0.1)
    } else if (paso === 'datos') {
      escena.camara('casa')
      dice('datos')
    }
    return () => {
      vivo = false
    }
    // Solo al cambiar de pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso])

  if (paso === 'dias')
    return previa ? (
      <Dias previa={previa} cuartos={cuartosDeLaSemana(motivo)} escena={escena} sonido={sonido} onFin={() => ir('semana')} />
    ) : (
      <Espera pedirOtra={() => pedir<Previa>('/previa', { metodo: 'POST', cuerpo: { respuestas: r } }).then(setPrevia)} />
    )

  return (
    <div key={paso} className={`cs-ui${fuera ? ' fuera' : ''}`}>
      {paso === 'intro' ? (
        <>
          <Titulo>Año nuevo, nueva oportunidad</Titulo>
          <div>
            <p className="cs-sub" style={{ marginBottom: 18, textAlign: 'center' }}>Reto de 7 días para hablar holandés.<br />Diez minutos al día. Gratis.</p>
            <button
              type="button"
              className="cs-go"
              onClick={() => {
                sonido.voz = voz
                sonido.empezar()
                sonido.clic()
                sonido.preparar('entra')
                ir('lugar', 200)
              }}
            >
              Entrar
            </button>
            <p className="cs-pie">Mejor con sonido.</p>
            {prueba ? (
              <p className="cs-pie">
                Prueba de voz:{' '}
                {VOCES_POSIBLES.map((_, i) => i + 1).map((x) => (
                  <button key={x} type="button" onClick={() => setVoz(x)} style={{ padding: '6px 10px', textDecoration: voz === x ? 'underline' : 'none', color: voz === x ? '#ffca7d' : undefined }}>
                    {x}
                  </button>
                ))}
              </p>
            ) : null}
          </div>
        </>
      ) : paso === 'lugar' ? (
        <>
          <Titulo>¿Dónde te hace más falta?</Titulo>
          <div data-lugar="">
            <Opciones
              dos
              ops={LUGARES.map((x) => ({ id: x.id, t: x.nombre }))}
              onElegir={(id) => {
                const m = id as Motivo
                escena.grande(CUARTO_DE[m])
                CUARTOS.forEach((c) => c !== CUARTO_DE[m] && escena.luz(c, 0, 500))
                contestar({ motivo: m, decir: '', escena: '', trabajo: m === 'trabajo' ? r.trabajo : '' }, 1)
              }}
            />
          </div>
        </>
      ) : paso === 'oficio' ? (
        <>
          <Titulo>¿En qué trabajas?</Titulo>
          <Opciones dos puesta={r.trabajo} ops={OFICIOS.map(([id, t]) => ({ id, t }))} onElegir={(id) => contestar({ trabajo: id })} />
        </>
      ) : paso === 'escena' ? (
        <>
          <div>
            <Titulo>{ESCENA[motivo].t}</Titulo>
            <p className="cs-sub">{ESCENA[motivo].sub}</p>
          </div>
          <Opciones ops={ESCENA[motivo].ops.map((t) => ({ id: t, t }))} onElegir={(t) => contestar({ escena: t }, 0.3)} />
        </>
      ) : paso === 'decir' ? (
        <QueDirias lista={decir[motivo] || []} sonido={sonido} onElegida={() => escena.encender(cuarto, 1)} onSeguir={(id) => { const nuevo = { ...r, decir: id }; setR(nuevo); sonido.clic(); siguiente(nuevo) }} />
      ) : paso === 'freno' ? (
        <>
          <div>
            <Titulo>¿Qué te frena al hablar?</Titulo>
          </div>
          <Opciones ops={FRENOS.map(([id, t]) => ({ id, t }))} onElegir={(id) => contestar({ bloqueo: id })} />
        </>
      ) : paso === 'anos' ? (
        <>
          <Titulo>¿Cuánto llevas aquí?</Titulo>
          <div>
            <p className="cs-num">{r.anos ? <>{r.anos}<small>{r.anos === 1 ? 'año' : 'años'}</small></> : <>&lt; 1<small>año</small></>}</p>
            <Rueda total={31} valor={r.anos} grande={(i) => i % 5 === 0} nombre="Años que llevas aquí" textoDe={(i) => (i ? `${i} años` : 'Menos de un año')} sonido={sonido} onCambio={(i) => setR((x) => ({ ...x, anos: i }))} />
            <p className="cs-nota">{notaAnos(r.anos)}</p>
            <button type="button" className="cs-go" onClick={() => contestar({ tiempo: r.anos < 1 ? 'nuevo' : r.anos < 2 ? 'ano' : r.anos <= 3 ? 'tres' : 'mas' })}>
              Seguir
            </button>
          </div>
        </>
      ) : paso === 'oido' ? (
        <Oido motivo={motivo} sonido={sonido} onLuz={(v) => escena.encender(cuarto, v)} onSeguir={(bien) => { const nuevo = { ...r, nivel: bien ? 'palabras' : 'nada' }; setR(nuevo); sonido.clic(); siguiente(nuevo) }} />
      ) : paso === 'ahora' ? (
        <>
          <Titulo>¿Por qué justo ahora?</Titulo>
          <Opciones ops={AHORAS.map((t) => ({ id: t, t }))} onElegir={(t) => contestar({ ahora: t })} />
        </>
      ) : paso === 'hora' ? (
        <>
          <Titulo>¿A qué hora lo harás?</Titulo>
          <div>
            <p className="cs-num">{r.hora}:00</p>
            <Rueda total={HORAS.length} valor={HORAS.indexOf(r.hora)} grande={(i) => HORAS[i] % 3 === 0} nombre="La hora de tus diez minutos" textoDe={(i) => `A las ${HORAS[i]}`} sonido={sonido} onCambio={(i) => { setR((x) => ({ ...x, hora: HORAS[i] })); onHora(...luzDeHora(HORAS[i])) }} />
            <p className="cs-nota">{notaHora(r.hora)}</p>
            <button type="button" className="cs-go" onClick={() => contestar({ hora: r.hora })}>
              Esa es mi hora
            </button>
          </div>
        </>
      ) : paso === 'pacto' ? (
        <>
          <Titulo>{r.pacto ? 'Empezamos' : '¿Vas en serio?'}</Titulo>
          <Pacto
            sonido={sonido}
            onAvance={(v) => {
              if (v < 1) CUARTOS.forEach((c, i) => escena.luz(c, Math.max(0, Math.min(1, v * 7 - i)) * 0.8, 90))
            }}
            onHecho={() => {
              const nuevo = { ...r, pacto: true }
              setR(nuevo)
              sonido.resolver()
              CUARTOS.forEach((c) => escena.encender(c, 1))
              siguiente(nuevo, 2300)
            }}
          />
          <p className="cs-pie" style={{ marginTop: 0 }}>{r.pacto ? 'Ahora mira lo que vas a aprender.' : 'Siete días. Diez minutos al día. Una luz cada día.'}</p>
        </>
      ) : paso === 'semana' && previa ? (
        <Semana previa={previa} sonido={sonido} onSeguir={() => { sonido.clic(); ir('datos') }} />
      ) : paso === 'datos' ? (
        <Datos respuestas={r} utm={utm} sesion={sesion} yo={yo} sonido={sonido} onListo={onListo} />
      ) : null}
    </div>
  )
}

function Espera({ pedirOtra }: { pedirOtra: () => Promise<void> }) {
  const [mal, setMal] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setMal(true), 5000)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="cs-ui" data-cargando="">
      <Titulo>Preparando tu semana</Titulo>
      {mal ? (
        <button type="button" className="cs-go" onClick={() => void pedirOtra().catch(() => {})}>
          Volver a intentarlo
        </button>
      ) : null}
    </div>
  )
}

/** «¿Qué querrías decir ahí?»: lo elige en español y se lo lleva en holandés. */
function QueDirias({ lista, sonido, onElegida, onSeguir }: { lista: Decir[string]; sonido: SonidoCasa; onElegida: () => void; onSeguir: (id: string) => void }) {
  const [e, setE] = useState<Decir[string][number] | null>(null)
  const oir = async (x: { nl: string }, primera = false) => {
    if ((await sonido.nl(x.nl)) && primera) void sonido.dice('dicho', 300)
  }
  return (
    <>
      <div>
        <Titulo key={e ? 'b' : 'a'}>{e ? 'Así se dice en holandés' : '¿Qué querrías decir ahí?'}</Titulo>
      </div>
      {e ? (
        <div>
          <div className="cs-frase">
            <p className="nl" lang="nl">{e.nl}</p>
            <p className="es">{e.es}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button type="button" className="cs-go2" style={{ minHeight: 58, borderRadius: 30, display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => { sonido.clic(); void oir(e) }}>
              <SpeakerHigh size={20} weight="fill" /> Oírla
            </button>
            <button type="button" className="cs-go" onClick={() => onSeguir(e.id)}>
              Me la llevo
            </button>
          </div>
        </div>
      ) : (
        <Opciones
          ops={lista.map((x) => ({ id: x.id, t: x.es }))}
          onElegir={(id) => {
            const x = lista.find((y) => y.id === id)!
            sonido.clic()
            onElegida()
            setTimeout(() => {
              setE(x)
              void oir(x, true)
            }, 650)
          }}
        />
      )}
    </>
  )
}

/** Una prueba de oído, a oscuras: qué le acaban de decir. */
function Oido({ motivo, sonido, onLuz, onSeguir }: { motivo: Motivo; sonido: SonidoCasa; onLuz: (v: number) => void; onSeguir: (bien: boolean) => void }) {
  const { nl, ops } = OIDO[motivo]
  const [ya, setYa] = useState<null | boolean>(null)
  const [visto, setVisto] = useState(false)
  useEffect(() => {
    let vivo = true
    void (async () => {
      await sonido.dice('oido', 400)
      if (!vivo) return
      const sono = await sonido.nl(nl, true)
      // Sin sonido (o si no llega), se lee.
      if (vivo && !sono) setVisto(true)
    })()
    if (sonido.mudo || !sonido.vivo) setVisto(true)
    return () => {
      vivo = false
    }
  }, [nl, sonido])
  const lista = useRef(barajadas(ops, `${motivo}${new Date().getMinutes()}`)).current
  return (
    <>
      <div>
        <Titulo key={ya === null ? 'a' : 'b'}>{ya === null ? '¿Qué te han dicho?' : ya ? 'Lo has entendido' : 'Es normal'}</Titulo>
        {ya === null ? <p className="cs-sub">{visto ? <span lang="nl">«{nl}»</span> : 'Escucha la frase.'}</p> : null}
      </div>
      {ya === null ? (
        <div>
          <button type="button" className="cs-go2" style={{ margin: '0 auto 14px', display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => { sonido.clic(); void sonido.nl(nl, true).then((x) => !x && setVisto(true)) }}>
            <SpeakerHigh size={20} weight="fill" /> Otra vez
          </button>
          <Opciones
            desde={1200}
            ops={[...lista, 'No lo sé'].map((t) => ({ id: t, t }))}
            onElegir={(t) => {
              const bien = t === ops[0]
              sonido.clic()
              setTimeout(() => {
                onLuz(bien ? 1 : 0.55)
                setYa(bien)
                void sonido.dice(bien ? 'oido.si' : 'oido.no', 500)
              }, 600)
            }}
          />
        </div>
      ) : (
        <div>
          <div className="cs-frase">
            <p className="nl" lang="nl">{nl}</p>
            <p className="es">{ops[0]}</p>
          </div>
          <p className="cs-sub" style={{ marginBottom: 18 }}>{ya ? 'Y esta semana, además, contestas tú.' : 'Esta semana la entiendes y, además, contestas tú.'}</p>
          <button type="button" className="cs-go" onClick={() => onSeguir(ya)}>
            Seguir
          </button>
        </div>
      )}
    </>
  )
}
