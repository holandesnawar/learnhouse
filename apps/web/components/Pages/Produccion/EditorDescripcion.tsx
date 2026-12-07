'use client'
/**
 * La descripción de una tarjeta de producción (19/11/2026): el editor de la
 * escuela (Tiptap) con su barra, como en Nextcloud: deshacer, títulos,
 * negrita, cursiva, subrayado, tachado, listas, cita, tabla y enlaces.
 *
 * Guarda lo que da el editor (JSON). Lee también HTML (lo que viene de
 * Nextcloud y la plantilla del curso). Nada se pinta como HTML suelto: todo
 * pasa por el editor, que tira lo que no conoce.
 */
import React, { useEffect, useRef } from 'react'
import { useEditor, EditorContent, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Heading from '@tiptap/extension-heading'
import { textblockTypeInputRule } from '@tiptap/core'
import { markdownAHtml, pareceMarkdown } from '@/lib/nawar/markdownPegado'
import Placeholder from '@tiptap/extension-placeholder'
import { Table } from '@tiptap/extension-table'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import TableRow from '@tiptap/extension-table-row'
import {
  ArrowArcLeft,
  ArrowArcRight,
  ListBullets,
  ListNumbers,
  LinkSimple,
  Quotes,
  Table as IconoTabla,
  TextB,
  TextHOne,
  TextHTwo,
  TextItalic,
  TextStrikethrough,
  TextUnderline,
} from '@phosphor-icons/react'
import { getLinkExtension } from '@components/Objects/Editor/EditorConf'
import MediaNode from './MediaNode'
import { videoIncrustado } from '@services/lecturas/lecturas'
import { Image as IconoImagen, VideoCamera } from '@phosphor-icons/react'

/**
 * Títulos (07/12/2026): «Título» (H1 en la barra) es el nivel 2 y «Subtítulo»
 * (H2) el 3. Al escribir, `# ` o `## ` → Título y `### ` → Subtítulo.
 */
const Titulos = Heading.extend({
  // Al pegar HTML: h1 y h2 → Título, h3 a h6 → Subtítulo.
  parseHTML() {
    return [
      { tag: 'h1', attrs: { level: 2 } },
      { tag: 'h2', attrs: { level: 2 } },
      { tag: 'h3', attrs: { level: 3 } },
      { tag: 'h4', attrs: { level: 3 } },
      { tag: 'h5', attrs: { level: 3 } },
      { tag: 'h6', attrs: { level: 3 } },
    ]
  },
  addInputRules() {
    return [
      textblockTypeInputRule({ find: /^#{3,6}\s$/, type: this.type, getAttributes: { level: 3 } }),
      textblockTypeInputRule({ find: /^#{1,2}\s$/, type: this.type, getAttributes: { level: 2 } }),
    ]
  },
}).configure({ levels: [2, 3] })

export function contenidoInicial(texto: string): any {
  const t = (texto || '').trim()
  if (!t) return ''
  if (t.startsWith('{')) {
    try {
      return JSON.parse(t)
    } catch {
      return ''
    }
  }
  return t
}

function Boton({ activo, onClick, titulo, children, deshabilitado }: { activo?: boolean; onClick: () => void; titulo: string; children: React.ReactNode; deshabilitado?: boolean }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      disabled={deshabilitado}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`w-8 h-8 shrink-0 rounded-md flex items-center justify-center transition-colors disabled:opacity-30 ${
        activo ? 'bg-[#E8EEFC] text-[#0b2da0]' : 'text-[#4A5272] hover:bg-[#F1F4FA] hover:text-[#0B1033]'
      }`}
    >
      {children}
    </button>
  )
}

function Barra({ editor, subirImagen }: { editor: Editor; subirImagen?: (f: File) => Promise<string | null> }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const video = () => {
    const url = window.prompt('Pega el enlace del vídeo (YouTube, Bunny o Vimeo)', 'https://')
    if (!url || !url.trim() || url.trim() === 'https://') return
    const src = videoIncrustado(url.trim())
    if (!src) {
      window.alert('Ese enlace no es de YouTube, Bunny ni Vimeo.')
      return
    }
    editor.chain().focus().insertarMedia({ tipo: 'video', src }).run()
  }
  const imagen = async (f: File | undefined) => {
    if (!f || !subirImagen) return
    const src = await subirImagen(f)
    if (src) editor.chain().focus().insertarMedia({ tipo: 'imagen', src }).run()
  }
  const enlace = () => {
    const antes = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('Dirección del enlace (déjala vacía para quitarlo)', antes || 'https://')
    if (url === null) return
    if (!url.trim() || url.trim() === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    const limpia = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`
    if (editor.state.selection.empty && !antes) {
      editor.chain().focus().insertContent(`<a href="${limpia.replace(/"/g, '&quot;')}">${limpia.replace(/</g, '&lt;')}</a> `).run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: limpia }).run()
    }
  }
  return (
    <div
      className="sticky z-20 flex items-center gap-0.5 overflow-x-auto py-1.5 border-b border-[#E9EDF5] -mx-1 px-1 bg-white"
      // Fija al bajar (07/12/2026), debajo de la barra de arriba de la escuela (56 px).
      style={{ top: 'var(--editor-barra-top, 56px)' }}
    >
      <Boton titulo="Deshacer" onClick={() => editor.chain().focus().undo().run()} deshabilitado={!editor.can().undo()}>
        <ArrowArcLeft size={17} />
      </Boton>
      <Boton titulo="Rehacer" onClick={() => editor.chain().focus().redo().run()} deshabilitado={!editor.can().redo()}>
        <ArrowArcRight size={17} />
      </Boton>
      <span className="w-px h-5 bg-[#E2E7F0] mx-1 shrink-0" />
      <Boton titulo="Título" activo={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
        <TextHOne size={17} />
      </Boton>
      <Boton titulo="Subtítulo" activo={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
        <TextHTwo size={17} />
      </Boton>
      <Boton titulo="Negrita" activo={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
        <TextB size={17} weight="bold" />
      </Boton>
      <Boton titulo="Cursiva" activo={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <TextItalic size={17} />
      </Boton>
      <Boton titulo="Subrayado" activo={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
        <TextUnderline size={17} />
      </Boton>
      <Boton titulo="Tachado" activo={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
        <TextStrikethrough size={17} />
      </Boton>
      <span className="w-px h-5 bg-[#E2E7F0] mx-1 shrink-0" />
      <Boton titulo="Lista" activo={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        <ListBullets size={17} />
      </Boton>
      <Boton titulo="Lista numerada" activo={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        <ListNumbers size={17} />
      </Boton>
      <Boton titulo="Cita" activo={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        <Quotes size={17} />
      </Boton>
      <Boton titulo="Tabla" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
        <IconoTabla size={17} />
      </Boton>
      <Boton titulo="Enlace" activo={editor.isActive('link')} onClick={enlace}>
        <LinkSimple size={17} />
      </Boton>
      {subirImagen ? (
        <>
          <span className="w-px h-5 bg-[#E2E7F0] mx-1 shrink-0" />
          <Boton titulo="Foto" onClick={() => fileRef.current?.click()}>
            <IconoImagen size={17} />
          </Boton>
          <Boton titulo="Vídeo (YouTube, Bunny o Vimeo)" onClick={video}>
            <VideoCamera size={17} />
          </Boton>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              imagen(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </>
      ) : null}
    </div>
  )
}

export default function EditorDescripcion({
  id,
  inicial,
  onCambio,
  soloLeer,
  placeholder,
  clase,
  subirImagen,
  alEmpezar,
}: {
  /** Cambia al abrir otra tarjeta: el editor empieza de nuevo. */
  id: number | string
  inicial: string
  onCambio: (json: string) => void
  soloLeer?: boolean
  /** Procesos (02/12/2026) usan el mismo editor con su propio texto de ayuda. */
  placeholder?: string
  /** Clases del texto (de serie, las de la descripción de una tarjeta). */
  clase?: string
  /** Novedades (04/12/2026): con esto la barra deja meter fotos y vídeos. */
  subirImagen?: (f: File) => Promise<string | null>
  /** Procesos (05/12/2026): avisa con el texto de partida (la plantilla), aunque no se toque. */
  alEmpezar?: (json: string) => void
}) {
  const cambio = useRef(onCambio)
  cambio.current = onCambio
  const editorRef = useRef<Editor | null>(null)
  const editor = useEditor(
    {
      immediatelyRender: false,
      editable: !soloLeer,
      extensions: [
        StarterKit.configure({ codeBlock: false, link: false, heading: false }),
        Titulos,
        getLinkExtension(),
        Table.configure({ resizable: false }),
        TableRow,
        TableHeader,
        TableCell,
        MediaNode,
        Placeholder.configure({ placeholder: placeholder || 'Escribe aquí: de qué va, los objetivos, dónde están los entregables…' }),
      ],
      content: contenidoInicial(inicial),
      editorProps: {
        attributes: { class: `prod-descripcion outline-none ${soloLeer ? '' : 'min-h-[180px] py-3'} ${clase || 'text-[15px] leading-relaxed text-[#1A2040]'}` },
        // Pegar un texto con ##, ###, listas o **negrita** (07/12/2026): sale con su formato.
        handlePaste: (_view, event) => {
          const datos = event.clipboardData
          if (!datos || datos.types.includes('text/html')) return false
          const texto = datos.getData('text/plain')
          if (!texto || !pareceMarkdown(texto)) return false
          event.preventDefault()
          editorRef.current?.chain().focus().insertContent(markdownAHtml(texto)).run()
          return true
        },
      },
      onUpdate: ({ editor: e }) => cambio.current(JSON.stringify(e.getJSON())),
      onCreate: ({ editor: e }) => {
        if (alEmpezar && !e.isEmpty) alEmpezar(JSON.stringify(e.getJSON()))
      },
    },
    [id]
  )
  editorRef.current = editor
  useEffect(() => {
    editor?.setEditable(!soloLeer)
  }, [editor, soloLeer])

  if (!editor) return <div className={`${soloLeer ? 'min-h-[80px]' : 'min-h-[220px]'} rounded-lg bg-[#F6F8FC] animate-pulse`} />
  return (
    <div>
      {!soloLeer ? <Barra editor={editor} subirImagen={subirImagen} /> : null}
      <EditorContent editor={editor} />
    </div>
  )
}
