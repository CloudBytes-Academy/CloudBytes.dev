import crypto from "node:crypto";
import { realpathSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { algoliasearch } from "algoliasearch";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, "..");
const POSTS_ROOT = path.join(WEB_ROOT, "src", "content", "posts");

function sha256(value) {
    return crypto.createHash("sha256").update(String(value), "utf8").digest("hex");
}

async function pathExists(p) {
    try {
        await fs.access(p);
        return true;
    } catch {
        return false;
    }
}

async function loadDotEnv(dotEnvPath, { override = false } = {}) {
    if (!(await pathExists(dotEnvPath))) return;
    const text = await fs.readFile(dotEnvPath, "utf8");
    for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const idx = line.indexOf("=");
        if (idx === -1) continue;
        const key = line.slice(0, idx).trim();
        const value = line.slice(idx + 1).trim();
        if (override || !process.env[key]) process.env[key] = value;
    }
}

async function walkMarkdownFiles(dir) {
    const out = [];

    async function walk(current) {
        const entries = await fs.readdir(current, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) {
                await walk(full);
                continue;
            }
            if (entry.isFile() && /\.(md|mdx)$/i.test(entry.name)) out.push(full);
        }
    }

    if (await pathExists(dir)) await walk(dir);
    return out;
}

function parseScalar(raw) {
    const v = raw.trim();
    if (v === "true") return true;
    if (v === "false") return false;
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    if (v.startsWith('"')) {
        try {
            return JSON.parse(v);
        } catch {
            return v;
        }
    }
    return v;
}

function parseFrontmatter(text) {
    const match = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/m.exec(text);
    if (!match) return { data: {}, body: text };

    const yaml = match[1];
    const body = match[2] ?? "";

    const lines = yaml.split(/\r?\n/);
    const data = {};

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) continue;
        const keyMatch = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
        if (!keyMatch) continue;

        const key = keyMatch[1];
        const rest = keyMatch[2] ?? "";

        if (rest.trim() === "") {
            // array block
            const items = [];
            for (let j = i + 1; j < lines.length; j++) {
                const next = lines[j];
                const itemMatch = /^\s*-\s*(.*)$/.exec(next);
                if (!itemMatch) break;
                items.push(parseScalar(itemMatch[1]));
                i = j;
            }
            data[key] = items;
        } else {
            data[key] = parseScalar(rest);
        }
    }

    return { data, body };
}

// A link or image destination: `(url)`, `(url "title")` or `(<url>)`. A bare
// url may hold one level of balanced parentheses, as in `(Foo_(bar).png)`.
const LINK_DESTINATION = String.raw`\((?:<[^>\n]*>|[^()\s]*(?:\([^()\s]*\)[^()\s]*)*)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?[ \t]*\)`;
const IMAGE = new RegExp(String.raw`!\[[^\]]*\]` + LINK_DESTINATION, "g");
// Link text holds no brackets, so the innermost of nested links matches first.
const LINK = new RegExp(String.raw`\[([^[\]]*)\]` + LINK_DESTINATION, "g");

// An HTML open or closing tag, as CommonMark reads raw HTML: `<region>` and
// `<img src="a.png" />` are tags; `<today's date>` and `x <y ... >` are text.
const ATTRIBUTE = String.raw`\s+[A-Za-z_:][\w.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>\x60]+))?`;
const HTML_TAG = new RegExp(String.raw`<[A-Za-z][A-Za-z0-9-]*(?:${ATTRIBUTE})*\s*\/?>|<\/[A-Za-z][A-Za-z0-9-]*\s*>`, "g");

