/*
 * Avisos en el móvil de la escuela (29/11/2026). SOLO enseña avisos.
 *
 * A propósito NO tiene `fetch` ni guarda nada en caché: no se mete en lo que
 * carga la escuela, así que no puede dejarla «pegada» en una versión vieja.
 * Si algo falla aquí, lo único que pasa es que no sale el aviso.
 * La lógica está en apps/api/src/services/avisos_movil/avisos_movil.py.
 */
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let d = {}
  try {
    d = e.data ? e.data.json() : {}
  } catch (_) {
    d = { body: e.data ? e.data.text() : '' }
  }
  const titulo = d.title || 'Holandés Nawar'
  e.waitUntil(
    self.registration.showNotification(titulo, {
      body: d.body || '',
      icon: '/nawar-icono-192.png',
      badge: '/nawar-aviso-96.png',
      tag: d.tag || undefined,
      data: { url: d.url || '/dash' },
    })
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL((e.notification.data && e.notification.data.url) || '/dash', self.location.origin).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) {
        if ('focus' in v) {
          v.navigate ? v.navigate(url).catch(() => {}) : null
          return v.focus()
        }
      }
      return self.clients.openWindow(url)
    })
  )
})
