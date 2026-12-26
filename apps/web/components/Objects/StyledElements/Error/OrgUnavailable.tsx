'use client'

import React from 'react'
import { RefreshCcw } from 'lucide-react'
import MarcoAcceso from '@components/Auth/MarcoAcceso'

/**
 * Lo que ve el alumno si la escuela no responde justo cuando entra.
 *
 * Sustituye a `OrgNotFound` ("Enter Your Organization", en inglés, con un
 * icono de edificio): esa pantalla tiene sentido cuando hay muchas escuelas y
 * no se sabe a cuál vas, pero aquí solo hay una — si no responde es que está
 * arrancando, no que te hayas equivocado de sitio.
 *
 * Se recarga sola cada 5 segundos, así que el alumno entra en cuanto vuelve,
 * sin tocar nada. El logo es un archivo de la propia web, no de la API: si no,
 * tampoco se vería. La misma pantalla con todo apagado es `docker/offline.html`.
 */
/** Cuántas veces se recarga sola antes de rendirse. Sin este tope, si el
 *  fallo fuera permanente la página entraría en un bucle de recargas. */
const MAX_AUTO_RELOADS = 3
const COUNTER_KEY = 'nawar_org_unavailable_reloads'

export default function OrgUnavailable() {
  const [seconds, setSeconds] = React.useState(5)
  const [autoRetry, setAutoRetry] = React.useState(true)

  React.useEffect(() => {
    let count = 0
    try {
      count = Number(sessionStorage.getItem(COUNTER_KEY) || '0')
    } catch {
      /* sin sessionStorage: se reintenta igual, sin contar */
    }
    if (count >= MAX_AUTO_RELOADS) {
      setAutoRetry(false)
      return
    }

    const tick = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          try {
            sessionStorage.setItem(COUNTER_KEY, String(count + 1))
          } catch {
            /* da igual: como mucho se recarga alguna vez de más */
          }
          window.location.reload()
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(tick)
  }, [])

  return (
    <MarcoAcceso>
      <h1>
        Volvemos <span>en un momento.</span>
      </h1>
      <p className="ac-texto">
        {autoRetry ? (
          <>
            La escuela se está poniendo en marcha. Se abre sola en <b className="tabular-nums">{seconds}</b>{' '}
            {seconds === 1 ? 'segundo' : 'segundos'}, no hace falta que hagas nada.
          </>
        ) : (
          'La escuela sigue sin responder. Prueba otra vez en un minuto. Si continúa, escríbenos y lo miramos enseguida.'
        )}
      </p>
      <button type="button" onClick={() => window.location.reload()} className="ac-btn">
        Probar ahora <RefreshCcw strokeWidth={2.2} />
      </button>
    </MarcoAcceso>
  )
}
