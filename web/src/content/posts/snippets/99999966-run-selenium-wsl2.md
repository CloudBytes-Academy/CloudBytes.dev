---
title: "Run Selenium and Chrome on WSL2 using Python and Selenium webdriver"
description:
    "A guide to installing, configuring and running Selenium and Chrome for Testing on Windows Subsystem for Linux (WSL2) and running tests
    using Python and Selenium webdriver."
pubDate: "2023-12-05"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "run-selenium-and-chrome-on-wsl2"
tags:
    - "ubuntu"
    - "selenium"
    - "wsl2"
    - "python"
keywords:
    - "linux"
    - "chrome"
    - "chromium"
    - "selenium"
    - "webdriver"
    - "wsl2"
    - "ubuntu"
    - "ubuntu 24.04"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

[Selenium](https://www.selenium.dev/) combined with headless [Chrome](https://developer.chrome.com/docs/automation-and-testing/headless) is
a great tool for creating automated UI tests for web applications. With the Selenium libraries, Python can be used to create and run
automated browser-based tests & tasks.

Google publishes [Chrome for Testing](https://developer.chrome.com/docs/automation-and-testing/chrome-for-testing), a version of Chrome
built for automated testing, with a matching Chromedriver for every release. Since Selenium 4.11,
[Selenium Manager](https://www.selenium.dev/documentation/selenium_manager/) downloads a matching Chrome for Testing and Chromedriver the
first time you run a script, and caches them under `~/.cache/selenium`. So you no longer need to download Chrome or Chromedriver yourself,
or hard-code their paths in your Python code.

This guide will show you how to install, configure and run Selenium and Chrome on WSL2 using Python and Selenium webdriver. The script and
the Python program used below are also available in the [selenium-wsl2-ubuntu](https://github.com/rehanhaider/selenium-wsl2-ubuntu)
repository on GitHub.

## Step 1: Install WSL2

On Windows 11, or Windows 10 version 2004 or higher (Build 19041 and above), open PowerShell as an administrator and run the below. Windows
10 reached end of support on October 14, 2025, so Windows 11 is recommended.

```powershell
wsl --install
```

This will take care of all the steps required, i.e.

1. Enable Windows Virtualisation Layer and WSL2
2. Update the Linux kernel to the latest version
3. Install the default Linux distribution, i.e. the latest Ubuntu LTS release

![Install WSL](/images/99999966-install-wsl.gif)

Then type `wsl` in your terminal and press enter to login to WSL2.

<!-- prettier-ignore -->
> !!! warning " NOTE: All codeblocks below are formatted as multi-line commands so the entire block needs to be copy pasted and not line by line."

Ensure you go to your home directory, update the repository and any packages

**a) Change the working directory to the user home directory.**

```bash
cd "$HOME"
```

**b) Update the repository and any packages**

```bash
sudo apt update && sudo apt upgrade -y
```

## Step 2: Install Chrome dependencies

Selenium Manager downloads Chrome for Testing as a zip file, not as an Ubuntu package, so `apt` doesn't install the shared libraries Chrome
needs to run. Install them, along with Python, `pip` and `venv`, by running the below.

On Ubuntu 24.04 and later, the ALSA sound library is packaged as `libasound2t64`, while on Ubuntu 22.04 it is `libasound2`. The first line
picks whichever one your Ubuntu release has.

```bash
asound_package=$(apt-cache show libasound2t64 >/dev/null 2>&1 && echo libasound2t64 || echo libasound2)
sudo apt install -y ca-certificates fonts-liberation "$asound_package" \
    libatk-bridge2.0-0 libatk1.0-0 libcairo2 libcups2 libdbus-1-3 libdrm2 \
    libexpat1 libgbm1 libglib2.0-0 libgtk-3-0 libnspr4 libnss3 \
    libpango-1.0-0 libvulkan1 libx11-6 libx11-xcb1 libxcb1 libxcomposite1 \
    libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxkbcommon0 \
    libxrandr2 libxrender1 libxshmfence1 libxss1 libxtst6 \
    python3 python3-pip python3-venv xdg-utils
```

## Step 3: Create a virtual environment and install Selenium

Ubuntu 23.04 and later don't let you install packages into the system Python with `pip`: it fails with
`error: externally-managed-environment`. So we install Selenium into a Python virtual environment.

**a) Create a project folder and a virtual environment in it**

```bash
mkdir -p "$HOME/selenium" && cd "$HOME/selenium"
python3 -m venv .venv
```

**b) Activate the virtual environment**

```bash
source .venv/bin/activate
```

You should see your terminal prompt change to start with `(.venv)`.

**c) Install Selenium**

```bash
pip install --upgrade pip
pip install "selenium>=4.11,<5"
```

