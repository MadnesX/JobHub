export const WORK_MODES = { remote: 'La distanță', hybrid: 'Hibrid', onsite: 'La birou' };
export const LEVELS = { intern: 'Stagiar', junior: 'Junior', mid: 'Mid', senior: 'Senior' };
export const STATUSES = {
  received: 'Primită',
  screening: 'Selecție',
  interview: 'Interviu',
  offer: 'Ofertă',
  hired: 'Angajat',
  rejected: 'Respins',
};
export const COMPANY_STATUSES = { pending: 'În așteptare', approved: 'Aprobată', rejected: 'Respinsă' };

export const formatDate = (value) => new Date(value).toLocaleDateString('ro-RO', { timeZone: 'UTC' });
export const formatSalary = ({ salaryMin, salaryMax, currency }) =>
  `${salaryMin.toLocaleString('ro-RO')} – ${salaryMax.toLocaleString('ro-RO')} ${currency}`;
export const splitList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);
