'use client'
/**
 * El principio del reto: Rida pregunta y contesta a cada respuesta, como en un
 * chat. Lo que se cuenta aquí cambia los siete días (frases, conversación del
 * día 4 y lo que dice Rida), así que cada pregunta tiene que servir para algo.
 * Quien se apuntó en la web (holandesnawar.com/reto) llega con su `token`: sus
 * datos ya están y el último paso no sale.
 */
import React, { useEffect, useState } from 'react'
import { ArrowLeft, Check } from '@phosphor-icons/react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { BOTON, POPPINS, Rida, diaLargo, pedir, type Plan } from './comun'

type Opcion = { id: string; nombre: string; detalle?: string; nl?: string }
type Opciones = {
  vive: Opcion[]
  origenes: Opcion[]
  motivos: Opcion[]
  trabajos: Opcion[]
  niveles: Opcion[]
  tiempos: Opcion[]
  bloqueos: Opcion[]
  metas: string[]
  reacciones: Record<string, Record<string, string>>
}
const CAMPO =
  'w-full rounded-2xl border border-[#D9DFEA] bg-white px-4 py-3.5 text-[16px] text-[#0B1020] outline-none placeholder:text-[#7C8AA8] focus:border-[#0b2da0] focus:ring-2 focus:ring-[#0b2da0]/15'
type Respuestas = { vive: string; ciudad: string; origen: string; motivo: string; trabajo: string; nivel: string; tiempo: string; bloqueo: string; meta: string }
type Paso = 'vive' | 'tiempo' | 'origen' | 'motivo' | 'bloqueo' | 'trabajo' | 'nivel' | 'meta' | 'datos'
const PASOS: Paso[] = ['vive', 'tiempo', 'origen', 'motivo', 'bloqueo', 'trabajo', 'nivel', 'meta', 'datos']
const PREGUNTA: Record<Paso, string> = {
  vive: '¿Dónde vives?',
  tiempo: '¿Cuánto llevas allí?',
  origen: '¿De dónde eres?',
  motivo: '¿Dónde te hace más falta el holandés?',
  bloqueo: 'Cuando intentas hablar, ¿qué te pasa?',
  trabajo: '¿A qué te dedicas?',
  nivel: '¿Cuánto holandés sabes?',
  meta: 'Imagina que ya lo hablas. ¿Qué es lo primero que harías?',
  datos: '¿A dónde te mando el reto?',
}

