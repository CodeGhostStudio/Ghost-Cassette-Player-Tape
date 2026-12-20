/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { DEFAULT_REEL_ALIGNMENT } from './types/cassette';
import { buildTransparentCassetteUrl } from './utils/makeTransparentCassette';

const CASSETTE_IMAGE_URL = '/assets/aistudio/1797784797379_e482429e.png';

export default function App() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    buildTransparentCassetteUrl(CASSETTE_IMAGE_URL, DEFAULT_REEL_ALIGNMENT)
      .then((url) => {
        if (!active) {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        if (url.startsWith('blob:')) objectUrl = url;
        setImageUrl(url);
      })
      .catch(() => {
        if (active) setImageUrl(CASSETTE_IMAGE_URL);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const { leftX, leftY, leftRadius, rightX, rightY, rightRadius } = DEFAULT_REEL_ALIGNMENT;

  const leftCutout = Math.max(0.1, leftRadius - 0.08);
  const rightCutout = Math.max(0.1, rightRadius - 0.08);

  const baseMaskImage =
    `radial-gradient(circle ${leftCutout}cqw at ${leftX}% ${leftY}%, transparent 0%, transparent 96%, #000 100%), ` +
    `radial-gradient(circle ${rightCutout}cqw at ${rightX}% ${rightY}%, transparent 0%, transparent 96%, #000 100%)`;

  const baseMaskStyle: React.CSSProperties = {
    WebkitMaskImage: baseMaskImage,
    maskImage: baseMaskImage,
    WebkitMaskComposite: 'source-in',
    maskComposite: 'intersect',
  };

  const leftReelStyle: React.CSSProperties = {
    clipPath: `circle(${leftRadius}cqw at ${leftX}% ${leftY}%)`,
    transformOrigin: `${leftX}% ${leftY}%`,
  };

  const rightReelStyle: React.CSSProperties = {
    clipPath: `circle(${rightRadius}cqw at ${rightX}% ${rightY}%)`,
    transformOrigin: `${rightX}% ${rightY}%`,
  };

  return (
    <main
      className="flex h-[100dvh] w-full items-center justify-center bg-black p-4 overflow-hidden"
      style={{ containerType: 'size' }}
    >
      {imageUrl && (
        <div
          className="cassette-stage-container relative aspect-[3/2] select-none"
          style={{ width: 'min(92vw, 760px, 100cqw, 150cqh)' }}
        >
          <img
            src={imageUrl}
            alt="Transparent cassette tape"
            draggable={false}
            className="pointer-events-none block h-full w-full object-contain"
            style={baseMaskStyle}
          />

          <img
            src={imageUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="cassette-reel-spin pointer-events-none absolute inset-0 h-full w-full object-contain"
            style={leftReelStyle}
          />

          <img
            src={imageUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="cassette-reel-spin pointer-events-none absolute inset-0 h-full w-full object-contain"
            style={rightReelStyle}
          />
        </div>
      )}
    </main>
  );
}
