# Progress

## 2026-12-30: Add Skills project

- Added NicoGrassetto/skills to the blog Projects section with the TOOL badge
  and a repository-derived description.
- Updated the production regression assertion for the project link and title.
- Restored dependencies with `npm ci --no-audit --no-fund` after the baseline
  could not find Astro.
- Baseline and final `npm test` passed all 19 checks.
- `git diff --check` passed.

## 2026-12-28: Capture AI-native cleanup idea

- Added a broad cleanup/reorganization idea to `.github/IDEAS.md`, including
  exploring a more AI-native project structure with clear agentic organization.
- Baseline `npm test` passed all 19 production checks.

## 2026-12-28: Capture future blog layout ideas

- Added `.github/IDEAS.md` with the Rubik's Cube/column-order idea and the
  undecided newspaper-inspired use for the empty space after the last column.
- Baseline `npm test` initially could not find Astro; after `npm ci --no-audit
  --no-fund`, all 19 production checks passed.

## 2026-12-27: Add blog post inspiration references

- Added `https://geohot.github.io/blog/` and `https://openai.com/news/` to the
  reference list in `.github/skills/blog-post-inspiration/SKILL.md`.
- Updated the feature evidence. `git diff --check` passed; site tests are not
  needed for this documentation-only change.

## 2026-12-27: Add blog post inspiration skill

- Added `.github/skills/blog-post-inspiration/SKILL.md` for
  `/blog-post-inspiration`, separate from the design-reference skill.
- Includes guidance for original angles, outlines, and draft reviews while
  preserving the author's voice and publication status.
- The reference-post section is empty until the user supplies links.
- Verified skill frontmatter and filename consistency; `git diff --check`
  passed. Documentation-only change; site startup is unchanged.

## 2026-12-27: Add blog design inspiration skill

- Added repository skill `.github/skills/blog-design-inspiration/SKILL.md`
  for the `/blog-design-inspiration` slash command.
- Recorded `https://kitlangton.com/` and `https://www.craftz.dog/` as reference
  blogs and added a workflow for adapting their qualities to the existing blog.
- Restored dependencies with `npm ci --no-audit --no-fund` after the baseline
  test initially found Astro unavailable.
- Baseline `npm test` passed all 19 checks after dependency restoration.
- No repository code or styling changed in this session.
- Next step: add more reference blogs to the skill as the user provides them.

## 2026-12-27: Restore the blog editorial canvas

- The canvas extension failed to start because project dependencies were not
  installed in this worktree; `js-yaml` was already declared in the manifest
  and lockfile. Restored dependencies with `npm ci --no-audit --no-fund`,
  reloaded extensions, and reopened the canvas.
- The canvas refresh action returned all nine blog posts and the current ideas
  revision. `npm test` passed all 19 checks after dependency restoration.
- For a fresh worktree, install dependencies before opening this project canvas.

## 2026-12-27: Defer word cloud and retain the approved quote

- Removed the word-cloud placeholder data, markup, and styles at the user's
  request. The proposed evolution quote remains excluded; Dalí's perfection
  quote is retained.
- Integrated the latest `main`, preserving *Thus Spoke Zarathustra* by Friedrich
  Nietzsche and both reading-list documentation entries.
- Updated the quote-ticker browser checks for the fourth quote in the animated,
  reduced-motion, and no-JavaScript layouts.
- Baseline `npm test` passed all 20 checks. Final `npm test` passed all 19
  checks, including absence of the word cloud and unapproved quote.
- All 5 quote-ticker Playwright checks passed, covering 1600px, 740px, and 390px,
  reduced motion, and disabled JavaScript. `git diff --check` passed.
- Standard startup remains unchanged; the local preview was refreshed.

## 2026-12-27: Add Dalí perfection quote

- Added Salvador Dalí's "Don't be afraid of perfection. You will never attain
  it!" to the blog quote ticker, cited to *Diary of a Genius* (1964), p. 44.
- A proposed Gail Sheehy quote was removed before approval; only Dalí's quote
  remains added from this exchange.
- Baseline and final `npm test` passed all 20 checks; the quote test confirms
  the unapproved Gail Sheehy quote is absent. `git diff --check` passed.

