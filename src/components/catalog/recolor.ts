/**
 * Colour preview for product photos, done in the browser.
 *
 * 1. Finds the garment in the photo:
 *    - coloured fabric: the most common strong hue (e.g. the blue of a gi);
 *    - white / black / grey fabric: everything that is not the white photo background (found by
 *      flooding in from the edges) and has the garment's brightness, so a black belt on a white gi
 *      or white labels on a black gi stay out.
 * 2. Grows the mask by a few pixels into the soft edges and shadows, with partial strength, so no
 *    halo of the old colour is left around the outline.
 * 3. Repaints the masked pixels in the chosen colour, keeping each pixel's light and shade, and
 *    blends by mask strength. Belts, logos and labels in other colours stay as they are.
 */

export const PRESET_COLOURS = [
  { name: 'Royal blue', hex: '#1d3fb8' },
  { name: 'Navy', hex: '#1c2a55' },
  { name: 'Sky blue', hex: '#3f8fd8' },
  { name: 'Teal', hex: '#0f7c7c' },
  { name: 'Green', hex: '#1f7a3a' },
  { name: 'Olive', hex: '#5d6b2a' },
  { name: 'Black', hex: '#1a1a1a' },
  { name: 'Charcoal', hex: '#3a3d42' },
  { name: 'Grey', hex: '#7a7a7a' },
  { name: 'White', hex: '#f4f4f4' },
  { name: 'Red', hex: '#c4161c' },
  { name: 'Maroon', hex: '#6e1423' },
  { name: 'Pink', hex: '#d9488f' },
  { name: 'Purple', hex: '#5b2d8e' },
  { name: 'Orange', hex: '#e8661a' },
  { name: 'Yellow', hex: '#f2c21b' },
  { name: 'Sand', hex: '#c8b08a' },
  { name: 'Brown', hex: '#5a3a22' },
] as const;

/** Longest side of the worked photo: sharp enough for the 1.9× hover zoom. */
const MAX_SIDE = 1500;

type Hsv = [number, number, number];

function rgbToHsv(r: number, g: number, b: number): Hsv {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max ? d / max : 0, max / 255];
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

const hexToRgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const hueDist = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

const loaded = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  if (!loaded.has(src)) {
    loaded.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      }),
    );
  }
  return loaded.get(src)!;
}

interface Analysis {
  data: ImageData;
  w: number;
  h: number;
  /** 0–1 per pixel: how much of the new colour it takes. */
  weight: Float32Array;
  hsv: Float32Array;
  avgS: number;
  avgV: number;
  /** White / black / grey garment: no hue of its own. */
  neutral: boolean;
}

