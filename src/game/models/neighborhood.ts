import * as THREE from 'three';
import {
  createApartmentFacadeTexture,
  createGrassTexture,
  createPavingStoneTexture,
  createRoadTexture,
  createSignTexture,
} from '../textures';

export type NeighborhoodBlockId =
  | 'overview'
  | 'home'
  | 'market'
  | 'school'
  | 'park'
  | 'apartments';

export interface BlockFocusTarget {
  id: NeighborhoodBlockId;
  camOffset: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export const BLOCK_FOCUS_TARGETS: Record<NeighborhoodBlockId, BlockFocusTarget> = {
  overview: {
    id: 'overview',
    camOffset: new THREE.Vector3(0, 44, 52),
    lookAt: new THREE.Vector3(0, 0, -9),
  },
  home: {
    id: 'home',
    camOffset: new THREE.Vector3(-25, 16, 22),
    lookAt: new THREE.Vector3(-15, 2, 6),
  },
  market: {
    id: 'market',
    camOffset: new THREE.Vector3(24, 15, 23),
    lookAt: new THREE.Vector3(15, 2, 6),
  },
  school: {
    id: 'school',
    camOffset: new THREE.Vector3(-24, 19, 1),
    lookAt: new THREE.Vector3(-15, 2.5, -16),
  },
  park: {
    id: 'park',
    camOffset: new THREE.Vector3(25, 17, 1),
    lookAt: new THREE.Vector3(15, 1.5, -16),
  },
  apartments: {
    id: 'apartments',
    camOffset: new THREE.Vector3(16, 20, -4),
    lookAt: new THREE.Vector3(0, 5.5, -38),
  },
};

export interface NeighborhoodBuildResult {
  group: THREE.Group;
  clickTargets: THREE.Object3D[];
  animatedFlags: THREE.Mesh[];
  animatedWater: THREE.Mesh | null;
  animatedCars: Array<{ mesh: THREE.Group; axis: 'x' | 'z'; dir: 1 | -1; base: number; range: number; speed: number; offset: number }>;
  homeBeacon: THREE.Group;
  clouds: THREE.Group[];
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

function addTree(parent: THREE.Object3D, x: number, z: number, scale = 1, tint = '#2e7d32') {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const barkMat = new THREE.MeshStandardMaterial({ color: '#59402b', roughness: 0.98 });
  const branchMat = new THREE.MeshStandardMaterial({ color: '#67482e', roughness: 0.96 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.29, 2.35, 10), barkMat);
  trunk.position.y = 1.17;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Tapered limbs spread in different directions so the crown has a visible woody structure.
  const limbs: Array<[number, number, number, number, number]> = [
    [-0.62, 1.92, 0.12, -0.48, 0.54], [0.58, 2.02, -0.16, 0.52, 0.62],
    [-0.22, 2.12, -0.54, -0.34, 0.58], [0.28, 1.82, 0.58, 0.30, 0.52],
    [0.02, 2.25, 0.02, 0.12, 0.72],
  ];
  for (const [bx, by, bz, lean, length] of limbs) {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, length, 7), branchMat);
    limb.position.set(bx * 0.55, by, bz * 0.55);
    limb.rotation.z = lean;
    limb.rotation.x = bz * 0.75;
    limb.castShadow = true;
    g.add(limb);
  }

  // A clustered InstancedMesh canopy gives each tree an irregular silhouette
  // without creating dozens of separate draw calls.
  const leafGeometry = new THREE.IcosahedronGeometry(0.66, 1);
  const leafMaterial = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, flatShading: false });
  const leafCount = 30;
  const canopy = new THREE.InstancedMesh(leafGeometry, leafMaterial, leafCount);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  const seedBase = Math.abs(Math.floor(x * 173 + z * 271)) + 19;
  let seed = seedBase >>> 0;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const baseColor = new THREE.Color(tint);
  const palette = ['#245d31', '#2f7138', '#3d8040', '#4d8a45', '#65964d'];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < leafCount; i++) {
    // Distributed around a loose crown volume; avoid a single spherical outline.
    const angle = rand() * Math.PI * 2;
    const ring = Math.sqrt(rand());
    const cx = Math.cos(angle) * ring * 1.12;
    const cz = Math.sin(angle) * ring * 0.92;
    const cy = 2.65 + (rand() - 0.38) * 1.55 - ring * 0.18;
    const size = 0.31 + rand() * 0.23;
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(rand() * 0.9, rand() * Math.PI * 2, rand() * 0.9);
    dummy.scale.set(size * (0.85 + rand() * 0.4), size * (0.8 + rand() * 0.55), size * (0.85 + rand() * 0.4));
    dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);
    const leafColor = new THREE.Color(palette[i % palette.length]);
    leafColor.lerp(baseColor, 0.34);
    canopy.setColorAt(i, leafColor);
  }
  canopy.instanceMatrix.needsUpdate = true;
  if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
  g.add(canopy);
  parent.add(g);
}

function addStreetLamp(parent: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.35 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.6, 8), poleMat);
  pole.position.y = 1.8;
  pole.castShadow = true;
  g.add(pole);
  addBox(g, 0.85, 0.12, 0.12, 0.32, 3.55, 0, poleMat, false);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  );
  lamp.position.set(0.68, 3.42, 0);
  g.add(lamp);
  parent.add(g);
}

