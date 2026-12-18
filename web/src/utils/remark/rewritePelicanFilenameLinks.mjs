import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMarkdownProcessor, parseFrontmatter as stripFrontmatter } from "@astrojs/markdown-remark";
import { remarkPelicanAdmonitionBlocks } from "./pelicanAdmonitionBlocks.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveWebRoot() {
    const candidates = [
        process.cwd(),
        path.resolve(__dirname, "../../.."),
        path.resolve(__dirname, "../../../.."),
        path.resolve(__dirname, "../../../../.."),
    ];

    for (const candidate of candidates) {
        if (!candidate) continue;
        try {
            const hasAstroConfig = fs.existsSync(path.join(candidate, "astro.config.mjs"));
            const hasSrc = fs.existsSync(path.join(candidate, "src"));
            const hasPublic = fs.existsSync(path.join(candidate, "public"));
            if (hasAstroConfig && hasSrc && hasPublic) return candidate;
        } catch {
            // ignore
        }
    }

    return path.resolve(__dirname, "../../..");
}

const WEB_ROOT = resolveWebRoot();
const POSTS_ROOT = path.join(WEB_ROOT, "src", "content", "posts");
const PAGES_ROOT = path.join(WEB_ROOT, "src", "content", "pages");
const IMAGES_ROOT = path.join(WEB_ROOT, "public", "images");
const CONTENT_POST_ROOTS = [POSTS_ROOT, path.join(WEB_ROOT, "content", "posts")];

function walkMarkdownFilesSync(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;

    const walk = (current) => {
        const entries = fs.readdirSync(current, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) {
                walk(full);
                continue;
            }
            if (entry.isFile() && /\.(md|mdx)$/i.test(entry.name)) out.push(full);
        }
    };

    walk(dir);
    return out;
}

function walkImageFiles(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;

    const walk = (current) => {
        const entries = fs.readdirSync(current, { withFileTypes: true });
        for (const entry of entries) {
            const full = path.join(current, entry.name);
            const relative = path.relative(IMAGES_ROOT, full).replace(/\\/g, "/");
            if (entry.isDirectory()) {
                walk(full);
                continue;
            }
            out.push(relative);
        }
    };

    walk(dir);
    return out;
}

function normalizeImagePath(value) {
    return String(value ?? "")
        .replace(/\\/g, "/")
        .replace(/^\/+/, "")
        .replace(/\/+/g, "/");
}

