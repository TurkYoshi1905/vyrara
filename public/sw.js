/* Vyrara push-only service worker — no caching. */

self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = {}
  }

  const title = payload.title || 'Vyrara'
  const url = payload.url || '/'

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const focused = clients.find((client) => client.focused && client.visibilityState === 'visible')
      if (focused) {
        focused.postMessage({ type: 'vyrara:navigate', url })
        return
      }
      await self.registration.showNotification(title, {
        body: payload.body || '',
        icon: payload.icon || '/icon-192.png',
        badge: '/icon-192.png',
        tag: payload.tag,
        data: { url },
      })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const existing =
        clients.find((client) => client.focused) ||
        clients.find((client) => 'focus' in client)
      if (existing) {
        if (url && 'navigate' in existing) {
          try {
            await existing.navigate(url)
          } catch {
            // navigate() may reject for cross-scope URLs; focus still applies.
          }
        }
        await existing.focus()
        return
      }
      await self.clients.openWindow(url)
    })(),
  )
})