function createCuteCar(bodyHex: string, isBus = false): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex, roughness: 0.31, metalness: 0.24, clearcoat: 0.72, clearcoatRoughness: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#7895a6', roughness: 0.19, metalness: 0.12, transmission: 0.08,
    transparent: true, opacity: 0.92, clearcoat: 0.9,
  });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.96 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#aeb8c0', metalness: 0.82, roughness: 0.28 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: '#252b31', roughness: 0.7, metalness: 0.12 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fff7d6', emissive: '#f8e7ae', emissiveIntensity: 0.22, roughness: 0.22 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#a8322b', emissive: '#7f1d1d', emissiveIntensity: 0.16, roughness: 0.35 });

  if (isBus) {
    addBox(g, 5.2, 1.55, 2.0, 0, 1.15, 0, bodyMat);
    // Separate window panels with painted pillars instead of one flat glass slab.
    for (let i = 0; i < 5; i++) {
      const x = -1.9 + i * 0.95;
      addBox(g, 0.78, 0.68, 0.035, x, 1.58, 1.018, glassMat, false, false);
      addBox(g, 0.78, 0.68, 0.035, x, 1.58, -1.018, glassMat, false, false);
    }
    addBox(g, 0.9, 1.15, 1.85, 2.95, 0.92, 0, bodyMat);
    addBox(g, 0.72, 0.66, 0.04, 3.42, 1.28, 0.94, glassMat, false, false);
    addBox(g, 0.72, 0.66, 0.04, 3.42, 1.28, -0.94, glassMat, false, false);
    addBox(g, 0.12, 0.2, 0.12, 3.42, 0.78, 0.94, headMat, false, false);
    addBox(g, 0.12, 0.2, 0.12, 3.42, 0.78, -0.94, headMat, false, false);
    for (const wx of [-1.7, 1.65]) {
      for (const wz of [-0.95, 0.95]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18), rubberMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.42, wz);
        wheel.castShadow = true;
        g.add(wheel);
        for (const side of [-1, 1]) {
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.295, 16), rimMat);
          hub.rotation.x = Math.PI / 2;
          hub.position.set(wx, 0.42, wz + side * 0.012);
          g.add(hub);
        }
      }
    }
    addBox(g, 0.16, 0.34, 2.08, -2.62, 0.94, 0, darkTrim, false, true);
    addBox(g, 0.16, 0.34, 2.08, 2.62, 0.94, 0, darkTrim, false, true);
    return g;
  }

  // Lower body, hood and raised cabin give the silhouette a recognisable car profile.
  addBox(g, 2.72, 0.62, 1.42, 0, 0.56, 0, bodyMat);
  addBox(g, 0.72, 0.2, 1.38, 0.93, 0.91, 0, bodyMat);
  addBox(g, 1.5, 0.66, 1.22, -0.18, 1.12, 0, bodyMat);
  // Front and rear windshields, plus side glazing on both sides.
  addBox(g, 0.06, 0.48, 1.12, 0.57, 1.16, 0, glassMat, false, false);
  addBox(g, 0.06, 0.48, 1.12, -0.92, 1.16, 0, glassMat, false, false);
  addBox(g, 0.78, 0.43, 0.035, -0.18, 1.17, 0.625, glassMat, false, false);
  addBox(g, 0.78, 0.43, 0.035, -0.18, 1.17, -0.625, glassMat, false, false);
  // Window pillars and door seams.
  for (const side of [-1, 1]) {
    addBox(g, 0.075, 0.54, 0.045, -0.68, 1.14, side * 0.645, darkTrim, false, false);
    addBox(g, 0.075, 0.54, 0.045, 0.28, 1.14, side * 0.645, darkTrim, false, false);
    addBox(g, 0.018, 0.48, 0.012, -0.12, 0.61, side * 0.716, darkTrim, false, false);
    addBox(g, 0.28, 0.045, 0.055, -0.28, 0.82, side * 0.72, rimMat, false, false);
    // Side mirrors with reflective glass faces.
    addBox(g, 0.22, 0.12, 0.16, 0.42, 1.08, side * 0.76, bodyMat, true, false);
    addBox(g, 0.13, 0.075, 0.018, 0.42, 1.09, side * 0.846, glassMat, false, false);
    // Flush door handles and a subtle lower door character line.
    addBox(g, 0.25, 0.055, 0.035, -0.35, 0.84, side * 0.724, rimMat, false, false);
    addBox(g, 0.95, 0.018, 0.018, -0.18, 0.47, side * 0.716, darkTrim, false, false);
  }
  // Bumpers, grille, headlights and rear lamps.
  addBox(g, 0.13, 0.2, 1.18, 1.38, 0.42, 0, darkTrim, false, false);
  addBox(g, 0.13, 0.18, 1.18, -1.38, 0.42, 0, darkTrim, false, false);
  addBox(g, 0.035, 0.22, 0.48, 1.455, 0.58, 0, darkTrim, false, false);
  // Horizontal grille slats and a small front registration plate.
  for (let i = 0; i < 4; i++) addBox(g, 0.025, 0.025, 0.42, 1.48, 0.52 + i * 0.045, 0, rimMat, false, false);
  addBox(g, 0.035, 0.16, 0.62, 1.49, 0.37, 0, new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }), false, false);
  for (const side of [-1, 1]) {
    addBox(g, 0.08, 0.18, 0.28, 1.405, 0.68, side * 0.49, headMat, false, false);
    addBox(g, 0.08, 0.2, 0.25, -1.405, 0.65, side * 0.5, tailMat, false, false);
  }
  // Four rubber tyres with metallic hub caps and lug detail.
  for (const wx of [-0.86, 0.86]) {
    for (const wz of [-0.68, 0.68]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.22, 18), rubberMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.29, wz);
      wheel.castShadow = true;
      g.add(wheel);
      for (const side of [-1, 1]) {
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.235, 16), rimMat);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wx, 0.29, wz + side * 0.012);
        g.add(hub);
        const center = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.245, 12), darkTrim);
        center.rotation.x = Math.PI / 2;
        center.position.set(wx, 0.29, wz + side * 0.016);
        g.add(center);
        for (let lug = 0; lug < 5; lug++) {
          const a = (lug / 5) * Math.PI * 2;
          const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), darkTrim);
          bolt.position.set(wx + Math.cos(a) * 0.105, 0.29 + Math.sin(a) * 0.105, wz + side * 0.145);
          g.add(bolt);
        }
      }
    }
  }
  return g;
}

