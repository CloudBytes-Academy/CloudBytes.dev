---
title: "How to Install, Check Python Version and Update it"
description: "A simple guide on how to Install Python, how to check Python version installed and upgrade Python to the latest version"
pubDate: "2021-07-25"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "how-to-install-check-python-version-and-update-it"
tags:
    - "python"
keywords:
    - "python"
    - "install"
    - "version"
    - "upgrade"
    - "opensource"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

Python is one of the easiest languages to learn and has powerful extensibility which makes it the most popular programming loved by
beginners, data-scientists, academics, and web-developers.

![Python popular programming language](/images/99999987-top-languages.png)

Part of the reason on Python's extensibility is the opensource nature of the language where community developes features, libraries, and
packages.

But that comes at the cost of [several distributions](https://wiki.python.org/moin/PythonDistributions) apart from the Official one
available from [Python.org](https://python.org), each one of them optimised for different purpose, e.g.

1. **The Official CPython distribution**: The most authentic version of Python implemented in C for best performance
2. **PyPy**: Python implemented using Python, best known for its JIT
3. **Anaconda**: Targeted towards data scientists focused on resolving package conflicts
4. **IPython**: An interactive Python shell with tab completion, syntax highlighting and "magic" commands. It is not a separate
   implementation of Python: it runs on top of CPython, and Jupyter uses it as the kernel that runs Python code in notebooks.

## 1. Check the version of Python installed

On Linux and macOS, open a terminal and run

```bash
python3 --version
```

E.g. on Ubuntu 24.04, this prints

```text
Python 3.12.3
```

On Windows, open PowerShell and run

```powershell
py --version
```

`py` is the command installed by the [Python install manager](#install-the-latest-python-on-windows). It passes `--version` to your default
Python, so it prints that runtime's version. To see every Python version installed and which one is the default, run `py list`.

<!-- prettier-ignore -->
!!! note "Use `python3`, not `python`, on Linux and macOS. Many distributions, including Ubuntu, only ship the `python3` command, so `python --version` reports `command not found` even though Python is installed. Python 2 is no longer a concern: macOS removed it in macOS 12.3, and current Linux distributions don't ship it."

On Windows, if PowerShell doesn't recognise `py`, try `python --version` before concluding Python is missing. Python installed from the
older Microsoft Store package, or with the traditional installer with the `py` launcher unticked, only gives you the `python` command.

If you still don't get a version back, Python is not installed: on Linux you get `command not found`; on Windows, PowerShell doesn't
recognise `py`, and `python` prints `Python was not found; run without arguments to install from the Microsoft Store` (a Windows shortcut,
not Python); on macOS you get the Xcode Command Line Tools prompt described below. To install Python, follow the instructions below.

## 2. How to install Python?

So when you ask the question, "How to install Python", you first need to ask the question "Which version of Python to install?".

The answer, in most cases, is the latest release of the [Official version of Python](https://www.python.org/downloads/).

### Install the latest Python On Windows

On Windows, python.org recommends the [Python install manager](https://www.python.org/downloads/latest/pymanager/). It installs Python
runtimes, keeps them updated, and gives you the `python` and `py` commands. The traditional executable installer will stop being released
with Python 3.16.

Install the Python install manager from the [Microsoft Store](https://apps.microsoft.com/detail/9NQ7512CXL7T), or with WinGet by running

```powershell
winget install 9NQ7512CXL7T
```

You can also download the MSIX installer from the [Python install manager page](https://www.python.org/downloads/latest/pymanager/).

Then open a new PowerShell window and install the latest Python, e.g. Python 3.15, by running

```powershell
py install 3.15
```

Run `py --version` to confirm it worked.

### Install the latest Python on MacOS

macOS doesn't come with a usable Python. `/usr/bin/python3` is a stub: the first time you run it, macOS offers to install the Xcode Command
Line Tools, which include an older Python used by Apple's developer tools.

To install the latest Python, go to the [macOS downloads section on Python.org](https://www.python.org/downloads/macos/) and download the
macOS installer (a `.pkg` file) for the latest stable release. Run it and follow the instructions to install.

Once the installer finishes, double-click `Install Certificates.command` in the `/Applications/Python 3.x/` folder it opens, so Python can
verify HTTPS certificates.

The installer adds its `python3` to your shell path ahead of the system stub. Open a new terminal and run `python3 --version` to confirm the
new version.

### Install the latest Python on Linux

Most Linux distributions come with Python installed, but each release pins one Python version, e.g. Ubuntu 24.04 ships Python 3.12, and
Ubuntu 22.04 ships Python 3.10. `apt` won't give you the latest Python.

To get the latest Python, use one of the below:

1. **[uv](https://docs.astral.sh/uv/)** (recommended) installs any Python version for your user, on any Linux distribution, without touching
   the system Python
2. **[deadsnakes](https://launchpad.net/~deadsnakes/+archive/ubuntu/ppa)** is a PPA that packages newer Python versions for Ubuntu 22.04,
   24.04 and 26.04
3. **[pyenv](https://github.com/pyenv/pyenv)** builds Python from source for your user, and needs build dependencies installed first; follow
   its README

To install Python 3.15 with uv, run the below. The uv installer is downloaded with `curl`, which a fresh Ubuntu Desktop doesn't have, so if
you get `curl: command not found`, install it first by running `sudo apt install curl`.

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
source $HOME/.local/bin/env
uv python install 3.15
```

To install Python 3.15 with deadsnakes on Ubuntu, run

```bash
sudo add-apt-repository ppa:deadsnakes/ppa
sudo apt update
sudo apt install python3.15 python3.15-venv
```

Either way, run `python3.15 --version` to confirm it worked. Your system's `python3` stays at the version your distribution shipped, which
is what you want, as system tools depend on it.

For a step-by-step walkthrough of both, see
[Upgrade Python to latest version on Ubuntu Linux or WSL2]({filename}99999980-upgrade-python-on-linux.md).

## 3. Upgrade Python version

On Windows, the Python install manager updates the runtimes it manages to the newest release of each version, e.g. 3.15.2 to 3.15.3, when
you run

```powershell
py install --update
```

To move to a new version, e.g. Python 3.16, install it with `py install 3.16`.

On Mac, download and install the latest version again from [Python.org](https://www.python.org/downloads/macos/).

On Linux, `sudo apt update && sudo apt upgrade` only installs updates for the Python version your release ships. It does not move you to a
newer Python version, e.g. Ubuntu 24.04 stays on Python 3.12.

If you installed Python with uv, upgrade it to the latest 3.15 release by running

```bash
uv python upgrade 3.15
```

If you installed Python with deadsnakes, `sudo apt update && sudo apt upgrade` installs its newer 3.15 releases. To move to a new version,
install it alongside, e.g. `sudo apt install python3.16 python3.16-venv` once deadsnakes publishes it.
