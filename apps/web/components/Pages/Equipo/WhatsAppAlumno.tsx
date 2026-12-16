'use client'
/**
 * «WhatsApp» en cada alumno de Seguimiento (16/12/2026): el monitor elige un
 * mensaje ya escrito, lo retoca y abre WhatsApp con el texto puesto (o lo
 * copia). No se manda nada solo. Los textos: lib/nawar/mensajesMonitor.ts.
 */
import React, { useEffect, useState } from 'react'
import { Copy, MessageCircle, X } from 'lucide-react'
import toast from 'react-hot-toast'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import type { AlumnoSeguimiento } from '@services/equipo/equipo'
import { MENSAJES_MONITOR, enlaceWhatsApp, faltaPrefijo, nombreDePila, rellenar } from '@/lib/nawar/mensajesMonitor'

export default function WhatsAppAlumno({ alumno, yo }: { alumno: AlumnoSeguimiento; yo: string }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DDE3EF] bg-white px-2.5 text-[12.5px] font-semibold text-[#16794A] hover:border-[#16794A]"
      >
        <MessageCircle size={13} /> WhatsApp
      </button>
      {abierto ? <Ventana alumno={alumno} yo={yo} onCerrar={() => setAbierto(false)} /> : null}
    </>
  )
}

function Ventana({ alumno, yo, onCerrar }: { alumno: AlumnoSeguimiento; yo: string; onCerrar: () => void }) {
  const [elegido, setElegido] = useState(MENSAJES_MONITOR[0].id)
  const [texto, setTexto] = useState(() => rellenar(MENSAJES_MONITOR[0].texto, { nombre: alumno.nombre, yo }))
  const [tel, setTel] = useState(alumno.telefono || '')

  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onCerrar])

  const elegir = (id: string) => {
    const m = MENSAJES_MONITOR.find((x) => x.id === id)
    if (!m) return
    setElegido(id)
    setTexto(rellenar(m.texto, { nombre: alumno.nombre, yo }))
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto)
      toast.success('Mensaje copiado')
    } catch {
      toast.error('No se ha podido copiar: selecciónalo y cópialo a mano')
    }
  }
  const sinTel = !tel.trim()

  return (
    <EnElCuerpo>
      <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-[#0B1020]/40 p-0 sm:items-center sm:p-4" onClick={onCerrar}>
        <div
          className="flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label={`WhatsApp a ${alumno.nombre}`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#E6E8EE] px-5 py-4">
            <div>
              <p className="text-[16px] font-semibold text-[#0B1020]">Escribir a {nombreDePila(alumno.nombre) || alumno.nombre}</p>
              <p className="text-[12.5px] text-[#6B7393]">Elige un mensaje, cámbialo a tu manera y ábrelo en WhatsApp.</p>
            </div>
            <button type="button" onClick={onCerrar} aria-label="Cerrar" className="text-[#8A93A3] hover:text-[#0B1020]">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4 overflow-y-auto px-5 py-4">
            <div>
              <p className="mb-1.5 text-[12.5px] font-semibold text-[#4B5565]">Su WhatsApp</p>
              <input
                value={tel}
                onChange={(e) => setTel(e.target.value)}
                placeholder="+31 6 1234 5678"
                className="w-full rounded-lg border border-[#DDE3EF] px-3 py-2 text-[14px] text-[#0B1020] outline-none focus:border-[#0b2da0]"
              />
              {sinTel ? (
                <p className="mt-1 text-[12px] text-[#8A6A2A]">No tenemos su número. Pídeselo a la dirección o escríbelo aquí.</p>
              ) : faltaPrefijo(tel) ? (
                <p className="mt-1 text-[12px] text-[#8A6A2A]">Falta el prefijo del país (por ejemplo +31 o +34): añádelo o WhatsApp no lo encontrará.</p>
              ) : null}
            </div>

            <div>
              <p className="mb-1.5 text-[12.5px] font-semibold text-[#4B5565]">Mensaje</p>
              <div className="flex flex-wrap gap-1.5">
                {MENSAJES_MONITOR.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => elegir(m.id)}
                    title={m.cuando}
                    className={`rounded-full border px-3 py-1 text-[12.5px] font-semibold ${
                      elegido === m.id ? 'border-[#1D0084] bg-[#1D0084] text-white' : 'border-[#DDE3EF] text-[#4B5565] hover:text-[#0B1020]'
                    }`}
                  >
                    {m.nombre}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[12px] text-[#8A93A3]">{MENSAJES_MONITOR.find((m) => m.id === elegido)?.cuando}</p>
            </div>

            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={8}
              className="w-full rounded-lg border border-[#DDE3EF] px-3 py-2.5 text-[14px] leading-relaxed text-[#0B1020] outline-none focus:border-[#0b2da0]"
            />
            <p className="text-[12px] text-[#6B7393]">Cuando te conteste, apunta en tu nota de la semana lo que te ha dicho.</p>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E6E8EE] px-5 py-3">
            <button
              type="button"
              onClick={copiar}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DDE3EF] px-3 text-[13px] font-semibold text-[#0B1020]"
            >
              <Copy size={14} /> Copiar el mensaje
            </button>
            <a
              href={enlaceWhatsApp(tel, texto)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16794A] px-3 text-[13px] font-semibold text-white"
            >
              <MessageCircle size={14} /> Abrir WhatsApp
            </a>
          </div>
        </div>
      </div>
    </EnElCuerpo>
  )
}
