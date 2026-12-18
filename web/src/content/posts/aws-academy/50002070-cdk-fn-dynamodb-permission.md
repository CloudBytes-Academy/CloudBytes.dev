---
title: "Granting Lambda function permission to access DynamoDB using AWS CDK in Python"
description: "Learn how to grant Lambda permissions to access DynamoDB using AWS CDK in Python"
pubDate: "2025-01-03"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "granting-lambda-function-permission-to-access-dynamodb-using-aws-cdk-in-python"
tags:
    - "aws"
    - "cdk"
    - "python"
    - "dynamodb"
    - "lambda"
keywords:
    - "lambda"
    - "cdk"
    - "dynamodb"
    - "python"
    - "aws"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 2070
---

Part of the serverless design pattern is to have a Lambda function that interacts with a DynamoDB table. The DynamoDB can be access only
through APIs using appropriate credentials. In this article, we will look at how to grant a Lambda function permission to access a DynamoDB
table using AWS CDK in Python.

## Prerequisites

1. Ensure that you have [AWS CDK and SAM CLI installed]({filename}00000100-cdk-installing-cdk-sam-cli.md).
2. If needed [create a new CDK application]({filename}50000020-cdk-new-app.md).
3. Install [Docker](https://docs.docker.com/get-started/get-docker/) and keep it running. `PythonFunction` installs the function's
   dependencies inside a Docker container when you run `cdk synth` or `cdk deploy`.

## Granting Lambda function permissions to access DynamoDB

We will need to do the following:

1. Create an DynamoDB table and insert some data.
2. Create a Lambda function.
3. Grant the Lambda function permissions to access the DynamoDB table.

### 1. Create an DynamoDB table

First, let's create an DynamoDB table in the stack.

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    Stack,
    aws_dynamodb as dynamodb,
    RemovalPolicy,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # 👇🏽 Create a DynamoDB table
        table = dynamodb.Table(
            self,
            "MyTable",
            partition_key={"name": "pk", "type": dynamodb.AttributeType.STRING},
            sort_key={"name": "sk", "type": dynamodb.AttributeType.STRING},
        )

```

### 2. Create a Lambda function

We can create a simple Lambda function using any of the methods we have discussed in the previous posts. For this example we will use the
CDK provided `PythonFunction` feature
[that allows us to specify the python dependencies in AWS Lambda with ease]({filename}50002030-cdk-fn-lambda-python-deps.md).

**Step 1**: First we install the `aws-cdk.aws-lambda-python-alpha` module. It is still an alpha module, so its version must match the
version of `aws-cdk-lib` used by your CDK app, with an `a0` suffix. Check the `aws-cdk-lib` version:

```bash
pip show aws-cdk-lib
```

E.g. if it shows `Version: 2.279.0`, pin `aws-cdk-lib` to that version in the `requirements.txt` file in the root of the CDK app, and add
`aws-cdk.aws-lambda-python-alpha==2.279.0a0`:

```text
# filename: requirements.txt
aws-cdk-lib==2.279.0
constructs>=10.5.0,<11.0.0
aws-cdk.aws-lambda-python-alpha==2.279.0a0
```

Then install it:

```bash
pip install -r requirements.txt
```

**Step 2**: Then we create a Lambda function. We also pass the name of the table to Lambda through the `TABLE_NAME` environment variable, so
the function code knows which table to use.

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    Stack,
    aws_dynamodb as dynamodb,
    aws_lambda_python_alpha as python_lambda, # 👈🏽 This is the python lambda construct
    aws_lambda as lambda_, # 👈🏽 This is needed for runtime
    RemovalPolicy,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        table = dynamodb.Table(
            self,
            "MyTable",
            partition_key={"name": "pk", "type": dynamodb.AttributeType.STRING},
            sort_key={"name": "sk", "type": dynamodb.AttributeType.STRING},
            removal_policy=RemovalPolicy.DESTROY,
        )

        # 👇🏽 Create a Lambda function
        fn = python_lambda.PythonFunction(
            self,
            "MyDynamoDBFunction",
            entry="cdk_app/fn",
            runtime=lambda_.Runtime.PYTHON_3_12,
            index="index.py",
            handler="handler",
            # 👇🏽 Pass the table name to the function
            environment={"TABLE_NAME": table.table_name},
        )
```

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

### 3. Grant the Lambda function permissions to access the DynamoDB table

Finally, we need to grant the Lambda function necessary permissions to access the DynamoDB table.

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    Stack,
    aws_dynamodb as dynamodb,
    aws_lambda_python_alpha as python_lambda,
    aws_lambda as lambda_,
    RemovalPolicy,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        table = dynamodb.Table(
            self,
            "MyTable",
            partition_key={"name": "pk", "type": dynamodb.AttributeType.STRING},
            sort_key={"name": "sk", "type": dynamodb.AttributeType.STRING},
            removal_policy=RemovalPolicy.DESTROY,
        )

        fn = python_lambda.PythonFunction(
            self,
            "MyDynamoDBFunction",
            entry="cdk_app/fn",
            runtime=lambda_.Runtime.PYTHON_3_12,
            index="index.py",
            handler="handler",
            # 👇🏽 Pass the table name to the function
            environment={"TABLE_NAME": table.table_name},
        )

        # 👇🏽 Grant the Lambda function access to the DynamoDB table
        table.grant_read_write_data(fn)
```

In the above code, we use the `grant_read_write_data` method to grant the Lambda function read and write access to the DynamoDB table.

Alternatively, you can use the `grant_read` or `grant_write` methods to grant only read or write access respectively.

## Accessing DynamoDB table using the Lambda function

Now that we have granted the Lambda function permissions to access the DynamoDB table, we can read and write data to the table. To do so, we
need to use the `boto3` library to interact with the DynamoDB table.

```python
# filename: cdk_app/fn/index.py

import json
import os
import boto3
import requests

dynamodb = boto3.resource("dynamodb")
# 👇🏽 get the table name from the environment variables
table_name = os.environ["TABLE_NAME"]
table = dynamodb.Table(table_name)

def handler(event, context):

    response = requests.get("https://jsonplaceholder.typicode.com/todos/1")

    # 👇🏽 write the response to the table as an item
    table.put_item(Item={"pk": "TODO", "sk": "1", "data": response.json()})

    # 👇🏽 read the item back from the table
    stored_response = table.get_item(Key={"pk": "TODO", "sk": "1"}, ConsistentRead=True)
    item = stored_response["Item"]

    # 👇🏽 send the item as the response
    return {"statusCode": 200, "body": json.dumps(item, default=str)}
```

In the above code, we use the `boto3` library to interact with the DynamoDB table. We first write the response from the API to the table as
an item with the key `pk = TODO` and `sk = 1`. Then we read the item back and send it as the response. Reads from DynamoDB are eventually
consistent by default, so a read right after a write might not see the new item yet. `ConsistentRead=True` makes `get_item` return the item
we just wrote. This method can be modified based on your exact use case.

`get_item` returns the item under the `Item` key, and DynamoDB returns numbers as Python `Decimal` values, which the `json` module can't
serialise. So we pass `default=str` to `json.dumps`, which converts them to strings.

## Testing the Lambda function

To test the Lambda function we need its name. We didn't set a function name, so CloudFormation generates one from the stack name and the
construct ID. We can find it using the AWS CLI:

```bash
function_name=$(aws lambda list-functions --query "Functions[?contains(FunctionName, 'MyDynamoDBFunction')].[FunctionName]" --output text)
```

Then invoke the lambda function:

```bash
aws lambda invoke \
    --function-name $function_name \
    --cli-binary-format raw-in-base64-out \
    --payload '{ "key": "value" }' \
    /dev/stdout | jq
```

<!-- prettier-ignore -->
!!! note
    The `jq` command is used to format the JSON output. If you don't have it installed, you can install it by running `brew install jq` on macOS or `apt-get install jq` on Linux.

This will invoke the Lambda function and print its response in the terminal, followed by the status of the invocation (`StatusCode` and
`ExecutedVersion`). The response looks like this, and its `body` contains the item that the function wrote to the table and read back:

<!-- prettier-ignore -->
```json
{
  "statusCode": 200,
  "body": "{\"sk\": \"1\", \"data\": {\"id\": \"1\", \"completed\": false, \"title\": \"delectus aut autem\", \"userId\": \"1\"}, \"pk\": \"TODO\"}"
}
```

The order of the attributes in your response may differ, because DynamoDB doesn't keep attributes in a fixed order. Notice that `id` and
`userId` are strings in the response. They are stored as numbers in DynamoDB, but `default=str` converted the `Decimal` values to strings.
