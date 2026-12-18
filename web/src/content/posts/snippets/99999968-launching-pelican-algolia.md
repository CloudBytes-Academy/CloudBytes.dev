---
title: "Launching Pelican Algolia plugin for Pelican"
description:
    "Launching Pelican Algolia plugin, an open source software published on PyPi, that can help integrate Algolia Search in your Pelican
    blog."
pubDate: "2021-11-05"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "launching-pelican-algolia-plugin-for-pelican"
tags:
    - "python"
    - "pelican"
    - "algolia"
keywords:
    - "python"
    - "pelican"
    - "algolia"
    - "plugin"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Pelican's preferred search tool, Tipue Search, is defunct. It is no longer maintained and the website has been shut down.

So I decided to write a plugin for Pelican to integrate Algolia Search, and release it as open-source software.

The GitHub repository is available here: [pelican-algolia](https://github.com/rehanhaider/pelican-algolia)

The PyPI project is available here: [pelican-algolia](https://pypi.org/project/pelican-algolia/)

> !!! note
>
> **Updated December 2026:** this post now covers
> [pelican-algolia 3.0.0](https://github.com/rehanhaider/pelican-algolia/releases/tag/3.0.0). Version 2.2.0 no longer works on a fresh
> install: pip pulls in `algoliasearch` 4.x, which 2.2.0 cannot import, and Pelican fails with
> `ModuleNotFoundError: No module named 'algoliasearch.search_client'`. Version 3.0.0 uses the current Algolia Python client, and the search
> box below now uses the current Algolia JavaScript libraries.

## Installation of Pelican Algolia plugin

Pelican Algolia 3.0.0 needs:

1. Python 3.11 or later
2. Pelican 4.5 or later
3. The Algolia Python client `algoliasearch` 4.x, which pip installs with the plugin

Install the plugin from PyPI:

```bash
python -m pip install pelican-algolia
```

If you are already using version 2.x, upgrade it:

```bash
python -m pip install --upgrade pelican-algolia
```

No configuration changes are needed when you upgrade. The records keep the same fields and the same `objectID`, so the records already in
your index are updated in place.

## Usage of Pelican Algolia plugin

Detailed instructions are available on the [GitHub repository](https://github.com/rehanhaider/pelican-algolia). In summary, you need to do
three things.

### Enable the plugin

Pelican loads every plugin installed under `pelican.plugins` automatically, as long as you have not set `PLUGINS` in your configuration. If
your `pelicanconf.py` already has a `PLUGINS` list, add the plugin to it:

```python
PLUGINS = [
    # ...your other plugins
    "pelican_algolia",
]
```

### Get your Algolia keys

1. Create an [Algolia](https://www.algolia.com/) account and a new application
2. Create an index in that application. Its name will be your `ALGOLIA_INDEX_NAME`
3. Open the [API Keys](https://dashboard.algolia.com/account/api-keys) page in the Algolia dashboard and copy your:
    - **Application ID**, this will be `ALGOLIA_APP_ID`
    - **Search API key** (search-only), this will be `ALGOLIA_SEARCH_API_KEY`
    - **Write API key**, this will be `ALGOLIA_ADMIN_API_KEY`

The setting is called `ALGOLIA_ADMIN_API_KEY`, but the plugin only adds and updates records, so it does not need your Admin API key. Use the
Write API key, or if your application doesn't have one, create an API key with the `addObject` permission. The Admin API key works too, but
it can do far more than the plugin needs.

### Configure Pelican

Add the following to your `pelicanconf.py`:

```python
# Algolia Publish Data
ALGOLIA_APP_ID = "<Your Algolia App ID>"
ALGOLIA_SEARCH_API_KEY = "<Your Search-only API Key>"
ALGOLIA_INDEX_NAME = "<Your Algolia index name>"
```

The plugin itself does not read `ALGOLIA_SEARCH_API_KEY`. It is there for your templates, which use it to build the
[search box](#creating-a-search-box) below. The search-only key is meant to be public, so it is fine for it to end up in your HTML.

The write key is sensitive, so set it as an environment variable and read it in `publishconf.py` (or `pelicanconf.py` if you don't use
`publishconf.py`):

```python
import os
ALGOLIA_ADMIN_API_KEY = os.environ.get("ALGOLIA_ADMIN_API_KEY")
```

!!! warning A write or admin API key can change and delete your Algolia records. Never hard-code it or commit it to your repository.

Now build your site as usual, e.g. `pelican content -s publishconf.py`. When `ALGOLIA_APP_ID`, `ALGOLIA_ADMIN_API_KEY` and
`ALGOLIA_INDEX_NAME` are all set, the plugin sends one record per article to your index after Pelican has written the articles, and prints
`Indexing article: <title>` for each one.

If any of the three is missing, e.g. when you build locally without the write key, the plugin skips indexing and logs a warning instead:

```text
WARNING  No Algolia Configuration Found: Skipping Algolia update
```

### What gets uploaded to Algolia

For every published article, the following record gets uploaded to Algolia:

| Field      | Value                                                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `objectID` | SHA-256 hash of the article slug                                                                                              |
| `title`    | Title of the article                                                                                                          |
| `slug`     | Slug of the article, e.g. the slug of this article is `launching-pelican-algolia-plugin-for-pelican`                          |
| `url`      | URL of the article relative to your site, e.g. `launching-pelican-algolia-plugin-for-pelican.html`, set by your `ARTICLE_URL` |
| `content`  | Full content of the article as HTML                                                                                           |
| `category` | Category assigned to the article                                                                                              |
| `tags`     | List of tags assigned to the article                                                                                          |

The `objectID` is Algolia's primary key for a record. Because it is the SHA-256 hash of the slug, every build updates the same record for an
article instead of creating a duplicate.

If you change an article's slug, it gets a new `objectID` and a new record. The plugin does not delete records, so remove the old one from
your index in the Algolia dashboard.

## Creating a search box

The search box uses Algolia's current front-end libraries: the search-only "lite" client from
[algoliasearch v5](https://www.algolia.com/doc/libraries/sdk/install), and
[Autocomplete v1](https://www.algolia.com/doc/ui-libraries/autocomplete/introduction/what-is-autocomplete) (`@algolia/autocomplete-js`).

To make a working search box, you need to do two things:

1. Create an [HTML search box](#1-html-search-box)
2. Include the [JavaScript code](#2-javascript-code) in your HTML page

### 1. HTML search box

Autocomplete creates the search input itself, so your page only needs an empty container where the search box should appear, e.g. in the
navigation bar of your `base.html` template:

```html
<div id="algolia-search"></div>
```

Note the `id="algolia-search"` above, the JavaScript code below needs it.

Autocomplete's default look comes from its classic theme. Add the stylesheet to the `<head>` of your `base.html`, or leave it out and style
the `aa-*` classes yourself:

```html
<link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/@algolia/autocomplete-theme-classic@1.19.15/dist/theme.min.css"
    integrity="sha256-JvuLSy2zojwzTjrmj82oyE0NftOBr1ew3X8QECTmbu8="
    crossorigin="anonymous"
/>
```

### 2. JavaScript code

Place this at the bottom of your `base.html` template, just before the closing `</body>` tag. If you used a different `id` for the
container, change `container: "#algolia-search"` to match it.

The code includes Jinja syntax, e.g. `{{ ALGOLIA_APP_ID }}`, so it needs to go in your HTML templates. Pelican passes your settings to the
templates, so the values are filled in when the site is generated.

```html
<!-- Include the Algolia search-only client (v5) and Autocomplete (v1) -->
<script
    src="https://cdn.jsdelivr.net/npm/algoliasearch@5.68.0/dist/lite/builds/browser.umd.js"
    integrity="sha256-Icve1tDbVqFcH/wwZJ+YdK7hiZRdozIP3h5Wc9WpbYE="
    crossorigin="anonymous"
></script>
<script
    src="https://cdn.jsdelivr.net/npm/@algolia/autocomplete-js@1.19.15/dist/umd/index.production.js"
    integrity="sha256-wCUzltc89hnVE6J520uf9PGJ6LYg1iH9UN9O/E9UYEw="
    crossorigin="anonymous"
></script>
<!-- Initialize the autocomplete search box -->
<script>
    const { liteClient: algoliasearch } = window["algoliasearch/lite"];
    const { autocomplete, getAlgoliaResults } = window["@algolia/autocomplete-js"];

    const searchClient = algoliasearch("{{ ALGOLIA_APP_ID }}", "{{ ALGOLIA_SEARCH_API_KEY }}");

    // The plugin stores each article's URL relative to the site
    const articleUrl = (item) => "{{ SITEURL }}/" + item.url.replace(/^\/+/, "");

    autocomplete({
        // must match the id of the container
        container: "#algolia-search",
        placeholder: "Search for bytes ...",
        getSources({ query }) {
            return [
                {
                    sourceId: "articles",
                    getItems() {
                        return getAlgoliaResults({
                            searchClient,
                            queries: [
                                {
                                    indexName: "{{ ALGOLIA_INDEX_NAME }}",
                                    params: { query, hitsPerPage: 10 },
                                },
                            ],
                        });
                    },
                    // lets the Enter key open the selected article
                    getItemUrl({ item }) {
                        return articleUrl(item);
                    },
                    templates: {
                        item({ item, components, html }) {
                            return html`<a class="aa-ItemLink" href="${articleUrl(item)}">
                                <div class="aa-ItemContent">
                                    <div class="aa-ItemTitle">${components.Highlight({ hit: item, attribute: "title" })}</div>
                                </div>
                            </a>`;
                        },
                        noResults() {
                            return "No results found.";
                        },
                    },
                },
            ];
        },
    });
</script>
```

Regenerate your site and type in the search box. You should see the titles of matching articles, with the matched words highlighted, and
clicking one (or selecting it and pressing Enter) opens the article.

## What next?

On the horizon is the ability to choose which records get published. For now, the plugin publishes every article.
