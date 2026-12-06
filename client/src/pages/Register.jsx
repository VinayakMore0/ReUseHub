import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../api/client';
import Field from '../components/Field';

const EMPTY = { name: '', email: '', phone: '', department: '', password: '', confirmPassword: '' };

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.phone.trim() && !/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) {
      next.phone = 'Enter 10 to 15 digits, for example 9876543210';
    }
    if (form.password.length < 6) next.password = 'Use at least 6 characters';
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const { confirmPassword, ...payload } = form; // the server doesn't need the confirmation
      const user = await register({ ...payload, name: form.name.trim(), email: form.email.trim() });
      toast.success(`Account created. Welcome, ${user.name.split(' ')[0]}`);
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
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
    <div className="auth-wrap">
      <h1>Create your account</h1>
      <p className="muted">Your phone number is only shared with a student after you accept their request.</p>

      <form className="form-card" onSubmit={handleSubmit} noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <input type="text" autoComplete="name" {...bind('name')} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input type="email" autoComplete="email" {...bind('email')} />
        </Field>
        <div className="form-grid">
          <Field label="Phone" htmlFor="phone" error={errors.phone} optional>
            <input type="tel" autoComplete="tel" {...bind('phone')} />
          </Field>
          <Field label="Department" htmlFor="department" error={errors.department} optional>
            <input type="text" {...bind('department')} />
          </Field>
        </div>
        <div className="form-grid">
          <Field label="Password" htmlFor="password" error={errors.password}>
            <input type="password" autoComplete="new-password" {...bind('password')} />
          </Field>
          <Field label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword}>
            <input type="password" autoComplete="new-password" {...bind('confirmPassword')} />
          </Field>
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="auth-switch">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