Selenium 4.11 is the first version where Selenium Manager downloads Chrome for Testing for you, hence the minimum version.

<!-- prettier-ignore -->
>!!! tip "It is necessary to activate the Python virtual environment by running `source .venv/bin/activate` before running `pip` or `python` in a new terminal."

## Step 4: Run Selenium

Finally we're ready to start running our automated tests. We write a simple Python script that opens a page in headless Chrome and prints
its meta description.

**a) The Python program**

In the `selenium` folder, create a file named `run_selenium.py` with your editor, e.g. `nano run_selenium.py`, and paste the below.

```python
#!/usr/bin/env python3
"""Run a small Selenium/Chrome smoke test on Ubuntu under WSL2."""

from __future__ import annotations

import argparse

from selenium import webdriver
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

DEFAULT_URL = "https://cloudbytes.dev"
DEFAULT_SELECTOR = 'meta[name="description"]'
DEFAULT_TIMEOUT = 15


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Open a page with headless Chrome and print one selected value."
    )
    parser.add_argument(
        "url",
        nargs="?",
        default=DEFAULT_URL,
        help=f"URL to load. Defaults to {DEFAULT_URL}.",
    )
    parser.add_argument(
        "--selector",
        default=DEFAULT_SELECTOR,
        help=f"CSS selector to read. Defaults to {DEFAULT_SELECTOR!r}.",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=DEFAULT_TIMEOUT,
        help=f"Seconds to wait for the selector. Defaults to {DEFAULT_TIMEOUT}.",
    )
    parser.add_argument(
        "--headed",
        action="store_true",
        help="Run Chrome with a visible window instead of headless mode.",
    )
    parser.add_argument(
        "--browser-version",
        help=(
            "Ask Selenium Manager for a browser version or channel, "
            'such as "stable" or "beta".'
        ),
    )
    return parser.parse_args()


def build_chrome_options(args: argparse.Namespace) -> Options:
    options = Options()

    if not args.headed:
        options.add_argument("--headless=new")

    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1280,800")

    if args.browser_version:
        options.set_capability("browserVersion", args.browser_version)

    return options


def read_selected_value(driver: webdriver.Chrome, selector: str, timeout: float) -> str:
    element = WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((By.CSS_SELECTOR, selector))
    )
    return element.get_attribute("content") or element.text or ""


def main() -> int:
    args = parse_args()
    options = build_chrome_options(args)
    driver = webdriver.Chrome(options=options)

    try:
        driver.get(args.url)
        value = read_selected_value(driver, args.selector, args.timeout)
    except TimeoutException as exc:
        raise SystemExit(
            f"Timed out after {args.timeout:g}s waiting for selector: {args.selector}"
        ) from exc
    finally:
        driver.quit()

    print(value)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

There is no `Service(...)` path and no `binary_location` in the program. `webdriver.Chrome(options=options)` asks Selenium Manager to find
Chrome and a matching Chromedriver, and to download them if they are not in its cache.

The options do the following:

- `--headless=new` runs Chrome without a window. The old `--headless` mode was
  [removed from Chrome in version 132](https://developer.chrome.com/blog/removing-headless-old-from-chrome).
- `--no-sandbox` and `--disable-dev-shm-usage` stop Chrome from crashing in environments such as WSL2 and containers.
- `--window-size=1280,800` gives the headless browser a normal desktop size.

**b) Run the program**

Go back to your terminal and, with the virtual environment active, run the below from the `selenium` folder.

```bash
python run_selenium.py
```

The first run takes a little longer, as Selenium Manager downloads Chrome for Testing and Chromedriver. You should see the description of
cloudbytes.dev printed.

```text
CloudBytes/dev — code snippets, AWS Academy lessons, and tutorials for cloud, Python, Linux, and developer tooling.
```

You can also pass another URL, or a CSS selector to read:

```bash
python run_selenium.py https://selenium.dev --selector h1
```

If something goes wrong, `SE_DEBUG=true python run_selenium.py` prints what Selenium Manager is doing.

## Creating a script to automate the process

The [selenium-wsl2-ubuntu](https://github.com/rehanhaider/selenium-wsl2-ubuntu) repository contains `install-selenium.sh`, a script that
does Steps 2 and 3 for you, and the `run_selenium.py` program from Step 4. Use it instead of the steps above, on a fresh WSL2 distro.

Clone the repository into a `selenium` folder and run the script.

```bash
cd "$HOME"
sudo apt update && sudo apt install -y git
git clone https://github.com/rehanhaider/selenium-wsl2-ubuntu.git selenium
cd selenium
./install-selenium.sh
```

The script installs the same packages as Step 2, creates a virtual environment in `.venv` inside the `selenium` folder, and installs
Selenium from the repository's `requirements.txt`. Then activate the virtual environment and run the program.

```bash
source .venv/bin/activate
python run_selenium.py
```

For reference, this is the script.

```bash
#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
VENV_DIR="${VENV_DIR:-$PROJECT_DIR/.venv}"

