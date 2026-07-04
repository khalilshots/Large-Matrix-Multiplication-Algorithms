# Interactive showcase

A React + Vite single-page site that presents this repository's work — the
parallel Strassen implementation, the published benchmark results, and the ML
runtime-prediction extension — as an interactive portfolio piece.

- **Overview** — the paper, headline stats, and key result
- **Algorithm** — why Strassen + parallelism works, with the core code
- **Simulation** — animated replay of any size × core run: quadrant split,
  the 7 products scheduled onto core lanes, and a clock scaled to the real
  measured runtime
- **Benchmarks** — interactive runtime/speedup/memory charts and the full dataset
- **Machine Learning** — model comparison, experiment log, and error analysis

Charts are hand-built SVG (no chart library): crosshair tooltips, light/dark
themes, colorblind-validated palette, and table views for every chart.

## Develop

```bash
cd site
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
npm run preview  # serve the production build locally
```

## Deploy

`.github/workflows/deploy-pages.yml` builds and publishes `site/dist` to
GitHub Pages on every push to `master` that touches `site/`. One-time setup:
in the repository settings, set **Pages → Source → GitHub Actions**.
