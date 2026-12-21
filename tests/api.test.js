// Integration tests for the PesaPlan API. They need a Postgres database:
// set TEST_DATABASE_URL, or run Postgres locally on port 5433 with a "pesaplan_test" database.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://postgres@localhost:5433/pesaplan_test';

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { migrate, getPool } from '../server/lib/db.js';

const app = createApp();
const month = new Date().toISOString().slice(0, 7);
const today = new Date().toISOString().slice(0, 10);

before(async () => {
  await migrate();
  await getPool().query('TRUNCATE users RESTART IDENTITY CASCADE');
});
after(() => getPool().end());

async function newUser(email = `u${Math.random().toString(36).slice(2)}@test.com`) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name: 'Test User', email, password: 'password123', currency: 'KES' });
  assert.equal(res.status, 201);
  return agent;
}

test('register, log out, log in', async () => {
  const agent = await newUser('amina@test.com');
  assert.equal((await agent.get('/api/auth/me')).body.user.currency, 'KES');
  await agent.post('/api/auth/logout');
  assert.equal((await agent.get('/api/auth/me')).status, 401);
  const bad = await agent.post('/api/auth/login').send({ email: 'amina@test.com', password: 'wrong-password' });
  assert.equal(bad.status, 401);
  const ok = await agent.post('/api/auth/login').send({ email: 'AMINA@test.com', password: 'password123' });
  assert.equal(ok.status, 200);
});

test('rejects duplicate emails and weak passwords', async () => {
  await newUser('dup@test.com');
  const dup = await request(app).post('/api/auth/register').send({ name: 'Dup', email: 'dup@test.com', password: 'password123' });
  assert.equal(dup.status, 409);
  const weak = await request(app).post('/api/auth/register').send({ name: 'Weak', email: 'weak@test.com', password: 'short' });
  assert.equal(weak.status, 400);
});

test('protected routes need a session', async () => {
  assert.equal((await request(app).get('/api/transactions')).status, 401);
  assert.equal((await request(app).get('/api/summary')).status, 401);
});

test('create, update, filter and delete transactions', async () => {
  const agent = await newUser();
  const salary = await agent.post('/api/transactions').send({ type: 'income', amount: 50000, category: 'Salary', method: 'M-Pesa', occurredOn: today });
  assert.equal(salary.status, 201);
  const lunch = await agent.post('/api/transactions').send({ type: 'expense', amount: 450, category: 'Food & groceries', method: 'M-Pesa', note: 'Lunch', occurredOn: today });
  assert.equal(lunch.status, 201);

  const wrongCategory = await agent.post('/api/transactions').send({ type: 'income', amount: 10, category: 'Rent', method: 'Cash', occurredOn: today });
  assert.equal(wrongCategory.status, 400);
  const negative = await agent.post('/api/transactions').send({ type: 'expense', amount: -5, category: 'Rent', method: 'Cash', occurredOn: today });
  assert.equal(negative.status, 400);

  const id = lunch.body.transaction.id;
  const upd = await agent.put(`/api/transactions/${id}`).send({ type: 'expense', amount: 600, category: 'Food & groceries', method: 'Cash', note: 'Lunch and tea', occurredOn: today });
  assert.equal(upd.body.transaction.amount, 600);

  const search = await agent.get('/api/transactions').query({ month, q: 'tea' });
  assert.equal(search.body.transactions.length, 1);
  const incomeOnly = await agent.get('/api/transactions').query({ type: 'income' });
  assert.deepEqual(incomeOnly.body.transactions.map((t) => t.category), ['Salary']);

  const summary = await agent.get('/api/summary').query({ month });
  assert.equal(summary.body.income, 50000);
  assert.equal(summary.body.expenses, 600);
  assert.equal(summary.body.balance, 49400);
  assert.equal(summary.body.trend.length, 6);

  const csv = await agent.get('/api/transactions/export.csv').query({ month });
  assert.match(csv.headers['content-type'], /text\/csv/);
  assert.equal(csv.text.split('\n').length, 3);

  assert.equal((await agent.delete(`/api/transactions/${id}`)).status, 200);
  assert.equal((await agent.delete(`/api/transactions/${id}`)).status, 404);
});

test("users cannot see or change each other's data", async () => {
  const alice = await newUser();
  const bob = await newUser();
  const tx = await alice.post('/api/transactions').send({ type: 'expense', amount: 100, category: 'Transport', method: 'Cash', occurredOn: today });
  const id = tx.body.transaction.id;
  assert.equal((await bob.get('/api/transactions')).body.transactions.length, 0);
  const steal = await bob.put(`/api/transactions/${id}`).send({ type: 'expense', amount: 1, category: 'Transport', method: 'Cash', occurredOn: today });
  assert.equal(steal.status, 404);
  assert.equal((await bob.delete(`/api/transactions/${id}`)).status, 404);
});

test('budgets track spending for the month', async () => {
  const agent = await newUser();
  await agent.put('/api/budgets/Transport').send({ limit: 1000 });
  await agent.post('/api/transactions').send({ type: 'expense', amount: 300, category: 'Transport', method: 'Cash', occurredOn: today });
  await agent.post('/api/transactions').send({ type: 'expense', amount: 200, category: 'Transport', method: 'Cash', occurredOn: today });
  const res = await agent.get('/api/budgets').query({ month });
  assert.deepEqual(res.body.budgets, [{ category: 'Transport', limit: 1000, spent: 500 }]);
  assert.equal((await agent.put('/api/budgets/Salary').send({ limit: 5 })).status, 400);
});

test('demo account comes with sample data', async () => {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/demo');
  assert.equal(res.status, 201);
  assert.equal(res.body.user.isGuest, true);
  const tx = await agent.get('/api/transactions');
  assert.ok(tx.body.transactions.length > 30);
  const budgets = await agent.get('/api/budgets');
  assert.ok(budgets.body.budgets.length >= 5);
});
