import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPath, isFree, type Point } from '../src/game/pathfinding';
import { LEVELS } from '../src/game/levels';

const R = 0.48;
function assertClear(start: Point, path: Point[], boxes: {minX:number;maxX:number;minZ:number;maxZ:number}[]) {
  let a = start;
  for (const b of path) {
    for (let t = 0; t <= 1; t += 0.02) {
      assert.ok(isFree(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, R - 0.01, boxes));
    }
    a = b;
  }
}
const wall = [{ minX: -0.5, maxX: 0.5, minZ: -5, maxZ: 3 }];

test('routes around a wall', () => {
  const path = findPath([-3, 0], [3, 0], 6, R, wall);
  assertClear([-3, 0], path, wall);
  assert.deepEqual(path.at(-1), [3, 0]);
  assert.ok(path.length > 1);
});
test('blocked goal ends at the closest reachable point', () => {
  const path = findPath([-3, 0], [0, 0], 6, R, wall);
  assertClear([-3, 0], path, wall);
  assert.ok(Math.hypot(path.at(-1)![0], path.at(-1)![1]) < 1.3);
});
test('narrow corridor remains traversable when clearance is sufficient', () => {
  const corridor = [
    {minX:-0.5,maxX:0.5,minZ:-5,maxZ:-0.55},
    {minX:-0.5,maxX:0.5,minZ:0.55,maxZ:5},
  ];
  const path = findPath([-2,0],[2,0],6,R,corridor);
  assert.deepEqual(path.at(-1),[2,0]);
  assertClear([-2,0],path,corridor);
});
test('goal near room boundary is reachable', () => {
  const path = findPath([0,0],[5.4,0],6,R,[]);
  assert.deepEqual(path.at(-1),[5.4,0]);
});
test('unreachable goal returns a valid closest point without looping', () => {
  const enclosure = [
    {minX:-1,maxX:1,minZ:-1,maxZ:1},
  ];
  const path = findPath([-3,0],[0,0],5,R,enclosure);
  assert.ok(path.length > 0);
  assertClear([-3,0],path,enclosure);
});
test('start inside a collider still produces a finite exit path', () => {
  const box = [{minX:-1,maxX:1,minZ:-1,maxZ:1}];
  const path = findPath([0,0],[3,0],5,R,box);
  assert.ok(path.length > 0);
  assert.ok(path.every(([x,z]) => Number.isFinite(x) && Number.isFinite(z)));
  assert.deepEqual(path.at(-1),[3,0]);
  assert.deepEqual(path.at(-1),[3,0]);
});
test('empty unobstructed path reaches the target', () => {
  const path = findPath([-2,-2],[2,2],6,R,[]);
  assert.deepEqual(path.at(-1),[2,2]);
});

test('all configured level items have a reachable pickup position', () => {
  const failures: string[] = [];
  for (const level of LEVELS) {
    for (const item of level.items) {
      const spawn = item.owner === 'zain' ? level.spawnZain : level.spawnYasser;
      const target: Point = [item.position[0], item.position[2]];
      const path = findPath([spawn[0], spawn[1]], target, level.halfSize, R, level.colliders);
      const end = path.at(-1) ?? spawn;
      if (Math.hypot(end[0] - target[0], end[1] - target[1]) > 1.45) failures.push(`${level.id}:${item.id}`);
    }
  }
  assert.deepEqual(failures, []);
});
