# ICpEP-MMCL

A website for the Institute of Computer Engineers of the Philippines at
Mapúa Malayan Colleges Laguna. It shares the organization's purpose, photos,
and links with students and other visitors.

## Main features

- Organization introduction and social links.
- Static photo collage behind the organization's purpose statements.
- Facebook post cards that read from a configured Supabase feed.
- A link to Ledger and a GitHub Pages deployment workflow.

## Run locally

1. Install Node.js 22.12.0 or later.
2. Open a terminal in the project folder and install dependencies:

   ```sh
   npm ci
   ```

3. Start the development server:

   ```sh
   npm run dev
   ```

4. Open the local address printed in the terminal.

The site runs without feed settings, but Facebook posts will be unavailable.

## Setup

- **Facebook feed:** Set `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` in an untracked `.env.local` file.
  The backend that fills the feed is in `supabase/`.
- **Supabase backend:** Connect this repository in the Supabase GitHub
  integration with `.` as the working directory, `main` as the production
  branch, and **Deploy to production** on. Add `BRIGHT_DATA_API_KEY` as an
  Edge Function secret. Then follow the steps in `supabase/schedule.sql` once
  to turn on the daily sync.
- **GitHub Pages:** Enable Pages and allow GitHub Actions to deploy. Set
  `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as repository
  Actions variables to enable the feed in the built site.
- **Photo conversion:** Python and the packages in
  `requirements-gallery.txt` are needed only when converting photos.
- **Optional legacy fetch script:** `FACEBOOK_PAGE_ID`,
  `FACEBOOK_PAGE_ACCESS_TOKEN`, and `FACEBOOK_GRAPH_API_VERSION` are needed
  to run `npm run fetch:facebook`. This script is separate from the feed.

The Vite variables are public browser values. Never put secret or service-role
keys in them, in source files, or in Git.

## How it works

Vite starts the TypeScript app. The app renders the header, hero, collage,
Facebook section, and footer. Gallery images are included in the build. The
browser reads post data from Supabase and links cards to Facebook posts.
The feed loads as visitors approach it. Social link previews use
`public/logo.jpg`; update it if the organization's logo changes.

The `sync-facebook-posts` Edge Function fetches posts through Bright Data and
saves the newest 24 in the `facebook_feed` table. Scheduled jobs call it with
`trigger` to start a sync and `poll` to save the result. The Supabase GitHub
integration deploys the migrations and the function on pushes to `main`.
Post images are copied to the public `facebook-images` storage bucket, because
Facebook image links expire. To collect older posts again, follow the steps in
`supabase/full_sync.sql`.
To change the database, add a new migration file; do not edit an applied one.

GitHub Actions tests and builds the site on pushes to `main` and deploys it to
GitHub Pages. It can also be started manually.

## Folder guide

- `src/` — app components and styles.
- `src/assets/gallery/` — images used by the collage.
- `src/assets/raw_gallery/` — ignored local originals for conversion.
- `scripts/` — photo converter and legacy Facebook fetch script.
- `test/` — gallery utility tests.
- `public/` — files copied into the built site.
- `supabase/` — feed database migrations, Edge Function, and sync schedule.
- `.github/workflows/deploy.yaml` — GitHub Pages workflow.

## Common tasks

Run the tests and production build:

```sh
npm test
npm run build
```

Add supported images directly to `src/assets/gallery/`: AVIF, GIF, JPEG, JPG,
PNG, or WebP. The gallery discovers them when Vite runs or builds.

To convert local PNG, JPEG, or camera RAW photos to WebP, place them in
`src/assets/raw_gallery/`, then run:

```sh
python -m pip install -r requirements-gallery.txt
python scripts/convert_gallery.py
```

Commit the resulting WebP files in `src/assets/gallery/`, not the originals.
The converter limits images to 1600 pixels on their longest side for the
collage; it does not enlarge smaller images.
Edit `src/gallery.ts` to change the purpose statements and
`src/styles.css` to change the site's appearance.

## Known limits and common problems

- The Facebook feed needs its Supabase backend and Vite settings. Check the
  browser console if the feed is unavailable.
- Posts without a working image show their caption over the
  hero gradient video.
- The hero uses a WebM gradient video and a black loading background.
- The legacy fetch script writes `public/posts.json`; the current feed does not
  read that file.
- GitHub Pages is configured for the root of the organization site.
