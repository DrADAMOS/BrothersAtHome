import * as THREE from 'three';
import {
  brushedMetalMaterial,
  cottonMaterial,
  quiltMaterial,
  woodMaterial,
} from '../materials';
import { PropBatch } from './propBatch';

export interface BedroomFurnitureOptions {
  maxAniso: number;
  /** Trim colour from the player's selected bedding. */
  beddingAccent: string;
  deskFlipped: boolean;
  /** The gaming chair add-on takes the place of the wooden chair. */
  hasGamingChair: boolean;
}

interface Palette {
  walnut: THREE.Material;
  oak: THREE.Material;
  honey: THREE.Material;
  brass: THREE.Material;
  linen: THREE.Material;
}

/** Blanket that lies on the mattress and drapes over its front edge, with soft folds. */
function createBlanketGeometry(width: number, depth: number, drape: number): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(width, depth + drape, 44, 32);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const bend = 0.12;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const along = (depth + drape) / 2 - position.getY(i);
    const over = along - depth;
    const ripple = Math.sin(x * 5.2 + along * 0.8) * 0.014 + Math.sin(x * 2.1 - along * 2.6) * 0.016;
    let y = 0;
    let z = along;
    if (over > 0) {
      const angle = Math.min(over / bend, Math.PI / 2);
      z = depth + Math.sin(angle) * bend;
      y = -(1 - Math.cos(angle)) * bend - Math.max(0, over - (bend * Math.PI) / 2);
      // Folds open up towards the hem.
      z += Math.sin(x * 6.4) * 0.035 * Math.min(1, over / drape);
    }
    position.setXYZ(i, x, y + ripple * (over > 0 ? 0.3 : 1), z);
    uv.setXY(i, x / 2, along / 2);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Plump cushion with pinched corners. */
function createPillowGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 28, 18);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const square = (value: number) => Math.sign(value) * Math.pow(Math.abs(value), 0.42);
  for (let i = 0; i < position.count; i++) {
    const x = (square(position.getX(i)) * width) / 2;
    const z = (square(position.getZ(i)) * depth) / 2;
    position.setXYZ(i, x, (position.getY(i) * height) / 2, z);
    uv.setXY(i, x / 2, z / 2);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildBunkBed(p: Palette, o: BedroomFurnitureOptions): THREE.Group {
  const batch = new PropBatch();
  const mattress = cottonMaterial('#f1eadc', o.maxAniso);
  const piping = cottonMaterial('#b9a68a', o.maxAniso);
  const trim = cottonMaterial(o.beddingAccent, o.maxAniso);
  const blue = '#2f5fc4';
  const red = '#c23a34';

  // Corner posts with turned caps and feet.
  for (const x of [-2.18, 2.18]) {
    for (const z of [-1.76, 1.76]) {
      batch.box([0.24, 3.62, 0.24], [x, 1.87, z], p.walnut, { radius: 0.05 });
      batch.box([0.32, 0.12, 0.32], [x, 0.06, z], p.walnut, { radius: 0.04 });
      batch.cylinder(0.09, 0.13, 0.1, [x, 3.73, z], p.oak);
    }
  }

  const bunks = [
    { owner: 'zain', y: 0.86, color: blue },
    { owner: 'yasser', y: 2.6, color: red },
  ];
  for (const { y, color } of bunks) {
    const quilt = quiltMaterial(color, o.maxAniso);
    const pillow = cottonMaterial(color, o.maxAniso);

    // Side boards, end boards and slats.
    for (const z of [-1.76, 1.76]) {
      batch.box([4.16, 0.32, 0.13], [0, y - 0.12, z], p.oak, { radius: 0.035 });
    }
    for (const x of [-2.18, 2.18]) {
      batch.box([0.13, 0.32, 3.32], [x, y - 0.12, 0], p.oak, { radius: 0.035 });
    }
    for (let i = 0; i < 7; i++) {
      batch.box([0.34, 0.06, 3.4], [-1.8 + i * 0.6, y - 0.12, 0], p.honey, { radius: 0.015 });
    }
    // Brass bolts where the boards meet the posts.
    for (const x of [-2.18, 2.18]) {
      for (const dy of [-0.2, -0.04]) {
        batch.cylinder(0.035, 0.035, 0.03, [x, y + dy, 1.89], p.brass, [Math.PI / 2, 0, 0], 10);
      }
    }

    // Mattress, with piping around the visible edge.
    batch.box([4.08, 0.36, 3.34], [0, y + 0.12, 0], mattress, { radius: 0.12 });
    for (const dy of [0.0, 0.24]) {
      batch.cylinder(0.018, 0.018, 3.86, [0, y + dy, 1.665], piping, [0, 0, Math.PI / 2], 6);
    }

    // Each brother has one pillow at the head end and his own blanket.
    batch.add(createPillowGeometry(0.98, 0.38, 1.9), pillow, [-1.42, y + 0.45, -0.1], [0, 0, 0.12]);
    batch.add(createBlanketGeometry(2.86, 3.2, 0.3), quilt, [0.6, y + 0.345, -1.56]);
    // Turned-down cuff in the selected bedding accent.
    batch.box([0.42, 0.07, 3.24], [-0.72, y + 0.36, 0.05], trim, { radius: 0.034 });
  }

  // Headboard and footboard panels.
  for (const x of [-2.18, 2.18]) {
    for (const y of [1.3, 3.04]) {
      batch.box([0.09, 0.14, 3.3], [x, y + 0.26, 0], p.oak);
      for (let i = 0; i < 6; i++) {
        batch.box([0.05, 0.5, 0.26], [x, y - 0.04, -1.25 + i * 0.5], p.honey, { radius: 0.02 });
      }
    }
  }

  // Upper safety rails: full length at the back, with a ladder opening at the front.
  const rail = (from: number, to: number, z: number) => {
    const length = to - from;
    const centre = (from + to) / 2;
    batch.box([length, 0.12, 0.09], [centre, 3.46, z], p.oak);
    batch.box([length, 0.09, 0.07], [centre, 3.18, z], p.oak);
    const spindles = Math.max(2, Math.round(length / 0.55));
    for (let i = 0; i <= spindles; i++) {
      const x = from + 0.06 + ((length - 0.12) * i) / spindles;
      batch.cylinder(0.035, 0.035, 0.72, [x, 3.11, z], p.honey, undefined, 10);
    }
  };
  rail(-2.08, 2.08, -1.76);
  rail(-2.08, 0.98, 1.76);

  // Ladder on the front face, towards the brothers and the centre of the room.
  const lean = 0.05;
  for (const x of [1.12, 1.92]) {
    batch.box([0.11, 3.5, 0.15], [x, 1.75, 1.99], p.walnut, { radius: 0.035, rotation: [-lean, 0, 0] });
  }
  for (let i = 0; i < 6; i++) {
    const y = 0.38 + i * 0.44;
    const z = 1.99 - (y - 1.75) * lean;
    batch.box([0.74, 0.075, 0.2], [1.52, y, z], p.honey, { radius: 0.03 });
    for (const x of [1.055, 1.985]) {
      batch.cylinder(0.026, 0.026, 0.02, [x, y, z], p.brass, [0, 0, Math.PI / 2], 8);
    }
  }

  // Owner plaques on the front boards.
  const zainPlaque = new THREE.MeshStandardMaterial({ color: blue, roughness: 0.6 });
  const yasserPlaque = new THREE.MeshStandardMaterial({ color: red, roughness: 0.6 });
  batch.box([0.8, 0.2, 0.05], [-1.35, 0.7, 1.84], zainPlaque, { radius: 0.02 });
  batch.box([0.8, 0.2, 0.05], [-1.35, 2.44, 1.84], yasserPlaque, { radius: 0.02 });

  // Restrained warm night-light beneath the upper bunk. It adds a cinematic
  // practical-light cue without changing the bed footprint or walkable space.
  const underBunkGlow = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.018, 0.035),
    new THREE.MeshStandardMaterial({
      color: '#f5c98b',
      emissive: '#e6a65f',
      emissiveIntensity: 0.42,
      roughness: 0.72,
    }),
  );
  underBunkGlow.position.set(0, 1.47, 1.69);
  underBunkGlow.castShadow = false;
  underBunkGlow.receiveShadow = false;

  const bed = batch.build();

  // Fine quilt channel stitching: one lightweight line draw call per blanket,
  // following the top surface and preserving the original bedding silhouette.
  const stitchPositions: number[] = [];
  for (const { y } of bunks) {
    for (const x of [-0.42, 0.22, 0.86, 1.5]) {
      const startZ = -1.34;
      const endZ = 1.48;
      const steps = 18;
      for (let step = 0; step < steps; step++) {
        const z0 = startZ + ((endZ - startZ) * step) / steps;
        const z1 = startZ + ((endZ - startZ) * (step + 1)) / steps;
        const wave0 = Math.sin(z0 * 2.1 + x * 1.7) * 0.012;
        const wave1 = Math.sin(z1 * 2.1 + x * 1.7) * 0.012;
        stitchPositions.push(x + (step % 2) * 0.012, y + 0.362 + wave0, z0);
        stitchPositions.push(x + ((step + 1) % 2) * 0.012, y + 0.362 + wave1, z1);
      }
    }
  }
  const stitchGeometry = new THREE.BufferGeometry();
  stitchGeometry.setAttribute('position', new THREE.Float32BufferAttribute(stitchPositions, 3));
  const stitchMaterial = new THREE.LineBasicMaterial({
    color: '#f3e7d4',
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const quiltStitching = new THREE.LineSegments(stitchGeometry, stitchMaterial);
  quiltStitching.name = 'bunk-quilt-stitching';
  quiltStitching.renderOrder = 1;
  bed.add(quiltStitching);

  bed.add(underBunkGlow);
  const nightFill = new THREE.PointLight('#f3bd7b', 1.15, 3.2, 2);
  nightFill.position.set(0, 1.42, 1.15);
  nightFill.castShadow = false;
  bed.add(nightFill);
  bed.name = 'bunk-bed';
  bed.position.set(-6.8, 0, -6.9);
  return bed;
}

function buildNightstand(p: Palette): THREE.Group {
  const batch = new PropBatch();
  batch.box([1.22, 0.82, 1.12], [0, 0.62, 0], p.oak, { radius: 0.04, grain: 'x' });
  batch.box([1.38, 0.09, 1.28], [0, 1.07, 0], p.walnut, { radius: 0.035 });
  for (const y of [0.42, 0.8]) {
    batch.box([1.06, 0.32, 0.05], [0, y, 0.575], p.honey, { radius: 0.02 });
    batch.cylinder(0.022, 0.022, 0.34, [0, y, 0.66], p.brass, [0, 0, Math.PI / 2], 10);
    for (const x of [-0.14, 0.14]) {
      batch.cylinder(0.016, 0.016, 0.07, [x, y, 0.63], p.brass, [Math.PI / 2, 0, 0], 8);
    }
  }
  for (const x of [-0.48, 0.48]) {
    for (const z of [-0.43, 0.43]) batch.cylinder(0.06, 0.04, 0.24, [x, 0.12, z], p.walnut);
  }

  // Lamp: turned base, brass stem and a linen shade.
  const shade = new THREE.MeshStandardMaterial({
    color: '#f6e3bd',
    emissive: '#ffb765',
    emissiveIntensity: 0.5,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  batch.cylinder(0.2, 0.24, 0.07, [0.18, 1.15, -0.1], p.walnut, undefined, 24);
  batch.add(new THREE.SphereGeometry(0.16, 20, 14), p.walnut, [0.18, 1.29, -0.1]);
  batch.cylinder(0.025, 0.025, 0.24, [0.18, 1.52, -0.1], p.brass);
  batch.add(
    new THREE.CylinderGeometry(0.22, 0.36, 0.44, 28, 1, true),
    shade,
    [0.18, 1.78, -0.1],
  );
  // Bedtime book.
  batch.box([0.34, 0.07, 0.46], [-0.36, 1.15, 0.2], p.linen, { rotation: [0, 0.3, 0] });

  const group = batch.build();
  const glow = new THREE.PointLight('#ffb870', 5, 6.5, 2);
  glow.position.set(0.18, 1.8, 0.1);
  group.add(glow);
  group.name = 'nightstand';
  group.position.set(-3.2, 0, -8.3);
  return group;
}

function buildWardrobe(p: Palette): THREE.Group {
  const batch = new PropBatch();
  batch.box([3.72, 3.6, 1.6], [0, 1.98, -0.04], p.walnut, { radius: 0.04, grain: 'y' });
  batch.box([3.84, 0.22, 1.72], [0, 0.11, 0], p.walnut);
  batch.box([3.98, 0.1, 1.86], [0, 3.86, 0], p.oak);
  batch.box([3.86, 0.1, 1.76], [0, 3.77, 0], p.walnut);

  for (const side of [-1, 1]) {
    const x = side * 0.92;
    // Frame-and-panel door: the recessed panels sit behind the stiles and rails.
    batch.box([1.5, 3.2, 0.04], [x, 1.98, 0.785], p.honey, { grain: 'y', radius: 0.01 });
    for (const dx of [-0.79, 0.79]) {
      batch.box([0.22, 3.42, 0.1], [x + dx, 1.98, 0.82], p.oak, { radius: 0.025 });
    }
    for (const y of [0.38, 1.72, 3.58]) {
      batch.box([1.38, 0.22, 0.1], [x, y, 0.82], p.oak, { radius: 0.025 });
    }
    for (const y of [0.7, 1.98, 3.26]) {
      batch.cylinder(0.03, 0.03, 0.24, [x + side * 0.915, y, 0.88], p.brass, undefined, 10);
    }
    const handleX = side * 0.17;
    batch.cylinder(0.028, 0.028, 0.6, [handleX, 1.98, 0.97], p.brass, undefined, 12);
    for (const y of [1.74, 2.22]) {
      batch.cylinder(0.02, 0.02, 0.1, [handleX, y, 0.92], p.brass, [Math.PI / 2, 0, 0], 8);
    }
  }

  const group = batch.build();
  group.name = 'wardrobe';
  group.position.set(7.05, 0, -8.15);
  return group;
}

/** Built facing -X; mirrored to the other wall when the player flips the desk. */
function buildDesk(p: Palette, o: BedroomFurnitureOptions): THREE.Group {
  const batch = new PropBatch();
  batch.box([1.92, 0.12, 4.08], [0, 1.51, 0], p.oak, { radius: 0.04 });
  for (const x of [-0.78, 0.78]) {
    for (const z of [-1.82, 1.82]) {
      batch.box([0.15, 1.46, 0.15], [x, 0.73, z], p.walnut, { radius: 0.035 });
    }
  }
  batch.box([0.08, 0.7, 3.5], [0.78, 1.08, 0], p.walnut);
  // Drawer pair on the room-facing edge.
  for (const z of [-1.14, 1.14]) {
    batch.box([1.3, 0.3, 1.16], [-0.12, 1.3, z], p.walnut);
    batch.box([0.05, 0.25, 1.08], [-0.79, 1.3, z], p.honey, { radius: 0.02 });
    batch.cylinder(0.02, 0.02, 0.32, [-0.85, 1.3, z], p.brass, [Math.PI / 2, 0, 0], 10);
  }

  const plastic = new THREE.MeshStandardMaterial({ color: '#2a2f38', roughness: 0.5 });
  const screen = new THREE.MeshStandardMaterial({
    color: '#16202e',
    emissive: '#27466b',
    emissiveIntensity: 0.35,
    roughness: 0.16,
  });
  batch.box([0.07, 0.62, 1.0], [0.42, 2.02, 0], plastic, { radius: 0.025 });
  batch.box([0.02, 0.53, 0.91], [0.38, 2.02, 0], screen, { radius: 0.005 });
  batch.box([0.08, 0.2, 0.12], [0.45, 1.66, 0], plastic);
  batch.box([0.32, 0.03, 0.44], [0.42, 1.585, 0], plastic, { radius: 0.012 });

  // Pencil cup and a small stack of books at the far end.
  batch.cylinder(0.1, 0.09, 0.22, [0.5, 1.68, -1.7], p.brass, undefined, 18);
  ['#c94f45', '#e2ad3f', '#4c8a69'].forEach((color, i) => {
    const pencil = new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
    batch.cylinder(0.014, 0.014, 0.34, [0.47 + i * 0.03, 1.79, -1.7], pencil, [0.1 * (i - 1), 0, 0.08], 6);
  });

  if (!o.hasGamingChair && !o.deskFlipped) {
    // Tucked under the desk so it stays inside the existing collider.
    batch.box([0.78, 0.08, 0.86], [-0.6, 0.86, 0], p.honey, { radius: 0.035 });
    batch.box([0.7, 0.07, 0.76], [-0.58, 0.93, 0], p.linen, { radius: 0.034 });
    for (const x of [-0.94, -0.28]) {
      for (const z of [-0.36, 0.36]) batch.cylinder(0.05, 0.035, 0.84, [x, 0.42, z], p.oak);
    }
    for (const z of [-0.36, 0.36]) {
      batch.box([0.08, 1.12, 0.08], [-1.06, 1.42, z], p.oak, { radius: 0.025 });
    }
    for (const y of [1.3, 1.56, 1.84]) {
      batch.box([0.05, 0.15, 0.74], [-1.06, y, 0], p.honey, { radius: 0.02 });
    }
  }

  const group = batch.build();
  group.name = 'desk';
  group.position.set(o.deskFlipped ? -8.2 : 8.2, 0, 0.5);
  if (o.deskFlipped) group.rotation.y = Math.PI;
  return group;
}

/** Open-fronted shelf unit with individually sized books, facing +X. */
function buildBookshelf(p: Palette, o: BedroomFurnitureOptions): THREE.Group {
  const batch = new PropBatch();
  batch.box([0.06, 3.1, 3.1], [-0.64, 1.6, 0], p.honey, { grain: 'y' });
  for (const z of [-1.54, 1.54]) batch.box([1.36, 3.2, 0.1], [0, 1.6, z], p.walnut);
  const shelfYs = [0.14, 1.12, 2.1, 3.14];
  for (const y of shelfYs) batch.box([1.34, 0.1, 3.0], [0, y, 0], p.oak);

  const covers = ['#a8473f', '#375d8f', '#d2a043', '#4b7f66', '#75558c', '#d9cbb0'].map((color) =>
    cottonMaterial(color, o.maxAniso),
  );
  const pages = new THREE.MeshStandardMaterial({ color: '#efe5cf', roughness: 0.95 });
  let index = 0;
  shelfYs.slice(0, 3).forEach((shelfY, row) => {
    let z = -1.42;
    const end = row === 1 ? 0.35 : 1.0;
    while (z < end) {
      const thick = 0.1 + ((index * 7) % 5) * 0.022;
      const tall = 0.54 + ((index * 5) % 4) * 0.06;
      const deep = 0.62 + ((index * 3) % 3) * 0.05;
      const y = shelfY + 0.05 + tall / 2;
      const cover = covers[(index * 5 + row) % covers.length];
      for (const side of [-1, 1]) {
        batch.box([deep, tall, 0.016], [0.1, y, z + thick / 2 + side * (thick / 2 - 0.008)], cover, { radius: 0.006 });
      }
      batch.box([0.02, tall, thick], [0.1 + deep / 2, y, z + thick / 2], cover, { radius: 0.008 });
      batch.box([deep - 0.05, tall - 0.05, thick - 0.034], [0.08, y, z + thick / 2], pages, { radius: 0.004 });
      z += thick + 0.012;
      index++;
    }
  });

  // Toys in the gaps: stacking blocks, a ball and a small rocket.
  const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const redPaint = paint('#c94f45');
  const bluePaint = paint('#3f73b8');
  const yellowPaint = paint('#e0ae45');
  batch.box([0.28, 0.28, 0.28], [0.2, 1.31, 0.72], redPaint, { radius: 0.04 });
  batch.box([0.28, 0.28, 0.28], [0.2, 1.31, 1.08], bluePaint, { radius: 0.04 });
  batch.box([0.26, 0.26, 0.26], [0.2, 1.58, 0.9], yellowPaint, { radius: 0.04, rotation: [0, 0.4, 0] });
  batch.add(new THREE.SphereGeometry(0.2, 22, 16), yellowPaint, [0.2, 0.39, 1.26]);
  batch.cylinder(0.1, 0.12, 0.42, [0.2, 2.42, 1.26], bluePaint, undefined, 18);
  batch.cylinder(0, 0.1, 0.18, [0.2, 2.72, 1.26], redPaint, undefined, 18);

  const group = batch.build();
  group.name = 'bookshelf';
  group.position.set(o.deskFlipped ? 8.4 : -8.4, 0, 1.3);
  if (o.deskFlipped) group.rotation.y = Math.PI;
  return group;
}

export function buildBedroomFurniture(options: BedroomFurnitureOptions): THREE.Group {
  const { maxAniso } = options;
  const palette: Palette = {
    walnut: woodMaterial('#87583a', maxAniso),
    oak: woodMaterial('#b98455', maxAniso),
    honey: woodMaterial('#d3a26d', maxAniso),
    brass: brushedMetalMaterial('#c8a45a', maxAniso),
    linen: cottonMaterial('#7f97b5', maxAniso),
  };
  const group = new THREE.Group();
  group.name = 'bedroom-furniture';
  group.add(
    buildBunkBed(palette, options),
    buildNightstand(palette),
    buildWardrobe(palette),
    buildDesk(palette, options),
    buildBookshelf(palette, options),
  );
  return group;
}
