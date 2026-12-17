import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import { load } from "cheerio";

import { isExternalHref, nofollowGuestLinks } from "../src/integrations/guestLinksNofollow.mjs";
import { listHtmlPages, routeToDistPath } from "./testUtils";

function page(body: string) {
    return `<!DOCTYPE html><html><head><title>t</title></head><body>${body}</body></html>`;
}

function rels(html: string) {
    const $ = load(html);
    return $("a")
        .map((_, a) => $(a).attr("rel") ?? "(none)")
        .get();
}

describe("isExternalHref", () => {
    it("treats other sites as external and this site as internal", () => {
        expect(isExternalHref("https://example.com/page")).toBe(true);
        expect(isExternalHref("http://example.com")).toBe(true);
        expect(isExternalHref("//example.com/x")).toBe(true);
        expect(isExternalHref("HTTPS://EXAMPLE.COM")).toBe(true);
        expect(isExternalHref("https://cloudbytes.dev/snippets/x")).toBe(false);
        expect(isExternalHref("https://www.cloudbytes.dev/")).toBe(false);
        expect(isExternalHref("/snippets/x")).toBe(false);
        expect(isExternalHref("#heading")).toBe(false);
        expect(isExternalHref("mailto:someone@example.com")).toBe(false);
        expect(isExternalHref(undefined)).toBe(false);
    });
});

describe("nofollowGuestLinks", () => {
    it("leaves pages without guest content unchanged", () => {
        expect(nofollowGuestLinks(page('<article><a href="https://example.com">x</a></article>'))).toBeNull();
    });

    it("makes external links inside guest content nofollow, wherever they came from", () => {
        // Markdown links, raw HTML and MDX/JSX all end up as <a> tags in the page.
        const html = page(`
            <nav><a href="https://github.com/CloudBytesDotDev">site link</a></nav>
            <article data-guest-content>
                <p><a href="https://vendor.example/product">markdown link</a></p>
                <p><A HREF="https://raw.example/" REL="noopener">raw html link</A></p>
                <div><a href="//cdn.example/x" rel="noopener noreferrer">component link</a></div>
                <p><a href="https://cloudbytes.dev/about">own site</a> <a href="/snippets/x">relative</a></p>
                <map><area href="https://area.example/" alt="a"></map>
            </article>`);
        const out = nofollowGuestLinks(html);
        expect(out).not.toBeNull();
        expect(rels(out!)).toEqual(["(none)", "nofollow", "noopener nofollow", "noopener noreferrer nofollow", "(none)", "(none)"]);
        expect(load(out!)("area").attr("rel")).toBe("nofollow");
    });

    it("does not add nofollow twice", () => {
        const html = page('<article data-guest-content><a href="https://x.example" rel="NoFollow">x</a></article>');
        expect(nofollowGuestLinks(html)).toBeNull();
    });
});

describe("Built site", () => {
    it("has no unmarked external links missing nofollow inside guest content", async () => {
        for (const pageRel of await listHtmlPages()) {
            const html = await fs.readFile(routeToDistPath(`/${pageRel}`), "utf8");
            if (!html.includes("data-guest-content")) continue;
            const $ = load(html);
            $("[data-guest-content] a[href]").each((_, a) => {
                const href = $(a).attr("href");
                if (!isExternalHref(href)) return;
                expect(($(a).attr("rel") ?? "").toLowerCase().split(/\s+/), `${pageRel} ${href}`).toContain("nofollow");
            });
        }
    });
});
