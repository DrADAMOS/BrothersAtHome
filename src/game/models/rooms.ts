import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { LevelConfig } from '../levels';
import {
  createConcreteBumpTexture,
  createConcreteFloorTexture,
  createGrassBumpTexture,
  createGrassTexture,
  createPcScreenTexture,
  createPavingStoneTexture,
  createPlasterBumpTexture,
  createPlasterWallTexture,
  createRugTexture,
  createTileBumpTexture,
  createTileFloorTexture,
  createTileRoughnessTexture,
  createWallAOTexture,
  createWindowSkyTexture,
  createWoodBumpTexture,
  createWoodFloorTexture,
  createWoodRoughnessTexture,
} from '../textures';
import {
  BEDROOM_BEDDINGS,
  BEDROOM_RUGS,
  BEDROOM_WALLS,
  PLAYROOM_BEANBAGS,
  PLAYROOM_MATS,
  PLAYROOM_WALLS,
  defaultRoomCustom,
  findOption,
  type RoomCustomState,
} from '../roomCustomization';

export interface RoomBuildResult {
  group: THREE.Group;
  clouds: THREE.Group[];
  trophyGroup: THREE.Group;
  buntingGroup: THREE.Group;
  royalRugGroup: THREE.Group;
  ps5Group: THREE.Group;
  pcGroup: THREE.Group;
  foodTrayGroup: THREE.Group;
  soccerBallGroup: THREE.Group;
  dispose: () => void;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

/** Soft-edged furniture forms: keeps the low-poly charm but removes the toy-like sharp boxes. */
function addSoftBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  radius = 0.12,
  castShadow = true,
): THREE.Mesh {
  const bevel = Math.min(radius, w * 0.22, h * 0.22, d * 0.22);
  const geometry = new RoundedBoxGeometry(w, h, d, 3, bevel);
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildWindow(x: number, y: number, z: number, rotY: number, skyHex: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const skyTex = createWindowSkyTexture(skyHex);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#f8f2e7', roughness: 0.52, metalness: 0.04 });
  const paneMat = new THREE.MeshPhysicalMaterial({
    map: skyTex,
    color: '#ffffff',
    emissive: '#dbeafe',
    emissiveMap: skyTex,
    emissiveIntensity: 0.52,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: '#7aa7e0',
    roughness: 0.9,
    sheen: 0.55,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#dbeafe'),
  });
  const rodMat = new THREE.MeshStandardMaterial({ color: '#8a6b43', roughness: 0.35, metalness: 0.68 });

  // Outer recessed trim frame
  addBox(g, 3.7, 2.28, 0.24, 0, 0, 0, frameMat, false, true);
  // Reflective sky-gradient glass pane
  addBox(g, 3.22, 1.82, 0.27, 0, 0, 0.02, paneMat, false, false);
  // Beveled cross mullions
  addBox(g, 0.1, 1.88, 0.31, 0, 0, 0.03, frameMat, true, false);
  addBox(g, 3.28, 0.09, 0.31, 0, 0, 0.03, frameMat, true, false);
  // Deep architectural window sill + apron
  addBox(g, 3.98, 0.14, 0.46, 0, -1.12, 0.14, frameMat, true, true);
  addBox(g, 3.74, 0.12, 0.22, 0, -1.24, 0.06, frameMat, false, true);
  // Curtain rod + end finials
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.55, 12), rodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 1.24, 0.22);
  g.add(rod);
  for (const sx of [-2.3, 2.3]) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), rodMat);
    finial.position.set(sx, 1.24, 0.22);
    g.add(finial);
  }
  // Sculpted pleated curtains on both sides
  for (const side of [-1, 1]) {
    for (let f = 0; f < 3; f++) {
      const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 2.48, 12), curtainMat);
      pleat.position.set(side * (1.72 + f * 0.17), -0.06, 0.18 + (f % 2) * 0.03);
      pleat.castShadow = true;
      pleat.receiveShadow = true;
      g.add(pleat);
    }
  }
  // Subtle warm soft diagonal window sunbeam wash inside the room
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fef3c7',
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.6), beamMat);
  beam.position.set(0, -1.1, 1.9);
  beam.rotation.x = -0.78;
  g.add(beam);

  return g;
}

function buildIndoorShell(
  level: LevelConfig,
  floorTex: THREE.CanvasTexture,
  floorBumpTex: THREE.CanvasTexture,
  floorRoughTex: THREE.CanvasTexture | null,
  wallTex: THREE.CanvasTexture,
  wallBumpTex: THREE.CanvasTexture,
  wallAOTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  // Solid slab floor (20x20 walkable + thick architectural cutaway base)
  const baseMat = new THREE.MeshStandardMaterial({ color: '#2e241b', roughness: 0.9 });
  addBox(g, 20.8, 0.94, 20.8, 0, -0.48, 0, baseMat, false, true);

  const isTile =
    level.id === 'laundry' ||
    level.id === 'kitchen' ||
    level.id === 'bathroom' ||
    level.id === 'partsRace';
  const floorMat = isTile
    ? new THREE.MeshPhysicalMaterial({
        map: floorTex,
        bumpMap: floorBumpTex,
        bumpScale: 0.045,
        roughnessMap: floorRoughTex ?? undefined,
        roughness: 1.0,
        metalness: 0.02,
        clearcoat: 0.34,
        clearcoatRoughness: 0.24,
      })
    : new THREE.MeshStandardMaterial({
        map: floorTex,
        bumpMap: floorBumpTex,
        bumpScale: level.id === 'garage' ? 0.052 : 0.034,
        roughnessMap: floorRoughTex ?? undefined,
        roughness: floorRoughTex ? 1.0 : level.id === 'garage' ? 0.88 : 0.72,
        metalness: level.id === 'garage' ? 0.04 : 0.02,
      });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    bumpMap: wallBumpTex,
    bumpScale: 0.022,
    roughness: 0.9,
    metalness: 0.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#ede0ca', roughness: 0.56, metalness: 0.02 });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: '#6b4d31', roughness: 0.58, metalness: 0.03 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#e6d8c0', roughness: 0.52, metalness: 0.03 });
  const aoMat = new THREE.MeshBasicMaterial({
    map: wallAOTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });

  // Back wall (-Z)
  addBox(g, 20.6, 5.2, 0.45, 0, 2.6, -10.1, wallMat, true, true);
  addBox(g, 20.4, 0.32, 0.55, 0, 0.16, -9.98, baseboardMat, false, true);
  addBox(g, 20.3, 0.09, 0.5, 0, 1.32, -9.98, railMat, false, true);
  addBox(g, 20.8, 0.24, 0.62, 0, 5.25, -10.1, trimMat, false, true);

  // Left wall (-X)
  addBox(g, 0.45, 5.2, 20.4, -10.1, 2.6, 0, wallMat, true, true);
  addBox(g, 0.55, 0.32, 20.2, -9.98, 0.16, 0, baseboardMat, false, true);
  addBox(g, 0.5, 0.09, 20.1, -9.98, 1.32, 0, railMat, false, true);
  addBox(g, 0.62, 0.24, 20.6, -10.1, 5.25, 0, trimMat, false, true);

  // Right wall (+X) — slightly lower cutaway height so camera view stays airy
  addBox(g, 0.45, 3.6, 20.4, 10.1, 1.8, 0, wallMat, true, true);
  addBox(g, 0.55, 0.32, 20.2, 9.98, 0.16, 0, baseboardMat, false, true);
  addBox(g, 0.5, 0.09, 20.1, 9.98, 1.32, 0, railMat, false, true);
  addBox(g, 0.62, 0.2, 20.6, 10.1, 3.65, 0, trimMat, false, true);

  // Architectural corner pilasters for grounded interior framing
  addBox(g, 0.42, 5.3, 0.42, -9.88, 2.65, -9.88, trimMat, true, true);
  addBox(g, 0.42, 3.7, 0.42, 9.88, 1.85, -9.88, trimMat, true, true);

  // Subtle floor-to-wall Ambient Occlusion contact strips
  const aoBack = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.9), aoMat);
  aoBack.rotation.x = -Math.PI / 2;
  aoBack.position.set(0, 0.008, -9.45);
  g.add(aoBack);
  const aoLeft = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.9), aoMat);
  aoLeft.rotation.x = -Math.PI / 2;
  aoLeft.rotation.z = Math.PI / 2;
  aoLeft.position.set(-9.45, 0.008, 0);
  g.add(aoLeft);
  const aoRight = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.9), aoMat);
  aoRight.rotation.x = -Math.PI / 2;
  aoRight.rotation.z = -Math.PI / 2;
  aoRight.position.set(9.45, 0.008, 0);
  g.add(aoRight);

  // Subtle front curb rail (+Z) so dollhouse diorama feels framed without obstructing view
  addBox(g, 20.6, 0.22, 0.36, 0, 0.11, 10.1, baseboardMat, false, true);

  return g;
}

function buildWallClock(x: number, y: number, z: number, accentHex: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45, metalness: 0.2 }),
  );
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const face = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: '#fffdf7', roughness: 0.6 }),
  );
  face.rotation.x = Math.PI / 2;
  g.add(face);
  const hand1 = addBox(g, 0.06, 0.34, 0.05, 0, 0.12, 0.09, new THREE.MeshStandardMaterial({ color: '#1f2937' }), false, false);
  hand1.rotation.z = 0.4;
  const hand2 = addBox(g, 0.28, 0.05, 0.05, 0.1, 0, 0.09, new THREE.MeshStandardMaterial({ color: '#dc2626' }), false, false);
  hand2.rotation.z = -0.25;
  return g;
}

function buildFramedArt(x: number, y: number, z: number, rotY: number, bgHex: string, shapeHex: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Multi-step beveled walnut frame + cream mat board + artwork + subtle glass sheen
  addBox(g, 2.28, 1.58, 0.11, 0, 0, 0, new THREE.MeshStandardMaterial({ color: '#5c381c', roughness: 0.46, metalness: 0.08 }), true, true);
  addBox(g, 2.02, 1.32, 0.13, 0, 0, 0.015, new THREE.MeshStandardMaterial({ color: '#f8f3e8', roughness: 0.85 }), false, false);
  addBox(g, 1.82, 1.14, 0.14, 0, 0, 0.025, new THREE.MeshStandardMaterial({ color: bgHex, roughness: 0.78 }), false, false);
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 20),
    new THREE.MeshBasicMaterial({ color: shapeHex }),
  );
  sun.position.set(0.36, 0.16, 0.102);
  g.add(sun);
  const hill = new THREE.Mesh(
    new THREE.ConeGeometry(0.7, 0.62, 3),
    new THREE.MeshBasicMaterial({ color: '#3b6d4a' }),
  );
  hill.position.set(-0.24, -0.22, 0.102);
  g.add(hill);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.88, 1.2),
    new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.09,
      roughness: 0.05,
      clearcoat: 1.0,
      depthWrite: false,
    }),
  );
  glass.position.set(0, 0, 0.108);
  g.add(glass);
  return g;
}

function buildPottedPlant(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  const terraMat = new THREE.MeshStandardMaterial({ color: '#b45a3c', roughness: 0.82 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.38, 0.75, 18), terraMat);
  pot.position.y = 0.38;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.59, 0.57, 0.11, 18), terraMat);
  rim.position.y = 0.72;
  rim.castShadow = true;
  g.add(rim);
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: '#3e2918', roughness: 0.96 }),
  );
  soil.position.y = 0.74;
  g.add(soil);
  const leafMat = new THREE.MeshPhysicalMaterial({
    color: '#2e7d32',
    roughness: 0.42,
    clearcoat: 0.42,
    clearcoatRoughness: 0.35,
  });
  const innerLeafMat = new THREE.MeshPhysicalMaterial({
    color: '#43a047',
    roughness: 0.38,
    clearcoat: 0.45,
    clearcoatRoughness: 0.3,
  });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 9), leafMat);
    leaf.scale.set(1.28, 0.32, 0.66);
    leaf.position.set(Math.cos(a) * 0.34, 1.12 + (i % 2) * 0.16, Math.sin(a) * 0.34);
    leaf.rotation.y = -a;
    leaf.rotation.z = 0.42;
    leaf.castShadow = true;
    g.add(leaf);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const shoot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), innerLeafMat);
    shoot.scale.set(1.1, 0.45, 0.6);
    shoot.position.set(Math.cos(a) * 0.16, 1.38 + (i % 2) * 0.1, Math.sin(a) * 0.16);
    shoot.rotation.y = -a;
    shoot.rotation.z = 0.75;
    shoot.castShadow = true;
    g.add(shoot);
  }
  return g;
}

function buildFairyLightsGroup(isColorful: boolean): THREE.Group {
  const g = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 });
  const colors = isColorful
    ? ['#f43f5e', '#facc15', '#38bdf8', '#22c55e', '#a855f7', '#fb923c']
    : ['#fef08a', '#fde68a', '#fed7aa'];
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const x = -8.6 + t * 17.2;
    const dip = Math.sin(t * Math.PI) * 0.55;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.95,
      }),
    );
    bulb.position.set(x, 4.35 - dip, -9.62);
    g.add(bulb);
    if (i < 14) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.03, 0.03), ropeMat);
      seg.position.set(x + 0.62, 4.42 - dip, -9.62);
      g.add(seg);
    }
  }
  return g;
}

