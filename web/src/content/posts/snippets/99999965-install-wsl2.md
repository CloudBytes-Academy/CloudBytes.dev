---
title: "How to install WSL2 on Windows 11"
description: "A guide to install WSL2 and Ubuntu on Windows 11"
pubDate: "2021-11-26"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "how-to-install-wsl2-on-windows-10-11"
tags:
    - "wsl2"
    - "windows"
keywords:
    - "wsl2"
    - "windows"
    - "wsl2 install"
    - "wsl 2 install"
    - "wsl"
    - "wsl2 installation"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

Windows Subsystem for Linux 2 (WSL2) lets you run a Linux distribution such as Ubuntu directly on Windows, without setting up a separate
virtual machine or dual boot. On Windows 11, installing it takes a single command.

To use the `wsl --install` command, you must be running:

- Windows 11, or
- Windows 10 version 2004 or higher (Build 19041 and above).

Windows 10
[reached end of support on October 14, 2025](https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/windows-10-support-has-ended-on-october-14-2025),
so this guide targets Windows 11.

## Installing WSL2 on Windows 11

Open Windows Terminal or PowerShell as an administrator (right click on it and select "**Run as administrator**"), then run the below
command:

```powershell
wsl --install
```

This will take care of all the steps required, i.e.

1. Enable the Windows features that WSL needs
2. Install WSL, with WSL2 as the default version for new Linux distributions
3. Install the default Linux distribution, **Ubuntu**, which is always the latest Ubuntu LTS release (currently Ubuntu 26.04 LTS)

![Install WSL](/images/99999965-install-wsl.gif)

Once the command finishes, restart your PC. Then type `wsl` in your terminal and press enter to login to WSL2, or open **Ubuntu** from the
Start menu.

On the first launch, Ubuntu will ask you to create a default Unix user account, i.e. a username and a password for Linux.

To confirm that Ubuntu is running on WSL2, run the following command in PowerShell:

```powershell
wsl --list --verbose
```

You should see `Ubuntu` with `2` in the `VERSION` column.

## If WSL is already installed

`wsl --install` installs everything only if WSL is not installed at all. If you run it and see the WSL help text instead, WSL is already
installed.

To see the Linux distributions available, run:

```powershell
wsl --list --online
```

Then install the one you want, e.g. Ubuntu:

```powershell
wsl --install -d Ubuntu
```

To update an existing WSL installation to the latest version, run:

```powershell
wsl --update
```

## Older versions of Windows

An earlier version of this post had a manual installation method for Windows 10 builds older than version 2004 (Build 19041). Those builds
have been out of support for years, and Windows 10 itself is now out of support, so update to Windows 11 if you can.

If you really need to install WSL on an older build, follow Microsoft's
[manual installation steps for older versions of WSL](https://learn.microsoft.com/en-us/windows/wsl/install-manual).
