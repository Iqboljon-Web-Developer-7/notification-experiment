document.addEventListener('DOMContentLoaded', async () => {
    // Elements
    const btnRequest = document.getElementById('btn-request');
    const btnSend = document.getElementById('btn-send');
    const form = document.getElementById('notify-form');
    const logsContainer = document.getElementById('logs');
    const statusBadge = document.getElementById('permission-status');
    const statusDot = statusBadge.querySelector('.status-dot');
    const statusText = statusBadge.querySelector('.status-text');

    // Input elements for preview
    const inputTitle = document.getElementById('title');
    const inputBody = document.getElementById('body');
    const previewTitle = document.getElementById('preview-title');
    const previewBody = document.getElementById('preview-body');

    // State
    let swRegistration = null;

    // --- Logging Utility ---
    function log(message, type = 'info') {
        const time = new Date().toLocaleTimeString();
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        entry.innerHTML = `
            <span class="log-time">${time}</span>
            <span class="log-msg">${message}</span>
        `;
        logsContainer.appendChild(entry);
        logsContainer.scrollTop = logsContainer.scrollHeight;
        console.log(`[${type.toUpperCase()}] ${message}`);
    }

    document.getElementById('clear-logs').addEventListener('click', () => {
        logsContainer.innerHTML = '';
        log('Logs cleared.', 'info');
    });

    // --- Live Preview ---
    function updatePreview() {
        previewTitle.textContent = inputTitle.value || 'New Message Received';
        previewBody.textContent = inputBody.value || 'Hello! This is a test push notification from NotifyLab.';
    }

    inputTitle.addEventListener('input', updatePreview);
    inputBody.addEventListener('input', updatePreview);

    // --- Permission Handling ---
    function updatePermissionStatus(state) {
        statusBadge.className = 'status-badge'; // reset
        
        if (state === 'granted') {
            statusBadge.classList.add('status-granted');
            statusText.textContent = 'Active';
            btnRequest.innerHTML = '<i class="fa-solid fa-check"></i> Permission Granted';
            btnRequest.disabled = true;
            btnSend.disabled = false;
        } else if (state === 'denied') {
            statusBadge.classList.add('status-denied');
            statusText.textContent = 'Denied';
            btnRequest.innerHTML = '<i class="fa-solid fa-ban"></i> Permission Denied';
            btnSend.disabled = true;
        } else {
            statusText.textContent = 'Not Granted';
            btnSend.disabled = true;
        }
    }

    async function checkPermission() {
        const permission = Notification.permission;
        log(`Current permission status: ${permission}`, 'info');
        updatePermissionStatus(permission);
        return permission;
    }

    btnRequest.addEventListener('click', async () => {
        log('Requesting notification permission...', 'info');
        try {
            const permission = await Notification.requestPermission();
            log(`Permission response: ${permission}`, permission === 'granted' ? 'success' : 'error');
            updatePermissionStatus(permission);
        } catch (error) {
            log(`Error requesting permission: ${error.message}`, 'error');
        }
    });

    // --- Service Worker ---
    if ('serviceWorker' in navigator) {
        try {
            swRegistration = await navigator.serviceWorker.register('sw.js');
            log('Service Worker registered successfully.', 'success');
        } catch (error) {
            log(`Service Worker registration failed: ${error.message}`, 'error');
        }
    } else {
        log('Service Worker not supported in this browser.', 'error');
    }

    // --- Send Notification ---
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!swRegistration) {
            log('Cannot send: Service Worker not ready.', 'error');
            return;
        }

        const title = inputTitle.value;
        let finalVibratePattern = undefined;
        const vibrateInput = document.getElementById('vibrate').value;
        
        if (vibrateInput) {
             const parsedPattern = vibrateInput.split(',').map(num => parseInt(num.trim())).filter(num => !isNaN(num));
             if (parsedPattern.length > 0) {
                 finalVibratePattern = parsedPattern;
                 log(`Using vibration pattern: [${finalVibratePattern.join(', ')}]`, 'info');
             }
        }

        const options = {
            body: inputBody.value,
            icon: document.getElementById('icon').value || undefined, // undefined to use default if empty
            image: document.getElementById('image').value || undefined,
            vibrate: finalVibratePattern,
            data: {
                timestamp: Date.now()
            }
        };

        const delay = parseInt(document.getElementById('delay').value) || 0;

        if (delay > 0) {
            log(`Scheduling notification in ${delay} seconds...`, 'warning');
            btnSend.disabled = true;
            btnSend.innerHTML = `<i class="fa-solid fa-hourglass"></i> Waiting (${delay}s)`;
            
            setTimeout(() => {
                triggerNotification(title, options);
                btnSend.disabled = false;
                btnSend.innerHTML = `<i class="fa-solid fa-bell"></i> Send Notification`;
            }, delay * 1000);
        } else {
            triggerNotification(title, options);
        }
    });

    function triggerNotification(title, options) {
        log(`Triggering notification: "${title}"`, 'info');
        
        // Use showNotification from the Service Worker registration
        // This simulates a "push" event result visually
        swRegistration.showNotification(title, options)
            .then(() => {
                log('Notification sent to system tray.', 'success');
            })
            .catch(err => {
                log(`Failed to show notification: ${err.message}`, 'error');
            });
    }

    // Initial check
    checkPermission();
});
