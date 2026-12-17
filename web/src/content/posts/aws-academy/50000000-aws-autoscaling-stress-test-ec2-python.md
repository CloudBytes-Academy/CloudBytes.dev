---
title: "AWS Autoscaling explained by Stress Testing EC2 using Python"
description:
    "How to create an EC2 Auto Scaling group with a target tracking policy, then stress test it with Python and watch it scale out and in"
pubDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "aws-autoscaling-explained-by-stress-testing-ec2-using-python"
tags:
    - "aws"
    - "python"
keywords:
    - "aws"
    - "python"
    - "ec2"
    - "stress testing"
    - "autoscaling"
    - "auto scaling group"
    - "target tracking"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

Autoscaling is easy to describe and hard to picture. "AWS adds servers when load goes up and removes them when it goes down" sounds simple,
but it doesn't tell you how long it takes, what triggers it, or what you actually see while it happens.

So in this post, we will build a small Auto Scaling group using the AWS CLI, then push the CPU of its instance to 100% with a short Python
script and watch AWS launch new instances. Once the script stops, we will watch the group scale back in on its own.

If you're new to Auto Scaling, start with [A brief introduction to AWS autoscaling]({filename}37500000-introduction-autoscaling.md). It
explains the parts we use here, and shows manual and scheduled scaling.

## How does EC2 Auto Scaling work?

You need three things:

1. **Launch template**: describes the instance to launch, e.g. the AMI, the instance type, and a startup script.
2. **Auto Scaling group**: keeps a number of instances running from that template. You give it a **minimum**, a **maximum**, and a
   **desired** capacity. The group launches or terminates instances until the running count matches the desired capacity.
3. **Scaling policy**: changes the desired capacity based on a metric.

We will use a **target tracking** policy. You pick a metric and a target value, e.g. "keep the average CPU of the group at 50%", and AWS
creates the CloudWatch alarms and does the maths for you. It works like a thermostat.

Usually, an Auto Scaling group also sits behind a load balancer, but we don't need one to see scaling happen, so we'll skip it to keep the
setup (and the bill) small.

## Prerequisites

1. AWS CLI installed and configured with credentials. See
   [How to install and configure AWS CLI on Linux]({filename}12500000-aws-cli-intro.md).
2. Permission to create IAM roles, EC2 launch templates, Auto Scaling groups, and to use Systems Manager.
3. The default VPC in your region. We use it so we don't have to create a network first.

We will use `us-east-1`. Set it for the rest of the terminal session:

```bash
export AWS_REGION=us-east-1
```

<!-- prettier-ignore -->
!!! warning
    This creates real resources that cost money while they run: up to three `t3.micro` instances for about 30 minutes, with detailed monitoring turned on. T3 instances run in **unlimited** mode by default, so running the CPU at 100% adds a small surplus CPU credit charge. In total it should be a few cents, as long as you follow the Cleanup section at the end.

## Write the stress test script

Create a working directory:

```bash
mkdir asg-demo && cd asg-demo
```

The script below starts one process per CPU core, and each process runs an empty loop until the time is up. That keeps every core at 100%,
which is exactly what we want CloudWatch to see.

```python
# filename: stress.py

import argparse
import multiprocessing
import time


def burn(seconds):
    end = time.time() + seconds
    while time.time() < end:
        pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Keep every CPU core busy")
    parser.add_argument("--minutes", type=float, default=10)
    args = parser.parse_args()

    cores = multiprocessing.cpu_count()
    print(f"Stressing {cores} cores for {args.minutes} minutes")

    workers = [
        multiprocessing.Process(target=burn, args=(args.minutes * 60,))
        for _ in range(cores)
    ]
    for worker in workers:
        worker.start()
    for worker in workers:
        worker.join()

    print("Done")
```

We use processes instead of threads because a CPU-bound Python thread holds the GIL, so threads would not keep both cores of a `t3.micro`
busy.

You can try it locally first with a short run:

```bash
python3 stress.py --minutes 0.05
```

Every instance in the group needs a copy of this script. The easiest way is to write it to `/opt/stress.py` when the instance boots, using a
user data script. Create `user-data.sh` from it:

```bash
cat > user-data.sh <<EOF
#!/bin/bash
cat > /opt/stress.py <<'PY'
$(cat stress.py)
PY
EOF
```

## Create an IAM role for Systems Manager

We need to run the script on an instance. Rather than creating a key pair and opening port 22 for SSH, we'll use **Systems Manager Run
Command**. Amazon Linux 2023 already runs the SSM agent, so the instance only needs an IAM role that allows it to talk to Systems Manager.

