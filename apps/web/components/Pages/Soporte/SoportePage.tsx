'use client'

/**
 * `/soporte` (14/12/2026): Ayuda y soporte. Para la certificación de calidad
 * (ARP): un sitio claro con los canales de la escuela y una forma de pedir
 * ayuda que deja rastro (cuándo se pidió, cuándo se contestó, si se resolvió).
 *
 * Arriba, a dónde escribir según lo que pase (Consultas, Mensajes, el aviso de
 * fallo de cada ejercicio). Debajo, «Abrir una solicitud» y «Tus
 * solicitudes» con su conversación. Servidor: services/soporte/soporte.py.
 */

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { ArrowRight, ChatCircleDots, CheckCircle, Envelope, Flag, Lifebuoy, Question, ThumbsDown, ThumbsUp } from '@phosphor-icons/react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { CAJA, POPPINS } from '@components/Pages/Puntos/Logros'
import {
  crearSolicitud,
  darPorResuelta,
  getMisSolicitudes,
  marcarVista,
  responderSolicitud,
  textoCompromiso,
  valorarSolicitud,
  type MisSolicitudes,
  type Solicitud,
} from '@services/soporte/soporte'

const CAMPO =
  'w-full rounded-xl border border-[#E3E8F2] bg-white px-3.5 py-2.5 text-[15px] text-[#0B1020] outline-none placeholder:text-[#9AA3B2] focus:border-[#0b2da0] focus:ring-[3px] focus:ring-[#0b2da0]/12'
const BOTON = 'inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#0b2da0] px-5 text-[14px] font-semibold text-white hover:bg-[#09248a] disabled:opacity-60'
const BOTON_2 = 'inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#E3E8F2] bg-white px-4 text-[13.5px] font-semibold text-[#0B1020] hover:border-[#0b2da0] hover:text-[#0b2da0]'

const ESTADO: Record<string, { texto: string; color: string }> = {
  abierta: { texto: 'Esperando al equipo', color: '#B7791F' },
  respondida: { texto: 'Te hemos respondido', color: '#0b2da0' },
  resuelta: { texto: 'Resuelta', color: '#16A34A' },
}

const CANALES = [
  {
    icono: Question,
    titulo: 'Una duda de neerlandés',
    texto: 'Pregúntala en Consultas: te responde un profe y la ven también tus compañeros.',
    href: '/consultas',
    boton: 'Ir a Consultas',
  },
  {
    icono: ChatCircleDots,
    titulo: 'Hablar con el equipo',
    texto: 'Para lo personal (tu plan, tu grupo, una clase que no puedes hacer), escríbenos por Mensajes.',
    href: '/mensajes',
    boton: 'Abrir Mensajes',
  },
  {
    icono: Flag,
    titulo: 'Un fallo en un ejercicio',
    texto: 'Pulsa «¿Ves un fallo? Avísanos» debajo del propio ejercicio: nos llega con la lección exacta.',
    href: '',
    boton: '',
  },
]

function Burbuja({ m }: { m: Solicitud['mensajes'][number] }) {
  return (
    <div className={`flex ${m.equipo ? 'justify-start' : 'justify-end'}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${m.equipo ? 'bg-[#F3F5F9]' : 'bg-[#E9EFFE]'}`}>
        <p className="text-[12px] font-semibold text-[#6B7384]">
          {m.equipo ? m.por || 'El equipo' : 'Tú'} · {haceCuanto(m.at)}
        </p>
        <p className="mt-0.5 whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#0B1020]">{m.texto}</p>
      </div>
    </div>
  )
}

