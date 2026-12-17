import * as THREE from 'three';

export interface SkinTextureSet {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates seamless 512x512 procedural PBR maps for a pale spectral/ethereal human hand:
 * - Albedo: pale alabaster/milky ivory skin with subtle organic mottling & faint grey-rose undertones
 * - Bump: cellular pores, dermal micro-ridges, and subtle knuckle/skin creases
 * - Roughness: realistic skin micro-specularity variance (0.38 - 0.66)
 */
export function createSkinTextures(lowPower = false): SkinTextureSet {
  const size = lowPower ? 256 : 512;
  const rand = mulberry32(20261215);
  const blobCount = lowPower ? 40 : 95;
  const grainCount = lowPower ? 600 : 2200;
  const creaseCount = lowPower ? 32 : 64;
  const poreCount = lowPower ? 1200 : 5200;
  const roughSpotCount = lowPower ? 55 : 120;

  // 1. PALE SPECTRAL ALBEDO
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  aCtx.fillStyle = '#e5e2dd';
  aCtx.fillRect(0, 0, size, size);

  // Subtle organic tonal variation (milky white & soft smoke-grey)
  for (let i = 0; i < blobCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 26 + rand() * 72;
    const roll = rand();
    const color =
      roll > 0.55
        ? 'rgba(255, 255, 255, 0.085)'
        : roll > 0.18
          ? 'rgba(186, 184, 188, 0.085)'
          : 'rgba(218, 200, 198, 0.065)'; // whisper-faint warm ivory-blush undertone
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const g = aCtx.createRadialGradient(x + ox, y + oy, 2, x + ox, y + oy, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        aCtx.fillStyle = g;
        aCtx.beginPath();
        aCtx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        aCtx.fill();
      }
    }
  }

  // Whisper-faint smoke-grey subsurface veins
  aCtx.lineCap = 'round';
  for (let v = 0; v < 5; v++) {
    let vx = rand() * size;
    let vy = rand() * size;
    aCtx.strokeStyle = 'rgba(132, 136, 144, 0.05)';
    aCtx.lineWidth = 2.5 + rand() * 3.0;
    aCtx.beginPath();
    aCtx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (rand() - 0.35) * 70;
      vy += (rand() - 0.5) * 65;
      aCtx.lineTo(vx, vy);
    }
    aCtx.stroke();
  }

  // Micro tonal grain + subtle skin pore shadows
  for (let i = 0; i < grainCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.5 + rand() * 1.15;
    aCtx.fillStyle = rand() > 0.45 ? 'rgba(255, 255, 255, 0.065)' : 'rgba(154, 152, 160, 0.065)';
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Soft knuckle/joint crease shading bands (repeating cleanly)
  for (let k = 0; k < 6; k++) {
    const ky = (k / 6) * size;
    const grad = aCtx.createLinearGradient(0, ky - 8, 0, ky + 8);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(130, 128, 136, 0.075)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, ky - 8, size, 16);
  }

  // 2. BUMP MAP (pores, dermal ridges, and subtle organic creases)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  bCtx.strokeStyle = 'rgba(224, 224, 224, 0.095)';
  bCtx.lineWidth = 1.1;
  for (let y = -size; y < size * 2; y += 4.5) {
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    for (let x = 0; x <= size; x += 28) {
      bCtx.lineTo(x, y + Math.sin(x * 0.032 + y * 0.022) * 3.4 + (rand() - 0.5) * 1.5);
    }
    bCtx.stroke();
  }

  // Sculpted knuckle / phalanx skin creases
  for (let c = 0; c < creaseCount; c++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 24 + rand() * 52;
    const ang = (rand() - 0.5) * 0.42;
    bCtx.strokeStyle = 'rgba(42, 42, 42, 0.22)';
    bCtx.lineWidth = 1.0 + rand() * 0.9;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.quadraticCurveTo(
      x + Math.cos(ang) * len * 0.5,
      y + Math.sin(ang) * len * 0.5 + (rand() - 0.5) * 4.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    bCtx.stroke();
  }

  for (let p = 0; p < poreCount; p++) {
    const x = rand() * size;
    const y = rand() * size;
    const pr = 0.5 + rand() * 1.0;
    bCtx.fillStyle = 'rgba(42, 42, 42, 0.22)';
    bCtx.beginPath();
    bCtx.arc(x, y, pr, 0, Math.PI * 2);
    bCtx.fill();

    bCtx.fillStyle = 'rgba(220, 220, 220, 0.11)';
    bCtx.beginPath();
    bCtx.arc(x - 0.6, y - 0.6, pr * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  // 3. ROUGHNESS MAP (0.38..0.66)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  rCtx.fillStyle = 'rgb(134, 134, 134)';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < roughSpotCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 44;
    const v = rand() > 0.5 ? 'rgba(98, 98, 98, 0.16)' : 'rgba(170, 170, 170, 0.14)';
    const g = rCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, v);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  return {
    albedoMap,
    bumpMap,
    roughnessMap,
    dispose: () => {
      albedoMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}
