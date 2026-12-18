---
title: "Granting S3 permissions to a Lambda function using AWS CDK in Python"
description: "Learn how to grant S3 permissions to a Lambda function and accessing files from an S3 bucket using AWS CDK in Python"
pubDate: "2025-01-03"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "granting-s3-permissions-to-a-lambda-function-using-aws-cdk-in-python"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "lambda"
    - "cdk"
    - "s3"
    - "python"
    - "aws"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 2060
---

One of the most common serverless use cases is to have a Lambda function that processes files stored in an S3 bucket. However, typically you
would keep the contents of your S3 bucket private and limit access through appropriate means. One of those means is you can create an IAM
role that Lambda assumes when it runs and grant it permissions to access the S3 bucket.

In this article, we will look at how to:

1. Grant S3 read and write permissions to a Lambda function using AWS CDK in Python.
2. Read/write files from an S3 bucket using the Lambda function.

## Prerequisites

1. Ensure that you have [AWS CDK and SAM CLI installed]({filename}00000100-cdk-installing-cdk-sam-cli.md).
2. If needed [create a new CDK application]({filename}50000020-cdk-new-app.md).
3. Docker installed and running. The `PythonFunction` construct we use below builds the function code and its dependencies inside a Docker
   container, so `cdk synth` and `cdk deploy` fail if Docker isn't running.

## Granting S3 permissions to a Lambda function

We will need to do the following:

1. Create an S3 bucket.
2. Create a Lambda function.
3. Grant the Lambda function permissions to access the S3 bucket.

### 1. Create an S3 bucket

First, let's create an S3 bucket in the stack.

```python
from aws_cdk import (
    Stack,
    aws_s3 as s3,
    RemovalPolicy,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # 👇🏽 create a bucket with random name
        bucket = s3.Bucket(
            self,
            "MyBucket",
            removal_policy=RemovalPolicy.DESTROY,  # 👈🏽 Delete the bucket with stack
            auto_delete_objects=True,  # 👈🏽 delete all objects before deleting bucket
        )
```

### 2. Create a Lambda function

We can create a simple Lambda function using any of the methods we have discussed in the previous posts. For this example we will use the
CDK provided `PythonFunction` feature
[that allows us to specify the python dependencies in AWS Lambda with ease]({filename}50002030-cdk-fn-lambda-python-deps.md).

**Step 1**: `PythonFunction` comes from the `aws-cdk.aws-lambda-python-alpha` module. It is still an experimental (alpha) module, so it is
not part of `aws-cdk-lib`, and its version must match the version of `aws-cdk-lib` in your app.

Add it to the `requirements.txt` file in the root of your CDK app, pinned to the same version as `aws-cdk-lib`:

```txt
# filename: requirements.txt
aws-cdk-lib==2.279.0
aws-cdk.aws-lambda-python-alpha==2.279.0a0
constructs>=10.5.0,<11.0.0
```

At the time of writing, the latest version of `aws-cdk-lib` is `2.279.0`. If your app uses a different version, check it by running
`pip show aws-cdk-lib`, and use the alpha release with the same version number followed by `a0`.

Then install the dependencies:

```bash
pip install -r requirements.txt
```

**Step 2**: Then we create a Lambda function. We can also pass the name of the bucket to Lambda through the environment variables.

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    Stack,
    aws_s3 as s3,
    aws_lambda_python_alpha as python_lambda,
    aws_lambda as lambda_,
    aws_logs as logs,
    RemovalPolicy,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        bucket = s3.Bucket(
            self,
            "MyBucket",
            removal_policy=RemovalPolicy.DESTROY,
            auto_delete_objects=True,
        )

        # 👇🏽 Create a log group for the function that is deleted with the stack
        log_group = logs.LogGroup(
            self,
            "MyS3FunctionLogs",
            removal_policy=RemovalPolicy.DESTROY,
        )

        # 👇🏽 Create a Lambda function
        fn = python_lambda.PythonFunction(
            self,
            "MyS3Function",
            entry="cdk_app/fn",
            runtime=lambda_.Runtime.PYTHON_3_12,
            index="index.py",
            handler="handler",
            environment={"BUCKET_NAME": bucket.bucket_name},
            log_group=log_group,
        )
```

We also create a log group for the function with `RemovalPolicy.DESTROY` and pass it to the function using `log_group`. New CDK apps create
a log group for every Lambda function that is kept when you destroy the stack. Creating it ourselves means `cdk destroy` deletes it too.

**Step 3**: Now we write the Lambda function code:

```python
# filename: cdk_app/fn/index.py

