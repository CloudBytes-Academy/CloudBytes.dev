---
title: "Beginner's guide to installing Pelican in a Container"
description:
    "Step by step guide on how to install and configure Pelican in a Docker Container for development for developement os static websites
    following Jamstack architecture"
pubDate: "2021-07-13"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "beginners-guide-to-installing-pelican-in-a-container"
tags:
    - "python"
    - "pelican"
    - "vscode"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Pelican is a type of Static Site Generator (SSG) written in Python that follows the Jamstack architecture pattern. It is easily the most
popular Python based SSG with Nikola and Lektor coming in a distant second and third.

**Pelican's popularity is largely due to the fact that**<br> a. It is written in Python<br> b. It has a rich ecosystem of plugins and
themes<br> c. It uses Jinja2 as templating language, making it extremely easy to build your own theme<br> d. It is extremely stable, having
been around for almost a decade and well documented<br> e. It is actively maintained by close to 400 contributors

![Pelican active maintained github](/images/99999993-pelican_github_activity.png)

## Getting Started

First create your GitHub repository that will host the codebase. Then

1. Fire up VSCode and press `Shift+Ctrl+P` to bring up the command palette. <br>
2. Run _"Dev Containers: Clone Repository in Container Volume..."_, then follow the steps to select the repository you want to clone. <br>
3. When asked to pick a starting point, search the list of Dev Container Templates for _"Python 3"_, <br>
4. then choose `3.13-trixie` as the Python version. Any 3.13 or later version works; Pelican 4.12 needs Python 3.11 or later. <br>
5. `[OPTIONAL]` Add Node.js through the _"Node.js (via nvm), yarn and pnpm"_ Dev Container Feature. Run _"Dev Containers: Configure
   Container Features"_ and select it, or add it to `devcontainer.json` yourself and run _"Dev Containers: Rebuild Container"_:

```json
"features": {
    "ghcr.io/devcontainers/features/node:2": {}
}
```

> While we don't need Node.js for Pelican, you will need NPM (which gets installed together as a bundle) in future to work directly with
> Firebase. However, this is an optional step and not required for this tutorial.

Once the container is created you will see a folder named `.devcontainer` in the VSCode explorer pane. It contains a single file,
`devcontainer.json`, which tells VSCode which container image to use (its tag carries the Python version you picked) and holds any Features
you add, plus commented-out examples of other settings such as forwarded ports. There is no `Dockerfile`, because the Python 3 template uses
a prebuilt image (`mcr.microsoft.com/devcontainers/python`).

You should now have a devcontainer configured.

Open the VSCode terminal, you will notice you're inside a Linux machine. To verify, run

```bash
cat /etc/os-release
```

This will display something similar to the below

```bash
PRETTY_NAME="Debian GNU/Linux 13 (trixie)"
NAME="Debian GNU/Linux"
VERSION_ID="13"
VERSION="13 (trixie)"
VERSION_CODENAME=trixie
DEBIAN_VERSION_FULL=13.7
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"
```

## Installing Pelican in the devcontainer

In VSCode, bring up your terminal and then install Pelican by running

```bash
pip install "pelican[markdown]"
```

This will install pelican and all its dependencies including support for markdown

### Step 3: Setup Pelican

In the terminal type the below to trigger Pelican setup

```bash
pelican-quickstart
```

This starts the interactive setup where you are asked a series of question, choose as per below 👇🏽 (blank means leave the default by
pressing Enter)

<!-- prettier-ignore -->
```none
> Where do you want to create your new web site? [.] 
> What will be the title of this web site? MyPelicanWebsite
> Who will be the author of this web site? Me
> What will be the default language of this web site? [en] 
> Do you want to specify a URL prefix? e.g., https://example.com   (Y/n) N
> Do you want to enable article pagination? (Y/n) Y
> How many articles per page do you want? [10] 
> What is your time zone? [Europe/Paris] 
> Do you want to generate a tasks.py/Makefile to automate generation and publishing? (Y/n) 
> Do you want to upload your website using FTP? (y/N) 
> Do you want to upload your website using SSH? (y/N) 
> Do you want to upload your website using Dropbox? (y/N) 
> Do you want to upload your website using S3? (y/N) 
> Do you want to upload your website using Rackspace Cloud Files? (y/N) 
> Do you want to upload your website using GitHub Pages? (y/N) 
Done. Your new project is available at /workspaces/myWorkingFolder
```

We haven't used the default GitHub Pages setting because it only publishes the output but doesn't automate the process of building.

You content is stored in the "content" folder, create a file named `my-first-post.md` in that folder with the below contents

<!-- prettier-ignore -->
```markdown
Title: My First automated blog post
Date: 2021-07-10
Category: Snippets
Tags: github, python, pelican
Author: Me
Summary: A guide to configuring automated Continuous Deployment (CD) of \
static site generated by Pelican SSG from GitHub repository to GitHub pages using GitHub Actions

## This is my first blog post
And it looks wonderful!
```

## Test your Pelican website

To generate and serve your Pelican Website, run the below command

```bashs
make devserver
```

This will build your blog in the `output` folder and start serving it on `localhost:8000`.

Start your browser and open the URL `localhost:8000`, and congrats 🎉🙌🏽🎇🎊🎈 you blog is up and running.

![Pelican blog default theme](/images/99999995-pelican-blog.png)
