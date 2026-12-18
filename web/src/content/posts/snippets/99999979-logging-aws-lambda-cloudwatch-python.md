---
title: "Configure logging in AWS Lambda to CloudWatch using Python"
description: "How to log events to CloudWatch during AWS Lambda execution using Python"
pubDate: "2021-11-06"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "configure-logging-in-aws-lambda-to-cloudwatch-using-python"
tags:
    - "aws"
    - "python"
keywords:
    - "aws"
    - "lambda"
    - "python"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Logging events to CloudWatch log stream during execution is as simple as normal logging. You might be tempted to use `print`, and it may
work, but it's not a good practice.

Rather you should be using the `logging` module.

Below in a rather simple example, I write a Lambda function that logs a "Hello, today is <today's date\>!" message to CloudWatch log stream.

## Getting Started

Before you begin, you need:

1. Your development environment set up by following [this guide]({filename}../aws-academy/00000000-setting-up-dev-env.md)
2. AWS CLI installed and signed in to your AWS account by following
   [this guide]({filename}../aws-academy/12500000-aws-cli-intro.md#configuring-aws-cli-for-use)
3. A basic Lambda function on a supported Python runtime (`python3.15`), created with SAM CLI by following this
   [SAM guide to setup a basic Lambda function]({filename}99999984-deploy-serverless-apps-with-aws-sam.md)

## Writing a Lambda function to log to CloudWatch

Edit the Lambda function under `hello_world/app.py`, and change the code to the following

```python
import json
import logging
from datetime import datetime

logging.basicConfig()
logger = logging.getLogger("HELLO")
logger.setLevel(logging.INFO)


def lambda_handler(event, context):
    date_today = datetime.today().strftime("%Y-%m-%d")
    message = f"Hello, today is {date_today}!"
    logger.info(message)

    return {
        "statusCode": 200,
        "body": json.dumps({"message": message}),
    }
```

Notice that `date_today` is calculated inside `lambda_handler`. Lambda reuses the same execution environment for later invocations (a warm
start), and the code outside the handler runs only once, when the environment starts. If you calculate the date at the top of the file, a
warm function keeps logging the day it started. Lambda runs in UTC, so this is today's date in UTC.

The function also returns a response with a `statusCode`, because API Gateway needs one to send a reply back to the caller.

Build and deploy the updated function. `sam deploy` reuses the settings you saved to `samconfig.toml` during the guided deployment.

```bash
sam build
sam deploy
```

Then call it by following the [instructions here]({filename}99999984-deploy-serverless-apps-with-aws-sam.md##test-the-app). This time,
instead of `hello world`, the response has today's date, e.g.

<!-- prettier-ignore -->
```json
{"message": "Hello, today is 2026-12-17!"}
```

Now you can go to the Lambda function's CloudWatch log stream and see the message being printed every time you execute the function.
