import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { money, thisMonth } from '../format.js';
import MonthPicker from '../components/MonthPicker.jsx';
import Modal from '../components/Modal.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import BudgetBar from '../components/BudgetBar.jsx';
import TxList from '../components/TxList.jsx';
import { CategoryDoughnut, TrendBar, DailyLine } from '../components/charts.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [month, setMonth] = useState(thisMonth());
  const [summary, setSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [recent, setRecent] = useState([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const cur = user.currency;

  const load = useCallback(async () => {
    try {
      const [s, b, t] = await Promise.all([
        api.get(`/api/summary${qs({ month })}`),
        api.get(`/api/budgets${qs({ month })}`),
        api.get(`/api/transactions${qs({ month })}`),
      ]);
      setSummary(s);
      setBudgets(b.budgets);
      setRecent(t.transactions.slice(0, 6));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const firstName = user.name.split(' ')[0];
  const top = summary?.byCategory[0];

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Hello, {firstName}</h1>
          <p className="muted">Here’s your money for the month.</p>
        </div>
        <div className="page-head-actions">
          <MonthPicker month={month} onChange={setMonth} />
          <button className="btn" onClick={() => setAdding(true)}>+ Add transaction</button>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!summary ? <p className="muted">Loading…</p> : (
        <>
          <section className="stats" aria-label="Month totals">
            <div className="card stat"><span className="stat-label">Money in</span><span className="stat-value pos">{money(summary.income, cur)}</span></div>
            <div className="card stat"><span className="stat-label">Money out</span><span className="stat-value neg">{money(summary.expenses, cur)}</span></div>
            <div className="card stat"><span className="stat-label">Balance</span><span className={`stat-value ${summary.balance < 0 ? 'neg' : ''}`}>{money(summary.balance, cur)}</span></div>
            <div className="card stat"><span className="stat-label">Saved</span><span className="stat-value">{summary.savingsRate === null ? '–' : `${summary.savingsRate}%`}</span><span className="muted small">of money in</span></div>
          </section>

          {summary.count === 0 ? (
            <div className="card empty-card">
              <h2>No transactions this month</h2>
              <p className="muted">Add your first one to see your charts.</p>
              <button className="btn" onClick={() => setAdding(true)}>+ Add transaction</button>
            </div>
          ) : (
            <section className="grid-2">
              <div className="card">
                <h2>Spending by category</h2>
                {top && <p className="muted small">Most went on <strong>{top.category}</strong>: {money(top.total, cur)}.</p>}
                <div className="chart chart-tall">{summary.byCategory.length ? <CategoryDoughnut data={summary.byCategory} currency={cur} /> : <p className="muted">No spending yet.</p>}</div>
              </div>
              <div className="card">
                <h2>Last 6 months</h2>
                <p className="muted small">Money in against money out.</p>
                <div className="chart chart-tall"><TrendBar data={summary.trend} currency={cur} /></div>
              </div>
              <div className="card span-2">
                <h2>Daily spending</h2>
                <div className="chart"><DailyLine data={summary.daily} month={month} currency={cur} /></div>
              </div>
            </section>
          )}

          <section className="grid-2">
            <div className="card">
              <div className="card-head"><h2>Budgets</h2><Link to="/app/budgets">Manage</Link></div>
              {budgets.length ? budgets.map((b) => <BudgetBar key={b.category} budget={b} currency={cur} />) : (
                <p className="muted">No budgets yet. <Link to="/app/budgets">Set one</Link> to keep spending in check.</p>
              )}
            </div>
            <div className="card">
              <div className="card-head"><h2>Recent</h2><Link to="/app/transactions">See all</Link></div>
              <TxList items={recent} currency={cur} />
              {summary.byMethod.length > 0 && (
                <div className="methods">
                  <h3>Paid with</h3>
                  {summary.byMethod.map((m) => (
                    <div className="method-row" key={m.method}><span>{m.method}</span><span>{money(m.total, cur)}</span></div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {adding && (
        <Modal title="Add transaction" onClose={() => setAdding(false)}>
          <TransactionForm onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />
        </Modal>
      )}
    </div>
  );
}
