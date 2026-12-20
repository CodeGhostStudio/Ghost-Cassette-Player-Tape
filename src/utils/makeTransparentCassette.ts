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

export interface TransparentCassetteLayers {
  baseUrl: string;
  edgeUrl: string;
  shellMaskUrl: string;
}

/**
 * Splits a studio-lit clear cassette PNG into:
 * - baseUrl: genuinely see-through acrylic shell with preserved tape, screws, and frosted hubs
 * - edgeUrl: isolated molded plastic edge/rib highlights so thickness and tint scale smoothly at 60fps
 * - shellMaskUrl: clean silhouette mask of the cassette body (holes stay transparent)
 */
export function buildTransparentCassetteLayers(
  src: string,
  alignment: ReelAlignment
): Promise<TransparentCassetteLayers> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = Math.min(img.naturalWidth, 1400);
        const scale = targetW / img.naturalWidth;
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!srcCtx) {
          resolve({ baseUrl: src, edgeUrl: src, shellMaskUrl: src });
          return;
        }

        srcCtx.drawImage(img, 0, 0, w, h);
        const imageData = srcCtx.getImageData(0, 0, w, h);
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

        const baseOut = new Uint8ClampedArray(d.length);
        const edgeOut = new Uint8ClampedArray(d.length);
        const maskOut = new Uint8ClampedArray(d.length);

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
            const edge = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 1.45);

            maskOut[p] = 255;
            maskOut[p + 1] = 255;
            maskOut[p + 2] = 255;
            maskOut[p + 3] = Math.round(origA * 255);

            const inLeftHub = Math.hypot(x - lCx, y - lCy) <= lR + 1.5;
            const inRightHub = Math.hypot(x - rCx, y - rCy) <= rR + 1.5;
            const inHub = inLeftHub || inRightHub;

            if (inHub) {
              const hubAlpha = clamp((0.36 + edge * 0.45 + (l > 0.72 ? 0.14 : 0)) * origA, 0, 0.8);
              baseOut[p] = clamp(d[p] * 1.12, 0, 255);
              baseOut[p + 1] = clamp(d[p + 1] * 1.12, 0, 255);
              baseOut[p + 2] = clamp(d[p + 2] * 1.14, 0, 255);
              baseOut[p + 3] = Math.round(hubAlpha * 255);

              const hubEdge = clamp((smoothstep(0.04, 0.24, edge) * 0.75 + smoothstep(0.76, 0.92, l) * 0.35) * origA, 0, 0.95);
              edgeOut[p] = 255;
              edgeOut[p + 1] = 255;
              edgeOut[p + 2] = 255;
              edgeOut[p + 3] = Math.round(hubEdge * 255);
              continue;
            }

            const darkWeight = smoothstep(0.56, 0.24, l);
            const warmWeight = smoothstep(0.035, 0.11, warmth) * smoothstep(0.88, 0.35, l);
            const solidWeight = clamp(Math.max(darkWeight, warmWeight, sat * 3.0), 0, 1);

            const edgeGlow = smoothstep(0.03, 0.21, edge);
            const specGlow = smoothstep(0.82, 0.94, l);
            const shellEdgeAlpha = clamp((edgeGlow * 0.78 + specGlow * 0.42 + 0.03) * origA, 0, 0.95);

            edgeOut[p] = 255;
            edgeOut[p + 1] = 255;
            edgeOut[p + 2] = 255;
            edgeOut[p + 3] = Math.round(shellEdgeAlpha * 255);

            if (solidWeight > 0.08) {
              const boost = 1 + darkWeight * 0.52;
              const solidAlpha = (0.16 + solidWeight * 0.54 + edge * 0.22) * origA;
              const shellAlpha = (0.04 + edgeGlow * 0.58) * origA;
              const alpha = clamp(Math.max(solidAlpha, shellAlpha), 0, 0.8);

              baseOut[p] = clamp(d[p] * boost, 0, 255);
              baseOut[p + 1] = clamp(d[p + 1] * boost, 0, 255);
              baseOut[p + 2] = clamp(d[p + 2] * boost, 0, 255);
              baseOut[p + 3] = Math.round(alpha * 255);
            } else {
              const glassAlpha = clamp((0.035 + edgeGlow * 0.58 + specGlow * 0.22) * origA, 0, 0.72);
              baseOut[p] = Math.round(218 + edgeGlow * 32 + specGlow * 5);
              baseOut[p + 1] = Math.round(224 + edgeGlow * 28 + specGlow * 3);
              baseOut[p + 2] = Math.round(234 + edgeGlow * 21);
              baseOut[p + 3] = Math.round(glassAlpha * 255);
            }
          }
        }

        const toBlobUrl = (arr: Uint8ClampedArray<ArrayBuffer>): Promise<string> =>
          new Promise((res) => {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const cx = c.getContext('2d');
            if (!cx) {
              res(src);
              return;
            }
            cx.putImageData(new ImageData(arr, w, h), 0, 0);
            c.toBlob((blob) => res(blob ? URL.createObjectURL(blob) : src), 'image/png');
          });

        Promise.all([toBlobUrl(baseOut), toBlobUrl(edgeOut), toBlobUrl(maskOut)])
          .then(([baseUrl, edgeUrl, shellMaskUrl]) => resolve({ baseUrl, edgeUrl, shellMaskUrl }))
          .catch(reject);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => resolve({ baseUrl: src, edgeUrl: src, shellMaskUrl: src });
    img.src = src;
  });
}
