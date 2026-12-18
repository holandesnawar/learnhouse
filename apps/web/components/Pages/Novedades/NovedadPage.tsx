'use client'
/**
 * Una novedad de la escuela (04/12/2026, EN PRUEBAS, estilo Circle): se lee
 * como un post (portada, título, quién la escribe, el texto con fotos y
 * vídeos) y el administrador la escribe ahí mismo, como un post.
 *
 * `id = "nueva"`: escribir una. Abrirla la da por leída (se va de la campana).
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR, { mutate as mutar } from 'swr'
import toast from 'react-hot-toast'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { getUriWithOrg } from '@services/config/config'
import { alternarGuardado, pedir, subirImagenNovedad, useLoNuevoEstado, useNovedades, type Novedad } from '@services/novedades/novedades'
import { srcDeImagen } from '@components/Pages/Produccion/MediaNode'
import EditorDescripcion from '@components/Pages/Produccion/EditorDescripcion'
import { CAJA, POPPINS } from '@components/Pages/Puntos/Logros'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { confirmar } from '@/lib/nawar/confirmar'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { mediaSrc } from '@services/messages/direct'
import { ArrowLeft, BookmarkSimple, PencilSimple, Trash, ImageSquare, X, Sparkle, EnvelopeSimple, PaperPlaneTilt } from '@phosphor-icons/react'

export default function NovedadPage({ id }: { id: string }) {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token as string | undefined
  const estado = useLoNuevoEstado()
  const nueva = id === 'nueva'
  const ruta = (p: string) => getUriWithOrg(org?.slug || '', p)
  const { data, error, mutate } = useSWR(org?.id && token && !nueva ? ['novedad', org.id, id] : null, async () => {
    const r = await pedir<Novedad>(`/org/${org.id}/una/${id}`, 'GET', null, token!)
    if (!r.ok || !r.datos) throw new Error(r.error)
    return r.datos
  })
  const [editando, setEditando] = useState(false)

  // Abrirla la da por leída: la campana y la lista del Inicio, al día.
  useEffect(() => {
    if (data && org?.id) {
      mutar(['novedades', org.id])
    }
  }, [data, org?.id])

  if (nueva) {
    if (estado && !estado.admin) return <Aviso texto="Solo los administradores escriben novedades." volver={ruta('/novedades')} />
    return <Editor org={org} token={token} onHecho={(n) => (window.location.href = ruta(`/novedades/${n.id}`))} />
  }
  if (error) return <Aviso texto="Esa novedad no existe o ya no está." volver={ruta('/novedades')} />
  if (!data) {
    return (
      <div className="mx-auto w-full max-w-[760px] space-y-4 px-4 py-8">
        <div className="h-[280px] animate-pulse rounded-2xl bg-white" />
        <div className="h-[200px] animate-pulse rounded-2xl bg-white" />
      </div>
    )
  }
  if (editando) {
    return <Editor org={org} token={token} inicial={data} onHecho={() => { setEditando(false); mutate() }} onCancelar={() => setEditando(false)} />
  }
  return <Lectura n={data} org={org} token={token} onEditar={() => setEditando(true)} onCambio={() => mutate()} />
}

function Aviso({ texto, volver }: { texto: string; volver: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="text-[16px] text-[#1F2433]">{texto}</p>
      <Link href={volver} className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white">
        Ver las novedades
      </Link>
    </div>
  )
}

function Lectura({ n, org, token, onEditar, onCambio }: { n: Novedad; org: any; token?: string; onEditar: () => void; onCambio: () => void }) {
  const router = useRouter()
  const ruta = (p: string) => getUriWithOrg(org?.slug || '', p)
  const [guardada, setGuardada] = useState(!!n.guardada)
  const { lista } = useNovedades()
  const otras = (lista?.novedades || []).filter((x) => x.id !== n.id && x.publicada_at).slice(0, 3)

  const guardar = async () => {
    if (!token) return
    const r = await alternarGuardado(org.id, { tipo: 'novedad', ref: String(n.id), titulo: n.titulo, extracto: n.resumen, url: `/novedades/${n.id}` }, token)
    if (r.ok && r.datos) {
      setGuardada(r.datos.guardado)
      toast.success(r.datos.guardado ? 'Guardada' : 'Quitada de Guardado')
      mutar(['guardados', org.id])
    }
  }
  const publicar = async (si: boolean) => {
    if (!token) return
    const r = await pedir(`/org/${org.id}/una/${n.id}`, 'PUT', { publicar: si }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    toast.success(si ? 'Publicada' : 'Vuelve a ser un borrador')
    onCambio()
    mutar(['novedades', org.id])
  }
  const abrirATodos = async (para: 'pruebas' | 'todos') => {
    if (!token) return
    if (para === 'todos' && !(await confirmar('¿Que la vea toda la escuela? La verán todos los alumnos en su Inicio y en la campana.', { boton: 'Sí, a todos' }))) return
    const r = await pedir(`/org/${org.id}/una/${n.id}`, 'PUT', { para }, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    onCambio()
  }
  // Mandarla por correo (06/12/2026): una prueba a mí, o a todos los alumnos
  // una sola vez (el servidor exige que esté publicada para toda la escuela).
  const [enviando, setEnviando] = useState(false)
  const correo = async (prueba: boolean) => {
    if (!token || enviando) return
    if (!prueba) {
      if (!n.publicada_at || n.para !== 'todos') {
        return toast.error('Primero publícala y pulsa «Para toda la escuela»: si no, el enlace del correo llevaría a algo que los alumnos no ven.')
      }
      if (!(await confirmar('¿Mandar esta novedad por correo a todos los alumnos? Solo se puede mandar una vez.', { boton: 'Sí, mandarla' }))) return
    }
    setEnviando(true)
    const r = await pedir<{ a?: string; n?: number }>(`/org/${org.id}/una/${n.id}/correo`, 'POST', { prueba }, token)
    setEnviando(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido mandar')
    toast.success(prueba ? `Te la he mandado a ${r.datos?.a || 'tu correo'}` : `Enviándola a ${r.datos?.n ?? 0} alumnos`)
    if (!prueba) onCambio()
  }
  const borrar = async () => {
    if (!token) return
    if (!(await confirmar('¿Borrar esta novedad? No se puede deshacer.', { boton: 'Borrar', peligro: true }))) return
    const r = await pedir(`/org/${org.id}/una/${n.id}`, 'DELETE', null, token)
    if (!r.ok) return toast.error(r.error || 'No se ha podido')
    mutar(['novedades', org.id])
    router.push(ruta('/novedades'))
  }

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-6 sm:py-8 space-y-5">
      <Link href={ruta('/novedades')} className="solo-web inline-flex items-center gap-1.5 text-[13.5px] text-[#4B5565] hover:text-[#0B1020]">
        <ArrowLeft size={16} /> Novedades
      </Link>

      {n.admin ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#EAECF2] bg-[#FAFBFD] px-4 py-3 text-[13px]">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${n.publicada_at ? 'text-[#15803D]' : 'text-[#8A6A2A]'}`}>
            <span className={`h-2 w-2 rounded-full ${n.publicada_at ? 'bg-[#16A34A]' : 'bg-[#E4B252]'}`} />
            {n.publicada_at ? 'Publicada' : 'Borrador'}
          </span>
          <span className="text-[#6B7280]">· {n.para === 'todos' ? 'Toda la escuela' : 'En pruebas'}</span>
          <span className="flex-1" />
          <button onClick={onEditar} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E2E5EC] bg-white px-3 font-medium text-[#1F2433] hover:bg-[#F7F8FB]">
            <PencilSimple size={15} /> Editar
          </button>
          <button onClick={() => publicar(!n.publicada_at)} className="inline-flex h-8 items-center rounded-full border border-[#E2E5EC] bg-white px-3 font-medium text-[#1F2433] hover:bg-[#F7F8FB]">
            {n.publicada_at ? 'Volver a borrador' : 'Publicar'}
          </button>
          <button onClick={() => abrirATodos(n.para === 'todos' ? 'pruebas' : 'todos')} className="inline-flex h-8 items-center rounded-full border border-[#E2E5EC] bg-white px-3 font-medium text-[#1F2433] hover:bg-[#F7F8FB]">
            {n.para === 'todos' ? 'Solo en pruebas' : 'Para toda la escuela'}
          </button>
          <button onClick={borrar} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#F3D4D4] bg-white px-3 font-medium text-[#B42323] hover:bg-[#FDF3F3]">
            <Trash size={15} /> Borrar
          </button>
          <div className="basis-full flex flex-wrap items-center gap-2 border-t border-[#EAECF2] pt-3 mt-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F2433]">
              <EnvelopeSimple size={16} /> Por correo
            </span>
            <span className="text-[#6B7280]">
              {n.correo_at
                ? `· Enviada el ${new Date(n.correo_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} a ${n.correo_n || 0} alumnos${n.correo_por ? ` (${n.correo_por})` : ''}`
                : '· Aún no se ha enviado'}
            </span>
            <span className="flex-1" />
            <button
              onClick={() => correo(true)}
              disabled={enviando}
              className="inline-flex h-8 items-center rounded-full border border-[#E2E5EC] bg-white px-3 font-medium text-[#1F2433] hover:bg-[#F7F8FB] disabled:opacity-50"
            >
              Mandármela a mí (prueba)
            </button>
            {!n.correo_at ? (
              <button
                onClick={() => correo(false)}
                disabled={enviando}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0b2da0] px-3 font-semibold text-white hover:bg-[#0a2690] disabled:opacity-50"
              >
                <PaperPlaneTilt size={15} weight="fill" /> Enviar a todos los alumnos
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <article className={`${CAJA} overflow-hidden`}>
        {n.portada ? <img src={srcDeImagen(n.portada)} alt="" className="block w-full max-h-[380px] object-cover" /> : null}
        <div className="px-5 sm:px-8 py-6 sm:py-8">
          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0b2da0]">
            <Sparkle size={14} weight="fill" /> Novedad
          </p>
          <h1 className="mt-1 text-[26px] sm:text-[32px] font-bold leading-tight text-[#0B1020]" style={POPPINS}>{n.titulo}</h1>
          <div className="mt-4 flex items-center gap-3">
            <AvatarPersona nombre={n.autor_nombre || 'Holandés Nawar'} src={n.autor_avatar ? mediaSrc(n.autor_avatar) : ''} size={38} />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-[#0B1020]">{n.autor_nombre || 'Holandés Nawar'}</span>
              <span className="block text-[12.5px] text-[#6B7280]">{n.publicada_at ? haceCuanto(n.publicada_at) : 'Sin publicar'}</span>
            </span>
            <button
              onClick={guardar}
              title={guardada ? 'Quitar de Guardado' : 'Guardar'}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors ${guardada ? 'border-[#0B1020] text-[#0B1020]' : 'border-[#E2E5EC] text-[#4B5565] hover:bg-[#F7F8FB]'}`}
            >
              <BookmarkSimple size={16} weight={guardada ? 'fill' : 'regular'} /> {guardada ? 'Guardada' : 'Guardar'}
            </button>
          </div>
          <div className="mt-6">
            <EditorDescripcion id={`ver-${n.id}-${n.cambiada_at}`} inicial={n.cuerpo || ''} onCambio={() => {}} soloLeer clase="nov-texto" />
          </div>
        </div>
      </article>

      {otras.length ? (
        <section className="space-y-2">
          <p className="text-[13px] font-semibold text-[#6B7280]">Más novedades</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {otras.map((o) => (
              <Link key={o.id} href={ruta(`/novedades/${o.id}`)} className={`${CAJA} block p-4`}>
                <span className="block text-[14px] font-semibold text-[#0B1020] line-clamp-2">{o.titulo}</span>
                <span className="mt-1 block text-[12.5px] text-[#6B7280]">{haceCuanto(o.publicada_at)}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function Editor({ org, token, inicial, onHecho, onCancelar }: { org: any; token?: string; inicial?: Novedad; onHecho: (n: Novedad) => void; onCancelar?: () => void }) {
  const ruta = (p: string) => getUriWithOrg(org?.slug || '', p)
  const [titulo, setTitulo] = useState(inicial?.titulo || '')
  const [resumen, setResumen] = useState(inicial?.resumen || '')
  const [portada, setPortada] = useState(inicial?.portada || '')
  const [cuerpo, setCuerpo] = useState(inicial?.cuerpo || '')
  const [enviando, setEnviando] = useState(false)
  const [subiendo, setSubiendo] = useState(false)

  const subir = async (f: File): Promise<string | null> => {
    if (!token || !org?.id) return null
    setSubiendo(true)
    const r = await subirImagenNovedad(org.id, f, token)
    setSubiendo(false)
    if (!r.ok) {
      toast.error(r.error || 'No se ha podido subir la foto')
      return null
    }
    return r.url || null
  }

  const guardar = async (publicar?: boolean) => {
    if (!token || !org?.id) return
    if (!titulo.trim()) return toast.error('Ponle un título')
    setEnviando(true)
    const datos: any = { titulo, resumen, portada, cuerpo }
    if (publicar !== undefined) datos.publicar = publicar
    const r = inicial
      ? await pedir<Novedad>(`/org/${org.id}/una/${inicial.id}`, 'PUT', datos, token)
      : await pedir<Novedad>(`/org/${org.id}/una`, 'POST', datos, token)
    setEnviando(false)
    if (!r.ok || !r.datos) return toast.error(r.error || 'No se ha podido guardar')
    toast.success(publicar ? 'Publicada' : 'Guardada')
    mutar(['novedades', org.id])
    onHecho(r.datos)
  }

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-6 sm:py-8 space-y-5">
      <div className="flex items-center justify-between gap-3">
        {onCancelar ? (
          <button onClick={onCancelar} className="inline-flex items-center gap-1.5 text-[13.5px] text-[#4B5565] hover:text-[#0B1020]">
            <ArrowLeft size={16} /> Volver sin guardar
          </button>
        ) : (
          <Link href={ruta('/novedades')} className="inline-flex items-center gap-1.5 text-[13.5px] text-[#4B5565] hover:text-[#0B1020]">
            <ArrowLeft size={16} /> Novedades
          </Link>
        )}
        <div className="flex items-center gap-2">
          <button disabled={enviando} onClick={() => guardar()} className="inline-flex h-9 items-center rounded-full border border-[#E2E5EC] bg-white px-4 text-[13.5px] font-medium text-[#1F2433] hover:bg-[#F7F8FB] disabled:opacity-50">
            {inicial?.publicada_at ? 'Guardar cambios' : 'Guardar borrador'}
          </button>
          {!inicial?.publicada_at ? (
            <button disabled={enviando} onClick={() => guardar(true)} className="inline-flex h-9 items-center rounded-full bg-[#0B1020] px-4 text-[13.5px] font-semibold text-white hover:bg-[#1F2433] disabled:opacity-50">
              Publicar
            </button>
          ) : null}
        </div>
      </div>

      <div className={`${CAJA} overflow-clip`}>
        {portada ? (
          <div className="relative">
            <img src={srcDeImagen(portada)} alt="" className="block w-full max-h-[320px] object-cover" />
            <button onClick={() => setPortada('')} className="absolute right-3 top-3 inline-flex h-8 items-center gap-1 rounded-full bg-white/95 px-3 text-[12.5px] font-medium text-[#1F2433] shadow">
              <X size={14} /> Quitar portada
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer items-center gap-2 border-b border-[#EEF0F4] px-5 sm:px-8 py-3 text-[13.5px] text-[#4B5565]">
            <ImageSquare size={18} /> {subiendo ? 'Subiendo…' : 'Añadir una foto de portada (opcional)'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) {
                  const src = await subir(f)
                  if (src) setPortada(src)
                }
              }}
            />
          </label>
        )}
        <div className="px-5 sm:px-8 py-6 space-y-3">
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Título de la novedad"
            maxLength={160}
            className="w-full border-0 p-0 text-[26px] sm:text-[30px] font-bold text-[#0B1020] placeholder:text-[#C3C8D4] outline-none"
            style={POPPINS}
          />
          <input
            value={resumen}
            onChange={(e) => setResumen(e.target.value)}
            placeholder="Una línea para el Inicio y las notificaciones (opcional)"
            maxLength={300}
            className="w-full border-0 p-0 text-[15px] text-[#4B5565] placeholder:text-[#C3C8D4] outline-none"
          />
          <div className="pt-2">
            <EditorDescripcion
              id={`editar-${inicial?.id || 'nueva'}`}
              inicial={inicial?.cuerpo || ''}
              onCambio={setCuerpo}
              subirImagen={subir}
              clase="nov-texto"
              placeholder="Cuéntalo como un post: qué hay de nuevo, para qué sirve y cómo se usa. Puedes meter fotos y vídeos."
            />
          </div>
        </div>
      </div>
      <p className="text-[12.5px] text-[#9AA1B2]">
        {inicial ? '' : 'Nace solo para quienes prueban lo nuevo. Al publicarla, decides si la ve toda la escuela.'}
      </p>
    </div>
  )
}
