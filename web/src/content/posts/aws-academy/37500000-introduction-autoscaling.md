---
title: "A brief introduction to AWS autoscaling"
description:
    "What EC2 Auto Scaling is, how launch templates, Auto Scaling groups and scaling policies fit together, and how to create an Auto
    Scaling group using the AWS Console and the AWS CLI"
pubDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "a-brief-introduction-to-aws-autoscaling"
tags:
    - "aws"
keywords:
    - "aws"
    - "ec2"
    - "autoscaling"
    - "auto scaling group"
    - "launch template"
    - "scheduled scaling"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Amazon EC2 Auto Scaling is a service that automatically adds and removes EC2 instances, so that you have enough servers to handle the demand
on your application, but not so many that you pay for idle machines.

In this post, we'll look at why autoscaling exists, the parts you need to configure, and then create an Auto Scaling group using both the
AWS Console and the AWS CLI.

## What is autoscaling?

Demand on most applications isn't flat. E.g. consider Uber in New York City. The chart below shows the average number of Uber pickups in
each hour of the day in September 2014:

![Average Uber pickups per hour in New York City, September 2014](/images/37500000-01-uber-pickups-by-hour-sep-2014.png)

The data comes from the NYC Taxi & Limousine Commission trip records that FiveThirtyEight obtained and
[published on GitHub](https://github.com/fivethirtyeight/uber-tlc-foil-response). Between 2 and 4 AM there were about 360 pickups an hour.
At 6 PM there were about 2,500. That's a 7-fold difference within the same day.

From a technical standpoint, that means the evening needs about 7 times the compute power of the early morning. Without autoscaling, Uber
would have to choose between:

1. **Plan for the peak**: run enough servers for 6 PM all day long. Most of those servers sit idle for most of the day, and you pay for them
   anyway.
2. **Plan for the trough**: run enough servers for 3 AM. That's cheap, but the application can't keep up from early morning onwards, and
   customers are turned away.
3. **Plan for somewhere in between**: you still pay for idle servers at night, and you still can't serve everyone in the evening peak.

What if you could have more servers in the evening and fewer at night, and only pay for what you use? That's what autoscaling does. As the
load grows, it adds instances, and as the load drops, it removes them:

![Autoscaling adds instances as the number of users grows](/images/37500000-autoscaling-process.gif)

## How does AWS autoscaling work?

EC2 Auto Scaling needs the following:

1. **Launch template**: describes the instance to launch: the AMI, the instance type, the security groups, a key pair, a startup script, and
   so on. Every instance that Auto Scaling launches is created from it.
2. **Auto Scaling group**: the collection of instances that are managed together. It keeps the number of running instances at the group's
   **desired capacity**, and it replaces instances that fail.
3. **Scaling policy or schedule** (optional): changes the desired capacity automatically. Without one, the group simply keeps a fixed number
   of instances running.
4. **Load balancer** (optional): typically, an Auto Scaling group sits behind an Application Load Balancer. The group registers each new
   instance with the load balancer's **target group**, so traffic is spread across all of them.

**Use launch templates, not launch configurations.** Older guides use launch configurations. AWS no longer recommends them: they don't
support any EC2 instance type released after January 1, 2023, and accounts created on or after October 1, 2024 can't create them at all. See
[Auto Scaling launch configurations](https://docs.aws.amazon.com/autoscaling/ec2/userguide/launch-configurations.html) in the AWS
documentation.

The Auto Scaling group has three capacity settings:

![Minimum size, desired capacity and maximum size of an Auto Scaling group](/images/37500000-02-autoscaling-terms.png)

1. **Minimum size**: the group never goes below this number of instances.
2. **Maximum size**: the group never goes above this number, however high the load gets. This also caps your bill.
3. **Desired capacity**: the number of instances the group runs right now. Scaling means changing this number, either by hand or
   automatically, somewhere between the minimum and the maximum.

There are several ways to change the desired capacity:

1. **Manual scaling**: you change the desired capacity yourself.
2. **Scheduled scaling**: the desired capacity changes at a date and time you set, e.g. every evening at 4 PM. This suits predictable
   patterns like the Uber chart above.
3. **Dynamic scaling**: the desired capacity changes based on a CloudWatch metric, such as average CPU. There are three types of dynamic
   scaling policy: **target tracking** (keep a metric at a target value, e.g. 50% CPU), **step scaling** (scale by different amounts
   depending on how far a metric is from its threshold), and **simple scaling** (scale by one fixed amount, then wait for a cooldown).
4. **Predictive scaling**: Auto Scaling analyses the history of your load to find daily and weekly patterns, and adds capacity in advance.

## How to create an Auto Scaling group?

We will create the same small Auto Scaling group in two ways:

1. [Using the AWS Console](#create-an-auto-scaling-group-using-the-aws-console)
2. [Using the AWS CLI](#create-an-auto-scaling-group-using-the-aws-cli)

Both use the default VPC and the `t3.micro` instance type, with no load balancer.

### Create an Auto Scaling group using the AWS Console

#### Step 1: Create a launch template

a) Open the EC2 console, choose your region, then click on **Launch Templates** under **Instances** in the left navigation panel.

b) Click on **Create launch template**.

c) Enter a **Launch template name**, e.g. `intro-asg-lt`, and tick the **Auto Scaling guidance** check box. With it, the console helps you
fill in the template for use with Auto Scaling.

d) Under **Application and OS Images (Amazon Machine Image)**, choose **Amazon Linux**, then the latest **Amazon Linux 2023** AMI.

