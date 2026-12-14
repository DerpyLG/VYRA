/**
 * imageProcessor.ts
 * Non-destructive image processing via OffscreenCanvas / HTMLCanvasElement.
 * All operations work on pixel data without mutating the original source.
 * Compatible with Konva filter pipeline and standalone canvas operations.
 */

import { ImageFilters, DEFAULT_IMAGE_FILTERS } from '../types/editor';

// ─────────────────────────────────────────────
// FILTER PRESET DEFINITIONS
// Each preset returns [r,g,b] multipliers and an optional CSS matrix string.
// ─────────────────────────────────────────────

export const FILTER_PRESETS: Record<string, {
  label: string;
  description: string;
  thumbnail?: string;
  apply: (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) => void;
}> = {
  none: {
    label: 'Original',
    description: 'No filter applied',
    apply: () => {},
  },

  bw: {
    label: 'Black & White',
    description: 'Desaturated greyscale conversion',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const lum = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
        const mixed = (v: number) => Math.round(v + (lum - v) * intensity);
        px[i] = mixed(px[i]);
        px[i + 1] = mixed(px[i + 1]);
        px[i + 2] = mixed(px[i + 2]);
      }
      ctx.putImageData(data, 0, 0);
    },
  },

  sepia: {
    label: 'Sepia',
    description: 'Classic warm sepia tone',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2];
        const tr = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
        const tg = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
        const tb = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
        px[i] = Math.round(r + (tr - r) * intensity);
        px[i + 1] = Math.round(g + (tg - g) * intensity);
        px[i + 2] = Math.round(b + (tb - b) * intensity);
      }
      ctx.putImageData(data, 0, 0);
    },
  },

  vintage: {
    label: 'Vintage',
    description: 'Faded warm vintage look with crushed blacks',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2];
        // Warm shadows, faded highlights
        const tr = Math.min(255, r * 0.9 + 20);
        const tg = Math.min(255, g * 0.85 + 10);
        const tb = Math.min(255, b * 0.7 + 15);
        px[i] = Math.round(r + (tr - r) * intensity);
        px[i + 1] = Math.round(g + (tg - g) * intensity);
        px[i + 2] = Math.round(b + (tb - b) * intensity);
      }
      ctx.putImageData(data, 0, 0);
      // Apply vignette overlay
      applyVignetteOverlay(ctx, w, h, 0.4 * intensity);
    },
  },

  cinematic: {
    label: 'Cinematic',
    description: 'High contrast with cyan shadows and orange highlights',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2];
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        // Shadow: push towards teal
        // Highlight: push towards orange
        const shadowT = lum < 128 ? (1 - lum / 128) : 0;
        const highlightT = lum > 128 ? (lum - 128) / 127 : 0;
        const tr = Math.min(255, r + highlightT * 20 * intensity - shadowT * 10 * intensity);
        const tg = Math.min(255, g - shadowT * 5 * intensity + highlightT * 5 * intensity);
        const tb = Math.min(255, b + shadowT * 25 * intensity - highlightT * 15 * intensity);
        px[i] = Math.round(tr);
        px[i + 1] = Math.round(tg);
        px[i + 2] = Math.round(tb);
      }
      ctx.putImageData(data, 0, 0);
      applyVignetteOverlay(ctx, w, h, 0.3 * intensity);
    },
  },

  warm: {
    label: 'Warm Sunset',
    description: 'Warm orange-amber tones',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        px[i] = Math.min(255, Math.round(px[i] + 25 * intensity));
        px[i + 1] = Math.min(255, Math.round(px[i + 1] + 8 * intensity));
        px[i + 2] = Math.max(0, Math.round(px[i + 2] - 20 * intensity));
      }
      ctx.putImageData(data, 0, 0);
    },
  },

  cool: {
    label: 'Cool Blue',
    description: 'Cool blue-cyan tones',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        px[i] = Math.max(0, Math.round(px[i] - 20 * intensity));
        px[i + 1] = Math.min(255, Math.round(px[i + 1] + 5 * intensity));
        px[i + 2] = Math.min(255, Math.round(px[i + 2] + 30 * intensity));
      }
      ctx.putImageData(data, 0, 0);
    },
  },

  fade: {
    label: 'Fade',
    description: 'Lifted shadows for a matte look',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const lift = 40 * intensity;
        px[i] = Math.min(255, Math.round(px[i] * (1 - intensity * 0.15) + lift));
        px[i + 1] = Math.min(255, Math.round(px[i + 1] * (1 - intensity * 0.15) + lift));
        px[i + 2] = Math.min(255, Math.round(px[i + 2] * (1 - intensity * 0.15) + lift));
      }
      ctx.putImageData(data, 0, 0);
    },
  },

  chrome: {
    label: 'Chrome',
    description: 'High-contrast metallic look',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2];
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        // High contrast desaturated
        const contrastLum = Math.min(255, Math.max(0, (lum - 128) * 1.4 + 128));
        px[i] = Math.round(r + (contrastLum - r) * intensity);
        px[i + 1] = Math.round(g + (contrastLum - g) * intensity);
        px[i + 2] = Math.round(b + (contrastLum - b) * intensity);
      }
      ctx.putImageData(data, 0, 0);
    },
  },

  neon: {
    label: 'Neon Glow',
    description: 'Vivid saturated neon effect',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2];
        // Boost saturation aggressively
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const factor = 1 + 1.5 * intensity;
        px[i] = Math.min(255, Math.max(0, Math.round(lum + (r - lum) * factor)));
        px[i + 1] = Math.min(255, Math.max(0, Math.round(lum + (g - lum) * factor)));
        px[i + 2] = Math.min(255, Math.max(0, Math.round(lum + (b - lum) * factor)));
      }
      ctx.putImageData(data, 0, 0);
      applyVignetteOverlay(ctx, w, h, 0.5 * intensity);
    },
  },

  portrait: {
    label: 'Portrait',
    description: 'Soft skin tones, slightly lifted shadows',
    apply: (ctx, w, h, intensity) => {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i], g = px[i + 1], b = px[i + 2];
        const tr = Math.min(255, r + 10 * intensity);
        const tg = Math.min(255, g + 3 * intensity);
        const tb = Math.min(255, b + 5 * intensity);
        // Slight lift in shadows
        const lift = 15 * intensity;
        px[i] = Math.min(255, Math.round(tr + (r < 80 ? lift : 0)));
        px[i + 1] = Math.min(255, Math.round(tg + (g < 80 ? lift * 0.5 : 0)));
        px[i + 2] = Math.min(255, Math.round(tb + (b < 80 ? lift * 0.5 : 0)));
      }
      ctx.putImageData(data, 0, 0);
    },
  },
};

