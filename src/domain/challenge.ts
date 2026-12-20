import {
  createReadingSession, activityToExercise, createContentRepository, createContentService, getCompleteWordChallenges,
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
    c.targetType === 'word' && eligible(c.introducedInWeek) && c.slots.length && c.activityType !== 'spell');

  function spell(word: Word): Puzzle | undefined {
    // Ne jamais transformer un bloc littéral ou muet en lettre à trouver.
    if (primaryConstruction(word)?.segments.some(b => b.silent || 'literal' in b)) return;
    const base = newSpellActivity(program, word, activeWeek, 'spell:' + word.id);
    if (base.missingPositions.length < 2) return;
    const distractorUnitIds: string[] = [];
    for (const letter of shuffle(service.getAvailableLetters(), random)) {
      const candidate = { ...base, distractorUnitIds: [...distractorUnitIds, letter.id] };
      if (!validateSpellActivity({ ...program, activities: [candidate] }, candidate, activeWeek).length) {
        distractorUnitIds.push(letter.id);
        if (distractorUnitIds.length === education.spellingDistractors) break;
      }
    }
    const activity = { ...base, distractorUnitIds };
    const ordered = { ...activity, tileOrder: shuffle(spellTiles(activity), random) };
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

  function pick(mode: Mode): Puzzle | undefined {
    if (mode === 'complete') {
      const picked = completions[Math.floor(random() * completions.length)];
      return picked && complete(picked);
    }
    for (const word of shuffle(words, random)) {
      const puzzle = spell(word);
      if (puzzle) return puzzle;
    }
  }

  return Object.assign(pick, {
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
