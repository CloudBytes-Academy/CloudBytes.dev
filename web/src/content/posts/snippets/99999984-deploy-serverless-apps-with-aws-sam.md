---
title: "Build & Deploy serverless apps on AWS with SAM CLI"
description: "Detailed step by step guide on how to use SAM CLI to build serverless apps."
pubDate: "2021-08-02"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "build-deploy-serverless-apps-on-aws-with-sam-cli"
tags:
    - "aws"
    - "python"
keywords:
    - "python"
    - "aws"
    - "cloudformation"
    - "lambda"
    - "sam"
    - "serverless"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

AWS changed the game in 2015 when [they launched AWS Lambda](https://aws.amazon.com/blogs/compute/aws-lambda-is-generally-available/) which
enabled developers to build applications without needing a server.

Since then, Lambda and Serverless in general has grown in leaps and bounds with launch of
[API Gateway](https://aws.amazon.com/api-gateway/), among many other services that allows developers to build full-fledged serverless apps.

> While CloudFormation (an IaaC tool) has existed for years, it is usually cumbersome to write CloudFormation templates with simplest ones
> going up to hundreds of lines of code. This had led to developers preferring third-party tools such as Terraform or Pulumi, but with AWS
> launching their **SAM CLI** that is changing fast.

Within AWS Ecosystem, there are a plethora of options available, the details of which we will cover in another lesson, but the two that we
will use for this lesson are

1. [AWS CLI](https://aws.amazon.com/cli/): This allows a developer to manage all of their AWS services using CLI
2. [AWS SAM-CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-reference.html#serverless-sam-cli):
   This is a separate CLI tool that covers a subset of AWS CLI but is also a wrapper on CloudFormation and in fact generate a CloudFormation
   template as part of its build process.

In this tutorial, we will use AWS CLI and SAM-CLI to build a simple Lambda application using Python 3.15 and deploy it to AWS.

The application of our choice is a Lambda function behind API Gateway that will return `Hello World` message when invoked.

![AWS Lambda API Gateway Hello world](/images/99999984-sam-getting-started-hello-world.png)

## Setting up the development environment

SAM CLI builds your Lambda function using the Python installed on your machine, so your local Python version must match the function's
runtime. We will use the `python3.15` runtime, so download and install Python 3.15 for your OS from the
[Python Website](https://www.python.org/downloads/).

<!-- prettier-ignore -->
> !!! tip "If you can't install Python 3.15, install Docker instead. SAM CLI can then build the function inside a container that already has the matching Python version, as shown in the Building the app section below."

You can refer to [this tutorial]({filename}99999987-how-to-check-python-version.md#2-how-to-install-python) if you need help in installing
python correctly.

Check your Python version to confirm. SAM CLI looks for `python3.15` on your `PATH`

```bash
python3.15 --version
```

On Windows, run `python --version` instead. Either way, you should see `Python 3.15.x`.

### Install AWS CLI

Installation method varies by OS. Steps below.

**On Windows** Download the [64-bit installer](https://awscli.amazonaws.com/AWSCLIV2.msi) and run to install.

**On Linux**, run

```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip" \
   && unzip awscliv2.zip
```

If you are on an ARM machine (`uname -m` prints `aarch64`), download `awscli-exe-linux-aarch64.zip` instead.

Then Install the AWS CLI by running the following command:

```bash
sudo ./aws/install
```

**On MacOS** Download the [MacOS PKG](https://awscli.amazonaws.com/AWSCLIV2.pkg) and run to install.

To check if the installation was successful, run a version check

```bash
aws --version
```

You need AWS CLI version 2.32.0 or later to sign in with `aws login` later in this tutorial.

### Install AWS SAM CLI

Again, installation varies by Operating System, choose from below as appropriate.

**On Windows** Download and run the [64-bit installer](https://github.com/aws/aws-sam-cli/releases/latest/download/AWS_SAM_CLI_64_PY3.msi).

**On Linux**, run the below

```bash
wget "https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-linux-x86_64.zip" \
   -O "awssam.zip" \
   && unzip awssam.zip -d sam \
   && sudo ./sam/install
```

On an ARM machine, download `aws-sam-cli-linux-arm64.zip` instead.

**On MacOS** Download the official installer package for your Mac: the
[Apple silicon (arm64) package](https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-macos-arm64.pkg) or the
[Intel (x86_64) package](https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-macos-x86_64.pkg). Open it and follow the
installer, choosing **Install for all users of this computer**.

Or install it from the terminal, e.g. on Apple silicon

```bash
sudo installer -pkg ./aws-sam-cli-macos-arm64.pkg -target /
```

<!-- prettier-ignore -->
> !!! note "AWS stopped maintaining its Homebrew installer for SAM CLI in September 2023, so use the official package above instead of Homebrew."

Verify the installation by running a version check

```bash
sam --version
```

You should see something like `SAM CLI, version 1.175.0`.

## Configuring AWS & AWS CLI

Both AWS CLI and SAM CLI need credentials to make requests to AWS on your behalf. Don't create an IAM user with long-term access keys for
this. AWS recommends short-term credentials that expire on their own, by signing in with one of the below

1. **`aws login`**, if you sign in to the AWS Management Console with an IAM user, the root user, or through federation
2. **`aws configure sso`**, if your organization gives you access through IAM Identity Center (an AWS access portal URL like
   `https://my-sso-portal.awsapps.com/start`)

For `aws login`, open a terminal window and run the below

```bash
aws login
```

If you haven't set a default region yet, AWS CLI asks for one first. Type `us-east-1` and press `Enter`. AWS CLI then opens the AWS sign-in
page in your browser. Sign in with your console credentials, and come back to the terminal once it's done.

The full steps, including those for `aws configure sso`, are in
[this AWS CLI guide]({filename}../aws-academy/12500000-aws-cli-intro.md#configuring-aws-cli-for-use).

Verify that AWS CLI can access your account

```bash
aws sts get-caller-identity
```

You should see your AWS account ID and the ARN of the identity you signed in with. SAM CLI uses the same credentials. If you used
`aws configure sso`, it created a named profile, so set `AWS_PROFILE` to that profile name (as shown in the guide above) or pass `--profile`
to the `sam` commands.

<!-- prettier-ignore -->
> !!! warning "The identity you sign in with needs permissions to create the resources in this tutorial: CloudFormation stacks, IAM roles, Lambda functions, API Gateway APIs and S3 buckets."

## Create a new app

Now run the below to create a new SAM App

```bash
sam init
```

This will prompt you to choose between Quick Start & Custom Template, choose 1 (AWS Quick Start Templates) and press Enter. Then choose 1 -
Hello World Example as the template.

When asked whether to use the most popular runtime and package type, answer `y`. This picks the `python3.15` runtime and the Zip package
type. Answer `N` to the X-Ray tracing, CloudWatch Application Insights, and JSON structured logging questions, as we don't need them here.
Finally, leave the name as default (sam-app).

<!-- prettier-ignore -->
```text
Which template source would you like to use?
        1 - AWS Quick Start Templates
        2 - Custom Template Location
Choice: 1

Choose an AWS Quick Start application template
        1 - Hello World Example
        2 - Data processing
        3 - Hello World Example with Powertools for AWS Lambda
        4 - Multi-step workflow
        5 - Scheduled task
        6 - Standalone function
        7 - Serverless API
        8 - Infrastructure event management
        9 - Lambda Response Streaming
        10 - GraphQLApi Hello World Example
        11 - Full Stack
        12 - Durable Functions
        13 - Lambda EFS example
        14 - Serverless Connector Hello World Example
        15 - Multi-step workflow with Connectors
        16 - Hello World Durable Function Example
        17 - DynamoDB Example
        18 - Machine Learning
Template: 1

Use the most popular runtime and package type? (python3.15 and zip) [y/N]: y

Would you like to enable X-Ray tracing on the function(s) in your application?  [y/N]: N

Would you like to enable monitoring using CloudWatch Application Insights?
For more info, please view https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/cloudwatch-application-insights.html [y/N]: N

Would you like to set Structured Logging in JSON format on your Lambda functions?  [y/N]: N

Project name [sam-app]: 

Cloning from https://github.com/aws/aws-sam-cli-app-templates (process may take a moment)

    -----------------------
    Generating application:
    -----------------------
    Name: sam-app
    Runtime: python3.15
    Architectures: x86_64
    Dependency Manager: pip
    Application Template: hello-world
    Output Directory: .
    Configuration file: sam-app/samconfig.toml
    
    Next steps can be found in the README file at sam-app/README.md
```

The list of templates changes as AWS adds new ones, so yours may look slightly different.

## Understanding the project structure

Go to the `sam-app` directory

```bash
cd sam-app
```

You should see the following files

```bash
.
├── README.md
├── __init__.py
├── events
│   └── event.json
├── hello_world
│   ├── __init__.py
│   ├── app.py
│   └── requirements.txt
├── samconfig.toml
├── template.yaml
└── tests
    ├── __init__.py
    ├── integration
    │   ├── __init__.py
    │   └── test_api_gateway.py
    ├── requirements.txt
    └── unit
        ├── __init__.py
        └── test_handler.py
```

The key files to look at are

1. `event.json`: Invocation events that can be used to invoke the Lambda function
2. `hello_world/app.py`: Contains the code for the Lambda function
3. `template.yaml`: The SAM's template that declare the AWS resources that will be used for this app
4. `samconfig.toml`: The SAM CLI configuration file that stores the default arguments for commands such as `sam build` and `sam deploy`

## Building the app

With SAM CLI, building the app is easy, just run

```bash
sam build
```

You should get a `Build Succeeded` message along with a few other debug messages, if the build completed successfully. You can see the built
lambda function in `.aws-sam` folder which will contain the dependencies and the app.py application.

If SAM CLI can't find Python 3.15 on your machine, the build fails with an error similar to the below

```text
Build Failed
Error: PythonPipBuilder:Validation - Binary validation failed for python, searched for python in following locations  : ['/usr/bin/python3'] which did not satisfy constraints for runtime: python3.15. Do you have python for runtime: python3.15 on your PATH?
```

Either install Python 3.15 as shown above, or build inside a container (this needs Docker)

```bash
sam build --use-container
```

## Deploy the app

Now to deploy the app run

```bash
sam deploy --guided
```

SAM CLI first reads the `samconfig.toml` that `sam init` created, then asks you a few questions. Choose as per below

<!-- prettier-ignore -->
```text
Configuring SAM deploy
======================

        Looking for config file [samconfig.toml] :  Found
        Reading default arguments  :  Success

        Setting default arguments for 'sam deploy'
        =========================================
        Stack Name [sam-app]: 
        AWS Region [us-east-1]: 
        #Shows you resources changes to be deployed and require a 'Y' to initiate deploy
        Confirm changes before deploy [Y/n]: y
        #SAM needs permission to be able to create roles to connect to the resources in your template
        Allow SAM CLI IAM role creation [Y/n]: y
        #Preserves the state of previously provisioned resources when an operation fails
        Disable rollback [y/N]: n
        HelloWorldFunction has no authentication. Is this okay? [y/N]: y
        Save arguments to configuration file [Y/n]: y
        SAM configuration file [samconfig.toml]: 
        SAM configuration environment [default]: 
```

The `has no authentication` question is a reminder that anyone with the URL can call your API. Answer `y` for this tutorial.

SAM CLI then needs an S3 bucket to upload your code to. The first time you deploy in a region, it creates a CloudFormation stack called
`aws-sam-cli-managed-default` that contains this bucket, and prints `Creating the required resources...`. Later deployments reuse the same
bucket.

SAM CLI will print out a lot of debug information, including the changes it is about to make, but you should get a prompt asking for
confirmation

```text
Deploy this changeset? [y/N]: y
```

Finally your app is deployed. You should see a final output similar to the below

```text
CloudFormation outputs from deployed stack
-------------------------------------------------------------------------------------------------
Outputs
-------------------------------------------------------------------------------------------------
Key                 HelloWorldFunctionIamRole
Description         Implicit IAM Role created for Hello World function
Value               arn:aws:iam::123456789012:role/sam-app-HelloWorldFunctionRole-ykJ3zVcvzsu6

Key                 HelloWorldApi
Description         API Gateway endpoint URL for Prod stage for Hello World function
Value               https://h6vka0upz4.execute-api.us-east-1.amazonaws.com/Prod/hello/

Key                 HelloWorldFunction
Description         Hello World Lambda Function ARN
Value               arn:aws:lambda:us-east-1:123456789012:function:sam-app-HelloWorldFunction-BPPV7ZleZiU0
-------------------------------------------------------------------------------------------------

Successfully created/updated stack - sam-app in us-east-1
```

## Test the app

In the output above, note the URL in the format `https://<api-id>.execute-api.us-east-1.amazonaws.com/Prod/hello/ `, you should have got a
similar URL, copy that and run the below

```bash
curl https://<api-id>.execute-api.us-east-1.amazonaws.com/Prod/hello/
```

This should produce the output

<!-- prettier-ignore -->
```json
{"message": "hello world"}
```

Congratulations, you just deployed your Serverless app using SAM-CLI. Go to AWS Console and navigate to Lambda and see the app
configuration.

## Delete the App

Once you are done, delete the app by running the below from the `sam-app` directory

```bash
sam delete
```

`sam delete` reads the stack name from `samconfig.toml` and asks you to confirm twice: once for the stack, and once for the app's files in
the S3 bucket. Answer `y` to both

```text
        Are you sure you want to delete the stack sam-app in the region us-east-1 ? [y/N]: y
        Are you sure you want to delete the folder sam-app in S3 which contains the artifacts? [y/N]: y
        - Deleting S3 object with key sam-app/59bf4ed179b99580a237f6189565cdbf
        - Deleting S3 object with key sam-app/e0d530732c0d4467811224eb3b6fa26a.template
        - Deleting Cloudformation stack sam-app

Deleted successfully
```

Lambda creates the function's CloudWatch log group the first time the function runs, outside the stack, so `sam delete` leaves it behind. If
you called the API, find the log group and delete it

```bash
aws logs describe-log-groups --log-group-name-prefix /aws/lambda/sam-app
aws logs delete-log-group --log-group-name /aws/lambda/sam-app-HelloWorldFunction-<suffix>
```

Replace `<suffix>` with the value from the first command's output.

## Confirm deletion

Check that the stack is gone

```bash
aws cloudformation describe-stacks --stack-name sam-app
```

This should fail with an error similar to `Stack with id sam-app does not exist`.

Stack is basically a cloudformation term for a combination of resources that you've created together. List the stacks you still have

```bash
aws cloudformation list-stacks --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE --query "StackSummaries[].StackName"
```

Besides any stacks you created yourself, you should see `aws-sam-cli-managed-default`. For this tutorial, it is the only stack the tools
created for you: SAM CLI created it on your first deployment, and AWS CLI doesn't create any. `sam delete` leaves it in place because every
SAM app you deploy to this region uses its S3 bucket, so keep it if you plan to use SAM again. The bucket keeps previous versions of the
files in it, so the artifacts `sam delete` removed are still stored as previous versions until you empty the bucket.
