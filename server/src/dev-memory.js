/** Pornește API-ul cu o bază MongoDB temporară și date demo, fără instalare de MongoDB. Doar local. */
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

if (process.env.NODE_ENV === 'production') throw new Error('dev:memory nu se folosește în producție.');
process.env.JWT_SECRET ||= randomBytes(32).toString('hex');

const mongo = await MongoMemoryServer.create();
const { default: app } = await import('./app.js');
const { config } = await import('./config.js');
const { connectDb } = await import('./db.js');
const { DEMO_PASSWORD, seedAdmin, seedDemo } = await import('./seedData.js');

await connectDb(mongo.getUri('jobhub'));
await seedAdmin('admin@example.com', DEMO_PASSWORD);
await seedDemo();
app.listen(config.port, () => {
  console.log(`API demo pe http://localhost:${config.port}`);
  console.log(`Conturi (parola ${DEMO_PASSWORD}): admin@example.com, hr@technova.example, candidat@example.com`);
});
