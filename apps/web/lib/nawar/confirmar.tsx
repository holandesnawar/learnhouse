'use client'

/**
 * "¿Seguro?" dibujado por la propia escuela, en vez de `window.confirm`.
 *
 * ⚠️ Por qué (28/09): el usuario decía "no me deja eliminar nada". En el
 * ordenador de pruebas borraba bien; lo que falla es el diálogo del navegador,
 * que algunos navegadores de móvil —la escuela instalada como app, el navegador
 * de dentro de Instagram— bloquean o contestan "no" solos. Entonces el botón
 * de borrar parece muerto. Este se pinta en la página y funciona en todos.
 *
 *   if (!(await confirmar('¿Borrar esta tarea?'))) return
 */

import React from 'react'
import { createRoot } from 'react-dom/client'

type Opciones = { boton?: string; peligro?: boolean; /** El de no hacerlo; de serie «Cancelar». */ no?: string }

function Dialogo({ texto, boton, no, peligro, fin }: { texto: string; boton: string; no: string; peligro: boolean; fin: (ok: boolean) => void }) {
  React.useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fin(false)
      if (e.key === 'Enter') fin(true)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [fin])
  return (
    <div
      className="confirmar-app fixed inset-0 z-[10050] flex items-end sm:items-center justify-center bg-black/40 p-3"
      onClick={() => fin(false)}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-[14.5px] text-gray-900 leading-relaxed whitespace-pre-line">{texto}</p>
        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            onClick={() => fin(false)}
            className="rounded-lg border border-[#DDE6F5] px-4 py-2.5 text-[14px] font-semibold text-[#5A6480] hover:bg-[#F0F5FF]"
          >
            {no}
          </button>
          <button
            autoFocus
            onClick={() => fin(true)}
            className={`rounded-lg px-4 py-2.5 text-[14px] font-semibold ${
              peligro ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-[#4da3ff] text-[#0a1656] hover:bg-[#5eb4ff]'
            }`}
          >
            {boton}
          </button>
        </div>
      </div>
    </div>
  )
}

export function confirmar(texto: string, opciones: Opciones = {}): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false)
  return new Promise((resolver) => {
    const caja = document.createElement('div')
    document.body.appendChild(caja)
    const raiz = createRoot(caja)
    let hecho = false
    const fin = (ok: boolean) => {
      if (hecho) return
      hecho = true
      raiz.unmount()
      caja.remove()
      resolver(ok)
    }
    raiz.render(
      <Dialogo texto={texto} boton={opciones.boton ?? 'Sí, borrar'} no={opciones.no ?? 'Cancelar'} peligro={opciones.peligro ?? true} fin={fin} />
    )
  })
}

function Pregunta({
  titulo,
  ayuda,
  inicial,
  boton,
  fin,
  largo = false,
  placeholder,
}: {
  titulo: string
  ayuda?: string
  inicial: string
  boton: string
  fin: (texto: string | null) => void
  largo?: boolean
  placeholder?: string
}) {
  const [texto, setTexto] = React.useState(inicial)
  React.useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fin(null)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [fin])
  return (
    <div
      className="confirmar-app fixed inset-0 z-[10050] flex items-end sm:items-center justify-center bg-black/40 p-3"
      onClick={() => fin(null)}
      role="dialog"
      aria-modal="true"
    >
      <form
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (texto.trim()) fin(texto.trim())
        }}
      >
        <p className="text-[15px] font-semibold text-gray-900">{titulo}</p>
        {ayuda ? <p className="mt-1 text-[13px] text-[#5A6480] leading-relaxed">{ayuda}</p> : null}
        {largo ? (
          <textarea
            autoFocus
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder={placeholder}
            className="mt-3 w-full resize-none rounded-lg border border-[#DDE3EF] px-3 py-2.5 text-[15px] text-gray-900 outline-none focus:border-[#0b2da0]"
          />
        ) : (
          <input
            autoFocus
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            maxLength={80}
            placeholder={placeholder}
            className="mt-3 w-full rounded-lg border border-[#DDE3EF] px-3 py-2.5 text-[15px] text-gray-900 outline-none focus:border-[#0b2da0]"
          />
        )}
        <div className="mt-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={() => fin(null)}
            className="rounded-lg border border-[#DDE6F5] px-4 py-2.5 text-[14px] font-semibold text-[#5A6480] hover:bg-[#F0F5FF]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!texto.trim()}
            className="rounded-lg px-4 py-2.5 text-[14px] font-semibold bg-[#0b2da0] text-white disabled:opacity-50"
          >
            {boton}
          </button>
        </div>
      </form>
    </div>
  )
}

/** Pide un texto corto (el nombre de una carpeta…) con la ventana de la escuela.
 *  Devuelve null si se cancela. */
export function preguntarTexto(
  titulo: string,
  opciones: { inicial?: string; boton?: string; ayuda?: string; largo?: boolean; placeholder?: string } = {}
): Promise<string | null> {
  if (typeof document === 'undefined') return Promise.resolve(null)
  return new Promise((resolver) => {
    const caja = document.createElement('div')
    document.body.appendChild(caja)
    const raiz = createRoot(caja)
    let hecho = false
    const fin = (t: string | null) => {
      if (hecho) return
      hecho = true
      raiz.unmount()
      caja.remove()
      resolver(t)
    }
    raiz.render(
      <Pregunta
        titulo={titulo}
        ayuda={opciones.ayuda}
        inicial={opciones.inicial ?? ''}
        boton={opciones.boton ?? 'Guardar'}
        fin={fin}
        largo={opciones.largo}
        placeholder={opciones.placeholder}
      />
    )
  })
}
