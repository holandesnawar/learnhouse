'use client'
/**
 * Las preguntas de la casa, una por pantalla: la cámara entra en el cuarto que
 * eligió, la luz sube o baja con lo que contesta y una voz se lo pregunta.
 * Al final, su semana día a día (`Semana`) y solo entonces sus datos (`Datos`).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { SpeakerHigh } from '@phosphor-icons/react'
import { pedir } from '@components/Pages/RetoVoz/comun'
import { CUARTOS, CUARTO_DE, cuartosDeLaSemana, type Cuarto, type EscenaCasa } from '@/lib/nawar/casa/escena'
import type { SonidoCasa } from '@/lib/nawar/casa/sonido'
import { VOCES_POSIBLES, type IdVoz } from '@/lib/nawar/casa/voces'
import { AHORAS, AHORAS_FUERA, ESCENA, LUGARES, OFICIOS, OIDO, PROBADO, RESPETO, TRAJO, barajadas, cuenta, eco, promesa, retrato, type Motivo } from '@/lib/nawar/casa/preguntas'
import { CalleAnos, Onda } from './Calle'
import { Opciones, Pacto, Rueda, Titulo } from './piezas'
import { Diagnostico, Dias, Semana, type Previa } from './Semana'
import Datos from './Datos'

export type Respuestas = { casa: true; trajo: string; vive: string; anos: number; tiempo: string; trabajo: string; motivo: Motivo | ''; escena: string; bloqueo: string; decir: string; probado: string; nivel: string; ahora: string; pacto: boolean }
const VACIAS: Respuestas = { casa: true, trajo: '', vive: '', anos: 2, tiempo: '', trabajo: '', motivo: '', escena: '', bloqueo: '', decir: '', probado: '', nivel: '', ahora: '', pacto: false }
type Paso = 'intro' | 'trajo' | 'anos' | 'oficio' | 'lugar' | 'escena' | 'decir' | 'probado' | 'oido' | 'ahora' | 'diagnostico' | 'pacto' | 'dias' | 'semana' | 'datos'
type Decir = Record<string, { id: string; es: string; nl: string }[]>
// Quien aún no se ha mudado no contesta cuánto lleva aquí.
const pasosDe = (r: Respuestas): Paso[] => ['intro', 'trajo', ...(r.trajo === 'fuera' ? [] : (['anos'] as Paso[])), 'oficio', 'lugar', 'escena', 'decir', 'probado', 'oido', 'ahora', 'diagnostico', 'pacto', 'dias', 'semana', 'datos']

/** Qué cuarto se enciende según lo que le trajo. */
const LUZ_DE: Record<string, Cuarto> = { amor: 'familia', trabajo: 'trabajo', familia: 'familia', cero: 'amigos', estudios: 'colegio', fuera: 'cartas' }

type Props = {
  escena: EscenaCasa
  sonido: SonidoCasa
  utm: URLSearchParams
  sesion: string
  yo?: { first_name?: string; last_name?: string; email?: string }
  prueba: boolean
  /** El día en que empieza, si aún no ha llegado (a quien está en pruebas no le afecta). */
  salida: string
  toque: React.MutableRefObject<((c: string) => void) | null>
  onAvance: (v: number, atras: (() => void) | null, velo: '' | 'si' | 'todo') => void
  onListo: (token: string, entrar?: { email: string; clave: string }) => void
  onVolver: () => void
}

