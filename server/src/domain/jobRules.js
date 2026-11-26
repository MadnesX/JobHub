/** Reguli pure despre ofertele de angajare. */

/** O ofertă primește candidaturi doar dacă este deschisă și neexpirată. */
export const isAcceptingApplications = (job, now = new Date()) =>
  job.status === 'open' && new Date(job.expiresAt) > now;

/** Salariul este valid dacă ambele valori sunt pozitive și minimul nu depășește maximul. */
export const isValidSalary = (min, max) => min > 0 && max > 0 && min <= max;
