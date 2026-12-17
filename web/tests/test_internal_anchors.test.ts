import { describe, it, expect, beforeAll, vi } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createMarkdownProcessor, type MarkdownRenderer } from "@astrojs/markdown-remark";

import { remarkRewritePelicanFilenameLinks } from "../src/utils/remark/rewritePelicanFilenameLinks.mjs";

// A real post, so the `{filename}` checks read headings from disk the way the build does.
const SAM_POST = "99999984-deploy-serverless-apps-with-aws-sam.md";
const SAM_URL = "/snippets/build-deploy-serverless-apps-on-aws-with-sam-cli";

let renderer: MarkdownRenderer;

beforeAll(async () => {
    renderer = await createMarkdownProcessor({
        syntaxHighlight: false,
        remarkPlugins: [remarkRewritePelicanFilenameLinks],
    });
    // Astro's renderer logs every failure before rethrowing it; the rejections below are expected.
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const render = (markdown: string) => renderer.render(markdown);

describe("Internal anchor check", () => {
    it("accepts a same-page link to an existing heading, including the double hyphen an & leaves", async () => {
        const result = await render(["[jump](#configure-aws--aws-cli)", "", "## Configure AWS & AWS CLI"].join("\n"));
        expect(result.code).toContain('href="#configure-aws--aws-cli"');
        expect(result.code).toContain('id="configure-aws--aws-cli"');
    });

    it("keeps a body that opens with a --- rule, which Astro has already separated from the frontmatter", async () => {
        const result = await render(["---", "", "## Heading", "", "---", "", "[a](#heading)"].join("\n"));
        expect(result.code).toContain('href="#heading"');
    });

    it("rejects a same-page link that matches no heading", async () => {
        await expect(render(["[jump](#configure-aws-aws-cli)", "", "## Configure AWS & AWS CLI"].join("\n"))).rejects.toThrow(
            /line 1: \(#configure-aws-aws-cli\) has no heading with id "configure-aws-aws-cli" on this page/,
        );
    });

    it("rejects a same-page link whose case differs from the heading ID", async () => {
        await expect(render(["[jump](#using-GitHub-artifacts)", "", "## Using GitHub artifacts"].join("\n"))).rejects.toThrow(
            /has no heading with id "using-GitHub-artifacts"/,
        );
    });

    it("rejects an empty # link", async () => {
        await expect(render(["[jump](#)", "", "## Heading"].join("\n"))).rejects.toThrow(/has no heading with id ""/);
    });

    it("accepts a {filename} link to a heading in the target post and rewrites its URL", async () => {
        const result = await render(`[configure]({filename}${SAM_POST}#configuring-aws--aws-cli)`);
        expect(result.code).toContain(`href="${SAM_URL}#configuring-aws--aws-cli"`);
    });

    it("rejects a {filename} link whose fragment matches no heading in the target post", async () => {
        await expect(render(`[configure]({filename}${SAM_POST}#configuring-aws-aws-cli)`)).rejects.toThrow(
            new RegExp(`has no heading with id "configuring-aws-aws-cli" in src/content/posts/snippets/${SAM_POST}`),
        );
    });

    it("reports every broken anchor in a file, not only the first", async () => {
        const error = await render(["[a](#missing-one)", "", "[b](#missing-two)", "", "## Heading"].join("\n")).catch((err: Error) => err);
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toContain('"missing-one"');
        expect((error as Error).message).toContain('"missing-two"');
    });

    it("reports the line in the file, counting the frontmatter Astro strips before rendering", async () => {
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), "anchor-check-"));
        const filePath = path.join(dir, "post.md");
        const body = ["## Heading", "", "[jump](#missing)"].join("\n");
        // Astro renders the body trimmed, so the blank line after the frontmatter is gone too.
        await fs.writeFile(filePath, ["---", 'title: "Post"', "---", "", body, ""].join("\n"));
        try {
            await expect(renderer.render(body, { fileURL: pathToFileURL(filePath) })).rejects.toThrow(/line 7: \(#missing\)/);
        } finally {
            await fs.rm(dir, { recursive: true, force: true });
        }
    });

    it("leaves {filename} links without a fragment unchecked", async () => {
        const result = await render(`[post]({filename}${SAM_POST})`);
        expect(result.code).toContain(`href="${SAM_URL}"`);
    });
});
