---
title: "Running a Web Server in a Private Subnet secured"
description:
    "How to run a web server in a private subnet behind an internet-facing Application Load Balancer, with Session Manager access, using AWS
    CDK in Python."
pubDate: "2025-06-20"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "running-a-web-server-in-a-private-subnet-secured"
tags:
    - "aws"
    - "cdk"
    - "python"
keywords:
    - "vpc"
    - "public"
    - "private"
    - "subnet"
    - "network"
    - "secure"
    - "security"
    - "load balancer"
    - "session manager"
    - "aws"
    - "cdk"
    - "python"
author: "Rehan Haider"
authorSlug: "rehan-haider"
series: "AWS CDK"
seriesIndex: 3100
---

The traditional way to run applications in data centres was to create a 3-tier architecture with:

1. **Web Tier**: Typically placed in a DMZ (Demilitarized Zone) that exposed the servers to the internet
2. **Application Tier & Database Tier**: Typically placed behind firewalls, not exposed to the internet, and requiring authentication

![Traditional 3-Tier Architecture](/images/50003100-01-traditional-dc-3-tier.png)

The web servers in the DMZ were one of the weakest links in the security posture of any organisation. With the cloud, it doesn't need to be
that way.

In this article, we will run a web server in a private subnet, with no public IP address, and still serve a web page to the internet. We
will also connect to it for management without SSH keys, an open port 22, or a bastion host.

## Modern 3-Tier Architecture

We keep the same 3 tiers, web, app and database, but put the servers of all 3 tiers behind the "firewall" in private subnets. The only
things in the public subnet are an internet-facing load balancer, which forwards web traffic to the web servers, and NAT gateways, which let
the servers reach external services such as OS updates, security patches, APIs, etc.

So in each Availability Zone, the VPC has 4 subnets: 1 public subnet, 2 private subnets (Web and App) and 1 isolated subnet (DB). With 2
Availability Zones, that's 8 subnets in total. The web servers are not exposed to the internet, they don't even have a public IP address.

![Modern 3-Tier Architecture](/images/50003100-02-modern-3-tier-archtiecture.png)

In the diagram, the database subnet is labelled "Private subnet (DB)". In the code below, we make it an **isolated** subnet. An isolated
subnet has no route to the internet at all, not even through a NAT gateway, which is what you usually want for databases. The second load
balancer between the web and app tiers shows where an internal load balancer would go. We won't build it in this article.

### Accessing the Web Server

1. **Web Traffic**: Web traffic on port 80 goes to the load balancer. The load balancer acts like a reverse proxy and forwards each request
   to a web server in the private subnet, so the web server doesn't need a public IP address. In this article, we only use HTTP. For HTTPS,
   you would add a listener on port 443 with a certificate from AWS Certificate Manager.
2. **Management Access**: We will use
   [AWS Systems Manager Session Manager](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html). It gives you a
   shell on the instance from the AWS CLI or the AWS Console. There are no SSH keys to manage, no inbound port to open, and no bastion host
   to patch. Access is controlled with IAM, and every session start is recorded in CloudTrail. The instance only needs:
    - The SSM Agent, which comes preinstalled on Amazon Linux 2023.
    - An IAM role that allows it to talk to Systems Manager, i.e. the AWS managed policy `AmazonSSMManagedInstanceCore`.
    - Outbound HTTPS access to the Systems Manager endpoints. In our case, through the NAT gateway.

If you need a real SSH connection, e.g. to copy files with `scp`, use an
[EC2 Instance Connect Endpoint](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/connect-with-ec2-instance-connect-endpoint.html)
instead. It also works without a public IP address or a bastion host, but the instance's security group has to allow port 22 from the
endpoint.

If you must use a bastion host, connect through it with `ssh -J` (`ProxyJump`) rather than SSH agent forwarding (`ssh -A`). The `ssh` manual
warns that anyone who can bypass file permissions on the bastion, e.g. root, can use your forwarded agent to authenticate as you, and
suggests a jump host as the safer alternative. With `ProxyJump`, your keys and your agent never leave your machine.

## Scenario

To simplify the demonstration, we will limit ourselves to the web tier only. We will run one web server in the Web subnet of each
Availability Zone, and leave the App and DB subnets empty. If we can open the web page from the internet while the servers are in private
subnets with no public IP address, we have achieved our goal.

![Project Scenario](/images/50003100-03-project-scenario.png)

