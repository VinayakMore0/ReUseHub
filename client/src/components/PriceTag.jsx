import { formatPrice } from '../constants';

// The tag colour tells the listing type: green = free, blue = swap, amber = price
export default function PriceTag({ item }) {
  return <span className={`price-tag ${item.listingType}`}>{formatPrice(item)}</span>;
}
