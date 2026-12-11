'use client'
/**
 * La ficha de una tarjeta de producción (19/11/2026), como la de Nextcloud
 * Deck: título, etiquetas, personas, fecha y «hecha», columna, enlaces,
 * descripción con el editor, adjuntos y comentarios. Todo se guarda solo.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  Archive,
  ArrowSquareOut,
  CaretRight,
  Check,
  CheckCircle,
  Circle,
  DotsThree,
  DownloadSimple,
  LinkSimple,
  Paperclip,
  Plus,
  Tag,
  Trash,
  UploadSimple,
  UserPlus,
  X,
} from '@phosphor-icons/react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import FotoPersona, { FotosEquipo } from './FotoPersona'
import { confirmar } from '@/lib/nawar/confirmar'
import { COLORES, haceCuanto, tamano } from '@/lib/nawar/produccion'
import {
  abrirAdjunto,
  borrarAdjunto,
  borrarComentario,
  borrarTarjeta,
  cambiarComentario,
  cambiarTarjeta,
  comentar,
  crearEtiqueta,
  getTarjeta,
  subirAdjunto,
  type CambioTarjeta,
  type Columna,
  type Comentario,
  type Etiqueta,
  type Miembro,
  type TableroResumen,
  type TarjetaCompleta,
} from '@services/produccion/produccion'
import EditorDescripcion from './EditorDescripcion'
import { idsMencionados, mencionEnCurso, ponerMencion, sugerir, trozos, type PersonaMencion } from '@/lib/nawar/mencionesTablero'
import { POPPINS } from '@components/Pages/Equipo/estilo'

/** Etiqueta en tinte suave: fondo del color muy claro y letra del color. */
export function ChipEtiqueta({ e, onQuitar, pequena }: { e: Etiqueta; onQuitar?: () => void; pequena?: boolean }) {
  const color = /^#[0-9a-f]{6}$/i.test(e.color || '') ? e.color : '#4B5563'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap ${pequena ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-[12.5px]'}`}
      style={{ background: `${color}14`, color: oscurecer(color), boxShadow: `inset 0 0 0 1px ${color}26` }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} />
      {e.nombre}
      {onQuitar ? (
        <button onClick={onQuitar} aria-label={`Quitar ${e.nombre}`} className="-mr-0.5 opacity-60 hover:opacity-100">
          <X size={11} weight="bold" />
        </button>
      ) : null}
    </span>
  )
}

/** El color un poco más oscuro, para que la letra se lea sobre su tinte. */
function oscurecer(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.round(v * 0.72)
  const r = f((n >> 16) & 255)
  const g = f((n >> 8) & 255)
  const b = f(n & 255)
  return `rgb(${r}, ${g}, ${b})`
}

function Propiedad({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[12px] font-medium text-[#8A93A3]">{titulo}</p>
      {children}
    </div>
  )
}

function Seccion({ titulo, cuenta, children, accion }: { titulo: string; cuenta?: number; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <section className="pt-7">
      <div className="mb-2.5 flex items-center gap-2">
        <h3 className="text-[14px] font-semibold text-[#0B1020]">{titulo}</h3>
        {cuenta ? <span className="text-[12.5px] font-medium text-[#8A93A3] tabular-nums">{cuenta}</span> : null}
        <span className="flex-1" />
        {accion}
      </div>
      {children}
    </section>
  )
}

/** «drive.google.com» de una dirección, para ponerlo al lado del nombre. */
function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function Menu({ abierto, onCerrar, children, ancho = 260 }: { abierto: boolean; onCerrar: () => void; children: React.ReactNode; ancho?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const f = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onCerrar()
    }
    // Esc cierra el menú, no la ficha (la ficha mira si hay un menú abierto).
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    setTimeout(() => document.addEventListener('mousedown', f), 0)
    window.addEventListener('keydown', k)
    return () => {
      document.removeEventListener('mousedown', f)
      window.removeEventListener('keydown', k)
    }
  }, [abierto, onCerrar])
  if (!abierto) return null
  return (
    <div ref={ref} style={{ width: ancho }} className="absolute z-20 mt-1.5 rounded-xl border border-[#E6E8EE] bg-white p-1.5 max-h-[320px] overflow-y-auto shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)]">
      {children}
    </div>
  )
}

