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

Grype restores and publishes the .NET project first so the scanner sees the dependency graph, then writes SARIF for the Security tab.

{% raw %}
```yaml
- name: Run Grype (SARIF) - source
  run: |
    grype "dir:${{ inputs.path }}" \
      -o sarif \
      --file results.sarif

- name: Upload Grype SARIF to Code Scanning
  uses: github/codeql-action/upload-sarif@cdf488f595d80d6e07e03d4674febd5ab45fa938 # v4.37.9
  with:
    sarif_file: results.sarif
    category: grype-sca
```
{% endraw %}

Trivy scans the filesystem for high and critical findings, counts them, and fails the job when the count reaches the threshold passed in by the main pipeline. The table and SARIF outputs stay available either way. `ignore-unfixed: true` keeps the gate on vulnerabilities that have a fix.

{% raw %}
```yaml
- name: Run Trivy SCA (JSON)
  uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0
  with:
    scan-type: fs
    format: json
    output: trivy-sca-results.json
    exit-code: "0"
    ignore-unfixed: true
    severity: ${{ inputs.severity }}

- name: Check vulnerability threshold
  run: |
    COUNT=$(jq '[.Results[]?.Vulnerabilities // [] | .[]
      | select(.Severity == "HIGH" or .Severity == "CRITICAL")] | length' \
      trivy-sca-results.json)
    if [ "$COUNT" -ge "$THRESHOLD" ]; then
      exit 1
    fi
```
{% endraw %}

The image scan in `trivy.yml` uses the same pattern with `scan-type: image` and the reference produced by the Docker job. Deploy waits on that job, so a clean source scan is not treated as a clean image.

## CodeQL

CodeQL builds a database for C# with the security-and-quality query suite, then uploads the analysis. The main pipeline waits for this before it pushes an image.

```yaml
- name: Initialize CodeQL
  uses: github/codeql-action/init@5595ccaf912efad79be6eef63a5619ff05969be3 # v4.37.6
  with:
    languages: csharp
    queries: security-and-quality

- name: Autobuild
  uses: github/codeql-action/autobuild@5595ccaf912efad79be6eef63a5619ff05969be3 # v4.37.6

- name: Perform CodeQL Analysis
  uses: github/codeql-action/analyze@5595ccaf912efad79be6eef63a5619ff05969be3 # v4.37.6
  with:
    category: "/language:csharp"
```

## What the scans do not do

WebGoat.NET is intentionally vulnerable. These jobs measure and gate the pipeline. They do not remove the lesson vulnerabilities inside the application. A passing scan means the pipeline policy was met, not that the teaching app is safe to expose.
