import { formatPrice } from '../constants';

// The tag colour tells the listing type: green = free, blue = swap, amber = price.
// A "sell or exchange" listing shows both: the price in amber, then "or swap" in blue.
export default function PriceTag({ item }) {
  if (item.listingType === 'both') {
    return (
      <span className="price-tag both">
        <span className="seg sell">₹{Number(item.price).toLocaleString('en-IN')}</span>
        <span className="seg exchange">or swap</span>
      </span>
    );
  }
  return <span className={`price-tag ${item.listingType}`}>{formatPrice(item)}</span>;
}
