# assets-src

Original, full-size images. They live in git but are **never deployed**. Only `public/` ends up in the site.

This folder mirrors `public/`. An original and its optimized WebP share the same path:

```
assets-src/media/events/8.15.2026-kanade-7th-anniversary-day1/banner.jpg
public/media/events/8.15.2026-kanade-7th-anniversary-day1/banner.webp
```

## Adding an image

1. Put the `.jpg` / `.jpeg` / `.png` here, in the same folder layout it should have under `public/`.
2. Run `npm run optimize-images` (or just `npm run build`, which runs it first; it is skipped on Cloudflare/CI).
3. Reference the `.webp` path in code, e.g. `media/events/<folder>/banner.webp`.

## Re-optimizing

- `npm run optimize-images` only converts originals that are new or newer than their WebP.
- `npm run optimize-images -- --force` re-encodes everything.
- `npm run optimize-images -- media/events/8.15` re-encodes only matching paths (combine with `--force`).

Sizes and quality per folder are set in `scripts/optimize-images.mjs` (backgrounds 1920px/q80, members 1200px/q82, events 1600px/q82).

## Archive-only folders

`logos/` holds old logo versions. The optimizer ignores it.
