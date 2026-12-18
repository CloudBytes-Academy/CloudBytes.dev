---
title: "Running Lambda Functions in a VPC with AWS CDK in Python"
description: "Running Lambda Functions in a VPC with AWS CDK in Python"
pubDate: "2025-03-24"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "running-lambda-functions-in-a-vpc-with-aws-cdk-in-python"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "lambda"
    - "cdk"
    - "vpc"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 2080
---

We have created several lambda functions that are running in AWS owned default VPC. However, this means if you need to access any resources
in your AWS account, the access is over the internet.

Hence, in several scenarios, you may need to run your lambda functions in a VPC, e.g.:

1. **Access to private resources such as EC2, RDS, etc**: If your Lambda function needs to access private resources inside a VPC (such as an
   RDS database that is not publicly accessible, an ElastiCache cluster, or an EC2 instance), you must place it inside the same VPC.
2. **Connecting to internal APIs or services**: If you have private APIs or services hosted inside the VPC, your Lambda function needs to be
   in the same VPC to call them.
3. **Using VPC Interface Endpoints (AWS PrivateLink)**: If your Lambda function needs to interact with AWS services like S3, DynamoDB, or
   SQS using VPC interface endpoints (AWS PrivateLink) for enhanced security (instead of going over the public internet).

This article will show you how to create a lambda function that is running in a VPC using AWS CDK in Python.

## Prerequisites

1. Ensure that you have [AWS CDK and SAM CLI installed]({filename}00000100-cdk-installing-cdk-sam-cli.md).
2. If needed [create a new CDK application]({filename}50000020-cdk-new-app.md).
3. We need a VPC with private subnet. You can follow this [article]({filename}50003000-cdk-vpc-3-tier.md) to create a VPC with private
   subnet.
4. Install [Docker](https://docs.docker.com/get-started/get-docker/) and keep it running. `PythonFunction` installs the function's
   dependencies inside a Docker container when you run `cdk synth` or `cdk deploy`.
5. Install the `aws-cdk.aws-lambda-python-alpha` module. It is still an alpha module, so its version must match the version of `aws-cdk-lib`
   used by your CDK app, with an `a0` suffix. Check the `aws-cdk-lib` version using `pip show aws-cdk-lib`. E.g. if it shows
   `Version: 2.279.0`, pin `aws-cdk-lib` to that version in the `requirements.txt` file in the root of the CDK app, add
   `aws-cdk.aws-lambda-python-alpha==2.279.0a0`, and install them using `pip install -r requirements.txt`:

```text
# filename: requirements.txt
aws-cdk-lib==2.279.0
constructs>=10.5.0,<11.0.0
aws-cdk.aws-lambda-python-alpha==2.279.0a0
```

## Creating a Lambda function in a VPC

Before we create a Lambda function, we need appropriate VPC and subnets. If you need to create a VPC, you can follow this
[article]({filename}50003000-cdk-vpc-3-tier.md) to create a VPC with private subnet.

We will create the lambda function in the private subnet of the VPC. If you don't have the function code yet, create a simple handler in the
`cdk_app/fn/index.py` file:

```python
# filename: cdk_app/fn/index.py

def handler(event, context):
    return {"statusCode": 200, "body": "Hello from a VPC!"}
```

The following code creates a Lambda function in a VPC.

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    Stack,
    aws_ec2 as ec2,
    aws_lambda_python_alpha as python_lambda,
    aws_lambda as lambda_,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # 👇🏽 Enter the appropriate values
        subnet_id = "subnet-00000000000000000"
        vpc_id = "vpc-00000000000000000"


        vpc = ec2.Vpc.from_lookup(
            self,
            "VPC",
            vpc_id=vpc_id,
        )

        # Get the specific subnet by its ID
        private_subnet = ec2.Subnet.from_subnet_id(self, "PrivateSubnet", subnet_id)

        # Define the Lambda function within the specific subnet
        my_vpc_lambda = python_lambda.PythonFunction(
            self,
            "MyVpcLambdaFunction",
            entry="cdk_app/fn",
            runtime=lambda_.Runtime.PYTHON_3_12,
            index="index.py",
            handler="handler",
            vpc=vpc,
            vpc_subnets=ec2.SubnetSelection(subnets=[private_subnet]),
        )

```

### Explanation

- **VPC**: We are using the `from_lookup` method to get the VPC by its ID. This allows us to reference an existing VPC in your AWS account.
  CDK looks up the VPC in your AWS account when you run `cdk synth`, so the stack needs an explicit environment, as shown in the next
  section.
- **Subnet**: We are using the `from_subnet_id` method to get the subnet by its ID. This allows us to reference an existing subnet in your
  AWS account.
- **Lambda Function**: We are using the `PythonFunction` construct to create a Lambda function. The `vpc` parameter specifies the VPC in
  which the Lambda function will run, and the `vpc_subnets` parameter specifies the subnets in which the Lambda function will run.
- **Entry**: The `entry` parameter specifies the directory where the Lambda function code is located. In this case, it is in the
  `cdk_app/fn` directory.
- **Runtime**: The `runtime` parameter specifies the runtime environment for the Lambda function. In this case, it is Python 3.12.
- **Index**: The `index` parameter specifies the name of the file that contains the Lambda function code. In this case, it is `index.py`.
- **Handler**: The `handler` parameter specifies the name of the function that will be called when the Lambda function is invoked. In this
  case, it is `handler`.

## Set the stack environment

`Vpc.from_lookup` needs to know which AWS account and region to search for the VPC. If the stack does not have an `env`, `cdk synth` fails
with an error like:

```text
Cannot retrieve value from context provider vpc-provider since account/region are not specified at the stack level.
```

So, set the `env` of the stack in the `app.py` file to the account and region where your VPC exists:

```python
# filename: app.py
import aws_cdk as cdk

from cdk_app.my_stack import MyStack

app = cdk.App()
my_stack = MyStack(
    app,
    "MyStack",
    # 👇🏽 Enter the account and region where the VPC exists
    env=cdk.Environment(account="123456789012", region="us-east-1"),
)

app.synth()
```

You can read more about environments in [using multiple environments with CDK]({filename}50000100-cdk-using-different-profiles.md).

CDK saves the result of the lookup in the `cdk.context.json` file, so later runs of `cdk synth` don't need to query your account again.

## Deploy the stack

You can deploy the stack using the following command:

```bash
cdk deploy
```

This will create a Lambda function in the specified VPC and subnet. You can check the AWS Management Console to verify that the lambda
function is created correctly and is running in the specified VPC and subnet in the VPC section of Configuration.

![Lambda in VPC](/images/50002080-01-cdk-lambda-in-vpc.png)
