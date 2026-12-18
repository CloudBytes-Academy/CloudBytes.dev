---
title: "What is Anaconda for Python?"
description: "A short introduction to Anaconda for Python, how to configure and use Anaconda."
pubDate: "2021-08-01"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "what-is-anaconda-for-python"
tags:
    - "python"
keywords:
    - "python"
    - "anaconda"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Anaconda is a Python distribution platform. What that means is Anaconda takes the core Python and packages it along with some utilities
pre-configured targeted at data science / machine learning applications.

This makes it easy for developers who are building applications that rely on many popular data science python packages such as Numpy,
Pandas, etc. to start working as soon as Anaconda is installed.

## Why is Anaconda needed?

If you happen to download and install Python from [python.org](https://python.org) website, by default it comes with only the standard
python libraries.

So developers need to download additional libraries using tools such as `pip` or similar package managers. And if you have too many of them,
the packages many a times conflict with each other. Python tries to solve this by using
[venv]({filename}99999999-create-a-python-virtual-environment.md) which is largely a command line utility.

An alternative approach is using Anaconda which has a GUI and its `conda` package manager. But the key appeal of Anaconda is its dependency
management whereby for any environment, it will ensure there are not package conflicts.

Additionally, Anaconda comes with multiple additional SDKs bundled together to make development easier such as Jupyter, SciPy, etc.

![Anaconda bundle](/images/99999985-anaconda.png)

## How to install Anaconda

To install Anaconda, go to the [Anaconda Distribution download page](https://www.anaconda.com/download), download the installer for your OS,
then run it to install. The page offers an optional sign-up; you can skip it and go straight to the download.

### Is Anaconda free?

It depends on who you are. Under Anaconda's [Terms of Service](https://www.anaconda.com/legal/terms/terms-of-service) (dated 15 July 2025),
Anaconda Distribution and the packages from Anaconda's own `defaults` channel are free to use for:

1. Individuals, for personal, non-commercial use
2. For-profit organisations with 200 or fewer employees or contractors, counting all affiliates
3. People at accredited colleges and universities, for non-commercial educational use, under Anaconda's
   [Academic Policy](https://www.anaconda.com/legal/terms/academic)
4. Eligible non-profit and research organisations, under Anaconda's
   [Non-Profit and Research Policy](https://www.anaconda.com/legal/terms/non-profit-research)

A for-profit organisation with more than 200 employees or contractors needs a paid Anaconda plan to use Anaconda Distribution or the
`defaults` channel.

`conda` itself doesn't need a licence, and the community-run [conda-forge](https://conda-forge.org/) channel isn't covered by Anaconda's
payment requirements (see the FAQ on Anaconda's [legal page](https://www.anaconda.com/legal)). So if your organisation is over the limit,
use [Miniforge](https://github.com/conda-forge/miniforge) instead. It is a minimal installer for `conda` that uses conda-forge as its only
channel, so it costs nothing. It doesn't bundle the data science packages that Anaconda Distribution does, so install the ones you need from
conda-forge, e.g. `conda install numpy pandas jupyter`.
