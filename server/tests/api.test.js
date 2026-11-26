import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { Application } from '../src/models/Application.js';
import { CvFile } from '../src/models/CvFile.js';
import { Job } from '../src/models/Job.js';
import { seedAdmin } from '../src/seedData.js';

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri('test'));
});
afterAll(async () => {
  await disconnectDb();
  await mongo?.stop();
});
beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

const PASSWORD = 'Parola123!';
const PDF = Buffer.from('%PDF-1.4\n% CV de test\n%%EOF');
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const jobData = (overrides = {}) => ({
  title: 'Dezvoltator React',
  description: 'Descriere suficient de lungă pentru ofertă.',
  city: 'București',
  workMode: 'hybrid',
  level: 'junior',
  salaryMin: 5000,
  salaryMax: 7000,
  currency: 'RON',
  technologies: ['React', 'Node.js'],
  expiresAt: inDays(30),
  ...overrides,
});

async function register(role, email) {
  const res = await request(app).post('/api/auth/register').send({
    role, email, name: 'Utilizator Test', password: PASSWORD,
    ...(role === 'company' && { companyName: 'Firma SRL' }),
  });
  expect(res.status).toBe(201);
  return res.body;
}

async function adminToken() {
  await seedAdmin('admin@test.ro', PASSWORD);
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.ro', password: PASSWORD });
  return res.body.token;
}

async function approvedCompany(email = 'hr@firma.ro') {
  const company = await register('company', email);
  const res = await request(app)
    .patch(`/api/admin/companies/${company.user.id}/status`)
    .set(bearer(await adminToken()))
    .send({ status: 'approved' });
  expect(res.status).toBe(200);
  return company;
}

const postJob = (token, overrides) =>
  request(app).post('/api/company/jobs').set(bearer(token)).send(jobData(overrides));

const applyTo = (jobId, token, file = PDF, options = { filename: 'cv.pdf', contentType: 'application/pdf' }) =>
  request(app)
    .post(`/api/jobs/${jobId}/applications`)
    .set(bearer(token))
    .field('phone', '0712345678')
    .attach('cv', file, options);

async function scenario() {
  const company = await approvedCompany();
  const job = (await postJob(company.token)).body.job;
  const candidate = await register('candidate', 'ion@test.ro');
  return { company, job, candidate };
}

