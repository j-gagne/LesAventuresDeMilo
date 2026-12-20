import type { MathFamily } from '@j-gagne/milo-learning-engine';

export type PracticeType = 'math' | 'complete' | 'spell' | 'reading';
export interface Practice {
  contentId: string;
  type: PracticeType;
  skill: MathFamily | 'segments' | 'orthographe' | 'lecture-orale' | 'lecture-phrase';
}
export type Outcome = 'error' | 'independent' | 'assisted' | 'guided';
export interface Statistics extends Practice {
  version: 1;
  attempts: number;
  independent: number;
  assisted: number;
  errors: number;
  guided: number;
  lastPractice: string;
}

export function practiceKey(p: Practice) {
  return 'education.v1:' + JSON.stringify([p.type, p.skill, p.contentId]);
}

export function recordPractice(previous: unknown, activity: Practice, result: Outcome, date: string): Statistics {
  const stats: Statistics = { ...activity, version: 1, attempts: 0, independent: 0, assisted: 0, errors: 0,
    guided: 0, lastPractice: date };
  if (previous !== undefined) {
    const old = previous as Statistics;
    if (old?.version !== 1 || practiceKey(old) !== practiceKey(activity)) throw Error('Historique incompatible');
    for (const field of ['attempts', 'independent', 'assisted', 'errors', 'guided'] as const) {
      if (!Number.isSafeInteger(old[field]) || old[field] < 0) throw Error('Compteur invalide');
      stats[field] = old[field];
    }
  }
  stats.attempts++;
  if (activity.type === 'reading') stats.guided++;
  else if (result === 'error') stats.errors++;
  else stats[result]++;
  return stats;
}
