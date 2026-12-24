'use client'
/**
 * «Descargar PDF» de un proceso (16/12/2026): monta el documento con la marca
 * (cabecera azul, tabla de control, pie con las páginas) colgado del cuerpo
 * de la página y abre la ventana de imprimir del navegador, con el nombre del
 * archivo ya puesto. Ahí se elige «Guardar como PDF». Se hace con el texto de
 * ese momento, así el PDF nunca se queda viejo. Estilos en `lib/nawar/procesoPdf.ts`.
 */
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import dynamic from 'next/dynamic'
import { FileDown } from 'lucide-react'
import { CSS_PDF, cabeceraHtml, fechaLarga, nombreArchivo } from '@/lib/nawar/procesoPdf'
import { esJson, htmlDeSencillo } from '@/lib/nawar/textoProceso'

const EditorTexto = dynamic(() => import('@components/Pages/Produccion/EditorDescripcion'), { ssr: false })

const CSS_IMPRIMIR = `
#proceso-pdf { display: none; }
@media print {
  html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
  body.imprimiendo-proceso > *:not(#proceso-pdf) { display: none !important; }
  body.imprimiendo-proceso #proceso-pdf { display: block !important; }
}
`

type Doc = {
  titulo: string
  seccion?: string
  resumen?: string
  texto: string
  actualizado_por?: string
  creado_por?: string
  cambiado_at?: string
  updated_at?: string
}

async function esperarImagenes(raiz: HTMLElement | null) {
  if (!raiz) return
  const imgs = Array.from(raiz.querySelectorAll('img'))
  // El documento está escondido hasta imprimir: una foto «lazy» no se pediría nunca.
  imgs.forEach((im) => {
    im.loading = 'eager'
  })
  await Promise.all(
    imgs.map((im) =>
      im.complete
        ? null
        : new Promise((r) => {
            im.onload = r
            im.onerror = r
            setTimeout(r, 4000)
          })
    )
  )
}

export default function BotonPdfProceso({ doc }: { doc: Doc }) {
  const [abierto, setAbierto] = useState(false)

  useEffect(() => {
    if (!abierto) return
    const tituloAntes = document.title
    document.body.classList.add('imprimiendo-proceso')
    document.title = nombreArchivo(doc.titulo)
    let terminado = false
    const terminar = () => {
      if (terminado) return
      terminado = true
      document.body.classList.remove('imprimiendo-proceso')
      document.title = tituloAntes
      setAbierto(false)
    }
    window.addEventListener('afterprint', terminar)
    const t = setTimeout(async () => {
      try {
        await (document as any).fonts?.ready
      } catch {
        /* sin más */
      }
      await esperarImagenes(document.getElementById('proceso-pdf'))
      window.print()
      // Si el navegador no avisa al cerrar la ventana de imprimir, se limpia igual.
      setTimeout(terminar, 1500)
    }, 700)
    return () => {
      clearTimeout(t)
      window.removeEventListener('afterprint', terminar)
      document.body.classList.remove('imprimiendo-proceso')
      document.title = tituloAntes
    }
  }, [abierto, doc.titulo])

  const version = doc.cambiado_at || doc.updated_at || ''
  const responsable = doc.actualizado_por || doc.creado_por || ''

  return (
    <>
      <button
        onClick={() => setAbierto(true)}
        disabled={abierto}
        title="Descargar este proceso en PDF, con la marca de la escuela"
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DDE3EF] text-[13px] font-semibold text-[#3B4262] hover:border-[#0b2da0] disabled:opacity-60"
      >
        <FileDown size={13} /> {abierto ? 'Preparando…' : 'PDF'}
      </button>
      {abierto && typeof document !== 'undefined'
        ? createPortal(
            <div id="proceso-pdf" className="pdf-doc">
              <style>{CSS_PDF + CSS_IMPRIMIR}</style>
              <div
                dangerouslySetInnerHTML={{
                  __html: cabeceraHtml({
                    titulo: doc.titulo,
                    seccion: doc.seccion,
                    resumen: doc.resumen,
                    responsable,
                    version,
                  }),
                }}
              />
              <div className="pdf-cuerpo">
                {esJson(doc.texto) ? (
                  <EditorTexto id={`pdf-${doc.texto.length}`} inicial={doc.texto} onCambio={() => {}} soloLeer clase="pdf-pm" />
                ) : (
                  <div dangerouslySetInnerHTML={{ __html: htmlDeSencillo(doc.texto) }} />
                )}
              </div>
              <p className="pdf-firma">
                Documento controlado. La versión vigente es la de Procesos, en la escuela.
                {version ? ` Última revisión: ${fechaLarga(version)}.` : ''} Descargado el{' '}
                {fechaLarga(new Date().toISOString())}.
              </p>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
