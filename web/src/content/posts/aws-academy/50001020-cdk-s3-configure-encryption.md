---
title: "Configure S3 encryption using CDK"
description: "How to configure S3 encryption for objects using CDK including SSE-S3, SSE-KMS, and DSSE-KMS"
pubDate: "2023-11-04"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "configure-s3-encryption-using-cdk"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "s3"
    - "encryption"
    - "sse-s3"
    - "sse-kms"
    - "dsse-kms"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 1020
---

AWS S3 encryption is the ability to
[encrypt objects stored in S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingEncryption.html).

In CDK, you choose the encryption type with the `encryption` property of the `Bucket` construct. It takes one of the following
`BucketEncryption` values:

1. `UNENCRYPTED`: This is deprecated. S3 now applies server-side encryption with S3 managed keys (SSE-S3) to every bucket that has no
   default encryption configured, so a bucket can no longer be unencrypted.
2. `S3_MANAGED`: [(SSE-S3)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-s3-encryption.html) - S3 will use S3 managed
   keys for server-side encryption. This is the default encryption for all new buckets and will be used if no encryption is specified.
3. `KMS_MANAGED`: [(SSE-KMS)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-kms-encryption.html) - Server-side encryption
   with the AWS managed KMS key for S3 (`aws/s3`). You don't create or manage this key.
4. `KMS`: [(SSE-KMS)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-kms-encryption.html) - Server-side encryption with a
   customer managed KMS key. If you pass a key using `encryption_key`, S3 uses that key, otherwise CDK creates a new KMS key for the bucket.
5. `DSSE_MANAGED`: [(DSSE-KMS)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-dsse-encryption.html) - Dual-layer
   server-side encryption with the AWS managed KMS key for S3 (`aws/s3`).
6. `DSSE`: [(DSSE-KMS)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-dsse-encryption.html) - Dual-layer server-side
   encryption with a customer managed KMS key. As with `KMS`, CDK uses the key you pass in `encryption_key` or creates one.

Server-side encryption with customer-provided keys
[(SSE-C)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/ServerSideEncryptionCustomerKeys.html) is not one of the `BucketEncryption`
values. With SSE-C, you send your own encryption key with every upload and download request. Since April 2026, S3
[blocks SSE-C requests by default](https://docs.aws.amazon.com/AmazonS3/latest/userguide/blocking-unblocking-s3-c-encryption-gpb.html) on
new buckets. If you need SSE-C, allow it on the bucket by passing `blocked_encryption_types=[s3.BlockedEncryptionType.NONE]` to the `Bucket`
construct.

## Configure S3 encryption using CDK

You can enable encryption on the S3 bucket by setting the `encryption` property of the `Bucket` construct to `BucketEncryption.S3_MANAGED`
which is the default way of encrypting data in S3.

<!-- prettier-ignore -->
```python
# filename: cdk_app/s3_stack.py

from aws_cdk import (
    Stack,
    aws_s3 as s3,
    RemovalPolicy, 
)

from constructs import Construct


class S3Stack(Stack):
    BUCKET_ID = "MyS3Bucket"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        my_bucket = s3.Bucket(
            self,
            id=self.BUCKET_ID,
            # 👇🏽 Bucket encryption will use S3 managed keys
            encryption=s3.BucketEncryption.S3_MANAGED,
            removal_policy=RemovalPolicy.DESTROY,
        )
```

If you want to use a KMS key that you create and manage, set `encryption` to `BucketEncryption.KMS` and use the `encryption_key` property of
the `Bucket` construct to specify the KMS key to use for encryption.

```python
# filename: cdk_app/s3_stack.py

from aws_cdk import (
    Stack,
    aws_s3 as s3,
    aws_kms as kms,
    RemovalPolicy,
)

from constructs import Construct


class S3Stack(Stack):
    BUCKET_ID = "MyS3Bucket"

    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # 👇🏽 Create a KMS key to use for encryption
        kms_key = kms.Key(self, "MyKmsKey")

        my_bucket = s3.Bucket(
            self,
            id=self.BUCKET_ID,
            # 👇🏽 Bucket encryption will use a customer managed KMS key
            encryption=s3.BucketEncryption.KMS,
            # 👇🏽 Specify the KMS key to use for encryption
            encryption_key=kms_key,
            removal_policy=RemovalPolicy.DESTROY,
        )
```

If you set `encryption_key`, `encryption` must be `BucketEncryption.KMS` or `BucketEncryption.DSSE`, or left out, in which case CDK uses
`KMS`. Using it with `KMS_MANAGED` fails at `cdk synth`, because `KMS_MANAGED` always uses the AWS managed key.
