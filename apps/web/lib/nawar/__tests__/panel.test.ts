import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { CURSO_FORMACION_UUID } from '../cursos'
import { barraAdmin, buscarPaginas, dondeEstoy, hojas, seccionDeRuta, seccionesDe, seccionesNuevas } from '../panel'

const ADMIN = seccionesDe({ admin: true, tareas: true, retos: true })
const PROFE = seccionesDe({ admin: false, tareas: true })
const MONITOR = seccionesDe({ admin: false, monitor: true, tareas: true })
const estoy = (s: typeof ADMIN, dir: string) => {
  const [r, q] = dir.split('?')
  const d = dondeEstoy(s, r, q ? `?${q}` : '')
  return d ? `${d.seccion.id}/${d.hoja.id}` : null
}

describe('un solo Panel', () => {
  test('siete entradas para el administrador; cuatro, sin ventas ni dinero, para el equipo', () => {
    expect(ADMIN.map((s) => s.label)).toEqual(['Inicio', 'Ventas', 'Alumnos', 'Clases', 'Equipo', 'Dinero', 'Ajustes'])
    for (const s of [PROFE, MONITOR]) {
      expect(s.map((x) => x.label)).toEqual(['Inicio', 'Alumnos', 'Clases', 'Equipo'])
      // Nada que lleve a /dash: ahí no entran.
      expect(s.flatMap(hojas).filter((h) => h.href.startsWith('/dash'))).toEqual([])
    }
  })

  test('cada sección de /dash/estadisticas tiene su sitio, sin caer en Estadísticas por defecto', () => {
    const src = readFileSync(new URL('../../../components/Dashboard/Pages/Estadisticas/EstadisticasPage.tsx', import.meta.url), 'utf8')
    const tabs = Array.from(src.matchAll(/^ {2}'?([a-z-]+)'?: \{ titulo/gm)).map((m) => m[1])
    expect(tabs.length).toBeGreaterThan(30)
    // Las tres de Dinero nuevas solo salen en el Panel nuevo (abajo).
    for (const t of tabs.filter((x) => !['dinero', 'cobros', 'gastos-mes'].includes(x))) {
      const d = estoy(ADMIN, `/dash/estadisticas?tab=${t}`)
      expect(d).not.toBeNull()
      if (t !== 'numeros') expect(`${t}: ${d}`).not.toBe(`${t}: inicio/numeros`)
    }
  })

  test('la barra del administrador enseña todas las páginas, una vez cada una', () => {
    const filas = barraAdmin(ADMIN).flatMap((b) => b.filas)
    const enBarra = filas.flatMap((f) => [f.pagina.id, ...f.juntas])
    expect([...enBarra].sort()).toEqual(ADMIN.flatMap(hojas).map((h) => h.id).sort())
    expect(new Set(enBarra).size).toBe(enBarra.length)
    // Dentro de un bloque, dos filas nunca se llaman igual.
    for (const b of barraAdmin(ADMIN)) expect(new Set(b.filas.map((f) => f.label)).size).toBe(b.filas.length)
  })

  test('cada página se reconoce a sí misma y ninguna sale dos veces', () => {
    for (const s of [ADMIN, PROFE, MONITOR]) {
      const todas = s.flatMap((x) => hojas(x).map((h) => ({ x, h })))
      for (const { x, h } of todas) expect(estoy(s, h.href)).toBe(`${x.id}/${h.id}`)
      expect(new Set(todas.map((t) => t.h.href)).size).toBe(todas.length)
    }
  })

  test('las direcciones de antes caen en su sitio', () => {
    expect(estoy(ADMIN, '/equipo?vista=alumnos')).toBe('alumnos/para-hoy')
    expect(estoy(ADMIN, '/equipo?vista=alumnos&ver=notas')).toBe('alumnos/notas')
    expect(estoy(ADMIN, '/seguimiento')).toBe('alumnos/seguimiento')
    expect(estoy(ADMIN, '/equipo/chat/abc')).toBe('equipo/chat')
    expect(estoy(ADMIN, '/tableros?t=3&tarjeta=9')).toBe('equipo/tableros')
    expect(estoy(ADMIN, '/dash/courses/course/x/general')).toBe('clases/cursos')
    expect(estoy(ADMIN, '/dash/users/settings/usergroups')).toBe('alumnos/usuarios')
    expect(estoy(ADMIN, '/dash/estadisticas?tab=clientes&pagina=2')).toBe('dinero/clientes')
    expect(estoy(ADMIN, '/dash')).toBe('inicio/hoy')
    expect(estoy(PROFE, '/equipo?vista=calendario')).toBe('clases/calendario')
    expect(estoy(ADMIN, '/community/x')).toBeNull()
  })

  test('una clase abierta desde el Panel enciende Clases; la formación, no', () => {
    expect(seccionDeRuta('/sala/abc')).toBe('clases')
    expect(seccionDeRuta('/course/otra')).toBe('clases')
    expect(seccionDeRuta(`/course/${CURSO_FORMACION_UUID}`)).toBeNull()
    expect(seccionDeRuta('/mensajes')).toBeNull()
  })

  test('el monitor sin tableros compartidos no los ve; con uno, sí', () => {
    const ids = (s: typeof ADMIN) => s.flatMap(hojas).map((h) => h.id)
    expect(ids(MONITOR)).not.toContain('tableros')
    expect(ids(seccionesDe({ admin: false, monitor: true, tableros: true }))).toContain('tableros')
    expect(ids(MONITOR)).not.toContain('grabaciones')
  })

  test('el buscador encuentra por nombre, sin tildes y por lo que hace', () => {
    expect(buscarPaginas(ADMIN, 'matri')[0].pagina.id).toBe('matriculas')
    expect(buscarPaginas(ADMIN, 'calendly')[0].pagina.id).toBe('llamadas')
    expect(buscarPaginas(ADMIN, 'rubrica')[0].pagina.id).toBe('tareas-semana')
    expect(buscarPaginas(ADMIN, 'sop')[0].pagina.id).toBe('procesos')
    expect(buscarPaginas(PROFE, 'facturas')).toEqual([])
    expect(buscarPaginas(ADMIN, '  ')).toEqual([])
  })
})

describe('el Panel nuevo (en pruebas)', () => {
  const NUEVO = seccionesNuevas({ admin: true, tareas: true, retos: true })
  const DE_PROFE = seccionesNuevas({ admin: false, tareas: true })
  test('ocho secciones arriba como mucho y pocas páginas al lado', () => {
    expect(NUEVO.length).toBeLessThanOrEqual(8)
    expect(DE_PROFE.map((s) => s.id)).toEqual(['inicio', 'clases', 'alumnos', 'equipo'])
    expect(DE_PROFE.flatMap(hojas).filter((h) => h.href.startsWith('/dash'))).toEqual([])
  })
  test('cada página se reconoce a sí misma y ninguna sale dos veces', () => {
    for (const s of [NUEVO, DE_PROFE]) {
      const todas = s.flatMap((x) => hojas(x).map((h) => ({ x, h })))
      for (const { x, h } of todas) expect(estoy(s, h.href)).toBe(`${x.id}/${h.id}`)
      expect(new Set(todas.map((t) => t.h.href)).size).toBe(todas.length)
    }
  })
  test('ninguna página del Panel de antes se queda sin sitio', () => {
    for (const h of ADMIN.flatMap(hojas)) expect(`${h.id}: ${estoy(NUEVO, h.href)}`).not.toBe(`${h.id}: null`)
  })
  test('cada página tiene su fila: ninguna junta otras', () => {
    expect(NUEVO.flatMap((s) => s.paginas).filter((x) => x.sub)).toEqual([])
    // Lo que el usuario echó en falta el 28/12.
    for (const id of ['canales', 'puntos', 'resenas', 'reportes', 'seguimiento', 'camino', 'grupos', 'plazos', 'facturas', 'guion', 'enfoque', 'recursos-venta']) expect(NUEVO.flatMap((s) => s.paginas).some((x) => x.id === id)).toBe(true)
  })
  test('tocar «Equipo» abre quién tiene qué, no el chat', () => {
    expect(NUEVO.find((s) => s.id === 'equipo')?.paginas[0].id).toBe('equipo-hoy')
  })
  test('lo viejo de Dinero enciende lo nuevo', () => {
    expect(estoy(NUEVO, '/dash/estadisticas?tab=clientes')).toBe('dinero/cobros')
    for (const t of ['plazos', 'facturas']) expect(estoy(NUEVO, `/dash/estadisticas?tab=${t}`)).toBe(`dinero/${t}`)
    expect(estoy(NUEVO, '/dash/estadisticas?tab=gastos')).toBe('dinero/gastos-mes')
  })
})
