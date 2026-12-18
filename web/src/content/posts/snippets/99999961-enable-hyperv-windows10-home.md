---
title: "Enable Hyper-V on Windows 11 Home"
description: "Step by step guide to enable Hyper-V on Windows 11 Home with an unsupported DISM workaround"
pubDate: "2022-02-22"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "enable-hyper-v-on-windows-10-11-home"
tags:
    - "linux"
    - "windows"
keywords:
    - "linux"
    - "windows"
    - "hyper-v"
    - "virtualization"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Windows 11 Home edition doesn't come with Hyper-V, if you try to enable it from "Turn Windows features on or off" option from control panel
you would not find Hyper-V listed.

This is because Hyper-V is a Pro and Enterprise edition feature. Microsoft's
[Hyper-V installation guide](https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/quick-start/enable-hyper-v) states that the
Hyper-V role can't be installed on Windows 10 Home or Windows 11 Home. However, a
[workaround shared on Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/29175/installation-of-hyper-v-on-windows-10-home)
enables it from the command line.

> !!! warning "This workaround is unsupported."
>
> Microsoft does not support Hyper-V on Windows 11 Home, and doesn't document the workaround below. It adds the Hyper-V packages that are
> already present in your Windows installation with DISM, and a future Windows update may stop it from working. This post has not been
> retested on Windows 11 Home 24H2 or 25H2.
>
> Back up your PC before you try it. If you only need Linux, [WSL2]({filename}99999965-install-wsl2.md) is supported on Windows 11 Home. If
> you need Hyper-V itself, the supported option is to upgrade to Windows 11 Pro.

![windows-features](/images/99999961-windows-features.png)

## Enable Hyper-V from command line

We're going to use the [Windows Terminal](https://apps.microsoft.com/detail/9n0dx20hk701). On Windows 11 22H2 and later it is already
installed and is the default terminal. If you don't have it, install it from the
[Microsoft Store](https://apps.microsoft.com/detail/9n0dx20hk701).

### Step 1. Check Minimum System Requirements

Your PC should support hardware virtualisation for Hyper-V to work.

If you do not have hardware virtualisation, you will need to use an alternative such as [VirtualBox](https://www.virtualbox.org/) or
[VMware Workstation Pro](https://www.vmware.com/products/desktop-hypervisor/workstation-and-fusion), which is free for personal and
commercial use.

> !!! note "Many Windows devices already have virtualization enabled, so you may not need to change anything."
>
> If yours doesn't, follow Microsoft's guide to
> [enable virtualization on Windows](https://support.microsoft.com/en-us/windows/experience/enable-virtualization-on-windows).

Run the following command in the terminal

```powershell
Get-ComputerInfo -property "HyperV*"
```

You should get the below output

![windows virtualisation](/images/99999961-virtualisation.png)

This means that your PC supports hardware virtualisation.

### Step 2. Enable Hyper-V (unsupported workaround)

Create a file on your PC called "enable-hyperv.bat" and paste the following code in it.

```powershell
pushd "%~dp0"
dir /b %SystemRoot%\servicing\Packages\*Hyper-V*.mum >hyper-v.txt
for /f %%i in ('findstr /i . hyper-v.txt 2^>nul') do dism /online /norestart /add-package:"%SystemRoot%\servicing\Packages\%%i"
del hyper-v.txt
Dism /online /enable-feature /featurename:Microsoft-Hyper-V -All /LimitAccess /ALL
pause
```

Now run the batch file as an administrator, as shown below. ![enable-hyperv](/images/99999961-enable-hyperv.png)

This will go through several steps and will take some time to complete. Though it might seem it's repeating the same steps, let it complete
without interruption.

Once the process is complete, you should see the following message asking for confirmation to reboot your PC. Press Y to reboot.

![enable-hyperv-complete](/images/99999961-enable-hyperv-complete.png)

### Step 3. Check if Hyper-V is enabled

Open your terminal and run `optionalfeatures` to see the status of Windows features. You should be able to see a Hyper-V feature listed now.

![hyperv-enabled](/images/99999961-hyperv-enabled.png)

## Starting Hyper-V Manager

Go to the start menu and search for Hyper-V, open the Hyper-V Manager.

![open-hyperv-manager](/images/99999961-open-hyperv-manager.png)

From here you can start creating VMs, creating a new VM, or even creating a new VM template.

For a quick start, follow this [guide to installing Ubuntu on Hyper-V]({filename}99999960-install-ubuntu-on-windows.md)
