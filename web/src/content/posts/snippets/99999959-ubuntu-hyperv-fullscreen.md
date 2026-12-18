---
title: "Make Ubuntu Fullscreen on Windows Hyper-V"
description: "How to run Ubuntu with full resolution in fullscreen mode on Windows Hyper-V"
pubDate: "2022-03-12"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "make-ubuntu-fullscreen-on-windows-hyper-v"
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

I previously explained how to [install Ubuntu in a VM on Windows using Hyper-V]({filename}99999960-install-ubuntu-on-windows.md). However,
the VM display may not run at your monitor's resolution, so in full screen mode the desktop doesn't fill the screen.

![99999959-ubuntu-hyperv-low-res](/images/99999959-ubuntu-hyperv-low-res.png)

This guide is for a current Ubuntu LTS release (Ubuntu 26.04 LTS or 24.04 LTS) running in a Generation 2 Hyper-V VM.

## Why the old `video=hyperv_fb` fix no longer works

An earlier version of this post told you to add `video=hyperv_fb:1920x1080` to `GRUB_CMDLINE_LINUX_DEFAULT` in `/etc/default/grub`. That
setting is read by `hyperv_fb`, the old Hyper-V framebuffer driver, and current Ubuntu LTS kernels don't include that driver:

- The Linux kernel [deprecated `hyperv_fb`](https://github.com/torvalds/linux/commit/34b4620349fe) in favour of the Hyper-V DRM driver,
  `hyperv_drm`, and [removed it](https://github.com/torvalds/linux/commit/40227f2efcfb) in Linux 7.0.
- Ubuntu 26.04 LTS and the Ubuntu 24.04 LTS hardware enablement kernel use Linux 7.0, and the Ubuntu 24.04 LTS 6.8 kernel is built without
  `hyperv_fb` as well.

On these kernels the display is driven by `hyperv_drm`, and a `video=hyperv_fb:...` setting is ignored. So the resolution is now set in one
of the two ways below.

## Option 1: Change the resolution in Ubuntu's display settings

`hyperv_drm` offers Ubuntu the standard resolutions up to the largest one the Hyper-V host allows, so you can pick one in the display
settings like on a physical machine.

1. Open **Settings** and go to **Displays**.
2. Choose your monitor's resolution, e.g. `1920 x 1080`, from the **Resolution** list.
3. Click on **Apply** and confirm that you want to keep the new settings.

If the resolution you want isn't in the list, use Option 2.

## Option 2: Set the resolution from the Windows host

You can also tell Hyper-V which resolution to offer the VM. If you set it as the only supported resolution, Ubuntu uses it by default.

First, shut down the Ubuntu VM. Then open Windows Terminal or PowerShell as an administrator and run the following command, replace
`<VM Name>` with the name of your VM as shown in Hyper-V Manager, and the numbers with your monitor's resolution:

```powershell
Set-VMVideo -VMName "<VM Name>" -HorizontalResolution 1920 -VerticalResolution 1080 -ResolutionType Single
```

`-ResolutionType Single` makes `1920 x 1080` the only resolution the VM supports. If you would rather keep the other resolutions available,
use `-ResolutionType Maximum`, which makes it the largest supported resolution instead.

Now start the VM again.

To undo this and go back to Hyper-V's standard list of resolutions, shut down the VM and run:

```powershell
Set-VMVideo -VMName "<VM Name>" -ResolutionType Default
```

## Switch to full screen mode

Once Ubuntu runs at your monitor's resolution, open the **Virtual Machine Connection** window of your VM and select **View** > **Full Screen
Mode**.

To switch back to window mode, press `Ctrl+Alt+Break`.

## If you added `video=hyperv_fb` earlier

If you followed the earlier version of this post, the `video=hyperv_fb:1920x1080` setting is still in your GRUB configuration. It is ignored
on current kernels, but you can remove it.

Open the GRUB settings using nano editor:

```bash
sudo nano /etc/default/grub
```

Change the `GRUB_CMDLINE_LINUX_DEFAULT` variable back to Ubuntu's default:

```bash
GRUB_CMDLINE_LINUX_DEFAULT="quiet splash"
```

Press `Ctrl+X` to exit nano editor and then `Y` followed by `Enter` to save the changes.

Next, run the following command to update grub settings:

```bash
sudo update-grub
```

Finally, restart Ubuntu by running the following command:

```bash
sudo reboot
```
