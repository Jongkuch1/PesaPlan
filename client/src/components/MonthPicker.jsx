import { monthLabel, shiftMonth, thisMonth } from '../format.js';

export default function MonthPicker({ month, onChange }) {
  const atCurrent = month >= thisMonth();
  return (
    <div className="month-picker" role="group" aria-label="Choose month">
      <button className="icon-btn" onClick={() => onChange(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
      <span className="month-label">{monthLabel(month)}</span>
      <button className="icon-btn" onClick={() => onChange(shiftMonth(month, 1))} disabled={atCurrent} aria-label="Next month">›</button>
    </div>
  );
}
