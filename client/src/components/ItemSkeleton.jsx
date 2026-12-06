// Placeholder card shown while items load
export default function ItemSkeleton() {
  return (
    <div className="card skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-media" />
      <div className="card-body">
        <div className="skeleton skeleton-line w80" />
        <div className="skeleton skeleton-line w50" />
        <div className="skeleton skeleton-line w65" />
      </div>
    </div>
  );
}
