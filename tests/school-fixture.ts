export const school = {
  schemaVersion: 1, programId: 'milo-school-program', contentRevision: 'fixture',
  defaults: { activeWeek: 1, exerciseScope: { mode: 'all', selectedWeeks: [] } },
  weeks: [{
    number: 1, label: 'Test', letters: ['l', 'a', 'm', 'i', 'o'], toolWords: [], sentences: [],
    syllables: ['la', { id: 'syllable-ma', display: 'ma', audioText: 'mâ' }, 'mi', 'mo'],
    words: [{ id: 'word-lama', display: 'lama', audioText: 'lama',
      imageAsset: { emoji: '🦙', label: 'Lama' },
      segmentations: [{ id: 'base', segments: [{ unitId: 'syllable-la' }, { unitId: 'syllable-ma' }] }],
      completeWord: [{ id: 'base', segmentationId: 'base', missingSegmentIndex: 1,
        distractorUnitIds: ['syllable-mi', 'syllable-mo'], answerPosition: 1 }],
    }],
  }],
};
