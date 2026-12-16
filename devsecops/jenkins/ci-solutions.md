---
docs_section: "devsecops"
nav_exclude: true
layout: default
title: "CI Solutions"
parent: "Pipeline as Code (PaC) Using Jenkins"
nav_order: 5
permalink: /devsecops/jenkins/ci-solutions/
---

# Continuous Integration Using Jenkins

## Solutions

### Understand the Jenkinsfile provided in the previous step and figure out why we have used agent in build and test stages

In the provided **Jenkinsfile**, we have used the agent directive to specify the environment in which each stage should run. The agent directive defines where and how the stages of the pipeline should be executed.

Here's the explanation for why agent is used in the **build** and **test** stages:

1. In the **build** and **test** stages, we use the agent directive to specify that these stages should run on a Docker agent with the Python 3.6 image. This means that the build and test processes will be executed within a Docker container that has Python 3.6 installed.
2. Using Docker agents allows for isolated and reproducible build and test environments. It ensures that the required dependencies (Python 3.6 and any others specified) are available for the build and test processes.
3. The `args '-u root'` option in the Docker agent configuration ensures that the container is run with root privileges. This might be necessary for certain operations that require elevated permissions.

### Ensure that the build and test stages are executed sequentially or in parallel simultaneously

> Read more about [sequential stages](https://www.jenkins.io/doc/book/pipeline/syntax/#sequential-stages).

By following the tutorial above, we can modify the **Jenkinsfile** to execute the **build** and **test** stages simultaneously.

```groovy
pipeline {
    agent any

    options {
        gitLabConnection('gitlab')
    }

    stages {
        stage("build and test") {
            parallel {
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
                   echo "This is a deploy step."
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

> By default, some CI/CD systems run the jobs one after another instead of in parallel.

Why do we need to run the job in parallel? In some cases, you might want to make the pipeline faster by implementing this capability. However, it is important to remember that resource consumption may increase since we are running the jobs at the same time without waiting for other jobs to complete. Running too many tests can be a problem when waiting for the process to complete.

You can visit the [sequential stages](https://www.jenkins.io/doc/book/pipeline/syntax/#sequential-stages) page to see what a sequential job looks like. After saving the changes mentioned above, you can click on the appropriate job or the latest job. You will then notice that the build and test job are not in the same horizontal pipeline.

### Add another stage called artifact and create a file using a simple echo command, then save this file as an artifact

To achieve this, you need to modify the **Jenkinsfile** created in the [Continuous Integration](continuous-integration.md) page to include an additional stage called **artifact** that creates a file using the **echo** command and saves it as an **artifact**.

```groovy
stage("artifact") {
    steps {
        script {
            // Create a simple text file using the echo command
            sh 'echo "This is an artifact file" > artifact.txt'

            // Archive the artifact file
            archiveArtifacts artifacts: 'artifact.txt'
        }
    }
}
```

Below is the updated **Jenkinsfile** with the full solution:

```groovy
pipeline {
    agent any

    options {
        gitLabConnection('gitlab')
    }

    stages {
        stage("build and test") {
            parallel {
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
        stage("artifact") {
            steps {
                script {
                    // Create a simple text file using the echo command
                    sh 'echo "This is an artifact file" > artifact.txt'

                    // Archive the artifact file
                    archiveArtifacts artifacts: 'artifact.txt'
                }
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

In this modified **Jenkinsfile**:

- We've added a new stage called **artifact**.
- Inside the **artifact** stage, we use the **echo** command to create a simple text file called **artifact.txt** with some content.
- We then use the **archiveArtifacts** step to archive the **artifact.txt** file as an artifact. This makes it available for download after the build completes.

With these changes, your Jenkins pipeline will now include an **artifact** stage that creates and archives the **artifact.txt** file as an **artifact**.

> Jenkins can handle various types of artifacts, including JSON, CSV, and more.
