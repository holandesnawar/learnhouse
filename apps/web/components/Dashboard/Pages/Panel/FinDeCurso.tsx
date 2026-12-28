'use client'

/**
 * Panel → Alumnos → Fin de curso (28/12/2026), solo administradores: quién termina
 * sus 16 semanas y qué se hace con cada uno. «Sigue» (su certificado, la última
 * llamada y el siguiente nivel) o «Termina aquí» (un correo corto y nada más).
 * ⚠️ Nace APAGADO (`activo`): se mira y uno se manda la carta, nada más.
 * La escuela propone; decide una persona, y nada se manda ni se cierra solo.
 * Lo de dentro: apps/api/src/services/panel/cierre.py.
 */

import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@/lib/nawar/confirmar'
import { useRecordado } from '@/lib/nawar/recordado'
import { decidirCierre, deshacerCierre, encenderCierre, getCierre, guardarEnlaceCierre, probarCierre, type AlumnoCierre, type DecisionCierre } from '@services/panel/panel'
import { FichaDeAlumno } from './Ficha'
import { useTramos } from './useTramos'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO, CifraFiltro, ENLACE, Estado, Segmentado, TARJETA, Tira, type Tono } from './ui'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const dia = (iso: string) => {
  const [y, m, d] = (iso || '').slice(0, 10).split('-').map(Number)
  return y && m && d ? `${d} de ${MESES[m - 1]}` : '—'
}
const PROPUESTA: Record<AlumnoCierre['propuesta'], { texto: string; tono: Tono }> = {
  sigue: { texto: 'Se lo ha tomado en serio', tono: 'verde' },
  mirar: { texto: 'A medias: míralo tú', tono: 'ambar' },
  termina: { texto: 'Casi no ha trabajado', tono: 'rojo' },
}
const CAMPO = 'w-full rounded-lg border border-[#DFE3EC] bg-white px-3 text-[16px] sm:text-[14px] text-[#0B1020] outline-none focus:border-[#1F3FD0]'
type Ver = 'decidir' | DecisionCierre

function senales(a: AlumnoCierre): string {
  const entro = a.dias_sin_entrar === null ? 'nunca ha entrado' : a.dias_sin_entrar === 0 ? 'entró hoy' : `entró hace ${a.dias_sin_entrar} ${a.dias_sin_entrar === 1 ? 'día' : 'días'}`
  return [`${a.avance} % de la formación`, `${a.directo} ${a.directo === 1 ? 'clase' : 'clases'} en directo`, `${a.tareas} ${a.tareas === 1 ? 'tarea' : 'tareas'}`, entro].join(' · ')
}

