import Link from 'next/link'
import { SearchX } from 'lucide-react'
import MarcoAcceso, { AvisoAcceso, BotonIr } from '@components/Auth/MarcoAcceso'

// En single-tenancy el middleware reescribe las rutas raíz a la org, así que
// `/consultas` (raíz) es la URL que funciona — la misma que ve el alumno.
// La variante /orgs/{slug}/consultas a veces 404aba (el botón "no hacía nada").
export default function NotFound() {
  const consultasHref = '/consultas'

  return (
    <>
    {/* Dentro de la app (19/12/2026): una pantalla clara y corta, como las
        del resto de la app, en vez de la oscura de la web. */}
    <div className="solo-app min-h-[100dvh] w-full flex-col items-center justify-center bg-[#F5F6FA] px-8 text-center" style={{ paddingTop: 'var(--sa-top, 0px)', paddingBottom: 'var(--sa-bottom, 0px)' }}>
      <SearchX size={44} strokeWidth={1.75} className="text-[#0b2da0]" />
      <h1 className="mt-4 text-[21px] font-bold text-[#0B1033]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
        No encontramos esta página
      </h1>
      <p className="mt-2 max-w-[300px] text-[15px] leading-relaxed text-[#4B5565]">Puede que se haya movido o que ya no exista.</p>
      <Link href="/" className="mt-6 flex h-12 w-full max-w-[300px] items-center justify-center rounded-xl bg-[#0b2da0] text-[15.5px] font-semibold text-white">
        Ir al Inicio
      </Link>
    </div>
    <div className="solo-web">
      <MarcoAcceso>
        <AvisoAcceso icono={<SearchX strokeWidth={1.8} />} titulo={['Esta página', 'no existe.']}>
          <p className="ac-texto">Puede que la dirección esté mal escrita o que la página se haya movido.</p>
          <BotonIr href="/">Volver al inicio</BotonIr>
          <Link href={consultasHref} className="ac-otro">
            Hacer una consulta
          </Link>
        </AvisoAcceso>
      </MarcoAcceso>
    </div>
    </>
  )
}
