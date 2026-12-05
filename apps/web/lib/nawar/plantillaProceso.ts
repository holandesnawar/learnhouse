/**
 * La plantilla de un proceso (05/12/2026) y los procesos propuestos para el
 * mapa del manual. Usuario: «se me hace difícil crear los procesos… si me
 * dieses títulos igual puedo ordenarme» y, con un vídeo: propósito, alcance,
 * responsables, consecuencias y paso a paso.
 *
 * - PLANTILLA_PROCESO: las cinco preguntas como títulos, en HTML para el
 *   editor (Tiptap lo convierte). Lo de debajo de cada título es ayuda que
 *   se escribe encima.
 * - PROPUESTOS: los títulos que se le propusieron por área. En el mapa salen
 *   con borde discontinuo («por escribir») y al tocarlos se crea el proceso
 *   con su nombre, su área y la plantilla.
 * Puro, con test (__tests__/plantillaProceso.test.ts).
 */

export const PARTES_PROCESO = [
  'Para qué sirve',
  'Cuándo se usa',
  'Quién hace qué',
  'Qué pasa si no se hace',
  'Paso a paso',
] as const

export const PLANTILLA_PROCESO = [
  '<h2>1. Para qué sirve</h2>',
  '<p><em>Una frase: qué consigue este proceso.</em></p>',
  '<h2>2. Cuándo se usa</h2>',
  '<p><em>Cuándo empieza y cuándo acaba. Y cuándo NO se usa.</em></p>',
  '<h2>3. Quién hace qué</h2>',
  '<ul><li><p><strong>Lo hace:</strong> </p></li><li><p><strong>Lo revisa:</strong> </p></li><li><p><strong>Si hay dudas, pregunta a:</strong> </p></li></ul>',
  '<h2>4. Qué pasa si no se hace</h2>',
  '<p><em>Lo que se pierde: un lead que se enfría, un alumno que se siente solo, una cifra que sale mal…</em></p>',
  '<h2>5. Paso a paso</h2>',
  '<ol><li><p>Primer paso: una sola acción.</p></li><li><p>Segundo paso.</p></li><li><p>Tercer paso.</p></li></ol>',
  '<blockquote><p>Ojo con esto: lo que suele salir mal.</p></blockquote>',
].join('')

export interface AreaPropuesta {
  area: string
  procesos: { titulo: string; primero?: boolean }[]
}

/** Los títulos que se le dieron el 05/12/2026. `primero` = por donde empezar. */
export const PROPUESTOS: AreaPropuesta[] = [
  {
    area: 'Ventas',
    procesos: [
      { titulo: 'La llamada de admisión', primero: true },
      { titulo: 'Los tres WhatsApp de cada llamada', primero: true },
      { titulo: 'Después de cada llamada', primero: true },
      { titulo: 'Un lead nuevo en sus primeras 48 horas' },
      { titulo: 'Seguimiento de quien no contesta' },
      { titulo: 'Crear un enlace de pago' },
      { titulo: 'Cambiar la hora o cancelar una llamada' },
      { titulo: 'Cuándo se descarta un lead' },
      { titulo: 'Las comisiones' },
    ],
  },
  {
    area: 'Clases',
    procesos: [
      { titulo: 'Después de la clase', primero: true },
      { titulo: 'Corregir tareas', primero: true },
      { titulo: 'Antes de la clase: preparar la sesión' },
      { titulo: 'Durante la clase: sala, pizarra y salas pequeñas' },
      { titulo: 'Cómo llevar un Spreekclub' },
      { titulo: 'Si falla la sala, el audio o la pantalla' },
      { titulo: 'Crear una clase nueva en el calendario' },
    ],
  },
  {
    area: 'Alumnos',
    procesos: [
      { titulo: 'Los primeros 7 días de un alumno nuevo', primero: true },
      { titulo: 'Un alumno que lleva 14 días sin avanzar', primero: true },
      { titulo: 'Responder consultas' },
      { titulo: 'Los check-in de las semanas 4, 8 y 12' },
      { titulo: 'Pausar la formación de un alumno' },
      { titulo: 'Un alumno que no puede entrar' },
      { titulo: 'Pedir un testimonio' },
    ],
  },
  {
    area: 'Dinero',
    procesos: [
      { titulo: 'Cuando no entra un pago a plazos', primero: true },
      { titulo: 'Dar de alta a quien pagó por otro sitio' },
      { titulo: 'Devoluciones y garantía de 15 días' },
      { titulo: 'Gastos y facturas del mes' },
    ],
  },
  {
    area: 'Marketing',
    procesos: [
      { titulo: 'De la idea al post publicado' },
      { titulo: 'Lanzar una campaña' },
      { titulo: 'Cerrar una campaña' },
      { titulo: 'La lectura de la semana' },
      { titulo: 'Escribir una novedad' },
    ],
  },
  {
    area: 'Formación',
    procesos: [
      { titulo: 'Añadir una lección nueva al curso' },
      { titulo: 'Un fallo avisado en un ejercicio' },
    ],
  },
  {
    area: 'Equipo',
    procesos: [
      { titulo: 'Incorporar a alguien nuevo' },
      { titulo: 'Poner el tema de la semana' },
      { titulo: 'Asignar y seguir tareas en Tableros' },
    ],
  },
]