function parseScalar(raw) {
    const v = String(raw ?? "").trim();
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
    const match = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/m.exec(String(text ?? ""));
    if (!match) return { data: {}, body: String(text ?? "") };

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

function normalizeSlugSegment(value) {
    return String(value ?? "")
        .trim()
        .replace(/^\/+/, "")
        .replace(/\/+$/, "");
}

function buildFilenameIndex() {
    const urls = new Map();
    const paths = new Map();

    for (const filePath of walkMarkdownFilesSync(POSTS_ROOT)) {
        const text = fs.readFileSync(filePath, "utf8");
        const { data } = parseFrontmatter(text);
        const categorySlug = normalizeSlugSegment(data.categorySlug);
        const slug = normalizeSlugSegment(data.slug);

        if (!categorySlug || !slug) continue;
        const url = `/${categorySlug}/${slug}`;
        urls.set(path.basename(filePath), url);
        paths.set(path.basename(filePath), filePath);
    }

    for (const filePath of walkMarkdownFilesSync(PAGES_ROOT)) {
        const text = fs.readFileSync(filePath, "utf8");
        const { data } = parseFrontmatter(text);
        const slug = normalizeSlugSegment(data.slug);
        if (!slug) continue;
        const url = `/${slug}`;
        urls.set(path.basename(filePath), url);
        paths.set(path.basename(filePath), filePath);
    }

    return { urls, paths };
}

const { urls: FILENAME_TO_URL, paths: FILENAME_TO_PATH } = buildFilenameIndex();
const IMAGE_PATHS = new Set(walkImageFiles(IMAGES_ROOT).map(normalizeImagePath));

/**
 * Resolve a Pelican `{filename}` link to its site URL, the Markdown file it points at, and its `#fragment` ("" when
 * the link has none).
 */
function resolvePelicanFilenameLink(url) {
    const raw = String(url ?? "");

    let rest = "";
    if (raw.startsWith("{filename}")) rest = raw.slice("{filename}".length);
    else if (raw.toLowerCase().startsWith("%7bfilename%7d")) rest = raw.slice("%7Bfilename%7D".length);
    else return null;

    rest = rest.replace(/^\/+/, "");

    const hashIdx = rest.indexOf("#");
    const targetPart = hashIdx >= 0 ? rest.slice(0, hashIdx) : rest;
    const rawFragment = hashIdx >= 0 ? rest.slice(hashIdx) : "";

    const targetFile = path.posix.basename(targetPart.replace(/\\/g, "/"));
    const mapped = FILENAME_TO_URL.get(targetFile);
    if (!mapped) return null;

    let fragment = rawFragment;
    if (fragment.startsWith("##")) fragment = `#${fragment.replace(/^#+/, "")}`;

    return { url: `${mapped}${fragment}`, targetPath: FILENAME_TO_PATH.get(targetFile), fragment };
}

function splitUrlAndSuffix(raw) {
    const queryIdx = raw.indexOf("?");
    const hashIdx = raw.indexOf("#");
    const sentinel = Number.MAX_SAFE_INTEGER;
    const cutIdx = Math.min(queryIdx >= 0 ? queryIdx : sentinel, hashIdx >= 0 ? hashIdx : sentinel);
    if (cutIdx === sentinel) return { path: raw, suffix: "" };
    return { path: raw.slice(0, cutIdx), suffix: raw.slice(cutIdx) };
}

function safeDecode(value) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

function getCategoryFromFilePath(filePath = "") {
    const normalized = path.resolve(filePath);
    for (const root of CONTENT_POST_ROOTS) {
        const rel = path.relative(root, normalized);
        if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) continue;
        const segments = rel.split(path.sep).filter(Boolean);
        if (segments.length >= 2) return segments[0];
    }
    return "";
}

function hasImage(relativePath) {
    return IMAGE_PATHS.has(normalizeImagePath(relativePath));
}

function rewriteImageAssetUrl(url, filePath) {
    const raw = String(url ?? "");
    if (!raw || !(raw.startsWith("/images/") || raw.startsWith("images/"))) return null;

    const normalizedRaw = raw.startsWith("/") ? raw : `/${raw}`;
    const { path: imagePath, suffix } = splitUrlAndSuffix(normalizedRaw);
    const remainder = imagePath.slice("/images/".length);
    if (!remainder) return null;

    const segments = remainder
        .split("/")
        .map((segment) => safeDecode(segment))
        .filter(Boolean);

    if (!segments.length) return null;

    const fileName = segments.at(-1);

    // /images/foo.png -> if root asset exists keep as-is
    if (segments.length === 1) {
        if (hasImage(fileName)) return null;

        // If the asset only exists under the post's category folder, rewrite to that.
        const category = getCategoryFromFilePath(filePath);
        if (category && hasImage(path.posix.join(category, fileName))) {
            return `/images/${category}/${fileName}${suffix}`;
        }
        return null;
    }

    // /images/<folder>/<file> style
    const asGiven = normalizeImagePath(segments.join("/"));
    if (hasImage(asGiven)) return null;

    // If the asset exists at root, normalize to root url.
    if (hasImage(fileName)) return `/images/${fileName}${suffix}`;

    // If the asset exists under the post category folder (but the URL used a different folder), rewrite to category.
    const category = getCategoryFromFilePath(filePath);
    if (category && category !== segments[0] && hasImage(path.posix.join(category, fileName))) {
        return `/images/${category}/${fileName}${suffix}`;
    }

    return null;
}

function walkTree(node, visit) {
    if (!node || typeof node !== "object") return;
    visit(node);
    const children = node.children;
    if (Array.isArray(children)) {
        for (const child of children) walkTree(child, visit);
    }
}

