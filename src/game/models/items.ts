import * as THREE from 'three';
import type { DropOffZone, SpillDef, TaskItem } from '../levels';

export interface ItemRig {
  root: THREE.Group;
  visualPivot: THREE.Group;
  haloMesh: THREE.Mesh;
  glowMaterials: THREE.MeshStandardMaterial[];
  data: TaskItem;
  collected: boolean;
  carriedBy: 'zain' | 'yasser' | null;
  collectAnim: number; // 0 = idle, >0..1 shrinking burst
  baseY: number;
}

export interface DropOffZoneRig {
  root: THREE.Group;
  ringMesh: THREE.Mesh;
  padMat: THREE.MeshStandardMaterial;
  beaconMats: THREE.MeshStandardMaterial[];
  zone: DropOffZone;
}

export interface SpillRig {
  root: THREE.Group;
  puddleMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  data: SpillDef;
  cleaned: boolean;
  cleanAnim: number;
}

function makeMat(color: string, roughness = 0.65, metalness = 0.05): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function buildItemMesh(kind: TaskItem['kind'], ownerHex: string, ownerDark: string, roomPrefix = '', itemId = ''): THREE.Group {
  const g = new THREE.Group();

  switch (kind) {
    case 'pillow': {
      // Soft overfilled cushion: rounded fabric volume, not a hard rectangular block.
      const fabric = makeMat('#eff3f7', 0.98, 0);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), fabric);
      body.scale.set(1, 0.29, 0.72);
      body.position.y = 0.17;
      body.castShadow = true;
      g.add(body);
      const piping = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.018, 6, 24), makeMat('#cbd5e1', 0.98));
      piping.rotation.x = Math.PI / 2;
      piping.position.y = 0.18;
      piping.scale.set(1.16, 0.78, 1);
      g.add(piping);
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), makeMat('#94a3b8', 0.9));
      tuft.position.set(0, 0.31, 0);
      g.add(tuft);
      // Subtle stitched seams and shallow fabric creases make it read as cloth.
      [-1, 1].forEach((side) => {
        const seam = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.009, 5, 20, Math.PI), makeMat('#d8dee8', 0.98));
        seam.rotation.x = Math.PI / 2;
        seam.rotation.z = side * 0.08;
        seam.position.set(side * 0.12, 0.205, 0);
        seam.scale.set(0.82, 0.72, 1);
        g.add(seam);
      });
      break;
    }
    case 'toy': {
      // Child-sized plastic toy robot: softly rounded shell, articulated limbs and a clear face visor.
      const shell = makeMat('#d8e1e8', 0.38, 0.18);
      const accent = makeMat(ownerHex, 0.42, 0.12);
      const dark = makeMat('#263746', 0.32, 0.22);
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), shell);
      torso.scale.set(0.86, 1.02, 0.62);
      torso.position.y = 0.42;
      torso.castShadow = true;
      g.add(torso);
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.22, 0.055), accent);
      chest.position.set(0, 0.43, 0.178);
      g.add(chest);
      const chestLight = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), makeMat('#fef08a', 0.28, 0.2));
      chestLight.position.set(0, 0.44, 0.21);
      g.add(chestLight);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), shell);
      head.scale.set(1.08, 0.82, 0.82);
      head.position.y = 0.82;
      head.castShadow = true;
      g.add(head);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), dark);
      visor.scale.set(1.08, 0.58, 0.28);
      visor.position.set(0, 0.83, 0.17);
      g.add(visor);
      [-0.07, 0.07].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), makeMat('#67e8f9', 0.2, 0.55));
        eye.position.set(x, 0.84, 0.218);
        g.add(eye);
      });
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 12), dark);
      neck.position.y = 0.65;
      g.add(neck);
      [-1, 1].forEach((side) => {
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), accent);
        shoulder.position.set(side * 0.27, 0.53, 0);
        g.add(shoulder);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.3, 10), shell);
        arm.position.set(side * 0.34, 0.36, 0);
        arm.rotation.z = side * -0.22;
        g.add(arm);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), dark);
        hand.position.set(side * 0.37, 0.2, 0);
        g.add(hand);
        const hip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), dark);
        hip.position.set(side * 0.12, 0.18, 0);
        g.add(hip);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.2, 10), shell);
        leg.position.set(side * 0.12, 0.09, 0);
        g.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.2), dark);
        foot.position.set(side * 0.12, 0.035, 0.045);
        g.add(foot);
      });
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 8), accent);
      antenna.position.y = 1.02;
      g.add(antenna);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), makeMat('#f59e0b', 0.28, 0.25));
      tip.position.y = 1.1;
      g.add(tip);
      // Small shoulder joints, ear-side bolts and a lower service panel add toy-scale detail.
      [-1, 1].forEach((side) => {
        const joint = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), dark);
        joint.position.set(side * 0.29, 0.49, 0);
        g.add(joint);
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), makeMat('#fbbf24', 0.3, 0.35));
        bolt.position.set(side * 0.19, 0.88, 0.145);
        g.add(bolt);
      });
      const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.045), dark);
      lowerPanel.position.set(0, 0.25, 0.17);
      g.add(lowerPanel);
      break;
    }
    case 'book': {
      // Hardcover picture book with a visible page block, rounded spine and printed cover inset.
      const coverMat = makeMat(ownerHex, 0.72);
      const pagesMat = makeMat('#fff8e7', 0.96);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.105, 0.78), pagesMat);
      pages.position.set(0.015, 0.105, 0);
      pages.castShadow = true;
      g.add(pages);
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.84), coverMat);
      front.position.set(0, 0.17, 0);
      g.add(front);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.84), makeMat(ownerDark, 0.78));
      back.position.set(0, 0.035, 0);
      g.add(back);
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.84, 12), coverMat);
      spine.rotation.x = Math.PI / 2;
      spine.position.set(-0.325, 0.105, 0);
      g.add(spine);
      const picture = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.42), makeMat('#fef3c7', 0.9));
      picture.position.set(0.08, 0.193, -0.02);
      picture.rotation.x = -Math.PI / 2;
      g.add(picture);
      const bookmark = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.018, 0.28), makeMat('#fbbf24', 0.7));
      bookmark.position.set(0.2, 0.19, 0.28);
      g.add(bookmark);
      // A visible picture-book cover illustration and fine page-edge lines.
      const coverBadge = new THREE.Mesh(new THREE.CircleGeometry(0.115, 16), makeMat('#fbbf24', 0.78));
      coverBadge.position.set(-0.1, 0.193, -0.06);
      coverBadge.rotation.x = -Math.PI / 2;
      g.add(coverBadge);
      [-0.02, 0.015, 0.05].forEach((z) => {
        const pageLine = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.008, 0.008), makeMat('#d6cbb3', 0.98));
        pageLine.position.set(0.02, 0.12, z);
        g.add(pageLine);
      });
      break;
    }
    case 'paper': {
      // Loose drawing sheets with slightly offset corners, pencil and visible colored sketch strokes.
      const sheetMat = makeMat('#fffef7', 0.98);
      const sheet1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.012, 0.86), sheetMat);
      sheet1.position.y = 0.025;
      sheet1.rotation.y = 0.12;
      sheet1.castShadow = true;
      g.add(sheet1);
      const sheet2 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.012, 0.8), makeMat('#f5edda', 0.98));
      sheet2.position.set(0.045, 0.04, -0.025);
      sheet2.rotation.y = -0.18;
      g.add(sheet2);
      const pencilMat = makeMat('#eab308', 0.52);
      const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 8), pencilMat);
      pencil.rotation.z = Math.PI / 2;
      pencil.rotation.y = 0.4;
      pencil.position.set(0.08, 0.065, 0.12);
      g.add(pencil);
      const pencilTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 8), makeMat('#64748b', 0.7));
      pencilTip.rotation.z = -Math.PI / 2;
      pencilTip.position.set(0.38, 0.065, 0.12);
      g.add(pencilTip);
      // Simple colored drawing marks sit just above the page surface.
      const strokes = [
        { x: -0.12, z: -0.13, w: 0.22, color: '#60a5fa' },
        { x: 0.08, z: -0.02, w: 0.18, color: '#f472b6' },
        { x: -0.04, z: 0.08, w: 0.26, color: '#f59e0b' },
      ];
      strokes.forEach((stroke) => {
        const line = new THREE.Mesh(new THREE.BoxGeometry(stroke.w, 0.006, 0.018), makeMat(stroke.color, 0.85));
        line.position.set(stroke.x, 0.052, stroke.z);
        line.rotation.y = 0.25;
        g.add(line);
      });
      // Childlike drawing: sun, simple house roof and two window marks.
      const sun = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), makeMat('#fbbf24', 0.8));
      sun.rotation.x = -Math.PI / 2;
      sun.position.set(0.2, 0.058, -0.22);
      g.add(sun);
      const house = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.13), makeMat('#fb7185', 0.82));
      house.position.set(-0.22, 0.058, -0.2);
      g.add(house);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.11, 4), makeMat('#60a5fa', 0.82));
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-0.22, 0.115, -0.2);
      g.add(roof);
      break;
    }
    case 'chair': {
      const wood = makeMat('#8d5a33', 0.75);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.68), makeMat(ownerHex, 0.72));
      seat.position.y = 0.48;
      seat.castShadow = true;
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.09), wood);
      back.position.set(0, 0.78, -0.29);
      back.castShadow = true;
      g.add(back);
      [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.48, 8), wood);
        leg.position.set(x, 0.24, z);
        leg.castShadow = true;
        g.add(leg);
      });
      break;
    }
    case 'box': {
      if (roomPrefix === 'g') {
        // Garden tool crate: open, slatted timber sides with a visible handle.
        const wood = makeMat('#8b5a2b', 0.9);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.58), makeMat('#a87542', 0.88));
        base.position.y = 0.08;
        g.add(base);
        [-0.28, 0.28].forEach((x) => {
          const end = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.58), wood);
          end.position.set(x, 0.32, 0);
          g.add(end);
        });
        [-0.19, 0.02, 0.22].forEach((y) => {
          const front = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.075, 0.07), wood);
          front.position.set(0, y + 0.12, 0.27);
          const back = front.clone();
          back.position.z = -0.27;
          g.add(front, back);
        });
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 7, 12, Math.PI), makeMat('#cbd5e1', 0.35, 0.75));
        handle.position.set(0, 0.58, 0);
        handle.rotation.z = Math.PI;
        g.add(handle);
        // Small garden-tool handles make the crate read as outdoor equipment.
        [-0.16, 0, 0.16].forEach((x, i) => {
          const tool = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 7), makeMat(['#b77942', '#64748b', '#a16207'][i], 0.8));
          tool.position.set(x, 0.47, 0);
          tool.rotation.z = (i - 1) * 0.12;
          g.add(tool);
        });
      } else {
        // Living-room parcel: closed cardboard box with a broad packing-tape seam.
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 0.76), makeMat('#c28e54', 0.85));
        crate.position.y = 0.29;
        crate.castShadow = true;
        g.add(crate);
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.60, 0.78), makeMat('#e7c98b', 0.72));
        tape.position.y = 0.295;
        g.add(tape);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.82), makeMat('#a8743e', 0.8));
        lid.position.y = 0.59;
        g.add(lid);
        const label = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.018), makeMat('#fef3c7', 0.9));
        label.position.set(0.18, 0.34, 0.393);
        g.add(label);
      }
      break;
    }
    case 'cushion': {
      const cush = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 12), makeMat(ownerHex, 0.98));
      cush.scale.set(1, 0.38, 0.9);
      cush.position.y = 0.16;
      cush.rotation.y = 0.45;
      cush.castShadow = true;
      g.add(cush);
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), makeMat(ownerDark, 0.9));
      tuft.position.y = 0.3;
      g.add(tuft);
      break;
    }
    case 'remote': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.84), makeMat('#1f2937', 0.35, 0.3));
      body.position.y = 0.1;
      body.castShadow = true;
      g.add(body);
      const power = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), makeMat(ownerHex, 0.3));
      power.position.set(0, 0.17, -0.26);
      g.add(power);
      for (let r = 0; r < 3; r++) {
        for (let c = -1; c <= 1; c++) {
          const btn = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.055), makeMat('#cbd5e1', 0.4));
          btn.position.set(c * 0.08, 0.17, 0.02 + r * 0.11);
          g.add(btn);
        }
      }
      break;
    }
    case 'leafBag': {
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), makeMat('#3b5f2e', 0.82));
      bag.scale.set(1, 1.15, 1);
      bag.position.y = 0.38;
      bag.castShadow = true;
      g.add(bag);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 12), makeMat(ownerHex, 0.6));
      tie.rotation.x = Math.PI / 2;
      tie.position.y = 0.78;
      g.add(tie);
      const frill = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.24, 8), makeMat('#4d7c3f', 0.8));
      frill.rotation.x = Math.PI;
      frill.position.y = 0.88;
      g.add(frill);
      break;
    }
    case 'bucket': {
      const isSmallGardenPail = itemId === 'g6';
      const height = isSmallGardenPail ? 0.38 : 0.62;
      const radius = isSmallGardenPail ? 0.3 : 0.38;
      const tub = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius * 0.74, height, 18, 1, true),
        makeMat(isSmallGardenPail ? '#4b9a73' : '#7c9b9d', 0.42, isSmallGardenPail ? 0.08 : 0.62),
      );
      tub.position.y = height / 2;
      tub.castShadow = true;
      g.add(tub);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.028, 8, 20), makeMat('#cbd5e1', 0.28, 0.78));
      rim.position.y = height;
      g.add(rim);
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(radius * 0.84, 18),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = height - 0.025;
      g.add(water);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.028, 8, 20, Math.PI), makeMat('#94a3b8', 0.25, 0.85));
      handle.position.y = height + 0.02;
      g.add(handle);
      if (!isSmallGardenPail) {
        // Galvanized garden bucket: two reinforced bands and a side grip.
        [0.16, 0.46].forEach((y) => {
          const band = new THREE.Mesh(new THREE.TorusGeometry(radius * (y < 0.2 ? 0.82 : 0.96), 0.018, 6, 18), makeMat('#dbe4e8', 0.24, 0.82));
          band.position.y = y;
          g.add(band);
        });
      } else {
        // Small green watering pail with a visible pouring lip.
        const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.18, 10), makeMat('#b8d8c2', 0.38));
        lip.position.set(radius * 0.82, height * 0.72, 0);
        lip.rotation.z = -Math.PI / 2;
        g.add(lip);
      }
      break;
    }
    case 'vase': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.22, 0.42, 14), makeMat('#c2683d', 0.78));
      pot.position.y = 0.21;
      pot.castShadow = true;
      g.add(pot);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.33, 0.08, 14), makeMat(ownerHex, 0.7));
      rim.position.y = 0.42;
      g.add(rim);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), makeMat('#22c55e', 0.82));
      bush.position.y = 0.58;
      g.add(bush);
      [[0, 0.84, 0, '#f43f5e'], [0.16, 0.72, 0.1, '#facc15'], [-0.15, 0.74, -0.08, '#fb7185']].forEach(([x, y, z, col]) => {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), makeMat(col as string, 0.6));
        fl.position.set(x as number, y as number, z as number);
        g.add(fl);
      });
      break;
    }
    case 'wateringCan': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.48, 14), makeMat(ownerHex, 0.3, 0.45));
      body.position.y = 0.24;
      body.castShadow = true;
      g.add(body);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.52, 10), makeMat('#94a3b8', 0.28, 0.75));
      spout.position.set(0.38, 0.34, 0);
      spout.rotation.z = -0.85;
      g.add(spout);
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.08, 10), makeMat('#fbbf24', 0.25, 0.85));
      rose.position.set(0.58, 0.5, 0);
      rose.rotation.z = -0.85;
      g.add(rose);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 14, Math.PI), makeMat(ownerDark, 0.35, 0.5));
      handle.position.set(-0.28, 0.28, 0);
      handle.rotation.z = Math.PI / 2;
      g.add(handle);
      break;
    }
    case 'basket': {
      if (itemId === 'w1') {
        // Tall woven hamper with two side grips and folded fabric peeking out.
        const wicker = makeMat('#b88952', 0.96);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.72, 18, 1, true), wicker);
        body.position.y = 0.36;
        body.castShadow = true;
        g.add(body);
        [0.12, 0.28, 0.44, 0.6].forEach((y) => {
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.34 - y * 0.035, 0.018, 6, 18), makeMat('#80552f', 0.98));
          band.position.y = y;
          g.add(band);
        });
        [-1, 1].forEach((side) => {
          const grip = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 10, Math.PI), makeMat('#80552f', 0.95));
          grip.position.set(side * 0.34, 0.48, 0);
          grip.rotation.z = Math.PI / 2;
          g.add(grip);
        });
        const clothes = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), makeMat('#c4d9e8', 0.94));
        clothes.scale.set(1, 0.38, 1);
        clothes.position.y = 0.69;
        g.add(clothes);
      } else {
        // Low ventilated plastic laundry basket, visibly different from the hamper.
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.36, 0.32, 16), makeMat('#e7edf0', 0.72));
        base.position.y = 0.16;
        base.castShadow = true;
        g.add(base);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 8, 18), makeMat('#f8fafc', 0.55));
        rim.position.y = 0.34;
        g.add(rim);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const slot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.035), makeMat('#7baab4', 0.72));
          slot.position.set(Math.cos(a) * 0.405, 0.17, Math.sin(a) * 0.405);
          slot.rotation.y = -a;
          g.add(slot);
        }
        const clothes = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), makeMat('#bae6fd', 0.92));
        clothes.scale.set(1, 0.42, 1);
        clothes.position.y = 0.38;
        g.add(clothes);
      }
      break;
    }
    case 'towel': {
      if (roomPrefix === 'bt') {
        // Bathroom hand towel: compact folded rectangle with a stitched border.
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.38), makeMat('#dbeafe', 0.96));
        cloth.position.y = 0.08;
        cloth.castShadow = true;
        g.add(cloth);
        const fold = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 0.16), makeMat('#93c5fd', 0.96));
        fold.position.set(0, 0.17, 0.04);
        g.add(fold);
        [-0.23, 0.23].forEach((x) => {
          const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.32), makeMat('#2563eb', 0.8));
          stitch.position.set(x, 0.145, 0);
          g.add(stitch);
        });
      } else {
        // Laundry towels: a taller stack of plush folded bath towels with visible hems.
        const colors = ['#f8fafc', '#63a9b2', '#fde68a'];
        [0, 1, 2].forEach((i) => {
          const layer = new THREE.Mesh(
            new THREE.BoxGeometry(0.76 - i * 0.07, 0.17, 0.54 - i * 0.06),
            makeMat(colors[i], 0.96),
          );
          layer.position.set(i % 2 ? 0.025 : -0.015, 0.085 + i * 0.17, i % 2 ? -0.015 : 0.015);
          layer.castShadow = true;
          g.add(layer);
          const hem = new THREE.Mesh(new THREE.BoxGeometry(0.62 - i * 0.06, 0.018, 0.025), makeMat(i === 1 ? '#326a73' : '#d6b978', 0.9));
          hem.position.set(layer.position.x, 0.13 + i * 0.17, 0.54 / 2 - i * 0.03 + 0.008);
          g.add(hem);
        });
      }
      break;
    }
    case 'socks': {
      const sockMat = makeMat(ownerHex, 0.92);
      const toeMat = makeMat('#fef08a', 0.92);
      [-0.17, 0.17].forEach((x, idx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.16), sockMat);
        leg.position.set(x, 0.26, idx * 0.08 - 0.04);
        leg.rotation.z = idx === 0 ? 0.18 : -0.18;
        leg.castShadow = true;
        g.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.34), toeMat);
        foot.position.set(x, 0.09, idx * 0.08 + 0.06);
        g.add(foot);
      });
      break;
    }
    case 'shirt': {
      // Shirt laid flat: torso, short sleeves, collar opening and hem.
      const fabric = makeMat(ownerHex, 0.98);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.56), fabric);
      torso.position.y = 0.07;
      torso.castShadow = true;
      g.add(torso);
      [-1, 1].forEach((side) => {
        const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.27), fabric);
        sleeve.position.set(side * 0.32, 0.07, -0.1);
        sleeve.rotation.y = side * -0.18;
        g.add(sleeve);
      });
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.025, 6, 16, Math.PI), makeMat('#f8fafc', 0.96));
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.115, -0.19);
      g.add(collar);
      const hem = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.018, 0.018), makeMat(ownerDark, 0.98));
      hem.position.set(0, 0.11, 0.27);
      g.add(hem);
      break;
    }
    case 'pot': {
      const metal = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.44, 18), makeMat('#cbd5e1', 0.22, 0.88));
      metal.position.y = 0.22;
      metal.castShadow = true;
      g.add(metal);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 20), makeMat('#94a3b8', 0.2, 0.92));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.44;
      g.add(rim);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.08, 18), makeMat(ownerHex, 0.28, 0.55));
      lid.position.y = 0.48;
      g.add(lid);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), makeMat('#fbbf24', 0.22, 0.88));
      knob.position.y = 0.57;
      g.add(knob);
      [-0.45, 0.45].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.16), makeMat('#334155', 0.6));
        ear.position.set(x, 0.34, 0);
        g.add(ear);
      });
      break;
    }
    case 'pan': {
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.14, 20), makeMat('#1f2937', 0.34, 0.72));
      pan.position.y = 0.1;
      pan.castShadow = true;
      g.add(pan);
      const eggWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 14), makeMat('#fffef7', 0.45));
      eggWhite.position.set(-0.04, 0.17, 0.02);
      g.add(eggWhite);
      const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), makeMat('#f59e0b', 0.28));
      yolk.scale.set(1, 0.55, 1);
      yolk.position.set(-0.04, 0.19, 0.02);
      g.add(yolk);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.11), makeMat(ownerHex, 0.55));
      handle.position.set(0.62, 0.14, 0);
      handle.rotation.z = 0.14;
      g.add(handle);
      break;
    }
    case 'spoon': {
      const wood = makeMat('#b47b44', 0.65);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.86, 10), wood);
      stick.rotation.z = Math.PI / 2;
      stick.position.set(0.06, 0.18, 0);
      stick.castShadow = true;
      g.add(stick);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), makeMat(ownerHex, 0.5));
      bowl.scale.set(1.25, 0.45, 0.92);
      bowl.position.set(-0.4, 0.16, 0);
      bowl.castShadow = true;
      g.add(bowl);
      break;
    }
    case 'mug': {
      // Hollow ceramic mug with a visible inner wall and glazed rim.
      const profile = [
        new THREE.Vector2(0, 0.035), new THREE.Vector2(0.16, 0.035),
        new THREE.Vector2(0.2, 0.06), new THREE.Vector2(0.225, 0.43),
        new THREE.Vector2(0.205, 0.45), new THREE.Vector2(0.17, 0.12),
        new THREE.Vector2(0, 0.12),
      ];
      const cup = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), makeMat('#fffdf5', 0.22, 0.02));
      cup.position.y = 0;
      cup.castShadow = true;
      g.add(cup);
      const tea = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), makeMat('#78350f', 0.2));
      tea.rotation.x = -Math.PI / 2;
      tea.position.y = 0.39;
      g.add(tea);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 18, Math.PI), makeMat('#fffdf5', 0.22));
      handle.position.set(0.22, 0.24, 0);
      handle.rotation.z = -Math.PI / 2;
      g.add(handle);
      break;
    }
    // --- BATHROOM ITEMS ---
    case 'rubberDuck': {
      const yellow = makeMat('#facc15', 0.28, 0.05);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), yellow);
      body.scale.set(1.2, 0.85, 0.95);
      body.position.y = 0.26;
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), yellow);
      head.position.set(0.2, 0.56, 0);
      head.castShadow = true;
      g.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), makeMat('#f97316', 0.4));
      beak.rotation.z = -Math.PI / 2;
      beak.position.set(0.42, 0.54, 0);
      g.add(beak);
      const eyeMat = makeMat('#111827', 0.15);
      [-0.08, 0.08].forEach((z) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
        eye.position.set(0.34, 0.62, z);
        g.add(eye);
      });
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 12), makeMat(ownerHex, 0.7));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0.16, 0.43, 0);
      g.add(scarf);
      break;
    }
    case 'shampoo': {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.72, 16), makeMat(ownerHex, 0.25, 0.12));
      bottle.position.y = 0.36;
      bottle.castShadow = true;
      g.add(bottle);
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.232, 0.32, 16), makeMat('#fef9c3', 0.65));
      label.position.y = 0.34;
      g.add(label);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 12), makeMat('#ffffff', 0.35));
      cap.position.y = 0.78;
      g.add(cap);
      const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.07), makeMat('#ffffff', 0.35));
      nozzle.position.set(0.08, 0.86, 0);
      g.add(nozzle);
      break;
    }
    case 'soap': {
      const dish = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.48), makeMat('#f8fafc', 0.3));
      dish.position.y = 0.07;
      dish.castShadow = true;
      g.add(dish);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.34), makeMat(ownerHex, 0.45));
      bar.position.y = 0.19;
      bar.rotation.y = 0.1;
      bar.castShadow = true;
      g.add(bar);
      const bubbleMat = makeMat('#e0f2fe', 0.1, 0.2);
      [[-0.22, 0.31, 0.12, 0.07], [0.16, 0.32, -0.08, 0.055], [0.02, 0.34, 0.08, 0.045]].forEach(([x, y, z, r]) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bubbleMat);
        b.position.set(x, y, z);
        g.add(b);
      });
      break;
    }
    case 'sponge': {
      const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.48), makeMat('#facc15', 0.94));
      sponge.position.y = 0.16;
      sponge.castShadow = true;
      g.add(sponge);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.48), makeMat(ownerHex, 0.96));
      pad.position.y = 0.32;
      g.add(pad);
      break;
    }
    case 'toothbrushCup': {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.48, 16), makeMat(ownerHex, 0.3, 0.05));
      cup.position.y = 0.24;
      cup.castShadow = true;
      g.add(cup);
      [[-0.08, 0.22, '#f8fafc'], [0.09, -0.18, '#fde047']].forEach(([x, rz, col]) => {
        const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.56, 8), makeMat(col as string, 0.4));
        brush.position.set(x as number, 0.58, 0);
        brush.rotation.z = rz as number;
        g.add(brush);
        const bristle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.05), makeMat('#38bdf8', 0.85));
        bristle.position.set((x as number) + (rz as number) * -0.16, 0.82, 0);
        g.add(bristle);
      });
      break;
    }
    // --- GARAGE ITEMS ---
    case 'wrench': {
      const steel = makeMat('#cbd5e1', 0.25, 0.88);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.14), steel);
      bar.position.y = 0.16;
      bar.castShadow = true;
      g.add(bar);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.17), makeMat(ownerHex, 0.65));
      grip.position.y = 0.16;
      g.add(grip);
      [-0.42, 0.42].forEach((x) => {
        const head = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 8, 12, Math.PI * 1.45), steel);
        head.rotation.x = Math.PI / 2;
        head.rotation.z = x > 0 ? 0.8 : -2.3;
        head.position.set(x, 0.16, 0);
        g.add(head);
      });
      break;
    }
    case 'toolbox': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.52), makeMat(ownerHex, 0.32, 0.48));
      body.position.y = 0.23;
      body.castShadow = true;
      g.add(body);
      const latch1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.06), makeMat('#f8fafc', 0.25, 0.85));
      latch1.position.set(-0.22, 0.32, 0.27);
      const latch2 = latch1.clone();
      latch2.position.x = 0.22;
      g.add(latch1, latch2);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 16, Math.PI), makeMat('#1f2937', 0.45, 0.4));
      handle.position.y = 0.48;
      g.add(handle);
      break;
    }
    case 'helmet': {
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        makeMat('#facc15', 0.25, 0.18),
      );
      shell.position.y = 0.12;
      shell.castShadow = true;
      g.add(shell);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.07, 18), makeMat('#facc15', 0.25, 0.18));
      brim.position.y = 0.11;
      g.add(brim);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.66), makeMat(ownerHex, 0.45));
      stripe.position.y = 0.42;
      g.add(stripe);
      break;
    }
    case 'cone': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), makeMat('#1f2937', 0.78));
      base.position.y = 0.04;
      base.castShadow = true;
      g.add(base);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.76, 14), makeMat('#f97316', 0.48));
      cone.position.y = 0.45;
      cone.castShadow = true;
      g.add(cone);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.16, 14), makeMat('#ffffff', 0.35));
      stripe.position.y = 0.48;
      g.add(stripe);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.09, 14), makeMat(ownerHex, 0.5));
      ring.position.y = 0.26;
      g.add(ring);
      break;
    }
    case 'hose': {
      const hoseMat = makeMat(ownerHex, 0.42, 0.15);
      for (let i = 0; i < 3; i++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32 - i * 0.055, 0.065, 10, 20), hoseMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = 0.08 + i * 0.09;
        coil.castShadow = true;
        g.add(coil);
      }
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 10), makeMat('#fbbf24', 0.25, 0.85));
      nozzle.rotation.z = Math.PI / 2;
      nozzle.position.set(0.34, 0.24, 0.18);
      g.add(nozzle);
      break;
    }
    case 'oilCan': {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.42, 16), makeMat(ownerHex, 0.3, 0.72));
      can.position.y = 0.21;
      can.castShadow = true;
      g.add(can);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), makeMat(ownerHex, 0.3, 0.72));
      dome.position.y = 0.4;
      g.add(dome);
      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.46, 10), makeMat('#fbbf24', 0.25, 0.85));
      spout.position.set(0.24, 0.65, 0);
      spout.rotation.z = -0.58;
      g.add(spout);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 12, Math.PI), makeMat('#334155', 0.5, 0.6));
      handle.position.set(-0.28, 0.28, 0);
      handle.rotation.z = Math.PI / 2;
      g.add(handle);
      break;
    }
    case 'plate': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.08, 22), makeMat('#f8fafc', 0.22, 0.05));
      base.position.y = 0.09;
      base.castShadow = true;
      g.add(base);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.04, 8, 22), makeMat(ownerHex, 0.3));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.13;
      g.add(rim);
      break;
    }
    case 'bowl': {
      // Rounded open ceramic bowl, with a real cavity rather than stacked cylinders.
      const profile = [
        new THREE.Vector2(0, 0.04), new THREE.Vector2(0.18, 0.04),
        new THREE.Vector2(0.28, 0.09), new THREE.Vector2(0.4, 0.28),
        new THREE.Vector2(0.37, 0.3), new THREE.Vector2(0.25, 0.14),
        new THREE.Vector2(0.12, 0.11), new THREE.Vector2(0, 0.11),
      ];
      const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), makeMat(ownerHex, 0.24, 0.02));
      bowl.castShadow = true;
      g.add(bowl);
      break;
    }
    case 'napkin': {
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), makeMat('#fffef7', 0.92));
      cloth.position.y = 0.1;
      cloth.castShadow = true;
      g.add(cloth);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 14), makeMat(ownerHex, 0.35, 0.45));
      ring.rotation.z = Math.PI / 2;
      ring.position.set(0, 0.21, 0);
      g.add(ring);
      break;
    }
    case 'pitcher': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.62, 16), makeMat(ownerHex, 0.2, 0.1));
      body.position.y = 0.34;
      body.castShadow = true;
      g.add(body);
      const juice = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 14), makeMat('#fb923c', 0.18));
      juice.position.y = 0.63;
      g.add(juice);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 8, 14, Math.PI), makeMat('#f8fafc', 0.3));
      handle.position.set(0.27, 0.36, 0);
      handle.rotation.z = -Math.PI / 2;
      g.add(handle);
      break;
    }
    case 'legoBox': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.58), makeMat(ownerHex, 0.35));
      box.position.y = 0.22;
      box.castShadow = true;
      g.add(box);
      [-0.2, 0, 0.2].forEach((bx, idx) => {
        const brick = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.16, 0.24),
          makeMat(['#facc15', '#22c55e', '#f43f5e'][idx], 0.3),
        );
        brick.position.set(bx, 0.46, 0);
        g.add(brick);
      });
      break;
    }
    case 'plushBear': {
      const fur = makeMat('#b45309', 0.94, 0);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), fur);
      belly.position.y = 0.28;
      belly.castShadow = true;
      g.add(belly);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), fur);
      head.position.y = 0.66;
      head.castShadow = true;
      g.add(head);
      [-0.17, 0.17].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), fur);
        ear.position.set(ex, 0.84, 0);
        g.add(ear);
      });
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.08), makeMat(ownerHex, 0.7));
      bow.position.set(0, 0.48, 0.22);
      g.add(bow);
      break;
    }
    case 'ball': {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 16), makeMat(ownerHex, 0.28, 0.05));
      sphere.position.y = 0.35;
      sphere.castShadow = true;
      g.add(sphere);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 22), makeMat('#fef08a', 0.3));
      band.position.y = 0.35;
      g.add(band);
      break;
    }
    case 'drum': {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.38, 18), makeMat(ownerHex, 0.45));
      shell.position.y = 0.22;
      shell.castShadow = true;
      g.add(shell);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 18), makeMat('#fffbeb', 0.75));
      top.position.y = 0.42;
      g.add(top);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), makeMat('#92400e', 0.7));
      stick.rotation.z = Math.PI / 2;
      stick.rotation.y = 0.5;
      stick.position.set(0, 0.49, 0);
      g.add(stick);
      break;
    }
    case 'lantern': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.42), makeMat('#334155', 0.45, 0.7));
      frame.position.y = 0.32;
      frame.castShadow = true;
      g.add(frame);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.42, 0.32),
        new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: '#f59e0b',
          emissiveIntensity: 0.9,
          roughness: 0.2,
        }),
      );
      glow.position.y = 0.32;
      g.add(glow);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 4), makeMat(ownerHex, 0.35, 0.6));
      cap.position.y = 0.7;
      cap.rotation.y = Math.PI / 4;
      g.add(cap);
      break;
    }
    case 'plantPot': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.44, 14), makeMat(ownerHex, 0.65));
      pot.position.y = 0.22;
      pot.castShadow = true;
      g.add(pot);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), makeMat('#22c55e', 0.7));
        leaf.position.set(Math.cos(a) * 0.16, 0.56, Math.sin(a) * 0.16);
        g.add(leaf);
      }
      break;
    }
    case 'mat': {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.92, 16), makeMat(ownerHex, 0.88));
      roll.rotation.z = Math.PI / 2;
      roll.position.y = 0.2;
      roll.castShadow = true;
      g.add(roll);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 16), makeMat('#facc15', 0.5));
      strap.position.set(0, 0.2, 0);
      strap.rotation.y = Math.PI / 2;
      g.add(strap);
      break;
    }
    // --- STORAGE & MISSING PARTS ---
    case 'gear': {
      const metal = makeMat(ownerHex, 0.24, 0.82);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 10, 18), metal);
      ring.position.y = 0.36;
      ring.rotation.x = 0.35;
      ring.castShadow = true;
      g.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12), makeMat('#fef08a', 0.25, 0.85));
      hub.rotation.x = Math.PI / 2 + 0.35;
      hub.position.y = 0.36;
      g.add(hub);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.14), metal);
        tooth.position.set(Math.cos(a) * 0.36, 0.36 + Math.sin(a) * 0.32, Math.sin(a) * 0.12);
        tooth.rotation.z = a;
        g.add(tooth);
      }
      break;
    }
    case 'battery': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 16), makeMat('#1f2937', 0.32, 0.4));
      body.position.y = 0.34;
      body.castShadow = true;
      g.add(body);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.28, 16), makeMat(ownerHex, 0.28, 0.35));
      band.position.y = 0.44;
      g.add(band);
      const glow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#eab308', emissiveIntensity: 0.9 }),
      );
      glow.position.y = 0.2;
      g.add(glow);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), makeMat('#cbd5e1', 0.2, 0.9));
      cap.position.y = 0.72;
      g.add(cap);
      break;
    }
    case 'chip': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.66), makeMat('#065f46', 0.45, 0.2));
      pcb.position.y = 0.18;
      pcb.castShadow = true;
      g.add(pcb);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), makeMat('#0f172a', 0.3, 0.6));
      core.position.y = 0.24;
      g.add(core);
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.04, 0.2),
        new THREE.MeshStandardMaterial({ color: ownerHex, emissive: ownerHex, emissiveIntensity: 0.65 }),
      );
      stripe.position.y = 0.32;
      g.add(stripe);
      for (let i = -1; i <= 1; i++) {
        [-0.38, 0.38].forEach((side) => {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.07), makeMat('#facc15', 0.22, 0.92));
          pin.position.set(side, 0.17, i * 0.18);
          g.add(pin);
        });
      }
      break;
    }
    case 'key': {
      const brass = makeMat('#f59e0b', 0.22, 0.88);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 16), brass);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.24, 0.18, 0);
      ring.castShadow = true;
      g.add(ring);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.09), brass);
      shaft.position.set(0.18, 0.18, 0);
      shaft.castShadow = true;
      g.add(shaft);
      const bit1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.18), brass);
      bit1.position.set(0.32, 0.18, 0.1);
      const bit2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.14), brass);
      bit2.position.set(0.44, 0.18, 0.08);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), makeMat(ownerHex, 0.2));
      gem.position.set(-0.24, 0.22, 0);
      g.add(bit1, bit2, gem);
      break;
    }
    case 'flashlight': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.62, 14), makeMat(ownerHex, 0.35, 0.4));
      body.rotation.z = Math.PI / 2;
      body.position.set(-0.04, 0.22, 0);
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.22, 14), makeMat('#1f2937', 0.3, 0.55));
      head.rotation.z = Math.PI / 2;
      head.position.set(0.34, 0.22, 0);
      g.add(head);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.04, 14),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 1.0 }),
      );
      lens.rotation.z = Math.PI / 2;
      lens.position.set(0.45, 0.22, 0);
      g.add(lens);
      break;
    }
    case 'compass': {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 18), makeMat('#d97706', 0.25, 0.85));
      rim.position.y = 0.16;
      rim.castShadow = true;
      g.add(rim);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.13, 18), makeMat('#fffbeb', 0.5));
      dial.position.y = 0.17;
      g.add(dial);
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.36), makeMat(ownerHex, 0.35));
      needle.position.y = 0.25;
      needle.rotation.y = 0.45;
      g.add(needle);
      break;
    }
    case 'walkie': {
      const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.2), makeMat('#1e293b', 0.4, 0.25));
      caseMesh.position.y = 0.3;
      caseMesh.castShadow = true;
      g.add(caseMesh);
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.44, 0.05), makeMat(ownerHex, 0.45));
      front.position.set(0, 0.3, 0.1);
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.14, 0.06),
        new THREE.MeshStandardMaterial({ color: '#a7f3d0', emissive: '#10b981', emissiveIntensity: 0.45 }),
      );
      screen.position.set(0, 0.4, 0.11);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.42, 8), makeMat('#0f172a', 0.5));
      ant.position.set(-0.08, 0.74, 0);
      g.add(front, screen, ant);
      break;
    }
    case 'bolt': {
      const steel = makeMat('#94a3b8', 0.2, 0.9);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 12), steel);
      shaft.position.y = 0.32;
      shaft.castShadow = true;
      g.add(shaft);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 6), makeMat(ownerHex, 0.26, 0.72));
      head.position.y = 0.62;
      head.castShadow = true;
      g.add(head);
      const washer = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 16), makeMat('#facc15', 0.22, 0.88));
      washer.rotation.x = Math.PI / 2;
      washer.position.y = 0.14;
      g.add(washer);
      break;
    }
  }

  return g;
}

