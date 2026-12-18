---
title: "Mount Amazon EFS Drive on EC2 Ubuntu Linux using NFS Utils"
description:
    "A comprehensive guide to mount Amazon Elastic File Storage (EFS) on Ubuntu Linux using NFS Utils and then use it to serve files from
    the EFS drive. The guided includes instructions for both AWS Console & CLI"
pubDate: "2024-06-13"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "mount-amazon-efs-drive-on-ec2-ubuntu-linux-using-nfs-utils"
tags:
    - "aws"
    - "linux"
keywords:
    - "aws"
    - "python"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

The first question that you should be asking yourself is, why not use `amazon-efs-utils` to
[mount the EFS drive](https://docs.aws.amazon.com/efs/latest/ug/installing-amazon-efs-utils.html)?

In short, AWS ships a ready-made `amazon-efs-utils` package only for Amazon Linux. On Ubuntu you either build it from source, which needs
Rust, Go, CMake and a compiler toolchain, or install it through AWS Systems Manager Distributor, which needs an IAM role on the instance.
Also, EFS is supposed to act like a Network File System (NFS), and almost all Linux versions already have extensively tested NFS utilities
available.

> Even though EFS mount helper is comparatively easier to use, NFS is still preferred by most enterprises because they want to use proven
> and throughly tested utilities especially if they impact important services.

## What is Amazon EFS?

Amazon Elastic File Storage (EFS) is a network mountable elastic shared drive. Which means, you can attach/mount it to your Linux machine as
a network drive and it starts with a capacity of almost 0 and can easily grow into Petabytes of storage.

### EFS mount on EC2 - How it works?

The below architecture diagram explains a typical use case of how EFS is used with EC2.

![EFS EC2 Architecure diagram](/images/25000000-architecture-diagram.png)

1. The VM(s) that will mount the drive are typically in their own subnets and security groups. In the example above, a webserver is
   connected to internet using port 80 or 443 and kept in a publicly accessible subnet.
2. The EFS drive could should ideally be kept in a separate subnet and security group.
3. The two security groups DMZ SG (which contains the EC2 instance) and the NFS SG (which contains the EFS drive) are connected to allow
   traffic between them over port 2049

## Project Lab Setup

### Objectives

**In this tutorial, we will **

1. Create an EC2 webserver with Apache installed
2. Create an EFS drive
3. Mount the EFS drive on the EC2 webserver
4. Download a image file onto the EFS drive
5. Create a basic HTML page that will display image

### Prerequisites

You need an AWS Account and AWS CLI installed on your system. You can find the instructions on how to install AWS CLI
[here]({filename}/aws/12500000-aws-cli-intro.md).

## How to Mount an Amazon EFS to EC2?

We will mount the EFS drive on EC2 using two methods:

- [Using AWS Management Console](#mount-amazon-efs-to-ec2-ubuntu-linux-using-aws-console)
- [Using AWS CLI](#mount-amazon-efs-to-ec2-ubuntu-linux-using-aws-cli)

### Mount Amazon EFS to EC2 Ubuntu Linux using AWS Console

#### Step 1) Create the security groups

We need to create two security groups as follows:

1. **DMZ SG** - This SG is used to allow traffic from the internet to the EC2 instance, i.e. port 80 or 443.
2. **NFS SG** - This SG is used to allow traffic from the members of the DMZ SG to the EFS drive over port 2049.

A) Logon to AWS Management Console:

- Search for **Security Groups** and click on **Security Group** under features.
- Click on **Create security group** on the top right.

B) In the **Create Security Group** dialog:

- Enter `DMZ` as the name, `Security group for DMZ` as the description.
- In the **inbound rules** section, click on **Add Rule**,
- Under **Type** select `http` and under **Source** select `Anywhere-IPv4`.
- CLick on **Add Rule** again, and under type search for `SSH` and under **Source** select `Anywhere-IPv4`.
- Then scroll to bottom and click on **Create security group**.

![Create Security Group AWS Console](/images/25000000-create-dmz-security-console.png)

C) Next, Go back to **Security Groups** page and click on **Create security group** again. In the **Create Security Group** dialog:

- Enter `NFS` as the name, `Security group for NFS` as the description.
- In the **inbound rules** section, under **Type** select `NFS` and under **Source** click on the textbox to bring up a list of CIDR &
  Security Group options.
