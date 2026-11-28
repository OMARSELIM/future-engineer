import * as THREE from 'three';
import { MaterialId } from '../types/game';

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createBlockTexture(
  id: MaterialId,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const s = 256;

  if (id === 'concrete') {
    ctx.fillStyle = '#9aa5b1';
    ctx.fillRect(0, 0, s, s);
    // Aggregate speckle
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const r = 1 + Math.random() * 2.4;
      ctx.fillStyle =
        Math.random() > 0.5
          ? 'rgba(255,255,255,0.16)'
          : 'rgba(30,41,59,0.18)';
      ctx.fillRect(x, y, r, r);
    }
    // Formwork seam & corner bolts
    ctx.strokeStyle = 'rgba(51,65,85,0.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, s - 6, s - 6);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, s - 20, s - 20);
    // Tie holes
    ctx.fillStyle = '#475569';
    for (const [bx, by] of [
      [34, 34],
      [s - 34, 34],
      [34, s - 34],
      [s - 34, s - 34],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'timber') {
    ctx.fillStyle = '#d48d46';
    ctx.fillRect(0, 0, s, s);
    // Horizontal planks
    const planks = 4;
    const ph = s / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      ctx.fillStyle = p % 2 === 0 ? '#d9934c' : '#c9823d';
      ctx.fillRect(0, y0, s, ph);
      // Wood grain streaks
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y0 + 8 + g * 9;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(
          s * 0.33,
          gy + (Math.random() - 0.5) * 8,
          s * 0.66,
          gy + (Math.random() - 0.5) * 8,
          s,
          gy
        );
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(69, 26, 3, 0.45)';
      ctx.fillRect(0, y0 + ph - 3, s, 3);
    }
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, s - 8, s - 8);
  } else if (id === 'steel') {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#5a8fd6');
    grad.addColorStop(0.5, '#3b73c4');
    grad.addColorStop(1, '#285296');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Brushed metallic lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < s; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }

    // Steel structural plate frame & rivets
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, s - 14, s - 14);
    ctx.strokeStyle = 'rgba(191, 219, 254, 0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, s - 36, s - 36);

    ctx.fillStyle = '#dbeafe';
    for (let i = 28; i <= s - 28; i += 50) {
      for (const pos of [
        [i, 24],
        [i, s - 24],
        [24, i],
        [s - 24, i],
      ]) {
        ctx.beginPath();
        ctx.arc(pos[0], pos[1], 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (id === 'brick') {
    ctx.fillStyle = '#d6cfc7'; // mortar
    ctx.fillRect(0, 0, s, s);
    const rows = 6;
    const cols = 3;
    const rh = s / rows;
    const cw = s / cols;
    const brickPalette = ['#c2593f', '#b84f36', '#cc6247', '#a84730'];
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + offset + 3;
        const by = r * rh + 3;
        ctx.fillStyle =
          brickPalette[(r * 3 + c + 4) % brickPalette.length];
        ctx.fillRect(bx, by, cw - 6, rh - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(bx, by, cw - 6, 4);
      }
    }
  } else if (id === 'glass') {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.45, '#7dd3fc');
    grad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Diagonal reflection glint
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(35, 0);
    ctx.lineTo(85, 0);
    ctx.lineTo(0, 85);
    ctx.lineTo(0, 35);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(110, 0);
    ctx.lineTo(135, 0);
    ctx.lineTo(0, 135);
    ctx.lineTo(0, 110);
    ctx.closePath();
    ctx.fill();

    // Aluminum window frame
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, s - 14, s - 14);
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, s - 32, s - 32);
  } else {
    // Brace texture
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, s - 14, s - 14);
  }

  return finalizeTexture(canvas, maxAnisotropy, true);
}

export function createGridPadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024);
  const s = 1024;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, s, s);

  // Subtle concrete pad checker
  const step = s / 10;
  for (let x = 0; x < 10; x++) {
    for (let y = 0; y < 10; y++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#dbe4ee' : '#e6edf5';
      ctx.fillRect(x * step, y * step, step, step);
    }
  }

  // Crisp engineering grid lines
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 10; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, s);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(s, p);
    ctx.stroke();
  }

  // Sub-grid ticks
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 20; i++) {
    if (i % 2 === 0) continue;
    const p = (i * s) / 20;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(s, p);
    ctx.stroke();
  }

  // Safety yellow perimeter stripe
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, s - 14, s - 14);

  return finalizeTexture(canvas, maxAnisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
