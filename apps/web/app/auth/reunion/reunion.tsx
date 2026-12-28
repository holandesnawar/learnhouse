'use client'

/**
 * A donde lleva el botón del correo de una reunión del equipo (28/12/2026): decir
 * qué horas te van o si vienes, sin entrar en la escuela. El enlace es de una
 * persona. Abrir la página NO contesta: hay que pulsar. Servidor:
 * apps/api/src/services/equipo/reuniones.py.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CalendarPlus, Check, Loader2, Video } from 'lucide-react'
import toast from 'react-hot-toast'
import MarcoAcceso, { AvisoAcceso } from '@components/Auth/MarcoAcceso'
import ContestarPropuesta from '@components/Pages/Equipo/Reuniones/ContestarPropuesta'
import { cuandoEs } from '@/lib/nawar/reuniones'
import { contestarEnlaceReunion, icsDeEnlace, verEnlaceReunion, type ReunionEnlace } from '@services/reuniones/reuniones'

export default function ReunionPorEnlace() {
  const params = useSearchParams()
  const enlace = params.get('r') || ''
  const [d, setD] = useState<ReunionEnlace | null>(null)
  const [fallo, setFallo] = useState(false)
  const [mandando, setMandando] = useState('')
  const [hecho, setHecho] = useState(false)

  const mirar = useCallback(() => {
    setFallo(false)
    verEnlaceReunion(enlace).then(setD).catch(() => setFallo(true))
  }, [enlace])
  useEffect(mirar, [mirar])

  async function mandar(x: { votos?: any; va?: string; propone?: string }) {
    setMandando(x.va || 'votos')
    try {
      setD(await contestarEnlaceReunion(enlace, x))
      setHecho(true)
      toast.success('Respuesta mandada')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido mandar. Vuelve a pulsar.')
    }
    setMandando('')
  }

  if (!d)
    return (
      <MarcoAcceso>
        {fallo ? (
          <AvisoAcceso titulo={['No hemos podido', 'abrir la reunión.']}>
            <p className="ac-texto">Comprueba tu conexión y vuelve a probar.</p>
            <button onClick={mirar} className="ac-btn">
              Volver a intentarlo
            </button>
          </AvisoAcceso>
        ) : (
          <span className="ac-icono">
            <Loader2 className="animate-spin" strokeWidth={1.8} aria-label="Cargando" />
          </span>
        )}
      </MarcoAcceso>
    )

  if (d.estado === 'no-vale' || d.estado === 'cancelada' || d.estado === 'pasada')
    return (
      <MarcoAcceso>
        <AvisoAcceso titulo={d.estado === 'no-vale' ? ['Este enlace', 'ya no vale.'] : d.estado === 'cancelada' ? ['Esta reunión', 'se ha cancelado.'] : ['Esta reunión', 'ya ha pasado.']}>
          <p className="ac-texto">
            {d.estado === 'no-vale' ? 'Ábrelo otra vez desde el último correo que te llegó. Si sigue igual, pregunta a quien te invitó.' : `Era «${d.titulo}», de ${d.de}. No tienes que hacer nada.`}
          </p>
        </AvisoAcceso>
      </MarcoAcceso>
    )

  const votando = d.estado === 'propuesta'
  const una = votando && d.opciones?.length === 1 ? d.opciones[0] : null
  const dijoQueNo = una && d.votos?.[una.id] === 'no'
  return (
    <MarcoAcceso>
      <div aria-live="polite">
        <AvisoAcceso key={d.estado} icono={hecho ? <Check strokeWidth={2.6} /> : undefined} titulo={hecho ? ['Respuesta mandada.', votando ? (d.propone || dijoQueNo ? 'Se lo decimos.' : una ? 'Te llega la confirmación.' : 'Te avisamos con la hora.') : d.va === 'si' ? 'Nos vemos ahí.' : 'Se lo decimos.'] : una ? [`${d.nombre ? `${d.nombre}, ¿te` : '¿Te'} va bien`, 'esta hora?'] : votando ? [`${d.nombre ? `${d.nombre}, ¿qué` : '¿Qué'} horas`, 'te van?'] : [`${d.nombre ? `${d.nombre}, ¿vienes` : '¿Vienes'}`, 'a la reunión?']}>
          <p className="ac-texto">
            <strong>{d.titulo}</strong>, con {d.de}.{d.inicio || una ? <span className="mt-1 block first-letter:uppercase">{cuandoEs(d.inicio || una!.inicio, d.duracion || 30)}</span> : null}
          </p>
          {d.notas ? <p className="ac-texto whitespace-pre-wrap">{d.notas}</p> : null}
          {votando ? (
            <div className="mt-5 text-left">
              <ContestarPropuesta key={hecho ? 'h' : 'v'} opciones={d.opciones || []} duracion={d.duracion || 30} votos={d.votos || {}} propone={d.propone} contestado={!!d.contestado} abrir={params.get('a') || ''} onMandar={mandar} />
              <p className="mt-3 text-[13px] text-[#3B4262]">{una ? 'La hora es' : 'Las horas son'} de Países Bajos.</p>
            </div>
          ) : (
            <>
              <button onClick={() => mandar({ va: 'si' })} disabled={!!mandando || d.va === 'si'} className={d.va === 'no' ? 'ac-btn borde' : 'ac-btn'}>
                {mandando === 'si' ? <Loader2 className="animate-spin" /> : d.va === 'si' ? <Check strokeWidth={2.6} /> : null} {d.va === 'si' ? 'Vas' : 'Voy'}
              </button>
              <button onClick={() => mandar({ va: 'no' })} disabled={!!mandando || d.va === 'no'} className="ac-btn borde">
                {d.va === 'no' ? 'Has dicho que no puedes' : 'No puedo'}
              </button>
              {d.va !== 'no' ? (
                <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-semibold text-[#2a10a8]">
                  {d.lugar?.startsWith('http') ? (
                    <a href={d.lugar} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5">
                      <Video size={16} /> Entrar a la videollamada
                    </a>
                  ) : null}
                  {d.google ? (
                    <a href={d.google} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5">
                      <CalendarPlus size={16} /> Google Calendar
                    </a>
                  ) : null}
                  <a href={icsDeEnlace(enlace)} className="inline-flex items-center gap-1.5">
                    <CalendarPlus size={16} /> Otro calendario
                  </a>
                </p>
              ) : null}
            </>
          )}
          {d.lugar && !d.lugar.startsWith('http') ? <p className="ac-texto mt-3">Dónde: {d.lugar}</p> : null}
        </AvisoAcceso>
      </div>
    </MarcoAcceso>
  )
}
