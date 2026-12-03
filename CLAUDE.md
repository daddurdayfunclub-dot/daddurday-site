
## Deploy workflow (agreed with Ben, Dec 2026)
- All new work goes on the `preview` branch. Netlify branch deploy: https://preview--elaborate-narwhal-ab55b7.netlify.app (one permanent preview URL).
- "Go live" = merge `preview` into `main` (production, daddurday.com). Never push features straight to `main` without Ben's OK.
- The database (Supabase) is shared by preview and production: schema changes are live immediately, so keep them backward-compatible with the code on `main`.
