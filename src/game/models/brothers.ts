import * as THREE from 'three';
import type { Brother } from '../levels';
import { getOutfitColors, type HatId, type OutfitId } from '../wardrobe';

export type EquippableHatKey = Exclude<HatId, 'none'>;

export interface BrotherRig {
  root: THREE.Group;
  bodyTilt: THREE.Group;
  headGroup: THREE.Group;
  eyeGroups: THREE.Group[];
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  activeRing: THREE.Mesh;
  hatGroup: THREE.Group;
  hatMeshes: Record<EquippableHatKey, THREE.Group>;
  clothMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  capeGroup: THREE.Group;
  glassesGroup: THREE.Group;
  vacuumGroup: THREE.Group;
  carryMount: THREE.Group;
  guideArrow: THREE.Group;
  pointerArrow: THREE.Mesh;
  owner: Brother;
}

function makeCrown(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    metalness: 0.88,
    roughness: 0.22,
    emissive: '#78350f',
    emissiveIntensity: 0.15,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: '#3b82f6',
    metalness: 0.3,
    roughness: 0.15,
    emissive: '#1d4ed8',
    emissiveIntensity: 0.35,
  });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.11, 16), goldMat);
  band.position.y = 0.05;
  band.castShadow = true;
  g.add(band);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 6), goldMat);
    spike.position.set(Math.sin(a) * 0.19, 0.16, Math.cos(a) * 0.19);
    g.add(spike);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), gemMat);
    gem.position.set(Math.sin(a) * 0.23, 0.05, Math.cos(a) * 0.23);
    g.add(gem);
  }
  return g;
}

function makeExplorerHat(): THREE.Group {
  const g = new THREE.Group();
  const hatMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.85,
    metalness: 0.0,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    roughness: 0.72,
    metalness: 0.0,
  });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.055, 18), bandMat);
  brim.position.y = 0.03;
  brim.castShadow = true;
  g.add(brim);

  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), hatMat);
  puff.scale.set(1.05, 0.85, 1.05);
  puff.position.y = 0.2;
  puff.castShadow = true;
  g.add(puff);

  const side1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hatMat);
  side1.position.set(0.14, 0.18, 0);
  g.add(side1);

  const side2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hatMat);
  side2.position.set(-0.14, 0.18, 0);
  g.add(side2);

  return g;
}

function makeSportCap(isZain: boolean): THREE.Group {
  const g = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({
    color: isZain ? '#0284c7' : '#e11d48',
    roughness: 0.78,
  });
  const brimMat = new THREE.MeshStandardMaterial({
    color: isZain ? '#0c4a6e' : '#881337',
    roughness: 0.72,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.31, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    capMat,
  );
  dome.scale.set(1.02, 0.88, 1.04);
  dome.position.y = -0.02;
  dome.castShadow = true;
  g.add(dome);

  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.28), brimMat);
  brim.position.set(0, 0.01, 0.29);
  brim.rotation.x = 0.12;
  brim.castShadow = true;
  g.add(brim);

  const button = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 }),
  );
  button.position.set(0, 0.255, 0);
  g.add(button);
  return g;
}

function makeCozyBeanie(): THREE.Group {
  const g = new THREE.Group();
  const knitMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.94 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.92 });
  const pomMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.95 });

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.305, 0.11, 18), cuffMat);
  cuff.position.y = 0.03;
  cuff.castShadow = true;
  g.add(cuff);

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
    knitMat,
  );
  body.position.y = 0.06;
  body.castShadow = true;
  g.add(body);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), pomMat);
  pom.position.y = 0.36;
  g.add(pom);
  return g;
}

function makeWizardHat(): THREE.Group {
  const g = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({ color: '#6d28d9', roughness: 0.78 });
  const bandMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    metalness: 0.75,
    roughness: 0.28,
    emissive: '#78350f',
    emissiveIntensity: 0.22,
  });

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.05, 20), robeMat);
  brim.position.y = 0.02;
  brim.castShadow = true;
  g.add(brim);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.08, 16), bandMat);
  band.position.y = 0.08;
  g.add(band);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.62, 16), robeMat);
  cone.position.set(0, 0.38, -0.02);
  cone.rotation.x = -0.14;
  cone.castShadow = true;
  g.add(cone);

  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), bandMat);
  star.position.set(0, 0.69, -0.07);
  g.add(star);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), bandMat);
  gem.position.set(0.09, 0.27, 0.17);
  g.add(gem);
  return g;
}

