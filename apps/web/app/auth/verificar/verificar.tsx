'use client'

/**
 * «¿Es nuestro?» (28/12/2026): la abre una empresa o una escuela con la dirección del
 * certificado, o escribiendo su código. Sin cuenta. Va en neerlandés, que es quien
 * lo comprueba, y se puede poner en español. Solo enseña el nombre, qué es, el
 * curso y el día (`services/courses/certificado_formacion.py::comprobar`).
 * Cuando exista el diploma, entra aquí como otro `documento`.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Check, Loader2, X } from 'lucide-react'
import { getAPIUrl } from '@services/config/config'
import MarcoAcceso, { AvisoAcceso, BotonEnviar, Campo } from '@components/Auth/MarcoAcceso'
import { BRAND_SUPPORT_EMAIL } from '@/lib/brand'
import { codigoDe, diaLargo, RUTA_VERIFICAR, type Idioma } from '@/lib/nawar/verificar'

type Datos = { codigo: string; documento: 'certificado'; nombre: string; curso: string; fecha: string }
type Estado = 'escribir' | 'mirando' | 'si' | 'no' | 'fallo'

const TEXTOS = {
  nl: {
    titulo: ['Is dit certificaat', 'echt?'],
    texto: 'Vul de code in die onderaan het certificaat staat.',
    campo: 'Code van het certificaat',
    boton: 'Controleren',
    si: ['Dit certificaat', 'is echt.'],
    siTexto: 'Het is uitgegeven door Holandés Nawar.',
    nombre: 'Naam',
    documento: 'Document',
    certificado: 'Certificaat van afronding',
    curso: 'Cursus',
    fecha: 'Afgerond op',
    codigo: 'Code',
    nota: 'Dit certificaat bevestigt dat de cursus is afgerond. Het is geen officieel examen of diploma.',
    no: ['We kennen', 'deze code niet.'],
    noTexto: 'Controleer of de code goed is overgenomen. Klopt hij en vinden we hem nog steeds niet, dan is het certificaat niet van ons.',
    fallo: ['Het controleren', 'is niet gelukt.'],
    falloTexto: 'Controleer je internetverbinding en probeer het opnieuw.',
    otra: 'Een andere code controleren',
    repetir: 'Opnieuw proberen',
    ayuda: 'Vragen? Mail naar',
  },
  es: {
    titulo: ['¿Es auténtico', 'este certificado?'],
    texto: 'Escribe el código que sale abajo en el certificado.',
    campo: 'Código del certificado',
    boton: 'Comprobar',
    si: ['Este certificado', 'es auténtico.'],
    siTexto: 'Lo ha emitido Holandés Nawar.',
    nombre: 'Nombre',
    documento: 'Documento',
    certificado: 'Certificado de finalización',
    curso: 'Curso',
    fecha: 'Terminado el',
    codigo: 'Código',
    nota: 'Este certificado dice que ha terminado la formación. No es un examen ni un título oficial.',
    no: ['No conocemos', 'este código.'],
    noTexto: 'Revisa que esté bien escrito. Si lo está y seguimos sin encontrarlo, el certificado no es nuestro.',
    fallo: ['No se ha podido', 'comprobar.'],
    falloTexto: 'Revisa tu conexión y vuelve a probar.',
    otra: 'Comprobar otro código',
    repetir: 'Volver a intentarlo',
    ayuda: '¿Dudas? Escribe a',
  },
} satisfies Record<Idioma, Record<string, string | [string, string] | string[]>>

export default function Verificar() {
  const inicial = codigoDe(useSearchParams().get('c') || '')
  const [idioma, setIdioma] = useState<Idioma>('nl')
  const [codigo, setCodigo] = useState(inicial)
  const [estado, setEstado] = useState<Estado>(inicial ? 'mirando' : 'escribir')
  const [datos, setDatos] = useState<Datos | null>(null)
  const t = TEXTOS[idioma]
  const par = (x: unknown) => x as [string, string]

  const mirar = useCallback(async (c: string) => {
    setEstado('mirando')
    try {
      const r = await fetch(`${getAPIUrl()}certifications/verificar/${encodeURIComponent(c)}`)
      if (r.status === 404) return setEstado('no')
      if (!r.ok) throw new Error()
      setDatos(await r.json())
      setEstado('si')
    } catch {
      setEstado('fallo')
    }
  }, [])

  useEffect(() => {
    if ((navigator.language || '').startsWith('es')) setIdioma('es')
    if (inicial) mirar(inicial)
    // Solo al abrirla: después manda lo que se escriba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const otra = () => {
    setCodigo('')
    setDatos(null)
    setEstado('escribir')
    window.history.replaceState(null, '', RUTA_VERIFICAR)
  }

  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    const c = codigoDe(codigo)
    if (!c) return
    window.history.replaceState(null, '', `${RUTA_VERIFICAR}?c=${encodeURIComponent(c)}`)
    mirar(c)
  }

  return (
    <MarcoAcceso ayuda={false}>
      <div lang={idioma} aria-live="polite">
        {estado === 'mirando' ? (
          <span className="ac-icono">
            <Loader2 className="animate-spin" strokeWidth={1.8} aria-label="…" />
          </span>
        ) : estado === 'si' && datos ? (
          <AvisoAcceso key="si" icono={<Check strokeWidth={2.6} />} titulo={par(t.si)}>
            <p className="ac-texto">{t.siTexto}</p>
            <dl className="ac-cuentas ac-datos">
              <div><dt>{t.nombre}</dt><dd>{datos.nombre || '—'}</dd></div>
              <div><dt>{t.documento}</dt><dd>{t.certificado}</dd></div>
              <div><dt>{t.curso}</dt><dd>{datos.curso}</dd></div>
              <div><dt>{t.fecha}</dt><dd>{diaLargo(datos.fecha, idioma)}</dd></div>
              <div><dt>{t.codigo}</dt><dd>{datos.codigo}</dd></div>
            </dl>
            <p className="ac-texto">{t.nota}</p>
            <button onClick={otra} className="ac-btn borde">{t.otra}</button>
          </AvisoAcceso>
        ) : estado === 'no' ? (
          <AvisoAcceso key="no" icono={<X strokeWidth={2.4} />} titulo={par(t.no)}>
            <p className="ac-texto">{t.noTexto}</p>
            <dl className="ac-cuentas ac-datos">
              <div><dt>{t.codigo}</dt><dd>{codigoDe(codigo)}</dd></div>
            </dl>
            <button onClick={() => setEstado('escribir')} className="ac-btn">{t.repetir}</button>
          </AvisoAcceso>
        ) : estado === 'fallo' ? (
          <AvisoAcceso key="fallo" titulo={par(t.fallo)}>
            <p className="ac-texto">{t.falloTexto}</p>
            <button onClick={() => mirar(codigoDe(codigo))} className="ac-btn">{t.repetir}</button>
          </AvisoAcceso>
        ) : (
          <form onSubmit={enviar}>
            <h1>{t.titulo[0]} <span>{t.titulo[1]}</span></h1>
            <p className="ac-texto">{t.texto}</p>
            <Campo nombre={t.campo}>
              <input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="AB-20270428-1a2b-0f3c9d1e"
                autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              />
            </Campo>
            <BotonEnviar disabled={!codigoDe(codigo)}>{t.boton}</BotonEnviar>
          </form>
        )}
        <p className="ac-ayuda">
          {t.ayuda} <a href={`mailto:${BRAND_SUPPORT_EMAIL}`}>{BRAND_SUPPORT_EMAIL}</a>
        </p>
        <button type="button" onClick={() => setIdioma(idioma === 'nl' ? 'es' : 'nl')} className="ac-otro">
          {idioma === 'nl' ? 'Ver en español' : 'In het Nederlands'}
        </button>
      </div>
    </MarcoAcceso>
  )
}
