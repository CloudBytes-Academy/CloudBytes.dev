import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs/promises";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { load } from "cheerio";

import { remarkPelicanAdmonitionBlocks } from "../src/utils/remark/pelicanAdmonitionBlocks.mjs";
import { remarkRewritePelicanFilenameLinks } from "../src/utils/remark/rewritePelicanFilenameLinks.mjs";
import { rehypePelicanAdmonitions } from "../src/utils/rehype/pelicanAdmonitions.mjs";
import { listHtmlPages, routeToDistPath } from "./testUtils";

type Renderer = Awaited<ReturnType<typeof createMarkdownProcessor>>;

let withPlugins: Renderer;
let withoutPlugins: Renderer;

beforeAll(async () => {
    // Same defaults as the site (GFM and smartypants on), without highlighting noise.
    withPlugins = await createMarkdownProcessor({
        remarkPlugins: [remarkPelicanAdmonitionBlocks],
        rehypePlugins: [rehypePelicanAdmonitions],
        syntaxHighlight: false,
    });
    withoutPlugins = await createMarkdownProcessor({ syntaxHighlight: false });
});

async function render(markdown: string) {
    return (await withPlugins.render(markdown)).code;
}

async function admonitions(markdown: string) {
    const $ = load(await render(markdown));
    return $(".cb-admonition")
        .map((_, el) => ({
            className: $(el).attr("class"),
            title: $(el).children(".cb-admonition-title").text(),
            content: $(el).children(".cb-admonition-content"),
        }))
        .get();
}

