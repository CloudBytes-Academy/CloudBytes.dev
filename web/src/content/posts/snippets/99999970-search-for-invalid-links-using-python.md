---
title: "Find and test invalid links and 404 errors using Python & Pytest"
description: "A short guide to scrape your own website, find invalid links, and highlight links that result in 404 errors"
pubDate: "2021-11-01"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "find-and-test-invalid-links-and-404-errors-using-python-pytest"
tags:
    - "python"
keywords:
    - "python"
    - "beautifulsoup"
    - "sitemap"
    - "404"
    - "scrape"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

TL;DR: Go to the [solution](#the-solution-workflow-to-validate-the-links) directly.

So, I recently managed to break something on [CloudBytes/dev>](https://cloudbytes.dev). All the internal links on the site were broken, and
I published the website.

I only noticed the error when the number of 404 erros increased significantly in the analytics report. So I set about creating a Python
script to find the broken links and highlight them during the
[Continous Integration process I have setup]({filename}99999971-building-cicd-pipelines-with-github-actions.md).

## The Solution Workflow to validate the links

I came up with the following set of steps to first populate the links and then validate if they exist.

To begin with:

1. Fetch the sitemap from the website & create a list of all links on the website. If the sitemap is a sitemap index, read every child
   sitemap it lists
2. For each link in the list, check if it exists on the website and fetch the webpage
3. Find all the links in the webpage
4. Then request the webpage for each link and check if it exists
5. If the page exists, then add it to the list of valid links

## Pytest Program to Scrawl & Test Website

```python
from urllib.parse import urldefrag, urljoin

import requests
from bs4 import BeautifulSoup

BASE_URL = "http://localhost:8080"
SITE_URL = "https://cloudbytes.dev"

def get_sitemap_links(sitemap_url=BASE_URL + "/sitemap-index.xml"):
    """
    This function gets all links from the sitemap
    """
    sitemap_response = requests.get(sitemap_url)
    sitemap_response.raise_for_status()
    sitemap_soup = BeautifulSoup(sitemap_response.text, "xml")

    sitemap_urls = []
    if sitemap_soup.find("sitemapindex"):
        # A sitemap index only lists other sitemaps, so read each of them
        for sitemap in sitemap_soup.find_all("sitemap"):
            child_url = sitemap.find("loc").text.strip().replace(SITE_URL, BASE_URL)
            sitemap_urls.extend(get_sitemap_links(child_url))
    else:
        for page in sitemap_soup.find_all("url"):
            url = page.find("loc").text.strip().replace(SITE_URL, BASE_URL)
            sitemap_urls.append(url)

    return sitemap_urls


def get_page_links(url):
    """
    This function gets all links from a page
    """
    page_response = requests.get(url)
    page_soup = BeautifulSoup(page_response.text, "html5lib")
    page_links = page_soup.find_all("a")

    page_urls = []
    for link in page_links:
        href = link.get("href")
        if href is not None:
            # Turn relative links such as /about/ into full URLs and drop any #anchor
            page_url = urldefrag(urljoin(url, href)).url
            if page_url.startswith(BASE_URL):
                page_urls.append(page_url)

    return page_urls


def test_internal_links():
    """
    This function tests all internal links in the URLs on the sitemap
    """
    sitemap_urls = get_sitemap_links()
    valid_urls = []
    for url in sitemap_urls:
        page_urls = get_page_links(url)
        for page_url in page_urls:
            if page_url not in valid_urls:
                response = requests.get(page_url)
                assert response.status_code == 200, f"{page_url} on {url} returned {response.status_code}"
                valid_urls.append(page_url)
```

### Explanation

**Step 0:** Set the Site URL and Base URL

I set BASE_URL to localhost and SITE_URL to cloudbytes.dev. The reason for doing both is that in the CI process I use the localhost server
to run the tests, but you can use the same program above to test a live website with minor changes.

```python
BASE_URL = "http://localhost:8080"
SITE_URL = "https://cloudbytes.dev"
```

**Step 1:** Fetch the sitemap from the website & create a list of all links on the website

Sites built with Astro's `@astrojs/sitemap`, including this one, publish a sitemap index at `/sitemap-index.xml`. A sitemap index does not
list pages, only other sitemaps such as `/sitemap-0.xml`. So if the function finds a `<sitemapindex>`, it calls itself for every child
sitemap. If your site has a single flat `sitemap.xml`, call `get_sitemap_links(BASE_URL + "/sitemap.xml")` instead, and it will read the
pages from it directly.

```python
def get_sitemap_links(sitemap_url=BASE_URL + "/sitemap-index.xml"):
    """
    This function gets all links from the sitemap
    """
    sitemap_response = requests.get(sitemap_url)
    sitemap_response.raise_for_status()
    sitemap_soup = BeautifulSoup(sitemap_response.text, "xml")

    sitemap_urls = []
    if sitemap_soup.find("sitemapindex"):
        # A sitemap index only lists other sitemaps, so read each of them
        for sitemap in sitemap_soup.find_all("sitemap"):
            child_url = sitemap.find("loc").text.strip().replace(SITE_URL, BASE_URL)
            sitemap_urls.extend(get_sitemap_links(child_url))
    else:
        for page in sitemap_soup.find_all("url"):
            url = page.find("loc").text.strip().replace(SITE_URL, BASE_URL)
            sitemap_urls.append(url)

    return sitemap_urls
```

I also create a function to get all the links from a webpage passed as an argument. Internal links are usually root-relative, e.g.
`/about/`, so `urljoin` turns each `href` into a full URL first. Only the links that then start with `BASE_URL` are kept, which skips
external sites, `mailto:` links and protocol-relative links like `//cdn.example.com/script.js`.

```python
def get_page_links(url):
    """
    This function gets all links from a page
    """

    page_response = requests.get(url)
    page_soup = BeautifulSoup(page_response.text, "html5lib")
    page_links = page_soup.find_all("a")

    page_urls = []
    for link in page_links:
        href = link.get("href")
        if href is not None:
            # Turn relative links such as /about/ into full URLs and drop any #anchor
            page_url = urldefrag(urljoin(url, href)).url
            if page_url.startswith(BASE_URL):
                page_urls.append(page_url)

    return page_urls
```

**Step 2** For each link in the list, check if it exists on the website and fetch the webpage

We do this in the `test_internal_links` function, where we get all the links in the sitemap

```python
    sitemap_urls = get_sitemap_links()
```

**Step 3** Find all the links in the webpage

```python
    for url in sitemap_urls:
        page_urls = get_page_links(url)
```

**Step 4** Then request the webpage for each link and check if it exists

```python
        for page_url in page_urls:
            if page_url not in valid_urls:
                response = requests.get(page_url)
```

**Step 5** If the page exists, then add it to the list of valid links

```python
                assert response.status_code == 200, f"{page_url} on {url} returned {response.status_code}"
                valid_urls.append(page_url)
```

Save the program in a file whose name starts with `test_`, e.g. `test_links.py`, so that `pytest` finds it. The program needs `pytest`,
`requests`, `beautifulsoup4`, `lxml` (for the `"xml"` parser) and `html5lib`. Install them by running:

```bash
pip install pytest requests beautifulsoup4 lxml html5lib
```

Finally, run the tests by running the following command:

```bash
pytest
```

And this will scrape through the entire website and check if all the internal links are valid. If a link is broken, the test fails and the
assertion message tells you which link it was and which page it was on.
