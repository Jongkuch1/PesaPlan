import { Router } from 'express';
import { z } from 'zod';
import { query } from '../lib/db.js';
import { requireAuth } from '../lib/auth.js';
import { parse, MONTH_RE, monthRange, currentMonth } from '../lib/validate.js';
import { EXPENSE_CATEGORIES } from '../lib/constants.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const month = MONTH_RE.test(req.query.month || '') ? req.query.month : currentMonth();
  const { start, next } = monthRange(month);
  const { rows } = await query(
    `SELECT b.category, b.monthly_limit,
            COALESCE(SUM(t.amount), 0)::numeric AS spent
       FROM budgets b
       LEFT JOIN transactions t
         ON t.user_id = b.user_id AND t.category = b.category AND t.type = 'expense'
        AND t.occurred_on >= $2 AND t.occurred_on < $3
      WHERE b.user_id = $1
      GROUP BY b.id
      ORDER BY b.category`,
    [req.userId, start, next],
  );
  res.json({
    month,
    budgets: rows.map((r) => ({ category: r.category, limit: r.monthly_limit, spent: r.spent })),
  });
});

const budgetSchema = z.object({ limit: z.coerce.number().positive('must be more than 0').max(1e12) });

router.put('/:category', async (req, res) => {
  const category = req.params.category;
  if (!EXPENSE_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Unknown category.' });
  const b = parse(budgetSchema, req.body, res);
  if (!b) return;
  await query(
    `INSERT INTO budgets (user_id, category, monthly_limit) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, category) DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit`,
    [req.userId, category, b.limit],
  );
  res.json({ ok: true });
});

router.delete('/:category', async (req, res) => {
  await query('DELETE FROM budgets WHERE user_id = $1 AND category = $2', [req.userId, req.params.category]);
  res.json({ ok: true });
});

export default router;
