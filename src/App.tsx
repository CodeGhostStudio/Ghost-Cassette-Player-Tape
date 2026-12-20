/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  CassetteSettings,
  DEFAULT_REEL_ALIGNMENT,
  DEFAULT_SETTINGS,
  ReelAlignment,
} from './types/cassette';
import {
  buildTransparentCassetteLayers,
  TransparentCassetteLayers,
} from './utils/makeTransparentCassette';
import { ControlsPanel } from './components/ControlsPanel';

const CASSETTE_IMAGE_URL = '/assets/aistudio/1797784797379_e482429e.png';

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 155;
}

export default function App() {
  const [sourceUrl, setSourceUrl] = useState<string>(CASSETTE_IMAGE_URL);
  const [hasCustomImage, setHasCustomImage] = useState(false);
  const customUploadUrlRef = useRef<string | null>(null);

  const [layers, setLayers] = useState<TransparentCassetteLayers | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [settings, setSettings] = useState<CassetteSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    buildTransparentCassetteLayers(sourceUrl, DEFAULT_REEL_ALIGNMENT)
      .then((result) => {
        if (!active) {
          Object.values(result).forEach((u) => {
            if (u.startsWith('blob:')) URL.revokeObjectURL(u);
          });
          return;
        }
        Object.values(result).forEach((u) => {
          if (u.startsWith('blob:')) createdUrls.push(u);
        });
        setLayers(result);
      })
      .catch(() => {
        if (active) {
          setLayers({
            baseUrl: sourceUrl,
            edgeUrl: sourceUrl,
            shellMaskUrl: sourceUrl,
          });
        }
      });

    return () => {
      active = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (customUploadUrlRef.current) {
        URL.revokeObjectURL(customUploadUrlRef.current);
      }
    };
  }, []);

  const updateSetting = <K extends keyof CassetteSettings>(
    key: K,
    value: CassetteSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const updateAlignment = (key: keyof ReelAlignment, value: number) => {
    setSettings((prev) => ({
      ...prev,
      alignment: { ...prev.alignment, [key]: value },
    }));
  };

  const handleResetAlignment = () => {
    setSettings((prev) => ({ ...prev, alignment: DEFAULT_REEL_ALIGNMENT }));
  };

  const handleUploadImage = (file: File) => {
    if (customUploadUrlRef.current) {
      URL.revokeObjectURL(customUploadUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customUploadUrlRef.current = url;
    setSourceUrl(url);
    setHasCustomImage(true);
  };

  const handleResetImage = () => {
    if (customUploadUrlRef.current) {
      URL.revokeObjectURL(customUploadUrlRef.current);
      customUploadUrlRef.current = null;
    }
    setSourceUrl(CASSETTE_IMAGE_URL);
    setHasCustomImage(false);
  };

  const handleResetAll = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const { alignment } = settings;
  const { leftX, leftY, leftRadius, rightX, rightY, rightRadius } = alignment;
  const leftCutout = Math.max(0.1, leftRadius - 0.08);
  const rightCutout = Math.max(0.1, rightRadius - 0.08);

  const baseMaskImage =
    `radial-gradient(circle ${leftCutout}cqw at ${leftX}% ${leftY}%, transparent 0%, transparent 96%, #000 100%), ` +
    `radial-gradient(circle ${rightCutout}cqw at ${rightX}% ${rightY}%, transparent 0%, transparent 96%, #000 100%)`;

  const hubCutoutStyle: React.CSSProperties = {
    WebkitMaskImage: baseMaskImage,
    maskImage: baseMaskImage,
    WebkitMaskComposite: 'source-in',
    maskComposite: 'intersect',
  };

  const spinDuration = `${(6.9 / Math.max(0.1, settings.spinSpeed)).toFixed(2)}s`;
  const spinDirection = settings.spinDirection === 'ccw' ? 'normal' : 'reverse';
  const playState = settings.isSpinning ? 'running' : 'paused';

  const leftReelStyle: React.CSSProperties = {
    clipPath: `circle(${leftRadius}cqw at ${leftX}% ${leftY}%)`,
    transformOrigin: `${leftX}% ${leftY}%`,
    animationDuration: spinDuration,
    animationDirection: spinDirection,
    animationPlayState: playState,
  };

  const rightReelStyle: React.CSSProperties = {
    clipPath: `circle(${rightRadius}cqw at ${rightX}% ${rightY}%)`,
    transformOrigin: `${rightX}% ${rightY}%`,
    animationDuration: spinDuration,
    animationDirection: spinDirection,
    animationPlayState: playState,
  };

  const thicknessRatio = settings.thickness / 100;
  const glowRatio = settings.edgeGlow / 100;
  const cassetteOpacity = Math.max(0.05, Math.min(1, 1 - settings.transparency / 100));
  const isClearDefault =
    settings.shellColor.toLowerCase() === DEFAULT_SETTINGS.shellColor.toLowerCase();

  const bodyTintOpacity = isClearDefault
    ? 0.03 + thicknessRatio * 0.14
    : 0.16 + thicknessRatio * 0.28;
  const edgeTintOpacity = Math.min(1, 0.1 + thicknessRatio * 0.9);
  const rimBlur = (0.35 + glowRatio * 3.2).toFixed(2);
  const rimShadow =
    glowRatio > 0.04 ? `drop-shadow(0 0 ${rimBlur}px ${settings.shellColor})` : 'none';
  const imageAdjustFilter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%)`;
  const lightBg = isLightHex(settings.bgColor);

  const shellFillStyle: React.CSSProperties = layers
    ? {
        backgroundColor: settings.shellColor,
        opacity: bodyTintOpacity,
        WebkitMaskImage: `url(${layers.shellMaskUrl})`,
        maskImage: `url(${layers.shellMaskUrl})`,
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
      }
    : {};

  const edgeMaskStyle: React.CSSProperties = layers
    ? {
        backgroundColor: settings.shellColor,
        opacity: edgeTintOpacity,
        WebkitMaskImage: `url(${layers.edgeUrl})`,
        maskImage: `url(${layers.edgeUrl})`,
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
      }
    : {};

  return (
    <main
      className="flex h-[100dvh] w-full flex-row overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: settings.bgColor }}
    >
      <section
        aria-label="Cassette stage"
        className="relative flex h-full flex-1 min-w-0 items-center justify-center overflow-hidden p-2.5 sm:p-6"
        style={{ containerType: 'size' }}
      >
        {!panelOpen && (
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            aria-expanded={false}
            aria-controls="cassette-controls-panel"
            className={`absolute top-3 right-3 z-20 min-h-[44px] px-3 text-sm font-medium tracking-tight transition-opacity hover:opacity-100 active:opacity-70 sm:top-4 sm:right-4 ${
              lightBg ? 'text-neutral-900/80' : 'text-white/80'
            }`}
          >
            Controls
          </button>
        )}

        {layers && (
          <div
            className="cassette-stage-container relative aspect-[3/2] select-none transition-[opacity,transform] duration-100"
            style={{
              width: 'min(100cqw, 150cqh, 760px)',
              opacity: cassetteOpacity,
              transform: `scale(${settings.scale / 100}) rotate(${settings.tilt}deg)`,
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={shellFillStyle}
            />

            <img
              src={layers.baseUrl}
              alt="Transparent cassette tape"
              draggable={false}
              className="pointer-events-none block h-full w-full object-contain"
              style={{ ...hubCutoutStyle, filter: imageAdjustFilter }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={hubCutoutStyle}
            >
              <div className="h-full w-full" style={{ filter: rimShadow }}>
                <div className="h-full w-full" style={edgeMaskStyle} />
              </div>
            </div>

            <img
              src={layers.baseUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="cassette-reel-spin pointer-events-none absolute inset-0 h-full w-full object-contain"
              style={{ ...leftReelStyle, filter: imageAdjustFilter }}
            />
            <div
              aria-hidden="true"
              className="cassette-reel-spin pointer-events-none absolute inset-0"
              style={leftReelStyle}
            >
              <div
                className="h-full w-full"
                style={{ ...edgeMaskStyle, opacity: edgeTintOpacity * 0.72 }}
              />
            </div>

            <img
              src={layers.baseUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="cassette-reel-spin pointer-events-none absolute inset-0 h-full w-full object-contain"
              style={{ ...rightReelStyle, filter: imageAdjustFilter }}
            />
            <div
              aria-hidden="true"
              className="cassette-reel-spin pointer-events-none absolute inset-0"
              style={rightReelStyle}
            >
              <div
                className="h-full w-full"
                style={{ ...edgeMaskStyle, opacity: edgeTintOpacity * 0.72 }}
              />
            </div>

            {settings.showGuides && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-amber-400"
                  style={{
                    left: `${leftX}%`,
                    top: `${leftY}%`,
                    width: `${leftRadius * 2}cqw`,
                    height: `${leftRadius * 2}cqw`,
                  }}
                />
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-sky-400"
                  style={{
                    left: `${rightX}%`,
                    top: `${rightY}%`,
                    width: `${rightRadius * 2}cqw`,
                    height: `${rightRadius * 2}cqw`,
                  }}
                />
              </div>
            )}
          </div>
        )}
      </section>

      {panelOpen && (
        <ControlsPanel
          settings={settings}
          onChange={updateSetting}
          onAlignmentChange={updateAlignment}
          onResetAlignment={handleResetAlignment}
          onUploadImage={handleUploadImage}
          onResetImage={handleResetImage}
          hasCustomImage={hasCustomImage}
          onResetAll={handleResetAll}
          onClose={() => setPanelOpen(false)}
        />
      )}
    </main>
  );
}
