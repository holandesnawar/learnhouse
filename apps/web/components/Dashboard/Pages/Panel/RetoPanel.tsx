'use client'
/**
 * Panel → Ventas → Reto de 7 días (26/12/2026, administradores). Los vídeos de
 * Rida, el día de salida, quién lo está haciendo y el botón para abrirlo a todo
 * el mundo. Lo importante, en apps/api/src/services/reto/ (ajustes, contenido y voz).
 */
import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Copy, ExternalLink } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@/lib/nawar/confirmar'
import Ficha from './Ficha'
import { pedir } from '@components/Pages/RetoVoz/comun'
import { useTramos } from './useTramos'
import { BOTON, BOTON_PRINCIPAL, Cifra, Estado, Seccion, SUB, TABLA, TD, TH, Tira } from './ui'

/** Por quién empezar, solo con lo que contó al entrar (`reto.prioridad`). */
const PRIORIDAD: Record<string, string> = { alta: 'Llamar primero', media: 'Normal', baja: 'Sin prisa' }
type Persona = { email: string; nombre: string; telefono: string; empezo: string; hechos: number; de: number; ultimo: string; motivo: string; bloqueo: string; meta: string; ahora?: string; frase?: string; prioridad?: string; caliente: boolean; pulso_llamada: boolean; se_grabo: string[]; prueba: boolean; sin_preguntas: boolean }
type Datos = { ajustes: { abierto: boolean; salida: string; correos_systeme: boolean; videos: Record<string, string> }; guiones: Record<string, { titulo: string; texto: string }>; personas: Persona[] }
const CAMPO = 'h-9 w-full rounded-lg border border-[#E6E8EE] bg-white px-3 text-[14px] outline-none focus:border-[#1D0084]'
const RUTA = '/auth/primera-semana'
/** La página de la campaña: ahí se apunta la gente, y Meta puede medirlo. */
const WEB = 'https://www.holandesnawar.com/reto'
const corta = (iso: string) => (iso ? new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(new Date(iso)) : '')