## 2026-12-27: Reading-list word cloud

- This local prototype was subsequently withdrawn at the user's request; the
  latest state is recorded above.
- Added a typographic word cloud directly below the reading list in the blog's
  right column using a static placeholder list of random topics.
- The cloud uses the existing text-theme tokens, varied weights and sizes, and
  wrapping flex layout to remain contained at desktop and mobile widths.
- Baseline `npm test` passed all 19 checks. Final `npm test` passed all 20
  checks, including placement and 16-word rendering coverage.
- Chromium desktop and mobile checks found no overflow or browser errors.
  The mechanical design detector returned no findings.

## 2026-12-27: Add Nietzsche to the reading list

- Added *Thus Spoke Zarathustra* by Friedrich Nietzsche to the blog reading
  list and updated the production assertion for the rendered title and author.
- Baseline and final `npm test` passed all 19 checks.

## 2026-12-27: Keep quote ticker moving on hover

- Corrected hover behavior per the user's clarification: pointer hover no
  longer pauses the ticker. Keyboard focus still switches to the readable
  static quote layout.
- Replaced the hover-pause browser assertion with a check that the animation
  remains running and the text continues moving while hovered.
- Baseline and final `npm test` passed all 19 checks. All 5 quote-ticker
  Playwright checks passed, including animation continuity while hovered.
  `git diff --check` passed and the refreshed local preview shows all three
  quotes.

## 2026-12-27: Globe recenter indicator and quote hover pause

- Removed the decorative blue dot and its unused CSS from the globe recenter
  button. The `BRU` label, live UTC clock, Brussels pin, and recenter action
  remain unchanged.
- The quote hover-pause behavior described in the original implementation note
  below was subsequently removed; the latest behavior keeps scrolling during
  hover, as recorded above.
- Quote pointer entry now pauses the animation itself; pointer exit resumes it.
  This also handles animations resumed programmatically, which can override
  CSS's play state. Keyboard focus and reduced-motion behavior are unchanged.
- Strengthened the existing hover checks to verify that text position remains
  identical over 250ms and moves again after pointer exit. The stronger check
  failed before the fix and passed afterward.
- Baseline and final `npm test` passed all 19 checks. All 7 focused quote/globe
  browser checks passed, including the existing drag, recenter, keyboard,
  responsive, and theme behavior. `git diff --check` passed.
- The local preview was refreshed. Standard startup remains unchanged.

## 2026-12-27: Inline editorial statuses

- Removed status filter tabs from the editorial canvas. Published posts, drafts,
  and ideas remain visible together, each with its status beside its title.
- `npm test` passed all 18 checks before and after the change. Two focused
  Playwright checks passed at desktop and mobile widths, including automatic
  post refresh without losing unsaved idea text. The design detector returned
  no findings; `git diff --check` passed.
- Standard startup and SQLite storage are unchanged.

## 2026-12-27: SQLite ideas and Markdown editing

- The editorial canvas now reads post statuses on open and checks for changes
  every 10 seconds without clearing an in-progress idea. Ideas are stored in
  `docs/blog-ideas.sqlite`; a transactional one-time import preserves any
  existing `docs/blog-ideas.json` data, and stale saves are rejected.
- Added a larger Markdown editor with formatting shortcuts and a sanitized
  preview. The legacy JSON remains as an unsynchronized backup.
- Baseline `npm test` passed 16 checks. After the change, `npm test` passed 18
  checks, including migration, conflict handling, and preview sanitization.
  Browser checks at 1100px and 390px covered long Markdown, preview, and live
  post updates while editing. The design detector returned no findings; the
  open canvas action returned two published posts and seven drafts.
- Standard site startup is unchanged. The canvas requires Node.js 22.13+.
  The SQLite database is repository-visible and must be committed to share
  changes; Git cannot merge concurrent edits to its binary file automatically.

## 2026-12-27: Blog editorial canvas

- Added the project-scoped Copilot canvas at `.github/extensions/blog-editorial/`.
  It reads post frontmatter and lets the author add, edit, and delete ideas in
  `docs/blog-ideas.json`, outside the public blog content collection.
