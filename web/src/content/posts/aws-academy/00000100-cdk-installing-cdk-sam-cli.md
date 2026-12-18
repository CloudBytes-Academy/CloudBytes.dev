---
title: "Install and configure AWS Cloud Development Kit (AWS CDK)"
description: "A guide to how to install and configure AWS CDK on Windows 10/11, MacOS, and WSL2/Linux."
pubDate: "2023-10-15"
updatedDate: "2026-12-18"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "install-and-configure-aws-cloud-development-kit-aws-cdk"
tags:
    - "aws"
    - "cdk"
keywords:
    - "aws"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 2
---

In this article, we will learn how to install and configure AWS CDK and SAM CLI. This is a prerequisite for the AWS CDK series. There are
three steps to this process:

1. Install NVM and Node.js
2. Install AWS CDK CLI using NPM
3. Install AWS SAM CLI

Now you may think why do we need to install NVM and Node.js when we will use Python?

Well, AWS CDK CLI is mainly available as a NPM package so installing it from NPM is the easiest way. This allows us to use the CDK CLI to
create and manage CDK projects.

The actual CDK project will be written in Python but we will use the CDK CLI to create and manage the project.

## Prerequisites

1. **AWS CLI**: Follow the guide [here]({filename}/aws/12500000-aws-cli-intro.md) to install and configure AWS CLI for your operating
   system.

## Install NVM and Node.js

1. [For WSL2 on Windows 10/11 or Linux](#for-wsl2-on-windows-1011-or-linux)
2. [For Windows 10/11](#for-windows-1011)
3. [For MacOS](#for-macos)

### For WSL2 on Windows 10/11 or Linux

We will be using Ubuntu 22.04 LTS on WSL2 on Windows 10/11 for this series. But this guide should work for any other version. We will
install NVM, Node.js, AWS CDK, and AWS SAM CLI.

a) Let's first make sure `curl`, `unzip` and `libatomic1` are installed. Recent Node.js builds for Linux need `libatomic1`, which a minimal
Ubuntu install doesn't include, and we will need `unzip` later for the SAM CLI.

```bash
sudo apt-get update && sudo apt-get install curl unzip libatomic1 -y
```

b) Then, install NVM using the official install script.

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
```

The script adds NVM to your `~/.bashrc`. `v0.42.0` is the latest NVM release at the time of writing; you can find the current one on the
[NVM releases page](https://github.com/nvm-sh/nvm/releases).

c) Then, restart the shell (or run `source ~/.bashrc`) and run the below command to verify that NVM is installed.

```bash
nvm --version
```

d) Now, install Node.js using the following command. I prefer installing the LTS version to ensure a bug-free experience.

```bash
nvm install --lts
```

![Install Node.js using NVM](/images/00000000-01-wsl2-nvm-nodejs.png)

After this, jump to the [Install AWS CDK CLI](#install-aws-cdk-cli) section.

### For Windows 10/11

If WSL2 is not available, you can install Node.js on Windows 10/11 directly using `nvm-windows`.

a) First, download the `nvm-windows` installer from the [latest release page](https://github.com/nvm-windows/nvm/releases/latest). At the
time of writing the latest release is v2.0.1. Pick `nvm-2.0.1-x64-setup.exe` for an Intel or AMD PC, or `nvm-2.0.1-arm64-setup.exe` for an
ARM PC, and run it.

<!-- prettier-ignore -->
!!! warning
    Run the installer as your normal user, not as Administrator. Version 2 installs into your own user profile and doesn't need administrator rights.

b) Open a new PowerShell window and confirm the installation by running the following command.

```powershell
nvm --version
```

c) Now, install the latest LTS version of Node.js using the following command.

```powershell
nvm install lts
```

d) Switch to the version you just installed and confirm it works.

```powershell
nvm use lts
node --version
```

If this is the first Node.js version `nvm-windows` has installed, `nvm install` already switched to it and printed
`Now using Node.js v<version> by default.`, so `nvm use lts` doesn't change anything. If you had another version installed before,
`nvm install` leaves that one active, and `nvm use lts` switches to the new one.

After this, jump to the [Install AWS CDK CLI](#install-aws-cdk-cli) section.

### For MacOS

On MacOS we use the same official NVM install script as on Linux. Homebrew is not a supported way to install NVM, so we don't use it here.

a) The install script needs the Xcode command line tools. Install them with the following command. If they are already installed, the
command will tell you so and you can move on.

```bash
xcode-select --install
```

b) The default shell on MacOS is `zsh`, and the install script adds NVM to `~/.zshrc`. A new Mac doesn't have this file, so create it first.

```bash
touch ~/.zshrc
```

c) Install NVM using the official install script.

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
```

d) Then, reload your profile and verify that NVM is installed.

```bash
source ~/.zshrc
nvm --version
```

e) Finally, install Node.js using the following command.

```bash
nvm install --lts
```

## Install AWS CDK CLI

Now that we have installed NVM and Node.js, we can install AWS CDK CLI using NPM.

Run the following command to install AWS CDK CLI.

```bash
npm install -g aws-cdk
```

![Install AWS CDK CLI](/images/00000000-04-aws-cdk-install.png)

Then, verify that the CDK CLI is installed.

```bash
cdk --version
```

## Install AWS SAM CLI

The AWS SAM CLI is a separate tool from AWS. Several later posts in this series list it as a prerequisite alongside CDK. AWS provides an
installer for each operating system; the steps below follow the
[official installation guide](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html).

### SAM CLI on WSL2 or Linux

a) Download the installer and unzip it into a folder called `sam-installation`.

```bash
curl -L -o aws-sam-cli-linux-x86_64.zip https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-linux-x86_64.zip
unzip aws-sam-cli-linux-x86_64.zip -d sam-installation
```

If you are on an ARM machine, replace `x86_64` with `arm64` in both commands.

b) Run the installer.

```bash
sudo ./sam-installation/install
```

c) Verify the installation. You should see `SAM CLI, version` followed by the version number.

```bash
sam --version
```

You can now delete the zip file and the `sam-installation` folder.

### SAM CLI on Windows 10/11

a) Download the [AWS SAM CLI MSI installer](https://github.com/aws/aws-sam-cli/releases/latest/download/AWS_SAM_CLI_64_PY3.msi) and run it.

b) Open a new PowerShell window and verify the installation.

```powershell
sam --version
```

The official guide also recommends enabling long paths on Windows and installing Git if you plan to use `sam init`. See the
[Windows section of the guide](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) for
those steps.

### SAM CLI on MacOS

a) Download the package installer for your Mac and run it:

- Apple silicon (M1 and newer):
  [aws-sam-cli-macos-arm64.pkg](https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-macos-arm64.pkg)
- Intel: [aws-sam-cli-macos-x86_64.pkg](https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-macos-x86_64.pkg)

The SAM CLI needs MacOS 13 or newer. AWS no longer maintains a Homebrew formula for it, so use the package installer.

b) Verify the installation.

```bash
which sam
sam --version
```

`which sam` should print `/usr/local/bin/sam`.
