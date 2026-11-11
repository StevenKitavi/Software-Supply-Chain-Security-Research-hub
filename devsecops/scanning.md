---
layout: default
title: Scanning
parent: DevSecOps
nav_order: 3
permalink: /devsecops/scanning/
---

# Scanning

Scanning is split on purpose. Filesystem tools look at source and lockfiles before an image exists. The image scan looks at the artifact that will actually be deployed. CodeQL looks at the .NET code, which neither SCA tool models well.

## Grype and Trivy SCA

After the build, two jobs run in parallel:

- **Grype** (`grype.yml`) scans the repository path, uploads SARIF to code scanning, and keeps a count of high and critical findings.
- **Trivy SCA** (`trivy-sca.yml`) scans the filesystem for `CRITICAL` and `HIGH`, uploads SARIF, and stores the report as an artifact.

Both are inputs to the Docker build job. A later image scan does not replace them: a vulnerable package that never gets copied into the image still should not be merged, and an image can contain OS packages the source scan never sees.

## CodeQL

`codeql.yml` initializes CodeQL for the .NET codebase, autobuilds, and analyzes. The main pipeline calls it as stage 3 and waits for it before `dotnet.yml` pushes an image. The same workflow also runs on the Monday schedule so findings are not limited to days when someone pushes.

## Trivy image scan

Stage 5 (`trivy.yml`) runs only after the image has been built and pushed. It receives the image reference from the Docker job and scans that image, again uploading SARIF. Deploy waits on this job. A clean filesystem scan is not treated as a clean image.

## What the scans do not do

WebGoat.NET is intentionally vulnerable. These jobs measure and gate the pipeline. They do not remove the lesson vulnerabilities inside the application. A passing scan means the pipeline policy was met, not that the teaching app is safe to expose.
