import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { OAuthButtons } from '../components/OAuthButtons';
import { useAuthStore } from '../../../store/authStore';

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const register = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await register(name, email, password);
      const from = (location.state as { from?: { pathname: string; search?: string } } | null)?.from;
      const redirectPath = from ? `${from.pathname}${from.search || ''}` : '/dashboard';
      navigate(redirectPath, { replace: true });
    } catch {
      // On error, authStore sets the backend error message. Do NOT navigate to dashboard.
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="Start building your problem-solving vault today.">
      <form className="form-stack" onSubmit={onSubmit}>
        <div className="form-group">
          <label htmlFor="name">Name</label>
          <input 
            id="name"
            value={name} 
            onChange={(event) => setName(event.target.value)} 
            placeholder="John Doe"
            required 
          />
        </div>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input 
            id="email"
            value={email} 
            onChange={(event) => setEmail(event.target.value)} 
            type="email" 
            placeholder="name@company.com"
            required 
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input 
            id="password"
            value={password} 
            onChange={(event) => setPassword(event.target.value)} 
            type="password" 
            placeholder="Min. 8 characters"
            minLength={8} 
            required 
          />
        </div>
        {error ? <p className="form-error" style={{ color: 'var(--color-danger, #ef4444)', marginTop: '8px', fontSize: '14px' }}>{error}</p> : null}
        <button className="button primary" disabled={isLoading} style={{ width: '100%', marginTop: 'var(--space-md)' }}>
          {isLoading ? 'Creating...' : 'Create account'}
        </button>
      </form>
      <div style={{ margin: '20px 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
        <div style={{ flex: 1, height: '1px', background: 'var(--color-border, #e2e8f0)' }}></div>
        <span style={{ fontSize: '11px', color: 'var(--color-text-muted, #718096)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Or continue with</span>
        <div style={{ flex: 1, height: '1px', background: 'var(--color-border, #e2e8f0)' }}></div>
      </div>
      <OAuthButtons />
      <div className="auth-links" style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', marginTop: '16px' }}>
        <Link to="/login">Already have an account? Sign in</Link>
        <Link to="/" style={{ fontSize: '13px', color: 'var(--color-accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
          ← Back to Landing Page
        </Link>
      </div>
    </AuthCard>
  );
}
