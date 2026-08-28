export default function TickerSkeleton() {
  return (
    <div className="landing-ticker-skeleton" aria-hidden="true">
      <span className="skeleton-line skeleton-line--sm" />
      <span className="skeleton-line skeleton-line--lg" />
      <span className="skeleton-line skeleton-line--md" />
      <span className="skeleton-line skeleton-line--block" />
    </div>
  );
}
