import { describe, it, expect } from "vitest";

import { isExternalHref, rehypeGuestLinksNofollow } from "../src/utils/rehype/guestLinksNofollow.mjs";

const OWNER = { name: "Rehan Haider", slug: "rehan-haider" };

type Link = { type: "element"; tagName: "a"; properties: Record<string, unknown>; children: [] };

function link(href: string, rel?: unknown): Link {
    const properties: Record<string, unknown> = { href };
    if (rel !== undefined) properties.rel = rel;
    return { type: "element", tagName: "a", properties, children: [] };
}

function run(filePath: string, frontmatter: Record<string, unknown>, links: Link[]) {
    const tree = {
        type: "root",
        children: [{ type: "element", tagName: "p", properties: {}, children: links }],
    };
    const file = { history: [filePath], data: { astro: { frontmatter } } };
    rehypeGuestLinksNofollow({ owner: OWNER })(tree, file);
    return links.map((l) => l.properties.rel);
}

const POST = "/repo/web/src/content/posts/snippets/example.md";
const AUTHOR = "/repo/web/src/content/authors/someone.md";

describe("isExternalHref", () => {
    it("treats other sites as external and this site as internal", () => {
        expect(isExternalHref("https://example.com/page")).toBe(true);
        expect(isExternalHref("http://example.com")).toBe(true);
        expect(isExternalHref("//example.com/x")).toBe(true);
        expect(isExternalHref("https://cloudbytes.dev/snippets/x")).toBe(false);
        expect(isExternalHref("https://www.cloudbytes.dev/")).toBe(false);
        expect(isExternalHref("/snippets/x")).toBe(false);
        expect(isExternalHref("#heading")).toBe(false);
        expect(isExternalHref("mailto:someone@example.com")).toBe(false);
        expect(isExternalHref(undefined)).toBe(false);
    });
});

describe("rehypeGuestLinksNofollow", () => {
    it("adds nofollow to external links in a guest post", () => {
        const rels = run(POST, { author: "Guest Writer", authorSlug: "guest-writer" }, [
            link("https://vendor.example/product"),
            link("https://cloudbytes.dev/about"),
            link("/snippets/x"),
        ]);
        expect(rels).toEqual([["nofollow"], undefined, undefined]);
    });

    it("leaves the owner's posts unchanged", () => {
        const rels = run(POST, { author: "Rehan Haider", authorSlug: "rehan-haider" }, [link("https://docs.aws.amazon.com/")]);
        expect(rels).toEqual([undefined]);
    });

    it("treats a post with no author fields as the owner's", () => {
        expect(run(POST, {}, [link("https://docs.aws.amazon.com/")])).toEqual([undefined]);
    });

    it("treats a guest post that only sets author as a guest post", () => {
        expect(run(POST, { author: "Guest Writer" }, [link("https://vendor.example/")])).toEqual([["nofollow"]]);
    });

    it("keeps existing rel values and does not duplicate nofollow", () => {
        const rels = run(POST, { authorSlug: "guest-writer" }, [
            link("https://a.example/", ["noopener"]),
            link("https://b.example/", "noopener noreferrer"),
            link("https://c.example/", ["NoFollow"]),
        ]);
        expect(rels).toEqual([["noopener", "nofollow"], ["noopener", "noreferrer", "nofollow"], ["NoFollow"]]);
    });

    it("adds nofollow to external links in a guest author's bio, not the owner's", () => {
        expect(run(AUTHOR, { name: "Guest Writer", slug: "guest-writer" }, [link("https://vendor.example/")])).toEqual([["nofollow"]]);
        expect(run(AUTHOR, { name: "Rehan Haider", slug: "rehan-haider" }, [link("https://github.com/x")])).toEqual([undefined]);
    });

    it("fails on raw HTML links in a guest post, but not in the owner's", () => {
        const raw = (filePath: string, frontmatter: Record<string, unknown>) => () =>
            rehypeGuestLinksNofollow({ owner: OWNER })(
                { type: "root", children: [{ type: "raw", value: '<p><A HREF="https://vendor.example/">x</A></p>' }] },
                { history: [filePath], data: { astro: { frontmatter } } },
            );
        expect(raw(POST, { authorSlug: "guest-writer" })).toThrow(/Markdown links, not HTML <a> tags/);
        expect(raw(POST, { authorSlug: "rehan-haider" })).not.toThrow();
    });

    it("allows other raw HTML in a guest post", () => {
        const tree = { type: "root", children: [{ type: "raw", value: "<abbr>AWS</abbr><br/>" }] };
        const file = { history: [POST], data: { astro: { frontmatter: { authorSlug: "guest-writer" } } } };
        expect(() => rehypeGuestLinksNofollow({ owner: OWNER })(tree, file)).not.toThrow();
    });

    it("fails on a guest post written in MDX", () => {
        expect(() => run("/repo/web/src/content/posts/snippets/example.mdx", { authorSlug: "guest-writer" }, [])).toThrow(
            /must be Markdown \(\.md\), not MDX/,
        );
        expect(() => run("/repo/web/src/content/posts/snippets/example.mdx", { authorSlug: "rehan-haider" }, [])).not.toThrow();
    });

    it("ignores files outside posts and authors", () => {
        const rels = run("/repo/web/src/content/pages/about.md", { authorSlug: "guest-writer" }, [link("https://vendor.example/")]);
        expect(rels).toEqual([undefined]);
    });
});
