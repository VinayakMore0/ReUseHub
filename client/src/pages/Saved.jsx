import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import ItemCard from '../components/ItemCard';
import ItemSkeleton from '../components/ItemSkeleton';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';

export default function Saved() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/users/saved')
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-head">
        <h1>Saved items</h1>
      </div>
      <p className="muted lead">Tap the heart on any listing to keep it here. An item you un-heart stays on this page until you leave it.</p>

      {error && <ErrorNotice message={error} />}

      {loading && !error && (
        <div className="grid" role="status" aria-label="Loading saved items">
          {Array.from({ length: 4 }, (_, i) => <ItemSkeleton key={i} />)}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Nothing saved yet"
          text="Save things you might want so you can come back to them."
          action={<Link to="/" className="btn btn-primary">Browse items</Link>}
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid">
          {items.map((item) => <ItemCard key={item._id} item={item} />)}
        </div>
      )}
    </>
  );
}
