// ==================== OFFLINE SYNC MODULE ====================
// Utilise IndexedDB pour stocker les requêtes échouées hors ligne
// et les rejouer automatiquement au retour de la connexion.

const DB_NAME = 'smartagri_offline';
const DB_VERSION = 1;
const STORE_NAME = 'pending_requests';

// ===== IndexedDB Helpers =====
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function addPendingRequest(reqData) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.add({ ...reqData, timestamp: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllPendingRequests() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function deletePendingRequest(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ===== Queue a failed request =====
export async function queueRequest(config) {
  try {
    await addPendingRequest({
      method: config.method,
      url: config.url,
      data: config.data,
      headers: {
        Authorization: config.headers?.Authorization || '',
        'Content-Type': config.headers?.['Content-Type'] || 'application/json',
      },
    });
    console.log('[OfflineSync] Request queued for later:', config.method, config.url);
  } catch (e) {
    console.error('[OfflineSync] Failed to queue request:', e);
  }
}

// ===== Replay all pending requests =====
export async function replayPendingRequests() {
  if (!navigator.onLine) return;

  try {
    const pending = await getAllPendingRequests();
    if (pending.length === 0) return;

    console.log(`[OfflineSync] Replaying ${pending.length} pending requests...`);

    for (const req of pending) {
      try {
        const response = await fetch(req.url, {
          method: req.method,
          headers: req.headers,
          body: req.data ? JSON.stringify(req.data) : undefined,
        });

        if (response.ok || response.status < 500) {
          // Success or client error (don't retry client errors)
          await deletePendingRequest(req.id);
          console.log(`[OfflineSync] ✅ Replayed: ${req.method} ${req.url}`);
        } else {
          console.log(`[OfflineSync] ⚠️ Server error, will retry: ${req.method} ${req.url}`);
        }
      } catch (fetchError) {
        console.log(`[OfflineSync] ❌ Still offline for: ${req.method} ${req.url}`);
        break; // Stop trying if still offline
      }
    }
  } catch (e) {
    console.error('[OfflineSync] Replay error:', e);
  }
}

// ===== Auto-sync on reconnection =====
export function initOfflineSync() {
  // Replay on page load if online
  if (navigator.onLine) {
    replayPendingRequests();
  }

  // Listen for online event
  window.addEventListener('online', () => {
    console.log('[OfflineSync] 🌐 Back online! Replaying pending requests...');
    replayPendingRequests();
  });

  window.addEventListener('offline', () => {
    console.log('[OfflineSync] 📴 Offline mode activated. Requests will be queued.');
  });

  // Listen for SW messages
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'SYNC_PENDING') {
        replayPendingRequests();
      }
    });
  }
}

// ===== Get pending count (for UI) =====
export async function getPendingCount() {
  try {
    const pending = await getAllPendingRequests();
    return pending.length;
  } catch (e) { return 0; }
}
