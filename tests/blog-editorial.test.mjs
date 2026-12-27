import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readState, saveIdeas } from "../.github/extensions/blog-editorial/store.mjs";

test("the editorial list follows post frontmatter and persists ideas safely", async (t) => {
    const root = await mkdtemp(join(tmpdir(), "blog-editorial-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, "src/content/blog"), { recursive: true });
    await mkdir(join(root, "docs"));
    await writeFile(join(root, "docs/blog-ideas.json"), "[]\n");
    await writeFile(join(root, "src/content/blog/draft.md"), '---\ntitle: "Draft: one"\ndate: "2026-01-02"\ndraft: true\n---\n');
    await writeFile(join(root, "src/content/blog/post.mdx"), '---\ntitle: Published\ndate: "2026-01-01"\n---\n');

    const state = await readState(root);
    assert.deepEqual(state.posts.map(({ title, status }) => [title, status]), [["Draft: one", "draft"], ["Published", "published"]]);
    const ideas = [{ id: "one", title: "First idea", notes: "Some notes" }];
    const saved = await saveIdeas(root, { ideas, revision: state.revision });
    assert.deepEqual((await readState(root)).ideas, ideas);
    await assert.rejects(saveIdeas(root, { ideas: [], revision: state.revision }), { code: "CONFLICT" });
    await assert.rejects(saveIdeas(root, { ideas: [{ id: "x", title: " ", notes: "" }], revision: saved.revision }), { code: "INVALID" });
    assert.deepEqual(JSON.parse(await readFile(join(root, "docs/blog-ideas.json"), "utf8")), ideas);
});
