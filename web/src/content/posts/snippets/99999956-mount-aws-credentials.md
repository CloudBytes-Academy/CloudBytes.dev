---
title: "Mount AWS Credentials on VSCode Devcontainers"
description: "How to mount your local AWS credentials (~/.aws) into a VS Code devcontainer so they persist across container rebuilds"
pubDate: "2022-06-28"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "mount-aws-credentials-on-vscode-devcontainers"
tags:
    - "python"
    - "aws"
    - "vscode"
keywords:
    - "python"
    - "aws"
    - "docker"
    - "devcontainers"
    - "vscode"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

I've written in past about my
[preference of using VSCode's devcontainers for developing Python]({filename}99999997-replace-python-venv-with-vscode-devcontainers.md)
applications.

While I work extensively with Python & AWS, one of the problems I've faced is that everytime I create a new devcontainer or rebuild one, I
need to enter my AWS credentials again.

So I set about fixing this problem. I explored the idea of creating environmental variables and loading them directly into the container. I
thought about copying the credentials file itself onto the container during build. But of of them weren't clean ideas and had their own
problems.

Turns out all it requires is a simple statement on `devcontainer.json` file.

## How to mount AWS credentials on VSCode Devcontainers

Edit the `.devcontainer/devcontainer.json` file, add the following line after `build` instructions:

```json
	"mounts": [
		"source=${localEnv:HOME}${localEnv:USERPROFILE}/.aws,target=/home/vscode/.aws,type=bind,consistency=cached"
	],
```

The `source` uses both `${localEnv:HOME}` and `${localEnv:USERPROFILE}`, which is the form the
[VS Code documentation](https://code.visualstudio.com/remote/advancedcontainers/add-local-file-mount) gives for mounting a local home
folder. On macOS, Linux and WSL2, `HOME` is set and `USERPROFILE` is empty, so the source becomes `~/.aws`. On Windows, `USERPROFILE` is set
and `HOME` is usually empty, so the source becomes `%USERPROFILE%/.aws`, e.g. `C:\Users\<USERNAME>/.aws`. This lets you use the same
`devcontainer.json` whether you open the folder from WSL2 or directly from Windows.

> !!! warning
>
> If `HOME` is also set on your Windows machine (some tools set it), both values are joined and the path breaks. In that case, replace the
> `source` with the full path to your `.aws` folder.

The `target` assumes the container user is `vscode`, as in the default devcontainer images. If your container runs as a different user,
change `/home/vscode/.aws` to that user's home folder.