function Decidir({ a, hoy, activo, orgId, token, alGuardar }: { a: AlumnoCierre; hoy: string; activo: boolean; orgId: number; token: string; alGuardar: () => void }) {
  const [decision, setDecision] = useState<DecisionCierre | ''>(a.propuesta === 'mirar' ? '' : a.propuesta)
  const [hasta, setHasta] = useState(a.clases_hasta)
  const [carta, setCarta] = useState(decision ? a.cartas[decision] : { asunto: '', texto: '' })
  const [correo, setCorreo] = useState(true)
  const [paso, setPaso] = useState(true)
  const [ocupado, setOcupado] = useState('')
  // La fecha del correo es la que se elija aquí.
  const conFecha = (texto: string, f: string) => texto.replace(/terminan (hoy|el \d{1,2} de [a-z]+)/, f <= hoy ? 'terminan hoy' : `terminan el ${dia(f)}`)
  const elegir = (d: DecisionCierre) => {
    setDecision(d)
    setCarta({ ...a.cartas[d], texto: conFecha(a.cartas[d].texto, hasta) })
  }
  const prueba = async () => {
    setOcupado('prueba')
    const r = await probarCierre(orgId, a.user_id, carta, token)
    setOcupado('')
    if (r.ok) toast.success('Te lo hemos mandado a ti')
    else toast.error(r.error || 'No ha salido')
  }
  const guardar = async () => {
    if (!decision) return
    const ok = await confirmar(
      `${decision === 'sigue' ? `${a.nombre} sigue con nosotros: la plataforma se le queda abierta sin fecha de fin.` : `${a.nombre} termina aquí.`} Sus clases en directo se cierran ${hasta <= hoy ? 'mañana' : `después del ${dia(hasta)}`}. ${correo ? 'El correo sale ahora.' : 'No se le manda ningún correo.'}`,
      { boton: correo ? 'Guardar y mandar' : 'Guardar' },
    )
    if (!ok) return
    setOcupado('guardar')
    const r = await decidirCierre(orgId, a.user_id, { decision, clases_hasta: hasta, correo, paso: decision === 'sigue' && paso, ...carta }, token)
    setOcupado('')
    if (!r.ok) return void toast.error(r.error || 'No se ha podido guardar')
    if (r.datos?.aviso) toast(r.datos.aviso, { duration: 7000 })
    else toast.success(correo ? 'Guardado y correo mandado' : 'Guardado')
    alGuardar()
  }
  return (
    <div className="pt-4 space-y-4">
      <Segmentado<DecisionCierre | ''>
        opciones={[{ id: 'sigue', label: 'Sigue con nosotros' }, { id: 'termina', label: 'Termina aquí' }]}
        valor={decision}
        onChange={(v) => v && elegir(v)}
      />
      {!decision ? <p className="text-[14px] text-[#4B5565]">Elige una de las dos y te sale su correo ya escrito.</p> : (
        <>
          <p className="text-[14px] leading-relaxed text-[#4B5565]">
            {decision === 'sigue'
              ? 'Se le cierran las clases en directo y la plataforma se le queda abierta sin fecha de fin. En la llamada le cuentas el siguiente nivel.'
              : a.indefinido
                ? 'Se le cierran las clases en directo. La plataforma se le queda abierta: compró con acceso indefinido.'
                : `Se le cierran las clases en directo. Las lecciones se cierran solas el ${dia(a.acceso_hasta)}, cuando acaban sus 6 meses.`}
          </p>
          <label className="block text-[13px] text-[#4B5565]">
            Su último día de clases en directo
            <input type="date" value={hasta} min={hoy} onChange={(e) => { const f = e.target.value; if (f) { setHasta(f); setCarta((c) => ({ ...c, texto: conFecha(c.texto, f) })) } }} className={`${CAMPO} mt-1 h-10 max-w-[200px] block`} />
          </label>
          {activo ? (
            <label className="flex items-center gap-2.5 text-[14px] text-[#0B1020]">
              <input type="checkbox" checked={correo} onChange={(e) => setCorreo(e.target.checked)} className="w-4 h-4 accent-[#1D0084]" /> Mandarle este correo
            </label>
          ) : null}
          {correo ? (
            <div className="space-y-2.5">
              <input value={carta.asunto} onChange={(e) => setCarta({ ...carta, asunto: e.target.value })} aria-label="Asunto" className={`${CAMPO} h-10 font-semibold`} />
              <textarea value={carta.texto} onChange={(e) => setCarta({ ...carta, texto: e.target.value })} aria-label="Texto del correo" rows={20} className={`${CAMPO} py-2.5 leading-relaxed`} />
              <p className="text-[13px] text-[#6B7384]">Donde pone [certificado] o [llamada] sale su botón. Si borras esa línea, el botón no sale.</p>
            </div>
          ) : null}
          {activo && decision === 'sigue' ? (
            <label className="flex items-center gap-2.5 text-[14px] text-[#0B1020]">
              <input type="checkbox" checked={paso} onChange={(e) => setPaso(e.target.checked)} className="w-4 h-4 accent-[#1D0084]" /> Apuntarme su última llamada en Seguimiento
            </label>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {activo ? (
              <button type="button" onClick={guardar} disabled={!!ocupado} className={`${BOTON_PRINCIPAL} !h-10`}>
                {ocupado === 'guardar' ? <Loader2 size={15} className="animate-spin" /> : null}{correo ? 'Guardar y mandar' : 'Guardar'}
              </button>
            ) : null}
            {correo ? <button type="button" onClick={prueba} disabled={!!ocupado} className={`${BOTON} !h-10`}>{ocupado === 'prueba' ? <Loader2 size={15} className="animate-spin" /> : null}Mandármelo a mí</button> : null}
          </div>
        </>
      )}
    </div>
  )
}

export default function FinDeCurso() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token = session?.data?.tokens?.access_token
  const [datos, setDatos] = useRecordado<Awaited<ReturnType<typeof getCierre>>['datos'] | null>('fin-de-curso', null)
  const [error, setError] = useState('')
  const [ver, setVer] = useState<Ver>('decidir')
  const [abierto, setAbierto] = useState<number | null>(null)
  const [ficha, setFicha] = useState<AlumnoCierre | null>(null)
  const [enlace, setEnlace] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const r = await getCierre(org.id, token)
    if (r.ok && r.datos) {
      setDatos(r.datos)
      setError('')
    } else setError(r.error || 'No se ha podido cargar')
  }, [org?.id, token, setDatos])
  useEffect(() => {
    cargar()
  }, [cargar])

  const todos = datos?.alumnos || []
  const de = (v: Ver) => todos.filter((a) => (a.cierre?.decision || 'decidir') === v)
  const lista = de(ver)
  const { visibles, verMas } = useTramos(lista, ver)
  if (error) return <p className="text-[14px] text-red-700">{error}</p>
  if (!datos) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-gray-400" size={26} /></div>

  const deshacer = async (a: AlumnoCierre) => {
    const ok = await confirmar(`${a.nombre} vuelve a «Por decidir» y se le abren otra vez las clases que se le cerraron. El correo que ya le llegó no se puede retirar.`, { boton: 'Deshacer' })
    if (!ok) return
    const r = await deshacerCierre(org.id, a.user_id, token)
    if (r.ok) cargar()
    else toast.error(r.error || 'No se ha podido deshacer')
  }
  const encender = async (si: boolean) => {
    const ok = await confirmar(
      si ? 'Podrás decidir quién sigue y quién termina. No sale nada hasta que decidas con cada alumno.' : 'No se guardarán decisiones, no saldrá ningún correo y no se cerrará ninguna clase más.',
      { boton: si ? 'Encender' : 'Apagar' },
    )
    if (!ok) return
    const r = await encenderCierre(org.id, si, token)
    if (r.ok) cargar()
    else toast.error(r.error || 'No se ha podido cambiar')
  }
  const guardarEnlace = async () => {
    const r = await guardarEnlaceCierre(org.id, enlace || '', token)
    if (!r.ok) return void toast.error(r.error || 'No se ha podido guardar')
    setEnlace(null)
    cargar()
  }

  return (
    <div className="space-y-5 max-w-[980px]">
      {!datos.activo ? (
        <div className={`${TARJETA} px-4 sm:px-5 py-4 flex flex-wrap items-center gap-x-4 gap-y-3`}>
          <p className="flex-1 min-w-[240px] text-[14.5px] leading-relaxed text-[#0B1020]">
            <span className="font-semibold">Apagado.</span> Puedes mirarlo y mandarte los correos a ti. A los alumnos no les llega nada ni se les cierra nada.
          </p>
          <button type="button" onClick={() => encender(true)} className={BOTON}>Encender</button>
        </div>
      ) : null}
      <Tira>
        <CifraFiltro rotulo="Por decidir" valor={de('decidir').length} nota="Desde la semana 14" activo={ver === 'decidir'} onClick={() => setVer('decidir')} />
        <CifraFiltro rotulo="Siguen" valor={de('sigue').length} nota="Última llamada y siguiente nivel" activo={ver === 'sigue'} onClick={() => setVer('sigue')} />
        <CifraFiltro rotulo="Terminan aquí" valor={de('termina').length} nota="Sin llamada ni venta" activo={ver === 'termina'} onClick={() => setVer('termina')} />
      </Tira>
      {datos.aviso ? <p className="text-[13.5px] text-[#8A6A2A]">{datos.aviso}</p> : null}
      {datos.sin_subir.length ? (
        <p className="text-[14px] leading-relaxed text-[#4B5565]">
          {datos.sin_subir.length === 1 ? 'Falta por subir el módulo' : 'Faltan por subir los módulos'} {datos.sin_subir.join(', ').replace(/, (\d+)$/, ' y $1')}: hasta que estén, a nadie le puede salir el certificado, y el correo lo dice.
        </p>
      ) : null}
      {lista.length ? (
        <div className="space-y-3">
          {visibles.map((a) => {
            const c = a.cierre
            const on = abierto === a.user_id
            return (
              <article key={a.user_id} className={`${TARJETA} px-4 sm:px-5 py-4`}>
                <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                  <div className="flex-1 min-w-[220px]">
                    <button type="button" onClick={() => setFicha(a)} className="text-left text-[16px] font-semibold text-[#0B1020] hover:text-[#1F3FD0]">{a.nombre}</button>
                    <p className="mt-0.5 text-[14px] text-[#4B5565]">{senales(a)}</p>
                    <p className="mt-0.5 text-[13.5px] text-[#6B7384]">
                      {a.termina >= datos.hoy ? `Semana ${a.semana} · termina el ${dia(a.termina)}` : `Terminó el ${dia(a.termina)}`}
                      {a.certificado ? ' · tiene su certificado' : ''}
                    </p>
                  </div>
                  {c ? (
                    <div className="text-[13.5px] text-[#4B5565] sm:text-right">
                      <Estado tono={c.cerradas ? 'gris' : 'azul'}>{c.cerradas ? 'Clases en directo cerradas' : `Clases hasta el ${dia(c.clases_hasta)}`}</Estado>
                      <p className="mt-1">{c.correo_at ? `Correo mandado el ${dia(c.correo_at)}` : 'Sin correo'}{c.fuera ? ' · acceso cerrado' : c.indefinido ? ' · plataforma abierta' : ` · lecciones hasta el ${dia(a.acceso_hasta)}`}</p>
                      <button type="button" onClick={() => deshacer(a)} className={`${ENLACE} mt-1`}>Deshacer</button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <Estado tono={PROPUESTA[a.propuesta].tono}>{PROPUESTA[a.propuesta].texto}</Estado>
                      <button type="button" onClick={() => setAbierto(on ? null : a.user_id)} aria-expanded={on} className={BOTON}>{on ? 'Cerrar' : 'Decidir'}</button>
                    </div>
                  )}
                </div>
                {on && !c ? <Decidir a={a} hoy={datos.hoy} activo={datos.activo} orgId={org.id} token={token} alGuardar={() => { setAbierto(null); cargar() }} /> : null}
              </article>
            )
          })}
          {verMas}
        </div>
      ) : (
        <p className="py-10 text-[14.5px] text-[#4B5565]">{ver === 'decidir' ? 'Nadie está terminando ahora. Salen aquí desde la semana 14.' : 'Todavía no hay nadie.'}</p>
      )}
      <div className="border-t border-[#E6E8EE] pt-4 text-[14px] leading-relaxed text-[#4B5565]">
        <p>
          El botón «Planear mi última llamada» lleva a {datos.llamada ? <a href={datos.llamada} target="_blank" rel="noopener noreferrer" className={ENLACE}>tu enlace</a> : 'Mensajes, para que te escriba'}.{' '}
          {enlace === null ? <button type="button" onClick={() => setEnlace(datos.llamada || '')} className={ENLACE}>{datos.llamada ? 'Cambiar' : 'Poner un enlace de Calendly'}</button> : null}
        </p>
        {enlace !== null ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <input value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="https://calendly.com/…" aria-label="Enlace para la última llamada" className={`${CAMPO} h-10 max-w-[380px]`} />
            <button type="button" onClick={guardarEnlace} className={`${BOTON} !h-10`}>Guardar</button>
            <button type="button" onClick={() => setEnlace(null)} className={`${BOTON_TEXTO} !h-10`}>Cancelar</button>
          </div>
        ) : null}
        <p className="mt-2 text-[13px] text-[#6B7384]">Las clases en directo se cuentan desde el 27 de octubre de 2026. A quien no decidas nada no se le cierra ni se le escribe.{datos.activo ? <> <button type="button" onClick={() => encender(false)} className={ENLACE}>Apagar el fin de curso</button></> : null}</p>
      </div>
      {ficha ? <FichaDeAlumno userId={ficha.user_id} nombre={ficha.nombre} onClose={() => setFicha(null)} /> : null}
    </div>
  )
}
