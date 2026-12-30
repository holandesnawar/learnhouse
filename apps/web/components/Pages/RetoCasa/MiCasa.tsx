'use client'
/**
 * El reto por dentro: su casa. Cada día hecho enciende un cuarto. Sin candados: lo
 * que aún no toca solo dice cuándo llega. Los días se hacen en `RetoVoz/DiaPasos`.
 */
import React, { useEffect, useRef, useState } from 'react'
import { Bell, FilePdf, Play, SpeakerHigh } from '@phosphor-icons/react'
import { Cierre } from '@components/Pages/RetoVoz/DiaPasos'
import DiaPasos from '@components/Pages/RetoVoz/DiaPasos'
import { Comparacion, GrabarTexto } from '@components/Pages/RetoVoz/AntesDespues'
import { BOTON_2, base, callar, diaLargo, pedir, sonar, useSuena, type Plan } from '@components/Pages/RetoVoz/comun'
import { CUARTOS, cuartosDeLaSemana, type EscenaCasa } from '@/lib/nawar/casa/escena'
import type { SonidoCasa } from '@/lib/nawar/casa/sonido'
import { HORAS } from '@/lib/nawar/casa/preguntas'
import Recordatorio from './Recordatorio'
import LeccionDeVerdad, { leccionDelDia } from './LeccionDeVerdad'
import { Titulo } from './piezas'

export type Velo = '' | 'si' | 'todo' | 'casa'
type Props = { token: string; sesion: string; plan: Plan; escena: EscenaCasa; sonido: SonidoCasa; onPlan: (p: Plan) => void; onVelo: (v: Velo) => void }

