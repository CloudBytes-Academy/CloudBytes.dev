/**
 * Guest posts must not pass search ranking to the sites they link to.
 *
 * Adds `nofollow` to the `rel` of every external link in a post, or an author
 * bio, written by anyone other than the site owner. The owner's own posts are
 * left unchanged.
 *
 * A post counts as the owner's only when its `authorSlug` is the owner's slug,
 * or when it has no `authorSlug` and its `author` is missing or is the owner's
 * name. Anything else is treated as a guest post, so a guest post that forgets
 * `authorSlug` still gets nofollow links.
 *
 * Only Markdown links can be checked this way. Raw HTML `<a>` tags and MDX
 * (JSX links, components) reach the page without passing through here, so the
 * build fails if guest content uses either.
 */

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

function filePathOf(file) {
    return String(file.history?.[0] ?? file.path ?? "").replaceAll("\\", "/");
}

function isGuestContent(file, owner) {
    const fm = file.data?.astro?.frontmatter ?? {};
    const filePath = filePathOf(file);

    if (filePath.includes("/content/posts/")) {
        if (fm.authorSlug) return fm.authorSlug !== owner.slug;
        return Boolean(fm.author) && fm.author !== owner.name;
    }
    if (filePath.includes("/content/authors/")) {
        return fm.slug !== owner.slug;
    }
    return false;
}

function addNofollow(node) {
    const rel = node.properties.rel;
    const tokens = Array.isArray(rel) ? rel.map(String) : typeof rel === "string" ? rel.split(/\s+/).filter(Boolean) : [];
    if (!tokens.some((t) => t.toLowerCase() === "nofollow")) tokens.push("nofollow");
    node.properties.rel = tokens;
}

const RAW_LINK = /<a[\s>/]/i;

function visit(node, fn) {
    fn(node);
    if (Array.isArray(node.children)) {
        for (const child of node.children) visit(child, fn);
    }
}

/**
 * @param {{ owner: { name: string; slug: string } }} options
 */
export function rehypeGuestLinksNofollow(options) {
    const owner = options?.owner;
    if (!owner?.slug || !owner?.name) {
        throw new Error("rehypeGuestLinksNofollow needs options.owner with name and slug");
    }

    return function (tree, file) {
        if (!isGuestContent(file, owner)) return;

        const filePath = filePathOf(file);
        if (filePath.endsWith(".mdx")) {
            throw new Error(`${filePath}: guest posts must be Markdown (.md), not MDX, so their links can be made nofollow.`);
        }

        visit(tree, (node) => {
            if (node.type === "raw" && RAW_LINK.test(String(node.value ?? ""))) {
                throw new Error(
                    `${filePath}: guest posts must use Markdown links, not HTML <a> tags, so their links can be made nofollow.`,
                );
            }
            if (node.type === "element" && node.tagName === "a") {
                node.properties ??= {};
                if (isExternalHref(node.properties.href)) addNofollow(node);
            }
        });
    };
}