function buildBedroomProps(
  g: THREE.Group,
  maxAniso: number,
  bc: RoomCustomState['bedroom'],
): void {
  const wood = new THREE.MeshStandardMaterial({ color: '#784c2b', roughness: 0.72 });
  const woodLight = new THREE.MeshStandardMaterial({ color: '#a46e44', roughness: 0.76 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.25 });

  const rugOpt = findOption(BEDROOM_RUGS, bc.rug);
  const bedOpt = findOption(BEDROOM_BEDDINGS, bc.bedding);

  // Cozy woven rug (customizable!)
  const rugTex = createRugTexture(rugOpt.hex, rugOpt.accent ?? '#1e3a8a', '#fbbf24', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.05, 5.4),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 }),
  );
  rug.position.set(0.2, 0.025, 0.8);
  rug.receiveShadow = true;
  g.add(rug);

  // Back wall window & art
  g.add(buildWindow(0.8, 2.8, -9.85, 0, '#9bd2f5'));
  g.add(buildFramedArt(-6.8, 3.1, -9.85, 0, '#dbeafe', '#f59e0b'));
  g.add(buildWallClock(-9.8, 3.1, -2.5, bedOpt.hex));
  g.children[g.children.length - 1].rotation.y = Math.PI / 2;

  // Custom bunk bed: Yasser sleeps on the upper bunk, Zain on the lower.
  // Keep the original footprint so the bedroom collider and navigation remain aligned.
  const bed = new THREE.Group();
  bed.position.set(-6.8, 0, -6.9);
  const mattressMat = new THREE.MeshStandardMaterial({ color: '#f5f1e8', roughness: 0.98 });
  const zainDuvetMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.94 });
  const yasserDuvetMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.94 });
  const pillowMatA = new THREE.MeshStandardMaterial({ color: bedOpt.accent ?? '#e8d7b8', roughness: 0.98 });
  const pillowMatB = new THREE.MeshStandardMaterial({ color: '#dce7ec', roughness: 0.98 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#a46e44', roughness: 0.76 });
  const lowerY = 0.95;
  const upperY = 2.72;

  // Four sturdy corner posts support both bunks.
  for (const sx of [-2.18, 2.18]) {
    for (const sz of [-1.78, 1.78]) {
      addSoftBox(bed, 0.24, 3.25, 0.24, sx, 1.68, sz, wood, 0.055);
      addSoftBox(bed, 0.32, 0.12, 0.32, sx, 0.12, sz, brass, 0.035);
    }
  }

  // Lower bunk frame and Zain's blue bedding.
  addSoftBox(bed, 4.55, 0.22, 3.75, 0, lowerY - 0.22, 0, wood, 0.08);
  addSoftBox(bed, 4.36, 0.42, 3.55, 0, lowerY, 0, mattressMat, 0.18);
  addSoftBox(bed, 4.38, 0.30, 2.45, 0, lowerY + 0.34, 0.56, zainDuvetMat, 0.18);
  addSoftBox(bed, 4.34, 0.10, 0.38, 0, lowerY + 0.51, -0.30, pillowMatA, 0.06);
  addSoftBox(bed, 1.55, 0.26, 0.82, -0.95, lowerY + 0.56, -1.18, pillowMatA, 0.16);
  addSoftBox(bed, 1.55, 0.26, 0.82, 0.95, lowerY + 0.56, -1.18, pillowMatB, 0.16);
  // Keep the lower bunk open toward the brothers and the centre of the room.
  // The ladder is placed on this front-facing side for easy access.

  // Upper bunk frame and Yasser's red bedding.
  addSoftBox(bed, 4.55, 0.22, 3.75, 0, upperY - 0.22, 0, wood, 0.08);
  addSoftBox(bed, 4.36, 0.42, 3.55, 0, upperY, 0, mattressMat, 0.18);
  addSoftBox(bed, 4.38, 0.30, 2.45, 0, upperY + 0.34, 0.56, yasserDuvetMat, 0.18);
  addSoftBox(bed, 4.34, 0.10, 0.38, 0, upperY + 0.51, -0.30, pillowMatA, 0.06);
  addSoftBox(bed, 1.55, 0.26, 0.82, -0.95, upperY + 0.56, -1.18, pillowMatA, 0.16);
  addSoftBox(bed, 1.55, 0.26, 0.82, 0.95, upperY + 0.56, -1.18, pillowMatB, 0.16);

  // Safety rails face the back and sides; the front side opens toward the brothers.
  addSoftBox(bed, 2.85, 0.42, 0.12, -0.58, upperY + 0.76, 1.68, railMat, 0.045);
  addSoftBox(bed, 0.48, 0.42, 0.12, 1.86, upperY + 0.76, 1.68, railMat, 0.045);
  addSoftBox(bed, 0.12, 0.42, 3.35, -2.08, upperY + 0.76, 0, railMat, 0.045);
  addSoftBox(bed, 0.12, 0.42, 3.35, 2.08, upperY + 0.76, 0, railMat, 0.045);

  // Front-facing ladder: its opening points into the room toward Zain and Yasser.
  for (const x of [1.12, 1.92]) {
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.85, 10), woodLight);
    side.position.set(x, 1.5, 1.98);
    bed.add(side);
  }
  for (let step = 0; step < 6; step++) {
    const y = 0.28 + step * 0.48;
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.8, 10), woodLight);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(1.52, y, 1.98);
    bed.add(rung);
  }

  // Small name plaques make each brother's own bunk unmistakable.
  addSoftBox(bed, 1.05, 0.28, 0.07, -1.45, lowerY + 0.48, -1.83, new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.6 }), 0.035);
  addSoftBox(bed, 1.05, 0.28, 0.07, 1.45, upperY + 0.48, -1.83, new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 }), 0.035);
  g.add(bed);

  // Nightstand with inset drawer, brass pull and short feet.
  addSoftBox(g, 1.35, 1.0, 1.28, -3.2, 0.58, -8.3, woodLight, 0.08);
  addSoftBox(g, 1.12, 0.34, 0.045, -3.2, 0.78, -7.63, wood, 0.035, false);
  addBox(g, 0.18, 0.07, 0.07, -3.2, 0.78, -7.58, brass, false);
  for (const sx of [-0.48, 0.48]) for (const sz of [-0.43, 0.43]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.28, 8), wood);
    foot.position.set(-3.2 + sx, 0.14, -8.3 + sz);
    g.add(foot);
  }
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.42, 12), brass);
  lampBase.position.set(-3.2, 1.26, -8.3);
  g.add(lampBase);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.38, 0.44, 14),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fbbf24', emissiveIntensity: 0.45, roughness: 0.85 }),
  );
  lampShade.position.set(-3.2, 1.65, -8.3);
  g.add(lampShade);

  // Detailed two-door wardrobe: recessed panels, moulded rails, plinth, hinges and metal handles.
  const ward = new THREE.Group();
  ward.position.set(7.05, 0, -8.15);
  const wardBodyMat = new THREE.MeshStandardMaterial({ color: '#805337', roughness: 0.78 });
  const wardDoorMat = new THREE.MeshStandardMaterial({ color: '#b98255', roughness: 0.68 });
  const wardInsetMat = new THREE.MeshStandardMaterial({ color: '#a8734d', roughness: 0.82 });
  addSoftBox(ward, 3.8, 3.8, 1.75, 0, 1.9, 0, wardBodyMat, 0.07);
  // Door leaves and raised framing.
  for (const side of [-1, 1]) {
    const cx = side * 0.92;
    addSoftBox(ward, 1.78, 3.45, 0.11, cx, 1.9, 0.89, wardDoorMat, 0.035, false);
    // Upper and lower recessed decorative panels.
    for (const py of [1.02, 2.63]) {
      addSoftBox(ward, 1.36, 1.18, 0.035, cx, py, 0.958, wardInsetMat, 0.025, false);
      for (const dx of [-0.73, 0.73]) addBox(ward, 0.045, 1.24, 0.045, cx + dx, py, 0.982, woodLight, false, false);
      for (const dy of [-0.62, 0.62]) addBox(ward, 1.5, 0.045, 0.045, cx, py + dy, 0.982, woodLight, false, false);
    }
    // Two visible brass hinges along the outer edge.
    for (const hy of [0.62, 3.12]) {
      addBox(ward, 0.12, 0.26, 0.055, cx + side * 0.78, hy, 0.99, brass, false, false);
    }
  }
  // Centre stile, crown moulding and recessed kick plate.
  addBox(ward, 0.09, 3.52, 0.12, 0, 1.9, 0.97, wood, false, false);
  addSoftBox(ward, 3.96, 0.18, 1.9, 0, 3.84, 0, woodLight, 0.05);
  addSoftBox(ward, 3.84, 0.24, 1.82, 0, 0.15, 0, wood, 0.04);
  // Vertical brushed-brass pulls, slightly separated from the door surface.
  for (const hx of [-0.2, 0.2]) {
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.58, 10), brass);
    pull.position.set(hx, 1.92, 1.075);
    ward.add(pull);
    for (const hy of [1.63, 2.21]) {
      const mount = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), brass);
      mount.position.set(hx, hy, 1.06);
      ward.add(mount);
    }
  }
  g.add(ward);

  // Rearrangeable desk with four timber legs, drawer fronts and metal pulls.
  const deskX = bc.deskFlipped ? -8.2 : 8.2;
  const deskBackX = bc.deskFlipped ? -8.95 : 8.95;
  const deskMonX = bc.deskFlipped ? -8.5 : 8.5;
  addSoftBox(g, 1.92, 0.18, 4.08, deskX, 1.48, 0.5, woodLight, 0.055);
  for (const dx of [-0.72, 0.72]) for (const dz of [-1.62, 1.62]) {
    addSoftBox(g, 0.16, 1.38, 0.16, deskX + dx, 0.72, 0.5 + dz, wood, 0.035);
  }
  // Two shallow drawers on the player-facing long edge.
  for (const dz of [-0.72, 0.72]) {
    addSoftBox(g, 0.82, 0.38, 0.075, deskX, 1.2, 2.57 + dz, wood, 0.025, false);
    addBox(g, 0.22, 0.045, 0.045, deskX, 1.2, 2.62 + dz, brass, false, false);
  }
  addBox(g, 0.22, 1.45, 3.8, deskBackX, 0.72, 0.5, wood);
  addBox(g, 0.85, 0.62, 0.12, deskMonX, 1.88, 0.5, new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.5 }));
  g.add(buildPottedPlant(8.1, 5.4, 0.9));

  // Bookshelf (opposite side from desk)
  const shelf = new THREE.Group();
  shelf.position.set(bc.deskFlipped ? 8.4 : -8.4, 0, 1.3);
  if (bc.deskFlipped) shelf.rotation.y = Math.PI;
  addBox(shelf, 1.4, 3.2, 3.2, 0, 1.6, 0, wood);
  const bookColors = ['#ef4444', '#3b82f6', '#fbbf24', '#10b981', '#a855f7'];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5; i++) {
      addBox(
        shelf,
        0.75,
        0.58,
        0.34,
        0.24,
        0.65 + row * 0.88,
        -1.05 + i * 0.52,
        new THREE.MeshStandardMaterial({ color: bookColors[(i + row) % bookColors.length], roughness: 0.7 }),
        false,
      );
    }
  }
  g.add(shelf);

  // Addon: Fairy Lights
  if (bc.activeAddons.includes('fairyLights')) {
    g.add(buildFairyLightsGroup(false));
  }

  // Addon: Space & Hero Posters
  if (bc.activeAddons.includes('posterSet')) {
    g.add(buildFramedArt(4.0, 3.2, -9.85, 0, '#1e1b4b', '#38bdf8'));
    g.add(buildFramedArt(-3.5, 3.3, -9.85, 0, '#7f1d1d', '#facc15'));
    const sidePoster = buildFramedArt(-9.8, 3.0, 1.5, Math.PI / 2, '#064e3b', '#fde047');
    g.add(sidePoster);
  }

  // Addon: Ergonomic Gaming Chair tucked by desk
  if (bc.activeAddons.includes('gamingChair')) {
    const chair = new THREE.Group();
    const cx = bc.deskFlipped ? -6.4 : 6.4;
    chair.position.set(cx, 0, 0.5);
    chair.rotation.y = bc.deskFlipped ? Math.PI / 2 : -Math.PI / 2;
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    const accentMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.55 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.62, 10), darkMat);
    pole.position.y = 0.35;
    chair.add(pole);
    addBox(chair, 0.9, 0.16, 0.9, 0, 0.72, 0, accentMat);
    addBox(chair, 0.92, 1.4, 0.16, 0, 1.45, -0.4, darkMat);
    addBox(chair, 0.6, 1.05, 0.19, 0, 1.48, -0.38, accentMat);
    addBox(chair, 0.14, 0.32, 0.62, -0.48, 0.98, 0, darkMat);
    addBox(chair, 0.14, 0.32, 0.62, 0.48, 0.98, 0, darkMat);
    const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 5), darkMat);
    wheelBase.position.y = 0.08;
    chair.add(wheelBase);
    g.add(chair);
  }

  // Addon: Cozy Floor Cushions + Teddy Bear
  if (bc.activeAddons.includes('floorCushions')) {
    const c1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.88, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.95 }),
    );
    c1.position.set(-4.1, 0.14, -3.5);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.8, 0.26, 16),
      new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.95 }),
    );
    c2.position.set(-3.0, 0.13, -3.8);
    c2.castShadow = true;
    // Cute brown teddy bear perched on cushion
    const furMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.92 });
    const bear = new THREE.Group();
    bear.position.set(-4.1, 0.28, -3.5);
    const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), furMat);
    bBody.position.y = 0.26;
    const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), furMat);
    bHead.position.y = 0.64;
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), furMat);
    earL.position.set(-0.18, 0.84, 0);
    const earR = earL.clone();
    earR.position.x = 0.18;
    bear.add(bBody, bHead, earL, earR);
    g.add(c1, c2, bear);
  }
}