export default function FichaTarjeta({
  orgId,
  token,
  tarjetaId,
  etiquetas,
  columnas,
  tableros,
  miembros,
  yo,
  cursoId,
  onCambio,
  onBorrada,
  onEtiquetaNueva,
  onCerrar,
}: {
  orgId: number
  token: string
  tarjetaId: number
  etiquetas: Etiqueta[]
  columnas: Columna[]
  tableros: TableroResumen[]
  miembros: Miembro[]
  yo: { id: number; admin: boolean }
  cursoId: number
  onCambio: (t: TarjetaCompleta) => void
  onBorrada: (id: number) => void
  onEtiquetaNueva: (e: Etiqueta) => void
  onCerrar: () => void
}) {
  const [t, setT] = useState<TarjetaCompleta | null>(null)
  const [error, setError] = useState('')
  const [titulo, setTitulo] = useState('')
  const [guardando, setGuardando] = useState<'' | 'guardando' | 'guardado' | 'error'>('')
  const [menuEtiquetas, setMenuEtiquetas] = useState(false)
  const [menuPersonas, setMenuPersonas] = useState(false)
  const [menuMas, setMenuMas] = useState(false)
  const [nuevaEtiqueta, setNuevaEtiqueta] = useState('')
  const [enlaceUrl, setEnlaceUrl] = useState('')
  const [enlaceTitulo, setEnlaceTitulo] = useState('')
  const [comentario, setComentario] = useState('')
  const [editando, setEditando] = useState<{ id: number; texto: string } | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  // @menciones (11/12/2026): la lista que sale al escribir @ en el comentario.
  const [sug, setSug] = useState<{ lista: PersonaMencion[]; i: number } | null>(null)
  const cajaComentario = useRef<HTMLTextAreaElement>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const archivoRef = useRef<HTMLInputElement>(null)
  const descripcionPendiente = useRef<string | null>(null)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let vivo = true
    getTarjeta(orgId, tarjetaId, token)
      .then((d) => {
        if (!vivo) return
        setT(d)
        setTitulo(d.titulo)
      })
      .catch((e) => vivo && setError(e?.message || 'No se ha podido abrir la tarjeta'))
    return () => {
      vivo = false
    }
  }, [orgId, tarjetaId, token])

  // Quien solo ve el tablero no guarda nada (ni lo que el editor ajusta al abrir).
  const soloVerRef = useRef(false)
  soloVerRef.current = t?.acceso === 'ver'
  const guardar = useCallback(
    async (d: CambioTarjeta, avisar = false) => {
      if (soloVerRef.current) return null
      setGuardando('guardando')
      try {
        const r = await cambiarTarjeta(orgId, tarjetaId, d, token)
        setT((v) => (v ? { ...r, comentarios: v.comentarios, acceso: v.acceso, personas: v.personas } : r))
        onCambio(r)
        setGuardando('guardado')
        if (avisar) toast.success('Guardado')
        return r
      } catch (e: any) {
        setGuardando('error')
        toast.error(e?.message || 'No se ha podido guardar')
        return null
      }
    },
    [orgId, tarjetaId, token, onCambio]
  )

  const guardarDescripcion = useCallback(async () => {
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = null
    const d = descripcionPendiente.current
    if (d === null) return
    descripcionPendiente.current = null
    await guardar({ descripcion: d })
  }, [guardar])

  const alEscribir = useCallback(
    (json: string) => {
      if (soloVerRef.current) return
      descripcionPendiente.current = json
      setGuardando('guardando')
      if (temporizador.current) clearTimeout(temporizador.current)
      temporizador.current = setTimeout(guardarDescripcion, 900)
    },
    [guardarDescripcion]
  )

  const cerrar = useCallback(async () => {
    await guardarDescripcion()
    if (t && titulo.trim() && titulo.trim() !== t.titulo) await guardar({ titulo: titulo.trim() })
    onCerrar()
  }, [guardarDescripcion, t, titulo, guardar, onCerrar])

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !menuEtiquetas && !menuPersonas && !menuMas) cerrar()
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [cerrar, menuEtiquetas, menuPersonas, menuMas])

  // Avisar si se cierra la pestaña con texto sin guardar.
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => {
      if (descripcionPendiente.current !== null) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', f)
    return () => window.removeEventListener('beforeunload', f)
  }, [])

  const porId = useMemo(() => new Map(etiquetas.map((e) => [e.id, e])), [etiquetas])
  const suyasEtiquetas = (t?.etiquetas || []).map((i) => porId.get(i)).filter(Boolean) as Etiqueta[]
  const fecha = (t?.vence || '').slice(0, 10)
  const hora = (t?.vence || '').slice(11, 16)
  const mismoCurso = tableros.filter((b) => b.curso_id === cursoId && !b.archivado)

  async function toggleEtiqueta(id: number) {
    if (!t) return
    const ya = t.etiquetas.includes(id)
    await guardar({ etiquetas: ya ? t.etiquetas.filter((x) => x !== id) : [...t.etiquetas, id] })
  }

  async function nueva() {
    const n = nuevaEtiqueta.trim()
    if (!n || !t) return
    try {
      const e = await crearEtiqueta(orgId, cursoId, { nombre: n, color: COLORES[etiquetas.length % COLORES.length] }, token)
      onEtiquetaNueva(e)
      setNuevaEtiqueta('')
      if (!t.etiquetas.includes(e.id)) await guardar({ etiquetas: [...t.etiquetas, e.id] })
    } catch (err: any) {
      toast.error(err?.message || 'No se ha podido crear la etiqueta')
    }
  }

  async function togglePersona(m: { id: number; nombre: string }) {
    if (!t) return
    const ya = t.asignados.some((a) => (a.id ? a.id === m.id : a.nombre === m.nombre))
    const lista = ya ? t.asignados.filter((a) => (a.id ? a.id !== m.id : a.nombre !== m.nombre)) : [...t.asignados, m]
    await guardar({ asignados: lista })
  }

  async function ponerFecha(dia: string, h: string) {
    await guardar({ vence: dia ? (h ? `${dia}T${h}` : dia) : '' })
  }

  async function anadirEnlace() {
    if (!t || !enlaceUrl.trim()) return
    const r = await guardar({ enlaces: [...t.enlaces, { titulo: enlaceTitulo.trim(), url: enlaceUrl.trim() }] })
    if (r) {
      if (r.enlaces.length === t.enlaces.length) toast.error('Esa dirección no vale (tiene que ser una web: https://…)')
      setEnlaceUrl('')
      setEnlaceTitulo('')
    }
  }

  async function subir(archivos: FileList | File[] | null) {
    if (!archivos || !t) return
    const lista = Array.from(archivos)
    if (!lista.length) return
    setSubiendo(true)
    for (const a of lista) {
      try {
        const r = await subirAdjunto(orgId, t.id, a, token)
        setT((v) => (v ? { ...r, comentarios: v.comentarios, acceso: v.acceso, personas: v.personas } : r))
        onCambio(r)
      } catch (e: any) {
        toast.error(`${a.name}: ${e?.message || 'no se ha podido subir'}`)
      }
    }
    setSubiendo(false)
    if (archivoRef.current) archivoRef.current.value = ''
  }

  async function abrir(id: string) {
    if (!t) return
    const url = await abrirAdjunto(orgId, t.id, id, token)
    if (!url) return toast.error('No se ha podido abrir')
    window.open(url, '_blank', 'noopener')
  }

  async function bajar(id: string, nombre: string) {
    if (!t) return
    const url = await abrirAdjunto(orgId, t.id, id, token)
    if (!url) return toast.error('No se ha podido bajar')
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    a.click()
  }

  async function quitarAdjunto(id: string, nombre: string) {
    if (!t || !(await confirmar(`¿Quitar «${nombre}»? Se borra el archivo.`, { boton: 'Quitar', peligro: true }))) return
    try {
      const r = await borrarAdjunto(orgId, t.id, id, token)
      setT((v) => (v ? { ...r, comentarios: v.comentarios, acceso: v.acceso, personas: v.personas } : r))
      onCambio(r)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido quitar')
    }
  }

  async function enviarComentario() {
    if (!t || !comentario.trim()) return
    try {
      const c = await comentar(orgId, t.id, comentario.trim(), token, idsMencionados(comentario, mencionables))
      const r: TarjetaCompleta = { ...t, comentarios: [...(t.comentarios || []), c], n_comentarios: t.n_comentarios + 1 }
      setT(r)
      onCambio(r)
      setComentario('')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido comentar')
    }
  }

  async function guardarEdicion() {
    if (!t || !editando) return
    try {
      const c = await cambiarComentario(orgId, editando.id, editando.texto, token, idsMencionados(editando.texto, mencionables))
      setT({ ...t, comentarios: (t.comentarios || []).map((x) => (x.id === c.id ? c : x)) })
      setEditando(null)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido cambiar')
    }
  }

  async function quitarComentario(c: Comentario) {
    if (!t || !(await confirmar('¿Borrar este comentario?', { boton: 'Borrar', peligro: true }))) return
    try {
      await borrarComentario(orgId, c.id, token)
      const r: TarjetaCompleta = { ...t, comentarios: (t.comentarios || []).filter((x) => x.id !== c.id), n_comentarios: Math.max(0, t.n_comentarios - 1) }
      setT(r)
      onCambio(r)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido borrar')
    }
  }

  async function borrar() {
    if (!t) return
    if (!(await confirmar(`¿Borrar «${t.titulo}»? Se borran también sus adjuntos y comentarios. No se puede deshacer.`, { boton: 'Borrar', peligro: true }))) return
    try {
      await borrarTarjeta(orgId, t.id, token)
      onBorrada(t.id)
      onCerrar()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido borrar')
    }
  }

  const puedeBorrar = !!t && (yo.admin || t.creado_por_id === yo.id)
  const BTN = 'inline-flex items-center gap-1.5 h-7 px-2 rounded-md text-[12.5px] font-medium text-[#8A93A3] hover:text-[#0B1020]'
  const CAMPO_F = 'h-9 rounded-lg border border-[#E6E8EE] bg-white px-2.5 text-[13.5px] text-[#0B1020] outline-none focus:border-[#0b2da0]/50 focus:ring-[3px] focus:ring-[#0b2da0]/8'
  const SELECT = `w-full ${CAMPO_F}`
  const miTablero = tableros.find((b) => b.id === t?.tablero_id)
  const miColumna = columnas.find((c) => c.id === t?.columna_id)
  const yoNombre = miembros.find((m) => m.id === yo.id)?.nombre || 'Yo'
  // Compartir (11/12/2026): quien solo puede ver, ve y comenta, sin cambiar nada.
  const soloVer = t?.acceso === 'ver'
  const gente: Miembro[] = useMemo(() => {
    const m = new Map<number, Miembro>()
    for (const x of miembros) m.set(x.id, x)
    for (const x of t?.personas || []) if (!m.has(x.id)) m.set(x.id, { id: x.id, nombre: x.nombre, rol: x.rol, avatar: x.avatar })
    return Array.from(m.values())
  }, [miembros, t?.personas])
  const mencionables: PersonaMencion[] = useMemo(() => (t?.personas?.length ? t.personas : miembros).map((p) => ({ id: p.id, nombre: p.nombre })), [t?.personas, miembros])
  const nombrePorId = useMemo(() => new Map(gente.map((g) => [g.id, g.nombre])), [gente])

  function alEscribirComentario(valor: string, cursor: number) {
    setComentario(valor)
    const q = mencionEnCurso(valor.slice(0, cursor))
    if (q === null) return setSug(null)
    const lista = sugerir(q, mencionables, yo.id)
    setSug(lista.length ? { lista, i: 0 } : null)
  }

  function elegirMencion(p: PersonaMencion) {
    const caja = cajaComentario.current
    const cursor = caja ? caja.selectionStart : comentario.length
    const r = ponerMencion(comentario, cursor, p.nombre)
    setComentario(r.texto)
    setSug(null)
    requestAnimationFrame(() => {
      if (!caja) return
      caja.focus()
      caja.setSelectionRange(r.cursor, r.cursor)
    })
  }

  function textoConMenciones(c: Comentario) {
    const nombres = (c.menciones || []).map((i) => nombrePorId.get(i) || '').filter(Boolean)
    return trozos(c.texto, nombres).map((x, i) =>
      x.mencion ? (
        <span key={i} className="font-semibold text-[#0b2da0]">
          {x.texto}
        </span>
      ) : (
        <React.Fragment key={i}>{x.texto}</React.Fragment>
      )
    )
  }

  return (
    <FotosEquipo.Provider value={gente}>
    <EnElCuerpo>
      <div className="fixed inset-0 z-[1000] flex items-stretch sm:items-center justify-center sm:p-6" role="dialog" aria-modal="true">
        <button aria-label="Cerrar" onClick={cerrar} className="absolute inset-0 bg-[#0B1020]/45" />
        <div className="relative w-full sm:max-w-[1040px] h-full sm:h-[90vh] bg-white sm:rounded-2xl flex flex-col overflow-hidden shadow-[0_24px_64px_-16px_rgba(15,23,42,0.35)]">
          {!t ? (
            <div className="p-8 text-[14px] text-[#8A93A3]">{error || 'Abriendo la tarjeta…'}</div>
          ) : (
            <>
              {/* Barra de arriba: dónde está y las opciones */}
              <div className="shrink-0 h-14 flex items-center gap-2 px-4 sm:px-6 border-b border-[#EEF0F4]">
                <div className="flex-1 min-w-0 flex items-center gap-2 text-[13px] text-[#8A93A3]">
                  {miTablero ? <span className="w-2 h-2 rounded-full shrink-0" style={{ background: miTablero.color }} /> : null}
                  <span className="truncate text-[#4B5565] font-medium">{miTablero?.titulo || 'Tablero'}</span>
                  {miColumna ? (
                    <>
                      <CaretRight size={11} className="shrink-0 text-[#C3C8D3]" />
                      <span className="truncate">{miColumna.titulo}</span>
                    </>
                  ) : null}
                  {t.archivada ? <span className="shrink-0 ml-1 text-[12px] font-semibold text-[#8A6A2A]">Archivada</span> : null}
                </div>
                <span className={`hidden sm:inline text-[12px] ${guardando === 'error' ? 'text-[#B42318]' : 'text-[#A0A7B5]'}`}>
                  {guardando === 'guardando' ? 'Guardando…' : guardando === 'guardado' ? 'Guardado' : guardando === 'error' ? 'No se ha guardado' : ''}
                </span>
                <div className={`relative shrink-0 ${soloVer ? 'hidden' : ''}`}>
                  <button onClick={() => setMenuMas((v) => !v)} aria-label="Más" className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4B5565] hover:text-[#0B1020]">
                    <DotsThree size={20} weight="bold" />
                  </button>
                  <div className="absolute right-0 top-8 w-[240px]">
                    <Menu abierto={menuMas} onCerrar={() => setMenuMas(false)} ancho={240}>
                      <button
                        onClick={() => {
                          setMenuMas(false)
                          guardar({ archivada: !t.archivada }, true)
                        }}
                        className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-left text-[#4B5565] hover:text-[#0B1020]"
                      >
                        <Archive size={16} /> {t.archivada ? 'Sacar del archivo' : 'Archivar la tarjeta'}
                      </button>
                      {mismoCurso.length > 1 ? (
                        <div className="px-2.5 py-2">
                          <p className="text-[12px] font-medium text-[#8A93A3]">Mover a otro tablero</p>
                          <select
                            value={t.tablero_id}
                            onChange={async (e) => {
                              setMenuMas(false)
                              const r = await guardar({ tablero_id: Number(e.target.value) }, true)
                              if (r) onCerrar()
                            }}
                            className="mt-1.5 w-full h-8 rounded-lg border border-[#E6E8EE] px-2 text-[13px]"
                          >
                            {tableros
                              .filter((b) => !b.archivado)
                              .map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.titulo}
                                </option>
                              ))}
                          </select>
                        </div>
                      ) : null}
                      {puedeBorrar ? (
                        <>
                          <div className="my-1 h-px bg-[#EEF0F4]" />
                          <button
                            onClick={() => {
                              setMenuMas(false)
                              borrar()
                            }}
                            className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-left text-[#B42318] hover:text-[#7A1A12]"
                          >
                            <Trash size={16} /> Borrar la tarjeta
                          </button>
                        </>
                      ) : null}
                    </Menu>
                  </div>
                </div>
                <button onClick={cerrar} aria-label="Cerrar" className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4B5565] hover:text-[#0B1020]">
                  <X size={18} />
                </button>
              </div>

              {soloVer ? (
                <div className="shrink-0 px-4 sm:px-6 py-2 border-b border-[#EEF0F4] bg-[#F7F8FA] text-[12.5px] text-[#4B5565]">
                  Este tablero lo puedes ver y comentar, pero no cambiar.
                </div>
              ) : null}
              <div className="flex-1 overflow-y-auto" style={{ ['--editor-barra-top' as any]: '0px' }}>
                <div className="min-h-full grid md:grid-cols-[minmax(0,1fr)_288px] md:grid-rows-[auto_1fr]">
                  {/* Título */}
                  <div className="md:col-start-1 md:row-start-1 px-5 sm:px-8 pt-6">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => guardar({ hecha: !t.hecha_at })}
                        disabled={soloVer}
                        title={t.hecha_at ? 'Hecha · pulsa para deshacer' : 'Marcar como hecha'}
                        className={`mt-1 shrink-0 ${t.hecha_at ? 'text-[#16A34A]' : 'text-[#C3C8D3] hover:text-[#16A34A]'}`}
                      >
                        {t.hecha_at ? <CheckCircle size={26} weight="fill" /> : <Circle size={26} />}
                      </button>
                      <textarea
                        readOnly={soloVer}
                        value={titulo}
                        onChange={(e) => setTitulo(e.target.value)}
                        onBlur={() => titulo.trim() && titulo.trim() !== t.titulo && guardar({ titulo: titulo.trim() })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            ;(e.target as HTMLTextAreaElement).blur()
                          }
                        }}
                        rows={1}
                        data-no-crecer
                        className={`flex-1 min-w-0 resize-none bg-transparent text-[22px] sm:text-[24px] font-semibold leading-tight text-[#0B1020] outline-none rounded-md px-1 -mx-1 focus:ring-[3px] focus:ring-[#0b2da0]/10 ${
                          t.hecha_at ? 'text-[#8A93A3] line-through decoration-[#8A93A3]/50' : ''
                        }`}
                        style={{ ...POPPINS, fieldSizing: 'content' } as React.CSSProperties}
                      />
                    </div>
                    <p className="mt-1.5 pl-[38px] text-[12.5px] text-[#A0A7B5]">
                      Creada {haceCuanto(t.created_at)}
                      {t.creado_por ? ` por ${t.creado_por}` : ''} · Modificada {haceCuanto(t.updated_at)}
                      {t.actualizado_por ? ` por ${t.actualizado_por}` : ''}
                    </p>
                  </div>

                  {/* Propiedades (a la derecha; en el móvil, debajo del título) */}
                  <aside inert={soloVer} className={`${soloVer ? 'opacity-70' : ''} md:col-start-2 md:row-start-1 md:row-span-2 md:border-l border-[#EEF0F4] md:bg-[#FAFBFC] px-5 sm:px-8 md:px-5 pt-6 pb-2 md:pb-8 space-y-5`}>
                    <Propiedad titulo="Columna">
                      <select value={t.columna_id} onChange={(e) => guardar({ columna_id: Number(e.target.value) })} className={SELECT}>
                        {columnas.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.titulo}
                          </option>
                        ))}
                      </select>
                    </Propiedad>

                    <Propiedad titulo="Estado">
                      <button
                        onClick={() => guardar({ hecha: !t.hecha_at })}
                        className={`w-full h-9 inline-flex items-center gap-2 rounded-lg border px-2.5 text-[13.5px] font-medium ${
                          t.hecha_at ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]' : 'border-[#E6E8EE] bg-white text-[#4B5565] hover:text-[#0B1020] hover:border-[#C9CFDB]'
                        }`}
                      >
                        {t.hecha_at ? <CheckCircle size={17} weight="fill" /> : <Circle size={17} />}
                        {t.hecha_at ? `Hecha ${haceCuanto(t.hecha_at)}` : 'Marcar como hecha'}
                      </button>
                    </Propiedad>

                    <Propiedad titulo="Para cuándo">
                      <div className="flex gap-1.5">
                        <input type="date" value={fecha} onChange={(e) => ponerFecha(e.target.value, hora)} className={`${CAMPO_F} flex-1 min-w-0`} />
                        {fecha ? <input type="time" value={hora} onChange={(e) => ponerFecha(fecha, e.target.value)} className={`${CAMPO_F} w-[96px] shrink-0`} /> : null}
                      </div>
                      {fecha ? (
                        <button onClick={() => ponerFecha('', '')} className="mt-1 text-[12px] text-[#8A93A3] hover:text-[#0B1020]">
                          Quitar la fecha
                        </button>
                      ) : null}
                    </Propiedad>

                    <Propiedad titulo="Personas">
                      <div className="space-y-1.5">
                        {t.asignados.map((a) => (
                          <div key={`${a.id}-${a.nombre}`} className="group flex items-center gap-2 text-[13.5px] text-[#0B1020]">
                            <FotoPersona id={a.id} nombre={a.nombre} size={24} />
                            <span className="flex-1 min-w-0 truncate">
                              {a.nombre}
                              {!a.id ? <span className="ml-1 text-[11px] text-[#A0A7B5]">(Nextcloud)</span> : null}
                            </span>
                            <button onClick={() => togglePersona(a)} aria-label={`Quitar a ${a.nombre}`} className="opacity-0 group-hover:opacity-100 text-[#A0A7B5] hover:text-[#B42318]">
                              <X size={13} weight="bold" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="relative">
                        <button onClick={() => setMenuPersonas((v) => !v)} className={`${BTN} -ml-2 ${t.asignados.length ? 'mt-1' : ''}`}>
                          <UserPlus size={15} /> Asignar
                        </button>
                        <Menu abierto={menuPersonas} onCerrar={() => setMenuPersonas(false)} ancho={248}>
                          {gente.map((m) => {
                            const ya = t.asignados.some((a) => a.id === m.id)
                            return (
                              <button key={m.id} onClick={() => togglePersona({ id: m.id, nombre: m.nombre })} className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[#4B5565] hover:text-[#0B1020]">
                                <FotoPersona id={m.id} nombre={m.nombre} size={24} />
                                <span className="flex-1 min-w-0 truncate text-[13.5px]">{m.nombre}</span>
                                <span className="text-[11.5px] text-[#A0A7B5]">{m.rol}</span>
                                {ya ? <Check size={15} weight="bold" className="text-[#0b2da0]" /> : null}
                              </button>
                            )
                          })}
                        </Menu>
                      </div>
                    </Propiedad>

                    <Propiedad titulo="Etiquetas">
                      {suyasEtiquetas.length ? (
                        <div className="flex flex-wrap gap-1.5">
                          {suyasEtiquetas.map((e) => (
                            <ChipEtiqueta key={e.id} e={e} onQuitar={() => toggleEtiqueta(e.id)} />
                          ))}
                        </div>
                      ) : null}
                      <div className="relative">
                        <button onClick={() => setMenuEtiquetas((v) => !v)} className={`${BTN} -ml-2 ${suyasEtiquetas.length ? 'mt-1' : ''}`}>
                          <Tag size={15} /> Añadir etiqueta
                        </button>
                        <Menu abierto={menuEtiquetas} onCerrar={() => setMenuEtiquetas(false)} ancho={248}>
                          {etiquetas.map((e) => (
                            <button key={e.id} onClick={() => toggleEtiqueta(e.id)} className="w-full flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left">
                              <span className={`w-4 h-4 rounded border flex items-center justify-center ${t.etiquetas.includes(e.id) ? 'bg-[#0b2da0] border-[#0b2da0]' : 'border-[#C9CFDB]'}`}>
                                {t.etiquetas.includes(e.id) ? <Check size={11} weight="bold" className="text-white" /> : null}
                              </span>
                              <ChipEtiqueta e={e} pequena />
                            </button>
                          ))}
                          <div className="mt-1 pt-1.5 border-t border-[#EEF0F4] flex gap-1">
                            <input
                              value={nuevaEtiqueta}
                              onChange={(e) => setNuevaEtiqueta(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && nueva()}
                              placeholder="Etiqueta nueva…"
                              className="flex-1 min-w-0 h-8 rounded-lg border border-[#E6E8EE] px-2 text-[13px] outline-none focus:border-[#0b2da0]/50"
                            />
                            <button onClick={nueva} className="h-8 px-2.5 rounded-lg bg-[#0b2da0] text-white text-[12.5px] font-semibold">
                              Crear
                            </button>
                          </div>
                        </Menu>
                      </div>
                    </Propiedad>
                  </aside>

                  {/* Lo de dentro: descripción, enlaces, archivos y comentarios */}
                  <div className="md:col-start-1 md:row-start-2 px-5 sm:px-8 pb-10 min-w-0">
                    <Seccion titulo="Descripción">
                      <div className="rounded-xl border border-[#EEF0F4] px-1">
                        <EditorDescripcion id={t.id} inicial={t.descripcion} onCambio={alEscribir} soloLeer={soloVer} />
                      </div>
                    </Seccion>

                    <Seccion titulo="Enlaces" cuenta={t.enlaces.length}>
                      {t.enlaces.length ? (
                        <div className="mb-2 rounded-xl border border-[#E6E8EE] divide-y divide-[#EEF0F4]">
                          {t.enlaces.map((e) => (
                            <div key={e.id} className="group flex items-center gap-2.5 px-3 py-2.5">
                              <LinkSimple size={16} className="shrink-0 text-[#8A93A3]" />
                              <a href={e.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate text-[13.5px] font-medium text-[#0B1020] hover:text-[#0b2da0]">
                                {e.titulo || e.url}
                                {e.titulo ? <span className="ml-2 font-normal text-[#A0A7B5]">{dominio(e.url)}</span> : null}
                              </a>
                              <ArrowSquareOut size={14} className="shrink-0 text-[#A0A7B5]" />
                              <button
                                onClick={() => guardar({ enlaces: t.enlaces.filter((x) => x.id !== e.id) })}
                                aria-label="Quitar el enlace"
                                hidden={soloVer}
                                className="shrink-0 opacity-0 group-hover:opacity-100 text-[#A0A7B5] hover:text-[#B42318]"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : null}
                      <div className={`flex flex-col sm:flex-row gap-1.5 ${soloVer ? 'hidden' : ''}`}>
                        <input
                          value={enlaceUrl}
                          onChange={(e) => setEnlaceUrl(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && anadirEnlace()}
                          placeholder="Pega un enlace: Drive, Bunny, Canva…"
                          className="flex-1 min-w-0 h-9 rounded-lg bg-[#F4F5F8] border border-transparent px-3 text-[13.5px] placeholder:text-[#A0A7B5] outline-none focus:bg-white focus:border-[#0b2da0]/50"
                        />
                        <input
                          value={enlaceTitulo}
                          onChange={(e) => setEnlaceTitulo(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && anadirEnlace()}
                          placeholder="Nombre (opcional)"
                          className="sm:w-[170px] h-9 rounded-lg bg-[#F4F5F8] border border-transparent px-3 text-[13.5px] placeholder:text-[#A0A7B5] outline-none focus:bg-white focus:border-[#0b2da0]/50"
                        />
                        {enlaceUrl.trim() ? (
                          <button onClick={anadirEnlace} className="h-9 px-3.5 rounded-lg bg-[#0b2da0] text-white text-[13px] font-semibold">
                            Añadir
                          </button>
                        ) : null}
                      </div>
                    </Seccion>

                    <Seccion
                      titulo="Archivos"
                      cuenta={t.adjuntos.length}
                      accion={
                        soloVer ? null : <button onClick={() => archivoRef.current?.click()} disabled={subiendo} className={BTN}>
                          <UploadSimple size={15} /> {subiendo ? 'Subiendo…' : 'Subir'}
                        </button>
                      }
                    >
                      <div
                        onDragOver={(e) => {
                          e.preventDefault()
                          setArrastrando(true)
                        }}
                        onDragLeave={() => setArrastrando(false)}
                        onDrop={(e) => {
                          e.preventDefault()
                          setArrastrando(false)
                          subir(e.dataTransfer.files)
                        }}
                      >
                        {t.adjuntos.length ? (
                          <div className={`rounded-xl border divide-y divide-[#EEF0F4] ${arrastrando ? 'border-[#0b2da0] bg-[#F5F7FE]' : 'border-[#E6E8EE]'}`}>
                            {t.adjuntos.map((a) => (
                              <div key={a.id} className="group flex items-center gap-3 px-3 py-2.5">
                                <span className="w-9 h-9 shrink-0 rounded-lg border border-[#E6E8EE] flex items-center justify-center text-[10px] font-bold uppercase text-[#4B5565]">{(a.ext || '').replace('.', '').slice(0, 4)}</span>
                                <div className="flex-1 min-w-0">
                                  <button onClick={() => abrir(a.id)} className="block max-w-full truncate text-left text-[13.5px] font-medium text-[#0B1020] hover:text-[#0b2da0]">
                                    {a.nombre}
                                  </button>
                                  <p className="text-[12px] text-[#A0A7B5]">
                                    {tamano(a.tamano)} · {a.por ? `${a.por}, ` : ''}
                                    {haceCuanto(a.subido)}
                                  </p>
                                </div>
                                <button onClick={() => bajar(a.id, a.nombre)} aria-label="Bajar" className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8A93A3] hover:text-[#0B1020]">
                                  <DownloadSimple size={17} />
                                </button>
                                <button hidden={soloVer} onClick={() => quitarAdjunto(a.id, a.nombre)} aria-label="Quitar" className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A0A7B5] opacity-0 group-hover:opacity-100 hover:text-[#B42318]">
                                  <Trash size={16} />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : soloVer ? (
                          <p className="text-[13px] text-[#A0A7B5]">Sin archivos.</p>
                        ) : (
                          <button
                            onClick={() => archivoRef.current?.click()}
                            className={`w-full rounded-xl border border-dashed px-4 py-5 text-center text-[13px] ${arrastrando ? 'border-[#0b2da0] bg-[#F5F7FE] text-[#0b2da0]' : 'border-[#D5D9E2] text-[#8A93A3] hover:text-[#0B1020] hover:border-[#B7BDCB]'}`}
                          >
                            <Paperclip size={18} className="mx-auto mb-1" />
                            Arrastra aquí PDF, presentaciones o audio, o pulsa para elegir. Hasta 50 MB cada uno; los vídeos grandes, mejor como enlace.
                          </button>
                        )}
                      </div>
                      <input ref={archivoRef} type="file" multiple hidden onChange={(e) => subir(e.target.files)} />
                    </Seccion>

                    <Seccion titulo="Comentarios" cuenta={t.n_comentarios}>
                      <div className="space-y-5">
                        {(t.comentarios || []).map((c) => (
                          <div key={c.id} className="group flex gap-3">
                            <FotoPersona id={c.user_id} nombre={c.autor} size={30} />
                            <div className="flex-1 min-w-0">
                              <p className="text-[13px]">
                                <span className="font-semibold text-[#0B1020]">{c.autor}</span>
                                <span className="text-[#A0A7B5]">
                                  {' '}
                                  · {haceCuanto(c.created_at)}
                                  {c.editado_at ? ' · editado' : ''}
                                </span>
                                {editando?.id !== c.id ? (
                                  <span className="ml-2 inline-flex gap-2.5 opacity-0 group-hover:opacity-100 text-[12px]">
                                    {c.user_id === yo.id ? (
                                      <button onClick={() => setEditando({ id: c.id, texto: c.texto })} className="text-[#8A93A3] hover:text-[#0B1020]">
                                        Editar
                                      </button>
                                    ) : null}
                                    {c.user_id === yo.id || yo.admin ? (
                                      <button onClick={() => quitarComentario(c)} className="text-[#8A93A3] hover:text-[#B42318]">
                                        Borrar
                                      </button>
                                    ) : null}
                                  </span>
                                ) : null}
                              </p>
                              {editando?.id === c.id ? (
                                <div className="mt-1.5">
                                  <textarea
                                    value={editando.texto}
                                    onChange={(e) => setEditando({ id: c.id, texto: e.target.value })}
                                    rows={3}
                                    className="w-full rounded-lg border border-[#E6E8EE] px-3 py-2 text-[14px] outline-none focus:border-[#0b2da0]/50"
                                  />
                                  <div className="mt-1 flex gap-2">
                                    <button onClick={guardarEdicion} className="h-8 px-3 rounded-lg bg-[#0b2da0] text-white text-[12.5px] font-semibold">
                                      Guardar
                                    </button>
                                    <button onClick={() => setEditando(null)} className="h-8 px-3 text-[12.5px] text-[#8A93A3] hover:text-[#0B1020]">
                                      Cancelar
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[#1F2533]">{textoConMenciones(c)}</p>
                              )}
                            </div>
                          </div>
                        ))}
                        <div className="flex gap-3">
                          <FotoPersona id={yo.id} nombre={yoNombre} size={30} />
                          <div className="relative flex-1 min-w-0 rounded-xl border border-[#E6E8EE] focus-within:border-[#0b2da0]/50 focus-within:ring-[3px] focus-within:ring-[#0b2da0]/8">
                            {sug ? (
                              <div className="absolute left-2 bottom-full mb-1.5 z-30 w-[260px] rounded-xl border border-[#E6E8EE] bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)]">
                                <p className="px-2 pt-0.5 pb-1 text-[11.5px] font-medium text-[#8A93A3]">Mencionar · le llega un aviso</p>
                                {sug.lista.map((p, i) => (
                                  <button
                                    key={p.id}
                                    onMouseDown={(e) => {
                                      e.preventDefault()
                                      elegirMencion(p)
                                    }}
                                    className={`w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13.5px] ${i === sug.i ? 'bg-[#F1F4FB] text-[#0B1020]' : 'text-[#4B5565]'}`}
                                  >
                                    <FotoPersona id={p.id} nombre={p.nombre} size={22} />
                                    <span className="truncate">{p.nombre}</span>
                                  </button>
                                ))}
                              </div>
                            ) : null}
                            <textarea
                              ref={cajaComentario}
                              value={comentario}
                              onChange={(e) => alEscribirComentario(e.target.value, e.target.selectionStart)}
                              onBlur={() => setTimeout(() => setSug(null), 150)}
                              onKeyDown={(e) => {
                                if (sug) {
                                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                    e.preventDefault()
                                    const n = sug.lista.length
                                    setSug({ ...sug, i: (sug.i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n })
                                    return
                                  }
                                  if (e.key === 'Enter' || e.key === 'Tab') {
                                    e.preventDefault()
                                    elegirMencion(sug.lista[sug.i])
                                    return
                                  }
                                  if (e.key === 'Escape') {
                                    e.preventDefault()
                                    setSug(null)
                                    return
                                  }
                                }
                                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) enviarComentario()
                              }}
                              rows={2}
                              placeholder={(t.comentarios || []).length ? 'Escribe un comentario… Con @ avisas a alguien' : 'Escribe un comentario: con @nombre le llega un aviso a esa persona.'}
                              className="block w-full resize-none rounded-xl px-3 pt-2.5 text-[14px] text-[#0B1020] placeholder:text-[#A0A7B5] outline-none"
                            />
                            <div className="flex items-center justify-end gap-2 px-2 pb-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const caja = cajaComentario.current
                                  const cur = caja ? caja.selectionStart : comentario.length
                                  const antes = comentario.slice(0, cur)
                                  const sep = antes && !/\s$/.test(antes) ? ' ' : ''
                                  const nuevo = `${antes}${sep}@${comentario.slice(cur)}`
                                  alEscribirComentario(nuevo, cur + sep.length + 1)
                                  requestAnimationFrame(() => {
                                    caja?.focus()
                                    caja?.setSelectionRange(cur + sep.length + 1, cur + sep.length + 1)
                                  })
                                }}
                                title="Mencionar a alguien"
                                className="mr-auto h-8 px-2 rounded-lg text-[14px] font-semibold text-[#8A93A3] hover:text-[#0b2da0]"
                              >
                                @
                              </button>
                              <span className="hidden sm:inline text-[11.5px] text-[#A0A7B5]">Ctrl + Intro</span>
                              <button onClick={enviarComentario} disabled={!comentario.trim()} className="h-8 px-3.5 rounded-lg bg-[#0b2da0] text-white text-[12.5px] font-semibold disabled:opacity-30">
                                Comentar
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Seccion>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </EnElCuerpo>
    </FotosEquipo.Provider>
  )
}
