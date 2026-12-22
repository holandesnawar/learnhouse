'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Plus, X, Loader2, CheckCircle2, Clock, Pencil, Trash2, MessageCircleQuestion, Search, Flag,
} from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { getOrgLogoMediaDirectory } from '@services/media/media'
import {
  CONSULTA_CATEGORIES, CATEGORY_BY_ID, listConsultas, getConsulta, createConsulta,
  updateMyConsulta, deleteMyConsulta, deleteConsultaAsAdmin, isMyConsulta, htmlToText,
  catClasses, TEAM_LOGO,
  type Consulta, type StatusFilter,
} from '@/lib/consultas/consultas'
import { avisarConsultaNueva } from '@services/consultas/aviso'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { confirmar } from '@lib/nawar/confirmar'
import { cerrarConCuidado, fondoConCuidado } from '@/lib/nawar/cerrarConCuidado'
import { borrarBorrador, claveBorrador, guardarBorrador, leerBorrador } from '@/lib/nawar/borradores'
import toast from 'react-hot-toast'
import HiloConsulta from './HiloConsulta'
import { useModeracion } from '@components/Objects/Moderacion/useModeracion'
import { consultasOcultas } from '@services/moderacion/moderacion'
import { UnaSolicitud } from '@components/Pages/Soporte/SoportePage'
import { crearSolicitud, getMisSolicitudes, marcarVista, type Solicitud } from '@services/soporte/soporte'
import { Lock } from 'lucide-react'
import { useEsApp } from '@/lib/nawar/app'

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return ''
  }
}

const STATUS_PILLS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendientes' },
  { id: 'resolved', label: 'Resueltas' },
]

interface FormState {
  open: boolean
  editingId: string | null
  category: string
  title: string
  content: string
  name: string
  email: string
  /** «No quiero que mi duda se comparta» (14/12/2026): va como consulta privada. */
  privada: boolean
}

const EMPTY_FORM: FormState = {
  open: false, editingId: null, category: '', title: '', content: '', name: '', email: '', privada: false,
}

interface ConsultasBoardProps {
  /** Pre-fill the search box and pre-filter the feed on mount. */
  initialQuery?: string
  /** UUID of a consulta to open in the detail modal on mount. */
  initialOpenId?: string
  /** Open the "Nueva consulta" modal on mount (used by ?new=1 deep-link). */
  startNew?: boolean
}

