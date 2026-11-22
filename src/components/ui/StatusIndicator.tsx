interface StatusIndicatorProps {
  status: 'success' | 'warning' | 'error' | 'default';
  label: string;
}

export function StatusIndicator({ status, label }: StatusIndicatorProps) {
  const dotColor = status === 'default' ? 'warning' : status;
  
  return (
    <div className="status-dot">
      <span className={`dot ${dotColor}`} />
      <span>{label}</span>
    </div>
  );
}
