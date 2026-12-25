'use client'
/** Las ventanas del Planificador (25/12/2026): crear o cambiar una campaña y
 *  rellenar unas semanas normales. */
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { X } from 'lucide-react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { confirmar } from '@/lib/nawar/confirmar'
import { moverCampana, ponerPlantilla, repetirCampana, type CampanaPlan, type PlanDatos } from '@services/estudio/estudio'
import { borrarCampana, cambiarCampana, crearCampana } from '@services/stats/campanas'
import { diasEntre, fechaCorta, lunesDe, sumar } from '@/lib/nawar/planificador'
import { BOTON, BOTON_PRINCIPAL } from '../ui'
import { CAMPO, ETIQUETA } from './piezas'

function Ventana({ titulo, onCerrar, children, pie }: { titulo: string; onCerrar: () => void; children: React.ReactNode; pie: React.ReactNode }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])
  return (
    <EnElCuerpo>
      <div className="fixed inset-0 flex items-end sm:items-center justify-center sm:p-6">
        <button aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 bg-[#0B1020]/35" />
        <div role="dialog" aria-label={titulo} className="relative w-full max-w-[540px] max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl">
          <div className="flex items-center justify-between px-5 h-14 border-b border-[#E6E8EE]">
            <h2 className="text-[16px] font-semibold text-[#0B1020]">{titulo}</h2>
            <button onClick={onCerrar} title="Cerrar" className="p-1.5 text-[#6B7384] hover:text-[#0B1020]">
              <X size={19} />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-5 space-y-4">{children}</div>
          <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-t border-[#E6E8EE]">{pie}</div>
        </div>
      </div>
    </EnElCuerpo>
  )
}

function Opcion({ activa, onClick, titulo, explica }: { activa: boolean; onClick: () => void; titulo: string; explica?: string }) {
  return (
    <button type="button" onClick={onClick} className={`w-full rounded-lg border px-3 py-2.5 text-left ${activa ? 'border-[#0B1020] ring-1 ring-[#0B1020]' : 'border-[#E6E8EE] hover:border-[#B4BAC7]'}`}>
      <span className="block text-[14px] font-medium text-[#0B1020]">{titulo}</span>
      {explica ? <span className="block text-[12.5px] text-[#6B7384]">{explica}</span> : null}
    </button>
  )
}

export function VentanaCampana({
  campana,
  datos,
  orgId,
  token,
  onCerrar,
  onHecho,
}: {
  campana: CampanaPlan | null
  datos: PlanDatos
  orgId: number
  token: string
  onCerrar: () => void
  onHecho: (id: number) => void
}) {
  const [v, setV] = useState({
    nombre: campana?.nombre || '',
    tipo: campana?.tipo || 'lanzamiento',
    inicio: campana?.inicio || '',
    fin: campana?.fin || '',
    objetivo: campana?.objetivo || '',
  })
  // Con qué empieza: una plantilla, otra campaña (`de:12`) o nada.
  const [con, setCon] = useState<string>('lanzamiento')
  const [guardando, setGuardando] = useState(false)
  const sinPlan = !campana || !campana.resumen.total
  const repetibles = datos.campanas.filter((c) => c.id !== campana?.id && c.inicio && c.resumen.total)

  const elegirTipo = (tipo: string) => {
    setV((x) => ({ ...x, tipo }))
    if (!con.startsWith('de:')) setCon(datos.plantillas.find((p) => p.tipo === tipo)?.id || '')
  }

  const guardar = async () => {
    if (!v.nombre.trim()) return toast.error('Ponle un nombre')
    if (!v.inicio) return toast.error('Pon el primer día')
    setGuardando(true)
    const r = campana ? await cambiarCampana(orgId, campana.id, v, token) : await crearCampana(orgId, v, token)
    if (!r.ok || !r.datos) {
      setGuardando(false)
      return toast.error(r.error || 'No se ha podido guardar')
    }
    const id = r.datos.id
    try {
      if (sinPlan && con) {
        const { creadas } = con.startsWith('de:') ? await repetirCampana(orgId, { de: Number(con.slice(3)), a: id }, token) : await ponerPlantilla(orgId, { campana_id: id, plantilla: con }, token)
        toast.success(`${creadas} cosas puestas en el calendario`)
      } else if (campana?.inicio && campana.inicio !== v.inicio) {
        const dias = diasEntre(campana.inicio, v.inicio)
        const faltan = campana.resumen.total - campana.resumen.hechas
        if (faltan && (await confirmar(`¿Corro también lo que falta por publicar (${faltan})? Pasa ${Math.abs(dias)} ${Math.abs(dias) === 1 ? 'día' : 'días'} ${dias > 0 ? 'más tarde' : 'antes'}.`, { boton: 'Sí, correrlo', no: 'Dejarlo como está', peligro: false }))) {
          await moverCampana(orgId, id, dias, token)
        }
      }
    } catch (e: any) {
      toast.error(e?.message || 'La campaña está guardada, pero el plan no se ha podido poner')
    }
    setGuardando(false)
    onHecho(id)
  }

  const borrar = async () => {
    if (!campana) return
    if (!(await confirmar(`¿Borrar la campaña «${campana.nombre}»? Lo que tiene en el calendario se queda, sin campaña, y sus gastos también. Se pierden sus conclusiones.`))) return
    const r = await borrarCampana(orgId, campana.id, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido borrar')
    onHecho(0)
  }

  return (
    <Ventana
      titulo={campana ? 'Cambiar la campaña' : 'Nueva campaña'}
      onCerrar={onCerrar}
      pie={
        <>
          <button onClick={guardar} disabled={guardando} className={BOTON_PRINCIPAL}>
            {guardando ? 'Guardando…' : campana ? 'Guardar' : 'Crear la campaña'}
          </button>
          <button onClick={onCerrar} className={BOTON}>
            Cancelar
          </button>
          <span className="flex-1" />
          {campana ? (
            <button onClick={borrar} className="text-[13px] font-medium text-[#C8322B] hover:underline">
              Borrar
            </button>
          ) : null}
        </>
      }
    >
      <div>
        <label className={ETIQUETA}>Nombre</label>
        <input autoFocus value={v.nombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} placeholder="Lanzamiento de febrero" className={CAMPO} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className={ETIQUETA}>Qué es</label>
          <select value={v.tipo} onChange={(e) => elegirTipo(e.target.value)} className={CAMPO}>
            {Object.entries(datos.tipos_campana).map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={ETIQUETA}>Primer día (se abre)</label>
          <input type="date" value={v.inicio} onChange={(e) => setV({ ...v, inicio: e.target.value })} className={CAMPO} />
        </div>
        <div>
          <label className={ETIQUETA}>Último día (se cierra)</label>
          <input type="date" value={v.fin} min={v.inicio} onChange={(e) => setV({ ...v, fin: e.target.value })} className={CAMPO} />
        </div>
      </div>
      <div>
        <label className={ETIQUETA}>Objetivo</label>
        <input value={v.objetivo} onChange={(e) => setV({ ...v, objetivo: e.target.value })} placeholder="Qué tiene que pasar para decir que ha salido bien" className={CAMPO} />
      </div>
      {sinPlan ? (
        <div>
          <label className={ETIQUETA}>Empezar con</label>
          <div className="space-y-2">
            {datos.plantillas.map((p) => (
              <Opcion key={p.id} activa={con === p.id} onClick={() => setCon(p.id)} titulo={p.nombre} explica={p.explica} />
            ))}
            {repetibles.map((c) => (
              <Opcion key={c.id} activa={con === `de:${c.id}`} onClick={() => setCon(`de:${c.id}`)} titulo={`Repetir «${c.nombre}»`} explica={`Lo mismo, con sus textos y sus enlaces, en los días que tocan ahora (${c.resumen.total} cosas).`} />
            ))}
            <Opcion activa={con === ''} onClick={() => setCon('')} titulo="En blanco" explica="Lo voy poniendo yo." />
          </div>
        </div>
      ) : null}
    </Ventana>
  )
}

export function VentanaSemanas({ datos, orgId, token, onCerrar, onHecho }: { datos: PlanDatos; orgId: number; token: string; onCerrar: () => void; onHecho: () => void }) {
  const primero = lunesDe(datos.hoy)
  const [lunes, setLunes] = useState(sumar(primero, 7))
  const [semanas, setSemanas] = useState(4)
  const [guardando, setGuardando] = useState(false)
  const conTema = Array.from({ length: semanas }, (_, i) => datos.temas[sumar(lunes, 7 * i)]).filter(Boolean).length
  const poner = async () => {
    setGuardando(true)
    try {
      const { creadas } = await ponerPlantilla(orgId, { plantilla: 'semanas', lunes, semanas }, token)
      toast.success(`${creadas} huecos puestos en el calendario`)
      onHecho()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido')
      setGuardando(false)
    }
  }
  return (
    <Ventana
      titulo="Rellenar semanas normales"
      onCerrar={onCerrar}
      pie={
        <>
          <button onClick={poner} disabled={guardando} className={BOTON_PRINCIPAL}>
            {guardando ? 'Poniendo…' : 'Ponerlas en el calendario'}
          </button>
          <button onClick={onCerrar} className={BOTON}>
            Cancelar
          </button>
        </>
      }
    >
      <p className="text-[14px] text-[#4B5565]">Pone los huecos de cada semana: historias el lunes, reel el martes, publicación en la comunidad el miércoles, carrusel el jueves y reel el viernes. Luego cambias el título y el día de cada uno.</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={ETIQUETA}>Desde la semana del</label>
          <select value={lunes} onChange={(e) => setLunes(e.target.value)} className={CAMPO}>
            {Array.from({ length: 10 }, (_, i) => sumar(primero, 7 * i)).map((l) => (
              <option key={l} value={l}>
                {fechaCorta(l)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={ETIQUETA}>Cuántas</label>
          <select value={semanas} onChange={(e) => setSemanas(Number(e.target.value))} className={CAMPO}>
            {[1, 2, 3, 4, 6, 8].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'semana' : 'semanas'}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="text-[13px] text-[#6B7384]">
        {conTema ? `${conTema} de esas semanas ya ${conTema === 1 ? 'tiene' : 'tienen'} tema de clase: el contenido hablará de lo mismo.` : 'Si antes pones los temas de clase de esas semanas, el contenido hablará de lo mismo.'}
      </p>
    </Ventana>
  )
}
