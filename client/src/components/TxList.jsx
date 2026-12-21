import { CATEGORY_COLORS, money, dateLabel } from '../format.js';

export default function TxList({ items, currency, onEdit, onDelete }) {
  if (!items.length) return <p className="muted empty">No transactions here yet.</p>;
  return (
    <ul className="tx-list">
      {items.map((t) => (
        <li key={t.id} className="tx">
          <span className="tx-dot" style={{ background: t.type === 'income' ? '#15803d' : CATEGORY_COLORS[t.category] || '#94a3b8' }} aria-hidden="true" />
          <div className="tx-main">
            <div className="tx-title">{t.note || t.category}</div>
            <div className="tx-sub muted small">{dateLabel(t.occurredOn)} · {t.category} · {t.method}</div>
          </div>
          <div className={`tx-amount ${t.type}`}>{t.type === 'income' ? '+' : '−'}{money(t.amount, currency)}</div>
          {(onEdit || onDelete) && (
            <div className="tx-actions">
              {onEdit && <button className="link-btn" onClick={() => onEdit(t)} aria-label={`Edit ${t.note || t.category}`}>Edit</button>}
              {onDelete && <button className="link-btn danger" onClick={() => onDelete(t)} aria-label={`Delete ${t.note || t.category}`}>Delete</button>}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
