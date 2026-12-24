import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import * as THREE from 'three';
import { LEVELS } from '../src/game/levels';
import { buildBedroomFurniture } from '../src/game/models/bedroom';

before(() => {
  // Minimal canvas: enough for the procedural maps to be generated without a browser.
  const context = {
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => undefined,
  };
  Object.assign(globalThis, {
    document: { createElement: () => ({ width: 0, height: 0, getContext: () => context }) },
  });
});

const build = (overrides = {}) => {
  const group = buildBedroomFurniture({
    maxAniso: 4,
    beddingAccent: '#fde68a',
    deskFlipped: false,
    hasGamingChair: false,
    ...overrides,
  });
  group.updateMatrixWorld(true);
  return group;
};

const boundsOf = (root: THREE.Object3D, name: string) => {
  const object = root.getObjectByName(name);
  assert.ok(object, `${name} is missing`);
  return new THREE.Box3().setFromObject(object);
};

test('every piece of bedroom furniture stays inside its level collider', () => {
  const room = build();
  const colliders = LEVELS.find((level) => level.id === 'bedroom')!.colliders;
  ['bunk-bed', 'nightstand', 'wardrobe', 'desk', 'bookshelf'].forEach((name, i) => {
    const box = boundsOf(room, name);
    const collider = colliders[i];
    assert.ok(box.min.x >= collider.minX, `${name} minX ${box.min.x}`);
    assert.ok(box.max.x <= collider.maxX, `${name} maxX ${box.max.x}`);
    assert.ok(box.min.z >= collider.minZ, `${name} minZ ${box.min.z}`);
    assert.ok(box.max.z <= collider.maxZ, `${name} maxZ ${box.max.z}`);
    assert.ok(box.min.y >= -0.02, `${name} sinks below the floor: ${box.min.y}`);
  });
});

test('blue bedding is on the lower bunk and red bedding on the upper bunk', () => {
  const bed = build().getObjectByName('bunk-bed')!;
  const quilts = bed.children
    .filter((child): child is THREE.Mesh => child instanceof THREE.Mesh)
    .filter((mesh) => (mesh.material as THREE.Material).side === THREE.DoubleSide)
    .map((mesh) => ({
      color: (mesh.material as THREE.MeshStandardMaterial).color,
      y: new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3()).y,
    }))
    .sort((a, b) => a.y - b.y);
  assert.equal(quilts.length, 2);
  assert.ok(quilts[0].color.b > quilts[0].color.r, 'lower bunk should be blue');
  assert.ok(quilts[1].color.r > quilts[1].color.b, 'upper bunk should be red');
});

test('bunk quilts include a single lightweight stitched-detail layer', () => {
  const bed = build().getObjectByName('bunk-bed')!;
  const stitching = bed.getObjectByName('bunk-quilt-stitching');
  assert.ok(stitching instanceof THREE.LineSegments);
  const positions = (stitching as THREE.LineSegments).geometry.getAttribute('position');
  assert.ok(positions.count >= 100);
  for (let i = 0; i < positions.count; i++) {
    assert.ok(Number.isFinite(positions.getX(i)));
    assert.ok(Number.isFinite(positions.getY(i)));
    assert.ok(Number.isFinite(positions.getZ(i)));
  }
});

test('bedding uses physical cloth materials with a restrained fibre sheen', () => {
  const bed = build().getObjectByName('bunk-bed')!;
  const quilts = bed.children.filter(
    (child): child is THREE.Mesh =>
      child instanceof THREE.Mesh &&
      child.material instanceof THREE.MeshPhysicalMaterial &&
      child.material.side === THREE.DoubleSide,
  );
  assert.equal(quilts.length, 2);
  quilts.forEach((mesh) => {
    const material = mesh.material as THREE.MeshPhysicalMaterial;
    assert.ok(material.sheen >= 0.2, 'quilt should retain a subtle fabric sheen');
    assert.ok(material.roughness >= 0.9, 'quilt should remain matte at broad angles');
  });
});

test('merged furniture stays within the draw-call and triangle budget', () => {
  let meshes = 0;
  let triangles = 0;
  build().traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    meshes++;
    triangles += child.geometry.getAttribute('position').count / 3;
  });
  console.log(`bedroom furniture: ${meshes} draw calls, ${Math.round(triangles)} triangles`);
  assert.ok(meshes <= 60, `${meshes} draw calls`);
  assert.ok(triangles <= 120_000, `${triangles} triangles`);
});

test('flipping the desk swaps the desk and bookshelf walls', () => {
  const flipped = build({ deskFlipped: true });
  assert.ok(boundsOf(flipped, 'desk').max.x < 0);
  assert.ok(boundsOf(flipped, 'bookshelf').min.x > 0);
});