function buildLivingProps(g: THREE.Group, maxAniso: number): void {
  const sofaBase = new THREE.MeshStandardMaterial({ color: '#9b4b25', roughness: 0.96 });
  const sofaFabric = new THREE.MeshStandardMaterial({ color: '#b96835', roughness: 0.99 });
  const sofaShade = new THREE.MeshStandardMaterial({ color: '#86401f', roughness: 0.98 });
  const piping = new THREE.MeshStandardMaterial({ color: '#d18a50', roughness: 0.92 });
  const wood = new THREE.MeshStandardMaterial({ color: '#57351f', roughness: 0.62 });
  const woodTop = new THREE.MeshStandardMaterial({ color: '#805333', roughness: 0.48 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c69a52', roughness: 0.3, metalness: 0.72 });

  const rugTex = createRugTexture('#963d22', '#e9a33b', '#f8e8c8', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.05, 6.2),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.98 }),
  );
  rug.position.set(0, 0.025, -2.0);
  rug.receiveShadow = true;
  g.add(rug);

  g.add(buildWindow(-5.5, 2.8, -9.85, 0, '#cde6f5'));
  g.add(buildWindow(4.0, 2.8, -9.85, 0, '#cde6f5'));
  g.add(buildFramedArt(-0.5, 3.0, -9.85, 0, '#fef3c7', '#ea580c'));

  // Three-seat sofa: upholstered shell, separate seat/back cushions, piping and timber feet.
  const sofa = new THREE.Group();
  sofa.position.set(0, 0, -7.55);
  addSoftBox(sofa, 6.0, 0.68, 2.12, 0, 0.47, 0, sofaBase, 0.2);
  addSoftBox(sofa, 5.9, 1.3, 0.58, 0, 1.16, -0.78, sofaShade, 0.2);
  addSoftBox(sofa, 0.62, 1.05, 2.12, -2.68, 0.84, 0, sofaBase, 0.2);
  addSoftBox(sofa, 0.62, 1.05, 2.12, 2.68, 0.84, 0, sofaBase, 0.2);
  for (let seat = 0; seat < 3; seat++) {
    const sx = -1.82 + seat * 1.82;
    addSoftBox(sofa, 1.72, 0.28, 1.48, sx, 0.89, -0.02, sofaFabric, 0.18);
    addSoftBox(sofa, 1.7, 0.88, 0.26, sx, 1.39, -0.48, sofaFabric, 0.16);
    // Subtle piping and two stitched seams make each cushion read as fabric.
    addSoftBox(sofa, 1.52, 0.035, 0.035, sx, 1.045, 0.70, piping, 0.015, false);
    for (const seamX of [-0.48, 0.48]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.66), piping);
      seam.position.set(sx + seamX, 1.54, -0.335);
      sofa.add(seam);
    }
  }
  // Two contrasting throw pillows.
  const pillowA = new THREE.MeshStandardMaterial({ color: '#e9c89a', roughness: 1 });
  const pillowB = new THREE.MeshStandardMaterial({ color: '#d7e2df', roughness: 1 });
  for (const [px, mat, tilt] of [[-2.05, pillowA, -0.16], [2.05, pillowB, 0.16]] as const) {
    const pillow = addSoftBox(sofa, 0.86, 0.72, 0.34, px, 1.63, -0.32, mat, 0.16);
    pillow.rotation.z = tilt;
  }
  for (const sx of [-2.35, 2.35]) for (const sz of [-0.72, 0.72]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.38, 8), wood);
    foot.position.set(sx, 0.19, sz);
    foot.castShadow = true;
    sofa.add(foot);
  }
  g.add(sofa);

  // Matching upholstered armchair with rounded arms and visible feet.
  const arm = new THREE.Group();
  arm.position.set(-7.5, 0, -0.3);
  arm.rotation.y = Math.PI / 2;
  const chairFabric = new THREE.MeshStandardMaterial({ color: '#2459a8', roughness: 0.98 });
  addSoftBox(arm, 2.8, 0.62, 2.1, 0, 0.4, 0, chairFabric, 0.2);
  addSoftBox(arm, 2.8, 1.25, 0.5, 0, 1.05, -0.8, chairFabric, 0.18);
  addSoftBox(arm, 0.42, 0.92, 2.05, -1.18, 0.84, 0, chairFabric, 0.18);
  addSoftBox(arm, 0.42, 0.92, 2.05, 1.18, 0.84, 0, chairFabric, 0.18);
  addSoftBox(arm, 2.35, 0.12, 1.55, 0, 0.78, 0.05, new THREE.MeshStandardMaterial({ color: '#3d75c4', roughness: 1 }), 0.12);
  for (const sx of [-1.0, 1.0]) for (const sz of [-0.72, 0.72]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.32, 8), wood);
    foot.position.set(sx, 0.16, sz);
    arm.add(foot);
  }
  g.add(arm);

  // Rounded walnut coffee table with apron, tapered legs and a small book.
  const table = new THREE.Group();
  table.position.set(0, 0, -2.2);
  addSoftBox(table, 3.55, 0.2, 1.78, 0, 0.82, 0, woodTop, 0.1);
  addSoftBox(table, 3.18, 0.18, 1.45, 0, 0.68, 0, wood, 0.06);
  for (const [x, z] of [[-1.38, -0.62], [1.38, -0.62], [-1.38, 0.62], [1.38, 0.62]] as const) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.68, 8), wood);
    leg.position.set(x, 0.34, z);
    leg.castShadow = true;
    table.add(leg);
  }
  addSoftBox(table, 0.9, 0.08, 0.65, 0, 0.97, 0, new THREE.MeshStandardMaterial({ color: '#f1e9d9', roughness: 0.88 }), 0.035, false);
  const book = addSoftBox(table, 0.62, 0.055, 0.42, 0.92, 0.96, -0.12, new THREE.MeshStandardMaterial({ color: '#3b82a0', roughness: 0.84 }), 0.025, false);
  book.rotation.y = -0.18;
  g.add(table);

  // Media console: framed side panels, two doors, brass pulls and feet.
  const console = new THREE.Group();
  console.position.set(8.35, 0, 0);
  const consoleBody = new THREE.MeshStandardMaterial({ color: '#59351f', roughness: 0.68 });
  const consoleFront = new THREE.MeshStandardMaterial({ color: '#805333', roughness: 0.58 });
  addSoftBox(console, 1.5, 0.95, 5.4, 0, 0.52, 0, consoleBody, 0.09);
  addSoftBox(console, 1.58, 0.12, 5.48, 0, 1.02, 0, woodTop, 0.055);
  for (const z of [-1.72, 0, 1.72]) {
    addSoftBox(console, 0.08, 0.7, 1.58, -0.79, 0.5, z, consoleFront, 0.025, false);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brass);
    handle.position.set(-0.73, 0.52, z);
    console.add(handle);
  }
  for (const z of [-2.2, 2.2]) for (const x of [-0.52, 0.52]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.26, 8), wood);
    foot.position.set(x, 0.13, z);
    console.add(foot);
  }
  // Thin-bezel television with a restrained blue standby screen.
  addSoftBox(console, 0.2, 2.1, 3.8, 0.5, 2.15, 0, new THREE.MeshStandardMaterial({ color: '#101827', roughness: 0.24, metalness: 0.5 }), 0.08);
  addSoftBox(console, 0.205, 1.82, 3.5, 0.61, 2.15, 0, new THREE.MeshStandardMaterial({
    color: '#1e3a8a', emissive: '#2563eb', emissiveIntensity: 0.12, roughness: 0.2,
  }), 0.055, false);
  g.add(console);

  g.add(buildPottedPlant(7.2, -7.2, 1.35));
}
function buildGardenProps(g: THREE.Group, maxAniso: number): THREE.Group[] {
  const grassTex = createGrassTexture(maxAniso);
  const grassBumpTex = createGrassBumpTexture(maxAniso);
  // Extended horizon terrain so outdoor area NEVER floats in void
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      bumpMap: grassBumpTex,
      bumpScale: 0.06,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.receiveShadow = true;
  g.add(outerGround);

  // Cobblestone pathway with a shared, weathered stone surface.
  const pavingTex = createPavingStoneTexture(maxAniso);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: pavingTex,
    color: '#e2ddd2',
    roughness: 0.94,
    bumpMap: pavingTex,
    bumpScale: 0.018,
  });
  for (let i = -4; i <= 4; i++) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.08, 9), stoneMat);
    step.position.set(Math.sin(i * 0.7) * 1.4, 0.04, i * 1.9);
    step.scale.set(1.15, 1, 0.82);
    step.receiveShadow = true;
    g.add(step);
  }

  // Wooden white picket fence perimeter
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.82 });
  const buildFenceSide = (len: number, x: number, z: number, rotY: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    fg.rotation.y = rotY;
    addBox(fg, len, 0.16, 0.14, 0, 0.65, 0, fenceMat);
    addBox(fg, len, 0.16, 0.14, 0, 1.45, 0, fenceMat);
    const count = Math.floor(len / 0.95);
    for (let i = 0; i <= count; i++) {
      const px = -len / 2 + i * (len / count);
      const picket = addBox(fg, 0.24, 1.85, 0.12, px, 0.92, 0, fenceMat);
      if (i === 0 || i === count) picket.scale.set(1.5, 1.15, 1.5);
    }
    g.add(fg);
  };
  buildFenceSide(20.4, 0, -10.2, 0);
  buildFenceSide(20.4, -10.2, 0, Math.PI / 2);
  buildFenceSide(20.4, 10.2, 0, Math.PI / 2);

  // Decorative multi-cluster trees (both inside corners & outside horizon grove)
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.92 });
  const leafColors = ['#2e7d32', '#388e3c', '#43a047', '#4caf50'];
  const buildTree = (x: number, z: number, sc = 1) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.5, 10), trunkMat);
    trunk.position.y = 1.25;
    trunk.castShadow = true;
    t.add(trunk);
    const col = leafColors[Math.abs(Math.round(x + z)) % leafColors.length];
    const lm = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
    // Forked limbs and irregular foliage clusters break the repeated lollipop-tree look.
    const branchMat = new THREE.MeshStandardMaterial({ color: '#79502f', roughness: 0.94 });
    for (const side of [-1, 1]) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.45, 7), branchMat);
      branch.position.set(side * 0.48, 2.42, side * 0.08);
      branch.rotation.z = side * -0.48;
      branch.rotation.x = side * 0.12;
      branch.castShadow = true;
      t.add(branch);
    }
    const canopyParts: Array<[number, number, number, number, number, number]> = [
      [0, 3.28, 0, 1.28, 1.12, 1.2],
      [0.88, 2.92, 0.28, 0.9, 0.86, 0.92],
      [-0.82, 2.82, -0.32, 0.94, 0.82, 0.88],
      [0.18, 2.65, 0.82, 0.78, 0.76, 0.82],
      [-0.28, 3.75, -0.48, 0.72, 0.7, 0.76],
    ];
    canopyParts.forEach(([x, y, z, sx, sy, sz], idx) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), lm);
      leaf.position.set(x, y, z);
      leaf.scale.set(sx, sy, sz);
      leaf.material = idx % 2 === 0 ? lm : new THREE.MeshStandardMaterial({
        color: leafColors[(Math.abs(Math.round(x + z)) + 1) % leafColors.length],
        roughness: 0.88,
      });
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      t.add(leaf);
    });
    g.add(t);
  };

  buildTree(6.9, -7.0, 1.05);
  buildTree(-7.1, 6.6, 0.95);
  // Outer horizon trees for natural scenic depth
  buildTree(-16, -15, 1.5);
  buildTree(-8, -17, 1.3);
  buildTree(4, -18, 1.65);
  buildTree(15, -14, 1.4);
  buildTree(-17, -4, 1.35);
  buildTree(17, -3, 1.45);
  buildTree(16, 10, 1.25);

  // Raised flower bed (top-left)
  const wood = new THREE.MeshStandardMaterial({ color: '#7d502d', roughness: 0.85 });
  addBox(g, 3.6, 0.55, 2.7, -6.7, 0.275, -6.9, wood);
  addBox(g, 3.2, 0.58, 2.3, -6.7, 0.28, -6.9, new THREE.MeshStandardMaterial({ color: '#4b331d', roughness: 0.95 }));
  const bloomCols = ['#f43f5e', '#facc15', '#fb923c', '#c084fc', '#fb7185'];
  for (let i = 0; i < 10; i++) {
    const fx = -7.8 + (i % 5) * 0.55;
    const fz = -7.4 + Math.floor(i / 5) * 0.95;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), new THREE.MeshStandardMaterial({ color: '#16a34a' }));
    stem.position.set(fx, 0.72, fz);
    g.add(stem);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: bloomCols[i % bloomCols.length], roughness: 0.7 }));
    bloom.position.set(fx, 0.96, fz);
    g.add(bloom);
  }

  // Garden wooden bench
  const bench = new THREE.Group();
  bench.position.set(0, 0, -7.15);
  addBox(bench, 3.2, 0.14, 1.15, 0, 0.75, 0, wood);
  addBox(bench, 3.2, 0.75, 0.14, 0, 1.25, -0.5, wood);
  addBox(bench, 0.18, 0.75, 1.05, -1.3, 0.375, 0, new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.4 }));
  addBox(bench, 0.18, 0.75, 1.05, 1.3, 0.375, 0, new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.4 }));
  g.add(bench);

  // Center stone birdbath fountain
  const fb = new THREE.Group();
  fb.position.set(0, 0, -0.1);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, 1.05, 14), stoneMat);
  pedestal.position.y = 0.525;
  pedestal.castShadow = true;
  fb.add(pedestal);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.45, 0.28, 18), stoneMat);
  basin.position.y = 1.12;
  basin.castShadow = true;
  fb.add(basin);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.06, 18),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.12, metalness: 0.15 }),
  );
  water.position.y = 1.23;
  fb.add(water);
  g.add(fb);

  // Instanced flower / grass tufts scattered across outer lawn
  const tuftGeo = new THREE.ConeGeometry(0.18, 0.36, 5);
  const tuftMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
  const tuftCount = 90;
  const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const palette = ['#86efac', '#fde047', '#fda4af', '#f9a8d4', '#bef264'];
  let idx = 0;
  for (let i = 0; i < tuftCount; i++) {
    const angle = (i / tuftCount) * Math.PI * 2 * 3.7;
    const rad = 11.2 + (i % 7) * 2.1;
    dummy.position.set(Math.cos(angle) * rad, 0.16, Math.sin(angle) * rad);
    dummy.rotation.y = angle;
    const sc = 0.85 + (i % 4) * 0.14;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    cTmp.set(palette[i % palette.length]);
    inst.setColorAt(idx, cTmp);
    idx++;
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  g.add(inst);

  // Puffy drifting sky clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0 });
  [[-12, 13, -18], [8, 15, -22], [18, 12, -14]].forEach(([x, y, z]) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 10), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), cloudMat);
    p2.position.set(1.9, -0.35, 0);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), cloudMat);
    p3.position.set(-1.7, -0.4, 0.2);
    cg.add(p1, p2, p3);
    g.add(cg);
    clouds.push(cg);
  });

  return clouds;
}