a) Create a trust policy that lets EC2 assume the role:

```bash
cat > trust-policy.json <<'EOF'
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Principal": { "Service": "ec2.amazonaws.com" },
            "Action": "sts:AssumeRole"
        }
    ]
}
EOF
```

b) Create the role and attach the AWS managed policy `AmazonSSMManagedInstanceCore`:

```bash
aws iam create-role \
    --role-name asg-demo-ssm-role \
    --assume-role-policy-document file://trust-policy.json

aws iam attach-role-policy \
    --role-name asg-demo-ssm-role \
    --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
```

c) EC2 doesn't take a role directly. It takes an **instance profile** that contains the role:

```bash
aws iam create-instance-profile \
    --instance-profile-name asg-demo-ssm-profile

aws iam add-role-to-instance-profile \
    --instance-profile-name asg-demo-ssm-profile \
    --role-name asg-demo-ssm-role
```

A new instance profile can take a few seconds before EC2 can use it, so wait about 15 seconds before the next step.

## Create the launch template

The launch template describes the instances the group will launch. Create `lt-data.json`:

```bash
cat > lt-data.json <<EOF
{
    "ImageId": "resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64",
    "InstanceType": "t3.micro",
    "IamInstanceProfile": { "Name": "asg-demo-ssm-profile" },
    "Monitoring": { "Enabled": true },
    "UserData": "$(base64 < user-data.sh | tr -d '\n')",
    "TagSpecifications": [
        { "ResourceType": "instance", "Tags": [{ "Key": "Name", "Value": "asg-demo" }] }
    ]
}
EOF
```

The important parts are:

1. `ImageId`: instead of hard-coding an AMI ID that goes out of date, `resolve:ssm:` looks up the latest Amazon Linux 2023 AMI from a public
   Systems Manager parameter every time an instance launches.
2. `Monitoring`: turns on **detailed monitoring**, so EC2 sends CPU metrics every minute instead of every five. AWS recommends this for
   target tracking, because the policy can only react as fast as the metric arrives.
3. `UserData`: the script that writes `/opt/stress.py`. It has to be base64-encoded on a single line, which is what
   `base64 < user-data.sh | tr -d '\n'` does. It works with both the Linux and the macOS `base64`.

Now create the template:

```bash
aws ec2 create-launch-template \
    --launch-template-name asg-demo-lt \
    --launch-template-data file://lt-data.json
```

You should see output similar to below:

```json
{
    "LaunchTemplate": {
        "LaunchTemplateId": "lt-0123456789abcdef0",
        "LaunchTemplateName": "asg-demo-lt",
        "CreateTime": "2026-12-17T14:09:03+00:00",
        "CreatedBy": "arn:aws:iam::123456789012:user/<your-user>",
        "DefaultVersionNumber": 1,
        "LatestVersionNumber": 1,
        "Operator": {
            "Managed": false
        }
    }
}
```

## Create the Auto Scaling group

The group needs to know which subnets it can launch instances in. We will use the default subnets, but only in the Availability Zones that
offer `t3.micro`. Not every zone does. E.g. in my account, `us-east-1e` doesn't, and launches there would fail.

You can't just copy that zone name from me either, because AWS maps zone names like `us-east-1e` to different physical zones in different
accounts. So let's ask EC2 which zones offer `t3.micro` in your account, then pick the default subnets in those zones:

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

You should see a comma-separated list of subnet IDs, e.g. `subnet-0123456789abcdef0,subnet-0123456789abcdef1,subnet-0123456789abcdef2`.

Now create the group with a minimum of 1, a maximum of 3, and a desired capacity of 1:

```bash
aws autoscaling create-auto-scaling-group \
    --auto-scaling-group-name asg-demo \
    --launch-template 'LaunchTemplateName=asg-demo-lt,Version=$Latest' \
    --min-size 1 \
    --max-size 3 \
    --desired-capacity 1 \
    --vpc-zone-identifier "$SUBNETS" \
    --default-instance-warmup 60
```

`--default-instance-warmup 60` tells the group to ignore the metrics of a new instance for its first 60 seconds after it is in service. A
booting instance has unusual CPU usage, and you don't want that to trigger more scaling. AWS suggests starting with 300 seconds for a real
application. We use 60 because our instance has nothing to warm up.

## Add a target tracking scaling policy

Create `config.json` with the target: keep the group's average CPU at 50%.

```bash
cat > config.json <<'EOF'
{
    "TargetValue": 50.0,
    "PredefinedMetricSpecification": {
        "PredefinedMetricType": "ASGAverageCPUUtilization"
    }
}
EOF
```

