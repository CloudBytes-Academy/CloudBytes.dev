---
title: "Firebase Hosting Redirects using Wildcard"
description: "Configure redirects on Firebase Hosting using wildcards for groups of URLs"
pubDate: "2021-10-24"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "firebase-hosting-redirects-using-wildcard"
tags:
    - "firebase"
    - "pelican"
    - "python"
keywords:
    - "python"
    - "firebase"
    - "hosting"
    - "redirect"
    - "pelican"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[Firebase Hosting](https://firebase.google.com/docs/hosting) is a popular choice for hosting
[Jamstack]({filename}99999996-what-is-jamstack.md) websites, mostly because it is free but also because it is
[developer friendly]({filename}99999992-automate-pelican-firebase-hosting.md) and has almost all features that you might want.

One of the most vital features Firebase Hosting has is the ability to do **URL Redirects** including 301 redirects.

If you have a firebase project, you can configure Firebase Hosting following
[these steps]({filename}99999992-automate-pelican-firebase-hosting.md#2-create--configure-the-firebase-project).

Then, if you want to redirect a URL `www.example.com/articles/my-brilliant-article` to `www.example.com/posts/my-brilliant-post` you just
need to add a directive in `firebase.json` file that was created as part of the above configuration

```json
{
    "hosting": {
        "public": "output",
        "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
        "redirects": [
            {
                "source": "/articles/my-brilliant-article",
                "destination": "/posts/my-brilliant-post",
                "type": 301
            }
        ]
    }
}
```

It's as simple as that.

But what if you wanted to rename your `articles` category to `posts`, i.e. everything that was `www.example.com/articles/some-url` now has
to become `www.example.com/posts/some-url`.

You don't need a separate redirect for every URL. What you want to do is capture the `some-url` part of the old URL and reuse it in the new
one, and Firebase Hosting lets you do that with a variable in a glob pattern, shown below. If you prefer regex, use a `regex` key instead of
`source` and reuse its capture groups in the destination as `:1`, `:2`, etc., e.g. `"regex": "^/articles/(.*)$"` with
`"destination": "/posts/:1"`.

# Using Variables in Firebase Hosting Redirects

You can define a variable as part of the redirect url by prefixing it with a colon (:), e.g. `:path`. On its own, `:path` matches a single
URL segment, so `/articles/:path` matches `/articles/a` but not `/articles/a/b`. Add an asterisk, `:path*`, to capture everything after
`/articles/`, including nested paths.

So the above example would become,

```json
{
    "hosting": {
        "public": "output",
        "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
        "redirects": [
            {
                "source": "/articles/:path*",
                "destination": "/posts/:path",
                "type": 301
            }
        ]
    }
}
```

This will redirect all URLs starting with `/articles/` to `/posts/` while keeping the rest of the path the same, e.g. `/articles/a/b`
redirects to `/posts/a/b`.

If you test this locally, note that the Firebase Hosting emulator (firebase-tools 15.37.0) handles this rule differently: it redirects
`/articles/a` but returns a 404 for nested URLs such as `/articles/a/b`. The regex version, `"regex": "^/articles/(.*)$"` with
`"destination": "/posts/:1"`, redirects nested URLs in the emulator as well.

If you were looking for some other solution, feel free to create a new discussion from the link below.
