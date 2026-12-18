---
title: "Run selenium in Jupyter Notebook on WSL2 or Ubuntu"
description: "A guide to install, configure and run selenium in Jupyter Notebook on WSL2 or Ubuntu"
pubDate: "2022-06-26"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "run-selenium-in-jupyter-notebook-on-wsl2-or-ubuntu"
tags:
    - "python"
    - "selenium"
    - "wsl2"
    - "linux"
keywords:
    - "python"
    - "jupyter"
    - "selenium"
    - "terminal"
    - "wsl2"
    - "linux"
    - "ubuntu"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

We've seen in the past how to [install and run Selenium with Python]({filename}99999966-run-selenium-wsl2.md). In this guide we will do the
same in Jupyter Notebook on WSL2.

The instructions should be the same for both WSL2 and Ubuntu.

## Install WSL2

Follow the steps in this [guide to install WSL2]({filename}99999965-install-wsl2.md).

## Install & configure Selenium

Run the [install script]({filename}99999966-run-selenium-wsl2.md#creating-a-script-to-automate-the-process) from the
[selenium-wsl2-ubuntu](https://github.com/rehanhaider/selenium-wsl2-ubuntu) repository. It installs the packages Chrome needs, creates a
Python virtual environment in `~/selenium/.venv`, and installs Selenium in it.

If you have a `~/selenium` folder without a `.venv` in it, e.g. from an older version of the
[Selenium on WSL2 guide]({filename}99999966-run-selenium-wsl2.md), rename it first, otherwise `git clone` fails because the folder already
exists.

```bash
mv "$HOME/selenium" "$HOME/selenium-old"
```

If you have already followed the current Selenium on WSL2 guide and have a `~/selenium` folder with a `.venv` in it, skip the `git clone`
block below: Chrome's packages and Selenium are already installed, and the next step starts from that folder.

```bash
cd "$HOME"
sudo apt update && sudo apt install -y git
git clone https://github.com/rehanhaider/selenium-wsl2-ubuntu.git selenium
cd selenium
./install-selenium.sh
```

You don't need to download Chrome or Chromedriver. Selenium Manager, which comes with Selenium, downloads a matching Chrome for Testing and
Chromedriver the first time the notebook starts a browser.

## Install Jupyter Notebook

Jupyter must be installed in the same virtual environment as Selenium, otherwise the notebook can't import `selenium`. Activate the virtual
environment the script created and install Jupyter Notebook in it, the same way as in the
[guide to install & run Jupyter Notebook]({filename}99999958-run-jupyter-from-terminal.md).

```bash
cd "$HOME/selenium"
source .venv/bin/activate
pip install notebook
```

Then start Jupyter Notebook from the `selenium` folder.

```bash
jupyter notebook
```

Open one of the URLs it prints in your browser, and create a new notebook that uses the Python 3 kernel.

## Run Selenium

A) Import the dependencies.

```python
# In [1]
## Run selenium and chrome driver to scrape data from cloudbytes.dev
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
```

B) Next, set the Chrome options.

```python
# In [2]
## Setup chrome options
chrome_options = Options()
chrome_options.add_argument("--headless=new")  # Ensure GUI is off
chrome_options.add_argument("--no-sandbox")
chrome_options.add_argument("--disable-dev-shm-usage")
chrome_options.add_argument("--window-size=1280,800")
```

`--headless=new` runs Chrome without a window. The old `--headless` mode was
[removed from Chrome in version 132](https://developer.chrome.com/blog/removing-headless-old-from-chrome).

C) Now, start Chrome. There is no Chrome or Chromedriver path to set: Selenium Manager finds them, and downloads them on the first run, so
this cell takes a little longer the first time.

```python
# In [3]
browser = webdriver.Chrome(options=chrome_options)
```

D) Fetch the page.

```python
# In [4]
browser.get("https://cloudbytes.dev")
```

E) Print the description.

```python
# In [5]
description = WebDriverWait(browser, 15).until(
    EC.presence_of_element_located((By.CSS_SELECTOR, 'meta[name="description"]'))
)
print(description.get_attribute("content"))
```

You should see the description of cloudbytes.dev.

```text
CloudBytes/dev — code snippets, AWS Academy lessons, and tutorials for cloud, Python, Linux, and developer tooling.
```

F) Exit the browser.

```python
# In [6]
browser.quit()
```
