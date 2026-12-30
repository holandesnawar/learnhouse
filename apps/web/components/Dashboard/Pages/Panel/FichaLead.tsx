'use client'

/**
 * La ficha de un LEAD (22/11/2026): alguien que aún no ha pagado. Todo gira
 * en torno a venderle: qué toca hacer ahora, las notas, en qué etapa está,
 * quién la lleva, de dónde vino y qué nos contó.
 *
 * La ven los administradores y, desde el 23/11/2026, los closers (ver
 * `Ficha.tsx`). Con `admin={false}` (closer) no salen borrar, quitar de los
 * números ni «Borrar su rastro»: sus rutas son solo de administradores. Lo
 * demás es igual; systeme.io y el total de una señal ya los decide el
 * servidor y `ReservaPlaza`. Hace lo mismo que la ficha de siempre
 * (`FichaCliente.tsx`), recolocado:
 *
 * Desde el 24/12/2026, TODO EN UNA PÁGINA, sin pestañas (propuesta de una
 * closer: había que ir cambiando de sección en plena llamada):
 * - Cabecera: WhatsApp (menú con los mensajes de antes y después de la
 *   llamada, `MenuWhatsApp enFicha`), Agendar llamada y «⋯» (llamar, correo, editar, mandar
 *   a Llamadas, borrar o quitar de los números).
 * - Izquierda, lo que se hace: el siguiente paso, las notas con «Volver a
 *   llamar», los seguimientos, sus llamadas, las tareas y lo que ha pasado;
 *   al final, plegados, los correos y systeme.io.
 * - Derecha, siempre a la vista: Venta (etapa, closer, canal), COBRAR (los
 *   enlaces de pago y la señal), todas sus respuestas, contacto y de dónde
 *   viene. En el móvil va debajo, y «Cobrar» arriba baja hasta ahí.
 */

import React, { useRef, useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { CalendarPlus, ChevronDown, CreditCard } from 'lucide-react'
import toast from 'react-hot-toast'
import { confirmar } from '@lib/nawar/confirmar'
import { numeroWhatsApp } from '@/lib/nawar/telefono'
import { colorCloser } from '@lib/nawar/colorCloser'
import { avisoTrasBorrar, borrarContacto, cuandoLlamar, hoyISO, mandarATemplada, ponerRecordatorio, type Cita, type VolverALlamar } from '@services/stats/contactos'
import { CANALES, asignarCloser, euros, fechaCorta, haceCuanto, moverTarjeta, type Canal, type EtapaTablero, type FichaCliente as Ficha } from '@services/panel/panel'
import EditarDatos from './EditarDatos'
import { correoVisible, sinCorreo } from '@/lib/nawar/sinCorreo'
import EnlacePago from './EnlacePago'
import IntentosContacto from './IntentosContacto'
import NuevaLlamada from './NuevaLlamada'
import ReservaPlaza from './ReservaPlaza'
import SecuenciaWhatsApp, { MenuWhatsApp } from './SecuenciaWhatsApp'
import { BloqueBlackFriday, BloqueReto } from './FichaCliente'
import { aQuienRepartir, nombreCorto, useReparto } from './Reparto'
import { quitarPersona } from './quitarPersona'
import { preguntarMasAdelante } from './MasAdelante'
import { lineaMasAdelante } from '@/lib/nawar/masAdelante'
import {
  Correos,
  Crm,
  Eleccion,
  EnlaceVideo,
  LadoTitulo,
  LineaTiempo,
  ListaLlamadas,
  Marco,
  MenuMas,
  Notas,
  Opcion,
  Paso,
  Prop,
  PropLarga,
  Props,
  PropsOrigen,
  Sec,
  TareasDe,
  VolverALlamarBoton,
  citaPorVenir,
  cuandoCita,
  tareasPendientes,
} from './FichaPiezas'
import { AMBAR, BOTON, BOTON_PRINCIPAL, BOTON_TEXTO, ENLACE, ROJO, VERDE } from './ui'

// Las columnas de las dos mesas, con el nombre que se lee en el tablero.
const ETAPAS: { id: EtapaTablero; nombre: string }[] = [
  { id: 'nuevo', nombre: 'Nuevo' },
  { id: 'llamar', nombre: 'Por llamar' },
  { id: 'no-contesta', nombre: 'No contesta' },
  { id: 'contactado', nombre: 'Contactado' },
  { id: 'agendado', nombre: 'Agendada' },
  { id: 'no-show', nombre: 'No show' },
  { id: 'seguimiento', nombre: 'Seguimiento' },
  { id: 'pendiente-pago', nombre: 'Por pagar' },
  { id: 'mas-adelante', nombre: 'Más adelante' },
  { id: 'descartado', nombre: 'Descartado' },
]

const TEMPERATURA: Record<string, { nombre: string; color: string }> = {
  caliente: { nombre: 'caliente', color: ROJO },
  templado: { nombre: 'templado', color: AMBAR },
  frio: { nombre: 'frío', color: VERDE },
}

/** Una línea que se abre: lo que solo se mira de vez en cuando. */
function Doblado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <details className="group border-b border-[#E6E8EE]">
      <summary className="flex items-center justify-between gap-3 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[14px] font-medium">
        {titulo}
        <ChevronDown size={15} className="text-[#8A93A3] transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  )
}

