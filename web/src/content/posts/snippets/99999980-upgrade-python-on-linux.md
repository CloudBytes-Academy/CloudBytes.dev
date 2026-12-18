---
title: "Upgrade Python to latest version (3.15) on Ubuntu Linux or WSL2"
description:
    "A complete guide on how to upgrade Python to the latest version (Python 3.15) on Ubuntu Linux and solve associated issues. Also works
    on WSL2. Can also be used to upgrade to any Python version."
pubDate: "2026-04-13"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "upgrade-python-to-latest-version-on-ubuntu-linux"
tags:
    - "python"
    - "ubuntu"
    - "wsl"
keywords:
    - "linux"
    - "python"
    - "ubuntu"
    - "python 3.15"
    - "upgrade python"
    - "ubuntu update python"
    - "update python ubuntu"
    - "update python linux"
    - "ubuntu upgrade python"
    - "linux update python"
    - "wsl update python"
author: "Rehan Haider"
authorSlug: "rehan-haider"
youtubeId: "nmMBPN7ell0"
---

**Last Updated:** 2026-12-17

Ubuntu both Desktop & WSL2 Linux systems come with Python installed by default, but, they are usually not the latest.

This is a short guide on how to upgrade your Python to the latest version (Python 3.15) on Ubuntu Linux and solve associated issues. This
guide covers two options to upgrade Python to the latest version:

