import * as THREE from 'three';

/** Stable procedural noise: textures look identical between runs and across devices. */
let textureRandomState = 0x6d2b79f5;
function textureRandom(): number {
  textureRandomState = (textureRandomState + 0x6d2b79f5) | 0;
  let t = textureRandomState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function addFineGrain(ctx: CanvasRenderingContext2D, size: number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = textureRandom() * size;
    const y = textureRandom() * size;
    const light = textureRandom() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.035)' : 'rgba(20,16,12,0.035)';
    const dot = 0.6 + textureRandom() * 1.4;
    ctx.fillRect(x, y, dot, dot);
  }
}


function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  if (isColor) addFineGrain(
    canvas.getContext('2d')!,
    canvas.width,
    Math.round(canvas.width * canvas.height / 190),
  );
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodFloorTexture(
  baseHex: string,
  grainHex: string,
  maxAnisotropy: number,
  repeat = 4,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const shade = (row % 2 === 0 ? 1 : -1) * 10 + ((row * 29) % 14) - 7;
    ctx.fillStyle =
      shade >= 0 ? `rgba(255,245,220,${shade / 240})` : `rgba(32,18,6,${-shade / 200})`;
    ctx.fillRect(0, y, 512, plankH);

    // Subtle organic multi-plank horizontal tonal shift
    const seamX = (row * 192 + 64) % 512;
    ctx.fillStyle = row % 3 === 0 ? 'rgba(255,238,205,0.06)' : 'rgba(25,14,4,0.06)';
    ctx.fillRect(seamX, y, 512 - seamX, plankH);

    // Richer curved wood grain fibers
    ctx.strokeStyle = grainHex;
    for (let g = 0; g < 16; g++) {
      ctx.lineWidth = 1.0 + (g % 3) * 0.45;
      ctx.globalAlpha = 0.08 + (g % 4) * 0.025;
      ctx.beginPath();
      const gy = y + 3 + g * 3.8;
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(
          x,
          gy + Math.sin(x * 0.024 + row * 1.9 + g * 0.7) * 2.2 + Math.cos(x * 0.06 + g) * 0.6,
        );
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Subtle natural wood knot
    if (row % 2 === 1 || row === 0) {
      const kx = (row * 137 + 90) % 440 + 36;
      const ky = y + 22 + (row % 3) * 10;
      const knotGrad = ctx.createRadialGradient(kx, ky, 1, kx, ky, 12);
      knotGrad.addColorStop(0, 'rgba(38,22,10,0.42)');
      knotGrad.addColorStop(0.5, 'rgba(70,42,18,0.18)');
      knotGrad.addColorStop(1, 'rgba(70,42,18,0)');
      ctx.fillStyle = knotGrad;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 14, 7, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft bevel highlight on top edge & shadow seam below
    ctx.fillStyle = 'rgba(255,248,230,0.14)';
    ctx.fillRect(0, y + 2, 512, 2);
    ctx.fillStyle = 'rgba(28,15,6,0.4)';
    ctx.fillRect(0, y, 512, 2);
    ctx.fillStyle = 'rgba(28,15,6,0.14)';
    ctx.fillRect(0, y + plankH - 3, 512, 3);

    // Staggered vertical end-joint seam
    ctx.fillStyle = 'rgba(28,15,6,0.36)';
    ctx.fillRect(seamX, y, 2, plankH);
    ctx.fillStyle = 'rgba(255,248,230,0.1)';
    ctx.fillRect(seamX + 2, y, 1.5, plankH);
  }

  return finalizeTexture(c, repeat, repeat, maxAnisotropy, true);
}

export function createTileFloorTexture(
  colorA: string,
  colorB: string,
  groutColor: string,
  maxAnisotropy: number,
  repeat = 5,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = groutColor;
  ctx.fillRect(0, 0, 512, 512);

  // Grout subtle grain
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(textureRandom() * 512, textureRandom() * 512, 2, 2);
  }

  const step = 128;
  const pad = 5;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const tx = col * step + pad;
      const ty = r * step + pad;
      const tw = step - pad * 2;
      const even = (r + col) % 2 === 0;
      ctx.fillStyle = even ? colorA : colorB;
      ctx.fillRect(tx, ty, tw, tw);

      // Subtle diagonal marble / ceramic veining
      ctx.strokeStyle = even ? 'rgba(120,115,105,0.11)' : 'rgba(255,255,255,0.13)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const vShift = ((r * 3 + col * 5) % 4) * 18;
      ctx.moveTo(tx + 8, ty + vShift + 10);
      ctx.bezierCurveTo(
        tx + tw * 0.35,
        ty + vShift + 38,
        tx + tw * 0.65,
        ty + tw - vShift - 24,
        tx + tw - 8,
        ty + tw - 14,
      );
      ctx.stroke();

      // Subtle mineral speckles
      for (let s = 0; s < 16; s++) {
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(
          tx + ((s * 37 + r * 19) % (tw - 6)) + 3,
          ty + ((s * 53 + col * 29) % (tw - 6)) + 3,
          3,
          3,
        );
      }

      // Soft ceramic top-left highlight & bottom-right shadow bevel
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(tx, ty, tw, 4);
      ctx.fillRect(tx, ty, 4, tw);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(tx, ty + tw - 4, tw, 4);
      ctx.fillRect(tx + tw - 4, ty, 4, tw);
    }
  }
  return finalizeTexture(c, repeat, repeat, maxAnisotropy, true);
}

