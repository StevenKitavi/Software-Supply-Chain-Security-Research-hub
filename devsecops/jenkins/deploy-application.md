---
docs_section: "devsecops"
nav_exclude: true
layout: default
title: "Deploy the application"
parent: "Pipeline as Code (PaC) Using Jenkins"
nav_order: 7
permalink: /devsecops/jenkins/deploy-application/
---

# Continuous Deployment Using Jenkins

## Deploy application from Jenkins

!!! warning

    Lab virtual machines are often short-lived. If a host returns **404** or refuses a connection, start a fresh machine and continue from the last committed change.

Next, we will modify the **prod** stage to deploy our application with the **SSH Agent** plugin in Jenkins. This plugin will help you to SSH into the prod machine.

Lets add our credentials to login into the prod machine by visiting [https://jenkins.example.com/credentials/store/system/domain/_/](https://jenkins.example.com/credentials/store/system/domain/_/).

Click **Add Credentials** on the left sidebar, and select **SSH Username with private key** as **Kind**, then add the following credentials into it.

| Name | Value |
| --- | --- |
| ID | `ssh-prod` |
| Description | Credentials to login into Production machine |
| Username | `deploy` |
| Private Key | Check **Enter directly**, click the **Add** button and copy the private key from the production machine, available at `/home/deploy/.ssh/id_rsa` |
| Passphrase | Leave it blank because we want this process to be automatic without any human intervention. If you desire more robust credential security, please use dedicated secret management systems like Hashicorp Vault |

Once done, click the **OK** button.

Next, go back to the GitLab tab and replace the **prod** stage under the **Jenkinsfile** with the following content.

```groovy
stage("prod") {
    steps {
        input "Deploy to production?"
        sshagent(['ssh-prod']) {
            sh """
            ssh -o StrictHostKeyChecking=no deploy@prod.example.com '
            docker login -u student -p <registry-password> $registryUrl
            docker rm -f example-app
            docker pull $registryUrl/student/example-app:$BUILD_NUMBER
            docker run -d --name example-app -p 8000:8000 $registryUrl/student/example-app:$BUILD_NUMBER
            '
            """
        }
    }
}
```

Before committing the changes, we need to move the environment section in Jenkinsfile from the **release** stage to the top of the pipeline. This move will make the registry URL and registry creds globally accessible.

```groovy
pipeline {
    agent any

    environment {
        registryUrl = "registry.example.com"
        registryCreds = "registry-auth"
    }

    options {
        gitLabConnection('gitlab')
    }

    stages {
      ...
```

The part to add into the **Jenkinsfile** is:

```groovy
environment {
    registryUrl = "registry.example.com"
    registryCreds = "registry-auth"
}
```

Save changes to the file using the **Commit changes** button.

Let's see the results by visiting [https://jenkins.example.com/job/example-app/](https://jenkins.example.com/job/example-app/).

Click on the appropriate job name to see the output.

## Verify the prod stage is working

There you go, we have implemented a continuous deployment pipeline.

If you wish to debug any SSH issues in Jenkins, you can manually try to SSH from your workstation into the production machine. If it works, then the problem is in your job configuration.

```bash
ssh deploy@prod.example.com
```

```text
The authenticity of host 'prod.example.com (x.x.x.x)' can't be established.
ECDSA key fingerprint is SHA256:<host-key-fingerprint>.
Are you sure you want to continue connecting (yes/no)? yes
Warning: Permanently added 'prod.example.com,x.x.x.x' (ECDSA) to the list of known hosts.
Welcome to Ubuntu 18.04.5 LTS (GNU/Linux 5.4.0-62-generic x86_64)

 * Documentation:  https://help.ubuntu.com
 * Management:     https://landscape.canonical.com
 * Support:        https://ubuntu.com/advantage
This system has been minimized by removing packages and content that are
not required on a system that users do not log into.

To restore this content, you can run the 'unminimize' command.
~#
```

You can also check the containers running on the production machine using the following command.

```bash
docker ps
```

```text
CONTAINER ID        IMAGE                                                          COMMAND                  CREATED             STATUS              PORTS                    NAMES
ef365aef9d91        registry.example.com/student/example-app:4   "/app/run_app_docker…"   3 minutes ago       Up 3 minutes        0.0.0.0:8000->8000/tcp   example-app
```

Amazing! Our pipeline is working fine. You can also check GitLab Container Registry to see the latest docker images.
