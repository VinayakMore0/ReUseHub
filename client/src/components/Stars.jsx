import Icon from './Icons';

// Average rating, e.g. "★ 4.8 (5)". Shows "No ratings yet" for new members.
export default function Stars({ value = 0, count = 0, size = 14 }) {
  if (!count) return <span className="stars none">No ratings yet</span>;
  return (
    <span className="stars" aria-label={`${value} out of 5 from ${count} ${count === 1 ? 'review' : 'reviews'}`}>
      <Icon name="star" fill size={size} />
      <strong>{Number(value).toFixed(1)}</strong>
      <span>({count})</span>
    </span>
  );
}
