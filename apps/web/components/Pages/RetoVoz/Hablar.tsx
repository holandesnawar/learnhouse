'use client'
/**
 * Hablar en el reto: una frase suelta (`DecirFrase`) y una conversación entera
 * (`Conversacion`). Se graba, la escuela la pasa a texto y contesta con una
 * corrección corta. Estas grabaciones no se guardan.
 */
import React, { useEffect, useRef, useState } from 'react'
import { ArrowCounterClockwise, Check, Eye, Play, SpeakerHigh, Translate } from '@phosphor-icons/react'
import { Altavoz, BOTON, BOTON_2, Escribiendo, Ondas, POPPINS, Rida, TITULO, callar, conAudio, decir, pedir, preparar, sonar, useSuena, type Charla, type Correccion, type Frase } from './comun'
import { BotonGrabar, useGrabadora, type Toma } from './Grabadora'

type Ia = { estado: 'nada' } | { estado: 'cargando' } | { estado: 'ok'; d: Correccion } | { estado: 'error'; motivo: string }

/** Graba y corrige una frase. `oyes`: lo que le acaban de decir. */
function useCorregir(token: string, es: string, nl: string, oyes = '') {
  const [toma, setToma] = useState<Toma | null>(null)
  const [ia, setIa] = useState<Ia>({ estado: 'nada' })
  const vez = useRef(0)
  const g = useGrabadora((t) => {
    setToma(t)
    const mia = ++vez.current
    setIa({ estado: 'cargando' })
    pedir<Correccion>(`/plan/${encodeURIComponent(token)}/corregir`, { metodo: 'POST', form: conAudio(t.blob, { es, nl, oyes }) })
      .then((d) => mia === vez.current && setIa({ estado: 'ok', d }))
      .catch((e) => mia === vez.current && setIa({ estado: 'error', motivo: e?.message || 'Ahora no te puedo corregir.' }))
  }, 20)
  const repetir = () => {
    vez.current++
    setToma(null)
    setIa({ estado: 'nada' })
  }
  return { g, toma, ia, repetir }
}

function RespuestaRida({ ia }: { ia: Ia }) {
  if (ia.estado === 'nada') return null
  const d = ia.estado === 'ok' ? ia.d : null
  return (
    <div aria-live="polite">
      <Rida nota={d ? <>{d.transcripcion ? `Se te ha entendido «${d.transcripcion}» · ` : ''}corrección automática</> : undefined}>
        {ia.estado === 'cargando' ? <Escribiendo /> : ia.estado === 'error' ? ia.motivo : d ? (
          <>
            <p className="flex items-start gap-1.5">
              {d.nota === 'bien' ? <Check size={18} weight="bold" className="mt-[4px] shrink-0 text-[#16A34A]" /> : null}
              <span>{d.mensaje}</span>
            </p>
            {d.errores.slice(0, 2).map((e, i) => (
              <div key={i} className="mt-2">
                <p>
                  <span className="text-[#5A6480] line-through decoration-[#B9C3D6]">{e.dijiste}</span>
                  <span className="mx-1.5 text-[#5A6480]">→</span>
                  <b className="font-semibold">{e.correcto}</b>
                </p>
                {e.explicacion ? <p className="text-[14.5px] text-[#3D4560]">{e.explicacion}</p> : null}
              </div>
            ))}
            {d.consejo ? <p className="mt-2 text-[14.5px] text-[#3D4560]">{d.consejo}</p> : null}
          </>
        ) : null}
      </Rida>
    </div>
  )
}

