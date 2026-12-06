export const CATEGORIES = [
  'Books', 'Electronics', 'Stationery', 'Lab Equipment', 'Clothing',
  'Furniture', 'Sports', 'Hostel Essentials', 'Other',
];

export const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

export const LISTING_TYPES = [
  { value: 'donate', label: 'Donate', hint: 'Give it away for free' },
  { value: 'exchange', label: 'Exchange', hint: 'Swap it for something you need' },
  { value: 'sell', label: 'Sell', hint: 'Set a price, pay in person' },
  { value: 'both', label: 'Sell or exchange', hint: 'Happy with either' },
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

// Suggestions for the meeting point and pickup spot fields
export const CAMPUS_SPOTS = [
  'Library entrance', 'Main canteen', 'College main gate', 'Department office',
  'Hostel lobby', 'Student activity centre', 'Sports ground',
];

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or duplicate' },
  { value: 'misleading', label: 'Misleading photo or description' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'prohibited', label: 'Item is not allowed' },
  { value: 'other', label: 'Something else' },
];

export const MAX_IMAGE_MB = 3;

export const TYPE_TEXT = { donate: 'Donation', exchange: 'Exchange', sell: 'For sale', both: 'Sell or exchange' };
export const DONE_TEXT = { donate: 'Donated', exchange: 'Exchanged', sell: 'Sold', both: 'Passed on' };
export const REQUEST_VERB = { receive: 'Request this item', buy: 'Request to buy', exchange: 'Propose an exchange' };
export const MODE_TEXT = { receive: 'Free request', buy: 'Wants to buy', exchange: 'Wants to swap' };

export const formatPrice = (item) => {
  const price = `₹${Number(item.price).toLocaleString('en-IN')}`;
  if (item.listingType === 'donate') return 'Free';
  if (item.listingType === 'exchange') return 'Swap';
  if (item.listingType === 'both') return `${price} or swap`;
  return price;
};

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  });

export const timeAgo = (value) => {
  const seconds = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  return formatDate(value);
};

// "YYYY-MM-DDTHH:mm" in local time, the format <input type="datetime-local"> expects
export const toLocalInputValue = (date) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Link that adds the meetup to Google Calendar (free, no API key)
export const calendarUrl = ({ title, place, dateTime, note }) => {
  const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const start = new Date(dateTime);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `ReUseHub handover: ${title}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    location: place,
    details: note || 'Item handover arranged on ReUseHub.',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};
