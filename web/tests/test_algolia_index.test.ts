import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// The indexer must never reach Algolia from a test: its client is replaced,
// and every call to it is recorded.
const algoliasearch = vi.hoisted(() => vi.fn());
vi.mock("algoliasearch", () => ({ algoliasearch }));

type Indexer = typeof import("../scripts/algolia-index.mjs");
let indexer: Indexer;
let stripMarkdown: Indexer["stripMarkdown"];

beforeAll(async () => {
    // Credentials main() would accept, so only the entry-point check stands
    // between importing the script and indexing.
    vi.stubEnv("PUBLIC_ALGOLIA_APP_ID", "test-app");
    vi.stubEnv("PUBLIC_ALGOLIA_INDEX_NAME", "test-index");
    vi.stubEnv("ALGOLIA_ADMIN_API_KEY", "test-key");
    indexer = await import("../scripts/algolia-index.mjs");
    stripMarkdown = indexer.stripMarkdown;
});

afterAll(() => {
    vi.unstubAllEnvs();
});

describe("algolia-index.mjs as a module", () => {
    it("does not index anything when imported", async () => {
        // Give a main() started by the import time to read the posts and
        // reach the client, as it would.
        await indexer.buildRecords();
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect(algoliasearch).not.toHaveBeenCalled();
    });
});