e) Under **Instance type**, choose `t3.micro`.

f) Under **Key pair (login)**, choose a key pair if you want to SSH into the instances. You don't need one for this tutorial.

g) Under **Network settings**, don't choose a subnet. If you open **Advanced network configuration**, keep the subnet set to **Don't include
in launch template**. The Auto Scaling group chooses the subnets, and you can't set them in the launch template.

h) Click on **Create launch template**.

#### Step 2: Create the Auto Scaling group

a) Click on **Auto Scaling Groups** at the bottom of the left navigation panel, then click on **Create Auto Scaling group**.

b) **Choose launch template or configuration**: enter a name for the group, e.g. `intro-asg`, and choose the `intro-asg-lt` launch template.
Click on **Next**.

c) **Choose instance launch options**: choose the default VPC, then choose subnets in two or more Availability Zones. Spreading the group
across zones keeps it running if one zone has a problem. Click on **Next**.

d) **Integrate with other services**: this is where you attach a load balancer. Leave it set to **No load balancer** and click on **Next**.

e) **Configure group size and scaling**: set **Desired capacity** to 1. Under **Scaling limits**, set **Min desired capacity** to 1 and
**Max desired capacity** to 3. Leave automatic scaling off for now and click on **Next**.

f) Skip **Add notifications** and **Add tags** by clicking on **Next**.

g) **Review** the settings, then click on **Create Auto Scaling group**.

Within a minute or two, the group launches one instance. Select the group, and you can see the instance on the **Instance management** tab.

To scale it manually, select the group, and on the **Details** tab, click on **Edit** in **Group details**. Change **Desired capacity** and
click on **Update**.

To delete it, select the group, click on **Actions** > **Delete**, type `delete` to confirm, and click on **Delete**. Deleting the group
also terminates its instances. Then delete the launch template from the **Launch Templates** page.

### Create an Auto Scaling group using the AWS CLI

You need the AWS CLI installed and configured. See [How to install and configure AWS CLI on Linux]({filename}12500000-aws-cli-intro.md).
We'll use `us-east-1`:

```bash
export AWS_REGION=us-east-1
```

#### Step 1: Create a launch template

```bash
aws ec2 create-launch-template \
    --launch-template-name intro-asg-lt \
    --launch-template-data '{
        "ImageId": "resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64",
        "InstanceType": "t3.micro",
        "TagSpecifications": [
            { "ResourceType": "instance", "Tags": [{ "Key": "Name", "Value": "intro-asg" }] }
        ]
    }'
```

Instead of a hard-coded AMI ID, which goes out of date, `resolve:ssm:` looks up the latest Amazon Linux 2023 AMI from a public Systems
Manager parameter each time an instance launches.

You should see output similar to below:

```json
{
    "LaunchTemplate": {
        "LaunchTemplateId": "lt-0123456789abcdef0",
        "LaunchTemplateName": "intro-asg-lt",
        "CreateTime": "2026-12-17T15:46:33+00:00",
        "CreatedBy": "arn:aws:iam::123456789012:user/<your-user>",
        "DefaultVersionNumber": 1,
        "LatestVersionNumber": 1,
        "Operator": {
            "Managed": false
        }
    }
}
```

#### Step 2: Choose the subnets

We will use the default subnets, but only in the Availability Zones that offer `t3.micro`, because not every zone does. Ask EC2 which zones
offer it, then pick the default subnets in those zones:

