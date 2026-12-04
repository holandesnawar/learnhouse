'use client'
/**
 * Guardado (04/12/2026, estilo Circle, EN PRUEBAS): el marcador de la barra de
 * arriba. Tres pestañas:
 *  - Publicaciones: las de los tablones que se guardaron con el marcador.
 *  - Novedades: las novedades de la escuela guardadas.
 *  - Notas: las lecciones con algo subrayado o anotado (Mis notas); al tocar
 *    una se abre Mis notas justo en esa lección.
 * Solo sale a quien ve lo nuevo.
 */
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUriWithOrg } from '@services/config/config'
import { listAllHighlights, type LessonHighlight } from '@services/student/highlights'
import { useGuardados, useLoNuevo } from '@services/novedades/novedades'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { BotonIcono, PanelDesplegable, Pestanas, Vacio, useDesplegable } from './Desplegable'
import { Bookmark, NotebookPen, Sparkles, MessagesSquare } from 'lucide-react'

type Pestana = 'posts' | 'novedades' | 'notas'

export default function GuardadoBell({ orgslug, claro }: { orgslug: string; claro?: boolean }) {
  const nuevo = useLoNuevo()
  if (!nuevo) return null
  return <GuardadoDesplegable orgslug={orgslug} claro={claro} />
}

function GuardadoDesplegable({ orgslug, claro }: { orgslug: string; claro?: boolean }) {
  const session = useLHSession() as any
  const token = session?.data?.tokens?.access_token as string | undefined
  const d = useDesplegable({ ancho: 400, alPasar: true })
  const [pestana, setPestana] = useState<Pestana>('posts')
  const { guardados, cargando } = useGuardados(d.abierto)
  const { data: notas, isLoading: cargandoNotas } = useQuery<LessonHighlight[]>({
    queryKey: ['highlights', 'all'],
    queryFn: () => listAllHighlights(token),
    enabled: !!token && d.abierto && pestana === 'notas',
    staleTime: 30_000,
  })
  const posts = (guardados || []).filter((g) => g.tipo === 'post')
  const novedades = (guardados || []).filter((g) => g.tipo === 'novedad')
  const lecciones = useMemo(() => {
    const m = new Map<string, { nombre: string; activity: string; cuantas: number; ultima: LessonHighlight }>()
    for (const h of notas || []) {
      const k = h.activity_uuid || 'sin'
      const x = m.get(k)
      if (!x) m.set(k, { nombre: h.activity_name || 'Lección', activity: h.activity_uuid, cuantas: 1, ultima: h })
      else {
        x.cuantas++
        if ((h.updated_at || h.created_at) > (x.ultima.updated_at || x.ultima.created_at)) x.ultima = h
      }
    }
    return Array.from(m.values()).sort((a, b) => (b.ultima.updated_at || b.ultima.created_at).localeCompare(a.ultima.updated_at || a.ultima.created_at))
  }, [notas])

  const fila = (href: string, icono: React.ReactNode, titulo: string, sub: string, cuando: string, key: string | number) => (
    <li key={key}>
      <Link href={getUriWithOrg(orgslug, href)} onClick={d.cerrar} className="group/fila flex items-start gap-3 px-5 py-3">
        <span className="mt-0.5 w-6 flex justify-center text-[#6B7280] shrink-0 transition-colors duration-100 group-hover/fila:text-[#0b2da0]">{icono}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-[#1F2433] transition-colors duration-100 group-hover/fila:text-[#0b2da0]">{titulo}</span>
          {sub ? <span className="block text-[13px] text-[#6B7280] line-clamp-2">{sub}</span> : null}
          {cuando ? <span className="block mt-0.5 text-[12px] text-[#9AA1B2]">{cuando}</span> : null}
        </span>
      </Link>
    </li>
  )

  return (
    <>
      <BotonIcono d={d} etiqueta="Guardado" claro={claro}>
        <Bookmark size={19} />
      </BotonIcono>
      <PanelDesplegable d={d} titulo="Guardado">
        <Pestanas
          valor={pestana}
          onCambio={setPestana}
          opciones={[
            { id: 'posts', texto: 'Publicaciones' },
            { id: 'novedades', texto: 'Novedades' },
            { id: 'notas', texto: 'Notas' },
          ]}
        />
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {pestana === 'notas' ? (
            cargandoNotas && !notas ? (
              <p className="px-5 py-6 text-[13.5px] text-[#6B7280]">Cargando…</p>
            ) : lecciones.length ? (
              <ul className="py-1">
                {lecciones.map((l) =>
                  fila(
                    `/mis-notas#nota-${l.activity}`,
                    <NotebookPen size={17} />,
                    l.nombre,
                    l.ultima.note || `«${l.ultima.quote}»`,
                    `${l.cuantas} ${l.cuantas === 1 ? 'nota' : 'notas'} · ${haceCuanto(l.ultima.updated_at || l.ultima.created_at)}`,
                    l.activity
                  )
                )}
              </ul>
            ) : (
              <Vacio titulo="Sin notas todavía" texto="Subraya o anota algo en una lección y lo tendrás aquí a mano." />
            )
          ) : cargando && !guardados ? (
            <p className="px-5 py-6 text-[13.5px] text-[#6B7280]">Cargando…</p>
          ) : (pestana === 'posts' ? posts : novedades).length ? (
            <ul className="py-1">
              {(pestana === 'posts' ? posts : novedades).map((g) =>
                fila(g.url || '/', pestana === 'posts' ? <MessagesSquare size={17} /> : <Sparkles size={17} />, g.titulo || 'Sin título', g.extracto, `Guardado ${haceCuanto(g.at)}`, g.id)
              )}
            </ul>
          ) : pestana === 'posts' ? (
            <Vacio titulo="Nada guardado" texto="Guarda publicaciones de la comunidad con el marcador y las tendrás aquí." />
          ) : (
            <Vacio titulo="Nada guardado" texto="Guarda una novedad de la escuela para volver a ella cuando quieras." />
          )}
        </div>
      </PanelDesplegable>
    </>
  )
}