export default function Preguntas({ escena, sonido, utm, sesion, yo, prueba, salida, toque, onAvance, onListo, onVolver }: Props) {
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
  const lejos = r.trajo === 'fuera'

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
  // Su diagnóstico y su semana. Se piden al contestar la última, para no esperar.
  const traer = (de: Respuestas) => {
    setPrevia(null)
    return pedir<Previa>('/previa', { metodo: 'POST', cuerpo: { respuestas: de } }).then(setPrevia)
  }
  const siguiente = (nuevo: Respuestas, espera = 0) => {
    const l = pasosDe(nuevo)
    ir(l[l.indexOf(paso) + 1], espera)
  }
  /** Una respuesta: clic, la luz reacciona y se pasa solo. */
  const contestar = (cambio: Partial<Respuestas>, luzFinal = 0.75) => {
    const nuevo = { ...r, ...cambio }
    setR(nuevo)
    sonido.clic()
    // La respuesta enciende un cuarto: el suyo, o el que pega con lo que ha dicho.
    const c = paso === 'trajo' ? LUZ_DE[nuevo.trajo] : paso === 'oficio' ? 'trabajo' : paso === 'anos' ? null : CUARTO_DE[nuevo.motivo || 'dia']
    if (c) escena.prender(c, luzFinal)
    siguiente(nuevo, c ? 1050 : 300)
  }

  // Lo que pasa al entrar en cada pantalla: cámara, luces, voz y tensión.
  useEffect(() => {
    let vivo = true
    const dice = (id: IdVoz, espera?: number) => void sonido.dice(id, espera)
    const l = pasosDe(r)
    const i = l.indexOf(paso)
    const atras: Record<string, Paso | undefined> = { semana: 'pacto', dias: undefined }
    const previo = paso in atras ? atras[paso] : l[i - 1]
    onAvance(i / (l.length - 1), i > 1 && previo ? () => ir(previo) : null, paso === 'intro' ? '' : paso === 'semana' || paso === 'anos' || paso === 'datos' || paso === 'diagnostico' ? 'todo' : 'si')
    toque.current = null
    sonido.callar()
    if (paso === 'intro') {
      escena.solo({})
      escena.camara('casa')
    } else if (paso === 'trajo') {
      escena.camara('casa')
      escena.solo({}, 300)
      dice('entra')
      sonido.preparar('anos.amor', 'anos.trabajo', 'anos.familia')
    } else if (paso === 'anos') {
      escena.solo({ familia: 0.5 })
      escena.camara('alto')
      dice(`anos.${r.trajo}` as IdVoz)
      sonido.preparar('oficio', 'lugar')
    } else if (paso === 'oficio') {
      escena.solo({ trabajo: 0.7 })
      escena.camara('trabajo')
      dice(lejos ? 'oficio.fuera' : 'oficio')
      sonido.preparar(lejos ? 'lugar.fuera' : 'lugar')
    } else if (paso === 'lugar') {
      escena.camara('alto')
      escena.solo({}, 300)
      LUGARES.forEach((x, k) => setTimeout(() => vivo && escena.luz(x.cuarto, 0.5, 260), 300 + k * 260))
      toque.current = (c) => {
        const x = LUGARES.find((y) => y.cuarto === c)
        if (x) document.querySelector<HTMLButtonElement>(`[data-lugar] .cs-op:nth-child(${LUGARES.indexOf(x) + 1})`)?.click()
      }
      dice(lejos ? 'lugar.fuera' : 'lugar')
      sonido.preparar(lejos ? 'decir.fuera' : 'decir')
    } else if (paso === 'escena' || paso === 'decir') {
      escena.solo({ [cuarto]: paso === 'escena' ? 0.34 : 0.62 })
      escena.camara(cuarto)
      sonido.tension(paso === 'escena' ? 0.65 : 0.4)
      dice(lejos ? (`${paso}.fuera` as IdVoz) : paso === 'escena' ? (`escena.${motivo}` as IdVoz) : paso)
      if (paso === 'escena') sonido.preparar(lejos ? 'decir.fuera' : 'decir', 'dicho')
      if (paso === 'decir') {
        ;(decir[motivo] || []).forEach((x) => sonido.prepararNl(x.nl))
        sonido.preparar('probado')
      }
    } else if (paso === 'probado') {
      escena.solo({ [cuarto]: 0.8 })
      escena.camara('alto')
      sonido.tension(0.45)
      dice('probado')
      sonido.preparar('oido.si', 'oido.no', 'oido.app', 'oido.curso')
      sonido.prepararNl(OIDO[motivo].nl, true)
    } else if (paso === 'oido') {
      escena.solo({ [cuarto]: 0.18 })
      escena.camara(cuarto)
      sonido.tension(0.3)
      sonido.preparar('ahora', 'pacto')
    } else if (paso === 'ahora') {
      escena.solo({ [cuarto]: 0.7 })
      escena.camara('lejos')
      sonido.tension(0.7)
      dice('ahora')
      sonido.preparar('diagnostico', 'pacto')
    } else if (paso === 'diagnostico') {
      escena.solo({})
      escena.camara('casa')
      sonido.tension(0.3)
      dice('diagnostico')
      sonido.preparar('pacto', 'semana')
    } else if (paso === 'pacto') {
      escena.solo({})
      escena.camara('casa')
      sonido.tension(0.95)
      dice('pacto')
      sonido.preparar('semana', 'datos')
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
      <Espera pedirOtra={() => traer(r)} />
    )
  if (paso === 'diagnostico' && !previa) return <Espera pedirOtra={() => traer(r)} />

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
                ir('trajo', 200)
              }}
            >
              Entrar
            </button>
            <p className="cs-pie">Mejor con sonido.</p>
            <button type="button" className="cs-suelto" onClick={onVolver}>Ya lo he empezado</button>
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
      ) : paso === 'trajo' ? (
        <>
          <Titulo>¿Qué te trajo aquí?</Titulo>
          <Opciones
            dos
            puesta={r.trajo}
            ops={TRAJO.map(([id, t]) => ({ id, t }))}
            onElegir={(id) => contestar(id === 'fuera' ? { trajo: id, vive: 'fuera', tiempo: '', escena: '', ahora: '' } : { trajo: id, vive: '', ...(lejos ? { escena: '', ahora: '' } : {}) })}
          />
        </>
      ) : paso === 'anos' ? (
        <>
          <div>
            <Titulo>¿Cuánto llevas aquí?</Titulo>
            <p className="cs-sub">{eco('anos', r)}</p>
          </div>
          <CalleAnos anos={r.anos} />
          <div>
            <p className="cs-num">{r.anos ? <>{r.anos}<small>{r.anos === 1 ? 'año' : 'años'}</small></> : <>&lt; 1<small>año</small></>}</p>
            <Rueda total={31} valor={r.anos} grande={(i) => i % 5 === 0} nombre="Años que llevas aquí" textoDe={(i) => (i ? `${i} años` : 'Menos de un año')} sonido={sonido} onCambio={(i) => setR((x) => ({ ...x, anos: i }))} />
            <p className="cs-cuenta">{cuenta(r.anos)}</p>
            <button type="button" className="cs-go" onClick={() => contestar({ tiempo: r.anos < 1 ? 'nuevo' : r.anos < 2 ? 'ano' : r.anos <= 3 ? 'tres' : 'mas' })}>
              Seguir
            </button>
          </div>
        </>
      ) : paso === 'oficio' ? (
        <>
          <div>
            <Titulo>¿A qué te dedicas?</Titulo>
            <p className="cs-sub">{eco('oficio', r)}</p>
          </div>
          <Opciones dos puesta={r.trabajo} ops={OFICIOS.map(([id, t]) => ({ id, t }))} onElegir={(id) => contestar({ trabajo: id })} />
        </>
      ) : paso === 'lugar' ? (
        <>
          <div>
            <Titulo>{lejos ? '¿Dónde lo usarás primero?' : '¿Dónde fue la última vez?'}</Titulo>
            <p className="cs-sub">{eco('lugar', r)}</p>
          </div>
          <div data-lugar="">
            <Opciones
              dos
              ops={LUGARES.map((x) => ({ id: x.id, t: x.nombre }))}
              onElegir={(id) => {
                const m = id as Motivo
                escena.grande(CUARTO_DE[m])
                CUARTOS.forEach((c) => c !== CUARTO_DE[m] && escena.luz(c, 0, 500))
                contestar({ motivo: m, decir: '', escena: '', bloqueo: '' }, 1)
              }}
            />
          </div>
        </>
      ) : paso === 'escena' ? (
        <>
          <div>
            <Titulo>{lejos ? '¿Qué te da más respeto?' : '¿Y qué hiciste?'}</Titulo>
            <p className="cs-sub">{eco('escena', r)}</p>
          </div>
          <Opciones
            ops={(lejos ? RESPETO : ESCENA[motivo].ops).map(([t]) => ({ id: t, t }))}
            onElegir={(t) => contestar({ escena: t, bloqueo: (lejos ? RESPETO : ESCENA[motivo].ops).find((x) => x[0] === t)?.[1] || '' }, 0.3)}
          />
        </>
      ) : paso === 'decir' ? (
        <QueDirias titulo={lejos ? '¿Qué quieres poder decir?' : '¿Qué te habría gustado decir?'} sub={eco('decir', r)} lista={decir[motivo] || []} sonido={sonido} onElegida={() => escena.prender(cuarto, 1)} onSeguir={(id) => { const nuevo = { ...r, decir: id }; setR(nuevo); sonido.clic(); siguiente(nuevo) }} />
      ) : paso === 'probado' ? (
        <>
          <div>
            <Titulo>¿Qué has probado ya?</Titulo>
            <p className="cs-sub">{eco('probado', r)}</p>
          </div>
          <Opciones dos puesta={r.probado} ops={PROBADO.map(([id, t]) => ({ id, t }))} onElegir={(id) => contestar({ probado: id })} />
        </>
      ) : paso === 'oido' ? (
        <Oido motivo={motivo} voz={`oido.${r.probado || 'nada'}` as IdVoz} dicho={eco('oido', r)} sonido={sonido} onLuz={(v) => escena.prender(cuarto, v)} onSeguir={(bien) => { const nuevo = { ...r, nivel: bien ? 'palabras' : 'nada' }; setR(nuevo); sonido.clic(); siguiente(nuevo) }} />
      ) : paso === 'ahora' ? (
        <>
          <Titulo>¿Por qué justo ahora?</Titulo>
          <Opciones puesta={r.ahora} ops={(lejos ? AHORAS_FUERA : AHORAS).map(([id, t]) => ({ id, t }))} onElegir={(id) => { void traer({ ...r, ahora: id }).catch(() => {}); contestar({ ahora: id }) }} />
        </>
      ) : paso === 'diagnostico' && previa ? (
        <Diagnostico previa={previa} historia={retrato(r)} escena={escena} cuartos={cuartosDeLaSemana(motivo)} onSeguir={() => { sonido.clic(); ir('pacto') }} />
      ) : paso === 'pacto' ? (
        <>
          <div>
            <Titulo key={r.pacto ? 'b' : 'a'}>{r.pacto ? 'Empezamos' : '¿Vas en serio?'}</Titulo>
            {r.pacto ? null : <p className="cs-sub">{promesa(r)}</p>}
          </div>
          <Pacto
            sonido={sonido}
            onAvance={(v) => {
              if (v < 1) CUARTOS.forEach((c, i) => escena.luz(c, Math.max(0, Math.min(1, v * 7 - i)) * 0.8, 90))
            }}
            onHecho={() => {
              const nuevo = { ...r, pacto: true }
              setR(nuevo)
              sonido.resolver()
              escena.efectos?.fuegos()
              CUARTOS.forEach((c) => escena.encender(c, 1))
              siguiente(nuevo, 3000)
            }}
          />
          <p className="cs-pie" style={{ marginTop: 0 }}>{r.pacto ? 'Ahora mira lo que vas a aprender.' : 'Siete días. Diez minutos al día. Una luz cada día.'}</p>
        </>
      ) : paso === 'semana' && previa ? (
        <Semana previa={previa} sonido={sonido} onSeguir={() => { sonido.clic(); ir('datos') }} />
      ) : paso === 'datos' ? (
        <Datos respuestas={r} utm={utm} sesion={sesion} prueba={prueba} salida={salida} yo={yo} sonido={sonido} onListo={onListo} />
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
function QueDirias({ titulo, sub, lista, sonido, onElegida, onSeguir }: { titulo: string; sub: string; lista: Decir[string]; sonido: SonidoCasa; onElegida: () => void; onSeguir: (id: string) => void }) {
  const [e, setE] = useState<Decir[string][number] | null>(null)
  const oir = async (x: { nl: string }, primera = false) => {
    if ((await sonido.nl(x.nl)) && primera) void sonido.dice('dicho', 300)
  }
  return (
    <>
      <div>
        <Titulo key={e ? 'b' : 'a'}>{e ? 'Así se dice en holandés' : titulo}</Titulo>
        {e ? null : <p className="cs-sub">{sub}</p>}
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
function Oido({ motivo, voz, dicho, sonido, onLuz, onSeguir }: { motivo: Motivo; voz: IdVoz; dicho: string; sonido: SonidoCasa; onLuz: (v: number) => void; onSeguir: (bien: boolean) => void }) {
  const { nl, ops } = OIDO[motivo]
  const [ya, setYa] = useState<null | boolean>(null)
  const [visto, setVisto] = useState(false)
  useEffect(() => {
    let vivo = true
    void (async () => {
      await sonido.dice(voz, 200)
      if (!vivo) return
      const sono = await sonido.nl(nl, true)
      // Sin sonido (o si no llega), se lee.
      if (vivo && !sono) setVisto(true)
    })()
    if (sonido.mudo || !sonido.vivo) setVisto(true)
    return () => {
      vivo = false
    }
  }, [nl, sonido, voz])
  const lista = useRef(barajadas(ops, `${motivo}${new Date().getMinutes()}`)).current
  return (
    <>
      <div>
        <Titulo key={ya === null ? 'a' : 'b'}>{ya === null ? '¿Qué te han dicho?' : ya ? 'Lo has entendido' : 'Es normal'}</Titulo>
        {ya === null ? <p className="cs-sub">{visto ? <span lang="nl">«{nl}»</span> : `${dicho} Escucha.`}</p> : null}
      </div>
      {ya === null ? <Onda sonido={sonido} /> : null}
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
