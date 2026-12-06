import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFound() {
  return (
    <EmptyState
      title="This page doesn't exist"
      text="The link may be broken, or the listing may have been removed."
      action={<Link to="/" className="btn btn-primary">Browse items</Link>}
    />
  );
}
