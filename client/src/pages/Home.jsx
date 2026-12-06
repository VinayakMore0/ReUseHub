import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import ItemCard from '../components/ItemCard';
import Spinner from '../components/Spinner';
import ErrorNotice from '../components/ErrorNotice';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { TypeTabs, FilterBar } from '../components/Filters';
import { useAuth } from '../context/AuthContext';

const DEFAULT_FILTERS = { search: '', category: '', type: '', sort: 'newest', page: 1 };

export default function Home() {
  const { user } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, counts: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Wait until the user stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      const term = searchInput.trim();
      setFilters((f) => (f.search === term ? f : { ...f, search: term, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load items whenever a filter changes
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    api
      .get('/items', { params: { ...filters, limit: 12 }, signal: controller.signal })
      .then(({ data: result }) => {
        setData(result);
        setLoading(false);
      })
      .catch((err) => {
        if (err.code === 'ERR_CANCELED') return; // a newer request replaced this one
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => controller.abort();
  }, [filters, reloadKey]);

  const updateFilters = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));
  const clearFilters = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
  };
  const hasFilters = filters.search || filters.category || filters.type;

  return (
    <>
      <section className="hero">
        <h1>Pass it on to someone who needs it</h1>
        <p className="hero-text">
          Textbooks, lab gear and hostel finds that students on campus donate, swap or sell to each other.
        </p>
        <div className="hero-search">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, author or description"
            aria-label="Search items"
          />
          <Link to={user ? '/items/new' : '/register'} className="btn btn-primary">
            {user ? 'List an item' : 'Join to list an item'}
          </Link>
        </div>
      </section>

      <section aria-label="Listings">
        <div className="toolbar">
          <TypeTabs value={filters.type} counts={data.counts} onChange={(type) => updateFilters({ type })} />
          <FilterBar filters={filters} onChange={updateFilters} />
        </div>

        {error && <ErrorNotice message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
        {loading && <Spinner label="Loading items" />}

        {!loading && !error && (
          <>
            <p className="results-meta" aria-live="polite">
              {data.total} {data.total === 1 ? 'item' : 'items'} available
            </p>

            {data.items.length === 0 ? (
              <EmptyState
                title={hasFilters ? 'No items match your search' : 'Nothing listed yet'}
                text={hasFilters ? 'Try a different word or clear the filters.' : 'Be the first to list something.'}
                action={
                  hasFilters ? (
                    <button type="button" className="btn btn-quiet" onClick={clearFilters}>Clear filters</button>
                  ) : (
                    <Link to="/items/new" className="btn btn-primary">List an item</Link>
                  )
                }
              />
            ) : (
              <div className="grid">
                {data.items.map((item) => (
                  <ItemCard key={item._id} item={item} />
                ))}
              </div>
            )}

            <Pagination page={data.page || 1} pages={data.pages} onChange={(page) => updateFilters({ page })} />
          </>
        )}
      </section>
    </>
  );
}
