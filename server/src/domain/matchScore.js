import { normalize } from '../utils/text.js';

/** Procentul din tehnologiile ofertei regăsite în competențele candidatului (0–100). */
export function matchScore(skills = [], technologies = []) {
  if (technologies.length === 0) return 0;
  const owned = new Set(skills.map(normalize));
  const matched = technologies.filter((tech) => owned.has(normalize(tech))).length;
  return Math.round((matched / technologies.length) * 100);
}
