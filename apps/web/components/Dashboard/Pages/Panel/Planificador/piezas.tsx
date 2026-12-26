'use client'
/** Lo que comparten las vistas del Planificador (25/12/2026): el icono de cada
 *  formato, el círculo de estado y el estilo de los campos. */
import React from 'react'
import { AtSign, Check, CircleDashed, Clapperboard, FileText, GalleryHorizontalEnd, Mail, Megaphone, MessagesSquare, MonitorPlay, Music2, Radio, Shapes, SquareCheckBig, Video } from 'lucide-react'
import type { ItemEstudio } from '@services/estudio/estudio'
import type { EstadoPieza } from '@/lib/nawar/planificador'

const ICONOS: Record<string, React.ElementType> = {
  reel: Clapperboard,
  carrusel: GalleryHorizontalEnd,
  historia: CircleDashed,
  tiktok: Music2,
  blog: FileText,
  youtube: MonitorPlay,
  comunidad: MessagesSquare,
  correo: Mail,
  directo: Radio,
  anuncio: Megaphone,
  grabar: Video,
  tarea: SquareCheckBig,
  otro: AtSign,
}
export function IconoFormato({ formato, size = 14, className = '' }: { formato: string; size?: number; className?: string }) {
  const Icono = ICONOS[formato] || Shapes
  return <Icono size={size} strokeWidth={1.9} className={`shrink-0 ${className}`} />
}

export const COLOR_ESTADO: Record<EstadoPieza, string> = { publicada: '#0E8A4F', lista: '#2F6FED', tarde: '#C8322B', 'por-preparar': '#B4BAC7' }
export const NOMBRE_ESTADO: Record<EstadoPieza, string> = { publicada: 'Publicada', lista: 'Lista para subir', tarde: 'Se quedó atrás', 'por-preparar': 'Por preparar' }

/** Un círculo: vacío = por preparar, relleno = lista, con check = publicada. */
export function Punto({ estado, size = 14 }: { estado: EstadoPieza; size?: number }) {
  const color = COLOR_ESTADO[estado]
  return (
    <span
      title={NOMBRE_ESTADO[estado]}
      className="shrink-0 inline-flex items-center justify-center rounded-full border-[1.8px]"
      style={{ width: size, height: size, borderColor: color, background: estado === 'lista' ? color : 'transparent', color }}
    >
      {estado === 'publicada' ? <Check size={size - 5} strokeWidth={3.6} /> : null}
    </span>
  )
}

export const CAMPO =
  'w-full rounded-lg border border-[#DDE1EA] bg-white px-3 h-9 text-[14px] text-[#0B1020] placeholder:text-[#9AA2B1] outline-none focus:border-[#1F3FD0] focus:ring-2 focus:ring-[#1F3FD0]/12'
export const ETIQUETA = 'block text-[12.5px] font-medium text-[#4B5565] mb-1'

/** Lo que se arrastra: el id de la pieza. */
export const TIPO_ARRASTRE = 'text/nawar-pieza'
export const alArrastrar = (p: ItemEstudio) => ({
  draggable: true,
  onDragStart: (e: React.DragEvent) => {
    e.dataTransfer.setData(TIPO_ARRASTRE, String(p.id))
    e.dataTransfer.effectAllowed = 'move'
  },
})
