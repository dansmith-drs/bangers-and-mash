# Next.js App Router on Vercel with Google Sheets ISR

We are replacing the legacy Gatsby 2 static site on Netlify with a Next.js (App Router) application deployed to Vercel, reading the existing Google Spreadsheet server-side via the existing Google Service Account credentials with Incremental Static Regeneration (short-TTL revalidation).

## Considered Options

- **Keep Gatsby / static-only rebuilds**: Dropped because Gatsby 2 is end-of-life and static-only builds require manual or scheduled rebuilds whenever a **Review** is added or edited in the spreadsheet.
- **Migrate reviews out of Google Sheets into a database or Markdown**: Dropped because the spreadsheet is the established authoring workflow and must remain the single source of truth.
- **Astro on Cloudflare Pages**: Viable lightweight alternative, but Next.js on Vercel provides zero-config ISR revalidation and seamless client-side shared-element motion across views.

## Consequences

- Edits to the Google Sheet appear on the live site within minutes without manual deploys, while the sheet stays private behind server-side Service Account credentials.
- Development proceeds on a `v2` branch deployed to Vercel in parallel so `main` continues serving the existing Netlify site until cutover.
