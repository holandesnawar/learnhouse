'use client'

/**
 * Corregir una entrega: lo que se pide, lo que entregó (texto y/o nota de voz),
 * la rúbrica de 4 criterios y la corrección. Salió de `SeguimientoPanel` el
 * 24/12/2026: lo usan «Semana a semana» y la página «Tareas».
 */

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Loader2, X } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import VoiceRecorder from '@components/Pages/Messages/VoiceRecorder'
import { BOTON, BOTON_PRINCIPAL, META, TARJETA } from '@components/Dashboard/Pages/Panel/ui'
import { corregirEntrega, getEntrega, puntuarEntrega, reabrirEntrega, tieneRubrica, type PorCorregir, type TareaRubrica } from '@services/tareas/tareas'
import { confirmar } from '@lib/nawar/confirmar'
import AudioPrivado from './AudioPrivado'
import { PuntuarRubrica, useRubrica } from './Rubrica'

function haceCuando(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' }).replace('.', '') +
    ' · ' +
    d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' })
}

export default function Corrector({ entregaId, onClose, onHecho }: { entregaId: number; onClose: () => void; onHecho: () => void }) {
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [dato, setDato] = useState<PorCorregir | null>(null)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState('')
  const [audio, setAudio] = useState<{ blob: Blob; seg: number; url: string } | null>(null)
  const [guardando, setGuardando] = useState(false)
  // La rúbrica (21/12/2026): apagada, solo la ven los administradores.
  const rubrica = useRubrica()
  const [puntos, setPuntos] = useState<Record<string, number>>({})

  useEffect(() => {
    setDato(null)
    setError('')
    setAudio(null)
    setPuntos({})
    getEntrega(entregaId, token)
      .then((d) => {
        setDato(d)
        setTexto(d.entrega.correccion_texto || '')
        const r: any = d.entrega.rubrica || {}
        const p: Record<string, number> = {}
        for (const k of ['tarea', 'vocabulario', 'gramatica', 'comunicacion']) if (typeof r[k] === 'number') p[k] = r[k]
        setPuntos(p)
      })
      .catch((e) => setError(e?.message || 'No se pudo abrir'))
  }, [entregaId, token])

  // Una tarea con rúbrica se corrige siempre con los 4 criterios (24/12/2026):
  // sin ellos no cuenta para los estándares del alumno.
  const conRubrica = !!rubrica?.puede?.preparar && tieneRubrica(dato?.rubrica_tarea)
  const faltan = conRubrica ? rubrica!.criterios.filter((c) => typeof puntos[c.id] !== 'number') : []

  async function guardar() {
    if (faltan.length) {
      toast.error(`Falta puntuar: ${faltan.map((c) => c.nombre).join(', ')}`)
      return
    }
    setGuardando(true)
    try {
      if (conRubrica) await puntuarEntrega(entregaId, puntos, token)
      await corregirEntrega(entregaId, { texto, audio: audio?.blob || null, audioSeg: audio?.seg || 0 }, token)
      toast.success('Corregida: le llega el aviso en la campana')
      onHecho()
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  async function reabrir() {
    if (!(await confirmar('¿Quitar la corrección? Vuelve a «por corregir» y se borra tu nota de voz.', { boton: 'Quitar la corrección' }))) return
    try {
      await reabrirEntrega(entregaId, token)
      onHecho()
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo quitar')
    }
  }

  return (
    <div className={`${TARJETA} p-4 space-y-3`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14.5px] font-semibold text-gray-900 truncate">
            {dato ? `${dato.nombre} · ${dato.tema}` : 'Cargando…'}
          </p>
          {dato ? <p className={META}>Entregó el {haceCuando(dato.entrega.entregada_at)}</p> : null}
        </div>
        <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-700" aria-label="Cerrar">
          <X size={16} />
        </button>
      </div>
      {error ? <p className="text-[13px] text-red-700">{error}</p> : null}
      {dato ? (
        <>
          <details className="text-[13.5px] text-[#1F2937]" open={conRubrica}>
            <summary className="cursor-pointer font-semibold">Lo que se le pide</summary>
            {conRubrica ? (
              <>
                <p className="mt-1 whitespace-pre-wrap">{(dato.rubrica_tarea as TareaRubrica).situacion}</p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                  {(dato.rubrica_tarea as TareaRubrica).incluir.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
                {(dato.rubrica_tarea as TareaRubrica).formato ? <p className="mt-1.5">{(dato.rubrica_tarea as TareaRubrica).formato}</p> : null}
              </>
            ) : (
              <p className="mt-1 whitespace-pre-wrap">{dato.enunciado}</p>
            )}
          </details>
          {dato.entrega.texto ? (
            <div className="rounded-md bg-[#F9FAFB] px-3 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap text-gray-900">{dato.entrega.texto}</div>
          ) : (
            <p className={META}>Sin texto.</p>
          )}
          {dato.entrega.tiene_audio ? (
            <AudioPrivado entregaId={dato.entrega.id} cual="alumno" token={token} segundos={dato.entrega.audio_seg} />
          ) : null}

          {conRubrica ? (
            <PuntuarRubrica
              cfg={rubrica!}
              estandares={((dato.rubrica_tarea as any)?.estandares as number[]) || []}
              valor={puntos as any}
              onChange={(v) => setPuntos(v as Record<string, number>)}
            />
          ) : null}
          <div className="border-t border-[#F3F4F6] pt-3 space-y-2">
            <p className="text-[13px] font-semibold text-gray-900">Tu corrección</p>
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={3}
              placeholder={conRubrica ? 'Una cosa que está bien, una o dos que mejorar y la frase corregida como ejemplo' : 'Escribe la corrección (opcional)…'}
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-[13.5px] outline-none focus:border-gray-900 resize-y"
            />
            {dato.entrega.tiene_correccion_audio && !audio ? (
              <AudioPrivado entregaId={dato.entrega.id} cual="correccion" token={token} segundos={dato.entrega.correccion_audio_seg} />
            ) : null}
            {audio ? (
              <div className="flex items-center gap-2">
                <audio src={audio.url} controls className="h-9 flex-1 min-w-0" />
                <button onClick={() => setAudio(null)} className={BOTON}>
                  Quitar
                </button>
              </div>
            ) : (
              <VoiceRecorder
                textoGrabar={dato.entrega.tiene_correccion_audio ? 'Grabar otra nota de voz' : 'Corregir con nota de voz'}
                etiqueta="Usar esta grabación"
                sending={false}
                onSend={async (blob, seg) => setAudio({ blob, seg, url: URL.createObjectURL(blob) })}
              />
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button onClick={guardar} disabled={guardando} className={BOTON_PRINCIPAL}>
                {guardando ? <Loader2 size={13} className="animate-spin" /> : <Check size={14} />}
                {dato.entrega.estado === 'corregida' ? 'Guardar la corrección' : 'Marcar corregida'}
              </button>
              {dato.entrega.estado === 'corregida' ? (
                <button onClick={reabrir} className={BOTON}>
                  Quitar la corrección
                </button>
              ) : null}
              {conRubrica ? null : <span className={META}>Sin texto ni voz también vale: «visto, todo bien».</span>}
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