export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#668653';
  ctx.fillRect(0, 0, 512, 512);

  // Broad, irregular tonal patches replace repeated mowing bands.
  for (let i = 0; i < 230; i++) {
    const x = textureRandom() * 512;
    const y = textureRandom() * 512;
    const rx = 7 + textureRandom() * 34;
    const ry = 5 + textureRandom() * 24;
    const alpha = 0.025 + textureRandom() * 0.055;
    ctx.fillStyle = textureRandom() > 0.48
      ? `rgba(34,76,37,${alpha})`
      : `rgba(190,184,122,${alpha * 0.8})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, textureRandom() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blades in small clusters, not a uniform repeating stripe pattern.
  for (let i = 0; i < 2600; i++) {
    const x = textureRandom() * 512;
    const y = textureRandom() * 512;
    const bright = textureRandom() > 0.52;
    ctx.fillStyle = bright ? 'rgba(177,194,126,0.22)' : 'rgba(28,63,34,0.22)';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((textureRandom() - 0.5) * 0.8);
    ctx.fillRect(0, 0, 1.2 + textureRandom() * 1.2, 3 + textureRandom() * 4);
    ctx.restore();
  }

  // Subtle wildflower specks
  for (let i = 0; i < 18; i++) {
    const x = textureRandom() * 512;
    const y = textureRandom() * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,179,0.55)' : 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, 12, 12, maxAnisotropy, true);
}

export function createPlasterWallTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical warm wainscoting gradient + plaster speckles
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.12)');
  grad.addColorStop(0.75, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(60,40,20,0.1)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(90,70,50,0.04)';
    ctx.fillRect(textureRandom() * 256, textureRandom() * 256, 3, 3);
  }

  return finalizeTexture(c, 2, 1, maxAnisotropy, true);
}

export function createRugTexture(
  primary: string,
  border: string,
  accent: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = border;
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, 220, 220);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(36, 36, 184, 184);

  // Cozy geometric diamond motif
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(128, 70);
  ctx.lineTo(186, 128);
  ctx.lineTo(128, 186);
  ctx.lineTo(70, 128);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(128, 95);
  ctx.lineTo(161, 128);
  ctx.lineTo(128, 161);
  ctx.lineTo(95, 128);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 1;
  // Soft weave lines
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  return finalizeTexture(c, 1, 1, maxAnisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18,14,10,0.52)');
  grad.addColorStop(0.55, 'rgba(18,14,10,0.22)');
  grad.addColorStop(1, 'rgba(18,14,10,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOwnerHaloTexture(colorHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 24, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.58, 'rgba(255,255,255,0)');
  grad.addColorStop(0.72, colorHex);
  grad.addColorStop(0.84, colorHex);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createConcreteFloorTexture(maxAnisotropy: number, repeat = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#9aa1aa';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete aggregate noise
  for (let i = 0; i < 1800; i++) {
    const x = textureRandom() * 512;
    const y = textureRandom() * 512;
    const light = textureRandom() > 0.5;
    ctx.fillStyle = light ? 'rgba(240,244,248,0.09)' : 'rgba(55,65,81,0.1)';
    ctx.fillRect(x, y, 2 + textureRandom() * 3, 2 + textureRandom() * 3);
  }

  // Expansion seams
  ctx.strokeStyle = 'rgba(55,65,81,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  // Subtle yellow workshop stripe along one edge
  ctx.fillStyle = 'rgba(234,179,8,0.22)';
  ctx.fillRect(0, 248, 512, 16);

  return finalizeTexture(c, repeat, repeat, maxAnisotropy, true);
}

export function createSpillTexture(colorHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);

  const blobs = [
    [64, 64, 38],
    [42, 54, 24],
    [86, 58, 22],
    [54, 86, 20],
    [78, 84, 18],
    [98, 72, 10],
    [28, 74, 11],
  ];
  ctx.fillStyle = colorHex;
  ctx.globalAlpha = 0.88;
  for (const [bx, by, r] of blobs) {
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft glossy highlight droplets
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(54, 48, 12, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(82, 52, 6, 3, -0.2, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


/** Irregular, softly weathered paving stones for every outdoor garden scene. */
export function createPavingStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#8f8a80';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 6;
  const cols = 5;
  const cellW = 512 / cols;
  const cellH = 512 / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const inset = 5 + ((row * 7 + col * 11) % 5);
      const x = col * cellW + inset;
      const y = row * cellH + inset;
      const w = cellW - inset * 2;
      const h = cellH - inset * 2;
      const tone = 126 + ((row * 31 + col * 19) % 48);
      ctx.fillStyle = `rgb(${tone + 8},${tone + 5},${tone - 2})`;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 3);
      ctx.lineTo(x + w - 7, y + 1);
      ctx.lineTo(x + w - 2, y + h * 0.42);
      ctx.lineTo(x + w - 9, y + h - 3);
      ctx.lineTo(x + 6, y + h - 1);
      ctx.lineTo(x + 1, y + h * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(35,31,26,0.28)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.17)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 6);
      ctx.lineTo(x + w - 10, y + 4);
      ctx.stroke();
      for (let speck = 0; speck < 22; speck++) {
        const sx = x + 5 + textureRandom() * (w - 10);
        const sy = y + 5 + textureRandom() * (h - 10);
        const alpha = 0.035 + textureRandom() * 0.09;
        ctx.fillStyle = textureRandom() > 0.5
          ? `rgba(255,255,255,${alpha})`
          : `rgba(25,22,18,${alpha})`;
        ctx.fillRect(sx, sy, 2 + textureRandom() * 3, 2 + textureRandom() * 3);
      }
    }
  }
  return finalizeTexture(c, 1, 1, maxAnisotropy, true);
}

export function createRoadTexture(maxAnisotropy: number, repeatX = 1, repeatY = 6): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#35383b';
  ctx.fillRect(0, 0, 512, 512);

  // Fine aggregate and uneven asphalt tone.
  for (let i = 0; i < 12500; i++) {
    const x = textureRandom() * 512;
    const y = textureRandom() * 512;
    const tone = textureRandom();
    ctx.fillStyle = tone > 0.55
      ? `rgba(190,190,184,${0.018 + textureRandom() * 0.045})`
      : `rgba(0,0,0,${0.025 + textureRandom() * 0.065})`;
    const size = 0.6 + textureRandom() * 2.0;
    ctx.fillRect(x, y, size, size);
  }

  // Subtle long-wear bands from traffic, with broken edges.
  for (const x of [82, 104, 408, 430]) {
    const grad = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(12,13,14,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 10, 0, 20, 512);
  }

  // Occasional sealed repair patches and fine hairline cracks.
  for (let i = 0; i < 9; i++) {
    const x = 34 + textureRandom() * 444;
    const y = textureRandom() * 512;
    const w = 12 + textureRandom() * 32;
    const h = 8 + textureRandom() * 22;
    ctx.fillStyle = 'rgba(20,22,24,0.16)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(15,16,18,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y + h * 0.2);
    ctx.lineTo(x + w * 0.45, y + h * 0.55);
    ctx.lineTo(x + w * 0.7, y + h * 0.85);
    ctx.stroke();
  }

  // Faded edge lines.
  ctx.fillStyle = 'rgba(210,214,211,0.30)';
  ctx.fillRect(14, 0, 5, 512);
  ctx.fillRect(493, 0, 5, 512);

  // Worn yellow centre dashes with softly feathered paint edges.
  ctx.fillStyle = 'rgba(145,119,48,0.22)';
  ctx.fillRect(249, 18, 14, 104);
  ctx.fillRect(249, 270, 14, 104);
  ctx.fillStyle = 'rgba(218,184,91,0.82)';
  ctx.fillRect(251, 20, 10, 100);
  ctx.fillRect(251, 272, 10, 100);

  return finalizeTexture(c, repeatX, repeatY, maxAnisotropy, true);
}

export function createSignTexture(
  titleAr: string,
  subtitleEn: string,
  bgHex: string,
  borderHex: string,
  textHex = '#ffffff',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px "Tajawal", "Cairo", sans-serif';
  ctx.fillText(titleAr, 256, 62);

  ctx.globalAlpha = 0.88;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(subtitleEn, 256, 118);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodBumpTexture(maxAnisotropy: number, repeat = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const tone = 135 + ((row * 23) % 24) - 12;
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
    ctx.fillRect(0, y, 512, plankH);

    // Subtle grain grooves
    for (let g = 0; g < 16; g++) {
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(60,60,60,0.34)' : 'rgba(215,215,215,0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const gy = y + 3 + g * 3.8;
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.024 + row * 1.9 + g * 0.7) * 2.2);
      }
      ctx.stroke();
    }

    // Recessed plank seams
    ctx.fillStyle = '#181818';
    ctx.fillRect(0, y, 512, 3);
    const seamX = (row * 192 + 64) % 512;
    ctx.fillRect(seamX, y, 3, plankH);
  }
  return finalizeTexture(c, repeat, repeat, maxAnisotropy, false);
}

export function createWoodRoughnessTexture(maxAnisotropy: number, repeat = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#989898'; // satin varnished wood (~0.60 roughness)
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const rVal = 128 + ((row * 19) % 44);
    ctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    ctx.fillRect(0, y, 512, plankH);

    // Matte recessed seams
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, y, 512, 3);
    const seamX = (row * 192 + 64) % 512;
    ctx.fillRect(seamX, y, 3, plankH);

    // Slight sheen streaks along grain
    for (let g = 0; g < 8; g++) {
      ctx.fillStyle = g % 2 === 0 ? 'rgba(90,90,90,0.22)' : 'rgba(180,180,180,0.16)';
      ctx.fillRect(0, y + 6 + g * 7, 512, 2);
    }
  }
  return finalizeTexture(c, repeat, repeat, maxAnisotropy, false);
}

export function createTileBumpTexture(maxAnisotropy: number, repeat = 5): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#202020'; // deeply recessed grout
  ctx.fillRect(0, 0, 512, 512);
  const step = 128;
  const pad = 5;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const tx = col * step + pad;
      const ty = r * step + pad;
      const tw = step - pad * 2;
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(tx, ty, tw, tw);
      ctx.strokeStyle = '#9a9a9a';
      ctx.lineWidth = 3;
      ctx.strokeRect(tx + 2, ty + 2, tw - 4, tw - 4);
    }
  }
  return finalizeTexture(c, repeat, repeat, maxAnisotropy, false);
}

export function createTileRoughnessTexture(maxAnisotropy: number, repeat = 5): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#f0f0f0'; // matte grout (~0.94)
  ctx.fillRect(0, 0, 512, 512);
  const step = 128;
  const pad = 5;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const tx = col * step + pad;
      const ty = r * step + pad;
      const tw = step - pad * 2;
      const shade = (r + col) % 2 === 0 ? 64 : 78; // glossy ceramic (~0.25-0.31)
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(tx, ty, tw, tw);
      // Subtle micro-wear speckles
      for (let s = 0; s < 14; s++) {
        ctx.fillStyle = 'rgba(130,130,130,0.22)';
        ctx.fillRect(
          tx + ((s * 41 + r * 17) % (tw - 8)) + 4,
          ty + ((s * 59 + col * 23) % (tw - 8)) + 4,
          5,
          5,
        );
      }
    }
  }
  return finalizeTexture(c, repeat, repeat, maxAnisotropy, false);
}

export function createPlasterBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const v = 96 + ((i * 53) % 64);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(textureRandom() * 256, textureRandom() * 256, 2 + (i % 3), 2 + (i % 2));
  }
  return finalizeTexture(c, 2, 1, maxAnisotropy, false);
}

export function createConcreteBumpTexture(maxAnisotropy: number, repeat = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#8c8c8c';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2800; i++) {
    const bright = i % 2 === 0;
    ctx.fillStyle = bright ? 'rgba(210,210,210,0.34)' : 'rgba(55,55,55,0.36)';
    ctx.fillRect(textureRandom() * 512, textureRandom() * 512, 2 + textureRandom() * 3, 2 + textureRandom() * 3);
  }
  ctx.strokeStyle = '#202020';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);
  return finalizeTexture(c, repeat, repeat, maxAnisotropy, false);
}

export function createGrassBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const v = 70 + Math.floor(textureRandom() * 145);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(textureRandom() * 512, textureRandom() * 512, 2.5, 6);
  }
  return finalizeTexture(c, 12, 12, maxAnisotropy, false);
}

export function createWindowSkyTexture(skyHex: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#60a5fa');
  grad.addColorStop(0.55, skyHex);
  grad.addColorStop(1, '#fef3c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft wispy clouds
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.beginPath();
  ctx.ellipse(80, 96, 48, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(115, 86, 32, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(190, 128, 42, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle distant sunlit tree silhouettes at bottom edge
  ctx.fillStyle = 'rgba(74,124,89,0.55)';
  ctx.beginPath();
  ctx.arc(36, 248, 42, Math.PI, 0);
  ctx.arc(110, 256, 38, Math.PI, 0);
  ctx.arc(212, 250, 48, Math.PI, 0);
  ctx.fill();

  // Diagonal glass reflection glint
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 35);
  ctx.lineTo(52, 0);
  ctx.lineTo(106, 0);
  ctx.lineTo(0, 92);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWallAOTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64);
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(22,16,10,0)');
  grad.addColorStop(0.7, 'rgba(22,16,10,0.16)');
  grad.addColorStop(1, 'rgba(18,12,8,0.46)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createApartmentFacadeTexture(
  wallHex: string,
  trimHex: string,
  windowLitHex: string,
  maxAnisotropy: number,
  floors = 4,
  cols = 3,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle stucco grain
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(textureRandom() * 512, textureRandom() * 512, 5, 5);
  }

  const rowH = 512 / floors;
  const colW = 512 / cols;

  for (let r = 0; r < floors; r++) {
    const ry = r * rowH;
    // Horizontal floor slab line
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, ry, 512, 8);

    for (let col = 0; col < cols; col++) {
      const cx = col * colW;
      const wx = cx + colW * 0.22;
      const wy = ry + rowH * 0.24;
      const ww = colW * 0.56;
      const wh = rowH * 0.54;

      // Window recess frame
      ctx.fillStyle = '#b8b2a8';
      ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);

      // Darker blue-grey glazing with a restrained sky reflection.
      const isLit = (r * 7 + col * 3) % 5 === 0;
      const glass = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      glass.addColorStop(0, isLit ? windowLitHex : '#526d7a');
      glass.addColorStop(0.42, isLit ? '#b6aa8b' : '#78909a');
      glass.addColorStop(1, isLit ? '#d2c29e' : '#405661');
      ctx.fillStyle = glass;
      ctx.fillRect(wx, wy, ww, wh);

      // Narrow reflection streak and subtle lower interior shade.
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(wx + 3, wy + 3, Math.max(3, ww * 0.16), wh - 6);
      ctx.fillStyle = 'rgba(16,27,32,0.18)';
      ctx.fillRect(wx, wy + wh * 0.78, ww, wh * 0.22);

      // Slim warm aluminium mullions.
      ctx.fillStyle = '#d8d0c2';
      ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      ctx.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
    }
  }

  return finalizeTexture(c, 1, 1, maxAnisotropy, true);
}

export function createPcScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 144);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1d4ed8');
  grad.addColorStop(1, '#06b6d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 144);

  // Cute game HUD shapes on monitor
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(64, 58, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(108, 36, 118, 16);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(108, 64, 88, 14);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(28, 102, 200, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}