- Select `DMZ|sg-xxxxxxx`, i.e. the security group we created earlier, under security groups. Then scroll to bottom and click on **Create
  security group**.

![Create Security Group AWS Console](/images/25000000-create-nfs-security-console.png)

#### Step 2) Create the EFS Drive

Log on to [AWS Console](https://console.aws.amazon.com/), search for EFS and then click on EFS.

![AWS Console EFS](/images/25000000-efs-console.png)

Click on "**Create file system**". The **Create file system** dialog only asks for a name and a VPC, and its **Create** button makes a
**Regional** file system that has mount targets in every Availability Zone. We want a **One Zone** file system, so we need to customise it:

- Enter a name for your file system, I chose **myEFS**, and then click on **Customize**.
- In **File system settings**, under **General**, set **File system type** to **One Zone** and choose `us-east-1a` as the **Availability
  Zone**.
- Leave the remaining settings unchanged and click on **Next**.
- In **Network access**, leave the default VPC selected. Under **Mount targets**, the `us-east-1a` mount target uses the default subnet and
  the VPC's **default** security group. Remove the default security group and select `NFS|sg-xxxxxxx` from **Choose security groups**, so
  that the EFS drive accepts traffic on port 2049 only from the DMZ SG.
- Click on **Next**, skip the optional **File system policy** step by clicking **Next** again, and then click on **Create file system** on
  the **Review and create** page.

Now you should see a File system created named **myEFS** under **File systems** section.

![EFS File system created](/images/25000000-efs-filesystem-created.png)

#### Step 3) Review the EFS settings

We only changed the file system type and the security group, so the rest of the settings use the console defaults:

1. **Automatic backups**: Enabled. AWS Backup backs up file systems created in the console by default.
2. **Lifecycle management**: Files move from Standard to Infrequent Access (IA) after 30 days without access, and they are not moved back to
   Standard when accessed. On Regional file systems the console also moves files to Archive after 90 days, but the Archive storage class
   isn't available for One Zone file systems.
3. **Encryption**: Enabled, using the AWS managed `aws/elasticfilesystem` KMS key.
4. **Throughput mode**: **Elastic** is selected by default. The alternatives are **Provisioned** and **Bursting**.
5. **Performance mode**: **General Purpose**. **Max I/O** isn't supported for One Zone file systems or with Elastic throughput.
6. **Network access**: Default VPC, the default subnet in `us-east-1a`, and the `NFS` security group we selected.

To check them, click on **File systems** in the left hand panel and then on **myEFS**. The **General** section shows the file system
settings, and the **Network** tab at the bottom shows the mount target, its IP address and its security group. Wait until the **Mount target
state** becomes **Available** before you mount the drive.

![EFS Network Settings](/images/25000000-network-settings.png)

The screenshot above was taken with an older version of the console, so it shows **Bursting** throughput, the old lifecycle policy, and the
default security group, which we replaced with `NFS` in the previous step.

#### Step 4) Create the EC2 Ubuntu Linux instance

Search for EC2, and click on EC2 to go to the EC2 page. In the left hand navigation panel, click on **Instances**.

Now on top right, click on **Launch instances**, then

- **Name and tags** section, provide a name. I Chose `myServer1`
- **Application and OS Images** section, select **Ubuntu**, then from the dropdown, select **Ubuntu Server 24.04 LTS (HVM), SSD Volume
  Type**.
- **Instance type** section, select **t3.micro**.
- **Key pair** section, select any keypair, or create one if you don't have one.
- **Network setting**, click on **Edit** button, then change the subnet to the one in `us-east-1a`. Then click on **Select existing security
  group** and from dropdown, select `DMZ|sg-xxxxxxx`
- **Configure storage**, leave unchanged
- Then click on **Launch instance** button.

#### Step 5) Login to the EC2 instance

Go to the EC2 console and click on **Instances**. Click on the instance you created in the previous step, then on top right, click on
**Connect**.

In **Connect to instance** dialog, click on **EC2 Instance Connect** and then at the bottom right, click on **Connect**.

Install NFS Utilities and check the `nfs-utils` service.

```bash
sudo apt update && \
    sudo apt install nfs-common -y && \
    sudo systemctl status nfs-utils
```

The status shows `nfs-utils.service` as `static` and `inactive (dead)`. That's expected: the NFS client doesn't need a running service to
mount a file system.

#### Step 6) Mount the EFS Drive

Go to the EFS, click on the EFS file system you created, e.g. **myEFS**. At the bottom, click on network and note the IP address.

Next, mount the EFS drive to the EC2 instance. Replace `<EFS IP>` with the IP address from above.

```bash
mkdir efs
sudo mount -t nfs4 -o nfsvers=4.1,rsize=1048576,wsize=1048576,hard,timeo=600,retrans=2,noresvport <EFS IP>:/ efs
```

Alternatively, click on **Attach** at the top right of the file system page. In the subsequent dialog, select **Mount via IP**. Copy the
command provided and run it in the EC2 Ubuntu terminal from previous step.

![EFS mount command](/images/25000000-mount-command.png)

Next, run the below commands in the EC2 terminal to check the mount. EFS is a network file system, not a block device, so it doesn't show up
in `lsblk`. Instead, list the mounted NFS file systems:

```bash
df -h -t nfs4
findmnt -t nfs4
```

`df` shows the EFS drive mounted on the `efs` directory, with a size of 8.0E (exabytes) because EFS grows as you add files. `findmnt` shows
the mount options that were used.

![25000000-check-efs-mount-df](/images/25000000-check-efs-mount-df.png)

#### Step 7) Test the mounted EFS Drive

A) Now let's download a few files and save them in the directory.

