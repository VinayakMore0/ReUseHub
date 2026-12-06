import { CATEGORIES, LISTING_TYPES } from '../constants';

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

// Donate / Exchange / Sell switch. Props: value, counts, onChange
export function TypeTabs({ value, counts, onChange }) {
  const total = (counts.donate || 0) + (counts.exchange || 0) + (counts.sell || 0);
  const tabs = [{ value: '', label: 'All items', count: total }].concat(
    LISTING_TYPES.map((t) => ({ value: t.value, label: t.label, count: counts[t.value] || 0 }))
  );

  return (
    <div className="type-tabs" role="group" aria-label="Filter by listing type">
      {tabs.map((tab) => (
        <button
          key={tab.value || 'all'}
          type="button"
          className={`type-tab ${tab.value}`}
          aria-pressed={value === tab.value}
          onClick={() => onChange(tab.value)}
        >
          {tab.value && <span className="dot" aria-hidden="true" />}
          {tab.label}
          <span className="tab-count">{tab.count}</span>
        </button>
      ))}
    </div>
  );
}

// Category and sort dropdowns. Props: filters, onChange(patch)
export function FilterBar({ filters, onChange }) {
  return (
    <div className="filter-bar">
      <label>
        <span className="visually-hidden">Category</span>
        <select value={filters.category} onChange={(e) => onChange({ category: e.target.value })}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="visually-hidden">Sort by</span>
        <select value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })}>
          {SORT_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
