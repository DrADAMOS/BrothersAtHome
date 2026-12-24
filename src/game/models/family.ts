import * as THREE from 'three';
import type { InteractiveChore } from '../levels';

export interface CatRig {
  root: THREE.Group;
  body: THREE.Group;
  tail: THREE.Group;
  head: THREE.Group;
  bowTieGroup: THREE.Group;
  bellGroup: THREE.Group;
  x: number;
  z: number;
  rot: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  hopTimer: number;
  pawCooldown: number;
}

export interface MomRig {
  root: THREE.Group;
  waveArm: THREE.Group;
  head: THREE.Group;
  x: number;
  z: number;
}

export interface ChoreStationRig {
  root: THREE.Group;
  ringMesh: THREE.Mesh;
  progressArc: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  data: InteractiveChore;
  progress: number; // 0..1
  done: boolean;
}

export interface PowerStarRig {
  root: THREE.Group;
  star: THREE.Mesh;
  ring: THREE.Mesh;
  active: boolean;
  kind: 'star' | 'cookie';
  x: number;
  z: number;
  life: number;
}

export function createCatRig(contactShadowTex: THREE.CanvasTexture): CatRig {
  const root = new THREE.Group();
  // A soft, low-sheen coat responds to room lighting like short fur rather than plastic.
  const fur = new THREE.MeshPhysicalMaterial({
    color: '#c98745', roughness: 0.93, metalness: 0,
    sheen: 0.28, sheenColor: new THREE.Color('#f2c18b'), sheenRoughness: 0.96,
  });
  const stripe = new THREE.MeshStandardMaterial({ color: '#75452b', roughness: 0.97 });
  const cream = new THREE.MeshPhysicalMaterial({ color: '#f2e2c7', roughness: 0.96, sheen: 0.12 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#111827', roughness: 0.16, clearcoat: 0.35 });
  const noseMat = new THREE.MeshPhysicalMaterial({ color: '#bd7770', roughness: 0.62, sheen: 0.12 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.48 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  // Rounded feline torso with a raised shoulder line and natural haunch volume.
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, 36, 26), fur);
  torso.scale.set(0.82, 0.84, 1.34);
  torso.position.set(0, 0.32, -0.055);
  torso.castShadow = true;
  body.add(torso);

  const haunches = new THREE.Mesh(new THREE.SphereGeometry(0.25, 28, 20), fur);
  haunches.scale.set(1.02, 0.96, 1.12);
  haunches.position.set(0, 0.255, -0.29);
  haunches.castShadow = true;
  body.add(haunches);

  // Soft dorsal tabby markings follow the back instead of floating as a box.
  const backStripe = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 12), stripe);
  backStripe.scale.set(0.28, 0.12, 0.8);
  backStripe.position.set(0, 0.53, -0.05);
  body.add(backStripe);

  // Four short articulated-looking legs with rounded paws.
  [[-0.17, 0.2], [0.17, 0.2], [-0.17, -0.25], [0.17, -0.25]].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 4, 8), fur);
    leg.position.set(px, 0.15, pz);
    leg.castShadow = true;
    body.add(leg);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), cream);
    paw.scale.set(1.12, 0.62, 1.28);
    paw.position.set(px, 0.055, pz + 0.025);
    body.add(paw);

    // Three tiny toe cushions break the paw silhouette at close camera distance.
    for (let toe = -1; toe <= 1; toe++) {
      const toePad = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 7), cream);
      toePad.scale.set(0.9, 0.58, 1.1);
      toePad.position.set(px + toe * 0.032, 0.046, pz + 0.073);
      body.add(toePad);
    }
  });

  // Unlockable Cat Bow-Tie
  const bowTieGroup = new THREE.Group();
  bowTieGroup.position.set(0, 0.34, 0.33);
  const bowMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.45 });
  const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), bowMat);
  leftWing.rotation.z = -Math.PI / 2;
  leftWing.position.x = -0.07;
  const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), bowMat);
  rightWing.rotation.z = Math.PI / 2;
  rightWing.position.x = 0.07;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: '#fda4af' }));
  bowTieGroup.add(leftWing, rightWing, knot);
  bowTieGroup.visible = false;
  body.add(bowTieGroup);

  // Unlockable Cat Golden Bell Collar
  const bellGroup = new THREE.Group();
  bellGroup.position.set(0, 0.36, 0.24);
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.025, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 }),
  );
  collar.rotation.x = Math.PI / 2.2;
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.9, roughness: 0.18, emissive: '#92400e', emissiveIntensity: 0.25 }),
  );
  bell.position.set(0, -0.09, 0.16);
  bellGroup.add(collar, bell);
  bellGroup.visible = false;
  body.add(bellGroup);

  const head = new THREE.Group();
  head.position.set(0, 0.49, 0.34);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 32, 24), fur);
  skull.scale.set(1.02, 0.92, 1.08);
  skull.castShadow = true;
  head.add(skull);

  const innerEarMat = new THREE.MeshStandardMaterial({ color: '#d98a78', roughness: 0.92 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#a8a34a', roughness: 0.32, metalness: 0.02 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#172018', roughness: 0.18 });
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: '#fff9e8' });
  [-0.135, 0.135].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.22, 12), fur);
    ear.position.set(ex, 0.18, -0.005);
    ear.rotation.z = ex > 0 ? -0.2 : 0.2;
    ear.castShadow = true;
    head.add(ear);
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.047, 0.145, 10), innerEarMat);
    innerEar.position.set(ex, 0.185, 0.035);
    innerEar.rotation.z = ex > 0 ? -0.2 : 0.2;
    head.add(innerEar);

    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.043, 16, 12), cream);
    eyeSocket.scale.set(1.0, 0.88, 0.42);
    eyeSocket.position.set(ex * 0.68, 0.025, 0.185);
    head.add(eyeSocket);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.029, 14, 10), irisMat);
    iris.scale.set(0.9, 1.08, 0.48);
    iris.position.set(ex * 0.68, 0.025, 0.207);
    head.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), pupilMat);
    pupil.scale.set(0.8, 1.5, 0.5);
    pupil.position.set(ex * 0.68, 0.025, 0.221);
    head.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), eyeGlintMat);
    glint.position.set(ex * 0.68 - 0.006, 0.037, 0.228);
    head.add(glint);
  });

  // Soft muzzle pads, a small mouth and fine whiskers give the face a readable feline profile.
  const muzzleMat = new THREE.MeshStandardMaterial({ color: '#f8e8ca', roughness: 0.96 });
  for (const side of [-1, 1]) {
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), muzzleMat);
    muzzle.scale.set(1.0, 0.66, 0.58);
    muzzle.position.set(side * 0.052, -0.065, 0.185);
    head.add(muzzle);

    for (let i = 0; i < 3; i++) {
      const start = new THREE.Vector3(side * 0.09, -0.07 - i * 0.018, 0.205);
      const end = new THREE.Vector3(side * (0.31 + (i % 2) * 0.025), -0.025 - i * 0.045, 0.17);
      const curve = new THREE.CatmullRomCurve3([
        start,
        new THREE.Vector3((start.x + end.x) * 0.5, (start.y + end.y) * 0.5 + 0.018, 0.2),
        end,
      ]);
      const whisker = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 8, 0.004, 5, false),
        new THREE.MeshStandardMaterial({ color: '#e7d8c0', roughness: 0.9 }),
      );
      whisker.castShadow = false;
      head.add(whisker);
    }
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), noseMat);
  nose.scale.set(1.15, 0.78, 0.75);
  nose.position.set(0, -0.02, 0.225);
  head.add(nose);
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.026, 0.006, 5, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#754b45', roughness: 0.85 }),
  );
  mouth.position.set(0, -0.105, 0.205);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  body.add(head);

  const tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.32);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.39, 6, 12), fur);
  tailMesh.position.set(0, 0.23, -0.12);
  tailMesh.rotation.x = -0.72;
  tailMesh.castShadow = true;
  tail.add(tailMesh);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.047, 12, 10), stripe);
  tailTip.position.set(0, 0.39, -0.27);
  tail.add(tailTip);

  // Tabby rings follow the tail pivot, so they remain attached during idle swishes.
  for (let band = 0; band < 3; band++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 6, 12), stripe);
    ring.position.set(0, 0.13 + band * 0.105, -0.055 - band * 0.065);
    ring.rotation.x = -0.72;
    tail.add(ring);
  }
  body.add(tail);

  return {
    root,
    body,
    tail,
    head,
    bowTieGroup,
    bellGroup,
    x: 0.4,
    z: 3.4,
    rot: 0,
    targetX: -2.2,
    targetZ: 2.6,
    waitTimer: 2.0,
    hopTimer: 0,
    pawCooldown: 18,
  };
}