function addSignBoard(
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  x: number,
  y: number,
  z: number,
  w = 6.2,
  h = 1.95,
  rotY = 0,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addBox(g, w + 0.24, h + 0.24, 0.22, 0, 0, 0, new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  face.position.z = 0.125;
  g.add(face);
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  back.rotation.y = Math.PI;
  back.position.z = -0.125;
  g.add(back);
  parent.add(g);
}

function addBlockHitProxy(
  clickTargets: THREE.Object3D[],
  parent: THREE.Group,
  blockId: NeighborhoodBlockId,
  w: number,
  h: number,
  d: number,
  y: number,
) {
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  proxy.position.set(0, y, 0);
  proxy.userData.blockId = blockId;
  parent.add(proxy);
  clickTargets.push(proxy);
}

export function buildNeighborhoodScene(maxAnisotropy: number): NeighborhoodBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const clickTargets: THREE.Object3D[] = [];
  const animatedFlags: THREE.Mesh[] = [];
  const animatedCars: NeighborhoodBuildResult['animatedCars'] = [];
  const clouds: THREE.Group[] = [];

  // Lush extended outdoor terrain so neighborhood never floats in void
  const grassTex = createGrassTexture(maxAnisotropy);
  grassTex.repeat.set(16, 16);
  disposables.push(grassTex);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Asphalt roads forming clean neighborhood blocks
  const roadTexV = createRoadTexture(maxAnisotropy, 1, 10);
  const roadTexH = createRoadTexture(maxAnisotropy, 1, 12);
  disposables.push(roadTexV, roadTexH);

  const roadMatV = new THREE.MeshStandardMaterial({
    map: roadTexV,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMatH = new THREE.MeshStandardMaterial({
    map: roadTexH,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadIntersectionMat = new THREE.MeshStandardMaterial({
    color: '#3c4149',
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#dfd9cc', roughness: 0.86 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 });

  // Vertical central road (x = 0)
  const vRoad = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 80), roadMatV);
  vRoad.rotation.x = -Math.PI / 2;
  vRoad.position.set(0, 0.04, -10);
  vRoad.receiveShadow = true;
  group.add(vRoad);

  // Horizontal avenues: north (-27.5), middle (-4.5), and south (16.5)
  [-27.5, -4.5, 16.5].forEach((rz) => {
    const hRoad = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 92), roadMatH);
    hRoad.rotation.order = 'YXZ';
    hRoad.rotation.x = -Math.PI / 2;
    hRoad.rotation.y = Math.PI / 2;
    hRoad.position.set(0, 0.045, rz);
    hRoad.receiveShadow = true;
    group.add(hRoad);

    // Intersection box
    const inter = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.6), roadIntersectionMat);
    inter.rotation.x = -Math.PI / 2;
    inter.position.set(0, 0.055, rz);
    inter.receiveShadow = true;
    group.add(inter);

    // White crosswalk stripes around each intersection
    for (let i = -2; i <= 2; i++) {
      addBox(group, 0.5, 0.02, 1.35, i * 0.95, 0.06, rz - 3.1, stripeMat, false, true);
      addBox(group, 0.5, 0.02, 1.35, i * 0.95, 0.06, rz + 3.1, stripeMat, false, true);
      addBox(group, 1.35, 0.02, 0.5, -3.2, 0.06, rz + i * 0.9, stripeMat, false, true);
      addBox(group, 1.35, 0.02, 0.5, 3.2, 0.06, rz + i * 0.9, stripeMat, false, true);
    }
  });

  // Raised concrete kerbs define the road edge and separate asphalt from grass.
  const curbMat = new THREE.MeshStandardMaterial({
    color: '#b9b5aa',
    roughness: 0.92,
    metalness: 0,
  });
  // Central north-south road: kerbs on both sides.
  for (const side of [-1, 1]) {
    addBox(group, 0.24, 0.18, 80, side * 2.92, 0.09, -10, curbMat, false, true);
  }
  // Three east-west avenues: kerbs run along both long edges.
  [-27.5, -4.5, 16.5].forEach((rz) => {
    for (const side of [-1, 1]) {
      addBox(group, 92, 0.18, 0.24, 0, 0.09, rz + side * 2.88, curbMat, false, true);
    }
  });

  // Textured pedestrian walks: slightly raised concrete paving with expansion joints.
  const pavingTex = createPavingStoneTexture(maxAnisotropy);
  pavingTex.repeat.set(1.5, 14);
  disposables.push(pavingTex);
  const walkMat = new THREE.MeshStandardMaterial({ map: pavingTex, color: '#c7c2b7', roughness: 0.94, metalness: 0 });
  const pavingHorizontalTex = pavingTex.clone();
  pavingHorizontalTex.repeat.set(14, 1.5);
  pavingHorizontalTex.needsUpdate = true;
  disposables.push(pavingHorizontalTex);
  const horizontalWalkMat = new THREE.MeshStandardMaterial({ map: pavingHorizontalTex, color: '#c7c2b7', roughness: 0.94, metalness: 0 });
  const walkEdgeMat = new THREE.MeshStandardMaterial({ color: '#a9a397', roughness: 0.96 });
  // North-south sidewalks, kept outside the raised kerbs.
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 80), walkMat);
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(side * 3.62, 0.065, -10);
    walk.receiveShadow = true;
    group.add(walk);
    for (let z = -48; z <= 28; z += 4) {
      addBox(group, 0.9, 0.008, 0.025, side * 3.62, 0.071, z, walkEdgeMat, false, false);
    }
  }
  // East-west sidewalks on the open outer sides of each avenue.
  const walkRuns: Array<[number, number]> = [[-27.5, -1], [-4.5, -1], [16.5, 1]];
  walkRuns.forEach(([rz, side]) => {
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(92, 0.9), horizontalWalkMat);
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(0, 0.066, rz + side * 3.58);
    walk.receiveShadow = true;
    group.add(walk);
    for (let x = -44; x <= 44; x += 4) {
      addBox(group, 0.025, 0.008, 0.9, x, 0.072, rz + side * 3.58, walkEdgeMat, false, false);
    }
  });

  // Streetlamps along avenues
  [
    [-4.2, -0.5],
    [4.2, -0.5],
    [-4.2, 12.5],
    [4.2, 12.5],
    [-4.2, -8.5],
    [4.2, -8.5],
    [-16, 13.0],
    [16, 13.0],
  ].forEach(([lx, lz]) => addStreetLamp(group, lx, lz));

  // === BLOCK 1: OUR FAMILY HOME (Center-West: x = -15, z = 6) ===
  const homeGroup = new THREE.Group();
  homeGroup.position.set(-15, 0, 6);
  addBox(homeGroup, 21.5, 0.22, 14.5, 0, 0.11, 0, sidewalkMat, false, true);
  // Lawn pad inside yard
  addBox(
    homeGroup,
    19.8,
    0.26,
    12.8,
    0,
    0.13,
    0,
    new THREE.MeshStandardMaterial({ color: '#65a34e', roughness: 0.95 }),
    false,
    true,
  );
  // White front garden fence
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#f8f5ee', roughness: 0.8 });
  addBox(homeGroup, 7.6, 0.85, 0.18, -6.0, 0.68, 6.2, fenceMat);
  addBox(homeGroup, 7.6, 0.85, 0.18, 6.0, 0.68, 6.2, fenceMat);
  // Cozy family house body
  const houseWall = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.72 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#fbbf24',
    emissiveIntensity: 0.28,
    roughness: 0.2,
    metalness: 0.1,
  });
  addBox(homeGroup, 10.6, 5.2, 7.6, 0, 2.86, -0.8, houseWall);
  // Pitched roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.6, 4), roofMat);
  roof.position.set(0, 7.2, -0.8);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1, 0.8);
  roof.castShadow = true;
  homeGroup.add(roof);
  // Chimney
  addBox(homeGroup, 1.1, 2.6, 1.1, 3.2, 7.6, -2.1, new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.85 }));
  // Front door + awning + windows
  addBox(homeGroup, 1.9, 2.6, 0.22, 0, 1.56, 3.04, doorMat);
  addBox(homeGroup, 2.6, 0.24, 1.1, 0, 3.0, 3.45, roofMat);
  const windowFrameMat = new THREE.MeshStandardMaterial({ color: '#f4ead7', roughness: 0.62 });
  const windowMullionMat = new THREE.MeshStandardMaterial({ color: '#d7e3e7', roughness: 0.42 });
  [[-3.2, 2.2], [3.2, 2.2], [-3.2, 4.1], [3.2, 4.1], [0, 4.2]].forEach(([wx, wy]) => {
    // Recessed reveal, glazed pane, frame and central divider create window depth.
    addBox(homeGroup, 1.9, 1.5, 0.12, wx, wy, 3.0, windowFrameMat, false, true);
    addBox(homeGroup, 1.65, 1.25, 0.06, wx, wy, 3.085, winMat, false, false);
    addBox(homeGroup, 0.055, 1.2, 0.035, wx, wy, 3.13, windowMullionMat, false, false);
    addBox(homeGroup, 1.58, 0.055, 0.035, wx, wy, 3.13, windowMullionMat, false, false);
    addBox(homeGroup, 1.98, 0.12, 0.26, wx, wy - 0.79, 3.12, windowFrameMat, false, true);
  });
  // Driveway path + parked family car
  addBox(homeGroup, 3.4, 0.08, 4.2, 0, 0.28, 4.8, new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.88 }), false, true);
  const homeCar = createCuteCar('#3b82f6');
  homeCar.position.set(6.5, 0.26, 2.2);
  homeCar.rotation.y = Math.PI / 2;
  homeGroup.add(homeCar);
  addTree(homeGroup, -7.2, 2.0, 1.05, '#388e3c');
  addTree(homeGroup, -7.4, -3.5, 0.9, '#4caf50');
  const homeSignTex = createSignTexture('بيتنا السعيد', 'HOME', '#1d4ed8', '#fef08a');
  disposables.push(homeSignTex);
  addSignBoard(homeGroup, homeSignTex, 0, 1.8, 7.2, 5.2, 1.6);

  // Subtle glowing beacon displayed above house if player owns PS5 or PC
  const homeBeacon = new THREE.Group();
  homeBeacon.position.set(0, 9.6, -0.8);
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.9,
      metalness: 0.5,
      roughness: 0.15,
    }),
  );
  homeBeacon.add(gem);
  homeBeacon.visible = false;
  homeGroup.add(homeBeacon);

  addBlockHitProxy(clickTargets, homeGroup, 'home', 22, 10, 15, 4.5);
  group.add(homeGroup);

  // === BLOCK 2: NEIGHBORHOOD SUPERMARKET (Center-East: x = 15, z = 6) ===
  const marketGroup = new THREE.Group();
  marketGroup.position.set(15, 0, 6);
  addBox(marketGroup, 21.5, 0.22, 14.5, 0, 0.11, 0, sidewalkMat, false, true);
  // Parking lot asphalt apron in front
  const parkingMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
  addBox(marketGroup, 19.6, 0.08, 4.6, 0, 0.24, 4.2, parkingMat, false, true);
  for (let i = -2; i <= 2; i++) {
    addBox(marketGroup, 0.14, 0.02, 3.6, i * 3.2, 0.29, 4.2, stripeMat, false, true);
  }
  const mCar1 = createCuteCar('#f59e0b');
  mCar1.position.set(-4.8, 0.28, 4.2);
  mCar1.rotation.y = Math.PI / 2;
  marketGroup.add(mCar1);
  const mCar2 = createCuteCar('#ef4444');
  mCar2.position.set(4.8, 0.28, 4.2);
  mCar2.rotation.y = Math.PI / 2;
  marketGroup.add(mCar2);

  // Supermarket building body
  const mWall = new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.72 });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.48 });
  addBox(marketGroup, 16.5, 5.4, 8.2, 0, 2.9, -2.2, mWall);
  addBox(marketGroup, 16.9, 0.65, 8.6, 0, 5.75, -2.2, mTrim);
  // Glass storefront display windows
  const shopGlass = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#fef3c7',
    emissiveIntensity: 0.42,
    roughness: 0.15,
    metalness: 0.2,
  });
  addBox(marketGroup, 4.6, 2.8, 0.22, -4.8, 1.85, 1.92, shopGlass, false);
  addBox(marketGroup, 4.6, 2.8, 0.22, 4.8, 1.85, 1.92, shopGlass, false);
  // Sliding double glass entrance doors
  addBox(marketGroup, 3.2, 2.8, 0.26, 0, 1.65, 1.94, new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.15, metalness: 0.4 }), false);
  // Striped red/white awning
  for (let i = 0; i < 10; i++) {
    const awColor = i % 2 === 0 ? '#ef4444' : '#ffffff';
    const aw = addBox(
      marketGroup,
      1.62,
      0.24,
      1.8,
      -7.3 + i * 1.62,
      3.55,
      2.65,
      new THREE.MeshStandardMaterial({ color: awColor, roughness: 0.6 }),
    );
    aw.rotation.x = 0.28;
  }
  // Rooftop AC units
  addBox(marketGroup, 2.2, 0.9, 1.6, -4.5, 6.45, -3.5, new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.45 }));
  addBox(marketGroup, 2.2, 0.9, 1.6, 4.5, 6.45, -3.5, new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.45 }));

  // Prominent rooftop supermarket sign
  const marketSignTex = createSignTexture('أسواق حسين صمونة', 'HUSSEIN SAMOONAH MARKETS', '#b91c1c', '#fef08a');
  disposables.push(marketSignTex);
  addSignBoard(marketGroup, marketSignTex, 0, 7.2, 1.6, 8.8, 2.6);

  // Cute shopping carts parked outside
  const cartMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.3 });
  [-2.6, -3.3].forEach((cx) => {
    addBox(marketGroup, 0.55, 0.55, 0.8, cx, 0.6, 2.45, cartMat);
  });

  addBlockHitProxy(clickTargets, marketGroup, 'market', 22, 10, 15, 4.5);
  group.add(marketGroup);

  // === BLOCK 3: SCHOOL BLOCK (North-West: x = -15, z = -16) ===
  const schoolGroup = new THREE.Group();
  schoolGroup.position.set(-15, 0, -16);
  addBox(schoolGroup, 22, 0.22, 17, 0, 0.11, 0, sidewalkMat, false, true);
  // Courtyard pavement
  addBox(schoolGroup, 20.6, 0.08, 15.6, 0, 0.24, 0, new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.88 }), false, true);

  // Main warm ochre school building
  const sWall = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.78 });
  const sRoof = new THREE.MeshStandardMaterial({ color: '#1e40af', roughness: 0.58 });
  const sTrim = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.68 });
  addBox(schoolGroup, 16.4, 5.6, 6.2, 0, 3.05, -4.4, sWall);
  addBox(schoolGroup, 16.9, 0.55, 6.7, 0, 6.05, -4.4, sRoof);
  // Side wings
  addBox(schoolGroup, 4.6, 4.4, 5.2, -5.9, 2.45, 0.8, sWall);
  addBox(schoolGroup, 5.0, 0.45, 5.6, -5.9, 4.82, 0.8, sRoof);
  // Windows across main school facade
  for (let r = 0; r < 2; r++) {
    for (let c = -3; c <= 3; c++) {
      if (c === 0 && r === 0) continue;
      addBox(schoolGroup, 1.35, 1.25, 0.18, c * 2.1, 2.0 + r * 2.1, -1.26, winMat, false);
    }
  }
  // Entrance porch & clock tower
  addBox(schoolGroup, 3.8, 3.2, 1.4, 0, 1.85, -0.8, sTrim);
  addBox(schoolGroup, 2.2, 2.3, 0.2, 0, 1.4, -0.05, doorMat);
  addBox(schoolGroup, 3.2, 3.4, 3.2, 0, 7.6, -4.4, sWall);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.2, 4), sRoof);
  spire.position.set(0, 10.35, -4.4);
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  schoolGroup.add(spire);
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 0.18, 16),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }),
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 7.9, -2.75);
  schoolGroup.add(clockFace);

  // Flagpole + waving flag
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 6.2, 8),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.8, roughness: 0.25 }),
  );
  pole.position.set(-1.8, 3.3, 5.2);
  schoolGroup.add(pole);
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.05, 0.08),
    new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.7 }),
  );
  flag.position.set(-0.85, 5.7, 5.2);
  schoolGroup.add(flag);
  animatedFlags.push(flag);

  // Basketball half-court in courtyard
  addBox(schoolGroup, 7.6, 0.06, 5.8, 4.6, 0.29, 3.2, new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.85 }), false, true);
  addBox(schoolGroup, 0.18, 2.8, 0.18, 8.2, 1.65, 3.2, sTrim);
  addBox(schoolGroup, 0.12, 1.0, 1.5, 8.05, 2.9, 3.2, sTrim);

  // Yellow School Bus parked near curb
  const bus = createCuteCar('#facc15', true);
  bus.position.set(-3.2, 0.26, 7.1);
  schoolGroup.add(bus);

  // School sign
  const schoolSignTex = createSignTexture('ثانوية الضحى', 'AL-DOHA SECONDARY SCHOOL', '#1e40af', '#fde047');
  disposables.push(schoolSignTex);
  addSignBoard(schoolGroup, schoolSignTex, 0, 1.9, 8.6, 6.2, 1.85);

  addTree(schoolGroup, -9.2, 5.8, 0.95, '#2e7d32');
  addTree(schoolGroup, 9.2, -6.2, 1.0, '#388e3c');

  addBlockHitProxy(clickTargets, schoolGroup, 'school', 22, 12, 17, 5.5);
  group.add(schoolGroup);

  // === BLOCK 4: PUBLIC PARK BLOCK (North-East: x = 15, z = -16) ===
  const parkGroup = new THREE.Group();
  parkGroup.position.set(15, 0, -16);
  addBox(parkGroup, 22, 0.22, 17, 0, 0.11, 0, sidewalkMat, false, true);
  addBox(parkGroup, 20.6, 0.26, 15.6, 0, 0.13, 0, new THREE.MeshStandardMaterial({ color: '#4d9b44', roughness: 0.96 }), false, true);

  // Winding paved cross paths
  const pathMat = new THREE.MeshStandardMaterial({ color: '#e5dcc8', roughness: 0.9 });
  addBox(parkGroup, 20.2, 0.06, 2.4, 0, 0.28, 0, pathMat, false, true);
  addBox(parkGroup, 2.4, 0.06, 15.2, 0, 0.28, 0, pathMat, false, true);

  // Central stone fountain with shimmering water
  const fountainBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.0, 0.72, 20),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 }),
  );
  fountainBase.position.set(0, 0.52, 0);
  fountainBase.receiveShadow = true;
  fountainBase.castShadow = true;
  parkGroup.add(fountainBase);

  const animatedWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 0.18, 20),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      roughness: 0.12,
      metalness: 0.3,
    }),
  );
  animatedWater.position.set(0, 0.85, 0);
  parkGroup.add(animatedWater);

  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.55, 1.8, 12),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6 }),
  );
  spout.position.set(0, 1.5, 0);
  parkGroup.add(spout);

  // Wooden park benches around the fountain
  const benchMat = new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.8 });
  [[-3.8, 2.2, 0], [3.8, 2.2, 0], [-3.8, -2.2, Math.PI], [3.8, -2.2, Math.PI]].forEach(([bx, bz, rot]) => {
    const b = new THREE.Group();
    b.position.set(bx, 0.26, bz);
    b.rotation.y = rot;
    addBox(b, 2.2, 0.14, 0.75, 0, 0.5, 0, benchMat);
    addBox(b, 2.2, 0.55, 0.12, 0, 0.85, -0.32, benchMat);
    parkGroup.add(b);
  });

  // Colorful Playground (Slide + Swing frame)
  const playRed = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.45 });
  const playYellow = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 });
  const playBlue = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 });
  addBox(parkGroup, 2.2, 1.9, 2.2, -5.8, 1.2, -4.5, playBlue);
  const slide = addBox(parkGroup, 1.0, 0.2, 3.4, -3.5, 1.1, -4.5, playYellow);
  slide.rotation.z = -0.52;
  // Swing frame
  addBox(parkGroup, 3.6, 0.18, 0.18, 5.8, 2.8, -4.5, playRed);
  addBox(parkGroup, 0.18, 2.7, 0.18, 4.1, 1.5, -4.5, playRed);
  addBox(parkGroup, 0.18, 2.7, 0.18, 7.5, 1.5, -4.5, playRed);
  addBox(parkGroup, 0.8, 0.1, 0.5, 5.1, 1.1, -4.5, playYellow);
  addBox(parkGroup, 0.8, 0.1, 0.5, 6.5, 1.1, -4.5, playYellow);

  // Flower beds
  const flowerColors = ['#fb7185', '#facc15', '#a855f7', '#fb923c'];
  for (let i = 0; i < 16; i++) {
    const fx = (i % 2 === 0 ? -1 : 1) * (2.6 + (i % 5) * 1.15);
    const fz = 3.2 + Math.floor(i / 4) * 0.9;
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 7, 6),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.8 }),
    );
    f.position.set(fx, 0.42, fz);
    parkGroup.add(f);
  }

  // Lush park trees
  const parkTints = ['#2e7d32', '#388e3c', '#43a047', '#15803d'];
  [
    [-8.6, 5.2],
    [8.6, 5.2],
    [-8.6, -5.8],
    [8.8, -5.6],
    [8.4, 1.8],
    [-8.4, 1.8],
  ].forEach(([tx, tz], idx) => {
    addTree(parkGroup, tx, tz, 0.95 + (idx % 3) * 0.18, parkTints[idx % parkTints.length]);
  });

  const parkSignTex = createSignTexture('الحديقة العامة', 'PUBLIC PARK', '#15803d', '#fef08a');
  disposables.push(parkSignTex);
  addSignBoard(parkGroup, parkSignTex, 0, 1.9, 8.6, 6.2, 1.85);

  addBlockHitProxy(clickTargets, parkGroup, 'park', 22, 8, 17, 3.5);
  group.add(parkGroup);

  // === BLOCK 5: RESIDENTIAL APARTMENT BUILDINGS BLOCK (North Skyline Row: x = 0, z = -38) ===
  const aptGroup = new THREE.Group();
  aptGroup.position.set(0, 0, -38);
  aptGroup.rotation.y = Math.PI;
  addBox(aptGroup, 56, 0.24, 17, 0, 0.12, 0, sidewalkMat, false, true);

  const aptDefs = [
    { x: -19.5, w: 9.2, h: 12.6, d: 8.6, wall: '#cbbba4', trim: '#8a7863', lit: '#d9c7a6', floors: 4, cols: 3 },
    { x: -6.8, w: 10.4, h: 16.4, d: 9.2, wall: '#c8c5bc', trim: '#777d80', lit: '#d7c9aa', floors: 5, cols: 4 },
    { x: 6.8, w: 10.2, h: 14.8, d: 9.0, wall: '#d2c8b6', trim: '#8a8172', lit: '#d9c7a6', floors: 5, cols: 3 },
    { x: 19.6, w: 9.6, h: 18.2, d: 8.8, wall: '#c7b3a5', trim: '#80685e', lit: '#d9c7a6', floors: 6, cols: 3 },
  ];

  aptDefs.forEach((b) => {
    const facadeTex = createApartmentFacadeTexture(b.wall, b.trim, b.lit, maxAnisotropy, b.floors, b.cols);
    disposables.push(facadeTex);
    const facadeMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: b.trim, roughness: 0.6 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5, metalness: 0.25 });

    // Tower body
    addBox(aptGroup, b.w, b.h, b.d, b.x, b.h / 2 + 0.24, -0.8, facadeMat);
    // Roof parapet + penthouse box
    addBox(aptGroup, b.w + 0.45, 0.55, b.d + 0.45, b.x, b.h + 0.5, -0.8, trimMat);
    addBox(aptGroup, 2.8, 1.4, 2.4, b.x - 1.5, b.h + 1.35, -1.5, new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 }));
    // Water tank cylinder on rooftop
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 1.25, 12),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.4 }),
    );
    tank.position.set(b.x + 2.1, b.h + 1.35, -1.6);
    aptGroup.add(tank);

    // 3D protruding balconies facing the street (-Z)
    for (let fl = 1; fl < b.floors; fl++) {
      const by = 0.24 + (fl + 0.1) * (b.h / b.floors);
      addBox(aptGroup, b.w * 0.42, 0.18, 1.15, b.x - b.w * 0.22, by, -b.d / 2 - 1.32, trimMat);
      addBox(aptGroup, b.w * 0.42, 0.58, 0.1, b.x - b.w * 0.22, by + 0.36, -b.d / 2 - 1.85, railMat, false);
      // Balcony corner posts and subtle lower shadow line.
      for (const side of [-1, 1]) {
        addBox(aptGroup, 0.075, 0.66, 0.1, b.x - b.w * 0.22 + side * b.w * 0.21, by + 0.34, -b.d / 2 - 1.85, railMat, false);
      }
      // Outdoor split-AC condenser units, common details on warm-climate apartments.
      if (fl % 2 === 1) {
        const acX = b.x + b.w * 0.29;
        const acY = by + 0.35;
        const acZ = -b.d / 2 - 0.38;
        const acMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.72, metalness: 0.12 });
        const grilleMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.62, metalness: 0.25 });
        addBox(aptGroup, 0.92, 0.62, 0.42, acX, acY, acZ, acMat, true, true);
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 20), grilleMat);
        fan.rotation.x = Math.PI / 2;
        fan.position.set(acX, acY, acZ - 0.225);
        fan.castShadow = true;
        aptGroup.add(fan);
        addBox(aptGroup, 0.98, 0.06, 0.48, acX, acY - 0.35, acZ, grilleMat, false, true);
      }
    }

    // Ground floor arched entrance canopy facing the street (-Z)
    addBox(aptGroup, 3.2, 2.6, 0.35, b.x, 1.55, -b.d / 2 - 0.86, new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 }));
    addBox(aptGroup, 3.8, 0.26, 1.3, b.x, 2.95, -b.d / 2 - 1.3, trimMat);
  });

  // Sidewalk planters & parked cars along the residential row
  [-24, -13, 0, 13, 24].forEach((tx, idx) => {
    addTree(aptGroup, tx, -6.5, 0.85, idx % 2 === 0 ? '#2e7d32' : '#43a047');
  });
  const aptCar1 = createCuteCar('#8b5cf6');
  aptCar1.position.set(-14, 0.26, -7.2);
  aptGroup.add(aptCar1);
  const aptCar2 = createCuteCar('#10b981');
  aptCar2.position.set(14, 0.26, -7.2);
  aptGroup.add(aptCar2);

  const aptSignTex = createSignTexture('العمارات السكنية', 'APARTMENTS', '#7e22ce', '#fde047');
  disposables.push(aptSignTex);
  addSignBoard(aptGroup, aptSignTex, 0, 2.1, -8.8, 7.6, 2.1, Math.PI);

  addBlockHitProxy(clickTargets, aptGroup, 'apartments', 56, 20, 17, 9);
  group.add(aptGroup);

  // Ambient moving cars cruising along the avenue for a lively neighborhood!
  const cruiseDefs: Array<{ color: string; axis: 'x' | 'z'; dir: 1 | -1; base: number; range: number; speed: number; offset: number }> = [
    { color: '#ef4444', axis: 'x', dir: 1, base: -3.2, range: 38, speed: 6.2, offset: 0 },
    { color: '#0ea5e9', axis: 'x', dir: -1, base: 15.2, range: 38, speed: 5.5, offset: 18 },
    { color: '#22c55e', axis: 'z', dir: 1, base: 1.35, range: 32, speed: 5.0, offset: 6 },
  ];
  cruiseDefs.forEach((d) => {
    const car = createCuteCar(d.color);
    car.rotation.y = d.axis === 'x' ? (d.dir === 1 ? 0 : Math.PI) : d.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
    group.add(car);
    animatedCars.push({ mesh: car, ...d });
  });

  // Outer perimeter decorative trees framing the horizon
  [
    [-34, -26],
    [-35, -4],
    [-34, 18],
    [34, -24],
    [35, 0],
    [34, 18],
    [-22, -52],
    [0, -54],
    [22, -52],
  ].forEach(([tx, tz], i) => {
    addTree(group, tx, tz, 1.45 + (i % 3) * 0.25, i % 2 === 0 ? '#2e7d32' : '#388e3c');
  });

  // Soft drifting sky clouds above the neighborhood
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 });
  [
    [-22, 26, -18],
    [14, 30, -24],
    [30, 25, 8],
    [-28, 28, 22],
  ].forEach(([x, y, z]) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), cloudMat);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(2.4, 9, 8), cloudMat);
    s2.position.set(2.8, -0.4, 0.3);
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 9, 8), cloudMat);
    s3.position.set(-2.5, -0.5, -0.2);
    cg.add(s1, s2, s3);
    group.add(cg);
    clouds.push(cg);
  });

  return {
    group,
    clickTargets,
    animatedFlags,
    animatedWater,
    animatedCars,
    homeBeacon,
    clouds,
    dispose: () => {
      const seenGeo = new Set<THREE.BufferGeometry>();
      const seenMat = new Set<THREE.Material>();
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (m.geometry && !seenGeo.has(m.geometry)) {
            seenGeo.add(m.geometry);
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => {
              if (!seenMat.has(mat)) {
                seenMat.add(mat);
                mat.dispose();
              }
            });
          } else if (m.material && !seenMat.has(m.material)) {
            seenMat.add(m.material);
            m.material.dispose();
          }
        }
      });
      disposables.forEach((d) => d.dispose());
    },
  };
}
