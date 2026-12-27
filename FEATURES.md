# Features

| Feature | State | Evidence |
| --- | --- | --- |
| Blog editorial canvas | Complete locally | Project extension in `.github/extensions/blog-editorial/` reads published posts and drafts from frontmatter and manages ideas in `docs/blog-ideas.json`. Canvas discovery, opening, refresh, validation, and desktop/mobile idea interactions verified; `npm test` passes 16 checks. |
| Interactive Three.js dotted Earth globe in blog Column 2 | Complete locally; deployment pending | Full-bleed `32rem` `DotGlobe.astro` placed below `OPEN SOURCE` in Column 2 with Natural Earth 1:50m Fibonacci stipple dots (`src/data/earthDots.ts`), translucent far-hemisphere shading, live UTC solar terminator, 10 interactive city pins (Brussels, Seattle, Venice, Padua, London, Tokyo, Osaka, Kyoto, Paris, Cabarete) with hover labels and click-to-center, live `LAT / LON` drag HUD, dark/light theme sync, keyboard + reduced-motion support, and lazy-loaded tree-shaken `three`. All 15 `npm test` checks and Playwright browser checks pass; visual checks verified dark/light desktop and mobile renders with zero errors. |
| Remove six unwanted draft posts | Complete locally; deployment pending | Deleted JWT, OpenID Connect, gRPC, Agentic AI, generative AI evaluation, and Azure post-training sources. Nine posts remain (two published, seven drafts). All 14 production and 21 browser checks pass; browser coverage uses a development-only fixture instead of the deleted gRPC article. |
| Route the domain homepage directly to the blog | Complete locally; deployment pending | `astro.config.mjs` redirects `/` to `/blog/`. `npm test` passes all 12 production checks; Chromium followed the production preview redirect to the three-column blog. |
| Preserve the former landing page without a public route | Complete locally; deployment pending | Original source retained in `src/archive/landing.astro`; production checks confirm it is not emitted. Chromium confirmed `/archive/landing/` and `/landing/` return 404. |
| Name the blog Nico Grassetto | Complete locally; deployment pending | The generated `/blog/` page has the exact browser tab title `Nico Grassetto`; covered by `npm test`. |
| Add Steal Like an Artist to the reading list | Complete locally; deployment pending | `src/pages/blog/index.astro` lists the book by Austin Kleon; `npm test` checks the rendered title and author. |

Existing blog, article, RSS, case-study, and auxiliary URLs remain unchanged.
