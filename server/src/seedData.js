/** Date demonstrative. Rulează doar pe o bază de date fără aceste conturi (nu șterge nimic). */
import { Job } from './models/Job.js';
import { User } from './models/User.js';
import { hashPassword } from './services/authService.js';

export const DEMO_PASSWORD = 'Parola123!';

const inDays = (days) => new Date(Date.now() + days * 86_400_000);

async function ensureUser(email, data, password) {
  const existing = await User.findOne({ email });
  if (existing) return { user: existing, created: false };
  const user = await User.create({ email, passwordHash: await hashPassword(password), ...data });
  return { user, created: true };
}

export async function seedAdmin(email, password) {
  await ensureUser(email.toLowerCase(), { name: 'Administrator', role: 'admin' }, password);
}

export async function seedDemo() {
  const company = await ensureUser('hr@technova.example', {
    name: 'Ana Pop',
    role: 'company',
    company: {
      name: 'TechNova (demo)',
      city: 'București',
      description: 'Companie fictivă folosită pentru demonstrație.',
      status: 'approved',
    },
  }, DEMO_PASSWORD);
  await ensureUser('hr@pending.example', {
    name: 'Mihai Ionescu',
    role: 'company',
    company: { name: 'Startup în așteptare (demo)', city: 'Iași', status: 'pending' },
  }, DEMO_PASSWORD);
  await ensureUser('candidat@example.com', {
    name: 'Ion Candidat',
    role: 'candidate',
    skills: ['React', 'Node.js'],
  }, DEMO_PASSWORD);

  if (!company.created) return;
  const jobs = [
    ['Dezvoltator MERN Junior', 'București', 'hybrid', 'junior', 6000, 8500, 'RON', ['React', 'Node.js', 'MongoDB']],
    ['Inginer Frontend', 'Cluj-Napoca', 'remote', 'mid', 2000, 2800, 'EUR', ['React', 'TypeScript', 'CSS']],
    ['Dezvoltator Backend Senior', 'Iași', 'onsite', 'senior', 18000, 24000, 'RON', ['Node.js', 'MongoDB', 'Docker']],
    ['Stagiar QA', 'Timișoara', 'onsite', 'intern', 3000, 3800, 'RON', ['Playwright', 'JavaScript']],
  ];
  for (const [title, city, workMode, level, salaryMin, salaryMax, currency, technologies] of jobs) {
    await Job.create({
      company: company.user._id,
      title,
      city,
      workMode,
      level,
      salaryMin,
      salaryMax,
      currency,
      technologies,
      expiresAt: inDays(90),
      description: `Căutăm un coleg pentru rolul „${title}”. Vei lucra într-o echipă mică, cu revizuiri de cod și mentorat.`,
    });
  }
}