```bash
ZONES=$(aws ec2 describe-instance-type-offerings \
    --location-type availability-zone \
    --filters "Name=instance-type,Values=t3.micro" \
    --query 'InstanceTypeOfferings[].Location' \
    --output text | tr '\t' ',') && \
SUBNETS=$(aws ec2 describe-subnets \
    --filters "Name=default-for-az,Values=true" "Name=availability-zone,Values=$ZONES" \
    --query 'Subnets[].SubnetId' \
    --output text | tr '\t' ',') && \
echo $SUBNETS
```

You should see a comma-separated list of subnet IDs, e.g. `subnet-e223aebe,subnet-f3fe84fc,subnet-f2129ddc,subnet-0b0a5941,subnet-130e8e74`.

#### Step 3: Create the Auto Scaling group

Create the group with a minimum of 1, a maximum of 3, and a desired capacity of 1:

```bash
aws autoscaling create-auto-scaling-group \
    --auto-scaling-group-name intro-asg \
    --launch-template 'LaunchTemplateName=intro-asg-lt,Version=$Latest' \
    --min-size 1 \
    --max-size 3 \
    --desired-capacity 1 \
    --vpc-zone-identifier "$SUBNETS"
```

The command prints nothing when it succeeds. Check the group after a few seconds:

```bash
aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names intro-asg \
    --query 'AutoScalingGroups[0].{Min:MinSize,Max:MaxSize,Desired:DesiredCapacity,Instances:Instances[].[InstanceId,AvailabilityZone,LifecycleState]}'
```

```json
{
    "Min": 1,
    "Max": 3,
    "Desired": 1,
    "Instances": [["i-0aaaaaaaaaaaaaaa1", "us-east-1f", "InService"]]
}
```

#### Step 4: Scale the group manually

Change the desired capacity to 2:

```bash
aws autoscaling set-desired-capacity \
    --auto-scaling-group-name intro-asg \
    --desired-capacity 2
```

Run the same `describe-auto-scaling-groups` command again. In my case, the second instance was in service within 30 seconds, in a different
Availability Zone. Auto Scaling spreads instances across the zones of the group:

```json
{
    "Min": 1,
    "Max": 3,
    "Desired": 2,
    "Instances": [
        ["i-0bbbbbbbbbbbbbbb2", "us-east-1a", "InService"],
        ["i-0aaaaaaaaaaaaaaa1", "us-east-1f", "InService"]
    ]
}
```

#### Step 5: Scale the group on a schedule

The Uber chart showed a pattern that repeats every day, which is exactly what scheduled scaling is for. A scheduled action sets the group's
capacity at a date and time.

Let's first create a one-time action that sets the desired capacity to 3, five minutes from now. With the AWS CLI, a one-time start time
must be in UTC. The `date` command below is the GNU version that comes with Linux and WSL2:

```bash
START_TIME=$(date -u -d '+5 minutes' +%Y-%m-%dT%H:%M:00Z) && echo $START_TIME

aws autoscaling put-scheduled-update-group-action \
    --auto-scaling-group-name intro-asg \
    --scheduled-action-name scale-to-3-once \
    --start-time "$START_TIME" \
    --desired-capacity 3
```

For a repeating pattern, use `--recurrence` with a cron expression (minute, hour, day of month, month, day of week). Recurring schedules run
in UTC unless you set `--time-zone` to an IANA time zone name. The following two actions scale the group up to 3 at 4 PM New York time every
day, and back down to 1 at 11 PM:

```bash
aws autoscaling put-scheduled-update-group-action \
    --auto-scaling-group-name intro-asg \
    --scheduled-action-name evening-peak \
    --recurrence "0 16 * * *" \
    --time-zone "America/New_York" \
    --desired-capacity 3

aws autoscaling put-scheduled-update-group-action \
    --auto-scaling-group-name intro-asg \
    --scheduled-action-name overnight-low \
    --recurrence "0 23 * * *" \
    --time-zone "America/New_York" \
    --desired-capacity 1
```

List the scheduled actions:

```bash
aws autoscaling describe-scheduled-actions \
    --auto-scaling-group-name intro-asg \
    --query 'ScheduledUpdateGroupActions[].[ScheduledActionName,Recurrence,TimeZone,StartTime,DesiredCapacity]' \
    --output table
```

