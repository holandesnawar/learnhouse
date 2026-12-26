'use client'
/**
 * El tema de la semana, arriba de la sala de profes (03/12/2026). Usuario:
 * «cada semana en la sala de profes estaría bien que saliese el tema de la
 * semana, para aclarar que ese será el tema de la conversación».
 *
 * Lo ve todo el equipo; lo pone un administrador (el de esta semana y, si
 * quiere, el de la que viene). Sin tema puesto, al profe no le sale nada y al
 * administrador una línea para ponerlo. Servidor:
 * apps/api/src/services/equipo/tema_semana.py.
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { MessagesSquare, Pencil } from 'lucide-react'
import { guardarTemaSemana, type TemasSala } from '@services/equipo/equipo'
import { POPPINS } from './estilo'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']

/** «30 nov – 6 dic» para la semana que empieza ese lunes. */
export function rangoSemana(lunes: string): string {
  const [a, m, d] = lunes.split('-').map(Number)
  if (!a || !m || !d) return ''
  const ini = new Date(Date.UTC(a, m - 1, d))
  const fin = new Date(Date.UTC(a, m - 1, d + 6))
  const dia = (f: Date) => `${f.getUTCDate()} ${MESES[f.getUTCMonth()]}`
  return `${dia(ini)} – ${dia(fin)}`
}

function Editor({
  orgId,
  token,
  temas,
  onGuardado,
  onCerrar,
}: {
  orgId: number
  token: string
  temas: TemasSala
  onGuardado: (t: TemasSala) => void
  onCerrar: () => void
}) {
  const [semana, setSemana] = useState(temas.este_lunes)
  const de = semana === temas.este_lunes ? temas.actual : temas.siguiente
  const [tema, setTema] = useState(de?.tema || '')
  const [nota, setNota] = useState(de?.nota || '')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const elegir = (s: string) => {
    setSemana(s)
    const t = s === temas.este_lunes ? temas.actual : temas.siguiente
    setTema(t?.tema || '')
    setNota(t?.nota || '')
    setError('')
  }

  const guardar = async () => {
    setGuardando(true)
    setError('')
    try {
      onGuardado(await guardarTemaSemana(orgId, { semana, tema, nota }, token))
      onCerrar()
    } catch (e: any) {
      setError(e?.message || 'No se ha podido guardar')
    } finally {
      setGuardando(false)
    }
  }

  const pestana = (s: string, titulo: string) => (
    <button
      type="button"
      onClick={() => elegir(s)}
      className={`h-8 px-3 rounded-lg text-[13px] font-semibold ${semana === s ? 'bg-[#0b2da0] text-white' : 'text-[#5B6382] hover:text-[#0B1033]'}`}
    >
      {titulo} · {rangoSemana(s)}
    </button>
  )

  return (
    <div className="mt-3 rounded-xl border border-[#DDE3EF] bg-white p-4">
      <div className="flex flex-wrap gap-1">
        {pestana(temas.este_lunes, 'Esta semana')}
        {pestana(temas.siguiente_lunes, 'La que viene')}
      </div>
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">Tema</label>
      <input
        value={tema}
        onChange={(e) => setTema(e.target.value)}
        maxLength={140}
        placeholder="Por ejemplo: Sinterklaas y las fiestas de diciembre"
        className="mt-1 w-full h-10 rounded-lg border border-[#DDE3EF] px-3 text-[14.5px] outline-none focus:border-[#0b2da0]"
      />
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">
        Nota para el equipo <span className="font-normal text-[#6B7393]">(opcional: vocabulario, preguntas, ideas)</span>
      </label>
      <textarea
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        maxLength={600}
        rows={2}
        className="mt-1 w-full rounded-lg border border-[#DDE3EF] px-3 py-2 text-[14px] outline-none focus:border-[#0b2da0]"
      />
      {error ? <p className="mt-2 text-[13px] text-red-700">{error}</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando}
          className="h-9 px-4 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold hover:bg-[#0a2690] disabled:opacity-60"
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onCerrar} className="h-9 px-3 text-[13.5px] font-semibold text-[#5B6382] hover:text-[#0B1033]">
          Cancelar
        </button>
        <span className="text-[12.5px] text-[#6B7393]">Dejar el tema vacío lo quita. Lo ve todo el equipo, no los alumnos.</span>
      </div>
    </div>
  )
}

export default function TemaSemana({
  orgId,
  token,
  admin,
  temas,
  onCambio,
}: {
  orgId: number
  token: string
  admin: boolean
  temas: TemasSala | null | undefined
  onCambio: (t: TemasSala) => void
}) {
  const [editando, setEditando] = useState(false)
  if (!temas) return null
  const t = temas.actual
  const sig = temas.siguiente

  if (!t && !admin) {
    return sig ? (
      <p className="mt-4 text-[13.5px] text-[#5B6382]">
        La semana que viene ({rangoSemana(temas.siguiente_lunes)}): <span className="font-semibold text-[#0B1033]">{sig.tema}</span>
      </p>
    ) : null
  }

  return (
    <section className="mt-5 rounded-2xl border border-[#E4E8F2] bg-[#F7F9FE] px-5 py-4">
      {t ? (
        <div className="flex items-start gap-3.5">
          <MessagesSquare size={26} strokeWidth={1.8} className="shrink-0 mt-0.5 text-[#0b2da0]" />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-[#0b2da0]">Tema de la semana · {rangoSemana(temas.este_lunes)}</p>
            <p className="mt-0.5 text-[20px] sm:text-[22px] font-bold text-[#0B1033] leading-snug" style={POPPINS}>
              {t.tema}
            </p>
            <p className="mt-0.5 text-[13.5px] text-[#5B6382]">Es el tema de la conversación en las clases de esta semana.</p>
            {t.nota ? <p className="mt-2 text-[14px] text-[#0B1033] whitespace-pre-wrap">{t.nota}</p> : null}
            <Link href={`/equipo?vista=temas${t.tema_id ? `&tema=${t.tema_id}` : ''}`} className="mt-1.5 inline-block text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
              {t.tema_id ? 'Cómo trabajarlo en cada clase' : 'Ver los temas de las próximas semanas'}
            </Link>
            {sig ? (
              <p className="mt-2 text-[13px] text-[#5B6382]">
                La semana que viene: <span className="font-semibold text-[#0B1033]">{sig.tema}</span>
              </p>
            ) : null}
          </div>
          {admin && !editando ? (
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="shrink-0 h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#DDE3EF] bg-white text-[13px] font-semibold text-[#0b2da0] hover:border-[#0b2da0]"
            >
              <Pencil size={14} /> Cambiar
            </button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <MessagesSquare size={22} strokeWidth={1.8} className="text-[#0b2da0]" />
          <p className="flex-1 min-w-[200px] text-[14px] text-[#5B6382]">
            Aún no hay tema para esta semana ({rangoSemana(temas.este_lunes)}).
            {sig ? (
              <>
                {' '}
                La que viene: <span className="font-semibold text-[#0B1033]">{sig.tema}</span>.
              </>
            ) : null}
          </p>
          {!editando ? (
            <>
              <Link href="/equipo?vista=temas" className="text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
                Elegirlo del banco
              </Link>
              <button
                type="button"
                onClick={() => setEditando(true)}
                className="h-9 px-3.5 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold hover:bg-[#0a2690]"
              >
                Escribirlo
              </button>
            </>
          ) : null}
        </div>
      )}
      {editando ? <Editor orgId={orgId} token={token} temas={temas} onGuardado={onCambio} onCerrar={() => setEditando(false)} /> : null}
    </section>
  )
}
