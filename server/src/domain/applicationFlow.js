/**
 * Fluxul unei candidaturi (automat cu stări), ca funcții pure:
 * primită → selecție → interviu → ofertă → angajat; „respins” din orice etapă nefinală.
 */
export const STATUSES = Object.freeze(['received', 'screening', 'interview', 'offer', 'hired', 'rejected']);

export const STATUS_LABELS = Object.freeze({
  received: 'primită',
  screening: 'selecție',
  interview: 'interviu',
  offer: 'ofertă',
  hired: 'angajat',
  rejected: 'respins',
});

const TRANSITIONS = Object.freeze({
  received: ['screening', 'rejected'],
  screening: ['interview', 'rejected'],
  interview: ['offer', 'rejected'],
  offer: ['hired', 'rejected'],
  hired: [],
  rejected: [],
});

export const allowedTransitions = (status) => TRANSITIONS[status] ?? [];
export const canTransition = (from, to) => allowedTransitions(from).includes(to);
