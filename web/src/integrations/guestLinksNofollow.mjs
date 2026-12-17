/**
 * Guest content must not pass search ranking to the sites it links to.
 *
 * Pages mark guest-written content with a `data-guest-content` attribute: the
 * post layout marks the whole article when the author isn't the site owner,
 * and the author page marks a guest author's bio and profile links.
 *
 * After the build, this integration reads every generated HTML page and adds
 * `nofollow` to the `rel` of every external link inside marked content. It
 * works on the final HTML, so it catches every way a link can get there:
 * Markdown links, raw HTML `<a>` tags, MDX/JSX and components. The owner's
 * pages carry no marker and are never rewritten.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "cheerio";

export const GUEST_CONTENT_ATTR = "data-guest-content";

const SITE_HOSTS = new Set(["cloudbytes.dev", "www.cloudbytes.dev"]);

export function isExternalHref(href) {
    if (typeof href !== "string") return false;
    const h = href.trim();
    if (!/^(https?:)?\/\//i.test(h)) return false;
    try {
        return !SITE_HOSTS.has(new URL(h, "https://cloudbytes.dev").hostname.toLowerCase());
    } catch {
        return false;
    }
}

/**
 * Returns the page with `nofollow` added to every external link inside marked
 * guest content, or null when the page needs no change.
 */
export function nofollowGuestLinks(html) {
    if (!html.includes(GUEST_CONTENT_ATTR)) return null;

    const $ = load(html);
    let changed = 0;
    $(`[${GUEST_CONTENT_ATTR}] a[href], [${GUEST_CONTENT_ATTR}] area[href]`).each((_, el) => {
        const link = $(el);
        if (!isExternalHref(link.attr("href"))) return;
        const tokens = (link.attr("rel") ?? "").split(/\s+/).filter(Boolean);
        if (tokens.some((t) => t.toLowerCase() === "nofollow")) return;
        link.attr("rel", [...tokens, "nofollow"].join(" "));
        changed += 1;
    });
    return changed ? $.html() : null;
}

async function listHtmlFiles(dir) {
    const entries = await readdir(dir, { withFileTypes: true, recursive: true });
    return entries.filter((e) => e.isFile() && e.name.endsWith(".html")).map((e) => path.join(e.parentPath ?? e.path, e.name));
}

export function guestLinksNofollow() {
    return {
        name: "guest-links-nofollow",
        hooks: {
            "astro:build:done": async ({ dir, logger }) => {
                const files = await listHtmlFiles(fileURLToPath(dir));
                let rewritten = 0;
                for (const file of files) {
                    const updated = nofollowGuestLinks(await readFile(file, "utf8"));
                    if (updated === null) continue;
                    await writeFile(file, updated);
                    rewritten += 1;
                }
                logger.info(`Made external links nofollow in guest content on ${rewritten} page(s).`);
            },
        },
    };
}
