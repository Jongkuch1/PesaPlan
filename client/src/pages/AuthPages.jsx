import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { DemoButton } from './Landing.jsx';

function AuthCard({ title, children, footer }) {
  return (
    <div className="narrow">
      <div className="card auth-card">
        <h1>{title}</h1>
        {children}
      </div>
      <div className="auth-footer">{footer}</div>
    </div>
  );
}

function useSubmit(url) {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (body) => {
    setError('');
    setBusy(true);
    try {
      const { user } = await api.post(url, body);
      setUser(user);
      navigate('/app');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return { submit, error, busy };
}

export function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const { submit, error, busy } = useSubmit('/api/auth/login');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <AuthCard
      title="Log in"
      footer={<>New here? <Link to="/register">Create an account</Link> or <DemoButton className="link-btn" /></>}
    >
      <form className="form" onSubmit={(e) => { e.preventDefault(); submit(form); }}>
        <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={set('email')} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={set('password')} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </AuthCard>
  );
}

export function Register() {
  const { meta } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', currency: 'RWF' });
  const { submit, error, busy } = useSubmit('/api/auth/register');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <AuthCard title="Create your account" footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); submit(form); }}>
        <label>Your name<input autoComplete="name" required minLength={2} value={form.name} onChange={set('name')} /></label>
        <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={set('email')} /></label>
        <label><span>Password <span className="muted">(at least 8 characters)</span></span>
          <input type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set('password')} />
        </label>
        <label>Currency
          <select value={form.currency} onChange={set('currency')}>
            {(meta?.currencies || [{ code: 'RWF', name: 'Rwandan franc' }]).map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthCard>
  );
}
