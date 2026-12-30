import { ExtensionResponse, LeetCodeProblem } from '../types/leetcode';

const API_BASE = 'https://algostack-acxi.onrender.com/api';
const WEB_BASE = 'https://algostack-nine.vercel.app';

document.addEventListener('DOMContentLoaded', () => {
  initPopup();
});

async function initPopup(): Promise<void> {
  // DOM Elements
  const detectedState = document.getElementById('detected-state');
  const emptyState = document.getElementById('empty-state');
  const problemTitle = document.getElementById('problem-title');
  const problemDifficulty = document.getElementById('problem-difficulty');
  const problemSlug = document.getElementById('problem-slug');
  const problemUrl = document.getElementById('problem-url');
  const codeInput = document.getElementById('code-input') as HTMLTextAreaElement | null;
  const languageSelect = document.getElementById('language-select') as HTMLSelectElement | null;
  const charCounter = document.getElementById('char-counter');
  const solutionStatusPill = document.getElementById('solution-status-pill');
  const validationAlert = document.getElementById('validation-alert');
  const validationAlertIcon = document.getElementById('validation-alert-icon');
  const validationAlertText = document.getElementById('validation-alert-text');
  const btnReconnect = document.getElementById('btn-reconnect') as HTMLButtonElement | null;
  const btnImport = document.getElementById('btn-import') as HTMLButtonElement | null;
  const btnImportText = document.getElementById('btn-import-text');

  // Auth elements
  const authPill = document.getElementById('auth-pill');
  const authStatusLabel = document.getElementById('auth-status-label');

  // Success screen elements
  const formContainer = document.getElementById('form-container');
  const successScreen = document.getElementById('success-screen');
  const successTitleText = document.getElementById('success-title-text');
  const successValProblem = document.getElementById('success-val-problem');
  const successValLang = document.getElementById('success-val-lang');
  const successValStatus = document.getElementById('success-val-status');
  const btnOpenVault = document.getElementById('btn-open-vault') as HTMLButtonElement | null;
  const btnImportAgain = document.getElementById('btn-import-again') as HTMLButtonElement | null;

  if (!detectedState || !emptyState || !problemTitle || !problemDifficulty || !problemSlug || !problemUrl) {
    console.error('[AlgoStack Extension] Essential popup DOM elements missing');
    return;
  }

  let activeProblemData: LeetCodeProblem | null = null;
  let activeToken: string | null = null;
  let activeUser: any = null;
  let resolvedVaultUrl: string = `${WEB_BASE}/vault`;
  let isCheckingAuth = false;
  const rejectedTokens = new Set<string>();

  // 1. Check Authentication Status
  await checkAuthStatus();

  // Listen to storage changes for real-time auth sync
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || (!changes.algostack_token && !changes.algostack_user)) return;
      if (isCheckingAuth) return;

      if (changes.algostack_token && !changes.algostack_token.newValue) {
        const oldToken = changes.algostack_token.oldValue as string | undefined;
        if (oldToken && rejectedTokens.has(oldToken)) {
          return;
        }
        activeToken = null;
        activeUser = null;
        updateAuthUI(false, 'Connect');
        return;
      }

      const newToken = changes.algostack_token?.newValue as string | undefined;
      if (newToken && !rejectedTokens.has(newToken)) {
        checkAuthStatus();
      } else if (changes.algostack_user?.newValue && activeToken) {
        activeUser = changes.algostack_user.newValue;
        updateAuthUI(true, activeUser?.name || activeUser?.email || 'Connected');
      }
    });
  }

  // 2. Fetch detected problem data
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.url || !tab.url.includes('leetcode.com/problems/')) {
      const stored = await getStoredProblem();
      if (stored && isRecent(stored.detectedAt)) {
        renderProblem(stored);
        return;
      }
      showEmptyState();
      return;
    }

    if (tab.id) {
      chrome.tabs.sendMessage(
        tab.id,
        { type: 'GET_PROBLEM_DATA' },
        async (response: ExtensionResponse<LeetCodeProblem> | undefined) => {
          if (chrome.runtime.lastError || !response || !response.data) {
            const stored = await getStoredProblem();
            if (stored) {
              renderProblem(stored);
            } else {
              const fallback = extractFromUrl(tab.url!);
              if (fallback) {
                renderProblem(fallback);
              } else {
                showEmptyState();
              }
            }
          } else {
            renderProblem(response.data);
          }
        }
      );
    }
  } catch (err) {
    console.error('[AlgoStack Extension] Error loading problem data:', err);
    showEmptyState();
  }

  function isAlgoStackTabUrl(url?: string): boolean {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      return (
        parsed.origin === WEB_BASE ||
        parsed.hostname === 'algostack.com' ||
        parsed.hostname.endsWith('.algostack.com')
      );
    } catch {
      return false;
    }
  }

  /**
   * Check whether the user is logged into AlgoStack
   */
  async function checkAuthStatus(): Promise<void> {
    if (isCheckingAuth) return;
    isCheckingAuth = true;
    try {
      const stored = await chrome.storage.local.get(['algostack_token', 'algostack_user']);
      let token = stored.algostack_token as string | undefined;
      let user = stored.algostack_user;
      let tokenFromStorage = !!token;

      if (token && rejectedTokens.has(token)) {
        token = undefined;
        tokenFromStorage = false;
      }

      // If token not in storage, query any open AlgoStack tab directly
      if (!token) {
        const allTabs = await chrome.tabs.query({});
        const algoTabs = allTabs.filter((t) => isAlgoStackTabUrl(t.url));
        for (const t of algoTabs) {
          if (t.id) {
            try {
              const res: any = await chrome.tabs.sendMessage(t.id, { type: 'REQUEST_AUTH_SYNC' });
              const candidateToken = res?.session?.token as string | undefined;
              if (candidateToken && !rejectedTokens.has(candidateToken)) {
                token = candidateToken;
                user = res.session.user;
                break;
              }
            } catch {
              // Ignore tab communication errors
            }
          }
        }
      }

      if (token) {
        // Verify token with backend
        try {
          const res = await fetch(`${API_BASE}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (res.ok) {
            const json = await res.json();
            activeUser = json.data || user;
            activeToken = token;
            await chrome.storage.local.set({
              algostack_token: token,
              algostack_user: activeUser,
              algostack_auth_updated_at: Date.now(),
            });
            if (
              validationAlert &&
              !validationAlert.classList.contains('hidden') &&
              btnReconnect &&
              !btnReconnect.classList.contains('hidden')
            ) {
              validationAlert.classList.add('hidden');
              btnReconnect.classList.add('hidden');
            }
            updateAuthUI(true, activeUser?.name || activeUser?.email || 'Connected');
            return;
          } else if (res.status === 401) {
            // Token expired or revoked
            rejectedTokens.add(token);
            await chrome.storage.local.remove(['algostack_token', 'algostack_user', 'algostack_auth_updated_at']);
            activeToken = null;
            activeUser = null;
            updateAuthUI(false, 'Session Expired');
            showAlert('Your AlgoStack session has expired. Please reconnect.', 'warning', true);
            return;
          } else if (tokenFromStorage) {
            // Transient server error (e.g. 502/503): keep cached connection tentatively
            activeToken = token;
            activeUser = user;
            updateAuthUI(true, user?.name || user?.email || 'Connected');
            return;
          }
        } catch {
          // Backend offline or unreachable: if we have cached token, assume tentative connection
          if (tokenFromStorage) {
            activeToken = token;
            activeUser = user;
            updateAuthUI(true, user?.name || user?.email || 'Connected');
            return;
          }
        }
      }

      activeToken = null;
      activeUser = null;
      updateAuthUI(false, 'Connect');
    } catch {
      updateAuthUI(false, 'Connect');
    } finally {
      isCheckingAuth = false;
    }
  }

  function updateAuthUI(isConnected: boolean, label: string): void {
    if (!authPill || !authStatusLabel) return;

    if (isConnected) {
      authPill.className = 'auth-pill connected';
      authStatusLabel.textContent = label;
      authPill.title = `Logged in as ${activeUser?.email || label}. Click to open AlgoStack Vault.`;
    } else {
      authPill.className = 'auth-pill not-connected';
      authStatusLabel.textContent = label;
      authPill.title = 'Click to connect your AlgoStack account.';
    }
  }

  async function openAlgoStackConnect(): Promise<void> {
    const state =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2);

    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({
        extension_auth_state: state,
        extension_auth_state_created_at: Date.now(),
      });
    }

    chrome.tabs.create({ url: `${WEB_BASE}/extension/connect?state=${encodeURIComponent(state)}` });
  }

  if (authPill) {
    authPill.addEventListener('click', () => {
      if (activeToken) {
        chrome.tabs.create({ url: `${WEB_BASE}/vault` });
      } else {
        openAlgoStackConnect();
      }
    });
  }

  if (btnReconnect) {
    btnReconnect.addEventListener('click', () => {
      openAlgoStackConnect();
    });
  }

  function renderProblem(data: LeetCodeProblem): void {
    activeProblemData = data;

    emptyState?.classList.add('hidden');
    detectedState?.classList.remove('hidden');

    if (problemTitle) problemTitle.textContent = data.title || data.slug;
    if (problemSlug) problemSlug.textContent = data.slug;

    if (problemUrl) {
      const displayUrl = data.url
        .replace(/^https?:\/\//, '')
        .replace(/\/$/, '');
      problemUrl.textContent = displayUrl;
      problemUrl.setAttribute('title', data.url);
    }

    if (problemDifficulty) {
      const diff = data.difficulty;
      if (diff) {
        const lower = diff.toLowerCase();
        let badgeClass = 'diff-unknown';
        if (lower.includes('easy')) badgeClass = 'diff-easy';
        else if (lower.includes('med')) badgeClass = 'diff-medium';
        else if (lower.includes('hard')) badgeClass = 'diff-hard';

        problemDifficulty.innerHTML = `<span class="diff-badge ${badgeClass}">${diff}</span>`;
      } else {
        problemDifficulty.innerHTML = `<span class="diff-badge diff-unknown">Medium</span>`;
      }
    }

    if (codeInput && data.code) {
      codeInput.value = data.code;
      updateCodeState();
    }

    if (languageSelect && data.language) {
      languageSelect.value = data.language;
    }
  }

  function showEmptyState(): void {
    detectedState?.classList.add('hidden');
    emptyState?.classList.remove('hidden');
  }

  function updateCodeState(): void {
    if (!codeInput) return;

    const code = codeInput.value;
    const hasCode = code.trim().length > 0;

    if (charCounter) {
      if (hasCode) {
        const lines = code.split('\n').length;
        charCounter.textContent = `${lines} ${lines === 1 ? 'line' : 'lines'}`;
      } else {
        charCounter.textContent = '';
      }
    }

    if (solutionStatusPill) {
      if (hasCode) {
        solutionStatusPill.classList.remove('hidden');
      } else {
        solutionStatusPill.classList.add('hidden');
      }
    }

    if (validationAlert && !validationAlert.classList.contains('hidden')) {
      validationAlert.classList.add('hidden');
    }

    if (activeProblemData) {
      activeProblemData.code = code;
      if (languageSelect) {
        activeProblemData.language = languageSelect.value;
      }
      chrome.storage.local.set({ currentProblem: activeProblemData });
    }
  }

  if (codeInput) {
    codeInput.addEventListener('input', updateCodeState);
    codeInput.addEventListener('change', updateCodeState);
  }

  if (languageSelect) {
    languageSelect.addEventListener('change', () => {
      if (activeProblemData && languageSelect) {
        activeProblemData.language = languageSelect.value;
        chrome.storage.local.set({ currentProblem: activeProblemData });
      }
    });
  }

  function showAlert(message: string, type: 'warning' | 'error' | 'success', showReconnectBtn = false): void {
    if (!validationAlert || !validationAlertText || !validationAlertIcon) return;

    validationAlert.className = `validation-alert alert-${type}`;
    validationAlertText.textContent = message;
    validationAlertIcon.textContent = type === 'success' ? '✓' : '⚠';
    validationAlert.classList.remove('hidden');

    if (btnReconnect) {
      if (showReconnectBtn) {
        btnReconnect.classList.remove('hidden');
      } else {
        btnReconnect.classList.add('hidden');
      }
    }
  }

  // Handle Import Button Click
  if (btnImport) {
    btnImport.addEventListener('click', async () => {
      // 1. Verify Authentication
      if (!activeToken) {
        await checkAuthStatus();
      }

      if (!activeToken) {
        showAlert('Please connect to AlgoStack first.', 'warning', true);
        return;
      }

      // 2. Validate Code Input
      const code = codeInput?.value || '';
      if (!code.trim()) {
        showAlert('Please paste your solution first.', 'warning', false);
        codeInput?.focus();
        return;
      }

      const selectedLanguage = languageSelect?.value || 'C++';
      const slug = activeProblemData?.slug || '';
      if (!slug || slug === 'unknown') {
        showAlert('No LeetCode problem detected. Please open a LeetCode problem page.', 'warning', false);
        return;
      }

      const title = activeProblemData?.title || slug.split('-').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const rawUrl = activeProblemData?.url || '';
      const url = rawUrl.startsWith('http') ? rawUrl : `https://leetcode.com/problems/${slug}/`;
      const difficulty = activeProblemData?.difficulty || 'Medium';

      // 3. Set Loading State
      btnImport.disabled = true;
      if (btnImportText) btnImportText.textContent = 'Importing...';
      if (validationAlert) validationAlert.classList.add('hidden');

      try {
        const payload = {
          title,
          slug,
          url,
          difficulty,
          language: selectedLanguage,
          code,
        };

        console.log('[AlgoStack Extension] Initiating import request:', { slug, title, language: selectedLanguage, url });

        const response = await fetch(`${API_BASE}/problems/import`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeToken}`,
          },
          body: JSON.stringify(payload),
        });

        const resJson = await response.json().catch(() => null);
        console.log('[AlgoStack Extension] Import API response:', response.status, resJson);

        if (!response.ok) {
          if (response.status === 401) {
            if (activeToken) rejectedTokens.add(activeToken);
            await chrome.storage.local.remove(['algostack_token', 'algostack_user', 'algostack_auth_updated_at']);
            activeToken = null;
            activeUser = null;
            updateAuthUI(false, 'Session Expired');
            showAlert('Your AlgoStack session has expired. Please reconnect.', 'error', true);
          } else {
            const errorMsg = resJson?.message || resJson?.error || 'Failed to import problem.';
            showAlert(errorMsg, 'error', false);
          }
          return;
        }

        const data = resJson?.data;
        if (!data || !data.success) {
          const errorMsg = resJson?.message || resJson?.error || 'Backend failed to confirm problem persistence.';
          console.error('[AlgoStack Extension] Import not confirmed:', resJson);
          showAlert(errorMsg, 'error', false);
          return;
        }

        const alreadyImported = data?.alreadyImported === true;
        resolvedVaultUrl = data?.vaultUrl ? `${WEB_BASE}${data.vaultUrl}` : `${WEB_BASE}/vault/${slug}`;

        // Save imported state
        await chrome.storage.local.set({
          lastImported: {
            ...payload,
            vaultUrl: resolvedVaultUrl,
            alreadyImported,
            importedAt: Date.now(),
          },
        });

        // 4. Render Success Screen
        if (formContainer && successScreen) {
          formContainer.classList.add('hidden');
          successScreen.classList.remove('hidden');

          if (successTitleText) {
            successTitleText.textContent = alreadyImported
              ? '✓ Already up to date in AlgoStack'
              : '✓ Imported to AlgoStack';
          }

          if (successValProblem) successValProblem.textContent = title;
          if (successValLang) successValLang.textContent = selectedLanguage;
          if (successValStatus) {
            successValStatus.textContent = alreadyImported ? 'Up to date' : 'Saved to Vault';
          }
        }
      } catch (err) {
        console.error('[AlgoStack Extension] Import request error:', err);
        showAlert("Couldn't connect to AlgoStack. Please try again.", 'error', false);
      } finally {
        btnImport.disabled = false;
        if (btnImportText) btnImportText.textContent = 'Import to AlgoStack';
      }
    });
  }

  // Open in AlgoStack Button Handler
  if (btnOpenVault) {
    btnOpenVault.addEventListener('click', () => {
      chrome.tabs.create({ url: resolvedVaultUrl });
    });
  }

  // Re-open form if user wants to edit code
  if (btnImportAgain) {
    btnImportAgain.addEventListener('click', () => {
      if (formContainer && successScreen) {
        successScreen.classList.add('hidden');
        formContainer.classList.remove('hidden');
      }
    });
  }

  async function getStoredProblem(): Promise<LeetCodeProblem | null> {
    try {
      const result = await chrome.storage.local.get(['currentProblem']);
      return result.currentProblem || null;
    } catch {
      return null;
    }
  }

  function isRecent(timestamp?: number): boolean {
    if (!timestamp) return false;
    return Date.now() - timestamp < 3600000;
  }

  function extractFromUrl(url: string): LeetCodeProblem | null {
    try {
      const match = url.match(/\/problems\/([^/]+)/);
      if (!match || !match[1]) return null;
      const slug = match[1].toLowerCase().trim();
      if (slug === 'all' || slug === 'favorite') return null;

      const title = slug
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      return {
        title,
        slug,
        url: `https://leetcode.com/problems/${slug}/`,
        detectedAt: Date.now(),
      };
    } catch {
      return null;
    }
  }
}
