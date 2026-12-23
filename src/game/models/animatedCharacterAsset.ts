import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export interface AnimatedCharacterAsset {
  scene: THREE.Group;
  mixer: THREE.AnimationMixer;
  clips: THREE.AnimationClip[];
  actions: Map<string, THREE.AnimationAction>;
  play: (name: string, fadeSeconds?: number) => boolean;
  update: (deltaSeconds: number) => void;
  dispose: () => void;
}

export interface CharacterAssetOptions {
  /** Target height in the game's world units. */
  height: number;
  /** Optional yaw correction in radians for assets authored facing another axis. */
  yaw?: number;
  /** Keep imported material roughness/metalness unless explicitly overridden. */
  roughness?: number;
}

/**
 * Loads a self-contained GLB/GLTF character without coupling it to game state.
 * The caller owns attachment to the scene and decides when the procedural
 * fallback can safely be hidden.
 */
export async function loadAnimatedCharacterAsset(
  url: string,
  options: CharacterAssetOptions,
  loader = new GLTFLoader(),
): Promise<AnimatedCharacterAsset> {
  if (!Number.isFinite(options.height) || options.height <= 0) {
    throw new Error(`Character target height must be a positive finite number: ${options.height}`);
  }

  const gltf: GLTF = await loader.loadAsync(url);
  const scene = gltf.scene;
  scene.name = scene.name || 'imported-character';

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.frustumCulled = true;

    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (options.roughness !== undefined && 'roughness' in material) {
        material.roughness = THREE.MathUtils.clamp(options.roughness, 0, 1);
      }
      material.needsUpdate = true;
    }
  });

  const bounds = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  bounds.getSize(size);
  if (!Number.isFinite(size.y) || size.y <= 0) {
    throw new Error(`Character asset has invalid bounds: ${url}`);
  }

  const scale = options.height / size.y;
  scene.scale.multiplyScalar(scale);
  scene.rotation.y = options.yaw ?? 0;

  // Recompute after scale/rotation so the visual feet sit on the game's floor.
  const scaledBounds = new THREE.Box3().setFromObject(scene);
  scene.position.y -= scaledBounds.min.y;

  const mixer = new THREE.AnimationMixer(scene);
  const actions = new Map<string, THREE.AnimationAction>();
  for (const clip of gltf.animations) {
    const key = clip.name.trim().toLowerCase();
    if (!key || actions.has(key)) continue;
    actions.set(key, mixer.clipAction(clip));
  }

  let activeAction: THREE.AnimationAction | undefined;
  const play = (name: string, fadeSeconds = 0.18): boolean => {
    const next = actions.get(name.trim().toLowerCase());
    if (!next) return false;
    if (activeAction === next) return true;
    next.reset().play();
    if (activeAction) activeAction.crossFadeTo(next, Math.max(0, fadeSeconds), false);
    activeAction = next;
    return true;
  };

  return {
    scene,
    mixer,
    clips: gltf.animations,
    actions,
    play,
    update: (deltaSeconds) => mixer.update(Math.max(0, Math.min(deltaSeconds, 0.1))),
    dispose: () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    },
  };
}
