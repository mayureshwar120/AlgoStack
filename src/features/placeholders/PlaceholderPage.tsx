import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { StateBlock } from '../../components/ui/StateBlock';

interface PlaceholderPageProps {
  title: string;
}

export function PlaceholderPage({ title }: PlaceholderPageProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');

  useEffect(() => {
    const timer = window.setTimeout(() => setStatus('empty'), 250);
    return () => window.clearTimeout(timer);
  }, [title]);

  return (
    <section className="page-stack">
      <PageHeader title={title} description="This module is queued after the core vault and import experience feels complete." />
      <div className="state-demo-row">
        {status === 'loading' ? (
          <StateBlock type="loading" title="Loading page state" message="Preparing the page shell." />
        ) : (
          <StateBlock type="empty" title="Coming soon" message="The route is reserved, but the production workflow is not part of the current UI pass." />
        )}
      </div>
    </section>
  );
}
