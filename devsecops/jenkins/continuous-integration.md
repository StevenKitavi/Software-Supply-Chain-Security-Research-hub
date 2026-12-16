---
docs_section: "devsecops"
nav_exclude: true
layout: default
title: "Continuous Integration"
parent: "Pipeline as Code (PaC) Using Jenkins"
nav_order: 4
permalink: /devsecops/jenkins/continuous-integration/
---

# Continuous Integration Using Jenkins

## Verify the pipeline run

Since we want to use Jenkins to execute the CI/CD jobs, there is no need for the `.gitlab-ci.yml` file. Instead we will be using a **Jenkinsfile** to configure the Jenkins pipeline. In the following steps, we will be renaming `.gitlab-ci.yml` to `.gitlab-ci.yml.backup` from the git repository. Doing so will prevent GitLab from running the CI jobs on both the GitLab Runner and the Jenkins systems.

!!! warning

    Don't forget to disable Auto DevOps in Gitlab as it will execute the job when any changes are pushed to the repository even though the `.gitlab-ci.yaml` file is missing.

Visit [https://gitlab.example.com/student/example-app/-/settings/ci_cd](https://gitlab.example.com/student/example-app/-/settings/ci_cd) and disable it by unchecking **Default to Auto DevOps pipeline**.

## Initial git setup

To work with git repositories via Command Line Interface (CLI), aka terminal/command prompt, we need to set up a username and an email. We can use git config commands to set these two settings.

```bash
git config --global user.email "student@example.com"
git config --global user.name "student"
```

## Clone the repository

Let's clone our code in your workstation.

```bash
git clone git@gitlab.example.com:student/example-app.git
```

**Authentication Confirmation Required**

If you encounter the following prompt while trying to clone GitLab, type `yes` and press **Enter** to proceed.

```text
The authenticity of host 'gitlab.example.com (10.x.x.x)' can't be established.
ECDSA key fingerprint is SHA256:<host-key-fingerprint>.
Are you sure you want to continue connecting (yes/no/[fingerprint])?
```

> Did you notice the username/password combination before the `@` symbol?

By cloning the above repository, we created a local copy of the remote repository.

Let's `cd` into this repository to explore its content.

```bash
cd example-app
```

## Add a file to the repository

Rename `.gitlab-ci.yml` to `.gitlab-ci.yml.backup` so you can change it back when you want to use GitLab Runner again.

```bash
git mv .gitlab-ci.yml .gitlab-ci.yml.backup
```

Next, we will create the **Jenkinsfile**. This file is similar to the `.gitlab-ci.yml` file but for the Jenkins system.

```groovy
pipeline {
    agent any

    options {
        gitLabConnection('gitlab')
    }

    stages {
        stage("build") {
            agent {
                docker {
                    image 'python:3.6'
                    args '-u root'
                }
            }
            steps {
                sh """
                pip3 install --user virtualenv
                python3 -m virtualenv env
                . env/bin/activate
                pip3 install -r requirements.txt
                python3 manage.py check
                """
            }
        }
        stage("test") {
            agent {
                docker {
                    image 'python:3.6'
                    args '-u root'
                }
            }
            steps {
                sh """
                pip3 install --user virtualenv
                python3 -m virtualenv env
                . env/bin/activate
                pip3 install -r requirements.txt
                python3 manage.py test taskManager
                """
            }
        }
        stage("integration") {
            steps {
                catchError(buildResult: 'SUCCESS', stageResult: 'UNSTABLE') {
                    echo "This is an integration step"
                    sh "exit 1"
                }
            }
        }
        stage("prod") {
            steps {
                input "Deploy to production?"
                echo "This is a deploy step"
            }
        }
    }
    post {
        failure {
            updateGitlabCommitStatus(name: "${env.STAGE_NAME}", state: 'failed')
        }
        unstable {
            updateGitlabCommitStatus(name: "${env.STAGE_NAME}", state: 'failed')
        }
        success {
            updateGitlabCommitStatus(name: "${env.STAGE_NAME}", state: 'success')
        }
        aborted {
            updateGitlabCommitStatus(name: "${env.STAGE_NAME}", state: 'canceled')
        }
        always {
            deleteDir()                     // clean up workspace
        }
    }
}
```

Let's add this file to the repository and commit the changes.

```bash
git add Jenkinsfile
git commit -m "Create the .gitlab-ci.yml backup and add Jenkinsfile"
```

## Push the changes to the remote repository

Since git is a decentralized source code management system, all changes are made in your local git repository. You have to push these changes to the server for it to reflect on the git server.

We have internet connectivity, let's push it to the remote git repository using the `git push` command.

```bash
git push origin main
```

```text
Counting objects: 3, done.
Delta compression using up to 4 threads.
Compressing objects: 100% (3/3), done.
Writing objects: 100% (3/3), 557 bytes | 557.00 KiB/s, done.
Total 3 (delta 1), reused 0 (delta 0)
To https://gitlab.example.com/student/example-app.git
   d29ace9..33078d5  main -> main
```

As discussed earlier, any change to the repo kick starts the pipeline.

We can see the result of this change in Jenkins at [https://jenkins.example.com/job/example-app/](https://jenkins.example.com/job/example-app/).

> Jenkins Slaves use more resources than GitLab Runners.
>
> If a job is stuck in Jenkins, make sure multiple jobs aren't running at the same time.
>
> - You can do so by stopping the previous or old job.
> - The next job should run smoothly after a few moments.

Let's move to the [next step](ci-solutions.md).
