import {
  interactiveMath, type MathFamily, createReadingSession, activityToExercise, createContentRepository, createContentService, getCompleteWordChallenges,
  newSpellActivity, parseSchoolProgram, primaryConstruction, spellTiles, validateSpellActivity,
  type CompletionBoard, type ContentChallenge, type Word,
} from '@j-gagne/milo-learning-engine';

import { education } from '../content/education';

export type Mode = 'complete' | 'spell';
export interface Puzzle extends CompletionBoard {
  contentId: string;
  word: string;
  spoken: string;
  emoji: string;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function schoolCatalog(payload: unknown, random = Math.random) {
  const program = parseSchoolProgram(payload);
  const service = createContentService(createContentRepository(program));
  if (service.validate().some(issue => issue.severity === 'error')) throw new Error('Programme scolaire invalide');
  const { activeWeek, exerciseScope } = service;
  const eligible = (week: number) => exerciseScope.mode === 'all' || exerciseScope.selectedWeeks.includes(week);
  const words = service.getAvailableWords().filter(w => eligible(w.introducedInWeek));
  const completions = getCompleteWordChallenges(service).challenges.filter(c =>
    eligible(c.introducedInWeek) && c.slots.length);
  const weeks = program.weeks.map(w => w.number).filter(w => w <= activeWeek && eligible(w)).sort((a,b) => b-a);
  const pools = [weeks.slice(0,3), weeks.slice(3,6), weeks.slice(6)].map((group,i) => ({
    weight: [70,20,10][i]!,
    boards: completions.filter(c => group.includes(c.introducedInWeek)),
    words: words.filter(w => group.includes(w.introducedInWeek)),
  }));

  function spell(word: Word, rng = random): Puzzle | undefined {
    // Ne jamais transformer un bloc littéral ou muet en lettre à trouver.
    if (primaryConstruction(word)?.segments.some(b => b.silent || 'literal' in b)) return;
    const base = newSpellActivity(program, word, activeWeek, 'spell:' + word.id);
    if (base.missingPositions.length < 2) return;
    const distractorUnitIds: string[] = [];
    for (const letter of shuffle(service.getAvailableLetters(), rng)) {
      const candidate = { ...base, distractorUnitIds: [...distractorUnitIds, letter.id] };
      if (!validateSpellActivity({ ...program, activities: [candidate] }, candidate, activeWeek).length) {
        distractorUnitIds.push(letter.id);
        if (distractorUnitIds.length === education.spellingDistractors) break;
      }
    }
    const activity = { ...base, distractorUnitIds };
    const ordered = { ...activity, tileOrder: shuffle(spellTiles(activity), rng) };
    const snapshot = createContentService(createContentRepository({ ...program, activities: [ordered] }), activeWeek, exerciseScope);
    const { exercise } = activityToExercise(snapshot, ordered);
    if (!exercise) return;
    const asset = word.imageAsset;
    return { ...exercise, contentId: word.id, word: word.display, spoken: word.audioText || word.display,
      emoji: asset && 'emoji' in asset ? asset.emoji : '' };
  }

  function complete(c: ContentChallenge): Puzzle {
    const whole = c.audioText || c.word;
    return { ...c, contentId: c.wordId, spoken: c.firstSegmentAudio ? c.firstSegmentAudio + ', comme dans ' + whole : whole,
      emoji: c.image.emoji };
  }

  function draw(rng: () => number, recent: string[], requested?: Mode) {
    const options = pools.filter(p => p.boards.some(c => !requested || (c.activityType === 'spell') === (requested === 'spell')) ||
      (requested !== 'complete' && p.words.length));
    let roll = rng() * options.reduce((n,p) => n + p.weight, 0);
    const first = options.find(p => (roll -= p.weight) < 0);
    if (!first) return;
    const modes: Mode[] = requested ? [requested] : rng() < 0.5 ? ['complete','spell'] : ['spell','complete'];
    // Même tranche pour les deux modes. Assouplir la mémoire seulement si nécessaire.
    for (const pool of [first, ...options.filter(p => p !== first)]) {
      for (const avoid of recent.length ? [recent, []] : [[]]) {
        for (const mode of modes) {
          const boards = pool.boards.filter(c => !avoid.includes(c.wordId) && (c.activityType === 'spell') === (mode === 'spell'));
          const harder = boards.filter(c => c.slots.length > 1 || c.segments.length >= 3);
          const choices = harder.length && rng() >= 0.3 ? harder : boards;
          const c = choices[Math.floor(rng() * choices.length)];
          if (c) return { mode, puzzle: complete(c) };
          if (mode !== 'spell') continue;
          for (const word of shuffle(pool.words, rng)) {
            if (avoid.includes(word.id)) continue;
            const puzzle = spell(word, rng);
            if (puzzle) return { mode, puzzle };
          }
        }
      }
    }
  }

  let recent: string[] = [];
  function pick(mode: Mode) {
    const puzzle = draw(random, recent, mode)?.puzzle;
    if (puzzle) recent = [puzzle.contentId, ...recent].slice(0, 5);
    return puzzle;
  }

  return Object.assign(pick, {
    math(seed: number, avoid = '', family?: MathFamily) {
      const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      return interactiveMath(service, education.mathLimits, rng, family, avoid);
    },
    question(seed: number, avoid: string) {
      // Un même tirage reconstruit aussi l’ordre des tuiles après rechargement.
      const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      return draw(rng, avoid.split('|'));
    },
    reading() {
      const spoken = new Map(program.units.map(u => [u.id, u]));
      return { pages: createReadingSession(service, { questionCount: education.pages }, random).exercises,
        pronounce(id: string, text: string) {
          const unit = spoken.get(id);
          return unit && unit.display.replace(/[.!?…]+$/u, '') === text && unit.audioText ? unit.audioText : text;
        } };
    },
  });
}

export type Reading = ReturnType<ReturnType<typeof schoolCatalog>['reading']>;
