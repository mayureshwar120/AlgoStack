/**
 * AlgoStack LeetCode Companion - AlgoStack Web App Auth Bridge
 * Runs on AlgoStack web application domains to seamlessly sync the active user session
 * and complete the one-time extension connection handshake.
 */

(() => {
  const API_BASE = 'https://algostack-acxi.onrender.com/api';
  const TOKEN_KEYS = ['recallhub_session_token', 'procode_session_token'];
  const USER_KEYS = ['recallhub_session_user', 'procode_session_user'];
  const STATE_MAX_AGE_MS = 15 * 60 * 1000;
  const processedCodes = new Set<string>();

  function postToPage(payload: Record<string, unknown>): void {
    window.postMessage(payload, window.location.origin);
  }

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

  function clearExtensionAuth(): void {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.remove(['algostack_token', 'algostack_user', 'algostack_auth_updated_at']);
      }
    } catch (e) {
      console.warn('[AlgoStack Extension] Auth clear error:', e);
    }
  }

  // 1. One-Time Handshake: Handle extension connection requests from the web app
  async function handleConnectRequest(code: string, state?: string): Promise<void> {
    if (!code || typeof code !== 'string') return;
    if (processedCodes.has(code)) return;
    processedCodes.add(code);

    if (typeof chrome === 'undefined' || !chrome.storage?.local) {
      postToPage({
        source: 'algostack-extension',
        type: 'ALGOSTACK_EXTENSION_ERROR',
        message: 'Extension storage is unavailable. Please reload the page and try again.',
      });
      return;
    }

    // Acknowledge receipt so the web page stops retrying and awaits backend exchange
    postToPage({
      source: 'algostack-extension',
      type: 'ALGOSTACK_EXTENSION_ACK',
      code,
    });

    try {
      // Verify state against extension-initiated state when present and fresh
      const stored = await chrome.storage.local.get([
        'extension_auth_state',
        'extension_auth_state_created_at',
      ]);
      const expectedState = stored.extension_auth_state as string | undefined;
      const createdAt = stored.extension_auth_state_created_at as number | undefined;
      const isStateFresh = !createdAt || Date.now() - createdAt <= STATE_MAX_AGE_MS;

      if (expectedState && !isStateFresh) {
        await chrome.storage.local.remove(['extension_auth_state', 'extension_auth_state_created_at']);
      } else if (expectedState && state !== expectedState) {
        console.error('[AlgoStack Extension] Auth state mismatch. Aborting handshake.');
        postToPage({
          source: 'algostack-extension',
          type: 'ALGOSTACK_EXTENSION_ERROR',
          message: 'Authorization state mismatch. Please click Connect in the extension again.',
        });
        return;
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

        await chrome.storage.local.set({
          algostack_token: accessToken,
          algostack_user: user,
          algostack_auth_updated_at: Date.now(),
        });
        await chrome.storage.local.remove(['extension_auth_state', 'extension_auth_state_created_at']);

        // Notify web page of successful connection
        postToPage({
          source: 'algostack-extension',
          type: 'ALGOSTACK_EXTENSION_CONNECTED',
          user,
        });

        console.log('[AlgoStack Extension] Handshake complete. Connected as:', user?.email || user?.name);
      } else {
        const errorMsg = json?.message || 'Code exchange failed. Please try again.';
        console.error('[AlgoStack Extension] Code exchange failed:', errorMsg);
        postToPage({
          source: 'algostack-extension',
          type: 'ALGOSTACK_EXTENSION_ERROR',
          message: errorMsg,
        });
      }
    } catch (err: any) {
      console.error('[AlgoStack Extension] Error during handshake:', err);
      postToPage({
        source: 'algostack-extension',
        type: 'ALGOSTACK_EXTENSION_ERROR',
        message: err?.message || 'Failed to complete extension authorization.',
      });
    }
  }

  // Listen for window postMessage from ExtensionConnectPage
  window.addEventListener('message', (event) => {
    if (event.source !== window || event.origin !== window.location.origin) return;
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

  // 2. Initial sync (skip on /extension/connect so unverified/stale tokens aren't synced before handshake)
  if (!window.location.pathname.startsWith('/extension/connect')) {
    syncAuth();
  }

  window.addEventListener('focus', () => {
    if (!window.location.pathname.startsWith('/extension/connect')) {
      syncAuth();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !window.location.pathname.startsWith('/extension/connect')) {
      syncAuth();
    }
  });

  window.addEventListener('algostack:auth-updated', syncAuth);
  window.addEventListener('algostack:auth-logout', clearExtensionAuth);

  window.addEventListener('storage', (e) => {
    if (e.key === null) {
      clearExtensionAuth();
      return;
    }
    if (TOKEN_KEYS.includes(e.key) || USER_KEYS.includes(e.key)) {
      if (TOKEN_KEYS.includes(e.key) && !e.newValue) {
        clearExtensionAuth();
      } else {
        syncAuth();
      }
    }
  });

  // Listen for manual sync requests from extension popup
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg.type === 'REQUEST_AUTH_SYNC') {
        const session = getLocalSession();
        if (session) {
          syncAuth();
        }
        sendResponse({ success: !!session, session });
        return true;
      }
      return false;
    });
  }
})();
