---
title: "Auto Deploy Pelican Websites to Firebase Hosting"
description: "A step by step guide to installing and configuring Pelican and hosting the final blog on Firebase Hosting"
pubDate: "2021-07-13"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "auto-deploy-pelican-websites-to-firebase-hosting"
tags:
    - "firebase"
    - "python"
    - "pelican"
keywords:
    - "pelican"
    - "firebase"
    - "github"
    - "python"
    - "github actions"
    - "deploy"
    - "hosting"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[TOC]

In a previous article I wrote about
[how you can host a simple Pelican static website on Github Pages]({filename}99999995-automate-pelican-github-pages.md) and automate the
deployment process using Github Action.

GitHub Pages is brilliant and extremely useful for a simple blog or small webites, but quickly becomes limited in features if you're trying
to build anything serious.

For starters, if you recall from the [Jamstack explanation]({filename}99999996-what-is-jamstack.md) and its principles, you rely on third
party APIs. E.g. if you want to build a user management system into your website you will need to use a Auth API from a third party such as
Okta, Azure, or AWS.

This is where Firebase has a massive advantage by providing an integrated end to end development framework. Thus if you want to build more
dynamic features into your Pelican / Jamstack website, you may want to use Firebase for your hosting purposes.

In this guide, we will discuss how to setup Continous Deployments (CD) to Firebase Hosting so that your changes are deployed automatically
on `git push`.

## Getting started

After discovering VSCode devcontainers, I've just stopped using Python's virtual environment. So we will use devcontainers to clone the
repository and prepare the development environment.

So in this tutorial, we will

1. Set up the Pelican development environment insite a container and make a simple webpage using the default theme
2. Create a Firebase project that will be used to host the website
3. Let the Firebase CLI create the service account and the GitHub secret that will be used to deploy the Pelican output to Firebase Hosting
4. Then create the action to deploy automatically to Firebase Hosting
5. Push the codebase back to GitHub repository & watch the fun unfold

## The workflow

We will use the following setup & automation to automate the deployment process. ![pelican ci cd](/images/99999992-pelican-ci-cd.png)

## 1. Setting up Pelican

Use the instructions in
[this guide on how to install Pelican in a VSCode devcontainer]({filename}99999993-install-pelican-in-devcontainer.md) and create a small
blog. Pick Python 3.13 for the container, as that guide does, because the workflow in this guide builds with Python 3.13. Also add Node.js,
which that guide marks as optional: the Firebase CLI needs Node.js 22 or later.

Then capture your dependencies by running

```bash
pip freeze > requirements.txt
```

## 2. Create & configure the Firebase Project

