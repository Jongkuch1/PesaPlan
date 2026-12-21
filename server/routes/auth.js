import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { query, getPool } from '../lib/db.js';
import { setSession, clearSession, requireAuth } from '../lib/auth.js';
import { parse } from '../lib/validate.js';
import { CURRENCY_CODES } from '../lib/constants.js';
import { seedDemoData } from '../lib/seed.js';

const router = Router();

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, currency: u.currency, isGuest: u.is_guest });

const registerSchema = z.object({
  name: z.string().trim().min(2, 'must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('is not a valid email'),
  password: z.string().min(8, 'must be at least 8 characters').max(100),
  currency: z.enum(CURRENCY_CODES).default('RWF'),
});

router.post('/register', async (req, res) => {
  const data = parse(registerSchema, req.body, res);
  if (!data) return;
  const hash = await bcrypt.hash(data.password, 10);
  try {
    const { rows } = await query(
      'INSERT INTO users (name, email, password_hash, currency) VALUES ($1, $2, $3, $4) RETURNING *',
      [data.name, data.email, hash, data.currency],
    );
    setSession(res, rows[0].id);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' });
    throw err;
  }
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('is not a valid email'),
  password: z.string().min(1, 'is required'),
});

router.post('/login', async (req, res) => {
  const data = parse(loginSchema, req.body, res);
  if (!data) return;
  const { rows } = await query('SELECT * FROM users WHERE email = $1 AND is_guest = FALSE', [data.email]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(data.password, user.password_hash));
  if (!ok) return res.status(401).json({ error: 'Email or password is incorrect.' });
  setSession(res, user.id);
  res.json({ user: publicUser(user) });
});

// Creates a throwaway account filled with three months of sample data,
// so visitors can explore the app without signing up. Guests are deleted after 24 hours.
router.post('/demo', async (req, res) => {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const id = crypto.randomBytes(6).toString('hex');
    const hash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 4);
    const { rows } = await client.query(
      `INSERT INTO users (name, email, password_hash, currency, is_guest)
       VALUES ('Demo user', $1, $2, 'RWF', TRUE) RETURNING *`,
      [`guest-${id}@demo.pesaplan`, hash],
    );
    await seedDemoData(client, rows[0].id);
    await client.query('COMMIT');
    setSession(res, rows[0].id);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

router.post('/logout', (req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [req.userId]);
  if (!rows[0]) {
    clearSession(res);
    return res.status(401).json({ error: 'Please log in.' });
  }
  res.json({ user: publicUser(rows[0]) });
});

const updateSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  currency: z.enum(CURRENCY_CODES).optional(),
});

router.patch('/me', requireAuth, async (req, res) => {
  const data = parse(updateSchema, req.body, res);
  if (!data) return;
  const { rows } = await query(
    `UPDATE users SET name = COALESCE($2, name), currency = COALESCE($3, currency)
     WHERE id = $1 RETURNING *`,
    [req.userId, data.name ?? null, data.currency ?? null],
  );
  res.json({ user: publicUser(rows[0]) });
});

router.delete('/me', requireAuth, async (req, res) => {
  await query('DELETE FROM users WHERE id = $1', [req.userId]);
  clearSession(res);
  res.json({ ok: true });
});

export default router;
