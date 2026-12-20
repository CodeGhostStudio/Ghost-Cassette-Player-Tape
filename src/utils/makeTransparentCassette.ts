/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReelAlignment } from '../types/cassette';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Converts a studio-lit clear cassette PNG (which has an opaque light-gray
 * backdrop baked inside the clear plastic shell) into a genuinely see-through
 * transparent acrylic image while preserving molded edges, screws, magnetic
 * tape spools, and frosted white spinning hubs.
 */
export function buildTransparentCassetteUrl(
  src: string,
  alignment: ReelAlignment
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = Math.min(img.naturalWidth, 1400);
        const scale = targetW / img.naturalWidth;
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;
        const count = w * h;

        const lum = new Float32Array(count);
        for (let i = 0; i < count; i++) {
          const p = i * 4;
          lum[i] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
        }

        const lCx = (alignment.leftX / 100) * w;
        const lCy = (alignment.leftY / 100) * h;
        const lR = (alignment.leftRadius / 100) * w;
        const rCx = (alignment.rightX / 100) * w;
        const rCy = (alignment.rightY / 100) * h;
        const rR = (alignment.rightRadius / 100) * w;

        const out = new Uint8ClampedArray(d.length);

        for (let y = 0; y < h; y++) {
          const ym = y > 1 ? y - 2 : 0;
          const yp = y < h - 2 ? y + 2 : h - 1;
          const row = y * w;
          const rowM = ym * w;
          const rowP = yp * w;

          for (let x = 0; x < w; x++) {
            const idx = row + x;
            const p = idx * 4;
            const origA = d[p + 3] / 255;

            if (origA < 0.02) {
              out[p + 3] = 0;
              continue;
            }

            const r = d[p] / 255;
            const g = d[p + 1] / 255;
            const b = d[p + 2] / 255;
            const l = lum[idx];
            const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
            const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
            const sat = maxC - minC;
            const warmth = r - b;

            const xm = x > 1 ? x - 2 : 0;
            const xp = x < w - 2 ? x + 2 : w - 1;
            const gx = Math.abs(lum[row + xp] - lum[row + xm]);
            const gy = Math.abs(lum[rowP + x] - lum[rowM + x]);
            const edge = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 1.4);

            const inLeftHub = Math.hypot(x - lCx, y - lCy) <= lR + 1.5;
            const inRightHub = Math.hypot(x - rCx, y - rCy) <= rR + 1.5;
            const inHub = inLeftHub || inRightHub;

            if (inHub) {
              // Frosted translucent white hub with preserved tooth/groove shading
              const hubAlpha = clamp((0.36 + edge * 0.45 + (l > 0.72 ? 0.14 : 0)) * origA, 0, 0.78);
              out[p] = clamp(d[p] * 1.12, 0, 255);
              out[p + 1] = clamp(d[p + 1] * 1.12, 0, 255);
              out[p + 2] = clamp(d[p + 2] * 1.14, 0, 255);
              out[p + 3] = Math.round(hubAlpha * 255);
              continue;
            }

            // Detect dark magnetic tape / shadows / metallic warm screws
            const darkWeight = smoothstep(0.56, 0.24, l);
            const warmWeight = smoothstep(0.035, 0.11, warmth) * smoothstep(0.88, 0.35, l);
            const solidWeight = clamp(Math.max(darkWeight, warmWeight, sat * 3.0), 0, 1);

            if (solidWeight > 0.08) {
              // Lift very dark tape slightly so wound layers remain visible on black,
              // while keeping the whole tape visibly translucent.
              const boost = 1 + darkWeight * 0.55;
              const solidAlpha = (0.14 + solidWeight * 0.54 + edge * 0.24) * origA;
              const shellAlpha = (0.04 + smoothstep(0.035, 0.24, edge) * 0.58) * origA;
              const alpha = clamp(Math.max(solidAlpha, shellAlpha), 0, 0.78);

              out[p] = clamp(d[p] * boost, 0, 255);
              out[p + 1] = clamp(d[p + 1] * boost, 0, 255);
              out[p + 2] = clamp(d[p + 2] * boost, 0, 255);
              out[p + 3] = Math.round(alpha * 255);
            } else {
              // Clear acrylic shell interior: strip flat opaque gray so it is see-through,
              // keeping molded plastic ribs, bevels, and highlights as crisp translucent glass.
              const edgeGlow = smoothstep(0.032, 0.22, edge);
              const specGlow = smoothstep(0.83, 0.94, l);
              const glassAlpha = clamp((0.035 + edgeGlow * 0.58 + specGlow * 0.22) * origA, 0, 0.72);

              out[p] = Math.round(218 + edgeGlow * 32 + specGlow * 5);
              out[p + 1] = Math.round(224 + edgeGlow * 28 + specGlow * 3);
              out[p + 2] = Math.round(234 + edgeGlow * 21);
              out[p + 3] = Math.round(glassAlpha * 255);
            }
          }
        }

        const outData = new ImageData(out, w, h);
        ctx.putImageData(outData, 0, 0);

        canvas.toBlob((blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(src);
          }
        }, 'image/png');
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}