function makeHeroCape(): THREE.Group {
  const g = new THREE.Group();
  const capeMat = new THREE.MeshStandardMaterial({
    color: '#2563eb',
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.4,
    metalness: 0.55,
  });
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.045), capeMat);
  cloth.position.set(0, 0.68, -0.39);
  cloth.rotation.x = 0.24;
  cloth.castShadow = true;
  g.add(cloth);

  const hem = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.05), trimMat);
  hem.position.set(0, 0.31, -0.48);
  hem.rotation.x = 0.24;
  g.add(hem);

  const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), trimMat);
  clasp.position.set(0, 1.0, 0.21);
  g.add(clasp);

  return g;
}

function makeCoolGlasses(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.25,
    metalness: 0.65,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#0ea5e9',
    roughness: 0.08,
    metalness: 0.85,
  });
  [-0.105, 0.105].forEach((x) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), frameMat);
    frame.position.set(x, 0.015, 0.285);
    g.add(frame);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.072, 0.045), lensMat);
    lens.position.set(x, 0.015, 0.29);
    g.add(lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.035), frameMat);
  bridge.position.set(0, 0.03, 0.29);
  g.add(bridge);
  return g;
}

function makeVacuumTool(): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.035, 1.05, 10),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.8 }),
  );
  shaft.rotation.x = 0.65;
  shaft.position.set(0.32, 0.48, 0.45);
  shaft.castShadow = true;
  g.add(shaft);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.11, 0.22),
    new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35, metalness: 0.25 }),
  );
  head.position.set(0.32, 0.08, 0.82);
  head.castShadow = true;
  g.add(head);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.04, 0.05),
    new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#eab308', emissiveIntensity: 0.45 }),
  );
  strip.position.set(0.32, 0.07, 0.93);
  g.add(strip);
  return g;
}

