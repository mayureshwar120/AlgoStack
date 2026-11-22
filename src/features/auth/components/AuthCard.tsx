import { ReactNode } from 'react';
import { AlgoStackLogo } from '../../../components/ui/AlgoStackLogo';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand" style={{ padding: '0 0 var(--space-md)', justifyContent: 'center', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <AlgoStackLogo size="medium" />
        </div>
        <span className="eyebrow" style={{ marginBottom: 'var(--space-2xs)' }}>AUTHENTICATION</span>
        <h1 style={{ fontSize: '2.4rem', marginBottom: 'var(--space-2xs)' }}>{title}</h1>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-md)' }}>{subtitle}</p>
        <div className="form-stack">
          {children}
        </div>
      </section>
    </main>
  );
}