export function UnaSolicitud({
  s,
  abierta,
  alAbrir,
  alCambiar,
  orgId,
  token,
}: {
  s: Solicitud
  abierta: boolean
  alAbrir: () => void
  alCambiar: (s: Solicitud) => void
  orgId: number
  token: string
}) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [nota, setNota] = useState('')
  const e = ESTADO[s.estado] || ESTADO.abierta

  async function enviar() {
    if (!texto.trim()) return
    setEnviando(true)
    const r = await responderSolicitud(orgId, s.id, texto, token)
    setEnviando(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    setTexto('')
    alCambiar(r.datos!)
  }

  async function resolver() {
    const r = await darPorResuelta(orgId, s.id, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    alCambiar(r.datos!)
  }

  async function valorar(v: number) {
    const r = await valorarSolicitud(orgId, s.id, v, nota, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    toast.success('¡Gracias!')
    alCambiar(r.datos!)
  }

  return (
    <div id={`solicitud-${s.id}`} className="border-b border-[#EEF0F5] last:border-b-0">
      <button type="button" onClick={alAbrir} className="flex w-full items-start justify-between gap-3 py-4 text-left">
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            {s.sin_ver ? <span className="h-2 w-2 shrink-0 rounded-full bg-[#0b2da0]" /> : null}
            <span className="truncate text-[15px] font-semibold text-[#0B1020]">{s.asunto}</span>
          </span>
          <span className="mt-0.5 block text-[13px] text-[#6B7384]">
            {s.tipo_nombre} · {haceCuanto(s.created_at)}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium" style={{ color: e.color }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: e.color }} />
          {e.texto}
        </span>
      </button>
      {abierta ? (
        <div className="space-y-3 pb-5">
          {s.mensajes.map((m, i) => (
            <Burbuja key={i} m={m} />
          ))}
          {s.estado === 'abierta' ? (
            <p className="text-[13px] text-[#6B7384]">La hemos recibido. Te avisamos aquí, en la campana y por correo en cuanto te respondamos.</p>
          ) : null}
          {s.estado !== 'resuelta' ? (
            <div className="space-y-2 pt-1">
              <textarea
                className={CAMPO}
                rows={2}
                placeholder={s.estado === 'respondida' ? 'Contesta si aún no está resuelto…' : 'Añade algo más…'}
                value={texto}
                onChange={(ev) => setTexto(ev.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <button className={BOTON} disabled={enviando || !texto.trim()} onClick={enviar}>
                  Enviar
                </button>
                {s.primera_respuesta_at ? (
                  <button className={BOTON_2} onClick={resolver}>
                    <CheckCircle size={16} /> Ya está resuelto
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-[13.5px] text-[#16A34A]">
              <CheckCircle size={16} weight="fill" /> Resuelta {haceCuanto(s.resuelta_at)}. Si vuelve a pasar, abre otra o contesta aquí.
            </p>
          )}
          {s.primera_respuesta_at ? (
            s.valoracion ? (
              <p className="text-[13px] text-[#6B7384]">
                Nos dijiste que {s.valoracion > 0 ? 'te sirvió' : 'no te sirvió'}. ¡Gracias por decírnoslo!
              </p>
            ) : (
              <div className="rounded-xl bg-[#F7F8FB] p-3.5">
                <p className="text-[14px] font-semibold text-[#0B1020]">¿Te ha servido nuestra respuesta?</p>
                <input
                  className={`${CAMPO} mt-2 py-2 text-[14px]`}
                  placeholder="Si quieres, cuéntanos por qué (opcional)"
                  value={nota}
                  onChange={(ev) => setNota(ev.target.value)}
                />
                <div className="mt-2 flex gap-2">
                  <button className={BOTON_2} onClick={() => valorar(1)}>
                    <ThumbsUp size={16} /> Sí
                  </button>
                  <button className={BOTON_2} onClick={() => valorar(-1)}>
                    <ThumbsDown size={16} /> No
                  </button>
                </div>
              </div>
            )
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export default function SoportePage() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [datos, setDatos] = useState<MisSolicitudes | null>(null)
  const [fallo, setFallo] = useState('')
  const [tipo, setTipo] = useState('acceso')
  const [asunto, setAsunto] = useState('')
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [abierta, setAbierta] = useState<number | null>(null)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await getMisSolicitudes(org.id, token)
    if (r.ok) {
      setDatos(r.datos!)
      setFallo('')
    } else setFallo(r.error || 'No se han podido cargar')
  }, [org?.id, token])

  useEffect(() => {
    cargar()
  }, [cargar])

  // `?s=<id>` (la campana y el correo): abre esa solicitud y la da por vista.
  useEffect(() => {
    if (!datos || typeof window === 'undefined') return
    const s = Number(new URLSearchParams(window.location.search).get('s') || 0)
    if (s && datos.solicitudes.some((x) => x.id === s)) {
      setAbierta(s)
      setTimeout(() => document.getElementById(`solicitud-${s}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos === null])

  useEffect(() => {
    if (!abierta || !datos) return
    const s = datos.solicitudes.find((x) => x.id === abierta)
    if (s?.sin_ver) {
      marcarVista(org.id, s.id, token)
      setDatos({ ...datos, solicitudes: datos.solicitudes.map((x) => (x.id === s.id ? { ...x, sin_ver: false } : x)) })
    }
  }, [abierta, datos, org?.id, token])

  async function enviar() {
    if (!asunto.trim() || !texto.trim()) return toast.error('Escribe el asunto y qué te pasa')
    setEnviando(true)
    const r = await crearSolicitud(
      org.id,
      {
        tipo,
        asunto,
        texto,
        pagina: typeof document !== 'undefined' ? document.referrer.slice(0, 300) : '',
        navegador: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 300) : '',
      },
      token,
    )
    setEnviando(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido enviar')
    toast.success('¡Recibida! Te respondemos lo antes posible.')
    setAsunto('')
    setTexto('')
    setAbierta(r.datos!.id)
    await cargar()
  }

  const cambiar = (s: Solicitud) => setDatos((d) => (d ? { ...d, solicitudes: d.solicitudes.map((x) => (x.id === s.id ? s : x)) } : d))
  const tipos = datos?.tipos || {}

  return (
    <div className="mx-auto w-full max-w-[860px] space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <h1 className="flex items-center gap-2.5 text-[26px] font-bold text-[#0B1020] sm:text-[30px]" style={POPPINS}>
          <Lifebuoy size={28} className="text-[#0b2da0]" /> Ayuda y soporte
        </h1>
        <p className="mt-1 text-[15px] text-[#4B5565]">
          Estamos para ayudarte. Elige el canal que mejor encaja con lo que te pasa.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {CANALES.map((c) => (
          <div key={c.titulo} className={`${CAJA} flex flex-col p-4`}>
            <c.icono size={24} className="text-[#0b2da0]" />
            <p className="mt-2 text-[15px] font-semibold text-[#0B1020]">{c.titulo}</p>
            <p className="mt-1 flex-1 text-[13.5px] leading-relaxed text-[#4B5565]">{c.texto}</p>
            {c.href ? (
              <Link href={c.href} className="mt-3 inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
                {c.boton} <ArrowRight size={14} />
              </Link>
            ) : null}
          </div>
        ))}
      </div>

      <section className={`${CAJA} p-5 sm:p-6`}>
        <h2 className="text-[18px] font-semibold text-[#0B1020]" style={POPPINS}>
          Algo no funciona, o tienes una duda de pagos o de tu acceso
        </h2>
        <p className="mt-1 text-[14px] text-[#4B5565]">
          Abre una solicitud y te respondemos en menos de {textoCompromiso(datos?.horario) || '8 horas laborables'}. Queda guardada con su estado para que puedas seguirla.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(tipos).map(([k, v]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTipo(k)}
              className={`rounded-full border px-3.5 py-1.5 text-[13.5px] font-medium ${
                tipo === k ? 'border-[#0b2da0] bg-[#0b2da0] text-white' : 'border-[#E3E8F2] bg-white text-[#0B1020] hover:border-[#0b2da0]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          <input className={CAMPO} placeholder="Asunto, en pocas palabras (p. ej. «No me carga el vídeo de la lección 2.3»)" value={asunto} maxLength={140} onChange={(e) => setAsunto(e.target.value)} />
          <textarea
            className={CAMPO}
            rows={4}
            placeholder="¿Qué te pasa? Cuanto más detalle (dónde, desde qué dispositivo, qué sale en pantalla), antes lo arreglamos."
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button className={BOTON} disabled={enviando} onClick={enviar}>
            Enviar solicitud
          </button>
        </div>
      </section>

      <section>
        <h2 className="text-[18px] font-semibold text-[#0B1020]" style={POPPINS}>
          Tus solicitudes
        </h2>
        {fallo ? (
          <p className="mt-2 text-[14px] text-[#C8322B]">
            {fallo} ·{' '}
            <button className="underline" onClick={cargar}>
              Reintentar
            </button>
          </p>
        ) : !datos ? (
          <div className="mt-3 h-[80px] animate-pulse rounded-2xl bg-white" />
        ) : datos.solicitudes.length === 0 ? (
          <p className="mt-2 text-[14px] text-[#6B7384]">Aún no has abierto ninguna.</p>
        ) : (
          <div className={`${CAJA} mt-3 px-4 sm:px-5`}>
            {datos.solicitudes.map((s) => (
              <UnaSolicitud
                key={s.id}
                s={s}
                abierta={abierta === s.id}
                alAbrir={() => setAbierta(abierta === s.id ? null : s.id)}
                alCambiar={cambiar}
                orgId={org.id}
                token={token}
              />
            ))}
          </div>
        )}
      </section>

      <p className="flex items-center gap-2 text-[13.5px] text-[#6B7384]">
        <Envelope size={16} /> ¿No puedes entrar a la escuela? Escríbenos a{' '}
        <a href="mailto:info@holandesnawar.com" className="font-semibold text-[#0b2da0] hover:underline">
          info@holandesnawar.com
        </a>
      </p>
    </div>
  )
}