function buildLaundryProps(g: THREE.Group, maxAniso: number): void {
  const whiteAppliance = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28, metalness: 0.18 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.18, metalness: 0.88 });
  const darkGlass = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.65 });
  const wood = new THREE.MeshStandardMaterial({ color: '#b48a60', roughness: 0.72 });

  const rugTex = createRugTexture('#0284c7', '#e0f2fe', '#38bdf8', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.04, 2.2),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }),
  );
  rug.position.set(-2.6, 0.02, -5.0);
  rug.receiveShadow = true;
  g.add(rug);

  g.add(buildWindow(4.8, 3.0, -9.85, 0, '#cde6f5'));
  g.add(buildWallClock(-2.6, 3.6, -9.85, '#0284c7'));

  // Twin Washer & Dryer
  [-4.1, -1.3].forEach((mx, i) => {
    const unit = new THREE.Group();
    unit.position.set(mx, 0, -7.95);
    addBox(unit, 2.35, 2.5, 2.15, 0, 1.25, 0, whiteAppliance);
    addBox(unit, 2.35, 0.48, 0.08, 0, 2.22, 1.07, new THREE.MeshStandardMaterial({ color: i === 0 ? '#bae6fd' : '#fecaca', roughness: 0.4 }), false);
    const doorRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 12, 24), chrome);
    doorRing.position.set(0, 1.12, 1.08);
    unit.add(doorRing);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 20), darkGlass);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(0, 1.12, 1.07);
    unit.add(glass);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14), chrome);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.68, 2.22, 1.14);
    unit.add(dial);
    g.add(unit);
  });

  // Overhead shelf with detergent bottles
  addBox(g, 5.2, 0.14, 0.9, -2.7, 3.4, -9.4, wood);
  [['#38bdf8', -4.2], ['#f59e0b', -3.3], ['#ec4899', -2.4], ['#22c55e', -1.5]].forEach(([col, bx]) => {
    addBox(g, 0.48, 0.85, 0.42, bx as number, 3.9, -9.4, new THREE.MeshStandardMaterial({ color: col as string, roughness: 0.35 }));
  });

  // Utility sink counter (top-right)
  addBox(g, 4.6, 1.85, 2.0, 4.9, 0.925, -8.0, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 }));
  addBox(g, 4.8, 0.16, 2.2, 4.9, 1.9, -8.0, whiteAppliance);
  addBox(g, 1.9, 0.08, 1.2, 4.9, 1.99, -8.0, chrome);
  const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 14, Math.PI), chrome);
  faucet.position.set(4.9, 2.15, -8.6);
  g.add(faucet);

  // Folding table (left wall)
  addBox(g, 2.0, 0.16, 4.8, -8.1, 1.65, 0.6, wood);
  addBox(g, 1.8, 1.6, 4.4, -8.2, 0.8, 0.6, whiteAppliance);
  addBox(g, 0.9, 0.32, 1.2, -8.1, 1.9, -0.5, new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.9 }));
  addBox(g, 0.9, 0.25, 1.2, -8.1, 1.86, 1.4, new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.9 }));

  // Tall linen cabinet (right wall)
  addBox(g, 1.8, 3.2, 4.6, 8.3, 1.6, 0, whiteAppliance);
  addBox(g, 0.08, 0.5, 0.12, 7.36, 1.75, -0.35, chrome, false);
  addBox(g, 0.08, 0.5, 0.12, 7.36, 1.75, 0.35, chrome, false);
}

function buildKitchenProps(g: THREE.Group, maxAniso: number): void {
  const cabMat = new THREE.MeshStandardMaterial({ color: '#f5ead6', roughness: 0.62 });
  const counterMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.88 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.28, metalness: 0.82 });

  const rugTex = createRugTexture('#ea580c', '#fef3c7', '#fbbf24', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.04, 2.0),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 }),
  );
  rug.position.set(0.5, 0.02, -5.2);
  rug.receiveShadow = true;
  g.add(rug);

  g.add(buildWindow(-1.6, 3.2, -9.85, 0, '#ffe4b5'));
  g.add(buildWallClock(4.6, 3.5, -9.85, '#ea580c'));

  // Tall Stainless Refrigerator (top-left)
  const fridge = new THREE.Group();
  fridge.position.set(-7.7, 0, -7.8);
  addBox(fridge, 2.6, 4.1, 2.35, 0, 2.05, 0, steelMat);
  addBox(fridge, 2.62, 0.06, 2.37, 0, 2.65, 0, new THREE.MeshStandardMaterial({ color: '#334155' }));
  addBox(fridge, 0.12, 0.9, 0.14, 0.95, 3.25, 1.24, brass, false);
  addBox(fridge, 0.12, 1.2, 0.14, 0.95, 1.7, 1.24, brass, false);
  g.add(fridge);

  // Back counter + Stove
  addBox(g, 11.4, 1.75, 2.1, 0.5, 0.875, -8.0, cabMat);
  addBox(g, 11.6, 0.18, 2.3, 0.5, 1.82, -8.0, counterMat);
  // Stove top & burners
  addBox(g, 2.4, 0.06, 1.8, 2.2, 1.94, -8.0, new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.25, metalness: 0.6 }));
  [[1.7, -8.4], [2.7, -8.4], [1.7, -7.6], [2.7, -7.6]].forEach(([bx, bz]) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 14), new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.8, roughness: 0.35 }));
    b.position.set(bx, 1.98, bz);
    g.add(b);
  });
  // Oven door window
  addBox(g, 1.9, 1.05, 0.12, 2.2, 0.95, -6.92, new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.7 }));

  // Overhead cabinets with individual inset doors and warm metal pulls.
  addBox(g, 4.6, 1.5, 1.1, 3.8, 3.9, -9.25, cabMat);
  const cabinetFront = new THREE.MeshStandardMaterial({ color: '#f8f1e5', roughness: 0.72 });
  const cabinetInset = new THREE.MeshStandardMaterial({ color: '#e7dac5', roughness: 0.82 });
  for (let i = 0; i < 3; i++) {
    const x = 2.35 + i * 1.45;
    addSoftBox(g, 1.34, 1.28, 0.075, x, 3.9, -8.66, cabinetFront, 0.035, false);
    addSoftBox(g, 1.12, 1.04, 0.025, x, 3.9, -8.61, cabinetInset, 0.025, false);
    addBox(g, 0.045, 0.34, 0.045, x + 0.48, 3.9, -8.57, brass, false, false);
  }
  // Base-cabinet drawer and door fronts along the counter, with consistent reveals.
  for (let i = 0; i < 6; i++) {
    const x = -4.15 + i * 1.82;
    addSoftBox(g, 1.66, 1.35, 0.075, x, 0.88, -6.88, cabinetFront, 0.035, false);
    addBox(g, 0.42, 0.055, 0.05, x, 1.22, -6.82, brass, false, false);
    addBox(g, 0.035, 0.88, 0.035, x + 0.77, 0.88, -6.82, cabinetInset, false, false);
  }
  // Stainless sink inset and a curved gooseneck tap on the left side of the counter.
  const sinkDark = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.24, metalness: 0.58 });
  addSoftBox(g, 1.9, 0.09, 1.32, -3.55, 1.94, -7.95, sinkDark, 0.16, false);
  addSoftBox(g, 1.55, 0.035, 0.98, -3.55, 1.995, -7.95, steelMat, 0.14, false);
  const tap = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 20, Math.PI), steelMat);
  tap.rotation.z = Math.PI;
  tap.position.set(-3.55, 2.28, -7.25);
  g.add(tap);
  addBox(g, 0.11, 0.32, 0.11, -3.55, 2.12, -7.25, steelMat, false, false);
  // Tactile cooker controls: individual metal knobs, indicator marks and burner caps.
  const knobMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.28, metalness: 0.82 });
  const knobMark = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
  for (let i = 0; i < 5; i++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.09, 16), knobMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.85 + i * 0.66, 1.58, -6.88);
    g.add(knob);
    addBox(g, 0.025, 0.12, 0.025, 0.85 + i * 0.66, 1.73, -6.88, knobMark, false, false);
  }
  // Tiled backsplash gives the worktop a clear transition to the wall.
  const splashMat = new THREE.MeshStandardMaterial({ color: '#e7dfd1', roughness: 0.82 });
  addBox(g, 11.35, 1.0, 0.08, 0.5, 2.48, -9.13, splashMat, false, false);
  const groutMat = new THREE.MeshStandardMaterial({ color: '#c9bda9', roughness: 0.95 });
  for (let x = -4.85; x <= 5.85; x += 0.95) {
    addBox(g, 0.025, 0.98, 0.018, x, 2.48, -9.075, groutMat, false, false);
  }
  for (let y = 2.05; y <= 2.95; y += 0.45) {
    addBox(g, 11.3, 0.025, 0.018, 0.5, y, -9.075, groutMat, false, false);
  }

  // Extractor hood above the hob, with a short chimney and front control strip.
  addSoftBox(g, 2.8, 0.28, 1.55, 2.2, 4.08, -9.0, steelMat, 0.08);
  addBox(g, 1.0, 0.85, 0.7, 2.2, 4.55, -9.45, steelMat, false, false);
  addBox(g, 2.3, 0.07, 0.06, 2.2, 3.94, -8.2, brass, false, false);

  // Center kitchen island + fruit bowl
  addBox(g, 4.4, 1.55, 2.2, 0, 0.775, -1.1, cabMat);
  addBox(g, 4.8, 0.18, 2.6, 0, 1.62, -1.1, counterMat);
  // Island-facing drawers and cabinet doors add readable furniture scale.
  for (let i = 0; i < 3; i++) {
    const x = -1.42 + i * 1.42;
    addSoftBox(g, 1.28, 1.12, 0.07, x, 0.82, 0.02, cabinetFront, 0.035, false);
    addBox(g, 0.34, 0.055, 0.045, x, 1.12, 0.07, brass, false, false);
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.38, 0.24, 16), new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.35 }));
  bowl.position.set(0, 1.82, -1.1);
  g.add(bowl);
  [['#f97316', -0.18, -1.1], ['#ef4444', 0.18, -1.15], ['#84cc16', 0.0, -0.95]].forEach(([col, fx, fz]) => {
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: col as string, roughness: 0.4 }));
    fr.position.set(fx as number, 1.98, fz as number);
    g.add(fr);
  });

  // Side pantry shelf (right wall)
  addBox(g, 1.6, 2.9, 4.8, 8.35, 1.45, -0.2, cabMat);
  addBox(g, 1.7, 0.16, 5.0, 8.35, 2.96, -0.2, counterMat);
  g.add(buildPottedPlant(8.0, 5.2, 0.95));
}

