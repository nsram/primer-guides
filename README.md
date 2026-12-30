# Primer Guides

A static library of 24 illustrated field guides (256 pages) with self-contained vector HTML pages (for instant in-browser reading) and true-vector PDFs (for download and print).

## Structure

- `index.html` — Card/list matrix with topic filters (`Thinking`, `Strategy`, `Behavior`, `Health`, `Software`, `Engineering`) and direct Read + PDF links. Guides appear in a random order on each page load, across All guides and every topic filter; the toolbar control shuffles them again or sorts them by title (A–Z ↑, Z–A ↓)
- `HTML/` — 24 inline-SVG HTML guides (no external network resources or raster images)
- `PDF/` — 24 true-vector PDFs, 116–811 KB each (US Letter, except the eight Engineering guides, which are 7.2 × 9 in)
- `progress.js` — Browser-local reading progress, Done marks, and Level and Quality ratings
- `favicon.svg` — Reading Room tab icon
- `update-index.py` — Standard-library Python script to regenerate `index.html` when adding new guides
- `.nojekyll` — Tells GitHub Pages to serve files as-is

## Adding a New Guide

1. Add matching `HTML/<slug>.html` and `PDF/<slug>.pdf`.
2. Optionally add an entry to `GUIDES` in `update-index.py` to set its title, topic, and cover artwork.
3. Run:
   ```bash
   python3 update-index.py
   ```
4. Commit and push to `main`.

## Publishing on GitHub Pages

In the repository on GitHub, go to **Settings → Pages**, set **Source** to **Deploy from a branch**, pick `main` and `/ (root)`, and save. The site will be live at `https://nsram.github.io/primer-guides/`.
