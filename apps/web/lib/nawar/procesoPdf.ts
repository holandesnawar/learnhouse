/**
 * El PDF de marca de cada proceso (16/12/2026).
 *
 * Pedido: "la versión PDF adjunta de marca, para tener 2 en 1: si lo piden,
 * aquí está su proceso y su PDF". El PDF no se guarda: «Descargar PDF» lo
 * monta con el texto de ese momento y el navegador lo guarda como PDF (así
 * nunca se queda viejo). La misma hoja de estilo la usa el programa que
 * sacó los primeros PDF con Playwright, para que salgan iguales.
 *
 * Puro: solo textos y la hoja de estilo.
 */

import { BRAND } from '@/lib/brand'

export type DatosPdf = {
  titulo: string
  seccion?: string
  resumen?: string
  responsable?: string
  /** ISO o fecha legible. */
  version?: string
}

const escapar = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export function fechaLarga(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** El nombre del archivo que propone el navegador al guardar. */
export function nombreArchivo(titulo: string): string {
  const limpio = (titulo || 'Proceso')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return `Proceso - ${limpio} - Holandés Nawar`
}

/** La cabecera azul y la tabla de control del documento. */
export function cabeceraHtml(d: DatosPdf, logo: string = BRAND.logo.oscuro): string {
  const filas: [string, string][] = [
    ['Área', d.seccion || 'General'],
    ['Versión', d.version ? fechaLarga(d.version) : ''],
    ['Responsable', d.responsable || 'Dirección'],
    ['Revisión', 'Cada 3 meses o cuando cambie el proceso'],
  ]
  return `
  <header class="pdf-cab">
    <div class="pdf-cab-luz"></div>
    <div class="pdf-cab-fila">
      <img class="pdf-logo" src="${escapar(logo)}" alt="Holandés Nawar" />
      <span class="pdf-etq">Procedimiento interno</span>
    </div>
    ${d.seccion ? `<p class="pdf-area">${escapar(d.seccion)}</p>` : ''}
    <h1 class="pdf-titulo">${escapar(d.titulo)}</h1>
    ${d.resumen ? `<p class="pdf-resumen">${escapar(d.resumen)}</p>` : ''}
  </header>
  <table class="pdf-control">
    <tbody>
      <tr>${filas.map(([k]) => `<th>${escapar(k)}</th>`).join('')}</tr>
      <tr>${filas.map(([, v]) => `<td>${escapar(v)}</td>`).join('')}</tr>
    </tbody>
  </table>`
}

/**
 * La hoja de estilo. Todo va dentro de `.pdf-doc`, con su página con nombre
 * (`page: proceso`), así no toca cómo se imprime nada más de la escuela.
 */
export const CSS_PDF = `
@page proceso {
  size: A4;
  margin: 16mm 0 18mm;
  @bottom-left {
    padding-left: 16mm;
    content: "Holandés Nawar · Procedimiento interno";
    font: 500 8pt Inter, system-ui, sans-serif;
    color: #7A8199;
  }
  @bottom-right {
    padding-right: 16mm;
    content: "Página " counter(page) " de " counter(pages);
    font: 500 8pt Inter, system-ui, sans-serif;
    color: #7A8199;
  }
}
@page proceso:first { margin-top: 0; }
.pdf-doc {
  page: proceso;
  font-family: var(--font-inter, Inter), system-ui, sans-serif;
  color: #1A2040;
  font-size: 10.5pt;
  line-height: 1.6;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  background: #fff;
  padding: 0 16mm;
}
.pdf-doc * { box-sizing: border-box; }
.pdf-cab {
  position: relative;
  overflow: hidden;
  margin: 0 -16mm;
  padding: 13mm 16mm 11mm;
  background-color: #1D0084;
  background-image:
    radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px),
    radial-gradient(circle 520px at 100% 0%, rgba(11,109,240,0.45) 0%, transparent 65%),
    radial-gradient(circle 420px at 0% 100%, rgba(11,109,240,0.2) 0%, transparent 65%);
  background-size: 22px 22px, auto, auto;
  color: #fff;
}
.pdf-cab-fila { display: flex; align-items: center; justify-content: space-between; }
.pdf-logo { height: 34px; width: auto; }
.pdf-etq {
  font-size: 7.5pt; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase;
  color: #CFE3FF; border: 1px solid rgba(207,227,255,0.45); border-radius: 999px; padding: 3px 10px;
}
.pdf-area {
  margin: 9mm 0 0; font-size: 8.5pt; font-weight: 600; letter-spacing: 0.08em;
  text-transform: uppercase; color: #4da3ff;
}
.pdf-titulo {
  margin: 2mm 0 0; font-family: var(--font-poppins, Poppins), system-ui, sans-serif;
  font-weight: 700; font-size: 22pt; line-height: 1.15; color: #fff;
}
.pdf-resumen { margin: 3mm 0 0; font-size: 11pt; color: rgba(255,255,255,0.88); max-width: 150mm; }
.pdf-control { width: 100%; border-collapse: collapse; margin: 6mm 0 7mm; font-size: 8.5pt; }
.pdf-control th {
  text-align: left; font-weight: 600; color: #6B7393; padding: 0 3mm 1.2mm 0;
  border-bottom: 1px solid #DDE6F5;
}
.pdf-control td { padding: 1.6mm 3mm 0 0; color: #1A2040; font-weight: 500; vertical-align: top; }
.pdf-doc .pdf-cuerpo h2 {
  font-family: var(--font-poppins, Poppins), system-ui, sans-serif;
  font-size: 13pt; font-weight: 700; color: #1D0084; margin: 7mm 0 2.5mm;
  padding-bottom: 1.5mm; border-bottom: 2px solid #E3EDFF;
  break-after: avoid;
}
.pdf-doc .pdf-cuerpo h2:first-child { margin-top: 0; }
.pdf-doc .pdf-cuerpo h3 { font-size: 11pt; font-weight: 700; color: #0a1656; margin: 5mm 0 2mm; break-after: avoid; }
.pdf-doc .pdf-cuerpo p { margin: 0 0 2.5mm; }
.pdf-doc .pdf-cuerpo strong { color: #0a1656; font-weight: 700; }
.pdf-doc .pdf-cuerpo a { color: #025dc7; text-decoration: none; }
.pdf-doc .pdf-cuerpo ul, .pdf-doc .pdf-cuerpo ol { margin: 0 0 3mm; padding: 0; list-style: none; }
.pdf-doc .pdf-cuerpo li { position: relative; padding-left: 7mm; margin: 0 0 1.8mm; break-inside: avoid; }
.pdf-doc .pdf-cuerpo li p { margin: 0; }
.pdf-doc .pdf-cuerpo ul > li::before {
  content: ""; position: absolute; left: 1.6mm; top: 2.6mm;
  width: 1.6mm; height: 1.6mm; border-radius: 50%; background: #4da3ff;
}
.pdf-doc .pdf-cuerpo ol { counter-reset: paso; }
.pdf-doc .pdf-cuerpo ol > li { counter-increment: paso; }
.pdf-doc .pdf-cuerpo ol > li::before {
  content: counter(paso); position: absolute; left: 0; top: 0.4mm;
  width: 5mm; height: 5mm; border-radius: 50%; border: 1px solid #C9D4EC;
  font-size: 7.5pt; font-weight: 700; color: #1D0084; text-align: center; line-height: 4.8mm;
}
.pdf-doc .pdf-cuerpo li ul, .pdf-doc .pdf-cuerpo li ol { margin-top: 1.5mm; }
.pdf-doc .pdf-cuerpo blockquote {
  margin: 0 0 3mm; padding: 2.5mm 4mm; background: #FFFBF2; border-left: 3px solid #E4B252;
  color: #5E4A1E; border-radius: 0 6px 6px 0;
}
.pdf-doc .pdf-cuerpo table { width: 100%; border-collapse: collapse; margin: 0 0 3mm; font-size: 9.5pt; }
.pdf-doc .pdf-cuerpo td, .pdf-doc .pdf-cuerpo th { border: 1px solid #DDE6F5; padding: 1.5mm 2mm; text-align: left; vertical-align: top; }
.pdf-doc .pdf-cuerpo th { background: #F0F5FF; }
.pdf-doc .pdf-cuerpo img { max-width: 100%; max-height: 90mm; }
.pdf-firma {
  margin-top: 9mm; padding-top: 3mm; border-top: 1px solid #DDE6F5;
  font-size: 8.5pt; color: #6B7393;
}
`
