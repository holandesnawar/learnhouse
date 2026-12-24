'use client'
import React, { useEffect } from 'react'
import toast, { Toaster, useToasterStore } from 'react-hot-toast'

// Como mucho dos avisos a la vista (19/11/2026): si salen más seguidos, el más
// viejo se va. Antes se apilaban y tapaban media pantalla en el móvil.
const MAX_AVISOS = 2

function LimiteDeAvisos() {
  const { toasts } = useToasterStore()
  useEffect(() => {
    toasts
      .filter((t) => t.visible)
      .filter((_, i) => i >= MAX_AVISOS) // la lista viene con el más nuevo primero
      .forEach((t) => toast.dismiss(t.id))
  }, [toasts])
  return null
}

function Toast() {
  return (
    <>
      {/* En la app, por debajo de la hora del iPhone (24/12/2026): el aviso salía
          detrás de la isla y no se podía leer. Fuera de la app, igual que antes. */}
      <Toaster containerStyle={{ top: 'calc(16px + var(--sa-top, 0px))' }} />
      <LimiteDeAvisos />
    </>
  )
}

export default Toast
