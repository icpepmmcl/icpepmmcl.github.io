# ICpEP-MMCL

A modular, full-screen organization website for ICpEP-MMCL, built with TypeScript and Vite.

## Architecture

The source follows the same separation-of-concerns pattern used by the ICpEP-MMCL Ledger:

- `src/main.ts` initializes the app and loading lifecycle.
- `src/icpep-app.ts` coordinates page composition and module lifecycle.
- `src/loading.ts` owns the first-visit loader, reduced-motion behavior, and page reveal.
- `src/shared-ui.ts` contains shared URLs and reusable UI templates.
- `src/site-header.ts`, `src/hero.ts`, `src/gallery.ts`, and `src/site-footer.ts` own their respective page features.
- `src/styles.css` contains the shared visual system and responsive styles.

## Gallery images

Add your photos to `src/assets/gallery/` (create the folder if needed). The gallery automatically discovers images in that folder when Vite builds or serves the site. Supported formats are `.avif`, `.gif`, `.jpeg`, `.jpg`, `.png`, and `.webp`.

On each page load, the gallery shuffles the available photos into six edge-to-edge marquee rows inside a slightly tilted, overscanned field. The full-height gallery section follows the hero; its rows move continuously in alternating directions and at different speeds. Images repeat as needed, and with more than twenty-four images a random selection is shown. Marquee motion respects reduced-motion preferences.

The fixed top navigation places the home logo on the left and social links on the right. The hero is followed by a full-height photo gallery section with a black overlay and a gradual fade at its top edge. A scheduled GitHub Actions workflow fetches Facebook posts every six hours and publishes them with the site.

The publishing workflow continues to generate Facebook post data, but posts are not displayed on the current page.

### Converting local photos

Put original `.png`, `.jpg`, `.jpeg` photos or camera RAW files in `src/assets/raw_gallery/`. This folder is local-only and ignored by Git (except its `.gitkeep` placeholder); the script does not modify or delete originals. Conversion is non-recursive and writes WebP files directly to `src/assets/gallery/`. PNG transparency is preserved in the generated WebP.

The script uses Pillow for `.png`, `.jpg`, and `.jpeg` images and rawpy/LibRaw for `.3fr`, `.ari`, `.arw`, `.bay`, `.cap`, `.cr2`, `.cr3`, `.crw`, `.dcs`, `.dcr`, `.dng`, `.drf`, `.eip`, `.erf`, `.fff`, `.gpr`, `.iiq`, `.k25`, `.kdc`, `.mdc`, `.mef`, `.mos`, `.mrw`, `.nef`, `.nrw`, `.obm`, `.orf`, `.pef`, `.ptx`, `.pxn`, `.raf`, `.raw`, `.rwl`, `.rw2`, `.rwz`, `.sr2`, `.srf`, `.srw`, and `.x3f` camera RAW files. Files that cannot be decoded are reported as failures.

Install the conversion dependencies and run the converter from the repository root:

```sh
python -m pip install -r requirements-gallery.txt
python scripts/convert_gallery.py
```

Up-to-date outputs are skipped; a newer source refreshes its WebP. If source files share a name, the script adds an extension-based suffix to avoid output collisions. Commit the generated WebPs in `src/assets/gallery/` so they are included in GitHub Pages builds; do not commit the raw originals.

## Run locally

```sh
npm install
npm run dev
```

Run `npm test` for the modular gallery utility tests and `npm run build` for TypeScript checking and a production build.

## Deploy to GitHub Pages

The repository deploys with the GitHub Actions workflow in `.github/workflows/deploy.yaml`. Vite uses the root base path for the `icpepmmcl.github.io` organization site.
