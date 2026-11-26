/** Configurația aplicației, citită o singură dată din variabilele de mediu. */
import 'dotenv/config';

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (isTest) return 'secret-folosit-exclusiv-in-testele-automate';
  throw new Error('JWT_SECRET lipsește sau are mai puțin de 32 de caractere (vezi .env.example).');
}

export const config = Object.freeze({
  isTest,
  isProduction,
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jobhub',
  jwtSecret: jwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
  maxCvBytes: 5 * 1024 * 1024,
});
