import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { formatDate } from '../constants';
import ItemCard from '../components/ItemCard';
import Avatar from '../components/Avatar';
import Stars from '../components/Stars';
import Icon from '../components/Icons';
import Spinner from '../components/Spinner';
import ErrorNotice from '../components/ErrorNotice';

export default function PublicProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/users/${id}/public`)
      .then(({ data: result }) => setData(result))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Loading profile" />;
  if (error) return <ErrorNotice message={error} />;

  const { user, items, passedOn, reviews } = data;

  return (
    <>
      <p className="crumb"><Link to="/">← All items</Link></p>

      <header className="profile-head">
        <Avatar name={user.name} size={72} />
        <div>
          <h1>{user.name}</h1>
          <p className="muted">{user.department || 'Student'}, member since {formatDate(user.createdAt)}</p>
          <p><Stars value={user.ratingAvg} count={user.ratingCount} size={16} /></p>
        </div>
        <div className="profile-stats">
          <div><strong>{items.length}</strong><span>Listed now</span></div>
          <div><strong>{passedOn}</strong><span>Passed on</span></div>
        </div>
      </header>

      <h2 className="section-title">Listings</h2>
      {items.length === 0 ? (
        <p className="muted">Nothing listed right now.</p>
      ) : (
        <div className="grid">
          {items.map((item) => <ItemCard key={item._id} item={{ ...item, owner: undefined }} />)}
        </div>
      )}

      <h2 className="section-title spaced">Reviews</h2>
      {reviews.length === 0 ? (
        <p className="muted">No reviews yet. Reviews appear after a handover is completed.</p>
      ) : (
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r._id}>
              <div className="review-head">
                <Avatar name={r.reviewer?.name || '?'} size={28} />
                <strong>{r.reviewer?.name || 'A student'}</strong>
                <span className="stars" aria-label={`${r.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={13} fill={n <= r.rating} />)}
                </span>
                <span className="muted small">{formatDate(r.createdAt)}</span>
              </div>
              {r.comment && <p>{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