import requests

def handler(event, context):
    response = requests.get("https://jsonplaceholder.typicode.com/todos/1")

    return {"statusCode": 200, "body": response.json()}
```

**Step 4**: Add the Python dependencies in the `cdk_app/fn/requirements.txt` file:

```txt
requests
boto3
```

### 3. Grant the Lambda function permissions to access the S3 bucket

Finally, we need to grant the Lambda function permissions to access the S3 bucket.

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    Stack,
    aws_s3 as s3,
    aws_lambda_python_alpha as python_lambda,
    aws_lambda as lambda_,
    aws_logs as logs,
    RemovalPolicy,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        bucket = s3.Bucket(
            self,
            "MyBucket",
            removal_policy=RemovalPolicy.DESTROY,
            auto_delete_objects=True,
        )

        log_group = logs.LogGroup(
            self,
            "MyS3FunctionLogs",
            removal_policy=RemovalPolicy.DESTROY,
        )

        fn = python_lambda.PythonFunction(
            self,
            "MyS3Function",
            entry="cdk_app/fn",
            runtime=lambda_.Runtime.PYTHON_3_12,
            index="index.py",
            handler="handler",
            environment={"BUCKET_NAME": bucket.bucket_name},
            log_group=log_group,
        )

        # 👇🏽 Grant the Lambda function access to the S3 bucket
        bucket.grant_read_write(fn)

```

In the above code, we use the `grant_read_write` method to grant the Lambda function read and write access to the S3 bucket.

Alternatively, you can use the `grant_read` or `grant_write` methods to grant only read or write access respectively.

## Accessing files from an S3 bucket using the Lambda function

Now that we have granted the Lambda function permissions to access the S3 bucket, we can read and write files from the bucket. To do so, we
need to use the `boto3` library to interact with the S3 bucket.

```python
# filename: cdk_app/fn/index.py

import os
import boto3
import requests
import json

s3 = boto3.client("s3")


def handler(event, context):
    # 👇🏽 get the bucket name from the environment variables
    bucket_name = os.environ["BUCKET_NAME"]

    response = requests.get("https://jsonplaceholder.typicode.com/todos/1")

    # 👇🏽 write the response to a file in the bucket
    # Convert the JSON response to a string before storing
    json_string = json.dumps(response.json())
    s3.put_object(Bucket=bucket_name, Key="todos-1.json", Body=json_string)

    # 👇🏽 list all the objects in the bucket
    response = s3.list_objects_v2(Bucket=bucket_name)

    # 👇🏽 read the file and parse the contents as JSON
    stored_response = s3.get_object(Bucket=bucket_name, Key="todos-1.json")
    stored_data = json.loads(stored_response["Body"].read().decode("utf-8"))

    return {"statusCode": 200, "body": json.dumps(stored_data)}
```

In the above code, we use the `boto3` library to interact with the S3 bucket. We first write the response from the API to a file in the
bucket and then read the file and send the contents as a response. This method can be modified based on your exact use case.

## Testing the Lambda function

To test the Lambda function, we can use the `cdk` command to deploy the stack and then invoke the Lambda function.

```bash
cdk deploy
```

This will deploy the stack and create the Lambda function. We can get the name of the Lambda function using AWS CLI's `list-functions`
command:

```bash
function_name=$(aws lambda list-functions --query "Functions[?contains(FunctionName, 'MyS3Function')].[FunctionName]" --output text)
```

Finally, invoke the Lambda function using the AWS CLI:

```bash
aws lambda invoke \
    --function-name $function_name \
    --cli-binary-format raw-in-base64-out \
    --payload '{ "key": "value" }' \
    /dev/stdout | jq
```

![invoke-lambda-function](/images/50002060-01-lambda-response.png)

<!-- prettier-ignore -->
!!! note
    The `jq` command is used to format the JSON output. If you don't have it installed, you can install it by running `brew install jq` on macOS or `apt-get install jq` on Linux.

## Clean up

When you are done testing, destroy the stack:

```bash
cdk destroy
```

The function wrote `todos-1.json` to the bucket, and CloudFormation can't delete a bucket that still has objects in it. Because the bucket
uses `auto_delete_objects=True`, CDK deletes all the objects in the bucket first, so `cdk destroy` can then delete the bucket. Without it,
`cdk destroy` fails and leaves the bucket behind.

None of the resources in this stack are retained, so `cdk destroy` deletes the bucket, the function and the function's log group.
