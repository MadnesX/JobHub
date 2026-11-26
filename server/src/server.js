import app from './app.js';
import { config } from './config.js';
import { connectDb } from './db.js';

try {
  await connectDb(config.mongoUri);
  app.listen(config.port, () => console.log(`API pornit pe portul ${config.port}`));
} catch (error) {
  console.error('Pornirea a eșuat:', error.message);
  process.exit(1);
}
