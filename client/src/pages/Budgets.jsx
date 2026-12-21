import { useCallback, useEffect, useState } from 'react';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { money, thisMonth } from '../format.js';
import BudgetBar from '../components/BudgetBar.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import Modal from '../components/Modal.jsx';

export default function Budgets() {
  const { user, meta } = useAuth();
  const [month, setMonth] = useState(thisMonth());
  const [budgets, setBudgets] = useState(null);
  const [form, setForm] = useState({ category: '', limit: '' });
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [editLimit, setEditLimit] = useState('');
  const cur = user.currency;

  const load = useCallback(async () => {
    const data = await api.get(`/api/budgets${qs({ month })}`);
    setBudgets(data.budgets);
  }, [month]);
  useEffect(() => { load(); }, [load]);

  const unused = meta ? meta.expenseCategories.filter((c) => !budgets?.some((b) => b.category === c)) : [];
  const category = form.category || unused[0] || '';

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.put(`/api/budgets/${encodeURIComponent(category)}`, { limit: Number(form.limit) });
      setForm({ category: '', limit: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (b) => {
    setEditing(b);
    setEditLimit(String(b.limit));
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    await api.put(`/api/budgets/${encodeURIComponent(editing.category)}`, { limit: Number(editLimit) });
    setEditing(null);
    load();
  };

  const remove = async (b) => {
    await api.del(`/api/budgets/${encodeURIComponent(b.category)}`);
    load();
  };

  const totalLimit = budgets?.reduce((s, b) => s + b.limit, 0) || 0;
  const totalSpent = budgets?.reduce((s, b) => s + b.spent, 0) || 0;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Budgets</h1>
          <p className="muted">Monthly limits for the things you spend on most.</p>
        </div>
        <div className="page-head-actions"><MonthPicker month={month} onChange={setMonth} /></div>
      </div>

      <div className="grid-2 align-start">
        <div className="card">
          <div className="card-head"><h2>This month</h2>{budgets?.length > 0 && <span className="small muted">{money(totalSpent, cur)} of {money(totalLimit, cur)}</span>}</div>
          {!budgets ? <p className="muted">Loading…</p> : budgets.length === 0 ? <p className="muted">No budgets yet. Add one on the right.</p> : budgets.map((b) => (
            <div key={b.category} className="budget-wrap">
              <BudgetBar budget={b} currency={cur} />
              <div className="row-gap small">
                <button className="link-btn" onClick={() => edit(b)}>Change limit</button>
                <button className="link-btn danger" onClick={() => remove(b)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <h2>Add a budget</h2>
          {unused.length === 0 ? <p className="muted">Every category already has a budget.</p> : (
            <form className="form" onSubmit={save}>
              <label>Category
                <select value={category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {unused.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label>Monthly limit ({cur})
                <input type="number" inputMode="decimal" min="1" step="any" required value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} placeholder="e.g. 50000" />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <button className="btn">Save budget</button>
            </form>
          )}
        </div>
      </div>
      {editing && (
        <Modal title={`Change ${editing.category} budget`} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={saveEdit}>
            <label>Monthly limit ({cur})
              <input type="number" inputMode="decimal" min="1" step="any" required value={editLimit} onChange={(e) => setEditLimit(e.target.value)} />
            </label>
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
