import * as THREE from 'three';
import { createGhibliMaterial } from '../shaders/ghibliMaterials.js';

// Deterministic PRNG for hand-painted Ghibli procedural textures
function mulberry32(seed) {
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
 * Generates shared painterly Ghibli textures for all Japanese scroll stands:
 *  - Warm hinoki/cedar wood grain (pillar, cantilever beam, diagonal brace, roller endcaps, bottom rod)
 *  - Chiseled Japanese stone foundation plinth
 *  - Ivory washi parchment with subtle fibers + traditional geometric corner fretwork border
 */
function createScrollStandTextures(maxAnisotropy = 4) {
  // 1. Hand-painted Japanese Cedar Wood Grain (512x512)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wCtx = woodCanvas.getContext('2d');
  const rngW = mulberry32(8421);

  const woodGrad = wCtx.createLinearGradient(0, 0, 512, 0);
  woodGrad.addColorStop(0.0, '#6a4129');
  woodGrad.addColorStop(0.25, '#7c4d32');
  woodGrad.addColorStop(0.55, '#865437');
  woodGrad.addColorStop(0.82, '#74472e');
  woodGrad.addColorStop(1.0, '#613a24');
  wCtx.fillStyle = woodGrad;
  wCtx.fillRect(0, 0, 512, 512);

  // Subtle vertical wood grain streaks & painterly fiber lines
  for (let i = 0; i < 240; i++) {
    const x = rngW() * 512;
    const w = 1.2 + rngW() * 4.5;
    const dark = rngW() < 0.58;
    wCtx.fillStyle = dark
      ? `rgba(48, 25, 13, ${(0.08 + rngW() * 0.16).toFixed(3)})`
      : `rgba(176, 122, 82, ${(0.06 + rngW() * 0.12).toFixed(3)})`;
    wCtx.beginPath();
    wCtx.moveTo(x, 0);
    const sway = (rngW() - 0.5) * 14;
    wCtx.bezierCurveTo(x + sway, 170, x - sway, 340, x + sway * 0.5, 512);
    wCtx.lineTo(x + w + sway * 0.5, 512);
    wCtx.bezierCurveTo(x + w - sway, 340, x + w + sway, 170, x + w, 0);
    wCtx.closePath();
    wCtx.fill();
  }

  // Subtle carved wood knots
  for (let k = 0; k < 5; k++) {
    const kx = 48 + rngW() * 416;
    const ky = 50 + rngW() * 412;
    const rx = 5 + rngW() * 7;
    const ry = 18 + rngW() * 24;
    wCtx.strokeStyle = 'rgba(42, 20, 10, 0.24)';
    wCtx.lineWidth = 2;
    wCtx.beginPath();
    wCtx.ellipse(kx, ky, rx, ry, 0, 0, Math.PI * 2);
    wCtx.stroke();
    wCtx.beginPath();
    wCtx.ellipse(kx, ky, rx * 0.45, ry * 0.45, 0, 0, Math.PI * 2);
    wCtx.stroke();
  }

  // Soft dark edge shading along plank edges
  const edgeShade = wCtx.createLinearGradient(0, 0, 512, 0);
  edgeShade.addColorStop(0, 'rgba(32, 16, 8, 0.24)');
  edgeShade.addColorStop(0.08, 'rgba(32, 16, 8, 0.0)');
  edgeShade.addColorStop(0.92, 'rgba(32, 16, 8, 0.0)');
  edgeShade.addColorStop(1, 'rgba(32, 16, 8, 0.24)');
  wCtx.fillStyle = edgeShade;
  wCtx.fillRect(0, 0, 512, 512);

  const woodTex = new THREE.CanvasTexture(woodCanvas);
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.wrapS = THREE.RepeatWrapping;
  woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.anisotropy = maxAnisotropy;

  // 2. Hand-Chiseled Japanese Granite Stone Foundation (512x512)
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sCtx = stoneCanvas.getContext('2d');
  const rngS = mulberry32(5193);

  sCtx.fillStyle = '#8b8781';
  sCtx.fillRect(0, 0, 512, 512);

  // Faceted painterly stone patches (matches the reference stone plinth!)
  const stonePalette = ['#9e9a93', '#7f7b75', '#a9a59e', '#726e68', '#938f88'];
  for (let i = 0; i < 90; i++) {
    const cx = rngS() * 512;
    const cy = rngS() * 512;
    const rad = 28 + rngS() * 56;
    const sides = 5 + Math.floor(rngS() * 3);
    sCtx.fillStyle = stonePalette[Math.floor(rngS() * stonePalette.length)];
    sCtx.globalAlpha = 0.45 + rngS() * 0.35;
    sCtx.beginPath();
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2 + rngS() * 0.4;
      const rr = rad * (0.7 + rngS() * 0.45);
      const px = cx + Math.cos(ang) * rr;
      const py = cy + Math.sin(ang) * rr;
      if (s === 0) sCtx.moveTo(px, py);
      else sCtx.lineTo(px, py);
    }
    sCtx.closePath();
    sCtx.fill();
    sCtx.strokeStyle = 'rgba(54, 50, 46, 0.28)';
    sCtx.lineWidth = 2;
    sCtx.stroke();
  }
  sCtx.globalAlpha = 1;

  // Fine mineral grain speckles
  for (let i = 0; i < 650; i++) {
    sCtx.fillStyle = rngS() < 0.5 ? 'rgba(255,252,244,0.18)' : 'rgba(38,34,30,0.20)';
    sCtx.fillRect(rngS() * 512, rngS() * 512, 2 + rngS() * 3, 2 + rngS() * 3);
  }

  const stoneTex = new THREE.CanvasTexture(stoneCanvas);
  stoneTex.colorSpace = THREE.SRGBColorSpace;
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.anisotropy = maxAnisotropy;

  // 3. Ivory Washi Parchment with Traditional Japanese Geometric Corner Fretwork (1024x1024)
  const paperCanvas = document.createElement('canvas');
  paperCanvas.width = 1024;
  paperCanvas.height = 1024;
  const pCtx = paperCanvas.getContext('2d');
  const rngP = mulberry32(9917);

  // Warm ivory washi base with soft aged perimeter vignette
  const baseGrad = pCtx.createRadialGradient(512, 512, 160, 512, 512, 740);
  baseGrad.addColorStop(0.0, '#fbf1dc');
  baseGrad.addColorStop(0.68, '#f4e3c1');
  baseGrad.addColorStop(1.0, '#e3cb9e');
  pCtx.fillStyle = baseGrad;
  pCtx.fillRect(0, 0, 1024, 1024);

  // Soft watercolor paper clouding
  for (let i = 0; i < 85; i++) {
    const x = rngP() * 1024;
    const y = rngP() * 1024;
    const rx = 50 + rngP() * 140;
    const ry = 40 + rngP() * 120;
    pCtx.fillStyle =
      rngP() < 0.55
        ? `rgba(218, 185, 134, ${(0.04 + rngP() * 0.06).toFixed(3)})`
        : `rgba(255, 250, 238, ${(0.05 + rngP() * 0.07).toFixed(3)})`;
    pCtx.beginPath();
    pCtx.ellipse(x, y, rx, ry, rngP() * Math.PI, 0, Math.PI * 2);
    pCtx.fill();
  }

  // Organic mulberry kozo paper fibers
  for (let i = 0; i < 620; i++) {
    const x = rngP() * 1024;
    const y = rngP() * 1024;
    const len = 10 + rngP() * 34;
    const ang = rngP() * Math.PI * 2;
    pCtx.strokeStyle =
      rngP() < 0.65
        ? `rgba(170, 136, 92, ${(0.07 + rngP() * 0.09).toFixed(3)})`
        : `rgba(255, 252, 242, ${(0.12 + rngP() * 0.14).toFixed(3)})`;
    pCtx.lineWidth = 0.8 + rngP() * 1.4;
    pCtx.beginPath();
    pCtx.moveTo(x, y);
    pCtx.quadraticCurveTo(
      x + Math.cos(ang + 0.35) * len * 0.5,
      y + Math.sin(ang + 0.35) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    pCtx.stroke();
  }

  // Subtle gold-leaf flecks along edges
  for (let i = 0; i < 70; i++) {
    const gx = rngP() * 1024;
    const gy = rngP() * 1024;
    pCtx.fillStyle = `rgba(196, 150, 68, ${(0.14 + rngP() * 0.18).toFixed(3)})`;
    pCtx.fillRect(gx, gy, 2 + rngP() * 3.5, 2 + rngP() * 3.5);
  }

  // Traditional Japanese geometric corner fretwork border (exact match to reference!)
  const m = 36; // outer border margin
  const c = 42; // corner fretwork size
  const step = 16;
  pCtx.strokeStyle = 'rgba(130, 96, 58, 0.72)';
  pCtx.lineWidth = 3.2;
  pCtx.lineJoin = 'miter';

  // Main inner border connecting the 4 corners
  pCtx.beginPath();
  pCtx.moveTo(m + c, m);
  pCtx.lineTo(1024 - m - c, m);
  pCtx.moveTo(m + c, 1024 - m);
  pCtx.lineTo(1024 - m - c, 1024 - m);
  pCtx.moveTo(m, m + c);
  pCtx.lineTo(m, 1024 - m - c);
  pCtx.moveTo(1024 - m, m + c);
  pCtx.lineTo(1024 - m, 1024 - m - c);
  pCtx.stroke();

  // Delicate secondary outer hairline
  pCtx.strokeStyle = 'rgba(130, 96, 58, 0.30)';
  pCtx.lineWidth = 1.6;
  pCtx.strokeRect(m - 8, m - 8, 1024 - (m - 8) * 2, 1024 - (m - 8) * 2);

  // Interlocking Japanese corner fretwork motifs at all 4 corners
  pCtx.strokeStyle = 'rgba(130, 96, 58, 0.76)';
  pCtx.lineWidth = 3.2;
  const drawCornerFret = (cx, cy, sx, sy) => {
    pCtx.save();
    pCtx.translate(cx, cy);
    pCtx.scale(sx, sy);
    pCtx.beginPath();
    pCtx.moveTo(c, 0);
    pCtx.lineTo(0, 0);
    pCtx.lineTo(0, c);
    pCtx.moveTo(c, 0);
    pCtx.lineTo(c, step * 1.45);
    pCtx.lineTo(step * 0.75, step * 1.45);
    pCtx.lineTo(step * 0.75, step * 0.75);
    pCtx.lineTo(step * 1.45, step * 0.75);
    pCtx.lineTo(step * 1.45, c);
    pCtx.lineTo(0, c);
    pCtx.stroke();
    pCtx.restore();
  };
  drawCornerFret(m, m, 1, 1);
  drawCornerFret(1024 - m, m, -1, 1);
  drawCornerFret(m, 1024 - m, 1, -1);
  drawCornerFret(1024 - m, 1024 - m, -1, -1);

  // Subtle top & bottom shadow where the paper meets the wooden rollers
  const topRollShadow = pCtx.createLinearGradient(0, 0, 0, 48);
  topRollShadow.addColorStop(0, 'rgba(68, 42, 18, 0.24)');
  topRollShadow.addColorStop(1, 'rgba(68, 42, 18, 0.0)');
  pCtx.fillStyle = topRollShadow;
  pCtx.fillRect(0, 0, 1024, 48);

  const botRollShadow = pCtx.createLinearGradient(0, 984, 0, 1024);
  botRollShadow.addColorStop(0, 'rgba(68, 42, 18, 0.0)');
  botRollShadow.addColorStop(1, 'rgba(68, 42, 18, 0.20)');
  pCtx.fillStyle = botRollShadow;
  pCtx.fillRect(0, 984, 1024, 40);

  const paperTex = new THREE.CanvasTexture(paperCanvas);
  paperTex.colorSpace = THREE.SRGBColorSpace;
  paperTex.wrapS = THREE.ClampToEdgeWrapping;
  paperTex.wrapT = THREE.ClampToEdgeWrapping;
  paperTex.anisotropy = maxAnisotropy;

  // 4. Plain warm rolled parchment texture for the upper cylindrical roll (no corner fretwork)
  const rollPaperCanvas = document.createElement('canvas');
  rollPaperCanvas.width = 256;
  rollPaperCanvas.height = 256;
  const rCtx = rollPaperCanvas.getContext('2d');
  rCtx.fillStyle = '#f2dfc0';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(182, 146, 98, 0.14)' : 'rgba(255, 250, 236, 0.16)';
    rCtx.fillRect(0, (i / 160) * 256, 256, 1.5);
  }
  const rollPaperTex = new THREE.CanvasTexture(rollPaperCanvas);
  rollPaperTex.colorSpace = THREE.SRGBColorSpace;
  rollPaperTex.wrapS = THREE.RepeatWrapping;
  rollPaperTex.wrapT = THREE.RepeatWrapping;
  rollPaperTex.anisotropy = maxAnisotropy;

  return { woodTex, stoneTex, paperTex, rollPaperTex };
}

