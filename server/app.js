import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import budgetRoutes from './routes/budgets.js';
import summaryRoutes from './routes/summary.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, METHODS, CURRENCIES } from './lib/constants.js';
import { query } from './lib/db.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      },
    },
  }));
  app.use(compression());
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false });

  app.get('/api/health', async (req, res) => {
    await query('SELECT 1');
    res.json({ ok: true });
  });
  app.get('/api/meta', (req, res) => {
    res.json({ expenseCategories: EXPENSE_CATEGORIES, incomeCategories: INCOME_CATEGORIES, methods: METHODS, currencies: CURRENCIES });
  });
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/budgets', budgetRoutes);
  app.use('/api/summary', summaryRoutes);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  // Serve the built React app, and send every other route to index.html.
  const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client', 'dist');
  if (existsSync(dist)) {
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get(/.*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  // Express 5 passes rejected promises from async handlers here.
  app.use((err, req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