type Props = { utm: URLSearchParams; salida: string; onListo: (token: string) => void; token?: string; nombre?: string; onPlan?: (plan: Plan) => void }
export default function Preguntas({ utm, salida, onListo, token, nombre: suNombre, onPlan }: Props) {
  const session = useLHSession() as any
  const sesion: string = session?.data?.tokens?.access_token || ''
  const [op, setOp] = useState<Opciones | null>(null)
  const [paso, setPaso] = useState<Paso>('vive')
  const [dicho, setDicho] = useState('')
  const [r, setR] = useState<Respuestas>({ vive: '', ciudad: '', origen: '', motivo: '', trabajo: '', nivel: '', tiempo: '', bloqueo: '', meta: '' })
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [telefono, setTelefono] = useState('')
  const [trampa, setTrampa] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    pedir<Opciones>('/opciones').then(setOp).catch(() => setError('No se han podido cargar las preguntas. Recarga la página.'))
  }, [])
  // Quien ya tiene la sesión abierta no escribe otra vez su nombre y su correo.
  const yo = session?.data?.user
  useEffect(() => {
    if (yo?.email) {
      setNombre((x) => x || [yo.first_name, yo.last_name].filter(Boolean).join(' '))
      setEmail((x) => x || yo.email)
    }
  }, [yo?.email, yo?.first_name, yo?.last_name])

  const pasosDe = (vive: string) => PASOS.filter((x) => (x !== 'tiempo' || vive !== 'fuera') && (x !== 'datos' || !token))
  const pasos = pasosDe(r.vive)
  const n = pasos.indexOf(paso)
  const ir = (p: Paso) => {
    setError('')
    setPaso(p)
    window.scrollTo({ top: 0 })
  }
  const seguir = (campo: keyof Respuestas, valor: string) => {
    const nuevo = { ...r, [campo]: valor }
    setR(nuevo)
    setDicho(op?.reacciones[campo]?.[valor] || '')
    const lista = pasosDe(nuevo.vive)
    const siguiente = lista[lista.indexOf(paso) + 1]
    if (!siguiente) return void guardar(nuevo)
    if (siguiente === 'datos' && !telefono) setTelefono(nuevo.vive === 'be' ? '+32 ' : nuevo.vive === 'fuera' ? '+' : '+31 ')
    setTimeout(() => ir(siguiente), 140)
  }

  // Se apuntó en la web: con la última respuesta, su reto está listo.
  async function guardar(respuestas: Respuestas) {
    if (enviando) return
    setEnviando(true)
    setError('')
    try {
      onPlan?.(await pedir<Plan>(`/plan/${encodeURIComponent(token || '')}/respuestas`, { metodo: 'POST', sesion, cuerpo: { respuestas } }))
      window.scrollTo(0, 0)
    } catch (e: any) {
      setError(e?.message || 'Algo no ha ido bien. Prueba otra vez.')
    }
    setEnviando(false)
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (enviando) return
    setEnviando(true)
    setError('')
    try {
      const res = await pedir<{ token: string }>('/empezar', {
        metodo: 'POST',
        sesion,
        cuerpo: {
          nombre,
          email,
          telefono,
          respuestas: r,
          website: trampa,
          referrer: document.referrer.slice(0, 120),
          ...Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_placement'].map((k) => [k, utm.get(k) || ''])),
        },
      })
      if (res.token) return onListo(res.token)
      setError('No se ha podido montar tu reto. Prueba otra vez.')
    } catch (e: any) {
      setError(e?.message || 'Algo no ha ido bien. Prueba otra vez.')
    }
    setEnviando(false)
  }

  const Lista = ({ campo, de, dos }: { campo: keyof Respuestas; de: Opcion[]; dos?: boolean }) => (
    <div className={dos ? 'grid grid-cols-2 gap-2.5' : 'space-y-2.5'}>
      {de.map((o) => (
        <button key={o.id} type="button" onClick={() => seguir(campo, o.id)} className={`w-full rounded-2xl border bg-white px-4 py-3.5 text-left transition-colors hover:border-[#8FA6E8] ${r[campo] === o.id ? 'border-[#0b2da0]' : 'border-[#D9DFEA]'}`}>
          <span className="block text-[16px] font-semibold leading-snug text-[#0B1020]">{o.nombre}</span>
          {o.detalle ? <span className="mt-0.5 block text-[14px] leading-snug text-[#3D4560]">{o.detalle}</span> : null}
        </button>
      ))}
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-[1040px] px-5 pb-16 pt-7 sm:px-8 sm:pt-12">
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
        {/* En el móvil, al empezar a contestar solo queda la conversación. */}
        <div className={n > 0 ? 'hidden lg:block' : ''}>
          <h1 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-[#0B1020] sm:text-[48px]" style={POPPINS}>
            7 días para <span className="text-[#0b2da0]">hablar holandés</span>
          </h1>
          <p className="mt-4 max-w-[34ch] text-[18px] leading-relaxed text-[#0B1020]">Te grabas hoy, como te salga. Te grabas el día 7. Y oyes la diferencia.</p>
          {salida ? <p className="mt-3 text-[16px] font-semibold text-[#0b2da0]">Empezamos el {diaLargo(salida)}</p> : null}
          <ul className="mt-7 hidden space-y-4 lg:block">
            <Punto t="Con tus frases" d="Tu nombre, tu ciudad, tu trabajo y la situación que más te cuesta." />
            <Punto t="Hablando, no solo leyendo" d="Conversaciones en las que contestas con tu voz y te corrigen al momento." />
            <Punto t="Diez minutos al día" d="Un día nuevo cada día. Gratis y sin tarjeta." />
          </ul>
        </div>

        <div>
          {n > 0 ? (
            <div className="mb-6 flex items-center gap-3">
              <button type="button" aria-label="Atrás" onClick={() => { setDicho(''); ir(pasos[n - 1]) }} className="-ml-2 p-2 text-[#0B1020]">
                <ArrowLeft size={20} weight="bold" />
              </button>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E4E8F2]">
                <div className="h-full rounded-full bg-[#0b2da0] transition-all duration-300" style={{ width: `${(n / (pasos.length - 1)) * 100}%` }} />
              </div>
            </div>
          ) : null}
          <Rida>
            {n === 0 ? <span className="mb-1 block">{token && suNombre ? `Ya estás dentro, ${suNombre}. Soy Rida.` : 'Hola, soy Rida.'} Te hago unas preguntas rápidas y te preparo tus siete días.</span> : dicho ? <span className="mb-1 block">{dicho}</span> : null}
            <b className="font-semibold">{PREGUNTA[paso]}</b>
          </Rida>
          <div className="mt-5">
            {!op ? (
              <p className="text-[15px] text-[#3D4560]" data-cargando={error ? undefined : ''}>{error || 'Un momento…'}</p>
            ) : paso === 'vive' ? (
              <Lista campo="vive" de={op.vive} />
            ) : paso === 'tiempo' ? (
              <Lista campo="tiempo" de={op.tiempos} />
            ) : paso === 'origen' ? (
              <form onSubmit={(e) => { e.preventDefault(); if (r.origen) seguir('origen', r.origen) }} className="space-y-3">
                <select aria-label="Tu país" value={r.origen} onChange={(e) => setR((x) => ({ ...x, origen: e.target.value }))} className={CAMPO}>
                  <option value="">Elige tu país…</option>
                  {op.origenes.map((o) => (
                    <option key={o.id} value={o.id}>{o.nombre}</option>
                  ))}
                </select>
                {r.vive !== 'fuera' ? <input value={r.ciudad} onChange={(e) => setR((x) => ({ ...x, ciudad: e.target.value }))} placeholder={r.vive === 'be' ? 'Tu ciudad ahora: Gent, Antwerpen…' : 'Tu ciudad ahora: Utrecht, Den Haag…'} maxLength={40} className={CAMPO} /> : null}
                <button type="submit" disabled={!r.origen} className={BOTON}>Seguir</button>
              </form>
            ) : paso === 'motivo' ? (
              <Lista campo="motivo" de={op.motivos} />
            ) : paso === 'bloqueo' ? (
              <Lista campo="bloqueo" de={op.bloqueos} />
            ) : paso === 'trabajo' ? (
              <Lista campo="trabajo" de={op.trabajos} dos />
            ) : paso === 'nivel' ? (
              <Lista campo="nivel" de={op.niveles} />
            ) : paso === 'meta' ? (
              <form onSubmit={(e) => { e.preventDefault(); seguir('meta', r.meta.trim()) }}>
                <textarea value={r.meta} onChange={(e) => setR((x) => ({ ...x, meta: e.target.value }))} rows={2} maxLength={140} placeholder="Con tus palabras…" className={CAMPO} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {op.metas.map((m) => (
                    <button key={m} type="button" onClick={() => setR((x) => ({ ...x, meta: m }))} className={`rounded-full border px-3.5 py-2 text-left text-[14px] text-[#0B1020] ${r.meta === m ? 'border-[#0b2da0]' : 'border-[#D9DFEA]'}`}>
                      {m}
                    </button>
                  ))}
                </div>
                {token && error ? <p className="mt-4 text-[14.5px] text-[#B91C1C]">{error}</p> : null}
                <button type="submit" disabled={enviando} className={`${BOTON} mt-5`}>{enviando ? 'Preparando tus siete días…' : r.meta.trim() ? (token ? 'Preparar mi reto' : 'Seguir') : 'Prefiero no contestar'}</button>
              </form>
            ) : (
              <form onSubmit={enviar} className="space-y-3">
                <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" autoComplete="name" required maxLength={80} className={CAMPO} />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" autoComplete="email" required className={CAMPO} />
                <input type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Tu WhatsApp, con el prefijo" autoComplete="tel" required className={CAMPO} />
                <input value={trampa} onChange={(e) => setTrampa(e.target.value)} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
                {error ? <p className="text-[14.5px] text-[#B91C1C]">{error}</p> : null}
                <button type="submit" disabled={enviando} className={BOTON}>{enviando ? 'Preparando tus siete días…' : 'Preparar mi reto'}</button>
                <p className="text-[12.5px] leading-snug text-[#5A6480]">
                  Te llega tu enlace personal: con él entras cada día, sin contraseña. Al seguir aceptas la{' '}
                  <a href="/auth/privacidad" target="_blank" rel="noreferrer" className="underline underline-offset-2">política de privacidad</a>.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Punto({ t, d }: { t: string; d: string }) {
  return (
    <li className="flex gap-3">
      <Check size={20} weight="bold" className="mt-1 shrink-0 text-[#0b2da0]" />
      <span>
        <span className="block text-[16.5px] font-semibold text-[#0B1020]">{t}</span>
        <span className="block text-[15px] leading-relaxed text-[#3D4560]">{d}</span>
      </span>
    </li>
  )
}
