import { CATEGORIES, CATEGORY_ICONS } from '../constants';

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most viewed' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'oldest', label: 'Oldest first' },
];

const PRICE_PRESETS = [100, 300, 500, 1000];

const TILES = [
  { value: '', label: 'All items', countKey: 'total' },
  { value: 'donate', label: 'Donate', sub: 'Free', countKey: 'donate' },
  { value: 'exchange', label: 'Exchange', sub: 'Swap', countKey: 'exchange' },
  { value: 'sell', label: 'Sell', sub: 'For cash', countKey: 'sell' },
];

// Big tag-shaped filters for Donate / Exchange / Sell. Props: value, counts, onChange(type)
// Listings marked "sell or exchange" are counted in both the Exchange and the Sell tile.
export function TypeTiles({ value, counts, onChange }) {
  return (
    <div className="type-tiles" role="group" aria-label="Filter by listing type">
      {TILES.map((tile) => (
        <button
          key={tile.countKey}
          type="button"
          className={`type-tile ${tile.value || 'all'}`}
          aria-pressed={value === tile.value}
          onClick={() => onChange(tile.value)}
        >
          <span className="tile-shape">
            <span className="tile-count">{counts[tile.countKey] ?? 0}</span>
            <span className="tile-text">
              <strong>{tile.label}</strong>
              {tile.sub && <small>{tile.sub}</small>}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

// Scrollable category chips. Props: value, onChange(category)
export function CategoryChips({ value, onChange }) {
  const chips = [{ value: '', label: 'Everything', icon: '✨' }].concat(
    CATEGORIES.map((c) => ({ value: c, label: c, icon: CATEGORY_ICONS[c] }))
  );
  return (
    <div className="chips" role="group" aria-label="Filter by category">
      {chips.map((chip) => (
        <button
          key={chip.value || 'all'}
          type="button"
          className="chip"
          aria-pressed={value === chip.value}
          onClick={() => onChange(chip.value)}
        >
          <span aria-hidden="true">{chip.icon}</span> {chip.label}
        </button>
      ))}
    </div>
  );
}

// Sort and budget dropdowns. Props: filters, onChange(patch)
export function FilterBar({ filters, onChange }) {
  const current = filters.maxPrice ? Number(filters.maxPrice) : 0;
  const options = PRICE_PRESETS.includes(current) || !current ? PRICE_PRESETS : [...PRICE_PRESETS, current].sort((a, b) => a - b);

  return (
    <div className="filter-bar">
      <label>
        <span className="visually-hidden">Budget</span>
        <select value={filters.maxPrice} onChange={(e) => onChange({ maxPrice: e.target.value })}>
          <option value="">Any price</option>
          {options.map((p) => (
            <option key={p} value={String(p)}>Up to ₹{p.toLocaleString('en-IN')}</option>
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
