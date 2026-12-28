'use client'
import React, { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { BRAND } from '@/lib/brand'
import { urlVerificar, verificarParaLeer } from '@/lib/nawar/verificar'

/**
 * Certificado Holandés Nawar.
 *
 * Es el certificado de FINALIZACIÓN: dice que ha terminado («heeft afgerond»), no
 * que ha aprobado («met goed gevolg» es para el diploma, cuando exista). El
 * diseño del usuario (28/12/2026) vive en una imagen de fondo, `BRAND.certificado`,
 * que saca `scripts/generar-certificado.cjs`. Encima va lo que cambia en cada
 * alumno: el año, su nombre, la fecha y, abajo, el QR y el código para comprobarlo.
 *
 * Por qué la imagen está en `public/` de la propia web y no en el CDN: el PDF
 * se genera en el navegador del alumno capturando este nodo, y el navegador se
 * niega a incluir imágenes de otro dominio en esa captura. Servida desde el
 * mismo sitio que la escuela, no hay nada que negociar. Además queda versionada
 * en git y entra en las copias de seguridad.
 */

// Proporción exacta del PNG (4000×2828 = A4 apaisado). El lienzo se declara a
// la mitad para que las medidas del encargo —nombre 105px, fecha 28px— sean
// literales, y el PDF se captura al doble, que devuelve los 4000px originales.
export const CERT_W = 2000
export const CERT_H = 1414

const FONDO_URL = BRAND.certificado

const NOMBRE_TAM = 140 // Poppins bold; hay sitio de sobra sobre la línea
const NOMBRE_BASE_Y = 638 // dónde apoya el nombre, justo encima de la línea
const NOMBRE_ANCHO_MAX = 1500 // más allá se encoge, para que nunca toque los bordes
const NEGRO = '#120a10'
const QR = 132

export interface NawarCertificateArtProps {
  studentName?: string
  /** Nombre de la formación (config.certification_name). */
  certificationName: string
  certificationDescription?: string
  certificateInstructor?: string
  certificateId?: string
  awardedDate?: string
  qrCodeLink?: string
  logoUrl?: string
  /** Ref al lienzo fijo — es lo que captura el PDF. */
  innerRef?: React.RefObject<HTMLDivElement | null>
}

/** La familia real la pone next/font con un nombre generado: se lee de su variable. */
const familia = (variable: string, reserva: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || reserva

/**
 * Todo lo que cambia en cada alumno, dibujado en UN lienzo encima del fondo. En un
 * lienzo y no en texto de la página porque el PDF es una foto de esto
 * (`downloadCertificatePdf`): así lo que se ve es exactamente lo que se descarga.
 */
function LoSuyo({ nombre, fecha, codigo }: { nombre: string; fecha: string; codigo: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    let vivo = true
    const pintar = async () => {
      const poppins = `${familia('--font-poppins', 'Poppins')}, sans-serif`
      const inter = `${familia('--font-inter', 'Inter')}, sans-serif`
      // Un lienzo no espera a las letras: si no están, se queda la de reserva.
      await Promise.all(
        [`700 40px ${poppins}`, `600 40px ${poppins}`, `500 40px ${inter}`, `400 40px ${inter}`].map((f) =>
          document.fonts.load(f, 'Añ0').catch(() => [])
        )
      )
      const qr = codigo
        ? await QRCode.toCanvas(document.createElement('canvas'), urlVerificar(codigo), {
            width: QR * 4,
            margin: 0,
            errorCorrectionLevel: 'M',
            color: { dark: '#160070', light: '#ffffff00' },
          }).catch(() => null)
        : null
      const lienzo = ref.current
      const ctx = vivo ? lienzo?.getContext('2d') : null
      if (!lienzo || !ctx) return

      ctx.setTransform(2, 0, 0, 2, 0, 0)
      ctx.clearRect(0, 0, CERT_W, CERT_H)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      const medio = CERT_W / 2
      const texto = (t: string, letra: string, y: number, color = NEGRO) => {
        ctx.font = letra
        ctx.fillStyle = color
        ctx.fillText(t, medio, y)
      }

      // El año, en su pastilla («28 april 2027» → 2027).
      const anio = /\b(20\d\d)\b/.exec(fecha)?.[1]
      if (anio) {
        const azul = ctx.createLinearGradient(medio - 90, 0, medio + 90, 0)
        azul.addColorStop(0, '#160082')
        azul.addColorStop(0.5, '#0060c9')
        azul.addColorStop(1, '#160082')
        ctx.fillStyle = azul
        ctx.beginPath()
        ctx.arc(medio - 63.5, 248.5, 26.5, Math.PI / 2, -Math.PI / 2)
        ctx.arc(medio + 63.5, 248.5, 26.5, -Math.PI / 2, Math.PI / 2)
        ctx.fill()
        ctx.font = `600 27px ${poppins}`
        ctx.fillStyle = '#ffffff'
        const cifra = 21
        ;[...anio].forEach((c, i) => ctx.fillText(c, medio + (i - 1.5) * cifra, 258))
      }

      if (nombre) {
        ctx.font = `700 ${NOMBRE_TAM}px ${poppins}`
        const ancho = ctx.measureText(nombre).width
        // Un nombre muy largo se encoge en vez de salirse del papel.
        const tam = ancho > NOMBRE_ANCHO_MAX ? Math.floor(NOMBRE_TAM * (NOMBRE_ANCHO_MAX / ancho)) : NOMBRE_TAM
        texto(nombre, `700 ${tam}px ${poppins}`, NOMBRE_BASE_Y)
      }

      if (fecha) texto(`heeft afgerond op ${fecha}`, `500 40px ${inter}`, 904)

      // Con esto, cualquiera comprueba que es nuestro (/verificar).
      if (codigo) {
        if (qr) ctx.drawImage(qr as unknown as HTMLCanvasElement, medio - QR / 2, 1062, QR, QR)
        texto(`Echtheid controleren: ${verificarParaLeer()}`, `500 21px ${inter}`, 1232)
        texto(codigo, `400 21px ${inter}`, 1262)
      }
      lienzo.dataset.listo = '1'
    }
    pintar()
    return () => {
      vivo = false
    }
  }, [nombre, fecha, codigo])

  return (
    <canvas
      ref={ref}
      width={CERT_W * 2}
      height={CERT_H * 2}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    />
  )
}

const NawarCertificateArt: React.FC<NawarCertificateArtProps> = ({
  studentName,
  awardedDate,
  certificateId,
  innerRef,
}) => {
  const contenedorRef = useRef<HTMLDivElement | null>(null)
  const [escala, setEscala] = useState(1)
  // El lienzo es fijo (2000×1414) y se encoge con transform para caber en su
  // hueco. Así lo que se ve y lo que se captura son el mismo nodo, y no hay
  // dos diseños que mantener.
  useEffect(() => {
    const medir = () => {
      const ancho = contenedorRef.current?.clientWidth ?? CERT_W
      setEscala(Math.min(1, ancho / CERT_W))
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])

  return (
    <div ref={contenedorRef} style={{ width: '100%', height: CERT_H * escala }}>
      <div
        ref={innerRef}
        style={{
          position: 'relative',
          width: `${CERT_W}px`,
          height: `${CERT_H}px`,
          transform: `scale(${escala})`,
          transformOrigin: 'top left',
          background: '#ffffff',
          overflow: 'hidden',
        }}
      >
        <img
          src={FONDO_URL}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        <LoSuyo nombre={studentName || ''} fecha={awardedDate || ''} codigo={certificateId || ''} />
      </div>
    </div>
  )
}

export default NawarCertificateArt
