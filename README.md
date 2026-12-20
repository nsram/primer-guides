# Primer Guides

A static library of 10 illustrated field guides with self-contained vector HTML pages (for instant in-browser reading) and true-vector US Letter PDFs (for download and print).

## Structure

- `index.html` — Card/list matrix with topic filters (`Thinking`, `Strategy`, `Behavior`, `Health`) and direct Read + PDF links
- `HTML/` — 10 self-contained inline-SVG HTML guides (no external links, scripts, or raster images)
- `PDF/` — 10 true-vector US Letter PDFs (`116–265 KB` each)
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
