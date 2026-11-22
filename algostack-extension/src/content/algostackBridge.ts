/**
 * AlgoStack LeetCode Companion - AlgoStack Web App Auth Bridge
 * Runs on AlgoStack web application domains to seamlessly sync the active user session
 * and complete the one-time extension connection handshake.
 */

(() => {
  const API_BASE = 'http://localhost:4000/api';
  const TOKEN_KEYS = ['recallhub_session_token', 'procode_session_token'];
  const USER_KEYS = ['recallhub_session_user', 'procode_session_user'];

  function getLocalSession(): { token: string; user: any } | null {
    let token: string | null = null;
    let userRaw: string | null = null;

    for (const k of TOKEN_KEYS) {
      const val = localStorage.getItem(k);
      if (val) {
        token = val;
        break;
      }
    }

    for (const k of USER_KEYS) {
      const val = localStorage.getItem(k);
      if (val) {
        userRaw = val;
        break;
      }
    }

    if (!token) return null;

    let user = null;
    if (userRaw) {
      try {
        user = JSON.parse(userRaw);
      } catch {
        user = null;
      }
    }

    return { token, user };
  }

  function syncAuth(): void {
    try {
      const session = getLocalSession();
      if (session && typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.set({
          algostack_token: session.token,
          algostack_user: session.user,
          algostack_auth_updated_at: Date.now(),
        });
      }
    } catch (e) {
      console.warn('[AlgoStack Extension] Auth sync error:', e);
    }
  }

  // 1. One-Time Handshake: Handle extension connection requests from the web app
  async function handleConnectRequest(code: string, state?: string): Promise<void> {
    if (!code || typeof code !== 'string') return;

    try {
      // Optional verification of state against extension-initiated state
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        const stored = await chrome.storage.local.get(['extension_auth_state']);
        if (stored.extension_auth_state && state && stored.extension_auth_state !== state) {
          console.warn('[AlgoStack Extension] Auth state mismatch ignored or mismatched');
        }
      }

      // Exchange the one-time code with the backend
      const res = await fetch(`${API_BASE}/auth/extension/exchange`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      const json = await res.json().catch(() => null);

      if (res.ok && json?.data?.accessToken) {
        const { accessToken, user } = json.data;

        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          await chrome.storage.local.set({
            algostack_token: accessToken,
            algostack_user: user,
            algostack_auth_updated_at: Date.now(),
          });
          await chrome.storage.local.remove(['extension_auth_state']);
        }

        // Notify web page of successful connection
        window.postMessage(
          {
            source: 'algostack-extension',
            type: 'ALGOSTACK_EXTENSION_CONNECTED',
            user,
          },
          '*'
        );

        console.log('[AlgoStack Extension] Handshake complete. Connected as:', user?.email || user?.name);
      } else {
        console.error('[AlgoStack Extension] Code exchange failed:', json?.message || 'Unknown error');
      }
    } catch (err) {
      console.error('[AlgoStack Extension] Error during handshake:', err);
    }
  }

  // Listen for window postMessage from ExtensionConnectPage
  window.addEventListener('message', (event) => {
    if (event.data?.source === 'algostack-web' && event.data?.type === 'ALGOSTACK_EXTENSION_CONNECT') {
      const { code, state } = event.data;
      handleConnectRequest(code, state);
    }
  });

  // Listen for CustomEvent from ExtensionConnectPage
  window.addEventListener('algostack:extension-connect', ((e: CustomEvent) => {
    if (e.detail?.code) {
      handleConnectRequest(e.detail.code, e.detail.state);
    }
  }) as EventListener);

  // 2. Initial sync & safety listeners
  syncAuth();

  window.addEventListener('focus', syncAuth);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncAuth();
  });

  window.addEventListener('storage', (e) => {
    if (TOKEN_KEYS.includes(e.key || '') || USER_KEYS.includes(e.key || '')) {
      syncAuth();
    }
  });

  // Listen for manual sync requests from extension popup
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg.type === 'REQUEST_AUTH_SYNC') {
        const session = getLocalSession();
        syncAuth();
        sendResponse({ success: !!session, session });
        return true;
      }
      return false;
    });
  }
})();
