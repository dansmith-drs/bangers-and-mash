# Bangers and Mash (v2)

> *A tradition to be preserved.*

Kevin and Roger's public touring record of bangers and mash across Buckinghamshire and the surrounding counties.

## Stack

- **Next.js (App Router, TypeScript)** with Incremental Static Regeneration (ISR, 5-minute revalidation)
- **Tailwind CSS** with a British enamel pub-sign & county touring atlas palette
- **MapLibre GL** backed by free, keyless **OpenFreeMap** vector tiles (`GATSBY_MAP_TILER_KEY` is no longer needed)
- **Motion** (`motion/react`) with `MotionConfig reducedMotion="user"`
- **Google Sheets API** (`google-auth-library`) reading the existing 13-column `Main` worksheet server-side
- **Vercel Web Analytics** (`@vercel/analytics/next`) for cookie-free traffic insights with no consent banner
- **Vitest + React Testing Library** and **Playwright** for unit, integration, and responsive E2E verification

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

When `GOOGLE_SHEETS_ID` and `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS` are not set, the app automatically falls back to the local Buckinghamshire fixture dataset in `src/data/fixtures.ts`, so local development, builds, and automated tests run without production secrets. Likewise, when `VERCEL_TOKEN` and `VERCEL_PROJECT_ID` are unset locally or in CI, the Society Charter (`/about`) **Ledger Readership** section uses deterministic fixture readership data from `src/data/analytics-gateway.ts` (and omits itself cleanly in deployed Vercel production if unset or unavailable).

### Connecting to the live Google Spreadsheet

1. Copy `.env.example` to `.env.local`.
2. Ensure the Google Sheets API is enabled in Google Cloud Console and the spreadsheet is shared with the service account email.
3. Set `GOOGLE_SHEETS_ID` to the spreadsheet ID and `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS` to the service account JSON string.

Spreadsheet edits propagate automatically within 5 minutes via Next.js ISR without manual deploys.

## Verification & Tests

```bash
npm run typecheck   # TypeScript check
npm test            # Vitest unit & integration suite
npm run build       # Production Next.js build
npm run test:e2e    # Playwright E2E, responsive, keyboard & reduced-motion suite
```

## Parallel Vercel Deployment (`v2` branch)

`v2` is built and deployed on **Vercel** in parallel while `main` continues serving the legacy Gatsby site on Netlify until DNS cutover:

1. Connect this repository to a Vercel project targeting the `v2` branch (Framework Preset: **Next.js**).
2. Add `GOOGLE_SHEETS_ID` and `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS` as server-side environment variables in Vercel (and optionally `NEXT_PUBLIC_SITE_URL` once the custom domain is attached).
3. Enable **Web Analytics** in the Vercel project dashboard to start receiving cookie-free pageviews from `<Analytics />`.
4. (Optional) To surface rolling 30-day **Ledger Readership** stats at the bottom of `/about`, add server-only `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, and (if using a team) `VERCEL_TEAM_ID` to Vercel Production environment variables. Use a finite-expiry token, scope it to Production only, never expose it via `NEXT_PUBLIC_*`, and rotate it periodically.
5. Verify the preview deployment before switching DNS from Netlify to Vercel.
