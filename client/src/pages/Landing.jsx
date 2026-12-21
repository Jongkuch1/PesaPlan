import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export function DemoButton({ className = 'btn' }) {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const start = async () => {
    setBusy(true);
    setError('');
    try {
      const { user } = await api.post('/api/auth/demo');
      setUser(user);
      navigate('/app');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <>
      <button className={className} onClick={start} disabled={busy}>{busy ? 'Opening demo…' : 'Try the demo'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

const features = [
  { title: 'Made for mobile money', text: 'Tag each payment as MTN MoMo, Airtel Money, M-Pesa, cash or bank, and see which one you use most.' },
  { title: 'Monthly budgets', text: 'Set a limit for food, transport, airtime or rent. Progress bars turn amber near the limit and red when you go over.' },
  { title: 'Clear charts', text: 'See spending by category, day by day, and six months of income against spending.' },
  { title: 'Your currency', text: 'Track in RWF, KES, UGX, TZS, SSP or USD. Export any month to a spreadsheet (CSV).' },
];

export default function Landing() {
  return (
    <div className="landing">
      <section className="hero">
        <p className="eyebrow">Budget tracker for East Africa</p>
        <h1>Know where your mobile money goes.</h1>
        <p className="lead">PesaPlan is a simple way to record what comes in and what goes out, set monthly budgets, and see your spending at a glance.</p>
        <div className="hero-actions">
          <DemoButton />
          <Link className="btn btn-ghost" to="/register">Create a free account</Link>
        </div>
        <p className="muted small">The demo opens a sample account with three months of data. No sign-up needed.</p>
      </section>
      <section className="features" aria-label="Features">
        {features.map((f) => (
          <div className="card feature" key={f.title}>
            <h2>{f.title}</h2>
            <p>{f.text}</p>
          </div>
        ))}
      </section>
      <section className="card how">
        <h2>How it works</h2>
        <ol>
          <li><strong>Log a transaction</strong> in a few seconds: amount, category and how you paid.</li>
          <li><strong>Set budgets</strong> for the categories you want to keep in check.</li>
          <li><strong>Check your dashboard</strong> to see your balance, savings rate and top spending.</li>
        </ol>
      </section>
    </div>
  );
}
