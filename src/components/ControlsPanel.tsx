/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import {
  CassetteSettings,
  ReelAlignment,
  SHELL_SWATCHES,
  BG_SWATCHES,
  DEFAULT_REEL_ALIGNMENT,
} from '../types/cassette';

interface ControlsPanelProps {
  settings: CassetteSettings;
  onChange: <K extends keyof CassetteSettings>(key: K, value: CassetteSettings[K]) => void;
  onAlignmentChange: (key: keyof ReelAlignment, value: number) => void;
  onResetAlignment: () => void;
  onUploadImage: (file: File) => void;
  onResetImage: () => void;
  hasCustomImage: boolean;
  onResetAll: () => void;
  onClose: () => void;
}

interface KnobRowProps {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

const KnobRow: React.FC<KnobRowProps> = ({
  id,
  label,
  value,
  displayValue,
  min,
  max,
  step,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
      <label htmlFor={id} className="truncate font-medium text-panel-text">
        {label}
      </label>
      <span className="shrink-0 font-mono tabular-nums text-panel-subtle">
        {displayValue}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="knob-slider w-full"
    />
  </div>
);

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  settings,
  onChange,
  onAlignmentChange,
  onResetAlignment,
  onUploadImage,
  onResetImage,
  hasCustomImage,
  onResetAll,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [alignmentOpen, setAlignmentOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyConfig = async () => {
    const duration = (6.9 / Math.max(0.1, settings.spinSpeed)).toFixed(2);
    const direction = settings.spinDirection === 'ccw' ? 'normal' : 'reverse';
    const cssText = [
      `/* Transparent Cassette Settings */`,
      `opacity: ${(1 - settings.transparency / 100).toFixed(2)};`,
      `transform: scale(${(settings.scale / 100).toFixed(2)}) rotate(${settings.tilt}deg);`,
      `filter: brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%);`,
      `animation-duration: ${duration}s;`,
      `animation-direction: ${direction};`,
      `/* shellColor: ${settings.shellColor} | background: ${settings.bgColor} | thickness: ${settings.thickness}% | edgeGlow: ${settings.edgeGlow}% */`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(cssText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const { alignment } = settings;

  return (
    <aside
      id="cassette-controls-panel"
      aria-label="Cassette controls"
      className="panel-scroll flex h-full w-[176px] shrink-0 flex-col overflow-y-auto border-l border-panel-border bg-panel text-panel-text sm:w-[272px] lg:w-[296px]"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-panel-border bg-panel px-3 py-2.5 sm:px-4 sm:py-3">
        <span className="text-xs font-semibold tracking-tight sm:text-sm">Controls</span>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[36px] px-1.5 text-xs font-medium text-panel-subtle transition-colors hover:text-panel-text"
        >
          Close
        </button>
      </div>

      <div className="flex-1 divide-y divide-panel-border px-3 sm:px-4">
        <section className="space-y-3 py-3.5 sm:py-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-panel-subtle">
            Motion
          </h2>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onChange('isSpinning', !settings.isSpinning)}
              aria-pressed={settings.isSpinning}
              className={`min-h-[38px] rounded-md border px-2 text-[11px] font-medium transition-colors sm:text-xs ${
                settings.isSpinning
                  ? 'border-accent bg-accent/15 text-panel-text'
                  : 'border-panel-border bg-panel-muted text-panel-subtle hover:text-panel-text'
              }`}
            >
              {settings.isSpinning ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              onClick={() =>
                onChange('spinDirection', settings.spinDirection === 'ccw' ? 'cw' : 'ccw')
              }
              className="min-h-[38px] rounded-md border border-panel-border bg-panel-muted px-2 text-[11px] font-medium text-panel-text transition-colors hover:border-panel-subtle sm:text-xs"
            >
              {settings.spinDirection === 'ccw' ? 'Left (CCW)' : 'Right (CW)'}
            </button>
          </div>

          <KnobRow
            id="speed-slider"
            label="Reel speed"
            value={settings.spinSpeed}
            displayValue={`${settings.spinSpeed.toFixed(1)}x`}
            min={0.2}
            max={3}
            step={0.1}
            onChange={(v) => onChange('spinSpeed', v)}
          />
        </section>

        <section className="space-y-3 py-3.5 sm:py-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-panel-subtle">
            Material
          </h2>

          <KnobRow
            id="thickness-slider"
            label="Thickness"
            value={settings.thickness}
            displayValue={`${settings.thickness}%`}
            min={0}
            max={100}
            step={1}
            onChange={(v) => onChange('thickness', v)}
          />

          <KnobRow
            id="transparency-slider"
            label="Transparency"
            value={settings.transparency}
            displayValue={`${settings.transparency}%`}
            min={0}
            max={95}
            step={1}
            onChange={(v) => onChange('transparency', v)}
          />

          <KnobRow
            id="edge-glow-slider"
            label="Rim light"
            value={settings.edgeGlow}
            displayValue={`${settings.edgeGlow}%`}
            min={0}
            max={100}
            step={1}
            onChange={(v) => onChange('edgeGlow', v)}
          />
        </section>

        <section className="space-y-3.5 py-3.5 sm:py-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-panel-subtle">
            Colors
          </h2>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <label htmlFor="shell-color-picker" className="font-medium text-panel-text">
                Shell
              </label>
              <span className="font-mono text-[10px] uppercase text-panel-subtle sm:text-[11px]">
                {settings.shellColor}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {SHELL_SWATCHES.map((s) => {
                const active = settings.shellColor.toLowerCase() === s.value.toLowerCase();
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => onChange('shellColor', s.value)}
                    aria-label={`Shell color ${s.label}`}
                    aria-pressed={active}
                    className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 sm:h-7 sm:w-7 ${
                      active ? 'border-white ring-2 ring-accent' : 'border-panel-border'
                    }`}
                    style={{ backgroundColor: s.value }}
                  />
                );
              })}
              <input
                id="shell-color-picker"
                type="color"
                value={settings.shellColor}
                onChange={(e) => onChange('shellColor', e.target.value)}
                aria-label="Custom shell color"
                className="color-input h-6 w-6 rounded-full sm:h-7 sm:w-7"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <label htmlFor="bg-color-picker" className="font-medium text-panel-text">
                Background
              </label>
              <span className="font-mono text-[10px] uppercase text-panel-subtle sm:text-[11px]">
                {settings.bgColor}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {BG_SWATCHES.map((s) => {
                const active = settings.bgColor.toLowerCase() === s.value.toLowerCase();
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => onChange('bgColor', s.value)}
                    aria-label={`Background color ${s.label}`}
                    aria-pressed={active}
                    className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 sm:h-7 sm:w-7 ${
                      active ? 'border-white ring-2 ring-accent' : 'border-panel-border'
                    }`}
                    style={{ backgroundColor: s.value }}
                  />
                );
              })}
              <input
                id="bg-color-picker"
                type="color"
                value={settings.bgColor}
                onChange={(e) => onChange('bgColor', e.target.value)}
                aria-label="Custom background color"
                className="color-input h-6 w-6 rounded-full sm:h-7 sm:w-7"
              />
            </div>
          </div>
        </section>

        <section className="space-y-3 py-3.5 sm:py-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-panel-subtle">
            Image Edits
          </h2>

          <KnobRow
            id="brightness-slider"
            label="Brightness"
            value={settings.brightness}
            displayValue={`${settings.brightness}%`}
            min={50}
            max={160}
            step={1}
            onChange={(v) => onChange('brightness', v)}
          />

          <KnobRow
            id="contrast-slider"
            label="Contrast"
            value={settings.contrast}
            displayValue={`${settings.contrast}%`}
            min={60}
            max={180}
            step={1}
            onChange={(v) => onChange('contrast', v)}
          />

          <KnobRow
            id="saturation-slider"
            label="Saturation"
            value={settings.saturation}
            displayValue={`${settings.saturation}%`}
            min={0}
            max={200}
            step={1}
            onChange={(v) => onChange('saturation', v)}
          />

          <KnobRow
            id="scale-slider"
            label="Size"
            value={settings.scale}
            displayValue={`${settings.scale}%`}
            min={40}
            max={100}
            step={1}
            onChange={(v) => onChange('scale', v)}
          />

          <KnobRow
            id="tilt-slider"
            label="Tilt"
            value={settings.tilt}
            displayValue={`${settings.tilt}deg`}
            min={-15}
            max={15}
            step={1}
            onChange={(v) => onChange('tilt', v)}
          />
        </section>

        <section className="space-y-2.5 py-3.5 sm:py-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-wider text-panel-subtle">
            Artwork
          </h2>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[38px] w-full rounded-md border border-panel-border bg-panel-muted px-2.5 text-[11px] font-medium text-panel-text transition-colors hover:border-panel-subtle sm:text-xs"
            >
              Upload cassette image
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadImage(file);
                  e.target.value = '';
                }
              }}
            />

