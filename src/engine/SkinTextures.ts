import * as THREE from 'three';

export interface SkinTextureSet {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Clean monochrome porcelain-alabaster skin PBR generator.
 * - Avoids horizontal fold bands, dark crease slashes, and heavy spotted pores
 *   so the hand never reads dirty, scarred, or zombie-like behind frosted glass.
 * - Relies on ultra-subtle organic micro-velvet grain (~2.5% albedo variation,
 *   gentle 0.35 normal relief, smooth 0.48-0.60 roughness) and real 3D soft
 *   lighting/shadows for anatomical depth.
 */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 3): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

export function createSkinTextures(lowPower = false): SkinTextureSet {
  const size = lowPower ? 256 : 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  // Clean smooth micro-height field (tileable over repeat=3)
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      // Soft, multi-scale velvety noise (no directional stripes or sharp lines)
      const macro = fbm(nx * 5.0, ny * 5.0, 2);
      const micro = fbm(nx * 28.0 + 7.3, ny * 28.0 + 3.1, 3);
      const grain = hash2(x, y);

      // Gentle +-2.5% monochrome tonal variation around neutral porcelain (#e6e4e2)
      const toneShift = (macro - 0.5) * 7.0 + (micro - 0.5) * 4.0 + (grain - 0.5) * 1.5;
      const baseLum = Math.max(216, Math.min(242, 230 + toneShift));

      // Extremely restrained neutral-ivory balance
      aImg.data[p] = Math.round(Math.min(255, baseLum + 1));
      aImg.data[p + 1] = Math.round(baseLum);
      aImg.data[p + 2] = Math.round(Math.max(0, baseLum - 1));
      aImg.data[p + 3] = 255;

      // Smooth velvety skin roughness: 0.48 - 0.60 (approx 122 - 153)
      const roughVal = Math.max(
        122,
        Math.min(153, Math.round(138 + (macro - 0.5) * 16 + (micro - 0.5) * 10)),
      );
      rImg.data[p] = roughVal;
      rImg.data[p + 1] = roughVal;
      rImg.data[p + 2] = roughVal;
      rImg.data[p + 3] = 255;

      // Subtle height field for velvet tangent normal map
      heights[idx] = macro * 0.45 + micro * 0.55;
    }
  }

  // Convert height field -> soft tangent-space normal map
  const normalStrength = 0.35;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = y * size + x;
      const p = idx * 4;

      const dX = (heights[y * size + xp] - heights[y * size + xm]) * normalStrength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * normalStrength;

      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      nImg.data[p] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(3, 3);
  albedoMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.needsUpdate = true;

  return {
    albedoMap,
    normalMap,
    roughnessMap,
    dispose: () => {
      albedoMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}
