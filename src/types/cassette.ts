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

// Measured from /public/assets/aistudio/1797784797379_e482429e.png (2496x1664, 3:2)
// x and y are percentages of image width/height; radius is in container-query width units (cqw).
export const DEFAULT_REEL_ALIGNMENT: ReelAlignment = {
  leftX: 32.06,
  leftY: 47.28,
  leftRadius: 9.35,
  rightX: 67.9,
  rightY: 47.27,
  rightRadius: 9.35,
};

export type SpinDirection = 'ccw' | 'cw';

export interface CassetteSettings {
  thickness: number;
  transparency: number;
  edgeGlow: number;
  scale: number;
  tilt: number;
  brightness: number;
  contrast: number;
  saturation: number;
  shellColor: string;
  bgColor: string;
  isSpinning: boolean;
  spinSpeed: number;
  spinDirection: SpinDirection;
  showGuides: boolean;
  alignment: ReelAlignment;
}

export const DEFAULT_SETTINGS: CassetteSettings = {
  thickness: 48,
  transparency: 18,
  edgeGlow: 38,
  scale: 100,
  tilt: 0,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  shellColor: '#e8eef7',
  bgColor: '#000000',
  isSpinning: true,
  spinSpeed: 1,
  spinDirection: 'ccw',
  showGuides: false,
  alignment: DEFAULT_REEL_ALIGNMENT,
};

export interface ColorSwatch {
  label: string;
  value: string;
}

export const SHELL_SWATCHES: ColorSwatch[] = [
  { label: 'Clear', value: '#e8eef7' },
  { label: 'Ice', value: '#67e8f9' },
  { label: 'Amber', value: '#fbbf24' },
  { label: 'Rose', value: '#fb7185' },
  { label: 'Mint', value: '#6ee7b7' },
  { label: 'Violet', value: '#a78bfa' },
];

export const BG_SWATCHES: ColorSwatch[] = [
  { label: 'Black', value: '#000000' },
  { label: 'Charcoal', value: '#141418' },
  { label: 'Navy', value: '#0f172a' },
  { label: 'Cream', value: '#f4f2ee' },
];
