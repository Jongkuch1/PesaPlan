import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Modal from '../components/Modal.jsx';

export default function Settings() {
  const { user, setUser, meta } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user.name, currency: user.currency });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      const data = await api.patch('/api/auth/me', form);
      setUser(data.user);
      setMsg('Saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteAccount = async () => {
    await api.del('/api/auth/me');
    setUser(null);
    navigate('/');
  };

  return (
    <div className="stack narrow-wide">
      <div className="page-head"><div><h1>Settings</h1><p className="muted">{user.email}</p></div></div>
      <div className="card">
        <h2>Profile</h2>
        <form className="form" onSubmit={save}>
          <label>Name<input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Currency
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
              {meta?.currencies.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
            </select>
          </label>
          <p className="muted small">Changing the currency changes the label only. Amounts are not converted.</p>
          {msg && <p className="success" role="status">{msg}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn">Save</button>
        </form>
      </div>
      <div className="card">
        <h2>Delete account</h2>
        <p className="muted">This deletes your account and all your transactions and budgets.</p>
        <button className="btn btn-danger" onClick={() => setConfirming(true)}>Delete my account</button>
      </div>
      {confirming && (
        <Modal title="Delete your account?" onClose={() => setConfirming(false)}>
          <p>All your data will be removed for good.</p>
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setConfirming(false)}>Cancel</button>
            <button className="btn btn-danger" onClick={deleteAccount}>Delete account</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
