---
title: "Creating a new CDK app with Python"
description: "How to create a new CDK app that uses Python as the programming language"
pubDate: "2023-10-22"
updatedDate: "2026-12-18"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "creating-a-new-cdk-app-with-python"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "aws"
    - "bootstrap"
    - "cdk"
    - "python"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 20
---

In this post, we'll create a new CDK app that uses Python as the programming language.

!!! note Ensure that [AWS CDK is installed & configured]({filename}00000100-cdk-installing-cdk-sam-cli.md) before proceeding.

## Creating a new CDK app

a) Create a new directory for the CDK app and navigate to it:

```bash
mkdir cdk-app && cd cdk-app
```

b) To create a new CDK app, run the following command:

```bash
cdk init app --language python
```

The above command will create the following:

1. **CDK App**: Create a new CDK app in the current directory. It includes an `app.py` file that defines the app and a `cdk.json` file that
   includes the configuration for the CDK app
2. **Stacks**: Create a Python package folder called `cdk_app` (with an underscore, because Python module names can't contain hyphens) that
   includes the stack that will be deployed, in `cdk_app/cdk_app_stack.py`
3. **Python Virtual Environment**: Create a Python virtual environment for the app in the `.venv` folder and install the dependencies listed
   in `requirements.txt` into it. Development-only dependencies, such as `pytest` for the tests in the `tests` folder, are listed in
   `requirements-dev.txt`
4. **Git**: Create a git repository for the app including a `.gitignore` file

The CDK CLI names the folder and the stack after the directory you run `cdk init` in, so a directory called `cdk-app` gives you the
`cdk_app` package and the `CdkAppStack` class.

c) Activate the Python virtual environment:

```bash
source .venv/bin/activate
```

If you are using Windows, run the command for your shell instead. In PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

In Command Prompt (cmd):

```bat
.venv\Scripts\activate.bat
```

Once the virtual environment is active, your prompt starts with `(.venv)`.

<!-- prettier-ignore -->
!!! note
    If PowerShell refuses to run `Activate.ps1` because running scripts is disabled on your system, allow scripts for your user account once with `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`, then run the activation command again.

d) `cdk init` has already installed the packages in `requirements.txt`. Install the development dependencies as well:

```bash
pip install -r requirements-dev.txt
```

## Modifying the CDK app

a) Open the `app.py` file. This file includes the basic CDK app that includes a single stack called `CdkAppStack`. With the comments
removed, it looks like this:

```python
#!/usr/bin/env python3
import os

import aws_cdk as cdk

from cdk_app.cdk_app_stack import CdkAppStack


app = cdk.App()
CdkAppStack(app, "CdkAppStack")

app.synth()
```

In the above code, we are importing the `CdkAppStack` class from the `cdk_app/cdk_app_stack.py` file and adding it to the app with the ID
`CdkAppStack`. This ID becomes the name of the CloudFormation stack.

b) Open the `cdk_app/cdk_app_stack.py` file. This file includes the `CdkAppStack` class that extends the `Stack` class.

```python
from aws_cdk import (
    # Duration,
    Stack,
    # aws_sqs as sqs,
)
from constructs import Construct

class CdkAppStack(Stack):

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # The code that defines your stack goes here

        # example resource
        # queue = sqs.Queue(
        #     self, "CdkAppQueue",
        #     visibility_timeout=Duration.seconds(300),
        # )
```

Currently, the `CdkAppStack` class does not include any resources. Let's add a S3 bucket to the stack.

c) Modify the `cdk_app/cdk_app_stack.py` file as follows:

```python
from aws_cdk import (
    Stack,
    aws_s3 as s3,
)

from constructs import Construct

class CdkAppStack(Stack):

    BUCKET_ID = "MyFirstBucket"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # The code that defines your stack goes here
        s3.Bucket(self, id=self.BUCKET_ID)

```

Change the `BUCKET_ID` variable to a name of your choice. This is not the name of the S3 bucket but the ID by which the S3 bucket will be
referenced in the CDK app.

## Deploying the CDK app

a) Run `cdk synth` to synthesize the CDK app. Synth will generate a CloudFormation template for the CDK app. You can see the generated
template in the `cdk.out` folder.

b) Run `cdk deploy` to deploy the CDK app. CDK will deploy the S3 bucket to your AWS account. You can see the deployed S3 bucket in the AWS
Console.

![Deployed S3 bucket](/images/50000020-01-cdk-deploy-cloudformation.png)

You can see the deployed S3 bucket in the AWS Console.

## Destroying the CDK app

To destroy the CDK app, run the following command:

```bash
cdk destroy
```

However, this will not delete the S3 bucket. You have to manually delete the S3 bucket from the AWS Console, or with the AWS CLI:

```bash
aws s3 rb s3://<bucket-name>
```

This is the default behaviour of CDK so you don't accidentally delete S3 buckets that contain important data. `aws s3 rb` only deletes an
empty bucket; add `--force` to delete the objects in it first.
