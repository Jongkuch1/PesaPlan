// Turns a zod parse into either data or a 400 response.
export function parse(schema, input, res) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues[0];
    const field = first.path.join('.');
    res.status(400).json({ error: field ? `${field}: ${first.message}` : first.message });
    return null;
  }
  return result.data;
}

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  const start = `${month}-01`;
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return { start, next };
}

export function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}
