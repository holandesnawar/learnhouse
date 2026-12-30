/**
 * El reto, desde holandesnawar.com/reto (30/12/2026). Esa página lleva a la casa con lo
 * que hace falta para no perder de dónde viene cada persona:
 *
 * - `utm_*` el anuncio · `r` las páginas que vio (`a,b`) · `de` la web de la que venía
 * - `v` el número de esa visita (anónimo) · `m=1` si allí la publicidad está permitida
 *
 * Al apuntarse, la web se entera (`avisarALaWeb`): la visita cuenta como «dejó sus datos»
 * y, SOLO con `m=1`, Meta recibe `LeadReto` por la ruta de la web, que es la que tiene la
 * clave y las cookies del píxel. Los datos salen de aquí ya cifrados (SHA-256).
 * ⚠️ Es copia de `metaUsuario.ts` (nawar-web): si cambia uno, el otro.
 */
const WEB = 'https://www.holandesnawar.com'
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_placement'] as const

type Lee = { get: (k: string) => string | null }

/** Lo que se manda a la escuela con sus datos. Pura. */
export function origenDe(p: Lee, referrer = ''): Record<string, string> {
  let web = (p.get('de') || '').slice(0, 120)
  if (!web && !p.get('r')) {
    try {
      const host = new URL(referrer).hostname
      if (!host.endsWith('holandesnawar.com')) web = host.slice(0, 120)
    } catch {}
  }
  return {
    ...Object.fromEntries(UTM.map((k) => [k, (p.get(k) || '').slice(0, 120)])),
    recorrido: (p.get('r') || '').replace(/[^a-z0-9,-]/g, '').slice(0, 380),
    referrer: web,
  }
}

/** Como lo pide Meta antes de cifrar. Lo que no parece un dato, vacío. Pura. */
export function normalizar(email: string, telefono: string, nombre: string) {
  const em = email.trim().toLowerCase()
  const ph = telefono.replace(/\D/g, '').replace(/^0+/, '')
  const fn = nombre.normalize('NFC').toLowerCase().replace(/[\p{P}\p{S}]/gu, '').replace(/\s+/g, ' ').trim()
  return { em: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) ? em : '', ph: ph.length >= 7 ? ph : '', fn }
}

async function huella(t: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('')
}

/** Se ha apuntado alguien nuevo. En blando: si falla, su reto sigue igual. */
export async function avisarALaWeb(p: Lee, api: string, d: { email: string; telefono: string; nombre: string }) {
  const pagina = `${WEB}/reto?${new URLSearchParams(UTM.filter((k) => p.get(k)).map((k) => [k, p.get(k)!]))}`.replace(/\?$/, '')
  try {
    if (p.get('v')) void fetch(`${api}contactos/visita`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ s: p.get('v'), h: 'www.holandesnawar.com', r: '/reto', e: 'datos', d: 1 }) }).catch(() => {})
    if (p.get('m') !== '1' || !crypto?.subtle) return
    const usuario: Record<string, string> = {}
    for (const [k, v] of Object.entries(normalizar(d.email, d.telefono, d.nombre))) if (v) usuario[k] = await huella(v)
    await fetch(`${WEB}/api/embudo`, {
      method: 'POST',
      keepalive: true,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evento: 'LeadReto', event_id: `reto-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, pagina, usuario, contenido: 'Reto 7 días' }),
    })
  } catch {}
}
