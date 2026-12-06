import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useAiEnabled from '../hooks/useAiEnabled';
import ItemCard from '../components/ItemCard';
import ItemSkeleton from '../components/ItemSkeleton';
import ErrorNotice from '../components/ErrorNotice';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import Icon from '../components/Icons';
import { TypeTiles, CategoryChips, FilterBar } from '../components/Filters';

const DEFAULT_FILTERS = { search: '', category: '', type: '', maxPrice: '', sort: 'newest', page: 1 };

export default function Home() {
  const { user } = useAuth();
  const toast = useToast();
  const aiEnabled = useAiEnabled();

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, page: 1, counts: {} });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSummary, setAiSummary] = useState('');

  useEffect(() => {
    api.get('/items/stats').then(({ data: s }) => setStats(s)).catch(() => {});
  }, []);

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

  const updateFilters = (patch) => {
    setAiSummary('');
    setFilters((f) => ({ ...f, page: 1, ...patch }));
  };

  const clearFilters = () => {
    setSearchInput('');
    setAiSummary('');
    setFilters(DEFAULT_FILTERS);
  };

  // "cheap first year physics book" becomes real filters
  const askAi = async () => {
    const query = searchInput.trim();
    if (query.length < 3) {
      toast.error('Type what you are looking for first');
      return;
    }
    setAiBusy(true);
    try {
      const { data: r } = await api.post('/ai/search', { query });
      setSearchInput(r.search);
      setFilters({
        ...DEFAULT_FILTERS,
        search: r.search,
        category: r.category,
        type: r.type,
        maxPrice: r.maxPrice ? String(r.maxPrice) : '',
      });
      setAiSummary(r.summary || 'Filters applied');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAiBusy(false);
    }
  };

  const hasFilters = filters.search || filters.category || filters.type || filters.maxPrice;

  return (
    <>
      <section className="hero-band">
        <div className="container hero">
          <p className="eyebrow">College item exchange</p>
          <h1>Pass it on to someone who needs it</h1>
          <p className="hero-text">
            Textbooks, lab gear and hostel finds that students on campus donate, swap or sell to each other.
          </p>

          <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); if (aiEnabled) askAi(); }}>
            <div className="search-field">
              <Icon name="search" size={18} />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => { setSearchInput(e.target.value); setAiSummary(''); }}
                placeholder={aiEnabled ? 'Try: cheap first-year physics book' : 'Search by title, author or description'}
                aria-label="Search items"
              />
            </div>
            {aiEnabled && (
              <button type="submit" className="btn btn-ai" disabled={aiBusy}>
                <Icon name="sparkle" size={16} /> {aiBusy ? 'Thinking…' : 'Ask AI'}
              </button>
            )}
            <Link to={user ? '/items/new' : '/register'} className="btn btn-light">
              {user ? 'List an item' : 'Join to list an item'}
            </Link>
          </form>

          {stats && stats.passedOn > 0 && (
            <p className="impact">
              <strong>{stats.passedOn}</strong> {stats.passedOn === 1 ? 'item has' : 'items have'} already found a new home on campus.
            </p>
          )}
        </div>
      </section>

      <div className="container home-body">
        <TypeTiles value={filters.type} counts={data.counts} onChange={(type) => updateFilters({ type })} />
        <CategoryChips value={filters.category} onChange={(category) => updateFilters({ category })} />

        {aiSummary && (
          <p className="ai-chip" role="status">
            <Icon name="sparkle" size={14} /> AI search: {aiSummary}
            <button type="button" onClick={clearFilters} aria-label="Clear AI search"><Icon name="x" size={14} /></button>
          </p>
        )}

        <div className="toolbar">
          <p className="results-meta" aria-live="polite">
            {loading ? 'Loading items…' : `${data.total} ${data.total === 1 ? 'item' : 'items'} available`}
          </p>
          <FilterBar filters={filters} onChange={updateFilters} />
        </div>

        {error && <ErrorNotice message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

        {loading && !error && (
          <div className="grid" role="status" aria-label="Loading items">
            {Array.from({ length: 8 }, (_, i) => <ItemSkeleton key={i} />)}
          </div>
        )}

        {!loading && !error && (
          <>
            {data.items.length === 0 ? (
              <EmptyState
                title={hasFilters ? 'No items match your search' : 'Nothing listed yet'}
                text={hasFilters ? 'Try different words, or clear the filters.' : 'Be the first to list something.'}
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
                {data.items.map((item) => <ItemCard key={item._id} item={item} />)}
              </div>
            )}
            <Pagination page={data.page || 1} pages={data.pages} onChange={(page) => updateFilters({ page })} />
          </>
        )}
      </div>
    </>
  );
}
