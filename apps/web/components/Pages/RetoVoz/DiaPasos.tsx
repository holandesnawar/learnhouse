'use client'
/**
 * Un día del reto, a pantalla completa y paso a paso: Rida te cuenta de qué va,
 * tus frases, los ejercicios, lo dices tú, una conversación hablada y el reto
 * de la calle. Por dónde ibas se recuerda en ese navegador.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { X } from '@phosphor-icons/react'
import { Altavoz, BOTON, BOTON_2, POPPINS, Rida, TITULO, callar, decir, preparar, type Dia, type Plan } from './comun'
import Ejercicios from './Ejercicios'
import { Conversacion, DecirFrase } from './Hablar'
import { Comparacion, GrabarTexto } from './AntesDespues'

type Paso = { id: string; peso: number }

export default function DiaPasos({ token, sesion, dia, plan, foto, onPlan, onCerrar, onTerminar, onLlamada }: { token: string; sesion: string; dia: Dia; plan: Plan; foto?: string; onPlan: (p: Plan) => void; onCerrar: () => void; onTerminar: () => Promise<boolean>; onLlamada: () => void }) {
  const pasos = useMemo<Paso[]>(() => {
    const l: Paso[] = [{ id: 'rida', peso: 1 }, { id: 'frases', peso: 2 }, { id: 'ejercicios', peso: 5 }]
    ;(dia.decir || []).forEach((_, k) => l.push({ id: `decir${k}`, peso: 1 }))
    if (dia.charla) l.push({ id: 'charla', peso: 3 })
    if (dia.n === 7) l.push({ id: 'voz', peso: 2 })
    l.push({ id: 'calle', peso: 1 })
    return l
  }, [dia])
  const clave = `nawar.reto.paso.${plan.voz.inicio?.at || ''}.${dia.n}`
  const [i, setI] = useState(() => {
    try {
      const n = Number(localStorage.getItem(clave) || 0)
      return !dia.hecho && n > 0 && n < pasos.length ? n : 0
    } catch {
      return 0
    }
  })
  const [parte, setParte] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [hecho, setHecho] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const paso = pasos[i]

  useEffect(() => {
    try {
      localStorage.setItem(clave, String(i))
    } catch {}
    setParte(0)
    caja.current?.scrollTo(0, 0)
  }, [i, clave])
  useEffect(() => {
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    for (const f of dia.frases || []) void preparar(f.nl)
    return () => {
      document.body.style.overflow = antes
      window.removeEventListener('keydown', tecla)
      callar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const total = pasos.reduce((s, p) => s + p.peso, 0)
  const llevas = hecho ? total : pasos.slice(0, i).reduce((s, p) => s + p.peso, 0) + paso.peso * parte
  const seguir = () => {
    callar()
    setI((x) => Math.min(x + 1, pasos.length - 1))
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-white" role="dialog" aria-label={`Día ${dia.n}: ${dia.titulo}`} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="mx-auto flex w-full max-w-[640px] items-center gap-3 px-4 py-3 sm:px-6">
        <button type="button" onClick={onCerrar} aria-label="Salir" className="-ml-2 p-2 text-[#0B1020]">
          <X size={22} weight="bold" />
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EDF0F6]">
          <div className="h-full rounded-full bg-[#0b2da0] transition-[width] duration-500" style={{ width: `${Math.max(3, (llevas / total) * 100)}%` }} />
        </div>
        <span className="text-[13.5px] font-medium text-[#3D4560]">Día {dia.n}</span>
      </div>
      <div ref={caja} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto min-h-full w-full max-w-[640px] px-5 pt-4 sm:px-6" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)', height: 'fit-content' }}>
          <div key={paso.id + (hecho ? 'x' : '')} className="flex flex-col [&>*]:flex-1" style={{ minHeight: 'calc(100dvh - 110px - env(safe-area-inset-top) - env(safe-area-inset-bottom))' }}>
            {hecho ? (
              <Hecho dia={dia} plan={plan} casa={!!foto} token={token} sesion={sesion} onPlan={onPlan} onCerrar={onCerrar} onLlamada={onLlamada} />
            ) : paso.id === 'rida' ? (
              <Inicio dia={dia} foto={foto} onSeguir={seguir} />
            ) : paso.id === 'frases' ? (
              <Frases dia={dia} onSeguir={seguir} />
            ) : paso.id === 'ejercicios' ? (
              <Ejercicios lista={dia.ejercicios || []} onAvance={(a, b) => setParte(a / Math.max(1, b))} onFin={seguir} />
            ) : paso.id.startsWith('decir') ? (
              <DecirFrase token={token} frase={(dia.decir || [])[Number(paso.id.slice(5))]} onSeguir={seguir} />
            ) : paso.id === 'charla' && dia.charla ? (
              <Conversacion token={token} charla={dia.charla} onFin={seguir} />
            ) : paso.id === 'voz' ? (
              <GrabarTexto
                token={token}
                sesion={sesion}
                cual="fin"
                voz={plan.voz}
                titulo="Tu voz, hoy"
                mensaje={plan.voz.inicio ? 'Es el mismo texto del primer día. Respira, léelo entero y no pares si te equivocas. Luego oímos los dos.' : 'Léelo entero y no pares si te equivocas. El primer día no te grabaste, así que hoy guardamos esta.'}
                onPlan={(p) => {
                  onPlan(p)
                  seguir()
                }}
                onSaltar={seguir}
              />
            ) : (
              <div className="flex flex-col">
                <div className="flex-1">
                  {dia.n === 7 && plan.voz.inicio && plan.voz.fin ? (
                    <div className="mb-10">
                      <Comparacion token={token} sesion={sesion} voz={plan.voz} nombre={plan.nombre} onPlan={onPlan} />
                    </div>
                  ) : null}
                  <p className="text-[14.5px] font-medium text-[#3D4560]">Para hoy, fuera de aquí</p>
                  <h2 className={`mt-2 ${TITULO}`} style={POPPINS}>
                    El reto de la calle
                  </h2>
                  <p className="mt-4 text-[18px] leading-relaxed text-[#0B1020]">{dia.reto}</p>
                </div>
                <button
                  type="button"
                  disabled={guardando}
                  onClick={async () => {
                    setGuardando(true)
                    if (await onTerminar()) {
                      try {
                        localStorage.removeItem(clave)
                      } catch {}
                      setHecho(true)
                      caja.current?.scrollTo(0, 0)
                    }
                    setGuardando(false)
                  }}
                  className={`${BOTON} mt-8`}
                >
                  {guardando ? 'Guardando…' : `Terminar el día ${dia.n}`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Inicio({ dia, foto, onSeguir }: { dia: Dia; foto?: string; onSeguir: () => void }) {
  return (
    <div className="flex flex-col">
      <div className="flex-1">
        <p className="text-[14.5px] font-medium text-[#0b2da0]">{dia.nl}</p>
        <h2 className={`mt-1.5 ${TITULO}`} style={POPPINS}>
          {dia.titulo}
        </h2>
        {foto && !dia.video ? <img src={foto} alt="" className="mt-5 aspect-[16/11] w-full rounded-2xl object-cover" /> : null}
        {dia.video ? (
          <div className="mt-5 aspect-video overflow-hidden rounded-2xl bg-[#0B1020]">
            <iframe src={dia.video} title={`Vídeo del día ${dia.n}`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen className="h-full w-full border-0" />
          </div>
        ) : null}
        <div className="mt-6">
          <Rida>{dia.rida}</Rida>
        </div>
      </div>
      <button type="button" onClick={onSeguir} className={`${BOTON} mt-8`}>
        Empezar
      </button>
    </div>
  )
}

function Frases({ dia, onSeguir }: { dia: Dia; onSeguir: () => void }) {
  return (
    <div className="flex flex-col">
      <div className="flex-1">
        <h2 className={TITULO} style={POPPINS}>
          {dia.n === 7 ? 'Tu presentación entera' : 'Tus frases de hoy'}
        </h2>
        <p className="mt-2 text-[16px] leading-relaxed text-[#3D4560]">Escúchalas y repítelas en voz alta, una a una.</p>
        {dia.presentacion ? (
          <button type="button" onClick={() => void decir(dia.presentacion!.nl)} className={`${BOTON_2} mt-4`}>
            Oírla entera
          </button>
        ) : null}
        <ul className="mt-4 divide-y divide-[#EDF0F6]">
          {(dia.frases || []).map((f) => (
            <li key={f.nl} className="flex items-center gap-1.5 py-3">
              <Altavoz texto={f.nl} className="-ml-2" />
              <div className="min-w-0 flex-1">
                <p className="text-[18px] font-semibold leading-snug text-[#0B1020]">{f.nl}</p>
                <p className="text-[15px] leading-snug text-[#3D4560]">{f.es}</p>
              </div>
            </li>
          ))}
        </ul>
        {dia.extra ? (
          <div className="mt-5">
            <p className="text-[15px] font-semibold text-[#0B1020]">{dia.extra.titulo}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {dia.extra.palabras.map((p) => (
                <button key={p} type="button" onClick={() => void decir(p)} className="rounded-xl border border-[#D9DFEA] px-3 py-1.5 text-[15px] font-medium text-[#0B1020]">
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {dia.ojo ? (
          <div className="mt-6 border-l-[3px] border-[#0b2da0] pl-4">
            <p className="text-[14.5px] font-semibold text-[#0b2da0]">Ojo, si hablas español</p>
            <p className="mt-1 text-[16px] leading-relaxed text-[#0B1020]">{dia.ojo}</p>
          </div>
        ) : null}
      </div>
      <button type="button" onClick={onSeguir} className={`${BOTON} mt-8`}>
        A practicar
      </button>
    </div>
  )
}

function Hecho({ dia, plan, casa, token, sesion, onPlan, onCerrar, onLlamada }: { dia: Dia; plan: Plan; casa?: boolean; token: string; sesion: string; onPlan: (p: Plan) => void; onCerrar: () => void; onLlamada: () => void }) {
  const siguiente = plan.dias.find((d) => d.n === dia.n + 1)
  const ultimo = dia.n === 7
  return (
    <div className="flex flex-col">
      <div className="flex-1 pt-4">
        <p className="text-[64px] font-semibold leading-none tracking-[-0.05em] text-[#0b2da0]" style={POPPINS}>
          {plan.hechos}
          <span className="text-[#C3CDE9]">/7</span>
        </p>
        <h2 className={`mt-4 ${TITULO}`} style={POPPINS}>
          {ultimo ? `Lo has hecho, ${plan.nombre}.` : `Día ${dia.n} hecho, ${plan.nombre}.`}
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed text-[#0B1020]">
          {plan.frases ? `Ya te llevas ${plan.frases} frases. ` : ''}
          {ultimo ? '' : siguiente ? (siguiente.abierto ? `Cuando quieras, el día ${siguiente.n}: ${siguiente.titulo.toLowerCase()}.` : `Mañana se abre el día ${siguiente.n}: ${siguiente.titulo.toLowerCase()}.`) : ''}
        </p>
        {ultimo ? <Cierre plan={plan} onLlamada={onLlamada} /> : null}
        {ultimo && plan.voz.inicio && plan.voz.fin ? (
          <div className="mt-10">
            <Comparacion token={token} sesion={sesion} voz={plan.voz} nombre={plan.nombre} onPlan={onPlan} />
          </div>
        ) : null}
      </div>
      <button type="button" onClick={onCerrar} className={`${ultimo ? BOTON_2 + ' w-full rounded-2xl py-4' : BOTON} mt-8`}>
        {casa ? 'Encender la luz' : ultimo ? 'Volver a mi reto' : 'Listo por hoy'}
      </button>
    </div>
  )
}

/** Lo que viene después del reto. */
export function Cierre({ plan, onLlamada }: { plan: Plan; onLlamada: () => void }) {
  return (
    <div className="mt-6">
      <Rida>
        <p>
          {plan.meta ? `Me dijiste que lo primero que harías es «${plan.meta}». ` : ''}
          Esto lo has hecho en una semana y por tu cuenta. La formación son dieciséis semanas con profes nativos, clases en directo para hablar y alguien que te corrige.
        </p>
        <p className="mt-2">Si quieres, lo vemos en una llamada: te digo con sinceridad si es para ti.</p>
      </Rida>
      <button type="button" onClick={onLlamada} className={`${BOTON} mt-5`}>
        Reservar mi llamada gratuita
      </button>
    </div>
  )
}