/** Sin acentos, sin mayúsculas, sin puntuación y con espacios simples. */
export function normal(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** ¿Es la misma área? «Ventas» = «ventas» = «Ventas y llamadas». */
export function mismaArea(a: string, b: string): boolean {
  const x = normal(a)
  const y = normal(b)
  if (!x || !y) return false
  return x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ')
}

/** ¿Ya hay un proceso escrito con ese título (o casi)? */
export function yaEscrito(titulo: string, escritos: string[]): boolean {
  const t = normal(titulo)
  return escritos.some((e) => {
    const x = normal(e)
    return !!x && (x === t || x.includes(t) || t.includes(x))
  })
}

export interface DocMapa {
  id: number
  titulo: string
  seccion: string
  mio?: boolean
  porLeer?: boolean
}

export interface HojaMapa {
  clave: string
  titulo: string
  /** Un proceso escrito (con su id) o uno propuesto por escribir. */
  id?: number
  propuesto?: boolean
  primero?: boolean
  porLeer?: boolean
}

export interface RamaMapa {
  area: string
  escritos: number
  porEscribir: number
  hojas: HojaMapa[]
}

/**
 * Las ramas del mapa: una por área, con sus procesos escritos y, si
 * `conPropuestos`, los propuestos que aún no están. Primero las áreas
 * propuestas en su orden, luego las que se inventó el equipo; «Otros» al final.
 */
export function ramasDelMapa(
  docs: DocMapa[],
  conPropuestos: boolean
): RamaMapa[] {
  const ramas: RamaMapa[] = []
  const rama = (area: string) => {
    let r = ramas.find((x) => mismaArea(x.area, area))
    if (!r) {
      r = { area, escritos: 0, porEscribir: 0, hojas: [] }
      ramas.push(r)
    }
    return r
  }
  if (conPropuestos) for (const p of PROPUESTOS) rama(p.area)
  for (const d of docs) {
    const r = rama(d.seccion?.trim() || 'Otros')
    r.escritos++
    r.hojas.push({
      clave: `d${d.id}`,
      titulo: d.titulo,
      id: d.id,
      porLeer: !!(d.mio && d.porLeer),
    })
  }
  if (conPropuestos) {
    for (const p of PROPUESTOS) {
      const r = rama(p.area)
      const titulos = docs.map((d) => d.titulo)
      for (const pr of p.procesos) {
        if (yaEscrito(pr.titulo, titulos)) continue
        r.porEscribir++
        r.hojas.push({
          clave: `p${normal(p.area)}-${normal(pr.titulo)}`,
          titulo: pr.titulo,
          propuesto: true,
          primero: pr.primero,
        })
      }
    }
  }
  const otros = ramas.filter((r) => normal(r.area) === 'otros')
  return [
    ...ramas.filter((r) => normal(r.area) !== 'otros' && r.hojas.length),
    ...otros.filter((r) => r.hojas.length),
  ]
}

/** Reparte las ramas a izquierda y derecha para que pesen parecido. */
export function repartir<T extends { hojas: unknown[] }>(
  ramas: T[]
): { izquierda: T[]; derecha: T[] } {
  const izquierda: T[] = []
  const derecha: T[] = []
  let pi = 0
  let pd = 0
  for (const r of ramas) {
    const peso = Math.max(1, r.hojas.length) + 1
    if (pd <= pi) {
      derecha.push(r)
      pd += peso
    } else {
      izquierda.push(r)
      pi += peso
    }
  }
  return { izquierda, derecha }
}
