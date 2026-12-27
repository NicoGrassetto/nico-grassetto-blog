# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The author uses an editorial tracker to review published posts, drafts, and
future ideas. The website presents the author's writing to readers.

## Product Purpose

The personal website and blog provide a place to share writing. The editorial
tracker provides an overview of writing at every stage.

## Capabilities and Constraints

- Blog posts live in `src/content/blog/`; draft posts are excluded from the
  public site and RSS feed.
- Ideas can be added and edited as Markdown in a repository SQLite database
  without publishing them.
- Existing article URLs and the standard Astro startup path must remain intact.

## Evidence on Hand

- The existing website and blog are documented in `README.md`.
- Published posts and drafts are stored in `src/content/blog/`.
