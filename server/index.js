import { createApp } from './app.js';
import { migrate, query } from './lib/db.js';

const PORT = process.env.PORT || 3000;

async function removeOldGuests() {
  const { rowCount } = await query("DELETE FROM users WHERE is_guest AND created_at < now() - interval '24 hours'");
  if (rowCount) console.log(`Removed ${rowCount} expired demo account(s)`);
}

await migrate();
await removeOldGuests();
setInterval(() => removeOldGuests().catch(console.error), 60 * 60 * 1000).unref();

createApp().listen(PORT, () => console.log(`PesaPlan running on http://localhost:${PORT}`));
