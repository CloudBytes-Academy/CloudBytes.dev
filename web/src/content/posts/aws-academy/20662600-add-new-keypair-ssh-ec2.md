---
title: "Add new users with SSH access to EC2 instance"
description: "How to add a new user with their own SSH key pair to an EC2 instance"
pubDate: "2025-04-30"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "add-new-users-with-ssh-access-to-ec2-instance"
tags:
    - "aws"
    - "ec2"
keywords:
    - "aws"
    - "ec2"
    - "ssh"
    - "keypair"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

How do you deal with situations such as when you need to provide somebody else with SSH access to your EC2 instance? You can create a new
user on the instance and add that person's public key to it. This guide will show you how to do that.

The new user creates their own SSH key pair on their own machine and sends you only the public key. The private key never leaves their
machine, so you never have to handle it, and nobody has to copy a private key off the server.

## Pre-requisites

You need an EC2 instance running with SSH access. You can create a new EC2 instance through the
[AWS Console]({filename}18750100-create-ec2-instance-console.md) or the [AWS CLI]({filename}18750200-create-ec2-instance-using-cli.md).

Throughout this guide, `<new-username>` is the Linux username you will create for the new user. For example, if you want to create a user
named `john`, replace `<new-username>` with `john` everywhere.

## Create an SSH key pair on the new user's machine

The new user runs these steps on their own computer, not on the EC2 instance.

1. Make sure the `.ssh` folder exists. `ssh-keygen` does not create it when you give it a file name, and someone who has never used SSH may
   not have it yet:

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
```

2. Generate a new Ed25519 key pair:

```bash
ssh-keygen -t ed25519 -C "<new-username>" -f ~/.ssh/<new-username>-ec2
```

`ssh-keygen` asks for a passphrase. Using one is recommended, as it protects the private key if their machine is ever compromised. This
creates two files:

- `~/.ssh/<new-username>-ec2` is the private key. It stays on their machine.
- `~/.ssh/<new-username>-ec2.pub` is the public key. This is the only file they share.

3. Print the public key:

```bash
cat ~/.ssh/<new-username>-ec2.pub
```

The output is a single line that looks like the below. The new user sends you this line (e.g., by email or chat). It is safe to share
because it cannot be used to log in on its own.

```text
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI... <new-username>
```

## Login to the EC2 instance

You can login to the EC2 instance using the SSH keypair you created when launching the instance. For example, if you created a keypair named
`my-key-pair`, you can login to the instance using the following command:

```bash
ssh -i <my-key-pair.pem> <username>@<public-ip-address>
```

Replace `<my-key-pair.pem>` with the path to your keypair file, `<username>` with the username of the instance (e.g., `ec2-user` for Amazon
Linux, or `ubuntu` for Ubuntu), and `<public-ip-address>` with the public IP address of your EC2 instance.

## Create a new user

Once you are logged in to the EC2 instance, you can create a new user using the following command:

```bash
sudo adduser <new-username>
```

On Amazon Linux, this creates the user and their home directory without asking any questions. On Ubuntu, `adduser` asks for a password and
some optional details. The new user will log in with their SSH key, so the password is only used for things like `sudo`, if you grant it.

## Add the public key to the authorized_keys file

1. Create the `.ssh` directory for the new user:

```bash
sudo mkdir -p /home/<new-username>/.ssh
```

2. Add the public key the new user sent you to their `authorized_keys` file. Replace `<public-key>` with the full line they sent, keeping
   the quotes:

```bash
echo "<public-key>" | sudo tee -a /home/<new-username>/.ssh/authorized_keys
```

3. Set the owner of the `.ssh` directory and the `authorized_keys` file to the new user:

```bash
sudo chown -R <new-username>:<new-username> /home/<new-username>/.ssh
```

4. Set the correct permissions. SSH ignores the `authorized_keys` file if other users can write to it or to the `.ssh` directory:

```bash
sudo chmod 700 /home/<new-username>/.ssh
sudo chmod 600 /home/<new-username>/.ssh/authorized_keys
```

## Allow the new user's IP address

If the instance's security group only allows SSH from your own IP address, e.g. because you chose `My IP` as the source as in the
[console guide]({filename}18750100-create-ec2-instance-console.md#9-choose-the-security-group), the new user's connection will time out. If
it allows SSH from anywhere (`0.0.0.0/0`), you can skip this step.

Ask the new user for their public IP address. They can see it by opening [https://checkip.amazonaws.com](https://checkip.amazonaws.com) in
their browser. Then, in the EC2 console, open the instance's security group and edit its inbound rules. Choose **Add rule**, set the type to
`SSH` and the source to their IP address followed by `/32` (e.g. `203.0.113.25/32`), and choose **Save rules**.

## Login as the new user

The new user can now login from their own machine using their private key:

```bash
ssh -i ~/.ssh/<new-username>-ec2 <new-username>@<public-ip-address>
```

If they used a passphrase, `ssh` asks for it. To give access to more people, repeat the steps for each new user. To revoke someone's access,
delete the line with their public key from their `authorized_keys` file, or remove the user and their home directory with
`sudo userdel -r <new-username>`. `userdel` refuses to remove a user who is still logged in, so run it after they have logged out.