describe("Pelican admonitions", () => {
    it("renders single-line quoted text as the body, under the fixed title for the kind", async () => {
        const [box, ...rest] = await admonitions('!!! note "Use the newer installer."');
        expect(rest).toHaveLength(0);
        expect(box.className).toBe("cb-admonition cb-admonition-note");
        expect(box.title).toBe("Note");
        expect(box.content.html()).toBe("<p>Use the newer installer.</p>");
    });

    it("renders single-line unquoted text, and maps each kind to its class and title", async () => {
        const cases: Array<[string, string, string]> = [
            ["warning", "cb-admonition-warning", "Warning"],
            ["tip", "cb-admonition-tip", "Tip"],
            ["danger", "cb-admonition-danger", "Danger"],
            ["error", "cb-admonition-danger", "Danger"],
            ["important", "cb-admonition-important", "Important"],
            ["info", "cb-admonition-info", "Info"],
            ["unknown", "cb-admonition-note", "Note"],
        ];
        for (const [kind, kindClass, title] of cases) {
            const [box] = await admonitions(`!!! ${kind} A write key can change your records.`);
            expect(box.className).toBe(`cb-admonition ${kindClass}`);
            expect(box.title).toBe(title);
            expect(box.content.html()).toBe("<p>A write key can change your records.</p>");
        }
    });

    it("renders a body indented over several lines as one paragraph", async () => {
        const md = ["!!! warning", "    This stack creates real resources", "    that cost money while they exist.", "", "Next"].join("\n");
        const [box] = await admonitions(md);
        expect(box.className).toBe("cb-admonition cb-admonition-warning");
        expect(box.content.children("p")).toHaveLength(1);
        expect(box.content.text().replace(/\s+/g, " ")).toBe("This stack creates real resources that cost money while they exist.");
        expect(await render(md)).not.toContain("!!!");
    });

    it("renders an indented numbered list as a list inside the box", async () => {
        const md = [
            "!!! note",
            "    1. The RIC is required.",
            "    2. The packages are installed in the function directory.",
            "    3. The `ENTRYPOINT` and `CMD` instructions start the function.",
            "",
            "### 2. Create a requirements.txt file",
        ].join("\n");
        const $ = load(await render(md));
        const box = $(".cb-admonition-note");
        expect(box).toHaveLength(1);
        const items = box.find(".cb-admonition-content > ol > li");
        expect(items).toHaveLength(3);
        expect(items.eq(0).text()).toBe("The RIC is required.");
        expect(
            items
                .eq(2)
                .find("code")
                .map((_, c) => $(c).text())
                .get(),
        ).toEqual(["ENTRYPOINT", "CMD"]);
        // The heading after the note stays outside it.
        expect($("h3").parent().is(".cb-admonition-content")).toBe(false);
        expect($.html()).not.toContain("!!!");
    });

    it("parses indented text followed by a bullet list, and applies smartypants to the body", async () => {
        const md = ["!!! tip", '    Don\'t skip "these":', "    - first", "    - second"].join("\n");
        const [box] = await admonitions(md);
        expect(box.content.children("p").text()).toBe("Don’t skip “these”:");
        expect(box.content.find("ul > li")).toHaveLength(2);
    });

    it("keeps links, with their hrefs, in single-line and indented bodies", async () => {
        const single = await admonitions('!!! warning "See [this discussion](https://github.com/example/discussions/103) first."');
        expect(single[0].content.find("a").attr("href")).toBe("https://github.com/example/discussions/103");
        expect(single[0].content.find("a").text()).toBe("this discussion");

        const md = ["!!! warning", "    NAT gateways cost money. The [Clean up](#clean-up) section shows how to remove them."].join("\n");
        const indented = await admonitions(md);
        expect(indented[0].content.find("a").attr("href")).toBe("#clean-up");
        expect(indented[0].content.find("a").text()).toBe("Clean up");
    });

    it("keeps inline code, emphasis and strong text", async () => {
        const md = [
            "!!! warning",
            "    Expo generates the `android` directory. If you run `npx expo prebuild --clean`, **you lose** *your* changes.",
        ].join("\n");
        const [box] = await admonitions(md);
        expect(box.content.html()).toBe(
            "<p>Expo generates the <code>android</code> directory. If you run <code>npx expo prebuild --clean</code>, <strong>you lose</strong> <em>your</em> changes.</p>",
        );
    });

    it("strips the wrapping quotes around quoted text that ends in markup", async () => {
        const [box] = await admonitions('!!! note "Use `python3`, not `python`, on Linux and **macOS**"');
        expect(box.content.html()).toBe("<p>Use <code>python3</code>, not <code>python</code>, on Linux and <strong>macOS</strong></p>");
    });

    it("renders the blockquote form, with or without a space after >", async () => {
        for (const prefix of [">", "> "]) {
            const md = `${prefix}!!! tip "The \`jupyter\` command is only available while the virtual environment is active."`;
            const $ = load(await render(md));
            expect($("blockquote")).toHaveLength(0);
            const box = $(".cb-admonition-tip");
            expect(box).toHaveLength(1);
            expect(box.find(".cb-admonition-title").text()).toBe("Tip");
            expect(box.find(".cb-admonition-content").html()).toBe(
                "<p>The <code>jupyter</code> command is only available while the virtual environment is active.</p>",
            );
        }
    });

    it("keeps the rest of a blockquote admonition as further paragraphs of the body", async () => {
        const md = [
            '> !!! warning "Projects in a Google Cloud organisation"',
            ">",
            "> `firebase init hosting:github` creates a service account key.",
            ">",
            "> Read the [Firebase docs](https://firebase.google.com/docs).",
        ].join("\n");
        const [box] = await admonitions(md);
        const paragraphs = box.content.children("p");
        expect(paragraphs).toHaveLength(3);
        expect(paragraphs.eq(0).text()).toBe("Projects in a Google Cloud organisation");
        expect(paragraphs.eq(1).find("code").text()).toBe("firebase init hosting:github");
        expect(paragraphs.eq(2).find("a").attr("href")).toBe("https://firebase.google.com/docs");
    });

    it("leaves paragraphs and blockquotes that are not admonitions untouched", async () => {
        const md = [
            'Wow!!! This "paragraph" has !!! in it and a [link](https://example.com).',
            "",
            "> A plain quote with `code`.",
            "",
            "```text",
            "!!! note",
            "    not an admonition",
            "```",
        ].join("\n");
        expect(await render(md)).toBe((await withoutPlugins.render(md)).code);
    });

    it("does not let a blockquote straight after an indented body join the admonition", async () => {
        const md = ["!!! note", "    The body.", "> A separate quote."].join("\n");
        const $ = load(await render(md));
        expect($(".cb-admonition-note .cb-admonition-content").html()).toBe("<p>The body.</p>");
        expect($("blockquote").text().trim()).toBe("A separate quote.");
    });

    it("does not let a table straight after an indented body join the admonition", async () => {
        const md = ["!!! warning", "    These limits apply per Region.", "| Resource | Limit |", "| --- | --- |", "| VPCs | 5 |"].join(
            "\n",
        );
        const $ = load(await render(md));
        expect($(".cb-admonition-warning .cb-admonition-content").html()).toBe("<p>These limits apply per Region.</p>");
        expect(
            $("table td")
                .map((_, td) => $(td).text())
                .get(),
        ).toEqual(["VPCs", "5"]);
    });

    it("lets the anchor check see headings inside an admonition body, as the build emits them", async () => {
        const renderer = await createMarkdownProcessor({
            remarkPlugins: [remarkRewritePelicanFilenameLinks, remarkPelicanAdmonitionBlocks],
            rehypePlugins: [rehypePelicanAdmonitions],
            syntaxHighlight: false,
        });
        const md = [
            "[inside](#setup) and [later](#setup-1)",
            "",
            "!!! note",
            "    ## Setup",
            "    Run the installer.",
            "",
            "## Setup",
        ].join("\n");
        const $ = load((await renderer.render(md)).code);
        expect($(".cb-admonition-note h2").attr("id")).toBe("setup");
        expect($("h2").last().attr("id")).toBe("setup-1");
    });
});

describe("built posts", () => {
    it("contain no literal !!! outside code", async () => {
        const offenders: string[] = [];
        for (const page of await listHtmlPages()) {
            const html = await fs.readFile(routeToDistPath(`/${page}`), "utf8");
            if (!html.includes("!!!")) continue;
            const $ = load(html);
            $("pre, code, script, style").remove();
            if ($("body").text().includes("!!!")) offenders.push(page);
        }
        expect(offenders).toEqual([]);
    });
});
