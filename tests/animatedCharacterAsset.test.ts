import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { loadAnimatedCharacterAsset } from '../src/game/models/animatedCharacterAsset';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const makeGltf = (height = 2) => {
  const scene = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, height, 0.5), material);
  mesh.position.y = height / 2;
  scene.add(mesh);

  const clip = new THREE.AnimationClip('Walk', 1, [
    new THREE.NumberKeyframeTrack('.position[x]', [0, 1], [0, 1]),
  ]);
  return { scene, animations: [clip] };
};

const loaderFor = (gltf: ReturnType<typeof makeGltf>) => ({
  loadAsync: async () => gltf,
}) as unknown as GLTFLoader;

test('normalizes an imported character to target height and grounds its feet', async () => {
  const gltf = makeGltf(2);
  const asset = await loadAnimatedCharacterAsset('/characters/test.glb', { height: 1.6 }, loaderFor(gltf));
  asset.scene.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(asset.scene);
  const size = new THREE.Vector3();
  bounds.getSize(size);
  assert.ok(Math.abs(size.y - 1.6) < 1e-5, `expected 1.6m height, got ${size.y}`);
  assert.ok(Math.abs(bounds.min.y) < 1e-5, `expected feet at y=0, got ${bounds.min.y}`);
  assert.equal(gltf.scene.children[0].castShadow, true);
  assert.equal(gltf.scene.children[0].receiveShadow, true);
  asset.dispose();
});

test('registers named clips case-insensitively and plays them', async () => {
  const asset = await loadAnimatedCharacterAsset(
    '/characters/test.glb',
    { height: 1.6 },
    loaderFor(makeGltf()),
  );

  assert.equal(asset.actions.has('walk'), true);
  assert.equal(asset.play('WALK'), true);
  assert.equal(asset.play('missing'), false);
  asset.update(0.05);
  asset.update(1); // large frame gaps are clamped by the runtime adapter
  asset.dispose();
});

test('rejects invalid target heights before loading an asset', async () => {
  let called = false;
  const loader = {
    loadAsync: async () => {
      called = true;
      return makeGltf();
    },
  } as unknown as GLTFLoader;

  await assert.rejects(
    loadAnimatedCharacterAsset('/characters/test.glb', { height: 0 }, loader),
    /positive finite number/,
  );
  assert.equal(called, false);
});

test('rejects non-finite import options before loading an asset', async () => {
  let called = false;
  const loader = {
    loadAsync: async () => {
      called = true;
      return makeGltf();
    },
  } as unknown as GLTFLoader;

  await assert.rejects(
    loadAnimatedCharacterAsset('/characters/test.glb', { height: 1.5, yaw: Number.NaN }, loader),
    /yaw must be finite/,
  );
  await assert.rejects(
    loadAnimatedCharacterAsset('/characters/test.glb', { height: 1.5, roughness: Number.POSITIVE_INFINITY }, loader),
    /roughness must be finite/,
  );
  assert.equal(called, false);
});

test('releases resources when a loaded model has invalid bounds', async () => {
  const scene = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 0, 1);
  const material = new THREE.MeshStandardMaterial();
  const texture = new THREE.Texture();
  material.map = texture;
  scene.add(new THREE.Mesh(geometry, material));
  let geometryDisposals = 0;
  let materialDisposals = 0;
  let textureDisposals = 0;
  geometry.addEventListener('dispose', () => geometryDisposals++);
  material.addEventListener('dispose', () => materialDisposals++);
  texture.addEventListener('dispose', () => textureDisposals++);

  await assert.rejects(
    loadAnimatedCharacterAsset('/characters/flat.glb', { height: 1.5 }, loaderFor({ scene, animations: [] })),
    /invalid bounds/,
  );

  assert.equal(geometryDisposals, 1);
  assert.equal(materialDisposals, 1);
  assert.equal(textureDisposals, 1);
});

test('disposal releases owned GPU resources once and disables later updates', async () => {
  const gltf = makeGltf();
  const mesh = gltf.scene.children[0] as THREE.Mesh;
  const texture = new THREE.Texture();
  (mesh.material as THREE.MeshStandardMaterial).map = texture;
  const geometry = mesh.geometry;
  const material = mesh.material as THREE.MeshStandardMaterial;
  let geometryDisposals = 0;
  let materialDisposals = 0;
  let textureDisposals = 0;
  geometry.addEventListener('dispose', () => geometryDisposals++);
  material.addEventListener('dispose', () => materialDisposals++);
  texture.addEventListener('dispose', () => textureDisposals++);

  const asset = await loadAnimatedCharacterAsset(
    '/characters/test.glb',
    { height: 1.6 },
    loaderFor(gltf),
  );
  asset.dispose();
  asset.dispose();
  asset.update(0.1);

  assert.equal(geometryDisposals, 1);
  assert.equal(materialDisposals, 1);
  assert.equal(textureDisposals, 1);
  assert.equal(asset.play('walk'), false);
  assert.equal(asset.actions.size, 0);
});
