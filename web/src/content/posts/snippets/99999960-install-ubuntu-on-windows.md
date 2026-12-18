---
title: "Install Ubuntu in a VM on Windows using Hyper-V"
description: "Step by step guide to install Ubuntu 26.04 LTS in a VM on Windows 11 using Hyper-V"
pubDate: "2022-02-23"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "install-ubuntu-in-a-vm-on-windows-using-hyper-v"
tags:
    - "linux"
    - "windows"
keywords:
    - "linux"
    - "windows"
    - "hyper-v"
    - "virtualization"
    - "ubuntu"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

I wrote earlier about how to install [Ubuntu using WSL2 on Windows]({filename}99999965-install-wsl2.md), and also how to
[configure Hyper-V on Windows 11 Home edition]({filename}99999961-enable-hyperv-windows10-home.md). In this post I will show you how to
install Ubuntu 26.04 LTS in a VM on Windows 11 using Hyper-V.

You need to have Hyper-V enabled on your Windows 11. Hyper-V is included in Windows 11 Pro and Enterprise. On Windows 11 Home it is not
supported, but you can follow [this guide]({filename}99999961-enable-hyperv-windows10-home.md) to enable it with an unsupported workaround.

## Download the Ubuntu ISO

Download the **Ubuntu 26.04 LTS** desktop ISO from [here](https://ubuntu.com/download/desktop).

Ubuntu lists the following system requirements for Ubuntu Desktop, so plan your VM to match them:

- 2 GHz dual-core processor or better
- 6 GB system memory
- 25 GB of free hard drive space

## Create a New VM

### Step 1: Open the Hyper-V Manager

Open the start menu and search for "**Hyper-V Manager**". Click on "**Open**", to start the **Hyper-V Manager**.

![open-hyperv-manager](/images/99999960-open-hyperv-manager.png)

### Step 2: Create a new VM

Next, in the **Hyper-V Manager**, click on "**New**" in "**Actions**" panel on right, then select "**Virtual Machine**". This will start the
"**New Virtual Machine Wizard**"

![hyperv-new](/images/99999960-hyperv-new.png)

### Step 3: Configure the VM

1. **Before You Begin** - This is an informational panel, click on **Next** to continue.
2. **Specify Name and Location** - Enter a name for the VM. You can leave the location to default. Press **Next**.
3. **Specify Generation** - Select the generation of the VM, choose "**Generation 2**" and press **Next**.
4. **Assign Memory** - Select the amount of memory to assign to the VM. Ubuntu needs at least 6 GB, so enter at least 6144 MB. Press
   **Next**.
5. **Configure Networking** - Click on **Connection** and choose **Default Switch**. Press **Next**.
6. **Connect Virtual Hard Disk** - You can leave the defaults, just make sure the disk is at least 25 GB. Press **Next**.
7. **Installation Options** - Select "**Install an operating system from a bootable image file**", browse to select the Ubuntu ISO you
   downloaded earlier, and press **Next**.
8. **Summary** - Click on **Finish** to finish configuration and create a VM.

Now you should see a new VM in the "Virtual Machines" list.

![virtual-machines-list](/images/99999960-virtual-machines-list.png)

### Configure Boot Options

Before you can start your Ubuntu VM, you need to configure UEFI settings. Right click on the VM you created and select "**Settings**".

In the settings menu that opens, click on **Security**. Then under **Secure Boot**, check the **Enable Secure Boot** checkbox then in
**Template** dropdown, choose **Microsoft UEFI Certificate Authority**. This is the template for Linux operating systems.

Ubuntu also needs a dual-core processor, so in the same settings menu click on **Processor** and set the number of virtual processors to
**2** or more.

Now click on **Apply** and then on **OK** to close the settings menu.

### Start the VM

Now, right click on the VM you want to start, then click on **Connect**. In the dialog that opens, click on **Start**.

![ubuntu-demo-conn](/images/99999960-ubuntu-demo-conn.png)

If you see a boot menu, don't do anything, it will continue in a few seconds.

On the first boot, the installer will guide you. Follow the steps to complete the Ubuntu installation.

## Configure Ubuntu Installation

Follow the below steps, these are recommended by me personally, but you can choose as per your convenience. Press **Next** to move to the
next screen.

1. **Welcome to Ubuntu** - Choose your language (English).
2. **Accessibility** - Leave the defaults unless you need any of the options.
3. **Keyboard layout** - Select your keyboard layout. I chose the default (English US).
4. **Internet connection** - Choose **Use wired connection**. The VM's network adapter shows up as a wired connection.
5. **Update available** - This screen only appears if a newer version of the installer is available. You can update the installer or skip
   it.
6. **Try or install Ubuntu** - Choose **Install Ubuntu**.
7. **Type of installation** - Choose **Interactive installation**.
8. **Applications** - Choose **Default selection** for just the essentials, or **Extended selection** for office tools and utilities as
   well.
9. **Optimise your computer** - Third-party drivers for graphics and Wi-Fi hardware aren't needed in a VM, so you can leave these options
   unchecked.
10. **Disk setup** - Choose **Erase disk and install Ubuntu**. This only erases the VM's virtual hard disk, not your PC's disk.
11. **Create your account** - Enter your name, the computer's name, your username and password.
12. **Select your timezone** - Usually the default is correct.
13. **Ready to install** - Review your choices, then click on **Install**.

This will start the installation process, it will take a few minutes to complete. Once you see **Installation complete**, click on **Restart
now**.

The VM will then ask you to "**Please remove the installation medium, then press ENTER**". In the VM's connection window, open the **Media**
menu and eject the Ubuntu ISO from the DVD drive, then press **Enter**.

If the restart process is stuck, go back to the Hyper-V Manager and right click on VM and click on **Turn off**. Then right click again,
click on "**Connect**" and then click on "**Start**".

### Configure your Ubuntu Profile

On the first login a welcome wizard will guide you through a few settings.

1. **Welcome to Ubuntu** - Click on **Next**.
2. **Enable Ubuntu Pro** - Ubuntu Pro is free for personal use. You can set it up now or skip it.
3. **Location Services** - I chose to turn off Location Services. This page also lets you turn automatic problem reporting on or off.
4. **Help Improve Ubuntu** - Choose whether to share system data with the Ubuntu team. I chose not to.
5. **Choose how Ubuntu looks** - Choose the **Default** or **Dark** style.
6. **Ready to go** - This page links to the App Center, where you can install additional software. Click on **Finish** to start using
   Ubuntu.

This should complete the setup.

### [Bonus] Configure your Ubuntu run in fullscreen mode with full resolution

The resolution of the VM may not match your monitor, so in full screen mode the desktop doesn't fill the screen.

To run the VM in fullscreen mode with full resolution, follow the instructions in this guide:
[Make Ubuntu Fullscreen on Windows Hyper-V]({filename}99999959-ubuntu-hyperv-fullscreen.md).
