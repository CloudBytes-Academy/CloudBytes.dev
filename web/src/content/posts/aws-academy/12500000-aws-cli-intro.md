---
title: "How to install and configure AWS CLI on Linux with Autocompletion"
description: "A guide to how to install and configure AWS CLI on Ubuntu Linux with Autocompletion turned on"
pubDate: "2023-10-28"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "how-to-install-and-configure-aws-cli-on-linux-with-autocompletion"
tags:
    - "aws"
    - "linux"
keywords:
    - "aws"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CLI"
seriesIndex: 1
---

[TOC]

AWS provides several tools to help you manage and automate your AWS environment. Some of the key ones are

1. **AWS CLI** - The command line interface for AWS
2. **AWS SAM CLI** - The command line interface for AWS Serverless Application Model
3. **AWS CDK** - The AWS Cloud Development Kit
4. **AWS Chalice** - The AWS Serverless Development Framework

## What is AWS CLI?

[AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html) (Command Line Interface) is an
[open source tool hosted on GitHub](https://github.com/aws/aws-cli) that allows you to interact with AWS services from the command line
shell on Linux, Mac OS, or Windows.

You can use AWS CLI on either [bash](https://www.gnu.org/software/bash/), [zsh](http://www.zsh.org/), or [tcsh](https://www.tcsh.org/)
shells on Linux/MacOS and PowerShell on Windows. Additionally, AWS CLI is installed by default on all AWS Linux EC2 instances.

AWS CLI can manage all IaaS (Infrastructure as a Service) services that are available in AWS Management Console.

## Installing AWS CLI on Ubuntu Linux

**Step 1)** First, update your Ubuntu Linux system and install `unzip` and `curl` packages.

```bash
sudo apt update && sudo apt upgrade -y && sudo apt install unzip curl -y
```

**Step 2)** Then download & unzip AWS CLI. AWS publishes a separate package for each CPU architecture, so check yours first:

```bash
uname -m
```

If the output is `x86_64`, download the x86_64 package:

```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip" \
   && unzip awscliv2.zip
```

If the output is `aarch64` (e.g. an AWS Graviton EC2 instance, or WSL2 on an ARM-based Windows PC), download the ARM package instead:

```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-aarch64.zip" -o "awscliv2.zip" \
   && unzip awscliv2.zip
```

**Step 3)** Finally, install AWS CLI.

```bash
sudo ./aws/install
```

Verify that you can use the AWS CLI by running the following command:

```bash
aws --version
```

## Configuring AWS CLI for use

AWS CLI needs credentials to make requests to AWS on your behalf. AWS recommends short-term credentials that expire on their own over
long-term access keys, which stay valid until someone deletes them. If a long-term key leaks, an attacker can use it to create resources in
your account until you notice.

Pick the option that matches how you sign in to AWS:

1. **[Sign in with your console credentials](#sign-in-with-your-console-credentials-recommended)** using `aws login`, if you sign in to the
   AWS Management Console as an IAM user, as the root user, or through federation. This is the method AWS recommends first.
2. **[Sign in with IAM Identity Center](#sign-in-with-iam-identity-center)** using `aws configure sso`, if your organization gives you
   access through an AWS access portal (a URL like `https://my-sso-portal.awsapps.com/start`).
3. **[Use long-term access keys](#use-long-term-access-keys-not-recommended)**, only if neither of the above works for you. AWS marks this
   method as not recommended.

### Sign in with your console credentials (recommended)

The `aws login` command signs AWS CLI in with the same credentials you use for the AWS Management Console. AWS CLI then gets short-term
credentials and refreshes them automatically for as long as your session lasts, up to 12 hours. After that, you run `aws login` again.

`aws login` needs AWS CLI 2.32.0 or later. The steps above install the latest version, but if you installed AWS CLI earlier, check your
version with `aws --version`. If it's older, download the package again as in **Step 2** and update the existing installation:

```bash
sudo ./aws/install --update
```

If you sign in as an IAM user, the user needs the `SignInLocalDevelopmentAccess` AWS managed policy, so ask your administrator to attach it
if `aws login` fails with a permissions error. The root user doesn't need any extra permissions, but AWS recommends that you don't use the
root user for everyday tasks.

Now, run the following command:

```bash
aws login
```

If you haven't set a default region yet, AWS CLI asks for one first:

```text
AWS Region [us-east-1]:
```

Type the region where you want to work (e.g. `us-east-1`) and press `Enter`. AWS CLI then opens the AWS sign-in page in your browser. Sign
in with your console credentials, and once you're done, the terminal shows something similar to:

```text
Updated profile default to use arn:aws:iam::123456789012:user/<username> credentials.
```

If you are on a machine without a browser, e.g. a server you connect to over SSH, run `aws login --remote` instead. AWS CLI prints a URL
that you open on another device, and you paste the authorization code it shows back into the terminal.

If you configured access keys with an earlier version of this guide, `aws login` stops with
`Profile 'default' is already configured with Access Key credentials`. Delete the `aws_access_key_id` and `aws_secret_access_key` lines from
the `[default]` section of `~/.aws/credentials`, then run `aws login` again. Also delete the old access key in the IAM console under
**Users** > your user > **Security credentials** > **Access keys**, so it can't be used anymore.

Verify that AWS CLI can access your account:

```bash
aws sts get-caller-identity
```

You should see your AWS account ID and the ARN of the identity you signed in with.

When you are done for the day, you can clear the cached credentials by running:

```bash
aws logout
```

Older versions of the AWS SDKs and other developer tools may not support console credentials yet. If a tool can't find your credentials
after `aws login`, update it, or follow the `credential_process` workaround in the AWS guide to
[logging in with console credentials](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html).

### Sign in with IAM Identity Center

If your organization manages access with IAM Identity Center, you sign in through your AWS access portal instead. You need two values: the
**SSO start URL** and the **SSO region**. Your administrator can give you these, or you can find them in the AWS access portal by choosing
the **Access keys** link next to the role you use.

Run the following command:

```bash
aws configure sso
```

Then answer the prompts with your own values:

```text
SSO session name (Recommended): my-sso
SSO start URL [None]: https://my-sso-portal.awsapps.com/start
SSO region [None]: us-east-1
SSO registration scopes [None]: sso:account:access
```

AWS CLI opens your browser so you can sign in and allow access. Back in the terminal, it lists the AWS accounts and roles available to you.
Choose the account and role you want to use, then answer the remaining prompts:

```text
Default client Region [None]: us-east-1
CLI default output format (json if not specified) [None]: json
Profile name [123456789011_ReadOnly]: my-dev-profile
```

This creates a named profile, so pass `--profile` to verify it works:

```bash
aws sts get-caller-identity --profile my-dev-profile
```

To avoid typing `--profile` on every command, set it for the current shell:

```bash
export AWS_PROFILE=my-dev-profile
```

IAM Identity Center credentials don't renew on their own. When they expire, sign in again by running:

```bash
aws sso login --profile my-dev-profile
```

### Use long-term access keys (not recommended)

AWS lists IAM user access keys as not recommended because they never expire. Only use them if neither option above works for you, e.g. a
tool you depend on supports nothing else. If you do, follow least privilege: give the user only the permissions it needs, and never attach
`AdministratorAccess`.

**Step 1)** Create an IAM user with only the permissions it needs.

a) Sign in to the [AWS Management Console](https://console.aws.amazon.com/) and open the
[IAM console](https://console.aws.amazon.com/iam/home)

b) In the navigation pane, choose **Users**, then choose **Create user**

c) On the **Specify user details** page, enter a **User name** and choose **Next**

d) Choose **Attach policies directly**, then under **Permissions policies** select only the policies the user needs. E.g. if you only want
to try out the S3 commands, select `AmazonS3ReadOnlyAccess`. Then choose **Next**

e) Review the details and choose **Create user**

**Step 2)** Create an access key for the user.

a) Open the user you just created and choose the **Security credentials** tab

b) In the **Access keys** section, choose **Create access key**

c) On the **Access key best practices & alternatives** page, choose **Command Line Interface (CLI)**. The console suggests alternatives to
access keys, such as the sign-in options above. If you still need an access key, continue and choose **Next**

d) Optionally add a description tag, then choose **Create access key**

e) On the **Retrieve access keys** page, copy the access key ID and secret access key, or choose **Download .csv file**. You can't view the
secret access key again after you leave this page. Then choose **Done**

<!-- prettier-ignore -->
!!! warning
    AWS CLI saves these keys as plain text in ~/.aws/credentials, and they stay valid until you delete them. Never commit them to Git or share them with anyone. If they leak, delete the access key from the user's Security credentials tab straight away.

