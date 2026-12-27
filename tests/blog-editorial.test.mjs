import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { readState, saveIdeas } from "../.github/extensions/blog-editorial/store.mjs";
import { renderMarkdown } from "../.github/extensions/blog-editorial/markdown.mjs";

test("the editorial list follows post frontmatter and persists ideas safely", async (t) => {
    const root = await mkdtemp(join(tmpdir(), "blog-editorial-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, "src/content/blog"), { recursive: true });
    await mkdir(join(root, "docs"));
    const legacy = [{ id: "legacy", title: "Existing idea", notes: "# Notes\n\n- Keep this" }];
    await writeFile(join(root, "docs/blog-ideas.json"), JSON.stringify(legacy));
    await writeFile(join(root, "src/content/blog/draft.md"), '---\ntitle: "Draft: one"\ndate: "2026-01-02"\ndraft: true\n---\n');
    await writeFile(join(root, "src/content/blog/post.mdx"), '---\ntitle: Published\ndate: "2026-01-01"\n---\n');

    const state = await readState(root);
    assert.deepEqual(state.posts.map(({ title, status }) => [title, status]), [["Draft: one", "draft"], ["Published", "published"]]);
    assert.deepEqual(state.ideas, legacy);
    const ideas = [{ id: "one", title: "First idea", notes: "# Markdown\n\n- Some notes" }];
    const saved = await saveIdeas(root, { ideas, revision: state.revision });
    assert.deepEqual((await readState(root)).ideas, ideas);
    const db = new DatabaseSync(join(root, "docs/blog-ideas.sqlite"), { readOnly: true });
    t.after(() => db.close());
    assert.deepEqual({ ...db.prepare("SELECT title, notes FROM ideas").get() }, { title: "First idea", notes: "# Markdown\n\n- Some notes" });
    await assert.rejects(saveIdeas(root, { ideas: [], revision: state.revision }), { code: "CONFLICT" });
    await assert.rejects(saveIdeas(root, { ideas: [{ id: "x", title: " ", notes: "" }], revision: saved.revision }), { code: "INVALID" });
    assert.deepEqual((await readState(root)).ideas, ideas);
});

test("legacy ideas never overwrite an existing SQLite database", async (t) => {
    const root = await mkdtemp(join(tmpdir(), "blog-editorial-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, "src/content/blog"), { recursive: true });
    await mkdir(join(root, "docs"));
    await writeFile(join(root, "docs/blog-ideas.json"), "[]");
    const initial = await readState(root);
    await saveIdeas(root, { revision: initial.revision, ideas: [{ id: "a", title: "SQLite", notes: "" }] });
    await writeFile(join(root, "docs/blog-ideas.json"), JSON.stringify([{ id: "b", title: "Legacy", notes: "" }]));
    await assert.rejects(readState(root), /Cannot import legacy ideas into a non-empty database/);
});

test("Markdown preview renders formatting without unsafe HTML or links", () => {
    const html = renderMarkdown("# Heading\n\n**bold**\n\n<script>alert(1)</script>\n\n[bad](javascript:alert(1))\n\n![remote](https://example.com/image.png)");
    assert.match(html, /<h1>Heading<\/h1>/);
    assert.match(html, /<strong>bold<\/strong>/);
    assert.doesNotMatch(html, /<script|javascript:|<img/i);
});
