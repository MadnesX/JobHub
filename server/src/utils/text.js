/** Funcții pure pentru normalizarea textului folosit la căutare. */
export const normalize = (value = '') =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