// ─────────────────────────────────────────────
// HELPER: Vignette overlay
// ─────────────────────────────────────────────
function applyVignetteOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, strength: number) {
  if (strength <= 0) return;
  const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(0,0,0,${Math.min(0.95, strength)})`);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ─────────────────────────────────────────────
// CORE: Apply all ImageFilters to a canvas context
// ─────────────────────────────────────────────

/**
 * Apply the full ImageFilters pipeline to a canvas context.
 * The source image must already be drawn on the context.
 * Returns the modified context (same instance).
 */
export function applyImageFilters(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  filters: Partial<ImageFilters>
): void {
  const f: ImageFilters = { ...DEFAULT_IMAGE_FILTERS, ...filters };

  const hasLevels = Boolean(f.levels && (f.levels.blackPoint > 0 || f.levels.whitePoint < 255 || Math.abs(f.levels.gamma - 1) > 0.01));
  const hasCurves = Boolean(f.curves && f.curves.some((pt) => Math.abs(pt.x - pt.y) > 1));

  // Skip pixel-level processing if everything is at default
  const needsPixelOp =
    f.brightness !== 0 ||
    f.contrast !== 0 ||
    f.exposure !== 0 ||
    f.saturation !== 0 ||
    (f.vibrance ?? 0) !== 0 ||
    f.hue !== 0 ||
    f.temperature !== 0 ||
    f.tint !== 0 ||
    f.highlights !== 0 ||
    f.shadows !== 0 ||
    (f.whites ?? 0) !== 0 ||
    (f.blacks ?? 0) !== 0 ||
    f.grain > 0 ||
    hasLevels ||
    hasCurves;

  if (needsPixelOp) {
    const data = ctx.getImageData(0, 0, w, h);
    const px = data.data;

    for (let i = 0; i < px.length; i += 4) {
      let r = px[i], g = px[i + 1], b = px[i + 2];

      // 1. Exposure (multiplicative)
      if (f.exposure !== 0) {
        const expMul = Math.pow(2, f.exposure);
        r = Math.min(255, r * expMul);
        g = Math.min(255, g * expMul);
        b = Math.min(255, b * expMul);
      }

      // 2. Temperature: shift R and B channels
      if (f.temperature !== 0) {
        r = clamp(r + f.temperature * 0.8);
        b = clamp(b - f.temperature * 0.8);
      }

      // 3. Tint: shift G and opposite channels
      if (f.tint !== 0) {
        g = clamp(g + f.tint * 0.5);
        r = clamp(r - f.tint * 0.25);
        b = clamp(b - f.tint * 0.25);
      }

      // 4. Brightness (additive)
      if (f.brightness !== 0) {
        const add = f.brightness * 100;
        r = clamp(r + add);
        g = clamp(g + add);
        b = clamp(b + add);
      }

      // 5. Contrast (S-curve approximation)
      if (f.contrast !== 0) {
        const factor = (259 * (f.contrast + 255)) / (255 * (259 - f.contrast));
        r = clamp(factor * (r - 128) + 128);
        g = clamp(factor * (g - 128) + 128);
        b = clamp(factor * (b - 128) + 128);
      }

      // 6. Saturation
      if (f.saturation !== 0) {
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const factor = 1 + f.saturation;
        r = clamp(lum + (r - lum) * factor);
        g = clamp(lum + (g - lum) * factor);
        b = clamp(lum + (b - lum) * factor);
      }

      // 7. Hue rotation (via HSL)
      if (f.hue !== 0) {
        const [h, s, l] = rgbToHsl(r, g, b);
        const hn = ((h + f.hue / 360) % 1 + 1) % 1;
        [r, g, b] = hslToRgb(hn, s, l);
      }

      // 8. Highlights, Shadows, Whites, Blacks, Vibrance
      if (f.highlights !== 0 || f.shadows !== 0 || (f.whites ?? 0) !== 0 || (f.blacks ?? 0) !== 0) {
        const lum = (r + g + b) / 3;
        const normalizedLum = lum / 255;
        if (f.highlights !== 0 && normalizedLum > 0.5) {
          const strength = (normalizedLum - 0.5) * 2;
          const shift = f.highlights * strength * 0.4;
          r = clamp(r + shift);
          g = clamp(g + shift);
          b = clamp(b + shift);
        }
        if (f.shadows !== 0 && normalizedLum < 0.5) {
          const strength = (0.5 - normalizedLum) * 2;
          const shift = f.shadows * strength * 0.4;
          r = clamp(r + shift);
          g = clamp(g + shift);
          b = clamp(b + shift);
        }
        if ((f.whites ?? 0) !== 0 && normalizedLum > 0.72) {
          const strength = (normalizedLum - 0.72) / 0.28;
          const shift = (f.whites ?? 0) * strength * 0.55;
          r = clamp(r + shift);
          g = clamp(g + shift);
          b = clamp(b + shift);
        }
        if ((f.blacks ?? 0) !== 0 && normalizedLum < 0.28) {
          const strength = (0.28 - normalizedLum) / 0.28;
          const shift = (f.blacks ?? 0) * strength * 0.55;
          r = clamp(r + shift);
          g = clamp(g + shift);
          b = clamp(b + shift);
        }
      }

      if ((f.vibrance ?? 0) !== 0) {
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = (maxC - minC) / 255;
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const vib = ((f.vibrance ?? 0) / 100) * (1 - sat);
        r = clamp(lum + (r - lum) * (1 + vib));
        g = clamp(lum + (g - lum) * (1 + vib));
        b = clamp(lum + (b - lum) * (1 + vib));
      }

      // 9. Levels & Tone Curves
      if (f.levels && (f.levels.blackPoint > 0 || f.levels.whitePoint < 255 || Math.abs(f.levels.gamma - 1) > 0.01)) {
        const bp = f.levels.blackPoint;
        const wp = Math.max(bp + 1, f.levels.whitePoint);
        const invGamma = 1 / Math.max(0.1, f.levels.gamma);
        const mapLvl = (v: number) => {
          const norm = Math.max(0, Math.min(1, (v - bp) / (wp - bp)));
          return clamp(Math.pow(norm, invGamma) * 255);
        };
        r = mapLvl(r);
        g = mapLvl(g);
        b = mapLvl(b);
      }

      if (f.curves && f.curves.length >= 2) {
        r = sampleCurve(f.curves, r);
        g = sampleCurve(f.curves, g);
        b = sampleCurve(f.curves, b);
      }

      // 10. Grain
      if (f.grain > 0) {
        const noise = (Math.random() - 0.5) * f.grain * 0.6;
        r = clamp(r + noise);
        g = clamp(g + noise);
        b = clamp(b + noise);
      }

      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
    }

    ctx.putImageData(data, 0, 0);
  }

  if (f.sharpness > 0) {
    applySharpen(ctx, w, h, f.sharpness);
  }
  if (f.clarity !== 0) {
    // Clarity acts as midtone micro-contrast
    const data = ctx.getImageData(0, 0, w, h);
    const px = data.data;
    const cf = f.clarity * 0.35;
    for (let i = 0; i < px.length; i += 4) {
      const lum = (px[i] + px[i + 1] + px[i + 2]) / 3;
      const midWeight = 1 - Math.abs(lum - 128) / 128;
      const factor = (259 * (cf * midWeight + 255)) / (255 * (259 - cf * midWeight));
      px[i] = clamp(factor * (px[i] - 128) + 128);
      px[i + 1] = clamp(factor * (px[i + 1] - 128) + 128);
      px[i + 2] = clamp(factor * (px[i + 2] - 128) + 128);
    }
    ctx.putImageData(data, 0, 0);
  }

  // 10. Gaussian blur (via CSS filter — applied to context via OffscreenCanvas trick if >0)
  // NOTE: Konva handles blur via its built-in filter — this is for standalone canvas use.
  // We skip blur here and let the Konva pipeline handle it via imageRef.blurRadius().

  // 11. Vignette overlay
  if (f.vignette > 0) {
    applyVignetteOverlay(ctx, w, h, f.vignette / 100 * 0.85);
  }

  // 12. Filter preset
  if (f.filterPreset && f.filterPreset !== 'none' && FILTER_PRESETS[f.filterPreset]) {
    FILTER_PRESETS[f.filterPreset].apply(ctx, w, h, f.filterIntensity ?? 1);
  }
}

// ─────────────────────────────────────────────
// Generate a processed data URL from an HTMLImageElement or src
// ─────────────────────────────────────────────

export async function processImageToDataUrl(
  src: string,
  filters: Partial<ImageFilters>,
  targetWidth?: number,
  targetHeight?: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = targetWidth || img.naturalWidth;
      const h = targetHeight || img.naturalHeight;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable'));

      ctx.drawImage(img, 0, 0, w, h);
      applyImageFilters(ctx, w, h, filters);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

// ─────────────────────────────────────────────
// Crop utility
// ─────────────────────────────────────────────

export async function cropImageToDataUrl(
  src: string,
  cropX: number,
  cropY: number,
  cropW: number,
  cropH: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = cropW;
      canvas.height = cropH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable'));
      ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

// ─────────────────────────────────────────────
// Background removal (canvas-based, no ML model needed)
// Uses color-distance thresholding on background color
// For ML-based removal, routes through ComfyUI rembg node
// ─────────────────────────────────────────────

export async function removeBackgroundThreshold(
  src: string,
  bgColor: { r: number; g: number; b: number } = { r: 255, g: 255, b: 255 },
  tolerance: number = 30
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable'));

      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;

      for (let i = 0; i < px.length; i += 4) {
        const dr = Math.abs(px[i] - bgColor.r);
        const dg = Math.abs(px[i + 1] - bgColor.g);
        const db = Math.abs(px[i + 2] - bgColor.b);
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist < tolerance) {
          px[i + 3] = 0; // transparent
        }
      }

      ctx.putImageData(data, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

// ─────────────────────────────────────────────
// Sharpen convolution kernel
// ─────────────────────────────────────────────

export function applySharpen(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  if (amount <= 0) return;
  const src = ctx.getImageData(0, 0, w, h);
  const dst = ctx.createImageData(w, h);
  const s = src.data;
  const d = dst.data;
  const factor = amount * 0.3;
  // Unsharp mask kernel: center = 1 + 4*factor, neighbours = -factor
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const val =
          s[idx + c] * (1 + 4 * factor) -
          factor * (s[((y - 1) * w + x) * 4 + c] +
                    s[((y + 1) * w + x) * 4 + c] +
                    s[(y * w + x - 1) * 4 + c] +
                    s[(y * w + x + 1) * 4 + c]);
        d[idx + c] = clamp(val);
      }
      d[idx + 3] = s[idx + 3];
    }
  }
  ctx.putImageData(dst, 0, 0);
}

// ─────────────────────────────────────────────
// Math helpers
// ─────────────────────────────────────────────

function clamp(v: number): number {
  return Math.min(255, Math.max(0, Math.round(v)));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

// ─────────────────────────────────────────────
// Konva filter functions (for use with imageRef.filters())
// ─────────────────────────────────────────────

/**
 * Custom Konva filter: Hue rotation
 * Usage: imageRef.filters([..., KonvaHueFilter]); imageRef.cache();
 * Attribute: imageRef.hueRotation(degrees)
 */
export function KonvaHueFilter(this: any, imageData: ImageData) {
  const hueShift = this.hueRotation() / 360;
  if (hueShift === 0) return;
  const px = imageData.data;
  for (let i = 0; i < px.length; i += 4) {
    const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
    const hn = ((h + hueShift) % 1 + 1) % 1;
    const [r, g, b] = hslToRgb(hn, s, l);
    px[i] = r; px[i + 1] = g; px[i + 2] = b;
  }
}

/**
 * Custom Konva filter: Exposure
 */
export function KonvaExposureFilter(this: any, imageData: ImageData) {
  const exposure = this.exposureValue?.() ?? 0;
  if (exposure === 0) return;
  const expMul = Math.pow(2, exposure);
  const px = imageData.data;
  for (let i = 0; i < px.length; i += 4) {
    px[i] = clamp(px[i] * expMul);
    px[i + 1] = clamp(px[i + 1] * expMul);
    px[i + 2] = clamp(px[i + 2] * expMul);
  }
}

/**
 * Custom Konva filter: Temperature
 */
export function KonvaTemperatureFilter(this: any, imageData: ImageData) {
  const temp = this.temperatureValue?.() ?? 0;
  if (temp === 0) return;
  const px = imageData.data;
  for (let i = 0; i < px.length; i += 4) {
    px[i] = clamp(px[i] + temp * 0.8);
    px[i + 2] = clamp(px[i + 2] - temp * 0.8);
  }
}

/**
 * Custom Konva filter: Vignette
 */
export function KonvaVignetteFilter(this: any, imageData: ImageData) {
  const strength = this.vignetteStrength?.() ?? 0;
  if (strength <= 0) return;
  const { width, height } = imageData;
  const cx = width / 2, cy = height / 2;
  const maxDist = Math.sqrt(cx * cx + cy * cy);
  const px = imageData.data;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const normalizedDist = dist / maxDist;
      const factor = 1 - normalizedDist * normalizedDist * strength;
      const f = Math.max(0, factor);
      px[idx] = clamp(px[idx] * f);
      px[idx + 1] = clamp(px[idx + 1] * f);
      px[idx + 2] = clamp(px[idx + 2] * f);
    }
  }
}

// Add custom attrs to Konva prototype for custom filters
// Called once at app startup
export function registerKonvaCustomFilters() {
  if (typeof window === 'undefined') return;
  // These are accessed via Konva node's attr() system
  // Registered using the prototype extension pattern
  try {
    // @ts-ignore
    const KonvaNode = window.Konva?.Node?.prototype;
    if (KonvaNode && !KonvaNode.hueRotation) {
      // @ts-ignore
      KonvaNode.hueRotation = function(val?: number) {
        if (val !== undefined) { this.attrs.hueRotation = val; return this; }
        return this.attrs.hueRotation ?? 0;
      };
      // @ts-ignore
      KonvaNode.exposureValue = function(val?: number) {
        if (val !== undefined) { this.attrs.exposureValue = val; return this; }
        return this.attrs.exposureValue ?? 0;
      };
      // @ts-ignore
      KonvaNode.temperatureValue = function(val?: number) {
        if (val !== undefined) { this.attrs.temperatureValue = val; return this; }
        return this.attrs.temperatureValue ?? 0;
      };
      // @ts-ignore
      KonvaNode.vignetteStrength = function(val?: number) {
        if (val !== undefined) { this.attrs.vignetteStrength = val; return this; }
        return this.attrs.vignetteStrength ?? 0;
      };
    }
  } catch (e) {
    // Registration failures are non-fatal
    console.warn('Could not register Konva custom filter attrs:', e);
  }
}

function sampleCurve(points: Array<{ x: number; y: number }>, value: number): number {
  const sorted = [...points].sort((a, b) => a.x - b.x);
  if (value <= sorted[0].x) return clamp(sorted[0].y);
  if (value >= sorted[sorted.length - 1].x) return clamp(sorted[sorted.length - 1].y);
  for (let i = 0; i < sorted.length - 1; i++) {
    const p1 = sorted[i];
    const p2 = sorted[i + 1];
    if (value >= p1.x && value <= p2.x) {
      const t = (value - p1.x) / Math.max(1, p2.x - p1.x);
      return clamp(p1.y + t * (p2.y - p1.y));
    }
  }
  return value;
}

/**
 * Full non-destructive Konva pipeline filter:
 * Runs all ImageFilters (exposure, vibrance, whites, blacks, levels, curves, presets, clarity, sharpness, grain, vignette)
 * on Konva's cached ImageData buffer!
 */
export function KonvaFullImageFilter(this: any, imageData: ImageData) {
  const f: ImageFilters | undefined = this.attrs?.vyraFilters;
  if (!f) return;

  const { width: w, height: h } = imageData;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return;

  ctx.putImageData(imageData, 0, 0);
  applyImageFilters(ctx, w, h, f);
  const out = ctx.getImageData(0, 0, w, h);
  imageData.data.set(out.data);
}

/**
 * Auto-correct tonal balance by analyzing luminance histogram of an image src.
 */
export async function computeAutoCorrectionFilters(src: string): Promise<Partial<ImageFilters>> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const w = Math.min(256, img.naturalWidth || 256);
      const h = Math.min(256, img.naturalHeight || 256);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve({});
      ctx.drawImage(img, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;
      let minL = 255, maxL = 0, sumL = 0, count = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 20) continue;
        const l = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
        if (l < minL) minL = l;
        if (l > maxL) maxL = l;
        sumL += l;
        count++;
      }
      if (count === 0) return resolve({});
      const avg = sumL / count;
      const brightness = Math.max(-0.25, Math.min(0.25, (128 - avg) / 400));
      const range = maxL - minL;
      const contrast = range < 200 ? Math.min(35, Math.round((210 - range) * 0.25)) : 8;
      resolve({
        brightness: Math.round(brightness * 100) / 100,
        contrast,
        vibrance: 14,
        clarity: 8,
        levels: {
          blackPoint: Math.max(0, Math.min(40, Math.round(minL * 0.7))),
          gamma: 1,
          whitePoint: Math.min(255, Math.max(215, Math.round(maxL + (255 - maxL) * 0.3))),
        },
      });
    };
    img.onerror = () => resolve({ contrast: 12, vibrance: 10 });
    img.src = src;
  });
}

// ─────────────────────────────────────────────
// Pixel-Level Painting, Retouching & Selection Helpers
// ─────────────────────────────────────────────

export interface StrokePoint {
  x: number;
  y: number;
  pressure?: number;
}

export async function paintRasterToolOnImage(
  src: string,
  width: number,
  height: number,
  tool: 'brush' | 'pencil' | 'eraser' | 'restore' | 'clone' | 'heal' | 'blur-tool' | 'sharpen-tool',
  points: StrokePoint[],
  opts: {
    size: number;
    hardness: number;
    opacity: number;
    color: string;
    cloneSource?: { x: number; y: number } | null;
    originalSrc?: string;
  }
): Promise<string> {
  const loadImg = (url: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Image load failed'));
      im.src = url;
    });

  const baseImg = await loadImg(src);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  ctx.drawImage(baseImg, 0, 0, width, height);

  if (points.length === 0) return canvas.toDataURL('image/png');

  if (tool === 'brush' || tool === 'pencil' || tool === 'eraser') {
    ctx.save();
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
    }
    ctx.lineCap = tool === 'pencil' ? 'butt' : 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = opts.color;
    ctx.globalAlpha = opts.opacity;

    if (tool === 'brush' && opts.hardness < 0.95) {
      ctx.shadowColor = opts.color;
      ctx.shadowBlur = Math.round((1 - opts.hardness) * opts.size * 0.6);
    }

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const pressure = pt.pressure ?? 1;
      const lw = Math.max(1, opts.size * (0.4 + 0.6 * pressure));
      ctx.lineWidth = lw;
      ctx.beginPath();
      if (i === 0) {
        ctx.arc(pt.x, pt.y, lw / 2, 0, Math.PI * 2);
        ctx.fillStyle = opts.color;
        ctx.fill();
      } else {
        ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
    }
    ctx.restore();
    return canvas.toDataURL('image/png');
  }

  if (tool === 'restore' && opts.originalSrc) {
    const origImg = await loadImg(opts.originalSrc);
    const origCanvas = document.createElement('canvas');
    origCanvas.width = width;
    origCanvas.height = height;
    const oCtx = origCanvas.getContext('2d');
    if (oCtx) {
      oCtx.drawImage(origImg, 0, 0, width, height);
      const pattern = ctx.createPattern(origCanvas, 'no-repeat');
      if (pattern) {
        ctx.save();
        ctx.globalAlpha = opts.opacity;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = opts.size;
        ctx.strokeStyle = pattern;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
        ctx.stroke();
        ctx.restore();
      }
    }
    return canvas.toDataURL('image/png');
  }

  if ((tool === 'clone' || tool === 'heal') && opts.cloneSource) {
    const snapshot = ctx.getImageData(0, 0, width, height);
    const sData = snapshot.data;
    const targetData = ctx.getImageData(0, 0, width, height);
    const tData = targetData.data;
    const r = Math.max(2, Math.round(opts.size / 2));
    const dx = Math.round(opts.cloneSource.x - points[0].x);
    const dy = Math.round(opts.cloneSource.y - points[0].y);

    for (const pt of points) {
      const cx = Math.round(pt.x);
      const cy = Math.round(pt.y);
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          const dist = Math.sqrt(ox * ox + oy * oy);
          if (dist > r) continue;
          const tx = cx + ox;
          const ty = cy + oy;
          const sx = tx + dx;
          const sy = ty + dy;
          if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;

          const falloff = opts.hardness >= 0.99 ? 1 : Math.max(0, 1 - Math.pow(dist / r, 2 * (0.3 + opts.hardness)));
          const alpha = opts.opacity * falloff * (tool === 'heal' ? 0.65 : 1);
          const ti = (ty * width + tx) * 4;
          const si = (sy * width + sx) * 4;

          for (let c = 0; c < 3; c++) {
            tData[ti + c] = clamp(tData[ti + c] * (1 - alpha) + sData[si + c] * alpha);
          }
          tData[ti + 3] = Math.max(tData[ti + 3], sData[si + 3]);
        }
      }
    }
    ctx.putImageData(targetData, 0, 0);
    return canvas.toDataURL('image/png');
  }

  if (tool === 'blur-tool' || tool === 'sharpen-tool') {
    const imgData = ctx.getImageData(0, 0, width, height);
    const px = imgData.data;
    const copy = new Uint8ClampedArray(px);
    const r = Math.max(3, Math.round(opts.size / 2));
    for (const pt of points) {
      const cx = Math.round(pt.x);
      const cy = Math.round(pt.y);
      for (let y = Math.max(1, cy - r); y < Math.min(height - 1, cy + r); y++) {
        for (let x = Math.max(1, cx - r); x < Math.min(width - 1, cx + r); x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
          const idx = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) {
            const avg =
              (copy[((y - 1) * width + x) * 4 + c] +
                copy[((y + 1) * width + x) * 4 + c] +
                copy[(y * width + x - 1) * 4 + c] +
                copy[(y * width + x + 1) * 4 + c]) / 4;
            if (tool === 'blur-tool') {
              px[idx + c] = clamp(px[idx + c] * (1 - opts.opacity * 0.5) + avg * (opts.opacity * 0.5));
            } else {
              const sharpened = copy[idx + c] + (copy[idx + c] - avg) * (0.8 * opts.opacity);
              px[idx + c] = clamp(sharpened);
            }
          }
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL('image/png');
  }

  return canvas.toDataURL('image/png');
}

export async function floodFillOnImage(
  src: string,
  width: number,
  height: number,
  startX: number,
  startY: number,
  fillHex: string,
  tolerance: number = 32,
  opacity: number = 1
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Image load failed'));
    im.src = src;
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0, width, height);

  const sx = Math.max(0, Math.min(width - 1, Math.round(startX)));
  const sy = Math.max(0, Math.min(height - 1, Math.round(startY)));
  const data = ctx.getImageData(0, 0, width, height);
  const px = data.data;
  const startIdx = (sy * width + sx) * 4;
  const sr = px[startIdx], sg = px[startIdx + 1], sb = px[startIdx + 2], sa = px[startIdx + 3];

  const [fr, fg, fb] = hexToRgb(fillHex);
  const visited = new Uint8Array(width * height);
  const stack: number[] = [sx, sy];

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    const pos = y * width + x;
    if (visited[pos]) continue;
    visited[pos] = 1;

    const idx = pos * 4;
    const dist = Math.abs(px[idx] - sr) + Math.abs(px[idx + 1] - sg) + Math.abs(px[idx + 2] - sb) + Math.abs(px[idx + 3] - sa);
    if (dist > tolerance * 3) continue;

    px[idx] = clamp(px[idx] * (1 - opacity) + fr * opacity);
    px[idx + 1] = clamp(px[idx + 1] * (1 - opacity) + fg * opacity);
    px[idx + 2] = clamp(px[idx + 2] * (1 - opacity) + fb * opacity);
    px[idx + 3] = Math.max(px[idx + 3], Math.round(255 * opacity));

    if (x > 0) stack.push(x - 1, y);
    if (x < width - 1) stack.push(x + 1, y);
    if (y > 0) stack.push(x, y - 1);
    if (y < height - 1) stack.push(x, y + 1);
  }

  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function gradientFillOnImage(
  src: string | null,
  width: number,
  height: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color1: string,
  color2: string,
  type: 'linear' | 'radial',
  opacity: number = 1
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src || '';

  if (src) {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Image load failed'));
      im.src = src;
    });
    ctx.drawImage(img, 0, 0, width, height);
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  const dist = Math.max(10, Math.hypot(x2 - x1, y2 - y1));
  const grad =
    type === 'radial'
      ? ctx.createRadialGradient(x1, y1, 0, x1, y1, dist)
      : ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, color1);
  grad.addColorStop(1, color2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
  return canvas.toDataURL('image/png');
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [139, 92, 246];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}


