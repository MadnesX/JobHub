import { config } from './config.js';
import { connectDb, disconnectDb } from './db.js';
import { DEMO_PASSWORD, seedAdmin, seedDemo } from './seedData.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error('Setați ADMIN_EMAIL și ADMIN_PASSWORD (minimum 8 caractere) în .env.');
  process.exit(1);
}

await connectDb(config.mongoUri);
await seedAdmin(ADMIN_EMAIL, ADMIN_PASSWORD);
console.log(`Administrator pregătit: ${ADMIN_EMAIL}`);
// conturile demo au parolă publică, așa că se creează doar la cerere
if (process.argv.includes('--demo')) {
  await seedDemo();
  console.log(`Date demo create (parola conturilor demo: ${DEMO_PASSWORD}).`);
}
await disconnectDb();
