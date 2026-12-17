---
docs_section: "kubernetes"
nav_exclude: true
layout: "default"
title: "Kubernetes Security"
nav_order: 9
has_children: true
permalink: "/kubernetes-security/"
---
# Kubernetes Security

The first and best defense to securing your Kubernetes Cluster is to always run the latest stable version of Kubernetes.

Maintaining a Separate [Container Security](../container-security.md) Program is recommended as running direct updates to the running containers can break the image-container relationship. As this is recommended to always update the source image and redeploy the containers.

## Hosts

- [Securing Kubernetes Hosts](securing-hosts/)

## Components

- [Securing Kubernetes Components](securing-components/)

## Lifecycle

- [Securing Build Phase](securing-build-phase/)
- [Securing Deploy Phase](securing-deploy-phase/)
- [Securing Runtime Phase](securing-runtime-phase/)