/** Reads the photo once and finds the garment. Null = nothing to repaint. */
async function analyse(src: string): Promise<Analysis | null> {
  const img = await loadImage(src);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const n = w * h;

  const hsv = new Float32Array(n * 3);
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    const [hh, s, v] = rgbToHsv(px[i], px[i + 1], px[i + 2]);
    hsv[p * 3] = hh;
    hsv[p * 3 + 1] = s;
    hsv[p * 3 + 2] = v;
  }
  const H = (p: number) => hsv[p * 3];
  const S = (p: number) => hsv[p * 3 + 1];
  const V = (p: number) => hsv[p * 3 + 2];

  // background: whatever colour the photo edge has (white studio or a dark backdrop), flooded in
  // from the edges in small steps so a soft gradient / vignette is followed but the product is not
  const border: number[] = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  const mean = [0, 0, 0];
  for (const p of border) for (let c = 0; c < 3; c++) mean[c] += px[p * 4 + c] / border.length;
  const dist = (p: number, r: number, g: number, b: number) => Math.abs(px[p * 4] - r) + Math.abs(px[p * 4 + 1] - g) + Math.abs(px[p * 4 + 2] - b);
  const edgeDists = border.map((p) => dist(p, mean[0], mean[1], mean[2])).sort((a, b) => a - b);
  // how far from the edge colour the backdrop may drift (a dark vignette drifts more than white)
  // (median, not the brightest edge spot: a lit glow at the top edge must not widen it for all)
  const reach = Math.max(30, edgeDists[Math.floor(edgeDists.length / 2)] * 2.5 + 30);
  const bg = new Uint8Array(n);
  const stack: number[] = [];
  const from: number[] = [];
  for (const p of border) if (dist(p, mean[0], mean[1], mean[2]) < reach) {
    stack.push(p);
    from.push(p);
  }
  while (stack.length) {
    const p = stack.pop()!;
    const q = from.pop()!;
    if (bg[p]) continue;
    if (dist(p, mean[0], mean[1], mean[2]) > reach) continue;
    if (dist(p, px[q * 4], px[q * 4 + 1], px[q * 4 + 2]) > 18) continue;
    bg[p] = 1;
    const x = p % w;
    if (x > 0) { stack.push(p - 1); from.push(p); }
    if (x < w - 1) { stack.push(p + 1); from.push(p); }
    if (p >= w) { stack.push(p - w); from.push(p); }
    if (p < n - w) { stack.push(p + w); from.push(p); }
  }
  let solid = 0;
  for (let p = 0; p < n; p++) if (!bg[p]) solid++;
  if (solid < n * 0.02) return null;

  // chroma (s × v) is reliable even in dark areas, where JPEG noise gives random hues
  const C = (p: number) => S(p) * V(p);
  // coloured fabric: the most common strong hue (a tinted backdrop has far less chroma than cloth)
  const hist = new Array(36).fill(0);
  for (let p = 0; p < n; p++) if (C(p) > 0.15) hist[Math.floor(H(p) / 10) % 36]++;
  const peak = hist.indexOf(Math.max(...hist));
  // a peak bin plus its neighbours, so the hue sits in the middle
  const lo = hist[(peak + 35) % 36];
  const hi = hist[(peak + 1) % 36];
  const hue = (peak * 10 + 5 + ((hi - lo) / Math.max(1, lo + hist[peak] + hi)) * 10 + 360) % 360;
  let coloured = 0;
  for (let p = 0; p < n; p++) if (C(p) > 0.15 && hueDist(H(p), hue) < 30) coloured++;
  // a coloured product fills a good part of the photo; trims on a black gi do not
  const neutral = coloured < n * 0.04;

  // soft 0–1 strength per pixel, so JPEG blocks near a threshold don't flip on and off
  const ramp = (x: number, from: number, to: number) => Math.max(0, Math.min(1, (x - from) / (to - from)));
  let raw = new Float32Array(n);
  if (!neutral) {
    // chroma alone separates cloth (shadows included, ≥ 0.2) from a tinted backdrop (≤ 0.1)
    for (let p = 0; p < n; p++) raw[p] = ramp(C(p), 0.1, 0.2) * (1 - ramp(hueDist(H(p), hue), 30, 55));
  } else {
    // white / black / grey garment: low-colour pixels around the garment's typical brightness
    const vs: number[] = [];
    // (chroma, not saturation: in black cloth a tiny RGB difference gives a huge saturation)
    for (let p = 0; p < n; p += 3) if (!bg[p] && C(p) < 0.08) vs.push(V(p));
    if (vs.length < 50) return null;
    vs.sort((a, b) => a - b);
    const mid = vs[Math.floor(vs.length / 2)];
    // white / light garments: no clean preview possible on a white studio photo, so no swatches
    if (mid > 0.6) return null;
    for (let p = 0; p < n; p++) {
      if (bg[p]) continue;
      raw[p] = (1 - ramp(C(p), 0.08, 0.16)) * (1 - ramp(Math.abs(V(p) - mid), 0.3, 0.45));
    }
  }

  // keep only the garment itself: big connected areas (drops specks in a dark backdrop)
  const label = new Int32Array(n).fill(-1);
  const sizes: number[] = [];
  for (let s0 = 0; s0 < n; s0++) {
    if (raw[s0] < 0.5 || label[s0] >= 0) continue;
    const id = sizes.length;
    let size = 0;
    stack.push(s0);
    label[s0] = id;
    while (stack.length) {
      const p = stack.pop()!;
      size++;
      const x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= n || label[q] >= 0 || raw[q] < 0.5) continue;
        label[q] = id;
        stack.push(q);
      }
    }
    sizes.push(size);
  }
  if (!sizes.length) return null;
  const biggest = Math.max(...sizes);
  // jacket and trousers are often split by the belt: keep every large part
  const keep = sizes.map((s) => s >= biggest * 0.03);
  // a pixel counts when its own area is kept or it sits next to one (soft edge pixels below 0.5)
  const near = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    if (label[p] >= 0 ? keep[label[p]] : false) near[p] = 1;
  }
  for (let r = 0; r < 2; r++) {
    const grown = near.slice();
    for (let p = 0; p < n; p++) {
      if (near[p] || !raw[p]) continue;
      const x = p % w;
      if ((x > 0 && near[p - 1]) || (x < w - 1 && near[p + 1]) || (p >= w && near[p - w]) || (p < n - w && near[p + w])) grown[p] = 1;
    }
    near.set(grown);
  }
  for (let p = 0; p < n; p++) if (!near[p]) raw[p] = 0;

  // light blur of the strength: smooth outline, no halo, no blocky steps
  for (let pass = 0; pass < 2; pass++) {
    const out = new Float32Array(n);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            sum += raw[yy * w + xx];
            cnt++;
          }
        }
        const p = y * w + x;
        // never let the blur pull strength away from a solid inside pixel
        out[p] = neutral && bg[p] ? 0 : Math.max(sum / cnt, raw[p] > 0.95 ? raw[p] * 0.9 + (sum / cnt) * 0.1 : 0);
      }
    }
    raw = out;
  }
  const weight = raw;

  let count = 0;
  let sSum = 0;
  let vSum = 0;
  for (let p = 0; p < n; p++) {
    if (weight[p] < 0.9) continue;
    count++;
    sSum += S(p);
    vSum += V(p);
  }
  if (count < solid * 0.1) return null;

  return { data, w, h, weight, hsv, avgS: sSum / count, avgV: vSum / count, neutral };
}