```bash
sudo curl -X GET https://cataas.com/cat -o efs/myFile.jpg
```

B) List the files

```bash
ls -al efs
```

![25000000-output-server1](/images/25000000-output-server1.png)

C) Now follow steps 4, 5 and 6 again to create another EC2 instance.

1. Follow [step 4](#step-4-create-the-ec2-ubuntu-linux-instance) to create another EC2 instance named `myServer2`
2. Follow [step 5](#step-5-login-to-the-ec2-instance) lo login to the server
3. Follow [step 6](#step-6-mount-the-efs-drive) to mount the EFS drive on the new server

D) Now run `ls -al efs` to check the contents of the mounted directory. This should be the same as that of **myServer1** above.

![25000000-efs-check-server2](/images/25000000-efs-check-server2.png)

### Mount Amazon EFS to EC2 Ubuntu Linux using AWS CLI

#### Step 1: Create Security Groups

A) We need to create two security groups as follows:

1. **DMZ SG** - This SG is used to allow traffic from the internet to the EC2 instance, i.e. port 80 or 443.
2. **NFS SG** - This SG is used to allow traffic from the members of the DMZ SG to the EFS drive over port 2049.

```bash
DMZ_SG_ID=$(aws ec2 create-security-group --group-name "DMZ" \
  --description "Security group for DMZ" --query "GroupId" --output text) && \
  NFS_SG_ID=$(aws ec2 create-security-group --group-name "NFS" \
  --description "Security group for NFS" --query "GroupId" --output text) && \
  echo "Created security groups: DMZ: $DMZ_SG_ID and NFS: $NFS_SG_ID"
```

This will create the security groups and assign the IDs to the variables.

B) Next open port 80 & 22 access from anywhere (CIDR 0.0.0.0/0) for DMZ security group

```bash
aws ec2 authorize-security-group-ingress --group-id $DMZ_SG_ID \
    --protocol tcp --port 80 --cidr 0.0.0.0/0 && \
    aws ec2 authorize-security-group-ingress --group-id $DMZ_SG_ID \
    --protocol tcp --port 22 --cidr 0.0.0.0/0
```

Next allow access from DMZ SG to NFS SG over port 2049.

```bash
aws ec2 authorize-security-group-ingress --group-id $NFS_SG_ID \
    --source-group $DMZ_SG_ID --protocol tcp --port 2049
```

#### Step 2: Create EFS File System

A) Create a new EFS file system named myEFS in `us-east-1a`.

```bash
EFS_ID=$(aws efs create-file-system \
    --availability-zone-name "us-east-1a" \
    --encrypted \
    --no-backup \
    --tags "Key=Name,Value=myEFS" \
    --query "FileSystemId" --output text) && \
    echo "Created EFS file system: $EFS_ID"
```

