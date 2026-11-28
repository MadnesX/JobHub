import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { connectDb, disconnectDb } from '../src/db.js';

let mongo;
let auth;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri('photo-test'));
  const res = await request(app).post('/api/auth/register').send({
    role: 'candidate', name: 'Ana Test', email: 'ana@test.ro', password: 'Parola123!',
  });
  auth = { Authorization: `Bearer ${res.body.token}` };
});
afterAll(async () => {
  await disconnectDb();
  await mongo?.stop();
});

const send = (buffer, filename = 'poza.png', contentType = 'image/png') =>
  request(app).put('/api/candidate/photo').set(auth).attach('photo', buffer, { filename, contentType });

describe('poza de profil', () => {
  it('se salvează, se citește și se șterge', async () => {
    expect((await send(PNG)).status).toBe(200);
    const saved = await request(app).get('/api/candidate/photo').set(auth);
    expect(saved.body.photo).toMatch(/^data:image\/png;base64,/);

    expect((await request(app).delete('/api/candidate/photo').set(auth)).status).toBe(204);
    expect((await request(app).get('/api/candidate/photo').set(auth)).body.photo).toBeNull();
  });

  it('refuză fișiere false, prea mari sau de alt tip', async () => {
    const fake = await send(Buffer.from('nu sunt o poza'));
    const huge = await send(Buffer.concat([PNG, Buffer.alloc(1024 * 1024)]));
    const text = await send(Buffer.from('text'), 'a.txt', 'text/plain');
    expect([fake.status, huge.status, text.status]).toEqual([400, 400, 400]);
  });

  it('cere autentificare', async () => {
    expect((await request(app).get('/api/candidate/photo')).status).toBe(401);
  });
});