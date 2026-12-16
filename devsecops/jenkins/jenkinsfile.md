---
docs_section: "devsecops"
nav_exclude: true
layout: default
title: "Pipeline as Code using Jenkinsfile"
parent: "Pipeline as Code (PaC) Using Jenkins"
nav_order: 1
permalink: /devsecops/jenkins/jenkinsfile/
---

# Pipeline as Code using Jenkinsfile

> Pipeline as Code describes a set of features that allow Jenkins users to define pipelined job processes with code, stored and versioned in a source repository.
>
> **Source:** [https://www.jenkins.io/doc/book/pipeline/pipeline-as-code/](https://www.jenkins.io/doc/book/pipeline/pipeline-as-code/)

Unlike Gitlab, Jenkins provides us the ability to create a function to define a set of instructions/commands in each stage.

We can then call this function in any job of our choice, instead of writing long lines riddled with `&&`.

There are two ways to write **Pipeline as Code** in Jenkins:

1. **Declarative Pipeline**
2. **Scripted Pipeline**

To know about these differences, visit the [Declarative versus Scripted Pipeline syntax](https://www.jenkins.io/doc/book/pipeline/syntax/#declarative-versus-scripted-pipeline-syntax) page.

For your reference, a simple Declarative pipeline is shown below.

```groovy
pipeline {
    agent any
    stages {
        stage('build'){         // similar to __stage__ in .gitlab-ci.yml
            steps{              // similar to __script__ in .gitlab-ci.yml
                echo "hello"
            }
        }
    }
}
```

In Jenkinsfile, we don't need to define stages at the beginning of the file, like we used to do in Gitlab.

```yaml
 - build   # this is build stage
 - test    # this is test stage
 - integration # this is an integration stage
 - prod       # this is prod/production stage
```

We define a stage inside the **stages** as shown below.

```groovy
...
    ...
    stages {
        stage('build'){
            ...
        }
...
```

## Getting started with Jenkinsfile

We just learned some basic syntax of the Declarative pipeline, and let's learn more about it now.

Since we want to use Jenkins to execute the CI/CD jobs, we will remove `.gitlab-ci.yml` from the git repository. Doing so will prevent Gitlab from running the CI jobs on both the **Gitlab Runner** and the **Jenkins** systems.

Visit [https://gitlab-ce-31ddgp1g.lab.practical-devsecops.training/root/django-nv/-/blob/main/.gitlab-ci.yml](https://gitlab-ce-31ddgp1g.lab.practical-devsecops.training/root/django-nv/-/blob/main/.gitlab-ci.yml) and click on the **Delete** button.

Add a new file to the repository by clicking on the **+(plus)** button and give it the name `Jenkinsfile`.

Please copy the following content into it.

```groovy
pipeline {
    agent any

    stages {
        stage("build") {
            steps {
                echo "This is a build step"
            }
        }
        stage("test") {
            steps {
                echo "This is a test step"
            }
        }
        stage("integration") {
            steps {
                // Allow the stage to fail
                catchError(buildResult: 'SUCCESS', stageResult: 'UNSTABLE') {
                    echo "This is an integration step"
                    sh "exit 1"
                }
            }
        }
        stage("prod") {
            steps {
                input "Deploy to production?"
                echo "This is a deploy step."
            }
        }
    }
}
```

Save changes to the file using the **Commit changes** button.

The above pipeline script is an elementary example similar to what we did in Gitlab.

We used **echo** commands under steps as well. We can even call other commands using the **sh** instruction.

## Verify the pipeline run

We know that the pipeline starts executing the jobs as soon as any change is made to the repository.

!!! note

    We've discussed different methods of using the tool:

    - **Native Installation:** directly installing the tool on the system.
    - **Package Manager or Binary:** installing via a package manager or using the binary file.
    - **Docker:** running the tool within a Docker container.

    In summary:

    - All methods are suitable for CI/CD integration.
    - Docker is recommended for CI/CD as it operates smoothly without dependencies.
    - Using the binary file is efficient, avoiding additional dependencies.

    Ultimately, you can choose either method based on your specific situation.

We can see the results of this pipeline by visiting [https://jenkins-31ddgp1g.lab.practical-devsecops.training/job/django.nv](https://jenkins-31ddgp1g.lab.practical-devsecops.training/job/django.nv).

Click on the appropriate build job/console output to see the job output.

At the end of the pipeline run, you will notice that the **integration** stage failed but continued to the **prod** stage.

> Jenkins Slaves use more resources than GitLab Runners.
>
> If a job is stuck in Jenkins, make sure multiple jobs aren't running at the same time.
>
> - You can do so by stopping the previous or old job.
> - The next job should run smoothly after a few moments.
