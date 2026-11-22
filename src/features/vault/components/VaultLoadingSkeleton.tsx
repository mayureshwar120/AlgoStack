export function VaultLoadingSkeleton() {
  return (
    <section className="vault-page page-stack vault-skeleton">
      <div className="vault-page-top">
        <div className="vault-skeleton-block vault-skeleton-title" />
        <div className="vault-skeleton-block vault-skeleton-progress" />
      </div>
      <div className="vault-layout">
        <div className="vault-main">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="vault-skeleton-block vault-skeleton-card" />
          ))}
        </div>
        <div className="vault-skeleton-block vault-skeleton-nav" />
      </div>
    </section>
  );
}
