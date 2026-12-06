import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { assetUrl, getErrorMessage, getFieldErrors } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CAMPUS_SPOTS, CATEGORIES, CONDITIONS, LISTING_TYPES, MAX_IMAGE_MB } from '../constants';
import Field from '../components/Field';
import Spinner from '../components/Spinner';
import AiAssist from '../components/AiAssist';

const ALLOWED_IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const EMPTY = {
  listingType: 'donate',
  title: '',
  category: 'Books',
  author: '',
  condition: 'Good',
  price: '',
  exchangeFor: '',
  pickupLocation: '',
  description: '',
};

// One form for both "List an item" (/items/new) and "Edit listing" (/items/:id/edit)
export default function ItemForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [existingImage, setExistingImage] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [aiPrice, setAiPrice] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  const type = form.listingType;
  const showPrice = type === 'sell' || type === 'both';
  const showExchange = type === 'exchange' || type === 'both';

  // Edit mode: load the current listing into the form
  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/items/${id}`)
      .then(({ data }) => {
        const item = data.item;
        if (item.owner._id !== user._id) {
          toast.error('You can only edit your own listings');
          navigate('/my-listings', { replace: true });
          return;
        }
        if (item.status === 'completed') {
          toast.error('Completed listings can no longer be edited');
          navigate('/my-listings', { replace: true });
          return;
        }
        setForm({
          listingType: item.listingType,
          title: item.title,
          category: item.category,
          author: item.author || '',
          condition: item.condition,
          price: item.price > 0 ? String(item.price) : '',
          exchangeFor: item.exchangeFor || '',
          pickupLocation: item.pickupLocation || '',
          description: item.description,
        });
        setExistingImage(item.image || '');
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/my-listings', { replace: true });
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Preview the chosen photo, and free the temporary URL afterwards
  useEffect(() => {
    if (!imageFile) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const setField = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };
  const handleChange = (e) => setField(e.target.name, e.target.value);

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!ALLOWED_IMAGES.includes(file.type)) {
      setErrors((er) => ({ ...er, image: 'Choose a JPG, PNG, WEBP or GIF image' }));
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setErrors((er) => ({ ...er, image: `Image must be ${MAX_IMAGE_MB} MB or smaller` }));
      e.target.value = '';
      return;
    }
    setErrors((er) => ({ ...er, image: undefined }));
    setImageFile(file);
    setRemoveImage(false);
  };

  // Fill the form with what the AI drafted
  const applyAi = (r) => {
    setForm((f) => ({
      ...f,
      title: r.title || f.title,
      category: r.category,
      condition: r.condition,
      author: r.author || f.author,
      description: r.description || f.description,
      price: (f.listingType === 'sell' || f.listingType === 'both') && !f.price && r.suggestedPrice ? String(r.suggestedPrice) : f.price,
    }));
    setAiPrice(r.suggestedPrice ? { amount: r.suggestedPrice, reason: r.priceReason } : null);
    setErrors({});
  };

  const validate = () => {
    const next = {};
    const title = form.title.trim();
    if (title.length < 3) next.title = 'Title must be at least 3 characters';
    else if (title.length > 100) next.title = 'Title can be at most 100 characters';

    if (form.description.trim().length < 10) next.description = 'Describe the item in at least 10 characters';

    if (showPrice) {
      const price = Number(form.price);
      if (form.price === '' || Number.isNaN(price) || price <= 0) next.price = 'Enter a price greater than 0';
    }
    if (type === 'exchange' && !form.exchangeFor.trim()) {
      next.exchangeFor = 'Say what you would like in exchange';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    // Files can't be sent as JSON, so the listing is sent as multipart form data
    const payload = { ...form, author: form.category === 'Books' ? form.author : '' };
    const body = new FormData();
    Object.entries(payload).forEach(([key, value]) => body.append(key, value.trim()));
    if (imageFile) body.append('image', imageFile);
    if (isEdit && removeImage && !imageFile) body.append('removeImage', 'true');

    setSubmitting(true);
    try {
      const { data } = isEdit ? await api.put(`/items/${id}`, body) : await api.post('/items', body);
      toast.success(isEdit ? 'Changes saved' : 'Your item is now listed');
      navigate(`/items/${data.item._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading listing" />;

  const shownImage = preview || (!removeImage && existingImage ? assetUrl(existingImage) : '');
  const bind = (name) => ({
    id: name,
    name,
    value: form[name],
    onChange: handleChange,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  return (
    <div className="form-page">
      <p className="crumb"><Link to={isEdit ? `/items/${id}` : '/'}>← Back</Link></p>
      <h1>{isEdit ? 'Edit listing' : 'List an item'}</h1>

      <form className="form-card wide" onSubmit={handleSubmit} noValidate>
        <fieldset className="type-picker">
          <legend>How do you want to pass it on?</legend>
          <div className="type-options">
            {LISTING_TYPES.map((t) => (
              <label key={t.value} className={`type-option ${t.value}`}>
                <input
                  type="radio" name="listingType" value={t.value}
                  checked={form.listingType === t.value} onChange={handleChange}
                />
                <span className="type-box">
                  <strong>{t.label}</strong>
                  <small>{t.hint}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {!isEdit && <AiAssist imageFile={imageFile} hint={form.title} onResult={applyAi} />}

        <Field label="Title" htmlFor="title" error={errors.title}>
          <input type="text" maxLength={100} placeholder="For example: Data Structures Using C" {...bind('title')} />
        </Field>

        <div className="form-grid">
          <Field label="Category" htmlFor="category" error={errors.category}>
            <select {...bind('category')}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Condition" htmlFor="condition" error={errors.condition}>
            <select {...bind('condition')}>
              {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>

        {form.category === 'Books' && (
          <Field label="Author" htmlFor="author" error={errors.author} optional>
            <input type="text" maxLength={80} {...bind('author')} />
          </Field>
        )}

        {showPrice && (
          <Field
            label="Price (₹)" htmlFor="price" error={errors.price}
            hint={
              aiPrice ? (
                <>
                  AI suggests ₹{aiPrice.amount.toLocaleString('en-IN')}. {aiPrice.reason}{' '}
                  {String(aiPrice.amount) !== form.price && (
                    <button type="button" className="link-btn" onClick={() => setField('price', String(aiPrice.amount))}>Use this price</button>
                  )}
                </>
              ) : 'Buyers pay you in person.'
            }
          >
            <input type="number" min="1" step="1" inputMode="numeric" {...bind('price')} />
          </Field>
        )}

        {showExchange && (
          <Field
            label={type === 'both' ? 'Open to swapping for' : 'What would you like in exchange?'}
            htmlFor="exchangeFor" error={errors.exchangeFor} optional={type === 'both'}
          >
            <input type="text" maxLength={150} placeholder="For example: Computer Networks textbook" {...bind('exchangeFor')} />
          </Field>
        )}

        <Field label="Description" htmlFor="description" error={errors.description} hint={`${form.description.length} / 1000`}>
          <textarea rows={5} maxLength={1000} placeholder="Edition, marks or damage, what is included…" {...bind('description')} />
        </Field>

        <Field label="Pickup spot" htmlFor="pickupLocation" error={errors.pickupLocation} optional>
          <input type="text" list="campus-spots" maxLength={100} placeholder="For example: Library entrance" {...bind('pickupLocation')} />
          <datalist id="campus-spots">
            {CAMPUS_SPOTS.map((spot) => <option key={spot} value={spot} />)}
          </datalist>
        </Field>

        <Field label="Photo" htmlFor="image" error={errors.image} optional hint={`JPG, PNG, WEBP or GIF, up to ${MAX_IMAGE_MB} MB`}>
          <input id="image" type="file" accept={ALLOWED_IMAGES.join(',')} onChange={handleImage} />
        </Field>

        {shownImage && (
          <div className="photo-preview">
            <img src={shownImage} alt="Selected item" />
            <button
              type="button" className="btn btn-quiet btn-sm"
              onClick={() => {
                setImageFile(null);
                setRemoveImage(true);
                document.getElementById('image').value = '';
              }}
            >
              Remove photo
            </button>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Publish listing'}
          </button>
          <Link to={isEdit ? `/items/${id}` : '/'} className="btn btn-quiet">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
