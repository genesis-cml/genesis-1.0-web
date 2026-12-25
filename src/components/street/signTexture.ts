import * as THREE from 'three';

export interface SignTextures {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  dispose: () => void;
}

/** Main GENESIS 1.0 horizontal storefront fascia lightbox */
export function createGenesisSignTextures(): SignTextures {
  const width = 1024;
  const height = 384;

  const drawFace = (isEmissive: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, isEmissive ? '#11163b' : '#0b0e26');
    bg.addColorStop(0.55, isEmissive ? '#22184e' : '#161036');
    bg.addColorStop(1, isEmissive ? '#341342' : '#200c2b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = isEmissive ? 'rgba(232, 121, 249, 0.72)' : 'rgba(192, 132, 252, 0.6)';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // JP mark
    ctx.font = '700 42px "Noto Sans JP", sans-serif';
    ctx.fillStyle = '#f0abfc';
    ctx.fillText('創 世 プ ロ ト コ ル', width / 2, height * 0.24);

    // Main Title
    ctx.font = '700 132px "Space Grotesk", sans-serif';
    ctx.shadowColor = '#818cf8';
    ctx.shadowBlur = isEmissive ? 22 : 8;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('GENESIS 1.0', width / 2, height * 0.62);

    return canvas;
  };

  const map = new THREE.CanvasTexture(drawFace(false));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(drawFace(true));
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 8;

  return { map, emissiveMap, dispose: () => { map.dispose(); emissiveMap.dispose(); } };
}

/** Vertical hanging Japanese street signboard (Kanban) for each Domain */
export function createDomainSignTexture(
  index: string,
  title: string,
  jpTitle: string,
  accentHex: string
): SignTextures {
  const width = 384;
  const height = 768;

  const draw = (isEmissive: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    // Warm cream/indigo Japanese illuminated acrylic panel
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, isEmissive ? '#161b3d' : '#10142e');
    bg.addColorStop(0.5, isEmissive ? '#1b1d45' : '#141534');
    bg.addColorStop(1, isEmissive ? '#261438' : '#1a0e29');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Accent border & top stripe
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, width - 36, height - 36);

    ctx.fillStyle = accentHex;
    ctx.fillRect(18, 18, width - 36, 92);

    // Index number
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 46px "Oxanium", monospace';
    ctx.fillStyle = '#090b18';
    ctx.fillText(index, width / 2, 66);

    // Vertical Japanese Kanji characters
    const chars = Array.from(jpTitle);
    ctx.font = '700 78px "Noto Sans JP", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = isEmissive ? 18 : 6;
    const startY = 195;
    const step = 96;
    chars.forEach((ch, i) => {
      ctx.fillText(ch, width / 2, startY + i * step);
    });

    // Bottom English Domain title
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(36, height - 154, width - 72, 2);

    ctx.font = '700 32px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#f8fafc';
    const words = title.split(' ');
    if (words.length > 1) {
      ctx.fillText(words.slice(0, Math.ceil(words.length / 2)).join(' '), width / 2, height - 102);
      ctx.fillText(words.slice(Math.ceil(words.length / 2)).join(' '), width / 2, height - 60);
    } else {
      ctx.fillText(title, width / 2, height - 82);
    }

    return canvas;
  };

  const map = new THREE.CanvasTexture(draw(false));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(draw(true));
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 8;

  return { map, emissiveMap, dispose: () => { map.dispose(); emissiveMap.dispose(); } };
}

/** Wooden shopfront notice board (Keijiban) showing confirmed event stats & prize pool */
export function createInfoBoardTexture(): THREE.CanvasTexture {
  const width = 768;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Cream washi-paper poster sheet
  ctx.fillStyle = '#f3ece0';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#1d1b18';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Vermilion header strip
  ctx.fillStyle = '#b9312a';
  ctx.fillRect(36, 36, width - 72, 74);
  ctx.fillStyle = '#faf6ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 36px "Space Grotesk", "Noto Sans JP", sans-serif';
  ctx.fillText('GENESIS 1.0  ·  開催概要', width / 2, 74);

  // 4 Confirmed Stats Grid
  const items = [
    { val: '36H', lbl: 'BUILD WINDOW' },
    { val: '05', lbl: 'DOMAINS' },
    { val: '$10,000', lbl: 'PRIZE POOL' },
    { val: '2–4', lbl: 'PER SQUAD' },
  ];

  items.forEach((it, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = col === 0 ? width * 0.28 : width * 0.72;
    const cy = row === 0 ? 215 : 375;

    ctx.fillStyle = '#161412';
    ctx.font = '700 72px "Oxanium", "Space Grotesk", sans-serif';
    ctx.fillText(it.val, cx, cy - 12);

    ctx.fillStyle = '#b9312a';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText(it.lbl, cx, cy + 42);
  });

  // Hairline cross dividers
  ctx.strokeStyle = 'rgba(22, 20, 18, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(width / 2, 134);
  ctx.lineTo(width / 2, height - 42);
  ctx.moveTo(56, 294);
  ctx.lineTo(width - 56, 294);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Noren hanging fabric curtain texture */
export function createNorenTexture(kanji: string, bgHex = '#1e2948'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 384);

  // Subtle woven linen grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 384; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Border bar
  ctx.fillStyle = 'rgba(245, 240, 230, 0.14)';
  ctx.fillRect(0, 352, 256, 32);

  // Circle crest & kanji
  ctx.strokeStyle = '#f5efe6';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 178, 76, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f5efe6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 84px "Noto Sans JP", serif';
  ctx.fillText(kanji, 128, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Backlit vertical anime poster texture for storefront window */
export function createPosterOverlayTexture(name: string, role: string, jpName: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = 'rgba(8, 10, 24, 0.88)';
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(0, 0, 512, 4);

  ctx.textAlign = 'left';
  ctx.font = '700 42px "Space Grotesk", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(name.toUpperCase(), 26, 62);

  ctx.font = '500 22px "Noto Sans JP", sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText(role, 26, 112);

  ctx.textAlign = 'right';
  ctx.font = '700 32px "Noto Sans JP", sans-serif';
  ctx.fillStyle = '#f0abfc';
  ctx.fillText(jpName, 486, 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
