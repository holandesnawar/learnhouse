'use client'
import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getSemanas } from '@services/tareas/tareas'
import { ajustesDirecto, CURSO_CLASE_SEMANAL_UUID } from '@/lib/nawar/cursos'
import { eventosDeClases, type EventoClase } from '@/lib/nawar/clasesCalendario'
import { useCursosEnDirecto } from './useCursosEnDirecto'

/** Los eventos que hay escritos a mano en la configuración de la escuela. */
export function leerEventos<T = any>(org: any): T[] {
  const e = org?.config?.config?.customization?.events || org?.config?.config?.events
  return Array.isArray(e?.events) ? e.events : []
}

/**
 * Las clases en directo de esta persona como eventos del calendario
 * (25/12/2026). Usa la misma caché que la página de cada clase (`claveSemanas`).
 * `conGrupo`: el equipo ve las dos «Masterclass»; con su etiqueta las distingue.
 */
export function useClasesCalendario(manuales: any[], conGrupo = false): EventoClase[] {
  const org = useOrg() as any
  const token: string = (useLHSession() as any)?.data?.tokens?.access_token || ''
  const { data: cursos } = useCursosEnDirecto()
  const lista = cursos || []
  const consultas = useQueries({
    queries: lista.map((c) => ({
      queryKey: ['tareas', 'semanas', c.uuid.replace(/^course_/, '')],
      queryFn: () => getSemanas(c.uuid, token),
      enabled: !!token,
      staleTime: 30_000,
      retry: 1,
    })),
  })
  const listas = consultas.map((q) => (q.data as any)?.semanas)
  const firma = JSON.stringify([listas.map((s) => (s || []).map((x: any) => [x.id, x.fecha, x.tema])), manuales, lista, conGrupo])
  const config = org?.config?.config
  return useMemo(
    () =>
      eventosDeClases(
        lista.flatMap((c, i) => {
          if (!listas[i]) return []
          const a = ajustesDirecto(config, c.uuid)
          const recuadro: any = a.banner || (c.uuid.replace(/^course_/, '') === CURSO_CLASE_SEMANAL_UUID ? config?.weekly_class_banner : null)
          return [{ uuid: c.uuid, nombre: conGrupo && a.etiqueta ? `${c.nombre} · ${a.etiqueta}` : c.nombre, recuadro, semanas: listas[i] }]
        }),
        manuales
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [firma, config]
  )
}
