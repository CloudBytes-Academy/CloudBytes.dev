---
title: "Develop remotely on Raspberry Pi using VSCode Remote SSH"
description: "How to connect and develop remotely on Raspberry PI by SSHing in using VSCode"
pubDate: "2021-10-16"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "develop-remotely-on-raspberry-pi-using-vscode-remote-ssh"
tags:
    - "python"
    - "raspberrypi"
keywords:
    - "python"
    - "raspberrypi"
    - "vscode"
    - "ssh"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

So you got yourself a Raspberry Pi and want to develop something on it.

Raspberry Pi is of course lightweight, and consumes very little power but that also makes it quite unsuitable for developing anything small
apps and running lightweight code editors such as Geany, Thonny etc.

![Raspberry Pi](/images/99999974-raspberry-pi.png)

You could use VIM, but then you need to login to your Raspberry Pi using either VNC Viewer, or SSH into Raspberry Pi using some form of
terminal. But for a VSCode fan such as me, that's not an acceptable option specially because I don't want to reconfigure all of my
preferences.

So the compromise is, you can simply use VSCode on your PC and use VSCOde to SSH in to the Raspberry PI and develop remotely.

## Before you start

### Check that your Raspberry Pi is supported

When you connect, VS Code installs a server on the Raspberry Pi, and that server has
[its own requirements](https://code.visualstudio.com/docs/remote/linux):

- **OS**: Raspberry Pi OS Buster (Debian 10) or later. VS Code needs glibc 2.28 and libstdc++ 3.4.25 or later, which older releases such as
  Stretch (Debian 9) don't have.
- **Board**: a Raspberry Pi with an ARMv7 or ARMv8 CPU, i.e. a Raspberry Pi 2, 3, 4 or 5 (including the 400 and 500). The Raspberry Pi 1,
  Zero and Zero W have an ARMv6 CPU, which isn't on VS Code's list of supported platforms.
- **RAM**: VS Code
  [needs at least 1 GB of RAM on the remote machine, and recommends 2 GB and a 2-core CPU](https://code.visualstudio.com/docs/remote/ssh#_system-requirements).
  That rules out the Raspberry Pi 3 Model A+ and the Raspberry Pi Zero 2 W, which have 512 MB.
- **32-bit Raspberry Pi OS only**: VS Code also needs `libatomic1`. If it isn't already installed, run the following on the Pi:

```bash
sudo apt install libatomic1
```

### Enable SSH and note your username

Raspberry Pi OS [turns the SSH server off by default](https://www.raspberrypi.com/documentation/computers/remote-access.html#ssh), and since
the [April 2022 release](https://www.raspberrypi.com/news/raspberry-pi-bullseye-update-april-2022/) it no longer has a default `pi` user.
Instead, you create your own user when you set up the Pi.

The easiest way to do both is in [Raspberry Pi Imager](https://www.raspberrypi.com/documentation/computers/imager.html#os-customisation)
when you write the SD card. In the **Customisation** step:

- In the **Hostname** subtab, enter a hostname, or leave it blank to keep the default, `raspberrypi`.
- In the **User** subtab, enter a username and password.
- In the **Remote access** subtab, turn on **Enable SSH** and choose **Use password authentication**.

If your Pi is already running, your username is the one you entered in Imager or in the setup wizard on first boot. To enable SSH on it, use
either of the following ([Raspberry Pi docs](https://www.raspberrypi.com/documentation/computers/configuration.html#ssh)):

- On the Pi's desktop, open **Preferences > Control Centre** (**Preferences > Raspberry Pi Configuration** on Bookworm and earlier), go to
  the **Interfaces** tab, turn on **SSH**, then reboot.
- In a terminal on the Pi, run `sudo raspi-config`, select **3 Interface Options > I1 SSH**, answer **Yes**, then select **OK** and
  **Finish**.

In the rest of this guide, replace `<username>` with your username. If you changed the hostname, use it in place of `raspberrypi`.

### Check that you can reach the Pi

Raspberry Pi OS announces its hostname on the local network using mDNS, so your PC can reach it as `<hostname>.local`, e.g.
`raspberrypi.local` ([Raspberry Pi docs](https://www.raspberrypi.com/documentation/computers/remote-access.html#ip-address)). That's the
name this guide uses. Whether the bare name `raspberrypi`, without `.local`, works depends on your network, so don't rely on it.

Open PowerShell on your PC and run:

```powershell
ssh <username>@raspberrypi.local
```

The first time, type `yes` to accept the security warning, then enter your password. If you see the Pi's command prompt, SSH works, so type
`exit` to log out.

If PowerShell doesn't recognise `ssh`, install a
[supported SSH client](https://code.visualstudio.com/docs/remote/troubleshooting#_installing-a-supported-ssh-client) first. If
`raspberrypi.local` can't be found, use the Pi's
[IP address](https://www.raspberrypi.com/documentation/computers/remote-access.html#ip-address) in its place everywhere in this guide.

## Add Raspberry Pi as recognised hosts

Fire up your VSCode and first search and install the Microsoft provided official
[Remote - SSH extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-ssh).

Then open the command Palette by pressing `Ctrl + Shift + P`, search for `Remote-SSH: Connect to Host...` then click on
`+ Add New SSH Host...`.

Then in the prompt type `ssh <username>@raspberrypi.local`, e.g. `ssh rehan@raspberrypi.local`. If you changed the hostname in Imager, use
it in place of `raspberrypi`. Then press Enter.

When prompted to select SSH configuration file to update, choose the one under `C:\Users\YourName\.ssh\config`.

## Connect to Raspberry Pi

Then, open the Command Palette again by typing `Ctrl + Shift + P`, and search for `Remote-SSH: Connect to Host...` again. Choose
`raspberrypi.local` from the dropdown.

![SSH Raspberry Pi](/images/99999974-ssh-connect.png)

You will be prompted for password for your user on Raspberry Pi, enter the password. This will setup the VSCode Remote Server on the
Raspberry PI.

Once you're connected you should see the `SSH: raspberrypi.local` on bottom left part of your VSCode.

## Opening a particular folder

Open the explorer on VSCode and you should see the following message. Click on _Open Folder_
![SSH Raspberry Pi](/images/99999974-ssh-explorer.png)

You will get a dropdown, navigate to the folder you want to open and then press OK. If you use password authentication, you will be prompted
for the password again. And you should now be connected to Raspberry Pi and able to develop on it remotely.
![SSH Raspberry Pi](/images/99999974-ssh-vscode.png)

## Optional: connect without a password

Typing your password on every connection gets old quickly. SSH key authentication fixes that.

If you're writing a new SD card, choose **Use public key authentication** in Imager's
[**Remote access** subtab](https://www.raspberrypi.com/documentation/computers/imager.html#customisation-remote-access) and add your public
key there.

For a Pi that's already running, first generate a key pair on your PC. Open PowerShell and run the following, pressing Enter to accept the
default file location:

```powershell
ssh-keygen -t ed25519
```

Then copy the public key to the Pi with the command from
[VS Code's guide to key-based authentication](https://code.visualstudio.com/docs/remote/troubleshooting#_configuring-key-based-authentication),
replacing `<username>`:

```powershell
$USER_AT_HOST="<username>@raspberrypi.local"
$PUBKEYPATH="$HOME\.ssh\id_ed25519.pub"

$pubKey=(Get-Content "$PUBKEYPATH" | Out-String); ssh "$USER_AT_HOST" "mkdir -p ~/.ssh && chmod 700 ~/.ssh && echo '${pubKey}' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
```

Enter your password one last time. From now on, VS Code connects to the Pi using the key.
