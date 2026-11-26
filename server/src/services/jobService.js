import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { User } from '../models/User.js';
import { isAcceptingApplications } from '../domain/jobRules.js';
import { conflict, forbidden, notFound } from '../utils/errors.js';
import { escapeRegex, normalize } from '../utils/text.js';

/** Transformă un document Job în forma trimisă clientului. */
export function toJobDto(job) {
  const { _id, company, cityNorm, techNorm, searchText, __v, ...fields } = job.toObject();
  const populated = company?.company;
  return {
    id: String(_id),
    ...fields,
    acceptingApplications: isAcceptingApplications(job),
    company: populated
      ? {
          id: String(company._id),
          name: populated.name,
          city: populated.city,
          website: populated.website,
          description: populated.description,
        }
      : { id: String(company) },
  };
}

const contains = (value) => new RegExp(escapeRegex(normalize(value)));

/** Construiește filtrul MongoDB pentru lista publică. */
async function publicFilter({ q, city, workMode, level, currency, salaryMin, salaryMax, tech }) {
  const approved = await User.find({ role: 'company', 'company.status': 'approved' }, 'company.name');
  const filter = {
    company: { $in: approved.map((c) => c._id) },
    status: 'open',
    expiresAt: { $gt: new Date() },
  };
  if (q) {
    const byName = approved.filter((c) => contains(q).test(normalize(c.company.name))).map((c) => c._id);
    filter.$or = [{ searchText: contains(q) }, { company: { $in: byName } }];
  }
  if (city) filter.cityNorm = contains(city);
  if (workMode) filter.workMode = workMode;
  if (level) filter.level = level;
  const technologies = (tech ?? '').split(',').map(normalize).filter(Boolean);
  if (technologies.length) filter.techNorm = { $all: technologies };
  // intervalul salarial are sens doar într-o monedă; implicit RON
  if (currency || salaryMin || salaryMax) filter.currency = currency ?? 'RON';
  // oferta se păstrează dacă intervalul ei se suprapune cu cel căutat
  if (salaryMin) filter.salaryMax = { $gte: salaryMin };
  if (salaryMax) filter.salaryMin = { $lte: salaryMax };
  return filter;
}

/** Cifrele reale afișate pe prima pagină. */
export async function platformStats() {
  const [jobs, companies, candidates] = await Promise.all([
    Job.countDocuments(await publicFilter({})),
    User.countDocuments({ role: 'company', 'company.status': 'approved' }),
    User.countDocuments({ role: 'candidate' }),
  ]);
  return { jobs, companies, candidates };
}

export async function listPublicJobs(query) {
  const { page, limit } = query;
  const filter = await publicFilter(query);
  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('company', 'company'),
    Job.countDocuments(filter),
  ]);
  return { jobs: jobs.map(toJobDto), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

/** O ofertă este vizibilă public doar dacă firma ei este aprobată. */
export async function findPublicJob(id) {
  const job = await Job.findById(id).populate('company', 'company');
  if (job?.company?.company?.status !== 'approved') throw notFound('Oferta nu există.');
  return job;
}

export async function findOwnJob(id, companyId) {
  const job = await Job.findById(id);
  if (!job) throw notFound('Oferta nu există.');
  if (!job.company.equals(companyId)) throw forbidden('Oferta aparține altei companii.');
  return job;
}

export async function listCompanyJobs(companyId) {
  const jobs = await Job.find({ company: companyId }).sort({ createdAt: -1 });
  const counts = await Application.aggregate([
    { $match: { job: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: '$job', total: { $sum: 1 } } },
  ]);
  const totals = new Map(counts.map((c) => [String(c._id), c.total]));
  return jobs.map((job) => ({ ...toJobDto(job), applicationCount: totals.get(String(job._id)) ?? 0 }));
}

export const createJob = async (companyId, data) =>
  toJobDto(await Job.create({ ...data, company: companyId }));

export async function updateJob(id, companyId, data) {
  const job = await findOwnJob(id, companyId);
  job.set(data);
  return toJobDto(await job.save());
}

export async function setJobStatus(id, companyId, status) {
  const job = await findOwnJob(id, companyId);
  if (status === 'open' && job.expiresAt <= new Date()) {
    throw conflict('Oferta a expirat. Modificați data expirării înainte de redeschidere.');
  }
  job.status = status;
  return toJobDto(await job.save());
}

export async function deleteJob(id, companyId) {
  const job = await findOwnJob(id, companyId);
  if (await Application.exists({ job: job._id })) {
    throw conflict('Oferta are candidaturi și nu poate fi ștearsă. O puteți închide.');
  }
  await job.deleteOne();
}
