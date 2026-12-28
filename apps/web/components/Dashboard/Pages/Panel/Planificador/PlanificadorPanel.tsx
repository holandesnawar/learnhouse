'use client'
/**
 * El Planificador (25/12/2026): el calendario de campañas y contenido, solo
 * para la dirección. Pedido: «un calendario interno mío para campañas: cuándo
 * subir historias, qué día, cuándo toca vídeo, cuándo email, e ir dejando todo
 * ahí apuntado poco a poco para, una semana antes, solo ir subiendo todo».
 *
 * - **Mes**: se arrastra de un día a otro, y desde «Ideas sin fecha».
 * - **Lista**: por semanas, qué está listo y qué le falta a cada cosa; copiar el
 *   texto y marcarla como publicada sin abrirla. En el móvil sale siempre.
 * - Una **campaña** elegida enseña solo lo suyo, cómo va y su diario.
 *
 * Las piezas son las ideas del Estudio con día: una sola lista. Servidor:
 * apps/api/src/services/estudio/planificador.py.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { CalendarRange, ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@/lib/nawar/confirmar'
import { borrarItem, cambiarItem, crearItem, getPlan, type CambioItem, type ItemEstudio, type PlanDatos } from '@services/estudio/estudio'
import { colorCampana, cuandoEs, cuantas, diasEntre, fechaCorta, nombreMes, otroMes } from '@/lib/nawar/planificador'
import { BOTON, BOTON_PRINCIPAL, META, filtro } from '../ui'
import FichaPieza, { type Borrador } from './FichaPieza'
import { VentanaCampana, VentanaSemanas } from './Campana'
import { Lista, Mes } from './Vistas'
import { alArrastrar, IconoFormato, TIPO_ARRASTRE } from './piezas'
import { useRecordado } from '@/lib/nawar/recordado'

const recordar = (clave: string, valor: string) => {
  try {
    localStorage.setItem(clave, valor)
  } catch {}
}

export default function PlanificadorPanel() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const orgId: number = org?.id
  const [datos, setDatos] = useRecordado<PlanDatos | null>('planificador', null)
  const [error, setError] = useState('')
  const [vista, setVista] = useState<'mes' | 'lista'>('mes')
  const [mes, setMes] = useState(datos?.hoy.slice(0, 7) || '')
  const [campana, setCampana] = useState(0)
  const [conClases, setConClases] = useState(true)
  const [abierta, setAbierta] = useState<number | Borrador | null>(null)
  const [ventana, setVentana] = useState<'' | 'nueva' | 'cambiar' | 'semanas'>('')
  const [ideaRapida, setIdeaRapida] = useState('')
  const [encimaIdeas, setEncimaIdeas] = useState(false)

  useEffect(() => {
    try {
      if (localStorage.getItem('nawar.plan.vista') === 'lista') setVista('lista')
      if (localStorage.getItem('nawar.plan.clases') === 'no') setConClases(false)
    } catch {}
  }, [])
  const cargar = useCallback(async () => {
    if (!orgId || !token) return
    try {
      const d = await getPlan(orgId, token)
      setDatos(d)
      setMes((m) => m || d.hoy.slice(0, 7))
      setError('')
    } catch (e: any) {
      setError(e?.message || 'No se ha podido cargar el calendario')
    }
  }, [orgId, token])
  useEffect(() => {
    void cargar()
  }, [cargar])

  const puesta = useCallback((p: ItemEstudio) => setDatos((d) => (d ? { ...d, piezas: d.piezas.map((x) => (x.id === p.id ? p : x)) } : d)), [])
  const cambiar = useCallback(
    async (id: number, cambio: CambioItem) => {
      // En pantalla al momento; si el servidor dice que no, vuelve lo de antes.
      const { canales: _c, ...directo } = cambio
      setDatos((d) => (d ? { ...d, piezas: d.piezas.map((x) => (x.id === id ? { ...x, ...(directo as Partial<ItemEstudio>) } : x)) } : d))
      try {
        puesta(await cambiarItem(orgId, id, cambio, token))
        return true
      } catch (e: any) {
        toast.error(e?.message || 'No se ha podido guardar')
        void cargar()
        return false
      }
    },
    [orgId, token, puesta, cargar]
  )
  const crear = useCallback(
    async (nuevo: CambioItem, abrir = true) => {
      try {
        const p = await crearItem(orgId, nuevo, token)
        setDatos((d) => (d ? (p.tipo === 'diario' ? { ...d, diario: [p, ...d.diario] } : { ...d, piezas: [...d.piezas, p] }) : d))
        if (abrir) setAbierta(p.id)
        return true
      } catch (e: any) {
        toast.error(e?.message || 'No se ha podido guardar')
        return false
      }
    },
    [orgId, token]
  )
  const borrar = useCallback(
    async (p: ItemEstudio) => {
      if (!(await confirmar(`¿Borrar «${p.titulo.slice(0, 80)}»?${p.archivos?.length ? ' También se borran sus archivos.' : ''}`))) return
      try {
        await borrarItem(orgId, p.id, token)
        setAbierta(null)
        setDatos((d) => (d ? { ...d, piezas: d.piezas.filter((x) => x.id !== p.id), diario: d.diario.filter((x) => x.id !== p.id) } : d))
      } catch (e: any) {
        toast.error(e?.message || 'No se ha podido borrar')
      }
    },
    [orgId, token]
  )

  const ids = useMemo(() => (datos?.campanas || []).map((c) => c.id), [datos?.campanas])
  const colorDe = useCallback((id: number) => colorCampana(id, ids), [ids])

  if (error && !datos)
    return (
      <p className="text-[14px] text-[#C8322B]">
        {error}{' '}
        <button onClick={cargar} className="font-medium underline">
          Reintentar
        </button>
      </p>
    )
  if (!datos)
    return (
      <p className={`${META} flex items-center gap-2`} data-cargando>
        <Loader2 size={14} className="animate-spin" /> Cargando el calendario…
      </p>
    )

  const elegida = datos.campanas.find((c) => c.id === campana) || null
  const piezas = datos.piezas.filter((p) => !campana || p.campana_id === campana)
  const ideas = piezas.filter((p) => !p.fecha && p.estado !== 'hecho')
  const vivas = datos.campanas.filter((c) => !c.cerrada_at || c.id === campana)
  // Lo que cuenta la campaña, con lo que hay ahora en pantalla.
  const suyas = piezas.filter((p) => p.fecha)
  const hechas = suyas.filter((p) => p.estado === 'hecho').length
  const listas = suyas.filter((p) => p.estado !== 'hecho' && p.listo).length
  const tarde = suyas.filter((p) => p.estado !== 'hecho' && p.fecha < datos.hoy).length
  const pieza = typeof abierta === 'number' ? datos.piezas.find((p) => p.id === abierta) || null : abierta
  const nueva = (fecha = '') => setAbierta({ id: 0, fecha, campana_id: campana } as Borrador)
  const ver = (v: 'mes' | 'lista') => {
    setVista(v)
    recordar('nawar.plan.vista', v)
  }

  return (
    <div className="space-y-5">
      {/* Qué se mira: todo o una campaña. */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button onClick={() => setCampana(0)} className={filtro(!campana)}>
          Todo
        </button>
        {vivas.map((c) => (
          <button key={c.id} onClick={() => setCampana(c.id)} className={`${filtro(campana === c.id)} inline-flex items-center gap-1.5`}>
            <span className="w-2 h-2 rounded-full" style={{ background: colorDe(c.id) }} /> {c.nombre}
          </button>
        ))}
        <button onClick={() => setVentana('nueva')} className="inline-flex items-center gap-1 h-8 px-2 text-[13px] font-medium text-[#1F3FD0] hover:underline">
          <Plus size={14} /> Nueva campaña
        </button>
      </div>

      {elegida ? (
        <section className="flex flex-wrap items-start gap-x-8 gap-y-3 border-y border-[#E6E8EE] py-4">
          <div className="min-w-[220px] flex-1">
            <h2 className="flex items-center gap-2 text-[17px] font-semibold text-[#0B1020]">
              {elegida.nombre}
              <button onClick={() => setVentana('cambiar')} title="Cambiar la campaña" className="p-1 text-[#8A93A3] hover:text-[#0B1020]">
                <Pencil size={14} />
              </button>
            </h2>
            <p className="text-[13.5px] text-[#4B5565]">
              {elegida.inicio ? `Del ${fechaCorta(elegida.inicio)}${elegida.fin ? ` al ${fechaCorta(elegida.fin)}` : ''}` : 'Sin fechas todavía'}
              {elegida.inicio > datos.hoy ? ` · faltan ${diasEntre(datos.hoy, elegida.inicio)} días` : ''}
              {elegida.objetivo ? ` · ${elegida.objetivo}` : ''}
            </p>
            <Link href="/dash/estadisticas?tab=campanas" className="text-[13px] font-medium text-[#1F3FD0] hover:underline">
              Gastos, números y cierre
            </Link>
          </div>
          <div className="w-full sm:w-[340px]">
            {suyas.length ? (
              <>
                <div className="flex h-2 rounded-full overflow-hidden bg-[#ECEEF3]">
                  <span style={{ width: `${(hechas / suyas.length) * 100}%`, background: '#0E8A4F' }} />
                  <span style={{ width: `${(listas / suyas.length) * 100}%`, background: '#2F6FED' }} />
                </div>
                <p className="mt-1.5 text-[13px] text-[#4B5565]">
                  {cuantas(hechas, 'hecha', 'hechas')} · {cuantas(listas, 'lista', 'listas')} · {suyas.length - hechas - listas} por preparar
                  {tarde ? <span className="text-[#C8322B] font-medium"> · {tarde} se {tarde === 1 ? 'quedó' : 'quedaron'} atrás</span> : null}
                </p>
              </>
            ) : (
              <button onClick={() => setVentana('cambiar')} className={BOTON_PRINCIPAL}>
                Ponerle un plan
              </button>
            )}
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className={vista === 'mes' ? 'hidden md:flex items-center gap-1' : 'hidden'}>
          <button onClick={() => setMes(otroMes(mes, -1))} title="Mes anterior" className="p-1.5 text-[#4B5565] hover:text-[#0B1020]">
            <ChevronLeft size={19} />
          </button>
          <h2 className="min-w-[150px] text-center text-[16px] font-semibold text-[#0B1020] first-letter:uppercase">{nombreMes(mes)}</h2>
          <button onClick={() => setMes(otroMes(mes, 1))} title="Mes siguiente" className="p-1.5 text-[#4B5565] hover:text-[#0B1020]">
            <ChevronRight size={19} />
          </button>
          {mes !== datos.hoy.slice(0, 7) ? (
            <button onClick={() => setMes(datos.hoy.slice(0, 7))} className={BOTON}>
              Hoy
            </button>
          ) : null}
        </div>
        <span className="flex-1" />
        {vista === 'mes' ? (
          <label className="hidden md:inline-flex items-center gap-2 mr-2 text-[13px] text-[#4B5565] cursor-pointer">
            <input
              type="checkbox"
              checked={conClases}
              onChange={(e) => {
                setConClases(e.target.checked)
                recordar('nawar.plan.clases', e.target.checked ? 'si' : 'no')
              }}
              className="accent-[#0B1020]"
            />
            Ver las clases
          </label>
        ) : null}
        <div className="hidden md:flex gap-1">
          <button onClick={() => ver('mes')} className={filtro(vista === 'mes')}>
            Mes
          </button>
          <button onClick={() => ver('lista')} className={filtro(vista === 'lista')}>
            Lista
          </button>
        </div>
        <button onClick={() => setVentana('semanas')} className={BOTON}>
          <CalendarRange size={14} /> Rellenar semanas
        </button>
        <button onClick={() => nueva()} className={BOTON_PRINCIPAL}>
          <Plus size={15} /> Añadir
        </button>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_240px] gap-6 items-start">
        <div className="min-w-0">
          {vista === 'mes' ? (
            <div className="hidden md:block">
              <Mes datos={datos} piezas={piezas} colorDe={colorDe} abrir={(p) => setAbierta(p.id)} cambiar={cambiar} mes={mes} conClases={conClases} campana={campana} nueva={nueva} />
            </div>
          ) : null}
          <div className={vista === 'mes' ? 'md:hidden' : ''}>
            <Lista datos={datos} piezas={piezas} colorDe={colorDe} abrir={(p) => setAbierta(p.id)} cambiar={cambiar} />
          </div>
        </div>

        <aside className="space-y-7">
          <section
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes(TIPO_ARRASTRE)) return
              e.preventDefault()
              setEncimaIdeas(true)
            }}
            onDragLeave={() => setEncimaIdeas(false)}
            onDrop={(e) => {
              setEncimaIdeas(false)
              const id = Number(e.dataTransfer.getData(TIPO_ARRASTRE))
              if (id) void cambiar(id, { fecha: '' })
            }}
            className={encimaIdeas ? 'rounded-lg bg-[#EEF3FF]' : ''}
          >
            <h3 className="text-[15px] font-semibold text-[#0B1020]">Ideas sin fecha{ideas.length ? <span className="font-normal text-[#8A93A3]"> · {ideas.length}</span> : null}</h3>
            <p className="text-[12.5px] text-[#8A93A3]">Arrástralas a un día.</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!ideaRapida.trim()) return
                if (await crear({ tipo: 'idea', area: 'contenido', titulo: ideaRapida.trim(), campana_id: campana }, false)) setIdeaRapida('')
              }}
            >
              <input value={ideaRapida} onChange={(e) => setIdeaRapida(e.target.value)} placeholder="Apunta una idea y pulsa Intro" className="mt-2 w-full h-9 border-b border-[#DDE1EA] text-[14px] text-[#0B1020] placeholder:text-[#9AA2B1] outline-none focus:border-[#1F3FD0]" />
            </form>
            <ul className="mt-1 max-h-[420px] overflow-y-auto sin-barra">
              {[...ideas].reverse().map((p) => (
                <li key={p.id} className="border-b border-[#F0F1F5]">
                  <button {...alArrastrar(p)} onClick={() => setAbierta(p.id)} className="w-full flex items-start gap-2 py-2 text-left text-[13.5px] leading-snug text-[#0B1020] hover:text-[#1F3FD0] cursor-grab active:cursor-grabbing">
                    <IconoFormato formato={p.formato} size={14} className="mt-0.5 text-[#6B7384]" /> {p.titulo}
                  </button>
                </li>
              ))}
            </ul>
            <Link href="/dash/estadisticas?tab=estudio" className="mt-2 inline-block text-[13px] font-medium text-[#1F3FD0] hover:underline">
              Pegar varias o pedírselas a Claude, en Estudio
            </Link>
          </section>
          {elegida ? <Diario datos={datos} campana={elegida.id} crear={crear} borrar={borrar} /> : null}
        </aside>
      </div>

      {pieza ? (
        <FichaPieza
          key={pieza.id || 'nueva'}
          pieza={pieza}
          datos={datos}
          orgId={orgId}
          token={token}
          onCerrar={() => setAbierta(null)}
          onCambiar={cambiar}
          onCrear={crear}
          onBorrar={borrar}
          onDuplicar={(p) => crear({ tipo: 'idea', area: 'contenido', titulo: p.titulo, texto: p.texto, formato: p.formato, objetivo: p.objetivo, fecha: p.fecha, hora: p.hora, campana_id: p.campana_id, responsable: p.responsable, enlaces: p.enlaces })}
          onPuesta={puesta}
        />
      ) : null}
      {ventana === 'nueva' || ventana === 'cambiar' ? (
        <VentanaCampana
          campana={ventana === 'cambiar' ? elegida : null}
          datos={datos}
          orgId={orgId}
          token={token}
          onCerrar={() => setVentana('')}
          onHecho={(id) => {
            setVentana('')
            setCampana(id)
            void cargar()
          }}
        />
      ) : null}
      {ventana === 'semanas' ? (
        <VentanaSemanas
          datos={datos}
          orgId={orgId}
          token={token}
          onCerrar={() => setVentana('')}
          onHecho={() => {
            setVentana('')
            void cargar()
          }}
        />
      ) : null}
    </div>
  )
}

