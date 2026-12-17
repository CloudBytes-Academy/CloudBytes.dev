---
title: "Managing dependency between stacks in CDK"
description: "How to specify dependency between stacks in CDK"
pubDate: "2023-10-28"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "managing-dependency-between-stacks-in-cdk"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "aws"
    - "cdk"
    - "python"
    - "dependency"
    - "stack"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 90
---

Managing infrastructure means dealing with interconnected resources. In the AWS Cloud Development Kit (CDK), this often translates to
specifying dependencies between different stacks. This post will guide you on how to define and manage these dependencies effectively within
the CDK.

## Why Specify Dependencies?

The main use of specifying dependencies is to ensure that resources are deployed in the correct order. There are three main reasons why you
would want to specify dependencies. For example, a Lambda function depends on an S3 bucket. The Lambda function needs to be deployed after
the S3 bucket is created. This is because the Lambda function needs to access the S3 bucket. If the Lambda function is deployed before the
S3 bucket, it will fail to access the S3 bucket.

Another reason is to ensure that resources are deleted in the correct order. For example, if you delete the S3 bucket before the Lambda
function, the Lambda function will fail to access the S3 bucket. This is because the S3 bucket no longer exists.

## How to Specify Dependencies?

You specify a dependency between two stacks by calling the `add_stack_dependency` method on the stack that has to be deployed later. Below,
we use it first for a stack that depends on one other stack, then for a stack that depends on more than one.

`add_stack_dependency` was added in `aws-cdk-lib` 2.262.0. It replaces the older `add_dependency` method, which still works but is
deprecated and prints a warning during `cdk synth`. If your project uses an older version of `aws-cdk-lib`, use `add_dependency` instead; it
takes the same arguments.

### 1. A stack that depends on one stack

Taking the code example in previous post that talks about [how to import stack outputs]({filename}50000080-cdk-how-to-import-output.md),
let's create a stack that creates an S3 bucket and exports its ARN as an Output.

You can use the `add_stack_dependency` method to specify this dependency.

```python
import aws_cdk as cdk

from cdk_app.s3_stack import S3Stack
from cdk_app.lambda_stack import LambdaStack

app = cdk.App()

# LambdaStack depends on S3Stack

s3_stack = S3Stack(app, "S3Stack")
lambda_stack = LambdaStack(app, "LambdaStack")

# 👇🏽 Add the dependency to ensure S3Stack is deployed first
lambda_stack.add_stack_dependency(s3_stack)

app.synth()
```

### 2. A stack that depends on more than one stack

If a stack depends on more than one stack, call `add_stack_dependency` once for each of them. For example, if you have a stack that contains
a Lambda function that accesses an S3 bucket and a DynamoDB table, the Lambda stack has to be deployed after both the S3 stack and the
DynamoDB stack.

```python
import aws_cdk as cdk

from cdk_app.s3_stack import S3Stack
from cdk_app.lambda_stack import LambdaStack
from cdk_app.dynamodb_stack import DynamoDBStack

app = cdk.App()

# LambdaStack depends on S3Stack and DynamoDBStack

s3_stack = S3Stack(app, "S3Stack")
dynamodb_stack = DynamoDBStack(app, "DynamoDBStack")
lambda_stack = LambdaStack(app, "LambdaStack")

# 👇🏽 Add one dependency for each stack that LambdaStack depends on
lambda_stack.add_stack_dependency(s3_stack)
lambda_stack.add_stack_dependency(dynamodb_stack)

app.synth()
```

CDK deploys `S3Stack` and `DynamoDBStack` first, then `LambdaStack`.

You can use the below for the dynamodb_stack.py file:

```python
# filename: cdk_app/dynamodb_stack.py

from aws_cdk import (
    Stack,
    aws_dynamodb as ddb,
    RemovalPolicy,
)
from constructs import Construct

class DynamoDBStack(Stack):
    TABLE_ID = "MyDynamoDBTable"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        myTable = ddb.Table(
            self,
            id=self.TABLE_ID,
            partition_key={"name": "id", "type": ddb.AttributeType.STRING},
            removal_policy=RemovalPolicy.DESTROY,
        )
```

## Limitations of CDK Dependencies

There are a few limitations of CDK dependencies that you should be aware of.

1. **Circular Dependencies**: Be cautious to avoid circular dependencies where Stack A depends on Stack B and vice versa. This will result
   in an error.
2. **Cross-Region References**: `add_stack_dependency` works between stacks in different AWS regions within the same app, because it only
   sets the deployment order. Passing a value such as a bucket name from a stack in one region to a stack in another is different:
   CloudFormation exports and imports only work within a region. To do that, set an explicit `env` with the region on both stacks, pass the
   resource itself from one stack to the other instead of using `Fn.import_value`, and pass `cross_region_references=True` to the stack that
   uses the value. CDK then shares the value through custom resources that it adds to both stacks. This feature is currently experimental.