Attach it to the group as a policy:

```bash
aws autoscaling put-scaling-policy \
    --auto-scaling-group-name asg-demo \
    --policy-name cpu50-target-tracking \
    --policy-type TargetTrackingScaling \
    --target-tracking-configuration file://config.json
```

The output lists two CloudWatch alarms that AWS created for you:

```json
{
    "PolicyARN": "arn:aws:autoscaling:us-east-1:123456789012:scalingPolicy:a27388c3-c25d-4d06-a0c3-a5896b623044:autoScalingGroupName/asg-demo:policyName/cpu50-target-tracking",
    "Alarms": [
        {
            "AlarmName": "TargetTracking-asg-demo-AlarmHigh-9e26864e-191d-46a7-ae47-de0c3467b4e7",
            "AlarmARN": "arn:aws:cloudwatch:us-east-1:123456789012:alarm:TargetTracking-asg-demo-AlarmHigh-9e26864e-191d-46a7-ae47-de0c3467b4e7"
        },
        {
            "AlarmName": "TargetTracking-asg-demo-AlarmLow-ed909a62-b93b-49b3-a767-d92ab867f466",
            "AlarmARN": "arn:aws:cloudwatch:us-east-1:123456789012:alarm:TargetTracking-asg-demo-AlarmLow-ed909a62-b93b-49b3-a767-d92ab867f466"
        }
    ]
}
```

Let's look at what they do:

```bash
aws cloudwatch describe-alarms \
    --alarm-name-prefix TargetTracking-asg-demo \
    --query 'MetricAlarms[].{Name:AlarmName,Threshold:Threshold,Op:ComparisonOperator,Period:Period,Eval:EvaluationPeriods,Datapoints:DatapointsToAlarm,Stat:Statistic}' \
    --output table
```

```text
------------------------------------------------------------------------------------------------------------------------------------------------------------
|                                                                      DescribeAlarms                                                                      |
+------------+-------+--------------------------------------------------------------------------+-----------------------+---------+----------+-------------+
| Datapoints | Eval  |                                  Name                                    |          Op           | Period  |  Stat    |  Threshold  |
+------------+-------+--------------------------------------------------------------------------+-----------------------+---------+----------+-------------+
|  None      |  3    |  TargetTracking-asg-demo-AlarmHigh-9e26864e-191d-46a7-ae47-de0c3467b4e7  |  GreaterThanThreshold |  60     |  Average |  50.0       |
|  None      |  15   |  TargetTracking-asg-demo-AlarmLow-ed909a62-b93b-49b3-a767-d92ab867f466   |  LessThanThreshold    |  60     |  Average |  45.0       |
+------------+-------+--------------------------------------------------------------------------+-----------------------+---------+----------+-------------+
```

This table explains most of the behaviour we'll see:

1. **AlarmHigh** fires when the group's average CPU is above 50% for **3** one-minute periods in a row (`Eval` is 3, `Period` is 60
   seconds). That triggers a scale out.
2. **AlarmLow** fires when the average CPU is below a lower threshold (45% here) for **15** one-minute periods in a row. That triggers a
   scale in. AWS picks this threshold itself, and as we'll see later, it can change.

Scaling out is quick and scaling in is slow on purpose. Launching an instance too early costs a little money. Removing one too early can
take your application down.

<!-- prettier-ignore -->
!!! warning
    Don't edit or delete these alarms yourself. They belong to the scaling policy, and AWS deletes them when you delete the policy.

## Stress test the instance

First, check that the instance is running and get its ID:

```bash
INSTANCE_ID=$(aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names asg-demo \
    --query 'AutoScalingGroups[0].Instances[0].InstanceId' \
    --output text) && \
echo $INSTANCE_ID
```

Then check that it has registered with Systems Manager. It can take a minute after launch. Wait until you see `Online`:

```bash
aws ssm describe-instance-information \
    --filters "Key=InstanceIds,Values=$INSTANCE_ID" \
    --query 'InstanceInformationList[0].PingStatus' \
    --output text
```

Now run the stress script on the instance for 10 minutes:

```bash
COMMAND_ID=$(aws ssm send-command \
    --instance-ids $INSTANCE_ID \
    --document-name AWS-RunShellScript \
    --parameters 'commands=["python3 /opt/stress.py --minutes 10"]' \
    --query 'Command.CommandId' \
    --output text) && \
echo $COMMAND_ID
```

`send-command` returns straight away. The script keeps running on the instance.

## Watch it scale out

Run the following command every minute or so to see the desired capacity and the instances in the group:

