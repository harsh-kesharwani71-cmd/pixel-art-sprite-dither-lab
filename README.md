# Pixel Art & Sprite Dither Lab

A lightweight, browser-based pixel art editor and dithering studio. Draw small sprites on a configurable pixel grid, experiment with retro palettes and symmetry, and export transparent PNG files.

## Features

- 16×16, 24×24, and 32×32 pixel grids
- Pencil, dither brush, fill bucket, eyedropper, and eraser
- Bayer 4×4 and checkerboard dithering patterns
- Horizontal and vertical mirror symmetry
- Undo and redo history
- Mono Gameboy, Sunset 8, Cyber Neon, and Earthy RPG palettes
- Custom primary and secondary colors
- Heart, smiley, mushroom, and spaceship starter sprites
- Live 1× and 4× previews
- Transparent PNG export at native 1× or crisp 8× scale

## How to use

1. Open `index.html` in a modern web browser.
2. Select a drawing tool and a color from the palette, or choose a custom color.
3. Draw on the canvas. Enable symmetry to mirror strokes across the canvas center.
4. Use the Dither tool to paint with the selected Bayer or checkerboard pattern.
5. Choose a starter sprite to load a template, or use Undo and Redo to manage edits.
6. Select 1× or 8× export size and click **Export PNG**.

### Keyboard shortcuts

- `B` — Pencil
- `D` — Dither brush
- `G` — Fill bucket
- `I` — Eyedropper
- `E` — Eraser
- `Ctrl/⌘ + Z` — Undo
- `Ctrl/⌘ + Shift + Z` or `Ctrl/⌘ + Y` — Redo

## GitHub Pages

The project uses static files and does not require a build step or backend. Upload `index.html`, `style.css`, `script.js`, and `README.md` to the root of a GitHub repository. In **Settings → Pages**, choose **Deploy from a branch**, select your `main` branch and the `/ (root)` folder, then save.
