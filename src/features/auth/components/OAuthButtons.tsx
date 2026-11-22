import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { apiClient } from '../../../services/apiClient';

export function OAuthButtons() {
  const navigate = useNavigate();
  const location = useLocation();
  const oauth = useAuthStore((state) => state.oauth);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    const handleCredentialResponse = async (response: any) => {
      try {
        const idToken = response.credential;
        await oauth('google', idToken);
        const from = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
        const redirectPath = from ? `${from.pathname}${from.search || ''}` : '/dashboard';
        navigate(redirectPath, { replace: true });
      } catch (err) {
        console.error('Google sign-in error:', err);
      }
    };

    const initializeGoogleBtn = (clientId: string) => {
      const google = (window as any).google;
      if (google && google.accounts && google.accounts.id && googleBtnRef.current) {
        google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
        });

        google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          width: googleBtnRef.current.clientWidth || 250,
        });
      }
    };

    const fetchConfigAndInit = async () => {
      try {
        const res = await apiClient<{ success: boolean; data: { clientId: string } }>('/auth/google/config');
        if (!active) return;

        const clientId = res.data.clientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
        if (!clientId) {
          console.warn('Google Client ID is missing. Google Sign-In will not render.');
          return;
        }

        if ((window as any).google?.accounts?.id) {
          initializeGoogleBtn(clientId);
        } else {
          const interval = setInterval(() => {
            if ((window as any).google?.accounts?.id) {
              initializeGoogleBtn(clientId);
              clearInterval(interval);
            }
          }, 100);
          return () => clearInterval(interval);
        }
      } catch (err) {
        console.error('Failed to load Google OAuth configuration from backend:', err);
        // Fallback to local environment variable if backend fails
        const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
        if (clientId && active) {
          if ((window as any).google?.accounts?.id) {
            initializeGoogleBtn(clientId);
          }
        }
      }
    };

    fetchConfigAndInit();

    return () => {
      active = false;
    };
  }, [oauth, navigate]);

  return (
    <div className="oauth-grid" style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', marginTop: '8px' }}>
      <button 
        type="button" 
        className="button secondary" 
        disabled 
        style={{ width: '100%', opacity: 0.6, cursor: 'not-allowed' }}
        title="GitHub OAuth is not configured yet"
      >
        <span>GitHub (Unavailable)</span>
      </button>
      <div 
        ref={googleBtnRef} 
        style={{ 
          width: '100%', 
          minHeight: '40px', 
          display: 'flex', 
          justifyContent: 'center',
          alignItems: 'center'
        }}
      ></div>
    </div>
  );
}
