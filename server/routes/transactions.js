import { Router } from 'express';
import { z } from 'zod';
import { query } from '../lib/db.js';
import { requireAuth } from '../lib/auth.js';
import { parse, MONTH_RE, monthRange } from '../lib/validate.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, METHODS } from '../lib/constants.js';

const router = Router();
router.use(requireAuth);

const txSchema = z
  .object({
    type: z.enum(['income', 'expense']),
    amount: z.coerce.number().positive('must be more than 0').max(1e12),
    category: z.string(),
    method: z.enum(METHODS),
    note: z.string().trim().max(200).default(''),
    occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date (YYYY-MM-DD)'),
  })
  .refine(
    (t) => (t.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).includes(t.category),
    { message: 'is not valid for this type', path: ['category'] },
  );

const listSchema = z.object({
  month: z.string().regex(MONTH_RE).optional(),
  type: z.enum(['income', 'expense']).optional(),
  category: z.string().optional(),
  method: z.string().optional(),
  q: z.string().max(100).optional(),
});

const toJson = (r) => ({
  id: r.id, type: r.type, amount: r.amount, category: r.category,
  method: r.method, note: r.note, occurredOn: r.occurred_on,
});

function buildFilter(userId, f) {
  const where = ['user_id = $1'];
  const params = [userId];
  const add = (sql, value) => {
    params.push(value);
    where.push(sql.replace('?', `$${params.length}`));
  };
  if (f.month) {
    const { start, next } = monthRange(f.month);
    add('occurred_on >= ?', start);
    add('occurred_on < ?', next);
  }
  if (f.type) add('type = ?', f.type);
  if (f.category) add('category = ?', f.category);
  if (f.method) add('method = ?', f.method);
  if (f.q) add('note ILIKE ?', `%${f.q.replace(/[%_\\]/g, '\\$&')}%`);
  return { where: where.join(' AND '), params };
}

router.get('/', async (req, res) => {
  const f = parse(listSchema, req.query, res);
  if (!f) return;
  const { where, params } = buildFilter(req.userId, f);
  const { rows } = await query(
    `SELECT * FROM transactions WHERE ${where} ORDER BY occurred_on DESC, id DESC LIMIT 500`,
    params,
  );
  res.json({ transactions: rows.map(toJson) });
});

const csvCell = (v) => {
  const s = String(v ?? '');
  // Quote every cell, and neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

router.get('/export.csv', async (req, res) => {
  const f = parse(listSchema, req.query, res);
  if (!f) return;
  const { where, params } = buildFilter(req.userId, f);
  const { rows } = await query(`SELECT * FROM transactions WHERE ${where} ORDER BY occurred_on, id`, params);
  const lines = [['Date', 'Type', 'Category', 'Method', 'Amount', 'Note'].map(csvCell).join(',')];
  for (const r of rows) {
    lines.push([r.occurred_on, r.type, r.category, r.method, r.amount, r.note].map(csvCell).join(','));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="pesaplan-${f.month || 'all'}.csv"`);
  res.send(lines.join('\n'));
});

router.post('/', async (req, res) => {
  const t = parse(txSchema, req.body, res);
  if (!t) return;
  const { rows } = await query(
    `INSERT INTO transactions (user_id, type, amount, category, method, note, occurred_on)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [req.userId, t.type, t.amount, t.category, t.method, t.note, t.occurredOn],
  );
  res.status(201).json({ transaction: toJson(rows[0]) });
});

const idSchema = z.coerce.number().int().positive();

router.put('/:id', async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ error: 'Transaction not found.' });
  const t = parse(txSchema, req.body, res);
  if (!t) return;
  const { rows } = await query(
    `UPDATE transactions SET type = $3, amount = $4, category = $5, method = $6, note = $7, occurred_on = $8
     WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id.data, req.userId, t.type, t.amount, t.category, t.method, t.note, t.occurredOn],
  );
  if (!rows[0]) return res.status(404).json({ error: 'Transaction not found.' });
  res.json({ transaction: toJson(rows[0]) });
});

router.delete('/:id', async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return res.status(404).json({ error: 'Transaction not found.' });
  const { rowCount } = await query('DELETE FROM transactions WHERE id = $1 AND user_id = $2', [id.data, req.userId]);
  if (!rowCount) return res.status(404).json({ error: 'Transaction not found.' });
  res.json({ ok: true });
});

export default router;