/** Oírse y oír la buena, una fila cada una. */
function Compara({ toma, nl }: { toma: Toma | null; nl: string }) {
  const suena = useSuena()
  const Fila = ({ clave, etiqueta, texto, icono, onClick }: { clave: string; etiqueta: string; texto: string; icono: React.ReactNode; onClick: () => void }) => (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left">
      <span className="flex w-6 shrink-0 justify-center text-[#0b2da0]">{suena === clave ? <Ondas /> : icono}</span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-[#3D4560]">{etiqueta}</span>
        <span className="block text-[17px] font-semibold leading-snug text-[#0B1020]">{texto}</span>
      </span>
    </button>
  )
  return (
    <div className="divide-y divide-[#EDF0F6] rounded-2xl border border-[#E4E8F2] bg-white">
      {toma ? <Fila clave={toma.url} etiqueta="Tu voz" texto="Escúchate" icono={<Play size={20} weight="fill" />} onClick={() => void sonar(toma.url, toma.url)} /> : null}
      <Fila clave={nl} etiqueta="Así se dice" texto={nl} icono={<SpeakerHigh size={21} weight="fill" />} onClick={() => void decir(nl)} />
    </div>
  )
}

export function DecirFrase({ token, frase, onSeguir }: { token: string; frase: Frase; onSeguir: () => void }) {
  const { g, toma, ia, repetir } = useCorregir(token, frase.es, frase.nl)
  const [sin, setSin] = useState(false)
  useEffect(() => void preparar(frase.nl), [frase.nl])
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1">
        <p className="text-[14.5px] font-medium text-[#3D4560]">Dilo en holandés</p>
        <p className="mt-2 text-[24px] font-semibold leading-snug text-[#0B1020]" style={POPPINS}>
          {frase.es}
        </p>
        {toma || sin ? (
          <div className="mt-6 space-y-5">
            <Compara toma={toma} nl={frase.nl} />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void decir(frase.nl, 0.75)} className={BOTON_2}>
                Más despacio
              </button>
              <button type="button" onClick={() => { setSin(false); repetir() }} className={BOTON_2}>
                <ArrowCounterClockwise size={16} /> Otra vez
              </button>
            </div>
            <RespuestaRida ia={ia} />
          </div>
        ) : (
          <div className="mt-10">
            <BotonGrabar g={g} />
            <button type="button" onClick={() => { setSin(true); void decir(frase.nl) }} className="mx-auto mt-6 block text-[14.5px] text-[#3D4560] underline underline-offset-2">
              Ahora no puedo hablar
            </button>
          </div>
        )}
      </div>
      {toma || sin ? (
        <div className="sticky bottom-0 bg-white pb-1 pt-4">
          <button type="button" disabled={ia.estado === 'cargando'} onClick={() => { callar(); onSeguir() }} className={BOTON}>
            Seguir
          </button>
        </div>
      ) : null}
    </div>
  )
}

