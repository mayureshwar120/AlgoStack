import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

interface StateBlockProps {
  type: 'loading' | 'empty' | 'error';
  title: string;
  message: string;
  action?: ReactNode;
}

export function StateBlock({ type, title, message, action }: StateBlockProps) {
  const Icon = type === 'loading' ? Loader2 : type === 'error' ? AlertTriangle : Inbox;
  return (
    <div className="state-block">
      <Icon className={type === 'loading' ? 'spin' : undefined} size={28} />
      <h2>{title}</h2>
      <p>{message}</p>
      {action}
    </div>
  );
}
