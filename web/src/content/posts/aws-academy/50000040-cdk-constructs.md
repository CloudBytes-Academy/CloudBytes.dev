---
title: "Understanding Constructs in the AWS CDK"
description: "Dive deep into the fundamental building blocks of the AWS Cloud Development Kit: Constructs"
pubDate: "2023-10-22"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "understanding-constructs-in-the-aws-cdk"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "aws"
    - "bootstrap"
    - "cdk"
    - "python"
    - "constructs"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 40
---

Constructs are fundamental building blocks of the AWS Cloud Development Kit. They represent cloud components in the form of programmable
classes. When AWS CDK apps are synthesized, these Constructs are translated into CloudFormation templates which AWS can then deploy.

## What are Constructs?

Constructs are essentially classes that can be reused to create cloud resources. The stack that you define in your CDK app is a collection
of initialised Constructs.

In previous posts, [we created a new CDK App]({filename}50000020-cdk-new-app.md) which used the `Bucket` Construct to create an S3 bucket.

```python
from aws_cdk import (
    Stack,
    aws_s3 as s3,
    RemovalPolicy,
)

from constructs import Construct

class CdkAppStack(Stack):

    BUCKET_ID = "MyFirstBucket"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # Create an S3 bucket
        s3.Bucket(self, id=self.BUCKET_ID) # This is a Construct
```

## What are the different types of Constructs?

![Types of constructs](/images/50000040-01-cdk-constructs-types.png)

As shown in the diagram above, there are three types of Constructs:

1. **L1 Constructs: CFN Resources**: These are low-level constructs that map directly to CloudFormation resources . Each L1 Construct
   represents one CloudFormation resource type, such as an S3 Bucket or an EC2 Instance. These L1 Constucts are the foundation of all other
   Constructs and are automatically generated from the
   [CloudFormation Resource Specification](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/cfn-resource-specification.html).

Example:

```python
from aws_cdk.aws_s3 import CfnBucket
bucket = CfnBucket(self, "MyBucket", bucket_name="my-bucket-name")
```

2. **L2 Constructs: Curated Constructs**: These are higher-level abstractions that provide sensible defaults and ease-of-use. They
   encapsulate multiple L1 or L2 Constructs, providing additional functionality and a more intuitive interface. The difference between L1
   and L2 Constructs is that L2 Constructs are created by AWS CDK developers and usually have certain defaults set. For example, the
   `Bucket` Construct is an L2 Construct that encapsulates the `CfnBucket` L1 Construct. The `Bucket` Construct automatically computes the
   `bucket_name` based on app name and bucket ID.

Example:

```python
from aws_cdk.aws_s3 import Bucket
bucket = Bucket(self, "MyBucket")
```

3. **L3 Constructs: Patterns**: These are the highest-level abstractions. A pattern combines several L2 Constructs into a complete, common
   architecture, so you can create many related resources with a few lines of code. The core AWS CDK library (`aws-cdk-lib`) ships a number
   of these, for example in the `aws_ecs_patterns` and `aws_route53_patterns` modules, and `LambdaRestApi` in the `aws_apigateway` module.

Example:

```python
from aws_cdk import aws_ecs as ecs, aws_ecs_patterns as ecs_patterns

# 👇🏽 Creates a VPC, an ECS cluster, a Fargate service and an Application Load Balancer
service = ecs_patterns.ApplicationLoadBalancedFargateService(
    self,
    "MyService",
    task_image_options=ecs_patterns.ApplicationLoadBalancedTaskImageOptions(
        image=ecs.ContainerImage.from_registry("amazon/amazon-ecs-sample"),
    ),
)
```

Beyond the patterns in `aws-cdk-lib`, AWS and the community publish many more L3 constructs as separate libraries, such as
[AWS Solutions Constructs](https://docs.aws.amazon.com/solutions/latest/constructs/welcome.html). Those need to be installed separately, and
you can find them on the [Construct Hub](https://constructs.dev).

## Creating your own Constructs

You can create your own Constructs by extending the `Construct` class.

Let's create a custom Construct that creates an S3 bucket with a lifecycle policy that deletes objects after 30 days. Create a new file
called `cdk_app/custom_bucket.py` and add the following code to it:

```python
# filename: cdk_app/custom_bucket.py

from aws_cdk import (
    aws_s3 as s3,
    Duration,
    RemovalPolicy,
)

from constructs import Construct

class CustomBucket(Construct):

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # Create an S3 bucket
        bucket = s3.Bucket(self, id="MyBucket", removal_policy=RemovalPolicy.DESTROY)

        # Add lifecycle policy to delete objects after 30 days
        bucket.add_lifecycle_rule(expiration=Duration.days(30))
```

Now, we can import this custom Construct in our stack file `cdk_app/cdk_app_stack.py` and use it as follows:

```python
# filename: cdk_app/cdk_app_stack.py

from aws_cdk import Stack

from constructs import Construct

from cdk_app.custom_bucket import CustomBucket  # 👈🏽 Import the custom Construct

class CdkAppStack(Stack):

    BUCKET_ID = "MyFirstBucket"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # Create an S3 bucket using the custom Construct
        CustomBucket(self, self.BUCKET_ID)
```

You can deploy this app by running `cdk deploy`. When you destroy the stack by running `cdk destroy`.
