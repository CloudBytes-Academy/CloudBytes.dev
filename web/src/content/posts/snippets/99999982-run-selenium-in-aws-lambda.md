---
title: "Run Selenium in AWS Lambda for UI testing"
description:
    "A guide about how to run Selenium in AWS Lambda with Chrome for Testing's chrome-headless-shell and ChromeDriver, deployed with AWS CDK
    in Python, to automate UI testing"
pubDate: "2021-08-12"
updatedDate: "2026-11-28"
category: "Snippets"
categorySlug: "snippets"
slug: "run-selenium-in-aws-lambda-for-ui-testing"
tags:
    - "aws"
    - "selenium"
    - "python"
keywords:
    - "python"
    - "aws"
    - "cdk"
    - "lambda"
    - "serverless"
    - "docker"
    - "container"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

**Last Updated:** 2026-11-28

Let me begin by expressing my frustration 😡😡😡 with the fact that AWS doesn't have a pre-configured Selenium image for **Lambda** on their
public ECR marketplace. [Selenium](https://selenium.dev) is the go-to tool for UI testing and for building many kinds of bots, but running
it on **Lambda** is complicated.

The easiest method is to build a Docker image with **Selenium**, **Chrome** and **ChromeDriver**, and
[deploy it as a Lambda function using AWS CDK]({filename}50002040-cdk-fn-lambda-aws-docker.md). But given the way Lambda restricts the
environment, making Chrome work on it is quite difficult, but not impossible.

In this tutorial I will provide a guide on how to do exactly that. We will build a Lambda function that opens a web page, reads its meta
description and returns it.

To do this, we will need to do the following:

1. Create a CDK app in Python
2. Write a Lambda function that uses Selenium to read a page
3. Create a Docker image with Chrome, ChromeDriver and Selenium
4. Test the image locally
5. Deploy the app to AWS and test it
6. Clean up

## Prerequisites

You need the following installed and configured:

1. AWS CDK CLI
2. [uv](https://docs.astral.sh/uv/), to manage Python and the dependencies
3. Docker with Buildx
4. AWS CLI with your AWS credentials

If you don't have these, follow [these instructions to set up your development environment]({filename}00000000-setting-up-dev-env.md).

You also need to bootstrap CDK once in your AWS account and region. If you haven't done that yet, follow
[this guide to bootstrap your AWS account for CDK]({filename}50000010-cdk-bootstrap.md).

## Create the app

Create a new directory called `selenium` and `cd` into it. By the end of this tutorial, your folder structure should look like below.

```text
selenium/
├── .gitignore
├── .python-version
├── README.md
├── cdk.json
├── cdk_app.py
├── events
│   └── event.json
├── pyproject.toml
├── uv.lock
├── src
│   ├── __init__.py
│   ├── Dockerfile
│   ├── app.py
│   ├── chrome-deps.txt
│   ├── install-browser.sh
│   └── requirements.txt
└── tests
    └── test_app.py
```

You don't need to create `uv.lock` yourself. It is created when you install the dependencies.

### Python dependencies: pyproject.toml

We use uv to manage the Python dependencies. Create `pyproject.toml` with the following contents.

```toml
# filename: pyproject.toml

[project]
name = "selenium-in-aws-lambda"
version = "0"
requires-python = ">=3.13"

[dependency-groups]
cdk = ["aws-cdk-lib==2.278.0", "constructs==10.8.1"]
test = ["pytest==9.2.0", "selenium==4.54.0"]

[tool.uv]
package = false
default-groups = ["cdk", "test"]

[tool.pytest.ini_options]
testpaths = ["tests"]
pythonpath = ["src"]
addopts = "--import-mode=importlib"
```

We split the dependencies into two groups:

1. `cdk`: the libraries needed to define and deploy the CDK stack
2. `test`: the libraries needed to run the unit tests

The `package = false` setting tells uv that this is an app and not a package that needs to be built.

Next, create a `.python-version` file so that uv uses Python 3.13, the same version as our Lambda runtime.

```text
3.13
```

Then install the dependencies by running

```bash
uv sync
```

The above command will create a `.venv` directory with all the dependencies and a `uv.lock` file.

## Customising the app

### \_\_init\_\_.py

Create an empty `src/__init__.py` file.

Don't add an `__init__.py` to the root of the project or to `tests/`. Since our directory is called `selenium`, it would hide the actual
Selenium library when you run the tests.

### Events: events/event.json

Our function reads the URL of the page to open from the event. Create `events/event.json` with the following contents.

```json
{
    "url": "https://cloudbytes.dev/"
}
```

### Application: src/app.py

We write a simple Python program that uses Selenium webdriver to read the meta description of a web page.

Create `src/app.py` with the following contents.

```python
# filename: src/app.py

# Use Selenium and ChromeDriver to read a page's meta description.
import resource
import shutil
import tempfile
from urllib.parse import urlsplit

from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By

# Keep below the function's 120 s timeout, so a slow navigation raises
# TimeoutException and fails the invocation instead of Lambda killing it.
PAGE_LOAD_TIMEOUT_SECONDS = 90

# Prevent Chrome from writing core dumps that can fill /tmp in a warm Lambda
# container. Chrome inherits this limit.
resource.setrlimit(resource.RLIMIT_CORE, (0, 0))


def handler(event=None, context=None):
    if not isinstance(event, dict):
        raise ValueError("event must be a dict")
    if "url" not in event:
        raise ValueError("event must contain 'url'")
    url = event["url"]
    if not isinstance(url, str):
        raise ValueError("url must be a string")

    parsed_url = urlsplit(url)
    scheme = parsed_url.scheme.lower()
    if scheme not in ("http", "https", "data"):
        raise ValueError("url scheme must be http, https, or data")
    if scheme in ("http", "https") and not parsed_url.hostname:
        raise ValueError("http and https URLs must include a host")

    chrome_options = webdriver.ChromeOptions()
    chrome_options.binary_location = "/opt/chrome-headless-shell/chrome-headless-shell"
    # Tells chromedriver the binary is chrome-headless-shell, which it launches
    # differently from full Chrome. Without it, session creation fails.
    chrome_options.set_capability("browserName", "chrome-headless-shell")
    chrome_options.add_argument("--headless")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--disable-dev-shm-usage")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--disable-dev-tools")
    # On Lambda, multiprocess Chrome needs this flag to navigate successfully.
    chrome_options.add_argument("--no-zygote")
    chrome_options.add_argument("--window-size=2560,1440")
    # A fresh profile per invocation, so cookies and storage from one caller's
    # page do not carry into the next invocation in a warm container.
    user_data_dir = tempfile.mkdtemp(prefix="chrome-user-data-", dir="/tmp")
    chrome_options.add_argument(f"--user-data-dir={user_data_dir}")
    try:
        chrome = webdriver.Chrome(service=Service("/opt/chromedriver"), options=chrome_options)
        try:
            chrome.set_page_load_timeout(PAGE_LOAD_TIMEOUT_SECONDS)
            chrome.get(url)
            description = chrome.find_element(
                By.CSS_SELECTOR, 'meta[name="description"]'
            ).get_attribute("content")
        finally:
            try:
                chrome.quit()
            except Exception as exc:
                # A failed cleanup must not replace the scrape's result or its error.
                print(f"chrome.quit() failed: {exc!r}")
    finally:
        shutil.rmtree(user_data_dir, ignore_errors=True)
    return {"url": url, "description": description}
```

In the above code, we:

1. Check the event and raise a `ValueError` if it doesn't contain a valid `http`, `https` or `data` URL. This happens before Chrome is
   started.
2. Point Selenium at the `chrome-headless-shell` binary, and tell ChromeDriver what it is using the `browserName` capability. Without it,
   Chrome doesn't start.
3. Start ChromeDriver using `Service("/opt/chromedriver")`. Older versions of this article used
   `webdriver.Chrome("/opt/chromedriver", options=...)`, which fails on Selenium 4 with
   `TypeError: __init__() got multiple values for argument 'options'`.
4. Add the flags Chrome needs to run inside Lambda. `--no-zygote` is the important one. Without it (or `--single-process`), every page fails
   with "tab crashed".
5. Create a new Chrome profile in `/tmp` for every invocation and delete it at the end, so nothing carries over from one invocation to the
   next.
6. Set a page load timeout of 90 seconds, which is below the function's 120 second timeout. A slow page raises a `TimeoutException` instead
   of Lambda killing the function.
7. Read the `meta[name="description"]` tag and return it along with the URL. If the page doesn't have this tag, the invocation fails with
   `NoSuchElementException`.
8. Always call `chrome.quit()` in a `finally` block. If you saw "Chrome not reachable" after the first run with the older version of this
   code, a Chrome left running from the previous invocation was the likely cause.

We also turn off core dumps using `resource.setrlimit`, so that a crashing Chrome can't fill up `/tmp`.

### Python Dependencies: src/requirements.txt

Capture the function's dependencies in `src/requirements.txt`. We only need Selenium, pinned to the same version as in `pyproject.toml`.

```text
selenium==4.54.0
```

### Chrome dependencies: src/chrome-deps.txt

Chrome needs a few system libraries that aren't available in the Lambda base image. Create a file named `src/chrome-deps.txt` with the
following contents.

```text
alsa-lib
at-spi2-atk
at-spi2-core
atk
dbus-libs
dejavu-sans-fonts
expat
libX11
libxcb
libXcomposite
libXdamage
libXext
libXfixes
libxkbcommon
libXrandr
mesa-libgbm
nspr
nss
nss-util
systemd-libs
```

Keep one package per line and don't add any comments, because the Dockerfile passes this file straight to `dnf install`.

### Dockerfile: src/Dockerfile

Create `src/Dockerfile` with the following contents.

```Dockerfile
# filename: src/Dockerfile

FROM public.ecr.aws/lambda/python:3.13 AS stage

RUN dnf install -y unzip && dnf clean all

ARG CHROME_VERSION=158.0.8127.88
COPY install-browser.sh /tmp/
RUN /bin/bash /tmp/install-browser.sh "$CHROME_VERSION"

FROM public.ecr.aws/lambda/python:3.13 AS base

# Shared libraries Chrome and chromedriver link against that the base image
# lacks, plus fonts for text rendering
COPY chrome-deps.txt /tmp/
RUN dnf install -y $(cat /tmp/chrome-deps.txt) && dnf clean all

# Install Python dependencies for function
COPY requirements.txt /tmp/
RUN python3 -m pip install --no-cache-dir -q -r /tmp/requirements.txt

COPY --from=stage /opt/chrome-headless-shell /opt/chrome-headless-shell
COPY --from=stage /opt/chromedriver /opt/chromedriver
COPY app.py ${LAMBDA_TASK_ROOT}

CMD [ "app.handler" ]
```

Within this image we have:

1. Used the AWS provided Python 3.13 image, which is based on Amazon Linux 2023. That's why we use `dnf` instead of `yum`.
2. Downloaded `chrome-headless-shell` and ChromeDriver in a separate `stage`, so that `unzip` and the zip files don't end up in the final
   image.
3. Installed Chrome's system dependencies and the Python dependencies.
4. Copied the browser, the driver and `app.py` into the final image.
5. Set the command to run the `handler` function.

`CHROME_VERSION` pins Chrome and ChromeDriver to the same version. To use a newer version, find the current **Stable** version on the
[Chrome for Testing dashboard](https://googlechromelabs.github.io/chrome-for-testing/) and change the `ARG`.

### Script to install browser: src/install-browser.sh

Create a file at `src/install-browser.sh`. We will use a simple shell script to download `chrome-headless-shell` and ChromeDriver for the
version we pinned.

```bash
#!/bin/bash
# filename: src/install-browser.sh

set -euo pipefail

download_urls=$(
    curl -fsSL https://googlechromelabs.github.io/chrome-for-testing/known-good-versions-with-downloads.json |
        python3 -c '
import json
import sys

version = sys.argv[1]
manifest = json.load(sys.stdin)
release = next((entry for entry in manifest["versions"] if entry["version"] == version), None)
if release is None:
    sys.exit(f"Chrome for Testing version {version} was not found")

urls = []
for artifact in ("chrome-headless-shell", "chromedriver"):
    downloads = release["downloads"].get(artifact, [])
    url = next((item["url"] for item in downloads if item["platform"] == "linux64"), None)
    if url is None:
        sys.exit(f"Chrome for Testing version {version} has no linux64 download for {artifact}")
    # The manifest is fetched remotely: only accept the official artifact bucket.
    expected = f"https://storage.googleapis.com/chrome-for-testing-public/{version}/linux64/"
    if not url.startswith(expected):
        sys.exit(f"Unexpected download URL for {artifact}: {url}")
    urls.append(url)
print(*urls)
' "${1:?Pass CHROME_VERSION as the first argument}"
)
read -r shell_url driver_url <<< "$download_urls"

curl -fsSL "$shell_url" -o /tmp/chrome-headless-shell.zip
unzip -q /tmp/chrome-headless-shell.zip -d /tmp/
mv /tmp/chrome-headless-shell-linux64 /opt/chrome-headless-shell

curl -fsSL "$driver_url" -o /tmp/chromedriver.zip
unzip -q /tmp/chromedriver.zip -d /tmp/
mv /tmp/chromedriver-linux64/chromedriver /opt/chromedriver
```

The script looks up the download links for the given version in Chrome for Testing's list of known good versions, then downloads and unzips
both. It only accepts links from Google's official `chrome-for-testing-public` bucket, and if any download fails, the image build fails too.

You don't need to make this script executable, because the Dockerfile runs it with `/bin/bash`.

### CDK app: cdk_app.py and cdk.json

Now let's define the Lambda function using CDK. Create `cdk_app.py` with the following contents.

```python
# filename: cdk_app.py

import os
from pathlib import Path

from aws_cdk import App, CfnOutput, Duration, Environment, Stack
from aws_cdk import aws_ecr_assets as ecr_assets
from aws_cdk import aws_lambda as lambda_
from constructs import Construct


class SeleniumStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, *, env: Environment) -> None:
        super().__init__(scope, construct_id, env=env)

        function = lambda_.DockerImageFunction(
            self,
            "SeleniumFunction",
            code=lambda_.DockerImageCode.from_image_asset(
                str(Path(__file__).resolve().parent / "src"),
                platform=ecr_assets.Platform.LINUX_AMD64,
                # Export a Docker image manifest without an OCI attestation index.
                outputs=["type=docker,oci-mediatypes=false"],
            ),
            architecture=lambda_.Architecture.X86_64,
            memory_size=2048,
            timeout=Duration.seconds(120),
        )

        CfnOutput(self, "FunctionName", value=function.function_name)
        CfnOutput(self, "FunctionArn", value=function.function_arn)


app = App()
SeleniumStack(
    app,
    "SeleniumStack",
    env=Environment(
        account=os.environ.get("CDK_DEFAULT_ACCOUNT"),
        region=os.environ.get("CDK_DEFAULT_REGION"),
    ),
)
app.synth()
```

In the above code we use the `DockerImageFunction` construct to create the Lambda function from the image in the `src` directory. A few
things to note:

1. Chrome for Testing is only available for x86_64 on Linux, so we build the image for `LINUX_AMD64` and run the function on `X86_64`. If
   you are on an ARM machine such as an Apple Silicon Mac, Docker will emulate x86_64 for the build.
2. We give the function 2048 MB of memory and a 120 second timeout. Based on the complexity of your app, you may need to increase these
   values. In my case, reading `cloudbytes.dev` used about 500 MB at peak.
3. `outputs=["type=docker,oci-mediatypes=false"]` stops Docker Buildx from adding an OCI attestation index to the image, which Lambda
   doesn't accept.
4. The stack outputs the function's name and ARN, so that we can invoke it after deploying.

There is no API Gateway in this stack, we'll invoke the function directly. If you want to call it over HTTP, you can add your own trigger.

If you do, make sure it requires authentication. The function opens whatever URL it is given, so an open endpoint would let anyone use it to
reach any address your Lambda function can reach.

Next, create `cdk.json`. This tells CDK how to run our app. `uv run --frozen` makes sure it uses the exact versions in `uv.lock`.

```json
{
    "app": "uv run --frozen python cdk_app.py",
    "watch": {
        "include": ["**"],
        "exclude": [
            "README.md",
            "cdk*.json",
            "uv.lock",
            "pyproject.toml",
            "source.bat",
            "**/__init__.py",
            "**/__pycache__",
            "tests",
            ".venv",
            "cdk.out",
            "node_modules"
        ]
    }
}
```

Finally, add `cdk.out/` and `.venv/` to your `.gitignore` file.

## Build & test the app

### Run the unit tests

The [GitHub repository](https://github.com/rehanhaider/selenium-in-aws-lambda) has unit tests for the handler in
[`tests/test_app.py`](https://github.com/rehanhaider/selenium-in-aws-lambda/blob/main/selenium/tests/test_app.py). They replace Chrome with
a fake, so they run in under a second and don't need Docker. Copy the file into your `tests` directory and run

```bash
uv run pytest
```

You should see something similar to below.

```text
collected 15 items

tests/test_app.py ...............                                        [100%]

============================== 15 passed in 0.20s ==============================
```

### Test the container locally

Before deploying, let's build the image and run it locally. The AWS Lambda base image comes with a runtime interface emulator, so the
container behaves just like the Lambda function.

```bash
docker build --platform linux/amd64 -t selenium-lambda src
docker run --rm --platform linux/amd64 --read-only --tmpfs /tmp -p 9000:8080 selenium-lambda
```

The `--read-only` and `--tmpfs /tmp` options make everything except `/tmp` read-only, the same as in Lambda.

Then open a second terminal in the `selenium` directory and send the sample event.

```bash
curl -s -XPOST localhost:9000/2015-03-31/functions/function/invocations -d @events/event.json
```

You should see something similar to below, depending on the URL you used.

```text
{"url": "https://cloudbytes.dev/", "description": "CloudBytes/dev — code snippets, AWS Academy lessons, and tutorials for cloud, Python, Linux, and developer tooling."}
```

Press `Ctrl+C` in the first terminal to stop the container.

## Deploy the app

If you haven't bootstrapped CDK in this account and region yet, run

```bash
cdk bootstrap
```

Then deploy the app by running

```bash
cdk deploy
```

If you get an error saying that the CLI is not compatible with the CDK library used by your application, your CDK CLI is older than the
`aws-cdk-lib` version in `pyproject.toml`. Update it by running `npm install -g aws-cdk@latest` and try again.

Because the stack creates an IAM role for the function, CDK will show you the security changes and ask you to confirm. Type `y` to continue.
CDK will then build the image, push it to the ECR repository created by `cdk bootstrap`, and create the function.

After a successful deployment, you should see something similar to below. Note the `FunctionName` in the output.

```text
✅  SeleniumStack

✨  Deployment time: 75.28s

Outputs:
SeleniumStack.FunctionArn = arn:aws:lambda:us-east-1:<ACCOUNT_ID>:function:SeleniumStack-SeleniumFunctionF14546C8-G7JKHY6Qb83p
SeleniumStack.FunctionName = SeleniumStack-SeleniumFunctionF14546C8-G7JKHY6Qb83p
Stack ARN:
arn:aws:cloudformation:us-east-1:<ACCOUNT_ID>:stack/SeleniumStack/a3bb4960-eb4f-11f1-a111-12ffeb1a0cbd

✨  Total time: 201.74s
```

`<ACCOUNT_ID>` will be your AWS account ID, and your function name will have a different random suffix.

## Test the app

Using the `FunctionName` from the output, you can test the app by running

```bash
aws lambda invoke --function-name '<FunctionName output>' --cli-binary-format raw-in-base64-out --payload '{"url": "https://cloudbytes.dev/"}' out.json && cat out.json
```

You should see something similar to below.

```text
{
    "StatusCode": 200,
    "ExecutedVersion": "$LATEST"
}
{"url": "https://cloudbytes.dev/", "description": "CloudBytes/dev — code snippets, AWS Academy lessons, and tutorials for cloud, Python, Linux, and developer tooling."}
```

If the event doesn't contain a valid `url`, the invocation fails. The CLI will show `"FunctionError": "Unhandled"` and `out.json` will
contain the error message.

In my case, the first (cold) invocation took about 6 seconds, and the next ones took 1.3 to 1.4 seconds.

## Cleanup

To delete the app, run

```bash
cdk destroy
```

<!-- prettier-ignore -->
!!! warning
    `cdk destroy` deletes the stack, but not everything it created. The Docker image stays in the CDK ECR repository (`cdk-hnb659fds-container-assets-<ACCOUNT_ID>-<REGION>`), and the function's logs stay in CloudWatch under `/aws/lambda/...`. Delete them manually if you don't need them.

If you deployed the earlier SAM version of this article, that is a separate stack and `cdk destroy` won't remove it. Delete it from the
CloudFormation console, or by running `aws cloudformation delete-stack --stack-name <your-stack-name>`.

## Using the GitHub repository directly

You need the AWS CDK CLI, uv, Docker with Buildx and the AWS CLI installed, and your AWS credentials configured.

Open your terminal and run the following command to clone the [repository](https://github.com/rehanhaider/selenium-in-aws-lambda).

```bash
git clone https://github.com/rehanhaider/selenium-in-aws-lambda.git
```

Navigate to the app directory and install the dependencies.

```bash
cd selenium-in-aws-lambda/selenium
uv sync
```

Bootstrap CDK if you haven't already done it for this account and region.

```bash
cdk bootstrap
```

Deploy the app to AWS.

```bash
cdk deploy
```

Test the app, replacing `<FunctionName output>` with the function name from the deploy output.

```bash
aws lambda invoke --function-name '<FunctionName output>' --cli-binary-format raw-in-base64-out --payload '{"url": "https://cloudbytes.dev/"}' out.json && cat out.json
```

Delete the app when you are done.

```bash
cdk destroy
```
