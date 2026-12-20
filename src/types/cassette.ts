/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ReelAlignment {
  leftX: number;
  leftY: number;
  leftRadius: number;
  rightX: number;
  rightY: number;
  rightRadius: number;
}

// Measured directly from /public/assets/aistudio/1797784797379_e482429e.png (2496x1664, 3:2)
// x and y are percentages of image width/height; radius is in container-query width units (cqw).
export const DEFAULT_REEL_ALIGNMENT: ReelAlignment = {
  leftX: 32.06,
  leftY: 47.28,
  leftRadius: 9.35,
  rightX: 67.9,
  rightY: 47.27,
  rightRadius: 9.35,
};

export interface CassettePreset {
  id: string;
  name: string;
  imageUrl: string;
  filter: string;
}

export const CASSETTE_PRESETS: CassettePreset[] = [
  {
    id: 'clear',
    name: 'Clear Shell',
    imageUrl: '/assets/aistudio/1797784797379_e482429e.png',
    filter: 'none',
  },
  {
    id: 'smoked',
    name: 'Smoked Shell',
    imageUrl: '/assets/aistudio/1797784797379_e482429e.png',
    filter: 'brightness(0.76) contrast(1.16) saturate(0.85)',
  },
  {
    id: 'amber',
    name: 'Warm Amber',
    imageUrl: '/assets/aistudio/1797784797379_e482429e.png',
    filter: 'sepia(0.42) saturate(1.35) brightness(0.95) contrast(1.06)',
  },
  {
    id: 'graphite',
    name: 'Monochrome',
    imageUrl: '/assets/aistudio/1797784797379_e482429e.png',
    filter: 'grayscale(1) contrast(1.12) brightness(0.92)',
  },
];
