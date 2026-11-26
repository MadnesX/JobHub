/** Statistici de recrutare calculate funcțional din istoricul candidaturilor. */
const FUNNEL = ['received', 'screening', 'interview', 'offer', 'hired'];
const DAY_MS = 24 * 60 * 60 * 1000;

const reached = (application, status) => application.history.some((entry) => entry.status === status);

export function recruitmentStats(jobs, applications) {
  const perJob = jobs.map((job) => ({
    jobId: String(job._id),
    title: job.title,
    applications: applications.filter((a) => String(a.job) === String(job._id)).length,
  }));

  const funnel = FUNNEL.map((status, index) => {
    const count = applications.filter((a) => reached(a, status)).length;
    const previous = index === 0 ? count : applications.filter((a) => reached(a, FUNNEL[index - 1])).length;
    return { status, count, conversion: previous ? Math.round((count / previous) * 100) : 0 };
  });

  const durations = applications
    .filter((a) => a.status === 'hired')
    .map((a) => (a.history.at(-1).at - a.history[0].at) / DAY_MS);
  const averageDaysToHire = durations.length
    ? Math.round((durations.reduce((sum, d) => sum + d, 0) / durations.length) * 10) / 10
    : null;

  return { total: applications.length, perJob, funnel, averageDaysToHire };
}
