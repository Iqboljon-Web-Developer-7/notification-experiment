self.addEventListener('install', (event) => {
    self.skipWaiting();
    console.log('[SW] Installed');
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
    console.log('[SW] Activated');
});

// Since we are triggering notifications directly from the client via
// swRegistration.showNotification(), we don't strictly need a 'push' listener
// for this local demo. However, if this were connected to a Push Service,
// we would handle the 'push' event here.

self.addEventListener('notificationclick', (event) => {
    console.log('[SW] Notification clicked', event.notification);
    
    event.notification.close();

    // Focus the existing window or open a new one
    event.waitUntil(
        clients.matchAll({
            type: 'window',
            includeUncontrolled: true
        }).then((clientList) => {
            if (clientList.length > 0) {
                let client = clientList[0];
                for (let i = 0; i < clientList.length; i++) {
                    if (clientList[i].focused) {
                        client = clientList[i];
                    }
                }
                return client.focus();
            }
            return clients.openWindow('/');
        })
    );
});