export default function RetoPanel() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const sesion: string = session?.data?.tokens?.access_token || ''
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState('')
  const [enlaces, setEnlaces] = useState<Record<string, string>>({})
  const [abre, setAbre] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(() => {
    if (!org?.id || !sesion) return
    pedir<Datos>(`/org/${org.id}/panel`, { sesion })
      .then((d) => {
        setDatos(d)
        setEnlaces(d.ajustes.videos)
        setError('')
      })
      .catch((e) => setError(e.message))
  }, [org?.id, sesion])
  useEffect(cargar, [cargar])

  async function guardar(cuerpo: object, bien: string) {
    setOcupado(true)
    try {
      const ajustes = await pedir<Datos['ajustes']>(`/org/${org.id}/panel`, { metodo: 'PUT', cuerpo, sesion })
      setDatos((d) => (d ? { ...d, ajustes } : d))
      setEnlaces(ajustes.videos)
      toast.success(bien)
    } catch (e: any) {
      toast.error(e.message)
    }
    setOcupado(false)
  }

  const reales = (datos?.personas || []).filter((p) => !p.prueba)
  const tramos = useTramos(datos?.personas || [])
  if (error) return <p className="text-[14px] text-[#C8322B]">{error}</p>
  if (!datos) return <p className="text-[14px] text-[#8A93A3]">Cargando…</p>
  const a = datos.ajustes
  const puestos = Object.keys(a.videos).length

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Estado tono={a.abierto ? 'verde' : 'ambar'}>{a.abierto ? 'Abierto: se apunta quien tenga el enlace' : 'En pruebas: solo administradores y cuentas de prueba'}</Estado>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {/* La entrada nueva (30/12/2026): solo la ve quien está en pruebas, aunque el reto se abra. */}
          <a href="/auth/reto?nuevo=1" target="_blank" rel="noreferrer" className={BOTON}>
            <ExternalLink size={15} /> Probar la casa
          </a>
          <a href={`${RUTA}?nuevo=1`} target="_blank" rel="noreferrer" className={BOTON}>
            <ExternalLink size={15} /> Probar el de siempre
          </a>
          <button
            type="button"
            className={BOTON}
            onClick={() => {
              navigator.clipboard?.writeText(WEB)
              toast.success('Enlace copiado')
            }}
          >
            <Copy size={15} /> Copiar enlace
          </button>
          <button
            type="button"
            disabled={ocupado}
            className={a.abierto ? BOTON : BOTON_PRINCIPAL}
            onClick={async () => {
              const ok = a.abierto
                ? await confirmar('Nadie nuevo podrá apuntarse. Quien ya empezó sigue con su enlace.', { boton: 'Cerrar' })
                : await confirmar('Cualquiera con el enlace podrá apuntarse y entrará en Contactos. ¿Está todo revisado?', { boton: 'Abrir a todos' })
              if (ok) void guardar({ abierto: !a.abierto }, a.abierto ? 'Reto cerrado' : 'Reto abierto')
            }}
          >
            {a.abierto ? 'Cerrar el reto' : 'Abrir a todos'}
          </button>
        </div>
      </div>

      <Tira>
        <Cifra rotulo="Se han apuntado" valor={reales.length} />
        <Cifra rotulo="Grabaron su voz el día 1" valor={reales.filter((p) => p.se_grabo.includes('inicio')).length} />
        <Cifra rotulo="Han acabado los 7 días" valor={reales.filter((p) => p.hechos >= p.de).length} />
        <Cifra rotulo="Llamar primero" valor={reales.filter((p) => p.caliente).length} />
      </Tira>

      <Seccion titulo="Día de salida" nota="Quien se apunte antes, empieza ese día. Después, cada uno empieza cuando se apunta. Vacío = empiezan al momento.">
        <input type="date" defaultValue={a.salida} key={a.salida} onBlur={(e) => e.target.value !== a.salida && void guardar({ salida: e.target.value }, 'Guardado')} className={`${CAMPO} max-w-[200px]`} />
      </Seccion>

      <Seccion titulo="Correos" nota="Pásalos a systeme.io a la vez que activas allí el flujo «Reto 7 días». Desde ese momento la escuela deja de mandar el suyo.">
        <div className="flex flex-wrap items-center gap-3">
          <Estado tono={a.correos_systeme ? 'verde' : 'gris'}>{a.correos_systeme ? 'Los manda systeme.io' : 'La escuela manda uno solo, con el enlace'}</Estado>
          <button
            type="button"
            disabled={ocupado}
            className={BOTON}
            onClick={async () => {
              if (!a.correos_systeme && !(await confirmar('¿Está ya activado en systeme.io el flujo «Reto 7 días»? Si no, quien se apunte no recibirá ningún correo.', { boton: 'Sí, está activado' }))) return
              void guardar({ correos_systeme: !a.correos_systeme }, 'Guardado')
            }}
          >
            {a.correos_systeme ? 'Que lo mande la escuela' : 'Pasarlos a systeme.io'}
          </button>
        </div>
      </Seccion>

      <Seccion titulo="Tus vídeos" nota={`${puestos} de 7 puestos. Mientras no haya vídeo, sale tu mensaje escrito. Pega el enlace de Bunny, YouTube o Vimeo.`}>
        <ul className="divide-y divide-[#F0F1F5] border-t border-[#E6E8EE]">
          {Object.entries(datos.guiones).map(([n, g]) => (
            <li key={n} className="grid gap-x-8 gap-y-2.5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
              <div>
                <p className="text-[14px] font-semibold text-[#0B1020]">
                  Día {n} · {g.titulo}
                </p>
                <p className="mt-1 max-w-[70ch] text-[14px] leading-relaxed text-[#4B5565]">{g.texto}</p>
              </div>
              <div className="flex items-start gap-2">
                <input value={enlaces[n] || ''} onChange={(e) => setEnlaces((x) => ({ ...x, [n]: e.target.value }))} placeholder="Enlace del vídeo" aria-label={`Vídeo del día ${n}`} className={CAMPO} />
                {(enlaces[n] || '') !== (a.videos[n] || '') ? (
                  <button type="button" disabled={ocupado} className={BOTON_PRINCIPAL} onClick={() => void guardar({ videos: { [n]: enlaces[n] || '' } }, 'Vídeo guardado')}>
                    Guardar
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Quién lo está haciendo" nota="Con cinco días hechos o si pide la llamada, entra sola en Matrículas." junto>
        {datos.personas.length ? (
          <div className="overflow-x-auto">
            <table className={TABLA}>
              <thead>
                <tr>
                  <th className={TH}>Persona</th>
                  <th className={TH}>Días</th>
                  <th className={TH}>Lo que contó</th>
                  <th className={TH}>Qué le pasa al hablar</th>
                  <th className={TH}>Qué haría si ya hablara</th>
                </tr>
              </thead>
              <tbody>
                {tramos.visibles.map((p) => (
                  <tr key={p.email}>
                    <td className={TD}>
                      <button type="button" onClick={() => setAbre(p.email)} className="text-left font-medium hover:text-[#1F3FD0]">
                        {p.nombre}
                      </button>
                      <span className={SUB}>{p.prueba ? 'prueba' : `empezó el ${corta(p.empezo)}`}</span>
                    </td>
                    <td className={TD}>
                      <Estado tono={p.caliente ? 'verde' : p.hechos ? 'azul' : 'gris'}>
                        {p.hechos} de {p.de}
                      </Estado>
                      {p.pulso_llamada ? <span className={SUB}>pidió la llamada</span> : null}
                    </td>
                    {p.frase ? (
                      <td className={`${TD} max-w-[560px]`} colSpan={3}>
                        {p.prioridad ? <Estado tono={p.prioridad === 'alta' ? 'verde' : p.prioridad === 'media' ? 'azul' : 'gris'}>{PRIORIDAD[p.prioridad]}</Estado> : null}
                        <p className="mt-0.5">{p.frase}</p>
                      </td>
                    ) : (
                      <>
                    <td className={TD}>{p.motivo || (p.sin_preguntas ? 'Aún no ha contestado' : '—')}</td>
                    <td className={TD}>{p.bloqueo || '—'}</td>
                    <td className={`${TD} max-w-[280px]`}>{p.meta || p.ahora || '—'}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {tramos.verMas}
          </div>
        ) : (
          <p className="py-4 text-[14px] text-[#8A93A3]">Todavía nadie.</p>
        )}
      </Seccion>
      {abre ? <Ficha email={abre} onClose={() => setAbre('')} /> : null}
    </div>
  )
}
