// City of Consequence — Step 68 service-worker kill switch.
//
// This is NOT a caching worker and it never serves the game.
// Builds through v53 registered Godot's service worker, which
// put a cache-first intermediary between the browser and the
// game files; a stale registration on a player's machine can
// serve a mismatched file set and hang the boot after the
// progress bar fills. The game no longer registers a service
// worker at all (index.html ships "serviceWorker":"").
//
// This file stays deployed at the old worker URL for one job:
// when a browser still holding a legacy registration checks
// this URL for an update, it installs this worker instead.
// On activate it deletes every cache, unregisters itself, and
// reloads every open window, so the next load comes straight
// from the network with no worker in the path.
self.addEventListener('install', () => {
	self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	event.waitUntil((async () => {
		try {
			const keys = await caches.keys();
			await Promise.all(keys.map((key) => caches.delete(key)));
		} catch (err) {
			// Cache cleanup is best-effort; unregistration is the point.
		}
		try {
			await self.registration.unregister();
		} catch (err) {
			// Nothing sensible to fall back to: a worker with no
			// fetch handler intercepts nothing either way.
		}
		const windowClients = await self.clients.matchAll({ type: 'window' });
		for (const client of windowClients) {
			try {
				await client.navigate(client.url);
			} catch (err) {
				// If a reload is refused, the next manual navigation
				// is already worker-free: the registration is gone.
			}
		}
	})());
});

// Deliberately no 'fetch' listener: this worker intercepts
// nothing. Every request goes straight to the network.
