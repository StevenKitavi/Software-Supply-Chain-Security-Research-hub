---
docs_section: "devsecops"
nav_exclude: true
layout: default
title: "Build Docker images"
parent: "Pipeline as Code (PaC) Using Jenkins"
nav_order: 6
permalink: /devsecops/jenkins/build-docker-images/
---

# Continuous Deployment Using Jenkins

## Build Docker images in Jenkins

> To run DAST exercises, we need a running application on the staging/production machine.

The following steps help you in setting up the **django.nv** container on the prod machine using Jenkins CI.

> Remember, the steps would be the same for either staging or production environment. You can imagine we are not deploying to production but staging at the moment.

We will add a new stage called **release** to build and push our image to GitLab Container Registry. Before adding it we will create credentials to login into Docker Registry by visiting [https://jenkins-31ddgp1g.lab.practical-devsecops.training/credentials/store/system/domain/_/](https://jenkins-31ddgp1g.lab.practical-devsecops.training/credentials/store/system/domain/_/).

Click **Add Credentials** on the left sidebar. By default, credentials will use **Username and password** as **Kind**, so we just have to add the following credentials into it.

| Name | Value |
| --- | --- |
| Username | `root` |
| Password | `pdso-training` |
| ID | `registry-auth` |
| Description | Credentials to login into GitLab Container Registry |

Once done, click the **OK** button.

Go back to the GitLab repository tab to edit the existing **Jenkinsfile** and put the following content after the **test** stage.

```groovy
stage("release"){
    environment {
        registryUrl = "gitlab-registry-31ddgp1g.lab.practical-devsecops.training"
        registryCreds = "registry-auth" // Credentials Id to authenticate with Docker Registry
    }
    steps{
        script {
            dockerImage = docker.build registryUrl + "/root/django-nv:$BUILD_NUMBER"
            docker.withRegistry('https://' + registryUrl, registryCreds) {
                dockerImage.push()
            }
        }
    }
}
```

> To use docker defined variables in Jenkinsfile, you need to install the Docker plugin in Jenkins.

Save changes to the file using the **Commit changes** button.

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

We can see the results of this pipeline by visiting [https://jenkins-31ddgp1g.lab.practical-devsecops.training/blue/organizations/jenkins/django.nv/activity](https://jenkins-31ddgp1g.lab.practical-devsecops.training/blue/organizations/jenkins/django.nv/activity). Please click on the appropriate pipeline, you will be redirected to Jenkins Pipeline.