## Running the Web Server in a Private Subnet

### 1. Prerequisites

1. Ensure that you have [AWS CDK and SAM CLI installed]({filename}00000100-cdk-installing-cdk-sam-cli.md).
2. If needed [create a new CDK application]({filename}50000020-cdk-new-app.md).
3. AWS CLI installed and configured with credentials. See
   [How to install and configure AWS CLI on Linux]({filename}12500000-aws-cli-intro.md).
4. To open an interactive session from the AWS CLI, install the
   [Session Manager plugin for the AWS CLI](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-working-with-install-plugin.html).
   You don't need it to use Session Manager from the AWS Console.

<!-- prettier-ignore -->
!!! warning
    This stack creates real resources that cost money while they exist: 2 NAT gateways with their Elastic IPs, an Application Load Balancer and 2 `t3.micro` instances. NAT gateways and load balancers are billed for every hour they exist, even if nothing uses them. Follow the [Clean up](#clean-up) section as soon as you are done.

### 2. Create the VPC

First we create a VPC with 4 subnet groups: Public, Web (private), App (private) and DB (isolated). We modify the approach from the previous
article on [how to create a 3-tier VPC with public, private and isolated subnets]({filename}50003000-cdk-vpc-3-tier.md) to add a second
private subnet group.

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    Stack,
    aws_ec2 as ec2,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # Define the VPC with a public subnet and three tiers
        vpc = ec2.Vpc(
            self,
            "MyDemoVPC",
            max_azs=2,  # Default is 3 (2 for environment-agnostic stacks)
            subnet_configuration=[
                # 👇🏽 Public Subnets (Load Balancer & NAT Gateways)
                ec2.SubnetConfiguration(
                    name="Public",
                    subnet_type=ec2.SubnetType.PUBLIC,
                    cidr_mask=24,
                ),
                # 👇🏽 Private Subnets (Web Tier)
                ec2.SubnetConfiguration(
                    name="Web",
                    subnet_type=ec2.SubnetType.PRIVATE_WITH_EGRESS,
                    cidr_mask=24,
                ),
                # 👇🏽 Private Subnets (App Tier)
                ec2.SubnetConfiguration(
                    name="App",
                    subnet_type=ec2.SubnetType.PRIVATE_WITH_EGRESS,
                    cidr_mask=24,
                ),
                # 👇🏽 Isolated Subnets (Database Tier)
                ec2.SubnetConfiguration(
                    name="DB",
                    subnet_type=ec2.SubnetType.PRIVATE_ISOLATED,
                    cidr_mask=24,
                ),
            ],
        )
```

Each `name` must be unique. CDK uses it to name the subnets it creates, e.g. `WebSubnet1` and `WebSubnet2`, and to find the subnets again
later. If you give both private subnet groups the same name, e.g. `Private`, `cdk synth` fails with:

```text
RuntimeError: There is already a Construct with name 'PrivateSubnet1' in Vpc2 [MyDemoVPC]
```

This creates the resources in the resource map below: 8 subnets, 1 internet gateway and 2 NAT gateways:

![Resource Map](/images/50003100-04-vpc-resource-map.png)

### 3. Create the Web Servers

Now we add the load balancer and the web servers to the same stack. Let's go through the pieces first, the complete file is at the end of
this section.

a) **Load balancer**: An internet-facing Application Load Balancer in the public subnets. It is the only thing in the stack that is
reachable from the internet.

b) **Security group**: The web servers get their own security group. The only inbound rule allows port 80 from the load balancer's security
group. There is no rule for port 22, and nothing allows traffic from the internet directly.

c) **User data**: When the instance boots for the first time, it installs Apache (`httpd`) and writes a page that shows the hostname and the
Availability Zone of the server that answered. Installing a package needs internet access, which the instance gets through the NAT gateway.

d) **Web servers**: One `t3.micro` instance running Amazon Linux 2023 in each Web subnet, i.e. one per Availability Zone.
`ssm_session_permissions=True` attaches the `AmazonSSMManagedInstanceCore` managed policy to the instance role, so we can connect with
Session Manager.

By default, CloudFormation may launch an instance before the NAT gateway route of its subnet exists, and then `dnf install` in the user data
fails. `internet_connectivity_established` makes the instance wait for that route.

e) **Listener and target group**: The load balancer listens on port 80 and forwards requests to both web servers, using `/` as the health
check path.

f) **Outputs**: The DNS name of the load balancer and the ID of each web server, which we need to test the stack.

The complete `my_stack.py`:

```python
# filename: cdk_app/my_stack.py
from aws_cdk import (
    CfnOutput,
    Stack,
    aws_ec2 as ec2,
    aws_elasticloadbalancingv2 as elbv2,
    aws_elasticloadbalancingv2_targets as targets,
)
from constructs import Construct


class MyStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        # Define the VPC with a public subnet and three tiers
        vpc = ec2.Vpc(
            self,
            "MyDemoVPC",
            max_azs=2,  # Default is 3 (2 for environment-agnostic stacks)
            subnet_configuration=[
                # 👇🏽 Public Subnets (Load Balancer & NAT Gateways)
                ec2.SubnetConfiguration(
                    name="Public",
                    subnet_type=ec2.SubnetType.PUBLIC,
                    cidr_mask=24,
                ),
                # 👇🏽 Private Subnets (Web Tier)
                ec2.SubnetConfiguration(
                    name="Web",
                    subnet_type=ec2.SubnetType.PRIVATE_WITH_EGRESS,
                    cidr_mask=24,
                ),
                # 👇🏽 Private Subnets (App Tier)
                ec2.SubnetConfiguration(
                    name="App",
                    subnet_type=ec2.SubnetType.PRIVATE_WITH_EGRESS,
                    cidr_mask=24,
                ),
                # 👇🏽 Isolated Subnets (Database Tier)
                ec2.SubnetConfiguration(
                    name="DB",
                    subnet_type=ec2.SubnetType.PRIVATE_ISOLATED,
                    cidr_mask=24,
                ),
            ],
        )

        # 👇🏽 Internet-facing load balancer in the public subnets
        alb = elbv2.ApplicationLoadBalancer(
            self,
            "WebALB",
            vpc=vpc,
            internet_facing=True,
            vpc_subnets=ec2.SubnetSelection(subnet_group_name="Public"),
        )

        # 👇🏽 Security group for the web servers, no inbound rules yet
        web_sg = ec2.SecurityGroup(
            self,
            "WebServerSG",
            vpc=vpc,
            description="Web servers: HTTP from the load balancer only",
        )
        # 👇🏽 Allow HTTP to the web servers only from the load balancer
        web_sg.connections.allow_from(alb, ec2.Port.tcp(80), "HTTP from the ALB")

        # 👇🏽 Install Apache and write a page that shows which server answered
        user_data = ec2.UserData.for_linux()
        user_data.add_commands(
            "dnf install -y httpd",
            'TOKEN=$(curl -s -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 60")',
            'AZ=$(curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/placement/availability-zone)',
            'echo "<h1>Hello from $(hostname -f) in $AZ</h1>" > /var/www/html/index.html',
            "systemctl enable --now httpd",
        )

        # 👇🏽 One web server in each Web subnet, i.e. one per Availability Zone
        web_servers = []
        web_subnets = vpc.select_subnets(subnet_group_name="Web").subnets
        for i, subnet in enumerate(web_subnets, start=1):
            web_server = ec2.Instance(
                self,
                f"WebServer{i}",
                vpc=vpc,
                vpc_subnets=ec2.SubnetSelection(subnets=[subnet]),
                instance_type=ec2.InstanceType("t3.micro"),
                machine_image=ec2.MachineImage.latest_amazon_linux2023(),
                security_group=web_sg,
                user_data=user_data,
                ssm_session_permissions=True,  # 👈🏽 Allow Session Manager access
            )
            # 👇🏽 Don't launch until the subnet's route to the NAT gateway exists
            web_server.node.add_dependency(subnet.internet_connectivity_established)
            web_servers.append(web_server)
            CfnOutput(self, f"WebServer{i}Id", value=web_server.instance_id)

        # 👇🏽 Forward HTTP traffic from the load balancer to the web servers
        listener = alb.add_listener("HttpListener", port=80, open=True)
        listener.add_targets(
            "WebServers",
            port=80,
            targets=[targets.InstanceTarget(server, 80) for server in web_servers],
            health_check=elbv2.HealthCheck(path="/"),
        )

        CfnOutput(self, "LoadBalancerDNS", value=alb.load_balancer_dns_name)
```

`open=True` on the listener adds an inbound rule for port 80 from anywhere to the load balancer's security group. That's what makes the load
balancer, and only the load balancer, reachable from the internet.

### 4. Deploy the Stack

Run the following command to deploy the stack:

```bash
cdk deploy
```

CDK will show you the IAM and security group changes and ask you to confirm them. The deployment takes a few minutes, mostly waiting for the
NAT gateways and the load balancer. Once it's done, you should see the outputs:

```text
Outputs:
MyStack.LoadBalancerDNS = <load-balancer-dns-name>
MyStack.WebServer1Id = <instance-id-1>
MyStack.WebServer2Id = <instance-id-2>
```

### 5. Test the Web Server

The instances need a minute or two after the deployment to install Apache and pass the load balancer's health checks. Then open
`http://<load-balancer-dns-name>` in your browser, or use `curl`:

```bash
curl http://<load-balancer-dns-name>
```

You should see a page from one of the web servers. Run it a few times and the load balancer will send you to both. In my run, the requests
alternated between the two Availability Zones:

```text
<h1>Hello from ip-10-0-3-52.ec2.internal in us-east-1b</h1>
<h1>Hello from ip-10-0-2-78.ec2.internal in us-east-1a</h1>
<h1>Hello from ip-10-0-3-52.ec2.internal in us-east-1b</h1>
<h1>Hello from ip-10-0-2-78.ec2.internal in us-east-1a</h1>
```

Now let's confirm that the web servers really have no public IP address:

```bash
aws ec2 describe-instances \
    --instance-ids <instance-id-1> <instance-id-2> \
    --query 'Reservations[].Instances[].[InstanceId,PrivateIpAddress,PublicIpAddress]' \
    --output text
```

```text
i-0bbbbbbbbbbbbbbb2	10.0.3.52	None
i-0aaaaaaaaaaaaaaa1	10.0.2.78	None
```

`None` in the last column means the instance has no public IP address. The only way to reach the web servers from the internet is through
the load balancer.

### 6. Connect with Session Manager

First, check that the instance has registered with Systems Manager. It can take a minute after launch. Wait until you see `Online`:

```bash
aws ssm describe-instance-information \
    --filters "Key=InstanceIds,Values=<instance-id-1>" \
    --query 'InstanceInformationList[0].PingStatus' \
    --output text
```

Then open a shell on the instance:

```bash
aws ssm start-session --target <instance-id-1>
```

You can also do this from the AWS Console: select the instance in the EC2 console, choose **Connect**, choose **Session Manager** as the
connection method, and choose **Connect**. Type `exit` to end the session.

If you only need to run a command, you don't need a session at all. Use **Run Command**:

```bash
aws ssm send-command \
    --instance-ids <instance-id-1> \
    --document-name AWS-RunShellScript \
    --parameters 'commands=["systemctl is-active httpd","curl -s http://localhost"]' \
    --query 'Command.CommandId' \
    --output text
```

`send-command` returns a command ID straight away. Use it to get the output:

```bash
aws ssm get-command-invocation \
    --command-id <command-id> \
    --instance-id <instance-id-1> \
    --query '{Status:Status,Output:StandardOutputContent}'
```

Once it's done, you should see Apache running and the same page the load balancer serves:

```json
{
    "Status": "Success",
    "Output": "active\n<h1>Hello from ip-10-0-2-78.ec2.internal in us-east-1a</h1>\n"
}
```

So we can manage a server that has no public IP address, no SSH key and no open port 22.

## Clean up

The NAT gateways and the load balancer keep billing until you delete them. When you are done, destroy the stack:

```bash
cdk destroy
```

This deletes the web servers and their IAM roles, the load balancer, the NAT gateways and their Elastic IPs, and the VPC.

One thing is left behind. In a CDK app created with a recent `cdk init`, the `cdk.json` file turns on the
`@aws-cdk/aws-ec2:restrictDefaultSecurityGroup` feature flag. With it, `ec2.Vpc` adds a small Lambda function that removes all the rules
from the VPC's default security group. Lambda creates a CloudWatch log group for that function, and `cdk destroy` doesn't delete it because
the stack didn't create it. Find it:

```bash
aws logs describe-log-groups \
    --log-group-name-prefix /aws/lambda/MyStack-CustomVpcRestrictDefaultSG \
    --query 'logGroups[].logGroupName' \
    --output text
```

Then delete it:

```bash
aws logs delete-log-group --log-group-name <log-group-name>
```
