import { describe, expect, it } from 'vitest';
import { canTransition } from '../src/domain/applicationFlow.js';
import { isAcceptingApplications, isValidSalary } from '../src/domain/jobRules.js';
import { matchScore } from '../src/domain/matchScore.js';
import { recruitmentStats } from '../src/domain/stats.js';

describe('reguli de business (funcții pure)', () => {
  it('permite doar pașii consecutivi din fluxul candidaturii', () => {
    expect(canTransition('received', 'screening')).toBe(true);
    expect(canTransition('offer', 'hired')).toBe(true);
    expect(canTransition('interview', 'rejected')).toBe(true);
    expect(canTransition('received', 'hired')).toBe(false);
    expect(canTransition('rejected', 'screening')).toBe(false);
  });

  it('respinge ofertele închise sau expirate și salariile invalide', () => {
    const future = new Date(Date.now() + 86_400_000);
    expect(isAcceptingApplications({ status: 'open', expiresAt: future })).toBe(true);
    expect(isAcceptingApplications({ status: 'closed', expiresAt: future })).toBe(false);
    expect(isAcceptingApplications({ status: 'open', expiresAt: new Date(0) })).toBe(false);
    expect(isValidSalary(100, 100)).toBe(true);
    expect(isValidSalary(200, 100)).toBe(false);
    expect(isValidSalary(-1, 100)).toBe(false);
  });

  it('calculează scorul de potrivire și statisticile', () => {
    expect(matchScore(['react', 'NODE.JS'], ['React', 'Node.js', 'MongoDB'])).toBe(67);
    const at = (day) => new Date(2026, 0, day);
    const history = ['received', 'screening', 'interview', 'offer', 'hired'].map((status, i) => ({ status, at: at(1 + i) }));
    const stats = recruitmentStats(
      [{ _id: 'j', title: 'Job' }],
      [
        { job: 'j', status: 'hired', history },
        { job: 'j', status: 'received', history: history.slice(0, 1) },
      ],
    );
    expect(stats.funnel[1]).toEqual({ status: 'screening', count: 1, conversion: 50 });
    expect(stats.averageDaysToHire).toBe(4);
  });
});
