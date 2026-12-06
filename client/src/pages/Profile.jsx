import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Field from '../components/Field';
import Avatar from '../components/Avatar';
import Stars from '../components/Stars';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || '',
    department: user.department || '',
    currentPassword: '',
    newPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (form.phone.trim() && !/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) {
      next.phone = 'Enter 10 to 15 digits, for example 9876543210';
    }
    if (form.newPassword) {
      if (form.newPassword.length < 6) next.newPassword = 'Use at least 6 characters';
      if (!form.currentPassword) next.currentPassword = 'Enter your current password to set a new one';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const { data } = await api.put('/auth/me', form);
      setUser(data.user);
      setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setErrors(getFieldErrors(err));
    } finally {
      setSaving(false);
    }
  };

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
      <header className="profile-head compact">
        <Avatar name={user.name} size={64} />
        <div>
          <h1>Your profile</h1>
          <p className="muted">Signed in as {user.email}</p>
          <p>
            <Stars value={user.ratingAvg} count={user.ratingCount} size={15} />{' '}
            <Link to={`/users/${user._id}`}>See your public profile</Link>
          </p>
        </div>
      </header>
      <p className="muted">Your phone number is shown only to students whose requests you accept.</p>

      <form className="form-card wide" onSubmit={handleSubmit} noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <input type="text" autoComplete="name" {...bind('name')} />
        </Field>
        <div className="form-grid">
          <Field label="Phone" htmlFor="phone" error={errors.phone} optional>
            <input type="tel" autoComplete="tel" {...bind('phone')} />
          </Field>
          <Field label="Department" htmlFor="department" error={errors.department} optional>
            <input type="text" {...bind('department')} />
          </Field>
        </div>

        <h2 className="section-title">Change password</h2>
        <div className="form-grid">
          <Field label="Current password" htmlFor="currentPassword" error={errors.currentPassword} optional>
            <input type="password" autoComplete="current-password" {...bind('currentPassword')} />
          </Field>
          <Field label="New password" htmlFor="newPassword" error={errors.newPassword} optional>
            <input type="password" autoComplete="new-password" {...bind('newPassword')} />
          </Field>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