1. [**Using [UV](https://docs.astral.sh/uv)**](#method-1-using-uv) - which has become the de facto standard for Python version management.
   This is recommended way to work with Python
2. [**Using apt**](#method-2-using-apt-to-install-python-315) - which is the default package manager for Ubuntu. This is the traditional way
   to work with Python.

If you want to install a different version of Python, this guide will cover that as well.

<!-- prettier-ignore -->
> !!! note " This guide is tested on Ubuntu 24.04 on WSL2. Method 1 (uv) works on any Ubuntu version. Method 2 (apt) relies on the deadsnakes PPA, which supports only Ubuntu 22.04, 24.04 and 26.04."

## Prerequisites

You need the following

1. `sudo` privileges on your system
2. `curl` installed on your system

## Method 1: Using UV

UV is a Python version manager that can be used to install, manage, and switch between multiple Python versions. An extremely fast Python
package and project manager, written in Rust and replaces pip, pip-tools, pipx, poetry, pyenv, twine, virtualenv, and more.

This is extremely simplified and makes it easy to work with multiple Python versions and projects. Did I mention it is extremely fast?
**[10-100x](https://github.com/astral-sh/uv/blob/main/BENCHMARKS.md) faster than `pip`**.

### Step 1: Install UV

For this we first need to install UV, this can be done by running the following command:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

You need to then restart your shell by running the below command:

```bash
source $HOME/.local/bin/env
```

Now, you can verify the installation by running

```bash
uv --version
```

![UV Installed](/images/99999980-01-uv-install.png)

### Step 2: Install Python 3.15

Python 3.15 needs a recent version of uv. If you installed uv before October 2026, update it first:

```bash
uv self update
```

If you want to install python globally, you can do so by running the below command:

```bash
uv python install 3.15
```

This will install the latest version of Python 3.15. To view all installed versions, you can run the below command:

```bash
uv python list --only-installed
```

This displays all installed Python versions, including those that are not installed by UV, such as the system Python. To see the versions
available to install as well, run `uv python list` without `--only-installed`.

![UV Python List](/images/99999980-02-install-python-version.png)

> !!! warning " This doesn't change the system default Python version."

If you want to change the system default Python version (which I warn against as it could result in system instability), you can find the
instructions [here](#method-2-using-apt-to-install-python-315).

### Step 3: [Bonus] Python 3.15 using uv

The recommendation is you use uv to create a virtual environment for your project. This is because uv is designed to work with multiple
Python versions and projects.

For each project, you can create a virtual environment by running the below command:

```bash
uv venv .venv --python 3.15
```

This will create a virtual environment in the `.venv` folder. You can activate it by running

```bash
source .venv/bin/activate
```

After that you can check where your `python` command is pointing to by running

```bash
which python
```

This should point to the `.venv/bin/python` file.

Now you can run `python --version` and you should see the latest version of Python as the output.

```bash
python --version
```

![use python 3.15 in uv](/images/99999980-03-use-python-uv.png)

You can pin the version of Python in a project by running:

```bash
uv python pin 3.15
```

This creates a file named `.python-version` in the root of the project with the version of Python pinned. So if in future you can track
which version of Python is used in the project.

### Step 4: Installing packages in the virtual environment

The advantage of using uv is that you can install packages in a virtual environment without activating it or affecting the system Python
version.

For example, you can install a package by running

```bash
uv pip install <package-name>
```

This will install the package in the virtual environment.

## Method 2: Using apt to install Python 3.15

Ubuntu's default repositories do not contain the latest version of Python, but an open source repository named `deadsnakes` does. Deadsnakes
supports Ubuntu 22.04, 24.04 and 26.04 only, so on any other release use [Method 1](#method-1-using-uv).

<!-- prettier-ignore -->
> !!! danger " If you're on Ubuntu Desktop, changing the system-wide Python will break your Gnome terminal and potentially other system tools that depend on the default python3. Using virtual environments (described above) is the better approach for Desktop users. If you still want to proceed, follow the Desktop-specific steps below carefully."

<!-- prettier-ignore -->
> !!! note " Since WSL doesn't have a GUI, this won't break a terminal on WSL, but it still breaks `command-not-found` and `add-apt-repository` (see the Python3-apt errors section below), so it is discouraged."

### Step 1: Prepare to install Python 3.15

First, update your system by running

```bash
sudo apt update && sudo apt upgrade -y
```

```bash
sudo add-apt-repository ppa:deadsnakes/ppa && \
sudo apt update
```

### Step 2: Check if Python 3.15 is available

Check if Python 3.15 is available by running

```bash
apt list | grep python3.15
```

This will produce the below result, if you see python3.15 it means you can install it

![apt list check if python is present](/images/99999980-03-apt_list.png)

If you see something similar to the above, it means you can install Python 3.15.

### Step 3: Install Python 3.15

Now you can install Python 3.15, and its `venv` module, by running

```bash
sudo apt install python3.15 python3.15-venv
```

Deadsnakes ships `venv` as a separate `python3.15-venv` package. Without it, `python3.15 -m venv` fails with an `ensurepip` error.

Now though Python 3.15 is installed, if you check the version of your python by running `python3 --version` you will still see an older
version. This is because if you are using Ubuntu Desktop, the default Python is needed by the system and changing it will break your system.

### Step 4: Run Python 3.15

You can run Python 3.15 by running

```bash
python3.15 --version
```

**The right way to run Python 3.15 On Linux Desktops is by using a virtual environment.**

E.g. you can create a new virtual environment by running

```bash
python3.15 -m venv env
```

and activate it by running

```bash
source env/bin/activate
```

Now you can run `python --version` and you should see the latest version of Python as the output.

#### [Extra] Create an alias for Python 3.15

If you really, really, really don't want to type `python3.15` every time you want to run a file, you can create an alias.

If you are using bash, run

```bash
echo "alias py=/usr/bin/python3.15" >> ~/.bashrc
echo "alias python=/usr/bin/python3.15" >> ~/.bashrc
```

Or, if you have [oh-my-zsh](https://ohmyz.sh/) installed, you can avoid typing out `python3` by running

```bash
echo "alias py=/usr/bin/python3.15" >> ~/.zshrc
echo "alias python=/usr/bin/python3.15" >> ~/.zshrc
```

After restarting your terminal, you can run your Python apps with `py` or `python`.

### Optional: Set Python 3.15 as system default

<!-- prettier-ignore -->
> !!! danger " If you're on Ubuntu Desktop, changing the system-wide Python will break your Gnome terminal and potentially other system tools that depend on the default python3. Using virtual environments (described above) is the better approach for Desktop users. If you still want to proceed, follow the Desktop-specific steps below carefully."

Changing the default alternatives for Python will break your Gnome terminal. To avoid this, you need to point `gnome-terminal` at your
system Python.

First, find out which Python your Ubuntu release ships with. Before you change anything, run

```bash
/usr/bin/python3 --version
```

This prints `Python 3.12.3` on Ubuntu 24.04, so the system Python is `python3.12`. Ubuntu 22.04 ships `python3.10`, and Ubuntu 26.04 ships
`python3.14`. The commands below use `python3.12`; if you're not on 24.04, replace it with your release's version.

> We run `/usr/bin/python3` rather than `python3` because, if the virtual environment from Step 4 is still active, `python3` points to
> Python 3.15.

On Ubuntu 22.04 and 24.04, `gnome-terminal` is a Python script. Open the terminal and run:

```bash
sudo nano /usr/bin/gnome-terminal
```

In first line, change `#!/usr/bin/python3` to `#!/usr/bin/python3.12` (your system Python). Press `Ctrl +X` followed by `enter` to save and
exit.

On Ubuntu 26.04, `gnome-terminal` is a compiled program rather than a Python script, so skip this step.

Next, update the default Python by adding both versions to an alternatives by running the below (replace `python3.12` with your system
Python if you're not on 24.04)

```bash
sudo update-alternatives --install /usr/bin/python3 python3 /usr/bin/python3.12 1
sudo update-alternatives --install /usr/bin/python3 python3 /usr/bin/python3.15 2
```

Now run

```bash
sudo update-alternatives --config python3
```

Choose the selection corresponding to Python3.15 (if not selected by default).
![Python alternatives on linux](/images/99999980-04-alternatives.png)

Now run `python3 --version` again and you should see the latest Python as the output.

#### [Extra] Python3-apt errors

Ubuntu tools written in Python, such as `command-not-found` (which suggests a package when you mistype a command) and `add-apt-repository`,
use `python3-apt`. Ubuntu only builds `python3-apt` for the system Python, so once `python3` points to Python 3.15 they fail with an error
like

```text
Traceback (most recent call last):
  File "/usr/lib/command-not-found", line 28, in <module>
    from CommandNotFound import CommandNotFound
  File "/usr/lib/python3/dist-packages/CommandNotFound/CommandNotFound.py", line 19, in <module>
    from CommandNotFound.db.db import SqliteDatabase
  File "/usr/lib/python3/dist-packages/CommandNotFound/db/db.py", line 5, in <module>
    import apt_pkg
ModuleNotFoundError: No module named 'apt_pkg'. Although a module with this name was found for a different Python version (apt_pkg.cpython-312-x86_64-linux-gnu.so).
```

Reinstalling `python3-apt` doesn't fix this, as there is no build of it for Python 3.15. Don't remove it either:
`sudo apt remove --purge python3-apt` also removes `software-properties-common` (which provides `add-apt-repository`), `command-not-found`
and `unattended-upgrades` (automatic security updates), and on Ubuntu 22.04 and 24.04 the removal fails partway because the packages'
removal scripts now run on Python 3.15. The system `pip` from the `python3-pip` package breaks the same way on 22.04 and 26.04, as it was
installed for the system Python.

The only fix is to switch `python3` back to your system Python by running

```bash
sudo update-alternatives --set python3 /usr/bin/python3.12
```

This is why it's better to leave the system default alone, and run Python 3.15 as `python3.15` or from a virtual environment.

#### [Extra] Install pip

Deadsnakes doesn't ship `pip` for Python 3.15. Inside a virtual environment you already have `pip`, so you only need this if you want `pip`
for Python 3.15 outside one. If the virtual environment from Step 4 is still active, run `deactivate` first.

You can install `pip` by running

```bash
curl https://bootstrap.pypa.io/get-pip.py -o get-pip.py && \
sudo python3.15 get-pip.py
```

> If you get an error like `bash: curl: command not found` then you need to install curl first by running `sudo apt install curl`

Unlike the system Python on Ubuntu 24.04 and 26.04, the deadsnakes Python 3.15 has no `EXTERNALLY-MANAGED` marker, so `get-pip.py` doesn't
refuse to run. It installs `pip` into `/usr/local/lib/python3.15/dist-packages` and warns that running pip as root can conflict with the
system package manager. Installing packages system-wide with `sudo pip` is discouraged; use a virtual environment instead.

Now you can run `pip --version`, and you should see an output like

```text
pip 26.3.1 from /usr/local/lib/python3.15/dist-packages/pip (python 3.15)
```

It is complicated, which is why [Method 1](#method-1-using-uv) is the recommended way to get the latest Python.

## Bonus: Install a different version of Python

If you want to install a different version of Python, you can use the below command:

```bash
uv python install <version>
```

This will install the specified version of Python.
