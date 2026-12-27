import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createCanvas, joinSession } from "@microsoft/copilot-sdk/extension";
import manifest from "./extension.json" with { type: "json" };
import { readPosts, readState, saveIdeas } from "./store.mjs";
import { renderMarkdown } from "./markdown.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
const servers = new Map();
let writeQueue = Promise.resolve();

function json(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(data));
}

async function startServer() {
    const token = randomBytes(32).toString("hex");
    const server = createServer(async (req, res) => {
        try {
            if (req.headers.host !== `127.0.0.1:${server.address().port}`) {
                return json(res, 403, { error: "Invalid host." });
            }
            if (req.method === "GET" && req.url === "/") {
                res.writeHead(200, {
                    "Content-Type": "text/html; charset=utf-8",
                    "Cache-Control": "no-store",
                    "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'",
                    "X-Content-Type-Options": "nosniff",
                });
                res.end(html.replace("__CANVAS_TOKEN__", token));
            } else if (req.method === "GET" && req.url === "/api/state") {
                json(res, 200, await readState(root));
            } else if (req.method === "GET" && req.url === "/api/posts") {
                json(res, 200, await readPosts(root));
            } else if ((req.method === "PUT" && req.url === "/api/ideas") || (req.method === "POST" && req.url === "/api/preview")) {
                if (req.headers["x-canvas-token"] !== token || req.headers.origin !== `http://${req.headers.host}`) {
                    return json(res, 403, { error: "Request not authorized." });
                }
                let body = "";
                for await (const chunk of req) {
                    body += chunk;
                    if (body.length > 5_000_000) return json(res, 413, { error: "Request exceeds the 5 MB limit." });
                }
                const payload = JSON.parse(body);
                if (req.url === "/api/preview") {
                    if (typeof payload.notes !== "string") return json(res, 400, { error: "Markdown notes must be text." });
                    json(res, 200, { html: renderMarkdown(payload.notes) });
                } else {
                    const pending = writeQueue.then(() => saveIdeas(root, payload));
                    writeQueue = pending.catch(() => {});
                    json(res, 200, await pending);
                }
            } else {
                json(res, 404, { error: "Not found." });
            }
        } catch (error) {
            json(res, error.code === "CONFLICT" ? 409 : error instanceof SyntaxError || error.code === "INVALID" ? 400 : 500, { error: error.message });
        }
    });
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });
    return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

const [declaration] = manifest.canvases;
await joinSession({
    canvases: { definitions: [createCanvas({
        ...declaration,
        actions: declaration.actions.map((action) => ({
            ...action,
            handler: async () => readState(root),
        })),
        open: async ({ instanceId }) => {
            let entry = servers.get(instanceId);
            if (!entry) {
                entry = await startServer();
                servers.set(instanceId, entry);
            }
            return { title: declaration.displayName, url: entry.url };
        },
        onClose: async ({ instanceId }) => {
            const entry = servers.get(instanceId);
            if (entry) {
                servers.delete(instanceId);
                await new Promise((resolve, reject) => entry.server.close((error) => error ? reject(error) : resolve()));
            }
        },
    })] },
});
