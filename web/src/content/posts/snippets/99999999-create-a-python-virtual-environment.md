---
title: "Create a Python virtual environment using venv"
description: "A quick guide to why you need a virtual environment, how to create, activate and manage"
pubDate: "2021-07-04"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "create-a-python-virtual-environment-using-venv"
tags:
    - "python"
keywords:
    - "python"
    - "venv"
    - "virtual environment"
    - "pip"
    - "virtualenv"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Python is the most popular programming language in the world. It Developers love it due to its versatility and the flexibility of using it
in diverse ways. This is possible due to a plethora of Python packages published on [PyPi](https://pypi.org/) and many others. There are so
many Python packages that you almost can find a package to do something, as illustrated by my favourite web-comic,
[xkcd](https://xkcd.com/353/).

![XKCD - Python](https://imgs.xkcd.com/comics/python.png)

These packages or libraries can also depend on other packages, e.g. a very popular library used by data science professionals,
[Pandas](https://pandas.pydata.org/), uses and builds on top of 2 other packages, NumPy and python-dateutil (plus tzdata on Windows).

## The problem

But this diversity could also create problems for developers due to conflicts in the dependencies of multiple libraries, e.g. on Linux,
`pip install pandas` installs pandas plus numpy, python-dateutil and tzdata, which python-dateutil needs. Each of these has its own version
requirements, so two libraries that need different versions of the same dependency can conflict.

## Python Virtual Environment

This is where virtual environments can help. You can create different instances of Python specific for the application you're building
without them conflicting with each other.

![Python virtual environments](/images/99999999-python-virtual-environment.webp)

### Create a virtual environment

Navigate to the folder that you want to place the virtual environment in and run `venv` module as shown below 👇🏽

```bash
python3 -m venv new-env
```

> On Debian and Ubuntu, `venv` needs the `python3-venv` package. If the command above fails with `ensurepip is not available`, install it by
> running `sudo apt install python3-venv` and run the command again.

> `venv` is part of the Python standard library and is the recommended way to create virtual environments.
> [`virtualenv`](https://virtualenv.pypa.io/) is a separate, actively maintained tool from the Python Packaging Authority that offers a few
> extra features. What Python deprecated was the old `pyvenv` script, which was removed in Python 3.8.

This will create folder named `new-env` and place the virtual environment inside it including the Python interpreter, the standard library
along with other supporting files.

### Activate the virtual environment

After creating the virtual environment, you will need to activate it to be able to use it

On Windows, run:

```powershell
new-env\Scripts\activate
```

On Unix or MacOS, run:

```bash
source new-env/bin/activate
```

### Use the virtual environment

After creating the virtual environment, you will notice `(new-env)` in the terminal prompt you are using.

You can install any package using

```bash
python3 -m pip install <package-name>
```

If you have added the Python directory to path, you also use the below

```bash
pip install <package-name>
```

### Deactivate the virtual environment

To deactivate, simply run

```bash
deactivate
```
