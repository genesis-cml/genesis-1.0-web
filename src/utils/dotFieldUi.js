/**
 * Interactive Flowing Halftone Dot-Ribbon UI Engine
 * Inspired by Japanese architectural drafting & editorial kinetic halftone streams:
 *  - Sweeping parallel rows of crisp Sumi-ink halftone dots with organic size tapering
 *  - Subtle fine-line drafting crosshairs (+) & geometric arc accents
 *  - Fluid cursor repulsion: dots physically part around the pointer leaving a clean
 *    circular eye with a crisp center focal dot, then spring smoothly back into place
 *  - Ultra-lightweight: only the currently active/visible panel ticks in rAF (<0.4ms/frame)
 */

class DotFieldInstance {
  constructor(hostEl, options = {}) {
    this.hostEl = hostEl;
    this.variant = options.variant || 'panel'; // 'panel' | 'hero'
    this.isMobile = !!options.isMobile;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'dot-ribbon-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d', { alpha: true });

    // Insert as first child so it sits behind panel content
    this.hostEl.insertBefore(this.canvas, this.hostEl.firstChild);

    this.width = 0;
    this.height = 0;
    this.dpr = this.isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    this.pointer = { x: -9999, y: -9999, active: false, strength: 0 };
    this.dots = [];
    this.crosshairs = [];
    this.lastRebuildKey = '';
    this.needsStaticDraw = true;

