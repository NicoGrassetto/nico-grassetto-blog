import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

export function renderMarkdown(markdown) {
    return sanitizeHtml(marked.parse(markdown), {
        allowedTags: sanitizeHtml.defaults.allowedTags.filter((tag) => tag !== "img"),
        allowedAttributes: { a: ["href", "title"] },
    });
}
