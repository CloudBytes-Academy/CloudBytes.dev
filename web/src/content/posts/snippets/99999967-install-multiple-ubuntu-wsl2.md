---
title: "How to install multiple instances of Ubuntu in WSL2"
description: "A guide to installing multiple fresh instances of Ubuntu in WSL2"
pubDate: "2026-04-13"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "how-to-install-multiple-instances-of-ubuntu-in-wsl2"
tags:
    - "wsl"
    - "ubuntu"
    - "windows"
keywords:
    - "ubuntu"
    - "wsl"
    - "wsl2"
    - "linux"
    - "windows"
    - "install multiple ubuntu in wsl2"
author: "Rehan Haider"
authorSlug: "rehan-haider"
youtubeId: "okkO1xD4LRU"
---

[TOC]

**Last Updated:** 2026-12-17

Windows Subsystem for Linux 2 ([WSL2](https://learn.microsoft.com/en-us/windows/wsl/install)) is the second iteration of WSL. It runs an
actual Linux kernel, an upgrade over the first version (WSL1), which translated Linux system calls instead.

It's a great tool for developers who need Linux to develop and test their apps. And sometimes, you just want more than one instance of
Ubuntu on your machine, e.g. a separate one for each project.

## Installing multiple instances of Ubuntu in WSL2

You need Windows 11, or Windows 10 version 2004 or higher (Build 19041 and above). Windows 10
[reached end of support on October 14, 2025](https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/windows-10-support-has-ended-on-october-14-2025),
so Windows 11 is recommended.

### Step 1: Install the latest version of Ubuntu in WSL2

If you don't have WSL yet, run the below command in Windows Terminal or PowerShell opened as an administrator:

```powershell
wsl --install
```

This will take care of all the steps required, i.e.

1. Enable the Windows features that WSL needs
2. Install WSL, with WSL2 as the default version
3. Install the default Linux distribution, **Ubuntu**, which is always the latest Ubuntu LTS release (currently Ubuntu 26.04 LTS)

![Install WSL](/images/99999967-01-install-wsl.gif)

Restart your PC once it finishes. Then run `wsl` to open the WSL2 shell. On the first login you will be asked to choose a username and
password.

If you already had WSL installed, update it to the latest version instead, as the `--name` and `--from-file` options used below need a
recent release:

```powershell
wsl --update
```

### Step 2: Install a second instance of Ubuntu

`wsl --install` can install the same distribution more than once, as long as you give each copy its own name with the `--name` option.

First, list the distributions you can install:

```powershell
wsl --list --online
```

Then run the below command to install a second copy of Ubuntu 26.04 LTS named `ubuntu-2`:

```powershell
wsl --install Ubuntu-26.04 --name ubuntu-2
```

1. Replace `Ubuntu-26.04` with any distribution from the list, e.g. `Ubuntu-24.04` if you need the previous LTS release.
2. Replace `ubuntu-2` with the name you want to give to the new instance.
3. Optionally, add `--location <Installation Folder>` to store the instance in a folder of your choice, e.g. `--location D:\WSL\ubuntu-2`.

WSL downloads Ubuntu, registers it as `ubuntu-2` and opens it. On the first launch, Ubuntu asks you to create a default Unix user account
with a username and password, just like in Step 1, so there is no need to create a user manually.

### Step 3: Login to the second instance of Ubuntu

Run `wsl -l -v` to see the list of distributions installed. You should see `ubuntu-2` next to `Ubuntu`.

To login to the second instance, run:

```powershell
wsl -d ubuntu-2
```

Repeat Step 2 with a different name, e.g. `ubuntu-3`, for every additional instance you need.

## Install from a downloaded .wsl image

If you want a specific Ubuntu point release, or you want to keep the image file around for offline installs, you can download the image
yourself. Canonical publishes WSL images as `.wsl` files on releases.ubuntu.com:

- Ubuntu 26.04 LTS: [releases.ubuntu.com/26.04](https://releases.ubuntu.com/26.04/), e.g. `ubuntu-26.04.1-wsl-amd64.wsl`
- Ubuntu 24.04 LTS: [releases.ubuntu.com/noble](https://releases.ubuntu.com/noble/), e.g. `ubuntu-24.04.5-wsl-amd64.wsl`

These are images for x64 (amd64) PCs. Images for ARM64 PCs are on cdimages.ubuntu.com, e.g.
[Ubuntu 26.04.1 for ARM64](https://cdimages.ubuntu.com/releases/26.04.1/release/ubuntu-26.04.1-wsl-arm64.wsl).

### Step 1: Download the Ubuntu WSL image

Windows ships with `curl.exe`. Make sure you type `curl.exe` and not just `curl`: in Windows PowerShell 5.1, `curl` is an alias for
`Invoke-WebRequest`, which doesn't accept curl's options. Using `curl.exe` works the same way in Windows PowerShell, PowerShell 7 and
Command Prompt.

Run the following command to download the Ubuntu 26.04.1 WSL image to the current directory:

```powershell
curl.exe -L -o ubuntu-26.04.1-wsl-amd64.wsl https://releases.ubuntu.com/26.04.1/ubuntu-26.04.1-wsl-amd64.wsl
```

The file is about 400 MB. If you need a different version, open the release folders linked above and replace the file name and URL in the
above command with the version you want to download.

### Step 2: Install the image as a new instance

Run the below command and

1. Replace `ubuntu-3` with the name you want to give to the new instance,
2. Optionally add `--location <Installation Folder>` to choose where the instance is stored.

```powershell
wsl --install --from-file .\ubuntu-26.04.1-wsl-amd64.wsl --name ubuntu-3
```

As with `wsl --install` in Step 2 above, Ubuntu asks you to create a default Unix user account on the first launch.

After that run `wsl -l -v` to see the list of distributions installed, and `wsl -d ubuntu-3` to login.

### Alternative: Import the image with `wsl --import`

Older guides, including an earlier version of this one, use `wsl --import` instead. It still works with the `.wsl` image:

```powershell
wsl --import <Distribution Name> <Installation Folder> .\ubuntu-26.04.1-wsl-amd64.wsl
```

But `wsl --import` skips Ubuntu's first launch setup, so you are logged in as root and have to create your user yourself. Login with
`wsl -d <Distribution Name>`, then follow the steps below.

#### Setup user accounts

While logged in to the new instance as root, run the below command, replace `<USERNAME>` with the username of your choice:

```bash
NEW_USER=<USERNAME>
```

Then, run the following command to create the user account and set the password:

```bash
useradd -m -G sudo -s /bin/bash "$NEW_USER"
passwd "$NEW_USER"
```

![create-user-ubuntu](/images/99999967-05-create-user-ubuntu.png)

#### Configure default user

Next, configure the instance to log in as your new user by default instead of root.

Ubuntu's WSL image already has an `/etc/wsl.conf` file that turns on systemd, so append to it with `tee -a` rather than overwriting it.
Paste the entire block of code below into your terminal and press enter:

```bash
tee -a /etc/wsl.conf <<_EOF

[user]
default=${NEW_USER}
_EOF
```

#### Login as the new user

First, exit the WSL by running `logout`, then shut down the instance by running

```powershell
wsl --terminate <Distribution Name>
```

Finally, login to the instance again:

```powershell
wsl -d <Distribution Name>
```

You should now be logged in as the new user.