function buildBathroomProps(g: THREE.Group, maxAniso: number): void {
  const porcelain = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.16, metalness: 0.08 });
  const teal = new THREE.MeshStandardMaterial({ color: '#14b8a6', roughness: 0.55 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.16, metalness: 0.9 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.08, metalness: 0.92 });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.1, metalness: 0.12 });

  // Cozy bath mat
  const rugTex = createRugTexture('#0d9488', '#ccfbf1', '#fde68a', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.045, 2.2),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 }),
  );
  rug.position.set(-5.9, 0.022, -4.6);
  rug.receiveShadow = true;
  g.add(rug);

  g.add(buildWindow(0.0, 3.0, -9.85, 0, '#bae6fd'));

  // Bathtub (top-left: matches collider minX:-9.1 maxX:-3.2 minZ:-9.1 maxZ:-6.1)
  const tub = new THREE.Group();
  tub.position.set(-6.15, 0, -7.6);
  addBox(tub, 5.5, 1.25, 2.6, 0, 0.625, 0, porcelain);
  addBox(tub, 4.9, 0.08, 2.0, 0, 1.24, 0, waterMat, false, false);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 8, 12, Math.PI), chrome);
  rim.position.set(2.3, 1.55, 0);
  rim.rotation.y = Math.PI / 2;
  tub.add(rim);
  g.add(tub);

  // Vanity sink + mirror (top-right: matches collider minX:2.2 maxX:8.2 minZ:-9.1 maxZ:-6.6)
  addBox(g, 5.6, 1.75, 2.1, 5.2, 0.875, -7.85, teal);
  addBox(g, 5.8, 0.18, 2.3, 5.2, 1.82, -7.85, porcelain);
  // Twin inset vanity doors, slim brass pulls and a recessed oval basin.
  const vanityDoor = new THREE.MeshStandardMaterial({ color: '#0f9488', roughness: 0.68 });
  for (const x of [3.85, 5.2, 6.55]) {
    addSoftBox(g, 1.18, 1.42, 0.07, x, 0.9, -6.76, vanityDoor, 0.035, false);
    addBox(g, 0.045, 0.42, 0.045, x + 0.42, 0.92, -6.7, chrome, false, false);
  }
  const basin = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 14), porcelain);
  basin.scale.set(1.0, 0.16, 0.62);
  basin.position.set(5.2, 1.94, -7.75);
  basin.castShadow = true;
  g.add(basin);
  addBox(g, 0.12, 0.34, 0.12, 5.2, 2.08, -7.08, chrome, false, false);
  const basinTap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 18, Math.PI), chrome);
  basinTap.rotation.z = Math.PI;
  basinTap.position.set(5.2, 2.3, -7.12);
  g.add(basinTap);
  // Framed mirror with two small wall lights.
  const mirrorFrame = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.42, metalness: 0.12 });
  addBox(g, 3.65, 2.25, 0.16, 5.2, 3.35, -9.82, mirrorFrame);
  addBox(g, 3.32, 1.92, 0.17, 5.2, 3.35, -9.7, mirrorMat, false, false);
  for (const x of [3.05, 7.35]) {
    addBox(g, 0.22, 0.62, 0.18, x, 3.35, -9.55, chrome, false, false);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#fde68a', emissiveIntensity: 0.3, roughness: 0.3 }));
    bulb.position.set(x, 3.35, -9.42);
    g.add(bulb);
  }

  // Shower riser, overhead shower head and a tempered-glass splash screen beside the tub.
  const showerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.45, 12), chrome);
  showerPipe.position.set(-8.55, 2.25, -8.65);
  g.add(showerPipe);
  const showerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 10), chrome);
  showerArm.rotation.z = Math.PI / 2;
  showerArm.position.set(-8.2, 3.42, -8.65);
  g.add(showerArm);
  const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 18), chrome);
  showerHead.position.set(-7.85, 3.42, -8.65);
  g.add(showerHead);
  const glassScreen = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.25, 2.25), new THREE.MeshPhysicalMaterial({ color: '#c9e5ec', roughness: 0.08, metalness: 0.08, transparent: true, opacity: 0.34, transmission: 0.35, clearcoat: 1 }));
  glassScreen.position.set(-3.42, 1.55, -7.55);
  glassScreen.castShadow = false;
  g.add(glassScreen);

  // Compact toilet suite on the open right-hand side: cistern, ceramic bowl,
  // seat ring and flush button are separate pieces for a readable silhouette.
  const toilet = new THREE.Group();
  toilet.position.set(3.55, 0, 3.35);
  const toiletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, 0.72, 20), porcelain);
  toiletBase.position.y = 0.38;
  toilet.add(toiletBase);
  const toiletBowl = new THREE.Mesh(new THREE.SphereGeometry(0.72, 22, 14), porcelain);
  toiletBowl.scale.set(0.92, 0.48, 1.08);
  toiletBowl.position.set(0, 0.77, -0.12);
  toilet.add(toiletBowl);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.075, 10, 28), chrome);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1, 1.12, 1);
  seat.position.set(0, 0.98, -0.12);
  toilet.add(seat);
  addBox(toilet, 1.12, 1.25, 0.38, 0, 1.42, -0.78, porcelain);
  addBox(toilet, 0.28, 0.06, 0.035, 0, 1.95, -0.57, chrome, false, false);
  g.add(toilet);
  // Wall-mounted toilet roll holder and a visible paper roll.
  addBox(g, 0.12, 0.12, 0.42, 5.1, 1.45, 2.15, chrome, false, false);
  const paperRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 18), porcelain);
  paperRoll.rotation.z = Math.PI / 2;
  paperRoll.position.set(5.1, 1.45, 2.15);
  g.add(paperRoll);

  // Towel cabinet (left wall)
  addBox(g, 1.9, 3.0, 4.2, -8.25, 1.5, 0.5, porcelain);
  addBox(g, 1.5, 0.34, 2.2, -8.2, 3.16, -0.3, new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.92 }));
  addBox(g, 1.5, 0.34, 1.8, -8.2, 3.16, 1.2, new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.92 }));
  const towelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 10), chrome);
  towelBar.rotation.z = Math.PI / 2;
  towelBar.position.set(-8.0, 2.15, 3.05);
  g.add(towelBar);
  for (const x of [-8.95, -7.05]) addBox(g, 0.12, 0.18, 0.12, x, 2.15, 3.05, chrome, false, false);

  // Hamper bench (right wall)
  addBox(g, 1.8, 1.45, 3.8, 8.25, 0.725, 0.3, new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.82 }));
  g.add(buildPottedPlant(8.0, 5.1, 0.95));
}

function buildGarageProps(g: THREE.Group, maxAniso: number): void {
  const steelDark = new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.45, metalness: 0.72 });
  const redCab = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.3, metalness: 0.48 });
  const woodTop = new THREE.MeshStandardMaterial({ color: '#a46e44', roughness: 0.78 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.92, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.85 });
  const hazardMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.5 });

  // Roll-up garage door panel detail on left wall
  const door = new THREE.Group();
  door.position.set(-9.82, 0, -4.6);
  for (let i = 0; i < 6; i++) {
    addBox(door, 0.14, 0.56, 5.6, 0, 0.38 + i * 0.62, 0, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45, metalness: 0.35 }), false, true);
  }
  g.add(door);

  // Utility workshop rug
  const rugTex = createRugTexture('#374151', '#eab308', '#9ca3af', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.04, 2.0),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }),
  );
  rug.position.set(-3.2, 0.02, -5.0);
  rug.receiveShadow = true;
  g.add(rug);

  // Workbench + Pegboard (back wall left-center)
  addBox(g, 6.6, 1.55, 2.1, -3.3, 0.775, -7.95, steelDark);
  addBox(g, 6.8, 0.2, 2.35, -3.3, 1.65, -7.95, woodTop);
  addBox(g, 6.4, 2.1, 0.14, -3.3, 3.1, -9.82, new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.88 }), false, true);
  addBox(g, 6.4, 0.14, 0.2, -3.3, 4.18, -9.8, hazardMat, false, false);

  // Individual workshop tools mounted on the pegboard instead of a blank panel.
  const toolSteel = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.32, metalness: 0.82 });
  const toolHandle = new THREE.MeshStandardMaterial({ color: '#dc6b22', roughness: 0.68 });
  for (let i = 0; i < 5; i++) {
    const x = -5.65 + i * 1.15;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9 + (i % 2) * 0.25, 8), toolSteel);
    shaft.position.set(x, 3.0, -9.57);
    shaft.rotation.z = (i - 2) * 0.08;
    g.add(shaft);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.28, 8), toolHandle);
    handle.position.set(x, 2.48 - (i % 2) * 0.12, -9.57);
    g.add(handle);
  }
  // Small wall-mounted parts tray with labelled compartments.
  const trayMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.45 });
  addBox(g, 2.1, 0.48, 0.42, 0.75, 3.45, -9.62, trayMat, false, false);
  for (let i = 0; i < 4; i++) {
    addBox(g, 0.035, 0.38, 0.38, -0.05 + i * 0.53, 3.45, -9.38, rimMat, false, false);
  }

  // Red rolling tool cabinet (back-right)
  addBox(g, 3.4, 2.4, 1.9, 4.5, 1.2, -8.05, redCab);
  for (let i = 0; i < 4; i++) {
    addBox(g, 2.9, 0.08, 0.12, 4.5, 0.55 + i * 0.5, -7.06, rimMat, false);
  }

  // Stacked spare tires (right wall)
  for (let i = 0; i < 3; i++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.28, 12, 20), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(8.0, 0.28 + i * 0.54, 0.0);
    tire.castShadow = true;
    g.add(tire);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 16), rimMat);
  hub.position.set(8.0, 1.38, 0.0);
  g.add(hub);

  // Metal storage rack (left wall)
  addBox(g, 1.8, 3.3, 4.4, -8.25, 1.65, 0.1, steelDark);
  addBox(g, 1.5, 0.55, 1.2, -8.2, 2.0, -0.9, new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }));
  addBox(g, 1.5, 0.55, 1.2, -8.2, 2.0, 0.8, new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.45 }));
  g.add(buildWallClock(7.5, 3.7, -9.82, '#ca8a04'));
}

function buildDiningProps(g: THREE.Group, maxAniso: number): void {
  const walnut = new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.58 });
  const cream = new THREE.MeshStandardMaterial({ color: '#f8efe2', roughness: 0.72 });
  const burgundy = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.85 });
  const gold = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.82, roughness: 0.25 });

  const rugTex = createRugTexture('#9f1239', '#fef3c7', '#fbbf24', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.04, 5.4),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 }),
  );
  rug.position.set(0, 0.02, -0.8);
  rug.receiveShadow = true;
  g.add(rug);

  g.add(buildWindow(-5.8, 3.2, -9.85, 0, '#ffe7be'));
  g.add(buildFramedArt(5.8, 3.1, -9.85, 0, '#fef3c7', '#fb923c'));

  // Center Dining Table (collider minX:-2.8 maxX:2.8 minZ:-2.3 maxZ:0.7)
  addBox(g, 5.4, 0.2, 2.8, 0, 1.55, -0.8, walnut);
  [[-2.3, -1.9], [2.3, -1.9], [-2.3, 0.3], [2.3, 0.3]].forEach(([lx, lz]) => {
    addBox(g, 0.22, 1.5, 0.22, lx, 0.75, lz, walnut);
  });
  // Runner + flower centerpiece
  addBox(g, 4.6, 0.03, 0.72, 0, 1.67, -0.8, burgundy, false);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 12), gold);
  vase.position.set(0, 1.88, -0.8);
  g.add(vase);
  const bouquet = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.75 }));
  bouquet.position.set(0, 2.18, -0.8);
  g.add(bouquet);

  // Sideboard (back wall)
  addBox(g, 8.8, 1.65, 1.9, 0, 0.825, -8.15, walnut);
  addBox(g, 9.0, 0.16, 2.05, 0, 1.72, -8.15, cream);
  addBox(g, 0.12, 0.48, 0.12, -2.0, 1.15, -7.15, gold, false);
  addBox(g, 0.12, 0.48, 0.12, 2.0, 1.15, -7.15, gold, false);

  // Left display stand + plant
  addBox(g, 2.0, 1.2, 3.6, -8.1, 0.6, -1.2, cream);
  g.add(buildPottedPlant(-8.1, -1.2, 0.92));

  // Right hutch cabinet
  addBox(g, 1.8, 3.2, 4.4, 8.25, 1.6, -0.8, walnut);
  addBox(g, 1.4, 0.9, 3.6, 7.6, 2.35, -0.8, new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.3 }));
}

