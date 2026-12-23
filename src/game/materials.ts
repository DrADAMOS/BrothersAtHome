import * as THREE from 'three';

/**
 * Shared PBR surface library.
 *
 * Maps are generated once and cached for the session. They are neutral (greyscale)
 * so `material.color` sets the tone and every wood or fabric can reuse one set.
 * Disposing a cached texture only frees its GPU copy; three.js uploads it again
 * the next time it is used, so rooms can dispose their materials normally.
 */
export interface SurfaceMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

type SurfaceKind = 'wood' | 'weave' | 'quilt' | 'brushed';

interface Texel {
  tone: number;
  height: number;
  rough: number;
}

const TAU = Math.PI * 2;
const cache = new Map<SurfaceKind, SurfaceMaps>();

function hash(x: number, y: number): number {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Value noise that tiles over the unit square; fx and fy must be integers. */
function tileNoise(u: number, v: number, fx: number, fy: number): number {
  const x = u * fx;
  const y = v * fy;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const xa = x0 % fx;
  const xb = (x0 + 1) % fx;
  const ya = y0 % fy;
  const yb = (y0 + 1) % fy;
  const top = hash(xa, ya) * (1 - sx) + hash(xb, ya) * sx;
  const bottom = hash(xa, yb) * (1 - sx) + hash(xb, yb) * sx;
  return top * (1 - sy) + bottom * sy;
}

const KNOTS: Array<[number, number, number]> = [
  [0.22, 0.31, 0.035],
  [0.71, 0.78, 0.028],
];

/** Grain runs along U. */
function woodTexel(u: number, v: number): Texel {
  let phase = v * 9 + tileNoise(u, v, 2, 4) * 1.7;
  let knot = 0;
  for (const [ku, kv, radius] of KNOTS) {
    const du = Math.abs(u - ku);
    const dv = Math.abs(v - kv);
    const wrappedU = Math.min(du, 1 - du) * 0.55;
    const wrappedV = Math.min(dv, 1 - dv);
    const falloff = Math.exp(-(wrappedU * wrappedU + wrappedV * wrappedV) / (radius * radius));
    phase += falloff * 1.5;
    knot = Math.max(knot, falloff);
  }
  const ring = 0.5 + 0.5 * Math.sin(phase * TAU);
  const fibre = tileNoise(u, v, 8, 160);
  const pore = tileNoise(u, v, 24, 220) > 0.82 ? 1 : 0;
  const broad = tileNoise(u, v, 3, 7);
  return {
    tone: 0.8 + ring * 0.07 + fibre * 0.08 + broad * 0.07 - pore * 0.08 - knot * 0.28,
    height: 0.5 + ring * 0.12 + fibre * 0.22 - pore * 0.25 - knot * 0.12,
    rough: 0.66 + fibre * 0.16 - ring * 0.07 + pore * 0.12,
  };
}

function weaveTexel(u: number, v: number): Texel {
  const threads = 48;
  const x = u * threads;
  const y = v * threads;
  const over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
  const warp = Math.sin((x % 1) * Math.PI);
  const weft = Math.sin((y % 1) * Math.PI);
  const height = over ? warp * (0.65 + weft * 0.35) : weft * (0.5 + warp * 0.35);
  const slub = tileNoise(u, v, 12, 12);
  return { tone: 0.84 + height * 0.1 + slub * 0.06, height, rough: 0.9 + slub * 0.1 };
}

/** Diamond quilting with dashed stitches sunk between padded cells. */
function quiltTexel(u: number, v: number): Texel {
  const cells = 4;
  const a = (((u + v) * cells) % 1 + 1) % 1;
  const b = (((u - v) * cells) % 1 + 1) % 1;
  const da = Math.min(a, 1 - a);
  const db = Math.min(b, 1 - b);
  const seam = Math.min(da, db);
  const along = da < db ? (u - v) * cells * 9 : (u + v) * cells * 9;
  const stitch = seam < 0.02 && ((along % 1) + 1) % 1 < 0.6 ? 1 : 0;
  const puff = Math.pow(Math.min(1, seam * 2.4), 0.5);
  const thread = tileNoise(u, v, 128, 128);
  return {
    tone: 0.79 + puff * 0.13 + thread * 0.05 + stitch * 0.12,
    height: puff * 0.85 + thread * 0.06 + stitch * 0.12,
    rough: 0.9 + thread * 0.1,
  };
}

function brushedTexel(u: number, v: number): Texel {
  const streak = tileNoise(u, v, 4, 200);
  return { tone: 0.92 + streak * 0.08, height: streak, rough: 0.72 + streak * 0.28 };
}

const RECIPES: Record<
  SurfaceKind,
  { size: number; relief: number; sample: (u: number, v: number) => Texel }
> = {
  wood: { size: 512, relief: 1.5, sample: woodTexel },
  weave: { size: 256, relief: 1.6, sample: weaveTexel },
  quilt: { size: 512, relief: 5, sample: quiltTexel },
  brushed: { size: 256, relief: 0.5, sample: brushedTexel },
};

function toTexture(
  size: number,
  anisotropy: number,
  isColor: boolean,
  write: (data: Uint8ClampedArray) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(size, size);
  write(image.data);
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.max(1, Math.min(8, anisotropy));
  if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function getSurfaceMaps(kind: SurfaceKind, anisotropy: number): SurfaceMaps {
  const cached = cache.get(kind);
  if (cached) return cached;

  const { size, relief, sample } = RECIPES[kind];
  const texels: Texel[] = new Array<Texel>(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) texels[y * size + x] = sample(x / size, y / size);
  }

  const fillGrey = (pick: (texel: Texel) => number) => (data: Uint8ClampedArray) => {
    texels.forEach((texel, i) => {
      const value = pick(texel) * 255;
      data[i * 4] = value;
      data[i * 4 + 1] = value;
      data[i * 4 + 2] = value;
      data[i * 4 + 3] = 255;
    });
  };
  const heightAt = (x: number, y: number) =>
    texels[((y + size) % size) * size + ((x + size) % size)].height;

  const maps: SurfaceMaps = {
    map: toTexture(size, anisotropy, true, fillGrey((texel) => texel.tone)),
    roughnessMap: toTexture(size, anisotropy, false, fillGrey((texel) => texel.rough)),
    normalMap: toTexture(size, anisotropy, false, (data) => {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const nx = (heightAt(x - 1, y) - heightAt(x + 1, y)) * relief;
          // Canvas rows run downward while V runs upward.
          const ny = (heightAt(x, y + 1) - heightAt(x, y - 1)) * relief;
          const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
          const i = (y * size + x) * 4;
          data[i] = (nx * inv * 0.5 + 0.5) * 255;
          data[i + 1] = (ny * inv * 0.5 + 0.5) * 255;
          data[i + 2] = (inv * 0.5 + 0.5) * 255;
          data[i + 3] = 255;
        }
      }
    }),
  };
  cache.set(kind, maps);
  return maps;
}

