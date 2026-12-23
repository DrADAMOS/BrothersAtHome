import type { RectCollider } from './levels';

export type Point = [number, number];
const CELL = 0.25;

export function isFree(x: number, z: number, radius: number, boxes: RectCollider[]): boolean {
  const radiusSq = radius * radius - 1e-9;
  // A* calls this for every candidate grid cell. Avoid creating an Array.every
  // callback on this hot path; return as soon as one collider blocks the point.
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    const closestX = Math.max(box.minX, Math.min(x, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < radiusSq) return false;
  }
  return true;
}

function lineFree(a: Point, b: Point, radius: number, boxes: RectCollider[], allowInitialOverlap = false): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1));
  let hasExited = !allowInitialOverlap || isFree(a[0], a[1], radius, boxes);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const free = isFree(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, radius, boxes);
    if (!free && hasExited) return false;
    if (free) hasExited = true;
  }
  return hasExited;
}

interface HeapNode { id: number; priority: number }
class MinHeap {
  private values: HeapNode[] = [];
  get size() { return this.values.length; }
  push(node: HeapNode) {
    const a = this.values;
    a.push(node);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].priority <= node.priority) break;
      a[i] = a[p]; i = p;
    }
    a[i] = node;
  }
  pop(): HeapNode | undefined {
    const a = this.values;
    if (!a.length) return undefined;
    const root = a[0];
    const last = a.pop()!;
    if (a.length) {
      let i = 0;
      while (true) {
        const left = i * 2 + 1, right = left + 1;
        if (left >= a.length) break;
        let child = left;
        if (right < a.length && a[right].priority < a[left].priority) child = right;
        if (a[child].priority >= last.priority) break;
        a[i] = a[child]; i = child;
      }
      a[i] = last;
    }
    return root;
  }
}

/** Grid A*. Returns the closest reachable point if the exact goal is blocked. */
export function findPath(start: Point, goal: Point, halfSize: number, radius: number, boxes: RectCollider[]): Point[] {
  const size = Math.floor((halfSize * 2) / CELL) + 1;
  const coord = (i: number) => -halfSize + i * CELL;
  const index = (v: number) => Math.max(0, Math.min(size - 1, Math.round((v + halfSize) / CELL)));
  const point = (id: number): Point => [coord(id % size), coord(Math.floor(id / size))];
  // Avoid allocating temporary point tuples for every A* heuristic evaluation.
  const heuristic = (id: number) =>
    Math.hypot(coord(id % size) - goal[0], coord(Math.floor(id / size)) - goal[1]);
  const free = (cx: number, cz: number) =>
    cx >= 0 && cz >= 0 && cx < size && cz < size && isFree(coord(cx), coord(cz), radius, boxes);

  const sx = index(start[0]), sz = index(start[1]);
  let first = sz * size + sx;
  if (!free(sx, sz)) {
    let nearest = Infinity;
    let nearestId = -1;
    for (let cz = 0; cz < size; cz++) for (let cx = 0; cx < size; cx++) {
      if (!free(cx, cz)) continue;
      const x = coord(cx) - start[0], z = coord(cz) - start[1];
      const d = x * x + z * z;
      if (d < nearest) { nearest = d; nearestId = cz * size + cx; }
    }
    if (nearestId < 0) return [];
    first = nearestId;
  }
  // The navigation grid is dense and bounded, so typed arrays are faster and
  // allocate less garbage than per-search Map/Set nodes.
  const total = size * size;
  const cost = new Float64Array(total);
  cost.fill(Infinity);
  cost[first] = 0;
  const parent = new Int32Array(total);
  parent.fill(-1);
  const closed = new Uint8Array(total);
  const open = new MinHeap();
  open.push({ id: first, priority: heuristic(first) });
  let best = first;
  let bestDistance = heuristic(first);

  while (open.size) {
    const current = open.pop()!;
    const id = current.id;
    if (closed[id]) continue;
    closed[id] = 1;
    const distance = heuristic(id);
    if (distance < bestDistance) { best = id; bestDistance = distance; }
    if (distance <= CELL) { best = id; break; }
    const cx = id % size, cz = Math.floor(id / size);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (!free(nx, nz)) continue;
      if (dx && dz && (!free(cx + dx, cz) || !free(cx, cz + dz))) continue;
      const next = nz * size + nx;
      if (closed[next]) continue;
      const nextCost = cost[id] + Math.hypot(dx, dz) * CELL;
      if (nextCost >= cost[next]) continue;
      cost[next] = nextCost;
      parent[next] = id;
      open.push({ id: next, priority: nextCost + heuristic(next) });
    }
  }

  const raw: Point[] = [];
  for (let id = best; id >= 0; id = parent[id]) raw.unshift(point(id));
  raw.unshift(start);
  if (isFree(goal[0], goal[1], radius, boxes) && lineFree(raw[raw.length - 1], goal, radius, boxes)) raw.push(goal);

  const path: Point[] = [];
  for (let i = 0; i < raw.length - 1;) {
    let j = raw.length - 1;
    while (j > i + 1 && !lineFree(raw[i], raw[j], radius, boxes, i === 0)) j--;
    path.push(raw[j]);
    i = j;
  }
  return path;
}
