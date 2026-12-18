---
title: "How to create an AWS EC2 instance using AWS CLI"
description: "A guide to create an EC2 instance using AWS CLI and login to the server"
pubDate: "2022-08-09"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "how-to-create-an-aws-ec2-instance-using-aws-cli"
tags:
    - "aws"
keywords:
    - "aws"
    - "python"
    - "ec2"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

EC2 (Elastic Cloud Compute) is the original IaaS cloud service launched by Amazon in the mid-2000s which since then has launched the new era
of cloud computing.

EC2 allows you to create an manage a virtual machine (VM) in cloud without having to worry about the hardware or virtualisation software.

## How to create an EC2 instance?

We will create an EC2 instance in this tutorial using the [AWS CLI](#create-an-ec2-instance-using-aws-cli).

If you're looking for a tutorial on how to create EC2 instance using the AWS Console, please see below

1. [Create an EC2 instance using the AWS Console]({filename}/aws/18750100-create-ec2-instance-console.md)

### Create an EC2 instance using AWS CLI

The syntax for creating an EC2 instance using AWS CLI is as follows:

```
aws ec2 run-instances \
    --image-id <ami-id> \
    --count 1 \
    --instance-type <instance-type> \
    --key-name <keypair-name> \
    --security-group-ids <security-group-id> \
    --subnet-id <subnet-id> \
    --associate-public-ip-address \
    --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=<name>}]' \
    --block-device-mappings '[{"DeviceName":"/dev/xvda","Ebs":{"VolumeSize":20,"VolumeType":"gp3"}}]'
```

Hence to create an EC2 instance, we need the following:

1. [Choose AMI ID](#1-choose-ami-id): AMI ID of the image we want to use. In this case, we will look up the latest Amazon Linux 2023 AMI.
   You can also find it in the AWS console while launching an instance manually as shown
   [here]({filename}18750100-create-ec2-instance-console.md#5-choose-the-ami)
2. [Choose Instance Type](#2-choose-instance-type): The instance type that we want to use. In this case, we will use `t3.micro`
3. [Create Key-Pair](#3-create-key-pair): Create a key pair to use, we will name it `my-key-pair`
4. [Create Security Group](#4-create-security-group): Create a security group that allows inbound traffic on SSH, HTTP, and HTTPS ports. We
   will name it `my-web-sg`
5. [Choose Subnet](#5-choose-subnet): The subnet that we want to use considering the region and availability zone. In this case, we want to
   use the default subnet corresponding to `us-east-1a`
6. [Associate Public IP](#6-7-8-associate-public-ip-tag-the-instance-configure-storage): We will allow to associate a public IP address to
   the instance.
7. [Tag the instance](#6-7-8-associate-public-ip-tag-the-instance-configure-storage): We will tag the instance with the name
   `my-ec2-instance`
8. [Configure Storage](#6-7-8-associate-public-ip-tag-the-instance-configure-storage): We will configure the storage to have 20GB of storage
   and type `gp3`
9. [Launch the instance](#9-launch-the-instance): Launch the instance

#### 1. Choose AMI ID

We want the AMI ID of the latest **Amazon Linux 2023** AMI in the `us-east-1` region. AMI IDs are different in every region and change every
time AWS publishes an updated image, so instead of copying one from the console, we will ask AWS for it.

AWS publishes the ID of the latest Amazon Linux 2023 AMI as a public SSM parameter,
`/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64`. Run the below to read it and store it in a variable.

```bash
AMI_ID=$(aws ssm get-parameter \
    --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
    --query 'Parameter.Value' \
    --output text) && \
echo "Using AMI ID: $AMI_ID"
```

If you use an ARM (Graviton) instance type such as `t4g.micro`, use the parameter ending in `arm64` instead of `x86_64`.

Alternatively, `run-instances` can resolve the parameter itself if you pass
`--image-id resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64` instead of an AMI ID.

#### 2. Choose Instance Type

We will use `t3.micro` as the instance type. It is one of the
[free tier eligible instance types](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.html). Let's store this in a
variable.

```bash
INSTANCE_TYPE=t3.micro
```

#### 3. Create Key-Pair

a) We will create a key pair to use. We will name it `my-key-pair`.

```bash
aws ec2 create-key-pair \
    --key-name my-key-pair \
    --query 'KeyMaterial' \
    --output text > my-key-pair.pem
```

This stores the key pair in a file named `my-key-pair.pem` in the current directory.

b) Next we need to correct the permissions of the file.

```bash
chmod 400 my-key-pair.pem
```

#### 4. Create Security Group

a) Let's first create a security group named `my-web-sg` with description `Web security group` and store the ID in a variable.

```bash
SECURITY_GROUP=$(aws ec2 create-security-group \
    --group-name "my-web-sg" \
    --description "Web security group" \
    --query 'GroupId' \
    --output text) && \
echo "Security group created with id $SECURITY_GROUP"
```

b) Now, let's add inbound rules to the security group. We will add rules for SSH, HTTP, and HTTPS. First, let's add SSH rule.

```bash
aws ec2 authorize-security-group-ingress \
    --group-id $SECURITY_GROUP \
    --protocol tcp \
    --port 22 \
    --cidr 0.0.0.0/0
```

c) Now add HTTP rule.

```bash
aws ec2 authorize-security-group-ingress \
    --group-id $SECURITY_GROUP \
    --protocol tcp \
    --port 80 \
    --cidr 0.0.0.0/0
```

d) Finally, add HTTPS rule.

```bash
aws ec2 authorize-security-group-ingress \
    --group-id $SECURITY_GROUP \
    --protocol tcp \
    --port 443 \
    --cidr 0.0.0.0/0
```

#### 5. Choose Subnet

Let's choose the default subnet corresponding to `us-east-1a` availability zone and store it in a variable. The security group we created
above is in the default VPC, so the subnet must be in the default VPC too. The `default-for-az` filter makes sure of that even if you have
other VPCs with subnets in `us-east-1a`.

```bash
SUBNET_ID=$(aws ec2 describe-subnets \
    --filters "Name=availability-zone,Values=us-east-1a" "Name=default-for-az,Values=true" \
    --query "Subnets[0].SubnetId" --output text) && \
    echo "Subnet ID for us-east-1a: $SUBNET_ID"
```

#### 6, 7, 8. Associate Public IP, Tag the instance, Configure Storage

We will directly configure these in our final command

#### 9. Launch the instance

```bash
INSTANCE_ID=$(aws ec2 run-instances \
    --image-id $AMI_ID \
    --count 1 \
    --instance-type $INSTANCE_TYPE \
    --key-name my-key-pair \
    --security-group-ids $SECURITY_GROUP \
    --subnet-id $SUBNET_ID \
    --associate-public-ip-address \
    --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=my-ec2-instance}]' \
    --block-device-mappings '[{"DeviceName":"/dev/xvda","Ebs":{"VolumeSize":20,"VolumeType":"gp3"}}]' \
    --query 'Instances[0].InstanceId' \
    --output text) && \
echo "Instance launched with id $INSTANCE_ID"
```

Get the instance IP address. A new instance starts in the `pending` state. Its public IP address may not be assigned yet, and you can't log
in until the instance is running, so we first wait for it to reach the `running` state.

```bash
aws ec2 wait instance-running --instance-ids $INSTANCE_ID && \
INSTANCE_IP=$(aws ec2 describe-instances \
    --instance-ids $INSTANCE_ID \
    --query "Reservations[0].Instances[0].PublicIpAddress" --output text) && \
    echo "EC2 instance IP: $INSTANCE_IP"
```

## Logging into the EC2 instance

a) With the IP address, we can log into the instance. Open a terminal and run the following command to log into the instance.

```bash
ssh -i my-key-pair.pem ec2-user@$INSTANCE_IP
```

You may be asked for confirmation similar to below, type Yes and press enter.

```text
The authenticity of host '3.80.127.224 (3.80.127.224)' can't be established.
ED25519 key fingerprint is: SHA256:+vH3NmUhiLmuQ42YIw9/i9Xzwij9hh8T8Q0RSdNcDZM
This key is not known by any other names.
Are you sure you want to continue connecting (yes/no/[fingerprint])?
```

This should log you into the instance.
