import { describe, expect, test } from 'bun:test'
import { apartadosDe, buscarEnProcesos, clavesDe, procesoDe, situacionesDe } from '../fichaProceso'

const SENCILLO = `## En corto
- **Quién**: el closer.

## Paso a paso
### 1. Llama
- **Si contesta**: preséntate.

## 4. Si no paga en la llamada
Un «sí» sin pagar se enfría. Luego:

## Si pasa esto
- **Le falla la tarjeta**: suele ser el límite de su banco. Que pruebe con **iDEAL**.
- **Pide un descuento** no lo decides tú.
- Sin negrita no es una duda.

## Está bien hecho cuando
- **Nadie** se queda sin fecha.`

const t = (text: string, bold = false) => ({ type: 'text', text, ...(bold ? { marks: [{ type: 'bold' }] } : {}) })
const JSON_ = JSON.stringify({
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [t('Si pasa esto')] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [t('No contesta', true), t(': un WhatsApp '), t('corto', true), t('.')] }] }] },
    { type: 'heading', attrs: { level: 3 }, content: [t('Si dejó una señal')] },
  ],
})
const doc = (id: number, titulo: string, texto: string) => ({ id, titulo, texto, seccion: 'Ventas', resumen: '' }) as any
const DOCS = [doc(1, 'Cómo cobrar', SENCILLO), doc(2, 'Del lead a la llamada', JSON_), doc(3, 'Alta de un alumno', '## Paso a paso\n- Ha pagado y entra.')]

describe('ficha de un proceso', () => {
  test('las dudas salen del texto, con su respuesta', () => {
    expect(situacionesDe(SENCILLO)).toEqual([
      { pregunta: 'Le falla la tarjeta', respuesta: 'Suele ser el límite de su banco. Que pruebe con **iDEAL**.' },
      { pregunta: 'Pide un descuento', respuesta: 'No lo decides tú.' },
      { pregunta: 'Si no paga en la llamada', respuesta: 'Un «sí» sin pagar se enfría.', ver: '4. Si no paga en la llamada' },
    ])
    expect(situacionesDe(JSON_)).toEqual([
      { pregunta: 'No contesta', respuesta: 'Un WhatsApp **corto**.' },
      { pregunta: 'Si dejó una señal', respuesta: '', ver: 'Si dejó una señal' },
    ])
    expect(situacionesDe('')).toEqual([])
  })
  test('los apartados', () => {
    expect(apartadosDe(SENCILLO)).toContain('1. Llama')
    expect(apartadosDe(JSON_)).toEqual(['Si pasa esto', 'Si dejó una señal'])
  })
  test('se busca como se pregunta', () => {
    expect(clavesDe('¿Qué hago si no paga?')).toEqual(['pag'])
    expect(clavesDe('pagos')).toEqual(['pag'])
    const r = buscarEnProcesos('¿Qué hago si no paga?', DOCS)
    expect(r.respuestas[0].pregunta).toBe('Si no paga en la llamada')
    expect(r.respuestas.length).toBe(1)
    expect(r.docs.map((d) => d.id)).toContain(3)
    expect(buscarEnProcesos('paga', [doc(4, 'Otro', 'La página de inicio')]).docs).toEqual([])
    expect(buscarEnProcesos('falla su tarjeta', DOCS).respuestas[0].pregunta).toBe('Le falla la tarjeta')
    expect(buscarEnProcesos('no contesta', DOCS).respuestas[0].doc.id).toBe(2)
    expect(buscarEnProcesos('descuentos', DOCS).respuestas[0].pregunta).toBe('Pide un descuento')
    expect(buscarEnProcesos('zapato', DOCS)).toEqual({ respuestas: [], docs: [] })
  })
  test('un paso que lleva a otro proceso', () => {
    expect(procesoDe('proceso:como cobrar', DOCS)?.id).toBe(1)
    expect(procesoDe('proceso:otro', DOCS)).toBeUndefined()
    expect(procesoDe('/equipo', DOCS)).toBeUndefined()
  })
})