**Step 3)** Configure AWS CLI to use the access key. Open a terminal and run the following command:

```bash
aws configure
```

This starts an interactive session. When prompted, paste the access key ID and secret access key from the previous step:

```text
AWS Access Key ID [None]: <your access key id>
AWS Secret Access Key [None]: <your secret access key>
Default region name [None]: us-east-1
Default output format [None]: json
```

Then verify that AWS CLI can access your account:

```bash
aws sts get-caller-identity
```

When you no longer need the access key, delete it from the user's **Security credentials** tab.

## Configuring AWS CLI for Autocompletion

AWS CLI relies on a module named `aws_completer` for autocompletion. This module should be installed while installing AWS CLI however, for
it to work correctly it requires

1. `aws_completer` to be on the `PATH`
2. Enable command completion in the shell

### Ensure `aws_completer` is added to the PATH

First, check if the `aws_completer` is already on path by running the following command:

```bash
which aws_completer
```

This should result in the following output: ![Which AWS Completer](/images/12500000-which-aws-completer.png)

If you get the above output, it means that the `aws_completer` is already on the `PATH`. So you can skip to
[Enable command completion in the shell](#enable-command-completion-in-the-shell) section.

Otherwise if you don't see any output, it means that the `aws_completer` is not on the `PATH`, follow the steps below to add it to the
`PATH`.

### Add `aws_completer` to the PATH

**Step 1**: Find `aws_completer` executable file by running the following command:

```bash
find / -name aws_completer
```

This will search for the `aws_completer` executable file in your filesystem. E.g. if you scroll through the results, you should see
something similar to the following output:

![Find AWS Completer](/images/12500000-aws-completer-path.png)

**Step 2**: Identify your shell and add the `aws_completer` to the `PATH`.

Run `echo $SHELL` to see what shell you are using.

![Echo Shell](/images/12500000-shell-type.png)

If you are using some other shell, you will get a different output.

**Step 3**: Find the shell configuration file for your shell.

Depending on the shell you're using, your shell's profile file will be one of the following:

- **Bash**: `.bash_profile`, `.bash_login`, or `.profile`
- **Zsh**: `.zshrc`
- **Tcsh**: `.tcshrc`, `.cshrc`, or `.login`

Find your shell's profile file by running the following command and look for profile file as per above

```bash
ls -a ~/.bash_profile ~/.bash_login ~/.profile ~/.zshrc ~/.tcshrc ~/.cshrc ~/.login
```

You will get a bunch of "_No such file or directory_" errors except for the shell profile file.

E.g. in my case, I am using `bash` and my profile file is `.profile` thus running the above command will result in the following output:

![Find Shell Profile](/images/12500000-bash-profile.png)

**Step 4**: Add the `aws_completer` to the `PATH`

Now open the shell profile using any text editor, e.g. `vi` or `nano` and add the following line to the end of the file and replace
`<path to aws_completer directory>` with the path to the `aws_completer` executable file discovered in step 2:

```text
export PATH=<path to aws_completer directory>:$PATH
```

**Step 5**: Restart your shell

Depending upon the shell, restart your shell by running the following command by replacing `<your profile file>` with the name of your shell
profile file as per step 4:

```text
source ~/<your profile file>
```

E.g. in my case, this would be `source ~/.profile`

### Enable command completion in the shell

After you have added the `aws_completer` to the `PATH`, you need to perform a few steps to enable command completion depending on your
shell.

- **bash**: Open the `.bashrc` file in your home directory and add the following line to the end of the file:

```text
complete -C '<path to aws_completer directory>/aws_completer' aws
```

E.g. in my case, the above would be

```text
complete -C '/usr/local/bin/aws_completer' aws
```

- **zsh**: Open the `.zshrc` file in your home directory and add the following line to the end of the file:

```text
autoload bashcompinit && bashcompinit
autoload -Uz compinit && compinit
complete -C '<path to aws_completer directory>/aws_completer' aws
```

- **tcsh**: Open the `.tcshrc` file in your home directory and add the following line to the end of the file:

```text
complete aws 'p/*/`aws_completer`/'
```

### Verify that the command completion is working

Reload your shell configuration file, replace `<your profile file>` with the appropriate shell configure file

```text
source ~/<your shell config file>
```

Then type `aws s3` and press `TAB` to see the list of available commands.

You AWS CLI is configure and autocomplete is working.
