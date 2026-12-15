# Perkly: a voucher resale board (MVP)

List unused gift cards, store credit and coupons at a discount. No payment processing:
buyers and sellers settle directly (Bit, PayBox, Venmo, bank transfer).

Hebrew (right-to-left) is the default, with an English switch and a light/dark toggle.
Text lives in `src/lib/i18n.ts`; Hebrew sample content in `src/data/samples.he.ts`.

The market shows deals as 3D cards (or a list). **My wallet** keeps your own vouchers, with photos
(IndexedDB) and private codes; anything there can be put up for sale. Photos and codes are never
added to a listing. The wallet is only as safe as the browser profile: it is not encrypted or backed up.

## Merchant logos
`npm run logos` visits each merchant's own site (listed in `scripts/brand-sites.json`), takes its touch
icon or favicon, and caches it in `public/brands/`. Cards fall back to a monogram when a logo is missing.
If a brand shows no logo, fix its domain in that file. The GitHub workflow runs this every day, only
for brands still missing, so it is quick. Logos identify the merchant only; Perkly is not affiliated with
any of them.

## Deploy to GitHub Pages
1. Create a repository (e.g. `perkly`) and push this folder to its `main` branch.
2. Settings > Pages > Source: **GitHub Actions**.
3. Optional: Settings > Secrets and variables > Actions > Variables: add `GOOGLE_CLIENT_ID`.
The site appears at `https://<you>.github.io/<repo>/`. Add that origin (without the path) to the
Google client's Authorized JavaScript origins.

## Sign in with Google
1. In Google Cloud Console create an OAuth client ID of type "Web application".
2. Add your site's address (and `http://localhost:8000` for testing) to Authorized JavaScript origins.
3. Build with `GOOGLE_CLIENT_ID=<id> npm run build` (or set the repository variable above).
4. Serve the folder over http(s), e.g. `python3 -m http.server 8000 -d dist`. It does not work from a file.

This identifies the user in the browser only. To protect wallets and sync them between devices, add a
server (Firebase Auth + Firestore + Storage is the shortest path) that verifies the token and stores
each user's vouchers under rules that only they can read.

## Run it
Open `dist/index.html` in a browser. To rebuild from source (Node 18+):

    npm install
    npm run build      # -> dist/index.html
    npm run typecheck
    npm test

## Layout
    src/types.ts          data model (no field for voucher codes, by design)
    src/data/seed.ts      sample listings (real brand names, invented offers)
    src/lib/              filtering, dates, validation, messages, localStorage
    src/components/       filter bar, tables, contact drawer, forms
    src/App.tsx           state and wiring
    src/styles.css        light and dark theme, responsive card layout

## What is MVP-only
- Data lives in one browser's localStorage. People do not see each other's listings.
- No accounts: anyone can toggle status or see a contact. Verification badges and
  trade counts on samples are made up; new listings start as unverified.
- "Report" only marks the listing "Under review" locally. Nobody is notified.
- The code detector is a heuristic, not a guarantee.

## Before real users
A shared backend, sign-in so only owners can edit their posts, contact details revealed
only to signed-in users, a moderation queue, ratings earned from confirmed trades, and
legal review of resale terms and privacy obligations.
