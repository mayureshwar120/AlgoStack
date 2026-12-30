import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { useAuthStore } from '../../../store/authStore';
import { apiClient } from '../../../services/apiClient';

interface ExtensionCodeResponse {
  success: boolean;
  data: {
    code: string;
    expiresIn: number;
  };
}

export function ExtensionConnectPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const stateParam = searchParams.get('state') || '';

  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hydrate = useAuthStore((s) => s.hydrate);

  const [status, setStatus] = useState<'checking_auth' | 'authorizing' | 'connected' | 'error'>('checking_auth');
  const [isAuthVerified, setIsAuthVerified] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // 1. Ensure user session is hydrated and verified with backend
  useEffect(() => {
    let isMounted = true;
    hydrate().finally(() => {
      if (isMounted) {
        setIsAuthVerified(true);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [hydrate]);

  // 2. Redirect to login if unauthenticated or expired
  useEffect(() => {
    if (!isAuthVerified) return;

    const localToken = token || localStorage.getItem('recallhub_session_token') || localStorage.getItem('procode_session_token');
    if (!isAuthenticated || !localToken) {
      navigate('/login', {
        replace: true,
        state: { from: location },
      });
    } else if (status === 'checking_auth') {
      setStatus('authorizing');
    }
  }, [isAuthVerified, isAuthenticated, token, location, navigate, status]);

  // 3. Initiate handshake when authorized
  useEffect(() => {
    if (status !== 'authorizing') return;

    let isMounted = true;
    let extensionAcked = false;
    let retryInterval: ReturnType<typeof setInterval> | null = null;
    let detectTimeout: ReturnType<typeof setTimeout> | null = null;
    let exchangeTimeout: ReturnType<typeof setTimeout> | null = null;

    const clearAllTimers = () => {
      if (retryInterval) {
        clearInterval(retryInterval);
        retryInterval = null;
      }
      if (detectTimeout) {
        clearTimeout(detectTimeout);
        detectTimeout = null;
      }
      if (exchangeTimeout) {
        clearTimeout(exchangeTimeout);
        exchangeTimeout = null;
      }
    };

    // Listen for extension acknowledgement, confirmation, or error
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (event.data?.source !== 'algostack-extension') return;

      if (event.data?.type === 'ALGOSTACK_EXTENSION_ACK') {
        extensionAcked = true;
        if (retryInterval) {
          clearInterval(retryInterval);
          retryInterval = null;
        }
        if (detectTimeout) {
          clearTimeout(detectTimeout);
          detectTimeout = null;
        }
        if (!exchangeTimeout) {
          exchangeTimeout = setTimeout(() => {
            if (isMounted) {
              setErrorMessage('Extension authorization timed out while contacting the server. Please try again.');
              setStatus('error');
            }
          }, 20000);
        }
      } else if (event.data?.type === 'ALGOSTACK_EXTENSION_CONNECTED') {
        clearAllTimers();
        if (isMounted) {
          setStatus('connected');
        }
      } else if (event.data?.type === 'ALGOSTACK_EXTENSION_ERROR') {
        clearAllTimers();
        if (isMounted) {
          setErrorMessage(event.data?.message || 'Unable to connect to AlgoStack extension. Please try again.');
          setStatus('error');
        }
      }
    };

    window.addEventListener('message', handleMessage);

    const performHandshake = async () => {
      try {
        // Request single-use one-time authorization code from backend
        const res = await apiClient<ExtensionCodeResponse>('/auth/extension/code', {
          method: 'POST',
          body: JSON.stringify({ state: stateParam }),
        });

        if (!isMounted) return;

        const { code } = res.data;

        const payload = {
          source: 'algostack-web',
          type: 'ALGOSTACK_EXTENSION_CONNECT',
          code,
          state: stateParam,
        };

        window.postMessage(payload, window.location.origin);

        // Retry posting until extension content script acknowledges receipt (in case document_idle is still loading)
        retryInterval = setInterval(() => {
          if (!isMounted || extensionAcked) {
            if (retryInterval) {
              clearInterval(retryInterval);
              retryInterval = null;
            }
            return;
          }
          window.postMessage(payload, window.location.origin);
        }, 300);

        // Fail clearly if the extension content script never responds
        detectTimeout = setTimeout(() => {
          if (isMounted && !extensionAcked) {
            clearAllTimers();
            setErrorMessage(
              'AlgoStack Chrome extension was not detected. Make sure the extension is installed, enabled, and up to date, then try again.'
            );
            setStatus('error');
          }
        }, 4000);
      } catch (err: any) {
        if (!isMounted) return;
        if (err?.status === 401) {
          navigate('/login', {
            replace: true,
            state: { from: location },
          });
          return;
        }
        console.error('[AlgoStack] Extension authorization error:', err);
        setErrorMessage(err?.message || 'Failed to authorize extension');
        setStatus('error');
      }
    };

    performHandshake();

    return () => {
      isMounted = false;
      clearAllTimers();
      window.removeEventListener('message', handleMessage);
    };
  }, [status, stateParam, location, navigate]);

  const handleRetry = () => {
    setErrorMessage('');
    setStatus('authorizing');
  };

  return (
    <AuthCard
      title="Companion Extension"
      subtitle="Connect your AlgoStack LeetCode Companion extension."
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', marginTop: '8px' }}>
        {(status === 'checking_auth' || status === 'authorizing') && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '24px 16px',
              borderRadius: '12px',
              backgroundColor: 'var(--color-bg-secondary, rgba(255, 255, 255, 0.04))',
              border: '1px solid var(--color-border, rgba(255, 255, 255, 0.08))',
              textAlign: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                border: '3px solid rgba(16, 185, 129, 0.2)',
                borderTopColor: 'var(--color-accent, #10b981)',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
              }}
            />
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            <div>
              <p style={{ fontWeight: 600, fontSize: '15px', color: 'var(--color-text-primary)' }}>
                {status === 'checking_auth' ? 'Verifying session...' : 'Connecting to extension...'}
              </p>
              {status === 'authorizing' && (
                <p style={{ fontSize: '13px', color: 'var(--color-text-muted, #94a3b8)', marginTop: '4px' }}>
                  Authorizing session for <strong style={{ color: 'var(--color-text-primary)' }}>{user?.name || user?.email}</strong>
                </p>
              )}
            </div>
          </div>
        )}

        {status === 'connected' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '24px 16px',
              borderRadius: '12px',
              backgroundColor: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              textAlign: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                color: '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 700,
              }}
            >
              ✓
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#10b981', margin: 0 }}>
                Extension Connected!
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary, #cbd5e1)', marginTop: '6px', lineHeight: 1.5 }}>
                Your AlgoStack session is now linked to the companion extension. You can close this tab and return to LeetCode.
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                width: '100%',
                gap: '8px',
                marginTop: '8px',
              }}
            >
              <button
                type="button"
                className="button primary"
                onClick={() => window.open('https://leetcode.com', '_blank')}
                style={{ width: '100%' }}
              >
                Go to LeetCode
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => navigate('/vault')}
                style={{ width: '100%' }}
              >
                Open Knowledge Vault
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '24px 16px',
              borderRadius: '12px',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              textAlign: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 700,
              }}
            >
              ⚠
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#ef4444', margin: 0 }}>
                Authorization Failed
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary, #cbd5e1)', marginTop: '6px' }}>
                {errorMessage || 'Unable to connect to AlgoStack extension. Please try again.'}
              </p>
            </div>

            <button
              type="button"
              className="button primary"
              onClick={handleRetry}
              style={{ width: '100%', marginTop: '4px' }}
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </AuthCard>
  );
}
