/**
 * Las clases en directo en el calendario (25/12/2026). Hasta hoy el calendario
 * del alumno solo enseñaba los eventos escritos a mano: su Masterclass del
 * martes no salía si nadie la apuntaba dos veces. Ahora salen solas, de las
 * semanas ya creadas de cada clase que ve ESA persona, más la próxima fecha si
 * su semana todavía no está creada (no en vacaciones).
 *
 * Si alguien ya había escrito el evento de esa clase ese mismo día, manda el
 * suyo y la clase no sale repetida (se compara sin el « · grupo » que ve el
 * equipo: si no, a él le salían dobles). Puro, con test.
 */
import { proximaFecha } from '@/lib/course/weeklyClass'
import { cubre, type EventoConRango } from '@/lib/nawar/vacaciones'
import { sinTildes } from '@/lib/nawar/buscar'
import { tipoDeClase } from '@/lib/nawar/visitaGuiada'

export type EventoClase = { id: string; title: string; date: string; time?: string; description?: string; clase: string; /** La sesión creada: se puede quitar. */ semana?: number }
export type ClaseParaCalendario = {
  uuid: string
  nombre: string
  /** El recuadro de la clase: qué días, a qué hora y con quién. */
  recuadro?: { next_weekday?: string; next_date?: string; schedule?: string; teacher?: string } | null
  semanas: { id: number; fecha?: string | null; tema?: string | null }[]
}
type Manual = EventoConRango & { title?: string }

const junto = (t: string) => sinTildes(t).replace(/[^a-z0-9]/g, '')

/** «19:00 (hora de España)» → «19:00». */
export const horaLimpia = (t?: string | null): string => {
  const m = /(\d{1,2})[:.h](\d{2})/.exec(t || '')
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''
}

/** ¿Ese evento escrito a mano ya es esta clase? */
export function esLaMisma(evento: Manual, nombreClase: string): boolean {
  const titulo = evento.title || ''
  if (!titulo) return false
  if (junto(titulo).includes(junto(nombreClase))) return true
  const tipo = tipoDeClase(nombreClase)
  return tipo !== 'semanal' && tipoDeClase(titulo) === tipo
}

export function eventosDeClases(clases: ClaseParaCalendario[], manuales: Manual[], ahora: Date = new Date()): EventoClase[] {
  const salida: EventoClase[] = []
  for (const c of clases) {
    const uuid = c.uuid.replace(/^course_/, '')
    const hora = horaLimpia(c.recuadro?.schedule)
    const profe = (c.recuadro?.teacher || '').trim()
    const poner = (id: string, fecha: string, tema: string, semana?: number) => {
      if (manuales.some((m) => m.tipo !== 'vacaciones' && m.date === fecha && esLaMisma(m, c.nombre.split(' · ')[0]))) return
      salida.push({
        id,
        title: tema ? `${c.nombre}: ${tema}` : c.nombre,
        date: fecha,
        time: hora || undefined,
        description: profe ? `Con ${profe}` : undefined,
        clase: `/course/${uuid}`,
        ...(semana ? { semana } : {}),
      })
    }
    const dias = new Set<string>()
    for (const s of c.semanas) {
      const f = (s.fecha || '').slice(0, 10)
      if (!f || dias.has(f)) continue
      dias.add(f)
      poner(`clase-${uuid}-${s.id}`, f, (s.tema || '').trim(), s.id)
    }
    const f = proximaFecha(c.recuadro?.next_weekday || '', c.recuadro?.next_date || '', ahora, Array.from(dias), c.recuadro?.schedule || '', (d) => manuales.some((m) => cubre(m, d)))
    if (f && !dias.has(f)) poner(`clase-${uuid}-proxima`, f, '')
  }
  return salida
}
