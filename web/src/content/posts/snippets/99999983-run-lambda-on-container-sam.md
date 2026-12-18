---
title: "Run AWS Lambda using custom docker container"
description: "Learn how to use a custom docker container to run Lambda functions on AWS."
pubDate: "2021-08-08"
updatedDate: "2026-12-18"
category: "Snippets"
categorySlug: "snippets"
slug: "run-aws-lambda-using-custom-docker-container"
tags:
    - "aws"
    - "python"
keywords:
    - "python"
    - "aws"
    - "cloudformation"
    - "lambda"
    - "serverless"
    - "docker"
    - "container"
    - "sam"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

In this guide, we'll use AWS SAM CLI to build a Lambda function that runs inside a Docker container image, test it locally, deploy it to
AWS, and then delete it.

If you prefer AWS CDK, see
[How to create a Lambda function in a ECR Docker image using AWS CDK in Python]({filename}../aws-academy/50002040-cdk-fn-lambda-aws-docker.md)
instead.

## Why run Lambda in Docker?

For a very simple reason, Lambda runtimes are standardised environments where you can only use what they provide and they do not provide a
lot. E.g. if your application required any binary to be installed you couldn't do that on Lambda.

But in 2020 re:Invent, AWS launched
[Container Image Support for Lambda](https://aws.amazon.com/blogs/aws/new-for-aws-lambda-container-image-support/) for container images up
to 10 GB in size. While this may not be important for "one-off functions", for many use cases such as machine learning models etc, the
development workflow typically includes Docker and that is where it gets tricky deploying them to AWS Lambda.

## Setting up the development environment

You need Docker, AWS CLI and AWS SAM CLI installed on your system for this guide. Follow the steps below.

**Step 1**: Install Docker and AWS CLI for your OS by following [this guide]({filename}../aws-academy/00000000-setting-up-dev-env.md). You
can skip the VSCode and AWS CDK steps in it.

**Step 2**: [Configure AWS CLI]({filename}../aws-academy/12500000-aws-cli-intro.md#configuring-aws-cli-for-use)

**Step 3**: [Install AWS SAM CLI]({filename}../aws-academy/00000100-cdk-installing-cdk-sam-cli.md#prerequisites)

You don't need Python 3.13 installed on your machine. SAM builds and runs the function inside the Docker image, which already has it.

## Create a new app

Run the below in your terminal to create a new SAM application that uses the AWS provided Python 3.13 base image

```bash
sam init --package-type Image --base-image amazon/python3.13-base
```

This will start the interactive session to create your app. Choose the options as per below (blank means press Enter to accept the default)

```text
Which template source would you like to use?
        1 - AWS Quick Start Templates
        2 - Custom Template Location
Choice: 1

Choose an AWS Quick Start application template
        1 - Hello World Example
        2 - Machine Learning
Template: 1

Based on your selections, the only dependency manager available is pip.
We will proceed copying the template using pip.

Would you like to enable X-Ray tracing on the function(s) in your application?  [y/N]:

Would you like to enable monitoring using CloudWatch Application Insights?
For more info, please view https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/cloudwatch-application-insights.html [y/N]:

Would you like to set Structured Logging in JSON format on your Lambda functions?  [y/N]:

Project name [sam-app]: selenium

Cloning from https://github.com/aws/aws-sam-cli-app-templates (process may take a moment)

    -----------------------
    Generating application:
    -----------------------
    Name: selenium
    Base Image: amazon/python3.13-base
    Architectures: x86_64
    Dependency Manager: pip
    Output Directory: .
    Configuration file: selenium/samconfig.toml

    Next steps can be found in the README file at selenium/README.md
```

You can choose any project name you like. We use `selenium` in the rest of this guide.

### Understanding the SAM generated application template

First, go to the `selenium` directory.

```bash
cd selenium
```

You should see the following files

```text
.
├── README.md
├── __init__.py
├── events
│   └── event.json
├── hello_world
│   ├── Dockerfile
│   ├── __init__.py
│   ├── app.py
│   └── requirements.txt
├── samconfig.toml
├── template.yaml
└── tests
    ├── __init__.py
    └── unit
        ├── __init__.py
        └── test_handler.py
```

Compared to a standard Lambda function that is deployed as a `.zip` file, this has an additional file, the `Dockerfile` that contains the
instructions to build the container image where the Lambda function will be executed.

```Dockerfile
# filename: selenium/hello_world/Dockerfile

FROM public.ecr.aws/lambda/python:3.13

COPY app.py requirements.txt ./

RUN python3.13 -m pip install -r requirements.txt -t .

# Command can be overwritten by providing a different command in the template directly.
CMD ["app.lambda_handler"]
```

The first thing you notice is, this image is building on top of an image from
[AWS's public container registry](https://gallery.ecr.aws/lambda/python).

<!-- prettier-ignore -->
!!! tip
    You can also use non-AWS images such as those based on Alpine or Debian. However, the container image must then include a runtime interface client, e.g. awslambdaric for Python, that talks to the Lambda Runtime API. AWS base images already include it, so if you use a non-AWS image, you will need to add it yourself otherwise your app will not work.

You can read more about runtime interface clients in the
[AWS documentation](https://docs.aws.amazon.com/lambda/latest/dg/images-create.html), and see
[this guide]({filename}../aws-academy/50002050-cdk-fn-lambda-custom-docker.md) for an example that adds
[awslambdaric](https://pypi.org/project/awslambdaric/) to an Ubuntu image.

And the final line sets the handler to the `lambda_handler()` function that is defined in `selenium/hello_world/app.py`.

## Build the project

To build the app, run the following

```bash
sam build
```

SAM builds the image with Docker, so Docker needs to be running. You should see the Docker build steps followed by

```text
Successfully built d076b1d53794
Successfully tagged helloworldfunction:python3.13-v1


Build Succeeded

Built Artifacts  : .aws-sam/build
Built Template   : .aws-sam/build/template.yaml

Commands you can use next
=========================
[*] Validate SAM template: sam validate
[*] Invoke Function: sam local invoke
[*] Test Function in the Cloud: sam sync --stack-name {{stack-name}} --watch
[*] Deploy: sam deploy --guided
```

### Test the build

To test if your application is working correctly, run

```bash
sam local invoke
```

You should see the following output:

```text
Invoking Container created from helloworldfunction:python3.13-v1
Local image was not found.
Removing rapid images for repo helloworldfunction
Building image.................
Using local image: helloworldfunction:rapid-x86_64.

SAM_CONTAINER_ID: b9fdf3c1a10d4d067cee31a1ab019ab65969de479f5b38ec7c03ab8a597e46b7
START RequestId: 96348b6d-180a-4fca-80f1-611d6eb7732f Version: $LATEST
END RequestId: 96348b6d-180a-4fca-80f1-611d6eb7732f
REPORT RequestId: 96348b6d-180a-4fca-80f1-611d6eb7732f  Init Duration: 0.10 ms  Duration: 67.96 ms  Billed Duration: 68 ms  Memory Size: 128 MB Max Memory Used: 128 MB
{"statusCode": 200, "body": "{\"message\": \"hello world\"}"}
[ERROR] [1797531585213] LAMBDA_RUNTIME Failed to get next invocation. No Response from endpoint
```

The line starting with `{"statusCode": 200` is the response from the function. SAM stops the container as soon as the function returns, so
the `[ERROR] ... Failed to get next invocation` line at the end only means the runtime inside the container couldn't ask for another event.
You can ignore it.

## Deploy the project

Now there are a few more steps that need to be performed, but in our case, SAM CLI will do them in one go.

These steps are (again, we don't need to do them if using SAM CLI)

1. Create an ECR repository to store the image.
2. Tag the Docker image so that it can be pushed to the repository.
3. Log in from Docker CLI to the ECR repository.
4. Push the image to the ECR repository.

All we need to do now is

```bash
sam deploy --guided
```

This will start an interactive deployment session. Choose the options as below (blank means press Enter to accept the default)

```text
Configuring SAM deploy
======================

        Looking for config file [samconfig.toml] :  Found
        Reading default arguments  :  Success

        Setting default arguments for 'sam deploy'
        =========================================
        Stack Name [selenium]:
        AWS Region [us-east-1]:
        #Shows you resources changes to be deployed and require a 'Y' to initiate deploy
        Confirm changes before deploy [Y/n]:
        #SAM needs permission to be able to create roles to connect to the resources in your template
        Allow SAM CLI IAM role creation [Y/n]:
        #Preserves the state of previously provisioned resources when an operation fails
        Disable rollback [y/N]:
        HelloWorldFunction has no authentication. Is this okay? [y/N]: y
        Save arguments to configuration file [Y/n]:
        SAM configuration file [samconfig.toml]:
        SAM configuration environment [default]:

        Looking for resources needed for deployment:
        Creating the required resources...
        Successfully created!

        Managed S3 bucket: aws-sam-cli-managed-default-samclisourcebucket-abcdefghijkl
        Auto resolution of buckets can be turned off by setting resolve_s3=False
        To use a specific S3 bucket, set --s3-bucket=<bucket_name>
        Above settings can be stored in samconfig.toml

        Saved arguments to config file
        Running 'sam deploy' for future deployments will use the parameters saved above.
        The above parameters can be changed by modifying samconfig.toml
```

The first time you deploy in a region, SAM creates a stack called `aws-sam-cli-managed-default` with an S3 bucket that it uses to upload
your template. You don't get asked about the ECR repository, because the `samconfig.toml` file that `sam init` created sets
`resolve_image_repos = true`, so SAM creates the repository for you.

SAM then pushes the image and shows you the changes it will make. Type `y` to deploy them:

```text
Previewing CloudFormation changeset before deployment
======================================================
Deploy this changeset? [y/N]: y
```

When the deployment finishes, you should see `Successfully created/updated stack - selenium in us-east-1`. Just above it, under
**CloudFormation outputs from deployed stack**, find the `HelloWorldApi` key. Its value is the URL of your API:

```text
Key                 HelloWorldApi
Description         API Gateway endpoint URL for Prod stage for Hello World function
Value               https://8wep6mixj4.execute-api.us-east-1.amazonaws.com/Prod/hello/
```

## Test the deployed app

Send a GET request to the API using the below command. Replace `<API URL>` with the `HelloWorldApi` value from the output above.

```bash
curl -X GET <API URL>
```

In response, you should see:

<!-- prettier-ignore -->
```json
{"message": "hello world"}
```

If you get `{"message":"Forbidden"}` instead, the API was created only a few seconds ago. Wait a minute and try again.

## Clean up and delete the app

To delete the app, run the following

```bash
sam delete
```

You will be asked for the below confirmations:

```text
        Are you sure you want to delete the stack selenium in the region us-east-1 ? [y/N]: y
        Found ECR Companion Stack selenium-8e00596a-CompanionStack
        Do you want to delete the ECR companion stack selenium-8e00596a-CompanionStack in the region us-east-1 ? [y/N]: y
        ECR repository selenium8e00596a/helloworldfunction19d43fc4repo may not be empty. Do you want to delete the repository and all the images in it ? [y/N]: y
        - Deleting ECR repository selenium8e00596a/helloworldfunction19d43fc4repo
        - Deleting ECR Companion Stack selenium-8e00596a-CompanionStack
        - Deleting Cloudformation stack selenium

Warning: Cannot resolve s3 bucket information from command options , local config file or cloudformation template. Please use --s3-bucket next time and delete s3 files manually if required.

Deleted successfully
```

Your app is deleted, but `sam delete` leaves two things behind:

1. The templates that SAM uploaded to its managed S3 bucket, which is what the warning is about. There are two: one under `selenium/` for
   your app and one at the top of the bucket for the ECR companion stack. The bucket has versioning turned on, so list the object versions,
   using the bucket name shown as **Managed S3 bucket** during the deploy:

    ```bash
    aws s3api list-object-versions --bucket <bucket-name> --query 'Versions[].[Key,VersionId]' --output text
    ```

    Then delete each of your app's templates by its key and version ID:

    ```bash
    aws s3api delete-object --bucket <bucket-name> --key <key> --version-id <version-id>
    ```

2. The CloudWatch log group of the function, `/aws/lambda/selenium-HelloWorldFunction-<random-suffix>`. You can delete it from the
   CloudWatch console or with `aws logs delete-log-group --log-group-name <log-group-name>`.

The `aws-sam-cli-managed-default` stack is shared by all your SAM apps in the region, so leave it in place if you plan to deploy again.