Passing `--availability-zone-name` makes it a One Zone file system. The AWS CLI turns on automatic backups by default for One Zone file
systems, and the backups stay in the AWS Backup vault after you delete the file system, so `--no-backup` turns them off for this lab.

B) By default, AWS CLI doesn't create a **Mount target**, assign **Security group**, configure **Subnet**, or configure **Lifecycle
management**. While we don't need to configure the latter, we do need to create a **Mount target**.

Creating **Mount target** also requires assigning a **Security group** and choosing the **Subnet** where the **Mount target** will be
created. We know the **Security group** and its ID already, but we need to find the ID of the default **Subnet** for the `us-east-1a`
availability zone.

```bash
SUBNET_ID=$(aws ec2 describe-subnets \
    --filters "Name=availability-zone,Values=us-east-1a" "Name=default-for-az,Values=true" \
    --query "Subnets[0].SubnetId" --output text) && \
    echo "Subnet ID for us-east-1a: $SUBNET_ID"
```

C) Now create the **Mount target**.

```bash
aws efs create-mount-target --file-system-id $EFS_ID \
    --subnet-id $SUBNET_ID --security-groups $NFS_SG_ID
```

This will output the following data, note down the `IpAddress`.

```json
{
    "OwnerId": "123456789012",
    "MountTargetId": "fsmt-0c2db0273e528879b",
    "FileSystemId": "fs-0f2b08cd669ec7008",
    "SubnetId": "subnet-0b0a5941",
    "LifeCycleState": "creating",
    "IpAddress": "172.31.16.61",
    "NetworkInterfaceId": "eni-0ff002ddd6d931a1e",
    "AvailabilityZoneId": "use1-az4",
    "AvailabilityZoneName": "us-east-1a",
    "VpcId": "vpc-7918c403"
}
```

#### Step 3: Create the EC2 Ubuntu instance

First, get the ID of the latest Ubuntu 24.04 LTS AMI. Canonical publishes it as a public SSM parameter, so you don't need to look it up in
the console, and the command always returns the current image for your region.

```bash
AMI_ID=$(aws ssm get-parameter \
    --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id \
    --query "Parameter.Value" --output text) && \
    echo "Ubuntu 24.04 AMI ID: $AMI_ID"
```

A) Create a new EC2 instance named `myServer1` in `us-east-1a`. and store the IP address of the instance in a variable.

```bash
MYSERVER1_ID=$(aws ec2 run-instances \
    --image-id $AMI_ID \
    --count 1 \
    --instance-type t3.micro \
    --key-name myKeyPair \
    --security-group-ids $DMZ_SG_ID \
    --subnet-id $SUBNET_ID \
    --associate-public-ip-address \
    --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=myServer1}]" \
    --query "Instances[0].InstanceId" --output text) && \
    echo "Created EC2 instance myServer1: $MYSERVER1_ID"
```

B) Get the IP address from instance metadata.

```bash
MYSERVER1_IP=$(aws ec2 describe-instances \
    --instance-ids $MYSERVER1_ID \
    --query "Reservations[0].Instances[0].PublicIpAddress" --output text) && \
    echo "EC2 instance myServer1 IP: $MYSERVER1_IP"
```

C) Check if the instance state is running and status checks are complete.

```bash
aws ec2 wait instance-status-ok --instance-ids $MYSERVER1_ID
```

#### Step 4: Login to the EC2 instance

Make sure you have a keypair downloaded and parth is specified correctly below

```bash
ssh -i ~/.ssh/myKeyPair.pem ubuntu@$MYSERVER1_IP
```

> In case you get `SSH Permission are too open` error, change the file's permission to `600` by running `chmod 600 ~/.ssh/myKeyPair.pem`

Install the NFS Utilities. As in the console method, `nfs-utils.service` shows as `static` and `inactive (dead)`, which is expected.

```bash
sudo apt update && \
    sudo apt install nfs-common -y && \
    sudo systemctl status nfs-utils
```

#### Step 5: Mount the EFS File System

Next, mount the EFS drive to the EC2 instance. Replace <EFS IP> with the IP address of the Mount target from step 2C above

