// Sample data for demo accounts: about three months of realistic spending
// for a young professional in Kigali, paid mostly with mobile money.

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const iso = (d) => d.toISOString().slice(0, 10);

export async function seedDemoData(client, userId, today = new Date()) {
  const rand = rng(userId * 7919);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const round = (n, step = 500) => Math.max(step, Math.round(n / step) * step);
  const rows = [];
  const add = (date, type, amount, category, method, note) =>
    rows.push([userId, type, amount, category, method, note, iso(date)]);

  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  for (let back = 2; back >= 0; back--) {
    const y = end.getUTCFullYear();
    const m = end.getUTCMonth() - back;
    const day = (d) => new Date(Date.UTC(y, m, d));
    const lastDay = back === 0 ? end.getUTCDate() : new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const inRange = (d) => d <= lastDay;

    if (inRange(1)) add(day(1), 'income', 450000, 'Salary', 'Bank', 'Monthly salary');
    if (inRange(2)) add(day(2), 'expense', 150000, 'Rent', 'MTN MoMo', 'Rent, Kimironko');
    if (inRange(3)) add(day(3), 'expense', 40000, 'Savings', 'MTN MoMo', 'Ikimina contribution');
    if (inRange(5)) add(day(5), 'expense', 15000, 'Utilities', 'MTN MoMo', 'Electricity (Cash Power)');
    if (inRange(6)) add(day(6), 'expense', 30000, 'Family support', 'MTN MoMo', 'Sent to family');
    if (inRange(10)) add(day(10), 'expense', 8000, 'Utilities', 'MTN MoMo', 'Water (WASAC)');
    if (inRange(14)) add(day(14), 'income', round(60000 + rand() * 60000, 5000), 'Freelance', 'MTN MoMo', 'Website project');
    if (inRange(20)) add(day(20), 'expense', 25000, 'Health', 'Cash', 'Pharmacy');

    for (let d = 1; d <= lastDay; d++) {
      if (d % 4 === 0) add(day(d), 'expense', round(6000 + rand() * 14000), 'Food & groceries', pick(['MTN MoMo', 'Cash']), pick(['Simba Supermarket', 'Kimironko market', 'Groceries']));
      if (d % 2 === 1) add(day(d), 'expense', round(1000 + rand() * 2500, 100), 'Transport', pick(['MTN MoMo', 'Cash']), pick(['Moto to town', 'Bus fare', 'Moto']));
      if (d % 7 === 2) add(day(d), 'expense', round(2000 + rand() * 3000), 'Airtime & data', 'MTN MoMo', 'Data bundle');
      if (d % 9 === 5) add(day(d), 'expense', round(5000 + rand() * 15000), pick(['Entertainment', 'Shopping']), pick(['MTN MoMo', 'Airtel Money']), pick(['Lunch with friends', 'Clothes', 'Cinema', 'Shoes']));
    }
  }

  const values = rows.map((_, i) => `($${i * 7 + 1}, $${i * 7 + 2}, $${i * 7 + 3}, $${i * 7 + 4}, $${i * 7 + 5}, $${i * 7 + 6}, $${i * 7 + 7})`);
  await client.query(
    `INSERT INTO transactions (user_id, type, amount, category, method, note, occurred_on) VALUES ${values.join(', ')}`,
    rows.flat(),
  );

  const budgets = [
    ['Food & groceries', 80000], ['Transport', 35000], ['Rent', 150000],
    ['Airtime & data', 15000], ['Entertainment', 20000], ['Utilities', 25000],
  ];
  for (const [category, limit] of budgets) {
    await client.query('INSERT INTO budgets (user_id, category, monthly_limit) VALUES ($1, $2, $3)', [userId, category, limit]);
  }
}
