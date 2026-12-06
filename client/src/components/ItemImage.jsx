import { CATEGORY_ICONS } from '../constants';
import { assetUrl } from '../api/client';

// Shows the uploaded photo, or a category placeholder when there isn't one
export default function ItemImage({ item }) {
  if (item.image) {
    return <img className="item-img" src={assetUrl(item.image)} alt={item.title} loading="lazy" />;
  }
  return (
    <div className="item-img placeholder" role="img" aria-label={`${item.category}, no photo`}>
      <span className="placeholder-icon" aria-hidden="true">{CATEGORY_ICONS[item.category] || '📦'}</span>
      <span>{item.category}</span>
    </div>
  );
}