export default function ConsultasBoard({
  initialQuery = '',
  initialOpenId = '',
  startNew = false,
}: ConsultasBoardProps = {}) {
  // Read the deep-link params CLIENT-SIDE from the real browser URL. The server
  // `searchParams` prop can arrive empty because the tenancy middleware rewrites
  // /consultas internally and drops the query string — but the browser URL still
  // carries ?id=/?q=/?new=, and useSearchParams reads that. Props are kept as a
  // fallback.
  const searchParams = useSearchParams()
  const effOpenId = initialOpenId || searchParams.get('id') || ''
  const effQuery = initialQuery || searchParams.get('q') || ''
  const effStartNew = startNew || searchParams.get('new') === '1'

  const session = useLHSession() as any
  const user = session?.data?.user
  const org = useOrg() as any
  const accessToken = session?.data?.tokens?.access_token
  // Solo el equipo puede borrar consultas ajenas — y de ese equipo, no el
  // profe: borrar lo que ha escrito otra persona es moderación, y su rol deja
  // fuera a propósito los permisos sobre la escuela.
  //
  // Se pregunta por el MISMO permiso que exige el backend (`rbac_check …
  // "update"` sobre la organización) y no por "entra al panel". No son lo
  // mismo: ni el profe (5) ni el moderador (2) lo tienen, así que preguntando
  // por el panel el moderador seguiría viendo un botón que da 403.
  const { rights } = useAdminStatus()
  const canModerate = rights?.organizations?.action_update === true
  // Hardcoded Nawar avatar for the team reply, so the answer always carries
  // the brand mark regardless of whatever org logo is currently uploaded.
  const teamLogo = TEAM_LOGO
  const sessionName = useMemo(
    () => [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || user?.username || '',
    [user?.first_name, user?.last_name, user?.username]
  )
  const sessionEmail = user?.email || ''

  const [consultas, setConsultas] = useState<Consulta[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<StatusFilter>('all')
  const enApp = useEsApp()
  const [category, setCategory] = useState<string>('')
  const [query, setQuery] = useState<string>(effQuery)

  const [selected, setSelected] = useState<Consulta | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  // Lo escrito en una consulta nueva se recuerda hasta publicarla.
  const claveTitulo = claveBorrador('consulta-titulo', user?.id)
  const claveTexto = claveBorrador('consulta', user?.id)
  const [formInicial, setFormInicial] = useState({ title: '', content: '' })
  const formConAlgo =
    (!!form.title.trim() || !!form.content.trim()) && (form.title !== formInicial.title || form.content !== formInicial.content)
  useEffect(() => {
    if (!form.open || form.editingId) return
    guardarBorrador(claveTitulo, form.title)
    guardarBorrador(claveTexto, form.content)
  }, [form.open, form.editingId, form.title, form.content, claveTitulo, claveTexto])
  function vaciarForm() {
    if (!form.editingId) {
      borrarBorrador(claveTitulo)
      borrarBorrador(claveTexto)
    }
    setForm(EMPTY_FORM)
  }
  function cerrarForm() {
    if (!submitting) vaciarForm()
  }

  const loadFeed = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await listConsultas({ category: category || undefined, status })
      setConsultas(data)
    } catch (e: any) {
      setError(e?.message || 'No se pudieron cargar las consultas.')
    } finally {
      setLoading(false)
    }
  }, [category, status])

  useEffect(() => { loadFeed() }, [loadFeed])

  // Lo de las personas que ha bloqueado (22/12/2026) no sale.
  const [ocultas, setOcultas] = useState<Set<string>>(new Set())
  const cargarOcultas = useCallback(async () => {
    if (!org?.id || !accessToken) return
    setOcultas(await consultasOcultas(org.id, accessToken))
  }, [org?.id, accessToken])
  useEffect(() => { cargarOcultas() }, [cargarOcultas])
  const { puedeReportarConsulta, reportar } = useModeracion()
  async function reportarConsulta(c: Consulta) {
    const bloqueada = await reportar({
      tipo: 'consulta',
      objeto: c.id,
      texto: c.title,
      autor: { nombre: c.author_name || 'esta persona' },
    })
    if (!bloqueada) return
    setSelected(null)
    await cargarOcultas()
  }

  // Las consultas privadas de quien mira (14/12/2026): solo las ve él y el
  // equipo, como un ticket (services/soporte/soporte.py).
  const [privadas, setPrivadas] = useState<Solicitud[]>([])
  const [privadaAbierta, setPrivadaAbierta] = useState<number | null>(null)
  const loadPrivadas = useCallback(async () => {
    if (!org?.id || !accessToken) return
    const r = await getMisSolicitudes(org.id, accessToken)
    if (r.ok && r.datos) setPrivadas(r.datos.solicitudes)
  }, [org?.id, accessToken])
  useEffect(() => { loadPrivadas() }, [loadPrivadas])
  useEffect(() => {
    const p = Number(searchParams.get('privada') || 0)
    if (p) setPrivadaAbierta(p)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  function abrirPrivada(id: number) {
    const abrir = privadaAbierta !== id
    setPrivadaAbierta(abrir ? id : null)
    const s = privadas.find((x) => x.id === id)
    if (abrir && s?.sin_ver && org?.id && accessToken) {
      marcarVista(org.id, id, accessToken)
      setPrivadas((l) => l.map((x) => (x.id === id ? { ...x, sin_ver: false } : x)))
    }
  }

  // Open the "Nueva consulta" modal automatically when arriving via ?new=1.
  // We do this once on mount; subsequent state changes don't trigger it.
  useEffect(() => {
    if (effStartNew) {
      setFormError(null)
      setFormInicial({ title: effQuery, content: '' })
      setForm({
        ...EMPTY_FORM,
        open: true,
        name: sessionName,
        email: sessionEmail,
        title: effQuery || leerBorrador(claveTitulo),
        content: leerBorrador(claveTexto),
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Open the detail modal for ?id=... Fetch the consulta DIRECTLY by id (not
  // from the feed) so the deep-link from a lesson ALWAYS opens it — regardless
  // of feed timing, filters, or whether the id comes back as text or number.
  useEffect(() => {
    if (!effOpenId) return
    let cancelled = false
    // Open immediately if it's already in the loaded feed…
    const inFeed = consultas.find((c) => String(c.id) === String(effOpenId))
    if (inFeed) {
      setSelected(inFeed)
      return
    }
    // …otherwise fetch it straight from the source.
    getConsulta(effOpenId).then((c) => {
      if (!cancelled && c) setSelected(c)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effOpenId, consultas.length])

  // Filter the loaded feed by the user's typed query. Matches against title,
  // content, AND the team's answer so anything mentioning the term surfaces.
  const visibleConsultas = useMemo(() => {
    const q = query.trim().toLowerCase()
    const vistas = ocultas.size ? consultas.filter((c) => !ocultas.has(String(c.id))) : consultas
    if (!q) return vistas
    return vistas.filter((c) => {
      const blob = [c.title, c.content, c.respuesta_nawar ?? '']
        .map((s) => (s ? htmlToText(s).toLowerCase() : ''))
        .join(' ')
      return blob.includes(q)
    })
  }, [consultas, query, ocultas])

  function openNew() {
    setFormError(null)
    setFormInicial({ title: '', content: '' })
    setForm({
      ...EMPTY_FORM,
      open: true,
      name: sessionName,
      email: sessionEmail,
      title: leerBorrador(claveTitulo),
      content: leerBorrador(claveTexto),
    })
  }

  function openEdit(c: Consulta) {
    setFormError(null)
    setFormInicial({ title: c.title, content: htmlToText(c.content) })
    setForm({
      open: true, editingId: c.id, category: c.category,
      title: c.title, content: htmlToText(c.content),
      name: sessionName, email: sessionEmail, privada: false,
    })
    setSelected(null)
  }

  async function submitForm() {
    setFormError(null)
    const title = form.title.trim()
    const content = form.content.trim()
    if (!form.category || !title || !content) {
      setFormError('Elige categoría, escribe un título y los detalles.')
      return
    }
    if (!form.editingId && (!form.name.trim() || !form.email.trim())) {
      setFormError('Necesitamos tu nombre y email para avisarte de la respuesta.')
      return
    }
    setSubmitting(true)
    try {
      if (form.editingId) {
        await updateMyConsulta(form.editingId, { title, content, category: form.category })
      } else if (form.privada) {
        // Privada: no va al tablón; la ve solo el equipo.
        const r = await crearSolicitud(
          org?.id,
          { tipo: form.category, asunto: title, texto: content, pagina: typeof window !== 'undefined' ? window.location.pathname : '', navegador: typeof navigator !== 'undefined' ? navigator.userAgent : '' },
          accessToken
        )
        if (!r.ok || !r.datos) throw new Error(r.error || 'No se pudo enviar')
        toast.success('Enviada. Solo la ve el equipo: te avisamos cuando te respondamos.')
        vaciarForm()
        await loadPrivadas()
        setPrivadaAbierta(r.datos.id)
        return
      } else {
        const nuevaId = await createConsulta({
          title, content, category: form.category,
          author_name: form.name.trim(), author_email: form.email.trim(),
        })
        // Correo al equipo para responder rápido (14/11/2026). En blando:
        // si falla, la consulta ya está publicada igual.
        if (nuevaId && org?.id && accessToken) avisarConsultaNueva(org.id, nuevaId, accessToken)
      }
      vaciarForm()
      await loadFeed()
    } catch (e: any) {
      setFormError(e?.message || 'No se pudo guardar. Inténtalo de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(c: Consulta) {
    const propia = isMyConsulta(c.id)
    const aviso = propia
      ? '¿Borrar tu consulta? Esta acción no se puede deshacer.'
      : `¿Borrar la consulta de ${c.author_name || 'este alumno'}? No se puede deshacer.`
    if (!(await confirmar(aviso, { boton: 'Borrar', peligro: true }))) return
    try {
      // Si es tuya se borra con tu permiso local; si no, hace falta ser del
      // equipo y va por el servidor.
      if (propia) await deleteMyConsulta(c.id)
      else await deleteConsultaAsAdmin(org?.id, c.id, accessToken)
      setSelected(null)
      await loadFeed()
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo borrar.')
    }
  }

  return (
    <div>
      {/* Search bar — matches the lesson search bar visually so deep-linking
          from a lesson feels seamless. Filters the feed client-side over
          title + content + the team's answer. */}
      <div className="relative mb-4">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en consultas…"
          className="w-full pl-10 pr-3 py-3 rounded-xl bg-white text-[#0B1033] placeholder:text-[#5A6480] outline-none border border-[#cdddf5] shadow-sm hover:border-[#0b2da0]/60 focus:border-[#0b2da0] focus:ring-[3px] focus:ring-[#0b2da0]/22 text-[15px] transition-colors"
        />
      </div>

      {/* Toolbar */}
      {/* En la app (19/12/2026), menos controles a la vista: las pestañas a lo
          ancho, «Nueva consulta» debajo a lo ancho y las categorías en UNA fila
          que se desliza. */}
      <div className={enApp ? 'flex flex-col gap-3 mb-3' : 'flex flex-wrap items-center justify-between gap-3 mb-4'}>
        <div className={`flex items-center gap-1.5 p-1 rounded-xl bg-white border border-[#DDE6F5] ${enApp ? '' : 'shadow-sm'}`}>
          {STATUS_PILLS.map((p) => (
            <button
              key={p.id}
              onClick={() => setStatus(p.id)}
              className={`${enApp ? 'flex-1 py-2' : 'py-1.5'} px-3 rounded-lg text-sm font-semibold transition-colors ${
                status === p.id ? 'bg-[#0b2da0] text-white' : 'text-[#5A6480] hover:text-[#0b2da0]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          onClick={openNew}
          className={`inline-flex items-center justify-center gap-2 px-4 bg-[#0b2da0] hover:bg-[#0a2690] text-white font-bold transition-colors ${enApp ? 'h-12 rounded-xl text-[15px]' : 'py-2.5 rounded-lg text-sm'}`}
        >
          <Plus size={17} /> Nueva consulta
        </button>
      </div>

      {/* Category filter */}
      <div className={enApp ? 'sin-barra -mx-4 mb-4 flex gap-2 overflow-x-auto px-4' : 'flex flex-wrap gap-2 mb-6'}>
        <button
          onClick={() => setCategory('')}
          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
            !category ? 'bg-[#0b2da0] text-white border-[#0b2da0]' : 'bg-white text-[#5A6480] border-[#DDE6F5] hover:border-[#0b2da0]'
          }`}
        >
          Todas
        </button>
        {CONSULTA_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id === category ? '' : c.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              category === c.id ? `${catClasses(c.color)} ring-1 ring-current` : 'bg-white text-[#5A6480] border-[#DDE6F5] hover:border-[#0b2da0]'
            }`}
          >
            {c.short}
          </button>
        ))}
      </div>

      {privadas.length ? (
        <div className="mb-6 rounded-2xl bg-white nice-shadow px-4 sm:px-5">
          <p className="flex items-center gap-1.5 pt-4 text-[13px] font-semibold text-[#5A6480]">
            <Lock size={14} /> Tus consultas privadas · solo las ve el equipo
          </p>
          {privadas.map((s) => (
            <UnaSolicitud
              key={s.id}
              s={s}
              abierta={privadaAbierta === s.id}
              alAbrir={() => abrirPrivada(s.id)}
              alCambiar={(n) => setPrivadas((l) => l.map((x) => (x.id === n.id ? n : x)))}
              orgId={org?.id}
              token={accessToken}
            />
          ))}
        </div>
      ) : null}

      {/* Feed */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#5A6480]">
          <Loader2 className="animate-spin" size={22} />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-red-600 font-medium">{error}</p>
          <button onClick={loadFeed} className="mt-3 text-sm font-semibold text-[#0b2da0] hover:underline">
            Reintentar
          </button>
        </div>
      ) : visibleConsultas.length === 0 ? (
        <div className="text-center py-16">
          <MessageCircleQuestion className="mx-auto text-[#9CA3AF]" size={36} />
          <p className="text-gray-900 font-bold mt-3">
            {query.trim()
              ? `Ninguna consulta menciona "${query.trim()}"`
              : 'Aún no hay consultas aquí'}
          </p>
          <p className="text-gray-500 text-sm mt-1">
            {query.trim()
              ? 'Crea la tuya y te avisamos por email cuando la respondamos.'
              : 'Sé el primero en preguntar — te respondemos en menos de 24 h.'}
          </p>
          {query.trim() && (
            <button
              onClick={() => {
                setFormError(null)
                setForm({
                  ...EMPTY_FORM,
                  open: true,
                  name: sessionName,
                  email: sessionEmail,
                  title: query.trim(),
                })
              }}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0b2da0] hover:bg-[#0a2690] text-white text-sm font-bold transition-colors"
            >
              <Plus size={15} /> Crear consulta sobre "{query.trim()}"
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleConsultas.map((c) => {
            const cat = CATEGORY_BY_ID[c.category]
            return (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className="w-full text-left p-4 sm:p-5 rounded-2xl bg-white nice-shadow border border-transparent hover:border-[#0b2da0]/40 transition-all"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${catClasses(cat?.color)}`}>
                    {cat?.name || c.category || 'General'}
                  </span>
                  {c.resolved ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#0b2da0]/12 text-[#0b2da0]">
                      <CheckCircle2 size={12} /> Respondida
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
                      <Clock size={12} /> Pendiente
                    </span>
                  )}
                </div>
                <p className="text-[15px] font-semibold text-gray-800 leading-snug">{c.title}</p>
                <p className="text-[13px] text-gray-500 leading-snug mt-1 line-clamp-2">{htmlToText(c.content)}</p>
                <p className="text-[12px] text-gray-400 mt-2">
                  {c.author_name || 'Anónimo'} · {formatDate(c.created_at)}
                </p>
              </button>
            )
          })}
        </div>
      )}

      {/* Detail modal */}
      {selected && !ocultas.has(String(selected.id)) && (
        <Overlay onClose={() => setSelected(null)}>
          <DetailView
            consulta={selected}
            teamLogo={teamLogo}
            canModerate={canModerate}
            onEdit={() => openEdit(selected)}
            onDelete={() => handleDelete(selected)}
            onReportar={puedeReportarConsulta(isMyConsulta(selected.id)) ? () => reportarConsulta(selected) : undefined}
            onClose={() => setSelected(null)}
          />
        </Overlay>
      )}

      {/* Create / edit modal */}
      {form.open && (
        <Overlay hayAlgo={formConAlgo} onClose={cerrarForm}>
          <div className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl nice-shadow max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#DDE6F5] sticky top-0 bg-white rounded-t-2xl">
              <h2 className="font-bold text-lg text-gray-900">
                {form.editingId ? 'Editar consulta' : 'Abre una nueva consulta'}
              </h2>
              <button onClick={() => cerrarConCuidado(formConAlgo, cerrarForm)} className="text-gray-400 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {!form.editingId && (
                <p className="text-[13px] text-[#5A6480] -mt-1">
                  Solemos responder en menos de 24&nbsp;h. Te llegará un email con el aviso.
                </p>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Categoría</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-200 outline-none focus:border-[#0b2da0] focus:ring-1 focus:ring-[#0b2da0]"
                >
                  <option value="">Elige una categoría…</option>
                  {CONSULTA_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Título</label>
                <input
                  type="text"
                  maxLength={200}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Resume tu duda en una frase"
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-200 outline-none focus:border-[#0b2da0] focus:ring-1 focus:ring-[#0b2da0]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Detalles</label>
                <textarea
                  rows={5}
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Cuéntanos con detalle qué necesitas…"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 outline-none focus:border-[#0b2da0] focus:ring-1 focus:ring-[#0b2da0] resize-y"
                />
              </div>

              {!form.editingId && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Tu nombre</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      className="w-full h-10 px-3 text-sm rounded-lg border border-gray-200 outline-none focus:border-[#0b2da0] focus:ring-1 focus:ring-[#0b2da0]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Tu email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="Para avisarte de la respuesta"
                      className="w-full h-10 px-3 text-sm rounded-lg border border-gray-200 outline-none focus:border-[#0b2da0] focus:ring-1 focus:ring-[#0b2da0]"
                    />
                  </div>
                </div>
              )}

              {!form.editingId && (
                <label className="flex items-start gap-2.5 rounded-xl bg-[#F7F8FB] px-3.5 py-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.privada}
                    onChange={(e) => setForm((f) => ({ ...f, privada: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 accent-[#0b2da0]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">No quiero que mi duda se comparta</span>
                    <span className="block text-[12.5px] text-[#5A6480] leading-snug">
                      Solo la verá el equipo, no sale en el tablón. Podréis seguir escribiéndoos hasta que quede resuelta.
                    </span>
                  </span>
                </label>
              )}

              {formError && <p className="text-sm text-red-600">{formError}</p>}
            </div>
            <div className="px-5 py-4 border-t border-[#DDE6F5] flex justify-end gap-2 sticky bottom-0 bg-white rounded-b-2xl">
              <button
                onClick={() => cerrarConCuidado(formConAlgo, cerrarForm)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-[#5A6480]"
              >
                Cancelar
              </button>
              <button
                onClick={submitForm}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0b2da0] hover:bg-[#0a2690] text-white text-sm font-bold disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {form.editingId ? 'Guardar cambios' : form.privada ? 'Enviar al equipo' : 'Publicar consulta'}
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  )
}

function Overlay({ children, onClose, hayAlgo = false }: { children: React.ReactNode; onClose: () => void; hayAlgo?: boolean }) {
  // En el cuerpo de la página: dentro del marco de la escuela, la barra azul
  // de arriba se quedaba por encima y tapaba el principio de la consulta.
  return (
    <EnElCuerpo>
      <div
        className="ventana-app fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm"
        {...fondoConCuidado(hayAlgo, onClose)}
      >
        <div onClick={(e) => e.stopPropagation()} className="w-full flex justify-center">
          {children}
        </div>
      </div>
    </EnElCuerpo>
  )
}

function DetailView({
  consulta, teamLogo, canModerate, onEdit, onDelete, onReportar, onClose,
}: {
  consulta: Consulta
  teamLogo: string
  onEdit: () => void
  canModerate: boolean
  onDelete: () => void
  /** Sin él no se puede: es suya, o quien mira es administrador y la borra. */
  onReportar?: () => void
  onClose: () => void
}) {
  const cat = CATEGORY_BY_ID[consulta.category]
  const own = isMyConsulta(consulta.id)
  const answer = htmlToText(consulta.respuesta_nawar)
  return (
    // En móvil el panel sube: con una respuesta corta se quedaba pegado abajo
    // y había que buscar el texto con la mirada en el último tercio de la
    // pantalla. Alto mínimo => el título arranca arriba. Mismo diseño.
    <div className="w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl nice-shadow min-h-[78dvh] sm:min-h-0 max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto">
      <div className="flex items-start justify-between px-6 py-4 border-b border-[#DDE6F5] sticky top-0 bg-white rounded-t-2xl z-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${catClasses(cat?.color)}`}>
            {cat?.name || consulta.category || 'General'}
          </span>
          {consulta.resolved ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#0b2da0]/12 text-[#0b2da0]">
              <CheckCircle2 size={13} /> Respondida
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
              <Clock size={13} /> Pendiente
            </span>
          )}
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-700 shrink-0 ml-2">
          <X size={22} />
        </button>
      </div>

      <div className="p-6">
        <h2 className="text-2xl font-bold text-gray-900 leading-snug">{consulta.title}</h2>
        <p className="text-[13px] text-gray-400 mt-1.5">
          {consulta.author_name || 'Anónimo'} · {formatDate(consulta.created_at)}
        </p>
        <p className="text-[17px] text-gray-700 leading-relaxed mt-4 whitespace-pre-wrap">
          {htmlToText(consulta.content)}
        </p>

        {answer && (
          <div className="mt-7 flex gap-3 items-start">
            <div
              className={`relative w-11 h-11 rounded-full overflow-hidden shrink-0 ${
                teamLogo ? '' : 'bg-[#1D0084]'
              }`}
            >
              {teamLogo ? (
                // Sin fondo detrás del logo: el archivo ya trae su propio
                // círculo con un margen transparente, y cualquier color detrás
                // se veía como un aro oscuro alrededor.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={teamLogo}
                  alt="Team Nawar"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-white font-bold">
                  N
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="font-bold text-gray-900 text-[15px]">Team Nawar</span>
                <CheckCircle2 size={15} className="text-[#0b2da0]" />
              </div>
              <div className="p-4 rounded-2xl rounded-tl-md bg-[#F0F5FF] border border-[#DDE6F5]">
                <p className="text-[16px] text-gray-800 leading-relaxed whitespace-pre-wrap">{answer}</p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6">
          <HiloConsulta consultaId={String(consulta.id)} respondida={!!answer} />
        </div>

        {(own || canModerate) && (
          <div className="flex gap-2 mt-6">
            {own && !consulta.resolved && (
            <button
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-[#0b2da0]"
            >
              <Pencil size={15} /> Editar
            </button>
            )}
            <button
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              <Trash2 size={15} /> Borrar
            </button>
            {!own && canModerate && (
              <span className="self-center text-[12px] text-[#9CA3AF]">
                Borras como administrador
              </span>
            )}
          </div>
        )}
        {onReportar && (
          <button
            onClick={onReportar}
            className="mt-6 inline-flex items-center gap-1.5 py-2 text-[14px] font-semibold text-[#5A6480] transition-colors hover:text-[#0B1020]"
          >
            <Flag size={15} /> Reportar
          </button>
        )}
      </div>
    </div>
  )
}