describe("stripMarkdown", () => {
    it("drops a [TOC] marker on a line of its own", () => {
        expect(stripMarkdown("[TOC]\n\nIntro text.\n\n[toc]")).toBe("Intro text.");
    });

    it("drops fenced code blocks, quoted, indented, tilde and unclosed ones too", () => {
        expect(stripMarkdown("Before.\n\n```bash\necho hidden\n```\n\nAfter.")).toBe("Before. After.");
        expect(stripMarkdown("Before.\n\n~~~\nhidden\n~~~\n\nAfter.")).toBe("Before. After.");
        expect(stripMarkdown("1. Step one:\n\n    ```bash\n    echo hidden\n    ```\n\n2. Step two.")).toBe("1. Step one: 2. Step two.");
        expect(stripMarkdown("> Quoted:\n>\n> ```\n> hidden\n> ```\n\nAfter.")).toBe("Quoted: After.");
        expect(stripMarkdown("Outer:\n\n````md\n```\nhidden\n```\n````\n\nAfter.")).toBe("Outer: After.");
        expect(stripMarkdown("Before.\n\n```\nhidden to the end")).toBe("Before.");
    });

    it("drops a fence opened on a list item's line, and keeps the text after the list", () => {
        expect(stripMarkdown("- ~~~js\n  hidden\n  ~~~\n\nAfter the list.")).toBe("After the list.");
        expect(stripMarkdown("1. ```bash\n   echo hidden\n   ```\n2. Next step.\n\nAfter.")).toBe("2. Next step. After.");
        expect(stripMarkdown("> - ```\n>   hidden\n>   ```\n\nAfter.")).toBe("After.");
        expect(stripMarkdown("~~~ `odd` info\nhidden\n~~~\n\nAfter.")).toBe("After.");
    });

    it("ends a fence left open in a blockquote or list item where that container ends", () => {
        expect(stripMarkdown("Before.\n\n> ```js\n> hidden\n\nAfter the quote.")).toBe("Before. After the quote.");
        expect(stripMarkdown("> > ```\n> > hidden\n> Still quoted.")).toBe("Still quoted.");
        expect(stripMarkdown("- ```\n  hidden\n\n  still hidden\n\nAfter the list.")).toBe("After the list.");
        expect(stripMarkdown("1. Step:\n\n    ```bash\n    echo hidden\n\n2. Next step.")).toBe("1. Step: 2. Next step.");
    });

    it("keeps a top-level fence indented up to three spaces open past less indented lines", () => {
        expect(stripMarkdown("Before.\n\n  ```js\nhidden\n```\n\nAfter the code.")).toBe("Before. After the code.");
    });

    it("closes a fence only on a fence line indented at most three spaces past its container", () => {
        expect(stripMarkdown("Before.\n\n```md\n    ```\nhidden\n```\n\nAfter.")).toBe("Before. After.");
        expect(stripMarkdown("1. Step:\n\n   ```md\n       ```\n   hidden\n   ```\n\nAfter.")).toBe("1. Step: After.");
        expect(stripMarkdown("!!! note\n    Run:\n\n    ```bash\n    echo hidden\n    ```\n\nAfter.")).toBe("Run: After.");
    });

    it("drops inline code, without reaching past a paragraph for a lone backtick", () => {
        expect(stripMarkdown("Run `pip install x` now.")).toBe("Run now.");
        expect(stripMarkdown("Run `pip\ninstall x` now.")).toBe("Run now.");
        expect(stripMarkdown("A ` lone tick.\n\nNext `code` here.")).toBe("A ` lone tick. Next here.");
    });

    it("drops images, alt text and URL", () => {
        expect(stripMarkdown("![Diagram of the VPC](/images/vpc.png) Text")).toBe("Text");
        expect(stripMarkdown('![Alt](/images/a.png "Title") Text')).toBe("Text");
        expect(stripMarkdown("![Score](</images/Score-(Small).png>) Text")).toBe("Text");
    });

    it("keeps link text and drops the URL", () => {
        expect(stripMarkdown("Read the [AWS CDK docs](https://docs.aws.amazon.com/cdk/) and [setup]({filename}00000100-cdk.md).")).toBe(
            "Read the AWS CDK docs and setup.",
        );
        expect(stripMarkdown("[MSDN](https://example.com/ms537183(v=vs.85)?x=1) page")).toBe("MSDN page");
        expect(stripMarkdown("[MSDN](<https://example.com/a (b)>) page")).toBe("MSDN page");
        expect(stripMarkdown('[Guide](https://example.com "Title") page')).toBe("Guide page");
        expect(stripMarkdown("1. [**Using [UV](https://docs.astral.sh/uv)**](#method-1-using-uv) - recommended")).toBe(
            "1. Using UV - recommended",
        );
    });

    it("drops autolinks and bare URLs", () => {
        expect(stripMarkdown("Open https://checkip.amazonaws.com in a browser, or <https://example.com/a?b=c>.")).toBe(
            "Open in a browser, or .",
        );
    });

    it("drops heading markers, and keeps a # inside text", () => {
        expect(stripMarkdown("# Title\n\n## Section 2\n\n###### Deep\n\nC# and issue #42 stay.")).toBe(
            "Title Section 2 Deep C# and issue #42 stay.",
        );
    });

    it("drops emphasis, strikethrough, list and rule markers, and keeps words whole", () => {
        expect(stripMarkdown("**bold**, *italic*, _under_, __strong__, ~~gone~~, snake_case_name and step-by-step")).toBe(
            "bold, italic, under, strong, gone, snake_case_name and step-by-step",
        );
        expect(stripMarkdown("- one\n* two\n+ three\n\n---\n\n***\n\nEnd")).toBe("one two three End");
    });

    it("drops blockquote markers, nested ones too", () => {
        expect(stripMarkdown("> Quoted line\n> > Nested quote\n>No space")).toBe("Quoted line Nested quote No space");
    });

    it("drops the admonition marker and kind, and keeps its text without quotes", () => {
        expect(stripMarkdown('!!! note "Use the newer installer."')).toBe("Use the newer installer.");
        expect(stripMarkdown('> !!! warning " This doesn\'t change the default."')).toBe("This doesn't change the default.");
        expect(stripMarkdown('>!!! tip "No space after the marker"')).toBe("No space after the marker");
        expect(stripMarkdown("!!! note “Curly quotes”")).toBe("Curly quotes");
        expect(stripMarkdown("!!! warning A write key can change records.")).toBe("A write key can change records.");
        expect(stripMarkdown("!!! tip\n    Body line one.\n    Body line two.")).toBe("Body line one. Body line two.");
        expect(stripMarkdown("Wow!!! it works")).toBe("Wow!!! it works");
    });

    it("drops HTML comments; one left open on its own line hides the rest of its container", () => {
        expect(stripMarkdown('<!-- prettier-ignore -->\n> !!! note "Kept"')).toBe("Kept");
        expect(stripMarkdown("<!-- note --> visible\n\nNext.")).toBe("visible Next.");
        expect(stripMarkdown("Before <!-- one\ntwo --> after.")).toBe("Before after.");
        expect(stripMarkdown("Before.\n\n<!-- never closed\n\nhidden")).toBe("Before.");
        expect(stripMarkdown("> <!-- never closed\n> hidden\n\nAfter the quote.")).toBe("After the quote.");
    });

    it("lets a comment or a fence, whichever opens first, own the lines inside it", () => {
        expect(stripMarkdown("Before.\n\n<!--\n```js\nhidden\n-->\n\nAfter the comment.")).toBe("Before. After the comment.");
        expect(stripMarkdown("```html\n<!-- opened in code\n```\n\nAfter the code.")).toBe("After the code.");
    });

    it("keeps an unclosed comment inside a paragraph as text, as the page shows it", () => {
        expect(stripMarkdown("Use <!-- to open a comment.\n\nNext paragraph.")).toBe("Use <!-- to open a comment. Next paragraph.");
    });

    it("drops HTML tags, and script and style elements with their contents", () => {
        expect(stripMarkdown('<div class="note">Inside <b>bold</b><br/></div>')).toBe("Inside bold");
        expect(stripMarkdown("Text<script>var hidden = 1;</script><style>.x { color: red; }</style> more")).toBe("Text more");
        expect(stripMarkdown("Replace <region> with yours.")).toBe("Replace with yours.");
        expect(stripMarkdown("Hello, today is <today's date\\>!")).toBe("Hello, today is <today's date>!");
        expect(stripMarkdown("If x <y ... then a -> b")).toBe("If x <y ... then a -> b");
        expect(stripMarkdown('<img\n  src="/a.png"\n  alt="x" />Caption')).toBe("Caption");
    });

    it("drops table borders and delimiter rows", () => {
        expect(stripMarkdown("| Field | Value |\n| ----- | :---: |\n| Name  | a \\| b |")).toBe("Field Value Name a | b");
    });

    it("unescapes backslash escapes and turns a backslash line break into a space", () => {
        expect(stripMarkdown("### \\_\\_init\\_\\_.py")).toBe("__init__.py");
        expect(stripMarkdown("Configure \\& Secure \\*MySQL\\*")).toBe("Configure & Secure *MySQL*");
        expect(stripMarkdown("Or can you?\\\nYes you can.")).toBe("Or can you? Yes you can.");
    });

    it("collapses whitespace and trims", () => {
        expect(stripMarkdown("  Line one\r\n\r\n\tLine   two  \n\n")).toBe("Line one Line two");
    });
});