export interface PropsFicha {
  ficha: Ficha
  setFicha: (f: Ficha) => void
  cargar: () => void
  onClose: () => void
  onCambio?: () => void
  onCambioFecha?: (email: string, v: VolverALlamar | null) => void
  /** Solo si quien abre la ficha trae su propio «borrar» (Contactos). */
  onQuitar?: () => void
  quitarEtiqueta?: string
  /** `false` = la mira un closer: sin lo que es solo de administradores. */
  admin: boolean
}

export default function FichaLead({ ficha, setFicha, cargar, onClose, onCambio, onCambioFecha, onQuitar, quitarEtiqueta = 'Borrar', admin }: PropsFicha) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token = session?.data?.tokens?.access_token
  const reparto = useReparto()
  // «Lo que ha pasado» entero o solo lo último.
  const [todo, setTodo] = useState(false)
  const cobrar = useRef<HTMLDivElement | null>(null)
  // Solo dejó su teléfono en la web (27/12): sin su correo no hay ni llamada ni pago.
  const falta = sinCorreo(ficha.email)
  const [agendar, setAgendar] = useState(false)
  const [cambiarCita, setCambiarCita] = useState<Cita | null>(null)
  const [editando, setEditando] = useState(false)
  const [menu, setMenu] = useState(false)

  const t = ficha.tablero
  const tel = numeroWhatsApp(ficha.telefono)

  async function mover(etapa: EtapaTablero, canal?: Canal) {
    // «Más adelante» pide antes cuándo volver a llamarla (24/12). Cambiar solo
    // el canal de quien ya está ahí no pregunta nada.
    const adelante =
      etapa === 'mas-adelante' && canal === undefined
        ? await preguntarMasAdelante(ficha.nombre, { mes: t.empieza_mes, nivel: t.nivel_interes, fecha: t.vuelve_el })
        : null
    if (etapa === 'mas-adelante' && canal === undefined && !adelante) return
    const r = await moverTarjeta(org?.id, { email: ficha.email, etapa, canal, nombre: ficha.nombre, telefono: ficha.telefono, ...(adelante || {}) }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido mover')
    setFicha({ ...ficha, tablero: { ...t, etapa, canal: canal ?? t.canal } })
    onCambio?.()
    // Salir de Nuevo la marca como hecha en Llamadas: se relee para enseñarlo.
    cargar()
  }

  async function darCloser(id: number) {
    const m = reparto.equipo.find((x) => x.id === id)
    const mesa = t.mesa === 'ventas' ? 'ventas' : 'leads'
    const r = await asignarCloser(org?.id, ficha.email, id, token, mesa)
    if (!r.ok) return r.cancelado ? undefined : toast.error(r.error || 'No se ha podido asignar')
    if (!m) toast.success(mesa === 'leads' ? 'Sin closer' : 'Vuelve a «Por asignar»')
    else if (m.id === reparto.yo) toast.success('Para ti')
    else toast.success(r.datos?.avisado ? `Para ${nombreCorto(m.nombre)}: le ha llegado un correo` : `Para ${nombreCorto(m.nombre)}`)
    setFicha({ ...ficha, tablero: { ...t, closer_id: id, closer: m?.nombre ?? '' } })
    onCambio?.()
  }

  function fechaCambiada(v: VolverALlamar | null) {
    setFicha({ ...ficha, volver_a_llamar: v })
    onCambioFecha?.(ficha.email, v)
    onCambio?.()
  }

  async function quitarFecha() {
    const r = await ponerRecordatorio(org?.id, ficha.email, '', '', token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success('Hecho: fecha quitada')
    fechaCambiada(null)
  }

  async function mandarALlamadas() {
    const r = await mandarATemplada(org?.id, { email: ficha.email, nombre: ficha.nombre, telefono: ficha.telefono }, token)
    if (!r.ok || !r.datos) return toast.error(r.error || 'No se ha podido mandar')
    toast.success('En Llamadas, pendiente: vuelve a Nuevo o Por llamar')
    onCambio?.()
    cargar()
  }

  async function quitar() {
    if (onQuitar) return onQuitar()
    const r = await quitarPersona(org?.id, token, { email: ficha.email, nombre: ficha.nombre, esAlumno: false, fuera: ficha.fuera_de_metricas })
    if (!r) return
    onCambio?.()
    if (r === 'borrado' || r === 'fuera') onClose()
    else setFicha({ ...ficha, fuera_de_metricas: false })
  }

  async function borrarRastro() {
    if (
      !(await confirmar(
        `¿Borrar el rastro de ${ficha.nombre || ficha.email}? Se borran sus notas, llamadas, tareas, solicitudes y matrículas sin pagar, y deja de salir en el panel. Si pagó, el pago y la factura se quedan, y su cuenta también.`,
        { boton: 'Borrar su rastro', peligro: true }
      ))
    )
      return
    const r = await borrarContacto(org?.id, ficha.email, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido borrar')
    toast.success(avisoTrasBorrar(r.quedan) === 'Borrado' ? 'Borrado' : 'Borrado su rastro. Sigue fuera de los números.')
    onCambio?.()
    onClose()
  }

  // ── El siguiente paso ────────────────────────────────────────────────────
  const proxima = [...(ficha.llamadas || [])].filter(citaPorVenir).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
  const cambiarWhatsapp = (w: Cita['whatsapp']) =>
    setFicha({ ...ficha, llamadas: (ficha.llamadas || []).map((x) => (x.id === proxima?.id ? { ...x, whatsapp: w } : x)) })
  const sinApuntar = (ficha.llamadas || []).find((c) => c.estado !== 'cancelada' && !c.resultado && new Date(c.fin || c.inicio).getTime() < Date.now())
  const v = ficha.volver_a_llamar
  const hoy = hoyISO()
  let paso: React.ReactNode = null
  if (proxima) {
    paso = (
      <Paso
        color={proxima.confirmada ? VERDE : '#C28A1A'}
        titulo={`Llamada el ${cuandoCita(proxima.inicio)}`}
        detalle={
          <>
            {proxima.confirmada ? 'Confirmada' : 'Sin confirmar'}
            {proxima.closer ? ` · la lleva ${proxima.closer}` : ''}
            <span className="block mt-1">
              <EnlaceVideo c={proxima} />
            </span>
          </>
        }
        debajo={
          <SecuenciaWhatsApp
            conMeet={false}
            cita={{ ...proxima, nombre: ficha.nombre || proxima.nombre, telefono: proxima.telefono || ficha.telefono }}
            onCambio={cambiarWhatsapp}
          />
        }
      >
        <button onClick={() => setCambiarCita({ ...proxima, nombre: proxima.nombre || ficha.nombre, telefono: proxima.telefono || ficha.telefono })} className={BOTON}>
          Cambiar hora
        </button>
      </Paso>
    )
  } else if (sinApuntar) {
    paso = (
      <Paso color={ROJO} titulo="Falta apuntar qué pasó en su llamada" detalle={`La del ${cuandoCita(sinApuntar.inicio)}. Se apunta en Llamadas.`}>
        <a href="/dash/estadisticas?tab=llamadas" className={BOTON}>
          Abrir Llamadas
        </a>
      </Paso>
    )
  } else if (t.ha_vuelto) {
    paso = (
      <Paso color={ROJO} titulo="Ha llegado su momento: llámala" detalle={lineaMasAdelante(t, hoy) || 'Quería empezar más adelante.'}>
        {tel ? (
          <a href={`https://wa.me/${tel}`} target="_blank" rel="noreferrer" className={BOTON}>
            Escribirle
          </a>
        ) : null}
        <button onClick={() => mover('mas-adelante')} className={BOTON_TEXTO}>
          Aún no: otro día
        </button>
      </Paso>
    )
  } else if (v) {
    const toca = v.fecha <= hoy
    paso = (
      <Paso
        color={toca ? ROJO : '#C5CAD6'}
        titulo={v.fecha < hoy ? `Había que llamarla ${cuandoLlamar(v.fecha)}` : `Volver a llamar ${cuandoLlamar(v.fecha)}`}
        detalle={
          <>
            {v.motivo ? `«${v.motivo}»` : 'Sin motivo apuntado'}
            {v.autor ? ` · lo apuntó ${nombreCorto(v.autor)}` : ''}
          </>
        }
      >
        <button onClick={quitarFecha} className={BOTON}>
          Hecho
        </button>
        <VolverALlamarBoton email={ficha.email} volver={v} onFecha={fechaCambiada} etiqueta="Cambiar fecha" clase={BOTON_TEXTO} />
      </Paso>
    )
  } else if (ficha.reserva?.estado === 'abierta' && ficha.reserva.pagado_cents > 0) {
    paso = (
      <Paso
        color="#C28A1A"
        titulo={`Plaza reservada: le faltan ${euros(ficha.reserva.pendiente_cents)}`}
        detalle={`Ha pagado ${euros(ficha.reserva.pagado_cents)} de ${euros(ficha.reserva.total_cents)}. Entra en la escuela cuando lo complete.`}
      />
    )
  } else if (ficha.reserva?.estado === 'financiada') {
    paso = (
      <Paso
        color="#C28A1A"
        titulo="Ya tiene acceso: falta que guarde su tarjeta"
        detalle="Mándale su enlace, en «Cobrar». Luego lo tienes en su ficha de alumno, en Pagos."
      />
    )
  } else if (t.etapa === 'nuevo' || t.etapa === 'llamar' || t.etapa === 'no-contesta') {
    paso = (
      <Paso
        color={t.temperatura === 'caliente' ? ROJO : '#C28A1A'}
        titulo={t.etapa === 'no-contesta' ? 'Volver a intentarlo: no contestó' : 'Llamarla: aún no se ha hablado con ella'}
        detalle={ficha.templada?.estado === 'pendiente' ? 'Está pendiente en la lista de Llamadas.' : `Entró ${haceCuanto(t.llegada || t.desde)}.`}
      >
        {tel ? (
          <a href={`https://wa.me/${tel}`} target="_blank" rel="noreferrer" className={BOTON}>
            Escribirle
          </a>
        ) : null}
        <button onClick={() => (falta ? setEditando(true) : setAgendar(true))} className={BOTON}>
          Agendar llamada
        </button>
      </Paso>
    )
  } else if (t.etapa === 'descartado') {
    paso = <Paso color="#C5CAD6" titulo="Descartada" detalle={t.movido_por ? `La movió ${t.movido_por} ${haceCuanto(t.desde)}.` : `Desde ${haceCuanto(t.desde)}.`} />
  } else {
    paso = (
      <Paso color="#C5CAD6" titulo="Nada pendiente con fecha" detalle="Si has quedado en volver a hablar, ponle fecha: te saldrá en «Para llamar hoy».">
        <VolverALlamarBoton email={ficha.email} volver={null} onFecha={fechaCambiada} />
      </Paso>
    )
  }

  const temp = t.temperatura ? TEMPERATURA[t.temperatura] : null
  const estado = (
    <>
      Lead · entró {haceCuanto(t.llegada || ficha.primer_contacto?.when || t.desde)}
      {temp && (t.etapa === 'nuevo' || t.etapa === 'llamar' || t.etapa === 'no-contesta') ? (
        <>
          {' · '}
          <span style={{ color: temp.color }}>{temp.nombre}</span>
        </>
      ) : null}
      {ficha.fuera_de_metricas ? ' · fuera de los números' : ''}
    </>
  )

  const closers = aQuienRepartir(reparto.equipo, reparto.yo)
  const opcionesCloser = [
    { id: 0, nombre: 'Sin closer' },
    ...closers.map((m) => ({ id: m.id, nombre: m.id === reparto.yo ? `${nombreCorto(m.nombre)} (yo)` : nombreCorto(m.nombre) })),
    // Quien la lleva ya no está entre los closers de ahora: que se siga viendo.
    ...(t.closer_id && !closers.some((m) => m.id === t.closer_id) ? [{ id: t.closer_id, nombre: nombreCorto(t.closer || 'Otro') }] : []),
  ]
  const nPend = tareasPendientes(ficha)
  const conIntentos = ficha.intentos && (t.etapa === 'contactado' || ficha.intentos.nivel > 0)
  const atajos = ['Va a pagar', 'Lo piensa', 'No contesta']
  // Borrar y quitar de los números: administradores, o la pantalla de fuera
  // si trae su propio «quitar» (hoy solo se lo pasa a administradores). La
  // misma regla que la ficha de siempre.
  const puedeQuitar = admin || Boolean(onQuitar)
  const plaza = (
    <ReservaPlaza
      email={ficha.email}
      nombre={ficha.nombre}
      telefono={ficha.telefono}
      reserva={ficha.reserva}
      esAlumno={false}
      onCambio={(r) => {
        setFicha({ ...ficha, reserva: r })
        onCambio?.()
      }}
    />
  )

  const acciones = (
    <>
      {tel ? (
        <MenuWhatsApp
          enFicha
          cita={{
            ...(proxima || { id: '', email: ficha.email, inicio: '' }),
            nombre: ficha.nombre || proxima?.nombre || '',
            telefono: ficha.telefono || proxima?.telefono || '',
          }}
          onCambio={cambiarWhatsapp}
        />
      ) : null}
      <button onClick={() => (falta ? setEditando(true) : setAgendar(true))} className={BOTON}>
        <CalendarPlus size={14} /> Agendar<span className="max-sm:hidden"> llamada</span>
      </button>
      {/* En el ordenador, «Cobrar» está siempre a la vista a la derecha; en el
          móvil queda debajo de las notas: este botón baja hasta ahí. */}
      <button onClick={() => cobrar.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className={`${BOTON_PRINCIPAL} lg:hidden`}>
        <CreditCard size={14} /> Cobrar
      </button>
      <MenuMas onAbierto={setMenu}>
        {(cerrar) => (
          <>
            {tel ? <Opcion href={`tel:+${tel}`}>Llamar por teléfono</Opcion> : null}
            {falta ? null : <Opcion href={`mailto:${ficha.email}`}>Escribirle un correo</Opcion>}
            <Opcion
              onClick={() => {
                cerrar()
                setEditando(true)
              }}
            >
              {falta ? 'Añadir su correo' : ficha.telefono ? 'Corregir nombre o teléfono' : 'Añadir su teléfono'}
            </Opcion>
            {ficha.templada?.estado === 'pendiente' ? null : (
              <Opcion
                onClick={() => {
                  cerrar()
                  mandarALlamadas()
                }}
              >
                Mandar a Llamadas
              </Opcion>
            )}
            {puedeQuitar ? <div className="my-1 border-t border-[#F0F1F5]" /> : null}
            {!puedeQuitar ? null : ficha.fuera_de_metricas ? (
              <>
                <Opcion
                  onClick={() => {
                    cerrar()
                    quitar()
                  }}
                >
                  Volver a contar en los números
                </Opcion>
                <Opcion
                  peligro
                  onClick={() => {
                    cerrar()
                    borrarRastro()
                  }}
                >
                  Borrar su rastro
                </Opcion>
              </>
            ) : (
              <Opcion
                peligro
                onClick={() => {
                  cerrar()
                  quitar()
                }}
              >
                {onQuitar ? quitarEtiqueta : 'Borrar'}
              </Opcion>
            )}
          </>
        )}
      </MenuMas>
    </>
  )

  // Todo en una página (24/12, propuesta de una closer: «evitando tener que
  // cambiar constantemente de sección o pestaña»): a la izquierda lo que se
  // hace, a la derecha cobrar y quién es.
  const lateral = (
    <>
      <LadoTitulo>Venta</LadoTitulo>
      <Props>
        <Prop t="Etapa">
          <Eleccion etiqueta="Etapa" fuerte valor={t.etapa} opciones={ETAPAS} onChange={(e) => mover(e)} />
        </Prop>
        {lineaMasAdelante(t, hoy) ? (
          <Prop t="Le interesa">
            {lineaMasAdelante(t, hoy)}
            <button onClick={() => mover('mas-adelante')} className={`${ENLACE} block`}>
              {t.etapa === 'mas-adelante' ? 'Cambiar' : 'Volver a apartarla'}
            </button>
          </Prop>
        ) : null}
        <Prop t="Closer">
          <Eleccion
            etiqueta="Closer"
            valor={t.closer_id || 0}
            opciones={opcionesCloser}
            punto={t.closer_id ? colorCloser(t.closer_id, reparto.equipo, t.closer || '') : undefined}
            onChange={darCloser}
          />
        </Prop>
        <Prop t="Hablando por">
          <Eleccion etiqueta="Por dónde se le habla" valor={t.canal || ''} opciones={[{ id: '' as Canal, nombre: 'Sin apuntar' }, ...CANALES]} onChange={(c) => mover(t.etapa, c)} />
        </Prop>
        <Prop t="Vio el precio">
          {ficha.vio_precio ? 'Sí' : 'No'}
          {ficha.vio_precio && ficha.precio_por ? <span className="block text-[12.5px] text-[#8A93A3]">{ficha.precio_por}</span> : null}
        </Prop>
        <Prop t="Aquí desde">
          {haceCuanto(t.desde)}
          {t.movido_por ? <span className="block text-[12.5px] text-[#8A93A3]">la movió {nombreCorto(t.movido_por)}</span> : null}
        </Prop>
        {ficha.templada?.estado === 'pendiente' ? <Prop t="Llamadas">Pendiente en la lista</Prop> : null}
      </Props>

      <div ref={cobrar} className="mt-[22px] scroll-mt-4 rounded-[10px] border border-[#E6E8EE] bg-white px-4 py-3.5">
        <p className="text-[14px] font-semibold mb-2.5">Cobrar</p>
        {falta ? (
          <p className="text-[13.5px]">
            Solo dejó su teléfono.{' '}
            <button onClick={() => setEditando(true)} className={ENLACE}>
              Añade su correo
            </button>{' '}
            para crearle un enlace de pago.
          </p>
        ) : (
          <>
            {/* Ya entró con un pago adelantado: el resto va solo, no hay nada más que cobrar. */}
            {ficha.reserva?.estado === 'financiada' ? null : <EnlacePago email={ficha.email} nombre={ficha.nombre} telefono={ficha.telefono} />}
            <div className="mt-3 pt-3 border-t border-[#F0F1F5]">{plaza}</div>
          </>
        )}
        {ficha.pagos.length ? (
          <div className="mt-3 pt-3 border-t border-[#F0F1F5]">
            <p className="flex items-baseline justify-between gap-3 text-[13px] font-medium">
              Lo que ha pagado <span className="tabular-nums">{euros(ficha.total_pagado_cents)}</span>
            </p>
            <ul className="mt-1">
              {ficha.pagos.map((p, i) => (
                <li key={i} className="py-1 flex items-baseline justify-between gap-3 text-[13px]">
                  <span>
                    {p.producto === 'formacion-a0-a1' ? 'Formación A0-A1' : p.producto || 'Pago'}
                    <span className="text-[12.5px] text-[#8A93A3]"> · {fechaCorta(p.fecha)}</span>
                  </span>
                  <span className="tabular-nums">{euros(p.importe_cents)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <LadoTitulo>Lo que nos contó</LadoTitulo>
      {ficha.admision ? (
        <div className="space-y-2.5">
          <p className="text-[13.5px]">{ficha.admision.resumen}</p>
          {ficha.admision.respuestas.map((r, i) => (
            <PropLarga key={`${r.pregunta}-${i}`} t={r.pregunta}>
              {r.respuesta}
            </PropLarga>
          ))}
        </div>
      ) : ficha.reto ? null : (
        <p className="text-[13.5px] text-[#8A93A3]">No ha contestado las preguntas de admisión.</p>
      )}
      {ficha.reto ? (
        <div className="mt-3">
          <BloqueReto reto={ficha.reto} />
        </div>
      ) : null}

      <LadoTitulo
        extra={
          <button onClick={() => setEditando((x) => !x)} className={ENLACE}>
            {falta ? 'Añadir correo' : ficha.telefono ? 'Editar' : 'Añadir teléfono'}
          </button>
        }
      >
        Contacto
      </LadoTitulo>
      <Props>
        <Prop t="Correo">
          {falta ? (
            <span className="text-[#8A93A3]">No lo tenemos</span>
          ) : (
            <a href={`mailto:${ficha.email}`} className="hover:underline">
              {ficha.email}
            </a>
          )}
        </Prop>
        <Prop t="WhatsApp">
          {tel ? (
            <a href={`https://wa.me/${tel}`} target="_blank" rel="noreferrer" className="tabular-nums hover:underline">
              {ficha.telefono}
            </a>
          ) : (
            <span className="text-[#8A93A3]">No lo tenemos</span>
          )}
        </Prop>
      </Props>

      <LadoTitulo>De dónde viene</LadoTitulo>
      <PropsOrigen ficha={ficha} />
      {ficha.black_friday ? (
        <div className="mt-3">
          <BloqueBlackFriday bf={ficha.black_friday} />
        </div>
      ) : null}
    </>
  )

  return (
    <>
      <Marco
        nombre={ficha.nombre || correoVisible(ficha.email)}
        estado={estado}
        acciones={acciones}
        bajoCabecera={
          editando ? (
            <EditarDatos
              email={ficha.email}
              nombre={ficha.nombre}
              telefono={ficha.telefono}
              onCancelar={() => setEditando(false)}
              onGuardado={(nuevo) => {
                setEditando(false)
                onCambio?.()
                // Con su correo ya puesto es otra ficha: esta se cierra.
                if (nuevo) onClose()
                else cargar()
              }}
            />
          ) : null
        }
        ancha
        onClose={onClose}
        bloqueado={agendar || !!cambiarCita || menu}
        lateral={lateral}
      >
        {paso}
        <Sec titulo="Notas">
          <Notas
            email={ficha.email}
            notas={ficha.notas}
            volver={ficha.volver_a_llamar}
            atajos={atajos}
            onNotas={(n) => {
              setFicha({ ...ficha, notas: n })
              onCambio?.()
            }}
            onFecha={fechaCambiada}
          />
        </Sec>
        {conIntentos && ficha.intentos ? (
          <div className="mt-7">
            <IntentosContacto
              orgId={org?.id}
              token={token}
              email={ficha.email}
              datos={ficha.intentos}
              onCambio={() => {
                cargar()
                onCambio?.()
              }}
              onDescartar={() => mover('descartado')}
            />
          </div>
        ) : null}
        {ficha.llamadas?.length ? (
          <Sec titulo="Llamadas">
            <ListaLlamadas
              ficha={ficha}
              sinWhatsApp={proxima?.id}
              onCambiarHora={setCambiarCita}
              onWhatsapp={(id, w) => setFicha({ ...ficha, llamadas: (ficha.llamadas || []).map((x) => (x.id === id ? { ...x, whatsapp: w } : x)) })}
            />
          </Sec>
        ) : null}
        <Sec titulo={nPend ? `Tareas · ${nPend} ${nPend === 1 ? 'pendiente' : 'pendientes'}` : 'Tareas'}>
          <TareasDe
            ficha={ficha}
            onTareas={(tareas) => {
              setFicha({ ...ficha, tareas })
              onCambio?.()
            }}
          />
        </Sec>
        <Sec titulo="Lo que ha pasado">
          <LineaTiempo items={ficha.linea} max={todo ? undefined : 6} />
          {ficha.linea.length > 6 ? (
            <button onClick={() => setTodo((x) => !x)} className={`${ENLACE} mt-3`}>
              {todo ? 'Ver menos' : `Ver los ${ficha.linea.length} movimientos`}
            </button>
          ) : null}
        </Sec>
        {/* Lo que se mira de vez en cuando, plegado. */}
        <div className="mt-7 border-t border-[#E6E8EE]">
          <Doblado titulo={`Correos de la escuela${ficha.correos.length ? ` · ${ficha.correos.length}` : ''}`}>
            <Correos ficha={ficha} />
          </Doblado>
          {ficha.systeme ? (
            <Doblado titulo="En systeme.io">
              <Crm ficha={ficha} />
            </Doblado>
          ) : null}
        </div>
      </Marco>
      {cambiarCita ? (
        <NuevaLlamada
          cambiar={cambiarCita}
          onClose={() => setCambiarCita(null)}
          onHecho={() => {
            cargar()
            onCambio?.()
          }}
        />
      ) : null}
      {agendar ? (
        <NuevaLlamada
          inicial={{ nombre: ficha.nombre, email: ficha.email, telefono: ficha.telefono }}
          onClose={() => setAgendar(false)}
          onHecho={() => {
            cargar()
            onCambio?.()
          }}
        />
      ) : null}
    </>
  )
}