function surfaceMaterial(
  kind: SurfaceKind,
  color: string,
  anisotropy: number,
  params: THREE.MeshStandardMaterialParameters,
  relief: number,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    ...getSurfaceMaps(kind, anisotropy),
    color,
    normalScale: new THREE.Vector2(relief, relief),
    ...params,
  });
}

/** Satin timber: a restrained clear finish catches broad room highlights. */
export const woodMaterial = (color: string, anisotropy: number) =>
  surfaceMaterial(
    'wood', color, anisotropy,
    { roughness: 0.78, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.72 },
    0.55,
  );

/** Woven cotton with a very soft fibre sheen, never a plastic gloss. */
export const cottonMaterial = (color: string, anisotropy: number) =>
  surfaceMaterial(
    'weave', color, anisotropy,
    { roughness: 0.96, metalness: 0, sheen: 0.2, sheenRoughness: 0.96 },
    0.45,
  );

/** Padded, stitched blanket. A low cloth sheen reveals the quilted relief. */
export const quiltMaterial = (color: string, anisotropy: number) =>
  surfaceMaterial(
    'quilt',
    color,
    anisotropy,
    { roughness: 0.98, metalness: 0, sheen: 0.28, sheenRoughness: 0.94, side: THREE.DoubleSide },
    0.8,
  );

/** Brushed fittings: handles, hinges and screws. */
export const brushedMetalMaterial = (color: string, anisotropy: number) =>
  surfaceMaterial(
    'brushed', color, anisotropy,
    { roughness: 0.38, metalness: 0.82, clearcoat: 0.16, clearcoatRoughness: 0.38 },
    0.3,
  );
