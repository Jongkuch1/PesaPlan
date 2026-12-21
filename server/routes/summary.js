import { Router } from 'express';
import { query } from '../lib/db.js';
import { requireAuth } from '../lib/auth.js';
import { MONTH_RE, monthRange, currentMonth } from '../lib/validate.js';

const router = Router();
router.use(requireAuth);

function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

router.get('/', async (req, res) => {
  const month = MONTH_RE.test(req.query.month || '') ? req.query.month : currentMonth();
  const { start, next } = monthRange(month);
  const sixAgo = `${shiftMonth(month, -5)}-01`;
  const uid = req.userId;

  const [totals, byCategory, byMethod, daily, trend] = await Promise.all([
    query(
      `SELECT type, SUM(amount)::numeric AS total, COUNT(*)::int AS n FROM transactions
        WHERE user_id = $1 AND occurred_on >= $2 AND occurred_on < $3 GROUP BY type`,
      [uid, start, next],
    ),
    query(
      `SELECT category, SUM(amount)::numeric AS total FROM transactions
        WHERE user_id = $1 AND type = 'expense' AND occurred_on >= $2 AND occurred_on < $3
        GROUP BY category ORDER BY total DESC`,
      [uid, start, next],
    ),
    query(
      `SELECT method, SUM(amount)::numeric AS total FROM transactions
        WHERE user_id = $1 AND type = 'expense' AND occurred_on >= $2 AND occurred_on < $3
        GROUP BY method ORDER BY total DESC`,
      [uid, start, next],
    ),
    query(
      `SELECT occurred_on AS day, SUM(amount)::numeric AS total FROM transactions
        WHERE user_id = $1 AND type = 'expense' AND occurred_on >= $2 AND occurred_on < $3
        GROUP BY occurred_on ORDER BY occurred_on`,
      [uid, start, next],
    ),
    query(
      `SELECT to_char(occurred_on, 'YYYY-MM') AS month, type, SUM(amount)::numeric AS total
         FROM transactions WHERE user_id = $1 AND occurred_on >= $2 AND occurred_on < $3
        GROUP BY 1, 2`,
      [uid, sixAgo, next],
    ),
  ]);

  const get = (type) => totals.rows.find((r) => r.type === type) || { total: 0, n: 0 };
  const income = get('income').total;
  const expenses = get('expense').total;

  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const trendRows = months.map((m) => ({
    month: m,
    income: trend.rows.find((r) => r.month === m && r.type === 'income')?.total || 0,
    expenses: trend.rows.find((r) => r.month === m && r.type === 'expense')?.total || 0,
  }));

  res.json({
    month,
    income,
    expenses,
    balance: income - expenses,
    count: get('income').n + get('expense').n,
    savingsRate: income > 0 ? Math.round(((income - expenses) / income) * 100) : null,
    byCategory: byCategory.rows,
    byMethod: byMethod.rows,
    daily: daily.rows,
    trend: trendRows,
  });
});

export default router;
