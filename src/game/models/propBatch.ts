import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Axis = 'x' | 'y' | 'z';
type Vec3 = [number, number, number];

/** World units covered by one texture tile. */
const TILE = 2;

/**
 * Box-projects UVs at world scale so texture density stays constant and
 * wood grain (the U direction) follows the length of each part.
 */
export function projectUVs(
  geometry: THREE.BufferGeometry,
  grain: Axis,
  offset = 0,
  tile = TILE,
): void {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  const axes: Axis[] = ['x', 'y', 'z'];
  const read = (attribute: typeof position, axis: Axis, i: number) =>
    axis === 'x' ? attribute.getX(i) : axis === 'y' ? attribute.getY(i) : attribute.getZ(i);

  for (let i = 0; i < position.count; i++) {
    let facing: Axis = 'x';
    for (const axis of axes) {
      if (Math.abs(read(normal, axis, i)) > Math.abs(read(normal, facing, i))) facing = axis;
    }
    const inPlane = axes.filter((axis) => axis !== facing);
    const uAxis = inPlane.includes(grain) ? grain : inPlane[0];
    const vAxis = inPlane[0] === uAxis ? inPlane[1] : inPlane[0];
    uv[i * 2] = read(position, uAxis, i) / tile + offset;
    uv[i * 2 + 1] = read(position, vAxis, i) / tile + offset * 1.7;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/**
 * Collects static parts and emits one mesh per material, so detailed furniture
 * costs a handful of draw calls instead of one per screw.
 */
export class PropBatch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private count = 0;

  add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: Vec3,
    rotation: Vec3 = [0, 0, 0],
  ): this {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    flat.applyMatrix4(
      new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(...rotation))
        .setPosition(...position),
    );
    const list = this.parts.get(material);
    if (list) list.push(flat);
    else this.parts.set(material, [flat]);
    this.count++;
    return this;
  }

  /** Rounded box centred on `position`. */
  box(
    size: Vec3,
    position: Vec3,
    material: THREE.Material,
    options: { radius?: number; grain?: Axis; rotation?: Vec3 } = {},
  ): this {
    const [w, h, d] = size;
    const longest: Axis = w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z';
    const radius = Math.min(options.radius ?? 0.03, Math.min(w, h, d) * 0.45);
    const geometry = new RoundedBoxGeometry(w, h, d, 2, radius);
    // A different offset per part keeps neighbouring boards from matching.
    projectUVs(geometry, options.grain ?? longest, (this.count * 0.37) % 1);
    return this.add(geometry, material, position, options.rotation);
  }

  /** Cylinder standing along Y unless rotated. */
  cylinder(
    radiusTop: number,
    radiusBottom: number,
    height: number,
    position: Vec3,
    material: THREE.Material,
    rotation?: Vec3,
    segments = 14,
  ): this {
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
    projectUVs(geometry, 'y', (this.count * 0.37) % 1);
    return this.add(geometry, material, position, rotation);
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [material, geometries] of this.parts) {
      const merged = mergeGeometries(geometries, false);
      if (!merged) throw new Error('PropBatch: incompatible geometry attributes');
      geometries.forEach((geometry) => geometry.dispose());
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}