/** Lo que va pasando en la campaña: una línea y su día. */
function Diario({ datos, campana, crear, borrar }: { datos: PlanDatos; campana: number; crear: (n: CambioItem, abrir?: boolean) => Promise<boolean>; borrar: (p: ItemEstudio) => void }) {
  const [texto, setTexto] = useState('')
  const suyo = datos.diario.filter((d) => d.campana_id === campana)
  return (
    <section>
      <h3 className="text-[15px] font-semibold text-[#0B1020]">Diario</h3>
      <p className="text-[12.5px] text-[#8A93A3]">Lo que va pasando y lo que harías distinto. Te servirá en la siguiente.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (!texto.trim()) return
          if (await crear({ tipo: 'diario', area: 'contenido', titulo: texto.trim().slice(0, 300), fecha: datos.hoy, campana_id: campana }, false)) setTexto('')
        }}
      >
        <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300} placeholder="Escribe y pulsa Intro" className="mt-2 w-full h-9 border-b border-[#DDE1EA] text-[14px] text-[#0B1020] placeholder:text-[#9AA2B1] outline-none focus:border-[#1F3FD0]" />
      </form>
      <ul className="mt-2 space-y-2.5">
        {suyo.map((d) => (
          <li key={d.id} className="group flex items-start gap-2 text-[13.5px] leading-snug text-[#0B1020]">
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-[#8A93A3] first-letter:uppercase">{cuandoEs(d.fecha, datos.hoy)}</span>
              {d.titulo}
            </span>
            <button onClick={() => borrar(d)} title="Borrar" className="p-0.5 text-[#B4BAC7] hover:text-[#C8322B] opacity-0 group-hover:opacity-100 focus:opacity-100">
              <Trash2 size={13} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
