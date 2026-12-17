---
title: "Run Flask Apps on Elastic Beanstalk"
description: "Create a simple Flask app and run on AWS Elastic Beanstalk"
pubDate: "2022-07-30"
updatedDate: "2026-12-17"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "run-flask-apps-on-elastic-beanstalk"
tags:
    - "aws"
    - "python"
keywords:
    - "aws"
    - "python"
    - "beanstalk"
    - "flask"
    - "elastic beanstalk"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---
[AWS Elastic Beanstalk](https://aws.amazon.com/elasticbeanstalk/) is a service from AWS that makes it easier for developers who want to focus on their code to deploy their applications to AWS. 

Deploying an app to EC2 is a lot of System Admin work. It involves 

- setting up a new instance, 
- configuring the instance, 
- configuring storage,
- installing the runtime, 
- installing dependencies, 
- configuring web servers and ports,
- configure scalability, and load balancing.

After you've done all that, you somehow need to transfer your files to the VM and then start the app and ensure the app starts on reboot. And even if you manage to do all that you need to figure out how to troubleshoot and debug your app in case of failures. 

AWS Elastic Beanstalk abstracts all of that and reduces developers task to only uploading the code and customisations. 

In this guide we will look at how to deploy a sample [Flask](https://github.com/pallets/flask) app to AWS Elastic Beanstalk.

## Deploying a Flask App to AWS Elastic Beanstalk

To deploy a Flask app to AWS Elastic Beanstalk, you need to do the following in order:

1. **[Create your Flask app & provide Python dependencies](#1-create-the-flask-app)**: This will be your code that will be deployed to AWS Elastic Beanstalk along with `requirements.txt`
2. **[Zip your app](#2-zip-the-files)**: Zip all of your source code and dependencies into a single file.
3. **[Upload the zip to S3](#3-upload-the-files-to-s3)**: The zip file needs to be staged to S3 before deployment
4. **[Create Elastic Beanstalk Application](#4-create-the-elastic-beanstalk-application)**: This will deploy your code and create an application, but you must create the environment for your application to work.
5. **[Create the EC2 instance profile](#5-create-the-ec2-instance-profile)**: Create the IAM role that the environment's EC2 instances run with.
6. **[Create Elastic Beanstalk Environment](#6-create-the-elastic-beanstalk-environment)**: Create the environment & start the application.


### 1. Create the Flask App

a) We will use the simple flask app below. Create a new file named `application.py` and paste the following code into it.

> The name of the file containing your code must be `application.py` the `Flask` object too should be name `application`

```python
# filename: application.py
from flask import Flask
application = Flask(__name__) # This needs to be named `application`


@application.route("/")
def index():
    return "<h1>Hello World!</h1>"


@application.route("/another")
def another():
    return "<h1>Another Page!</h1>"


if __name__ == "__main__":
    application.run(debug=True)
```

b) You also need to capture the dependecies in a file named `requirements.txt` and paste the following code into it.

```text
Flask
```
### 2. Zip the files

a) Install zip utility.

```bash
sudo apt-get install zip
```

b) Then zip the files.

```bash
zip -r aws-flask-app.zip application.py requirements.txt
```

### 3. Upload the files to S3

a) First you need to create an S3 bucket where these artefacts will be staged before deployment to Elastic Beanstalk.

```bash
aws elasticbeanstalk create-storage-location
```

This will output something similar to the following:

```
{
  "S3Bucket": "elasticbeanstalk-us-east-1-123456789012"
}
```

b) Then upload the artefacts to the S3 bucket mentioned above by running:

```bash
aws s3 cp aws-flask-app.zip s3://<S3 Bucket>/aws-flask-app.zip
```

### 4. Create the Elastic Beanstalk Application

a) To create an application run the following command.

```bash
aws elasticbeanstalk create-application-version \
    --application-name flask-app \
    --version-label v1 \
    --source-bundle S3Bucket="<S3 Bucket>",S3Key="aws-flask-app.zip" \
    --auto-create-application
```

Here we create a new application called `flask-app` and deploy the version `v1` of the application, any subsequent revisions will have to have a different version label.

We also provided the S3 bucket and key where the zip file is stored. 

The `--auto-create-application` flag will create the application if it does not exist.

This command has now created an app, that you can see in AWS Management Console.

![Beanstalk app created](/images/40000000-01-beanstalk-app-created.png)

### 5. Create the EC2 instance profile

Elastic Beanstalk runs your app on EC2 instances, and those instances need an IAM instance profile. Elastic Beanstalk used to create one named `aws-elasticbeanstalk-ec2-role` the first time you created an environment, but [it no longer does](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/iam-instanceprofile.html). You need to create it yourself.

a) First check whether your account already has it.