```text
-----------------------------------------------------------------------------------------
|                               DescribeScheduledActions                                |
+-----------------+-------------+-------------------+-----------------------------+-----+
|  scale-to-3-once|  None       |  None             |  2026-12-17T15:52:00+00:00  |  3  |
|  evening-peak   |  0 16 * * * |  America/New_York |  2026-12-17T21:00:00+00:00  |  3  |
|  overnight-low  |  0 23 * * * |  America/New_York |  2026-12-18T04:00:00+00:00  |  1  |
+-----------------+-------------+-------------------+-----------------------------+-----+
```

Notice that AWS shows the next run of each recurring action in UTC. 4 PM in New York is 21:00 UTC in December.

Once the one-time action's start time has passed, look at the group's scaling activities:

```bash
aws autoscaling describe-scaling-activities \
    --auto-scaling-group-name intro-asg \
    --query 'Activities[].[StartTime,StatusCode,Cause]' \
    --output text
```

```text
2026-12-17T15:52:15.909000+00:00	Successful	At 2026-12-17T15:52:03Z the scheduled action scale-to-3-once executed. Setting desired capacity from 2 to 3.  At 2026-12-17T15:52:03Z a scheduled action update of AutoScalingGroup constraints to min: 1, max: 3, desired: 3 changing the desired capacity from 2 to 3.  At 2026-12-17T15:52:14Z an instance was started in response to a difference between desired and actual capacity, increasing the capacity from 2 to 3.
2026-12-17T15:52:03.046000+00:00	Successful
2026-12-17T15:47:19.516000+00:00	Successful	At 2026-12-17T15:47:13Z a user request explicitly set group desired capacity changing the desired capacity from 1 to 2.  At 2026-12-17T15:47:17Z an instance was started in response to a difference between desired and actual capacity, increasing the capacity from 1 to 2.
2026-12-17T15:46:45.974000+00:00	Successful	At 2026-12-17T15:46:41Z a user request created an AutoScalingGroup changing the desired capacity from 0 to 1.  At 2026-12-17T15:46:44Z an instance was started in response to a difference between desired and actual capacity, increasing the capacity from 0 to 1.
```

The newest activity is at the top. The `Cause` of each one tells you what changed the desired capacity: creating the group, our
`set-desired-capacity` command, and then the `scale-to-3-once` scheduled action at 15:52:03 UTC, the start time we gave it. The second line,
with no cause, is the scheduled action itself.

The one-time action has done its job, so it's gone from the list. The two recurring actions stay until you delete them:

```text
---------------------------------------------------------------------------------------
|                              DescribeScheduledActions                               |
+---------------+-------------+-------------------+-----------------------------+-----+
|  evening-peak |  0 16 * * * |  America/New_York |  2026-12-17T21:00:00+00:00  |  3  |
|  overnight-low|  0 23 * * * |  America/New_York |  2026-12-18T04:00:00+00:00  |  1  |
+---------------+-------------+-------------------+-----------------------------+-----+
```

And the group now runs 3 instances, one in each of three Availability Zones:

```json
{
    "Min": 1,
    "Max": 3,
    "Desired": 3,
    "Instances": [
        ["i-0ccccccccccccccc3", "us-east-1b", "InService"],
        ["i-0bbbbbbbbbbbbbbb2", "us-east-1a", "InService"],
        ["i-0aaaaaaaaaaaaaaa1", "us-east-1f", "InService"]
    ]
}
```

#### Step 6: Cleanup

Delete the Auto Scaling group. `--force-delete` terminates its instances too, and deleting the group also deletes its scheduled actions:

```bash
aws autoscaling delete-auto-scaling-group \
    --auto-scaling-group-name intro-asg \
    --force-delete
```

Then delete the launch template:

```bash
aws ec2 delete-launch-template --launch-template-name intro-asg-lt
```

Finally, check that nothing is left. The group deletion takes a minute or two while the instances terminate:

```bash
aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names intro-asg \
    --query 'AutoScalingGroups[].AutoScalingGroupName'

aws ec2 describe-instances \
    --filters "Name=tag:Name,Values=intro-asg" "Name=instance-state-name,Values=pending,running,stopping,stopped" \
    --query 'Reservations[].Instances[].InstanceId'
```

Both commands should print an empty list, `[]`.

## What next?

So far we've changed the capacity by hand and on a schedule. To see dynamic scaling in action, where AWS adds instances because the load
went up, follow
[AWS Autoscaling explained by Stress Testing EC2 using Python]({filename}50000000-aws-autoscaling-stress-test-ec2-python.md). In it, we push
an instance's CPU to 100% with a short Python script and watch a target tracking policy scale the group out and back in.