- Baseline `npm test` initially could not find Astro; `npm ci --no-audit
  --no-fund` restored dependencies and all 15 existing checks passed.
- After implementation, `npm test` passed 16 checks. The canvas was discovered,
  opened, and refreshed through its runtime action, returning two published
  posts and seven drafts. Invalid open input and reserved action names were
  rejected. Desktop and mobile browser interactions were exercised with mocked
  storage; the storage test verifies persistence and stale-revision rejection.
- The design detector returned no findings; `git diff --check` passed. Standard
  startup remains `npm install` / `npm run dev`. Ideas are repository-visible
  and need committing to persist in Git. Revision checks detect stale saves,
  but simultaneous writes from separate processes are not locked.

## 2026-12-27: Favorite quote ticker

- Added “Make it work, make it right, make it fast.” to the quote list,
  attributed to Kent Beck. The phrase is commonly attributed to Beck, though
  an earlier 1983 version is credited to Stephen C. Johnson and Brian W. Kernighan.
- After the addition, all 19 production checks and all 5 quote-ticker
  Playwright checks passed; `git diff --check` passed.
- Added `QuoteTicker.astro` between posts and the reading list, with no heading
  or pause button. It spans the full column with 8px gaps to the surrounding
  hatch dividers; spacing outside the ticker remains unchanged.
- Uses 24px Georgia serif text and a seamless loop at 103.4px/second, matching
  the measured reference ticker on kitlangton.com. A ResizeObserver keeps the
  speed constant when the content or layout changes.
- The editable `quotes` array in `src/pages/blog/index.astro` contains the
  Welles quote, the user-provided Baudelaire quote, and “Make it work, make it
  right, make it fast,” commonly attributed to Kent Beck. Welles's attribution
  was checked against Henry Jaglom's reported account; the Baudelaire
  attribution is user-supplied and has not been independently verified.
- Hover pauses the animation. Keyboard focus or a tap reveals the full quotes;
  reduced motion and disabled JavaScript also use the static reading view.
  Duplicate animation content is hidden from screen readers.
- Verification: baseline `npm test` passed all 15 checks; final `npm test`
  passed all 16 checks. The quote ticker and affected hatch-divider Playwright
  suites passed all 9 checks, including 1600px, 740px, and 390px layouts,
  exact scrolling speed, serif sizing, edge-to-edge width, and 8px gaps.
  The local browser preview confirmed both quotes and the compact spacing.
  Touch-to-read and desktop/mobile captures were also checked. `git diff --check`
  passed; the design hook reported no deterministic issues.
- Standard startup remains `npm ci` / `npm run dev`; the local server is running
  on port 4321. No deployment was performed.
- Before pushing to `main`, rebased the quote ticker onto the newer editorial
  canvas and flow-draft changes. Preserved both feature rows and all progress
  entries when resolving the two documentation conflicts; code merged cleanly.
  Restored dependencies from the updated lockfile, then all 19 production checks
  and the 9 focused browser checks passed. The worktree was clean.

## 2026-12-17: Add Cabarete pin to dotted globe

- Added Cabarete, Dominican Republic (`19.7498°N, 70.4083°W`) to `GLOBE_PINS` in
  `src/utils/globeMath.ts` (10 city pins total).
- Updated `tests/site.test.mjs` pin count and city checks.
- `npm test` passed all 15 checks; `tests/browser/dot-globe.spec.mjs` passed.

## 2026-12-16: Blog browser tab title

- Renamed the `/blog/` browser tab title (and README heading) from `NG thoughts`
  to `Nico Grassetto`. Article titles, routes, and RSS are unchanged.
- `npm test` passed all 15 checks including the updated exact title assertion.
- Standard startup is unchanged.

## 2026-12-16: Interactive Three.js dotted globe on /blog/

- Added a full-column-width (`32rem`) interactive Three.js stipple globe component
  (`src/components/DotGlobe.astro`, `src/utils/dotGlobeScene.ts`, `src/utils/globeMath.ts`)
  at the bottom of Column 2 below `OPEN SOURCE` on `/blog/`.