    this._rebuildGeometry();
  }

  _rebuildGeometry() {
    const rect = this.hostEl.getBoundingClientRect();
    const w = Math.max(220, Math.round(this.hostEl.clientWidth || rect.width || 360));
    const h = Math.max(160, Math.round(this.hostEl.clientHeight || rect.height || 320));
    const key = `${w}x${h}`;
    if (key === this.lastRebuildKey && this.dots.length > 0) return;
    this.lastRebuildKey = key;
    this.needsStaticDraw = true;

    this.width = w;
    this.height = h;
    this.dpr = this.isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);

    // Build flowing ribbon of parallel halftone dot streams matching the reference aesthetic
    const isHero = this.variant === 'hero';
    const cols = this.isMobile ? (isHero ? 26 : 32) : (isHero ? 42 : 62);
    const rows = this.isMobile ? (isHero ? 9 : 10) : (isHero ? 13 : 16);
    const dots = [];

    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1); // 0 -> 1 left to right
      const baseX = u * (w + 24) - 12;

      // Sweeping diagonal-to-wave centerline (low on left, rising gracefully to right)
      const centerY =
        h * (isHero ? 0.56 : 0.44) +
        Math.sin(u * Math.PI * 1.35 + 0.4) * (h * 0.14) -
        (u - 0.5) * (h * 0.28);

      // Ribbon thickness swells gently through the middle and right
      const bandHalf = h * (isHero ? 0.24 : 0.22) * (0.72 + 0.42 * Math.sin(u * Math.PI * 0.9 + 0.3));

      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1); // 0 -> 1 top to bottom of ribbon
        const offset = (v - 0.5) * 2; // -1 -> +1
        const baseY = centerY + offset * bandHalf;

        // Halftone dot radius: finer pinpoints at top edge, bolder sumi dots on lower/right edge
        const edgeFade = 1 - Math.abs(offset) * 0.35;
        const sizeRamp = 0.55 + v * 1.45 + u * 0.55;
        const radius = Math.max(0.65, Math.min(2.6, sizeRamp * edgeFade * (isHero ? 0.85 : 0.95)));

        // Ink opacity subtly stronger on lower stream edge
        const alpha = (isHero ? 0.26 : 0.22) + v * 0.26 + u * 0.1;

        dots.push({
          bx: baseX,
          by: baseY,
          ox: 0,
          oy: 0,
          r: radius,
          a: Math.min(0.68, alpha),
          u,
          v,
        });
      }
    }
    this.dots = dots;

    // Subtle architectural drafting crosshairs (+) matching the reference layout
    this.crosshairs = [
      { x: w * 0.06, y: h * 0.11, size: 12, rot: -0.06 },
      { x: w * 0.56, y: h * 0.62, size: 7, rot: 0.04 },
      { x: w * 0.91, y: h * 0.78, size: 8, rot: -0.05 },
    ];
  }

  setPointerFromClient(clientX, clientY) {
    const rect = this.hostEl.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) {
      this.pointer.active = false;
      return;
    }
    const localX = ((clientX - rect.left) / rect.width) * this.width;
    const localY = ((clientY - rect.top) / rect.height) * this.height;
    const inside =
      localX >= -40 &&
      localX <= this.width + 40 &&
      localY >= -40 &&
      localY <= this.height + 40;

    if (inside) {
      this.pointer.x = localX;
      this.pointer.y = localY;
      this.pointer.active = true;
    } else {
      this.pointer.active = false;
    }
  }

  clearPointer() {
    this.pointer.active = false;
  }

  render(timeSec) {
    if (!this.ctx) return;
    this._rebuildGeometry();

    // On mobile, skip redrawing completely when idle (0 CPU/frame unless touched or resized)
    if (this.isMobile && !this.needsStaticDraw && !this.pointer.active && this.pointer.strength < 0.015) {
      return;
    }
    this.needsStaticDraw = false;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Smoothly ramp pointer repulsion field strength
    const targetStrength = this.pointer.active ? 1 : 0;
    this.pointer.strength += (targetStrength - this.pointer.strength) * 0.14;

    const px = this.pointer.x;
    const py = this.pointer.y;
    const fieldR = this.variant === 'hero' ? 88 : 112;
    const fieldR2 = fieldR * fieldR;
    const pushMax = this.variant === 'hero' ? 44 : 58;
    const activeField = this.pointer.strength > 0.01;

    // Subtle geometric drafting arc on left edge (matching reference image)
    ctx.save();
    ctx.strokeStyle = 'rgba(29, 24, 21, 0.13)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(-w * 0.02, h * 0.68, Math.min(w, h) * 0.24, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Fine architectural crosshairs (+)
    for (const ch of this.crosshairs) {
      ctx.save();
      ctx.translate(ch.x, ch.y);
      ctx.rotate(ch.rot);
      ctx.beginPath();
      ctx.moveTo(-ch.size, 0);
      ctx.lineTo(ch.size, 0);
      ctx.moveTo(0, -ch.size);
      ctx.lineTo(0, ch.size);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Draw flowing halftone dots with fluid cursor parting
    const inkRgb = '29, 24, 21';
    const vermilionRgb = '184, 52, 40';

    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      // Gentle living wave breath
      const waveY = Math.sin(timeSec * 0.85 + d.u * 4.2 + d.v * 1.4) * 3.2;
      const baseX = d.bx;
      const baseY = d.by + waveY;

      let targetOx = 0;
      let targetOy = 0;
      let repelFactor = 0;

      if (activeField) {
        const dx = baseX - px;
        const dy = baseY - py;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < fieldR2 && dist2 > 0.001) {
          const dist = Math.sqrt(dist2);
          const norm = 1 - dist / fieldR; // 1 at cursor center -> 0 at edge
          // Smooth bell curve repulsion that parts rows cleanly around the pointer
          const force = norm * norm * (3 - 2 * norm) * pushMax * this.pointer.strength;
          targetOx = (dx / dist) * force;
          targetOy = (dy / dist) * force;
          repelFactor = norm * this.pointer.strength;
        }
      }

      // Smooth spring relaxation
      d.ox += (targetOx - d.ox) * 0.18;
      d.oy += (targetOy - d.oy) * 0.18;

      const x = baseX + d.ox;
      const y = baseY + d.oy;

      // Dots near the parted rim shrink slightly & pick up a delicate vermilion highlight
      const r = d.r * (1 - repelFactor * 0.22);
      if (r < 0.35) continue;

      if (repelFactor > 0.32) {
        ctx.fillStyle = `rgba(${vermilionRgb}, ${(d.a + 0.18).toFixed(2)})`;
      } else {
        ctx.fillStyle = `rgba(${inkRgb}, ${d.a.toFixed(2)})`;
      }

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp single focal dot at the center of the parted void (just like the reference!)
    if (this.pointer.strength > 0.08) {
      ctx.save();
      ctx.fillStyle = `rgba(29, 24, 21, ${(0.88 * this.pointer.strength).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.7, 0, Math.PI * 2);
      ctx.fill();

      // Subtle hairline ring around the focal dot
      ctx.strokeStyle = `rgba(184, 52, 40, ${(0.35 * this.pointer.strength).toFixed(2)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(px, py, 9.5 * this.pointer.strength, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export class DotFieldManager {
  constructor() {
    this.instances = new Map(); // stationId -> DotFieldInstance
    this.activeStationId = 'hero';
  }

  attach(stationId, hostEl, options = {}) {
    if (!hostEl) return null;
    const inst = new DotFieldInstance(hostEl, options);
    this.instances.set(stationId, inst);
    return inst;
  }

  setActiveStation(stationId) {
    if (this.activeStationId !== stationId) {
      const prev = this.instances.get(this.activeStationId);
      prev?.clearPointer();
      this.activeStationId = stationId;
      const next = this.instances.get(stationId);
      if (next) next.needsStaticDraw = true;
    }
  }

  onPointerMove(clientX, clientY) {
    const active = this.instances.get(this.activeStationId);
    active?.setPointerFromClient(clientX, clientY);
  }

  onResize() {
    for (const inst of this.instances.values()) {
      inst.lastRebuildKey = '';
    }
  }

  tick(timeSec) {
    const active = this.instances.get(this.activeStationId);
    active?.render(timeSec);
  }
}
