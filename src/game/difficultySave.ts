import type { Difficulty, StarsByDifficulty } from './store';

const LEVELS_OF_DIFFICULTY: Difficulty[] = ['easy', 'normal', 'hard', 'expert'];

/** Reads difficulty data from a v1 save. Legacy overall stars are retained as Normal. */
export function loadDifficultyData(saved: {
  difficulty?: unknown;
  starsByDifficulty?: Partial<Record<Difficulty, Record<string, number>>>;
  bestStars?: Record<string, number>;
}): { difficulty: Difficulty; starsByDifficulty: StarsByDifficulty } {
  const by = saved.starsByDifficulty;
  return {
    difficulty: LEVELS_OF_DIFFICULTY.find((d) => d === saved.difficulty) ?? 'normal',
    starsByDifficulty: {
      easy: { ...(by?.easy ?? {}) },
      normal: { ...(saved.bestStars ?? {}), ...(by?.normal ?? {}) },
      hard: { ...(by?.hard ?? {}) },
      expert: { ...(by?.expert ?? {}) },
    },
  };
}

export function recordStars(all: StarsByDifficulty, difficulty: Difficulty, levelId: string, stars: number): StarsByDifficulty {
  return {
    ...all,
    [difficulty]: { ...all[difficulty], [levelId]: Math.max(all[difficulty][levelId] ?? 0, stars) },
  };
}