export default function MiCasa({ token, sesion, plan, escena, sonido, onPlan, onVelo }: Props) {
  const [abierto, setAbierto] = useState(0)
  const [leccion, setLeccion] = useState(0)
  const [saltada, setSaltada] = useState(false)
  const [final, setFinal] = useState(false)
  const [aviso, setAviso] = useState('')
  const [recordar, setRecordar] = useState(false)
  // Se le ofrece una vez, al acabar el primer día (o mientras espera a que empiece).
  const [ofrecido, setOfrecido] = useState(() => {
    try {
      return !!localStorage.getItem('nawar.reto.aviso')
    } catch {
      return true
    }
  })
  const cuartos = cuartosDeLaSemana(plan.motivo || 'dia')
  const antes = useRef<number[] | null>(null)
  const suena = useSuena()
  const hechos = plan.dias.filter((d) => d.hecho).map((d) => d.n)
  const toca = plan.dias.find((d) => d.n === plan.toca)
  const dia = plan.dias.find((d) => d.n === abierto)
  const completo = plan.hechos >= 7
  const grabarse = !plan.voz.inicio && !saltada && !plan.hechos && !plan.sin_origen

  // Las luces: las de los días hechos. La que se acaba de ganar, con chispazo.
  useEffect(() => {
    if (abierto || leccion || plan.sin_origen) return
    onVelo('casa')
    escena.camara('arriba')
    const nuevos = antes.current ? hechos.filter((n) => !antes.current!.includes(n)) : []
    antes.current = hechos
    CUARTOS.forEach((c) => {
      const n = cuartos.indexOf(c) + 1
      if (!nuevos.includes(n)) escena.luz(c, hechos.includes(n) ? 1 : 0, 500)
    })
    if (!nuevos.length) return
    const t = setTimeout(() => {
      nuevos.forEach((n) => escena.encender(cuartos[n - 1], 1))
      if (hechos.length >= 7) setTimeout(() => (sonido.resolver(), escena.efectos?.fuegos(10)), 500)
      void sonido.dice(hechos.length >= 7 ? 'fin' : hechos.length === 1 ? 'primera' : 'otra', 900)
    }, 900)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, leccion, plan.hechos, plan.sin_origen])

  const abrir = (n: number) => {
    sonido.empezar()
    sonido.clic()
    sonido.dormir(true)
    setTimeout(() => setAbierto(n), 160)
  }
  const cerrar = () => {
    callar()
    setAbierto(0)
    setLeccion(0)
    sonido.dormir(false)
  }
  const abrirRecordatorio = () => {
    sonido.clic()
    setRecordar(true)
    setOfrecido(true)
    try {
      localStorage.setItem('nawar.reto.aviso', '1')
    } catch {}
  }
  const pdf = `${base()}/plan/${encodeURIComponent(token)}/cuaderno.pdf`
  const llamar = () => {
    pedir(`/plan/${encodeURIComponent(token)}/llamada`, { metodo: 'POST' }).catch(() => {})
    window.open(plan.llamada, '_blank', 'noopener')
  }

  if (plan.sin_origen) return <PrimeraFrase token={token} sesion={sesion} plan={plan} escena={escena} sonido={sonido} onPlan={onPlan} onVelo={onVelo} />
  if (grabarse)
    return (
      <Hoja>
        <GrabarTexto
          token={token}
          sesion={sesion}
          cual="inicio"
          voz={plan.voz}
          titulo="Tu voz de hoy"
          mensaje={`${plan.nombre}, lee esto en voz alta, como te salga. No te lo pongo en audio a propósito. El día 7 lees lo mismo y escuchas las dos.`}
          onPlan={onPlan}
          onSaltar={() => setSaltada(true)}
        />
      </Hoja>
    )

  const siguiente = plan.dias.find((d) => !d.hecho)
  // Tras cada día, un trozo de la formación: la lección que sigue a lo que acaba de aprender.
  const extra = !completo && plan.hechos > 0 ? leccionDelDia(plan.hechos, plan.motivo || 'dia') : null
  const ofrecer = !ofrecido && !completo && !plan.por_confirmar && (!!plan.empieza || (plan.hechos > 0 && !!toca?.hecho))
  const hora = typeof plan.recuerda === 'number' ? `a las ${plan.recuerda}:00` : ''
  return (
    <>
      <div className="cs-ui" style={{ justifyContent: 'flex-end' }}>
        <div>
          <Titulo max={34}>{completo ? `Siete luces, ${plan.nombre}` : plan.hechos ? `${plan.hechos} de 7 luces, ${plan.nombre}` : `Es tu casa, ${plan.nombre}`}</Titulo>
          <p className="cs-sub">
            {completo
              ? `Una semana y ${plan.frases} frases tuyas.`
              : plan.empieza
                ? `Empezamos el ${diaLargo(plan.empieza)}. Ese día se enciende la primera.`
                : toca && !toca.hecho && toca.abierto
                  ? `Hoy: ${toca.titulo.toLowerCase()}. ${toca.aprendes || ''}`
                  : plan.por_confirmar && plan.hechos
                    ? `Para el día 2, confirma tu correo: te hemos escrito a ${plan.email}.`
                    : siguiente
                      ? `Hecho por hoy. Vuelve ${siguiente.se_abre === manana(plan.hoy) ? 'mañana' : `el ${diaLargo(siguiente.se_abre)}`}: ${siguiente.titulo.toLowerCase()}.`
                      : ''}
          </p>
          <div className="cs-semana">
            {plan.dias.map((d) => (
              <button key={d.n} type="button" className={d.hecho ? 'hecho' : d.n === toca?.n && d.abierto ? 'toca' : ''} aria-label={`Día ${d.n}: ${d.titulo}${d.hecho ? ', hecho' : d.abierto ? '' : `, el ${diaLargo(d.se_abre)}`}`} onClick={() => (d.abierto ? abrir(d.n) : (sonido.clic(), setAviso(`Día ${d.n}, ${d.titulo.toLowerCase()}: el ${diaLargo(d.se_abre)}.`)))}>
                {d.n}
              </button>
            ))}
          </div>
          <p className="cs-regla" style={{ minHeight: 22, marginTop: 10, textAlign: 'center' }}>{aviso}</p>
          {toca?.abierto && !toca.hecho && !completo ? (
            <button type="button" className="cs-go" style={{ marginTop: 10 }} onClick={() => abrir(toca.n)}>
              Encender el día {toca.n}
            </button>
          ) : completo ? (
            <button type="button" className="cs-go" style={{ marginTop: 10 }} onClick={() => { sonido.clic(); setFinal(true) }}>
              Escuchar mis dos voces
            </button>
          ) : plan.por_confirmar && plan.hechos ? (
            <button type="button" className="cs-go" style={{ marginTop: 10 }} onClick={() => { sonido.clic(); void pedir(`/plan/${encodeURIComponent(token)}/reenviar`, { metodo: 'POST' }).then(() => setAviso('Te lo hemos mandado otra vez. Mira también en spam.')).catch((e) => setAviso(e.message)) }}>
              Mandármelo otra vez
            </button>
          ) : null}
          {completo ? (
            <a href={pdf} target="_blank" rel="noreferrer" className="cs-go2" style={ENLACE}>
              <FilePdf size={20} /> Descargar mi PDF
            </a>
          ) : null}
          {ofrecer ? (
            <button type="button" className="cs-go" style={{ marginTop: 10 }} onClick={abrirRecordatorio}>
              {hora ? `Avísame ${hora}` : 'Que me avisen cada día'}
            </button>
          ) : null}
          {extra ? (
            <button type="button" className={toca?.hecho && !plan.por_confirmar && !ofrecer ? 'cs-go' : 'cs-go2'} style={{ marginTop: 14, width: '100%' }} onClick={() => { sonido.empezar(); sonido.clic(); sonido.dormir(true); setTimeout(() => setLeccion(plan.hechos), 160) }}>
              {extra.boton}
            </button>
          ) : null}
          {plan.voz.inicio && !completo ? (
            <button type="button" className="cs-go2" style={{ margin: '14px auto 0', display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => void sonar(`${base()}/plan/${encodeURIComponent(token)}/voz/inicio?v=${encodeURIComponent(plan.voz.inicio?.at || '')}`, 'inicio')}>
              {suena === 'inicio' ? <SpeakerHigh size={18} weight="fill" /> : <Play size={16} weight="fill" />} Tu voz del primer día
            </button>
          ) : null}
          {!completo && !ofrecer ? (
            <button type="button" className="cs-suelto" onClick={abrirRecordatorio}>
              <Bell size={18} /> {hora ? `Te aviso ${hora}` : 'Sin avisos'}
            </button>
          ) : null}
          {plan.todo_abierto ? (
            <p className="cs-pie" style={{ fontSize: 13.5, marginTop: 6 }}>
              En pruebas: ves los siete días abiertos{completo ? '' : ' y '}
              {completo ? null : <a href={pdf} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>el PDF del final</a>}.
            </p>
          ) : null}
        </div>
      </div>
      {dia ? (
        <DiaPasos
          key={dia.n}
          token={token}
          sesion={sesion}
          dia={dia}
          plan={plan}
          foto={`/reto-${cuartos[dia.n - 1]}-on.webp`}
          onPlan={onPlan}
          onLlamada={llamar}
          onTerminar={async () => {
            try {
              onPlan(await pedir<Plan>(`/plan/${encodeURIComponent(token)}/hecho`, { metodo: 'POST', cuerpo: { dia: dia.n }, sesion }))
              return true
            } catch (e: any) {
              setAviso(e?.message || 'No se ha podido guardar.')
              return false
            }
          }}
          onCerrar={cerrar}
        />
      ) : null}
      {leccion ? <LeccionDeVerdad dia={leccion} motivo={plan.motivo || 'dia'} onCerrar={cerrar} /> : null}
      {recordar ? (
        <Hoja>
          <Recordatorio token={token} sesion={sesion} plan={plan} onPlan={onPlan} onCerrar={() => setRecordar(false)} />
        </Hoja>
      ) : null}
      {final ? (
        <Hoja onCerrar={() => { callar(); setFinal(false) }}>
          <Comparacion token={token} sesion={sesion} voz={plan.voz} nombre={plan.nombre} onPlan={onPlan} />
          {!plan.voz.inicio || !plan.voz.fin ? <p className="text-[17px] leading-relaxed text-[#0B1020]">Te falta una de las dos grabaciones, así que no hay nada que comparar todavía.</p> : null}
          <a href={pdf} target="_blank" rel="noreferrer" className={`${BOTON_2} mt-8 w-full rounded-2xl py-4`}>
            <FilePdf size={20} /> Descargar mi PDF
          </a>
          <Cierre plan={plan} onLlamada={llamar} />
        </Hoja>
      ) : null}
    </>
  )
}

const ENLACE = { marginTop: 14, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 } as const

function manana(hoy: string): string {
  const d = new Date(`${hoy}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Las partes claras del reto (grabarse, comparar), encima de la casa. */
function Hoja({ children, onCerrar }: { children: React.ReactNode; onCerrar?: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-white" style={{ colorScheme: 'light' }}>
      <div className="mx-auto w-full max-w-[600px] px-5 pb-10 pt-8 sm:px-6" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 28px)' }}>
        {onCerrar ? (
          <button type="button" onClick={onCerrar} className="mb-5 text-[15.5px] font-semibold text-[#0b2da0]">
            Volver a mi casa
          </button>
        ) : null}
        {children}
      </div>
    </div>
  )
}

/** Lo primero que hace: su frase, que se escribe sola con lo que va contestando. */
function PrimeraFrase({ token, sesion, plan, escena, sonido, onPlan, onVelo }: Props) {
  const [paises, setPaises] = useState<{ id: string; nombre: string; nl: string }[]>([])
  const [origen, setOrigen] = useState('')
  const [vive, setVive] = useState(plan.vive || 'nl')
  const [ciudad, setCiudad] = useState('')
  const [hora, setHora] = useState('20')
  const [mal, setMal] = useState('')
  const [va, setVa] = useState(false)
  useEffect(() => {
    onVelo('todo')
    escena.camara('casa')
    pedir<{ origenes: typeof paises }>('/casa').then((x) => setPaises(x.origenes)).catch(() => setMal('No se han podido cargar los países. Recarga la página.'))
    void sonido.dice('frase', 300)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const pais = paises.find((p) => p.id === origen)
  const sitio = ciudad.trim() || (vive === 'be' ? 'België' : 'Nederland')
  const nl = `Hoi, ik ben ${plan.nombre}.${pais?.nl ? ` Ik kom uit ${pais.nl}.` : ''}${vive === 'fuera' ? ' Ik ga binnenkort verhuizen.' : ` Ik woon in ${sitio}.`}`
  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (va) return
    sonido.clic()
    if (!origen) return setMal('Elige de dónde eres.')
    setVa(true)
    try {
      onPlan(await pedir<Plan>(`/plan/${encodeURIComponent(token)}/respuestas`, { metodo: 'POST', sesion, cuerpo: { respuestas: { casa: true, origen, vive, ciudad: vive === 'fuera' ? '' : ciudad.trim(), zona: Intl.DateTimeFormat().resolvedOptions().timeZone, ...(hora ? { hora: Number(hora) } : {}) } } }))
      sonido.callar()
    } catch (x: any) {
      setMal(x?.message || 'No se ha podido guardar.')
      setVa(false)
    }
  }
  return (
    <div className="cs-ui">
      <div>
        <Titulo>Tu primera frase</Titulo>
        <div className="cs-frase" style={{ marginTop: 18 }} aria-live="polite">
          <p className="nl" lang="nl">{nl}</p>
        </div>
        <button type="button" className="cs-go2" style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => { sonido.empezar(); sonido.clic(); void sonido.nl(nl) }}>
          <SpeakerHigh size={20} weight="fill" /> Oírla
        </button>
      </div>
      <form className="cs-form" onSubmit={guardar}>
        <select className="cs-campo" value={origen} aria-label="De dónde eres" onChange={(e) => { sonido.carraca(); setMal(''); setOrigen(e.target.value) }}>
          <option value="">De dónde eres</option>
          {paises.map((p) => (
            <option key={p.id} value={p.id}>{p.nombre}</option>
          ))}
        </select>
        <select className="cs-campo" value={vive} aria-label="Dónde vives" onChange={(e) => { sonido.carraca(); setVive(e.target.value) }}>
          <option value="nl">Vivo en Países Bajos</option>
          <option value="be">Vivo en Bélgica</option>
          <option value="fuera">Todavía no, me mudo pronto</option>
        </select>
        {vive !== 'fuera' ? <input className="cs-campo" value={ciudad} onChange={(e) => setCiudad(e.target.value)} placeholder={vive === 'be' ? 'Tu ciudad: Gent, Antwerpen…' : 'Tu ciudad: Utrecht, Den Haag…'} aria-label="Tu ciudad" maxLength={40} /> : null}
        <select className="cs-campo" value={hora} aria-label="A qué hora te avisamos cada día" onChange={(e) => { sonido.carraca(); setHora(e.target.value) }}>
          {HORAS.map((h) => (
            <option key={h} value={h}>Avísame cada día a las {h}:00</option>
          ))}
          <option value="">Prefiero sin avisos</option>
        </select>
        {mal ? <p className="cs-error" role="alert" style={{ fontSize: 15 }}>{mal}</p> : null}
        <button type="submit" className="cs-go" disabled={va}>
          {va ? 'Guardando…' : 'Es mía'}
        </button>
      </form>
    </div>
  )
}