- Generated a compact 4.5 KB Natural Earth 1:50m Fibonacci sphere land and coastline
  classification dataset (`src/data/earthDots.ts`) via `scripts/generate-earth-dots.mjs`
  (18,000 samples → 3,686 inland + 1,436 coastline dots, verified through the South Pole)
  paired with stippled graticule micro-dots and 9 interactive city pins (Brussels home
  beacon with pulse ring, Seattle, Venice, Padua, London, Tokyo, Osaka, Kyoto, Paris)
  with hover labels (clustering tight pairs like `Venice · Padua` and `Osaka · Kyoto`)
  and click-to-center.
- Removed the blue focus outline during pointer interaction (`stage.focus()` removed
  from `pointerdown`; stage/button focus uses subtle typographic cues).
- Implemented custom WebGL `ShaderMaterial` stipple points with translucent back-hemisphere
  depth attenuation (no opaque inner sphere), live UTC solar terminator twilight shading,
  smooth `data-theme` dark/light transitions using `NormalBlending`, pointer drag with
  exponential flick inertia, keyboard rotation (`Arrow` keys, `Space`, `Home`/`B`),
  click-to-recenter `BRU · HH:MM UTC` readout, `IntersectionObserver` lazy loading &
  off-screen pausing, `prefers-reduced-motion` support, and a static SVG WebGL fallback.
- Installed `three` (tree-shaken lazy chunk: 134.6 kB gzipped; initial page bootstrap
  0.87 kB gzipped) while keeping `/blog/` decoupled from the archived `public/assets/three.js`.
- Verification: `npm test` passed all 15 production checks (including Column 2 globe placement);
  `npm run test:code` passed all 23 Playwright checks (including desktop/mobile sizing,
  drag rotation, Brussels recenter, theme switching, keyboard controls, and reduced motion);
  Impeccable mechanical design detector reported `[]`; Chromium visual inspection confirmed
  dark/light desktop and mobile rendering with zero console/page errors.
- Standard startup is unchanged (`npm ci` / `npm run dev`). No deployment was performed;
  no known blockers.

## 2026-12-16: Reading list

- Added *Steal Like an Artist* by Austin Kleon to the blog reading list.
- `npm test` passed all 13 checks before and after the original change,
  including the rendered book title and author after the change.
- After rebasing onto `main` with the draft removals, all 14 production checks
  passed.
- Standard startup is unchanged.

## 2026-12-27: Preserve the flow draft's editorial direction

- Added a source-only editorial callout to the flow draft with the proposed
  central question, five-part structure, material to move out, and the tension
  between less micromanagement and more control. Article copy is unchanged.
- The note is an HTML comment, so it does not appear in the rendered article.
  No rewrite or research verification was performed.

## 2026-12-15: Copyedit and annotate the flow draft

- Corrected spelling, grammar, punctuation, and broken list formatting in
  `finding-flow-in-the-era-of-agentic-development.md`, preserving the author's
  arguments and leaving unfinished thoughts visibly incomplete.
- Added article-local highlights and a labelled key for flow and ownership,
  engineering responsibility, AI limitations, and practical workflow. The
  article remains a draft; its title, date, and route are unchanged.
- Baseline and final `npm test` passed all 14 production checks. Browser
  verification confirmed the corrected draft renders, all four highlight
  categories are present, and neither theme overflows at 390px or 1440px.
  Highlight contrast exceeded 9:1 in both themes. Desktop/mobile screenshots
  were reviewed; the design detector and `git diff --check` reported no issues.
- Astro emitted a duplicate-ID warning for this draft during the final build,
  but the build and checks passed. Paper claims and reference metadata were
  not fact-checked as part of this copyedit.
- Standard startup is unchanged. These draft edits have not been pushed.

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
# 2026-12-28: Add AI adoption sweet spot blog idea

- Added "Finding the sweet spot for AI adoption" to
  `docs/blog-ideas.sqlite`.
- Preserved the supplied note verbatim, including its original spelling and
  punctuation, as the idea's Markdown notes.
- Restored dependencies with `npm ci --no-audit --no-fund` after the baseline
  initially found `astro` unavailable.
- Final `npm test` passed all 19 checks.
- Next step: turn the idea into an outline or draft only when the author
  requests it.
