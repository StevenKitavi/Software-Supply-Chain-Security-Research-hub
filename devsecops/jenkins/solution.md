---
docs_section: "devsecops"
nav_exclude: true
layout: default
title: "Solution"
parent: "Pipeline as Code (PaC) Using Jenkins"
nav_order: 3
permalink: /devsecops/jenkins/solution/
---

# Solution

## Create four stages, namely build, test, integration, prod and each of these stages doing a simple echo command with their stage names

> Find more information about creating Jenkins stages [here](https://www.jenkins.io/doc/book/pipeline/syntax/#stages).

In our **Jenkinsfile**, we employ the **Declarative Pipeline** syntax to structure our workflow into distinct stages.

The **pipeline** block serves as the foundation, coordinating all the tasks and stages from start to finish.

Here's how to set up the pipeline:

```groovy
pipeline {
    agent any

    stages {
        stage("build") {
            steps {
                // Echo a message indicating the build stage
                echo "this is build stage"
            }
        }
        stage("test") {
            steps {
                // Echo a message indicating the test stage
                echo "this is test stage"
            }
        }
        stage("integration") {
            steps {
                // Execute a shell command to echo a message into output.txt
                sh 'echo "this is integration" > output.txt'
            }
        }
        stage("prod") {
            steps {
                // Echo a message indicating the production stage
                echo "this is prod stage"
            }
        }
    }
    // Post actions act the same as after_script GitLab
    post {
        always {
            // [Always] Archive all .txt files as artifacts
            archiveArtifacts artifacts: '*.txt', fingerprint: true
        }
    }
}
```

> By default, some CI/CD systems run the jobs one after another instead of in parallel.

## Save the integration output as an artifact

> You can find more information on how to save an artifact [here](https://www.jenkins.io/doc/pipeline/steps/core/#archiveartifacts-archive-the-artifacts).

To archive all text files generated during the pipeline execution, use the **archiveArtifacts** step with `*.txt` as the pattern.

This step simplifies the artifact collection process by archiving all **.txt** files in one go.

```groovy
// Post actions to be executed always
post {
    always {
        // Archive all .txt files as artifacts
        archiveArtifacts artifacts: '*.txt', fingerprint: true
    }
}
```

## Full solution

Copy and paste the following **Jenkinsfile** code to implement the stages and artifact archiving:

```groovy
pipeline {
    agent any

    stages {
        stage("build") {
            steps {
                // Echo a message indicating the build stage
                echo "this is build stage"
            }
        }
        stage("test") {
            steps {
                // Echo a message indicating the test stage
                echo "this is test stage"
            }
        }
        stage("integration") {
            steps {
                // Execute a shell command to echo a message into output.txt
                sh 'echo "this is integration" > output.txt'
            }
        }
        stage("prod") {
            steps {
                // Echo a message indicating the production stage
                echo "this is prod stage"
            }
        }
    }
    // Post actions act the same as after_script GitLab
    post {
        always {
            // [Always] Archive all .txt files as artifacts
            archiveArtifacts artifacts: '*.txt', fingerprint: true
        }
    }
}
```

**Why do we use `sh echo` instead of just `echo` for output redirection?**

This **Jenkinsfile** enhances clarity and efficiency in the pipeline:

- **Stage Visibility:** clearly labeled stages for build, test, integration, and production.
- **Artifact Creation:** uses shell execution to generate an `output.txt` file.
- **Artifact Archiving:** efficiently archives the `output.txt` file for easy access post-build.

> Jenkins supports various artifact types, including JSON, CSV, and others.