export function createItemRig(
  data: TaskItem,
  contactShadowTex: THREE.CanvasTexture,
  haloZain: THREE.CanvasTexture,
  haloYasser: THREE.CanvasTexture,
  opts?: { hardSearch?: boolean; competitive?: boolean; haloGold?: THREE.CanvasTexture },
): ItemRig {
  // Each room family has its own object-material palette. Ownership remains
  // communicated by the floor halo, so the objects themselves do not all read
  // as the same blue/red set when several rooms are viewed back-to-back.
  const roomPrefix = data.id.match(/^[a-z]+/)?.[0] ?? '';
  const roomPalettes: Record<string, [string, string]> = {
    b: ['#7c8fc8', '#46588e'],       // bedroom: soft periwinkle
    l: ['#c17a45', '#754326'],       // living: warm terracotta
    g: ['#6d9b4d', '#365d2b'],       // garden: leaf green
    w: ['#63a9b2', '#326a73'],       // laundry: clean aqua
    k: ['#d18a54', '#874b2c'],       // kitchen: warm copper
    bt: ['#55b9c4', '#28727c'],      // bathroom: fresh turquoise
    gr: ['#8b929d', '#4c5561'],      // garage: workshop steel
    dn: ['#c7a45c', '#80612c'],      // dining: ceramic gold
    pl: ['#c879a5', '#814568'],      // playroom: playful rose
    rf: ['#8b9b62', '#52613a'],      // rooftop: herb green
    st: ['#8b82a8', '#51486d'],      // storage: muted explorer violet
    pr: ['#d0a13f', '#805a19'],      // parts race: brass
  };
  const [roomAccent, roomAccentDark] = roomPalettes[roomPrefix] ?? ['#7c8fc8', '#46588e'];
  const ownerHex = opts?.competitive ? '#f59e0b' : roomAccent;
  const ownerDark = opts?.competitive ? '#b45309' : roomAccentDark;

  const isZain = data.owner === 'zain';
  const root = new THREE.Group();
  root.position.set(data.position[0], 0, data.position[2]);

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(opts?.hardSearch ? 0.95 : 1.25, opts?.hardSearch ? 0.95 : 1.25),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: opts?.hardSearch ? 0.42 : 0.55,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  root.add(shadow);

  // Colored owner halo ring on floor (subtle in hard search rooms, gold in competitive race)
  const haloTex = opts?.competitive && opts.haloGold ? opts.haloGold : isZain ? haloZain : haloYasser;
  const haloSize = opts?.hardSearch ? 0.92 : 1.28;
  const haloMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(haloSize, haloSize),
    new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      opacity: opts?.hardSearch ? (opts?.competitive ? 0.42 : 0.18) : 0.48,
    }),
  );
  haloMesh.rotation.x = -Math.PI / 2;
  haloMesh.position.y = 0.025;
  haloMesh.renderOrder = 1;
  root.add(haloMesh);

  const visualPivot = buildItemMesh(data.kind, ownerHex, ownerDark, roomPrefix, data.id);
  // Bedroom clutter needs to remain readable at the room's wide camera distance.
  if (roomPrefix === 'b') visualPivot.scale.setScalar(1.14);
  visualPivot.position.y = 0.14;
  root.add(visualPivot);

  const glowMaterials: THREE.MeshStandardMaterial[] = [];
  visualPivot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mat = (obj as THREE.Mesh).material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        glowMaterials.push(mat);
      }
    }
  });

  return {
    root,
    visualPivot,
    haloMesh,
    glowMaterials,
    data,
    collected: false,
    carriedBy: null,
    collectAnim: 0,
    baseY: 0.14,
  };
}

