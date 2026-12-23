import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDifficultyData, recordStars } from '../src/game/difficultySave';

test('old v1 save keeps its stars as Normal', () => {
  const data = loadDifficultyData({ bestStars: { bedroom: 3 } });
  assert.equal(data.difficulty, 'normal');
  assert.deepEqual(data.starsByDifficulty.normal, { bedroom: 3 });
  assert.deepEqual(data.starsByDifficulty.expert, {});
});
test('legacy stars merge with partial new Normal records; new values win', () => {
  const data = loadDifficultyData({
    bestStars: { bedroom: 2, living: 3 },
    starsByDifficulty: { normal: { bedroom: 1, garden: 2 } },
  });
  assert.deepEqual(data.starsByDifficulty.normal, { bedroom: 1, living: 3, garden: 2 });
});
test('records stay separate and never go down', () => {
  let all = loadDifficultyData({}).starsByDifficulty;
  all = recordStars(all, 'hard', 'bedroom', 3);
  all = recordStars(all, 'hard', 'bedroom', 1);
  const again = loadDifficultyData({ difficulty: 'hard', starsByDifficulty: all });
  assert.equal(again.difficulty, 'hard');
  assert.equal(again.starsByDifficulty.hard.bedroom, 3);
  assert.deepEqual(again.starsByDifficulty.normal, {});
});
