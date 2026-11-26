import { Application } from '../models/Application.js';
import { CvFile } from '../models/CvFile.js';
import { Job } from '../models/Job.js';
import { STATUS_LABELS, allowedTransitions, canTransition } from '../domain/applicationFlow.js';
import { isAcceptingApplications } from '../domain/jobRules.js';
import { matchScore } from '../domain/matchScore.js';
import { recruitmentStats } from '../domain/stats.js';
import { conflict, forbidden, notFound } from '../utils/errors.js';
import { findOwnJob, findPublicJob, toJobDto } from './jobService.js';

const DUPLICATE = 'Ați aplicat deja la această ofertă.';

const baseDto = (a) => ({
  id: String(a._id),
  status: a.status,
  nextStatuses: allowedTransitions(a.status),
  phone: a.phone,
  message: a.message,
  cvName: a.cvName,
  history: a.history.map(({ status, at }) => ({ status, at })),
  createdAt: a.createdAt,
});

/** Verifică regulile înainte de a primi fișierul: ofertă activă și fără candidatură anterioară. */
export async function assertCanApply(jobId, candidateId) {
  const job = await findPublicJob(jobId);
  if (!isAcceptingApplications(job)) throw conflict('Oferta este închisă sau expirată.');
  if (await Application.exists({ job: job._id, candidate: candidateId })) throw conflict(DUPLICATE);
}

export async function apply({ jobId, candidateId, phone, message, file }) {
  const cv = await CvFile.create({ data: file.buffer, size: file.size });
  try {
    const application = await Application.create({
      job: jobId,
      candidate: candidateId,
      phone,
      message,
      cv: cv._id,
      cvName: file.originalname.slice(-150),
      history: [{ status: 'received', at: new Date() }],
    });
    return baseDto(application);
  } catch (error) {
    await cv.deleteOne(); // nu păstrăm fișiere orfane
    if (error.code === 11000) throw conflict(DUPLICATE); // cereri simultane
    throw error;
  }
}

export async function listForCandidate(candidateId) {
  const applications = await Application.find({ candidate: candidateId })
    .sort({ createdAt: -1 })
    .populate({ path: 'job', populate: { path: 'company', select: 'company' } });
  return applications.map((a) => ({ ...baseDto(a), nextStatuses: undefined, job: toJobDto(a.job) }));
}

export async function listForJob(jobId, companyId) {
  const job = await findOwnJob(jobId, companyId);
  const applications = await Application.find({ job: job._id })
    .sort({ createdAt: 1 })
    .populate('candidate', 'name email skills');
  return {
    job: toJobDto(job),
    applications: applications.map((a) => ({
      ...baseDto(a),
      candidate: { name: a.candidate.name, email: a.candidate.email, skills: a.candidate.skills ?? [] },
      matchScore: matchScore(a.candidate.skills, job.technologies),
    })),
  };
}

/** Candidatura, doar pentru compania care a primit-o. */
async function findReceived(id, companyId) {
  const application = await Application.findById(id).populate('job', 'company');
  if (!application) throw notFound('Candidatura nu există.');
  if (!application.job.company.equals(companyId)) {
    throw forbidden('Candidatura aparține altei companii.');
  }
  return application;
}

export async function changeStatus(id, companyId, status) {
  const { status: current } = await findReceived(id, companyId);
  if (!canTransition(current, status)) {
    throw conflict(`Tranziție nepermisă: „${STATUS_LABELS[current]}” → „${STATUS_LABELS[status]}”.`);
  }
  // actualizare atomică: reușește doar dacă starea nu s-a schimbat între timp
  const updated = await Application.findOneAndUpdate(
    { _id: id, status: current },
    { $set: { status }, $push: { history: { status, at: new Date() } } },
    { returnDocument: 'after' },
  );
  if (!updated) throw conflict('Starea a fost modificată între timp. Reîncărcați pagina.');
  return baseDto(updated);
}

export async function getCv(id, companyId) {
  const application = await findReceived(id, companyId);
  const file = await CvFile.findById(application.cv);
  if (!file) throw notFound('CV-ul nu mai există.');
  return { data: file.data, name: application.cvName };
}

export async function companyStats(companyId) {
  const jobs = await Job.find({ company: companyId }, 'title');
  const applications = await Application.find({ job: { $in: jobs.map((j) => j._id) } }, 'job status history');
  return recruitmentStats(jobs, applications);
}
