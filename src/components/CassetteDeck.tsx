/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { ReelAlignment } from '../types/cassette';

interface CassetteDeckProps {
  isPlaying: boolean;
  imageUrl: string;
  imageFilter: string;
  alignment: ReelAlignment;
  showGuides: boolean;
}

const TARGET_SPIN_DEG_PER_SEC = 52;
const ACCEL_RATE = 4.2;
const DECEL_RATE = 3.0;

export const CassetteDeck: React.FC<CassetteDeckProps> = ({
  isPlaying,
  imageUrl,
  imageFilter,
  alignment,
  showGuides,
}) => {
  const isPlayingRef = useRef(isPlaying);
  const stageRef = useRef<HTMLElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const leftReelRef = useRef<HTMLImageElement>(null);
  const rightReelRef = useRef<HTMLImageElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef({ targetX: 0, targetY: 0, x: 0, y: 0 });
  const spinRef = useRef({ leftAngle: 0, rightAngle: 0, speed: 0 });

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerRef.current.targetX = Math.max(-1, Math.min(1, nx));
      pointerRef.current.targetY = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      pointerRef.current.targetX = 0;
      pointerRef.current.targetY = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let floatPhase = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const playing = isPlayingRef.current;
      const spin = spinRef.current;
      const targetSpeed = playing ? TARGET_SPIN_DEG_PER_SEC : 0;
      const rate = playing ? ACCEL_RATE : DECEL_RATE;
      spin.speed += (targetSpeed - spin.speed) * (1 - Math.exp(-rate * dt));

      if (!playing && Math.abs(spin.speed) < 0.08) {
        spin.speed = 0;
      }

      if (spin.speed > 0) {
        spin.leftAngle = (spin.leftAngle - spin.speed * dt) % 360;
        spin.rightAngle = (spin.rightAngle - spin.speed * dt) % 360;
      }

      if (leftReelRef.current) {
        leftReelRef.current.style.transform = `rotate(${spin.leftAngle.toFixed(3)}deg)`;
      }
      if (rightReelRef.current) {
        rightReelRef.current.style.transform = `rotate(${spin.rightAngle.toFixed(3)}deg)`;
      }

      const ptr = pointerRef.current;
      const damp = 1 - Math.exp(-6 * dt);
      ptr.x += (ptr.targetX - ptr.x) * damp;
      ptr.y += (ptr.targetY - ptr.y) * damp;

      if (playing) {
        floatPhase += dt * 1.35;
      }

      const floatAmp = playing ? 1 : spin.speed / TARGET_SPIN_DEG_PER_SEC;
      const idleFloatY = Math.sin(floatPhase) * 4.5 * floatAmp;
      const idleTiltX = Math.cos(floatPhase * 0.85) * 1.4 * floatAmp;
      const idleTiltY = Math.sin(floatPhase * 0.65) * 1.8 * floatAmp;

      const pointerScale = playing ? 1 : 0.45;
      const rotX = (-ptr.y * 5.5 * pointerScale) + idleTiltX;
      const rotY = (ptr.x * 6.5 * pointerScale) + idleTiltY;

      if (tiltRef.current) {
        tiltRef.current.style.transform =
          `perspective(1200px) translate3d(0, ${idleFloatY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      }

      if (sheenRef.current) {
        const sheenX = 50 + rotY * 6.2;
        const sheenY = 44 - rotX * 6.5;
        const angle = 118 + rotY * 3.2;
        const intensity = playing ? 0.16 : 0.08 + Math.min(0.06, (Math.abs(ptr.x) + Math.abs(ptr.y)) * 0.04);
        sheenRef.current.style.background =
          `radial-gradient(ellipse 68% 52% at ${sheenX.toFixed(1)}% ${sheenY.toFixed(1)}%, rgba(255,255,255,${intensity.toFixed(3)}) 0%, rgba(255,255,255,0) 68%), ` +
          `linear-gradient(${angle.toFixed(1)}deg, rgba(255,255,255,0) 24%, rgba(255,255,255,${(intensity * 0.62).toFixed(3)}) 46%, rgba(255,255,255,0) 62%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const baseMaskImage =
    `radial-gradient(circle ${alignment.leftRadius}cqw at ${alignment.leftX}% ${alignment.leftY}%, transparent 0%, transparent 97.5%, #000 100%), ` +
    `radial-gradient(circle ${alignment.rightRadius}cqw at ${alignment.rightX}% ${alignment.rightY}%, transparent 0%, transparent 97.5%, #000 100%)`;

  const baseMaskStyle: React.CSSProperties = {
    WebkitMaskImage: baseMaskImage,
    maskImage: baseMaskImage,
    WebkitMaskComposite: 'source-in',
    maskComposite: 'intersect',
    filter: imageFilter,
  };

  const leftReelStyle: React.CSSProperties = {
    clipPath: `circle(${alignment.leftRadius}cqw at ${alignment.leftX}% ${alignment.leftY}%)`,
    transformOrigin: `${alignment.leftX}% ${alignment.leftY}%`,
    filter: imageFilter,
    willChange: 'transform',
  };

  const rightReelStyle: React.CSSProperties = {
    clipPath: `circle(${alignment.rightRadius}cqw at ${alignment.rightX}% ${alignment.rightY}%)`,
    transformOrigin: `${alignment.rightX}% ${alignment.rightY}%`,
    filter: imageFilter,
    willChange: 'transform',
  };

  const sheenMaskStyle: React.CSSProperties = {
    WebkitMaskImage: `url(${imageUrl})`,
    maskImage: `url(${imageUrl})`,
    WebkitMaskSize: 'contain',
    maskSize: 'contain',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
    WebkitMaskPosition: 'center',
    maskPosition: 'center',
  };

  return (
    <section
      ref={stageRef}
      aria-label="Cassette viewport"
      className="relative flex-1 min-h-0 w-full flex items-center justify-center px-3 py-3 sm:px-6 sm:py-5 overflow-hidden bg-background"
      style={{ containerType: 'size' }}
    >
      <div
        ref={tiltRef}
        className="relative flex items-center justify-center will-change-transform"
        style={{
          width: 'min(92vw, 760px, 100cqw, 150cqh)',
          aspectRatio: '3 / 2',
          filter: 'drop-shadow(0 28px 42px rgba(0, 0, 0, 0.72)) drop-shadow(0 8px 16px rgba(0, 0, 0, 0.5))',
        }}
      >
        <div className="cassette-stage-container relative w-full h-full">
          <img
            src={imageUrl}
            alt="Cassette tape"
            draggable={false}
            className="pointer-events-none block h-full w-full object-contain select-none"
            style={baseMaskStyle}
          />

          <img
            ref={leftReelRef}
            src={imageUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
            style={leftReelStyle}
          />

          <img
            ref={rightReelRef}
            src={imageUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
            style={rightReelStyle}
          />

          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-300"
            style={sheenMaskStyle}
          />

          {showGuides && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-amber-400/90"
                style={{
                  left: `${alignment.leftX}%`,
                  top: `${alignment.leftY}%`,
                  width: `${alignment.leftRadius * 2}cqw`,
                  height: `${alignment.leftRadius * 2}cqw`,
                }}
              >
                <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-amber-400" />
                <span className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-amber-400" />
              </div>

              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-sky-400/90"
                style={{
                  left: `${alignment.rightX}%`,
                  top: `${alignment.rightY}%`,
                  width: `${alignment.rightRadius * 2}cqw`,
                  height: `${alignment.rightRadius * 2}cqw`,
                }}
              >
                <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-sky-400" />
                <span className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-sky-400" />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