if [[ -z "${PYTHON:-}" ]]; then
    if [[ -x /usr/bin/python3 ]]; then
        PYTHON="/usr/bin/python3"
    else
        PYTHON="python3"
    fi
fi

log() {
    printf '\n%s\n' "$*"
}

run_sudo() {
    if ((EUID == 0)); then
        "$@"
    else
        sudo "$@"
    fi
}

resolve_package() {
    local candidate

    for candidate in "$@"; do
        if apt-cache show "$candidate" >/dev/null 2>&1; then
            printf '%s\n' "$candidate"
            return 0
        fi
    done

    printf 'No apt package found for any of: %s\n' "$*" >&2
    return 1
}

check_python_version() {
    "$1" -c 'import sys; raise SystemExit(0 if sys.version_info >= (3, 10) else 1)' \
        >/dev/null 2>&1
}

is_usable_venv() {
    [[ -x "$VENV_DIR/bin/python" ]] &&
        "$VENV_DIR/bin/python" -c \
            'import encodings, sys; raise SystemExit(0 if sys.version_info >= (3, 10) else 1)' \
            >/dev/null 2>&1
}

install_system_packages() {
    if ! command -v apt-get >/dev/null 2>&1; then
        printf 'apt-get was not found. This installer expects Ubuntu on WSL2.\n' >&2
        return 1
    fi

    log "Updating apt package metadata..."
    run_sudo apt-get update

    local asound_package
    asound_package="$(resolve_package libasound2t64 libasound2)"

    local packages=(
        ca-certificates
        fonts-liberation
        "$asound_package"
        libatk-bridge2.0-0
        libatk1.0-0
        libcairo2
        libcups2
        libdbus-1-3
        libdrm2
        libexpat1
        libgbm1
        libglib2.0-0
        libgtk-3-0
        libnspr4
        libnss3
        libpango-1.0-0
        libvulkan1
        libx11-6
        libx11-xcb1
        libxcb1
        libxcomposite1
        libxcursor1
        libxdamage1
        libxext6
        libxfixes3
        libxi6
        libxkbcommon0
        libxrandr2
        libxrender1
        libxshmfence1
        libxss1
        libxtst6
        python3
        python3-pip
        python3-venv
        xdg-utils
    )

    log "Installing Chrome/Selenium runtime dependencies..."
    run_sudo apt-get install -y "${packages[@]}"
}

create_virtualenv() {
    if ! command -v "$PYTHON" >/dev/null 2>&1; then
        printf '%s was not found. Set PYTHON=/path/to/python3 and retry.\n' "$PYTHON" >&2
        return 1
    fi

    if ! check_python_version "$PYTHON"; then
        printf '%s must be Python 3.10 or newer.\n' "$PYTHON" >&2
        return 1
    fi

    if [[ "${RESET_VENV:-0}" == "1" ]]; then
        log "Recreating virtual environment at $VENV_DIR with $PYTHON..."
        "$PYTHON" -m venv --clear "$VENV_DIR"
    elif is_usable_venv; then
        log "Using existing virtual environment at $VENV_DIR..."
    else
        if [[ -d "$VENV_DIR" ]]; then
            log "Existing virtual environment is not usable; recreating $VENV_DIR..."
            "$PYTHON" -m venv --clear "$VENV_DIR"
        else
            log "Creating virtual environment at $VENV_DIR with $PYTHON..."
            "$PYTHON" -m venv "$VENV_DIR"
        fi
    fi

    log "Installing Python dependencies..."
    "$VENV_DIR/bin/python" -m pip install --upgrade pip
    "$VENV_DIR/bin/python" -m pip install --upgrade -r "$PROJECT_DIR/requirements.txt"
}

main() {
    if [[ "${SKIP_APT:-0}" == "1" ]]; then
        log "Skipping apt package installation because SKIP_APT=1."
    else
        install_system_packages
    fi

    create_virtualenv

    cat <<EOF

Done.

Activate the environment:
  source "$VENV_DIR/bin/activate"

Run the smoke test:
  python "$PROJECT_DIR/run_selenium.py"
EOF
}

main "$@"
```

The script reads `requirements.txt` from its own folder. So if you copy the script instead of cloning the repository, save it as
`install-selenium.sh` in a new folder, then create `requirements.txt` next to it, make the script executable and run it from that folder.

```bash
echo "selenium>=4.11,<5" > requirements.txt
chmod +x install-selenium.sh
./install-selenium.sh
```

Then activate the virtual environment and run the program from Step 4, as above.
