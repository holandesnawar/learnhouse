'use client'
/**
 * El antes y el después: el primer día lee un texto corto sin que nadie le
 * enseñe nada; el 7 lee EL MISMO. `GrabarTexto` sirve para las dos veces y
 * `Comparacion` las enseña juntas, con lo que de verdad ha mejorado.
 */
import React, { useEffect, useState } from 'react'
import { ArrowCounterClockwise, Play } from '@phosphor-icons/react'
import { confirmar } from '@/lib/nawar/confirmar'
import { BOTON, BOTON_2, Ondas, POPPINS, Rida, TITULO, base, callar, conAudio, diaLargo, pedir, sonar, useSuena, type Plan, type Voz } from './comun'
import { BotonGrabar, useGrabadora, type Toma } from './Grabadora'

export function GrabarTexto({ token, sesion, cual, voz, titulo, mensaje, onPlan, onSaltar }: { token: string; sesion: string; cual: 'inicio' | 'fin'; voz: Voz; titulo: string; mensaje: React.ReactNode; onPlan: (p: Plan) => void; onSaltar?: () => void }) {
  const [toma, setToma] = useState<Toma | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const suena = useSuena()
  const g = useGrabadora(setToma, 45)
  useEffect(() => () => callar(), [])

  async function guardar() {
    if (!toma) return
    callar()
    setEnviando(true)
    setError('')
    try {
      onPlan(await pedir<Plan>(`/plan/${encodeURIComponent(token)}/voz/${cual}`, { metodo: 'POST', form: conAudio(toma.blob, { segundos: toma.segundos.toFixed(1) }), sesion }))
    } catch (e: any) {
      setError(e?.message || 'No se ha podido guardar.')
      setEnviando(false)
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 space-y-6">
        <h2 className={TITULO} style={POPPINS}>
          {titulo}
        </h2>
        <Rida>{mensaje}</Rida>
        <div className="border-l-[3px] border-[#0b2da0] pl-4">
          <p className="text-[21px] font-semibold leading-[1.45] text-[#0B1020]">{voz.texto.nl}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-[#3D4560]">{voz.texto.es}</p>
        </div>
        {toma ? (
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => void sonar(toma.url, toma.url)} className={BOTON_2}>
              {suena === toma.url ? <Ondas className="text-[#0b2da0]" /> : <Play size={16} weight="fill" className="text-[#0b2da0]" />} Escúchate
            </button>
            <button type="button" disabled={enviando} onClick={() => setToma(null)} className={BOTON_2}>
              <ArrowCounterClockwise size={16} /> Grabar otra vez
            </button>
          </div>
        ) : (
          <BotonGrabar g={g} texto="Toca y léelo en voz alta" />
        )}
        {error ? <p className="text-center text-[14.5px] text-[#B91C1C]">{error}</p> : null}
      </div>
      <div className="pt-6">
        {toma ? (
          <button type="button" disabled={enviando} onClick={() => void guardar()} className={BOTON}>
            {enviando ? (cual === 'fin' ? 'Comparando tus dos voces…' : 'Guardando…') : cual === 'fin' ? 'Comparar con el día 1' : 'Guardar mi voz de hoy'}
          </button>
        ) : onSaltar ? (
          <button type="button" onClick={onSaltar} className="mx-auto block text-[14.5px] text-[#3D4560] underline underline-offset-2">
            Ahora no puedo grabarme
          </button>
        ) : null}
        <p className="mt-3 text-center text-[12.5px] leading-snug text-[#5A6480]">Tu voz se pasa a texto con un servicio externo para poder medirla. Solo la oyes tú y la puedes borrar.</p>
      </div>
    </div>
  )
}

export function Comparacion({ token, sesion, voz, nombre, onPlan }: { token: string; sesion: string; voz: Voz; nombre: string; onPlan: (p: Plan) => void }) {
  const suena = useSuena()
  const [seguidas, setSeguidas] = useState(false)
  useEffect(() => () => callar(), [])
  const url = (c: 'inicio' | 'fin') => `${base()}/plan/${encodeURIComponent(token)}/voz/${c}?v=${encodeURIComponent(voz[c]?.at || '')}`
  if (!voz.inicio || !voz.fin) return null
  const c = voz.comparacion
  const dias = Math.round((new Date(voz.fin.at).getTime() - new Date(voz.inicio.at).getTime()) / 86400000)

  async function lasDos() {
    if (seguidas) {
      setSeguidas(false)
      return callar()
    }
    setSeguidas(true)
    if (await sonar(url('inicio'), 'inicio')) await sonar(url('fin'), 'fin')
    setSeguidas(false)
  }
  const Fila = ({ cual, titulo }: { cual: 'inicio' | 'fin'; titulo: string }) => (
    <button type="button" onClick={() => void sonar(url(cual), cual)} className="flex w-full items-center gap-4 px-4 py-4 text-left">
      <span className="flex w-7 shrink-0 justify-center text-[#0b2da0]">{suena === cual ? <Ondas /> : <Play size={26} weight="fill" />}</span>
      <span className="flex-1">
        <span className="block text-[17px] font-semibold text-[#0B1020]">{titulo}</span>
        <span className="block text-[14px] text-[#3D4560]">{diaLargo((voz[cual]?.at || '').slice(0, 10))}</span>
      </span>
      <span className="text-[14px] tabular-nums text-[#3D4560]">{Math.round(voz[cual]?.segundos || 0)} s</span>
    </button>
  )
  return (
    <section>
      <h2 className={TITULO} style={POPPINS}>
        Tu voz, {dias > 0 ? `${dias} ${dias === 1 ? 'día' : 'días'} después` : 'antes y después'}
      </h2>
      <div className="mt-4 divide-y divide-[#EDF0F6] rounded-2xl border border-[#E4E8F2] bg-white">
        <Fila cual="inicio" titulo="El primer día" />
        <Fila cual="fin" titulo="Hoy" />
      </div>
      <button type="button" onClick={() => void lasDos()} className={`${BOTON} mt-3`}>
        {seguidas ? <Ondas /> : <Play size={18} weight="fill" />} {seguidas ? 'Parar' : 'Escuchar las dos seguidas'}
      </button>
      {c?.palabras || c?.segundos ? (
        <div className="mt-6 space-y-5">
          {c.palabras ? <Barras titulo="Palabras que se te entienden" antes={c.palabras.antes} ahora={c.palabras.ahora} total={c.palabras.total} /> : null}
          {c.segundos ? (
            <p className="text-[16px] leading-relaxed text-[#0B1020]">
              El primer día tardaste <b className="font-semibold">{c.segundos.antes} segundos</b>. Hoy, <b className="font-semibold text-[#15803D]">{c.segundos.ahora}</b>.
            </p>
          ) : null}
        </div>
      ) : null}
      {c?.mensaje ? (
        <div className="mt-6">
          <Rida nota="mensaje automático a partir de tus dos grabaciones">{c.mensaje}</Rida>
        </div>
      ) : null}
      <button
        type="button"
        onClick={async () => {
          if (await confirmar(`${nombre}, se borran tus dos grabaciones y no se pueden recuperar.`, { boton: 'Borrar', peligro: true })) onPlan(await pedir<Plan>(`/plan/${encodeURIComponent(token)}/voz`, { metodo: 'DELETE', sesion }))
        }}
        className="mt-6 text-[13.5px] text-[#5A6480] underline underline-offset-2"
      >
        Borrar mis grabaciones
      </button>
    </section>
  )
}

function Barras({ titulo, antes, ahora, total }: { titulo: string; antes: number; ahora: number; total: number }) {
  const [lleno, setLleno] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setLleno(true), 200)
    return () => clearTimeout(t)
  }, [])
  const Barra = ({ que, n, color }: { que: string; n: number; color: string }) => (
    <div className="mt-2.5 flex items-center gap-3">
      <span className="w-[74px] shrink-0 text-[14px] text-[#3D4560]">{que}</span>
      <span className="h-3 flex-1 overflow-hidden rounded-full bg-[#EDF0F6]">
        <span className="block h-full rounded-full transition-[width] duration-1000 ease-out" style={{ width: lleno ? `${(n / total) * 100}%` : '0%', background: color }} />
      </span>
      <span className="min-w-[62px] shrink-0 whitespace-nowrap text-right text-[15px] font-semibold tabular-nums text-[#0B1020]">
        {n} de {total}
      </span>
    </div>
  )
  return (
    <div>
      <p className="text-[16px] font-semibold text-[#0B1020]">{titulo}</p>
      <Barra que="Primer día" n={antes} color="#9FB3EC" />
      <Barra que="Hoy" n={ahora} color="#16A34A" />
    </div>
  )
}
