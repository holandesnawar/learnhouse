/**
 * «Más adelante» (24/12/2026): quien quiere empezar dentro de unos meses. Lo
 * que se pide al apartarlo y los días que se proponen. Los niveles son los
 * mismos que en el servidor (`services/panel/mas_adelante.py`).
 */

export type DatosMasAdelante = { mes: string; nivel: string; fecha: string; nota: string }

export const NIVELES_INTERES: { id: string; nombre: string }[] = [
  { id: 'a0-a1', nombre: 'A0-A1' },
  { id: 'a1-a2', nombre: 'A1-A2' },
  { id: 'a2-b1', nombre: 'A2-B1 o más' },
]

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const iso = (d: Date) => d.toISOString().slice(0, 10)
const sumar = (dia: string, n: number) => {
  const d = new Date(`${dia}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}

/** «2027-03» → «marzo de 2027» (sin el año si es el de `hoy`). */
export function nombreMes(mes: string, hoy = ''): string {
  const m = /^(\d{4})-(\d{2})$/.exec(mes || '')
  if (!m || !MESES[Number(m[2]) - 1]) return ''
  return hoy.slice(0, 4) === m[1] ? MESES[Number(m[2]) - 1] : `${MESES[Number(m[2]) - 1]} de ${m[1]}`
}

/** Los 12 meses siguientes al de hoy. */
export function mesesQueVienen(hoy: string): { id: string; nombre: string }[] {
  const [a, m] = hoy.split('-').map(Number)
  return Array.from({ length: 12 }, (_, i) => {
    const n = m + i // el mes que viene, contando desde 0
    const id = `${a + Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`
    return { id, nombre: nombreMes(id, hoy) }
  })
}

/** Cuándo volver a llamarle: tres semanas antes del mes en que quiere empezar
 *  (nunca antes de una semana); sin mes, en dos meses. */
export function fechaPropuesta(mes: string, hoy: string): string {
  if (!nombreMes(mes)) return sumar(hoy, 60)
  const antes = sumar(`${mes}-01`, -21)
  const pronto = sumar(hoy, 7)
  return antes > pronto ? antes : pronto
}

/** Lo que se lee en la tarjeta: «Quiere empezar en marzo · A1-A2». */
export function lineaMasAdelante(t: { empieza_mes?: string; nivel_interes?: string; en_lista_intermedio?: boolean }, hoy: string): string {
  if (t.en_lista_intermedio && !t.empieza_mes) return 'En la lista de espera de Holandés intermedio'
  const mes = nombreMes(t.empieza_mes || '', hoy)
  const nivel = NIVELES_INTERES.find((n) => n.id === t.nivel_interes)?.nombre || ''
  if (!mes && !nivel) return ''
  return [mes ? `Quiere empezar en ${mes}` : 'Quiere empezar más adelante', nivel].filter(Boolean).join(' · ')
}

/** Arriba de la columna «Más adelante» (27/12/2026): por qué curso esperan. Se
 *  toca uno y la columna enseña solo esos. El intermedio sale siempre: ahí caen
 *  solos los de la lista de espera de la web. */
export const FILTROS_NIVEL: { id: string; nombre: string }[] = [
  { id: '', nombre: 'Todos' },
  { id: 'a1-a2', nombre: 'Nivel intermedio' },
  { id: 'a0-a1', nombre: 'Principiantes' },
  { id: 'a2-b1', nombre: 'A2-B1 o más' },
]

export function filtrosDeNivel(tarjetas: { nivel_interes?: string }[]): { id: string; nombre: string; n: number }[] {
  return FILTROS_NIVEL.map((f) => ({ ...f, n: f.id ? tarjetas.filter((t) => t.nivel_interes === f.id).length : tarjetas.length })).filter(
    (f) => f.n || !f.id || f.id === 'a1-a2'
  )
}