const analysed = new Map<string, Promise<Analysis | null>>();
const get = (src: string) => {
  if (!analysed.has(src)) analysed.set(src, analyse(src).catch(() => null));
  return analysed.get(src)!;
};

/** True when the photo has a garment that can be repainted. */
export async function canRecolor(src: string) {
  return Boolean(await get(src));
}

/** The photo with its garment repainted in `hex`, as a data URL (null when not possible). */
export async function recolor(src: string, hex: string): Promise<string | null> {
  const a = await get(src);
  if (!a) return null;
  const [th, ts, tv] = rgbToHsv(...hexToRgb(hex));
  const out = new ImageData(new Uint8ClampedArray(a.data.data), a.w, a.h);
  const px = out.data;
  const n = a.w * a.h;
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    const k = a.weight[p];
    if (!k) continue;
    const s = a.hsv[p * 3 + 1];
    const v = a.hsv[p * 3 + 2];
    // light and shade relative to the garment's average; a gentle curve keeps highlights from burning out
    // neutral (esp. black) fabric: soften the shade so JPEG noise in dark cloth doesn't turn into blotches
    const shade = a.neutral ? Math.sqrt(v / a.avgV) : v / a.avgV;
    const nv = Math.min(1, tv * (shade < 1 ? shade : 1 + (shade - 1) * 0.6));
    const ns = a.neutral ? ts : Math.min(1, ts * Math.min(1.4, s / a.avgS));
    const [r, g, b] = hsvToRgb(th, ns, nv);
    px[i] = px[i] * (1 - k) + r * k;
    px[i + 1] = px[i + 1] * (1 - k) + g * k;
    px[i + 2] = px[i + 2] * (1 - k) + b * k;
  }
  const canvas = document.createElement('canvas');
  canvas.width = a.w;
  canvas.height = a.h;
  canvas.getContext('2d')!.putImageData(out, 0, 0);
  return canvas.toDataURL('image/webp', 0.95);
}