```bash
aws iam get-instance-profile \
    --instance-profile-name aws-elasticbeanstalk-ec2-role
```

If this prints the instance profile, skip to [step 6](#6-create-the-elastic-beanstalk-environment). If it fails with `NoSuchEntity`, carry on.

b) Create a new file named `ec2-trust-policy.json` and paste the following into it. It lets EC2 instances assume the role.

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Effect": "Allow",
            "Principal": {
                "Service": "ec2.amazonaws.com"
            },
            "Action": "sts:AssumeRole"
        }
    ]
}
```

c) Create the role.

```bash
aws iam create-role \
    --role-name aws-elasticbeanstalk-ec2-role \
    --assume-role-policy-document file://ec2-trust-policy.json
```

d) Attach the three managed policies that Elastic Beanstalk uses by default.

```bash
for policy in AWSElasticBeanstalkWebTier AWSElasticBeanstalkWorkerTier AWSElasticBeanstalkMulticontainerDocker; do
    aws iam attach-role-policy \
        --role-name aws-elasticbeanstalk-ec2-role \
        --policy-arn arn:aws:iam::aws:policy/$policy
done
```

e) Create the instance profile and put the role in it.

```bash
aws iam create-instance-profile \
    --instance-profile-name aws-elasticbeanstalk-ec2-role

aws iam add-role-to-instance-profile \
    --instance-profile-name aws-elasticbeanstalk-ec2-role \
    --role-name aws-elasticbeanstalk-ec2-role
```

> You can do the same in the IAM console: **Create role** → **AWS service** → **Elastic Beanstalk** → **Elastic Beanstalk – Compute**, and name the role `aws-elasticbeanstalk-ec2-role`. The console creates the instance profile for you.

### 6. Create the Elastic Beanstalk Environment

a) First you need to create an options file. Create a new file named `options.txt` and paste the following code into it.

```text
[
    {
        "Namespace": "aws:autoscaling:launchconfiguration",
        "OptionName": "IamInstanceProfile",
        "Value": "aws-elasticbeanstalk-ec2-role"
    }
]
```

This tells Elastic Beanstalk to launch the instances with the `aws-elasticbeanstalk-ec2-role` instance profile from step 5.

b) Next, pick the platform (solution stack) to run on. List the Amazon Linux 2023 Python platforms available in your region.

```bash
aws elasticbeanstalk list-available-solution-stacks \
    --query "SolutionStacks[?contains(@, 'Amazon Linux 2023') && contains(@, 'Python')]"
```

This will output something similar to the following:

```
[
    "64bit Amazon Linux 2023 v4.15.1 running Python 3.11",
    "64bit Amazon Linux 2023 v4.15.1 running Python 3.13",
    "64bit Amazon Linux 2023 v4.15.1 running Python 3.14",
    "64bit Amazon Linux 2023 v4.15.1 running Python 3.12",
    "64bit Amazon Linux 2023 v4.15.1 running Python 3.15",
    ...
]
```

Pick the one with the highest platform version (`v4.15.1` above) and the Python version you want. AWS releases new platform versions often, so the version in your list will likely differ.

c) Then create the environment by running.

```bash
aws elasticbeanstalk create-environment \
    --application-name flask-app \
    --environment-name flask-app-env \
    --version-label v1 \
    --solution-stack-name "<Solution Stack>" \
    --option-settings file://options.txt