/** Una conversación: habla la otra persona, contesta con su voz, y al final se oye entera. */
export function Conversacion({ token, charla, onFin }: { token: string; charla: Charla; onFin: () => void }) {
  const [i, setI] = useState(-1)
  const tomas = useRef<(string | null)[]>([])
  const [oyendo, setOyendo] = useState(false)
  const abajo = useRef<HTMLDivElement>(null)
  const vivo = useRef(true)
  const fin = i >= charla.turnos.length
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
      callar()
    }
  }, [])
  useEffect(() => {
    for (const t of charla.turnos.slice(Math.max(0, i), i + 2)) {
      void preparar(t.oyes, charla.voz)
      void preparar(t.nl)
    }
    if (i >= 0 && !fin) void decir(charla.turnos[i].oyes, 1, charla.voz)
    if (i > 0) setTimeout(() => abajo.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  async function entera() {
    if (oyendo) {
      setOyendo(false)
      return callar()
    }
    setOyendo(true)
    for (let k = 0; k < charla.turnos.length; k++) {
      const t = charla.turnos[k]
      if (!(await decir(t.oyes, 1, charla.voz)) || !vivo.current) break
      const mia = tomas.current[k]
      if (!(await (mia ? sonar(mia, mia) : decir(t.nl))) || !vivo.current) break
    }
    if (vivo.current) setOyendo(false)
  }

  if (i < 0)
    return (
      <div className="flex min-h-full flex-col">
        <div className="flex-1">
          <p className="text-[14.5px] font-medium text-[#3D4560]">Ahora, de verdad</p>
          <h2 className={`mt-2 ${TITULO}`} style={POPPINS}>
            Vas a hablar con {/^(La|Alguien|Una) /.test(charla.quien) ? charla.quien.charAt(0).toLowerCase() + charla.quien.slice(1) : charla.quien}
          </h2>
          <p className="mt-3 text-[17px] leading-relaxed text-[#0B1020]">{charla.donde}</p>
          <p className="mt-3 text-[16px] leading-relaxed text-[#3D4560]">Te habla en holandés y tú contestas con tu voz. Te digo en español qué contestar. Si te atascas, puedes ver la frase.</p>
        </div>
        <button type="button" onClick={() => setI(0)} className={BOTON}>
          Empezar la conversación
        </button>
      </div>
    )

  return (
    <div className="flex min-h-full flex-col">
      <p className="text-[14.5px] font-medium text-[#3D4560]">{charla.quien}</p>
      <div className="mt-4 flex-1 space-y-4">
        {charla.turnos.slice(0, fin ? undefined : i + 1).map((t, k) => (
          <TurnoHablado
            key={k}
            token={token}
            turno={t}
            voz={charla.voz}
            activo={k === i}
            onHecho={(url) => {
              tomas.current[k] = url
              callar()
              setI(k + 1)
            }}
          />
        ))}
        {fin ? (
          <div className="pt-2">
            <p className="text-[21px] font-semibold text-[#0B1020]" style={POPPINS}>
              Acabas de tener una conversación en holandés.
            </p>
            <button type="button" onClick={() => void entera()} className={`${BOTON_2} mt-4`}>
              {oyendo ? <Ondas className="text-[#0b2da0]" /> : <Play size={16} weight="fill" className="text-[#0b2da0]" />} {oyendo ? 'Parar' : 'Escucharla entera, con tu voz'}
            </button>
          </div>
        ) : null}
        <div ref={abajo} className="h-1" />
      </div>
      {fin ? (
        <button type="button" onClick={onFin} className={`${BOTON} mt-6`}>
          Seguir
        </button>
      ) : null}
    </div>
  )
}

function TurnoHablado({ token, turno, voz, activo, onHecho }: { token: string; turno: Charla['turnos'][number]; voz: 'a' | 'b'; activo: boolean; onHecho: (url: string | null) => void }) {
  const { g, toma, ia, repetir } = useCorregir(token, turno.di, turno.nl, turno.oyes)
  const [traducido, setTraducido] = useState(false)
  const [pista, setPista] = useState(false)
  const dicho = ia.estado === 'ok' && ia.d.nota === 'bien' && ia.d.transcripcion ? ia.d.transcripcion : turno.nl
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-1">
        <Altavoz texto={turno.oyes} voz={voz} tam={22} className="-ml-2 mt-1" />
        <div className="max-w-[86%] rounded-2xl rounded-tl-md bg-[#F3F5F9] px-4 py-3">
          <p className="text-[17.5px] font-semibold leading-snug text-[#0B1020]">{turno.oyes}</p>
          {traducido || !activo ? (
            <p className="mt-0.5 text-[14.5px] text-[#3D4560]">{turno.oyes_es}</p>
          ) : (
            <button type="button" onClick={() => setTraducido(true)} className="mt-1 inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0b2da0]">
              <Translate size={15} /> ¿Qué dice?
            </button>
          )}
        </div>
      </div>

      {!activo ? (
        <div className="flex items-start justify-end gap-1">
          <div className="max-w-[86%] rounded-2xl rounded-tr-md bg-[#E9EFFE] px-4 py-3 text-[17.5px] font-semibold leading-snug text-[#0B1020]">{dicho}</div>
          {toma ? (
            <button type="button" aria-label="Escuchar tu voz" onClick={() => void sonar(toma.url, toma.url)} className="p-2 text-[#0b2da0]">
              <Play size={20} weight="fill" />
            </button>
          ) : null}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E4E8F2] p-4">
          <p className="text-[13.5px] font-medium text-[#3D4560]">Contesta</p>
          <p className="mt-0.5 text-[19px] font-semibold leading-snug text-[#0B1020]">{turno.di}</p>
          {pista && !toma ? (
            <p className="mt-2 flex items-center gap-1 text-[17px] font-medium text-[#0b2da0]">
              <Altavoz texto={turno.nl} tam={20} className="-ml-2" /> {turno.nl}
            </p>
          ) : null}
          {!toma ? (
            <>
              <div className="mt-5">
                <BotonGrabar g={g} texto="Toca y contesta" />
              </div>
              <div className="mt-4 flex justify-center gap-5 text-[14.5px] text-[#3D4560]">
                {!pista ? (
                  <button type="button" onClick={() => setPista(true)} className="inline-flex items-center gap-1 underline underline-offset-2">
                    <Eye size={16} /> Ver la frase
                  </button>
                ) : null}
                <button type="button" onClick={() => onHecho(null)} className="underline underline-offset-2">
                  Pasar sin hablar
                </button>
              </div>
            </>
          ) : (
            <div className="mt-4 space-y-4">
              <Compara toma={toma} nl={turno.nl} />
              <RespuestaRida ia={ia} />
              <div className="flex gap-2">
                <button type="button" onClick={repetir} className={`${BOTON_2} shrink-0 rounded-2xl px-4`}>
                  <ArrowCounterClockwise size={17} /> Otra vez
                </button>
                <button type="button" disabled={ia.estado === 'cargando'} onClick={() => onHecho(toma.url)} className={BOTON}>
                  Seguir
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