```bash
aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names asg-demo \
    --query 'AutoScalingGroups[0].{Desired:DesiredCapacity,Instances:Instances[].[InstanceId,LifecycleState]}'
```

To see why the group changed, look at its scaling activities:

```bash
aws autoscaling describe-scaling-activities \
    --auto-scaling-group-name asg-demo \
    --query 'Activities[].[StartTime,Description,Cause]' \
    --output text
```

Each activity has a `Cause` that tells you exactly which alarm changed the desired capacity. Here are the two scale-out activities from my
run:

```text
2026-12-17T14:16:51.526000+00:00	Launching a new EC2 instance: i-0ccccccccccccccc3	At 2026-12-17T14:16:42Z a monitor alarm TargetTracking-asg-demo-AlarmHigh-9e26864e-191d-46a7-ae47-de0c3467b4e7 in state ALARM triggered policy cpu50-target-tracking changing the desired capacity from 2 to 3.  At 2026-12-17T14:16:49Z an instance was started in response to a difference between desired and actual capacity, increasing the capacity from 2 to 3.
2026-12-17T14:14:52.040000+00:00	Launching a new EC2 instance: i-0bbbbbbbbbbbbbbb2	At 2026-12-17T14:14:42Z a monitor alarm TargetTracking-asg-demo-AlarmHigh-9e26864e-191d-46a7-ae47-de0c3467b4e7 in state ALARM triggered policy cpu50-target-tracking changing the desired capacity from 1 to 2.  At 2026-12-17T14:14:50Z an instance was started in response to a difference between desired and actual capacity, increasing the capacity from 1 to 2.
```

The group went up by two instances, not one. To see why, look at the metric the policy is tracking, the group's average CPU, one value per
minute:

```bash
aws cloudwatch get-metric-statistics \
    --namespace AWS/EC2 \
    --metric-name CPUUtilization \
    --dimensions Name=AutoScalingGroupName,Value=asg-demo \
    --start-time 2026-12-17T14:08:00Z \
    --end-time 2026-12-17T14:39:00Z \
    --period 60 \
    --statistics Average SampleCount \
    --query 'sort_by(Datapoints,&Timestamp)[].[Timestamp,Average,SampleCount]' \
    --output text
```

Change the start and end times to match your own test. `SampleCount` is the number of instances that reported a value for that minute. Here
is the start of my run, with the times in UTC and the values rounded:

| Minute | Average CPU | Instances reporting | What happened                                                  |
| ------ | ----------- | ------------------- | -------------------------------------------------------------- |
| 14:10  | 47%         | 1                   | The script started at 14:09:54, part way through the minute    |
| 14:11  | 100%        | 1                   |                                                                |
| 14:12  | 100%        | 1                   |                                                                |
| 14:13  | 100%        | 1                   | Third minute above 50%                                         |
| 14:14  | 100%        | 1                   | At 14:14:42 AlarmHigh fires, desired capacity goes from 1 to 2 |
| 14:15  | 98%         | 1                   | The second instance is still booting and doesn't report yet    |
| 14:16  | 50.18%      | 2                   | At 14:16:42 desired goes from 2 to 3                           |
| 14:17  | 33%         | 3                   |                                                                |
| 14:18  | 33%         | 3                   | At 14:18:42 AlarmHigh goes back to OK                          |

Three things stand out:

1. It took about **5 minutes** from the start of the load to the first scale out: CloudWatch needs 3 one-minute values above 50%, and the
   first minute was only partly busy.
2. The group went to 3 even though, with one busy instance out of two, an average of 50% should have been enough. Notice the lag: the alarm
   fired at 14:14:42 on the values for 14:11 to 14:13. In the same way, when the policy added the third instance at 14:16:42, the newest
   value it had was most likely the one for 14:15. In that minute only the first instance reported, at 98%, so to the policy the group of
   two still looked like it was running at almost 100%. Only the maximum of 3 stopped it from going further, which is why you should always
   set a sensible `--max-size`.
3. The first minute with both instances reporting, 14:16, came in at **50.18%**, just over the target. That's why AlarmHigh stayed in
   `ALARM` until 14:18:42, when the 33% minutes started to count.

You can also check whether the stress script has finished:

```bash
aws ssm get-command-invocation \
    --command-id $COMMAND_ID \
    --instance-id $INSTANCE_ID \
    --query '{Status:Status,Output:StandardOutputContent}'
```

Once it's done, you should see:

```json
{
    "Status": "Success",
    "Output": "Stressing 2 cores for 10.0 minutes\nDone\n"
}
```

## Watch it scale back in

