import * as THREE from 'three';

export interface ProceduralTextureSet {
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  leftPageAlbedo: THREE.CanvasTexture;
  rightPageAlbedo: THREE.CanvasTexture;
  leatherAlbedo: THREE.CanvasTexture;
  kraftAlbedo: THREE.CanvasTexture;
  featherAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  disposeAll: () => void;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createOakWoodCanvases(): { albedo: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctxA = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const ctxB = bump.getContext('2d')!;

  // Base warm aged oak tone
  ctxA.fillStyle = '#5B3A24';
  ctxA.fillRect(0, 0, size, size);

  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Wood grain streaks
  for (let i = 0; i < 240; i++) {
    const y = (i / 240) * size;
    const thickness = 1 + ((i * 7) % 3);
    const shade = (i % 5) - 2;
    const r = Math.min(255, Math.max(0, 84 + shade * 8));
    const g = Math.min(255, Math.max(0, 52 + shade * 5));
    const b = Math.min(255, Math.max(0, 32 + shade * 4));

    ctxA.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.55)`;
    ctxA.lineWidth = thickness;
    ctxA.beginPath();
    ctxA.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin(x * 0.02 + i * 0.35) * 3.5;
      ctxA.lineTo(x, y + wave);
    }
    ctxA.stroke();

    const bumpVal = 115 + shade * 14;
    ctxB.strokeStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
    ctxB.lineWidth = thickness;
    ctxB.beginPath();
    ctxB.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin(x * 0.02 + i * 0.35) * 3.5;
      ctxB.lineTo(x, y + wave);
    }
    ctxB.stroke();
  }

  // Subtle plank seams
  ctxA.strokeStyle = 'rgba(32, 18, 10, 0.45)';
  ctxA.lineWidth = 2;
  ctxB.strokeStyle = '#303030';
  ctxB.lineWidth = 2;
  for (const seamY of [128, 256, 384]) {
    ctxA.beginPath();
    ctxA.moveTo(0, seamY);
    ctxA.lineTo(size, seamY);
    ctxA.stroke();

    ctxB.beginPath();
    ctxB.moveTo(0, seamY);
    ctxB.lineTo(size, seamY);
    ctxB.stroke();
  }

  return { albedo, bump };
}

function createParchmentPageCanvas(isLeft: boolean): HTMLCanvasElement {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(isLeft ? w : 0, 0, isLeft ? 0 : w, 0);
  grad.addColorStop(0, '#DFCFB2');
  grad.addColorStop(0.12, '#F3E9D2');
  grad.addColorStop(0.88, '#F6EEDF');
  grad.addColorStop(1, '#E6D8BC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle parchment aging speckles
  for (let i = 0; i < 600; i++) {
    const x = (i * 97) % w;
    const y = (i * 173) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 96, 56, 0.05)' : 'rgba(255, 250, 240, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Gold double marginalia frame
  ctx.strokeStyle = '#B8893A';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 38, w - 72, h - 76);
  ctx.strokeStyle = 'rgba(184, 137, 58, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(44, 46, w - 88, h - 92);

  // Classic header vignette
  ctx.fillStyle = '#8A5D24';
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'center';
  ctx.fillText(isLeft ? 'دار الوَرّاق' : 'حكايات الخريف', w / 2, 92);

  // Simulated elegant literary ink lines (RTL feel)
  ctx.strokeStyle = 'rgba(58, 37, 24, 0.72)';
  ctx.lineCap = 'round';
  for (let row = 0; row < 15; row++) {
    const y = 136 + row * 28;
    const lineLen = row === 14 ? 190 : 350 - ((row * 37) % 45);
    const startX = w - 76;
    ctx.lineWidth = row === 0 ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    for (let seg = 1; seg <= 6; seg++) {
      const px = startX - (lineLen * seg) / 6;
      const py = y + Math.sin(row * 1.7 + seg * 2.1) * 1.8;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Small gilded crest at bottom center
  ctx.fillStyle = '#B8893A';
  ctx.beginPath();
  ctx.arc(w / 2, h - 66, 6, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

function createLeatherCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4A2419';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i++) {
    const x = (i * 53) % size;
    const y = (i * 89) % size;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(28, 12, 8, 0.28)' : 'rgba(112, 62, 42, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function createKraftParcelCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#C9AC82';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = (i * 41) % size;
    const y = (i * 73) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(115, 86, 52, 0.1)' : 'rgba(245, 232, 208, 0.14)';
    ctx.fillRect(x, y, 3, 1.5);
  }

  // Stamp label
  ctx.fillStyle = '#FAF3E5';
  ctx.fillRect(46, 76, 164, 104);
  ctx.strokeStyle = '#6E472B';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 82, 152, 92);

  ctx.fillStyle = '#3B2314';
  ctx.font = 'bold 20px serif';
  ctx.textAlign = 'center';
  ctx.fillText('دار الوَرّاق', size / 2, 120);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#8A5D24';
  ctx.fillText('#1042', size / 2, 150);

  return canvas;
}

function createFeatherCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#F5ECD8');
  grad.addColorStop(0.55, '#DFC497');
  grad.addColorStop(1, '#7D4F2D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(84, 52, 30, 0.28)';
  ctx.lineWidth = 1.5;
  for (let i = -size; i < size * 2; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 80, size);
    ctx.stroke();
  }

  return canvas;
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(26, 15, 9, 0.65)');
  grad.addColorStop(0.55, 'rgba(34, 20, 12, 0.28)');
  grad.addColorStop(1, 'rgba(34, 20, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return canvas;
}

export function createBookstoreTextures(maxAnisotropy: number): ProceduralTextureSet {
  const wood = createOakWoodCanvases();
  const woodAlbedo = configureTexture(wood.albedo, true, maxAnisotropy, 3, 3);
  const woodBump = configureTexture(wood.bump, false, maxAnisotropy, 3, 3);

  const leftPageAlbedo = configureTexture(createParchmentPageCanvas(true), true, maxAnisotropy);
  const rightPageAlbedo = configureTexture(createParchmentPageCanvas(false), true, maxAnisotropy);
  const leatherAlbedo = configureTexture(createLeatherCanvas(), true, maxAnisotropy, 2, 2);
  const kraftAlbedo = configureTexture(createKraftParcelCanvas(), true, maxAnisotropy);
  const featherAlbedo = configureTexture(createFeatherCanvas(), true, maxAnisotropy);
  const contactShadow = configureTexture(createContactShadowCanvas(), true, 1);

  return {
    woodAlbedo,
    woodBump,
    leftPageAlbedo,
    rightPageAlbedo,
    leatherAlbedo,
    kraftAlbedo,
    featherAlbedo,
    contactShadow,
    disposeAll: () => {
      woodAlbedo.dispose();
      woodBump.dispose();
      leftPageAlbedo.dispose();
      rightPageAlbedo.dispose();
      leatherAlbedo.dispose();
      kraftAlbedo.dispose();
      featherAlbedo.dispose();
      contactShadow.dispose();
    },
  };
}
