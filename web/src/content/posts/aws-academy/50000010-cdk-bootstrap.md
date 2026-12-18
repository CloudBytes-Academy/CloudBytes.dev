---
title: "CDK Bootstrap: Setting up your AWS account for CDK"
description: "This article explains what is CDK Bootstrap and how to setup your AWS account for use with CDK"
pubDate: "2023-10-22"
updatedDate: "2026-12-18"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "cdk-bootstrap-setting-up-your-aws-account-for-cdk"
tags:
    - "aws"
    - "cdk"
keywords:
    - "aws"
    - "bootstrap"
    - "cdk"
    - "python"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 10
---

Before you can start using CDK, you need to configure your AWS account for use with CDK. This initial setup of AWS environment is done by
the `cdk bootstrap` command. In this post, we'll look at what CDK bootstrap does, why it's necessary, and how to use it.

## What is CDK Bootstrap?

Bootstrap is a process that creates resources in your AWS account that are necessary for CDK to work. At its core, the CDK bootstrap is an
initializer for your AWS environment, prepping it for subsequent CDK deployments.

### Why Do We Need to Bootstrap?

When you deploy a CDK stack, you're essentially asking the CDK to:

1. Synthesize an AWS CloudFormation template from your high-level code.
2. Store any necessary assets (Lambda code bundles, Docker images, etc.).
3. Use CloudFormation to deploy the defined resources based on the synthesized template and the stored assets.

To facilitate these steps, the CDK requires an environment where it can reliably store assets and manage the deployment. Bootstrapping
creates that environment.

### Components of CDK Bootstrap

When you run the `cdk bootstrap` command, CDK deploys a CloudFormation stack named `CDKToolkit` in the account and region you are
bootstrapping. With the default settings, that stack creates the following resources. In the names below, `hnb659fds` is the default
bootstrap _qualifier_, and `<account>` and `<region>` are your AWS account ID and region.

1. **S3 Bucket**: `cdk-hnb659fds-assets-<account>-<region>`. CDK uploads file assets here, such as Lambda deployment packages and the
   CloudFormation templates it synthesizes.
2. **ECR Repository**: `cdk-hnb659fds-container-assets-<account>-<region>`. CDK pushes Docker image assets here, e.g. a Lambda function that
   runs from a container image.
3. **IAM Roles**: five roles that the CDK CLI and CloudFormation use during a deployment (the stack also creates a bucket policy for the S3
   bucket and inline policies for the two publishing roles):
    - `cdk-hnb659fds-deploy-role-<account>-<region>`: used by the CDK CLI to create and execute the CloudFormation change set.
    - `cdk-hnb659fds-cfn-exec-role-<account>-<region>`: passed to CloudFormation, which uses it to create the resources in your stack. By
      default it has the `AdministratorAccess` policy.
    - `cdk-hnb659fds-file-publishing-role-<account>-<region>`: uploads file assets to the S3 bucket.
    - `cdk-hnb659fds-image-publishing-role-<account>-<region>`: pushes Docker images to the ECR repository.
    - `cdk-hnb659fds-lookup-role-<account>-<region>`: read-only access used to look up existing resources in your account, e.g. an existing
      VPC.
4. **SSM Parameter**: `/cdk-bootstrap/hnb659fds/version`. It stores the version of the bootstrap template (version 34 with CDK CLI
   2.1151.0). CDK checks it before a deployment to make sure the environment is bootstrapped with a recent enough version.
5. **CloudFormation Stack**: the `CDKToolkit` stack itself, which manages all of the above. It is a permanent stack, not a temporary one. To
   upgrade it to a newer template, run `cdk bootstrap` again. Don't delete it: deleting it removes the IAM roles that your CDK deployments
   rely on (the S3 bucket is kept, and the ECR repository can only be deleted once it holds no images), and the
   [AWS documentation](https://docs.aws.amazon.com/cdk/v2/guide/bootstrapping-env.html) warns there is no general way to recover from that.

The bootstrap template can also create a KMS key for the S3 bucket (with `--bootstrap-customer-key`) and an IAM permissions boundary (with
`--example-permissions-boundary`). The default `cdk bootstrap` creates neither: the bucket is encrypted with the AWS managed S3 key instead.

![CDK Bootstrap cloudformation stack](/images/50000010-01-cdk-bootstrap-stack.gif)

## How to Bootstrap Your AWS Account

If you have already configured AWS CDK, and you're deploying a CDK app for the first time in an AWS environment (a specific AWS account and
region combination), you'll need to bootstrap it first. You only need to do this once per account and region.

a) To bootstrap a specific account and region, pass them as `aws://ACCOUNT-NUMBER/REGION`. This works from any directory:

```bash
cdk bootstrap aws://123456789012/us-east-1
```

Replace `123456789012` with your account ID and `us-east-1` with your region. You can find the account ID of your current credentials with:

```bash
aws sts get-caller-identity --query Account --output text
```

b) If you use [named profiles]({filename}50000100-cdk-using-different-profiles.md), add `--profile` so that CDK uses that profile's
credentials:

```bash
cdk bootstrap aws://123456789012/us-east-1 --profile <profile-name>
```

c) Once you have a CDK app (we [create one in the next post]({filename}50000020-cdk-new-app.md)), you can also run `cdk bootstrap` from the
app's directory, the one with the `cdk.json` file, without naming an account and region. CDK then bootstraps the environments of the app's
stacks. For stacks that don't set an account and region, that is the account and region of your AWS profile:

```bash
cdk bootstrap
cdk bootstrap --profile <profile-name>
```

<!-- prettier-ignore -->
!!! note
    Outside a CDK app directory, `cdk bootstrap` without an `aws://ACCOUNT-NUMBER/REGION` argument fails with `Specify an environment name like 'aws://123456789012/us-east-1', or run in a directory with 'cdk.json'.` This also applies to `cdk bootstrap --profile <profile-name>`.