function buildPlayroomProps(
  g: THREE.Group,
  maxAniso: number,
  pc: RoomCustomState['playroom'],
): void {
  const toyBlue = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.55 });
  const toyYellow = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.55 });
  const toyPurple = new THREE.MeshStandardMaterial({ color: '#a855f7', roughness: 0.6 });
  const toyPink = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.78 });
  const wood = new THREE.MeshStandardMaterial({ color: '#a46e44', roughness: 0.72 });

  const matOpt = findOption(PLAYROOM_MATS, pc.mat);
  const beanOpt = findOption(PLAYROOM_BEANBAGS, pc.beanbag);

  // Colorful foam playmat (customizable!)
  const rugTex = createRugTexture(matOpt.hex, matOpt.accent ?? '#fef08a', '#38bdf8', maxAniso);
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.05, 6.2),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 }),
  );
  mat.position.set(0, 0.025, 0.6);
  mat.receiveShadow = true;
  g.add(mat);

  g.add(buildWindow(0.0, 3.2, -9.85, 0, '#bae6fd'));
  g.add(buildFramedArt(-6.2, 3.0, -9.85, 0, '#dbeafe', '#facc15'));
  g.add(buildWallClock(6.2, 3.2, -9.85, '#9333ea'));

  // Rearrangeable blocks table & toy shelf
  const tableX = pc.toyShelfSwapped ? 4.4 : -3.3;
  const shelfX = pc.toyShelfSwapped ? -4.3 : 5.3;

  // Child-height craft table with rounded timber top, painted edge and sturdy legs.
  const craft = new THREE.Group();
  craft.position.set(tableX, 0, -7.8);
  addSoftBox(craft, 5.55, 0.18, 2.42, 0, 1.2, 0, toyYellow, 0.12);
  addSoftBox(craft, 5.34, 0.9, 2.12, 0, 0.66, 0, wood, 0.1);
  for (const x of [-2.35, 2.35]) for (const z of [-0.82, 0.82]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.58, 8), wood);
    leg.position.set(x, 0.29, z);
    leg.castShadow = true;
    craft.add(leg);
  }
  // Three colorful rounded building blocks and a little pencil cup.
  const blockMats = [toyBlue, toyPurple, toyPink];
  [[-1.5, -0.1], [-0.75, -0.24], [0.05, 0.02]].forEach(([x, z], i) => {
    const block = addSoftBox(craft, 0.48, 0.46, 0.48, x, 1.51, z, blockMats[i], 0.07);
    block.rotation.y = (i - 1) * 0.12;
  });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.36, 12), toyPurple);
  cup.position.set(1.9, 1.47, -0.3);
  craft.add(cup);
  for (let i = 0; i < 3; i++) {
    const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 6), [toyBlue, toyPink, toyYellow][i]);
    pencil.position.set(1.82 + i * 0.07, 1.82, -0.3);
    pencil.rotation.z = (i - 1) * 0.12;
    craft.add(pencil);
  }
  g.add(craft);

  // Open toy shelving: visible cubbies, rounded side panels and labeled storage bins.
  const shelf = new THREE.Group();
  shelf.position.set(shelfX, 0, -8.05);
  const shelfWood = new THREE.MeshStandardMaterial({ color: '#8b5b36', roughness: 0.78 });
  const shelfBack = new THREE.MeshStandardMaterial({ color: '#d6b58a', roughness: 0.9 });
  addSoftBox(shelf, 4.72, 2.55, 1.72, 0, 1.3, 0, shelfWood, 0.08);
  addSoftBox(shelf, 4.48, 2.32, 0.08, 0, 1.34, 0.89, shelfBack, 0.025, false);
  for (const y of [0.55, 1.35, 2.15]) {
    addSoftBox(shelf, 4.52, 0.1, 1.58, 0, y, 0, shelfWood, 0.035);
  }
  for (const x of [-1.5, 0, 1.5]) {
    addSoftBox(shelf, 0.1, 2.25, 1.58, x, 1.32, 0, shelfWood, 0.035);
  }
  const binMats = [toyBlue, toyYellow, toyPink, toyPurple];
  for (let i = 0; i < 4; i++) {
    const bin = addSoftBox(shelf, 0.82, 0.48, 0.72, -1.9 + i * 1.22, 0.86, 0.18, binMats[i], 0.08);
    bin.rotation.y = (i % 2 ? 0.035 : -0.035);
    addSoftBox(shelf, 0.48, 0.045, 0.035, -1.9 + i * 1.22, 0.91, 0.56, new THREE.MeshStandardMaterial({ color: '#fff7e6', roughness: 0.9 }), 0.015, false);
  }
  // A small plush and stacked books on the upper cubbies.
  const plush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: '#b77945', roughness: 1 }));
  plush.position.set(-0.72, 1.88, 0.12);
  plush.castShadow = true;
  shelf.add(plush);
  for (let i = 0; i < 3; i++) {
    const book = addSoftBox(shelf, 0.62, 0.12, 0.42, 0.72 + i * 0.06, 1.88 + i * 0.13, 0.12, [toyBlue, toyPink, toyYellow][i], 0.025);
    book.rotation.z = (i - 1) * 0.06;
  }
  g.add(shelf);

  // Cozy Beanbag (customizable color!)
  const bean = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 14),
    new THREE.MeshStandardMaterial({ color: beanOpt.hex, roughness: 0.85 }),
  );
  bean.scale.set(1.05, 0.65, 1.1);
  bean.position.set(-7.8, 0.68, -0.1);
  bean.castShadow = true;
  g.add(bean);

  // Right low bookcase with visible shelves, colorful books and rounded edges.
  const bookcase = new THREE.Group();
  bookcase.position.set(8.25, 0, 0.2);
  addSoftBox(bookcase, 1.55, 2.18, 3.72, 0, 1.1, 0, wood, 0.07);
  const shelfBoard = new THREE.MeshStandardMaterial({ color: '#c18a55', roughness: 0.78 });
  for (const y of [0.38, 1.08, 1.78]) addSoftBox(bookcase, 1.42, 0.09, 3.55, -0.02, y, 0, shelfBoard, 0.025);
  const bookColors = ['#2563eb', '#ef4444', '#facc15', '#16a34a', '#a855f7', '#f97316'];
  for (let i = 0; i < bookColors.length; i++) {
    const book = addSoftBox(bookcase, 0.42, 0.48 + (i % 2) * 0.12, 0.13, -0.03, 0.68 + (i % 3) * 0.7, -1.22 + i * 0.46, new THREE.MeshStandardMaterial({ color: bookColors[i], roughness: 0.86 }), 0.025);
    book.rotation.z = (i % 2 ? 0.06 : -0.04);
  }
  g.add(bookcase);
  g.add(buildPottedPlant(8.0, 5.2, 0.85));

  // Addon: Magic Striped Teepee Tent (back-left corner)
  if (pc.activeAddons.includes('teepeeTent')) {
    const tent = new THREE.Group();
    tent.position.set(-7.9, 0, -6.9);
    const canvas = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 3.6, 4),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9 }),
    );
    canvas.position.y = 1.8;
    canvas.rotation.y = Math.PI / 4;
    canvas.castShadow = true;
    tent.add(canvas);
    const stripeBand = new THREE.Mesh(
      new THREE.ConeGeometry(1.38, 1.0, 4),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.85 }),
    );
    stripeBand.position.y = 2.6;
    stripeBand.rotation.y = Math.PI / 4;
    tent.add(stripeBand);
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.6, 3),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.6 }),
    );
    flag.position.set(0.22, 3.85, 0);
    flag.rotation.z = -Math.PI / 2;
    tent.add(flag);
    g.add(tent);
  }

  // Addon: Retro Arcade Machine (left wall behind beanbag)
  if (pc.activeAddons.includes('arcadeMachine')) {
    const arc = new THREE.Group();
    arc.position.set(-8.6, 0, 4.2);
    arc.rotation.y = Math.PI / 2;
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.45, metalness: 0.2 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.85,
      roughness: 0.15,
    });
    const marqueeMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#f59e0b',
      emissiveIntensity: 0.85,
    });
    addBox(arc, 1.45, 3.35, 1.3, 0, 1.675, 0, bodyMat);
    addBox(arc, 1.2, 0.9, 0.12, 0, 2.25, 0.64, screenMat, false);
    addBox(arc, 1.32, 0.38, 0.2, 0, 3.08, 0.66, marqueeMat, false);
    addBox(arc, 1.42, 0.22, 0.6, 0, 1.55, 0.72, new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.5 }));
    const stick = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 }),
    );
    stick.position.set(-0.35, 1.82, 0.82);
    arc.add(stick);
    g.add(arc);
  }

  // Addon: Colorful Globe Fairy Lights
  if (pc.activeAddons.includes('fairyLights')) {
    g.add(buildFairyLightsGroup(true));
  }

  // Addon: Wall Chalkboard
  if (pc.activeAddons.includes('chalkboard')) {
    const board = new THREE.Group();
    board.position.set(-9.82, 2.65, -3.5);
    board.rotation.y = Math.PI / 2;
    addBox(board, 3.8, 2.2, 0.14, 0, 0, 0, wood, false);
    addBox(board, 3.45, 1.85, 0.16, 0, 0, 0.02, new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.9 }), false);
    addBox(board, 3.6, 0.12, 0.28, 0, -1.04, 0.1, wood, false);
    g.add(board);
  }

  // Addon: Indoor Mini Slide
  if (pc.activeAddons.includes('miniSlide')) {
    const sl = new THREE.Group();
    sl.position.set(5.4, 0, 3.8);
    sl.rotation.y = -Math.PI / 4;
    const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.42 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.42 });
    addBox(sl, 1.35, 1.65, 1.25, -1.0, 0.825, 0, redMat);
    const ramp = addBox(sl, 1.1, 0.18, 2.8, 0.4, 0.78, 0, yellowMat);
    ramp.rotation.y = Math.PI / 2;
    ramp.rotation.x = 0.55;
    g.add(sl);
  }
}

function buildRooftopProps(g: THREE.Group, maxAniso: number): THREE.Group[] {
  const deckTex = createWoodFloorTexture('#c4a484', '#7a5a3a', maxAniso, 5);
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.85 }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.receiveShadow = true;
  g.add(deck);

  const railMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5, metalness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4d2b', roughness: 0.75 });
  const lightBulbMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
  });

  // Low rooftop parapet rail
  addBox(g, 20.6, 1.05, 0.45, 0, 0.525, -10.1, railMat);
  addBox(g, 0.45, 1.05, 20.6, -10.1, 0.525, 0, railMat);
  addBox(g, 0.45, 1.05, 20.6, 10.1, 0.525, 0, railMat);
  addBox(g, 20.6, 0.22, 0.4, 0, 0.11, 10.1, railMat);

  // Back pergola frame + festive string lights!
  [[-4.2, -8.8], [4.2, -8.8]].forEach(([px, pz]) => {
    addBox(g, 0.36, 4.4, 0.36, px, 2.2, pz, woodMat);
  });
  addBox(g, 9.2, 0.26, 0.42, 0, 4.45, -8.8, woodMat);
  for (let i = 0; i < 9; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), lightBulbMat);
    bulb.position.set(-3.6 + i * 0.9, 4.18, -8.8);
    g.add(bulb);
  }

  // Lounge bench under pergola
  addBox(g, 6.2, 0.55, 1.85, 0, 0.275, -7.5, woodMat);
  addBox(g, 6.0, 0.28, 1.65, 0, 0.68, -7.5, new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
  addBox(g, 6.2, 0.85, 0.25, 0, 1.05, -8.35, woodMat);

  // Planter boxes (back-left & back-right)
  [[-7.3, -7.1], [7.3, -7.1]].forEach(([px, pz]) => {
    addBox(g, 2.8, 0.72, 2.2, px, 0.36, pz, woodMat);
    g.add(buildPottedPlant(px - 0.55, pz, 0.88));
    g.add(buildPottedPlant(px + 0.55, pz, 0.75));
  });

  // Low center coffee table
  addBox(g, 2.8, 0.68, 1.9, 0, 0.34, -0.2, woodMat);
  addBox(g, 3.0, 0.14, 2.1, 0, 0.72, -0.2, new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 }));

  // Distant soft city skyline silhouettes
  const skyBldg = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9 });
  [[-16, -24, 6, 12], [-7, -26, 7, 16], [4, -25, 8, 13], [14, -23, 6, 18]].forEach(([bx, bz, bw, bh]) => {
    addBox(g, bw, bh, 5, bx, bh * 0.5 - 6, bz, skyBldg, false, false);
  });

  // Puffy drifting sky clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
  [[-11, 10, -16], [7, 12, -20], [16, 9, -12]].forEach(([x, y, z]) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10), cloudMat);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), cloudMat);
    s2.position.set(1.6, -0.2, 0.2);
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), cloudMat);
    s3.position.set(-1.5, -0.3, -0.1);
    cg.add(s1, s2, s3);
    g.add(cg);
    clouds.push(cg);
  });
  return clouds;
}

function buildRoyalRugDecoration(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const royalTex = createRugTexture('#7e22ce', '#fde047', '#f59e0b', maxAniso);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.055, 5.2),
    new THREE.MeshStandardMaterial({ map: royalTex, roughness: 0.85, metalness: 0.08 }),
  );
  rug.position.set(0, 0.032, 0.8);
  rug.receiveShadow = true;
  g.add(rug);
  g.visible = false;
  return g;
}

function buildTrophyDecoration(isOutdoor: boolean): THREE.Group {
  const g = new THREE.Group();
  // Safe scenic spot that doesn't block player paths
  g.position.set(isOutdoor ? 0.0 : -0.2, 0, isOutdoor ? -5.6 : -9.0);
  if (!isOutdoor) g.position.set(0.0, 3.8, -9.55);

  const wood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.55 });
  const gold = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    metalness: 0.9,
    roughness: 0.18,
    emissive: '#92400e',
    emissiveIntensity: 0.18,
  });

  if (isOutdoor) {
    addBox(g, 1.2, 1.1, 1.2, 0, 0.55, 0, wood);
  } else {
    addBox(g, 2.0, 0.16, 0.72, 0, 0, 0, wood);
  }

  const baseY = isOutdoor ? 1.1 : 0.08;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.24, 14), wood);
  ped.position.y = baseY + 0.12;
  g.add(ped);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.32, 12), gold);
  stem.position.y = baseY + 0.36;
  g.add(stem);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.18, 0.46, 16), gold);
  cup.position.y = baseY + 0.72;
  g.add(cup);

  [-0.4, 0.4].forEach((sx) => {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.036, 8, 12, Math.PI), gold);
    ear.position.set(sx, baseY + 0.72, 0);
    ear.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(ear);
  });

  g.visible = false;
  return g;
}

function buildPartyBuntingDecoration(isOutdoor: boolean): THREE.Group {
  const g = new THREE.Group();
  const colors = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#f97316', '#a855f7'];
  const yBase = isOutdoor ? 2.25 : 4.65;
  const zPos = isOutdoor ? -9.8 : -9.65;

  const ropeMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9 });
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 18.2, 8), ropeMat);
  rope.rotation.z = Math.PI / 2;
  rope.position.set(0, yBase, zPos);
  g.add(rope);

  const count = 14;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = -8.4 + t * 16.8;
    const dip = Math.sin(t * Math.PI) * 0.65;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.68, 3),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.6 }),
    );
    flag.rotation.x = Math.PI;
    flag.position.set(x, yBase - 0.34 - dip, zPos + 0.05);
    g.add(flag);
  }

  // Side wall banner (indoor only)
  if (!isOutdoor) {
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const z = -7.6 + t * 15.2;
      const dip = Math.sin(t * Math.PI) * 0.45;
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.62, 3),
        new THREE.MeshStandardMaterial({ color: colors[(i + 2) % colors.length], roughness: 0.6 }),
      );
      flag.rotation.x = Math.PI;
      flag.rotation.y = Math.PI / 2;
      flag.position.set(-9.65, yBase - 0.32 - dip, z);
      g.add(flag);
    }
  }

  g.visible = false;
  return g;
}

function buildPs5Prop(levelId: string): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.05 });
  const blackMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2, metalness: 0.45 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 1.2,
  });

  // Standing PS5 console (sleek white plates + black core + glowing blue strip)
  addBox(g, 0.34, 1.02, 0.72, 0, 0.51, 0, blackMat);
  addBox(g, 0.09, 1.08, 0.78, -0.18, 0.54, 0, whiteMat);
  addBox(g, 0.09, 1.08, 0.78, 0.18, 0.54, 0, whiteMat);
  addBox(g, 0.06, 0.85, 0.08, -0.12, 0.56, 0.35, ledMat, false);
  addBox(g, 0.06, 0.85, 0.08, 0.12, 0.56, 0.35, ledMat, false);

  // DualSense controller beside it
  const pad = new THREE.Group();
  pad.position.set(-0.42, 0.08, 0.42);
  addBox(pad, 0.34, 0.08, 0.2, 0, 0, 0, whiteMat);
  addBox(pad, 0.1, 0.1, 0.22, -0.15, -0.02, 0.08, blackMat);
  addBox(pad, 0.1, 0.1, 0.22, 0.15, -0.02, 0.08, blackMat);
  g.add(pad);

  if (levelId === 'living') {
    g.position.set(8.2, 0.96, -1.65);
  } else if (levelId === 'playroom') {
    g.position.set(5.4, 2.6, -7.8);
  } else if (levelId === 'bedroom') {
    g.position.set(7.9, 1.56, -0.8);
  } else {
    g.position.set(-8.2, 0.0, -7.2);
  }
  g.visible = false;
  return g;
}

