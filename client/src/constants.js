export const CATEGORIES = [
  'Books', 'Electronics', 'Stationery', 'Lab Equipment', 'Clothing',
  'Furniture', 'Sports', 'Hostel Essentials', 'Other',
];

export const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

export const LISTING_TYPES = [
  { value: 'donate', label: 'Donate', hint: 'Give it away for free' },
  { value: 'exchange', label: 'Exchange', hint: 'Swap it for something you need' },
  { value: 'sell', label: 'Sell', hint: 'Set a price and pay in person' },
];

export const CATEGORY_ICONS = {
  Books: '📚',
  Electronics: '🔌',
  Stationery: '✏️',
  'Lab Equipment': '🧪',
  Clothing: '🧥',
  Furniture: '🪑',
  Sports: '🏸',
  'Hostel Essentials': '🛏️',
  Other: '📦',
};

export const MAX_IMAGE_MB = 3;

export const TYPE_TEXT = { donate: 'Donation', exchange: 'Exchange', sell: 'For sale' };
export const DONE_TEXT = { donate: 'Donated', exchange: 'Exchanged', sell: 'Sold' };
export const REQUEST_VERB = {
  donate: 'Request this item',
  exchange: 'Propose an exchange',
  sell: 'Request to buy',
};

export const formatPrice = (item) => {
  if (item.listingType === 'donate') return 'Free';
  if (item.listingType === 'exchange') return 'Swap';
  return `₹${Number(item.price).toLocaleString('en-IN')}`;
};

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
