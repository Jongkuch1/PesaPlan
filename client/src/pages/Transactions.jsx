import { useCallback, useEffect, useState } from 'react';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { money, thisMonth } from '../format.js';
import MonthPicker from '../components/MonthPicker.jsx';
import Modal from '../components/Modal.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import TxList from '../components/TxList.jsx';

export default function Transactions() {
  const { user, meta } = useAuth();
  const [month, setMonth] = useState(thisMonth());
  const [filters, setFilters] = useState({ type: '', category: '', method: '', q: '' });
  const [search, setSearch] = useState('');
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null); // null, {} for new, or a transaction
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const cur = user.currency;

  // Wait until typing pauses before searching.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, q: search.trim() })), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/api/transactions${qs({ month, ...filters })}`);
      setItems(data.transactions);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [month, filters]);

  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value, ...(k === 'type' ? { category: '' } : {}) });
  const categories = !meta ? [] : filters.type === 'income' ? meta.incomeCategories : filters.type === 'expense' ? meta.expenseCategories : [...meta.expenseCategories, ...meta.incomeCategories];
  const totalIn = items?.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0) || 0;
  const totalOut = items?.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0) || 0;
  const hasFilters = Object.values(filters).some(Boolean);

  const confirmDelete = async () => {
    await api.del(`/api/transactions/${deleting.id}`);
    setDeleting(null);
    load();
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Transactions</h1>
          <p className="muted">Everything that came in and went out.</p>
        </div>
        <div className="page-head-actions">
          <MonthPicker month={month} onChange={setMonth} />
          <button className="btn" onClick={() => setEditing({})}>+ Add</button>
        </div>
      </div>

      <div className="card filters">
        <label className="grow">Search notes
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. moto, rent" />
        </label>
        <label>Type
          <select value={filters.type} onChange={set('type')}>
            <option value="">All</option><option value="expense">Money out</option><option value="income">Money in</option>
          </select>
        </label>
        <label>Category
          <select value={filters.category} onChange={set('category')}>
            <option value="">All</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Paid with
          <select value={filters.method} onChange={set('method')}>
            <option value="">All</option>
            {meta?.methods.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>

      <div className="card">
        <div className="card-head wrap">
          <p className="small">
            {items ? `${items.length} transaction${items.length === 1 ? '' : 's'}` : 'Loading…'}
            {items?.length > 0 && <> · <span className="pos">+{money(totalIn, cur)}</span> · <span className="neg">−{money(totalOut, cur)}</span></>}
          </p>
          <div className="row-gap">
            {hasFilters && <button className="link-btn" onClick={() => { setSearch(''); setFilters({ type: '', category: '', method: '', q: '' }); }}>Clear filters</button>}
            <a className="btn btn-ghost btn-sm" href={`/api/transactions/export.csv${qs({ month, ...filters })}`}>Download CSV</a>
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {items && <TxList items={items} currency={cur} onEdit={setEditing} onDelete={setDeleting} />}
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit transaction' : 'Add transaction'} onClose={() => setEditing(null)}>
          <TransactionForm initial={editing.id ? editing : null} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete transaction?" onClose={() => setDeleting(null)}>
          <p>This removes <strong>{deleting.note || deleting.category}</strong> ({money(deleting.amount, cur)}). You can’t undo this.</p>
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setDeleting(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={confirmDelete}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
