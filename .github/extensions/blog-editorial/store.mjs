import { readFileSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { DatabaseSync } from "node:sqlite";
import * as yaml from "js-yaml";

const ideasPath = "docs/blog-ideas.sqlite";

function validateIdeas(ideas) {
    if (!Array.isArray(ideas) || ideas.some((idea) =>
        !idea || typeof idea.id !== "string" || !idea.id ||
        typeof idea.title !== "string" || !idea.title.trim() ||
        typeof idea.notes !== "string"
    ) || new Set(ideas.map((idea) => idea.id)).size !== ideas.length) {
        throw Object.assign(new Error("Ideas must have unique IDs, a title, and notes."), { code: "INVALID" });
    }
}

function openDatabase(root) {
    const db = new DatabaseSync(join(root, ideasPath));
    let transaction = false;
    try {
        db.exec("PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE");
        transaction = true;
        db.exec(`
            CREATE TABLE IF NOT EXISTS ideas (
                id TEXT PRIMARY KEY, title TEXT NOT NULL, notes TEXT NOT NULL, position INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        `);
        if (!db.prepare("SELECT value FROM metadata WHERE key = 'legacy_imported'").get()) {
            let legacy;
            try {
                legacy = readFileSync(join(root, "docs/blog-ideas.json"), "utf8");
            } catch (error) {
                if (error.code !== "ENOENT") throw error;
            }
            if (legacy !== undefined) {
                const ideas = JSON.parse(legacy);
                validateIdeas(ideas);
                if (ideas.length) {
                    if (db.prepare("SELECT COUNT(*) AS count FROM ideas").get().count) {
                        throw new Error("Cannot import legacy ideas into a non-empty database. Preserve both files and resolve the conflict manually.");
                    }
                    const insert = db.prepare("INSERT INTO ideas (id, title, notes, position) VALUES (?, ?, ?, ?)");
                    ideas.forEach((idea, index) => insert.run(idea.id, idea.title, idea.notes, index));
                    db.prepare("INSERT INTO metadata (key, value) VALUES ('legacy_imported', '1')").run();
                }
            }
        }
        db.prepare("INSERT OR IGNORE INTO metadata (key, value) VALUES ('revision', '0')").run();
        db.exec("COMMIT");
        return db;
    } catch (error) {
        if (transaction) db.exec("ROLLBACK");
        db.close();
        throw error;
    }
}

function getIdeas(db) {
    const ideas = db.prepare("SELECT id, title, notes FROM ideas ORDER BY position").all()
        .map(({ id, title, notes }) => ({ id, title, notes }));
    return { ideas, revision: db.prepare("SELECT value FROM metadata WHERE key = 'revision'").get().value };
}

export async function readPosts(root) {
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
    return posts;
}

export async function readState(root) {
    const posts = await readPosts(root);
    const db = openDatabase(root);
    try {
        db.exec("BEGIN");
        const result = getIdeas(db);
        db.exec("COMMIT");
        return { posts, ...result };
    } finally {
        db.close();
    }
}

export async function saveIdeas(root, payload) {
    if (!payload || typeof payload.revision !== "string") {
        throw Object.assign(new Error("Missing ideas revision."), { code: "INVALID" });
    }
    validateIdeas(payload.ideas);
    const db = openDatabase(root);
    let transaction = false;
    try {
        db.exec("BEGIN IMMEDIATE");
        transaction = true;
        const current = getIdeas(db);
        if (current.revision !== payload.revision) {
            throw Object.assign(new Error("Ideas changed elsewhere. Copy your changes, then refresh before saving."), { code: "CONFLICT" });
        }
        db.exec("DELETE FROM ideas");
        const insert = db.prepare("INSERT INTO ideas (id, title, notes, position) VALUES (?, ?, ?, ?)");
        payload.ideas.forEach(({ id, title, notes }, index) => insert.run(id, title.trim(), notes, index));
        db.prepare("UPDATE metadata SET value = CAST(value AS INTEGER) + 1 WHERE key = 'revision'").run();
        const result = getIdeas(db);
        db.exec("COMMIT");
        return result;
    } catch (error) {
        if (transaction) db.exec("ROLLBACK");
        throw error;
    } finally {
        db.close();
    }
}
