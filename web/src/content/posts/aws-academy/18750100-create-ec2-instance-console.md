---
title: "How to create an AWS EC2 instance using AWS Console"
description: "A guide to create an EC2 instance using AWS Management console and login to the server"
pubDate: "2022-08-09"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "how-to-create-an-aws-ec2-instance-using-aws-console"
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

EC2 (Elastic Cloud Compute) is the original IaaS cloud service launched by Amazon in the mid-2000s which since then has launched the new era of cloud computing.

EC2 allows you to create an manage a virtual machine (VM) in cloud without having to worry about the hardware or virtualisation software.

## How to create an EC2 instance?

We will create an EC2 instance in this tutorial using the [AWS Management Console](#create-an-ec2-instance-using-aws-management-console). 

If you're looking for a tutorial on how to create EC2 instance using the AWS CLI, please see below

1. [Create an EC2 instance using the AWS CLI]({filename}/aws/18750200-create-ec2-instance-using-cli.md)

### Create an EC2 instance using AWS Management Console

To create an EC2 instance using AWS Management Console, we need to do the following:

1. [Go to the AWS Management Console](#1-go-to-the-aws-management-console)
2. [Choose a region](#2-choose-a-region): In this tutorial, we will use us-east-1.
3. [Launch the instance](#3-launch-the-instance): Click on the Launch Instance button.
4. [Choose Name](#4-choose-name): Give the instance a name.
5. [Choose the AMI](#5-choose-the-ami): In this tutorial, we will use the Amazon Linux AMI.
6. [Choose the instance type](#6-choose-the-instance-type): In this tutorial, we will use t3.micro.
7. [Choose the key pair](#7-choose-the-key-pair): The key pair that you want to use to log into the instance.
8. [Choose the Availability Zone / Subnet](#8-choose-the-availability-zone--subnet): In this tutorial, we will use us-east-1a.
9. [Choose the security group](#9-choose-the-security-group): In this tutorial, we will create a new security group that permits SSH access from your IP address and web traffic from anywhere.
10. [Choose Storage](#10-choose-storage): In this tutorial, we will use a `gp3` volume of 20GB
11. [Launch the instance](#11-launch-the-instance): Click on the Launch Instance button.


#### 1. Go to the AWS Management Console

a) Login to the [AWS Management Console](https://console.aws.amazon.com) and search for EC2 and then go to the EC2 console.

![18750000-01-open-aws-console](/images/18750100-01-open-aws-console.gif)

#### 2. Choose a region

a) From the dropdown in top right corner, select the region you want to use.

![18750000-02-select-region](/images/18750100-02-select-region.gif)

#### 3. Launch the instance

a) Click on the **Instances** on the left navigation panel  
b) Click on the 🔽 icon to the left of **Launch instances** button to expand the Instances section  
c) Click on the **Launch Instances** button  

![18750000-03-launch-instances](/images/18750100-03-launch-instances.png)

This will launch the interactive launch wizard.

#### 4. Choose Name

a) Under "**Name and tags**" enter a name for the instance. E.g., I chose the name `my-ec2-instance`

![18750000-04-name-instance](/images/18750100-04-name-instance.png)


#### 5. Choose the AMI

a) Under "**Application and OS Images (Amazon Machine Image)**" choose "**Amazon Linux**" by click on it  
b) This will automatically select the latset version of the AMI & platform Architecture

![18750000-05-choose-ec2-ami](/images/18750100-05-choose-ec2-ami.png)

#### 6. Choose the instance type

a) Under "**Instance type**" choose "**t3.micro**". It is one of the [free tier eligible instance types](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.html), which the console labels **Free tier eligible**.

![18750000-06-choose-instance-type](/images/18750100-06-choose-instance-type.png)

#### 7. Choose the key pair

a) Under "**Key pair (login)**" if you already have a key pair, select it.   
b) If you don't, click on **Create new key pair**

- In the **Create key pair** dialog, choose a **Key pair name**, and make sure the **Private key file format** is `.pem`. Then click on **Create key pair** button at the bottom
- Your browser downloads the private key file, e.g. `my-key-pair.pem`. Keep it safe, you can't download it again
- Click on the `refresh` button on the right of the *Select* dropdown to refresh the list of keypairs
- Select the key pair you created from the dropdown

#### 8. Choose the Availability Zone / Subnet

a) In the **Network settings**, click on **Edit** button  
b) Under Subnet, select the subnet you want to use. E.g., I chose the one that mapped to `us-east-1a`  

![18750000-07-subnets](/images/18750100-07-subnets.png)

c) Under, **Firewall (security groups)**, click on **Create security Group** radio button  
d) Enter a name for the security group. E.g., I chose the name `my-web-sg` the change the description to `Web security group`  


#### 9. Choose the security group
e) Under **Inbound security groups rules**, the new security group already has a rule that allows `ssh` from anywhere. Change the source of this rule to `My IP`, so only your current IP address can connect over SSH. If your IP address changes later, update this rule.

f) Click on **Add security group rule**,

- Change the type to `http`
- Change the source to `Anywhere`

g) Click on **Add security group rule** again,

- Change the type to `https`
- Change the source to `Anywhere`

![18750000-08-sg-inbound](/images/18750100-08-sg-inbound.png)

#### 10. Choose Storage

a) Under Configure storage, change the size to `20GB` and make sure the type is `gp3`

![18750000-09-storage](/images/18750100-09-storage.png)


#### 11. Launch the instance

a) Scroll down to the bottom of the page and click on **Launch instance** button under **Summary**  
b) Wait for the instance to be created, after success, scroll down to the bottom and click on **View all instances** button  
c) If you don't see anything, hit the refresh icon at the top  

![18750000-11-launch-instance](/images/18750100-11-launch-instance.png)

Now your EC2 instance is created. Select the instance, and on the **Networking** tab at the bottom, copy the **Public IPv4 address**. You can use this address to access the instance.

![18750000-12-public-ip](/images/18750100-12-public-ip.png)

## Logging into the EC2 instance

a) Open a terminal in the folder where your browser saved the key pair file, e.g. `my-key-pair.pem`. SSH refuses to use a private key that other users can read, so first make the file readable only by you:

```bash
chmod 400 my-key-pair.pem
```

b) Replace `<public-ipv4-address>` with the **Public IPv4 address** you copied above and run the following command to log into the instance. `ec2-user` is the default user on Amazon Linux.

```bash
ssh -i my-key-pair.pem ec2-user@<public-ipv4-address>
```

You may be asked for confirmation similar to below, type Yes and press enter.

```text
The authenticity of host '3.80.127.224 (3.80.127.224)' can't be established.
ED25519 key fingerprint is: SHA256:+vH3NmUhiLmuQ42YIw9/i9Xzwij9hh8T8Q0RSdNcDZM
This key is not known by any other names.
Are you sure you want to continue connecting (yes/no/[fingerprint])?
```

This should log you into the instance.
