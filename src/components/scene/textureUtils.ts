import * as THREE from 'three';

function finalizeCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a soft radial ambient-occlusion contact shadow texture for column bases.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const center = size / 2;
    const grad = ctx.createRadialGradient(center, center, size * 0.1, center, center, size * 0.48);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.72)');
    grad.addColorStop(0.42, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.75, 'rgba(15, 23, 42, 0.1)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  return finalizeCanvasTexture(canvas);
}

/**
 * Generates a crisp circular architectural grid bubble texture (e.g. "A", "1", "11").
 */
export function createGridBubbleTexture(label: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const center = size / 2;
    const radius = size / 2 - 14;

    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    const fontSize = label.length >= 3 ? 88 : label.length === 2 ? 108 : 122;
    ctx.font = `800 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, center, center + 4);
  }

  return finalizeCanvasTexture(canvas);
}

/**
 * Generates a crisp architectural dimension badge texture with optional secondary subtitle.
 */
export function createDimensionLabelTexture(
  primaryText: string,
  secondaryText?: string,
): { texture: THREE.CanvasTexture; aspect: number } {
  const width = 680;
  const height = secondaryText ? 188 : 132;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    const pad = 8;
    const r = 18;
    const w = width - pad * 2;
    const h = height - pad * 2;

    ctx.beginPath();
    ctx.roundRect(pad, pad, w, h, r);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (secondaryText) {
      ctx.font = '800 60px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(primaryText, width / 2, height * 0.37);

      ctx.font = '700 36px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.fillText(secondaryText, width / 2, height * 0.74);
    } else {
      ctx.font = '800 60px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(primaryText, width / 2, height / 2 + 2);
    }
  }

  return {
    texture: finalizeCanvasTexture(canvas),
    aspect: width / height,
  };
}

/**
 * Generates an architectural elevation datum tag with a quarter-filled target icon.
 */
export function createElevationTagTexture(
  elevationText: string,
  labelText: string,
  accentHex = '#0369a1',
): { texture: THREE.CanvasTexture; aspect: number } {
  const width = 800;
  const height = 152;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    const pad = 8;
    ctx.beginPath();
    ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    const cx = 68;
    const cy = height / 2;
    const r = 30;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI / 2, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, Math.PI / 2, Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - r - 8, cy);
    ctx.lineTo(cx + r + 8, cy);
    ctx.moveTo(cx, cy - r - 8);
    ctx.lineTo(cx, cy + r + 8);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 48px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(elevationText, 122, height * 0.37);

    ctx.font = '700 32px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.fillText(labelText, 122, height * 0.74);
  }

  return {
    texture: finalizeCanvasTexture(canvas),
    aspect: width / height,
  };
}

/**
 * Generates a two-line high-contrast badge texture displaying a selected column or node ID + detail.
 */
export function createColumnBadgeTexture(
  primaryId: string,
  secondaryText: string,
): {
  texture: THREE.CanvasTexture;
  aspect: number;
} {
  const width = 580;
  const height = 160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.beginPath();
    ctx.roundRect(6, 6, width - 12, height - 12, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 50px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(primaryId, width / 2, height * 0.36);

    ctx.font = '700 32px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(secondaryText, width / 2, height * 0.73);
  }

  return {
    texture: finalizeCanvasTexture(canvas),
    aspect: width / height,
  };
}

/**
 * Generates a green rack storage footprint & DataMatrix barcode pad texture.
 */
export function createStorageBarcodeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(220, 252, 231, 0.92)';
    ctx.fillRect(6, 6, size - 12, size - 12);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#15803d';
    ctx.strokeRect(6, 6, size - 12, size - 12);

    // Corner rack foot ticks
    ctx.fillStyle = '#166534';
    const d = 14;
    ctx.fillRect(10, 10, d, d);
    ctx.fillRect(size - 10 - d, 10, d, d);
    ctx.fillRect(10, size - 10 - d, d, d);
    ctx.fillRect(size - 10 - d, size - 10 - d, d, d);

    // Center DataMatrix-style barcode glyph
    ctx.fillStyle = '#14532d';
    ctx.fillRect(42, 42, 44, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(48, 48, 32, 32);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(52, 52, 10, 10);
    ctx.fillRect(66, 52, 10, 10);
    ctx.fillRect(52, 66, 10, 10);
    ctx.fillRect(62, 62, 12, 12);
  }

  return finalizeCanvasTexture(canvas);
}

/**
 * Generates an amber temporary rack buffer barcode pad texture.
 */
export function createBufferBarcodeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.94)';
    ctx.fillRect(6, 6, size - 12, size - 12);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#b45309';
    ctx.setLineDash([12, 6]);
    ctx.strokeRect(6, 6, size - 12, size - 12);
    ctx.setLineDash([]);

    // Center buffer barcode marker
    ctx.fillStyle = '#78350f';
    ctx.fillRect(42, 42, 44, 44);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(48, 48, 32, 32);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(54, 54, 20, 8);
    ctx.fillRect(54, 66, 20, 8);
  }

  return finalizeCanvasTexture(canvas);
}

/**
 * Generates a compact floor travel fiducial barcode marker for highway and corridor nodes.
 */
export function createTravelBarcodeTexture(): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, 8, size - 16, size - 16);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1e1b4b';
    ctx.strokeRect(8, 8, size - 16, size - 16);

    // 3x3 fiducial barcode pattern
    const cell = 14;
    const start = 27;
    const pattern = [
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 0],
    ];
    ctx.fillStyle = '#312e81';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (pattern[r][c] === 1) {
          ctx.fillRect(start + c * cell, start + r * cell, cell - 1, cell - 1);
        }
      }
    }
  }

  return finalizeCanvasTexture(canvas);
}

/**
 * Generates a red hazard-hatched restricted exclusion zone texture.
 */
export function createRestrictedHatchTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(254, 226, 226, 0.88)';
    ctx.fillRect(4, 4, size - 8, size - 8);

    ctx.save();
    ctx.beginPath();
    ctx.rect(4, 4, size - 8, size - 8);
    ctx.clip();
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.65)';
    ctx.lineWidth = 8;
    for (let offset = -size; offset < size * 2; offset += 24) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + size, size);
      ctx.stroke();
    }
    ctx.restore();

    ctx.lineWidth = 7;
    ctx.strokeStyle = '#b91c1c';
    ctx.strokeRect(4, 4, size - 8, size - 8);
  }

  return finalizeCanvasTexture(canvas);
}

/**
 * Generates a technical intersection & robot turning-envelope marker texture.
 */
export function createIntersectionMarkerTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const c = size / 2;

    ctx.beginPath();
    ctx.arc(c, c, 48, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0284c7';
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.moveTo(c - 24, c);
    ctx.lineTo(c + 24, c);
    ctx.moveTo(c, c - 24);
    ctx.lineTo(c, c + 24);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0369a1';
    ctx.stroke();
  }

  return finalizeCanvasTexture(canvas);
}

/**
 * Generates a compact module identifier plate texture (e.g. "M01 · STR").
 */
export function createModuleLabelTexture(
  moduleId: string,
  shortCode: string,
  accentHex: string,
): { texture: THREE.CanvasTexture; aspect: number } {
  const width = 320;
  const height = 104;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.beginPath();
    ctx.roundRect(6, 6, width - 12, height - 12, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 44px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`${moduleId} · ${shortCode}`, width / 2, height / 2 + 2);
  }

  return {
    texture: finalizeCanvasTexture(canvas),
    aspect: width / height,
  };
}

/**
 * Generates a smooth, level industrial troweled concrete floor texture with subtle control joints.
 */
export function createConcreteFloorTexture(
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#d3d9e2';
    ctx.fillRect(0, 0, size, size);

    // Subtle troweled mineral variation (deterministic pattern, no heavy noise)
    for (let i = 0; i < 180; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      const r = 10 + (i % 18);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(100,116,139,0.05)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine saw-cut control joint grid (4 panels per tile)
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
    ctx.lineWidth = 2;
    for (const pos of [0, size / 2]) {
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }
  }

  const texture = finalizeCanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

/**
 * Generates a corrugated galvanized steel decking texture for composite slab undersides.
 */
export function createSteelDeckTexture(
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#8b95a5';
    ctx.fillRect(0, 0, size, size);

    const flutes = 8;
    const step = size / flutes;
    for (let i = 0; i < flutes; i++) {
      const x = i * step;
      ctx.fillStyle = '#a3adbd';
      ctx.fillRect(x, 0, step * 0.48, size);
      ctx.fillStyle = '#687385';
      ctx.fillRect(x + step * 0.48, 0, step * 0.14, size);
      ctx.fillStyle = '#7b8698';
      ctx.fillRect(x + step * 0.62, 0, step * 0.38, size);
    }
  }

  const texture = finalizeCanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

/**
 * Generates a crisp architectural North compass rose & facility orientation indicator.
 */
export function createCompassRoseTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const c = size / 2;
    const r = size * 0.42;

    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    // Inner crosshair circle
    ctx.beginPath();
    ctx.arc(c, c, r * 0.62, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#94a3b8';
    ctx.stroke();

    // North arrow pointer (-Z is UP on plan plane rotated -PI/2)
    ctx.beginPath();
    ctx.moveTo(c, c - r * 0.78);
    ctx.lineTo(c - 34, c + 12);
    ctx.lineTo(c, c - 14);
    ctx.closePath();
    ctx.fillStyle = '#0284c7';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(c, c - r * 0.78);
    ctx.lineTo(c + 34, c + 12);
    ctx.lineTo(c, c - 14);
    ctx.closePath();
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    ctx.font = '800 54px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0284c7';
    ctx.fillText('N', c, c - r - 24);

    ctx.font = '700 32px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText('S', c, c + r + 24);
    ctx.fillText('E', c + r + 24, c);
    ctx.fillText('W', c - r - 24, c);
  }

  return finalizeCanvasTexture(canvas);
}
