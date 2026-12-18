---
title: "How to install Node.js and NPM on WSL2"
description: "A short guide to installing Node.js and NPM on WSL2"
pubDate: "2021-12-12"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "how-to-install-node-js-and-npm-on-wsl2"
tags:
    - "wsl2"
    - "node"
keywords:
    - "wsl2"
    - "node.js"
    - "npm"
    - "install node.js"
    - "install npm"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

If you are using WSL2 / Ubuntu, you can install Node.js by running `sudo apt install nodejs`, but this will not install the latest version
of Node.js. You can check the version of Node.js available in Ubuntu's default repository by running the below command:

```bash
apt list | grep nodejs
```

At the time of writing (December 2026), Ubuntu 24.04 LTS offers Node.js 18 (`nodejs/noble 18.19.1+dfsg-6ubuntu5`) and Ubuntu 26.04 LTS
offers Node.js 22 (`nodejs/resolute 22.22.1+dfsg+~cs22.19.15-1ubuntu1`). Both are behind the current Node.js LTS release.

This guide will walk you through the steps to install the latest LTS version of Node.js on WSL2 using NVM (Node Version Manager).

## Install libatomic1

Node.js 26, the current LTS release, needs the `libatomic1` library. Ubuntu 26.04 already includes it, but the Ubuntu 24.04 WSL image
doesn't, and without it `node` fails with `error while loading shared libraries: libatomic.so.1`. Install it first:

```bash
sudo apt update
sudo apt install -y libatomic1
```

If it's already installed, `apt` will tell you so and do nothing.

## Install NVM (Node Version Manager)

Install the latest version of NVM by running the following command:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
```

> !!! note "v0.42.0 is the latest NVM release at the time of writing."
>
> Check the [NVM releases page](https://github.com/nvm-sh/nvm/releases/latest) for a newer version, and replace `v0.42.0` in the command
> above with it.

## Reload your shell

The installer adds NVM to your `~/.bashrc`, but the shell you are using has already read that file, so `nvm` isn't available yet. If you run
`nvm --version` now, you will get `nvm: command not found`.

Reload your `~/.bashrc` by running:

```bash
source ~/.bashrc
```

Or close the terminal and open a new one.

Now confirm your installation and check the version of NVM by running the following command:

```bash
nvm --version
```

You should see `0.42.0`.

## Install Node.js & NPM

Install the latest LTS version of Node.js by running:

```bash
nvm install --lts
```

This will install both Node.js and NPM, and make the latest LTS version the default for new shells.

To see all the LTS versions available to install, run:

```bash
nvm ls-remote --lts
```

To install a specific version of Node.js instead, pass its version number, e.g. to install the latest Node.js 24 release run:

```bash
nvm install 24
```

And if you want the newest release rather than the latest LTS, run `nvm install node`. `node` is an alias for the latest version of Node.js.

Now confirm the version of Node.js installed by running the following command:

```bash
node --version
```

You can also check the version of NPM by running the following command:

```bash
npm --version
```
