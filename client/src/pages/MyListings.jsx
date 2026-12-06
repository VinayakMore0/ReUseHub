import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import ItemCard from '../components/ItemCard';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';
import Icon from '../components/Icons';
import Spinner from '../components/Spinner';

export default function MyListings() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .get('/items/mine')
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/items/${toDelete._id}`);
      setItems((list) => list.filter((i) => i._id !== toDelete._id));
      toast.success('Listing deleted');
      setToDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>My listings</h1>
        <Link to="/items/new" className="btn btn-primary">List an item</Link>
      </div>

      {loading && <Spinner label="Loading your listings" />}
      {error && <ErrorNotice message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="You haven't listed anything yet"
          text="Got a textbook or gadget you no longer use? Pass it on to a junior."
          action={<Link to="/items/new" className="btn btn-primary">List your first item</Link>}
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid">
          {items.map((item) => (
            <ItemCard
              key={item._id}
              item={item}
              footer={
                <>
                  {item.pendingCount > 0 && (
                    <Link to="/requests" className="pending-link">
                      {item.pendingCount} pending {item.pendingCount === 1 ? 'request' : 'requests'}
                    </Link>
                  )}
                  <p className="views"><Icon name="eye" size={14} /> {item.views} {item.views === 1 ? 'view' : 'views'}</p>
                  <div className="card-actions">
                    {item.status === 'available' && (
                      <Link to={`/items/${item._id}/edit`} className="btn btn-quiet btn-sm">Edit</Link>
                    )}
                    <button type="button" className="btn btn-danger-quiet btn-sm" onClick={() => setToDelete(item)}>
                      Delete
                    </button>
                  </div>
                </>
              }
            />
          ))}
        </div>
      )}

      {toDelete && (
        <ConfirmDialog
          title={`Delete "${toDelete.title}"?`}
          message="The listing, its photo and any requests for it will be removed. This can't be undone."
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
