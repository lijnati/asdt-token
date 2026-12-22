/**
 * Draws a token like the ones in public/landing from a single letter: a height map (rounded slab, sunk field, raised
 * letter) under one light. The hue comes from the seed: the address of a real token, the symbol of one that isn't created yet.
 */
type Rgb = [number, number, number];
type Slab = { size: number; height: Float32Array; alpha: Float32Array };

const LIGHT: Rgb = [-0.466, -0.578, 0.671];
const HALF: Rgb = [-0.255, -0.316, 0.914];
const SUN: Rgb = [1.12, 1.07, 0.98];
const SKY: Rgb = [0.52, 0.58, 0.66];
const INK: Rgb = [0.0015, 0.008, 0.0045];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

function hsl(h: number, s: number, l: number): Rgb {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) ** 2.2;
  };
  return [f(0), f(8), f(4)];
}

/** Separable box blur, in place. */
function blur(a: Float32Array, size: number, r: number): Float32Array {
  const out = new Float32Array(a.length);
  for (const [along, across] of [[1, size], [size, 1]]) {
    for (let j = 0; j < size; j++) {
      const at = (i: number) => a[Math.min(size - 1, Math.max(0, i)) * along + j * across];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < size; i++) {
        out[i * along + j * across] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
    a.set(out);
  }
  return a;
}

function makeSlab(size: number): Slab {
  const height = new Float32Array(size * size);
  const alpha = new Float32Array(size * size);
  const radius = size * 0.27;
  const half = size / 2 - size * 0.035;
  const k = size / 900;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = Math.abs(x + 0.5 - size / 2);
      const dy = Math.abs(y + 0.5 - size / 2);
      const inside = dx < half - radius || dy < half - radius ? Math.min(half - dx, half - dy) : radius - Math.hypot(dx - half + radius, dy - half + radius);
      const edge = clamp(inside / (46 * k));
      height[y * size + x] = 52 * k * Math.sqrt(1 - (1 - edge) ** 2) - 13 * k * clamp((inside - 62 * k) / (16 * k));
      alpha[y * size + x] = clamp(inside / 1.5);
    }
  return { size, height, alpha };
}

const slabs = new Map<number, Slab>();

export function strikeToken(canvas: HTMLCanvasElement, symbol: string, seed = symbol) {
  const size = canvas.width;
  const to = canvas.getContext("2d");
  const scratch = document.createElement("canvas");
  scratch.width = scratch.height = size;
  const pen = scratch.getContext("2d", { willReadFrequently: true });
  if (!to || !pen) return;
  const slab = slabs.get(size) ?? makeSlab(size);
  slabs.set(size, slab);
  const letter = ([...symbol.trim()][0] ?? "?").toUpperCase();

  let hue = 0;
  for (const ch of seed.toLowerCase()) hue = (hue * 31 + ch.charCodeAt(0)) >>> 0;
  hue %= 360;
  const from = hsl(hue, 0.7, 0.72);
  const until = hsl((hue + 40) % 360, 0.6, 0.48);

  pen.font = `600 ${size * 0.56}px ${getComputedStyle(canvas).fontFamily}`;
  pen.textAlign = "center";
  const box = pen.measureText(letter);
  pen.fillText(letter, size / 2, size / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
  const px = pen.getImageData(0, 0, size, size).data;
  const ink = new Float32Array(size * size);
  for (let i = 0; i < ink.length; i++) ink[i] = px[i * 4 + 3] / 255;

  const lift = blur(blur(ink.slice(), size, 4), size, 3);
  const h = slab.height.slice();
  for (let i = 0; i < h.length; i++) h[i] += 17 * Math.sqrt(Math.min(1, lift[i] * 1.2));
  blur(h, size, 1);

  const image = to.createImageData(size, size);
  for (let y = 1; y < size - 1; y++)
    for (let x = 1; x < size - 1; x++) {
      const i = y * size + x;
      if (!slab.alpha[i]) continue;
      const gx = (h[i - 1] - h[i + 1]) / 2;
      const gy = (h[i - size] - h[i + size]) / 2;
      const q = 1 / Math.hypot(gx, gy, 1);
      const sun = Math.max(0, (gx * LIGHT[0] + gy * LIGHT[1] + LIGHT[2]) * q);
      const shine = Math.max(0, (gx * HALF[0] + gy * HALF[1] + HALF[2]) * q) ** 28 * 0.151;
      const t = (x + y) / (2 * size);
      for (let j = 0; j < 3; j++) {
        const color = (from[j] * (1 - t) + until[j] * t) * (1 - ink[i]) + INK[j] * ink[i];
        let v = color * (sun * SUN[j] + SKY[j]) + shine;
        if (v > 0.8) v = 0.8 + 0.2 * (1 - Math.exp(-(v - 0.8) / 0.2));
        image.data[i * 4 + j] = 255 * v ** 0.4545;
      }
      image.data[i * 4 + 3] = 255 * slab.alpha[i];
    }
  to.putImageData(image, 0, 0);
}