/**
 * Creates a single reusable, low-poly Japanese Retractable Scroll Stand matching the reference:
 *  - Stone foundation plinth
 *  - Single vertical wooden pillar with beveled cap + horizontal cantilever beam + diagonal support brace
 *  - Forged iron hanging straps with rivets
 *  - Independently controllable horizontal cylindrical parchment roller (rotates + shrinks slightly as it unfurls)
 *  - Independently controllable ivory washi parchment sheet (procedural UV-preserving unfurl + gentle breeze ripple)
 *  - Independently controllable weighted bottom wooden rod (moves along with the unfurling parchment)
 *
 * Local coordinate system of the stand:
 *  - Origin (0, 0, 0) is the EXACT CENTER of the open parchment sheet!
 *  - +Z points directly toward the viewer/camera!
 *  - +Y is world UP; stone foundation reaches down to `groundLocalY`.
 */
function createSingleScrollStand({
  id,
  materials,
  paperWidth,
  paperHeight,
  groundLocalY,
  mountStyle = 'pillar',
}) {
  const root = new THREE.Group();
  root.name = `scroll_stand_${id}`;

  const halfW = paperWidth * 0.5;
  const halfH = paperHeight * 0.5;

  // Dimensions scaled harmoniously to the parchment size
  const pillarW = Math.max(0.28, Math.min(0.42, paperWidth * 0.062));
  const beamH = pillarW * 0.86;
  const beamD = pillarW * 0.86;
  const rollerRadius = Math.max(0.16, Math.min(0.24, paperWidth * 0.038));
  const bottomRodRadius = rollerRadius * 0.42;

  const rollerY = halfH + rollerRadius * 0.45;
  const beamCenterY = rollerY + rollerRadius + beamH * 0.85;
  const pillarX = -(halfW + pillarW * 1.42);
  const beamRightX = halfW + pillarW * 0.95;

  const stoneH = Math.max(0.42, Math.min(0.82, Math.abs(groundLocalY) * 0.17));
  const pillarBotY = groundLocalY + stoneH * 0.82;
  const pillarTopY = beamCenterY + beamH * 0.95;
  const pillarTotalH = Math.max(2.2, pillarTopY - pillarBotY);

  const frameGroup = new THREE.Group();
  frameGroup.name = mountStyle === 'beam' ? 'mounted_horizontal_beam' : 'wooden_stand';

  if (mountStyle === 'beam') {
    // ---- Architectural Wide Horizontal Timber Bar with Grounded/Anchored Side Brackets (Zero Floating!) ----
    const barHalfSpan = halfW + pillarW * 1.45;
    const beamLen = barHalfSpan * 2.0;
    const beamGeo = new THREE.BoxGeometry(beamLen, beamH, beamD);
    const beamMesh = new THREE.Mesh(beamGeo, materials.wood);
    beamMesh.position.set(0, beamCenterY, 0);
    beamMesh.castShadow = true;
    beamMesh.receiveShadow = true;
    frameGroup.add(beamMesh);

    // Decorative beveled timber end-caps + iron end-collars + twin rear mounting arms that anchor back into the structure!
    const tipGeo = new THREE.BoxGeometry(pillarW * 0.28, beamH * 0.92, beamD * 0.92);
    const collarGeo = new THREE.BoxGeometry(pillarW * 0.36, beamH * 1.14, beamD * 1.14);
    const anchorArmGeo = new THREE.BoxGeometry(pillarW * 0.52, beamH * 0.72, 2.8);
    const wallPlateGeo = new THREE.BoxGeometry(pillarW * 0.92, beamH * 1.65, 0.18);

    [-1, 1].forEach((side) => {
      const tip = new THREE.Mesh(tipGeo, materials.woodDark);
      tip.position.set(side * (barHalfSpan + pillarW * 0.12), beamCenterY, 0);
      frameGroup.add(tip);

      const collar = new THREE.Mesh(collarGeo, materials.iron);
      collar.position.set(side * (barHalfSpan - pillarW * 0.35), beamCenterY, 0);
      frameGroup.add(collar);

      // Sturdy horizontal timber tie-beam extending backward (-Z) into the temple/castle pillars so it NEVER floats!
      const anchorArm = new THREE.Mesh(anchorArmGeo, materials.woodDark);
      anchorArm.position.set(side * (barHalfSpan - pillarW * 0.45), beamCenterY, -1.4);
      anchorArm.castShadow = true;
      frameGroup.add(anchorArm);

      // Forged iron mounting plate at the rear anchor
      const plate = new THREE.Mesh(wallPlateGeo, materials.iron);
      plate.position.set(side * (barHalfSpan - pillarW * 0.45), beamCenterY, -2.75);
      frameGroup.add(plate);
    });
  } else {
    // ---- 1. Stone Foundation Plinth ----
    const stoneGroup = new THREE.Group();
    stoneGroup.name = 'stone_foundation';
    const stoneGeo = new THREE.CylinderGeometry(pillarW * 0.88, pillarW * 1.24, stoneH, 4, 1);
    stoneGeo.rotateY(Math.PI * 0.25);
    const stoneMesh = new THREE.Mesh(stoneGeo, materials.stone);
    stoneMesh.position.set(pillarX, groundLocalY + stoneH * 0.5, 0);
    stoneMesh.castShadow = true;
    stoneMesh.receiveShadow = true;
    stoneGroup.add(stoneMesh);

    const stoneCollarGeo = new THREE.BoxGeometry(pillarW * 1.26, stoneH * 0.14, pillarW * 1.26);
    const stoneCollar = new THREE.Mesh(stoneCollarGeo, materials.stone);
    stoneCollar.position.set(pillarX, groundLocalY + stoneH * 0.96, 0);
    stoneGroup.add(stoneCollar);
    root.add(stoneGroup);

    // ---- 2. Inverted L-Shaped Wooden Stand (Pillar + Cap + Cantilever Beam + Diagonal Brace) ----
    const pillarGeo = new THREE.BoxGeometry(pillarW, pillarTotalH, pillarW);
    const pillarMesh = new THREE.Mesh(pillarGeo, materials.wood);
    pillarMesh.position.set(pillarX, pillarBotY + pillarTotalH * 0.5, 0);
    pillarMesh.castShadow = true;
    pillarMesh.receiveShadow = true;
    frameGroup.add(pillarMesh);

    const capGeo = new THREE.CylinderGeometry(pillarW * 0.42, pillarW * 0.78, pillarW * 0.34, 4, 1);
    capGeo.rotateY(Math.PI * 0.25);
    const capMesh = new THREE.Mesh(capGeo, materials.woodDark);
    capMesh.position.set(pillarX, pillarTopY + pillarW * 0.16, 0);
    capMesh.castShadow = true;
    frameGroup.add(capMesh);

    const beamLen = beamRightX - (pillarX - pillarW * 0.18);
    const beamGeo = new THREE.BoxGeometry(beamLen, beamH, beamD);
    const beamMesh = new THREE.Mesh(beamGeo, materials.wood);
    beamMesh.position.set(pillarX - pillarW * 0.18 + beamLen * 0.5, beamCenterY, 0);
    beamMesh.castShadow = true;
    beamMesh.receiveShadow = true;
    frameGroup.add(beamMesh);

    const tipGeo = new THREE.BoxGeometry(pillarW * 0.22, beamH * 0.84, beamD * 0.84);
    const tipMesh = new THREE.Mesh(tipGeo, materials.woodDark);
    tipMesh.position.set(beamRightX + pillarW * 0.08, beamCenterY, 0);
    frameGroup.add(tipMesh);

    const braceSpan = pillarW * 2.55;
    const braceLen = braceSpan * Math.SQRT2;
    const braceThick = pillarW * 0.56;
    const braceGeo = new THREE.BoxGeometry(braceLen, braceThick, braceThick);
    const braceMesh = new THREE.Mesh(braceGeo, materials.wood);
    braceMesh.position.set(
      pillarX + pillarW * 0.38 + braceSpan * 0.42,
      beamCenterY - beamH * 0.38 - braceSpan * 0.42,
      0
    );
    braceMesh.rotation.z = Math.PI * 0.25;
    braceMesh.castShadow = true;
    frameGroup.add(braceMesh);
  }

  // Forged Iron Hanging Straps (2 brackets wrapping over the cantilever beam down to the roller)
  const strapOffsetX = halfW + rollerRadius * 0.24;
  const strapH = beamCenterY + beamH * 0.56 - rollerY;
  const strapGeo = new THREE.BoxGeometry(pillarW * 0.34, strapH + rollerRadius * 0.45, beamD * 1.12);
  const ringGeo = new THREE.CylinderGeometry(rollerRadius * 1.14, rollerRadius * 1.14, pillarW * 0.36, 14);
  ringGeo.rotateZ(Math.PI * 0.5);
  const rivetGeo = new THREE.SphereGeometry(pillarW * 0.075, 6, 6);

  [-strapOffsetX, strapOffsetX].forEach((sx) => {
    const strap = new THREE.Mesh(strapGeo, materials.iron);
    strap.position.set(sx, rollerY + (strapH - rollerRadius * 0.2) * 0.5, 0);
    strap.castShadow = true;
    frameGroup.add(strap);

    const ring = new THREE.Mesh(ringGeo, materials.iron);
    ring.position.set(sx, rollerY, 0);
    frameGroup.add(ring);

    // Front iron rivets matching the reference detail
    const rivetTop = new THREE.Mesh(rivetGeo, materials.ironHighlight);
    rivetTop.position.set(sx, beamCenterY, beamD * 0.58);
    frameGroup.add(rivetTop);
    const rivetBot = new THREE.Mesh(rivetGeo, materials.ironHighlight);
    rivetBot.position.set(sx, rollerY + rollerRadius * 1.35, beamD * 0.58);
    frameGroup.add(rivetBot);
  });

  root.add(frameGroup);

  // ---- 3. Independently Controllable Cylindrical Parchment Roller ----
  const rollerGroup = new THREE.Group();
  rollerGroup.name = 'parchment_roller';
  rollerGroup.position.set(0, rollerY, 0);

  // Inner wooden core axle + turned wooden endcaps sticking out past the iron straps
  const coreLen = paperWidth + rollerRadius * 2.15;
  const coreGeo = new THREE.CylinderGeometry(rollerRadius * 0.78, rollerRadius * 0.78, coreLen, 16);
  coreGeo.rotateZ(Math.PI * 0.5);
  const coreMesh = new THREE.Mesh(coreGeo, materials.woodDark);
  coreMesh.castShadow = true;
  rollerGroup.add(coreMesh);

  const endCapGeo = new THREE.CylinderGeometry(rollerRadius * 0.92, rollerRadius * 0.92, rollerRadius * 0.62, 16);
  endCapGeo.rotateZ(Math.PI * 0.5);
  [-1, 1].forEach((side) => {
    const cap = new THREE.Mesh(endCapGeo, materials.woodDark);
    cap.position.x = side * (halfW + rollerRadius * 0.85);
    rollerGroup.add(cap);
  });

  // Wound ivory washi paper roll (subtly shrinks in radius as the scroll unfurls!)
  const woundGeo = new THREE.CylinderGeometry(rollerRadius * 1.02, rollerRadius * 1.02, paperWidth * 0.995, 20);
  woundGeo.rotateZ(Math.PI * 0.5);
  const woundMesh = new THREE.Mesh(woundGeo, materials.rollPaper);
  woundMesh.castShadow = true;
  rollerGroup.add(woundMesh);
  root.add(rollerGroup);

  // ---- 4. Independently Controllable Ivory Washi Parchment Sheet (Procedural Deformation, ZERO Stretch!) ----
  const segX = 14;
  const segY = 24;
  const parchmentGeo = new THREE.BufferGeometry();
  const vertCount = (segX + 1) * (segY + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    for (let ix = 0; ix <= segX; ix++) {
      const idx = iy * (segX + 1) + ix;
      const u = ix / segX;
      const v = iy / segY;
      positions[idx * 3] = (u - 0.5) * paperWidth;
      positions[idx * 3 + 1] = -v * paperHeight;
      positions[idx * 3 + 2] = 0;
      normals[idx * 3] = 0;
      normals[idx * 3 + 1] = 0;
      normals[idx * 3 + 2] = 1;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = 1.0 - v;
    }
  }
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  parchmentGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  parchmentGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  parchmentGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  parchmentGeo.setIndex(indices);

  // Per-stand lightweight cloned parchment material (shares exact GPU texture, allows independent smooth fade-out!)
  const standPaperMat = materials.paper.clone();
  standPaperMat.transparent = true;
  standPaperMat.opacity = 1.0;

  const parchmentMesh = new THREE.Mesh(parchmentGeo, standPaperMat);
  parchmentMesh.name = 'parchment_sheet';
  // Top edge feeds cleanly from the front underside of the roller
  parchmentMesh.position.set(0, halfH, 0.0);
  parchmentMesh.castShadow = true;
  parchmentMesh.receiveShadow = true;
  parchmentMesh.frustumCulled = false;
  root.add(parchmentMesh);

  // ---- 5. Independently Controllable Weighted Bottom Wooden Rod ----
  const bottomRodGroup = new THREE.Group();
  bottomRodGroup.name = 'bottom_weighted_rod';
  const standRodMat = materials.woodDark.clone();
  standRodMat.transparent = true;
  standRodMat.opacity = 1.0;
  const rodLen = paperWidth + bottomRodRadius * 3.8;
  const rodGeo = new THREE.CylinderGeometry(bottomRodRadius, bottomRodRadius, rodLen, 14);
  rodGeo.rotateZ(Math.PI * 0.5);
  const rodMesh = new THREE.Mesh(rodGeo, standRodMat);
  rodMesh.castShadow = true;
  bottomRodGroup.add(rodMesh);

  const rodCapGeo = new THREE.CylinderGeometry(bottomRodRadius * 1.28, bottomRodRadius * 1.28, bottomRodRadius * 1.35, 12);
  rodCapGeo.rotateZ(Math.PI * 0.5);
  [-1, 1].forEach((side) => {
    const cap = new THREE.Mesh(rodCapGeo, standRodMat);
    cap.position.x = side * (rodLen * 0.5 + bottomRodRadius * 0.35);
    bottomRodGroup.add(cap);
  });
  root.add(bottomRodGroup);

  // ---- Procedural Unfurl + Breeze Deformation + Smooth Fade-Out Update ----
  let lastProgress = -1;
  let velocity = 0;

  function update(openProgress, timeSec, dt, reducedMotion = false, fadeAlpha = 1.0) {
    const p = THREE.MathUtils.clamp(openProgress, 0, 1);
    const fAlpha = THREE.MathUtils.clamp(fadeAlpha, 0, 1);
    if (lastProgress >= 0 && dt > 0.0001) {
      const instVel = (p - lastProgress) / dt;
      velocity += (instVel - velocity) * (1 - Math.exp(-8.0 * dt));
    }
    lastProgress = p;

    // 1. Rotate the upper cylindrical roller proportionally to unrolled paper length
    rollerGroup.rotation.x = p * Math.PI * 5.2;

    // 2. Subtly reduce wound paper roll thickness as parchment unfurls
    const woundScale = THREE.MathUtils.lerp(1.0, 0.80, p);
    woundMesh.scale.set(1.0, woundScale, woundScale);

    // 3. Smooth fade-out opacity on parchment & bottom rod (ZERO scale pop!)
    standPaperMat.opacity = fAlpha;
    standPaperMat.depthWrite = fAlpha > 0.96;
    standRodMat.opacity = p < 0.02 ? 1.0 : fAlpha;
    standRodMat.depthWrite = standRodMat.opacity > 0.96;
    bottomRodGroup.visible = p < 0.02 || fAlpha > 0.015;

    // 4. Procedural parchment unfurl (UV-preserving — zero stretching!)
    const curHeight = p * paperHeight;
    parchmentMesh.visible = p > 0.008 && fAlpha > 0.015;

    const breezeAmp = reducedMotion ? 0 : 0.022 * p;
    const inertiaSwing = reducedMotion ? 0 : THREE.MathUtils.clamp(-velocity * 0.045, -0.09, 0.09) * p;
    const posAttr = parchmentGeo.attributes.position;
    const uvAttr = parchmentGeo.attributes.uv;

    if (parchmentMesh.visible) {
      for (let iy = 0; iy <= segY; iy++) {
        const fracY = iy / segY; // 0 = top roller exit, 1 = bottom weighted rod
        const localY = -fracY * curHeight;

        // Keep top edge tangent to the roller, gently settle flat across the reading area,
        // and add a subtle physical paper ripple + bottom inertia swing!
        const topCurl = Math.pow(1.0 - fracY, 5.0) * Math.min(0.032, rollerRadius * 0.22);
        const midPin = Math.sin(fracY * Math.PI);
        const swingZ = Math.pow(fracY, 1.35) * inertiaSwing;
        // UV.v: top of visible sheet corresponds to (p) from bottom -> bottom is always v=0!
        // Thus as p grows 0->1, we reveal from the bottom border upward without any stretching!
        const texV = (1.0 - fracY) * p;

        for (let ix = 0; ix <= segX; ix++) {
          const idx = iy * (segX + 1) + ix;
          const u = ix / segX;
          const ripple =
            breezeAmp *
            midPin *
            (Math.sin(timeSec * 1.75 + u * 3.1 + fracY * 2.4) * 0.65 +
              Math.cos(timeSec * 1.15 - u * 2.2) * 0.35);

          posAttr.setXYZ(idx, (u - 0.5) * paperWidth, localY, topCurl + ripple + swingZ);
          uvAttr.setXY(idx, u, texV);
        }
      }
      posAttr.needsUpdate = true;
      uvAttr.needsUpdate = true;
    }

    // 4. Move the weighted bottom wooden rod in exact lockstep with the bottom edge of the parchment!
    const retractedY = rollerY - rollerRadius - bottomRodRadius * 0.92;
    const openBotY = halfH - curHeight - bottomRodRadius * 0.45;
    bottomRodGroup.position.y = p < 0.01 ? retractedY : THREE.MathUtils.lerp(retractedY, openBotY, Math.min(1, p / 0.06));
    bottomRodGroup.position.z = inertiaSwing + (reducedMotion ? 0 : Math.sin(timeSec * 1.35) * 0.008 * p);
    bottomRodGroup.rotation.x = inertiaSwing * 0.9;
  }

  // Initialize cleanly in RETRACTED state
  update(0, 0, 0.016, false);

  return {
    id,
    root,
    paperWidth,
    paperHeight,
    rollerGroup,
    parchmentMesh,
    bottomRodGroup,
    update,
  };
}

