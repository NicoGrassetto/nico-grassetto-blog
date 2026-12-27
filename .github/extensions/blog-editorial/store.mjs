import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import * as yaml from "js-yaml";

const ideasPath = "docs/blog-ideas.json";
const revisionOf = (text) => createHash("sha256").update(text).digest("hex");

async function readIdeas(root) {
    const text = await readFile(join(root, ideasPath), "utf8");
    const ideas = JSON.parse(text);
    validateIdeas(ideas);
    return { ideas, revision: revisionOf(text) };
}

function validateIdeas(ideas) {
    if (!Array.isArray(ideas) || ideas.some((idea) =>
        !idea || typeof idea.id !== "string" || !idea.id ||
        typeof idea.title !== "string" || !idea.title.trim() ||
        typeof idea.notes !== "string"
    ) || new Set(ideas.map((idea) => idea.id)).size !== ideas.length) {
        throw Object.assign(new Error("Ideas must have unique IDs, a title, and notes."), { code: "INVALID" });
    }
}

export async function readState(root) {
    const directory = join(root, "src/content/blog");
    async function postFiles(folder) {
        const entries = await readdir(folder, { withFileTypes: true });
        const files = await Promise.all(entries.map((entry) => {
            const path = join(folder, entry.name);
            return entry.isDirectory() ? postFiles(path) : entry.isFile() && /\.mdx?$/.test(entry.name) ? [path] : [];
        }));
        return files.flat();
    }
    const files = await postFiles(directory);
    const posts = await Promise.all(files.map(async (path) => {
        const text = await readFile(path, "utf8");
        const frontmatter = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
        if (!frontmatter) throw new Error(`Missing frontmatter: ${relative(root, path)}`);
        const data = yaml.load(frontmatter[1], { schema: yaml.JSON_SCHEMA });
        if (!data || typeof data.title !== "string" || typeof data.date !== "string" ||
            (data.draft !== undefined && typeof data.draft !== "boolean")) {
            throw new Error(`Invalid post metadata: ${relative(root, path)}`);
        }
        return { title: data.title, date: data.date, status: data.draft ? "draft" : "published", path: relative(root, path) };
    }));
    posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
    return { posts, ...await readIdeas(root) };
}

export async function saveIdeas(root, payload) {
    if (!payload || typeof payload.revision !== "string") {
        throw Object.assign(new Error("Missing ideas revision."), { code: "INVALID" });
    }
    validateIdeas(payload.ideas);
    const current = await readIdeas(root);
    if (current.revision !== payload.revision) {
        throw Object.assign(new Error("Ideas changed elsewhere. Refresh before saving."), { code: "CONFLICT" });
    }
    const text = `${JSON.stringify(payload.ideas.map(({ id, title, notes }) => ({ id, title: title.trim(), notes })), null, 2)}\n`;
    const target = join(root, ideasPath);
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporary, text, { flag: "wx" });
        await rename(temporary, target);
    } finally {
        await unlink(temporary).catch((error) => { if (error.code !== "ENOENT") throw error; });
    }
    return { ideas: JSON.parse(text), revision: revisionOf(text) };
}
