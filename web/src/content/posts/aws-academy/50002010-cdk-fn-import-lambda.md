---
title: "How to import an existing lambda function using AWS CDK in Python"
description: "A guide to importing an existing lambda function using AWS CDK in Python, and what CDK can and cannot do with it"
pubDate: "2023-11-05"
updatedDate: "2026-12-18"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "how-to-import-an-existing-lambda-function-using-aws-cdk-in-python"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "lambda"
    - "cdk"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 2010
---

We learnt [how to create a new lambda function using AWS CDK in Python]({filename}50002000-cdk-fn-create-lambda.md) in the previous post.

But in a lot of cases, you might already have a lambda function that was created elsewhere, e.g. in the AWS Console or by another CDK app,
and you want to use it in your CDK app. In this post, we will see how to import it.

Importing a function only gives your CDK app a reference to it. CDK does not manage the function, so you can't change its code or
configuration (runtime, memory, timeout, environment variables or execution role) from your CDK app. What you can do is connect it to the
resources your CDK app does manage, e.g. grant its execution role access to an S3 bucket, or add an SQS queue as an event source.

There are three ways to import an existing lambda function, can use:

1. `from_function_arn`: This relies on the ARN of the lambda function.
2. `from_function_name`: You can also import the lambda function using its name.
3. `from_function_attributes`: This is typically used to import a lambda function that was created in a different AWS account or a different
   region.

## Import an existing lambda function using its ARN

To import an existing lambda function using its ARN, you can use the `from_function_arn` method of the `Function` construct. Let's see how
to do that.

```python
# filename: cdk_app/lambda_stack.py

from aws_cdk import (
    Stack,
    aws_lambda as _lambda,
)

from constructs import Construct


class LambdaStack(Stack):

    FN_ARN = "arn:aws:lambda:us-east-1:123456789012:function:my-lambda"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        my_lambda = _lambda.Function.from_function_arn(
            self,
            id="MyLambda",
            function_arn=self.FN_ARN,
        )
```

The `from_function_arn` method takes only three parameters:

1. `scope`: The scope of the construct. In this case, it is the `LambdaStack` class.
2. `id`: The ID that will be used within CDK/CloudFormation. In this case, we set it to `MyLambda` but it could be anything.
3. `function_arn`: The ARN of the lambda function that you want to import.

## Import an existing lambda function using its name

To import an existing lambda function using its name, you can use the `from_function_name` method of the `Function` construct. Let's see how
to do that.

```python
# filename: cdk_app/lambda_stack.py

from aws_cdk import (
    Stack,
    aws_lambda as _lambda,
)

from constructs import Construct


class LambdaStack(Stack):

    FN_NAME = "my-lambda"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        my_lambda = _lambda.Function.from_function_name(
            self,
            id="MyLambda",
            function_name=self.FN_NAME,
        )
```

The `from_function_name` method takes only three parameters:

1. `scope`: The scope of the construct. In this case, it is the `LambdaStack` class.
2. `id`: The ID that will be used within CDK/CloudFormation. In this case, we set it to `MyLambda` but it could be anything.
3. `function_name`: The name of the lambda function that you want to import.

## Import an existing lambda function using its attributes

This is used when you need to tell CDK more about the function than just its ARN. E.g. if you want to grant the function permissions in your
CDK app, CDK needs to know which execution role the function uses, and `from_function_arn` doesn't give it one.

To import an existing lambda function using its attributes, you can use the `from_function_attributes` method of the `Function` construct.
Let's see how to do that.

```python
# filename: cdk_app/lambda_stack.py

from aws_cdk import (
    Stack,
    aws_lambda as _lambda,
    aws_iam as iam,
)

from constructs import Construct


class LambdaStack(Stack):
    FN_ARN = "arn:aws:lambda:us-east-1:123456789012:function:my-lambda"
    ROLE_ARN = "arn:aws:iam::123456789012:role/my-lambda-role"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        my_role = iam.Role.from_role_arn(
            self,
            id="MyRole",
            role_arn=self.ROLE_ARN,
        )

        my_lambda = _lambda.Function.from_function_attributes(
            self,
            id="MyLambda",
            function_arn=self.FN_ARN,
            role=my_role,
        )
```

In the above we provided the `role` parameter to the `from_function_attributes` method. To do that, we first imported the role using the
`Role.from_role_arn` method.

The `role` parameter doesn't change the function's execution role. It tells CDK which role is already attached to the function, so that CDK
can add permissions to that role when you grant the function access to something. `ROLE_ARN` must therefore be the ARN of the role the
function already uses. You can find it with:

```bash
aws lambda get-function-configuration --function-name my-lambda --query Role --output text
```

## Grant permissions to an imported lambda function

Let's use the role to give the imported function read access to a new S3 bucket.

```python
# filename: cdk_app/lambda_stack.py

from aws_cdk import (
    Stack,
    RemovalPolicy,
    aws_lambda as _lambda,
    aws_iam as iam,
    aws_s3 as s3,
)

from constructs import Construct


class LambdaStack(Stack):
    FN_ARN = "arn:aws:lambda:us-east-1:123456789012:function:my-lambda"
    ROLE_ARN = "arn:aws:iam::123456789012:role/my-lambda-role"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        my_role = iam.Role.from_role_arn(
            self,
            id="MyRole",
            role_arn=self.ROLE_ARN,
        )

        my_lambda = _lambda.Function.from_function_attributes(
            self,
            id="MyLambda",
            function_arn=self.FN_ARN,
            role=my_role,
        )

        my_bucket = s3.Bucket(self, id="MyBucket", removal_policy=RemovalPolicy.DESTROY)

        # 👇🏽 Adds a policy to the function's existing execution role
        my_bucket.grant_read(my_lambda)
```

When you deploy this stack, CDK creates the bucket and an IAM policy that allows `s3:GetObject*`, `s3:GetBucket*` and `s3:List*` on it, and
attaches that policy to the function's existing execution role. It also adds the same permissions for the role to the bucket's bucket
policy. The function itself is not modified: its code, configuration and execution role stay exactly as they were. When you run
`cdk destroy`, CDK removes the policy and the bucket, but not the function or its role, because the stack never owned them.

<!-- prettier-ignore -->
!!! note
    If you import the function with `from_function_arn` or `from_function_name` instead, CDK doesn't know its role, and `grant_read` fails during `cdk synth` with `Cannot get policy fragment of LambdaStack/MyLambda, resource imported without a role`. Use `from_function_attributes` with `role` whenever you want to grant an imported function permissions.