function buildGamingPcProp(levelId: string, pcScreenTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.28, metalness: 0.6 });
  const rgbMat = new THREE.MeshStandardMaterial({
    color: '#06b6d4',
    emissive: '#06b6d4',
    emissiveIntensity: 1.0,
  });
  const rgbPink = new THREE.MeshStandardMaterial({
    color: '#f472b6',
    emissive: '#db2777',
    emissiveIntensity: 0.9,
  });

  // RGB PC Tower
  addBox(g, 0.56, 1.25, 0.95, 0.72, 0.625, 0, darkMat);
  addBox(g, 0.06, 1.05, 0.06, 0.44, 0.62, 0.46, rgbMat, false);
  addBox(g, 0.06, 0.85, 0.6, 0.43, 0.62, 0.05, rgbPink, false);

  // Curved Monitor + stand
  addBox(g, 0.45, 0.08, 0.36, -0.25, 0.04, -0.1, darkMat);
  addBox(g, 0.12, 0.52, 0.12, -0.25, 0.3, -0.16, darkMat);
  addBox(g, 1.38, 0.86, 0.1, -0.25, 0.78, -0.12, darkMat);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.72),
    new THREE.MeshBasicMaterial({ map: pcScreenTex }),
  );
  screen.position.set(-0.25, 0.78, -0.065);
  g.add(screen);

  // Mechanical keyboard + mouse
  addBox(g, 0.72, 0.06, 0.26, -0.32, 0.03, 0.34, darkMat);
  addBox(g, 0.64, 0.02, 0.18, -0.32, 0.065, 0.34, rgbMat, false);
  addBox(g, 0.14, 0.06, 0.2, 0.2, 0.03, 0.34, rgbPink, false);

  if (levelId === 'bedroom') {
    g.position.set(8.05, 1.56, 0.7);
    g.rotation.y = -Math.PI / 2;
  } else if (levelId === 'living') {
    g.position.set(8.2, 0.96, 1.5);
    g.rotation.y = -Math.PI / 2;
  } else if (levelId === 'playroom') {
    g.position.set(-3.3, 1.28, -7.8);
  } else {
    g.position.set(6.4, 0.0, -7.5);
  }
  g.visible = false;
  return g;
}

function buildFoodTrayProp(levelId: string): THREE.Group {
  const g = new THREE.Group();
  const trayMat = new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.45 });
  addBox(g, 1.55, 0.08, 1.15, 0, 0.04, 0, trayMat);

  // Mini pizza box & slice
  addBox(g, 0.68, 0.12, 0.68, -0.36, 0.14, -0.15, new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.8 }));
  addBox(g, 0.56, 0.06, 0.56, -0.36, 0.22, -0.15, new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.65 }));

  // Juice carton
  addBox(g, 0.26, 0.52, 0.26, 0.42, 0.34, -0.25, new THREE.MeshStandardMaterial({ color: '#fb923c', roughness: 0.5 }));

  // Fruit bowl with colorful fruit spheres
  const apple = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }),
  );
  apple.position.set(0.28, 0.2, 0.24);
  const orange = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.55 }),
  );
  orange.position.set(0.02, 0.2, 0.3);
  const lime = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.5 }),
  );
  lime.position.set(0.5, 0.18, 0.18);
  g.add(apple, orange, lime);

  if (levelId === 'living') {
    g.position.set(0, 0.8, -2.2);
  } else if (levelId === 'dining') {
    g.position.set(0, 1.48, -0.5);
  } else if (levelId === 'kitchen') {
    g.position.set(0, 1.38, -7.8);
  } else if (levelId === 'rooftop') {
    g.position.set(0, 0.79, -0.2);
  } else {
    g.position.set(0.5, 0.0, 5.2);
  }
  g.visible = false;
  return g;
}

function buildSoccerBallProp(levelId: string): THREE.Group {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }),
  );
  ball.position.y = 0.36;
  ball.castShadow = true;
  g.add(ball);

  const patchMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6 });
  [[0, 0.36, 0.33], [0.3, 0.44, 0.12], [-0.3, 0.44, 0.12], [0, 0.68, 0]].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), patchMat);
    p.position.set(px, py, pz);
    g.add(p);
  });

  if (levelId === 'garden') g.position.set(-2.4, 0, 5.6);
  else if (levelId === 'playroom') g.position.set(-5.8, 0, 3.6);
  else g.position.set(5.6, 0, 5.8);
  g.visible = false;
  return g;
}

function buildStorageProps(g: THREE.Group, maxAniso: number): void {
  const cardboardA = new THREE.MeshStandardMaterial({ color: '#b78958', roughness: 0.9 });
  const cardboardB = new THREE.MeshStandardMaterial({ color: '#9c7248', roughness: 0.92 });
  const cardboardC = new THREE.MeshStandardMaterial({ color: '#cda374', roughness: 0.88 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#e7d5a8', roughness: 0.7 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.65 });
  const woodCrate = new THREE.MeshStandardMaterial({ color: '#78502d', roughness: 0.86 });
  const blueBin = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.55 });
  const redBin = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.55 });
  const amberBin = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.55 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.42, metalness: 0.68 });
  const rugTex = createRugTexture('#7c2d12', '#d97706', '#fef3c7', maxAniso);

  const addCarton = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    ry: number,
    mat: THREE.Material,
  ) => {
    const m = addBox(g, w, h, d, x, y + h / 2, z, mat);
    m.rotation.y = ry;
    const tape = addBox(g, w * 0.2, h + 0.02, d + 0.02, x, y + h / 2, z, tapeMat, false, false);
    tape.rotation.y = ry;
  };

  // Old dusty hallway rug runner
  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.04, 10.5),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 }),
  );
  runner.position.set(0, 0.02, -0.5);
  runner.receiveShadow = true;
  g.add(runner);

  // Back-wall vent + dusty wooden attic ladder leaning on back wall
  addBox(g, 2.2, 0.9, 0.14, 0, 3.8, -9.84, darkMetal, false, true);
  const ladder = new THREE.Group();
  ladder.position.set(0.0, 0, -9.2);
  ladder.rotation.x = -0.22;
  addBox(ladder, 0.14, 4.4, 0.14, -0.65, 2.2, 0, woodCrate);
  addBox(ladder, 0.14, 4.4, 0.14, 0.65, 2.2, 0, woodCrate);
  for (let i = 0; i < 6; i++) {
    addBox(ladder, 1.3, 0.1, 0.1, 0, 0.5 + i * 0.65, 0, woodCrate);
  }
  g.add(ladder);

  // Two tall industrial metal racks along back wall packed with overlapping clutter
  [-5.85, 5.85].forEach((rx, sideIdx) => {
    [-3.1, 0, 3.1].forEach((ox) => {
      [-0.85, 0.85].forEach((oz) => {
        addBox(g, 0.16, 4.2, 0.16, rx + ox, 2.1, -8.2 + oz, steelMat);
      });
    });
    [0.25, 1.55, 2.85, 4.1].forEach((sy) => {
      addBox(g, 6.5, 0.12, 2.0, rx, sy, -8.2, steelMat);
    });
    // Pack overlapping boxes & bins across shelves
    addCarton(1.4, 1.0, 1.25, rx - 2.0, 0.31, -8.1, 0.12, cardboardA);
    addCarton(1.2, 0.85, 1.15, rx - 0.5, 0.31, -8.0, -0.18, cardboardB);
    addBox(g, 1.5, 0.9, 1.25, rx + 1.4, 0.76, -8.15, sideIdx === 0 ? blueBin : redBin);
    addCarton(1.3, 0.95, 1.2, rx - 1.6, 1.61, -8.2, -0.2, cardboardC);
    addBox(g, 1.2, 0.75, 1.1, rx + 0.1, 1.98, -8.1, amberBin);
    addCarton(1.5, 1.05, 1.2, rx + 1.8, 1.61, -8.15, 0.16, cardboardB);
    addCarton(1.4, 0.95, 1.2, rx - 1.2, 2.91, -8.1, 0.25, cardboardA);
    addBox(g, 1.3, 0.8, 1.1, rx + 0.8, 3.31, -8.2, sideIdx === 0 ? redBin : blueBin);
    addCarton(1.1, 0.7, 1.0, rx + 2.1, 2.91, -8.0, -0.35, cardboardC);
  });

  // Left wall crate maze cluster (matching collider x:-9.3..-6.9, z:-3.2..2.6)
  addCarton(1.8, 1.4, 1.9, -8.1, 0, -2.0, 0.08, woodCrate);
  addCarton(1.5, 1.1, 1.5, -8.0, 1.4, -1.8, -0.22, cardboardA);
  addCarton(1.7, 1.2, 1.7, -8.1, 0, 0.2, -0.12, cardboardB);
  addBox(g, 1.5, 0.95, 1.4, -8.1, 1.67, 0.3, blueBin);
  addCarton(1.6, 1.5, 1.6, -8.1, 0, 1.9, 0.22, cardboardC);
  addCarton(1.1, 0.8, 1.1, -8.0, 1.5, 1.8, -0.3, cardboardA);

  // Right wall stacked boxes & rolled carpets (matching collider x:6.9..9.3, z:-3.0..2.8)
  addCarton(1.9, 1.3, 1.8, 8.1, 0, -1.9, -0.14, cardboardB);
  addBox(g, 1.5, 0.85, 1.3, 8.0, 1.72, -1.9, amberBin);
  addCarton(1.6, 1.2, 1.6, 8.1, 0, 0.2, 0.16, woodCrate);
  addCarton(1.3, 0.9, 1.3, 8.0, 1.2, 0.25, -0.25, cardboardC);
  // Leaning rolled carpets
  [0, 1].forEach((i) => {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 3.2, 14),
      new THREE.MeshStandardMaterial({ color: i === 0 ? '#7c2d12' : '#1e3a8a', roughness: 0.92 }),
    );
    roll.position.set(7.7 + i * 0.52, 1.55, 2.0 - i * 0.35);
    roll.rotation.z = 0.12 - i * 0.08;
    roll.castShadow = true;
    g.add(roll);
  });

  // Center-left overlapping pallet island (matching collider x:-4.2..-1.6, z:-2.6..-0.4)
  addBox(g, 2.5, 0.22, 2.0, -2.9, 0.11, -1.5, woodCrate);
  addCarton(1.25, 1.15, 1.15, -3.4, 0.22, -1.8, 0.28, cardboardA);
  addCarton(1.05, 0.9, 1.0, -2.25, 0.22, -1.2, -0.35, cardboardB);
  addCarton(1.1, 0.78, 1.05, -2.95, 1.37, -1.65, -0.15, cardboardC);
  addBox(g, 0.85, 0.6, 0.8, -2.15, 1.42, -1.25, redBin);

  // Center-right luggage & barrel island (matching collider x:1.6..4.1, z:-2.2..0.2)
  const barrelMat = new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.45, metalness: 0.55 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 1.65, 18), barrelMat);
  barrel.position.set(2.3, 0.825, -1.4);
  barrel.castShadow = true;
  g.add(barrel);
  // Vintage suitcases stacked crookedly
  addBox(g, 1.45, 0.52, 1.05, 3.3, 0.26, -0.8, new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.65 }));
  const case2 = addBox(g, 1.2, 0.42, 0.88, 3.25, 0.73, -0.82, new THREE.MeshStandardMaterial({ color: '#065f46', roughness: 0.65 }));
  case2.rotation.y = 0.38;
  const case3 = addBox(g, 0.95, 0.36, 0.72, 2.45, 1.83, -1.35, amberBin);
  case3.rotation.y = -0.28;

  // Lower-left tucked box pile (matching collider x:-5.4..-3.2, z:1.8..3.6)
  addCarton(1.3, 1.0, 1.25, -4.6, 0, 2.5, -0.24, cardboardB);
  addCarton(1.15, 0.9, 1.05, -3.7, 0, 2.85, 0.35, cardboardA);
  addCarton(0.95, 0.7, 0.95, -4.3, 1.0, 2.6, 0.14, cardboardC);
  addBox(g, 0.78, 0.48, 0.72, -3.7, 1.14, 2.8, blueBin);

  // Lower-right crate & tire cluster (matching collider x:3.2..5.4, z:2.0..3.8)
  addCarton(1.35, 0.95, 1.25, 4.0, 0, 2.9, 0.18, woodCrate);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85 });
  for (let i = 0; i < 2; i++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.2, 10, 18), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(4.8, 0.2 + i * 0.36, 2.65);
    tire.castShadow = true;
    g.add(tire);
  }
  addCarton(1.0, 0.75, 0.95, 4.05, 0.95, 2.9, -0.32, cardboardA);

  // Extra low visual decoy clutter (non-blocking tiny tins, books, rolled hoses, paint cans) to make searching genuinely tricky!
  const decoys: Array<[number, number, string, number]> = [
    [-6.6, -5.8, '#d97706', 0.4],
    [-6.2, -4.6, '#78502d', 0.5],
    [6.3, -5.8, '#2563eb', 0.35],
    [6.1, -4.5, '#b78958', 0.48],
    [-1.2, -3.1, '#9c7248', 0.45],
    [1.1, -2.5, '#dc2626', 0.38],
    [-6.1, 0.6, '#cda374', 0.42],
    [6.2, -0.5, '#475569', 0.36],
    [-6.3, 4.6, '#a16207', 0.44],
    [6.4, 4.6, '#0d9488', 0.38],
    [-2.4, 5.2, '#b78958', 0.4],
    [2.4, 5.0, '#64748b', 0.34],
  ];
  decoys.forEach(([dx, dz, col, s], idx) => {
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
    if (idx % 3 === 0) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.52, s * 0.52, s * 1.15, 12), mat);
      can.position.set(dx, s * 0.57, dz);
      can.castShadow = true;
      g.add(can);
    } else if (idx % 3 === 1) {
      const box = addBox(g, s * 1.4, s * 0.9, s * 1.2, dx, s * 0.45, dz, mat);
      box.rotation.y = (idx * 0.67) % Math.PI;
    } else {
      const stack = addBox(g, s * 1.1, s * 0.45, s * 1.4, dx, s * 0.22, dz, mat);
      stack.rotation.y = -(idx * 0.52) % Math.PI;
    }
  });

  // Glowing vintage cage lamp on back wall
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 1.4 }),
  );
  bulb.position.set(-4.5, 4.6, -9.2);
  const bulb2 = bulb.clone();
  bulb2.position.set(4.5, 4.6, -9.2);
  g.add(bulb, bulb2);
}