export function createDropOffZoneRig(zone: DropOffZone, haloTex: THREE.CanvasTexture): DropOffZoneRig {
  const isZain = zone.owner === 'zain';
  const mainHex = isZain ? '#2563eb' : '#dc2626';
  const lightHex = isZain ? '#60a5fa' : '#f87171';

  const root = new THREE.Group();
  root.position.set(zone.position[0], 0, zone.position[1]);

  // Low wooden/plastic sorting mat pad
  const padMat = new THREE.MeshStandardMaterial({
    color: mainHex,
    roughness: 0.55,
    metalness: 0.12,
    emissive: mainHex,
    emissiveIntensity: 0.14,
  });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.24, 0.1, 24), padMat);
  pad.position.y = 0.05;
  pad.receiveShadow = true;
  root.add(pad);

  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.72 }),
  );
  inner.position.y = 0.055;
  inner.receiveShadow = true;
  root.add(inner);

  // Cute sorting basket / crate rim on back edge of pad
  const crateMat = new THREE.MeshStandardMaterial({ color: lightHex, roughness: 0.5 });
  const backBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.65), crateMat);
  backBox.position.set(0, 0.25, 0.55);
  backBox.castShadow = true;
  root.add(backBox);

  // Glowing pulsing halo ring
  const ringMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 3.05),
    new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.032;
  ringMesh.renderOrder = 1;
  root.add(ringMesh);

  // 2 small corner beacon posts
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  [-0.95, 0.95].forEach((bx) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.62, 10),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }),
    );
    post.position.set(bx, 0.31, -0.55);
    root.add(post);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: lightHex,
      emissive: mainHex,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat);
    bulb.position.set(bx, 0.68, -0.55);
    root.add(bulb);
    beaconMats.push(bulbMat);
  });

  return { root, ringMesh, padMat, beaconMats, zone };
}

export function createSpillRig(spill: SpillDef, spillTex: THREE.CanvasTexture): SpillRig {
  const root = new THREE.Group();
  root.position.set(spill.position[0], 0, spill.position[1]);

  const puddleMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: spillTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  puddleMesh.rotation.x = -Math.PI / 2;
  puddleMesh.position.y = 0.029;
  puddleMesh.renderOrder = 1;
  root.add(puddleMesh);

  // Tiny floating sparkle ring (gold for challenge mess events!)
  const ringMat = new THREE.MeshBasicMaterial({
    color: spill.isChallenge ? '#facc15' : '#38bdf8',
    transparent: true,
    opacity: spill.isChallenge ? 0.85 : 0.42,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.86, 20), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.036;
  root.add(ringMesh);

  return {
    root,
    puddleMesh,
    ringMesh,
    data: spill,
    cleaned: false,
    cleanAnim: 0,
  };
}

