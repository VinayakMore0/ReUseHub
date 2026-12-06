import { Link } from 'react-router-dom';
import { DONE_TEXT } from '../constants';
import ItemImage from './ItemImage';
import PriceTag from './PriceTag';
import SaveButton from './SaveButton';
import Avatar from './Avatar';
import Stars from './Stars';

// Props: item (listing data) and an optional footer (e.g. edit / delete buttons)
export default function ItemCard({ item, footer }) {
  const done = item.status === 'completed';
  return (
    <article className={`card item-card${done ? ' is-done' : ''}`}>
      <Link to={`/items/${item._id}`} className="card-link">
        <div className="card-media">
          <ItemImage item={item} />
          <PriceTag item={item} />
          {done && <span className="done-flag">{DONE_TEXT[item.listingType]}</span>}
        </div>
        <div className="card-body">
          <h3 className="card-title">{item.title}</h3>
          {item.author && <p className="card-author">by {item.author}</p>}
          <p className="card-meta">
            <span>{item.category}</span>
            <span>{item.condition}</span>
          </p>
          {item.owner?.name && (
            <p className="card-owner">
              <Avatar name={item.owner.name} size={22} />
              <span className="card-owner-name">{item.owner.name}</span>
              {item.owner.ratingCount > 0 && <Stars value={item.owner.ratingAvg} count={item.owner.ratingCount} size={12} />}
            </p>
          )}
        </div>
      </Link>
      {!done && <SaveButton itemId={item._id} />}
      {footer && <div className="card-footer">{footer}</div>}
    </article>
  );
}
