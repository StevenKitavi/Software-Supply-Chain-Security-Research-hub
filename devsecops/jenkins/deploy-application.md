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

    1. Except for DevSecOps-Box, every other machine **closes after two hours**, even if you are in the middle of the exercise.
    2. After two hours, in case of a **404**, you need to refresh the exercise page and click on **Start the Exercise** to continue working.

Next, we will modify the **prod** stage to deploy our application with the **SSH Agent** plugin in Jenkins. This plugin will help you to SSH into the prod machine.

Lets add our credentials to login into the prod machine by visiting [https://jenkins-31ddgp1g.lab.practical-devsecops.training/credentials/store/system/domain/_/](https://jenkins-31ddgp1g.lab.practical-devsecops.training/credentials/store/system/domain/_/).

Click **Add Credentials** on the left sidebar, and select **SSH Username with private key** as **Kind**, then add the following credentials into it.

| Name | Value |
| --- | --- |
| ID | `ssh-prod` |
| Description | Credentials to login into Production machine |
| Username | `root` |
| Private Key | Check **Enter directly**, click the **Add** button and copy the private key from the Production machine, available at `/root/.ssh/id_rsa` |
| Passphrase | Leave it blank because we want this process to be automatic without any human intervention. If you desire more robust credential security, please use dedicated secret management systems like Hashicorp Vault |

Once done, click the **OK** button.

Next, go back to the GitLab tab and replace the **prod** stage under the **Jenkinsfile** with the following content.

```groovy
stage("prod") {
    steps {
        input "Deploy to production?"
        sshagent(['ssh-prod']) {
            sh """
            ssh -o StrictHostKeyChecking=no root@prod-31ddgp1g '
            docker login -u root -p pdso-training $registryUrl
            docker rm -f django.nv
            docker pull $registryUrl/root/django-nv:$BUILD_NUMBER
            docker run -d --name django.nv -p 8000:8000 $registryUrl/root/django-nv:$BUILD_NUMBER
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
        registryUrl = "gitlab-registry-31ddgp1g.lab.practical-devsecops.training"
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
    registryUrl = "gitlab-registry-31ddgp1g.lab.practical-devsecops.training"
    registryCreds = "registry-auth"
}
```

Save changes to the file using the **Commit changes** button.

Let's see the results by visiting [https://jenkins-31ddgp1g.lab.practical-devsecops.training/blue/organizations/jenkins/django.nv/activity](https://jenkins-31ddgp1g.lab.practical-devsecops.training/blue/organizations/jenkins/django.nv/activity).

Click on the appropriate job name to see the output.

## Verify the prod stage is working

There you go, we have implemented a continuous deployment pipeline.

If you wish to debug any SSH issues in Jenkins, you can manually try to SSH from DevSecOps Box into the production machine. If it works, then the problem is in your job configuration.

```bash
ssh root@prod-31ddgp1g
```

```text
The authenticity of host 'prod-31ddgp1g (x.x.x.x)' can't be established.
ECDSA key fingerprint is SHA256:RQ59mlFBK7O+gBzKe/CV7OwK/HIP2GMdHo0ahgEDous.
Are you sure you want to continue connecting (yes/no)? yes
Warning: Permanently added 'prod-31ddgp1g,x.x.x.x' (ECDSA) to the list of known hosts.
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
ef365aef9d91        gitlab-registry-31ddgp1g.lab.practical-devsecops.training/root/django-nv:4   "/app/run_app_docker…"   3 minutes ago       Up 3 minutes        0.0.0.0:8000->8000/tcp   django.nv
```

Amazing! Our pipeline is working fine. You can also check GitLab Container Registry to see the latest docker images.