```

Replace `<Solution Stack>` with the name you picked, e.g. `"64bit Amazon Linux 2023 v4.15.1 running Python 3.14"`.

The application name must match the application name we specified in step 4. 
And the version label should match the version of the app that you want to deploy.

``--solution-stack-name`` is the name of runtime you want to use. All the [currently supported Python platforms](https://docs.aws.amazon.com/elasticbeanstalk/latest/platforms/platforms-supported.html) run on Amazon Linux 2023. Amazon Linux 2 reached [end of support](https://aws.amazon.com/amazon-linux-2/faqs/) on 2026-06-30, and the Python 3.8 on Amazon Linux 2 platform this post used originally is retired. Don't use it, even though it may still show up in the unfiltered list and Elastic Beanstalk may still launch it.

This command has now created an environment and begun to launch it.

![beanstalk env created](/images/40000000-02-beanstalk-env-created.png)

If you click on the environment in the AWS Management Console, you will see the following:

![beanstalk env starting](/images/40000000-03-beanstalk-env-starting.png)

After a while you will see the following that confirms your app has been deployed and launched successfully

![beanstalk success](/images/40000000-04-beanstalk-success.png)

## Testing the App

On the left hand panel, under `flask-app-env`, you will see an option `Go to environment`. Click on it. 
This will open a URL in your browser which displays the Flask app you created. 

### 1. Getting the Beanstalk Endpoint URL using CLI

a) To fetch the URL of the Beanstalk endpoint, you can use the following command.

```bash
aws elasticbeanstalk describe-environments \
    --environment-names flask-app-env \
    --query 'Environments[0].EndpointURL'
```

This will display the URL of the Beanstalk endpoint.


## Updating the app

To updated you need to follow the same steps as above, except you need to update the version label. Follow steps 1, 2, and 3 to upload your new code to S3. 

### 1. Update the application

a) We create `v2` version of the application by running.

```bash
aws elasticbeanstalk create-application-version \
    --application-name flask-app \
    --version-label v2 \
    --source-bundle S3Bucket="<S3 Bucket>",S3Key="aws-flask-app.zip" \
    --auto-create-application
```

Note the `--version-label` is `v2` now.

### 2. Update the environment

a) We update the environment by running.

```bash
aws elasticbeanstalk update-environment \
    --environment-name flask-app-env \
    --version-label v2 \
    --option-settings file://options.txt
```

Note the application name and version labels correspond to the application & version you want to deploy.


## Delete the app

You need to first delete the environment then the application

To delete the environment, run the following command.

```bash
aws elasticbeanstalk terminate-environment \
    --environment-name flask-app-env
```

To delete the application, run the following command.

```bash
aws elasticbeanstalk delete-application \
    --application-name flask-app
```

You don't need to wait for the environment to finish terminating first. Elastic Beanstalk accepts the request straight away and deletes the application, along with its versions, once the environment is gone. That takes a few minutes.

To check if there are any applications left, run the following command.

```bash
aws elasticbeanstalk describe-applications
```

Until the environment has terminated, `flask-app` is still listed. Once it's gone, `flask-app` no longer appears. If you have no other Elastic Beanstalk applications in the region, you will see an empty list:

```
{
    "Applications": []
}
```

If you created the `aws-elasticbeanstalk-ec2-role` instance profile in [step 5](#5-create-the-ec2-instance-profile) and don't need it for other environments, delete it once the environment has terminated.

```bash
aws iam remove-role-from-instance-profile \
    --instance-profile-name aws-elasticbeanstalk-ec2-role \
    --role-name aws-elasticbeanstalk-ec2-role

aws iam delete-instance-profile \
    --instance-profile-name aws-elasticbeanstalk-ec2-role

for policy in AWSElasticBeanstalkWebTier AWSElasticBeanstalkWorkerTier AWSElasticBeanstalkMulticontainerDocker; do
    aws iam detach-role-policy \
        --role-name aws-elasticbeanstalk-ec2-role \
        --policy-arn arn:aws:iam::aws:policy/$policy
done

aws iam delete-role \
    --role-name aws-elasticbeanstalk-ec2-role
```
