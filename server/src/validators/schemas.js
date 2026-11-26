/** Schemele zod pentru toate datele de intrare (params, query, body). */
import { z } from 'zod';
import { COMPANY_STATUSES } from '../models/User.js';
import { CURRENCIES, LEVELS, WORK_MODES } from '../models/Job.js';
import { STATUSES } from '../domain/applicationFlow.js';

const text = (label, min, max) =>
  z.string({ error: `${label} este obligatoriu.` })
    .trim()
    .min(min, `${label}: minimum ${min} caractere.`)
    .max(max, `${label}: maximum ${max} caractere.`);

const choice = (label, values) =>
  z.enum(values, { error: `${label}: valori permise: ${values.join(', ')}.` });

const email = z.string({ error: 'E-mailul este obligatoriu.' })
  .trim().toLowerCase().max(120).pipe(z.email('Adresă de e-mail invalidă.'));

// bcrypt folosește doar primii 72 de octeți
const password = z.string({ error: 'Parola este obligatorie.' })
  .min(8, 'Parola trebuie să aibă minimum 8 caractere.')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Parola este prea lungă (maximum 72 de octeți).');

const website = z.union([
  z.literal(''),
  z.url({ protocol: /^https?$/, error: 'Site web invalid (ex.: https://firma.ro).' }).max(200),
]);

const tags = z.array(text('Tehnologie', 1, 30), { error: 'Lista de tehnologii este invalidă.' })
  .max(15, 'Maximum 15 elemente.')
  .transform((list) => [...new Map(list.map((t) => [t.toLowerCase(), t])).values()]);

export const idParams = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Identificator invalid.'),
});

export const registerBody = z.discriminatedUnion('role', [
  z.strictObject({ role: z.literal('candidate'), name: text('Numele', 2, 80), email, password }),
  z.strictObject({
    role: z.literal('company'),
    name: text('Numele', 2, 80),
    email,
    password,
    companyName: text('Numele companiei', 2, 100),
  }),
], { error: 'Rolul trebuie să fie „candidate” sau „company”.' });

export const loginBody = z.strictObject({
  email,
  password: z.string({ error: 'Parola este obligatorie.' }).min(1).max(200),
});

export const companyProfileBody = z.strictObject({
  name: text('Numele companiei', 2, 100),
  city: text('Orașul', 0, 60).default(''),
  website: website.default(''),
  description: text('Descrierea', 0, 2000).default(''),
});

export const candidateProfileBody = z.strictObject({ name: text('Numele', 2, 80), skills: tags });

const salary = z.number({ error: 'Salariul trebuie să fie un număr.' })
  .int('Salariul trebuie să fie un număr întreg.')
  .positive('Salariul trebuie să fie pozitiv.')
  .max(10_000_000, 'Salariu prea mare.');

const endOfDay = z.iso.date('Data expirării trebuie să fie de forma AAAA-LL-ZZ.')
  .transform((day) => new Date(`${day}T23:59:59.999Z`))
  .refine((date) => date > new Date(), 'Data expirării nu poate fi în trecut.');

export const jobBody = z.strictObject({
  title: text('Titlul', 3, 120),
  description: text('Descrierea', 20, 5000),
  city: text('Orașul', 2, 60),
  workMode: choice('Modul de lucru', WORK_MODES),
  level: choice('Nivelul', LEVELS),
  salaryMin: salary,
  salaryMax: salary,
  currency: choice('Moneda', CURRENCIES),
  technologies: tags.refine((list) => list.length > 0, 'Adăugați cel puțin o tehnologie.'),
  expiresAt: endOfDay,
}).refine((job) => job.salaryMin <= job.salaryMax, {
  path: ['salaryMax'],
  message: 'Salariul maxim trebuie să fie cel puțin egal cu cel minim.',
});

export const jobStatusBody = z.strictObject({ status: choice('Starea', ['open', 'closed']) });

const queryNumber = z.coerce.number({ error: 'Valoare numerică invalidă.' }).int().positive('Valoarea trebuie să fie pozitivă.');

export const jobQuery = z.object({
  q: z.string().trim().max(100).optional(),
  city: z.string().trim().max(60).optional(),
  workMode: choice('Modul de lucru', WORK_MODES).optional(),
  level: choice('Nivelul', LEVELS).optional(),
  currency: choice('Moneda', CURRENCIES).optional(),
  salaryMin: queryNumber.optional(),
  salaryMax: queryNumber.optional(),
  tech: z.string().trim().max(200).optional(),
  page: queryNumber.max(10_000).default(1),
  limit: queryNumber.max(50).default(10),
}).refine((q) => !q.salaryMin || !q.salaryMax || q.salaryMin <= q.salaryMax, {
  path: ['salaryMax'],
  message: 'Intervalul salarial este invalid.',
});

export const applicationBody = z.strictObject({
  phone: z.string({ error: 'Telefonul este obligatoriu.' })
    .trim()
    .regex(/^\+?[\d ]{9,18}$/, 'Număr de telefon invalid.'),
  message: text('Mesajul', 0, 2000).default(''),
});

export const applicationStatusBody = z.strictObject({ status: choice('Starea', STATUSES) });

export const companyStatusBody = z.strictObject({ status: choice('Starea', ['approved', 'rejected']) });

export const companyQuery = z.object({ status: choice('Starea', COMPANY_STATUSES).optional() });
