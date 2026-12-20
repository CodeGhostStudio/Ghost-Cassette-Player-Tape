# Transparent Cassette Animator

An interactive, photorealistic transparent cassette tape viewer and editor built with React, TypeScript, Vite, and Tailwind CSS.

Instead of drawing fake SVG circles or primitive 3D shapes over a photo, it separates the cassette PNG into a see-through acrylic base layer, an isolated molded edge layer, and a clean silhouette mask. Both spool hubs rotate smoothly using duplicated `<img>` layers clipped to the real hub pixels with `clip-path: circle(...)`.

## Features

- **Real pixel reel animation**: Left and right cassette hubs spin smoothly with play/pause, speed, and direction controls (CCW / CW).
- **See-through acrylic processing**: Automatically strips the baked opaque light-gray backdrop inside the clear plastic shell while preserving molded ribs, bevels, metallic screws, dark magnetic tape coils, and frosted spinning hubs.
- **Non-overlapping side panel**: Full-height vertical control panel sits beside the cassette stage in a responsive flex-row layout so it never covers or crops the tape on mobile or desktop.
- **Live controls**:
  - Motion: Play/Pause, spin direction, reel speed
  - Material: Thickness, transparency, rim light
  - Colors: Shell tint swatches + custom color picker, background swatches + custom color picker
  - Image edits: Brightness, contrast, saturation, size, tilt
  - Artwork & alignment: Upload any custom cassette photo, toggle guide rings, and fine-tune left/right hub X, Y, and radius coordinates
  - Export: Copy the active CSS settings to your clipboard

## Quick Start

```bash
git clone <your-repo-url>
cd transparent-cassette-animator
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Scripts

- `npm run dev` — Start the development server on port 3000
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`)

## Project Structure

```text
├── public/
│   └── assets/aistudio/          # Default cassette PNG artwork
├── src/
│   ├── components/
│   │   └── ControlsPanel.tsx     # Full-height vertical side panel
│   ├── types/
│   │   └── cassette.ts           # Settings types, swatches, and default hub coordinates
│   ├── utils/
│   │   └── makeTransparentCassette.ts # Canvas processor splitting base, edge, and mask layers
│   ├── App.tsx                   # Non-overlapping stage + clipped rotating reel layers
│   ├── index.css                 # Theme tokens, slider knobs, and spin keyframes
│   └── main.tsx                  # React entry point
├── index.html
├── package.json
└── vite.config.ts
```

## Using Your Own Cassette Image

You can upload any PNG/JPG directly inside the **Controls -> Artwork** panel, or replace the default file in `public/assets/aistudio/` and update `CASSETTE_IMAGE_URL` in `src/App.tsx`. Adjust `DEFAULT_REEL_ALIGNMENT` in `src/types/cassette.ts` using the built-in **Hub alignment** guide rings so the rotating clips lock onto your image's spool hubs.

- `leftX` / `rightX`: Horizontal hub center as a percentage of image width
- `leftY` / `rightY`: Vertical hub center as a percentage of image height
- `leftRadius` / `rightRadius`: Clip radius in `cqw` (`(radiusPx / imageWidthPx) * 100`)

## License

MIT License. See [LICENSE](./LICENSE) for details.
