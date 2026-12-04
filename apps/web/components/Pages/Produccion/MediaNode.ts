/**
 * Una foto o un vídeo dentro del texto del editor (04/12/2026, para las
 * Novedades). Un solo bloque con `tipo`:
 *  - "imagen": una foto ya subida a la escuela (ruta /content/… o https).
 *  - "video": la dirección del reproductor de YouTube, Bunny o Vimeo (se
 *    calcula al insertar con `videoIncrustado`; nunca otra web).
 * No hace falta ninguna extensión más de Tiptap.
 */
import { Node, mergeAttributes } from '@tiptap/core'
import { getBackendUrl } from '@services/config/config'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    media: {
      insertarMedia: (attrs: { tipo: 'imagen' | 'video'; src: string }) => ReturnType
    }
  }
}

const VIDEO_OK = /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|iframe\.mediadelivery\.net\/embed\/|player\.vimeo\.com\/video\/)/

export function srcDeImagen(src: string): string {
  if (!src) return ''
  if (src.startsWith('https://')) return src
  if (src.startsWith('/content/') || src.startsWith('content/')) return `${getBackendUrl()}${src.replace(/^\//, '')}`
  return ''
}

const MediaNode = Node.create({
  name: 'media',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      tipo: { default: 'imagen', parseHTML: (el: HTMLElement) => el.getAttribute('data-media') || 'imagen', renderHTML: () => ({}) },
      src: { default: '', parseHTML: (el: HTMLElement) => el.getAttribute('data-src') || '', renderHTML: (a: any) => ({ 'data-src': a.src }) },
    }
  },
  parseHTML() {
    return [{ tag: 'figure[data-media]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    const { tipo, src } = node.attrs as { tipo: string; src: string }
    const attrs = mergeAttributes(HTMLAttributes, { 'data-media': tipo, class: 'nov-media' })
    if (tipo === 'video') {
      if (!VIDEO_OK.test(src || '')) return ['figure', attrs]
      return [
        'figure',
        attrs,
        ['div', { class: 'nov-video' }, ['iframe', { src, allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media', allowfullscreen: 'true', loading: 'lazy', frameborder: '0' }]],
      ]
    }
    const s = srcDeImagen(src)
    return ['figure', attrs, ['img', { src: s, alt: '', loading: 'lazy' }]]
  },
  addCommands() {
    return {
      insertarMedia:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs }),
    }
  },
})

export default MediaNode