export function createMomRig(contactShadowTex: THREE.CanvasTexture): MomRig {
  const root = new THREE.Group();
  const dressMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.85 });
  const apronMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.9 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f5c7a2', roughness: 0.68 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  root.add(shadow);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 1.05, 16), dressMat);
  skirt.position.y = 0.525;
  skirt.castShadow = true;
  root.add(skirt);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.08), apronMat);
  apron.position.set(0, 0.58, 0.31);
  root.add(apron);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.52, 16), dressMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  root.add(torso);

  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.5, 10), dressMat);
  leftArm.position.set(-0.36, 1.18, 0);
  leftArm.rotation.z = 0.14;
  root.add(leftArm);

  const waveArm = new THREE.Group();
  waveArm.position.set(0.34, 1.42, 0);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.45, 10), dressMat);
  sleeve.position.y = -0.2;
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skinMat);
  hand.position.y = -0.45;
  waveArm.add(sleeve, hand);
  root.add(waveArm);

  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 16), skinMat);
  face.castShadow = true;
  head.add(face);

  const wrap = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.72),
    scarfMat,
  );
  wrap.rotation.x = -0.5;
  wrap.position.set(0, 0.04, -0.04);
  head.add(wrap);

  [-0.095, 0.095].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(ex, 0.02, 0.27);
    head.add(eye);
  });
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.012, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#6b2c26' }),
  );
  smile.position.set(0, -0.09, 0.26);
  smile.rotation.z = Math.PI;
  head.add(smile);
  root.add(head);

  return { root, waveArm, head, x: 0, z: 7.4 };
}

