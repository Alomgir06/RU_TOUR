# Live counter and guest book

A Cloudflare Worker counts visits. It runs at `https://ru-campus.rutour.workers.dev`; the site itself is on Vercel.

- The site is built with `VITE_LIVE=https://ru-campus.rutour.workers.dev/live` (see `vercel.json`). A plain `npm run build` sends nothing and shows no numbers.
- Only pages of the addresses in `SITES` (`wrangler.jsonc`) may connect. Add a new domain there.
- "Now" is the number of different browsers with an open connection; "Visits" is the number of different browsers that ever connected.
- Name and session are optional. Only the owner can read them:
  `curl -H "Authorization: Bearer <OWNER_KEY>" https://ru-campus.rutour.workers.dev/live/names`
- `OWNER_KEY` is a Worker secret (`wrangler secret put OWNER_KEY`), never in a file.
- `node scripts/test-live.mjs` checks all this locally.
- Redeploying with wrangler: remove the `assets` block in `wrangler.jsonc` if the Worker should only count.
