import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { api } from '../api.js';
import { today } from '../format.js';

export default function TransactionForm({ initial, onSaved, onCancel }) {
  const { meta, user } = useAuth();
  const [form, setForm] = useState(
    initial || { type: 'expense', amount: '', category: 'Food & groceries', method: 'MTN MoMo', note: '', occurredOn: today() },
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!meta) return <p className="muted">Loading…</p>;
  const categories = form.type === 'income' ? meta.incomeCategories : meta.expenseCategories;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const setType = (type) => {
    const list = type === 'income' ? meta.incomeCategories : meta.expenseCategories;
    setForm({ ...form, type, category: list.includes(form.category) ? form.category : list[0] });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = { ...form, amount: Number(form.amount) };
      const data = initial?.id ? await api.put(`/api/transactions/${initial.id}`, body) : await api.post('/api/transactions', body);
      onSaved(data.transaction);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="form">
      <div className="segmented" role="radiogroup" aria-label="Type">
        {['expense', 'income'].map((t) => (
          <button type="button" key={t} role="radio" aria-checked={form.type === t} className={form.type === t ? 'active' : ''} onClick={() => setType(t)}>
            {t === 'expense' ? 'Money out' : 'Money in'}
          </button>
        ))}
      </div>
      <label>Amount ({user.currency})
        <input type="number" inputMode="decimal" min="0.01" step="any" required value={form.amount} onChange={set('amount')} placeholder="e.g. 5000" />
      </label>
      <div className="row-2">
        <label>Category
          <select value={form.category} onChange={set('category')}>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Paid with
          <select value={form.method} onChange={set('method')}>
            {meta.methods.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>
      <label>Date
        <input type="date" required value={form.occurredOn} max={today()} onChange={set('occurredOn')} />
      </label>
      <label><span>Note <span className="muted">(optional)</span></span>
        <input type="text" maxLength={200} value={form.note} onChange={set('note')} placeholder="e.g. Moto to town" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn" disabled={saving}>{saving ? 'Saving…' : initial?.id ? 'Save changes' : 'Add transaction'}</button>
      </div>
    </form>
  );
}
