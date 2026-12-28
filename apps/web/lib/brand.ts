import { getOrgFaviconMediaDirectory, getOrgLogoMediaDirectory } from '@services/media/media'

/**
 * La marca, en un solo sitio.
 *
 * La escuela es de una sola organización (single-tenancy), así que cuando los
 * datos de la organización todavía no han llegado —o la API está despertando—
 * NO hay que enseñar la marca de LearnHouse: se enseña la nuestra. Antes, en
 * ese hueco de dos segundos, el alumno veía el icono y el nombre de
 * LearnHouse antes de que apareciera el nuestro.
 */
export const BRAND_NAME = 'Holandés Nawar'

/**
 * Los dibujos de la marca (logo nuevo, 22/12/2026: la N tulipán y «holandés
 * nawar»). **Cualquier pantalla que enseñe el logo sale de aquí**, nunca de una
 * dirección escrita a mano.
 *
 * Se elige por el FONDO: `claro` = para poner sobre blanco o gris claro (letra
 * marino); `oscuro` = para poner sobre azul (letra blanca).
 *
 * - `logo`: el logo entero. Es ancho (830 × 220).
 * - `n`: solo la N, sin fondo, para huecos cuadrados.
 * - `icono`: la N sobre su azul noche, cuadrada y sin transparencia, el mismo
 *   dibujo que el icono de la app: pestaña, pantalla de inicio, avisos y la
 *   cara del equipo en Mensajes y Consultas.
 *
 * Los archivos van SUELTOS en /public y con punto en el nombre: una carpeta
 * pasaría por el middleware (`proxy.ts`). Los PNG los saca
 * `scripts/generar-marca.cjs`. Si se cambia un dibujo, cambiarle también el
 * nombre: el navegador guarda la imagen vieja por su nombre. Los que no pueden
 * importar esto llevan el nombre escrito: `public/manifest.webmanifest`,
 * `public/sw-avisos.js` y, en la API, `services/users/emails.py` (correos) y
 * `services/messages/direct.py` (la cara del equipo).
 */
export const BRAND = {
  logo: { claro: '/nawar-marca.svg', oscuro: '/nawar-marca-oscuro.svg' },
  n: { claro: '/nawar-n-claro.svg', oscuro: '/nawar-n.svg' },
  icono: {
    pestana: '/nawar-pestana.png',
    apple: '/nawar-icono-180.png',
    mediano: '/nawar-icono-192.png',
    grande: '/nawar-icono-512.png',
  },
  certificado: '/nawar-certificado-finalizacion.png',
} as const

export type FondoLogo = 'claro' | 'oscuro'

/**
 * ¿Manda el logo subido a mano en el panel (Ajustes → Organización → Logo y
 * Favicon)? **No** desde el 22/12/2026: lo que hay subido en la escuela es el
 * logo antiguo, y además es UNA imagen, que no puede servir a la vez para la
 * barra azul y para la blanca.
 *
 * Para volver a lo de antes (que mande lo subido en el panel): poner esto a
 * `true`, y `LOGO_SUBIDO_MANDA` a `True` en
 * `apps/api/src/services/messages/direct.py`. Lo subido no se ha borrado.
 */
export const LOGO_SUBIDO_MANDA: boolean = false

/** El logo entero, para ese fondo. */
export function logoEscuela(org: any, fondo: FondoLogo): string {
  if (LOGO_SUBIDO_MANDA && org?.logo_image) return getOrgLogoMediaDirectory(org.org_uuid, org.logo_image)
  return BRAND.logo[fondo]
}

/** Solo la N, para huecos cuadrados, según el fondo. */
export function nEscuela(org: any, fondo: FondoLogo): string {
  if (LOGO_SUBIDO_MANDA && org?.logo_image) return getOrgLogoMediaDirectory(org.org_uuid, org.logo_image)
  return BRAND.n[fondo]
}

/** Los iconos de la pestaña y de la pantalla de inicio, para `metadata.icons`. */
export function iconosEscuela(org?: any) {
  const subido =
    org?.config?.config?.customization?.general?.favicon_image || org?.config?.config?.general?.favicon_image
  const icon =
    LOGO_SUBIDO_MANDA && subido
      ? getOrgFaviconMediaDirectory(org.org_uuid, subido)
      : LOGO_SUBIDO_MANDA && org?.logo_image
        ? getOrgLogoMediaDirectory(org.org_uuid, org.logo_image)
        : BRAND.icono.pestana
  return { icon, shortcut: icon, apple: BRAND.icono.apple }
}

export const BRAND_SUPPORT_EMAIL = 'info@holandesnawar.com'

/** Azules de marca, para cuando hace falta el color en JS y no en una clase. */
export const BRAND_COLORS = {
  navy: '#1D0084',
  accent: '#025dc7',
  cta: '#4da3ff',
  ctaText: '#0a1656',
  offWhite: '#F0F5FF',
  border: '#DDE6F5',
} as const
