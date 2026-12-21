import { money } from '../format.js';

export default function BudgetBar({ budget, currency }) {
  const pct = Math.round((budget.spent / budget.limit) * 100);
  const status = pct > 100 ? 'over' : pct >= 80 ? 'near' : 'ok';
  const left = budget.limit - budget.spent;
  return (
    <div className="budget">
      <div className="budget-top">
        <span className="budget-name">{budget.category}</span>
        <span className={`budget-pct ${status}`}>{pct}%</span>
      </div>
      <div className="bar" role="progressbar" aria-valuenow={Math.min(pct, 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${budget.category} budget used`}>
        <div className={`bar-fill ${status}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <div className="budget-bottom muted small">
        <span>{money(budget.spent, currency)} of {money(budget.limit, currency)}</span>
        <span>{left >= 0 ? `${money(left, currency)} left` : `${money(-left, currency)} over`}</span>
      </div>
    </div>
  );
}
