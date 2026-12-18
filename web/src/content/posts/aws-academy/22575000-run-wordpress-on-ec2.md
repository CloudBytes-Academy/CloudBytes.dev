---
title: "How to Install and Run WordPress on an EC2 Instance"
description:
    "A detailed guide on how to configure, install, and run WordPress on an EC2 instance. This guide will cover installation of NGINX, PHP,
    MariaDB, and WordPress (LEMP stack) on Amazon Linux 2023"
pubDate: "2022-08-12"
updatedDate: "2026-12-18"
category: "AWS Academy"
categorySlug: "aws-academy"
slug: "how-to-install-and-run-wordpress-on-an-ec2-instance"
tags:
    - "aws"
    - "linux"
    - "wordpress"
keywords:
    - "aws"
    - "ec2"
    - "wordpress"
    - "nginx"
    - "php"
    - "mysql"
    - "lemp"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

There are few technologies that divides the Web Developers as sharply as [WordPress](https://wordpress.org/). Launched in 2003, WordPress is
a content management system (CMS) for creating and managing web sites that is **estimated to power more than 42% of websites** in the world.

It is loved by users because of it's Free and Open Source (FOSS) nature but hated by developers due to it's clunky and bloated codebase
under the hood.

Nevertheless, WordPress is going nowhere hence in this guide we will cover how to install, configure, and run WordPress on an EC2 instance.

## How to install WordPress on an EC2 instance?

We will do the following steps to install WordPress on an EC2 instance:

- [How to install WordPress on an EC2 instance?](#how-to-install-wordpress-on-an-ec2-instance)
    - [Create an EC2 instance](#create-an-ec2-instance)
    - [Install NGINX](#install-nginx)
    - [Install PHP](#install-php)
    - [Configure NGINX to serve PHP](#configure-nginx-to-serve-php)
    - [Install MySQL/MariaDB](#install-mysqlmariadb)
    - [Configure \& Secure MySQL/MariaDB](#configure--secure-mysqlmariadb)
    - [Create the database](#create-the-database)
    - [Install WordPress](#install-wordpress)
    - [Configure WordPress](#configure-wordpress)
    - [Start WordPress](#start-wordpress)

### Create an EC2 instance

We will use the instructions in this [previous guide]({filename}/aws/18750200-create-ec2-instance-using-cli.md) to create an EC2 instance
using AWS CLI.

If you wish to use AWS Management Console instead, follow the steps in [this guide]({filename}/aws/18750100-create-ec2-instance-console.md).

We will use the latest `Amazon Linux 2023` AMI and a `t3.micro` instance for this tutorial.

a) Run the below script to create an EC2 instance:

```bash
AMI_ID=$(aws ssm get-parameter \
    --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
    --query 'Parameter.Value' \
    --output text)
echo "Using AMI_ID: $AMI_ID"


INSTANCE_TYPE=t3.micro
echo "Using INSTANCE_TYPE: $INSTANCE_TYPE"

aws ec2 create-key-pair \
    --key-name my-key-pair \
    --query 'KeyMaterial' \
    --output text > my-key-pair.pem

chmod 400 my-key-pair.pem
echo "Created my-key-pair.pem"

SECURITY_GROUP=$(aws ec2 create-security-group \
    --group-name "my-web-sg" \
    --description "Web security group" \
    --query 'GroupId' \
    --output text) && \
echo "Security group created with id $SECURITY_GROUP"

aws ec2 authorize-security-group-ingress \
    --group-id $SECURITY_GROUP \
    --protocol tcp \
    --port 22 \
    --cidr 0.0.0.0/0

aws ec2 authorize-security-group-ingress \
    --group-id $SECURITY_GROUP \
    --protocol tcp \
    --port 80 \
    --cidr 0.0.0.0/0

aws ec2 authorize-security-group-ingress \
    --group-id $SECURITY_GROUP \
    --protocol tcp \
    --port 443 \
    --cidr 0.0.0.0/0


SUBNET_ID=$(aws ec2 describe-subnets \
    --filters "Name=availability-zone,Values=us-east-1a" "Name=default-for-az,Values=true" \
    --query "Subnets[0].SubnetId" --output text) && \
    echo "Subnet ID for us-east-1a: $SUBNET_ID"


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

b) Next, wait for the instance to be running, then assign a static Elastic IP address to it.

```bash
aws ec2 wait instance-running --instance-ids $INSTANCE_ID

aws ec2 allocate-address \
    --domain vpc \
    --query 'AllocationId' \
    --output text > my-eip.txt

aws ec2 associate-address \
    --allocation-id $(cat my-eip.txt) \
    --instance-id $INSTANCE_ID
```

Keep `my-eip.txt`. You need the allocation ID in it to release the Elastic IP address when you no longer need the server.

c) Get the IP address of the instance:

```bash
INSTANCE_IP=$(aws ec2 describe-instances \
    --instance-ids $INSTANCE_ID \
    --query 'Reservations[0].Instances[0].PublicIpAddress' \
    --output text)
echo "Instance IP: $INSTANCE_IP"
```

d) Login to the EC2 instance:

```bash
ssh -i my-key-pair.pem ec2-user@$INSTANCE_IP
```

Type `yes` to accept the host key fingerprint and login to the server.

You should see the welcome message similar to below:

```text
   ,     #_
   ~\_  ####_        Amazon Linux 2023
  ~~  \_#####\
  ~~     \###|
  ~~       \#/ ___   https://aws.amazon.com/linux/amazon-linux-2023
   ~~       V~' '->
    ~~~         /
      ~~._.   _/
         _/ _/
       _/m/'
```

e) Update the packages by running the following command:

```bash
sudo dnf update -y
```

Amazon Linux 2023 uses `dnf` as its package manager. NGINX, PHP, and MariaDB are all installed directly from its standard repositories with
`dnf`.

### Install NGINX

a) Install NGINX:

```bash
sudo dnf install -y nginx
```

b) Confirm that NGINX is installed by checking the version:

```bash
nginx -v
```

c) Start NGINX:

```bash
sudo systemctl start nginx
```

Now if you open the IP address of the instance in your browser, you should see the NGINX welcome page with the heading **Welcome to nginx!**
and the message "If you see this page, nginx is successfully installed and working."

d) Configure NGINX to start on boot:

```bash
sudo systemctl enable nginx
```

### Install PHP

Amazon Linux 2023 has several PHP versions available side by side, each with its own package prefix such as `php8.4`.

a) Check the versions of PHP available in the repository:

```bash
sudo dnf list --available 'php8*-fpm'
```

Pick a version that is still supported on the [PHP supported versions](https://www.php.net/supported-versions.php) page. We will use PHP
8.4, which gets security fixes until 31 December 2028.

b) Install PHP along with the extensions WordPress needs:

```bash
sudo dnf install -y php8.4-cli php8.4-fpm php8.4-mysqlnd php8.4-gd php8.4-mbstring php8.4-xml php8.4-intl php8.4-zip php8.4-opcache
```

c) Confirm that PHP is installed by checking the version:

```bash
php -v
```

d) Start PHP:

```bash
sudo systemctl start php-fpm
```

e) Configure PHP to start on boot:

```bash
sudo systemctl enable php-fpm
```

### Configure NGINX to serve PHP

The `php8.4-fpm` package adds the NGINX configuration that passes `.php` files to PHP-FPM (`/etc/nginx/conf.d/php-fpm.conf` and
`/etc/nginx/default.d/php.conf`), so NGINX only needs a restart to pick it up.

By default NGINX is configured to use `/usr/share/nginx/html` as the web root with the directory owned by `root` user.

So if you wanted to edit the `index.html` file, you would need to run the below command, you will get an `Permission denied` error message:

```bash
echo "Hello World" > /usr/share/nginx/html/index.html
```

To fix this we will make `ec2-user` the owner of the web root, give the `nginx` group access to it, and add `ec2-user` to the `nginx` group.

a) Installing NGINX already created a group called `nginx`. Confirm it exists:

```bash
getent group nginx
```

b) Add `ec2-user` to the `nginx` group:

```bash
sudo usermod -a -G nginx ec2-user
```

c) Change the ownership of the web root to the `ec2-user` user and the `nginx` group:

```bash
sudo chown -R ec2-user:nginx /usr/share/nginx/html
```

d) Logout and login again to pick up the group and new permissions:

```bash
exit
```

e) Restart NGINX:

```bash
sudo systemctl restart nginx
```

f) Create a new file called `phpinfo.php` in the web root that calls `phpinfo()`:

```bash
echo "<?php phpinfo(); ?>" > /usr/share/nginx/html/phpinfo.php
```

g) Now open the `<ip-address>/phpinfo.php` in your browser. You should see the PHP information page, with `PHP Version 8.4` followed by the
patch version at the top.

h) Delete the `phpinfo.php` file. It contains sensitive information about your system that you should not share.

```bash
rm /usr/share/nginx/html/phpinfo.php
```

### Install MySQL/MariaDB

Instead of MySQL, we will use MariaDB, the open source fork of MySQL that Amazon Linux 2023 provides. WordPress works with either.

a) Check the versions of MariaDB available in the repository:

```bash
sudo dnf list --available 'mariadb*-server'
```

Pick a version that is still supported on the [MariaDB release lifecycle](https://mariadb.org/about/#maintenance-policy). We will use
MariaDB 11.4, a long-term support release that is supported until May 2029.

b) Install the MariaDB server:

```bash
sudo dnf install -y mariadb114-server
```

This also installs the `mariadb` client.

c) Confirm that MariaDB is installed by checking the version:

```bash
mariadb --version
```

d) Start MariaDB:

```bash
sudo systemctl start mariadb
```

e) Configure MariaDB to start on boot:

```bash
sudo systemctl enable mariadb
```

### Configure & Secure MySQL/MariaDB

a) Start the interactive MariaDB installation shell:

```bash
sudo mariadb-secure-installation
```

b) When prompted for the current root password, press `Enter`. By default, there is no password set.

c) Next, you will be prompted to `Switch to unix_socket authentication [Y/n]`. The root account already uses `unix_socket` authentication,
which means only the Linux `root` user (i.e., `sudo`) can log in as the database `root` user. Type `n`.

d) Next, you will be prompted to `Change the root password? [Y/n]`. As root is already protected by `unix_socket`, type `n`.

e) Next, you will be prompted to `Remove anonymous users? [Y/n]`, type `Y` to accept.

f) Next, you will be prompted to `Disallow root login remotely? [Y/n]`, type `Y` to accept.

g) Next, you will be prompted to `Remove test database and access to it? [Y/n]`, type `Y` to accept.

h) Next, you will be prompted to `Reload privilege tables now? [Y/n]`, type `Y` to accept.

This will complete the installation.

### Create the database

WordPress should not connect to the database as `root`. We will create a database and a dedicated user that can only access that database.

a) Login to the MariaDB shell as root:

```bash
sudo mariadb
```

b) Create a new database called `dbase`:

```sql
CREATE DATABASE dbase;
```

c) Create a user called `wpuser`. Replace `<wp-db-password>` with a strong password and note it down, you will need it to configure
WordPress:

```sql
CREATE USER 'wpuser'@'localhost' IDENTIFIED BY '<wp-db-password>';
```

d) Give `wpuser` full access to the `dbase` database, and nothing else:

```sql
GRANT ALL PRIVILEGES ON dbase.* TO 'wpuser'@'localhost';
```

e) Confirm the user's privileges:

```sql
SHOW GRANTS FOR 'wpuser'@'localhost';
```

The output includes these two lines. `GRANT USAGE ON *.*` only allows `wpuser` to log in, and the second line gives it full access to
`dbase` alone.

```text
GRANT USAGE ON *.* TO `wpuser`@`localhost` IDENTIFIED BY PASSWORD '<password-hash>'
GRANT ALL PRIVILEGES ON `dbase`.* TO `wpuser`@`localhost`
```

f) Exit the MariaDB shell:

```sql
exit
```

### Install WordPress

a) Download the latest WordPress release from [wordpress.org](https://wordpress.org/latest.zip).

```bash
wget https://wordpress.org/latest.zip
```

b) Unzip the WordPress release:

```bash
unzip latest.zip
```

c) Move the WordPress files to the web root:

```bash
mv wordpress/* /usr/share/nginx/html
```

d) Change the ownership of the web root to the `ec2-user` user and the `nginx` group:

```bash
sudo chown -R ec2-user:nginx /usr/share/nginx/html
```

e) Delete the downloaded files:

```bash
rm -rf wordpress latest.zip
```

### Configure WordPress

a) Navigate to the web root

```bash
cd /usr/share/nginx/html
```

b) Create a new file called `wp-config.php` from `wp-config-sample.php`:

```bash
cp wp-config-sample.php wp-config.php
```

c) Edit the `wp-config.php`

```bash
nano wp-config.php
```

Make sure you don't use `sudo` when editing the file.

d) Make the following edits to the `wp-config.php` file:

1. Replace `database_name_here` with `dbase`.
2. Replace `username_here` with `wpuser`.
3. Replace `password_here` with the password you set for `wpuser`.

Press `Ctrl+X` and `Y` followed by `Enter` to save and exit.

e) WordPress writes to its own files when you upload media, install or update plugins and themes, and update WordPress itself. It does that
as the user PHP-FPM runs as. Check which user that is:

```bash
grep -E '^(user|group) =' /etc/php-fpm.d/www.conf
```

You should see:

```text
user = apache
group = apache
```

The PHP-FPM package on Amazon Linux 2023 runs PHP as the `apache` user, even though we use NGINX and not the Apache web server.

The files still belong to `ec2-user`, so WordPress can't write to them, and it would ask you for FTP credentials every time it needs to. To
fix this we will make `apache` the owner of the web root.

f) Change the ownership of the web root to the `apache` user and group:

```bash
sudo chown -R apache:apache /usr/share/nginx/html
```

g) Set the permissions to `755` for directories and `644` for files. Only `apache` can write to them, while NGINX can still read them to
serve images, CSS and JavaScript:

```bash
sudo find /usr/share/nginx/html -type d -exec chmod 755 {} +
sudo find /usr/share/nginx/html -type f -exec chmod 644 {} +
```

h) `wp-config.php` holds the database password, so make it readable only by `apache`:

```bash
sudo chmod 600 /usr/share/nginx/html/wp-config.php
```

From now on `ec2-user` can't change the files in the web root directly. If you need to edit `wp-config.php` again, use
`sudo nano /usr/share/nginx/html/wp-config.php`.

### Start WordPress

To start WordPress you will need to open the `<ip-address>/wp-admin/install.php` in your browser. WordPress first asks you to
`Select a default language`. Keep `English (United States)` selected and click `Continue`. You should see the following:

![Start WordPress](/images/22575000-07-start-wordpress.png)

a) On `Information Needed` tab, provide the requested information and click `Install WordPress`. This should complete the installation
process. Now you should be able to access the `<ip-address>/wp-admin/` in your browser and login using the username and password you set.

b) Open the `<ip-address>` in your browser to see the newly created site.

![New Site](/images/22575000-09-new-site.png)