// Heading IDs come from Astro's own Markdown renderer (github-slugger, run after GFM and smartypants), so they are the
// `id` attributes the build emits. It parses admonition bodies as the build does, since a body can hold a heading.
// Syntax highlighting is off because it cannot change a heading ID.
let headingRenderer;

// Takes a Markdown body without frontmatter: a body may open with a `---` rule that is not frontmatter.
async function headingIdsFromMarkdown(body) {
    headingRenderer ??= createMarkdownProcessor({ syntaxHighlight: false, remarkPlugins: [remarkPelicanAdmonitionBlocks] });
    const renderer = await headingRenderer;
    const { metadata } = await renderer.render(body);
    return new Set(metadata.headings.map((heading) => heading.slug));
}

// Keyed by file path; re-read when the file changes, so `astro dev` sees renamed headings.
const HEADING_IDS_BY_FILE = new Map();

function headingIdsForFile(filePath) {
    const { mtimeMs } = fs.statSync(filePath);
    const cached = HEADING_IDS_BY_FILE.get(filePath);
    if (cached && cached.mtimeMs === mtimeMs) return cached.ids;

    const ids = headingIdsFromMarkdown(stripFrontmatter(fs.readFileSync(filePath, "utf8")).content);
    HEADING_IDS_BY_FILE.set(filePath, { mtimeMs, ids });
    return ids;
}

// Astro hands the plugin the body with its frontmatter removed and its whitespace trimmed, so node positions start
// after them. Add those lines back so an error names the line an author sees in the file.
function frontmatterLineOffset(file, filePath) {
    try {
        const raw = fs.readFileSync(filePath, "utf8");
        const body = String(file);
        const start = body ? raw.lastIndexOf(body) : -1;
        if (start < 0) return 0;
        return raw.slice(0, start).split("\n").length - 1;
    } catch {
        return 0;
    }
}

function displayPath(filePath) {
    if (!filePath) return "Markdown file";
    return path.relative(WEB_ROOT, filePath).replace(/\\/g, "/");
}

/**
 * Fail on a link whose `#fragment` matches no heading ID: same-page `#fragment` links against this file's headings,
 * `{filename}target.md#fragment` links against the target's.
 */
async function assertAnchorsExist(anchors, file, filePath) {
    let ownIds;
    const failures = [];
    const lineOffset = frontmatterLineOffset(file, filePath);

    for (const anchor of anchors) {
        let ids;
        if (anchor.targetPath) {
            ids = await headingIdsForFile(anchor.targetPath);
        } else {
            ownIds ??= headingIdsFromMarkdown(String(file));
            ids = await ownIds;
        }

        const id = safeDecode(anchor.fragment.slice(1));
        if (ids.has(id)) continue;

        const where = anchor.targetPath ? `in ${displayPath(anchor.targetPath)}` : "on this page";
        const line = anchor.line ? anchor.line + lineOffset : "?";
        failures.push(`  line ${line}: (${anchor.url}) has no heading with id "${id}" ${where}`);
    }

    if (failures.length) {
        throw new Error(`Broken internal anchor in ${displayPath(filePath)}:\n${failures.join("\n")}`);
    }
}

export function remarkRewritePelicanFilenameLinks() {
    return async (tree, file) => {
        const filePath = String(file?.history?.[0] ?? file?.path ?? "");
        const anchors = [];

        walkTree(tree, (node) => {
            if (!node || typeof node !== "object") return;
            const type = node.type;
            if (type !== "link" && type !== "image") return;
            if (typeof node.url !== "string") return;

            const line = node.position?.start?.line;

            if (type === "link" && node.url.startsWith("#")) {
                anchors.push({ url: node.url, fragment: node.url, targetPath: null, line });
                return;
            }

            const resolved = resolvePelicanFilenameLink(node.url);
            if (resolved) {
                if (type === "link" && resolved.fragment) {
                    anchors.push({ url: node.url, fragment: resolved.fragment, targetPath: resolved.targetPath, line });
                }
                node.url = resolved.url;
                return;
            }

            const imageMapped = rewriteImageAssetUrl(node.url, filePath);
            if (imageMapped) {
                node.url = imageMapped;
            }
        });

        if (anchors.length) await assertAnchorsExist(anchors, file, filePath);
    };
}
