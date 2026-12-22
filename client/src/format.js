const NO_DECIMALS = ['RWF', 'UGX', 'TZS', 'KES', 'SSP'];

export function money(amount, currency = 'RWF') {
  const digits = NO_DECIMALS.includes(currency) ? 0 : 2;
  return `${currency} ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function compact(amount) {
  return Number(amount || 0).toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 });
}

// The date on the user's own clock. toISOString() would give the UTC date, which is still yesterday (or last year) just after midnight in Kigali.
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const thisMonth = () => today().slice(0, 7);

export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

export function monthLabel(month, short = false) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: short ? 'short' : 'long', year: 'numeric', timeZone: 'UTC' });
}

export function dateLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export const CATEGORY_COLORS = {
  'Food & groceries': '#16a34a', Transport: '#2563eb', Rent: '#9333ea', 'Airtime & data': '#f59e0b',
  Utilities: '#0891b2', 'School fees': '#dc2626', Health: '#e11d48', 'Family support': '#ea580c',
  Shopping: '#db2777', Entertainment: '#7c3aed', Savings: '#0d9488', Other: '#64748b',
};
