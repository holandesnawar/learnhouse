'use client'

import ConNegrita from '@components/Objects/Communities/ConNegrita'
import BotonGuardar from './BotonGuardar'
import { MenuModeracion } from '@components/Objects/Moderacion/useModeracion'
import NivelEnFoto from '@components/Pages/Puntos/NivelEnFoto'
import React, { useEffect, useMemo, useState } from 'react'
import { useCajaQueCrece } from '@/lib/nawar/cajaQueCrece'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import toast from 'react-hot-toast'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import utc from 'dayjs/plugin/utc'
import 'dayjs/locale/es'
import {
  AtSign,
  FileText,
  ImageIcon,
  Loader2,
  MessageSquare,
  Mic,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { useCommunityRights } from '@components/Hooks/useCommunityRights'
import { useDiscussions, useMutateDiscussions } from '@components/Hooks/useDiscussions'
import { hiloDe, sinTituloRepetido } from '@/lib/communities/delChat'
import { markChannelRead } from '@services/communities/engagement'
import { useQueryClient } from '@tanstack/react-query'
import {
  createDiscussion,
  deleteDiscussion,
  getCommentCount,
  uploadChatAttachment,
  toggleReaction,
  type ChatAttachment,
  type DiscussionWithAuthor,
} from '@services/communities/discussions'
import { getUriWithOrg } from '@services/config/config'
import { getUserAvatarMediaDirectory } from '@services/media/media'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import VoiceRecorder from '@components/Pages/Messages/VoiceRecorder'
import { cerrarConCuidado, fondoConCuidado } from '@/lib/nawar/cerrarConCuidado'
import NoCargo from '@components/Objects/NoCargo'
import { archivoDeVoz } from '@/lib/nawar/notaDeVoz'
import { claveBorrador, useBorrador } from '@/lib/nawar/borradores'
import ComposerButton from './ComposerButton'
import ConfirmDialog from './ConfirmDialog'
import JuntarPublicaciones, { type Pieza } from './JuntarPublicaciones'
import { QUICK_EMOJIS } from '@/lib/chat/emojis'
import {
  avisaATodos,
  mencionEnCurso,
  ponerMencion,
  sugerencias,
  trozosConMenciones,
} from '@/lib/communities/menciones'

dayjs.extend(relativeTime)
dayjs.extend(utc)

/**
 * Un canal de tipo tablón: cada aportación es un post con su título, su
 * cuerpo, sus fotos y sus comentarios.
 *
 * Para qué sirve esto y no el chat: las victorias, las presentaciones o los
 * retos merecen quedarse. En un chat, a los dos días están treinta mensajes
 * más abajo y no las encuentra nadie; en un tablón siguen ahí, con su título,
 * y la gente puede reaccionar y comentar días después.
 *
 * Reutiliza lo que ya había: los posts son `Discussion` (que ya tenían título,
 * cuerpo y comentarios) y los adjuntos viajan dentro igual que en el chat.
 */

function localDay(date: string) {
  const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(date)
  return hasTz ? dayjs(date) : dayjs.utc(date).local()
}

/** El cuerpo del post, en texto plano, para el resumen de la tarjeta. */
function bodyOf(d: DiscussionWithAuthor): string {
  if (!d.content) return ''
  try {
    const doc = JSON.parse(d.content)
    if (!Array.isArray(doc?.content)) return ''
    return doc.content
      .map((block: any) => {
        const parts: string[] = []
        const walk = (n: any) => {
          if (!n) return
          if (n.type === 'text' && typeof n.text === 'string') parts.push(n.text)
          if (Array.isArray(n.content)) n.content.forEach(walk)
        }
        walk(block)
        return parts.join('')
      })
      .join('\n')
      .trim()
  } catch {
    return ''
  }
}

function attachmentsOf(d: DiscussionWithAuthor): ChatAttachment[] {
  if (!d.content) return []
  try {
    const doc = JSON.parse(d.content)
    return Array.isArray(doc?.attachments) ? (doc.attachments as ChatAttachment[]) : []
  } catch {
    return []
  }
}

/** El texto con las menciones (@all, @nombre) en negrita, como en el chat. */
function ConMenciones({ texto }: { texto: string }) {
  return (
    <>
      {trozosConMenciones(texto).map((t, i) =>
        t.mencion ? (
          <span key={i} className="font-bold text-[#0b2da0]">
            {t.texto}
          </span>
        ) : (
          <ConNegrita key={i} texto={t.texto} />
        )
      )}
    </>
  )
}

function authorName(d: DiscussionWithAuthor): string {
  const a: any = d.author
  if (!a) return 'Alguien'
  const full = [a.first_name, a.last_name].filter(Boolean).join(' ').trim()
  return full || a.username || 'Alguien'
}

export default function ChannelPosts({
  communityUuid,
  channelName,
  orgslug,
}: {
  communityUuid: string
  channelName: string
  orgslug: string
}) {
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const { isStaff, isAdmin } = (useAdminStatus() as any) || {}
  // El closer mira los canales del programa nuevo, pero no escribe (16/11/2026).
  const { rights } = useCommunityRights(communityUuid)
  const soloLectura = rights?.permissions?.create_discussion === false
  // Juntar dos publicaciones (administradores): se eligen aquí y se ve el
  // resultado en una ventana antes de juntar (JuntarPublicaciones.tsx).
  const [eligiendo, setEligiendo] = useState(false)
  const [elegidas, setElegidas] = useState<string[]>([])
  const [verJuntar, setVerJuntar] = useState(false)
  // Qué post espera confirmación para borrarse.
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const currentUserId = session?.data?.user?.id
  const mutateDiscussions = useMutateDiscussions()

  const { discussions, isLoading, error } = useDiscussions({
    communityUuid,
    sortBy: 'recent',
    page: 1,
    limit: 100,
  })
  // Las respuestas en hilo de los mensajes que vienen del chat (09/11/2026:
  // el canal de presentaciones pasó de chat a tablón): no son publicaciones
  // sueltas, cuentan como respuestas de su presentación.
  const respuestasDe: Record<string, number> = {}
  for (const d of discussions as DiscussionWithAuthor[]) {
    const p = hiloDe(d.content as any)
    if (p) respuestasDe[p] = (respuestasDe[p] || 0) + 1
  }
  const publicaciones = (discussions as DiscussionWithAuthor[]).filter((d) => !hiloDe(d.content as any))

  // Al entrar (y al salir), el tablón queda leído: si no, el número de «sin
  // leer» de la barra y la campana no se apagaba nunca en los tablones.
  const queryClient = useQueryClient()
  useEffect(() => {
    if (!communityUuid || !accessToken) return
    // El número de la barra se quita en cuanto entras, sin esperar a la escuela.
    queryClient.setQueryData(['community', 'unread'], (antes: any) =>
      Array.isArray(antes) ? antes.filter((x: any) => x?.community_uuid !== communityUuid) : antes
    )
    const leer = () =>
      markChannelRead(communityUuid, accessToken)
        .then(() => queryClient.invalidateQueries({ queryKey: ['community', 'unread'] }))
        .catch(() => {})
    leer()
    return () => {
      leer()
    }
  }, [communityUuid, accessToken, queryClient])

  const [composing, setComposing] = useState(false)
  const [counts, setCounts] = useState<Record<string, number>>({})

  // A quién se puede mencionar: quien ya ha publicado en el canal (como en el
  // chat: los alumnos no pueden leer la lista de miembros).
  const nombres = useMemo(
    () =>
      discussions
        .map((d: DiscussionWithAuthor) => authorName(d).split(' ')[0])
        .filter((n: string) => n && n !== 'Alguien'),
    [discussions]
  )

  // Cuántos comentarios tiene cada post (una llamada por post, en paralelo).
  useEffect(() => {
    if (!discussions.length) return
    let alive = true
    Promise.all(
      // Solo las publicaciones: las respuestas en hilo no tienen comentarios.
      (discussions as DiscussionWithAuthor[]).filter((d) => !hiloDe(d.content as any)).map(async (d: DiscussionWithAuthor) => {
        try {
          const n = await getCommentCount(d.discussion_uuid, accessToken)
          return [d.discussion_uuid, typeof n === 'number' ? n : 0] as const
        } catch {
          return [d.discussion_uuid, 0] as const
        }
      })
    ).then((pairs) => {
      if (alive) setCounts(Object.fromEntries(pairs))
    })
    return () => {
      alive = false
    }
  }, [discussions, accessToken])

  const confirmRemove = async () => {
    const uuid = pendingDelete
    if (!uuid) return
    setDeleting(true)
    try {
      await deleteDiscussion(uuid, accessToken)
      mutateDiscussions(communityUuid)
      setPendingDelete(null)
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo eliminar el post.', { duration: 10000 })
    } finally {
      setDeleting(false)
    }
  }

  const react = async (uuid: string, emoji: string) => {
    if (!accessToken) return
    try {
      await toggleReaction(uuid, emoji, accessToken)
      mutateDiscussions(communityUuid)
    } catch {
      /* silencioso: una reacción que falla no merece un aviso */
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-[13px] text-[#5A6480]">
          {publicaciones.length === 0 && (isLoading || error)
            ? ''
            : publicaciones.length === 0
            ? 'Todavía no hay ninguna publicación.'
            : `${publicaciones.length} ${publicaciones.length === 1 ? 'publicación' : 'publicaciones'}`}
        </p>
        <div className="flex items-center gap-2">
        {isAdmin && publicaciones.length > 1 && !eligiendo ? (
          <button
            onClick={() => {
              setElegidas([])
              setEligiendo(true)
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#DDE3EF] bg-white text-sm font-semibold text-[#3B4262] hover:border-[#0b2da0] hover:text-[#0b2da0] transition-colors"
          >
            Juntar dos
          </button>
        ) : null}
        {accessToken && soloLectura && (
          <p className="text-[13px] text-[#5A6480]">Puedes leer este canal, pero no escribir.</p>
        )}
        {accessToken && !soloLectura && (
          <button
            onClick={() => setComposing(true)}
            // CTA de marca: #0b2da0 con letra #0a1656. El #1D0084 que había es
            // color de FONDO oscuro, no de botón sobre blanco.
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0b2da0] hover:bg-[#0a2690] text-white text-sm font-bold transition-colors"
          >
            <Plus size={16} /> Publicar
          </button>
        )}
        </div>
      </div>

      {eligiendo ? (
        <div className="sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#0b2da0]/25 bg-[#F3F6FE] px-4 py-3">
          <p className="min-w-0 flex-1 text-[13.5px] text-[#0B1033]">
            <span className="font-semibold">Elige las dos publicaciones</span> que quieres juntar (de la misma persona) ·{' '}
            {elegidas.length} de 2
          </p>
          <button
            onClick={() => {
              setEligiendo(false)
              setElegidas([])
            }}
            className="h-9 px-3 rounded-lg border border-[#DDE3EF] bg-white text-[13px] font-semibold text-[#3B4262]"
          >
            Cancelar
          </button>
          <button
            onClick={() => setVerJuntar(true)}
            disabled={elegidas.length !== 2}
            className="h-9 px-3.5 rounded-lg bg-[#0b2da0] text-white text-[13px] font-semibold disabled:opacity-50"
          >
            Ver cómo queda
          </button>
        </div>
      ) : null}

      {isLoading && discussions.length === 0 ? (
        <div className="flex justify-center py-16">
          <Loader2 size={22} className="animate-spin text-gray-400" />
        </div>
      ) : publicaciones.length === 0 && error ? (
        <NoCargo texto="No se han podido cargar las publicaciones" onReintentar={() => mutateDiscussions(communityUuid)} className="py-14" />
      ) : publicaciones.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DDE6F5] bg-white px-6 py-14 text-center">
          <MessageSquare size={26} className="text-[#C6D2E6] mx-auto mb-3" />
          <p className="text-[15px] font-semibold text-gray-900">
            Sé el primero en publicar en {channelName}
          </p>
          <p className="text-[13px] text-[#5A6480] mt-1 max-w-sm mx-auto">
            Un título, lo que quieras contar y, si te apetece, una foto o una nota
            de voz.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {publicaciones.map((d: DiscussionWithAuthor) => {
            const files = attachmentsOf(d)
            const cover = files.find((f) => f.kind === 'image')
            const body = sinTituloRepetido(d.title, bodyOf(d))
            const mine = (d.author as any)?.id === currentUserId
            // La página del post vuelve a añadir los prefijos `community_` y
            // `discussion_`, así que aquí van SIN ellos. Con el identificador
            // entero buscaba `discussion_discussion_…`, no encontraba nada y
            // enseñaba "no tienes acceso" — que además no era verdad.
            const href = getUriWithOrg(
              orgslug,
              `/community/${communityUuid.replace('community_', '')}` +
                `/discussion/${d.discussion_uuid.replace('discussion_', '')}`
            )
            const elegida = elegidas.includes(d.discussion_uuid)
            const autorElegido = elegidas.length
              ? (publicaciones.find((x) => x.discussion_uuid === elegidas[0])?.author as any)?.id
              : null
            const deOtra = eligiendo && !elegida && autorElegido != null && (d.author as any)?.id !== autorElegido
            const llena = eligiendo && !elegida && elegidas.length >= 2
            return (
              <article
                key={d.discussion_uuid}
                className={`group relative rounded-2xl border bg-white overflow-hidden transition-colors ${
                  elegida ? 'border-[#0b2da0] ring-2 ring-[#0b2da0]/25' : 'border-[#E4E8F2] hover:border-[#C9D4EC]'
                } ${deOtra || llena ? 'opacity-45' : ''}`}
              >
                {eligiendo ? (
                  <button
                    type="button"
                    disabled={deOtra || llena}
                    onClick={() =>
                      setElegidas((xs) =>
                        xs.includes(d.discussion_uuid) ? xs.filter((x) => x !== d.discussion_uuid) : [...xs, d.discussion_uuid].slice(-2)
                      )
                    }
                    aria-label={elegida ? 'Quitar de las elegidas' : 'Elegir para juntar'}
                    title={deOtra ? 'Es de otra persona' : undefined}
                    className="absolute inset-0 z-10 flex items-start justify-end p-3 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[12px] font-bold ${
                        elegida ? 'border-[#0b2da0] bg-[#0b2da0] text-white' : 'border-[#AEB9D3] bg-white'
                      }`}
                    >
                      {elegida ? elegidas.indexOf(d.discussion_uuid) + 1 : ''}
                    </span>
                  </button>
                ) : null}
                <div className="p-4 sm:p-5">
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <NivelEnFoto userId={(d.author as any)?.id} size={36}>
                      <AvatarPersona
                        nombre={authorName(d)}
                        size={36}
                        src={
                          (d.author as any)?.avatar_image
                            ? getUserAvatarMediaDirectory((d.author as any).user_uuid, (d.author as any).avatar_image)
                            : null
                        }
                      />
                    </NivelEnFoto>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-[#0B1033] truncate">{authorName(d)}</p>
                      <p className="text-[12px] text-[#8A91AD]">{haceCuanto(d.creation_date)}</p>
                    </div>
                    {(mine || isStaff) && (
                      <button
                        onClick={() => setPendingDelete(d.discussion_uuid)}
                        title="Eliminar"
                        aria-label="Eliminar publicación"
                        className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg text-gray-300 hover:text-rose-500 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    <MenuModeracion
                      tipo="publicacion"
                      objeto={d.discussion_uuid}
                      texto={d.title}
                      autor={{ id: d.author_id, nombre: authorName(d) }}
                    />
                  </div>

                  <Link href={href} className="block">
                    <h3
                      className="text-[16px] sm:text-[17px] font-bold text-gray-900 leading-snug hover:text-[#0b2da0] transition-colors"
                      style={{
                        fontFamily:
                          'var(--font-poppins), system-ui, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")',
                      }}
                    >
                      <ConMenciones texto={d.title} />
                    </h3>
                    {body && (
                      <p className="text-[14px] text-[#3F4A61] leading-relaxed mt-1.5 line-clamp-3 whitespace-pre-wrap">
                        <ConMenciones texto={body} />
                      </p>
                    )}
                  </Link>

                  {cover && (
                    <Link href={href} className="block mt-3">
                      <img
                        src={cover.url}
                        alt={cover.name}
                        loading="lazy"
                        className="rounded-xl w-full max-h-80 object-cover"
                      />
                    </Link>
                  )}

                  {files
                    .filter((f) => f.kind === 'audio')
                    .map((f, i) => (
                      <audio
                        key={i}
                        src={f.url}
                        controls
                        preload="none"
                        className="mt-3 w-full max-w-[320px] h-9"
                      />
                    ))}
                </div>

                <div className="flex items-center gap-1 px-3 sm:px-4 py-2 border-t border-[#EEF3FB] bg-[#FCFDFF]">
                  {QUICK_EMOJIS.slice(0, 4).map((e) => {
                    const mine = (d.reactions || []).find((r: any) => r.emoji === e)
                    return (
                      <button
                        key={e}
                        onClick={() => react(d.discussion_uuid, e)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[13px] transition-colors ${
                          mine?.has_reacted
                            ? 'bg-[#F0F5FF] text-[#0b2da0]'
                            : 'hover:bg-[#F0F5FF] text-[#5A6480]'
                        }`}
                      >
                        <span>{e}</span>
                        {mine?.count ? (
                          <span className="text-[11px] font-semibold tabular-nums">
                            {mine.count}
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                  <div className="flex-1" />
                  <BotonGuardar
                    refId={d.discussion_uuid}
                    titulo={d.title}
                    extracto={body}
                    url={`/community/${communityUuid.replace('community_', '')}/discussion/${d.discussion_uuid.replace('discussion_', '')}`}
                  />
                  <Link
                    href={href}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12.5px] font-medium text-[#5A6480] hover:text-[#0b2da0] transition-colors"
                  >
                    <MessageSquare size={14} />
                    {(counts[d.discussion_uuid] ?? 0) + (respuestasDe[d.discussion_uuid] || 0)}{' '}
                    {(counts[d.discussion_uuid] ?? 0) + (respuestasDe[d.discussion_uuid] || 0) === 1 ? 'comentario' : 'comentarios'}
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {verJuntar && elegidas.length === 2 && accessToken ? (
        <JuntarPublicaciones
          dos={
            elegidas.map((u) => {
              const d = publicaciones.find((x) => x.discussion_uuid === u) as DiscussionWithAuthor
              return { d, texto: sinTituloRepetido(d.title, bodyOf(d)), fotos: attachmentsOf(d).length } as Pieza
            }) as [Pieza, Pieza]
          }
          autor={authorName(publicaciones.find((x) => x.discussion_uuid === elegidas[0]) as DiscussionWithAuthor)}
          token={accessToken}
          onCerrar={() => setVerJuntar(false)}
          onHecho={() => {
            setVerJuntar(false)
            setEligiendo(false)
            setElegidas([])
            mutateDiscussions(communityUuid)
          }}
        />
      ) : null}

      {composing && (
        <PostComposer
          communityUuid={communityUuid}
          channelName={channelName}
          nombres={nombres}
          onClose={() => setComposing(false)}
          onPublished={() => {
            setComposing(false)
            mutateDiscussions(communityUuid)
          }}
        />
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        busy={deleting}
        title="¿Eliminar este post?"
        description="Desaparece para todos, con sus comentarios, y no se puede deshacer."
        onConfirm={confirmRemove}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}

/** La ventana de escribir un post: título, cuerpo y adjuntos. */
function PostComposer({
  communityUuid,
  channelName,
  nombres,
  onClose,
  onPublished,
}: {
  communityUuid: string
  channelName: string
  nombres: string[]
  onClose: () => void
  onPublished: () => void
}) {
  // En el canal de presentaciones, que se presenten en UNA publicación
  // (09/11/2026: algunos ponían «Hoi» en una y el resto en otra).
  const esPresentacion = /presenta/.test((channelName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  // Lo escrito se recuerda hasta publicarlo (si el móvil cierra la app).
  const uid = session?.data?.user?.id
  const [title, setTitle] = useBorrador(claveBorrador('post-titulo', uid, communityUuid))
  const [body, setBody] = useBorrador(claveBorrador('post', uid, communityUuid))
  const [pending, setPending] = useState<ChatAttachment[]>([])
  const [uploading, setUploading] = useState(false)
  const [recording, setRecording] = useState(false)
  const [saving, setSaving] = useState(false)
  const imageInputRef = React.useRef<HTMLInputElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const bodyRef = React.useRef<HTMLTextAreaElement>(null)
  useCajaQueCrece(bodyRef, body, 0.6, 560)
  // Lo escrito tras la @ que se está tecleando en el cuerpo (null = ninguna).
  const [mencion, setMencion] = useState<string | null>(null)
  const candidatos = mencion === null ? [] : sugerencias(mencion, nombres)
  const paraTodos = avisaATodos(`${title}\n${body}`)

  const escribirCuerpo = (value: string, cursor: number) => {
    setBody(value)
    setMencion(mencionEnCurso(value.slice(0, cursor)))
  }

  const elegirMencion = (nombre: string) => {
    const ta = bodyRef.current
    const cursor = ta ? ta.selectionStart : body.length
    const hecho = ponerMencion(body, cursor, nombre)
    setBody(hecho.texto)
    setMencion(null)
    requestAnimationFrame(() => {
      ta?.focus()
      ta?.setSelectionRange(hecho.cursor, hecho.cursor)
    })
  }

  /** El botón de la arroba: escribe una @ donde está el cursor, como el teclado. */
  const mencionarAlguien = () => {
    const ta = bodyRef.current
    const cursor = ta ? ta.selectionStart : body.length
    const antes = body.slice(0, cursor)
    const arroba = antes.length === 0 || /\s$/.test(antes) ? '@' : ' @'
    const value = antes + arroba + body.slice(cursor)
    const nuevo = cursor + arroba.length
    escribirCuerpo(value, nuevo)
    requestAnimationFrame(() => {
      ta?.focus()
      ta?.setSelectionRange(nuevo, nuevo)
    })
  }

  const attach = async (files: FileList | null) => {
    if (!files?.length || !accessToken) return
    setUploading(true)
    try {
      for (const file of Array.from(files).slice(0, 4)) {
        const uploaded = await uploadChatAttachment(communityUuid, file, accessToken)
        setPending((cur) => [...cur, uploaded])
      }
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo subir el archivo')
    } finally {
      setUploading(false)
      if (imageInputRef.current) imageInputRef.current.value = ''
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const attachVoice = async (audio: Blob, seconds: number) => {
    if (!accessToken) return false
    setUploading(true)
    try {
      const uploaded = await uploadChatAttachment(communityUuid, archivoDeVoz(audio, seconds), accessToken)
      setPending((cur) => [...cur, uploaded])
      setRecording(false)
      return true
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo subir la nota de voz')
      return false // la grabación se queda, para volver a intentarlo
    } finally {
      setUploading(false)
    }
  }

  const publish = async () => {
    if (!title.trim() || saving) return
    setSaving(true)
    try {
      const doc: any = {
        type: 'doc',
        content: body.split('\n').map((line) => ({
          type: 'paragraph',
          content: line.trim() ? [{ type: 'text', text: line }] : [],
        })),
      }
      if (pending.length) doc.attachments = pending
      await createDiscussion(
        communityUuid,
        { title: title.trim().slice(0, 200), content: JSON.stringify(doc), label: 'general', emoji: null },
        accessToken
      )
      toast.success('Publicado')
      setTitle('')
      setBody('')
      onPublished()
    } catch {
      toast.error('No se pudo publicar')
    } finally {
      setSaving(false)
    }
  }

  const hayAlgo = !!title.trim() || !!body.trim() || pending.length > 0 || recording
  const cerrar = () => {
    setTitle('')
    setBody('')
    onClose()
  }

  // ⚠️ Va por un portal a la raíz del documento.
  //
  // Pintado donde estaba, el modal quedaba ATRAPADO en el contexto de apilado
  // de la página: por muy alto que fuera su z-index, solo contaba dentro de su
  // trozo, y la barra superior del móvil se le ponía encima y le cortaba la
  // cabecera. Sacándolo a la raíz, su z-index vuelve a valer contra todo lo
  // demás.
  const modal = (
    <div
      className="ventana-app fixed inset-0 bg-black/40 flex items-center justify-center p-4 sm:p-6"
      style={{ zIndex: 'var(--z-modal-content, 220)' }}
      {...fondoConCuidado(hayAlgo, cerrar)}
    >
      {/* En el móvil sube desde abajo y ocupa lo que necesita, con el cuerpo
          desplazándose por dentro; antes crecía hacia arriba hasta meterse
          debajo de la barra. En escritorio se queda centrado como estaba. */}
      <div
        className="w-full sm:max-w-2xl bg-white rounded-2xl shadow-xl flex flex-col min-h-[58dvh] sm:min-h-0 max-h-[85dvh] sm:max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-[#EEF3FB]">
          <h2 className="text-[16px] font-bold text-gray-900">Publicar en {channelName}</h2>
          <button
            onClick={() => cerrarConCuidado(hayAlgo, cerrar)}
            aria-label="Cerrar"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={17} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {esPresentacion ? (
            <p className="sin-teclado-app mb-3 rounded-lg bg-[#F3F6FE] px-3 py-2 text-[13px] leading-relaxed text-[#2B3150]">
              Cuéntalo todo en <b>una sola publicación</b>: cómo te llamas, de dónde eres, dónde vives y por qué aprendes neerlandés. Si quieres, añade una foto o una nota de voz.
            </p>
          ) : null}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={esPresentacion ? 'Ej.: Hola, soy Ana, de Sevilla' : 'Título'}
            autoFocus
            className="w-full text-[19px] font-bold text-gray-900 placeholder:text-[#C6D2E6] outline-none"
            style={{
              fontFamily:
                'var(--font-poppins), system-ui, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")',
            }}
          />
          <textarea
            ref={bodyRef}
            value={body}
            onChange={(e) => escribirCuerpo(e.target.value, e.target.selectionStart)}
            onBlur={() => setTimeout(() => setMencion(null), 150)}
            rows={6}
            placeholder={esPresentacion ? 'Ej.: Vivo en Utrecht desde hace un año, trabajo en un hotel y quiero hablar con mis vecinos…' : 'Cuenta lo que quieras…'}
            className="w-full mt-2 resize-none text-[15px] text-[#3F4A61] leading-relaxed placeholder:text-[#9CA3AF] outline-none"
          />

          {/* Sugerencias al escribir @, como en el chat */}
          {candidatos.length > 0 && (
            <div className="mt-1 rounded-xl border border-[#DDE6F5] bg-white nice-shadow overflow-hidden max-h-44 overflow-y-auto">
              {candidatos.map((name) => (
                <button
                  key={name}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => elegirMencion(name)}
                  className="w-full text-left px-3 py-2 text-sm flex items-center gap-2"
                >
                  <AtSign size={13} className="text-[#0b2da0] shrink-0" />
                  <span className={name === 'all' ? 'font-bold text-[#0b2da0]' : ''}>
                    {name === 'all' ? 'all — avisar a todo el canal' : name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {paraTodos && (
            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-[#0b2da0]">
              <AtSign size={13} className="shrink-0" />
              Con @all, a todos los del canal les saldrá un aviso en la campana.
            </p>
          )}

          {recording && (
            <div className="mt-2 rounded-xl bg-[#F8FAFF] border border-[#DDE6F5] px-3 py-2.5">
              <VoiceRecorder onSend={attachVoice} sending={uploading} />
            </div>
          )}

          {(pending.length > 0 || uploading) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {pending.map((f, i) => (
                <div
                  key={i}
                  className="relative group/att rounded-lg border border-[#DDE6F5] overflow-hidden"
                >
                  {f.kind === 'image' ? (
                    <img src={f.url} alt={f.name} className="h-20 w-20 object-cover" />
                  ) : (
                    <div className="h-20 px-3 flex items-center gap-2 text-[12px] text-[#5A6480] max-w-[200px]">
                      {f.kind === 'audio' ? (
                        <Mic size={14} className="text-[#0b2da0] shrink-0" />
                      ) : (
                        <FileText size={14} className="text-[#0b2da0] shrink-0" />
                      )}
                      <span className="truncate">{f.name}</span>
                    </div>
                  )}
                  <button
                    onClick={() => setPending((cur) => cur.filter((_, j) => j !== i))}
                    aria-label="Quitar adjunto"
                    className="absolute top-0.5 right-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-black/55 text-white pointer-fine:opacity-0 pointer-fine:group-hover/att:opacity-100 transition-opacity"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
              {uploading && (
                <div className="h-20 w-20 rounded-lg border border-dashed border-[#DDE6F5] flex items-center justify-center">
                  <Loader2 size={16} className="animate-spin text-[#0b2da0]" />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-0.5 px-4 py-3 border-t border-[#EEF3FB]">
          <input ref={fileInputRef} type="file" hidden onChange={(e) => attach(e.target.files)} />
          <ComposerButton
            label="Adjuntar un archivo"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Paperclip size={17} />
          </ComposerButton>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => attach(e.target.files)}
          />
          <ComposerButton
            label="Añadir una foto"
            onClick={() => imageInputRef.current?.click()}
            disabled={uploading}
          >
            <ImageIcon size={17} />
          </ComposerButton>
          <ComposerButton label="Mencionar a alguien" onClick={mencionarAlguien}>
            <AtSign size={17} />
          </ComposerButton>
          <ComposerButton
            label="Grabar una nota de voz"
            onClick={() => setRecording((v) => !v)}
            active={recording}
          >
            <Mic size={17} />
          </ComposerButton>

          <div className="flex-1" />

          <button
            onClick={publish}
            disabled={!title.trim() || saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0b2da0] hover:bg-[#0a2690] text-white text-sm font-bold transition-colors disabled:bg-[#EFF1F6] disabled:text-[#B6BECC]"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Pencil size={15} />}
            Publicar
          </button>
        </div>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return null
  return createPortal(modal, document.body)
}
