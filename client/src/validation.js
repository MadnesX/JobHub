/** Validare pe client, în oglindă cu schemele zod de pe server. Întorc { câmp: mesaj }. */
export const MAX_CV_BYTES = 5 * 1024 * 1024;

const length = (value, min, max) => {
  const size = value.trim().length;
  return size < min || size > max ? `Între ${min} și ${max} caractere.` : undefined;
};

const clean = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

export function validateApplication({ phone, message, file }) {
  let cv;
  if (!file) cv = 'Atașați CV-ul în format PDF.';
  else if (file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name)) cv = 'CV-ul trebuie să fie un fișier PDF.';
  else if (file.size > MAX_CV_BYTES) cv = 'CV-ul depășește limita de 5 MB.';
  return clean({
    cv,
    phone: /^\+?[\d ]{9,18}$/.test(phone.trim()) ? undefined : 'Număr de telefon invalid.',
    message: length(message, 0, 2000),
  });
}

export function validateJob(job, today = new Date().toISOString().slice(0, 10)) {
  const min = Number(job.salaryMin);
  const max = Number(job.salaryMax);
  const positive = (n) => (Number.isInteger(n) && n > 0 ? undefined : 'Introduceți un număr întreg pozitiv.');
  const technologies = job.technologies.split(',').filter((t) => t.trim());
  return clean({
    title: length(job.title, 3, 120),
    description: length(job.description, 20, 5000),
    city: length(job.city, 2, 60),
    salaryMin: positive(min),
    salaryMax: positive(max) ?? (min > max ? 'Maximul trebuie să fie cel puțin egal cu minimul.' : undefined),
    technologies: technologies.length >= 1 && technologies.length <= 15 ? undefined : 'Între 1 și 15 tehnologii.',
    expiresAt: job.expiresAt && job.expiresAt >= today ? undefined : 'Alegeți o dată din viitor.',
  });
}

export function validateAccount({ name, email, password, role, companyName }) {
  return clean({
    name: length(name, 2, 80),
    email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Adresă de e-mail invalidă.',
    password: password.length >= 8 && password.length <= 72 ? undefined : 'Între 8 și 72 de caractere.',
    companyName: role === 'company' ? length(companyName, 2, 100) : undefined,
  });
}
