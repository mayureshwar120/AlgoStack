import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { useAuthStore } from '../../../store/authStore';

export function ForgotPasswordPage() {
  const forgotPassword = useAuthStore((state) => state.forgotPassword);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await forgotPassword(email);
    setSent(true);
  }

  return (
    <AuthCard title="Reset password" subtitle="Request a reset link for your AlgoStack account.">
      {sent ? (
        <div className="tag" style={{ width: '100%', justifyContent: 'center', padding: 'var(--space-md)' }}>
          A reset link has been sent to your email.
        </div>
      ) : (
        <form className="form-stack" onSubmit={onSubmit}>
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
          {error ? <p className="form-error">{error}</p> : null}
          <button className="button primary" disabled={isLoading} style={{ width: '100%', marginTop: 'var(--space-md)' }}>
            {isLoading ? 'Sending...' : 'Send reset link'}
          </button>
        </form>
      )}
      <div className="auth-links" style={{ justifyContent: 'center' }}>
        <Link to="/login">Back to sign in</Link>
      </div>
    </AuthCard>
  );
}
