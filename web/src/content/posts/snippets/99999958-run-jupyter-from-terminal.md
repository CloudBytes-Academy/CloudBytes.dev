---
title: "Running Jupyter Notebook from Terminal"
description: "How to install, and run Jupyter Notebook from Terminal"
pubDate: "2022-06-26"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "running-jupyter-notebook-from-terminal"
tags:
    - "python"
    - "jupyter"
    - "wsl2"
    - "linux"
keywords:
    - "python"
    - "jupyter"
    - "wsl2"
    - "linux"
    - "terminal"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

In this specific scenario, we're going to run Jupyter Notebook from WSL2, however, the method can be used in any other Linux environment.

## Install Jupyter Notebook

To do so, we will need to

1. [Update the packages to latest](#update-system-packages)
2. [Ensure Python is installed](#check-if-python-is-installed)
3. [Create a virtual environment](#create-a-virtual-environment)
4. [Install Jupyter Notebook & dependencies](#install-jupyter-notebook--dependencies)
5. [Run Jupyter Notebook](#run-jupyter-notebook)

### Update system packages

Run the following command in the terminal to update the system packages:

```bash
sudo apt update && sudo apt upgrade -y
```

### Check if Python is installed

Run the below to check the Python version:

```bash
python3 --version
```

If you get an error, then you need to install Python by running the following command:

```bash
sudo apt install python3 -y
```

### Create a virtual environment

Ubuntu 23.04 and later don't let you install packages into the system Python with `pip`. Running `python3 -m pip install jupyter` fails with
`error: externally-managed-environment`. So we install Jupyter Notebook into a
[Python virtual environment]({filename}99999999-create-a-python-virtual-environment.md) instead.

First, install the `venv` module:

```bash
sudo apt install python3-venv -y
```

Then create a folder for your notebooks, and a virtual environment in it:

```bash
mkdir -p "$HOME/notebooks" && cd "$HOME/notebooks"
python3 -m venv .venv
```

Finally, activate the virtual environment:

```bash
source .venv/bin/activate
```

You should see your terminal prompt change to start with `(.venv)`.

### Install Jupyter Notebook & dependencies

With the virtual environment active, upgrade `pip` and install Jupyter Notebook:

```bash
pip install --upgrade pip
pip install notebook
```

This installs `pip` and Jupyter Notebook only inside `.venv`, so the system Python is left untouched.

## Run Jupyter Notebook

Run the following command to start Jupyter Notebook:

```bash
jupyter notebook
```

You should see a message similar to below:

![99999958-run-jupyter-notebook](/images/99999958-run-jupyter-notebook.png)

Copy one of the two URLs shown and open it in a browser window. This should start the Jupyter Notebook.

<!-- prettier-ignore -->
>!!! tip "The `jupyter` command is only available while the virtual environment is active. In a new terminal, run `cd ~/notebooks && source .venv/bin/activate` before `jupyter notebook`."
