// @ts-check

import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { remarkCodeBlockMeta } from "./src/utils/remark/codeBlockMeta.mjs";
import { remarkStripPelicanToc } from "./src/utils/remark/stripPelicanToc.mjs";
import { remarkRewritePelicanFilenameLinks } from "./src/utils/remark/rewritePelicanFilenameLinks.mjs";
import { remarkPelicanAdmonitionBlocks } from "./src/utils/remark/pelicanAdmonitionBlocks.mjs";
import { rehypePelicanAdmonitions } from "./src/utils/rehype/pelicanAdmonitions.mjs";
import { guestLinksNofollow } from "./src/integrations/guestLinksNofollow.mjs";
import { buildLastModMap, sitemapFilter, sitemapSerialize } from "./src/utils/sitemap.mjs";

import tailwindcss from "@tailwindcss/vite";
import react from "@astrojs/react";

import partytown from "@astrojs/partytown";

// Resolve once at config time so every URL in the sitemap can pull lastmod
// from the same map.
const lastModMap = await buildLastModMap();

// https://astro.build/config
export default defineConfig({
    site: "https://cloudbytes.dev",
    // Firebase Hosting (firebase.json) is configured with `trailingSlash: false`,
    // so served URLs never have a trailing slash. Astro must match: if Astro emits
    // canonical/sitemap/og:url with a trailing slash, every page becomes a 301
    // redirect chain in Googlebot's eyes and Google deindexes the site.
    trailingSlash: "never",
    integrations: [
        mdx(),
        sitemap({
            filter: sitemapFilter,
            serialize: sitemapSerialize(lastModMap),
        }),
        react(),
        partytown({
            config: {
                // Avoid dev-only requests to `/~partytown/debug/*` which can be
                // mis-routed into dynamic pages (e.g. `[category]/[...rest]`).
                debug: false,
                forward: ["dataLayer.push"],
            },
        }),
        // Runs on the final HTML after the build: external links in guest
        // content become nofollow however they were written.
        guestLinksNofollow(),
    ],

    markdown: {
        // Astro 7 defaults to the Sätteri processor, which does not run
        // remark/rehype plugins. Keep the unified pipeline so the Pelican
        // compatibility plugins below still apply.
        processor: unified({
            remarkPlugins: [remarkStripPelicanToc, remarkCodeBlockMeta, remarkRewritePelicanFilenameLinks, remarkPelicanAdmonitionBlocks],
            rehypePlugins: [rehypePelicanAdmonitions],
        }),
    },

    vite: {
        plugins: [tailwindcss()],
    },
    prefetch: {
        prefetchAll: true,
        defaultStrategy: "viewport",
    },
    server: {
        port: 8080,
    },
});
