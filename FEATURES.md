# Features

| Feature | State | Evidence |
| --- | --- | --- |
| Remove six unwanted draft posts | Complete locally; deployment pending | Deleted JWT, OpenID Connect, gRPC, Agentic AI, generative AI evaluation, and Azure post-training sources. Nine posts remain (two published, seven drafts). All 14 production and 21 browser checks pass; browser coverage uses a development-only fixture instead of the deleted gRPC article. |
| Route the domain homepage directly to the blog | Complete locally; deployment pending | `astro.config.mjs` redirects `/` to `/blog/`. `npm test` passes all 12 production checks; Chromium followed the production preview redirect to the three-column blog. |
| Preserve the former landing page without a public route | Complete locally; deployment pending | Original source retained in `src/archive/landing.astro`; production checks confirm it is not emitted. Chromium confirmed `/archive/landing/` and `/landing/` return 404. |
| Name the blog NG thoughts | Complete locally; deployment pending | The generated `/blog/` page has the exact browser tab title `NG thoughts`; covered by `npm test`. |
| Add Steal Like an Artist to the reading list | Complete locally; deployment pending | `src/pages/blog/index.astro` lists the book by Austin Kleon; `npm test` checks the rendered title and author. |

Existing blog, article, RSS, case-study, and auxiliary URLs remain unchanged.