function buildPartsRaceProps(g: THREE.Group, maxAniso: number): void {
  // 4 DISTINCT ROOM FLOOR QUADRANTS so players race across ALL rooms at once!
  const bedTex = createWoodFloorTexture('#bf9466', '#7b532d', maxAniso, 3);
  const kitTex = createTileFloorTexture('#fef3c7', '#e5c9a1', '#b59268', maxAniso, 3);
  const livTex = createWoodFloorTexture('#9e6f48', '#52341b', maxAniso, 3);
  const stoTex = createConcreteFloorTexture(maxAniso, 3);

  const addQuad = (x: number, z: number, tex: THREE.CanvasTexture, rough: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(9.9, 9.9),
      new THREE.MeshStandardMaterial({ map: tex, roughness: rough }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.015, z);
    m.receiveShadow = true;
    g.add(m);
  };
  addQuad(-5.0, -5.0, bedTex, 0.8); // Top-left: Bedroom
  addQuad(5.0, -5.0, kitTex, 0.52); // Top-right: Kitchen
  addQuad(-5.0, 5.0, livTex, 0.82); // Bottom-left: Living Room
  addQuad(5.0, 5.0, stoTex, 0.9); // Bottom-right: Storage Room

  // Cutaway interior partition walls (low height 1.6m so sightlines remain crisp!)
  const divMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.78 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 });
  const addDivider = (w: number, d: number, x: number, z: number) => {
    addBox(g, w, 1.55, d, x, 0.775, z, divMat, true, true);
    addBox(g, w + 0.08, 0.14, d + 0.08, x, 1.6, z, capMat, false, true);
  };
  // Matching colliders in levels.ts
  addDivider(0.55, 6.6, 0, -6.1); // Vertical top
  addDivider(0.55, 3.6, 0, 4.6); // Vertical bottom
  addDivider(5.2, 0.55, -6.8, 0); // Horizontal left
  addDivider(5.2, 0.55, 6.8, 0); // Horizontal right

  // Bright gold doorway threshold strips guiding movement between rooms
  const threshMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#eab308',
    emissiveIntensity: 0.25,
    roughness: 0.45,
  });
  addBox(g, 0.6, 0.04, 5.4, 0, 0.025, 0, threshMat, false, true);
  addBox(g, 3.6, 0.04, 0.6, -2.4, 0.025, 0, threshMat, false, true);
  addBox(g, 3.6, 0.04, 0.6, 2.4, 0.025, 0, threshMat, false, true);

  // Miniature iconic furniture in each room corner matching colliders:
  // 1. Bedroom (top-left): cozy blue bed
  addBox(g, 3.2, 0.65, 2.3, -7.25, 0.325, -7.65, new THREE.MeshStandardMaterial({ color: '#7c5331', roughness: 0.75 }));
  addBox(g, 2.95, 0.38, 2.0, -7.25, 0.76, -7.6, new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.85 }));
  addBox(g, 0.9, 0.25, 1.3, -8.2, 0.95, -7.6, new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.9 }));

  // 2. Kitchen (top-right): cream counter & stove
  addBox(g, 3.6, 1.3, 1.9, 7.2, 0.65, -7.9, new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.55 }));
  addBox(g, 3.7, 0.14, 2.05, 7.2, 1.37, -7.9, new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35 }));
  addBox(g, 0.85, 0.08, 0.85, 6.4, 1.47, -7.9, new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.3 }));

  // 3. Living Room (bottom-left): warm sofa
  addBox(g, 2.1, 0.72, 2.7, -7.8, 0.36, 4.0, new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.88 }));
  addBox(g, 0.5, 1.25, 2.7, -8.6, 0.625, 4.0, new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.88 }));

  // 4. Storage Room (bottom-right): stacked crates
  addBox(g, 1.45, 1.2, 1.3, 7.1, 0.6, 3.3, new THREE.MeshStandardMaterial({ color: '#a87c4f', roughness: 0.9 }));
  addBox(g, 1.2, 1.45, 1.35, 8.2, 0.725, 4.1, new THREE.MeshStandardMaterial({ color: '#8a6239', roughness: 0.92 }));
  addBox(g, 1.0, 0.75, 0.95, 7.2, 1.55, 3.3, new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.55 }));

  // Glowing checkered center race ring under the central platform
  const raceRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.52, 32),
    new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }),
  );
  raceRing.rotation.x = -Math.PI / 2;
  raceRing.position.set(0, 0.032, 0);
  g.add(raceRing);

  // Wall signs hinting each back room
  g.add(buildFramedArt(-5.2, 3.3, -9.85, 0, '#dbeafe', '#2563eb'));
  g.add(buildFramedArt(5.2, 3.3, -9.85, 0, '#fef3c7', '#ea580c'));
  g.add(buildWallClock(0, 3.7, -9.82, '#eab308'));
}

export function buildRoom(
  level: LevelConfig,
  maxAnisotropy: number,
  roomCustom: RoomCustomState = defaultRoomCustom,
): RoomBuildResult {
  const disposables: Array<{ dispose: () => void }> = [];
  let clouds: THREE.Group[] = [];
  let group: THREE.Group;

  if (level.id === 'rooftop') {
    group = new THREE.Group();
    clouds = buildRooftopProps(group, maxAnisotropy);
  } else if (level.isOutdoor) {
    group = new THREE.Group();
    clouds = buildGardenProps(group, maxAnisotropy);
  } else {
    let floorTex: THREE.CanvasTexture;
    let floorBumpTex: THREE.CanvasTexture;
    let floorRoughTex: THREE.CanvasTexture | null = null;
    if (level.id === 'bedroom') {
      floorTex = createWoodFloorTexture('#be8c5a', '#6e4520', maxAnisotropy, 4);
      floorBumpTex = createWoodBumpTexture(maxAnisotropy, 4);
      floorRoughTex = createWoodRoughnessTexture(maxAnisotropy, 4);
    } else if (level.id === 'living') {
      floorTex = createWoodFloorTexture('#9e6f48', '#4f3116', maxAnisotropy, 4);
      floorBumpTex = createWoodBumpTexture(maxAnisotropy, 4);
      floorRoughTex = createWoodRoughnessTexture(maxAnisotropy, 4);
    } else if (level.id === 'dining') {
      floorTex = createWoodFloorTexture('#b07b50', '#5c3d22', maxAnisotropy, 4);
      floorBumpTex = createWoodBumpTexture(maxAnisotropy, 4);
      floorRoughTex = createWoodRoughnessTexture(maxAnisotropy, 4);
    } else if (level.id === 'playroom') {
      floorTex = createWoodFloorTexture('#e8d5a8', '#b89b6a', maxAnisotropy, 4);
      floorBumpTex = createWoodBumpTexture(maxAnisotropy, 4);
      floorRoughTex = createWoodRoughnessTexture(maxAnisotropy, 4);
    } else if (level.id === 'laundry') {
      floorTex = createTileFloorTexture('#e8ecef', '#cdd5dc', '#9aa5b1', maxAnisotropy, 5);
      floorBumpTex = createTileBumpTexture(maxAnisotropy, 5);
      floorRoughTex = createTileRoughnessTexture(maxAnisotropy, 5);
    } else if (level.id === 'bathroom') {
      floorTex = createTileFloorTexture('#e6f7f5', '#b2e4de', '#7ebcb4', maxAnisotropy, 5);
      floorBumpTex = createTileBumpTexture(maxAnisotropy, 5);
      floorRoughTex = createTileRoughnessTexture(maxAnisotropy, 5);
    } else if (level.id === 'garage') {
      floorTex = createConcreteFloorTexture(maxAnisotropy, 4);
      floorBumpTex = createConcreteBumpTexture(maxAnisotropy, 4);
    } else if (level.id === 'storage') {
      floorTex = createWoodFloorTexture('#7b6754', '#4d3d2f', maxAnisotropy, 5);
      floorBumpTex = createWoodBumpTexture(maxAnisotropy, 5);
      floorRoughTex = createWoodRoughnessTexture(maxAnisotropy, 5);
    } else if (level.id === 'partsRace') {
      floorTex = createTileFloorTexture('#e5e7eb', '#d1d5db', '#9ca3af', maxAnisotropy, 6);
      floorBumpTex = createTileBumpTexture(maxAnisotropy, 6);
      floorRoughTex = createTileRoughnessTexture(maxAnisotropy, 6);
    } else {
      floorTex = createTileFloorTexture('#f0e2c8', '#d7b992', '#8f7050', maxAnisotropy, 5);
      floorBumpTex = createTileBumpTexture(maxAnisotropy, 5);
      floorRoughTex = createTileRoughnessTexture(maxAnisotropy, 5);
    }

    const customWallHex =
      level.id === 'bedroom'
        ? findOption(BEDROOM_WALLS, roomCustom.bedroom.wall).hex
        : level.id === 'playroom'
          ? findOption(PLAYROOM_WALLS, roomCustom.playroom.wall).hex
          : level.wallColor;
    const wallTex = createPlasterWallTexture(customWallHex, maxAnisotropy);
    const wallBumpTex = createPlasterBumpTexture(maxAnisotropy);
    const wallAOTex = createWallAOTexture();
    disposables.push(floorTex, floorBumpTex, wallTex, wallBumpTex, wallAOTex);
    if (floorRoughTex) disposables.push(floorRoughTex);

    group = buildIndoorShell(
      level,
      floorTex,
      floorBumpTex,
      floorRoughTex,
      wallTex,
      wallBumpTex,
      wallAOTex,
    );
    if (level.id === 'bedroom') buildBedroomProps(group, maxAnisotropy, roomCustom.bedroom);
    else if (level.id === 'living') buildLivingProps(group, maxAnisotropy);
    else if (level.id === 'laundry') buildLaundryProps(group, maxAnisotropy);
    else if (level.id === 'kitchen') buildKitchenProps(group, maxAnisotropy);
    else if (level.id === 'bathroom') buildBathroomProps(group, maxAnisotropy);
    else if (level.id === 'garage') buildGarageProps(group, maxAnisotropy);
    else if (level.id === 'dining') buildDiningProps(group, maxAnisotropy);
    else if (level.id === 'playroom') buildPlayroomProps(group, maxAnisotropy, roomCustom.playroom);
    else if (level.id === 'storage') buildStorageProps(group, maxAnisotropy);
    else if (level.id === 'partsRace') buildPartsRaceProps(group, maxAnisotropy);
  }

  const trophyGroup = buildTrophyDecoration(level.isOutdoor);
  const buntingGroup = buildPartyBuntingDecoration(level.isOutdoor);
  const royalRugGroup = buildRoyalRugDecoration(maxAnisotropy);
  const pcScreenTex = createPcScreenTexture();
  disposables.push(pcScreenTex);
  const ps5Group = buildPs5Prop(level.id);
  const pcGroup = buildGamingPcProp(level.id, pcScreenTex);
  if (level.id === 'bedroom' && roomCustom.bedroom.deskFlipped) {
    ps5Group.position.set(-7.9, 1.56, -0.8);
    pcGroup.position.set(-8.05, 1.56, 0.7);
    pcGroup.rotation.y = Math.PI / 2;
  }
  const foodTrayGroup = buildFoodTrayProp(level.id);
  const soccerBallGroup = buildSoccerBallProp(level.id);
  group.add(
    trophyGroup,
    buntingGroup,
    royalRugGroup,
    ps5Group,
    pcGroup,
    foodTrayGroup,
    soccerBallGroup,
  );

  return {
    group,
    clouds,
    trophyGroup,
    buntingGroup,
    royalRugGroup,
    ps5Group,
    pcGroup,
    foodTrayGroup,
    soccerBallGroup,
    dispose: () => {
      const seenGeo = new Set<THREE.BufferGeometry>();
      const seenMat = new Set<THREE.Material>();
      const seenTex = new Set<THREE.Texture>();
      const disposeMat = (mat: THREE.Material) => {
        if (seenMat.has(mat)) return;
        seenMat.add(mat);
        const std = mat as THREE.MeshStandardMaterial;
        for (const t of [std.map, std.bumpMap, std.roughnessMap, std.emissiveMap]) {
          if (t && !seenTex.has(t)) {
            seenTex.add(t);
            t.dispose();
          }
        }
        mat.dispose();
      };
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (m.geometry && !seenGeo.has(m.geometry)) {
            seenGeo.add(m.geometry);
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) {
            m.material.forEach(disposeMat);
          } else if (m.material) {
            disposeMat(m.material);
          }
        }
      });
      disposables.forEach((d) => {
        if (d instanceof THREE.Texture) {
          if (!seenTex.has(d)) {
            seenTex.add(d);
            d.dispose();
          }
        } else {
          d.dispose();
        }
      });
    },
  };
}