// A line that opens a fenced code block: blockquote markers, then indent and
// list markers, then ``` or ~~~ (three or more) and an info string. A ```
// fence's info string has no backticks; a ~~~ fence's may.
const FENCE_OPENER = /^((?:[ \t]*> ?)*)([ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)*)(([`~])\4{2,})(?:(?<=~).*|[^`]*)$/;

const indentWidth = (s) => s.replace(/\t/g, "    ").length;

/** Removes `depth` blockquote markers from a line, or returns null if it has fewer. */
function unquote(line, depth) {
    let rest = line;
    for (let level = 0; level < depth; level++) {
        const marker = /^[ \t]*> ?/.exec(rest);
        if (!marker) return null;
        rest = rest.slice(marker[0].length);
    }
    return rest;
}

/**
 * Drops fenced code blocks, line by line. A block ends at a closing fence of
 * the same kind and at least the same length, or where its container ends:
 * at a line with fewer `>` markers for a fence in a blockquote, and at a
 * non-blank line indented less than the fence for a fence that is indented
 * or opened on a list item's line. A top-level fence left open runs to the
 * end, as it does on the page.
 */
function stripFencedCode(text) {
    const lines = text.split("\n");
    const kept = [];
    for (let i = 0; i < lines.length; i++) {
        const opener = FENCE_OPENER.exec(lines[i]);
        if (!opener) {
            kept.push(lines[i]);
            continue;
        }
        const [, quotes, lead, fence] = opener;
        const depth = quotes.split(">").length - 1;
        const indent = indentWidth(lead);
        kept.push("");

        let next = i + 1;
        for (; next < lines.length; next++) {
            const rest = unquote(lines[next], depth);
            // The blockquote ended: this line is not code.
            if (rest === null) break;
            const content = rest.trim();
            // The closing fence, at any indent: it belongs to the block.
            if (content.length >= fence.length && [...content].every((c) => c === fence[0])) {
                next++;
                break;
            }
            // The list item ended: this line is not code.
            if (indent > 0 && content && indentWidth(/^[ \t]*/.exec(rest)[0]) < indent) break;
        }
        i = next - 1;
    }
    return kept.join("\n");
}

/** Replaces until nothing changes, for constructs that nest. */
function replaceNested(text, pattern, replacement) {
    let previous;
    do {
        previous = text;
        text = text.replace(pattern, replacement);
    } while (text !== previous);
    return text;
}

/**
 * Reduces a post's Markdown body to the text a reader sees, for the search
 * index. Code, HTML comments and tags, URLs, images and Markdown syntax are
 * dropped. Link text and the text of admonitions are kept.
 */
export function stripMarkdown(md) {
    let text = stripFencedCode(String(md ?? "").replace(/\r\n?/g, "\n"))
        // Inline code. It can wrap onto the next line, but not past a blank line.
        .replace(/`[^`\n]*(?:\n(?![ \t>]*\n)[^`\n]*)*`/g, " ")
        // HTML comments, such as <!-- prettier-ignore -->. One left open hides
        // the rest of the page, so it runs to the end.
        .replace(/<!--[\s\S]*?(?:-->|$)/g, " ")
        // Script and style elements with their contents, then any other tag.
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
        .replace(HTML_TAG, " ")
        // The Pelican [TOC] marker on a line of its own.
        .replace(/^[ \t]*\[TOC\][ \t]*$/gim, " ")
        // Blockquote markers, nested ones too.
        .replace(/^[ \t]*(?:>[ \t]?)+/gm, "")
        // `!!! kind "Text"`: drop the marker and the kind, whose label the
        // page shows as the box title. Keep the text, without its quotes:
        // the page shows it as the first line of the box's body.
        .replace(/^[ \t]*!!![ \t]*[\w-]+[ \t]*(["“”‘’']?)(.*)$/gm, (_, quote, text) =>
            quote ? text.replace(/[ \t]*["“”‘’'][ \t]*$/, "") : text,
        )
        // Heading markers.
        .replace(/^[ \t]*#{1,6}(?=[ \t]|$)[ \t]*/gm, "")
        // Bullet list markers, then lines of only rule or table-delimiter
        // characters (---, ***, ===, |---|:---:|).
        .replace(/^[ \t]*[-*+][ \t]+/gm, "")
        .replace(/^[ \t|:*_=-]+$/gm, " ")
        // Images, alt text and all.
        .replace(IMAGE, " ");

    // Links, keeping their text: `[**Using [uv](url)**](#uv)` reads "Using uv".
    text = replaceNested(text, LINK, "$1");

    return (
        text
            // Autolinks and bare URLs.
            .replace(/<(?:https?|ftp|mailto):[^\s<>]*>/gi, " ")
            .replace(/\b(?:https?|ftp):\/\/[^\s<>]*/gi, " ")
            // Emphasis and strikethrough markers, then table cell borders. An
            // underscore inside a word, as in snake_case, is not a marker, and
            // neither is a character escaped with a backslash.
            .replace(/(?<!\\)[*~]+/g, "")
            .replace(/(?<![\\\p{L}\p{N}])_+|(?<!\\)_+(?![\p{L}\p{N}])/gu, "")
            .replace(/(?<!\\)\|/g, " ")
            // A backslash that ends a line is a line break. One before
            // punctuation escapes it: `\_\_init\_\_.py` reads "__init__.py".
            .replace(/(?<!\\)\\$/gm, " ")
            .replace(/\\([!-\/:-@[-`{-~])/g, "$1")
            .replace(/\s+/g, " ")
            .trim()
    );
}

/**
 * Builds one record per published post, from the Markdown files alone. Makes
 * no network call.
 */
export async function buildRecords(postsRoot = POSTS_ROOT) {
    const files = await walkMarkdownFiles(postsRoot);

    const records = [];
    for (const filePath of files) {
        const text = await fs.readFile(filePath, "utf8");
        const { data, body } = parseFrontmatter(text);
        if (data.draft) continue;

        const title = data.title;
        const slug = data.slug;
        const category = data.category;
        const categorySlug = data.categorySlug;
        const tags = Array.isArray(data.tags) ? data.tags : [];

        if (!title || !slug || !category || !categorySlug) continue;

        const cat = String(categorySlug).replace(/^\/+/, "").replace(/\/+$/, "");
        const s = String(slug).replace(/^\/+/, "").replace(/\/+$/, "");
        // Firebase Hosting is `trailingSlash: false`; index URLs without one
        // so search-result clicks don't trigger a 301 redirect.
        const url = `/${cat}/${s}`;
        const content = stripMarkdown(body).slice(0, 20000);

        records.push({
            title,
            slug,
            url,
            tags,
            content,
            category,
            objectID: sha256(slug),
        });
    }

    return records;
}

async function main() {
    // Load local env for convenience (CI should set env explicitly)
    await loadDotEnv(path.join(WEB_ROOT, ".env"));
    await loadDotEnv(path.join(WEB_ROOT, ".env.local"), { override: true });

    const appId = process.env.PUBLIC_ALGOLIA_APP_ID;
    const indexName = process.env.PUBLIC_ALGOLIA_INDEX_NAME;
    const adminKey = process.env.ALGOLIA_ADMIN_API_KEY;

    if (!appId || !indexName || !adminKey) {
        console.error("Missing required env vars: PUBLIC_ALGOLIA_APP_ID, PUBLIC_ALGOLIA_INDEX_NAME, ALGOLIA_ADMIN_API_KEY");
        process.exitCode = 1;
        return;
    }

    const records = await buildRecords();

    console.log(`Indexing ${records.length} records to Algolia index "${indexName}"...`);
    const client = algoliasearch(appId, adminKey);

    // Ensure deleted/renamed slugs don't linger and cause 404s.
    // algoliasearch v5 removed initIndex; indexing ops are on the client.
    if (typeof client.replaceAllObjects === "function") {
        await client.replaceAllObjects({
            indexName,
            objects: records,
            scopes: ["settings", "synonyms", "rules"],
        });
    } else {
        // Fallback for older clients (v4-style).
        await client.clearObjects({ indexName });
        await client.saveObjects({ indexName, objects: records });
    }
    console.log("Done.");
}

/** True when Node runs this file (`node scripts/algolia-index.mjs`), false when a test imports it. */
function isEntryPoint() {
    if (!process.argv[1]) return false;
    try {
        return realpathSync(process.argv[1]) === realpathSync(__filename);
    } catch {
        return false;
    }
}

if (isEntryPoint()) {
    main().catch((err) => {
        console.error(err);
        process.exitCode = 1;
    });
}
