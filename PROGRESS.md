# Progress

## 2026-12-16: Reading list

- Added *Steal Like an Artist* by Austin Kleon to the blog reading list.
- `npm test` passed all 13 checks before and after the original change,
  including the rendered book title and author after the change.
- After rebasing onto `main` with the draft removals, all 14 production checks
  passed.
- Standard startup is unchanged.

## 2026-12-15: Remove six draft posts

- Deleted the JWT, OpenID Connect, gRPC, Agentic AI, generative AI evaluation,
  and Azure post-training drafts. Nine posts remain: two published, seven drafts.
- The removed gRPC article was also the browser-test sample. Replaced that
  dependency with a small development-only article fixture and four code
  workspaces covering file/language switching, copying, keyboard navigation,
  no-JavaScript rendering, and responsive themes. No removed article prose is
  retained, and the fixture is excluded from production.
- Baseline `npm test` initially could not find Astro; restored dependencies with
  `npm ci --no-audit --no-fund`, then all 13 baseline checks passed.
- After removal, `npm test` passed all 14 production checks, including source
  deletion and exclusion of removed routes and fixtures from production.
  `npm run test:code` passed all 21 browser checks. `git diff --check` passed.
- Standard startup is unchanged. No deployment was performed; no known blockers.

## 2026-12-15: Blog title

- Set the `/blog/` browser tab title to `NG thoughts` and updated the README
  heading. Article titles, routes, and RSS are unchanged.
- Baseline `npm test` passed all 12 checks. After the change, all 13 checks
  passed, including an assertion on the generated page's exact title.
- Standard startup is unchanged. The title change has not been deployed.

## 2026-12-15: Blog homepage routing

- Startup: working directory and recent commits reviewed; worktree was clean.
  `PROGRESS.md` and `FEATURES.md` did not previously exist.
- Baseline: `npm test` passed all 12 checks before changes.
- Configured Astro's `/` redirect to `/blog/`, compatible with static GitHub
  Pages deployment through a zero-delay HTML refresh.
- Moved the old landing page unchanged except for an archive comment to
  `src/archive/landing.astro`. It has no public route; original runtime assets
  and existing case studies remain intact.
- Updated the README and production regression check for the new routing.
- Verification: `npm test` passed all 12 checks after changes.
  A Chromium check against `npm run preview -- --host 127.0.0.1 --port 4349`
  followed `/` to `/blog/`, found all three blog columns and no landing canvas,
  and confirmed `/archive/landing/` and `/landing/` return 404.
  `git diff --check` passed.
- The design detector reported only advisory typography/copy warnings in the
  preserved, unpublished landing page; no redesign was made.
- Standard startup remains `npm install` then `npm run dev`; production checks
  remain `npm test`.
- Next step: merge to `main` for the existing GitHub Pages deployment, then
  verify the redirect on the custom domain. No live deployment was performed
  in this session.
