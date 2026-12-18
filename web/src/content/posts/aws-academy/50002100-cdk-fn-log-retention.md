---
title: "Configure log retention and removal policy for Lambda function using AWS CDK in Python"
description: "Learn how to configure CloudWatch logs retention and removal/deletion policy for a Lambda function using AWS CDK in Python"
pubDate: "2025-01-09"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "configure-log-retention-and-removal-policy-for-lambda-function-using-aws-cdk-in-python"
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
    - "cloudwatch"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 2100
---

Each lambda invocation generates execution logs that are stored in CloudWatch Logs. If the log group has no retention period, these logs are
stored indefinitely. Each function writes to its own log group, and every new execution environment of the function creates a new log stream
in that group. This means for a busy application you could have hundreds of thousands of log streams that are stored indefinitely.

While in some scenarios this may be needed for certain compliances, but 9/10 times you don't need to store logs indefinitely. In this
article, we will look at how to configure log retention for a Lambda function using AWS CDK in Python.

## Prerequisites

1. Ensure that you have [AWS CDK and SAM CLI installed]({filename}00000100-cdk-installing-cdk-sam-cli.md).
2. If needed [create a new CDK application]({filename}50000020-cdk-new-app.md).

## Configuring log retention for a Lambda function

To do so, we first create a simple lambda function.

```python
# filename: cdk_app/my_stack.py

from aws_cdk import (
    Stack,
    aws_lambda as _lambda,
    aws_logs as logs,
    Duration,
    RemovalPolicy,
)
from constructs import Construct

class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # 👇🏽 Create a Lambda function
        my_lambda = _lambda.Function(
            self,
            "MyLambda",
            runtime=_lambda.Runtime.PYTHON_3_12,
            handler="index.handler",
            code=_lambda.Code.from_inline("def handler(event, context): return 'Hello, World!'"),
            timeout=Duration.seconds(10),
        )
```

Next, we will configure the log retention for the lambda function. We will use the `LogGroup` class from the `aws_logs` module to create a
log group with a retention period, and then pass it to the function using the `log_group` property.

By default, Lambda sends the logs of a function to a log group named `/aws/lambda/<function_name>`. In a project created with a current
`cdk init`, CDK creates this log group for you with a retention of two years, but you can't change its settings through the `Function`
construct. When we pass our own log group to the function using `log_group`, Lambda sends the logs to our log group instead, and we control
its retention and removal policy.

```python
# filename: cdk_app/my_stack.py

from aws_cdk import (
    Stack,
    aws_lambda as _lambda,
    aws_logs as logs,
    Duration,
    RemovalPolicy,
)
from constructs import Construct

class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # 👇🏽 Create a log group for the Lambda function
        my_log_group = logs.LogGroup(
            self,
            "MyLogGroup",
            retention=logs.RetentionDays.ONE_WEEK,
            removal_policy=RemovalPolicy.DESTROY,
        )

        # 👇🏽 Create a Lambda function that sends its logs to the log group
        my_lambda = _lambda.Function(
            self,
            "MyLambda",
            runtime=_lambda.Runtime.PYTHON_3_12,
            handler="index.handler",
            code=_lambda.Code.from_inline("def handler(event, context): return 'Hello, World!'"),
            timeout=Duration.seconds(10),
            log_group=my_log_group,  # 👈🏽 Pass the log group to the function
        )
```

In the above code, we create a log group and pass it to the lambda function using `log_group`. We don't set a name for the log group, so
CloudFormation generates one that starts with the stack name and `MyLogGroup`.

We set the retention policy to `ONE_WEEK`. This means that the logs will be retained for one week. After one week, CloudWatch Logs deletes
them. The retention is a property of the log group itself, so no extra resources are needed to enforce it.

This also has the removal policy set to `DESTROY`. This means that when the stack is deleted, the log group will be deleted as well.

Now deploy the stack using the following commands:

```bash
cdk deploy
```

Once the stack is deployed, open the CloudWatch console and find the log group whose name starts with `MyStack-MyLogGroup`. Its
**Retention** column shows **1 week**.

You can also check it using the AWS CLI:

```bash
aws logs describe-log-groups \
    --log-group-name-prefix MyStack-MyLogGroup \
    --query "logGroups[].[logGroupName,retentionInDays]" \
    --output text
```

The second column of the output is the retention in days, which should be `7`.
