import { CERT_H, CERT_W } from './NawarCertificateArt'

/**
 * El certificado en PDF: el fondo y, encima, el lienzo con lo de ese alumno, los
 * MISMOS que se ven en pantalla. Se juntan aquí a mano. Hasta el 28/12/2026 se
 * sacaba con html2canvas de una copia de la página, y una copia de un lienzo sale
 * vacía: el PDF llegaba sin el nombre.
 */
export async function downloadCertificatePdf(
  node: HTMLElement | null,
  fileName = 'Certificado-Holandes-Nawar.pdf'
): Promise<void> {
  const fondo = node?.querySelector('img')
  const suyo = node?.querySelector('canvas')
  if (!fondo || !suyo) throw new Error('Certificate node not available')
  await fondo.decode()
  for (let i = 0; i < 50 && !suyo.dataset.listo; i++) await new Promise((r) => setTimeout(r, 100))
  if (!suyo.dataset.listo) throw new Error('Certificate not drawn yet')

  const papel = document.createElement('canvas')
  papel.width = CERT_W * 2
  papel.height = CERT_H * 2
  const ctx = papel.getContext('2d')
  if (!ctx) throw new Error('No canvas')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, papel.width, papel.height)
  ctx.drawImage(fondo, 0, 0, papel.width, papel.height)
  ctx.drawImage(suyo, 0, 0)

  const { default: jsPDF } = await import('jspdf')
  const pdf = new jsPDF('landscape', 'mm', 'a4')
  const ancho = pdf.internal.pageSize.getWidth()
  const alto = pdf.internal.pageSize.getHeight()
  const ratio = Math.min(ancho / CERT_W, alto / CERT_H)
  const w = CERT_W * ratio
  const h = CERT_H * ratio
  pdf.addImage(papel.toDataURL('image/jpeg', 0.95), 'JPEG', (ancho - w) / 2, (alto - h) / 2, w, h)
  pdf.save(fileName)
}

/** Nombre de archivo legible a partir del título de la formación. */
export function certificateFileName(certificationName?: string): string {
  const base = (certificationName || 'Certificado')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${base}-Holandes-Nawar.pdf`
}