/**
 * Builds and manages all Diegetic 3D Japanese Retractable Scroll Stands across the village.
 * Reuses shared procedural textures and Ghibli toon materials for minimal draw calls & VRAM.
 */
export function buildScrollStandSystem(standConfigs, { isMobile = false } = {}) {
  const group = new THREE.Group();
  group.name = 'diegetic_scroll_stands';

  const { woodTex, stoneTex, paperTex, rollPaperTex } = createScrollStandTextures(isMobile ? 4 : 8);

  // Shared Ghibli-styled materials matching the exact lighting, shadows, time-of-day & Animus scan wave!
  const materials = {
    wood: createGhibliMaterial({
      map: woodTex,
      color: 0xffffff,
      warmTint: 0xffe8c8,
      shadowTint: 0x5c4654,
      rimColor: 0xffd596,
      rimStrength: 0.34,
      terminator: 0.38,
      softness: 0.16,
    }),
    woodDark: createGhibliMaterial({
      map: woodTex,
      color: 0xd4b6a2,
      warmTint: 0xffdfbe,
      shadowTint: 0x4c3746,
      rimColor: 0xffcf8c,
      rimStrength: 0.38,
      terminator: 0.38,
      softness: 0.16,
    }),
    stone: createGhibliMaterial({
      map: stoneTex,
      color: 0xf4f2ee,
      warmTint: 0xfff3dc,
      shadowTint: 0x6c728c,
      rimColor: 0xffe4b2,
      rimStrength: 0.22,
      terminator: 0.40,
      softness: 0.16,
    }),
    iron: createGhibliMaterial({
      color: 0x3b3838,
      warmTint: 0x625a54,
      shadowTint: 0x222026,
      rimColor: 0xc2b8ac,
      rimStrength: 0.42,
      terminator: 0.36,
      softness: 0.14,
    }),
    ironHighlight: createGhibliMaterial({
      color: 0x5c5754,
      warmTint: 0x867d76,
      shadowTint: 0x2f2c32,
      rimColor: 0xe6dcd0,
      rimStrength: 0.55,
      terminator: 0.35,
      softness: 0.14,
    }),
    paper: createGhibliMaterial({
      map: paperTex,
      color: 0xffffff,
      side: THREE.DoubleSide,
      warmTint: 0xfff8ec,
      shadowTint: 0xd2be9f, // Warm gentle ivory shadow so printed ink text stays 100% legible!
      rimColor: 0xfff2d2,
      rimStrength: 0.18,
      terminator: 0.22,
      softness: 0.30,
    }),
    rollPaper: createGhibliMaterial({
      map: rollPaperTex,
      color: 0xffffff,
      warmTint: 0xfff7e6,
      shadowTint: 0xc2aa8a,
      rimColor: 0xfff0cc,
      rimStrength: 0.24,
      terminator: 0.32,
      softness: 0.22,
    }),
  };

  const standsById = new Map();
  const standList = [];

  for (const cfg of standConfigs) {
    const stand = createSingleScrollStand({
      id: cfg.id,
      materials,
      paperWidth: cfg.paperWidth,
      paperHeight: cfg.paperHeight,
      groundLocalY: cfg.groundY - cfg.centerPos[1],
      mountStyle: cfg.mountStyle || 'pillar',
    });

    stand.root.position.set(cfg.centerPos[0], cfg.centerPos[1], cfg.centerPos[2]);
    // Orient stand upright on the ground facing horizontally toward the camera!
    const lookDx = cfg.lookPos[0] - cfg.centerPos[0];
    const lookDz = cfg.lookPos[2] - cfg.centerPos[2];
    stand.root.rotation.y = Math.atan2(lookDx, lookDz);

    // Precompute exact world-space anchor & quaternion for the CSS3D HTML printed onto the parchment
    stand.root.updateMatrixWorld(true);
    stand.frontNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(stand.root.quaternion).normalize();
    stand.htmlWorldPos = new THREE.Vector3(cfg.centerPos[0], cfg.centerPos[1], cfg.centerPos[2]).addScaledVector(
      stand.frontNormal,
      0.045
    );
    stand.htmlQuaternion = stand.root.quaternion.clone();

    group.add(stand.root);
    standsById.set(cfg.id, stand);
    standList.push(stand);
  }

  return {
    group,
    standsById,
    standList,
    updateStand(id, openProgress, timeSec, dt, reducedMotion, fadeAlpha = 1.0) {
      const stand = standsById.get(id);
      if (stand) stand.update(openProgress, timeSec, dt, reducedMotion, fadeAlpha);
    },
  };
}