The script stops after 10 minutes, at about 14:20 in my run. From 14:21 onwards, the average CPU stayed close to 0%. Now there is nothing to
do but wait, because scaling in is deliberately slow. Here is what happened next, from the alarm history and the scaling activities:

| Time (UTC) | What happened                                                     |
| ---------- | ----------------------------------------------------------------- |
| 14:32:19   | AlarmLow fires                                                    |
| 14:35:19   | Desired capacity goes from 3 to 2, one instance is terminated     |
| 14:36:19   | Desired capacity goes from 2 to 1, another instance is terminated |
| 14:37:37   | Only one instance is left, back at the minimum                    |

AlarmLow fired about 12 minutes after the load stopped, not 15. That's because it counts low-CPU minutes, not minutes since the load
stopped. From 14:17 the average was already 33%, one busy instance out of three, which was below the alarm's threshold. Count 15 minutes
from 14:17 and you get to 14:32.

Notice also that the group removed **one instance at a time**, a minute apart. The scale-in activities show the same kind of `Cause`:

```text
2026-12-17T14:36:25.264000+00:00	Terminating EC2 instance: i-0aaaaaaaaaaaaaaa1	At 2026-12-17T14:36:19Z a monitor alarm TargetTracking-asg-demo-AlarmLow-ed909a62-b93b-49b3-a767-d92ab867f466 in state ALARM triggered policy cpu50-target-tracking changing the desired capacity from 2 to 1.  At 2026-12-17T14:36:25Z an instance was taken out of service in response to a difference between desired and actual capacity, shrinking the capacity from 2 to 1.  At 2026-12-17T14:36:25Z instance i-0aaaaaaaaaaaaaaa1 was selected for termination.
2026-12-17T14:35:25.237000+00:00	Terminating EC2 instance: i-0bbbbbbbbbbbbbbb2	At 2026-12-17T14:35:19Z a monitor alarm TargetTracking-asg-demo-AlarmLow-ed909a62-b93b-49b3-a767-d92ab867f466 in state ALARM triggered policy cpu50-target-tracking changing the desired capacity from 3 to 2.  At 2026-12-17T14:35:24Z an instance was taken out of service in response to a difference between desired and actual capacity, shrinking the capacity from 3 to 2.  At 2026-12-17T14:35:25Z instance i-0bbbbbbbbbbbbbbb2 was selected for termination.
```

One more thing: if you run the `describe-alarms` command again now, AlarmLow's threshold is no longer 45. You can see when it changed in the
alarm's history:

```bash
aws cloudwatch describe-alarm-history \
    --alarm-name <AlarmLow name> \
    --query 'AlarmHistoryItems[].[Timestamp,HistoryItemType,HistorySummary]' \
    --output text
```

In my run, AWS updated AlarmLow at 14:14:42, the same moment as the first scale out, and the threshold was 35 from then on. AWS manages this
threshold itself, which is one more reason not to edit these alarms by hand.

In total, the test ran three `t3.micro` instances, none of them for more than half an hour.

## Cleanup

Delete everything in the reverse order of creation.

a) Delete the Auto Scaling group. `--force-delete` terminates its instances as well, and deleting the group also deletes its scaling policy
and the two CloudWatch alarms:

```bash
aws autoscaling delete-auto-scaling-group \
    --auto-scaling-group-name asg-demo \
    --force-delete
```

b) Delete the launch template:

```bash
aws ec2 delete-launch-template --launch-template-name asg-demo-lt
```

c) Remove the role from the instance profile, then delete both:

```bash
aws iam remove-role-from-instance-profile \
    --instance-profile-name asg-demo-ssm-profile \
    --role-name asg-demo-ssm-role

aws iam delete-instance-profile --instance-profile-name asg-demo-ssm-profile

aws iam detach-role-policy \
    --role-name asg-demo-ssm-role \
    --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore

aws iam delete-role --role-name asg-demo-ssm-role
```

d) Finally, check that nothing is left. The group deletion takes a minute or two while the instances terminate:

```bash
aws autoscaling describe-auto-scaling-groups \
    --auto-scaling-group-names asg-demo \
    --query 'AutoScalingGroups[].AutoScalingGroupName'

aws ec2 describe-instances \
    --filters "Name=tag:Name,Values=asg-demo" "Name=instance-state-name,Values=pending,running,stopping,stopped" \
    --query 'Reservations[].Instances[].InstanceId'

aws cloudwatch describe-alarms \
    --alarm-name-prefix TargetTracking-asg-demo \
    --query 'MetricAlarms[].AlarmName'
```

Each command should print an empty list, `[]`.

You can also delete the local `asg-demo` directory now.
