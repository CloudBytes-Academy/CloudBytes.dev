---
title: "Cross Account Access to AWS Services using IAM Roles"
description: "Access another AWS account temporarily using an IAM role and STS"
pubDate: "2022-08-13"
updatedDate: "2026-12-18"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "cross-account-access-to-aws-services-using-iam-roles"
tags:
    - "aws"
keywords:
    - "aws"
    - "sts"
    - "iam"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---
Think of a situation where you want to give someone access to your AWS account temporarily but you don't want to create an IAM user for them. 

Just like other AWS services, you can create an IAM role with the permissions and have someone assume the role from their own account. 

![Cross account access using role](/images/45000000-01-cross-account-access.png)

As described above, we will create an IAM role in the trusting account (the account that will give access) and then let a user in the trusted account (the account that will be granted access) assume that role.


## Create an IAM Role in the Trusting Account

a) Go to the **IAM console** then navigate to the **Roles** section. Click on the **Create role** button.

b) Select `AWS account` in **Trusted entity type**, select `Another AWS account` in **An AWS account** section and then enter the `Account ID` in **Account ID** section as shown below. 

![Select trusted entity aws iam](/images/45000000-02-select-trusted-entity.png)

Click on **Next** button at the bottom right corner.

c) In **Add permissions** section, you can select the permissions you want to grant to the role. E.g. in this case I will grant **AmazonS3ReadOnlyAccess** permission to the role that will give the user the ability to list and view the contents of any S3 bucket. Then click on **Next** button at the bottom right corner.

d) In **Role details** choose a **Role name**, e.g. `my-s3-x-account-role` and then click on **Create role** button at the bottom right corner.

## Create a Policy in the Trusted Account

a) Now we need to create a policy in the trusted account. Login with a user that has the ability to create IAM policies. 

b) Go to the **IAM console** then navigate to the **Policies** section. Click on the **Create policy** button.

c) In the **Policy editor**, choose **JSON** and paste the following code into it.

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Action": "sts:AssumeRole",
            "Resource": "arn:aws:iam::<trusting-account>:role/<role-name>"
        }
    ]
}
```

Replace `<trusting-account>` with the account ID of the trusting account and `<role-name>` with the name of the role that you created in the trusting account, e.g. `my-s3-x-account-role` above.

Then click on **Next** button at the bottom right corner.

d) On the **Review and create** page, choose a **Policy name**, e.g. `my-s3-x-account-policy`. You should see the permissions we granted above. You can optionally add tags to the policy on the same page.

e) Click on **Create policy** button at the bottom right corner.

![Trusted account policy](/images/45000000-03-trusted-account-policy.png)

## Attach the policy to a user

a) Now we need to attach the policy to a user (or group) in the trusted account. The role trusts the whole trusted account, so a user there can assume it only after this policy grants them `sts:AssumeRole`. Navigate to **Users** section in the **IAM console**.

b) Click on the name of the user you want to attach the policy to.

c) Under **Permissions** tab, click on **Add permissions** button and choose **Add permissions**.

d) On the **Add permissions** page, click on **Attach policies directly** and then select the policy you created above.

![Attach policy to user](/images/45000000-04-attach-permission.png)

e) Click on **Next**, review the change, then click on **Add permissions** button.

## Assume the role in the trusted account

a) Login to the IAM user account that needs to be granted access.

b) Click on your user name on the navigation bar in the top right corner, then click on **Switch role**. If you have turned on multi-session support, click on **Add session** and then **Switch role** instead.

c) On the **Switch Role** page,

- type the account ID (or alias) of the `trusting-account`,
- type the name of the role you created in the trusting account, e.g. `my-s3-x-account-role`,
- optionally, choose a **Display name** and **Display color**,
- then click on **Switch Role** button.

d) Now you should see the role's display name in place of your user name on the navigation bar. To return to your own user, click on the display name and then click on **Switch back**.

![Assume role in trusted account](/images/45000000-05-switch-role-success.png)
