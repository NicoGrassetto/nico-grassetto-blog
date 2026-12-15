# Features

| Feature | State | Evidence |
| --- | --- | --- |
| Route the domain homepage directly to the blog | Complete locally; deployment pending | `astro.config.mjs` redirects `/` to `/blog/`. `npm test` passes all 12 production checks; Chromium followed the production preview redirect to the three-column blog. |
| Preserve the former landing page without a public route | Complete locally; deployment pending | Original source retained in `src/archive/landing.astro`; production checks confirm it is not emitted. Chromium confirmed `/archive/landing/` and `/landing/` return 404. |

Existing blog, article, RSS, case-study, and auxiliary URLs remain unchanged.
