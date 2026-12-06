import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import Icon from './Icons';

// variant "overlay": round heart on a card photo. variant "full": labelled button on the details page.
export default function SaveButton({ itemId, variant = 'overlay' }) {
  const { user, savedIds, toggleSaved } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const saved = savedIds.has(itemId);

  const handleClick = async () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    try {
      await toggleSaved(itemId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <button
      type="button"
      className={`save-btn ${variant}${saved ? ' saved' : ''}`}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved items' : 'Save this item'}
      onClick={handleClick}
    >
      <Icon name="heart" fill={saved} size={variant === 'overlay' ? 18 : 16} />
      {variant === 'full' && (saved ? 'Saved' : 'Save')}
    </button>
  );
}