export function createBrotherRig(
  owner: Brother,
  contactShadowTex: THREE.CanvasTexture,
  haloTex: THREE.CanvasTexture,
): BrotherRig {
  const isZain = owner === 'zain';
  const root = new THREE.Group();

  // Slightly distinct proportions: Zain is older/taller, Yasser is younger/spry
  const scale = isZain ? 1.04 : 0.91;
  const primaryHex = isZain ? '#2563eb' : '#dc2626';
  const secondaryHex = isZain ? '#1e3a8a' : '#7f1d1d';
  const pantsHex = isZain ? '#334155' : '#9c7d57';
  const shoeHex = isZain ? '#f1f5f9' : '#b91c1c';
  const hairHex = isZain ? '#261a14' : '#3a2618';
  const skinHex = '#f5c7a2';

  // Layered physical materials give cloth, skin and footwear distinct light response.
  // The restrained sheen keeps fabric tactile without turning it into glossy plastic.
  const clothMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex, roughness: 0.9, metalness: 0,
    sheen: 0.24, sheenColor: new THREE.Color(isZain ? '#9cc9ff' : '#ffc0b5'),
    sheenRoughness: 0.92, clearcoat: 0.025, clearcoatRoughness: 0.9,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: secondaryHex, roughness: 0.86, metalness: 0,
    sheen: 0.16, sheenRoughness: 0.95,
  });
  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: pantsHex, roughness: 0.94, metalness: 0, sheen: 0.12, sheenRoughness: 0.96,
  });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: shoeHex, roughness: 0.48, metalness: 0.02, clearcoat: 0.22, clearcoatRoughness: 0.42,
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex, roughness: 0.72, metalness: 0, sheen: 0.1, sheenColor: new THREE.Color('#f5b9a0'),
    sheenRoughness: 0.88,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.94, metalness: 0 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25, metalness: 0.0 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2, metalness: 0.1 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#f29e96', roughness: 0.9, metalness: 0.0 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.88, metalness: 0.0 });

  // Ground contact shadow plane (non-z-fighting)
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.35),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.022;
  root.add(shadowPlane);

  // Active selection ring on floor
  const activeRing = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 1.72),
    new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      opacity: isZain ? 0.95 : 0.0,
    }),
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.028;
  activeRing.renderOrder = 2;
  root.add(activeRing);

  // Body tilt pivot (seated at hip/ground)
  const bodyTilt = new THREE.Group();
  bodyTilt.scale.setScalar(scale);
  root.add(bodyTilt);

  // --- LEGS ---
  const createLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.42, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.22, 5, 12), pantsMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Sneaker body + toe cap + sole
    const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.29), shoeMat);
    shoeBody.position.set(0, -0.35, 0.055);
    shoeBody.castShadow = true;
    legPivot.add(shoeBody);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.035, 0.31), soleMat);
    sole.position.set(0, -0.405, 0.055);
    legPivot.add(sole);

    const laceMat = new THREE.MeshStandardMaterial({ color: isZain ? '#1e40af' : '#fef2f2', roughness: 0.76 });
    for (let lace = 0; lace < 3; lace++) {
      const laceBar = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.012, 0.018), laceMat);
      laceBar.position.set(0, -0.302 + lace * 0.026, 0.185 - lace * 0.035);
      laceBar.rotation.y = lace % 2 === 0 ? 0.08 : -0.08;
      legPivot.add(laceBar);
    }

    return legPivot;
  };

  const leftLeg = createLeg(-0.145);
  const rightLeg = createLeg(0.145);
  bodyTilt.add(leftLeg, rightLeg);

  // --- TORSO ---
  // A softer, tapered torso silhouette replaces the toy-like straight cylinder.
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.255, 0.34, 6, 18), clothMat);
  torso.scale.set(1.08, 1.0, 0.88);
  torso.position.y = 0.72;
  torso.castShadow = true;
  bodyTilt.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.13, 0.16, 16), skinMat);
  neck.position.set(0, 1.075, 0.015);
  neck.castShadow = true;
  bodyTilt.add(neck);

  // Rounded shoulder cap
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 10), clothMat);
  shoulders.scale.set(1.08, 0.48, 0.88);
  shoulders.position.y = 0.99;
  shoulders.castShadow = true;
  bodyTilt.add(shoulders);

  // Waist hem / belt trim
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.315, 0.08, 16), trimMat);
  hem.position.y = 0.44;
  bodyTilt.add(hem);

  // Collar / hoodie accent
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 18), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.04;
  bodyTilt.add(collar);

  // Front stripe / chest badge accent
  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.11, 0.035),
    new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.42, metalness: 0.35 }),
  );
  badge.position.set(0.11, 0.82, 0.255);
  bodyTilt.add(badge);

  // Garment construction details: soft hoodie pocket, drawstrings and double-stitched hem.
  const stitchMat = new THREE.MeshStandardMaterial({
    color: isZain ? '#93c5fd' : '#fca5a5', roughness: 0.9, metalness: 0.0,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: isZain ? '#172554' : '#7f1d1d', roughness: 0.88, metalness: 0.0,
  });
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.009, 5, 32), stitchMat);
  seam.rotation.x = Math.PI / 2;
  seam.position.y = 0.49;
  bodyTilt.add(seam);

  if (isZain) {
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.19, 0.045),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.88 }),
    );
    pocket.position.set(0, 0.59, 0.273);
    pocket.castShadow = true;
    bodyTilt.add(pocket);
    const pocketEdge = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.012, 0.012), stitchMat);
    pocketEdge.position.set(0, 0.681, 0.3);
    bodyTilt.add(pocketEdge);
  } else {
    // Yasser's sporty top gets a narrow contrasting chest panel instead of a pouch.
    const chestPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.23, 0.018),
      new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.84 }),
    );
    chestPanel.position.set(-0.12, 0.79, 0.27);
    bodyTilt.add(chestPanel);
  }

  // Hoodie drawstrings with small molded end caps.
  for (const x of [-0.055, 0.055]) {
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.16, 6),
      stitchMat,
    );
    cord.position.set(x, 0.91, 0.286);
    cord.rotation.z = x < 0 ? -0.06 : 0.06;
    bodyTilt.add(cord);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 7, 6), seamMat);
    tip.position.set(x * 1.08, 0.825, 0.286);
    bodyTilt.add(tip);
  }

  // Small backpack (for Zain) or sporty satchel belt (for Yasser)
  if (isZain) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.17), trimMat);
    pack.position.set(0, 0.76, -0.29);
    pack.castShadow = true;
    bodyTilt.add(pack);
    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.37, 0.1, 0.19),
      new THREE.MeshStandardMaterial({ color: '#60a5fa', roughness: 0.7, metalness: 0.05 }),
    );
    flap.position.set(0, 0.91, -0.29);
    bodyTilt.add(flap);
  } else {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.48, 0.56),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.78 }),
    );
    stripe.position.set(0, 0.72, 0.01);
    stripe.scale.set(1, 1, 1.02);
    bodyTilt.add(stripe);
  }

  // --- ARMS ---
  const createArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.95, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.22, 5, 14), clothMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    // Fine raised stitch lines and a soft fold break make the sleeve read as sewn fabric.
    const sleeveStitch = new THREE.Mesh(
      new THREE.TorusGeometry(0.079, 0.006, 5, 20),
      stitchMat,
    );
    sleeveStitch.rotation.x = Math.PI / 2;
    sleeveStitch.position.y = -0.285;
    armPivot.add(sleeveStitch);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 16), trimMat);
    cuff.position.y = -0.35;
    armPivot.add(cuff);

    const sleeveSeam = new THREE.Mesh(
      new THREE.TorusGeometry(0.077, 0.008, 5, 14),
      stitchMat,
    );
    sleeveSeam.rotation.x = Math.PI / 2;
    sleeveSeam.position.y = -0.34;
    armPivot.add(sleeveSeam);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), skinMat);
    hand.position.y = -0.41;
    hand.castShadow = true;
    armPivot.add(hand);

    // Three tiny rounded fingers make the hands read better at gameplay distance.
    for (let finger = 0; finger < 3; finger++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.024, 7, 6), skinMat);
      f.scale.set(0.78, 1.22, 0.78);
      f.position.set((finger - 1) * 0.038, -0.46, 0.052);
      armPivot.add(f);
    }

    return armPivot;
  };

  const leftArm = createArm(-0.34);
  const rightArm = createArm(0.34);
  bodyTilt.add(leftArm, rightArm);

  // --- HEAD ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.29, 0.01);
  bodyTilt.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 40, 28), skinMat);
  head.scale.set(isZain ? 0.94 : 0.98, isZain ? 1.02 : 1.06, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.071, 14, 12);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.29, 0, -0.02);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.29, 0, -0.02);
  headGroup.add(leftEar, rightEar);

  // Hair cap + sculpted bangs/tuft
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.322, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.61),
    hairMat,
  );
  hairCap.rotation.x = -0.18;
  hairCap.position.y = 0.02;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Layered side locks break the single-cap silhouette while keeping the friendly style.
  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), hairMat);
    lock.scale.set(0.82, 1.22, 0.72);
    lock.position.set(side * 0.235, -0.035, 0.085);
    lock.rotation.z = side * -0.18;
    lock.castShadow = true;
    headGroup.add(lock);
  }

  if (isZain) {
    const bang = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.16), hairMat);
    bang.position.set(0.02, 0.21, 0.2);
    bang.rotation.z = -0.14;
    bang.rotation.x = 0.22;
    headGroup.add(bang);
  } else {
    const tuft1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.19, 8), hairMat);
    tuft1.position.set(0, 0.31, 0.12);
    tuft1.rotation.x = 0.45;
    const tuft2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 8), hairMat);
    tuft2.position.set(0.09, 0.29, 0.08);
    tuft2.rotation.set(0.35, 0, -0.35);
    headGroup.add(tuft1, tuft2);
  }

  // Small layered fringe tufts add a sculpted haircut rather than a flat hair cap.
  if (isZain) {
    for (let i = 0; i < 3; i++) {
      const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 9, 7), hairMat);
      fringe.scale.set(1.18, 0.62, 0.68);
      fringe.position.set(-0.12 + i * 0.12, 0.18 - (i % 2) * 0.025, 0.235);
      fringe.castShadow = true;
      headGroup.add(fringe);
    }
  } else {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), hairMat);
    curl.scale.set(0.82, 1.15, 0.78);
    curl.position.set(-0.12, 0.21, 0.2);
    curl.castShadow = true;
    headGroup.add(curl);
  }

  // Expressive Eyes
  const eyeGeo = new THREE.SphereGeometry(0.048, 20, 14);
  const pupilGeo = new THREE.SphereGeometry(0.027, 16, 12);
  const sparkleGeo = new THREE.SphereGeometry(0.012, 6, 6);
  const sparkleMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  const eyeGroups: THREE.Group[] = [];
  [-0.105, 0.105].forEach((ex) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex * 0.92, 0.012, 0.269);

    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.scale.set(0.95, 1.1, 0.55);
    eyeGroup.add(eye);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0, 0.025);
    pupil.scale.set(1, 1.15, 0.5);
    eyeGroup.add(pupil);

    const sparkle = new THREE.Mesh(sparkleGeo, sparkleMat);
    sparkle.position.set(0.016, 0.02, 0.04);
    eyeGroup.add(sparkle);

    headGroup.add(eyeGroup);
    eyeGroups.push(eyeGroup);
  });

  // Eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.012, 0.064, 3, 8);
  const lb = new THREE.Mesh(browGeo, hairMat);
  lb.position.set(-0.105, 0.105, 0.265);
  lb.rotation.z = 0.08;
  const rb = new THREE.Mesh(browGeo, hairMat);
  rb.position.set(0.105, 0.105, 0.265);
  rb.rotation.z = -0.08;
  headGroup.add(lb, rb);

  // Rosy cheeks + tiny nose + smile
  const cheekGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const lc = new THREE.Mesh(cheekGeo, blushMat);
  lc.position.set(-0.165, -0.06, 0.238);
  lc.scale.set(1.2, 0.65, 0.35);
  const rc = new THREE.Mesh(cheekGeo, blushMat);
  rc.position.set(0.165, -0.06, 0.238);
  rc.scale.set(1.2, 0.65, 0.35);
  headGroup.add(lc, rc);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), skinMat);
  nose.scale.set(1.12, 0.78, 0.9);
  nose.position.set(0, -0.035, 0.302);
  headGroup.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#6b2c26' }),
  );
  smile.position.set(0, -0.095, 0.265);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  // Unlockable Hats mount (all 5 styles available for both brothers!)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.25, 0);
  const hatMeshes: Record<EquippableHatKey, THREE.Group> = {
    cap: makeSportCap(isZain),
    beanie: makeCozyBeanie(),
    crown: makeCrown(),
    chef: makeExplorerHat(),
    wizard: makeWizardHat(),
  };
  (Object.keys(hatMeshes) as EquippableHatKey[]).forEach((k) => {
    hatMeshes[k].visible = false;
    hatGroup.add(hatMeshes[k]);
  });
  hatGroup.visible = true;
  headGroup.add(hatGroup);

  // Unlockable hero cape (Zain) & cool glasses (Yasser)
  const capeGroup = makeHeroCape();
  capeGroup.visible = false;
  bodyTilt.add(capeGroup);

  const glassesGroup = makeCoolGlasses();
  glassesGroup.visible = false;
  headGroup.add(glassesGroup);

  // Vacuum tool shown when sweeping
  const vacuumGroup = makeVacuumTool();
  vacuumGroup.visible = false;
  bodyTilt.add(vacuumGroup);

  // Overhead carry mount for real carry-and-drop chores
  const carryMount = new THREE.Group();
  carryMount.position.set(0, 1.82, 0.12);
  bodyTilt.add(carryMount);

  // Orbiting directional guide arrow pointing toward matching drop-off zone
  const guideArrow = new THREE.Group();
  guideArrow.position.y = 0.22;
  const arrowCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.36, 4),
    new THREE.MeshStandardMaterial({
      color: isZain ? '#60a5fa' : '#f87171',
      emissive: isZain ? '#2563eb' : '#dc2626',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );
  arrowCone.rotation.x = Math.PI / 2;
  arrowCone.position.z = 1.2;
  guideArrow.add(arrowCone);
  guideArrow.visible = false;
  root.add(guideArrow);

  // Floating overhead chevron pointer indicating active brother
  const pointerArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.28, 4),
    new THREE.MeshStandardMaterial({
      color: isZain ? '#60a5fa' : '#f87171',
      emissive: isZain ? '#2563eb' : '#dc2626',
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.2,
    }),
  );
  pointerArrow.rotation.x = Math.PI;
  pointerArrow.position.y = isZain ? 2.18 : 1.98;
  root.add(pointerArrow);

  return {
    root,
    bodyTilt,
    headGroup,
    eyeGroups,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    activeRing,
    hatGroup,
    hatMeshes,
    clothMat,
    trimMat,
    pantsMat,
    capeGroup,
    glassesGroup,
    vacuumGroup,
    carryMount,
    guideArrow,
    pointerArrow,
    owner,
  };
}

export function applyBrotherWardrobe(
  rig: BrotherRig,
  outfitId: OutfitId,
  hatId: HatId,
  showCape: boolean,
  showGlasses: boolean,
) {
  const colors = getOutfitColors(rig.owner, outfitId);
  rig.clothMat.color.set(colors.shirtHex);
  rig.trimMat.color.set(colors.trimHex);
  rig.pantsMat.color.set(colors.pantsHex);

  (Object.keys(rig.hatMeshes) as EquippableHatKey[]).forEach((k) => {
    rig.hatMeshes[k].visible = k === hatId;
  });

  rig.capeGroup.visible = showCape;
  rig.glassesGroup.visible = showGlasses;
}
