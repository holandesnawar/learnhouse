/**
 * Las carpetas de Procesos (16/12/2026). Pedido: "algo que se vaya abriendo,
 * estilo carpetas de Drive: primero los temas (alumnos, administración,
 * ventas) con el número de dentro, y al abrir, algo más específico, y dentro
 * algo más".
 *
 * No hay tabla de carpetas: la carpeta de un proceso es su `seccion`, escrita
 * como una ruta con «/» («Alumnos / Atención al alumno»). Una carpeta existe
 * mientras tenga algún proceso dentro (o en una subcarpeta). Lo de antes, sin
 * «/», es una carpeta de primer nivel y sigue igual. Puro, con test.
 */

export const SEPARADOR = ' / '

/** «Alumnos /  Atención» → ['Alumnos', 'Atención']. Vacío = sin carpeta. */
export function rutaDe(seccion?: string | null): string[] {
  return (seccion || '')
    .split('/')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

/** La forma guardada: las partes unidas con « / ». */
export function unirRuta(partes: string[]): string {
  return partes.map((p) => p.replace(/\//g, '-').trim()).filter(Boolean).join(SEPARADOR)
}

/** Lo que se escribe en el campo «Carpeta», ya ordenado. */
export function limpiarCarpeta(texto: string): string {
  return unirRuta(rutaDe(texto))
}

export type Carpeta<D> = {
  nombre: string
  /** La ruta entera, la clave para recordar si está abierta. */
  ruta: string
  nivel: number
  carpetas: Carpeta<D>[]
  docs: D[]
  /** Procesos dentro, contando las subcarpetas. */
  total: number
}

const SIN_CARPETA = 'Otros'

/**
 * El árbol. Las carpetas van por orden alfabético (sin tildes ni mayúsculas) y
 * «Otros» (los procesos sin carpeta) al final; dentro de cada carpeta, primero
 * sus subcarpetas y luego sus procesos, en el orden en que llegan.
 */
export function arbol<D extends { seccion?: string | null }>(
  docs: D[],
  vacias: string[] = []
): Carpeta<D>[] {
  const raiz: Carpeta<D> = { nombre: '', ruta: '', nivel: -1, carpetas: [], docs: [], total: 0 }
  // Las carpetas creadas a mano, aunque estén vacías (16/12/2026).
  for (const v of vacias) {
    let actual = raiz
    const partes = rutaDe(v)
    partes.forEach((nombre, i) => {
      let hija = actual.carpetas.find((c) => normal(c.nombre) === normal(nombre))
      if (!hija) {
        hija = { nombre, ruta: unirRuta(partes.slice(0, i + 1)), nivel: i, carpetas: [], docs: [], total: 0 }
        actual.carpetas.push(hija)
      }
      actual = hija
    })
  }
  for (const d of docs) {
    const ruta = rutaDe(d.seccion)
    const partes = ruta.length ? ruta : [SIN_CARPETA]
    let actual = raiz
    actual.total++
    partes.forEach((nombre, i) => {
      const clave = normal(nombre)
      let hija = actual.carpetas.find((c) => normal(c.nombre) === clave)
      if (!hija) {
        hija = {
          nombre,
          ruta: unirRuta(partes.slice(0, i + 1)),
          nivel: i,
          carpetas: [],
          docs: [],
          total: 0,
        }
        actual.carpetas.push(hija)
      }
      hija.total++
      actual = hija
    })
    actual.docs.push(d)
  }
  ordenar(raiz)
  return raiz.carpetas
}

function ordenar<D>(c: Carpeta<D>) {
  c.carpetas.sort((a, b) => {
    if (a.nivel === 0 && a.nombre === SIN_CARPETA) return 1
    if (b.nivel === 0 && b.nombre === SIN_CARPETA) return -1
    return normal(a.nombre).localeCompare(normal(b.nombre), 'es', { numeric: true })
  })
  c.carpetas.forEach(ordenar)
}

export function normal(t: string): string {
  return (t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/** Las rutas de la carpeta de un proceso y de todas las de encima. */
export function rutasHasta(seccion?: string | null): string[] {
  const partes = rutaDe(seccion)
  const p = partes.length ? partes : [SIN_CARPETA]
  return p.map((_, i) => unirRuta(p.slice(0, i + 1)))
}

/** Todas las carpetas que existen (para el campo «Carpeta» del editor). */
export function todasLasCarpetas(secciones: (string | null | undefined)[]): string[] {
  const out = new Set<string>()
  for (const s of secciones) {
    const p = rutaDe(s)
    p.forEach((_, i) => out.add(unirRuta(p.slice(0, i + 1))))
  }
  return Array.from(out).sort((a, b) => normal(a).localeCompare(normal(b), 'es', { numeric: true }))
}

/** ¿`ruta` es `de` o está dentro de ella? (sin mayúsculas ni tildes) */
export function dentroDe(ruta: string, de: string): boolean {
  const a = rutaDe(ruta).map(normal)
  const b = rutaDe(de).map(normal)
  return b.length > 0 && a.length >= b.length && b.every((x, i) => a[i] === x)
}

/** El último trozo de la ruta: «Alumnos / Consultas» → «Consultas». */
export function nombreDe(ruta: string): string {
  const p = rutaDe(ruta)
  return p[p.length - 1] || ''
}

/** La carpeta de encima: «Alumnos / Consultas» → «Alumnos». */
export function padreDe(ruta: string): string {
  return unirRuta(rutaDe(ruta).slice(0, -1))
}

/** El cuaderno de un proceso: su carpeta de primer nivel (28/12/2026). */
export function cuadernoDe(seccion?: string | null): string {
  return rutaDe(seccion)[0] || SIN_CARPETA
}