```bash
mkdir efs
sudo mount -t nfs4 -o nfsvers=4.1,rsize=1048576,wsize=1048576,hard,timeo=600,retrans=2,noresvport <EFS IP>:/ efs
```

Run the following commands in the EC2 terminal to see the EFS drive mounted.

```bash
df -h -t nfs4
findmnt -t nfs4
```

![25000000-check-efs-mount-df](/images/25000000-check-efs-mount-df.png)

#### Step 6: Test the mounted EFS Drive

A) Download a file and save them in EFS drive.

```bash
sudo curl -X GET https://cataas.com/cat -o efs/myFile.jpg
```

B) List the files

```
ls -al efs
```

![25000000-output-server1](/images/25000000-output-server1.png)

B) Logout from `myServer1`

```bash
exit
```

C) Now back in your AWS CLI, create a new instance named `myServer2` in `us-east-1a`.

```bash
MYSERVER2_ID=$(aws ec2 run-instances \
    --image-id $AMI_ID \
    --count 1 \
    --instance-type t3.micro \
    --key-name myKeyPair \
    --security-group-ids $DMZ_SG_ID \
    --subnet-id $SUBNET_ID \
    --associate-public-ip-address \
    --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=myServer2}]" \
    --query "Instances[0].InstanceId" --output text) && \
    echo "Created EC2 instance myServer2: $MYSERVER2_ID"
```

Get the IP address from instance metadata.

```bash
MYSERVER2_IP=$(aws ec2 describe-instances \
    --instance-ids $MYSERVER2_ID \
    --query "Reservations[0].Instances[0].PublicIpAddress" --output text) && \
    echo "EC2 instance myServer2 IP: $MYSERVER2_IP"
```

D) Check if the instance state is running and status checks are complete.

```bash
aws ec2 wait instance-status-ok --instance-ids $MYSERVER2_ID
```

E) After the above command wait is complete, login to the EC2 instance `myServer2`

```bash
ssh -i ~/.ssh/myKeyPair.pem ubuntu@$MYSERVER2_IP
```

F) Install the NFS Utilities as in [Step 4](#step-4-login-to-the-ec2-instance), because a fresh Ubuntu 24.04 instance doesn't have
`nfs-common`, and then follow the [mount instructions in Step 5](#step-5-mount-the-efs-file-system) above to mount the EFS drive.

Finally, run `ls -al efs` to see the files in the EFS drive that was downloaded from `myServer1`.

![25000000-efs-check-server2](/images/25000000-efs-check-server2.png)

Logout from EC2 instance `myServer2` before proceeding to next step by running `exit`

#### Step 7: Clean up

Clean up the EC2 instances and wait for them to terminate.

```bash
aws ec2 terminate-instances --instance-ids $MYSERVER1_ID $MYSERVER2_ID && \
  aws ec2 wait instance-terminated --instance-ids $MYSERVER1_ID $MYSERVER2_ID
```

Next, we need to delete the **Mount target**. First, fetch ID of the Mount target. You can also manually get this from the output in step
2C.

```bash
MOUNT_TARGET_ID=$(aws efs describe-mount-targets \
    --file-system-id $EFS_ID \
    --query "MountTargets[0].MountTargetId" --output text) && \
    echo "EFS Mount Target ID: $MOUNT_TARGET_ID"
```

Then, delete the Mount target.

```bash
aws efs delete-mount-target --mount-target-id $MOUNT_TARGET_ID
```

Deleting a mount target isn't instant, and EFS refuses to delete a file system that still has one: if you run `delete-file-system` straight
away, it fails with a `FileSystemInUse` error. There is no `wait` command for EFS, so poll until the mount target is gone.

```bash
while [ "$(aws efs describe-mount-targets --file-system-id $EFS_ID \
    --query "length(MountTargets)" --output text)" != "0" ]; do
    echo "Waiting for the mount target to be deleted..."
    sleep 10
done
```

Then, delete the EFS file system.

```bash
aws efs delete-file-system --file-system-id $EFS_ID
```

Finally, delete the security groups. The NFS SG has a rule that refers to the DMZ SG, so delete the NFS SG first.

```bash
aws ec2 delete-security-group --group-id $NFS_SG_ID && \
    aws ec2 delete-security-group --group-id $DMZ_SG_ID
```