describe("buildRecords", () => {
    let postsRoot: string;

    beforeAll(async () => {
        postsRoot = await fs.mkdtemp(path.join(os.tmpdir(), "algolia-index-"));
        const frontmatter = (slug: string, extra = "") =>
            [
                "---",
                `title: "Post ${slug}"`,
                'category: "Snippets"',
                'categorySlug: "/snippets/"',
                `slug: "${slug}"`,
                "tags:",
                '    - "linux"',
                '    - "wsl"',
                extra,
                "---",
            ]
                .filter(Boolean)
                .join("\n");
        await fs.mkdir(path.join(postsRoot, "nested"));
        await fs.writeFile(
            path.join(postsRoot, "nested", "one.md"),
            `${frontmatter("one")}\n\n[TOC]\n\n<!-- prettier-ignore -->\n> !!! note "See [the docs](https://example.com)."\n`,
        );
        await fs.writeFile(path.join(postsRoot, "long.md"), `${frontmatter("long")}\n\n${"word ".repeat(5000)}`);
        await fs.writeFile(path.join(postsRoot, "draft.md"), `${frontmatter("draft", "draft: true")}\n\nHidden.`);
    });

    afterAll(async () => {
        await fs.rm(postsRoot, { recursive: true, force: true });
    });

    it("builds one record per published post, with the same fields and objectID", async () => {
        const records = await indexer.buildRecords(postsRoot);
        const one = records.find((record) => record.slug === "one");
        expect(records.map((record) => record.slug).sort()).toEqual(["long", "one"]);
        expect(Object.keys(one ?? {})).toEqual(["title", "slug", "url", "tags", "content", "category", "objectID"]);
        expect(one).toEqual({
            title: "Post one",
            slug: "one",
            url: "/snippets/one",
            tags: ["linux", "wsl"],
            content: "See the docs.",
            category: "Snippets",
            objectID: crypto.createHash("sha256").update("one", "utf8").digest("hex"),
        });
    });

    it("caps content at 20,000 characters", async () => {
        const records = await indexer.buildRecords(postsRoot);
        expect(records.find((record) => record.slug === "long")?.content).toHaveLength(20000);
    });

    it("leaves no markup, comments or URLs in the site's records", async () => {
        const records = await indexer.buildRecords();
        expect(records.length).toBeGreaterThan(0);
        for (const { slug, content } of records) {
            expect(content.length, slug).toBeLessThanOrEqual(20000);
            expect(content, slug).not.toMatch(/<!--|prettier.ignore|\]\(|:\/\/|!!!|\[TOC\]|```|\s{2}/i);
        }
    });
});
