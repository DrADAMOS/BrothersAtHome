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

function disposeCharacterResources(scene: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();

  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (Array.isArray(mesh.material)) mesh.material.forEach((material) => materials.add(material));
    else if (mesh.material) materials.add(mesh.material);

    const skinned = object as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.skeleton) skeletons.add(skinned.skeleton);
  });

  const collectTextures = (value: unknown, seen = new Set<object>()): void => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if ((value as THREE.Texture).isTexture) {
      textures.add(value as THREE.Texture);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry) => collectTextures(entry, seen));
      return;
    }
    // Material uniforms and extension metadata can contain nested texture arrays.
    Object.values(value).forEach((entry) => collectTextures(entry, seen));
  };

  materials.forEach((material) => {
    Object.values(material).forEach((value) => collectTextures(value));
    material.dispose();
  });
  geometries.forEach((geometry) => geometry.dispose());
  textures.forEach((texture) => texture.dispose());
  skeletons.forEach((skeleton) => skeleton.dispose());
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
  if (options.yaw !== undefined && !Number.isFinite(options.yaw)) {
    throw new Error(`Character yaw must be finite: ${options.yaw}`);
  }
  if (options.roughness !== undefined && !Number.isFinite(options.roughness)) {
    throw new Error(`Character roughness must be finite: ${options.roughness}`);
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
    // A malformed GLB has already allocated GPU-side resources during loading.
    // Release them before rejecting so repeated bad loads cannot leak memory.
    disposeCharacterResources(scene);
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
  let disposed = false;
  const play = (name: string, fadeSeconds = 0.18): boolean => {
    if (disposed) return false;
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
    update: (deltaSeconds) => {
      if (!disposed) mixer.update(Math.max(0, Math.min(deltaSeconds, 0.1)));
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      // GLTF resources are owned by this loaded asset; shared references are
      // collected and released once, including nested extension/uniform textures.
      disposeCharacterResources(scene);
      actions.clear();
    },
  };
}