Visit the [Firebase Console Home](https://firebase.google.com/) page and register for an account, or sign-in if you already have an account.
After that, click on "_Create a Project_".

![Create a firebase project](/images/99999992-firebase-create-project.png)

Give your project a name and then follow the instructuions to complete the setup. Firebase gives the project an ID based on the name, e.g.
`my-pelican-site`. You'll need it later.

Next, open the VSCode terminal, install the Firebase CLI and sign in to your Google account

```bash
npm install -g firebase-tools
firebase login
```

Then connect your workspace to the project by running

```bash
firebase init hosting
```

Answer the prompts as follows:

- _Please select an option_: choose **Use an existing project**, then pick the project you just created
- _A Firebase Hosting site is required to deploy. Would you like to create one now?_: if you're asked this, answer **Yes** and give the site
  a name
- _What do you want to use as your public directory?_: `output`, the folder Pelican builds the website into
- _Configure as a single-page app (rewrite all urls to /index.html)?_: **No**
- _Set up automatic builds and deploys with GitHub?_: **No**, we will do that in the next section
- _File output/index.html already exists. Overwrite?_: if you're asked this because you already built your blog, answer **No**

This creates two files in workspace. It may also put a placeholder `index.html` and `404.html` in `output`. They never get deployed, because
the publish build in the workflow below empties `output` before it generates the website.

`.firebaserc`: Contains the project list and aliases. If you open it you would see something like

```json
{
    "projects": {
        "default": "my-pelican-site"
    }
}
```

Instead of `my-pelican-site` you should see the ID of the project you chose during the configuration.

`firebase.json`: Contains the configuration of your services,

```json
{
    "hosting": {
        "public": "output",
        "ignore": ["firebase.json", "**/.*", "**/node_modules/**"]
    }
}
```

## 3. Create the GitHub secret with the Firebase CLI

The deployment needs the credentials of a service account that is allowed to deploy to Firebase Hosting. They are stored as a
[GitHub secret](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions), GitHub's
encrypted store for API keys and credentials, so they can be used in your workflows without being visible to anybody, even you.

The Firebase CLI sets up both for you. In the VSCode terminal, run

```bash
firebase init hosting:github
```

The command

1. Opens your browser to sign you in to GitHub, then asks _For which GitHub repository would you like to set up a GitHub workflow?_ Enter
   your repository as `user/repository`
2. Creates a service account named `github-action-<repository id>` with permission to deploy to Firebase Hosting, and creates a JSON key for
   it
3. Encrypts the key and stores it in your repository as a secret named `FIREBASE_SERVICE_ACCOUNT_` followed by your project ID in capitals,
   with `-` replaced by `_`. For the project `my-pelican-site`, that is `FIREBASE_SERVICE_ACCOUNT_MY_PELICAN_SITE`. The key is never saved
   in your workspace

Then it asks how to set up the workflow files. Answer

- _Set up the workflow to run a build script before every deploy?_: **No**, the workflow in the next section runs the Pelican build itself
- _Set up automatic deployment to your site's live channel when a PR is merged?_: **Yes**
- _What is the name of the GitHub branch associated with your site's live channel?_: `main`

It writes two workflow files in `.github/workflows/`:

- `firebase-hosting-merge.yml` deploys on every push to `main`. You will replace its contents in the next section
- `firebase-hosting-pull-request.yml` deploys a preview of every pull request. It has no build step, so delete it, or add the Python steps
  from the next section to it

To check the secret, open your repository on GitHub and go to `Settings` → `Secrets and variables` → `Actions`.

> !!! warning "Projects in a Google Cloud organisation"
>
> `firebase init hosting:github` creates a service account key, so it fails if your Firebase project belongs to a Google Cloud organisation
> that blocks key creation. Google Cloud blocks it by default, with the `iam.managed.disableServiceAccountKeyCreation` constraint, in
> [organisations created on or after 3 May 2024](https://docs.cloud.google.com/resource-manager/docs/secure-by-default-organizations).
> Either ask your organisation policy administrator to allow key creation for this project, or, as the
> [Firebase documentation](https://firebase.google.com/docs/hosting/github-integration) suggests, set up the workflow by hand to deploy
> without a key using Workload Identity Federation.

## 4. Create the action to deploy automatically to Firebase Hosting

Now we have all the building blocks ready, except the build steps in the GitHub action definition. In VSCode, open the file
`.github/workflows/firebase-hosting-merge.yml` that the Firebase CLI created.

Replace its contents with the following

```yaml
name: Deploy

on:
    push:
        branches:
            - main

jobs:
    build_and_deploy:
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v7
            - uses: actions/setup-python@v7
              with:
                  python-version: "3.13"
            - run: pip install -r requirements.txt
            - run: pelican content -s publishconf.py -o output
            - uses: FirebaseExtended/action-hosting-deploy@v0
              with:
                  repoToken: "${{ secrets.GITHUB_TOKEN }}"
                  firebaseServiceAccount: "${{ secrets.FIREBASE_SERVICE_ACCOUNT_MY_PELICAN_SITE }}"
                  channelId: live
                  projectId: my-pelican-site
```

YAML is a declarative syntax where it is easy to understand what is going on. In the first part above, we define that the action will work
`on` `push` into the `main` `branch` of your GitHub repository.

Then we created a `job`, and named it `build_and_deploy` that will run on `ubuntu-latest` version of operating system.

After that we defined the `steps` that need to be followed which are,

1. Use `actions/checkout@v7` to access the branch of your repository which contains your code
2. Use `actions/setup-python@v7` to install Python 3.13, the same version as your devcontainer
3. Install all of your dependencies stored in `requirements.txt`, which include Pelican
4. Execute the `pelican content` command with the `publishconf.py` settings to generate the output in a folder named `output`
5. Finally, we use official Firebase action to deploy the contents of the `output` folder into Firebase hosting
6. The above action will be performed with a `repoToken` that is provided by GitHub automatically, the service account credentials that the
   Firebase CLI stored in the previous section, into the `live` channel and finally the `projectId`. Change
   `FIREBASE_SERVICE_ACCOUNT_MY_PELICAN_SITE` and `my-pelican-site` to match your project ID

## 5. Push the Code to GitHub and watch the fun unfold

Open the VSCode terminal and run the below command to add all your files to your GitHub repository tracking

```bash
git add .
```

Commit your changes to the repository by running

```bash
git commit -m "My cool comment"
```

Then push your code to the GitHub by running

```bash
git push
```

Now go to GitHub.com and browse to your repository page, click on `Actions` tab you will see the action being executed. Click on the action
to see more details.

![Github action success results](/images/99999992-github_action_results.png)

Now your Pelican Blog is setup for auto deployment to firebase, everytime you push your code.