describe('autentificare și roluri', () => {
  it('nu expune parola, refuză duplicatele și rolul admin', async () => {
    const first = await register('candidate', 'a@test.ro');
    expect(first.user).not.toHaveProperty('passwordHash');
    const base = { name: 'Ion', email: 'a@test.ro', password: PASSWORD };
    expect((await request(app).post('/api/auth/register').send({ ...base, role: 'candidate' })).status).toBe(409);
    const asAdmin = await request(app).post('/api/auth/register').send({ ...base, email: 'b@test.ro', role: 'admin' });
    expect(asAdmin.status).toBe(400);
  });

  it('răspunde cu 401 fără token și cu 403 pentru rol greșit', async () => {
    expect((await request(app).get('/api/candidate/applications')).status).toBe(401);
    const candidate = await register('candidate', 'a@test.ro');
    const res = await request(app).get('/api/company/jobs').set(bearer(candidate.token));
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('folosește formatul unitar pentru rută inexistentă, JSON stricat și id invalid', async () => {
    expect((await request(app).get('/api/nimic')).body).toMatchObject({ success: false });
    const broken = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{');
    expect(broken.status).toBe(400);
    expect((await request(app).get('/api/jobs/abc')).status).toBe(400);
  });
});

describe('oferte', () => {
  it('devin publice doar după aprobarea companiei de către administrator', async () => {
    const company = await register('company', 'hr@firma.ro');
    const job = (await postJob(company.token)).body.job;
    expect((await request(app).get('/api/jobs')).body.total).toBe(0);
    expect((await request(app).get(`/api/jobs/${job.id}`)).status).toBe(404);

    await request(app)
      .patch(`/api/admin/companies/${company.user.id}/status`)
      .set(bearer(await adminToken()))
      .send({ status: 'approved' });
    expect((await request(app).get('/api/jobs')).body.total).toBe(1);
  });

  it('oferă statistici publice calculate din baza de date', async () => {
    const { job, company } = await scenario();
    const stats = async () => (await request(app).get('/api/stats')).body.stats;
    expect(await stats()).toEqual({ jobs: 1, companies: 1, candidates: 1 });
    await request(app).patch(`/api/company/jobs/${job.id}/status`).set(bearer(company.token)).send({ status: 'closed' });
    expect((await stats()).jobs).toBe(0);
  });

  it('validează salariul și moneda', async () => {
    const { token } = await approvedCompany();
    for (const invalid of [{ salaryMin: 9000 }, { salaryMin: -1 }, { salaryMin: 0 }, { currency: 'USD' }]) {
      expect((await postJob(token, invalid)).status).toBe(400);
    }
    expect((await postJob(token, { expiresAt: '2020-01-01' })).status).toBe(400);
  });

  it('caută fără diacritice și filtrează după tehnologii, nivel și salariu', async () => {
    const { token } = await approvedCompany();
    await postJob(token);
    await postJob(token, {
      title: 'Inginer Java', city: 'Cluj-Napoca', level: 'senior', technologies: ['Java'],
      salaryMin: 3000, salaryMax: 4000, currency: 'EUR', workMode: 'remote',
    });
    const titles = async (query) =>
      (await request(app).get('/api/jobs').query(query)).body.jobs.map((j) => j.title);

    expect(await titles({ city: 'bucuresti' })).toEqual(['Dezvoltator React']);
    expect(await titles({ q: 'java' })).toEqual(['Inginer Java']);
    expect(await titles({ tech: 'react,node.js' })).toEqual(['Dezvoltator React']);
    expect(await titles({ level: 'senior', workMode: 'remote' })).toEqual(['Inginer Java']);
    expect(await titles({ currency: 'EUR', salaryMin: 3500 })).toEqual(['Inginer Java']);
    expect(await titles({ salaryMin: 8000 })).toEqual([]);
    expect((await request(app).get('/api/jobs?salaryMin=9&salaryMax=1')).status).toBe(400);
    expect((await request(app).get('/api/jobs?q=(')).status).toBe(200);
  });

  it('nu permite altei companii să modifice oferta', async () => {
    const { job } = await scenario();
    const other = await approvedCompany('alta@firma.ro');
    const res = await request(app).put(`/api/company/jobs/${job.id}`).set(bearer(other.token)).send(jobData());
    expect(res.status).toBe(403);
  });
});

describe('candidaturi', () => {
  it('acceptă un CV PDF și refuză a doua candidatură cu 409, chiar dacă sunt simultane', async () => {
    const { job, candidate } = await scenario();
    const results = await Promise.all([applyTo(job.id, candidate.token), applyTo(job.id, candidate.token)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await applyTo(job.id, candidate.token)).status).toBe(409);
    expect(await Application.countDocuments()).toBe(1);
    expect(await CvFile.countDocuments()).toBe(1); // fără fișiere orfane
  });

  it('refuză fișiere care nu sunt PDF, falsificate sau peste 5 MB', async () => {
    const { job, candidate } = await scenario();
    const text = await applyTo(job.id, candidate.token, Buffer.from('text'), { filename: 'cv.txt', contentType: 'text/plain' });
    const fake = await applyTo(job.id, candidate.token, Buffer.from('nu sunt pdf'));
    const huge = await applyTo(job.id, candidate.token, Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024)]));
    expect([text.status, fake.status, huge.status]).toEqual([400, 400, 400]);
    expect(huge.body.message).toMatch(/5 MB/);
    expect(await CvFile.countDocuments()).toBe(0);
  });

  it('nu primește candidaturi la oferte închise sau expirate', async () => {
    const { company, job, candidate } = await scenario();
    await request(app).patch(`/api/company/jobs/${job.id}/status`).set(bearer(company.token)).send({ status: 'closed' });
    expect((await applyTo(job.id, candidate.token)).status).toBe(409);

    await Job.updateOne({ _id: job.id }, { status: 'open', expiresAt: new Date(Date.now() - 1000) });
    expect((await applyTo(job.id, candidate.token)).status).toBe(409);
  });

  it('servește CV-ul doar companiei care a primit candidatura', async () => {
    const { company, job, candidate } = await scenario();
    const { application } = (await applyTo(job.id, candidate.token)).body;
    const other = await approvedCompany('alta@firma.ro');
    const url = `/api/company/applications/${application.id}/cv`;

    const own = await request(app).get(url).set(bearer(company.token));
    expect(own.status).toBe(200);
    expect(own.headers['content-type']).toBe('application/pdf');
    expect(Buffer.from(own.body).equals(PDF)).toBe(true);
    expect((await request(app).get(url).set(bearer(other.token))).status).toBe(403);
    expect((await request(app).get(url).set(bearer(candidate.token))).status).toBe(403);
    expect((await request(app).get(url).set(bearer(await adminToken()))).status).toBe(403);
    expect((await request(app).get(url)).status).toBe(401);
  });

  it('respectă fluxul stărilor și îl arată candidatului', async () => {
    const { company, job, candidate } = await scenario();
    const { application } = (await applyTo(job.id, candidate.token)).body;
    const move = (status) =>
      request(app).patch(`/api/company/applications/${application.id}/status`).set(bearer(company.token)).send({ status });

    expect((await move('hired')).status).toBe(409);
    expect((await move('necunoscut')).status).toBe(400);
    for (const status of ['screening', 'interview', 'offer', 'hired']) {
      expect((await move(status)).status).toBe(200);
    }
    expect((await move('rejected')).status).toBe(409);

    const mine = await request(app).get('/api/candidate/applications').set(bearer(candidate.token));
    expect(mine.body.applications[0]).toMatchObject({ status: 'hired', job: { title: 'Dezvoltator React' } });
    const stats = await request(app).get('/api/company/stats').set(bearer(company.token));
    expect(stats.body.stats.funnel.at(-1)).toMatchObject({ status: 'hired', count: 1 });
  });

  it('nu șterge o ofertă care are candidaturi', async () => {
    const { company, job, candidate } = await scenario();
    await applyTo(job.id, candidate.token);
    const res = await request(app).delete(`/api/company/jobs/${job.id}`).set(bearer(company.token));
    expect(res.status).toBe(409);
  });
});
