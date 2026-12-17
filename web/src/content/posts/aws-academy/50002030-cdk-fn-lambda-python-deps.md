---
title: "Manage Python dependencies in AWS Lambda using AWS CDK"
description: "We look at how to package, install and manage Python dependencies in AWS Lambda using AWS CDK"
pubDate: "2023-11-05"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "manage-python-dependencies-in-aws-lambda-using-aws-cdk"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "lambda"
    - "cdk"
    - "docker"
    - "dependencies"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 2030
---

We looked at how we can
[install Python packages beyond the ones available by default in AWS Lambda]({filename}50002020-cdk-fn-lambda_layers.md#create-a-lambda-layer-in-aws-cdk-using-python-to-handle-dependencies).

But I have always found it a bit cumbersome and unelegant to use Lambda layers to handle dependencies. Intead, I will show you an
alternative way to handle Python dependencies in AWS Lambda using AWS CDK using an L2 construct called `PythonFunction`.

## Prerequisites

`PythonFunction` installs your function's dependencies inside a Docker container during `cdk synth` and `cdk deploy`, so that they are built
for the Lambda environment. You need [Docker](https://docs.docker.com/get-started/get-docker/) installed and running on the machine where
you run CDK. Without it, synthesis fails.

## Install the PythonFunction module

`PythonFunction` is not available in the `aws_cdk.aws_lambda` module. It lives in the separate `aws-cdk.aws-lambda-python-alpha` package. As
the name says, it is still in alpha, and every release of it is built for one specific release of `aws-cdk-lib`. Its version is the
`aws-cdk-lib` version with an `a0` suffix, and the two must match.

First, check which version of `aws-cdk-lib` your project uses:

```bash
pip show aws-cdk-lib
```

E.g. in my case, it is `2.279.0`, so the matching alpha version is `2.279.0a0`. Add it to the `requirements.txt` file in the root of your
CDK project, next to `aws-cdk-lib`:

```text
# filename: requirements.txt
aws-cdk-lib==2.279.0
aws-cdk.aws-lambda-python-alpha==2.279.0a0
constructs>=10.0.0,<11.0.0
```

Then install it:

```bash
pip install -r requirements.txt
```

Whenever you upgrade `aws-cdk-lib`, update the alpha package to the matching version at the same time.

## Create a lambda function using PythonFunction

```python
# filename: cdk_app/lambda_stack.py
from aws_cdk import (
    Stack,
    aws_lambda as _lambda,  # 👈🏽 Needed for the Runtime
)
# 👇🏽 import the python_alpha module
from aws_cdk import aws_lambda_python_alpha as python

from constructs import Construct


class LambdaStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # 👇🏽 create a python lambda function
        my_lambda = python.PythonFunction(
            self,
            id="MyLambda",
            entry="cdk_app/lambda", # 👈🏽 Required
            runtime=_lambda.Runtime.PYTHON_3_14, # 👈🏽 Required
            index="index.py", # 👈🏽 Optional, defaults to index.py
            handler="handler", # 👈🏽 Optional, defaults to handler
        )
```

In the above code we use `PythonFunction` to define a lambda function. It takes the following parameters:

1. `scope`: The scope of the construct. In our case, it is the `LambdaStack` class.
2. `id`: The id of the construct. In our case, it is `MyLambda`, this will be used to refer to the function in CloudFormation templates
3. `entry`: The path to the directory where the lambda function is located. In our case, it is `cdk_app/lambda`
4. `runtime`: The Python runtime of the function. It also decides which Docker image is used to install the dependencies
5. `index`: The name of the file that contains the lambda function. In our case, it is `index.py`
6. `handler`: The name of the handler function. In our case, it is `handler`

By default, the Construct will look for a `requirements.txt` file within the `entry` directory and install the dependencies listed in it.

Let's create the `cdk_app/lambda/index.py` file:

```python
# filename: cdk_app/lambda/index.py

import requests

def handler(event, context):
    response = requests.get("https://jsonplaceholder.typicode.com/todos/1")
    return {
        "statusCode": 200,
        "body": response.json()
    }
```

We put a separate `requirements.txt` file in the same directory as our `index.py` file. This one lists the function's dependencies, not the
CDK packages:

```text
# filename: cdk_app/lambda/requirements.txt
requests
```

Now let's create the `app.py` file:

```python
# filename: app.py

import aws_cdk as cdk
from cdk_app.lambda_stack import LambdaStack

app = cdk.App()

lambda_stack = LambdaStack(app, "LambdaStack")

app.synth()
```

Run `cdk deploy` to deploy the stack.

Using this method, you just need to capture your dependencies in a `requirements.txt` file and the construct will take care of the rest.
