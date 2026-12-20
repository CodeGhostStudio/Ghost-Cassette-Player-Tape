/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { X, RotateCcw, Crosshair, ImagePlus } from 'lucide-react';
import {
  ReelAlignment,
  DEFAULT_REEL_ALIGNMENT,
  CassettePreset,
  CASSETTE_PRESETS,
} from '../types/cassette';

interface AlignmentPanelProps {
  alignment: ReelAlignment;
  onChange: (alignment: ReelAlignment) => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  currentPresetId: string;
  onSelectPreset: (preset: CassettePreset) => void;
  onUploadArtwork: (file: File) => void;
  onClose: () => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <label htmlFor={id} className="text-muted-foreground">
        {label}
      </label>
      <span className="font-mono tabular-nums text-foreground">
        {value.toFixed(2)}
        {unit}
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
      className="deck-slider w-full"
    />
  </div>
);

export const AlignmentPanel: React.FC<AlignmentPanelProps> = ({
  alignment,
  onChange,
  showGuides,
  onToggleGuides,
  currentPresetId,
  onSelectPreset,
  onUploadArtwork,
  onClose,
}) => {
  const artInputRef = useRef<HTMLInputElement>(null);

  const updateField = (key: keyof ReelAlignment, value: number) => {
    onChange({ ...alignment, [key]: value });
  };

  return (
    <aside
      aria-label="Studio Tools"
      className="fixed inset-x-0 bottom-0 z-40 max-h-[76dvh] w-full overflow-y-auto border-t border-border bg-card text-foreground shadow-2xl sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:max-h-none sm:w-80 sm:border-l sm:border-t-0"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight">Studio Tools</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Studio Tools"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="divide-y divide-border px-4 pb-6">
        <div className="space-y-3 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-foreground">Hub alignment guides</span>
            <button
              type="button"
              onClick={onToggleGuides}
              aria-pressed={showGuides}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
                showGuides
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-muted text-foreground hover:bg-border'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{showGuides ? 'Visible' : 'Hidden'}</span>
            </button>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            Adjust the circular clip coordinates to center the rotating hubs on any cassette image.
          </p>
        </div>

        <div className="space-y-3 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-400">
            Left Hub
          </h3>
          <SliderRow
            id="left-x"
            label="X position"
            value={alignment.leftX}
            unit="%"
            min={5}
            max={50}
            step={0.05}
            onChange={(v) => updateField('leftX', v)}
          />
          <SliderRow
            id="left-y"
            label="Y position"
            value={alignment.leftY}
            unit="%"
            min={15}
            max={85}
            step={0.05}
            onChange={(v) => updateField('leftY', v)}
          />
          <SliderRow
            id="left-radius"
            label="Radius"
            value={alignment.leftRadius}
            unit="%"
            min={4}
            max={18}
            step={0.05}
            onChange={(v) => updateField('leftRadius', v)}
          />
        </div>

        <div className="space-y-3 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-400">
            Right Hub
          </h3>
          <SliderRow
            id="right-x"
            label="X position"
            value={alignment.rightX}
            unit="%"
            min={50}
            max={95}
            step={0.05}
            onChange={(v) => updateField('rightX', v)}
          />
          <SliderRow
            id="right-y"
            label="Y position"
            value={alignment.rightY}
            unit="%"
            min={15}
            max={85}
            step={0.05}
            onChange={(v) => updateField('rightY', v)}
          />
          <SliderRow
            id="right-radius"
            label="Radius"
            value={alignment.rightRadius}
            unit="%"
            min={4}
            max={18}
            step={0.05}
            onChange={(v) => updateField('rightRadius', v)}
          />
        </div>

        <div className="space-y-3 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Shell Finish
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {CASSETTE_PRESETS.map((preset) => {
              const active = preset.id === currentPresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`h-10 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-primary bg-primary/15 text-foreground'
                      : 'border-border bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-4">
          <button
            type="button"
            onClick={() => artInputRef.current?.click()}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-border bg-muted text-xs font-medium text-foreground transition-colors hover:bg-border"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Upload cassette image</span>
          </button>
          <input
            ref={artInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadArtwork(file);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={() => onChange(DEFAULT_REEL_ALIGNMENT)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-border text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset alignment</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
