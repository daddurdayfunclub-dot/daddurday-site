
## Deploy workflow (agreed with Ben, Dec 2026)
- All new work goes on the `preview` branch. Netlify branch deploy: https://preview--elaborate-narwhal-ab55b7.netlify.app (one permanent preview URL).
- Until Ben enables Netlify branch deploys for `preview`, the working preview is the deploy preview of the open PR `preview` -> `main` (PR #NEXT: https://deploy-preview-NEXT--elaborate-narwhal-ab55b7.netlify.app). Deploy previews and branch deploys cost 0 Netlify credits.
- "Go live" = merge that PR (production, daddurday.com), then open a new `preview` -> `main` PR. Never push features straight to `main` without Ben's OK.
- Netlify free plan: 300 credits/month, 15 per production deploy; at 0 the whole site is paused. Batch go-lives; Ben asked to hold production deploys until his credits reset (around Dec 24, 2026).
- The database (Supabase) is shared by preview and production: schema changes are live immediately, so keep them backward-compatible with the code on `main`.
- Last go-live: Dec 3, 2026 (PR #4 merged: messages, photo albums, past events, paid check-in, maps, address lookup, message filter). Ben's rule: publish once more at most before credits reset Dec 24.
