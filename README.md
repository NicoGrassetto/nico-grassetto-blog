# Nico Grassetto

My personal website and blog, built with Astro. The homepage redirects directly to the blog, where I write about whatever catches my interest. Feel free to use the code as a template, removing my personal content first.

**Live site:** [www.nicograssetto.com](https://www.nicograssetto.com)

**Blog:** [www.nicograssetto.com/blog/](https://www.nicograssetto.com/blog/)

## Project Structure

```text
/
├── public/
│   ├── assets/          # Homepage styles, scripts, images, fonts, and licenses
│   └── case-studies/    # Static case-study pages with their original .html URLs
├── src/
│   ├── assets/          # Optimized images
│   ├── archive/         # Preserved landing page source, not published
│   ├── components/      # Astro components
│   ├── content/
│   │   └── blog/        # Blog posts (Markdown/MDX)
│   ├── layouts/         # Page layouts
│   ├── pages/           # Blog index, articles, about page, and RSS
│   └── utils/           # Utility functions
├── tests/               # Production URL, RSS, and asset regression checks
└── package.json
```

## Pages and Content

- `/` immediately redirects to `/blog/`, configured in [astro.config.mjs](astro.config.mjs). GitHub Pages serves Astro's generated zero-delay HTML redirect, not a server-side HTTP redirect.
- `/blog/` preserves the original three-column blog homepage, including the profile, projects, posts, reading list, and styling, in [src/pages/blog/index.astro](src/pages/blog/index.astro). The name in the introduction links to `/`, which redirects back to the blog.
- The quote ticker sits between posts and the reading list, without a heading or
  buttons. It spans the full column, with 8px gaps to its surrounding dividers.
  Add quotes and authors to the `quotes` array in `src/pages/blog/index.astro`.
  It uses 24px Georgia serif type and scrolls at approximately 103px/second,
  matching the measured ticker speed on kitlangton.com. Hover pauses scrolling;
  focusing or tapping the strip switches to a full, wrapped reading view.
  Reduced motion and disabled JavaScript use that static view automatically.
  The first quote is attributed to Orson Welles, as relayed by Henry Jaglom
  ([source and provenance](https://quoteinvestigator.com/2014/05/24/art-limit/)).
- `/blog/<slug>` keeps the existing article URLs. Posts remain in [src/content/blog/](src/content/blog/); do not rename existing slugs when reorganizing the site.
- `/feed` remains the RSS subscription URL, with unchanged article links and GUIDs.
- `/about` and the existing preview pages remain available.
- `/case-studies/*.html` serves the imported [case studies](public/case-studies/) without changing their URL format.

The former landing page is preserved in [src/archive/landing.astro](src/archive/landing.astro), outside Astro's routable `src/pages/` directory. It is not built or accessible through a public page URL. Its original runtime assets remain in `public/assets/` for reference, but are not loaded by the blog or articles. The landing page and its runtime assets were imported from [NicoGrassetto/homepage](https://github.com/NicoGrassetto/homepage/tree/130cbc1207c2c5b9e9f711e9cbd278372c7c067d).

The blog listing and RSS share [getPublishedPosts](src/utils/getPublishedPosts.ts). They exclude drafts and sort newest first. The existing development-only draft article previews remain unchanged.

## Editorial canvas

The project-scoped Copilot canvas **Blog editorial** loads published posts and
drafts directly from `src/content/blog/` and checks for changes every 10 seconds.
Open it by asking Copilot to open the blog editorial canvas. The Ideas section
provides a Markdown editor and preview; ideas are stored in the repository's
`docs/blog-ideas.sqlite` database and are not published as posts. The database
is visible to anyone with repository access, and changes must be committed to
persist in Git. SQLite files cannot be merged like text: coordinate edits
across branches and preserve both copies if there is a Git conflict.

Existing ideas in `docs/blog-ideas.json` are imported once into an empty
database, and that file is retained as a backup; later changes to the backup
are not synchronized. If both files contain ideas before migration, the
canvas reports a conflict rather than overwriting either file. SQLite detects
stale canvas edits; copy any unsaved text before refreshing after a conflict.

The extension lives in `.github/extensions/blog-editorial/`, requires Node.js
22.13 or later for `node:sqlite`, and needs the project dependencies installed
with `npm install` or `npm ci`.

Browser tests use a small article and code-panel fixture in `tests/fixtures/`,
served at `/__tests/article` only by the development server. It is not a blog
post and is never included in the production build.

## Commands

All commands are run from the root of the project:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build production site to `./dist/`               |
| `npm run preview`         | Preview build locally before deploying           |
| `npm test`                | Build and verify routes, RSS, assets, and links  |

## Deployment

The existing [GitHub Pages workflow](.github/workflows/deploy.yml) builds and deploys the entire site when changes are pushed to `main`, or when manually triggered. No second deployment or homepage-repository checkout is needed.

Keep the custom domain attached to this repository. [astro.config.mjs](astro.config.mjs) retains `site: 'https://www.nicograssetto.com'` and `base: '/'`; `/blog/` is a page route, not the site's base path. Preserve the existing apex/`www` domain handling rather than moving articles to another host.

Before publishing routing changes, run `npm test` and preview the homepage redirect, blog, article back links, and case studies. The archived landing page's navigation and contact form are no longer public. After deployment, verify the custom domain and any older `github.io` links that have been shared.

## Resources

- [Astro Documentation](https://docs.astro.build)

## License

The **code** (components, layouts, configurations) is available under the [MIT License](LICENSE) — use it freely as a template.

The **content** (blog posts, images, and written material in `src/content/`) is © Nico Grassetto. All rights reserved.

Third-party libraries and fonts in [public/assets/](public/assets/) retain their accompanying license notices.
