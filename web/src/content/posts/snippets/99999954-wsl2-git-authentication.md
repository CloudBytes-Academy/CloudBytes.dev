---
title: "Fix or configure Git authentication in WSL2"
description: "Configure Git authentication in WSL2 and avoid entering credentials every time"
pubDate: "2023-10-24"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "fix-or-configure-git-authentication-in-wsl2"
tags:
    - "git"
    - "wsl2"
keywords:
    - "git"
    - "wsl2"
    - "authentication"
    - "username"
    - "password"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

If you are using Git in WSL2, you might have noticed that you have to enter your username and password when working with private
repositories or every time you push to a remote repository. This occurs because Git is not able to access the credentials stored in the
Windows Credential Manager.

![Git auth error wsl2](/images/99999954-01-git-auth-error.png)

Let's see how to fix this issue.

## Pre-requisites

You need the following to complete this guide:

1. WSL2 installed and configured [(Guide to configure WSL2 on Windows 11)]({filename}99999965-install-wsl2.md)
2. Git CLI is installed - download from [here](https://git-scm.com/downloads)

## Configure Git authentication in WSL2

Open the WSL2 terminal and follow the steps below

### 1. Git configuration / config file

First, set your name by running the following command:

```bash
git config --global user.name "Your Name"
```

Next, set your email address by running the following command:

```bash
git config --global user.email "youremail@domain.com"
```

### 2. Configure Git Credential Manager

This part is important, and it depends on the version of Git installed on the Windows part of your OS (Not WSL2).

#### 2.1. Check Git version

Open the Microsoft Terminal / Powershell / CMD and run the following command:

```bash
git --version
```

![Git version windows](/images/99999954-02-git-version-windows.png)

#### 2.2. Find the Git Credential Manager path

Git Credential Manager (GCM) ships with Git for Windows, but where it is installed depends on the Git version and on whether you have the
64-bit (x64) or the ARM64 build of Git for Windows. Pick the path that matches your Git version from the table below:

| Git for Windows version                   | Path to Git Credential Manager                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| x64, `v2.56.0` and later                  | `/mnt/c/Program Files/Git/ucrt64/bin/git-credential-manager.exe`               |
| x64, later than `v2.39.0` up to `v2.55.x` | `/mnt/c/Program Files/Git/mingw64/bin/git-credential-manager.exe`              |
| `v2.36.1` to `v2.39.0`                    | `/mnt/c/Program Files/Git/mingw64/libexec/git-core/git-credential-manager.exe` |
| Earlier than `v2.36.1`                    | `/mnt/c/Program Files/Git/mingw64/bin/git-credential-manager-core.exe`         |
| ARM64, any version                        | `/mnt/c/Program Files/Git/clangarm64/bin/git-credential-manager.exe`           |

E.g. if `git --version` shows `git version 2.56.1.windows.2` on a 64-bit Windows machine, the path is
`/mnt/c/Program Files/Git/ucrt64/bin/git-credential-manager.exe`.

Before you configure it, go back to the **WSL2 terminal** and confirm that the file exists at that path. E.g. for Git `v2.56.0` or later on
x64, run:

```bash
ls -l "/mnt/c/Program Files/Git/ucrt64/bin/git-credential-manager.exe"
```

You should see the file listed. If you get `No such file or directory`, check the Git version again, or look for the file in the other
folders under `/mnt/c/Program Files/Git/`. If you installed Git for Windows somewhere other than `C:\Program Files\Git`, change the start of
the path to match.

#### 2.3. Configure Git Credential Manager

Now, in the **WSL2 terminal**, set the path you confirmed as the credential helper. Note that the space in `Program Files` must be escaped
with a backslash here. E.g. for Git `v2.56.0` or later on x64, run:

```bash
git config --global credential.helper "/mnt/c/Program\ Files/Git/ucrt64/bin/git-credential-manager.exe"
```

For the other versions, run the matching command below.

- x64, later than `v2.39.0` up to `v2.55.x`:

```bash
git config --global credential.helper "/mnt/c/Program\ Files/Git/mingw64/bin/git-credential-manager.exe"
```

- Between `v2.36.1` and `v2.39.0`:

```bash
git config --global credential.helper "/mnt/c/Program\ Files/Git/mingw64/libexec/git-core/git-credential-manager.exe"
```

- Earlier than `v2.36.1`:

```bash
git config --global credential.helper "/mnt/c/Program\ Files/Git/mingw64/bin/git-credential-manager-core.exe"
```

- ARM64, any version:

```bash
git config --global credential.helper "/mnt/c/Program\ Files/Git/clangarm64/bin/git-credential-manager.exe"
```

These paths come from the
[Git Credential Manager WSL documentation](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/wsl.md).

### 3. Test Git authentication

Now, try to clone a private repository or push to a remote repository. You should not be prompted for credentials.