export function createChoreStationRig(chore: InteractiveChore): ChoreStationRig {
  const root = new THREE.Group();
  root.position.set(chore.position[0], 0, chore.position[1]);

  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.96, 28),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.04;
  root.add(ringMesh);

  // Inner progress fill ring (grows smoothly while holding E!)
  const progressArc = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 28),
    new THREE.MeshBasicMaterial({
      color: '#34d399',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  progressArc.rotation.x = -Math.PI / 2;
  progressArc.position.y = 0.045;
  progressArc.scale.setScalar(0.01);
  progressArc.visible = false;
  root.add(progressArc);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#eab308',
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.45,
  });
  const beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), beaconMat);
  beaconMesh.position.y = 1.15;
  root.add(beaconMesh);

  return { root, ringMesh, progressArc, beaconMesh, beaconMat, data: chore, progress: 0, done: false };
}

export function createPowerStarRig(contactShadowTex: THREE.CanvasTexture): PowerStarRig {
  const root = new THREE.Group();
  root.visible = false;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 20),
    new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 1.0,
      metalness: 0.7,
      roughness: 0.18,
    }),
  );
  star.position.y = 0.95;
  root.add(star);

  return { root, star, ring, active: false, kind: 'star', x: 0, z: 0, life: 0 };
}

export function createAtmosphereMotes(isOutdoor: boolean): {
  points: THREE.Points;
  speeds: Float32Array;
} {
  const count = isOutdoor ? 64 : 42;
  const pos = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 1] = 0.7 + Math.random() * 4.2;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    speeds[i] = 0.25 + Math.random() * 0.45;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: isOutdoor ? '#fef08a' : '#fffbeb',
    size: isOutdoor ? 0.19 : 0.12,
    transparent: true,
    opacity: isOutdoor ? 0.78 : 0.48,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  return { points, speeds };
}