            {hasCustomImage && (
              <button
                type="button"
                onClick={onResetImage}
                className="min-h-[34px] w-full rounded-md border border-panel-border px-2.5 text-[11px] font-medium text-panel-subtle transition-colors hover:text-panel-text"
              >
                Use default cassette
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAlignmentOpen((o) => !o)}
            aria-expanded={alignmentOpen}
            className="flex min-h-[34px] w-full items-center justify-between pt-1 text-[11px] font-medium text-panel-subtle transition-colors hover:text-panel-text sm:text-xs"
          >
            <span>Hub alignment</span>
            <span>{alignmentOpen ? 'Hide' : 'Show'}</span>
          </button>

          {alignmentOpen && (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => onChange('showGuides', !settings.showGuides)}
                aria-pressed={settings.showGuides}
                className={`min-h-[34px] w-full rounded-md border px-2 text-[11px] font-medium transition-colors ${
                  settings.showGuides
                    ? 'border-accent bg-accent/15 text-panel-text'
                    : 'border-panel-border bg-panel-muted text-panel-subtle hover:text-panel-text'
                }`}
              >
                {settings.showGuides ? 'Hide guide rings' : 'Show guide rings'}
              </button>

              <KnobRow
                id="lx-slider"
                label="Left X"
                value={alignment.leftX}
                displayValue={`${alignment.leftX.toFixed(1)}%`}
                min={5}
                max={50}
                step={0.1}
                onChange={(v) => onAlignmentChange('leftX', v)}
              />
              <KnobRow
                id="ly-slider"
                label="Left Y"
                value={alignment.leftY}
                displayValue={`${alignment.leftY.toFixed(1)}%`}
                min={15}
                max={85}
                step={0.1}
                onChange={(v) => onAlignmentChange('leftY', v)}
              />
              <KnobRow
                id="lr-slider"
                label="Left radius"
                value={alignment.leftRadius}
                displayValue={`${alignment.leftRadius.toFixed(1)}%`}
                min={4}
                max={18}
                step={0.1}
                onChange={(v) => onAlignmentChange('leftRadius', v)}
              />
              <KnobRow
                id="rx-slider"
                label="Right X"
                value={alignment.rightX}
                displayValue={`${alignment.rightX.toFixed(1)}%`}
                min={50}
                max={95}
                step={0.1}
                onChange={(v) => onAlignmentChange('rightX', v)}
              />
              <KnobRow
                id="ry-slider"
                label="Right Y"
                value={alignment.rightY}
                displayValue={`${alignment.rightY.toFixed(1)}%`}
                min={15}
                max={85}
                step={0.1}
                onChange={(v) => onAlignmentChange('rightY', v)}
              />
              <KnobRow
                id="rr-slider"
                label="Right radius"
                value={alignment.rightRadius}
                displayValue={`${alignment.rightRadius.toFixed(1)}%`}
                min={4}
                max={18}
                step={0.1}
                onChange={(v) => onAlignmentChange('rightRadius', v)}
              />

              <button
                type="button"
                onClick={onResetAlignment}
                disabled={
                  alignment.leftX === DEFAULT_REEL_ALIGNMENT.leftX &&
                  alignment.leftY === DEFAULT_REEL_ALIGNMENT.leftY &&
                  alignment.leftRadius === DEFAULT_REEL_ALIGNMENT.leftRadius &&
                  alignment.rightX === DEFAULT_REEL_ALIGNMENT.rightX &&
                  alignment.rightY === DEFAULT_REEL_ALIGNMENT.rightY &&
                  alignment.rightRadius === DEFAULT_REEL_ALIGNMENT.rightRadius
                }
                className="min-h-[34px] w-full rounded-md border border-panel-border px-2 text-[11px] font-medium text-panel-subtle transition-colors hover:text-panel-text disabled:opacity-40"
              >
                Reset alignment
              </button>
            </div>
          )}
        </section>
      </div>

      <div className="sticky bottom-0 flex flex-col gap-1.5 border-t border-panel-border bg-panel p-3 sm:flex-row sm:px-4">
        <button
          type="button"
          onClick={handleCopyConfig}
          className="min-h-[38px] flex-1 rounded-md border border-panel-border bg-panel-muted px-2 text-[11px] font-medium text-panel-text transition-colors hover:border-panel-subtle sm:text-xs"
        >
          {copied ? 'Copied CSS' : 'Copy CSS'}
        </button>
        <button
          type="button"
          onClick={onResetAll}
          className="min-h-[38px] rounded-md border border-panel-border px-3 text-[11px] font-medium text-panel-subtle transition-colors hover:text-panel-text sm:text-xs"
        >
          Reset
        </button>
      </div>
    </aside>
  );
};
