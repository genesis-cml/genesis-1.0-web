import * as THREE from 'three';

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createHeroToriiSignTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, 384, (ctx, w, h) => {
    ctx.fillStyle = '#070203';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#FF2A3B';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '400 40px "Yuji Boku", "Noto Sans JP", serif';
    ctx.fillStyle = '#FF2A3B';
    ctx.fillText('創 世 プ ロ ト コ ル', w / 2, 92);

    ctx.font = '400 116px "Dela Gothic One", "Space Grotesk", sans-serif';
    ctx.shadowColor = '#FF2A3B';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFF2F3';
    ctx.fillText('GENESIS 1.0', w / 2, 224);

    ctx.shadowBlur = 0;
    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = 'rgba(255,242,243,0.78)';
    ctx.fillText('36-HOUR ENGINEERING HACKATHON', w / 2, 322);
  });
}

export function createButton3DTexture(label: string, accent = '#FF2A3B'): THREE.CanvasTexture {
  return makeCanvasTex(512, 160, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#160306');
    g.addColorStop(1, '#3D070F');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 44px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#FFF2F3';
    ctx.fillText(label, w / 2, h / 2);
  });
}

export function createAlleyKanbanTexture(
  num: string,
  jp: string,
  main: string,
  sub: string,
  accent = '#FF2A3B'
): THREE.CanvasTexture {
  return makeCanvasTex(384, 768, (ctx, w, h) => {
    ctx.fillStyle = '#090204';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.fillStyle = accent;
    ctx.fillRect(14, 14, w - 28, 76);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 36px "Oxanium", monospace';
    ctx.fillStyle = '#040203';
    ctx.fillText(num, w / 2, 54);

    ctx.font = '400 58px "Yuji Boku", "Noto Sans JP", serif';
    ctx.fillStyle = accent;
    Array.from(jp).forEach((ch, i) => {
      ctx.fillText(ch, w / 2, 168 + i * 74);
    });

    ctx.font = '700 48px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#FFF2F3';
    ctx.fillText(main, w / 2, h - 170);

    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = 'rgba(255,242,243,0.75)';
    ctx.fillText(sub, w / 2, h - 102);
  });
}

export function createTrackHoloTexture(
  index: string,
  title: string,
  jpTitle: string,
  focusAreas: string[],
  accent = '#FF2A3B'
): THREE.CanvasTexture {
  return makeCanvasTex(512, 680, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0C0204');
    g.addColorStop(1, '#22040A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    ctx.fillStyle = accent;
    ctx.fillRect(16, 16, w - 32, 84);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 38px "Oxanium", monospace';
    ctx.fillStyle = '#040203';
    ctx.fillText(`TRACK ${index}`, 42, 60);

    ctx.textAlign = 'right';
    ctx.font = '400 36px "Yuji Boku", "Noto Sans JP", serif';
    ctx.fillText(jpTitle, w - 42, 60);

    ctx.textAlign = 'left';
    ctx.font = '400 44px "Dela Gothic One", "Space Grotesk", sans-serif';
    ctx.fillStyle = '#FFF2F3';
    const words = title.split(' ');
    if (words.length >= 2) {
      ctx.fillText(words.slice(0, Math.ceil(words.length / 2)).join(' '), 42, 210);
      ctx.fillText(words.slice(Math.ceil(words.length / 2)).join(' '), 42, 270);
    } else {
      ctx.fillText(title, 42, 230);
    }

    ctx.fillStyle = accent;
    ctx.fillRect(42, 330, 120, 4);

    ctx.font = '600 28px "Space Grotesk", sans-serif';
    ctx.fillStyle = 'rgba(255,242,243,0.85)';
    focusAreas.slice(0, 3).forEach((area, i) => {
      ctx.fillText(`· ${area}`, 42, 400 + i * 54);
    });

    ctx.font = '700 24px "Oxanium", monospace';
    ctx.fillStyle = accent;
    ctx.fillText('CLICK TO INSPECT ↗', 42, h - 56);
  });
}

export function createTowerTierTexture(
  kicker: string,
  headline: string,
  subline: string,
  accent = '#FF2A3B'
): THREE.CanvasTexture {
  return makeCanvasTex(768, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0A0204';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "Oxanium", monospace';
    ctx.fillStyle = accent;
    ctx.fillText(kicker.toUpperCase(), w / 2, 74);

    ctx.font = '700 62px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#FFF2F3';
    ctx.fillText(headline, w / 2, 165);

    ctx.font = '600 26px "Noto Sans JP", sans-serif';
    ctx.fillStyle = 'rgba(255,242,243,0.78)';
    ctx.fillText(subline, w / 2, 248);
  });
}
