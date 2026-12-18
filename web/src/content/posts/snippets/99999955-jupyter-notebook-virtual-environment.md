---
title: "Run Jupyter Notebooks with Python Virtual Environments"
description: "Create an isolated Python virtual environment and use it with Jupyter Notebooks"
pubDate: "2022-10-10"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "run-jupyter-notebooks-with-python-virtual-environments"
tags:
    - "python"
    - "jupyter"
keywords:
    - "jupyter"
    - "notebook"
    - "virtual environment"
    - "python"
    - "venv"
    - "conda"
    - "ipykernel"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---
Jupyter Notebooks are a great exploratory tool for writing code and testing out ideas. They are especially useful for data science and machine learning projects. However, like most Python projects, Jupyter Notebooks and dependencies can also get messy and hard to manage. One way to keep things organized is to use Python virtual environments. 

In this guide, we will create a virtual environment for a project and add it to Jupyter Notebook as a separate kernel. Notebooks that use this kernel run with the project's Python and packages, while Jupyter itself stays in its own virtual environment.

## Install Jupyter Notebook

This guide assumes you installed Jupyter Notebook by following this [guide to install & run Jupyter Notebook]({filename}99999958-run-jupyter-from-terminal.md). That guide installs Jupyter into a virtual environment at `~/notebooks/.venv`, so the `jupyter` command only works while that environment is active.

## Create a virtual environment

We will use `venv` to create a virtual environment. You can also use `conda` if you prefer.

A) Ensure you have `venv` installed. If not, run the following command:

```bash
sudo apt install python3-venv
```

B) Create a folder for your project inside `~/notebooks`, so that Jupyter can open it, and create a new virtual environment in it. We will call the folder `my-project` and the virtual environment `.env`.

```bash
mkdir -p "$HOME/notebooks/my-project" && cd "$HOME/notebooks/my-project"
python3 -m venv .env
```

C) Activate the virtual environment. 

```bash
source .env/bin/activate
```

Your terminal prompt should now start with `(.env)`.

## Add the virtual environment to Jupyter Notebooks

A) Install `ipykernel` in the virtual environment. 

```bash
pip install ipykernel
```

Install the packages your project needs here too, while `.env` is active.

B) Add the virtual environment to the kernel list:

```bash
python3 -m ipykernel install --user --name=my-project --display-name="Python (my-project)"
```

`--name` is the kernel's ID, and `--display-name` is the name Jupyter shows in the kernel list. Use a different name for each project, otherwise the new kernel replaces the old one. `--user` registers the kernel for your user only, so you don't need `sudo`.

You should see `Installed kernelspec my-project in /home/<username>/.local/share/jupyter/kernels/my-project`.

C) `.env` has `ipykernel` but not Jupyter Notebook, so running `jupyter notebook` while it is active fails with ``Jupyter command `jupyter-notebook` not found.`` Deactivate `.env`, then activate the Jupyter virtual environment and start Jupyter Notebook from `~/notebooks`:

```bash
deactivate
cd "$HOME/notebooks"
source .venv/bin/activate
jupyter notebook
```

D) In Jupyter, open the `my-project` folder and click **New**. You should see **Python (my-project)** in the list of kernels. Choose it to create a new notebook that uses `.env`.

![Jupyter Notebook New menu listing the Python (my-project) kernel](/images/99999955-01-list-of-kernel.png)

To check that the notebook uses `.env`, run the following in a cell:

```python
import sys
print(sys.executable)
```

You should see `/home/<username>/notebooks/my-project/.env/bin/python3`.
